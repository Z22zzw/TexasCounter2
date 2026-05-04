import { createRoom, createPlayer, createHand, createAction, createWinner, createTransfer } from './models.js'
import { saveHand, saveAction, saveTransfer, saveWinners, getHandHistory, getTransferHistory } from './db.js'

// In-memory room state
const rooms = new Map()

export function getRoom(roomId) {
  return rooms.get(roomId)
}

export function isHost(roomId, playerId) {
  const room = rooms.get(roomId)
  return room && room.hostId === playerId
}

export function handleCreateRoom(socket, { playerName }, callback) {
  try {
    const player = createPlayer(playerName)
    const room = createRoom(player)
    rooms.set(room.id, room)
    socket.join(room.id)
    socket.data.roomId = room.id
    socket.data.playerId = player.id
    callback({ ok: true, room: sanitizeRoom(room), playerId: player.id })
  } catch (err) {
    callback({ ok: false, error: err.message })
  }
}

export function handleJoinRoom(socket, { roomId, playerName }, callback) {
  try {
    const room = rooms.get(roomId)
    if (!room) return callback({ ok: false, error: '房间不存在' })
    if (room.players.find(p => p.name === playerName.trim())) {
      return callback({ ok: false, error: '昵称已被占用' })
    }
    const player = createPlayer(playerName)
    player.score = room.settings.initialScore
    room.players.push(player)
    socket.join(roomId)
    socket.data.roomId = roomId
    socket.data.playerId = player.id

    // Notify others
    socket.to(roomId).emit('player_joined', { player: sanitizePlayer(player) })

    callback({ ok: true, room: sanitizeRoom(room), playerId: player.id })
  } catch (err) {
    callback({ ok: false, error: err.message })
  }
}

export function handleReconnect(socket, { roomId, playerId }, callback) {
  const room = rooms.get(roomId)
  if (!room) return callback({ ok: false, error: '房间已不存在' })
  const player = room.players.find(p => p.id === playerId)
  if (!player) return callback({ ok: false, error: '玩家不在房间内' })

  player.isConnected = true
  socket.join(roomId)
  socket.data.roomId = roomId
  socket.data.playerId = playerId

  socket.to(roomId).emit('player_reconnected', { playerId })
  callback({ ok: true, room: sanitizeRoom(room), playerId })
}

export function handleLeaveRoom(socket, { newHostId }) {
  const roomId = socket.data.roomId
  const playerId = socket.data.playerId
  const room = rooms.get(roomId)
  if (!room) return

  socket.leave(roomId)

  if (newHostId && room.hostId === playerId) {
    room.hostId = newHostId
  }

  const player = room.players.find(p => p.id === playerId)
  if (player) player.isConnected = false

  // Remove player if no active hand
  if (!room.currentHandId) {
    room.players = room.players.filter(p => p.id !== playerId)
  }

  socket.to(roomId).emit('player_left', { playerId, newHostId: room.hostId })

  if (room.players.length === 0) {
    rooms.delete(roomId)
  }
}

export function handleDisconnect(socket, io) {
  const roomId = socket.data.roomId
  const playerId = socket.data.playerId
  if (!roomId || !playerId) return

  const room = rooms.get(roomId)
  if (!room) return

  const player = room.players.find(p => p.id === playerId)
  if (player) player.isConnected = false

  socket.to(roomId).emit('player_disconnected', { playerId })

  // Check if room is empty after a delay
  setTimeout(() => {
    const r = rooms.get(roomId)
    if (r && r.players.every(p => !p.isConnected)) {
      rooms.delete(roomId)
    }
  }, 300000) // 5 min grace period
}

export function handleUpdateSettings(socket, { settings }, callback) {
  const roomId = socket.data.roomId
  const playerId = socket.data.playerId
  const room = rooms.get(roomId)
  if (!room) return callback({ ok: false, error: '房间不存在' })
  if (room.hostId !== playerId) return callback({ ok: false, error: '仅房主可修改设置' })

  room.settings = { ...room.settings, ...settings }
  socket.to(roomId).emit('room_settings_updated', { settings: room.settings })
  callback({ ok: true, settings: room.settings })
}

export function handleResetScores(socket, { newInitialScore }, callback) {
  const roomId = socket.data.roomId
  const playerId = socket.data.playerId
  const room = rooms.get(roomId)
  if (!room) return callback({ ok: false, error: '房间不存在' })
  if (room.hostId !== playerId) return callback({ ok: false, error: '仅房主可重置积分' })

  const score = newInitialScore ?? room.settings.initialScore
  for (const p of room.players) {
    p.score = score
  }
  room.settings.initialScore = score

  socket.to(roomId).emit('scores_reset', { players: room.players.map(sanitizePlayer), initialScore: score })
  callback({ ok: true, players: room.players.map(sanitizePlayer), initialScore: score })
}

// ── Transfer ──

export function handleTransfer(socket, { toPlayerId, amount }, callback) {
  const roomId = socket.data.roomId
  const playerId = socket.data.playerId
  const room = rooms.get(roomId)
  if (!room) return callback({ ok: false, error: '房间不存在' })
  if (room.settings.mode === 'pot_only') return callback({ ok: false, error: '当前为纯奖池模式' })

  const fromPlayer = room.players.find(p => p.id === playerId)
  const toPlayer = room.players.find(p => p.id === toPlayerId)
  if (!fromPlayer || !toPlayer) return callback({ ok: false, error: '玩家不存在' })
  if (fromPlayer.id === toPlayer.id) return callback({ ok: false, error: '不能转给自己' })

  const amt = Math.abs(Math.floor(amount))
  if (amt <= 0) return callback({ ok: false, error: '金额无效' })
  if (fromPlayer.score < amt) return callback({ ok: false, error: '积分不足' })

  fromPlayer.score -= amt
  toPlayer.score += amt

  const transfer = createTransfer(roomId, fromPlayer.id, fromPlayer.name, toPlayer.id, toPlayer.name, amt)
  saveTransfer(transfer)

  const payload = {
    transfer,
    players: room.players.map(sanitizePlayer)
  }
  socket.to(roomId).emit('transfer_made', payload)
  callback({ ok: true, ...payload })
}

export function handleUndoTransfer(socket, { transferId }, callback) {
  const roomId = socket.data.roomId
  const playerId = socket.data.playerId
  const room = rooms.get(roomId)
  if (!room) return callback({ ok: false, error: '房间不存在' })
  if (!room.settings.allowUndoTransfer) return callback({ ok: false, error: '撤销已关闭' })

  // We need to lookup the transfer to get details for undo
  // For simplicity, we trust the client sends the full transfer info
  // In production, we'd look it up from DB
  callback({ ok: false, error: '撤销需客户端携带完整信息' })
}

// ── Hand Management ──

export function handleStartHand(socket, _, callback) {
  const roomId = socket.data.roomId
  const room = rooms.get(roomId)
  if (!room) return callback({ ok: false, error: '房间不存在' })
  if (room.currentHandId) return callback({ ok: false, error: '当前有进行中的牌局' })
  if (room.players.length < 2) return callback({ ok: false, error: '至少需要 2 名玩家' })

  const handNumber = getHandHistory(roomId, 1).length + 1
  const hand = createHand(handNumber)
  room.currentHandId = hand.id

  // Store hand in room's hand map
  if (!room._hands) room._hands = new Map()
  room._hands.set(hand.id, hand)

  socket.to(roomId).emit('hand_started', { hand: sanitizeHand(hand) })
  callback({ ok: true, hand: sanitizeHand(hand) })
}

export function handleRecordAction(socket, { action: actionData }, callback) {
  const roomId = socket.data.roomId
  const playerId = socket.data.playerId
  const room = rooms.get(roomId)
  if (!room) return callback({ ok: false, error: '房间不存在' })
  if (room.settings.mode === 'transfer_only') return callback({ ok: false, error: '当前为纯直转模式' })

  const hand = room._hands?.get(room.currentHandId)
  if (!hand) return callback({ ok: false, error: '无进行中的牌局' })

  const player = room.players.find(p => p.id === actionData.playerId)
  if (!player) return callback({ ok: false, error: '玩家不存在' })

  const amount = Math.abs(Math.floor(actionData.amount || 0))
  const needsAmount = ['bet', 'raise', 'call', 'all_in'].includes(actionData.type)

  if (needsAmount && amount <= 0) return callback({ ok: false, error: '金额无效' })

  // Check limits
  if (room.settings.roundLimit > 0) {
    const roundTotal = hand.actions
      .filter(a => a.playerId === actionData.playerId && a.round === actionData.round)
      .reduce((s, a) => s + a.amount, 0)
    if (roundTotal + amount > room.settings.roundLimit) {
      return callback({ ok: false, error: `超过单轮上限 ${room.settings.roundLimit}` })
    }
  }
  if (room.settings.handLimit > 0) {
    const handTotal = hand.actions
      .filter(a => a.playerId === actionData.playerId)
      .reduce((s, a) => s + a.amount, 0)
    if (handTotal + amount > room.settings.handLimit) {
      return callback({ ok: false, error: `超过单局上限 ${room.settings.handLimit}` })
    }
  }

  if (player.score < amount) return callback({ ok: false, error: '积分不足' })

  const action = createAction(
    hand.id, actionData.playerId, player.name,
    actionData.round || hand.currentRound,
    actionData.type, amount, playerId
  )

  player.score -= amount
  hand.actions.push(action)
  hand.potTotal += amount
  hand.currentRound = action.round

  saveAction(action)

  const payload = {
    action: sanitizeAction(action),
    potTotal: hand.potTotal,
    players: room.players.map(sanitizePlayer)
  }
  socket.to(roomId).emit('action_recorded', payload)
  callback({ ok: true, ...payload })
}

export function handleUndoAction(socket, { actionId }, callback) {
  const roomId = socket.data.roomId
  const playerId = socket.data.playerId
  const room = rooms.get(roomId)
  if (!room) return callback({ ok: false, error: '房间不存在' })
  if (!room.settings.allowUndoAction) return callback({ ok: false, error: '撤销已关闭' })

  const hand = room._hands?.get(room.currentHandId)
  if (!hand) return callback({ ok: false, error: '无进行中的牌局' })

  const idx = hand.actions.findIndex(a => a.id === actionId)
  if (idx === -1) return callback({ ok: false, error: '记录不存在' })
  if (hand.actions[idx].recordedBy !== playerId) return callback({ ok: false, error: '仅可撤销自己的记录' })
  if (Date.now() - hand.actions[idx].createdAt > 10000) return callback({ ok: false, error: '已超过 10 秒撤销窗口' })

  const action = hand.actions[idx]
  const player = room.players.find(p => p.id === action.playerId)
  if (player) player.score += action.amount

  hand.potTotal -= action.amount
  hand.actions.splice(idx, 1)

  const payload = {
    actionId,
    potTotal: hand.potTotal,
    players: room.players.map(sanitizePlayer)
  }
  socket.to(roomId).emit('action_undone', payload)
  callback({ ok: true, ...payload })
}

export function handleChangeRound(socket, { round }, callback) {
  const roomId = socket.data.roomId
  const room = rooms.get(roomId)
  if (!room) return callback({ ok: false, error: '房间不存在' })

  const hand = room._hands?.get(room.currentHandId)
  if (!hand) return callback({ ok: false, error: '无进行中的牌局' })

  hand.currentRound = round
  socket.to(roomId).emit('round_changed', { round })
  callback({ ok: true, round })
}

export function handleEndHand(socket, _, callback) {
  const roomId = socket.data.roomId
  const room = rooms.get(roomId)
  if (!room) return callback({ ok: false, error: '房间不存在' })

  const hand = room._hands?.get(room.currentHandId)
  if (!hand) return callback({ ok: false, error: '无进行中的牌局' })

  hand.status = 'ended'
  hand.endedAt = Date.now()

  socket.to(roomId).emit('hand_ended', { hand: sanitizeHand(hand) })
  callback({ ok: true, hand: sanitizeHand(hand) })
}

export function handleSettleHand(socket, { winners: winnersData }, callback) {
  const roomId = socket.data.roomId
  const room = rooms.get(roomId)
  if (!room) return callback({ ok: false, error: '房间不存在' })

  const hand = room._hands?.get(room.currentHandId)
  if (!hand) return callback({ ok: false, error: '无进行中的牌局' })

  const totalShare = winnersData.reduce((s, w) => s + w.share, 0)
  if (totalShare !== hand.potTotal) {
    return callback({ ok: false, error: `分配总额 ${totalShare} 不等于奖池 ${hand.potTotal}` })
  }

  hand.winners = winnersData.map(w =>
    createWinner(w.playerId, w.playerName, w.share)
  )
  hand.status = 'settled'

  // Distribute winnings
  for (const w of hand.winners) {
    const player = room.players.find(p => p.id === w.playerId)
    if (player) player.score += w.share
  }

  // Persist
  saveHand({
    ...hand,
    roomId: room.id,
    handNumber: hand.handNumber,
    status: 'settled'
  })
  saveWinners(hand.id, hand.winners)

  room.currentHandId = null

  const payload = {
    hand: sanitizeHand(hand),
    players: room.players.map(sanitizePlayer)
  }
  socket.to(roomId).emit('hand_settled', payload)
  callback({ ok: true, ...payload })
}

export function handleAddScore(socket, { playerId: targetId, amount }, callback) {
  const roomId = socket.data.roomId
  const playerId = socket.data.playerId
  const room = rooms.get(roomId)
  if (!room) return callback({ ok: false, error: '房间不存在' })
  if (room.hostId !== playerId) return callback({ ok: false, error: '仅房主可操作' })

  const player = room.players.find(p => p.id === targetId)
  if (!player) return callback({ ok: false, error: '玩家不存在' })

  player.score += Math.floor(amount)

  const payload = { players: room.players.map(sanitizePlayer) }
  socket.to(roomId).emit('scores_updated', payload)
  callback({ ok: true, ...payload })
}

// ── History ──

export function handleGetHistory(socket, _, callback) {
  const roomId = socket.data.roomId
  const hands = getHandHistory(roomId, 50)
  const transfers = getTransferHistory(roomId, 100)
  callback({ ok: true, hands, transfers })
}

// ── Sanitizers ──

function sanitizeRoom(room) {
  const hand = room._hands?.get(room.currentHandId)
  return {
    id: room.id,
    hostId: room.hostId,
    createdAt: room.createdAt,
    settings: room.settings,
    players: room.players.map(sanitizePlayer),
    currentHandId: room.currentHandId,
    currentHand: hand ? sanitizeHand(hand) : null
  }
}

function sanitizePlayer(player) {
  return {
    id: player.id,
    name: player.name,
    score: player.score,
    isConnected: player.isConnected,
    joinedAt: player.joinedAt
  }
}

function sanitizeHand(hand) {
  return {
    id: hand.id,
    handNumber: hand.handNumber,
    potTotal: hand.potTotal,
    status: hand.status,
    currentRound: hand.currentRound,
    startedAt: hand.startedAt,
    endedAt: hand.endedAt,
    actions: hand.actions.map(sanitizeAction),
    winners: hand.winners.map(sanitizeWinner)
  }
}

function sanitizeAction(action) {
  return {
    id: action.id,
    handId: action.handId,
    playerId: action.playerId,
    playerName: action.playerName,
    round: action.round,
    type: action.type,
    amount: action.amount,
    recordedBy: action.recordedBy,
    createdAt: action.createdAt
  }
}

function sanitizeWinner(winner) {
  return {
    id: winner.id,
    playerId: winner.playerId,
    playerName: winner.playerName,
    share: winner.share
  }
}

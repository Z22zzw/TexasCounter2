import { v4 as uuid } from 'uuid'

// Default room settings
export function defaultSettings() {
  return {
    mode: 'mixed',
    transferQuickAmounts: [50, 100, 200, 500, 1000],
    potQuickAmounts: [10, 25, 50, 100, 200],
    initialScore: 0,
    minScore: 0,
    roundLimit: 0,
    handLimit: 0,
    allowUndoTransfer: true,
    allowUndoAction: true,
    largeActionThreshold: 0
  }
}

export function createRoom(hostPlayer) {
  return {
    id: generateRoomId(),
    hostId: hostPlayer.id,
    createdAt: Date.now(),
    settings: defaultSettings(),
    players: [hostPlayer],
    currentHandId: null
  }
}

function generateRoomId() {
  return String(Math.floor(100000 + Math.random() * 900000))
}

export function createPlayer(name) {
  return {
    id: uuid(),
    name: name.trim().slice(0, 12),
    score: 0,
    joinedAt: Date.now(),
    isConnected: true
  }
}

export function createHand(handNumber) {
  return {
    id: uuid(),
    handNumber,
    potTotal: 0,
    status: 'active',
    currentRound: 'preflop',
    startedAt: Date.now(),
    endedAt: null,
    actions: [],
    winners: []
  }
}

export function createAction(handId, playerId, playerName, round, type, amount, recordedBy) {
  return {
    id: uuid(),
    handId,
    playerId,
    playerName,
    round,
    type,
    amount,
    recordedBy,
    createdAt: Date.now()
  }
}

export function createWinner(playerId, playerName, share) {
  return {
    id: uuid(),
    playerId,
    playerName,
    share
  }
}

export function createTransfer(roomId, fromPlayerId, fromPlayerName, toPlayerId, toPlayerName, amount) {
  return {
    id: uuid(),
    roomId,
    fromPlayerId,
    fromPlayerName,
    toPlayerId,
    toPlayerName,
    amount,
    createdAt: Date.now()
  }
}

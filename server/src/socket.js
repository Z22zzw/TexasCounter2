import { Server } from 'socket.io'
import {
  handleCreateRoom, handleJoinRoom, handleReconnect, handleLeaveRoom,
  handleDisconnect, handleUpdateSettings, handleResetScores,
  handleTransfer, handleUndoTransfer,
  handleStartHand, handleRecordAction, handleUndoAction,
  handleChangeRound, handleEndHand, handleSettleHand,
  handleAddScore, handleGetHistory
} from './rooms.js'

export function setupSocket(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: ['http://localhost:8080', 'http://localhost:5173'],
      methods: ['GET', 'POST']
    },
    pingTimeout: 60000,
    pingInterval: 25000
  })

  io.on('connection', (socket) => {
    console.log(`[connect] ${socket.id}`)

    socket.on('create_room', (data, cb) => handleCreateRoom(socket, data, cb))
    socket.on('join_room', (data, cb) => handleJoinRoom(socket, data, cb))
    socket.on('reconnect_room', (data, cb) => handleReconnect(socket, data, cb))
    socket.on('leave_room', (data) => handleLeaveRoom(socket, data))

    socket.on('update_settings', (data, cb) => handleUpdateSettings(socket, data, cb))
    socket.on('reset_scores', (data, cb) => handleResetScores(socket, data, cb))
    socket.on('add_score', (data, cb) => handleAddScore(socket, data, cb))

    socket.on('make_transfer', (data, cb) => handleTransfer(socket, data, cb))
    socket.on('undo_transfer', (data, cb) => handleUndoTransfer(socket, data, cb))

    socket.on('start_hand', (data, cb) => handleStartHand(socket, data, cb))
    socket.on('record_action', (data, cb) => handleRecordAction(socket, data, cb))
    socket.on('undo_action', (data, cb) => handleUndoAction(socket, data, cb))
    socket.on('change_round', (data, cb) => handleChangeRound(socket, data, cb))
    socket.on('end_hand', (data, cb) => handleEndHand(socket, data, cb))
    socket.on('settle_hand', (data, cb) => handleSettleHand(socket, data, cb))

    socket.on('get_history', (data, cb) => handleGetHistory(socket, data, cb))

    socket.on('disconnect', () => handleDisconnect(socket, io))
  })

  return io
}

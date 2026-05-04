import { defineStore } from 'pinia'
import { useSocketStore } from './socket.js'
import { getLastPlayerId } from '@/utils/storage.js'

export const useRoomStore = defineStore('room', {
  state: () => ({
    roomId: '',
    playerId: '',
    hostId: '',
    players: [],
    settings: null,
    currentHandId: null,
    currentHand: null,
    lastAction: null
  }),

  getters: {
    myPlayer(state) {
      return state.players.find(p => p.id === state.playerId) || null
    },
    isHost(state) {
      return state.playerId && state.hostId === state.playerId
    },
    sortedPlayers(state) {
      return [...state.players].sort((a, b) => b.score - a.score)
    },
    connectedPlayers(state) {
      return state.players.filter(p => p.isConnected)
    }
  },

  actions: {
    initFromState(room, pid) {
      this.roomId = room.id
      this.playerId = pid
      this.hostId = room.hostId
      this.players = room.players
      this.settings = room.settings
      this.currentHandId = room.currentHandId
      this.currentHand = room.currentHand
    },

    async createRoom(playerName) {
      const sock = useSocketStore()
      const { room, playerId } = await sock.emit('create_room', { playerName })
      this.initFromState(room, playerId)
    },

    async joinRoom(roomId, playerName) {
      const sock = useSocketStore()
      const { room, playerId } = await sock.emit('join_room', { roomId, playerName })
      this.initFromState(room, playerId)
    },

    async reconnectRoom() {
      const lastRoom = getLastPlayerId()
      // Reconnection is handled via stored roomId/playerId
    },

    async leaveRoom(newHostId) {
      const sock = useSocketStore()
      sock.emit('leave_room', { newHostId })
      this.$reset()
    },

    async updateSettings(settings) {
      const sock = useSocketStore()
      const result = await sock.emit('update_settings', { settings })
      this.settings = result.settings
    },

    async resetScores(newInitialScore) {
      const sock = useSocketStore()
      const result = await sock.emit('reset_scores', { newInitialScore })
      this.players = result.players
      if (result.initialScore != null) this.settings.initialScore = result.initialScore
    },

    async addScore(playerId, amount) {
      const sock = useSocketStore()
      const result = await sock.emit('add_score', { playerId, amount })
      this.players = result.players
    },

    async makeTransfer(toPlayerId, amount) {
      const sock = useSocketStore()
      const result = await sock.emit('make_transfer', { toPlayerId, amount })
      this.players = result.players
      return result
    },

    // Called by socket listener
    applyPlayerJoined(player) {
      if (!this.players.find(p => p.id === player.id)) {
        this.players.push(player)
      } else {
        const p = this.players.find(p => p.id === player.id)
        if (p) p.isConnected = true
      }
    },

    applyPlayerLeft(playerId) {
      this.players = this.players.filter(p => p.id !== playerId)
    },

    applyPlayerDisconnected(playerId) {
      const p = this.players.find(p => p.id === playerId)
      if (p) p.isConnected = false
    },

    applyPlayerReconnected(playerId) {
      const p = this.players.find(p => p.id === playerId)
      if (p) p.isConnected = true
    },

    applySettingsUpdated(settings) {
      this.settings = settings
    },

    applyScoresReset(players, initialScore) {
      this.players = players
      if (initialScore != null) this.settings.initialScore = initialScore
    },

    applyTransferMade(transfer, players) {
      this.players = players
      this.lastAction = { type: 'transfer', data: transfer }
    },

    applyScoresUpdated(players) {
      this.players = players
    }
  }
})

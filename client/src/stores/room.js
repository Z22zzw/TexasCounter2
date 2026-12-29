import { defineStore } from 'pinia'
import { useSocketStore } from './socket.js'
import { useHandStore } from './hand.js'
import { getSocket, emit } from '@/utils/socket.js'
import { setNickname, setLastRoom, setLastPlayerId, getLastRoom, getLastPlayerId } from '@/utils/storage.js'

// The server sends the same payload as a callback to the author and an event
// to the other seats. Both paths have to update scores and the hand together.
const events = {
  update_settings: 'room_settings_updated',
  reset_scores: 'scores_reset',
  add_score: 'scores_updated',
  make_transfer: 'transfer_made',
  start_hand: 'hand_started',
  record_action: 'action_recorded',
  undo_action: 'action_undone',
  change_round: 'round_changed',
  end_hand: 'hand_ended',
  settle_hand: 'hand_settled'
}

export const useRoomStore = defineStore('room', {
  state: () => ({ roomId: '', playerId: '', hostId: '', players: [], settings: null }),
  getters: {
    myPlayer: state => state.players.find(p => p.id === state.playerId),
    isHost: state => !!state.playerId && state.hostId === state.playerId,
    sortedPlayers: state => [...state.players].sort((a, b) => b.score - a.score),
    connectedPlayers: state => state.players.filter(p => p.isConnected)
  },
  actions: {
    load({ room, playerId }) {
      this.roomId = room.id
      this.playerId = playerId
      this.hostId = room.hostId
      this.players = room.players
      this.settings = room.settings
      useHandStore().hand = room.currentHand
      setLastRoom(room.id)
      setLastPlayerId(playerId)
      setNickname(this.myPlayer.name)
    },
    async enter(method, data) {
      this.load(await useSocketStore().emit(method, data))
    },
    async restore() {
      const socket = useSocketStore()
      if (socket.restoring) return
      socket.restoring = true
      try {
        this.load(await emit('reconnect_room', { roomId: getLastRoom(), playerId: getLastPlayerId() }))
      } finally {
        socket.restoring = false
      }
    },
    leave(newHostId) {
      getSocket().emit('leave_room', { newHostId })
      setLastRoom('')
      setLastPlayerId('')
      this.$reset()
      useHandStore().$reset()
    },
    async send(command, data) {
      const result = await useSocketStore().emit(command, data)
      this.receive(events[command], result)
    },
    receive(event, data) {
      const game = useHandStore()
      if (data.players) this.players = data.players
      if (data.initialScore != null) this.settings.initialScore = data.initialScore
      if (data.settings) this.settings = data.settings
      if (event === 'hand_started' || event === 'hand_ended') game.hand = data.hand
      if (event === 'hand_settled') game.hand = null
      if (event === 'action_recorded') game.record(data)
      if (event === 'action_undone') game.undo(data)
      if (event === 'round_changed' && game.hand) game.hand.currentRound = data.round
      if (event === 'player_joined' && !this.players.some(p => p.id === data.player.id)) {
        this.players.push(data.player)
      }
      if (event === 'player_left') {
        this.hostId = data.newHostId
        if (!game.hand) this.players = this.players.filter(p => p.id !== data.playerId)
      }
      if (['player_left', 'player_disconnected', 'player_reconnected'].includes(event)) {
        const player = this.players.find(p => p.id === data.playerId)
        if (player) player.isConnected = event === 'player_reconnected'
      }
    },
    listen(onReconnect) {
      const socket = getSocket()
      const names = [...Object.values(events), 'player_joined', 'player_left', 'player_disconnected', 'player_reconnected']
      const listeners = names.map(name => [name, data => this.receive(name, data)])
      listeners.push(['connect', onReconnect])
      for (const [event, handler] of listeners) socket.on(event, handler)
      return () => {
        for (const [event, handler] of listeners) socket.off(event, handler)
      }
    }
  }
})

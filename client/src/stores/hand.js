import { defineStore } from 'pinia'
import { useSocketStore } from './socket.js'

export const useHandStore = defineStore('hand', {
  state: () => ({
    hand: null,
    lastAction: null,
    pendingSettlement: false
  }),

  getters: {
    isActive(state) {
      return state.hand && state.hand.status === 'active'
    },
    actionsByRound(state) {
      if (!state.hand) return {}
      const map = { preflop: [], flop: [], turn: [], river: [] }
      for (const a of state.hand.actions) {
        if (map[a.round]) map[a.round].push(a)
      }
      return map
    },
    recentActions(state) {
      if (!state.hand) return []
      return [...state.hand.actions].reverse()
    },
    roundLabel() {
      const labels = { preflop: 'Pre-Flop', flop: 'Flop', turn: 'Turn', river: 'River' }
      return (r) => labels[r] || r
    }
  },

  actions: {
    async startHand() {
      const sock = useSocketStore()
      const result = await sock.emit('start_hand', {})
      this.hand = result.hand
      this.pendingSettlement = false
    },

    async recordAction(actionData) {
      const sock = useSocketStore()
      const result = await sock.emit('record_action', { action: actionData })
      this.hand.actions = [...this.hand.actions, result.action]
      this.hand.potTotal = result.potTotal
      this.lastAction = result.action
      return result
    },

    async undoAction(actionId) {
      const sock = useSocketStore()
      const result = await sock.emit('undo_action', { actionId })
      this.hand.actions = this.hand.actions.filter(a => a.id !== result.actionId)
      this.hand.potTotal = result.potTotal
      return result
    },

    async changeRound(round) {
      const sock = useSocketStore()
      const result = await sock.emit('change_round', { round })
      if (this.hand) this.hand.currentRound = result.round
    },

    async endHand() {
      const sock = useSocketStore()
      const result = await sock.emit('end_hand', {})
      this.hand = result.hand
      this.pendingSettlement = true
    },

    async settleHand(winners) {
      const sock = useSocketStore()
      const result = await sock.emit('settle_hand', { winners })
      this.hand = result.hand
      this.pendingSettlement = false
      return result
    },

    applyHandStarted(hand) {
      this.hand = hand
      this.pendingSettlement = false
    },

    applyActionRecorded(action, potTotal, players) {
      if (this.hand) {
        if (!this.hand.actions.find(a => a.id === action.id)) {
          this.hand.actions.push(action)
        }
        this.hand.potTotal = potTotal
      }
      this.lastAction = action
    },

    applyActionUndone(actionId, potTotal) {
      if (this.hand) {
        this.hand.actions = this.hand.actions.filter(a => a.id !== actionId)
        this.hand.potTotal = potTotal
      }
    },

    applyRoundChanged(round) {
      if (this.hand) this.hand.currentRound = round
    },

    applyHandEnded(hand) {
      this.hand = hand
      this.pendingSettlement = true
    },

    applyHandSettled(hand) {
      this.hand = hand
      this.pendingSettlement = false
    },

    clearHand() {
      this.hand = null
      this.lastAction = null
      this.pendingSettlement = false
    }
  }
})

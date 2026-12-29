import { defineStore } from 'pinia'

export const useHandStore = defineStore('hand', {
  state: () => ({ hand: null }),
  getters: {
    isActive: state => state.hand?.status === 'active',
    pendingSettlement: state => state.hand?.status === 'ended',
    recentActions: state => [...(state.hand?.actions || [])].reverse()
  },
  actions: {
    record({ action, potTotal }) {
      if (!this.hand || this.hand.id !== action.handId) return
      if (!this.hand.actions.some(a => a.id === action.id)) this.hand.actions.push(action)
      this.hand.currentRound = action.round
      this.hand.potTotal = potTotal
    },
    undo({ actionId, potTotal }) {
      if (!this.hand) return
      this.hand.actions = this.hand.actions.filter(a => a.id !== actionId)
      this.hand.potTotal = potTotal
    }
  }
})

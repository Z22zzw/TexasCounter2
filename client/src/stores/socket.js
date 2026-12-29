import { defineStore } from 'pinia'
import { connectSocket, getSocket, emit } from '@/utils/socket.js'

export const useSocketStore = defineStore('socket', {
  state: () => ({ connected: false, connecting: false, restoring: false, bound: false }),
  getters: {
    ready: state => state.connected && !state.restoring
  },
  actions: {
    connect() {
      const socket = getSocket()
      if (!this.bound) {
        this.bound = true
        socket.on('connect', () => {
          this.connected = true
          this.connecting = false
        })
        socket.on('disconnect', () => { this.connected = false })
        socket.on('connect_error', () => { this.connecting = false })
      }
      if (!socket.connected && !socket.active) {
        this.connecting = true
        connectSocket()
      }
    },
    async emit(event, data = {}) {
      // Stale score changes must never queue up for replay on reconnect.
      if (!this.ready || !getSocket().connected) throw new Error('正在恢复连接，请稍后再试')
      return emit(event, data)
    }
  }
})

import { defineStore } from 'pinia'
import { getSocket, connectSocket, disconnectSocket, emit } from '@/utils/socket.js'

export const useSocketStore = defineStore('socket', {
  state: () => ({
    connected: false,
    connecting: false,
    error: null
  }),

  actions: {
    connect() {
      if (this.connected || this.connecting) return
      this.connecting = true
      const s = connectSocket()

      s.on('connect', () => {
        this.connected = true
        this.connecting = false
        this.error = null
      })

      s.on('disconnect', () => {
        this.connected = false
      })

      s.on('connect_error', (err) => {
        this.connecting = false
        this.error = err.message
      })
    },

    disconnect() {
      disconnectSocket()
      this.connected = false
      this.connecting = false
    },

    async emit(event, data) {
      return emit(event, data)
    },

    on(event, handler) {
      getSocket().on(event, handler)
    },

    off(event, handler) {
      getSocket().off(event, handler)
    }
  }
})

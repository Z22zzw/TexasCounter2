import { io } from 'socket.io-client'

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:3000'

let socket = null

export function getSocket() {
  if (!socket) {
    socket = io(SOCKET_URL, {
      autoConnect: false,
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000
    })
  }
  return socket
}

export function connectSocket() {
  const s = getSocket()
  if (!s.connected) s.connect()
  return s
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect()
    socket = null
  }
}

// Promise-based emit wrapper
export function emit(event, data) {
  return new Promise((resolve, reject) => {
    const s = getSocket()
    const timeout = setTimeout(() => reject(new Error('请求超时')), 10000)
    s.emit(event, data, (response) => {
      clearTimeout(timeout)
      if (response?.ok) resolve(response)
      else reject(new Error(response?.error || '未知错误'))
    })
  })
}

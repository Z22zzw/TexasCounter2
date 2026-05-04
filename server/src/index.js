import express from 'express'
import cors from 'cors'
import { createServer } from 'http'
import { setupSocket } from './socket.js'
import { getHandHistory, getTransferHistory } from './db.js'

const PORT = process.env.PORT || 3000

const app = express()
app.use(cors())
app.use(express.json())

// Health check
app.get('/api/health', (_req, res) => res.json({ ok: true }))

// History REST endpoints
app.get('/api/rooms/:roomId/hands', (req, res) => {
  const hands = getHandHistory(req.params.roomId, 50)
  res.json({ ok: true, hands })
})

app.get('/api/rooms/:roomId/transfers', (req, res) => {
  const transfers = getTransferHistory(req.params.roomId, 100)
  res.json({ ok: true, transfers })
})

// Serve static client in production
if (process.env.NODE_ENV === 'production') {
  app.use(express.static('../client/dist/build/h5'))
}

const httpServer = createServer(app)
setupSocket(httpServer)

httpServer.listen(PORT, () => {
  console.log(`[server] Poker Scorer running on :${PORT}`)
})

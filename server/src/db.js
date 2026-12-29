import Database from 'better-sqlite3'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DB_PATH = path.join(__dirname, '..', 'data.db')

let db

export function getDb(filename = DB_PATH) {
  if (!db) {
    db = new Database(filename)
    db.pragma('journal_mode = WAL')
    db.pragma('foreign_keys = ON')
    initSchema()
  }
  return db
}

function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS hands (
      id TEXT PRIMARY KEY,
      room_id TEXT NOT NULL,
      hand_number INTEGER NOT NULL,
      pot_total INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'active',
      started_at INTEGER NOT NULL,
      ended_at INTEGER
    );

    CREATE TABLE IF NOT EXISTS actions (
      id TEXT PRIMARY KEY,
      hand_id TEXT NOT NULL,
      player_id TEXT NOT NULL,
      player_name TEXT NOT NULL,
      round TEXT NOT NULL,
      type TEXT NOT NULL,
      amount INTEGER NOT NULL DEFAULT 0,
      recorded_by TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      FOREIGN KEY (hand_id) REFERENCES hands(id)
    );

    CREATE TABLE IF NOT EXISTS transfers (
      id TEXT PRIMARY KEY,
      room_id TEXT NOT NULL,
      from_player_id TEXT NOT NULL,
      from_player_name TEXT NOT NULL,
      to_player_id TEXT NOT NULL,
      to_player_name TEXT NOT NULL,
      amount INTEGER NOT NULL,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS winners (
      id TEXT PRIMARY KEY,
      hand_id TEXT NOT NULL,
      player_id TEXT NOT NULL,
      player_name TEXT NOT NULL,
      share INTEGER NOT NULL,
      FOREIGN KEY (hand_id) REFERENCES hands(id)
    );

    CREATE INDEX IF NOT EXISTS idx_hands_room ON hands(room_id);
    CREATE INDEX IF NOT EXISTS idx_actions_hand ON actions(hand_id);
    CREATE INDEX IF NOT EXISTS idx_transfers_room ON transfers(room_id);
    CREATE INDEX IF NOT EXISTS idx_winners_hand ON winners(hand_id);
  `)
}

export function saveHand(hand) {
  const d = getDb()
  d.prepare(`INSERT OR REPLACE INTO hands (id, room_id, hand_number, pot_total, status, started_at, ended_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)`).run(
    hand.id, hand.roomId, hand.handNumber, hand.potTotal, hand.status, hand.startedAt, hand.endedAt
  )
}

export function saveAction(action) {
  const d = getDb()
  d.prepare(`INSERT OR REPLACE INTO actions (id, hand_id, player_id, player_name, round, type, amount, recorded_by, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
    action.id, action.handId, action.playerId, action.playerName,
    action.round, action.type, action.amount, action.recordedBy, action.createdAt
  )
}

export function saveTransfer(transfer) {
  const d = getDb()
  d.prepare(`INSERT OR REPLACE INTO transfers (id, room_id, from_player_id, from_player_name, to_player_id, to_player_name, amount, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)`).run(
    transfer.id, transfer.roomId, transfer.fromPlayerId, transfer.fromPlayerName,
    transfer.toPlayerId, transfer.toPlayerName, transfer.amount, transfer.createdAt
  )
}

export function saveWinners(handId, winners) {
  const d = getDb()
  const del = d.prepare('DELETE FROM winners WHERE hand_id = ?')
  const ins = d.prepare(`INSERT INTO winners (id, hand_id, player_id, player_name, share) VALUES (?, ?, ?, ?, ?)`)
  const tx = d.transaction((hid, ws) => {
    del.run(hid)
    for (const w of ws) {
      ins.run(w.id, hid, w.playerId, w.playerName, w.share)
    }
  })
  tx(handId, winners)
}

export function getNextHandNumber(roomId) {
  return getDb().prepare(
    'SELECT COALESCE(MAX(hand_number), 0) + 1 FROM hands WHERE room_id = ?'
  ).pluck().get(roomId)
}

// Live actions can be undone. Only the final ledger belongs in settled history,
// with the parent hand written before its foreign-key references.
export function saveSettledHand(hand) {
  getDb().transaction(() => {
    saveHand(hand)
    for (const action of hand.actions) saveAction(action)
    saveWinners(hand.id, hand.winners)
  })()
}

export function getHandHistory(roomId, limit = 50) {
  const d = getDb()
  const hands = d.prepare(
    'SELECT * FROM hands WHERE room_id = ? AND status = ? ORDER BY ended_at DESC LIMIT ?'
  ).all(roomId, 'settled', limit)

  for (const hand of hands) {
    hand.actions = d.prepare(
      'SELECT * FROM actions WHERE hand_id = ? ORDER BY created_at ASC'
    ).all(hand.id)
    hand.winners = d.prepare(
      'SELECT * FROM winners WHERE hand_id = ?'
    ).all(hand.id)
  }
  return hands
}

export function getTransferHistory(roomId, limit = 100) {
  const d = getDb()
  return d.prepare(
    'SELECT * FROM transfers WHERE room_id = ? ORDER BY created_at DESC LIMIT ?'
  ).all(roomId, limit)
}

import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { getDb } from '../src/db.js'
import * as rooms from '../src/rooms.js'

const db = getDb(':memory:')
after(() => db.close())

function client() {
  const socket = { data: {}, join() {}, to: () => ({ emit() {} }) }
  return (handler, data = {}) => {
    let response
    handler(socket, data, result => { response = result })
    return response
  }
}

function table() {
  const host = client()
  const { room, playerId } = host(rooms.handleCreateRoom, { playerName: '林' })
  client()(rooms.handleJoinRoom, { roomId: room.id, playerName: '南' })
  host(rooms.handleResetScores, { newInitialScore: 100 })
  return {
    host,
    bet: amount => host(rooms.handleRecordAction, { action: { playerId, type: 'bet', amount } }),
    settle: share => host(rooms.handleSettleHand, { winners: [{ playerId, playerName: '林', share }] })
  }
}

test('actions survive settlement in sequence, except for undone entries', () => {
  const { host, bet, settle } = table()
  for (const n of [1, 2, 3]) {
    assert.equal(host(rooms.handleStartHand).hand.handNumber, n)
    const removed = bet(5).action
    assert.equal(host(rooms.handleUndoAction, { actionId: removed.id }).potTotal, 0)
    const kept = bet(10).action
    assert.equal(host(rooms.handleGetHistory).hands.length, n - 1)
    host(rooms.handleEndHand)
    assert.equal(settle(10).players[0].score, 100)
    const hand = host(rooms.handleGetHistory).hands.find(h => h.hand_number === n)
    assert.deepEqual(hand.actions.map(a => a.id), [kept.id])
    assert.equal(hand.winners[0].share, 10)
  }
  assert.deepEqual(db.pragma('foreign_key_check'), [])
})

test('storage failure leaves the same hand available for a single payout on retry', () => {
  const { host, bet, settle } = table()
  host(rooms.handleStartHand)
  bet(15)
  host(rooms.handleEndHand)
  db.exec("CREATE TEMP TRIGGER fail BEFORE INSERT ON winners BEGIN SELECT RAISE(ABORT, 'test'); END")
  try {
    assert.equal(settle(15).ok, false)
    assert.deepEqual(host(rooms.handleGetHistory).hands, [])
  } finally {
    db.exec('DROP TRIGGER fail')
  }
  assert.equal(settle(15).players[0].score, 100)
  assert.equal(host(rooms.handleGetHistory).hands.length, 1)
})

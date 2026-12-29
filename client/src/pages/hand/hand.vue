<template>
  <view v-if="hand" class="frame">
    <view class="bar">
      <button class="link" @click="showRoom">‹ 房间</button>
      <ConnectionStatus />
      <button class="link" :disabled="busy || !sock.ready" @click="end">结束本局</button>
    </view>
    <view class="ticket">
      <view class="spread">
        <text class="muted">第 {{ hand.handNumber }} 局 · 当前奖池</text>
        <text class="suits" aria-hidden="true">♠ <text>♥ ♦</text> ♣</text>
      </view>
      <text class="figure" aria-live="polite">{{ points(hand.potTotal) }}</text>
      <view class="buttons stub">
        <button v-for="(name, round) in rounds" :key="round" class="round"
          :class="{ current: hand.currentRound === round }" :aria-pressed="hand.currentRound === round"
          :disabled="busy || !sock.ready" @click="change(round)">{{ name }}</button>
      </view>
    </view>
    <BetActionPanel />
    <HandTimeline />
  </view>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { storeToRefs } from 'pinia'
import { useRoomStore } from '@/stores/room.js'
import { useHandStore } from '@/stores/hand.js'
import { useSocketStore } from '@/stores/socket.js'
import { showRoom, notice, points, rounds, confirmAction } from '@/utils/display.js'
import ConnectionStatus from '@/components/ConnectionStatus.vue'
import BetActionPanel from '@/components/BetActionPanel.vue'
import HandTimeline from '@/components/HandTimeline.vue'

const room = useRoomStore()
const game = useHandStore()
const { hand } = storeToRefs(game)
const sock = useSocketStore()
const busy = ref(false)
onMounted(() => { if (!game.isActive) showRoom() })

async function change(round) {
  if (busy.value || hand.value.currentRound === round) return
  busy.value = true
  try {
    await room.send('change_round', { round })
  } catch (e) {
    notice(e.message)
  } finally {
    busy.value = false
  }
}
async function end() {
  if (busy.value) return
  busy.value = true
  const current = hand.value
  try {
    if (!await confirmAction('结束本局？', '进入结算后不能再记分或撤销。', '进入结算')) return
    if (game.isActive && current.id === hand.value.id) await room.send('end_hand')
  } catch (e) {
    notice(e.message)
  } finally {
    busy.value = false
  }
}
</script>

<style lang="scss" scoped>
.suits { font-family: Georgia, serif; letter-spacing: 2px; }
.suits text { color: var(--color-coral-light); }
.figure { font-size: var(--text-display-lg); margin-top: var(--space-xxs); }
.round { padding: 0; color: var(--color-dim); background: transparent; }
.current { color: var(--color-ink); background: var(--color-coral-light); }
@media (max-width: 360px) { .ticket { padding: var(--space-md); } }
</style>

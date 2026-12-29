<template>
  <view class="ledger">
    <view class="section">
      <text>本局流水</text>
      <text class="muted">{{ game.recentActions.length }} 笔</text>
    </view>
    <view v-if="!game.recentActions.length" class="empty panel muted">第一笔记分会出现在这里。</view>
    <view v-else class="panel entries">
      <view v-for="entry in game.recentActions" :key="entry.id" class="row item">
        <text class="tag">{{ rounds[entry.round] }}</text>
        <text class="grow">{{ entry.playerName }} · {{ actions[entry.type] }}</text>
        <text v-if="entry.amount" class="number">{{ points(entry.amount) }}</text>
        <button v-if="canUndo(entry)" class="link" :disabled="busy || !sock.ready" @click="undo(entry.id)">撤销</button>
      </view>
    </view>
    <text v-if="game.isActive && room.settings.allowUndoAction" class="muted space">仅可在 10 秒内撤销自己提交的记分。</text>
  </view>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useRoomStore } from '@/stores/room.js'
import { useHandStore } from '@/stores/hand.js'
import { useSocketStore } from '@/stores/socket.js'
import { actions, rounds, notice, points } from '@/utils/display.js'

defineOptions({ options: { styleIsolation: 'apply-shared' } })
const room = useRoomStore()
const game = useHandStore()
const sock = useSocketStore()
const busy = ref(false)
const now = ref(Date.now())
let clock
onMounted(() => { clock = setInterval(() => { now.value = Date.now() }, 1000) })
onUnmounted(() => clearInterval(clock))
function canUndo(entry) {
  return game.isActive && room.settings.allowUndoAction && entry.recordedBy === room.playerId &&
    now.value - entry.createdAt < 10000
}
async function undo(actionId) {
  if (busy.value) return
  busy.value = true
  try {
    await room.send('undo_action', { actionId })
  } catch (e) {
    notice(e.message)
  } finally {
    busy.value = false
  }
}
</script>

<style lang="scss" scoped>
.entries { padding: 0 var(--space-sm); }
.item { min-height: 55px; padding: var(--space-xxs) 0; font-size: var(--text-body-sm); }
.item + .item { border-top: 1px solid var(--color-hairline); }
.number { max-width: 32%; }
</style>

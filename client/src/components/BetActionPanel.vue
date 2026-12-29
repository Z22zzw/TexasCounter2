<template>
  <view v-if="game.hand">
    <view class="section">
      <text>为谁记分</text>
      <text class="muted">{{ room.players.length }} 人</text>
    </view>
    <view class="players">
      <button v-for="p in room.players" :key="p.id" class="choice player" :class="{ current: p.id === selectedId }"
        :aria-pressed="p.id === selectedId" @click="choose(p.id)">
        <text class="player-name">{{ p.name }}{{ p.id === room.playerId ? '（我）' : '' }}</text>
        <text class="number score">{{ points(p.score) }}</text>
        <text class="muted">已投 {{ points(spent[p.id] || 0) }}</text>
      </button>
    </view>
    <view v-if="player" class="panel space">
      <view class="choices">
        <button v-for="(name, type) in actions" :key="type" class="choice"
          :class="{ chosen: action === type }" :aria-pressed="action === type"
          :disabled="busy" @click="selectAction(type)">{{ name }}</button>
      </view>
      <template v-if="needsAmount && action !== 'all_in'">
        <view class="spread">
          <label for="amount" class="label">本次积分</label>
          <text class="muted">可用 {{ points(player.score) }}</text>
        </view>
        <input id="amount" v-model="amount" type="number" class="field number" placeholder="输入正整数或点选下方分数" @confirm="submit" />
        <QuickAmounts v-model="amount" :amounts="room.settings.potQuickAmounts" :disabled="busy" :limit="player.score" />
      </template>
      <text v-if="needsAmount && Number(value) > player.score" class="warning">可用积分不足</text>
      <text v-if="needsAmount && player.score === 0" class="muted space">当前可用积分为 0，房主可在积分榜调分。</text>
      <text v-if="error" class="warning" role="alert">{{ error }}</text>
      <button class="primary space submit" :disabled="!valid || !sock.ready || busy" @click="submit">
        {{ player.name }} · 确认{{ actions[action] }}{{ value ? ' ' + points(value) : '' }}
      </button>
    </view>
  </view>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useRoomStore } from '@/stores/room.js'
import { useHandStore } from '@/stores/hand.js'
import { useSocketStore } from '@/stores/socket.js'
import { confirmAction, whole, actions, points } from '@/utils/display.js'
import QuickAmounts from './QuickAmounts.vue'

defineOptions({ options: { styleIsolation: 'apply-shared' } })
const room = useRoomStore()
const game = useHandStore()
const sock = useSocketStore()
const selectedId = ref(room.playerId)
const player = computed(() => room.players.find(p => p.id === selectedId.value))
const spent = computed(() => {
  const totals = {}
  for (const item of game.hand?.actions || []) {
    totals[item.playerId] = (totals[item.playerId] || 0) + item.amount
  }
  return totals
})
const action = ref('bet')
const amount = ref('')
const error = ref('')
const busy = ref(false)
const needsAmount = computed(() => !['check', 'fold'].includes(action.value))
const value = computed(() => action.value === 'all_in' ? player.value?.score : needsAmount.value ? Number(amount.value) : 0)
const valid = computed(() => game.isActive && player.value &&
  (!needsAmount.value || (whole(value.value) && value.value <= player.value.score)))
watch(() => game.hand?.currentRound, () => selectAction('bet'))

function choose(id) {
  selectedId.value = id
  selectAction('bet')
}
function selectAction(type) {
  action.value = type
  amount.value = ''
  error.value = ''
}
async function submit() {
  if (busy.value || !valid.value) return
  const entry = { playerId: selectedId.value, amount: value.value, type: action.value, round: game.hand.currentRound }
  const threshold = room.settings.largeActionThreshold
  busy.value = true
  error.value = ''
  try {
    if (entry.type === 'all_in' || (threshold > 0 && entry.amount >= threshold)) {
      const description = player.value.name + ' 将' + actions[entry.type] + ' ' + points(entry.amount) + ' 分。'
      if (!await confirmAction('确认本次记分？', description, '确认记分')) return
    }
    if (!game.isActive || entry.round !== game.hand.currentRound) throw new Error('轮次已变化，请重新确认')
    await room.send('record_action', { action: entry })
    selectAction('bet')
  } catch (e) {
    error.value = e.message
  } finally {
    busy.value = false
  }
}
</script>

<style lang="scss" scoped>
.players { display: grid; grid-template-columns: repeat(auto-fit, minmax(96px, 1fr)); gap: var(--space-xs); }
.player { flex-direction: column; padding: var(--space-sm) var(--space-xs); }
.player-name, .score { max-width: 100%; word-break: break-all; }
.score { font-size: var(--text-title-lg); }
.player.current { border-color: var(--color-action); color: var(--color-action); background: var(--color-coral-tint); box-shadow: 0 0 0 1px var(--color-action); }
.player.current .muted { color: var(--color-action); }
.choices { display: grid; grid-template-columns: repeat(3, 1fr); gap: var(--space-xs); }
.submit { word-break: break-all; }
</style>

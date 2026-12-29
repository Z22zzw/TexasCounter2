<template>
  <view>
    <view class="ticket">
      <text class="muted">待分配奖池</text>
      <text class="figure">{{ points(potTotal) }}</text>
      <view class="spread stub">
        <text class="muted">已选 {{ selected.length }} 人</text>
        <text class="number remaining" aria-live="polite">{{ status }}</text>
      </view>
    </view>
    <template v-if="potTotal">
      <view class="section">
        <text>选择获胜者</text>
        <button class="link" :disabled="!selected.length || busy" @click="split">均分奖池</button>
      </view>
      <view class="panel list">
        <view v-for="player in players" :key="player.id" class="row line">
          <button class="choose grow" :class="{ winner: shares[player.id] != null }"
            :aria-pressed="shares[player.id] != null" :disabled="busy" @click="toggle(player.id)">
            <text class="tick">{{ shares[player.id] != null ? '✓' : '' }}</text>
            <text class="grow">{{ player.name }}{{ player.isConnected ? '' : '（离线）' }}</text>
          </button>
          <input v-if="shares[player.id] != null" v-model="shares[player.id]" class="field number allocation"
            :aria-label="player.name + '分得的积分'" type="number" :disabled="busy" />
          <text v-else class="muted">未选</text>
        </view>
      </view>
      <text class="muted space">可多选，点选后自动均分，也可以单独修改。余分按选择顺序依次分配。</text>
    </template>
    <text v-else class="muted empty">本局奖池为空，确认后将直接存入牌局记录。</text>
    <text v-if="error" class="warning">{{ error }}</text>
    <button class="primary space" :disabled="!valid || busy || offline" @click="confirm">{{ potTotal ? '确认分配' : '完成本局' }}</button>
  </view>
</template>

<script setup>
import { computed, ref } from 'vue'
import { points, whole, confirmAction } from '@/utils/display.js'
defineOptions({ options: { styleIsolation: 'apply-shared' } })
const props = defineProps({
  potTotal: { type: Number, required: true },
  players: { type: Array, required: true },
  busy: Boolean, offline: Boolean, error: String
})
const emit = defineEmits(['confirm'])
const shares = ref({})
const selected = computed(() => Object.keys(shares.value))
const left = computed(() => props.potTotal - Object.values(shares.value).reduce((sum, n) => sum + Number(n), 0))
const valid = computed(() => left.value === 0 && selected.value.every(id =>
  props.players.some(p => p.id === id) && whole(shares.value[id])))
const status = computed(() => {
  if (!Number.isFinite(left.value)) return '请输入整数'
  if (left.value === 0) return valid.value ? '已分配完毕' : '每人至少 1 分'
  return (left.value > 0 ? '还剩 ' : '超出 ') + points(Math.abs(left.value)) + ' 分'
})

function toggle(id) {
  if (shares.value[id] == null) shares.value[id] = ''
  else delete shares.value[id]
  split()
}

function split() {
  const count = selected.value.length
  if (!count) return
  const base = Math.floor(props.potTotal / count)
  const remainder = props.potTotal % count
  selected.value.forEach((id, i) => {
    shares.value[id] = String(base + (i < remainder ? 1 : 0))
  })
}

async function confirm() {
  if (!valid.value || props.busy) return
  const winners = selected.value.map(id => ({
    playerId: id,
    playerName: props.players.find(p => p.id === id).name,
    share: Number(shares.value[id])
  }))
  const summary = winners.map(w => w.playerName + ' +' + points(w.share)).join('，')
  if (await confirmAction('完成结算？', (summary || '本局没有奖池积分') + '。结算后无法修改。', '确认结算')) {
    emit('confirm', winners)
  }
}
</script>

<style lang="scss" scoped>
.figure { margin-top: var(--space-xs); }
.remaining { color: var(--color-coral-light); }
.list { padding: 0 var(--space-md); }
.line { min-height: 72px; }
.line + .line { border-top: 1px solid var(--color-hairline); }
button.choose { padding: 0; text-align: left; background: transparent; font-size: var(--text-title-sm); gap: var(--space-sm); }
.tick { width: 24px; line-height: 22px; height: 24px; border-radius: var(--rounded-sm); text-align: center; border: 1px solid var(--color-paper-line); color: var(--color-paper); }
.winner .tick { background: var(--color-teal-ink); border-color: var(--color-teal-ink); }
.allocation { width: 38%; text-align: right; }
</style>

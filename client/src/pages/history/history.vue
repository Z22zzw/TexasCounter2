<template>
  <view class="frame">
    <view class="bar">
      <button class="link" @click="showRoom">‹ 房间</button>
      <text>历史记录</text>
      <button class="link" :disabled="loading || !sock.ready" @click="load">刷新</button>
    </view>
    <view class="switcher">
      <button :class="{ selected: !direct }" @click="direct = false">牌局记录</button>
      <button :class="{ selected: direct }" @click="direct = true">直转记录</button>
    </view>
    <view v-if="loading || error" class="empty muted">
      {{ loading ? '正在读取记录…' : error }}
      <button v-if="error" class="link" @click="load">重试</button>
    </view>
    <template v-else-if="direct">
      <text v-if="!transfers.length" class="empty muted">暂无积分直转记录。</text>
      <view v-for="t in transfers" :key="t.id" class="panel spread space">
        <view class="grow">
          <text>{{ t.from_player_name }} → {{ t.to_player_name }}</text>
          <text class="muted">{{ date(t.created_at) }}</text>
        </view>
        <text class="number">{{ points(t.amount) }} 分</text>
      </view>
    </template>
    <template v-else>
      <text v-if="!hands.length" class="empty muted">每一局结算后会出现在这里。</text>
      <view v-for="hand in hands" :key="hand.id" class="panel space">
        <view class="spread">
          <text class="heading">第 {{ hand.hand_number }} 局</text>
          <text class="muted">{{ date(hand.ended_at || hand.started_at) }}</text>
        </view>
        <text class="muted">奖池 {{ points(hand.pot_total) }} 分</text>
        <view v-for="winner in hand.winners" :key="winner.id" class="spread positive space">
          <text class="grow">{{ winner.player_name }}</text>
          <text class="number">+{{ points(winner.share) }}</text>
        </view>
        <button v-if="hand.actions.length" class="link toggle" :aria-expanded="selected === hand.id"
          @click="selected = selected === hand.id ? '' : hand.id">
          {{ selected === hand.id ? '收起流水' : '查看流水（' + hand.actions.length + '）' }}
        </button>
        <template v-if="selected === hand.id">
          <view v-for="item in hand.actions" :key="item.id" class="row entry">
            <text class="tag">{{ rounds[item.round] }}</text>
            <text class="grow">{{ item.player_name }} · {{ actions[item.type] }}</text>
            <text v-if="item.amount" class="number">{{ points(item.amount) }}</text>
          </view>
        </template>
      </view>
    </template>
  </view>
</template>

<script setup>
import { onMounted, ref, watch } from 'vue'
import { useSocketStore } from '@/stores/socket.js'
import { useRoomStore } from '@/stores/room.js'
import { showRoom, points, actions, rounds } from '@/utils/display.js'

const room = useRoomStore()
const sock = useSocketStore()
const direct = ref(false)
const selected = ref('')
const hands = ref([])
const transfers = ref([])
const error = ref('')
const loading = ref(false)

function date(timestamp) {
  const d = new Date(timestamp)
  const pad = value => String(value).padStart(2, '0')
  return (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + pad(d.getHours()) + ':' + pad(d.getMinutes())
}
onMounted(() => room.roomId ? load() : showRoom())
watch(() => sock.ready, ready => { if (ready) load() })
async function load() {
  if (loading.value) return
  error.value = ''
  loading.value = true
  try {
    const result = await sock.emit('get_history')
    hands.value = result.hands
    transfers.value = result.transfers
  } catch (e) {
    error.value = e.message
  } finally {
    loading.value = false
  }
}
</script>

<style lang="scss" scoped>
.entry { border-top: 1px solid var(--color-hairline); padding: var(--space-sm) 0; font-size: var(--text-body-sm); }
.toggle { margin-top: var(--space-xs); padding: 0; }
.number { max-width: 46%; }
</style>

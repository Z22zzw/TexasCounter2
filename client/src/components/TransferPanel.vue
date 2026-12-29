<template>
  <BottomSheet title="转出积分" :busy="busy" @close="emit('close')">
    <view class="spread"><text>从 {{ room.myPlayer.name }} 转出</text><text class="muted">可用 {{ points(balance) }}</text></view>
    <text class="label">转给谁</text>
    <view class="row wrap">
      <button v-for="player in others" :key="player.id" class="choice"
        :class="{ chosen: selected === player.id }" :aria-pressed="selected === player.id" @click="selected = player.id">
        {{ player.name }}{{ player.isConnected ? '' : '（离线）' }}
      </button>
    </view>
    <text v-if="!others.length" class="muted">需要其他玩家加入后才能直转。</text>
    <label for="transfer-points" class="label">转出积分</label>
    <input id="transfer-points" v-model="amount" class="field number" type="number" placeholder="输入正整数" />
    <QuickAmounts v-model="amount" :amounts="room.settings.transferQuickAmounts" :limit="balance" />
    <text v-if="amount && Number(amount) > balance" class="warning">可用积分不足</text>
    <text v-if="error" class="warning" role="alert">{{ error }}</text>
    <button class="primary space" :disabled="!valid || busy || !sock.ready" @click="transfer">
      {{ to ? '转给 ' + to.name : '请先选择接收人' }}
    </button>
  </BottomSheet>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useRoomStore } from '@/stores/room.js'
import { useSocketStore } from '@/stores/socket.js'
import { points, whole, notice, confirmAction } from '@/utils/display.js'
import BottomSheet from './BottomSheet.vue'
import QuickAmounts from './QuickAmounts.vue'

defineOptions({ options: { styleIsolation: 'apply-shared' } })
const emit = defineEmits(['close'])
const room = useRoomStore()
const sock = useSocketStore()
const amount = ref('')
const selected = ref('')
const busy = ref(false)
const error = ref('')
const balance = computed(() => room.myPlayer.score)
const others = computed(() => room.players.filter(p => p.id !== room.playerId))
const to = computed(() => others.value.find(p => p.id === selected.value))
const valid = computed(() => to.value && whole(amount.value) && Number(amount.value) <= balance.value)

async function transfer() {
  if (busy.value || !valid.value) return
  busy.value = true
  error.value = ''
  const data = { toPlayerId: selected.value, amount: Number(amount.value) }
  try {
    if (!await confirmAction('确认直转？', '将 ' + points(data.amount) + ' 分转给 ' + to.value.name + '，完成后无法撤销。', '确认转出')) return
    await room.send('make_transfer', data)
    emit('close')
    notice('积分已转出')
  } catch (e) {
    error.value = e.message
  } finally {
    busy.value = false
  }
}
</script>

<style lang="scss" scoped>
.choice { max-width: 100%; word-break: break-all; }
</style>

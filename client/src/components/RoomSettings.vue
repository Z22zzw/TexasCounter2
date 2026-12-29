<template>
  <BottomSheet title="房间设置" :busy="busy" @close="emit('close')">
    <text class="label first">记分方式</text>
    <view class="switcher">
      <button v-for="(label, key) in modes" :key="key" :class="{ selected: form.mode === key }"
        :aria-pressed="form.mode === key" :disabled="!room.isHost || !!game.hand" @click="form.mode = key">{{ label }}</button>
    </view>
    <text v-if="!room.isHost" class="muted space">只有房主可以修改设置。</text>
    <text v-else-if="game.hand" class="muted space">当前牌局结算后可切换记分方式。</text>
    <view v-for="field in fields" :key="field.key" class="spread setting">
      <label :for="field.key" class="grow">{{ field.label }}</label>
      <input :id="field.key" v-model="form[field.key]" type="number" class="field number short" :disabled="!room.isHost" />
    </view>
    <text class="muted">上限和确认阈值填 0 表示不限制。已在房间的成员需在积分榜单独调整或重置。</text>
    <view class="spread setting">
      <text class="grow">允许撤销记分（10 秒内）</text>
      <switch :checked="form.allowUndoAction" :disabled="!room.isHost" @change="form.allowUndoAction = $event.detail.value" />
    </view>
    <text class="muted">直转记录暂不支持撤销，转出前会再次确认。</text>
    <view v-for="list in lists" :key="list.key">
      <text class="label">{{ list.label }}</text>
      <view class="row wrap">
        <button v-for="(value, index) in form[list.key]" :key="value" class="choice number"
          :aria-label="room.isHost ? '移除 ' + value : String(value)" :disabled="!room.isHost" @click="form[list.key].splice(index, 1)">
          {{ points(value) }}{{ room.isHost ? ' ×' : '' }}
        </button>
      </view>
      <view v-if="room.isHost" class="row space">
        <input v-model="list.next" type="number" class="field grow" :aria-label="list.label" placeholder="输入新的快选值" @confirm="add(list)" />
        <button :disabled="!whole(list.next) || form[list.key].includes(Number(list.next))" @click="add(list)">添加</button>
      </view>
    </view>
    <text v-if="error" class="warning">{{ error }}</text>
    <button v-if="room.isHost" class="primary space" :disabled="busy || !valid || !sock.ready" @click="save">保存设置</button>
  </BottomSheet>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRoomStore } from '@/stores/room.js'
import { useSocketStore } from '@/stores/socket.js'
import { useHandStore } from '@/stores/hand.js'
import { modes, whole, notice, points } from '@/utils/display.js'
import BottomSheet from './BottomSheet.vue'

defineOptions({ options: { styleIsolation: 'apply-shared' } })
const emit = defineEmits(['close'])
const room = useRoomStore()
const sock = useSocketStore()
const game = useHandStore()
const form = ref(JSON.parse(JSON.stringify(room.settings)))
const fields = [
  { key: 'initialScore', label: '新玩家初始积分' },
  { key: 'minScore', label: '最低积分' },
  { key: 'roundLimit', label: '每人单轮上限' },
  { key: 'handLimit', label: '每人单局上限' },
  { key: 'largeActionThreshold', label: '大额确认阈值' }
]
const lists = ref([
  { key: 'potQuickAmounts', label: '奖池快选积分', next: '' },
  { key: 'transferQuickAmounts', label: '直转快选积分', next: '' }
])
const busy = ref(false)
const error = ref('')
const valid = computed(() => fields.every(f => whole(form.value[f.key], true)))
function add(list) {
  const amount = Number(list.next)
  const values = form.value[list.key]
  if (!whole(list.next) || values.includes(amount)) return
  values.push(amount)
  values.sort((a, b) => a - b)
  list.next = ''
}
async function save() {
  if (!valid.value || busy.value) return
  busy.value = true
  try {
    const settings = { ...form.value }
    for (const field of fields) settings[field.key] = Number(settings[field.key])
    await room.send('update_settings', { settings })
    emit('close')
    notice('设置已保存')
  } catch (e) {
    error.value = e.message
  } finally {
    busy.value = false
  }
}
</script>

<style lang="scss" scoped>
.first { margin-top: 0; }
.setting { margin: var(--space-sm) 0; }
.short { width: 41%; height: 44px; text-align: right; }
</style>

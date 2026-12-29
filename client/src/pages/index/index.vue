<template>
  <view class="frame home">
    <view class="entry">
      <view class="cover">
        <view class="spread mast">
          <text class="suits" aria-hidden="true">♠ <text>♥ ♦</text> ♣</text>
          <ConnectionStatus />
        </view>
        <view class="illustration"><ChipStacks /></view>
        <text class="title">牌局计分</text>
        <text class="muted">线下德州扑克 · 多人同步记分</text>
      </view>
      <view class="form">
        <view class="switcher">
          <button :class="{ selected: !join }" :aria-pressed="!join" @click="switchMode(false)">新建牌局</button>
          <button :class="{ selected: join }" :aria-pressed="join" @click="switchMode(true)">加入牌局</button>
        </view>
        <label class="label" for="nickname">你的昵称</label>
        <input id="nickname" v-model="nickname" class="field" maxlength="12" placeholder="朋友们怎么称呼你？" @confirm="submit()" />
        <template v-if="join">
          <label class="label" for="room-number">房间号</label>
          <input id="room-number" v-model="number" class="field number" type="number" maxlength="6"
            placeholder="输入 6 位数字" @confirm="submit()" />
        </template>
        <text v-if="error" class="warning" role="alert">{{ error }}</text>
        <button class="primary submit" :disabled="!valid || busy || !sock.ready" @click="submit()">
          {{ busy ? '正在进入…' : join ? '加入房间' : '创建房间' }}
        </button>
        <button v-if="lastRoom && lastPlayer" class="link resume" :disabled="busy || !sock.ready" @click="submit(true)">
          回到上次的房间 <text class="number">{{ lastRoom }}</text> ›
        </button>
        <text v-else class="muted help">{{ !sock.ready ? '等待连接，恢复后即可进入。' : join ? '房间号由房主分享给你。' : '建房后，把六位房间号分享给朋友。' }}</text>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useSocketStore } from '@/stores/socket.js'
import { useRoomStore } from '@/stores/room.js'
import { getNickname, getLastRoom, getLastPlayerId } from '@/utils/storage.js'
import ConnectionStatus from '@/components/ConnectionStatus.vue'
import ChipStacks from '@/components/ChipStacks.vue'

const sock = useSocketStore()
const room = useRoomStore()
const nickname = ref(getNickname())
const number = ref('')
const lastRoom = getLastRoom()
const lastPlayer = getLastPlayerId()
const error = ref('')
const busy = ref(false)
const join = ref(false)
const valid = computed(() => !!nickname.value.trim() && (!join.value || /^\d{6}$/.test(number.value)))

onMounted(() => sock.connect())

function switchMode(value) {
  if (busy.value) return
  join.value = value
  error.value = ''
}

async function submit(resume = false) {
  if (busy.value || !sock.ready || (!resume && !valid.value)) return
  busy.value = true
  error.value = ''
  try {
    if (resume) await room.restore()
    else await room.enter(join.value ? 'join_room' : 'create_room', {
      playerName: nickname.value.trim(), roomId: String(number.value)
    })
    uni.redirectTo({ url: '/pages/room/room' })
  } catch (e) {
    error.value = e.message
  } finally {
    busy.value = false
  }
}
</script>

<style lang="scss" scoped>
.home { display: flex; align-items: center; justify-content: center; min-height: 100vh; max-width: 960px; }
.entry { width: 100%; max-width: 438px; padding: var(--space-sm) var(--space-xs); }
.cover { text-align: center; }
.mast { border-bottom: 1px solid var(--color-hairline); padding-bottom: var(--space-sm); }
.suits { font: var(--text-title-lg)/1 Georgia, serif; letter-spacing: 2px; }
.suits text { color: var(--color-action); }
.illustration { margin: var(--space-xxl) 0 var(--space-lg); }
.title { display: block; font: 700 var(--text-display-md)/1.4 var(--font-display); letter-spacing: 1px; }
.cover .muted { margin-top: var(--space-xxs); }
.form { margin-top: var(--space-xl); }
.submit { margin-top: var(--space-lg); }
.help, .resume { margin-top: var(--space-sm); text-align: center; }
.resume { width: 100%; }
@media (max-height: 675px) {
  .illustration { margin: 0; height: 126px; transform: scale(.76); }
  .form, .submit { margin-top: var(--space-md); }
  .title { font-size: var(--text-display-sm); }
}
@media (min-width: 820px) {
  .entry { display: flex; align-items: center; max-width: none; padding: var(--space-xxl); border-radius: var(--rounded-xl); border: 1px solid var(--color-hairline); background: var(--color-paper); }
  .cover, .form { flex: 1; min-width: 0; }
  .cover { padding-right: var(--space-xxl); border-right: 1px dashed var(--color-paper-line); }
  .form { margin: 0 0 0 var(--space-xxl); }
  .illustration { margin: var(--space-xxl) 0 var(--space-xl); transform: scale(1.16); }
  .title { font-size: var(--text-display-lg); }
}
</style>

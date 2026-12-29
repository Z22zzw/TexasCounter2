<template>
  <view v-if="room.settings && room.myPlayer" class="frame">
    <view class="bar">
      <ConnectionStatus />
      <view class="row">
        <button class="link" @click="history">历史记录</button>
        <button class="link" @click="sheet = 'settings'">设置</button>
      </view>
    </view>
    <view class="ticket">
      <view class="spread">
        <view class="grow">
          <text class="muted">房间号</text>
          <text class="figure code">{{ room.roomId }}</text>
        </view>
        <button class="copy" @click="copy">复制房号</button>
      </view>
      <view class="spread stub">
        <view class="grow">
          <text class="muted">我的积分</text>
          <text class="number balance">{{ points(room.myPlayer.score) }}</text>
        </view>
        <text class="muted">{{ modes[room.settings.mode] }}模式</text>
      </view>
    </view>
    <view class="section">
      <text>积分榜</text>
      <text class="muted">{{ room.connectedPlayers.length }} / {{ room.players.length }} 人在线</text>
    </view>
    <view class="panel board">
      <view v-for="player in room.sortedPlayers" :key="player.id" class="line">
        <PlayerCard :player="player" @adjust="adjust" />
      </view>
    </view>
    <view v-if="room.isHost" class="spread options">
      <button class="link" :disabled="!!hand" @click="reset">{{ noScores ? '设置起始分' : '重置积分' }}</button>
      <text class="muted grow tip">{{ hand ? '结算后可以重置' : '点 ± 单独调分' }}</text>
    </view>
    <view v-if="!hand && room.players.length === 1" class="muted space">把房间号发给朋友，至少两人就能开始。</view>
    <view v-else-if="!hand && noScores" class="muted space">{{ room.isHost ? '先设置起始分，就可以开始记分了。' : '等房主分配积分后就能开始记分。' }}</view>
    <view v-if="hand" class="spread live space">
      <text class="grow">第 {{ hand.handNumber }} 局 · {{ game.pendingSettlement ? '待结算' : rounds[hand.currentRound] }}</text>
      <text class="number">奖池 {{ points(hand.potTotal) }}</text>
    </view>
    <view class="buttons space">
      <button v-if="hand" class="primary" @click="enterHand">{{ game.pendingSettlement ? '继续结算' : '回到牌局' }}</button>
      <button v-else-if="room.settings.mode !== 'transfer_only'" class="primary"
        :disabled="busy || !sock.ready || room.players.length < 2" @click="start">开始新一局</button>
      <button v-if="room.settings.mode !== 'pot_only'" class="transfer" :disabled="!sock.ready || room.players.length < 2" @click="sheet = 'transfer'">积分直转</button>
    </view>
    <button class="link leave" :disabled="busy" @click="leave">退出房间</button>

    <TransferPanel v-if="sheet === 'transfer'" @close="close" />
    <RoomSettings v-if="sheet === 'settings'" @close="close" />
    <BottomSheet v-if="sheet === 'adjust' || sheet === 'reset'" :busy="busy"
      :title="target ? '调整 ' + target.name + ' 的积分' : '设置全员起始分'" @close="close">
      <view v-if="target" class="switcher">
        <button :class="{ selected: !subtract }" @click="subtract = false">加分</button>
        <button :class="{ selected: subtract }" @click="subtract = true">减分</button>
      </view>
      <text v-else class="muted">重置所有成员的积分，并作为新加入玩家的起始分。</text>
      <label class="label" for="score">{{ target ? '调整分数' : '每人起始分' }}</label>
      <input id="score" v-model="amount" class="field number" type="number" placeholder="输入整数" />
      <QuickAmounts v-model="amount" :amounts="room.settings.transferQuickAmounts" />
      <view v-if="target" class="spread space">
        <text>当前 {{ points(target.score) }}</text>
        <text v-if="valid" class="number">调整后 {{ points(target.score + delta) }}</text>
      </view>
      <text v-if="error" class="warning">{{ error }}</text>
      <button class="primary space" :disabled="!valid || busy || !sock.ready" @click="saveScore">{{ target ? '确认调整' : '设置起始分' }}</button>
    </BottomSheet>
  </view>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useSocketStore } from '@/stores/socket.js'
import { useRoomStore } from '@/stores/room.js'
import { useHandStore } from '@/stores/hand.js'
import { confirmAction, points, rounds, modes, whole, notice, showRoom } from '@/utils/display.js'
import PlayerCard from '@/components/PlayerCard.vue'
import BottomSheet from '@/components/BottomSheet.vue'
import ConnectionStatus from '@/components/ConnectionStatus.vue'
import QuickAmounts from '@/components/QuickAmounts.vue'
import TransferPanel from '@/components/TransferPanel.vue'
import RoomSettings from '@/components/RoomSettings.vue'

const room = useRoomStore()
const sock = useSocketStore()
const game = useHandStore()
const { hand } = storeToRefs(game)
const sheet = ref('')
const amount = ref('')
const subtract = ref(false)
const targetId = ref('')
const error = ref('')
const busy = ref(false)
const noScores = computed(() => room.players.every(p => p.score === 0))
const target = computed(() => room.players.find(p => p.id === targetId.value))
const delta = computed(() => Number(amount.value) * (subtract.value ? -1 : 1))
const valid = computed(() => sheet.value === 'reset'
  ? !hand.value && whole(amount.value, true)
  : !!target.value && whole(amount.value) && Number.isSafeInteger(target.value.score + delta.value))

let unbind
onMounted(() => {
  if (!room.roomId) return home()
  unbind = room.listen(recover)
  if (!sock.connected) sock.connect()
})
onUnmounted(() => unbind?.())

async function recover() {
  try {
    await room.restore()
  } catch (e) {
    notice(e.message)
    home()
  }
}
function home() {
  uni.reLaunch({ url: '/pages/index/index' })
}

// This page stays mounted below the hand. One listener controls navigation
// for remote changes, command acknowledgements and restored snapshots.
watch(() => hand.value?.status, (status, previous) => {
  if (!room.roomId) return
  const pages = getCurrentPages()
  const route = pages[pages.length - 1]?.route
  if (status === 'active' && route === 'pages/room/room' && !sheet.value) enterHand()
  // A reconnect can skip the previous settlement and land in the next hand.
  if (status === 'active' && route === 'pages/settlement/settlement') {
    uni.redirectTo({ url: '/pages/hand/hand' })
  }
  if (status === 'ended' && route === 'pages/hand/hand') {
    uni.redirectTo({ url: '/pages/settlement/settlement' })
  }
  if (!status && previous && (route === 'pages/hand/hand' || route === 'pages/settlement/settlement')) {
    showRoom()
    notice('本局已结算')
  }
})

function close() {
  sheet.value = ''
  error.value = ''
  targetId.value = ''
}
watch(() => target.value?.id, id => {
  if (sheet.value === 'adjust' && !id) close()
})
function adjust(player) {
  targetId.value = player.id
  subtract.value = false
  amount.value = ''
  sheet.value = 'adjust'
}
function reset() {
  targetId.value = ''
  amount.value = room.settings.initialScore ? String(room.settings.initialScore) : ''
  sheet.value = 'reset'
}
async function saveScore() {
  if (!valid.value || busy.value) return
  busy.value = true
  try {
    if (sheet.value === 'adjust') {
      await room.send('add_score', { playerId: target.value.id, amount: delta.value })
    } else {
      const score = Number(amount.value)
      if (!await confirmAction('重置全员积分？', '每人的现有积分都会改为 ' + points(score) + '，无法撤销。', '确认重置')) return
      if (game.hand) throw new Error('请先结算当前牌局')
      await room.send('reset_scores', { newInitialScore: score })
    }
    close()
    notice('积分已更新')
  } catch (e) {
    error.value = e.message
  } finally {
    busy.value = false
  }
}
function copy() {
  uni.setClipboardData({ data: room.roomId, fail: () => notice('无法复制，请手动分享六位房间号') })
}
function history() {
  uni.navigateTo({ url: '/pages/history/history' })
}
function enterHand() {
  uni.navigateTo({ url: game.pendingSettlement ? '/pages/settlement/settlement' : '/pages/hand/hand' })
}
async function start() {
  if (busy.value || hand.value) return
  busy.value = true
  try {
    await room.send('start_hand')
  } catch (e) {
    notice(e.message)
  } finally {
    busy.value = false
  }
}
async function leave() {
  const others = room.players.filter(p => p.id !== room.playerId)
  const next = room.isHost && (others.find(p => p.isConnected) || others[0])
  const warning = next ? '房主将转交给 ' + next.name + '。' : '将离开本房间。'
  if (await confirmAction('退出房间？', warning + (hand.value ? '本局记录会保留。' : ''), '退出')) {
    room.leave(next?.id)
    home()
  }
}
</script>

<style lang="scss" scoped>
.code { letter-spacing: 2px; }
.copy { background: var(--color-plate); color: var(--color-on-dark); border: 1px solid var(--color-rule-dark); }
.balance { color: var(--color-coral-light); font-size: var(--text-title-lg); }
.board { padding: 0 var(--space-md); }
.line + .line { border-top: 1px solid var(--color-hairline); }
.options { margin-top: var(--space-xxs); }
.tip { text-align: right; }
.live { padding: var(--space-sm); font-size: var(--text-body-sm); background: var(--color-mint); color: var(--color-teal-ink); border-radius: var(--rounded-md); }
.transfer { min-height: 52px; font-size: var(--text-title-sm); }
button.leave { margin: var(--space-sm) auto 0; color: var(--color-muted); }
</style>

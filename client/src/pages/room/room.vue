<template>
  <div class="room">
    <ConnectionStatus />

    <!-- Top bar -->
    <div class="room-topbar safe-area-top">
      <div class="room-topbar__left">
        <div class="room-topbar__roomid">#{{ room.roomId }}</div>
        <button class="room-topbar__copy" @click="copyRoomId">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <rect x="5" y="5" width="9" height="9" rx="1.5" stroke="currentColor" stroke-width="1.5"/>
            <path d="M3 11V3h8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
          </svg>
        </button>
      </div>
      <div class="room-topbar__right">
        <button class="room-topbar__icon" @click="showHistory = true">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <circle cx="10" cy="10" r="8" stroke="currentColor" stroke-width="1.5"/>
            <path d="M10 6v4l3 2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
          </svg>
        </button>
        <button class="room-topbar__icon" @click="showSettings = true">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <circle cx="10" cy="10" r="3" stroke="currentColor" stroke-width="1.5"/>
            <path d="M10 1v3m0 12v3M1 10h3m12 0h3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
          </svg>
        </button>
      </div>
    </div>

    <!-- Scoreboard -->
    <div class="room-scoreboard">
      <div class="room-section-label">积分榜</div>
      <PlayerCard
        v-for="(p, i) in room.sortedPlayers"
        :key="p.id"
        :player="p"
        :is-host="p.id === room.hostId"
        :selected="p.id === room.playerId"
      >
        <template v-if="room.isHost" #extra>
          <button class="room-score-btn room-score-btn--add" @click.stop="quickAddScore(p)">+</button>
          <button class="room-score-btn room-score-btn--sub" @click.stop="quickSubScore(p)">-</button>
        </template>
      </PlayerCard>
    </div>

    <!-- Active hand banner -->
    <div v-if="room.currentHand" class="room-hand-active">
      <div class="room-hand-active__info">
        <span class="room-hand-active__label">第 {{ room.currentHand.handNumber }} 局进行中</span>
        <span class="room-hand-active__pot">奖池 {{ room.currentHand.potTotal.toLocaleString() }}</span>
      </div>
      <button class="room-hand-active__btn" @click="enterHand">
        进入牌局
      </button>
    </div>

    <!-- Bottom action bar -->
    <div class="room-actions safe-area-bottom">
      <button
        v-if="showStartHand"
        class="room-actions__primary"
        @click="handleStartHand"
      >
        开始新一局
      </button>
      <button
        v-if="showTransfer"
        class="room-actions__transfer"
        @click="showTransferPanel = true"
      >
        转账
      </button>
      <button
        v-if="showStartHand"
        class="room-actions__reset"
        @click="confirmReset"
      >
        重置积分
      </button>
      <button
        class="room-actions__leave"
        @click="handleLeave"
      >
        退出房间
      </button>
    </div>

    <!-- Transfer panel -->
    <TransferPanel
      :visible="showTransferPanel"
      @close="showTransferPanel = false"
      @success="onTransferSuccess"
    />

    <!-- Settings sheet -->
    <BottomSheet :visible="showSettings" title="房间设置" tall @close="showSettings = false">
      <RoomSettings v-if="room.isHost" />
      <div v-else class="room-readonly">
        <p>仅房主可修改设置</p>
        <div class="room-readonly__item" v-for="(v, k) in room.settings" :key="k">
          <span>{{ k }}</span>
          <span>{{ v }}</span>
        </div>
      </div>
    </BottomSheet>

    <!-- History sheet -->
    <BottomSheet :visible="showHistory" title="历史记录" tall @close="showHistory = false">
      <div class="room-history-list">
        <div v-if="!history.length" class="room-history-empty">暂无历史记录</div>
        <div v-for="h in history" :key="h.id" class="room-history-item">
          <div class="room-history-item__head">
            <span class="room-history-item__num">第 {{ h.hand_number }} 局</span>
            <span class="room-history-item__pot">奖池 {{ h.pot_total }}</span>
          </div>
          <div class="room-history-item__winners">
            <span v-for="w in h.winners" :key="w.id" class="room-history-item__winner">
              {{ w.player_name }} +{{ w.share }}
            </span>
          </div>
        </div>
      </div>
    </BottomSheet>
  </div>
</template>

<script setup>
import { ref, computed, inject, onMounted, onUnmounted } from 'vue'
import { useSocketStore } from '@/stores/socket.js'
import { useRoomStore } from '@/stores/room.js'
import { useHandStore } from '@/stores/hand.js'
import { storeToRefs } from 'pinia'
import ConnectionStatus from '@/components/ConnectionStatus.vue'
import PlayerCard from '@/components/PlayerCard.vue'
import TransferPanel from '@/components/TransferPanel.vue'
import BottomSheet from '@/components/BottomSheet.vue'
import RoomSettings from '@/components/RoomSettings.vue'

const sock = useSocketStore()
const room = useRoomStore()
const handStore = useHandStore()
const toast = inject('toast')

const { settings } = storeToRefs(room)

const showTransferPanel = ref(false)
const showSettings = ref(false)
const showHistory = ref(false)
const history = ref([])

const showTransfer = computed(() =>
  settings.value?.mode !== 'pot_only'
)

const showStartHand = computed(() =>
  settings.value?.mode !== 'transfer_only' && !room.currentHandId
)

onMounted(() => {
  if (!room.roomId) {
    uni.redirectTo({ url: '/pages/index/index' })
    return
  }

  // Setup hand event listeners
  sock.on('hand_started', (data) => {
    room.currentHandId = data.hand.id
    room.currentHand = data.hand
    handStore.applyHandStarted(data.hand)
    uni.navigateTo({ url: '/pages/hand/hand' })
  })

  sock.on('action_recorded', (data) => {
    handStore.applyActionRecorded(data.action, data.potTotal)
    room.applyScoresUpdated(data.players)
  })

  sock.on('action_undone', (data) => {
    handStore.applyActionUndone(data.actionId, data.potTotal)
    room.applyScoresUpdated(data.players)
  })

  sock.on('round_changed', (data) => handStore.applyRoundChanged(data.round))
  sock.on('hand_ended', (data) => handStore.applyHandEnded(data.hand))
  sock.on('hand_settled', (data) => {
    handStore.applyHandSettled(data.hand)
    room.currentHandId = null
    room.currentHand = null
    room.applyScoresUpdated(data.players)
  })
})

onUnmounted(() => {
  sock.off('hand_started')
  sock.off('action_recorded')
  sock.off('action_undone')
  sock.off('round_changed')
  sock.off('hand_ended')
  sock.off('hand_settled')
})

async function copyRoomId() {
  try {
    await uni.setClipboardData({ data: room.roomId })
    toast.show('房号已复制', 'success')
  } catch {
    toast.show('复制失败', 'error')
  }
}

async function handleStartHand() {
  try {
    await handStore.startHand()
    room.currentHandId = handStore.hand.id
    room.currentHand = handStore.hand
    uni.navigateTo({ url: '/pages/hand/hand' })
  } catch (e) {
    toast.show(e.message, 'error')
  }
}

function enterHand() {
  uni.navigateTo({ url: '/pages/hand/hand' })
}

async function quickAddScore(player) {
  const amt = prompt('增加积分数量:')
  if (amt) {
    try {
      await room.addScore(player.id, parseInt(amt))
    } catch (e) { toast.show(e.message, 'error') }
  }
}

async function quickSubScore(player) {
  const amt = prompt('减少积分数量:')
  if (amt) {
    try {
      await room.addScore(player.id, -parseInt(amt))
    } catch (e) { toast.show(e.message, 'error') }
  }
}

async function confirmReset() {
  const result = await new Promise(resolve => {
    uni.showModal({
      title: '重置积分',
      content: '将所有人的积分重置为初始值？',
      success: (res) => resolve(res.confirm)
    })
  })
  if (result) {
    try {
      await room.resetScores()
      toast.show('积分已重置', 'success')
    } catch (e) { toast.show(e.message, 'error') }
  }
}

async function handleLeave() {
  const result = await new Promise(resolve => {
    uni.showModal({
      title: '退出房间',
      content: '确定要退出当前房间吗？',
      success: (res) => resolve(res.confirm)
    })
  })
  if (result) {
    let newHostId = null
    if (room.isHost && room.players.length > 1) {
      const other = room.players.find(p => p.id !== room.playerId)
      if (other) newHostId = other.id
    }
    await room.leaveRoom(newHostId)
    uni.redirectTo({ url: '/pages/index/index' })
  }
}

function onTransferSuccess() {
  toast.show('转账成功', 'success')
}

async function loadHistory() {
  try {
    const result = await sock.emit('get_history', {})
    history.value = result.hands || []
  } catch { /* ignore */ }
}
</script>

<style lang="scss" scoped>
.room {
  min-height: 100vh;
  background-color: var(--color-canvas);
  padding-bottom: 120px;
}

.room-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--space-md) var(--space-lg);
  background-color: var(--color-canvas);
  position: sticky;
  top: 0;
  z-index: 100;
}

.room-topbar__left {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
}

.room-topbar__roomid {
  font-family: var(--font-display);
  font-size: var(--text-display-sm);
  letter-spacing: -0.3px;
  color: var(--color-ink);
}

.room-topbar__copy {
  width: 32px;
  height: 32px;
  border: none;
  border-radius: var(--rounded-full);
  background: var(--color-surface-card);
  color: var(--color-muted);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.room-topbar__right {
  display: flex;
  gap: var(--space-xs);
}

.room-topbar__icon {
  width: 36px;
  height: 36px;
  border: 1px solid var(--color-hairline);
  border-radius: var(--rounded-full);
  background: var(--color-canvas);
  color: var(--color-ink);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.room-scoreboard {
  padding: 0 var(--space-lg);
}

.room-section-label {
  font-size: var(--text-caption-uppercase);
  font-weight: 500;
  letter-spacing: 1.5px;
  color: var(--color-muted);
  margin-bottom: var(--space-sm);
  text-transform: uppercase;
}

.room-scoreboard > .player-card {
  margin-bottom: var(--space-xs);
}

.room-score-btn {
  width: 28px;
  height: 28px;
  border-radius: var(--rounded-full);
  border: 1px solid var(--color-hairline);
  background: var(--color-canvas);
  font-size: 16px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  margin-left: 4px;

  &--add { color: var(--color-success); }
  &--sub { color: var(--color-error); }
}

.room-hand-active {
  margin: var(--space-md) var(--space-lg);
  padding: var(--space-md) var(--space-lg);
  background-color: var(--color-surface-dark);
  border-radius: var(--rounded-lg);
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.room-hand-active__info {
  display: flex;
  flex-direction: column;
}

.room-hand-active__label {
  font-size: var(--text-caption-uppercase);
  font-weight: 500;
  letter-spacing: 1.5px;
  color: var(--color-on-dark);
}

.room-hand-active__pot {
  font-family: var(--font-display);
  font-size: var(--text-title-lg);
  color: var(--color-accent-amber);
  margin-top: 2px;
}

.room-hand-active__btn {
  padding: var(--space-sm) var(--space-lg);
  border: 1px solid var(--color-on-dark);
  border-radius: var(--rounded-md);
  background: transparent;
  color: var(--color-on-dark);
  font-family: var(--font-body);
  font-size: var(--text-button);
  font-weight: 500;
  cursor: pointer;
}

.room-actions {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  display: flex;
  gap: var(--space-xs);
  padding: var(--space-md) var(--space-lg);
  background-color: var(--color-canvas);
  border-top: 1px solid var(--color-hairline);
  z-index: 100;
}

.room-actions__primary {
  flex: 2;
  height: 48px;
  border: none;
  border-radius: var(--rounded-md);
  background-color: var(--color-primary);
  color: var(--color-on-primary);
  font-family: var(--font-body);
  font-size: var(--text-title-sm);
  font-weight: 500;
  cursor: pointer;

  &:active { background-color: var(--color-primary-active); }
}

.room-actions__transfer {
  flex: 1;
  height: 48px;
  border: 1px solid var(--color-hairline);
  border-radius: var(--rounded-md);
  background-color: var(--color-canvas);
  color: var(--color-primary);
  font-family: var(--font-body);
  font-size: var(--text-title-sm);
  font-weight: 500;
  cursor: pointer;

  &:active { background-color: var(--color-surface-soft); }
}

.room-actions__reset {
  flex: 1;
  height: 48px;
  border: 1px solid var(--color-hairline);
  border-radius: var(--rounded-md);
  background: var(--color-canvas);
  color: var(--color-muted);
  font-family: var(--font-body);
  font-size: var(--text-body-sm);
  font-weight: 500;
  cursor: pointer;
}

.room-actions__leave {
  flex: 1;
  height: 48px;
  border: none;
  background: transparent;
  color: var(--color-muted-soft);
  font-family: var(--font-body);
  font-size: var(--text-body-sm);
  font-weight: 500;
  cursor: pointer;
}

.room-readonly {
  padding: var(--space-lg) 0;
  color: var(--color-muted);
}

.room-readonly__item {
  display: flex;
  justify-content: space-between;
  padding: var(--space-xs) 0;
  font-size: var(--text-body-sm);
}

.room-history-list {
  padding: var(--space-md) 0;
}

.room-history-empty {
  text-align: center;
  color: var(--color-muted-soft);
  padding: var(--space-xl);
}

.room-history-item {
  padding: var(--space-md);
  background: var(--color-surface-card);
  border-radius: var(--rounded-md);
  margin-bottom: var(--space-sm);
}

.room-history-item__head {
  display: flex;
  justify-content: space-between;
  margin-bottom: var(--space-xs);
}

.room-history-item__num {
  font-weight: 500;
  color: var(--color-ink);
}

.room-history-item__pot {
  font-family: var(--font-display);
  color: var(--color-ink);
}

.room-history-item__winners {
  font-size: var(--text-body-sm);
  color: var(--color-muted);
}

.room-history-item__winner {
  margin-right: var(--space-md);
  color: var(--color-success);
}
</style>

<template>
  <div class="hand-page">
    <ConnectionStatus />

    <!-- Top bar -->
    <div class="hand-topbar safe-area-top">
      <button class="hand-back" @click="goBack">
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
          <path d="M12 4l-6 6 6 6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
        </svg>
      </button>
      <div class="hand-topbar__center">
        <div class="hand-topbar__title">第 {{ hand?.handNumber }} 局</div>
        <div class="hand-topbar__round">{{ roundLabel(hand?.currentRound) }}</div>
      </div>
      <button class="hand-end" @click="handleEndHand">
        结束
      </button>
    </div>

    <!-- Pot display -->
    <div class="hand-pot" :class="{ 'pot-pulse-anim': potPulse }">
      <div class="hand-pot__label">奖池</div>
      <div class="hand-pot__value">{{ (hand?.potTotal || 0).toLocaleString() }}</div>
    </div>

    <!-- Players quick stats -->
    <div class="hand-players-strip">
      <div
        v-for="p in roomPlayers"
        :key="p.id"
        class="hand-player-strip-item"
        :class="{ active: selectedPlayerId === p.id }"
        @click="selectedPlayerId = p.id"
      >
        <div class="hand-player-strip-item__avatar">
          {{ p.name.charAt(0) }}
        </div>
        <div class="hand-player-strip-item__name">{{ p.name }}</div>
        <div class="hand-player-strip-item__bet">
          {{ playerBetTotal(p.id) || '-' }}
        </div>
        <div class="hand-player-strip-item__score">
          {{ p.score }}
        </div>
      </div>
    </div>

    <!-- Scrollable area: action panel + timeline -->
    <scroll-view class="hand-scroll" scroll-y enhanced show-scrollbar="false">
      <!-- Bet action panel -->
      <BetActionPanel
        :players="roomPlayers"
        :current-round="hand?.currentRound || 'preflop'"
        v-model:selected-player-id="selectedPlayerId"
        :pot-amounts="potAmounts"
        @change-round="handleChangeRound"
        @submit="handleRecordAction"
      />

      <!-- Timeline -->
      <div class="hand-timeline-section">
        <div class="hand-timeline-section__label">投注记录</div>
        <HandTimeline
          :actions="handStore.recentActions"
          :my-player-id="room.playerId"
          :undo-enabled="settings?.allowUndoAction"
          @undo="handleUndo"
        />
      </div>
    </scroll-view>
  </div>
</template>

<script setup>
import { ref, computed, inject, onMounted, onUnmounted } from 'vue'
import { useSocketStore } from '@/stores/socket.js'
import { useRoomStore } from '@/stores/room.js'
import { useHandStore } from '@/stores/hand.js'
import { storeToRefs } from 'pinia'
import ConnectionStatus from '@/components/ConnectionStatus.vue'
import BetActionPanel from '@/components/BetActionPanel.vue'
import HandTimeline from '@/components/HandTimeline.vue'

const sock = useSocketStore()
const room = useRoomStore()
const handStore = useHandStore()
const toast = inject('toast')

const { hand } = storeToRefs(handStore)
const { players, settings } = storeToRefs(room)

const selectedPlayerId = ref(room.playerId)
const potPulse = ref(false)

const roomPlayers = computed(() => players.value)
const potAmounts = computed(() => settings.value?.potQuickAmounts || [10, 25, 50, 100, 200])

onMounted(() => {
  if (!handStore.hand) {
    uni.redirectTo({ url: '/pages/room/room' })
    return
  }

  // Listen for remote actions
  sock.on('action_recorded', (data) => {
    handStore.applyActionRecorded(data.action, data.potTotal)
    room.applyScoresUpdated(data.players)
    triggerPotPulse()
  })

  sock.on('action_undone', (data) => {
    handStore.applyActionUndone(data.actionId, data.potTotal)
    room.applyScoresUpdated(data.players)
  })

  sock.on('round_changed', (data) => {
    handStore.applyRoundChanged(data.round)
  })

  sock.on('hand_ended', (data) => {
    handStore.applyHandEnded(data.hand)
    uni.navigateTo({ url: '/pages/settlement/settlement' })
  })

  sock.on('hand_settled', (data) => {
    handStore.applyHandSettled(data.hand)
    room.currentHandId = null
    room.currentHand = null
    room.applyScoresUpdated(data.players)
    uni.navigateBack()
  })
})

onUnmounted(() => {
  sock.off('action_recorded')
  sock.off('action_undone')
  sock.off('round_changed')
  sock.off('hand_ended')
  sock.off('hand_settled')
})

function roundLabel(r) {
  const map = { preflop: 'Pre-Flop', flop: 'Flop', turn: 'Turn', river: 'River' }
  return map[r] || r
}

function playerBetTotal(playerId) {
  if (!hand.value) return 0
  return hand.value.actions
    .filter(a => a.playerId === playerId)
    .reduce((s, a) => s + a.amount, 0)
}

async function handleRecordAction(actionData) {
  try {
    await handStore.recordAction(actionData)
    // Update local player scores optimistically
    const fromPlayer = room.players.find(p => p.id === actionData.playerId)
    if (fromPlayer) fromPlayer.score -= actionData.amount
    triggerPotPulse()
  } catch (e) {
    toast.show(e.message, 'error')
  }
}

async function handleUndo(actionId) {
  try {
    const result = await handStore.undoAction(actionId)
    if (result.players) room.applyScoresUpdated(result.players)
  } catch (e) {
    toast.show(e.message, 'error')
  }
}

async function handleChangeRound(round) {
  try {
    await handStore.changeRound(round)
  } catch (e) {
    toast.show(e.message, 'error')
  }
}

async function handleEndHand() {
  const result = await new Promise(resolve => {
    uni.showModal({
      title: '结束本局',
      content: `确定结束第 ${hand.value?.handNumber} 局？`,
      success: (res) => resolve(res.confirm)
    })
  })
  if (!result) return
  try {
    await handStore.endHand()
    uni.navigateTo({ url: '/pages/settlement/settlement' })
  } catch (e) {
    toast.show(e.message, 'error')
  }
}

function triggerPotPulse() {
  potPulse.value = true
  setTimeout(() => { potPulse.value = false }, 400)
}

function goBack() {
  uni.navigateBack()
}
</script>

<style lang="scss" scoped>
.hand-page {
  min-height: 100vh;
  background-color: var(--color-canvas);
  display: flex;
  flex-direction: column;
}

.hand-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--space-md) var(--space-lg);
  background-color: var(--color-canvas);
  position: sticky;
  top: 0;
  z-index: 100;
}

.hand-back {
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

.hand-topbar__center {
  text-align: center;
}

.hand-topbar__title {
  font-family: var(--font-display);
  font-size: var(--text-title-sm);
  color: var(--color-ink);
  font-weight: 500;
}

.hand-topbar__round {
  font-size: var(--text-caption-uppercase);
  font-weight: 500;
  letter-spacing: 1.5px;
  color: var(--color-muted);
}

.hand-end {
  padding: var(--space-xs) var(--space-md);
  border: 1px solid var(--color-error);
  border-radius: var(--rounded-md);
  background: transparent;
  color: var(--color-error);
  font-family: var(--font-body);
  font-size: var(--text-caption);
  font-weight: 500;
  cursor: pointer;
}

.hand-pot {
  text-align: center;
  padding: var(--space-lg);
  margin: 0 var(--space-lg);
  background-color: var(--color-surface-card);
  border-radius: var(--rounded-lg);
}

.hand-pot__label {
  font-size: var(--text-caption-uppercase);
  font-weight: 500;
  letter-spacing: 1.5px;
  color: var(--color-muted);
  margin-bottom: var(--space-xxs);
}

.hand-pot__value {
  font-family: var(--font-display);
  font-size: var(--text-display-md);
  font-weight: 400;
  letter-spacing: -0.5px;
  color: var(--color-ink);
}

.hand-players-strip {
  display: flex;
  gap: var(--space-sm);
  padding: var(--space-md) var(--space-lg);
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;

  &::-webkit-scrollbar { display: none; }
}

.hand-player-strip-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: var(--space-sm);
  border: 2px solid var(--color-hairline);
  border-radius: var(--rounded-lg);
  min-width: 64px;
  cursor: pointer;
  transition: all 0.12s ease;

  &.active {
    border-color: var(--color-primary);
    background-color: var(--color-surface-card);
  }
}

.hand-player-strip-item__avatar {
  width: 28px;
  height: 28px;
  border-radius: var(--rounded-full);
  background: var(--color-surface-cream-strong);
  font-size: var(--text-caption);
  font-weight: 500;
  display: flex;
  align-items: center;
  justify-content: center;
}

.hand-player-strip-item__name {
  font-size: var(--text-caption);
  font-weight: 500;
  color: var(--color-ink);
}

.hand-player-strip-item__bet {
  font-size: 12px;
  color: var(--color-muted);
}

.hand-player-strip-item__score {
  font-size: var(--text-caption);
  font-weight: 500;
  color: var(--color-body);
}

.hand-scroll {
  flex: 1;
  padding: 0 var(--space-lg);
  overflow-y: auto;
}

.hand-timeline-section {
  padding: var(--space-lg) 0 var(--space-xxl);
}

.hand-timeline-section__label {
  font-size: var(--text-caption-uppercase);
  font-weight: 500;
  letter-spacing: 1.5px;
  color: var(--color-muted);
  margin-bottom: var(--space-sm);
  text-transform: uppercase;
}
</style>

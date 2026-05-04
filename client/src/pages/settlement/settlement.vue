<template>
  <div class="settle">
    <!-- Top bar -->
    <div class="settle-topbar safe-area-top">
      <button class="settle-back" @click="goBack">
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
          <path d="M12 4l-6 6 6 6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
        </svg>
      </button>
      <div class="settle-topbar__title">第 {{ hand?.handNumber }} 局 结算</div>
      <div style="width:36px" />
    </div>

    <!-- Winner selector -->
    <scroll-view class="settle-scroll" scroll-y enhanced show-scrollbar="false">
      <WinnerSelector
        v-if="hand"
        :pot-total="hand.potTotal"
        :players="players"
        @confirm="handleSettle"
      />
    </scroll-view>
  </div>
</template>

<script setup>
import { inject, onMounted, onUnmounted } from 'vue'
import { useSocketStore } from '@/stores/socket.js'
import { useRoomStore } from '@/stores/room.js'
import { useHandStore } from '@/stores/hand.js'
import { storeToRefs } from 'pinia'
import WinnerSelector from '@/components/WinnerSelector.vue'

const sock = useSocketStore()
const room = useRoomStore()
const handStore = useHandStore()
const toast = inject('toast')

const { hand } = storeToRefs(handStore)
const { players } = storeToRefs(room)

onMounted(() => {
  if (!handStore.hand || handStore.hand.status === 'settled') {
    uni.navigateBack()
    return
  }

  sock.on('hand_settled', (data) => {
    handStore.applyHandSettled(data.hand)
    room.currentHandId = null
    room.currentHand = null
    room.applyScoresUpdated(data.players)
    toast.show('结算完成', 'success')
    setTimeout(() => {
      uni.navigateBack({ delta: 2 })
      // Navigate back to room
    }, 500)
  })
})

onUnmounted(() => {
  sock.off('hand_settled')
})

async function handleSettle(winners) {
  try {
    await handStore.settleHand(winners)
    room.currentHandId = null
    room.currentHand = null
    toast.show('结算完成', 'success')
    setTimeout(() => {
      uni.navigateBack({ delta: 2 })
    }, 400)
  } catch (e) {
    toast.show(e.message, 'error')
  }
}

function goBack() {
  uni.navigateBack()
}
</script>

<style lang="scss" scoped>
.settle {
  min-height: 100vh;
  background-color: var(--color-canvas);
}

.settle-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--space-md) var(--space-lg);
  background-color: var(--color-canvas);
  position: sticky;
  top: 0;
  z-index: 100;
}

.settle-back {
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

.settle-topbar__title {
  font-family: var(--font-display);
  font-size: var(--text-title-sm);
  color: var(--color-ink);
  font-weight: 500;
}

.settle-scroll {
  padding: 0 var(--space-lg);
  height: calc(100vh - 68px);
}
</style>

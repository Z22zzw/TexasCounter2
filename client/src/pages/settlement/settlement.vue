<template>
  <view v-if="game.pendingSettlement" class="frame">
    <view class="bar">
      <button class="link" @click="showRoom">‹ 房间</button>
      <text>第 {{ game.hand.handNumber }} 局结算</text>
      <ConnectionStatus />
    </view>
    <WinnerSelector :key="game.hand.id" :pot-total="game.hand.potTotal" :players="room.players"
      :busy="busy" :offline="!sock.ready" :error="error" @confirm="settle" />
    <HandTimeline />
  </view>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useRoomStore } from '@/stores/room.js'
import { useHandStore } from '@/stores/hand.js'
import { useSocketStore } from '@/stores/socket.js'
import { showRoom } from '@/utils/display.js'
import ConnectionStatus from '@/components/ConnectionStatus.vue'
import WinnerSelector from '@/components/WinnerSelector.vue'
import HandTimeline from '@/components/HandTimeline.vue'

const room = useRoomStore()
const game = useHandStore()
const sock = useSocketStore()
const busy = ref(false)
const error = ref('')
onMounted(() => { if (!game.pendingSettlement) showRoom() })
async function settle(winners) {
  if (busy.value || !game.pendingSettlement) return
  busy.value = true
  try {
    await room.send('settle_hand', { winners })
  } catch (e) {
    error.value = e.message
  } finally {
    busy.value = false
  }
}
</script>

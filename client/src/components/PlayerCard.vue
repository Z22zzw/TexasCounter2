<template>
  <view class="row seat">
    <view class="avatar" :class="{ me: player.id === room.playerId }">
      <text>{{ player.name.slice(0, 1) }}</text>
      <view class="pin" :class="{ active: player.isConnected }" />
    </view>
    <view class="grow">
      <view class="row wrap">
        <text class="name">{{ player.name }}</text>
        <text v-if="room.hostId === player.id" class="tag">房主</text>
      </view>
      <text class="muted">{{ player.id === room.playerId ? '我 · ' : '' }}{{ player.isConnected ? '在线' : '离线' }}</text>
    </view>
    <text class="score number">{{ points(player.score) }}</text>
    <button v-if="room.isHost" class="link adjust" :aria-label="'调整' + player.name + '的积分'" @click="emit('adjust', player)">±</button>
  </view>
</template>

<script setup>
import { useRoomStore } from '@/stores/room.js'
import { points } from '@/utils/display.js'
defineOptions({ options: { styleIsolation: 'apply-shared' } })
defineProps({ player: { type: Object, required: true } })
const emit = defineEmits(['adjust'])
const room = useRoomStore()
</script>

<style lang="scss" scoped>
.seat { padding: var(--space-sm) 0; gap: var(--space-sm); }
.avatar { position: relative; flex-shrink: 0; display: flex; align-items: center; justify-content: center; width: 40px; height: 40px; border-radius: 50%; background: var(--color-surface-card); font-weight: 600; }
.avatar.me { background: var(--color-coral-tint); color: var(--color-action); }
.pin { position: absolute; bottom: 0; right: 0; width: 12px; height: 12px; border: 2px solid var(--color-paper); background: var(--color-muted-soft); border-radius: 50%; }
.active { background: var(--color-teal-ink); }
.name { font-weight: 600; }
.score { font-size: var(--text-title-lg); max-width: 40%; text-align: right; }
button.adjust { width: 44px; font-size: var(--text-title-lg); background: var(--color-surface-soft); }
</style>

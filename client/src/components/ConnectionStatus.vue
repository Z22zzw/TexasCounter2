<template>
  <view class="state" :class="{ ready }" aria-live="polite">
    <view class="pin" />
    <text>{{ ready ? '实时同步' : sock.connecting ? '连接中' : '重连中' }}</text>
  </view>
</template>

<script setup>
import { computed } from 'vue'
import { useSocketStore } from '@/stores/socket.js'
const sock = useSocketStore()
const ready = computed(() => sock.connected && !sock.restoring)
</script>

<style lang="scss" scoped>
.state { display: inline-flex; align-items: center; gap: var(--space-xs); font-size: var(--text-caption); color: var(--color-action); }
.pin { width: 7px; height: 7px; border-radius: var(--rounded-full); background: currentColor; }
.ready { color: var(--color-teal-ink); }
</style>

<template>
  <div v-if="!connected" class="conn-banner">
    <span class="dot" />
    <span>{{ connecting ? '连接中...' : '连接断开，重连中...' }}</span>
  </div>
</template>

<script setup>
import { useSocketStore } from '@/stores/socket.js'
import { storeToRefs } from 'pinia'

const { connected, connecting } = storeToRefs(useSocketStore())
</script>

<style lang="scss" scoped>
.conn-banner {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-xs);
  padding: var(--space-xs) var(--space-md);
  background-color: var(--color-warning);
  color: var(--color-ink);
  font-size: var(--text-caption);
  font-weight: 500;
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 1000;
}

.dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background-color: var(--color-ink);
  animation: blink 1s ease infinite;
}

@keyframes blink {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.3; }
}
</style>

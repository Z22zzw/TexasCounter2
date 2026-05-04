<template>
  <div class="app-root">
    <router-view />
    <div v-if="toast.show" class="toast" :class="toast.type">
      {{ toast.message }}
    </div>
  </div>
</template>

<script setup>
import { provide, reactive } from 'vue'

const toast = reactive({ show: false, message: '', type: 'info' })
let toastTimer = null

provide('toast', {
  show(msg, type = 'info', duration = 2000) {
    toast.message = msg
    toast.type = type
    toast.show = true
    clearTimeout(toastTimer)
    toastTimer = setTimeout(() => { toast.show = false }, duration)
  }
})
</script>

<style lang="scss">
.app-root {
  min-height: 100vh;
  background-color: var(--color-canvas);
}

.toast {
  position: fixed;
  top: 60px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 9999;
  padding: var(--space-sm) var(--space-lg);
  border-radius: var(--rounded-pill);
  font-family: var(--font-body);
  font-size: var(--text-body-sm);
  font-weight: 500;
  animation: toastIn 0.25s ease;
  pointer-events: none;

  &.info {
    background-color: var(--color-surface-dark);
    color: var(--color-on-dark);
  }
  &.success {
    background-color: var(--color-success);
    color: #fff;
  }
  &.error {
    background-color: var(--color-error);
    color: #fff;
  }
}

@keyframes toastIn {
  from { opacity: 0; transform: translateX(-50%) translateY(-8px); }
  to { opacity: 1; transform: translateX(-50%) translateY(0); }
}
</style>

<template>
    <div v-if="visible" class="bs-overlay" @click.self="$emit('close')">
      <div class="bs-panel" :class="{ 'bs-panel--tall': tall }">
        <div class="bs-handle" />
        <div class="bs-header">
          <h3 class="bs-title">{{ title }}</h3>
          <button class="bs-close" @click="$emit('close')">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M15 5L5 15M5 5l10 10" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
            </svg>
          </button>
        </div>
        <div class="bs-body">
          <slot />
        </div>
      </div>
    </div>
</template>

<script setup>
defineProps({
  visible: { type: Boolean, default: false },
  title: { type: String, default: '' },
  tall: { type: Boolean, default: false }
})

defineEmits(['close'])
</script>

<style lang="scss" scoped>
.bs-overlay {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  background-color: rgba(20, 20, 19, 0.4);
  z-index: 9000;
  display: flex;
  align-items: flex-end;
  animation: fadeIn 0.2s ease;
}

.bs-panel {
  width: 100%;
  max-height: 85vh;
  background-color: var(--color-canvas);
  border-radius: var(--rounded-xl) var(--rounded-xl) 0 0;
  padding: var(--space-md) var(--space-lg) var(--space-xxl);
  animation: slideUp 0.25s ease;
  overflow-y: auto;

  &--tall {
    max-height: 92vh;
  }
}

.bs-handle {
  width: 32px;
  height: 4px;
  border-radius: 2px;
  background-color: var(--color-hairline);
  margin: 0 auto var(--space-md);
}

.bs-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: var(--space-lg);
}

.bs-title {
  font-family: var(--font-display);
  font-size: var(--text-display-sm);
  font-weight: 400;
  letter-spacing: -0.3px;
  color: var(--color-ink);
}

.bs-close {
  width: 36px;
  height: 36px;
  border: none;
  border-radius: var(--rounded-full);
  background-color: var(--color-surface-card);
  color: var(--color-ink);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}

.bs-body {
  padding-bottom: var(--space-lg);
}

@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

@keyframes slideUp {
  from { transform: translateY(100%); }
  to { transform: translateY(0); }
}
</style>

<template>
  <view class="overlay" @click="close">
    <view class="sheet" role="dialog" aria-modal="true" :aria-label="title" @click.stop>
      <view class="spread top">
        <text class="heading grow">{{ title }}</text>
        <button class="link" :disabled="busy" @click="close">关闭</button>
      </view>
      <view class="content"><slot /></view>
    </view>
  </view>
</template>

<script setup>
import { onMounted, onUnmounted } from 'vue'
defineOptions({ options: { styleIsolation: 'apply-shared' } })
const props = defineProps({ title: String, busy: Boolean })
const emit = defineEmits(['close'])
function close() {
  if (!props.busy) emit('close')
}
// #ifdef H5
function onKey(event) {
  if (event.key === 'Escape') close()
}
onMounted(() => document.addEventListener('keydown', onKey))
onUnmounted(() => document.removeEventListener('keydown', onKey))
// #endif
</script>

<style lang="scss" scoped>
.overlay {
  position: fixed;
  z-index: 10;
  top: 0; left: 0; right: 0; bottom: 0;
  display: flex;
  justify-content: center;
  align-items: flex-end;
  background: var(--color-overlay);
}
.sheet {
  background: var(--color-canvas);
  width: 100%;
  max-width: 580px;
  max-height: 87%;
  display: flex;
  flex-direction: column;
  border-radius: var(--rounded-xl) var(--rounded-xl) 0 0;
}
.top { padding: var(--space-sm) var(--space-lg); border-bottom: 1px solid var(--color-hairline); }
.content { min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding: var(--space-md) var(--space-lg) calc(var(--space-lg) + env(safe-area-inset-bottom)); }
@media (min-width: 700px) {
  .overlay { align-items: center; }
  .sheet { border-radius: var(--rounded-xl); }
}
</style>

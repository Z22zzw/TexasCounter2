<template>
  <div class="quick-amounts">
    <button
      v-for="amt in amounts"
      :key="amt"
      class="qamt-btn"
      :class="{ active: modelValue === amt }"
      @click="$emit('update:modelValue', amt); $emit('select', amt)"
    >
      {{ formatAmount(amt) }}
    </button>
    <button
      class="qamt-btn custom"
      :class="{ active: isCustom }"
      @click="$emit('custom')"
    >
      自定义
    </button>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  amounts: { type: Array, default: () => [10, 25, 50, 100, 200] },
  modelValue: { type: Number, default: null }
})

defineEmits(['update:modelValue', 'select', 'custom'])

const isCustom = computed(() =>
  props.modelValue != null && !props.amounts.includes(props.modelValue)
)

function formatAmount(n) {
  if (n >= 1000) return (n / 1000).toFixed(n % 1000 === 0 ? 0 : 1) + 'K'
  return String(n)
}
</script>

<style lang="scss" scoped>
.quick-amounts {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-xs);
}

.qamt-btn {
  padding: var(--space-xs) var(--space-md);
  border: 1px solid var(--color-hairline);
  border-radius: var(--rounded-md);
  background-color: var(--color-canvas);
  color: var(--color-ink);
  font-family: var(--font-body);
  font-size: var(--text-button);
  font-weight: 500;
  line-height: 1;
  height: 36px;
  cursor: pointer;
  transition: all 0.12s ease;
  -webkit-tap-highlight-color: transparent;

  &.active {
    background-color: var(--color-primary);
    color: var(--color-on-primary);
    border-color: var(--color-primary);
  }

  &.custom {
    color: var(--color-primary);
    border-style: dashed;
  }

  &:active:not(.active) {
    background-color: var(--color-surface-soft);
  }
}
</style>

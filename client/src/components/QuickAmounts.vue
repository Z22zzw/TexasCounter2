<template>
  <view class="row wrap space">
    <button v-for="n in amounts" :key="n" class="choice number quick"
      :class="{ chosen: Number(modelValue) === n }" :aria-pressed="Number(modelValue) === n"
      :disabled="disabled || n > limit" @click="emit('update:modelValue', String(n))">{{ points(n) }}</button>
  </view>
</template>

<script setup>
import { points } from '@/utils/display.js'
defineOptions({ options: { styleIsolation: 'apply-shared' } })
defineProps({
  modelValue: [String, Number],
  amounts: { type: Array, required: true },
  disabled: Boolean,
  limit: { type: Number, default: Number.MAX_SAFE_INTEGER }
})
const emit = defineEmits(['update:modelValue'])
</script>

<style lang="scss" scoped>
.quick { flex: 1 0 auto; padding: 0 var(--space-sm); }
</style>

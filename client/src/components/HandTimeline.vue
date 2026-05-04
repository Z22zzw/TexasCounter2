<template>
  <div class="ht">
    <div v-if="!actions.length" class="ht-empty">
      暂无投注记录
    </div>
    <div
      v-for="a in actions"
      :key="a.id"
      class="ht-item"
      :class="{ 'ht-item--undoable': canUndo(a) }"
    >
      <div class="ht-item__round" :class="`round-${a.round}`">
        {{ roundShort(a.round) }}
      </div>
      <div class="ht-item__body">
        <span class="ht-item__player">{{ a.playerName }}</span>
        <span class="ht-item__action">{{ actionText(a) }}</span>
        <span v-if="a.amount > 0" class="ht-item__amount">{{ a.amount }}</span>
      </div>
      <button
        v-if="canUndo(a)"
        class="ht-item__undo"
        @click="$emit('undo', a.id)"
      >
        撤销
      </button>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  actions: { type: Array, default: () => [] },
  myPlayerId: { type: String, default: '' },
  undoEnabled: { type: Boolean, default: true }
})

defineEmits(['undo'])

function roundShort(r) {
  const map = { preflop: 'Pre', flop: 'Flop', turn: 'Turn', river: 'Riv' }
  return map[r] || r
}

function actionText(a) {
  const map = {
    bet: '下注', raise: '加注', call: '跟注',
    check: '过牌', fold: '弃牌', all_in: 'ALL IN'
  }
  return map[a.type] || a.type
}

function canUndo(a) {
  if (!props.undoEnabled) return false
  if (a.recordedBy !== props.myPlayerId) return false
  if (Date.now() - a.createdAt > 10000) return false
  return true
}
</script>

<style lang="scss" scoped>
.ht {
  padding: var(--space-sm) 0;
}

.ht-empty {
  text-align: center;
  color: var(--color-muted-soft);
  font-size: var(--text-body-sm);
  padding: var(--space-lg);
}

.ht-item {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  padding: var(--space-sm) var(--space-md);
  border-radius: var(--rounded-md);
  margin-bottom: var(--space-xxs);
  background-color: var(--color-surface-card);
  transition: background-color 0.12s ease;

  &--undoable {
    background-color: var(--color-surface-soft);
  }
}

.ht-item__round {
  padding: 2px 8px;
  border-radius: var(--rounded-pill);
  font-size: var(--text-caption-uppercase);
  font-weight: 500;
  letter-spacing: 1px;
  white-space: nowrap;
  background-color: var(--color-surface-cream-strong);
  color: var(--color-muted);

  &.round-preflop { background: #e8e0d2; color: #6c6a64; }
  &.round-flop { background: #d4e0e8; color: #4a6a7a; }
  &.round-turn { background: #d8e4d0; color: #4a6a3a; }
  &.round-river { background: #e0d4e8; color: #6a4a7a; }
}

.ht-item__body {
  flex: 1;
  font-size: var(--text-body-sm);
  display: flex;
  align-items: center;
  gap: var(--space-xs);
}

.ht-item__player {
  font-weight: 500;
  color: var(--color-ink);
}

.ht-item__action {
  color: var(--color-muted);
}

.ht-item__amount {
  font-family: var(--font-display);
  font-weight: 500;
  color: var(--color-ink);
  margin-left: auto;
}

.ht-item__undo {
  padding: 4px 12px;
  border: 1px solid var(--color-error);
  border-radius: var(--rounded-pill);
  background: transparent;
  color: var(--color-error);
  font-size: var(--text-caption);
  font-weight: 500;
  cursor: pointer;

  &:active {
    background: var(--color-error);
    color: #fff;
  }
}
</style>

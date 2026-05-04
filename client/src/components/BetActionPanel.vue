<template>
  <div class="bap">
    <!-- Round selector -->
    <div class="bap-round">
      <button
        v-for="r in rounds"
        :key="r.value"
        class="bap-round__btn"
        :class="{ active: currentRound === r.value }"
        @click="$emit('changeRound', r.value)"
      >
        {{ r.label }}
      </button>
    </div>

    <!-- Selected player -->
    <div class="bap-players">
      <div
        v-for="p in players"
        :key="p.id"
        class="bap-player"
        :class="{ active: selectedPlayerId === p.id }"
        @click="$emit('update:selectedPlayerId', p.id)"
      >
        <div class="bap-player__avatar">{{ p.name.charAt(0) }}</div>
        <div class="bap-player__name">{{ p.name }}</div>
        <div class="bap-player__score">{{ p.score }}</div>
      </div>
    </div>

    <!-- Action buttons -->
    <div class="bap-actions">
      <button
        v-for="act in actions"
        :key="act.type"
        class="bap-action"
        :class="[act.cssClass, { active: selectedAction === act.type }]"
        @click="selectAction(act)"
      >
        <span class="bap-action__icon">{{ act.icon }}</span>
        <span class="bap-action__label">{{ act.label }}</span>
      </button>
    </div>

    <!-- Amount (conditional) -->
    <div v-if="needsAmount" class="bap-amounts">
      <QuickAmounts
        :amounts="potAmounts"
        v-model="amount"
        @custom="showCustomInput = true"
      />
      <input
        v-if="showCustomInput"
        v-model.number="amount"
        type="number"
        class="bap-custom"
        placeholder="输入金额"
        inputmode="numeric"
      />
    </div>

    <!-- All-in button -->
    <button
      v-if="needsAmount"
      class="bap-allin"
      @click="handleAllIn"
    >
      ALL IN (全部 {{ selectedPlayer?.score || 0 }})
    </button>

    <!-- Submit -->
    <button
      v-if="selectedAction"
      class="bap-submit"
      :disabled="!canSubmit"
      @click="handleSubmit"
    >
      确认{{ actionLabel }}
      <template v-if="needsAmount && amount"> {{ amount }}</template>
    </button>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import QuickAmounts from './QuickAmounts.vue'

const props = defineProps({
  players: { type: Array, required: true },
  currentRound: { type: String, default: 'preflop' },
  selectedPlayerId: { type: String, default: '' },
  potAmounts: { type: Array, default: () => [10, 25, 50, 100, 200] }
})

const emit = defineEmits([
  'update:selectedPlayerId', 'changeRound', 'submit'
])

const rounds = [
  { value: 'preflop', label: 'Pre' },
  { value: 'flop', label: 'Flop' },
  { value: 'turn', label: 'Turn' },
  { value: 'river', label: 'River' }
]

const actions = [
  { type: 'bet', label: '下注', icon: '₿', cssClass: 'action-bet' },
  { type: 'raise', label: '加注', icon: '↑', cssClass: 'action-raise' },
  { type: 'call', label: '跟注', icon: '≈', cssClass: 'action-call' },
  { type: 'check', label: '过牌', icon: '—', cssClass: 'action-check' },
  { type: 'fold', label: '弃牌', icon: '✕', cssClass: 'action-fold' }
]

const selectedAction = ref(null)
const amount = ref(null)
const showCustomInput = ref(false)

const selectedPlayer = computed(() =>
  props.players.find(p => p.id === props.selectedPlayerId)
)

const needsAmount = computed(() =>
  ['bet', 'raise', 'call', 'all_in'].includes(selectedAction.value)
)

const actionLabel = computed(() => {
  const act = actions.find(a => a.type === selectedAction.value)
  return act ? act.label : ''
})

const canSubmit = computed(() => {
  if (!selectedAction.value) return false
  if (needsAmount.value && (!amount.value || amount.value <= 0)) return false
  if (needsAmount.value && selectedPlayer.value && amount.value > selectedPlayer.value.score) return false
  return true
})

function selectAction(act) {
  if (selectedAction.value === act.type) {
    selectedAction.value = null
    return
  }
  selectedAction.value = act.type
  if (['check', 'fold'].includes(act.type)) {
    amount.value = 0
  }
}

function handleAllIn() {
  if (selectedPlayer.value) {
    selectedAction.value = 'all_in'
    amount.value = selectedPlayer.value.score
    showCustomInput.value = false
  }
}

function handleSubmit() {
  if (!canSubmit.value) return
  emit('submit', {
    playerId: props.selectedPlayerId,
    round: props.currentRound,
    type: selectedAction.value,
    amount: amount.value || 0
  })
  selectedAction.value = null
  amount.value = null
  showCustomInput.value = false
}

watch(() => props.selectedPlayerId, () => {
  selectedAction.value = null
  amount.value = null
})
</script>

<style lang="scss" scoped>
.bap {
  padding: var(--space-md) 0;
}

.bap-round {
  display: flex;
  gap: var(--space-xs);
  margin-bottom: var(--space-md);
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;

  &::-webkit-scrollbar { display: none; }
}

.bap-round__btn {
  padding: var(--space-xs) var(--space-md);
  border: 1px solid var(--color-hairline);
  border-radius: var(--rounded-pill);
  background: transparent;
  color: var(--color-muted);
  font-family: var(--font-body);
  font-size: var(--text-caption);
  font-weight: 500;
  white-space: nowrap;
  cursor: pointer;
  transition: all 0.12s ease;

  &.active {
    background-color: var(--color-surface-card);
    color: var(--color-ink);
    border-color: var(--color-hairline);
  }
}

.bap-players {
  display: flex;
  gap: var(--space-sm);
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
  margin-bottom: var(--space-md);
  padding: var(--space-xxs) 0;

  &::-webkit-scrollbar { display: none; }
}

.bap-player {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: var(--space-sm);
  border: 2px solid var(--color-hairline);
  border-radius: var(--rounded-lg);
  min-width: 72px;
  cursor: pointer;
  transition: all 0.12s ease;

  &.active {
    border-color: var(--color-primary);
    background-color: var(--color-surface-card);
  }
}

.bap-player__avatar {
  width: 32px;
  height: 32px;
  border-radius: var(--rounded-full);
  background-color: var(--color-surface-cream-strong);
  color: var(--color-ink);
  font-size: var(--text-body-sm);
  font-weight: 500;
  display: flex;
  align-items: center;
  justify-content: center;
}

.bap-player__name {
  font-size: var(--text-caption);
  font-weight: 500;
  color: var(--color-ink);
}

.bap-player__score {
  font-size: var(--text-caption);
  color: var(--color-muted);
}

.bap-actions {
  display: flex;
  gap: var(--space-xs);
  margin-bottom: var(--space-md);
}

.bap-action {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: var(--space-sm) var(--space-xxs);
  border: 1px solid var(--color-hairline);
  border-radius: var(--rounded-md);
  background: var(--color-canvas);
  color: var(--color-ink);
  font-family: var(--font-body);
  cursor: pointer;
  transition: all 0.12s ease;

  &.action-bet.active { background: #5b8cb8; color: #fff; border-color: #5b8cb8; }
  &.action-raise.active { background: #e8a55a; color: #fff; border-color: #e8a55a; }
  &.action-call.active { background: #5db872; color: #fff; border-color: #5db872; }
  &.action-check.active { background: #8e8b82; color: #fff; border-color: #8e8b82; }
  &.action-fold.active { background: #c64545; color: #fff; border-color: #c64545; }
}

.bap-action__icon {
  font-size: 18px;
  line-height: 1;
}

.bap-action__label {
  font-size: var(--text-caption);
  font-weight: 500;
}

.bap-amounts {
  margin-bottom: var(--space-md);
}

.bap-custom {
  width: 100%;
  margin-top: var(--space-sm);
  padding: var(--space-sm);
  border: 1px solid var(--color-hairline);
  border-radius: var(--rounded-md);
  background: var(--color-canvas);
  color: var(--color-ink);
  font-family: var(--font-display);
  font-size: var(--text-display-sm);
  height: 48px;
  text-align: center;
  outline: none;

  &:focus { border-color: var(--color-primary); }
}

.bap-allin {
  width: 100%;
  height: 40px;
  border: 2px solid var(--color-error);
  border-radius: var(--rounded-md);
  background: transparent;
  color: var(--color-error);
  font-family: var(--font-body);
  font-size: var(--text-button);
  font-weight: 500;
  cursor: pointer;
  margin-bottom: var(--space-md);
  transition: all 0.12s ease;

  &:active {
    background: var(--color-error);
    color: #fff;
  }
}

.bap-submit {
  width: 100%;
  height: 48px;
  border: none;
  border-radius: var(--rounded-md);
  background-color: var(--color-primary);
  color: var(--color-on-primary);
  font-family: var(--font-body);
  font-size: var(--text-title-sm);
  font-weight: 500;
  cursor: pointer;
  transition: background-color 0.15s ease;

  &:active { background-color: var(--color-primary-active); }

  &:disabled {
    background-color: var(--color-primary-disabled);
    color: var(--color-muted);
    pointer-events: none;
  }
}
</style>

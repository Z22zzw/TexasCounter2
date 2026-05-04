<template>
  <BottomSheet :visible="visible" title="转账" @close="$emit('close')">
    <div class="tp-section">
      <label class="tp-label">发送方</label>
      <div class="tp-mode-switch">
        <button
          :class="{ active: mode === 'me' }"
          @click="mode = 'me'; fromPlayerId = myPlayerId"
        >
          我转给
        </button>
        <button
          :class="{ active: mode === 'other' }"
          @click="mode = 'other'"
        >
          其他人转给...
        </button>
      </div>
      <select
        v-if="mode === 'other'"
        :value="fromPlayerId"
        class="tp-select"
        @change="fromPlayerId = $event.target.value"
      >
        <option v-for="p in otherPlayers" :key="p.id" :value="p.id">
          {{ p.name }} ({{ p.score }})
        </option>
      </select>
    </div>

    <div class="tp-section">
      <label class="tp-label">接收方</label>
      <select :value="toPlayerId" class="tp-select" @change="toPlayerId = $event.target.value">
        <option value="" disabled>选择玩家</option>
        <option
          v-for="p in availableRecipients"
          :key="p.id"
          :value="p.id"
        >
          {{ p.name }} ({{ p.score }})
        </option>
      </select>
    </div>

    <div class="tp-section">
      <label class="tp-label">金额</label>
      <QuickAmounts
        :amounts="transferAmounts"
        v-model="amount"
        @custom="showCustomInput = true"
      />
      <input
        v-if="showCustomInput"
        v-model.number="amount"
        type="number"
        class="tp-input"
        placeholder="输入金额"
        inputmode="numeric"
      />
    </div>

    <div class="tp-summary" v-if="fromPlayer && toPlayer && amount > 0">
      <span class="tp-summary__from">{{ fromPlayer.name }}</span>
      <span class="tp-summary__arrow">→</span>
      <span class="tp-summary__to">{{ toPlayer.name }}</span>
      <span class="tp-summary__amt">{{ amount.toLocaleString() }}</span>
    </div>

    <button
      class="tp-confirm"
      :disabled="!canSubmit"
      @click="handleSubmit"
    >
      确认转账 {{ amount > 0 ? amount.toLocaleString() : '' }}
    </button>
  </BottomSheet>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRoomStore } from '@/stores/room.js'
import { storeToRefs } from 'pinia'
import BottomSheet from './BottomSheet.vue'
import QuickAmounts from './QuickAmounts.vue'

const props = defineProps({
  visible: { type: Boolean, default: false }
})

const emit = defineEmits(['close', 'success'])

const room = useRoomStore()
const { players, playerId: myPlayerId, settings } = storeToRefs(room)

const mode = ref('me')
const fromPlayerId = ref(myPlayerId.value)
const toPlayerId = ref('')
const amount = ref(null)
const showCustomInput = ref(false)

const otherPlayers = computed(() => players.value.filter(p => p.id !== myPlayerId.value))

const availableRecipients = computed(() => {
  const fromId = mode.value === 'me' ? myPlayerId.value : fromPlayerId.value
  return players.value.filter(p => p.id !== fromId)
})

const fromPlayer = computed(() => players.value.find(p => p.id === fromPlayerId.value))
const toPlayer = computed(() => players.value.find(p => p.id === toPlayerId.value))

const transferAmounts = computed(() =>
  settings.value?.transferQuickAmounts || [50, 100, 200, 500, 1000]
)

const canSubmit = computed(() =>
  fromPlayer.value && toPlayer.value && amount.value > 0 &&
  (mode.value === 'other' || fromPlayer.value.score >= amount.value)
)

async function handleSubmit() {
  if (!canSubmit.value) return
  try {
    await room.makeTransfer(toPlayerId.value, amount.value)
    emit('success')
    emit('close')
    resetForm()
  } catch (e) {
    // error handled by caller
  }
}

function resetForm() {
  mode.value = 'me'
  fromPlayerId.value = myPlayerId.value
  toPlayerId.value = ''
  amount.value = null
  showCustomInput.value = false
}
</script>

<style lang="scss" scoped>
.tp-section {
  margin-bottom: var(--space-lg);
}

.tp-label {
  display: block;
  font-size: var(--text-caption-uppercase);
  font-weight: 500;
  letter-spacing: 1.5px;
  color: var(--color-muted);
  margin-bottom: var(--space-sm);
  text-transform: uppercase;
}

.tp-mode-switch {
  display: flex;
  gap: var(--space-xs);
  margin-bottom: var(--space-sm);

  button {
    flex: 1;
    padding: var(--space-sm);
    border: 1px solid var(--color-hairline);
    border-radius: var(--rounded-md);
    background: var(--color-canvas);
    color: var(--color-muted);
    font-family: var(--font-body);
    font-size: var(--text-body-sm);
    font-weight: 500;
    cursor: pointer;
    transition: all 0.12s ease;

    &.active {
      background-color: var(--color-primary);
      color: var(--color-on-primary);
      border-color: var(--color-primary);
    }
  }
}

.tp-select {
  width: 100%;
  padding: var(--space-sm);
  border: 1px solid var(--color-hairline);
  border-radius: var(--rounded-md);
  background-color: var(--color-canvas);
  color: var(--color-ink);
  font-family: var(--font-body);
  font-size: var(--text-body-md);
  height: 44px;
  outline: none;

  &:focus {
    border-color: var(--color-primary);
  }
}

.tp-input {
  width: 100%;
  margin-top: var(--space-sm);
  padding: var(--space-sm);
  border: 1px solid var(--color-hairline);
  border-radius: var(--rounded-md);
  background-color: var(--color-canvas);
  color: var(--color-ink);
  font-family: var(--font-display);
  font-size: var(--text-display-sm);
  height: 48px;
  text-align: center;
  outline: none;

  &:focus {
    border-color: var(--color-primary);
  }
}

.tp-summary {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-sm);
  padding: var(--space-md);
  background-color: var(--color-surface-card);
  border-radius: var(--rounded-md);
  margin-bottom: var(--space-lg);
  font-size: var(--text-title-sm);
  font-weight: 500;
}

.tp-summary__from { color: var(--color-error); }
.tp-summary__to { color: var(--color-success); }
.tp-summary__arrow { color: var(--color-muted); }
.tp-summary__amt {
  font-family: var(--font-display);
  font-size: var(--text-display-sm);
  color: var(--color-ink);
  margin-left: var(--space-xs);
}

.tp-confirm {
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

  &:active {
    background-color: var(--color-primary-active);
  }

  &:disabled {
    background-color: var(--color-primary-disabled);
    color: var(--color-muted);
    pointer-events: none;
  }
}
</style>

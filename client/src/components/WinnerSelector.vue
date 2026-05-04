<template>
  <div class="ws">
    <div class="ws-pot">
      <div class="ws-pot__label">奖池总额</div>
      <div class="ws-pot__value">{{ potTotal.toLocaleString() }}</div>
    </div>

    <div class="ws-section-label">选择赢家</div>

    <div
      v-for="(w, i) in winnerRows"
      :key="i"
      class="ws-row"
    >
      <select
        :value="w.playerId"
        class="ws-select"
        @change="w.playerId = $event.target.value; onChange()"
      >
        <option value="" disabled>选择赢家</option>
        <option
          v-for="p in availablePlayers(i)"
          :key="p.id"
          :value="p.id"
        >
          {{ p.name }}
        </option>
      </select>
      <div class="ws-share">
        <input
          :value="w.share"
          type="number"
          class="ws-share__input"
          @input="w.share = Number($event.target.value); onChange()"
        />
      </div>
      <button
        v-if="winnerRows.length > 1"
        class="ws-remove"
        @click="removeRow(i)"
      >
        ✕
      </button>
    </div>

    <div class="ws-actions">
      <button class="ws-btn ws-btn--add" @click="addRow">
        + 添加赢家
      </button>
      <button class="ws-btn ws-btn--split" @click="splitEvenly">
        均分奖池
      </button>
    </div>

    <div v-if="unallocated !== 0" class="ws-warning">
      {{ unallocated > 0 ? `还有 ${unallocated.toLocaleString()} 未分配` : `超出 ${Math.abs(unallocated).toLocaleString()}` }}
    </div>

    <button
      class="ws-confirm"
      :disabled="!isValid"
      @click="$emit('confirm', validWinners)"
    >
      确认分配
    </button>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'

const props = defineProps({
  potTotal: { type: Number, required: true },
  players: { type: Array, required: true }
})

const emit = defineEmits(['confirm'])

const winnerRows = ref([{ playerId: '', share: 0 }])

const unallocated = computed(() => {
  const total = winnerRows.value.reduce((s, w) => s + (w.share || 0), 0)
  return props.potTotal - total
})

const isValid = computed(() => {
  return unallocated.value === 0 &&
    winnerRows.value.every(w => w.playerId) &&
    winnerRows.value.length > 0
})

const validWinners = computed(() =>
  winnerRows.value
    .filter(w => w.playerId && w.share > 0)
    .map(w => {
      const p = props.players.find(pl => pl.id === w.playerId)
      return { playerId: w.playerId, playerName: p?.name || '', share: w.share }
    })
)

function availablePlayers(currentIndex) {
  const used = winnerRows.value
    .filter((_, i) => i !== currentIndex)
    .map(w => w.playerId)
    .filter(Boolean)
  return props.players.filter(p => !used.includes(p.id))
}

function addRow() {
  winnerRows.value.push({ playerId: '', share: 0 })
}

function removeRow(i) {
  winnerRows.value.splice(i, 1)
  onChange()
}

function splitEvenly() {
  const count = winnerRows.value.length
  const active = props.players.filter(p => p.isConnected)
  if (active.length === 0) return

  // Set first N connected players as winners
  winnerRows.value = active.slice(0, Math.min(count, active.length)).map(p => ({
    playerId: p.id,
    share: 0
  }))

  // Split evenly
  const share = Math.floor(props.potTotal / winnerRows.value.length)
  const remainder = props.potTotal - share * winnerRows.value.length
  winnerRows.value.forEach((w, i) => {
    w.share = i === 0 ? share + remainder : share
  })
}

function onChange() {
  // Reactive tracking
}

watch(() => props.potTotal, () => {
  if (winnerRows.value.length === 1 && !winnerRows.value[0].share) {
    winnerRows.value[0].share = props.potTotal
  }
})
</script>

<style lang="scss" scoped>
.ws {
  padding: var(--space-md) 0;
}

.ws-pot {
  text-align: center;
  margin-bottom: var(--space-xl);
  padding: var(--space-lg);
  background-color: var(--color-surface-card);
  border-radius: var(--rounded-lg);
}

.ws-pot__label {
  font-size: var(--text-caption-uppercase);
  font-weight: 500;
  letter-spacing: 1.5px;
  color: var(--color-muted);
  margin-bottom: var(--space-xs);
}

.ws-pot__value {
  font-family: var(--font-display);
  font-size: var(--text-display-md);
  font-weight: 400;
  letter-spacing: -0.5px;
  color: var(--color-ink);
}

.ws-section-label {
  font-size: var(--text-caption-uppercase);
  font-weight: 500;
  letter-spacing: 1.5px;
  color: var(--color-muted);
  margin-bottom: var(--space-sm);
}

.ws-row {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  margin-bottom: var(--space-sm);
}

.ws-select {
  flex: 2;
  padding: var(--space-sm);
  border: 1px solid var(--color-hairline);
  border-radius: var(--rounded-md);
  background: var(--color-canvas);
  color: var(--color-ink);
  font-family: var(--font-body);
  font-size: var(--text-body-md);
  height: 44px;
  outline: none;

  &:focus { border-color: var(--color-primary); }
}

.ws-share {
  flex: 1;
}

.ws-share__input {
  width: 100%;
  padding: var(--space-sm);
  border: 1px solid var(--color-hairline);
  border-radius: var(--rounded-md);
  background: var(--color-canvas);
  color: var(--color-ink);
  font-family: var(--font-display);
  font-size: var(--text-title-sm);
  height: 44px;
  text-align: center;
  outline: none;

  &:focus { border-color: var(--color-primary); }
}

.ws-remove {
  width: 32px;
  height: 32px;
  border: none;
  border-radius: var(--rounded-full);
  background: var(--color-surface-card);
  color: var(--color-muted);
  font-size: 14px;
  cursor: pointer;
  flex-shrink: 0;
}

.ws-actions {
  display: flex;
  gap: var(--space-sm);
  margin: var(--space-md) 0;
}

.ws-btn {
  flex: 1;
  padding: var(--space-sm);
  border: 1px solid var(--color-hairline);
  border-radius: var(--rounded-md);
  background: var(--color-canvas);
  color: var(--color-ink);
  font-family: var(--font-body);
  font-size: var(--text-body-sm);
  font-weight: 500;
  cursor: pointer;

  &--add {
    border-style: dashed;
    color: var(--color-primary);
  }

  &--split {
    background: var(--color-surface-card);
  }
}

.ws-warning {
  text-align: center;
  color: var(--color-error);
  font-size: var(--text-body-sm);
  font-weight: 500;
  padding: var(--space-sm);
  margin-bottom: var(--space-md);
}

.ws-confirm {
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

  &:active { background-color: var(--color-primary-active); }

  &:disabled {
    background-color: var(--color-primary-disabled);
    color: var(--color-muted);
    pointer-events: none;
  }
}
</style>

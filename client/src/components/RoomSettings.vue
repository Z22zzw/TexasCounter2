<template>
  <div class="rs">
    <!-- Mode switch -->
    <section class="rs-section">
      <h4 class="rs-section__title">模式切换</h4>
      <div class="rs-mode-switch">
        <button
          v-for="m in modes"
          :key="m.value"
          class="rs-mode-btn"
          :class="{ active: local.mode === m.value }"
          @click="local.mode = m.value"
        >
          {{ m.label }}
        </button>
      </div>
    </section>

    <!-- Quick amounts: Transfer -->
    <section class="rs-section">
      <h4 class="rs-section__title">直转快捷金额</h4>
      <div class="rs-chips">
        <span
          v-for="(a, i) in local.transferQuickAmounts"
          :key="'t'+i"
          class="rs-chip"
          @click="removeChip('transferQuickAmounts', i)"
        >
          {{ fmtAmount(a) }} ✕
        </span>
        <button class="rs-chip rs-chip--add" @click="addChip('transferQuickAmounts')">
          + 添加
        </button>
      </div>
    </section>

    <!-- Quick amounts: Pot -->
    <section class="rs-section">
      <h4 class="rs-section__title">奖池快捷金额</h4>
      <div class="rs-chips">
        <span
          v-for="(a, i) in local.potQuickAmounts"
          :key="'p'+i"
          class="rs-chip"
          @click="removeChip('potQuickAmounts', i)"
        >
          {{ fmtAmount(a) }} ✕
        </span>
        <button class="rs-chip rs-chip--add" @click="addChip('potQuickAmounts')">
          + 添加
        </button>
      </div>
    </section>

    <!-- Score rules -->
    <section class="rs-section">
      <h4 class="rs-section__title">积分规则</h4>
      <div class="rs-field">
        <label class="rs-field__label">初始积分</label>
        <input v-model.number="local.initialScore" type="number" class="rs-field__input" />
      </div>
      <div class="rs-field">
        <label class="rs-field__label">最低积分</label>
        <input v-model.number="local.minScore" type="number" class="rs-field__input" />
      </div>
    </section>

    <!-- Limits -->
    <section class="rs-section">
      <h4 class="rs-section__title">奖池限制</h4>
      <div class="rs-field">
        <label class="rs-field__label">单轮上限 (0=不限)</label>
        <input v-model.number="local.roundLimit" type="number" class="rs-field__input" />
      </div>
      <div class="rs-field">
        <label class="rs-field__label">单局上限 (0=不限)</label>
        <input v-model.number="local.handLimit" type="number" class="rs-field__input" />
      </div>
    </section>

    <!-- Toggles -->
    <section class="rs-section">
      <h4 class="rs-section__title">操作设置</h4>
      <div class="rs-toggle">
        <span class="rs-toggle__label">允许撤销转账 (5秒内)</span>
        <button
          class="rs-toggle__btn"
          :class="{ active: local.allowUndoTransfer }"
          @click="local.allowUndoTransfer = !local.allowUndoTransfer"
        />
      </div>
      <div class="rs-toggle">
        <span class="rs-toggle__label">允许撤销下注 (10秒内)</span>
        <button
          class="rs-toggle__btn"
          :class="{ active: local.allowUndoAction }"
          @click="local.allowUndoAction = !local.allowUndoAction"
        />
      </div>
      <div class="rs-field">
        <label class="rs-field__label">大额确认阈值 (0=不需要)</label>
        <input v-model.number="local.largeActionThreshold" type="number" class="rs-field__input" />
      </div>
    </section>

    <!-- Save -->
    <button class="rs-save" :disabled="saving" @click="handleSave">
      {{ saving ? '保存中...' : '保存设置' }}
    </button>

    <!-- New amount modal -->
    <div v-if="showAddModal" class="rs-modal-overlay" @click.self="showAddModal = false">
      <div class="rs-modal">
        <div class="rs-modal__title">添加金额</div>
        <input
          ref="newAmountInput"
          v-model.number="newAmountValue"
          type="number"
          class="rs-modal__input"
          placeholder="输入金额"
          inputmode="numeric"
        />
        <div class="rs-modal__actions">
          <button class="rs-btn-cancel" @click="showAddModal = false">取消</button>
          <button class="rs-btn-confirm" @click="confirmAddChip">确认</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref, watch } from 'vue'
import { useRoomStore } from '@/stores/room.js'

const room = useRoomStore()

const modes = [
  { value: 'transfer_only', label: '仅直转' },
  { value: 'pot_only', label: '仅奖池' },
  { value: 'mixed', label: '混合模式' }
]

const local = reactive({ ...room.settings })

const saving = ref(false)
const showAddModal = ref(false)
const newAmountValue = ref(null)
const addingTo = ref('')
const newAmountInput = ref(null)

watch(() => room.settings, (s) => {
  if (s) Object.assign(local, s)
}, { immediate: true, deep: true })

function fmtAmount(n) {
  return n >= 1000 ? (n / 1000).toFixed(0) + 'K' : String(n)
}

function addChip(key) {
  addingTo.value = key
  newAmountValue.value = null
  showAddModal.value = true
  setTimeout(() => newAmountInput.value?.focus(), 100)
}

function confirmAddChip() {
  if (newAmountValue.value && newAmountValue.value > 0) {
    const key = addingTo.value
    if (local[key].length < 8) {
      local[key] = [...local[key], newAmountValue.value].sort((a, b) => a - b)
    }
  }
  showAddModal.value = false
}

function removeChip(key, index) {
  if (local[key].length <= 1) return
  local[key] = local[key].filter((_, i) => i !== index)
}

async function handleSave() {
  saving.value = true
  try {
    await room.updateSettings({ ...local })
  } finally {
    saving.value = false
  }
}
</script>

<style lang="scss" scoped>
.rs {
  padding-bottom: var(--space-xxl);
}

.rs-section {
  margin-bottom: var(--space-xl);
}

.rs-section__title {
  font-size: var(--text-caption-uppercase);
  font-weight: 500;
  letter-spacing: 1.5px;
  color: var(--color-muted);
  margin-bottom: var(--space-sm);
  text-transform: uppercase;
}

.rs-mode-switch {
  display: flex;
  gap: var(--space-xs);
}

.rs-mode-btn {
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
    background: var(--color-primary);
    color: var(--color-on-primary);
    border-color: var(--color-primary);
  }
}

.rs-chips {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-xs);
}

.rs-chip {
  padding: var(--space-xs) var(--space-md);
  border: 1px solid var(--color-hairline);
  border-radius: var(--rounded-pill);
  background: var(--color-surface-card);
  font-size: var(--text-body-sm);
  font-weight: 500;
  cursor: pointer;

  &--add {
    border-style: dashed;
    color: var(--color-primary);
    background: transparent;
    font-weight: 500;
  }
}

.rs-field {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--space-sm) 0;

  & + & { border-top: 1px solid var(--color-hairline-soft); }
}

.rs-field__label {
  font-size: var(--text-body-sm);
  color: var(--color-body);
}

.rs-field__input {
  width: 120px;
  padding: var(--space-xs) var(--space-sm);
  border: 1px solid var(--color-hairline);
  border-radius: var(--rounded-md);
  background: var(--color-canvas);
  color: var(--color-ink);
  font-family: var(--font-body);
  font-size: var(--text-body-sm);
  height: 36px;
  text-align: center;
  outline: none;

  &:focus { border-color: var(--color-primary); }
}

.rs-toggle {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--space-sm) 0;

  & + & { border-top: 1px solid var(--color-hairline-soft); }
}

.rs-toggle__label {
  font-size: var(--text-body-sm);
  color: var(--color-body);
}

.rs-toggle__btn {
  width: 44px;
  height: 26px;
  border-radius: var(--rounded-pill);
  border: none;
  background: var(--color-hairline);
  cursor: pointer;
  position: relative;
  transition: background 0.2s ease;

  &::after {
    content: '';
    position: absolute;
    top: 3px;
    left: 3px;
    width: 20px;
    height: 20px;
    border-radius: 50%;
    background: #fff;
    transition: transform 0.2s ease;
  }

  &.active {
    background: var(--color-primary);

    &::after {
      transform: translateX(18px);
    }
  }
}

.rs-save {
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
  position: sticky;
  bottom: 0;

  &:active { background-color: var(--color-primary-active); }
  &:disabled {
    background-color: var(--color-primary-disabled);
    color: var(--color-muted);
  }
}

.rs-modal-overlay {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  background: rgba(20, 20, 19, 0.4);
  z-index: 9500;
  display: flex;
  align-items: center;
  justify-content: center;
}

.rs-modal {
  background: var(--color-canvas);
  border-radius: var(--rounded-lg);
  padding: var(--space-xl);
  width: 280px;
}

.rs-modal__title {
  font-family: var(--font-display);
  font-size: 20px;
  color: var(--color-ink);
  margin-bottom: var(--space-md);
}

.rs-modal__input {
  width: 100%;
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
  margin-bottom: var(--space-md);

  &:focus { border-color: var(--color-primary); }
}

.rs-modal__actions {
  display: flex;
  gap: var(--space-sm);
}

.rs-btn-cancel, .rs-btn-confirm {
  flex: 1;
  height: 40px;
  border-radius: var(--rounded-md);
  font-family: var(--font-body);
  font-size: var(--text-button);
  font-weight: 500;
  cursor: pointer;
}

.rs-btn-cancel {
  border: 1px solid var(--color-hairline);
  background: var(--color-canvas);
  color: var(--color-ink);
}

.rs-btn-confirm {
  border: none;
  background: var(--color-primary);
  color: var(--color-on-primary);
}
</style>

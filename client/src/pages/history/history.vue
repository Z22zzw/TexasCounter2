<template>
  <div class="history">
    <!-- Top bar -->
    <div class="history-topbar safe-area-top">
      <button class="history-back" @click="goBack">
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
          <path d="M12 4l-6 6 6 6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
        </svg>
      </button>
      <div class="history-topbar__title">历史记录</div>
      <div style="width:36px" />
    </div>

    <!-- Tab switch -->
    <div class="history-tabs">
      <button
        class="history-tab"
        :class="{ active: tab === 'hands' }"
        @click="tab = 'hands'"
      >
        牌局记录
      </button>
      <button
        class="history-tab"
        :class="{ active: tab === 'transfers' }"
        @click="tab = 'transfers'"
      >
        转账记录
      </button>
    </div>

    <scroll-view class="history-scroll" scroll-y enhanced show-scrollbar="false">
      <!-- Hands -->
      <template v-if="tab === 'hands'">
        <div v-if="!hands.length" class="history-empty">
          暂无牌局记录
        </div>
        <div v-for="h in hands" :key="h.id" class="history-card">
          <div class="history-card__header">
            <span class="history-card__num">第 {{ h.hand_number }} 局</span>
            <span class="history-card__time">{{ formatTime(h.ended_at || h.started_at) }}</span>
          </div>
          <div class="history-card__pot">
            奖池 <strong>{{ (h.pot_total || 0).toLocaleString() }}</strong>
          </div>
          <div class="history-card__winners">
            <span
              v-for="w in (h.winners || [])"
              :key="w.id"
              class="history-card__winner"
            >
              {{ w.player_name }} <span class="history-card__share">+{{ w.share }}</span>
            </span>
          </div>
          <details class="history-card__details">
            <summary>查看投注记录 ({{ (h.actions || []).length }})</summary>
            <div class="history-card__action" v-for="a in (h.actions || [])" :key="a.id">
              <span class="history-card__round">{{ a.round }}</span>
              <span>{{ a.player_name }}</span>
              <span class="history-card__atype">{{ actionLabel(a.type) }}</span>
              <span v-if="a.amount" class="history-card__aamount">{{ a.amount }}</span>
            </div>
          </details>
        </div>
      </template>

      <!-- Transfers -->
      <template v-if="tab === 'transfers'">
        <div v-if="!transfers.length" class="history-empty">
          暂无转账记录
        </div>
        <div v-for="t in transfers" :key="t.id" class="history-tx">
          <div class="history-tx__players">
            <span class="history-tx__from">{{ t.from_player_name }}</span>
            <span class="history-tx__arrow">→</span>
            <span class="history-tx__to">{{ t.to_player_name }}</span>
          </div>
          <div class="history-tx__right">
            <span class="history-tx__amount">{{ t.amount.toLocaleString() }}</span>
            <span class="history-tx__time">{{ formatTime(t.created_at) }}</span>
          </div>
        </div>
      </template>
    </scroll-view>
  </div>
</template>

<script setup>
import { ref, inject, onMounted } from 'vue'
import { useSocketStore } from '@/stores/socket.js'
import { useRoomStore } from '@/stores/room.js'

const sock = useSocketStore()
const room = useRoomStore()
const toast = inject('toast')

const tab = ref('hands')
const hands = ref([])
const transfers = ref([])

onMounted(async () => {
  try {
    const result = await sock.emit('get_history', {})
    hands.value = result.hands || []
    transfers.value = result.transfers || []
  } catch (e) {
    toast.show('加载历史失败', 'error')
  }
})

function actionLabel(t) {
  const map = { bet: '下注', raise: '加注', call: '跟注', check: '过牌', fold: '弃牌', all_in: 'ALL IN' }
  return map[t] || t
}

function formatTime(ts) {
  if (!ts) return ''
  const d = new Date(ts)
  const now = new Date()
  const diff = now - d
  if (diff < 60000) return '刚刚'
  if (diff < 3600000) return Math.floor(diff / 60000) + '分钟前'
  if (diff < 86400000) return Math.floor(diff / 3600000) + '小时前'
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${mm}-${dd} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`
}

function goBack() {
  uni.navigateBack()
}
</script>

<style lang="scss" scoped>
.history {
  min-height: 100vh;
  background-color: var(--color-canvas);
}

.history-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--space-md) var(--space-lg);
  background-color: var(--color-canvas);
  position: sticky;
  top: 0;
  z-index: 100;
}

.history-back {
  width: 36px;
  height: 36px;
  border: 1px solid var(--color-hairline);
  border-radius: var(--rounded-full);
  background: var(--color-canvas);
  color: var(--color-ink);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.history-topbar__title {
  font-family: var(--font-display);
  font-size: var(--text-title-sm);
  color: var(--color-ink);
  font-weight: 500;
}

.history-tabs {
  display: flex;
  gap: var(--space-xs);
  padding: 0 var(--space-lg) var(--space-md);
}

.history-tab {
  padding: var(--space-xs) var(--space-md);
  border: none;
  border-radius: var(--rounded-md);
  background: transparent;
  color: var(--color-muted);
  font-family: var(--font-body);
  font-size: var(--text-nav-link);
  font-weight: 500;
  cursor: pointer;

  &.active {
    background-color: var(--color-surface-card);
    color: var(--color-ink);
  }
}

.history-scroll {
  padding: 0 var(--space-lg);
  height: calc(100vh - 108px);
}

.history-empty {
  text-align: center;
  color: var(--color-muted-soft);
  padding: var(--space-xxl) 0;
  font-size: var(--text-body-sm);
}

.history-card {
  padding: var(--space-md);
  background-color: var(--color-surface-card);
  border-radius: var(--rounded-lg);
  margin-bottom: var(--space-md);
}

.history-card__header {
  display: flex;
  justify-content: space-between;
  margin-bottom: var(--space-xs);
}

.history-card__num {
  font-weight: 500;
  color: var(--color-ink);
}

.history-card__time {
  font-size: var(--text-caption);
  color: var(--color-muted-soft);
}

.history-card__pot {
  font-size: var(--text-body-sm);
  color: var(--color-body);
  margin-bottom: var(--space-xs);

  strong {
    font-family: var(--font-display);
    color: var(--color-ink);
  }
}

.history-card__winners {
  margin-bottom: var(--space-sm);
}

.history-card__winner {
  font-size: var(--text-body-sm);
  margin-right: var(--space-md);
}

.history-card__share {
  color: var(--color-success);
  font-weight: 500;
}

.history-card__details {
  border-top: 1px solid var(--color-hairline);
  padding-top: var(--space-sm);

  summary {
    font-size: var(--text-caption);
    color: var(--color-muted);
    cursor: pointer;
    margin-bottom: var(--space-xs);
  }
}

.history-card__action {
  display: flex;
  gap: var(--space-xs);
  align-items: center;
  font-size: var(--text-caption);
  padding: 2px 0;
}

.history-card__round {
  padding: 0 6px;
  border-radius: var(--rounded-pill);
  background: var(--color-surface-cream-strong);
  font-size: 11px;
  font-weight: 500;
  color: var(--color-muted);
}

.history-card__atype {
  color: var(--color-muted);
}

.history-card__aamount {
  font-weight: 500;
  color: var(--color-ink);
  margin-left: auto;
}

.history-tx {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: var(--space-md);
  background: var(--color-surface-card);
  border-radius: var(--rounded-md);
  margin-bottom: var(--space-xs);
}

.history-tx__players {
  font-size: var(--text-body-sm);
}

.history-tx__from { color: var(--color-error); }
.history-tx__to { color: var(--color-success); }
.history-tx__arrow { color: var(--color-muted); margin: 0 var(--space-xs); }

.history-tx__right {
  text-align: right;
}

.history-tx__amount {
  font-family: var(--font-display);
  font-size: var(--text-title-sm);
  font-weight: 500;
  color: var(--color-ink);
  display: block;
}

.history-tx__time {
  font-size: var(--text-caption);
  color: var(--color-muted-soft);
}
</style>

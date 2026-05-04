<template>
  <div
    class="player-card"
    :class="{
      selected,
      disconnected: !player.isConnected,
      clickable: !!$attrs.onClick
    }"
    @click="$emit('click')"
  >
    <div class="player-card__left">
      <div class="player-card__avatar">
        {{ player.name.charAt(0) }}
      </div>
      <div class="player-card__info">
        <div class="player-card__name">
          {{ player.name }}
          <span v-if="isHost" class="player-card__host">👑</span>
        </div>
        <div v-if="handBet != null" class="player-card__bet">
          本局: {{ handBet }}
        </div>
      </div>
    </div>
    <div class="player-card__right">
      <div class="player-card__score" :class="scoreAnimClass">
        {{ player.score.toLocaleString() }}
      </div>
      <div class="player-card__label">积分</div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  player: { type: Object, required: true },
  isHost: { type: Boolean, default: false },
  selected: { type: Boolean, default: false },
  handBet: { type: Number, default: null },
  scoreAnim: { type: String, default: '' }
})

defineEmits(['click'])

const scoreAnimClass = computed(() => {
  if (props.scoreAnim === 'up') return 'score-up-anim'
  if (props.scoreAnim === 'down') return 'score-down-anim'
  return ''
})
</script>

<style lang="scss" scoped>
.player-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--space-md);
  background-color: var(--color-surface-card);
  border-radius: var(--rounded-lg);
  border: 2px solid transparent;
  transition: border-color 0.15s ease, opacity 0.2s ease;

  &.selected {
    border-color: var(--color-primary);
  }

  &.disconnected {
    opacity: 0.5;
  }

  &.clickable {
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;

    &:active {
      background-color: var(--color-surface-cream-strong);
    }
  }
}

.player-card__left {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
}

.player-card__avatar {
  width: 40px;
  height: 40px;
  border-radius: var(--rounded-full);
  background-color: var(--color-primary);
  color: var(--color-on-primary);
  font-family: var(--font-display);
  font-size: var(--text-title-sm);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.player-card__info {
  display: flex;
  flex-direction: column;
}

.player-card__name {
  font-family: var(--font-body);
  font-size: var(--text-title-sm);
  font-weight: 500;
  color: var(--color-ink);
  line-height: 1.4;
}

.player-card__host {
  font-size: 12px;
}

.player-card__bet {
  font-size: var(--text-caption);
  color: var(--color-muted);
  margin-top: 2px;
}

.player-card__right {
  text-align: right;
}

.player-card__score {
  font-family: var(--font-display);
  font-size: var(--text-display-sm);
  font-weight: 400;
  letter-spacing: -0.3px;
  color: var(--color-ink);
  line-height: 1.2;
}

.player-card__label {
  font-size: var(--text-caption-uppercase);
  font-weight: 500;
  letter-spacing: 1.5px;
  color: var(--color-muted-soft);
  text-transform: uppercase;
  margin-top: 2px;
}
</style>

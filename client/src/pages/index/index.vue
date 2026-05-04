<template>
  <div class="home">
    <ConnectionStatus />

    <div class="home-hero">
      <div class="home-brand">♠ ♥ ♣ ♦</div>
      <h1 class="home-title">牌局计分</h1>
      <p class="home-sub">线下德州扑克 · 实时同步计分</p>
    </div>

    <!-- Nickname input -->
    <div class="home-form">
      <label class="home-label">你的昵称</label>
      <input
        v-model="playerName"
        class="home-input"
        placeholder="输入昵称"
        maxlength="12"
        @confirm="handleCreate"
      />
    </div>

    <!-- Create room -->
    <button
      class="home-btn home-btn--primary"
      :disabled="!playerName.trim() || loading"
      @click="handleCreate"
    >
      {{ loading && mode === 'create' ? '创建中...' : '创建房间' }}
    </button>

    <!-- Divider -->
    <div class="home-divider">
      <span class="home-divider__text">或加入已有房间</span>
    </div>

    <!-- Join room -->
    <div class="home-form">
      <label class="home-label">房间号</label>
      <input
        v-model="roomId"
        class="home-input home-input--room"
        placeholder="输入 6 位房间号"
        maxlength="6"
        type="number"
        @confirm="handleJoin"
      />
    </div>

    <button
      class="home-btn home-btn--secondary"
      :disabled="!canJoin || loading"
      @click="handleJoin"
    >
      {{ loading && mode === 'join' ? '加入中...' : '加入房间' }}
    </button>

    <!-- Last room quick join -->
    <div v-if="lastRoom && lastPlayerId" class="home-last">
      <button class="home-btn home-btn--text" @click="handleReconnect">
        重新连接上次房间 {{ lastRoom }}
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, inject } from 'vue'
import { useSocketStore } from '@/stores/socket.js'
import { useRoomStore } from '@/stores/room.js'
import { getNickname, setNickname, getLastRoom, setLastRoom, getLastPlayerId, setLastPlayerId } from '@/utils/storage.js'
import ConnectionStatus from '@/components/ConnectionStatus.vue'

const sock = useSocketStore()
const room = useRoomStore()
const toast = inject('toast')

const playerName = ref(getNickname())
const roomId = ref('')
const loading = ref(false)
const mode = ref('')

const lastRoom = ref(getLastRoom())
const lastPlayerId = ref(getLastPlayerId())

const canJoin = computed(() =>
  playerName.value.trim() && roomId.value.length === 6
)

onMounted(() => {
  sock.connect()
})

async function handleCreate() {
  if (!playerName.value.trim() || loading.value) return
  loading.value = true
  mode.value = 'create'
  try {
    setNickname(playerName.value.trim())
    await room.createRoom(playerName.value.trim())
    setLastRoom(room.roomId)
    setLastPlayerId(room.playerId)
    setupSocketListeners()
    uni.redirectTo({ url: '/pages/room/room' })
  } catch (e) {
    toast.show(e.message, 'error')
  } finally {
    loading.value = false
  }
}

async function handleJoin() {
  if (!canJoin.value || loading.value) return
  loading.value = true
  mode.value = 'join'
  try {
    setNickname(playerName.value.trim())
    await room.joinRoom(roomId.value, playerName.value.trim())
    setLastRoom(room.roomId)
    setLastPlayerId(room.playerId)
    setupSocketListeners()
    uni.redirectTo({ url: '/pages/room/room' })
  } catch (e) {
    toast.show(e.message, 'error')
  } finally {
    loading.value = false
  }
}

async function handleReconnect() {
  if (!lastRoom.value || !lastPlayerId.value) return
  loading.value = true
  mode.value = 'reconnect'
  try {
    const nick = getNickname() || playerName.value.trim() || '玩家'
    await sock.emit('reconnect_room', { roomId: lastRoom.value, playerId: lastPlayerId.value, playerName: nick })
    // Handle response in on()
    room.roomId = lastRoom.value
    room.playerId = lastPlayerId.value
    setupSocketListeners()
    uni.redirectTo({ url: '/pages/room/room' })
  } catch (e) {
    toast.show(e.message, 'error')
  } finally {
    loading.value = false
  }
}

function setupSocketListeners() {
  sock.on('player_joined', (data) => room.applyPlayerJoined(data.player))
  sock.on('player_left', (data) => room.applyPlayerLeft(data.playerId))
  sock.on('player_disconnected', (data) => room.applyPlayerDisconnected(data.playerId))
  sock.on('player_reconnected', (data) => room.applyPlayerReconnected(data.playerId))
  sock.on('room_settings_updated', (data) => room.applySettingsUpdated(data.settings))
  sock.on('scores_reset', (data) => room.applyScoresReset(data.players, data.initialScore))
  sock.on('transfer_made', (data) => room.applyTransferMade(data.transfer, data.players))
  sock.on('scores_updated', (data) => room.applyScoresUpdated(data.players))
}
</script>

<style lang="scss" scoped>
.home {
  min-height: 100vh;
  padding: var(--space-xxl) var(--space-lg);
  display: flex;
  flex-direction: column;
  justify-content: center;
  background-color: var(--color-canvas);
}

.home-hero {
  text-align: center;
  margin-bottom: var(--space-xxl);
}

.home-brand {
  font-size: 28px;
  letter-spacing: 8px;
  color: var(--color-muted-soft);
  margin-bottom: var(--space-md);
}

.home-title {
  font-family: var(--font-display);
  font-size: var(--text-display-md);
  font-weight: 400;
  letter-spacing: -0.5px;
  color: var(--color-ink);
  line-height: 1.15;
  margin-bottom: var(--space-xs);
}

.home-sub {
  font-size: var(--text-body-md);
  color: var(--color-muted);
  line-height: 1.55;
}

.home-form {
  margin-bottom: var(--space-md);
}

.home-label {
  display: block;
  font-size: var(--text-caption-uppercase);
  font-weight: 500;
  letter-spacing: 1.5px;
  color: var(--color-muted);
  margin-bottom: var(--space-xs);
  text-transform: uppercase;
}

.home-input {
  width: 100%;
  padding: var(--space-sm) var(--space-md);
  border: 1px solid var(--color-hairline);
  border-radius: var(--rounded-md);
  background-color: var(--color-canvas);
  color: var(--color-ink);
  font-family: var(--font-body);
  font-size: var(--text-body-md);
  height: 48px;
  outline: none;
  transition: border-color 0.15s ease;

  &:focus {
    border-color: var(--color-primary);
    box-shadow: 0 0 0 3px rgba(204, 120, 92, 0.15);
  }

  &::placeholder { color: var(--color-muted-soft); }

  &--room {
    font-family: var(--font-display);
    font-size: var(--text-display-sm);
    text-align: center;
    letter-spacing: 4px;
  }
}

.home-btn {
  width: 100%;
  height: 48px;
  border-radius: var(--rounded-md);
  font-family: var(--font-body);
  font-size: var(--text-title-sm);
  font-weight: 500;
  cursor: pointer;
  transition: background-color 0.15s ease;
  margin-bottom: var(--space-md);

  &--primary {
    border: none;
    background-color: var(--color-primary);
    color: var(--color-on-primary);

    &:active { background-color: var(--color-primary-active); }
  }

  &--secondary {
    border: 1px solid var(--color-hairline);
    background-color: var(--color-canvas);
    color: var(--color-ink);

    &:active { background-color: var(--color-surface-soft); }
  }

  &--text {
    border: none;
    background: transparent;
    color: var(--color-primary);
    font-size: var(--text-body-sm);
    height: auto;
    margin-bottom: 0;
  }

  &:disabled {
    background-color: var(--color-primary-disabled);
    color: var(--color-muted);
    pointer-events: none;
    border-color: transparent;
  }
}

.home-divider {
  display: flex;
  align-items: center;
  gap: var(--space-md);
  margin-bottom: var(--space-lg);

  &::before, &::after {
    content: '';
    flex: 1;
    height: 1px;
    background-color: var(--color-hairline);
  }

  &__text {
    font-size: var(--text-body-sm);
    color: var(--color-muted-soft);
    white-space: nowrap;
  }
}

.home-last {
  margin-top: var(--space-md);
  text-align: center;
}
</style>

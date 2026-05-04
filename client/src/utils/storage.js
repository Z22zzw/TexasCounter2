const PREFIX = 'poker_'

export function getStorage(key) {
  try {
    const v = uni.getStorageSync(PREFIX + key)
    return v
  } catch { return null }
}

export function setStorage(key, value) {
  try {
    uni.setStorageSync(PREFIX + key, value)
  } catch { /* quota exceeded */ }
}

export function removeStorage(key) {
  try {
    uni.removeStorageSync(PREFIX + key)
  } catch { /* ignore */ }
}

export function getNickname() {
  return getStorage('nickname') || ''
}

export function setNickname(name) {
  setStorage('nickname', name)
}

export function getLastRoom() {
  return getStorage('lastRoom') || ''
}

export function setLastRoom(roomId) {
  setStorage('lastRoom', roomId)
}

export function getLastPlayerId() {
  return getStorage('lastPlayerId') || ''
}

export function setLastPlayerId(id) {
  setStorage('lastPlayerId', id)
}

export const rounds = { preflop: '翻牌前', flop: '翻牌', turn: '转牌', river: '河牌' }
export const actions = { bet: '下注', raise: '加注', call: '跟注', check: '过牌', fold: '弃牌', all_in: '全下' }
export const modes = { mixed: '混合', pot_only: '仅奖池', transfer_only: '仅直转' }

export function points(value) {
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}

export function whole(value, allowZero = false) {
  return /^\d+$/.test(String(value)) && Number.isSafeInteger(Number(value)) &&
    (allowZero || Number(value) > 0)
}

export function notice(title) {
  uni.showToast({ title, icon: 'none' })
}

export async function confirmAction(title, content, confirmText = '确认') {
  const { confirm } = await uni.showModal({ title, content, confirmText })
  return confirm
}

export function showRoom() {
  const pages = getCurrentPages()
  const index = pages.findIndex(page => page.route === 'pages/room/room')
  if (index < 0) return uni.reLaunch({ url: '/pages/index/index' })
  const delta = pages.length - index - 1
  if (delta > 0) uni.navigateBack({ delta })
}

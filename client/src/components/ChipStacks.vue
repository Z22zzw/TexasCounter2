<template>
  <view class="stacks" aria-hidden="true">
    <view class="shadow" />
    <view v-for="stack in stacks" :key="stack.name" class="tower" :class="stack.name">
      <view v-for="n in stack.count" :key="n" class="chip">
        <view class="rim"><view class="face">{{ stack.suit }}</view></view>
      </view>
    </view>
  </view>
</template>

<script setup>
const stacks = [
  { name: 'ivory', count: 4, suit: '♣' },
  { name: 'coral', count: 6, suit: '♦' },
  { name: 'jade', count: 2, suit: '♠' }
]
</script>

<style lang="scss" scoped>
.stacks {
  width: 248px;
  height: 146px;
  position: relative;
  transform: rotate(-8deg);
  margin: 0 auto;
}
.shadow { position: absolute; left: 12px; bottom: 0; width: 217px; height: 58px; background: var(--color-shadow); border-radius: 50%; transform: rotate(5deg); }
.tower { position: absolute; display: flex; flex-direction: column-reverse; }
.ivory { --fill: var(--color-paper); --suit: var(--color-action); --side: var(--color-surface-cream-strong); left: 8px; bottom: 28px; }
.coral { --fill: var(--color-primary); --suit: var(--color-paper); --side: var(--color-primary-active); right: 14px; bottom: 39px; }
.jade { --fill: var(--color-teal-ink); --suit: var(--color-paper); --side: var(--color-teal-ink); left: 65px; bottom: 9px; transform: rotate(12deg); }
.chip {
  position: relative;
  width: 116px;
  height: 62px;
  margin-top: -51px;
  border-radius: 50%;
  background: var(--side);
  border: 2px solid var(--color-surface-dark);
  background-image: repeating-linear-gradient(90deg,transparent 0 16px,var(--suit) 16px 25px,transparent 25px 36px);
}
.rim {
  position: absolute;
  top: -12px;
  left: -2px;
  width: 116px;
  height: 62px;
  border-radius: 50%;
  border: 2px solid var(--color-surface-dark);
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--fill);
  background-image: repeating-conic-gradient(var(--suit) 0deg 10deg, var(--fill) 10deg 36deg);
}
.face {
  width: 82px;
  height: 43px;
  background: var(--fill);
  color: var(--suit);
  border: 1px solid var(--color-surface-dark);
  box-shadow: 0 0 0 3px var(--fill);
  border-radius: 50%;
  text-align: center;
  font: 600 var(--text-display-md)/40px Georgia, serif;
}
</style>

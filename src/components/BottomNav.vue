<template>
  <view class="bottom-nav-wrap">
    <view class="bottom-nav">
      <view class="nav-item" :class="{ active: active === 'ledger' }" @click="emitChange('ledger')">
        <image
          class="nav-icon"
          :src="lucideIconUrl(LUCIDE.navLedger, active === 'ledger' ? ICON_HEX.mind : ICON_HEX.ink)"
          mode="aspectFit"
        />
        <text class="nav-text">记账</text>
      </view>
      <view class="nav-item" :class="{ active: active === 'profile' }" @click="emitChange('profile')">
        <image
          class="nav-icon"
          :src="lucideIconUrl(LUCIDE.navWallet, active === 'profile' ? ICON_HEX.mind : ICON_HEX.ink)"
          mode="aspectFit"
        />
        <text class="nav-text">我的</text>
      </view>
    </view>
    <view v-if="showFab" class="nav-fab" @click="emit('fab')">
      <text class="nav-fab-plus">+</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { lucideIconUrl, LUCIDE, ICON_HEX } from '@/utils/iconifyLucide';

const props = withDefaults(
  defineProps<{
    active: 'ledger' | 'profile';
    showFab?: boolean;
  }>(),
  { showFab: true }
);

const emit = defineEmits<{
  (e: 'change', value: 'ledger' | 'profile'): void;
  (e: 'fab'): void;
}>();

const emitChange = (value: 'ledger' | 'profile') => {
  if (value !== props.active) {
    emit('change', value);
  }
};
</script>

<style scoped>
.bottom-nav-wrap {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 999;
  pointer-events: none;
}

.bottom-nav-wrap .bottom-nav,
.bottom-nav-wrap .nav-fab {
  pointer-events: auto;
}

.bottom-nav {
  min-height: 58px;
  padding-bottom: calc(8px + env(safe-area-inset-bottom));
  padding-top: 10px;
  background: var(--color-card);
  border-top: 1px solid rgba(26, 28, 30, 0.06);
  box-shadow: 0 -4px 24px rgba(0, 0, 0, 0.04);
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  padding-left: 48px;
  padding-right: 48px;
}

.nav-item {
  flex: 0 0 auto;
  width: 72px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  padding-bottom: 4px;
  color: var(--color-ink);
}

.nav-item.active {
  color: var(--color-accent-mind);
}

.nav-icon {
  width: 24px;
  height: 24px;
}

.nav-text {
  font-family: var(--font-display);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
}

.nav-item.active .nav-text {
  font-weight: 700;
}

.nav-fab {
  position: absolute;
  left: 50%;
  bottom: calc(22px + env(safe-area-inset-bottom));
  transform: translateX(-50%);
  width: 58px;
  height: 58px;
  border-radius: var(--radius-pill);
  background: var(--color-accent);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 8px 28px rgba(176, 242, 71, 0.45), 0 4px 12px rgba(0, 0, 0, 0.12);
}

.nav-fab:active {
  opacity: 0.92;
  transform: translateX(-50%) scale(0.98);
}

.nav-fab-plus {
  font-size: 32px;
  font-weight: 400;
  color: var(--color-on-accent);
  line-height: 1;
  margin-top: -3px;
  font-family: var(--font-display);
}
</style>

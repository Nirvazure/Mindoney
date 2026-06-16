<template>
  <view class="profile-page" :style="{ paddingBottom: `calc(88px + env(safe-area-inset-bottom))` }">
    <view class="profile-scroll" :style="{ paddingTop: statusBarHeight + 'px' }">
      <BaseCard customClass="wallet-hero-card">
        <view class="wallet-hero-top">
          <view class="avatar-wrap" @click="pickAvatar">
            <image v-if="avatarUri" class="avatar-img" :src="avatarUri" mode="aspectFill" />
            <image
              v-else
              class="avatar-img avatar-fallback"
              :src="lucideIconUrl(LUCIDE.navWallet, ICON_HEX.ink)"
              mode="aspectFit"
            />
          </view>
          <view class="wallet-hero-text">
            <text class="wallet-kicker">Mindoney</text>
            <view class="wallet-title-row flex-between">
              <text class="wallet-page-title font-display">我的</text>
              <view class="sync-btn" @click.stop="onSyncTap">
                <text class="sync-btn-t">同步</text>
              </view>
            </view>
            <text class="wallet-page-sub">账号与主钱包</text>
          </view>
        </view>
        <view class="wallet-row flex-between">
          <view>
            <text class="wallet-label">主钱包</text>
            <text class="wallet-balance font-display">¥{{ walletBalanceText }}</text>
          </view>
          <view class="wallet-topup" @click.stop="showTopUpKeypad = true">
            <text class="wallet-topup-t">充值</text>
          </view>
        </view>
        <text class="wallet-hint">应用内资金池，可划入主钱包关联的梦想</text>
      </BaseCard>

      <view class="dream-tabs">
        <view class="dream-tabs-track">
          <view
            class="dream-tab"
            :class="{ active: dreamTab === 'active' }"
            @click="dreamTab = 'active'"
          >
            <text class="dream-tab-t">进行中</text>
          </view>
          <view
            class="dream-tab"
            :class="{ active: dreamTab === 'archived' }"
            @click="dreamTab = 'archived'"
          >
            <text class="dream-tab-t">归档</text>
          </view>
        </view>
      </view>

      <view class="dreams-content">
        <template v-if="dreamTab === 'active'">
          <BaseCard v-if="activeDreams.length === 0" customClass="hint-card">
            <text class="text-sub">暂无进行中的梦想，点中间 + 新建</text>
          </BaseCard>
          <BaseCard
            v-for="dream in activeDreams"
            :key="dream.id"
            customClass="dream-card dream-card--media"
            @click="openLedger(dream.id)"
          >
            <view class="dream-media">
              <image class="dream-media-img" :src="resolveCover(dream)" mode="aspectFill" />
              <view class="dream-media-scrim" />
              <view class="dream-media-stack">
                <text class="dream-media-title font-display">{{ dream.title }}</text>
                <text class="dream-media-amounts font-display">
                  <text class="dream-media-saved">¥{{ formatDreamMoney(dream.mindTah + dream.realTah) }}</text>
                  <text class="dream-media-slash">/</text>
                  <text class="dream-media-goal">¥{{ formatDreamMoney(dream.totalPrice) }}</text>
                </text>
                <view class="dream-media-meta">
                  <text class="dream-media-meta-t">{{
                    dream.mode === 'strict' ? '严格模式' : '代价模式'
                  }}</text>
                  <text class="dream-media-dot">·</text>
                  <text class="dream-media-cta" @click.stop="openLedger(dream.id)">记账</text>
                </view>
              </view>
            </view>
          </BaseCard>
        </template>

        <template v-else>
          <BaseCard v-if="archivedDreams.length === 0" customClass="hint-card">
            <text class="text-sub">暂无归档</text>
          </BaseCard>
          <SwipeRevealRow
            v-for="dream in archivedDreams"
            :key="dream.id"
            :row-id="dream.id"
            :active-row-id="archiveSwipeOpenId"
            @update:active-row-id="archiveSwipeOpenId = $event"
            @delete="onArchiveDelete(dream.id)"
            @content-click="openArchive(dream.id)"
          >
            <BaseCard customClass="dream-card dream-card--media finished archive-card-inner">
              <view class="dream-media dream-media--arch">
                <image class="dream-media-img" :src="resolveCover(dream)" mode="aspectFill" />
                <view class="dream-media-scrim" />
                <view class="dream-media-stack">
                  <text class="dream-media-title font-display">{{ dream.title }}</text>
                  <text class="dream-media-amounts font-display">
                    <text class="dream-media-saved">¥{{ formatDreamMoney(dream.mindTah + dream.realTah) }}</text>
                    <text class="dream-media-slash">/</text>
                    <text class="dream-media-goal">¥{{ formatDreamMoney(dream.totalPrice) }}</text>
                  </text>
                  <view class="dream-media-meta">
                    <text class="dream-media-meta-em">已达成</text>
                    <text class="dream-media-dot">·</text>
                    <text class="dream-media-meta-t">完成于 {{ formatFinishedAt(dream.finishedAt) }}</text>
                  </view>
                </view>
              </view>
            </BaseCard>
          </SwipeRevealRow>
        </template>
      </view>
    </view>

    <BottomNav active="profile" @change="handleNavChange" @fab="goToCreate" />

    <NumericKeypad
      variant="amountOnly"
      amount-only-label="主钱包充值"
      :show="showTopUpKeypad"
      @close="showTopUpKeypad = false"
      @confirm="onTopUpConfirm"
    />
  </view>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import { storeToRefs } from 'pinia';
import { useStatusBar } from '@/utils/useStatusBar';
import { useDreamStore } from '@/stores/dream';
import { useWalletStore } from '@/stores/wallet';
import BaseCard from '@/components/BaseCard.vue';
import NumericKeypad from '@/components/NumericKeypad.vue';
import BottomNav from '@/components/BottomNav.vue';
import SwipeRevealRow from '@/components/SwipeRevealRow.vue';
import { resolveCover } from '@/utils/cover';
import { lucideIconUrl, LUCIDE, ICON_HEX } from '@/utils/iconifyLucide';
import { formatTxDateTime } from '@/utils/formatDateTime';

const AVATAR_STORAGE_KEY = 'mindoney_avatar_v1';

const { statusBarHeight } = useStatusBar();
const dreamStore = useDreamStore();
const walletStore = useWalletStore();
const { activeDreams, archivedDreams } = storeToRefs(dreamStore);
const { balance } = storeToRefs(walletStore);
const { selectDream, deleteDream } = dreamStore;

const dreamTab = ref<'active' | 'archived'>('active');
const archiveSwipeOpenId = ref<string | null>(null);

const avatarUri = ref('');
const showTopUpKeypad = ref(false);

const walletBalanceText = computed(() => {
  const b = balance.value;
  return b % 1 === 0 ? String(b) : b.toFixed(2);
});

const onSyncTap = () => {
  uni.navigateTo({ url: '/pages/login/login' });
};

const loadAvatar = () => {
  try {
    const p = uni.getStorageSync(AVATAR_STORAGE_KEY) as string;
    avatarUri.value = p && typeof p === 'string' ? p : '';
  } catch {
    avatarUri.value = '';
  }
};

onShow(() => {
  loadAvatar();
});

const pickAvatar = () => {
  uni.chooseImage({
    count: 1,
    sizeType: ['compressed', 'original'],
    sourceType: ['album', 'camera'],
    success: (res) => {
      const path = res.tempFilePaths[0];
      if (!path) return;
      avatarUri.value = path;
      try {
        uni.setStorageSync(AVATAR_STORAGE_KEY, path);
      } catch {
        /* ignore */
      }
    }
  });
};

const onTopUpConfirm = async (payload: { type: 'real' | 'mind'; amount: number; note: string }) => {
  const ok = await walletStore.topUp(payload.amount);
  showTopUpKeypad.value = false;
  if (ok) {
    uni.showToast({ title: '已充值', icon: 'none' });
  } else {
    uni.showToast({ title: '充值失败', icon: 'none' });
  }
};

const formatFinishedAt = (ts?: number) => {
  if (!ts) return '—';
  return formatTxDateTime(ts);
};

const formatDreamMoney = (n: number) => (n % 1 === 0 ? String(n) : n.toFixed(2));

const onArchiveDelete = (id: string) => {
  uni.showModal({
    title: '删除归档',
    content: '确定删除该心愿？此操作不可恢复。',
    success: async (res) => {
      if (res.confirm) {
        archiveSwipeOpenId.value = null;
        try {
          await deleteDream(id);
          uni.showToast({ title: '已删除', icon: 'none' });
        } catch {
          /* store 已提示 */
        }
      }
    }
  });
};

const goToCreate = () => {
  uni.navigateTo({ url: '/pages/create/create' });
};

const openLedger = (id: string) => {
  selectDream(id);
  uni.redirectTo({ url: `/pages/index/index?id=${id}` });
};

const openArchive = (id: string) => {
  uni.navigateTo({ url: `/pages/detail/detail?id=${id}` });
};

const handleNavChange = (tab: 'ledger' | 'profile') => {
  if (tab === 'ledger') {
    uni.redirectTo({ url: '/pages/index/index' });
  }
};
</script>

<style scoped>
.profile-page {
  width: 100%;
  max-width: 100vw;
  box-sizing: border-box;
  overflow-x: hidden;
  min-height: 100vh;
  background: var(--color-bg);
}

.profile-scroll {
  padding: 8px 16px 8px;
  box-sizing: border-box;
}

.wallet-hero-card {
  padding: 12px 14px 12px;
  margin-bottom: 10px;
}

.wallet-hero-top {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
  padding-bottom: 12px;
  border-bottom: 1px solid rgba(26, 28, 30, 0.06);
}

.avatar-wrap {
  width: 48px;
  height: 48px;
  border-radius: 999px;
  overflow: hidden;
  flex-shrink: 0;
  background: var(--color-tile);
  border: 1px solid rgba(26, 28, 30, 0.08);
}

.avatar-img {
  width: 100%;
  height: 100%;
  display: block;
}

.avatar-fallback {
  padding: 10px;
  box-sizing: border-box;
}

.wallet-hero-text {
  flex: 1;
  min-width: 0;
}

.wallet-title-row {
  align-items: baseline;
  gap: 8px;
  margin-bottom: 6px;
}

.wallet-kicker {
  display: block;
  font-size: 10px;
  font-weight: 700;
  color: var(--color-text-sub);
  letter-spacing: 0.1em;
  margin-bottom: 4px;
}

.wallet-page-title {
  display: block;
  font-size: 20px;
  font-weight: 800;
  color: var(--color-ink);
  letter-spacing: -0.02em;
  flex: 1;
  min-width: 0;
}

.wallet-page-sub {
  display: block;
  font-size: 12px;
  color: var(--color-text-sub);
  margin-top: 2px;
}

.sync-btn {
  flex-shrink: 0;
  padding: 6px 12px;
  border-radius: var(--radius-pill);
  border: 1px solid rgba(176, 242, 71, 0.55);
  background: rgba(176, 242, 71, 0.12);
}

.sync-btn-t {
  font-size: 13px;
  font-weight: 700;
  color: var(--color-accent);
}

.wallet-row {
  align-items: center;
  margin-bottom: 6px;
}

.wallet-label {
  display: block;
  font-size: 10px;
  font-weight: 700;
  color: var(--color-text-sub);
  letter-spacing: 0.06em;
  margin-bottom: 2px;
}

.wallet-balance {
  display: block;
  font-size: 19px;
  font-weight: 800;
  color: var(--color-ink);
  font-variant-numeric: tabular-nums;
}

.wallet-topup {
  padding: 7px 14px;
  border-radius: var(--radius-pill);
  background: var(--color-accent);
}

.wallet-topup-t {
  font-size: 13px;
  font-weight: 700;
  color: var(--color-on-accent);
}

.wallet-hint {
  display: block;
  font-size: 10px;
  line-height: 1.4;
  color: var(--color-text-sub);
}

.dream-tabs {
  margin-bottom: 12px;
}

.dream-tabs-track {
  display: flex;
  flex-direction: row;
  align-items: stretch;
  gap: 0;
  padding: 3px;
  border-radius: 999px;
  background: rgba(26, 28, 30, 0.055);
  border: 1px solid rgba(26, 28, 30, 0.06);
  box-shadow: inset 0 1px 1px rgba(255, 255, 255, 0.6);
}

.dream-tab {
  flex: 1;
  padding: 9px 12px;
  border-radius: 999px;
  background: transparent;
  border: none;
  align-items: center;
  justify-content: center;
  display: flex;
  transition:
    background 0.18s ease,
    box-shadow 0.18s ease;
}

.dream-tab.active {
  background: #fff;
  box-shadow:
    0 1px 2px rgba(26, 28, 30, 0.07),
    0 3px 10px rgba(26, 28, 30, 0.05);
}

.dream-tab-t {
  font-family: var(--font-display);
  font-size: 13px;
  font-weight: 700;
  letter-spacing: -0.01em;
  color: var(--color-text-sub);
}

.dream-tab.active .dream-tab-t {
  color: var(--color-ink);
}

.dreams-content {
  padding-bottom: 8px;
}

.hint-card {
  padding: 12px 14px;
  margin-bottom: 10px;
}

.dream-card {
  padding: 12px 14px;
  margin-bottom: 10px;
}

.dream-card--media {
  padding: 0 !important;
  overflow: hidden;
}

.dream-media {
  position: relative;
  height: 176px;
  border-radius: inherit;
  overflow: hidden;
}

.dream-media--arch {
  height: 156px;
}

.dream-media-img {
  position: absolute;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
  display: block;
  /* 不用 --color-tile（全局为观念浅绿），避免占位/透明区像套了绿滤镜 */
  background: var(--color-tile-real);
}

.dream-media-scrim {
  position: absolute;
  left: 0;
  top: 0;
  right: 0;
  bottom: 0;
  pointer-events: none;
  background: linear-gradient(
    180deg,
    rgba(0, 0, 0, 0.15) 0%,
    rgba(0, 0, 0, 0.35) 40%,
    rgba(0, 0, 0, 0.78) 100%
  );
}

.dream-media-stack {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 14px 16px 16px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
}

.dream-media-title {
  width: 100%;
  font-size: 17px;
  font-weight: 800;
  line-height: 1.25;
  color: #fff;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.45);
}

.dream-media-amounts {
  font-size: 19px;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  line-height: 1.2;
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.4);
}

.dream-media-saved {
  color: #b0f247;
}

.dream-media-slash {
  color: rgba(255, 255, 255, 0.42);
  font-weight: 700;
}

.dream-media-goal {
  color: rgba(255, 255, 255, 0.92);
  font-weight: 800;
}

.dream-media-meta {
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  align-items: center;
  gap: 5px;
  margin-top: 2px;
}

.dream-media-meta-t {
  font-size: 11px;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.78);
}

.dream-media-meta-em {
  font-size: 11px;
  font-weight: 700;
  color: #b0f247;
}

.dream-media-dot {
  font-size: 11px;
  color: rgba(255, 255, 255, 0.45);
}

.dream-media-cta {
  font-size: 11px;
  font-weight: 700;
  color: #fff;
}

.finished {
  border-color: rgba(176, 242, 71, 0.35);
}

.archive-card-inner {
  margin-bottom: 0;
}
</style>

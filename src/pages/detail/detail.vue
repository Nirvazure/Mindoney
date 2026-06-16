<template>
  <view
    v-if="dream && dream.isFinished"
    class="container archive-page"
    :style="{ paddingTop: (statusBarHeight + 10) + 'px' }"
  >
    <view class="nav flex-between">
      <text class="back-btn" @click="goBack">← 返回</text>
      <text class="badge">已归档</text>
    </view>

    <view class="hero hero-dim">
      <image class="hero-img" :src="heroImage" mode="aspectFill" />
      <view class="hero-overlay" />
      <view class="hero-content">
        <text class="hero-name">{{ dream.title }}</text>
        <text class="hero-sub">目标 ¥{{ dream.totalPrice }} · 已达成</text>
      </view>
    </view>

    <BaseCard customClass="summary-card">
      <view class="sum-row flex-between">
        <text class="text-sub sum-h-mind">观念累计</text>
        <text class="sum-val sum-mind">¥{{ dream.mindTah }}</text>
      </view>
      <view class="sum-row flex-between mt">
        <text class="text-sub sum-h-real">现实累计</text>
        <text class="sum-val sum-real">¥{{ dream.realTah }}</text>
      </view>
    </BaseCard>

    <text class="section-title">流水记录</text>
    <view class="list-wrap">
      <view v-if="sortedTxs.length === 0" class="text-sub empty">暂无流水</view>
      <view v-for="tx in sortedTxs" :key="tx.id" class="tx-card">
        <view class="tx-tile" :class="tx.type === 'mind' ? 'tx-tile-mind' : 'tx-tile-real'">
          <image
            class="tx-tile-img"
            :src="
              tx.type === 'mind'
                ? lucideIconUrl(LUCIDE.txMind, ICON_HEX.mind)
                : lucideIconUrl(LUCIDE.txReal, ICON_HEX.real)
            "
            mode="aspectFit"
          />
        </view>
        <view class="tx-mid">
          <text class="tx-title font-display">
            {{ tx.note || (tx.type === 'mind' ? '心力' : '存入') }}
          </text>
          <text class="tx-sub">
            {{ formatTxTime(tx) }} · {{ tx.type === 'mind' ? '观念记账' : '现实入账' }}
          </text>
        </view>
        <text
          class="tx-amt font-display"
          :class="tx.type === 'mind' ? 'tx-amt-mind' : 'tx-amt-real'"
        >+¥{{ tx.amount }}</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { onLoad } from '@dcloudio/uni-app';
import { useDreamStore } from '@/stores/dream';
import { useStatusBar } from '@/utils/useStatusBar';
import type { Transaction } from '@/types/dream';
import BaseCard from '@/components/BaseCard.vue';
import { lucideIconUrl, LUCIDE, ICON_HEX } from '@/utils/iconifyLucide';
import { formatTxDateTime } from '@/utils/formatDateTime';
import { normalizeCoverDisplayPath } from '@/utils/coverImage';

const { statusBarHeight } = useStatusBar();
const dreamStore = useDreamStore();
const dreamId = ref('');
const dream = computed(() => dreamStore.getDreamById(dreamId.value));

const heroImage = computed(() => {
  const c = dream.value?.coverImage;
  if (c) return normalizeCoverDisplayPath(c);
  return '/static/logo.png';
});

function formatTxTime(tx: Transaction) {
  return formatTxDateTime(tx.createdAt);
}

const sortedTxs = computed(() => {
  if (!dream.value) return [];
  return [...dream.value.transactions].sort((a, b) => b.createdAt - a.createdAt);
});

const goBack = () => uni.navigateBack();

onLoad((options) => {
  const id = options?.id as string | undefined;
  if (!id) {
    uni.redirectTo({ url: '/pages/index/index' });
    return;
  }
  dreamId.value = id;
  const d = dreamStore.getDreamById(id);
  if (!d) {
    uni.redirectTo({ url: '/pages/index/index' });
    return;
  }
  if (!d.isFinished) {
    uni.redirectTo({ url: `/pages/index/index?id=${id}` });
  }
});
</script>

<style scoped>
.archive-page {
  min-height: 100vh;
  padding-bottom: 32px;
}

.nav {
  margin-bottom: 16px;
}

.back-btn {
  font-size: 16px;
  color: var(--color-text-sub);
}

.badge {
  font-size: 12px;
  font-weight: 600;
  background: rgba(176, 242, 71, 0.22);
  color: var(--color-ink);
  padding: 6px 12px;
  border-radius: var(--radius-pill, 999px);
}

.hero {
  position: relative;
  height: 160px;
  border-radius: var(--radius-xl, 28px);
  overflow: hidden;
  margin-bottom: 16px;
}

.hero-dim {
  filter: saturate(0.85);
}

.hero-img {
  width: 100%;
  height: 100%;
}

.hero-overlay {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, transparent 20%, rgba(0, 0, 0, 0.5));
}

.hero-content {
  position: absolute;
  left: 16px;
  right: 16px;
  bottom: 14px;
}

.hero-name {
  display: block;
  color: #fff;
  font-size: 20px;
  font-weight: 700;
}

.hero-sub {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.9);
  margin-top: 4px;
}

.summary-card {
  padding: 18px 20px;
  margin-bottom: 20px;
}

.sum-row {
  align-items: center;
}

.sum-val {
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.sum-h-mind {
  color: var(--color-accent-mind);
}

.sum-h-real {
  color: var(--color-accent-real);
}

.sum-mind {
  color: var(--color-accent-mind);
}

.sum-real {
  color: var(--color-accent-real);
}

.mt {
  margin-top: 12px;
}

.section-title {
  font-size: 14px;
  font-weight: 700;
  color: var(--color-ink);
  margin-bottom: 12px;
  display: block;
}

.list-wrap {
  padding-bottom: 16px;
}

.empty {
  text-align: center;
  padding: 24px;
}

.tx-card {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 14px;
  padding: 16px 18px;
  margin-bottom: 12px;
  background: var(--color-card);
  border-radius: var(--radius-lg, 24px);
  border: 1px solid rgba(26, 28, 30, 0.06);
  box-shadow: var(--shadow-soft);
}

.tx-tile {
  width: 48px;
  height: 48px;
  border-radius: var(--radius-md, 18px);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.tx-tile-mind {
  background: var(--color-tile-mind);
}

.tx-tile-real {
  background: var(--color-tile-real);
}

.tx-tile-img {
  width: 24px;
  height: 24px;
}

.tx-mid {
  flex: 1;
  min-width: 0;
}

.tx-title {
  display: block;
  font-size: 16px;
  font-weight: 700;
  color: var(--color-ink);
}

.tx-sub {
  display: block;
  font-size: 12px;
  color: var(--color-text-sub);
  margin-top: 4px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tx-amt {
  font-size: 17px;
  font-weight: 700;
  flex-shrink: 0;
}

.tx-amt-mind {
  color: var(--color-accent-mind);
}

.tx-amt-real {
  color: var(--color-accent-real);
}
</style>

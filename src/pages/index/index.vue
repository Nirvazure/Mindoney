<template>
  <view class="ledger-page" :style="pageStyle">
    <template v-if="activeDreams.length === 0">
      <view class="empty-dreams" :style="{ paddingTop: statusBarHeight + 'px' }">
        <BaseCard customClass="ledger-empty-card">
          <view class="empty-card-inner">
            <text class="empty-kicker">Mindoney</text>
            <view class="empty-tile">
              <image
                class="empty-icon"
                :src="lucideIconUrl(LUCIDE.emptySeedling, ICON_HEX.mind)"
                mode="aspectFit"
              />
            </view>
            <text class="empty-title font-display">还没有进行中的梦想</text>
            <text class="text-sub empty-desc">创建一个存钱罐，开始记录观念与现实</text>
            <GlassButton class="empty-btn" @click="goCreate">创建存钱罐</GlassButton>
          </view>
        </BaseCard>
      </view>
    </template>

    <template v-else-if="selectedDream && !selectedDream.isFinished">
      <scroll-view scroll-y class="page-scroll" :show-scrollbar="false">
        <view class="scroll-inner" :style="{ paddingTop: statusBarHeight + 'px' }">
          <view class="portfolio-card">
            <view class="pc-hero-stack">
              <image class="pc-hero-bg" :src="heroCoverSrc" mode="aspectFill" />
              <view class="pc-hero-scrim" :style="heroScrimInline" />
              <view class="pc-hero-inner">
                <view class="pc-toolbar pc-head-hero">
                  <view class="pc-title-row" @click="showDreamSelect = true">
                    <text class="pc-title pc-title-hero font-display">{{ selectedDream.title }}</text>
                    <text class="pc-chev pc-chev-hero">▼</text>
                    <text class="pc-mode-mark">{{
                      selectedDream.mode === 'strict' ? '严格' : '代价'
                    }}</text>
                  </view>
                </view>

                <view class="pc-hero-body">
                  <view
                    class="pc-hero pc-hero-on-img"
                    :class="selectedDream.mode === 'strict' ? 'pc-hero-on-img--strict' : 'pc-hero-on-img--sacrifice'"
                  >
                    <text class="pc-hero-label pc-hero-label-hero">已攒合计</text>
                    <text class="pc-hero-num pc-hero-num-hero font-display">¥{{ savedTotalDisplay }}</text>
                    <text class="pc-hero-sub pc-hero-sub-hero">
                      目标 ¥{{ selectedDream.totalPrice }} · 进度 {{ heroProgressRounded }}%
                    </text>
                  </view>

                  <view class="pc-hero-progress-ring">
                    <DualProgressRings
                      :real-pct="progress.realPct"
                      :mind-pct="progress.mindPct"
                      :size="76"
                    />
                  </view>

                  <view v-if="showFinishCta" class="pc-hero-finish-overlay">
                    <view class="pc-hero-finish-ghost" @click.stop="onFinishTap">
                      <text class="pc-hero-finish-ghost-t">点亮</text>
                    </view>
                  </view>
                </view>
              </view>
            </view>

            <view class="pc-card-lower">
              <view class="pc-stats-row">
                <view class="pc-stat pc-stat-mind">
                  <text class="pc-stat-l">观念</text>
                  <text class="pc-stat-v font-display">¥{{ selectedDream.mindTah }}</text>
                </view>
                <view class="pc-stat pc-stat-r pc-stat-real">
                  <view class="pc-stat-real-inner">
                    <view
                      class="pc-stat-allocate-icon"
                      hover-class="pc-stat-allocate-icon--press"
                      @click.stop="showAllocateKeypad = true"
                    >
                      <image
                        class="pc-stat-allocate-icon-img"
                        :src="lucideIconUrl(LUCIDE.txReal, ICON_HEX.real)"
                        mode="aspectFit"
                      />
                    </view>
                    <view class="pc-stat-real-copy">
                      <text class="pc-stat-l">现实</text>
                      <text class="pc-stat-v font-display">¥{{ selectedDream.realTah }}</text>
                    </view>
                  </view>
                </view>
              </view>
            </view>
          </view>

          <text class="section-h font-display">最近流水</text>

          <view v-if="flatTimeline.length === 0" class="empty-tx">
            <text class="text-sub">暂无记录，点下方「+」记一笔</text>
          </view>
          <view v-for="tx in flatTimeline" :key="tx.id" class="tx-card">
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
                {{ formatTxTime(tx) }} · {{ txLineKind(tx) }}
              </text>
            </view>
            <text
              class="tx-amt font-display"
              :class="tx.type === 'mind' ? 'tx-amt-mind' : 'tx-amt-real'"
            >+¥{{ tx.amount }}</text>
          </view>

          <view class="scroll-foot" />
        </view>
      </scroll-view>

      <DreamSelectSheet
        :open="showDreamSelect"
        :dreams="activeDreams"
        :selected-id="selectedDreamId"
        @update:open="showDreamSelect = $event"
        @select="onDreamPicked"
      />
    </template>

    <NumericKeypad
      :show="showKeypad"
      :initial-type="keypadInitial"
      :allow-real="ledgerAllowReal"
      @close="showKeypad = false"
      @confirm="onKeypadConfirm"
    />

    <NumericKeypad
      variant="amountOnly"
      amount-only-label="从主钱包划入"
      :amount-only-hint="allocateKeypadHint"
      :show="showAllocateKeypad"
      @close="showAllocateKeypad = false"
      @confirm="onAllocateConfirm"
    />

    <view v-if="showReport" class="report-overlay" @click="closeReport">
      <view class="report-card" @click.stop>
        <view class="star-deco">✨</view>
        <text class="report-title font-display">{{ aiReport?.title }}</text>
        <text class="report-content">{{ aiReport?.content }}</text>
        <text class="report-quote">{{ aiReport?.quote }}</text>
        <button class="btn-close-report" @click="closeReport">归档</button>
      </view>
    </view>

    <BottomNav active="ledger" @change="handleNavChange" @fab="onFabTap" />
  </view>
</template>

<script setup lang="ts">
import { ref, computed, watch, onUnmounted, nextTick } from 'vue';
import { onLoad } from '@dcloudio/uni-app';
import { storeToRefs } from 'pinia';
import { useDreamStore } from '@/stores/dream';
import { useWalletStore } from '@/stores/wallet';
import { resolveCover } from '@/utils/cover';
import { buildHeroScrimGradient, extractCoverRgb } from '@/utils/coverPalette';
import { useStatusBar } from '@/utils/useStatusBar';
import { generateDreamReport, type AIReport } from '@/utils/mockAI';
import type { Transaction } from '@/types/dream';
import BaseCard from '@/components/BaseCard.vue';
import BottomNav from '@/components/BottomNav.vue';
import GlassButton from '@/components/GlassButton.vue';
import NumericKeypad from '@/components/NumericKeypad.vue';
import DreamSelectSheet from '@/components/DreamSelectSheet.vue';
import DualProgressRings from '@/components/DualProgressRings.vue';
import { lucideIconUrl, LUCIDE, ICON_HEX } from '@/utils/iconifyLucide';
import { formatTxDateTime } from '@/utils/formatDateTime';

const { statusBarHeight } = useStatusBar();
const dreamStore = useDreamStore();
const walletStore = useWalletStore();
const { activeDreams, selectedDreamId, selectedDream } = storeToRefs(dreamStore);
const { balance: walletBalance } = storeToRefs(walletStore);
const {
  selectDream,
  addTransaction,
  allocateFromMain,
  finishDream,
  getProgress,
  getHeroProgressPct,
  canFinish,
  ensureSelected
} = dreamStore;

const showDreamSelect = ref(false);
const showKeypad = ref(false);
const showAllocateKeypad = ref(false);
const keypadInitial = ref<'real' | 'mind'>('mind');
const showReport = ref(false);
const aiReport = ref<AIReport | null>(null);

const pageStyle = computed(() => ({
  paddingBottom: `calc(88px + env(safe-area-inset-bottom))`
}));

const isReady = computed(() => (selectedDream.value ? canFinish(selectedDream.value) : false));

const progress = computed(() => {
  if (!selectedDream.value) return { realPct: 0, mindPct: 0 };
  return getProgress(selectedDream.value);
});

const savedTotalDisplay = computed(() => {
  if (!selectedDream.value) return '0';
  const d = selectedDream.value;
  const s = d.mindTah + d.realTah;
  return s % 1 === 0 ? String(s) : s.toFixed(2);
});

const mainWalletBalanceText = computed(() => {
  const b = walletBalance.value;
  return b % 1 === 0 ? String(b) : b.toFixed(2);
});

const allocateKeypadHint = computed(() => {
  if (!selectedDream.value) return '';
  return `主钱包余额 ¥${mainWalletBalanceText.value}`;
});

/** 综合进度 (现实+观念)/(2×目标)×100，与下方双轨圆环分项展示并存 */
const heroProgressClamped = computed(() => {
  if (!selectedDream.value) return 0;
  return getHeroProgressPct(selectedDream.value);
});

const heroProgressRounded = computed(() => {
  const v = heroProgressClamped.value;
  return Number.isFinite(v) ? Math.round(v) : 0;
});

/** 「点亮」：已达成本模式的完成条件 */
const showFinishCta = computed(() => {
  const d = selectedDream.value;
  if (!d || d.isFinished || !isReady.value) return false;
  return true;
});

/** 显示观念/现实 Tab；现实确认走主钱包划入 */
const ledgerAllowReal = computed(() => true);

const heroCoverSrc = computed(() => resolveCover(selectedDream.value ?? null));

/** 由封面主色生成的蒙层；不可用时回落到样式表默认渐变 */
const heroScrimCss = ref('');
const heroScrimInline = computed(() =>
  heroScrimCss.value ? { background: heroScrimCss.value } : {}
);

let scrimDebounce: ReturnType<typeof setTimeout> | null = null;
watch(heroCoverSrc, (src) => {
  heroScrimCss.value = '';
  if (scrimDebounce) clearTimeout(scrimDebounce);
  scrimDebounce = setTimeout(() => {
    extractCoverRgb(src).then((rgb) => {
      heroScrimCss.value = rgb ? buildHeroScrimGradient(rgb) : '';
    });
  }, 160);
});

onUnmounted(() => {
  if (scrimDebounce) clearTimeout(scrimDebounce);
});

function formatTxTime(tx: Transaction) {
  return formatTxDateTime(tx.createdAt);
}

function txLineKind(tx: Transaction) {
  if (tx.type === 'mind') return '观念记账';
  return tx.note === '主钱包划入' ? '主钱包划入' : '现实入账';
}

const flatTimeline = computed(() => {
  if (!selectedDream.value) return [];
  return [...selectedDream.value.transactions].sort((a, b) => b.createdAt - a.createdAt);
});

const onDreamPicked = (id: string) => {
  selectDream(id);
};

const openKeypad = (t: 'real' | 'mind') => {
  if (!selectedDream.value) return;
  keypadInitial.value = t;
  showKeypad.value = true;
};

const onFabTap = () => {
  if (activeDreams.value.length === 0) {
    uni.showToast({ title: '请先创建存钱罐', icon: 'none' });
    return;
  }
  if (!selectedDream.value) {
    uni.showToast({ title: '请先选择要记账的梦想', icon: 'none' });
    return;
  }
  openKeypad('mind');
};

const onKeypadConfirm = async (payload: { type: 'real' | 'mind'; amount: number; note: string }) => {
  if (!selectedDreamId.value) return;
  if (payload.type === 'real') {
    showKeypad.value = false;
    let ok = false;
    try {
      ok = await allocateFromMain(selectedDreamId.value, payload.amount);
    } catch {
      ok = false;
    }
    if (!ok) {
      uni.showToast({ title: '主钱包余额不足或划入失败', icon: 'none' });
    }
    return;
  }
  const note = payload.note || 'Mind Entry';
  try {
    await addTransaction(selectedDreamId.value, 'mind', payload.amount, note);
  } catch {
    uni.showToast({ title: '记账失败', icon: 'none' });
  }
  showKeypad.value = false;
};

const onAllocateConfirm = async (payload: { type: 'real' | 'mind'; amount: number; note: string }) => {
  if (!selectedDreamId.value) return;
  let ok = false;
  try {
    ok = await allocateFromMain(selectedDreamId.value, payload.amount);
  } catch {
    ok = false;
  }
  showAllocateKeypad.value = false;
  if (!ok) {
    uni.showToast({ title: '主钱包余额不足或未关联主钱包', icon: 'none' });
  }
};

const goCreate = () => {
  uni.navigateTo({ url: '/pages/create/create' });
};

const handleNavChange = (tab: 'ledger' | 'profile') => {
  if (tab === 'profile') {
    uni.redirectTo({ url: '/pages/profile/profile' });
  }
};

const onFinishTap = async () => {
  if (!selectedDream.value || !isReady.value || selectedDream.value.isFinished) return;

  uni.showLoading({ title: '生成中…' });
  const d = selectedDream.value;
  const mindTxCount = d.transactions.filter((t) => t.type === 'mind').length;
  const report = await generateDreamReport(
    d.title,
    d.totalPrice,
    Math.ceil((Date.now() - d.createdAt) / (1000 * 60 * 60 * 24)),
    mindTxCount
  );
  aiReport.value = report;
  try {
    await finishDream(d.id);
  } catch {
    uni.hideLoading();
    uni.showToast({ title: '归档失败', icon: 'none' });
    return;
  }
  uni.hideLoading();
  showReport.value = true;
};

const closeReport = () => {
  showReport.value = false;
  aiReport.value = null;
};

onLoad(async (options) => {
  if (options?.id) {
    selectDream(options.id as string);
  }
  if (options?.open === 'real' || options?.open === 'mind') {
    await nextTick();
    if (options.open === 'real') {
      setTimeout(() => {
        showAllocateKeypad.value = true;
      }, 200);
      return;
    }
    let open: 'real' | 'mind' = 'mind';
    keypadInitial.value = open;
    setTimeout(() => {
      showKeypad.value = true;
    }, 200);
  }
});

watch(
  activeDreams,
  () => {
    ensureSelected();
  },
  { immediate: true }
);
</script>

<style scoped>
.ledger-page {
  min-height: 100vh;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  background: var(--color-bg);
}

.page-scroll {
  flex: 1;
  height: 0;
  width: 100%;
  box-sizing: border-box;
}

.scroll-inner {
  padding: 10px 18px 8px;
  box-sizing: border-box;
}

.portfolio-card {
  background: var(--color-card);
  border-radius: var(--radius-xl);
  padding: 0;
  overflow: hidden;
  box-shadow: var(--shadow-card);
  border: 1px solid rgba(26, 28, 30, 0.06);
  margin-bottom: 22px;
}

.pc-hero-stack {
  position: relative;
  min-height: 152px;
}

.pc-hero-bg {
  position: absolute;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
}

.pc-hero-scrim {
  position: absolute;
  left: 0;
  top: 0;
  right: 0;
  bottom: 0;
  /* 无封面取色结果时的中性蒙层（偏「卡片式」压暗底缘） */
  background: linear-gradient(
    180deg,
    rgba(0, 0, 0, 0.22) 0%,
    rgba(0, 0, 0, 0.42) 45%,
    rgba(0, 0, 0, 0.72) 100%
  );
}

.pc-hero-inner {
  position: relative;
  z-index: 1;
  padding: 14px 16px 12px;
}

.pc-hero-body {
  position: relative;
  min-height: 118px;
}

.pc-hero-on-img--strict {
  padding-right: 86px;
}

.pc-hero-on-img--sacrifice {
  padding-right: 86px;
}

.pc-hero-progress-ring {
  position: absolute;
  right: 2px;
  bottom: 6px;
  z-index: 2;
  pointer-events: none;
}

.pc-hero-finish-overlay {
  position: absolute;
  inset: 0;
  z-index: 10;
  background: transparent;
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
}

.pc-hero-finish-ghost {
  pointer-events: auto;
  padding: 11px 28px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.94);
  border: 1px solid rgba(176, 242, 71, 0.55);
  box-shadow:
    0 10px 32px rgba(0, 0, 0, 0.14),
    0 0 0 1px rgba(255, 255, 255, 0.65) inset;
}

.pc-hero-finish-ghost:active {
  opacity: 0.9;
  transform: scale(0.98);
}

.pc-hero-finish-ghost-t {
  font-size: 15px;
  font-weight: 800;
  color: var(--color-ink, #1a1c1e);
  letter-spacing: 0.02em;
}

.pc-mode-mark {
  flex-shrink: 0;
  font-size: 10px;
  font-weight: 700;
  padding: 2px 7px;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.22);
  border: 1px solid rgba(255, 255, 255, 0.42);
  color: rgba(255, 255, 255, 0.96);
  line-height: 1.25;
  margin-left: 2px;
}

.pc-title-hero {
  color: #fff;
  font-size: 17px;
  letter-spacing: -0.01em;
  text-shadow: 0 1px 12px rgba(0, 0, 0, 0.35);
}

.pc-chev-hero {
  color: rgba(255, 255, 255, 0.75);
}

.pc-hero-on-img {
  margin-bottom: 0;
}

.pc-hero-label-hero {
  color: rgba(255, 255, 255, 0.94);
  font-size: 11px;
  letter-spacing: 0.07em;
  margin-bottom: 4px;
  text-shadow: 0 1px 8px rgba(0, 0, 0, 0.45);
}

.pc-hero-num-hero {
  color: #fff;
  font-size: 30px;
  line-height: 1.06;
  letter-spacing: -0.02em;
  text-shadow: 0 2px 16px rgba(0, 0, 0, 0.42);
}

.pc-hero-sub-hero {
  color: rgba(255, 255, 255, 0.9);
  font-size: 12px;
  margin-top: 4px;
  line-height: 1.35;
  text-shadow: 0 1px 6px rgba(0, 0, 0, 0.4);
}

.pc-card-lower {
  padding: 12px 16px 14px;
  background: var(--color-card);
}

.pc-head {
  align-items: flex-start;
}

.pc-toolbar {
  display: flex;
  align-items: center;
}

.pc-head.pc-head-hero {
  margin-bottom: 10px;
}

.pc-title-row {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 6px;
}

.pc-title {
  font-size: 18px;
  font-weight: 700;
  color: var(--color-ink);
  max-width: 200px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pc-chev {
  font-size: 10px;
  color: var(--color-text-sub);
  flex-shrink: 0;
}

.pc-head-right {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.mode-chip {
  padding: 5px 10px;
  border-radius: var(--radius-pill);
  border: 1px solid transparent;
}

.mode-chip-strict {
  background: rgba(26, 28, 30, 0.08);
  border-color: rgba(26, 28, 30, 0.14);
}

.mode-chip-sacrifice {
  background: rgba(176, 242, 71, 0.2);
  border-color: rgba(176, 242, 71, 0.45);
}

.mode-chip-t {
  font-size: 12px;
  font-weight: 700;
  color: var(--color-ink);
  line-height: 1;
}

.badge-ready {
  padding: 8px 14px;
  border-radius: var(--radius-pill);
  background: var(--color-accent);
  flex-shrink: 0;
}

.badge-ready-inline {
  padding: 6px 10px;
}

.badge-ready-t {
  font-size: 12px;
  font-weight: 700;
  color: var(--color-on-accent);
}

.pc-hero {
  margin-bottom: 16px;
}

.pc-hero-label {
  display: block;
  font-size: 12px;
  font-weight: 600;
  color: var(--color-text-sub);
  letter-spacing: 0.06em;
  margin-bottom: 6px;
}

.pc-hero-num {
  display: block;
  font-size: 36px;
  font-weight: 700;
  color: var(--color-ink);
  letter-spacing: -0.03em;
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
}

.pc-hero-sub {
  display: block;
  font-size: 13px;
  color: var(--color-text-sub);
  margin-top: 8px;
  line-height: 1.4;
}

/* 覆在封面 + scrim 上：后面定义的 .pc-title / .pc-hero-* / .badge-ready-t 等会盖掉 -hero 色，此处用更高优先级统一为白字 */
.pc-hero-inner .pc-title.pc-title-hero {
  color: #fff;
  text-shadow: 0 1px 12px rgba(0, 0, 0, 0.35);
}

.pc-hero-inner .pc-chev.pc-chev-hero {
  color: rgba(255, 255, 255, 0.78);
}

.pc-hero-on-img .pc-hero-label {
  color: rgba(255, 255, 255, 0.94);
  text-shadow: 0 1px 8px rgba(0, 0, 0, 0.45);
}

.pc-hero-on-img .pc-hero-num {
  color: #fff;
  text-shadow: 0 2px 16px rgba(0, 0, 0, 0.42);
}

.pc-hero-on-img .pc-hero-sub {
  color: rgba(255, 255, 255, 0.9);
  text-shadow: 0 1px 6px rgba(0, 0, 0, 0.4);
}

.pc-stats-row {
  display: flex;
  flex-direction: row;
  justify-content: space-between;
  gap: 12px;
}

.pc-stat {
  flex: 1;
  border-radius: var(--radius-md);
  padding: 10px 12px;
  min-width: 0;
}

.pc-stat-mind {
  background: rgba(176, 242, 71, 0.12);
}

.pc-stat-real {
  background: var(--color-pc-stat-tint-real);
}

.pc-stat-r {
  text-align: right;
}

.pc-stat-l {
  display: block;
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.06em;
  margin-bottom: 3px;
}

.pc-stat-mind .pc-stat-l {
  color: var(--color-accent-mind);
}

.pc-stat-real .pc-stat-l {
  color: var(--color-accent-real);
}

.pc-stat-v {
  font-size: 16px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  line-height: 1.2;
}

.pc-stat-mind .pc-stat-v {
  color: var(--color-accent-mind);
}

.pc-stat-real .pc-stat-v {
  color: var(--color-accent-real);
}

.pc-stat-real-inner {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: flex-start;
  gap: 12px;
}

.pc-stat-real-copy {
  flex: 1;
  min-width: 0;
  text-align: right;
}

.pc-stat-allocate-icon {
  width: 34px;
  height: 34px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.55);
  border: 1px solid rgba(26, 28, 30, 0.1);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.pc-stat-allocate-icon--press {
  opacity: 0.82;
}

.pc-stat-allocate-icon-img {
  width: 18px;
  height: 18px;
}

.section-h {
  display: block;
  font-size: 15px;
  font-weight: 700;
  color: var(--color-ink);
  margin-bottom: 14px;
  letter-spacing: -0.01em;
}

.empty-tx {
  text-align: center;
  padding: 32px 16px;
}

.tx-card {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 14px;
  padding: 16px 18px;
  margin-bottom: 12px;
  background: var(--color-card);
  border-radius: var(--radius-lg);
  border: 1px solid rgba(26, 28, 30, 0.06);
  box-shadow: var(--shadow-soft);
}

.tx-tile {
  width: 48px;
  height: 48px;
  border-radius: var(--radius-md);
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
  font-variant-numeric: tabular-nums;
}

.tx-amt-mind {
  color: var(--color-accent-mind);
}

.tx-amt-real {
  color: var(--color-accent-real);
}

.scroll-foot {
  height: 24px;
}

.empty-dreams {
  flex: 1;
  width: 100%;
  box-sizing: border-box;
  padding: 20px 16px 28px;
  display: flex;
  flex-direction: column;
  align-items: stretch;
}

:deep(.ledger-empty-card) {
  margin-bottom: 0;
  padding: 18px 16px 20px;
}

.empty-card-inner {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 10px;
}

.empty-kicker {
  font-size: 10px;
  font-weight: 700;
  color: var(--color-text-sub);
  letter-spacing: 0.1em;
  line-height: 1.2;
}

.empty-tile {
  width: 52px;
  height: 52px;
  border-radius: var(--radius-md);
  background: rgba(176, 242, 71, 0.14);
  border: 1px solid rgba(176, 242, 71, 0.35);
  display: flex;
  align-items: center;
  justify-content: center;
}

.empty-icon {
  width: 26px;
  height: 26px;
}

.empty-title {
  font-size: 19px;
  font-weight: 800;
  color: var(--color-text-main);
  letter-spacing: -0.02em;
  line-height: 1.25;
}

.empty-desc {
  font-size: 13px;
  line-height: 1.45;
  max-width: 260px;
}

.empty-btn {
  margin-top: 6px;
  width: auto;
  max-width: none;
  align-self: center;
}

:deep(.empty-btn.glass-btn) {
  width: fit-content;
  min-width: 0;
  max-width: none;
  font-family: var(--font-display);
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.04em;
  line-height: 1.2;
  border-radius: var(--radius-pill);
  border: 1px solid rgba(26, 28, 30, 0.07);
  padding: 8px 20px;
  min-height: 0;
  height: auto;
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: var(--color-accent);
  color: var(--color-on-accent);
  box-shadow: none;
  transition: opacity 0.15s ease, background 0.15s ease;
}

:deep(.empty-btn.glass-btn:active) {
  opacity: 0.9;
  background: var(--color-accent-press);
}

:deep(.empty-btn.glass-btn::after) {
  border: none;
}

.report-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.45);
  backdrop-filter: blur(12px);
  z-index: 1300;
  display: flex;
  align-items: center;
  justify-content: center;
}

.report-card {
  background: var(--color-card);
  border: 1px solid rgba(26, 28, 30, 0.08);
  width: 86%;
  padding: 28px;
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow-card);
}

.star-deco {
  text-align: center;
  font-size: 28px;
  margin-bottom: 8px;
}

.report-title {
  display: block;
  font-size: 20px;
  font-weight: 700;
  color: var(--color-ink);
  margin-bottom: 14px;
}

.report-content {
  display: block;
  font-size: 15px;
  line-height: 1.65;
  color: var(--color-text-main);
  margin-bottom: 20px;
  white-space: pre-wrap;
}

.report-quote {
  display: block;
  font-size: 13px;
  font-style: italic;
  color: var(--color-text-sub);
  text-align: right;
  margin-bottom: 20px;
}

.btn-close-report {
  width: 100%;
  background: var(--color-accent);
  color: var(--color-on-accent);
  border: none;
  border-radius: var(--radius-pill);
  font-size: 16px;
  font-weight: 700;
  padding: 14px;
}
</style>

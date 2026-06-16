<template>
  <view v-if="show" class="keypad-root" @click.self="emitClose">
    <view class="keypad-panel" @click.stop>
      <view
        class="keypad-top"
        :class="{ 'keypad-top-single': variant === 'amountOnly' || (variant === 'ledger' && !allowReal) }"
      >
        <text class="close-x" @tap="emitClose">×</text>
        <view v-if="variant === 'ledger' && allowReal" class="type-tabs">
          <view
            class="type-tab type-tab-mind"
            :class="{ active: currentType === 'mind' }"
            @tap="currentType = 'mind'"
          >
            观念
          </view>
          <view
            class="type-tab type-tab-real"
            :class="{ active: currentType === 'real' }"
            @tap="currentType = 'real'"
          >
            现实
          </view>
        </view>
      </view>

      <view v-if="variant === 'amountOnly'" class="amount-banner">
        <view class="banner-icon-wrap banner-icon-real">
          <image class="banner-icon" :src="lucideIconUrl(LUCIDE.coins, ICON_HEX.onAccent)" mode="aspectFit" />
        </view>
        <view class="banner-copy">
          <text class="banner-label">{{ amountOnlyLabel }}</text>
          <text v-if="amountOnlyHint" class="banner-hint">{{ amountOnlyHint }}</text>
          <text class="banner-amount banner-amount-real">¥ {{ displayAmount }}</text>
        </view>
      </view>
      <view v-else class="amount-banner">
        <view
          class="banner-icon-wrap"
          :class="currentType === 'mind' ? 'banner-icon-mind' : 'banner-icon-real'"
        >
          <image
            class="banner-icon"
            :src="
              currentType === 'mind'
                ? lucideIconUrl(LUCIDE.txMind, ICON_HEX.mind)
                : lucideIconUrl(LUCIDE.txReal, ICON_HEX.onAccent)
            "
            mode="aspectFit"
          />
        </view>
        <view class="banner-copy">
          <text class="banner-label">{{ currentType === 'mind' ? '观念入账' : '现实入账' }}</text>
          <text
            class="banner-amount"
            :class="currentType === 'mind' ? 'banner-amount-mind' : 'banner-amount-real'"
          >¥ {{ displayAmount }}</text>
        </view>
      </view>

      <view v-if="variant === 'ledger'" class="note-row">
        <text class="note-date">{{ todayLabel }}</text>
        <input v-model="note" class="note-input" placeholder="备注（选填）" placeholder-class="note-ph" />
      </view>

      <view class="keys">
        <view class="keys-grid">
          <view v-for="k in leftKeys" :key="k.label" class="key-cell" @tap="onKey(k.action)">
            <text class="key-text">{{ k.label }}</text>
          </view>
        </view>
        <view class="keys-side">
          <view class="key-cell key-del" @tap="onKey('del')">
            <text class="key-text">⌫</text>
          </view>
          <view class="key-cell key-ok" @tap="onConfirm">
            <text class="key-ok-text">OK</text>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { lucideIconUrl, LUCIDE, ICON_HEX } from '@/utils/iconifyLucide';
import { formatDateOnly } from '@/utils/formatDateTime';

const props = withDefaults(
  defineProps<{
    show: boolean;
    initialType?: 'real' | 'mind';
    variant?: 'ledger' | 'amountOnly';
    initialAmount?: number | null;
    /** ledger 时 false 仅保留「观念」，不展示现实 Tab */
    allowReal?: boolean;
    /** variant=amountOnly 时金额条标题 */
    amountOnlyLabel?: string;
    /** variant=amountOnly 时副标题（如主钱包余额） */
    amountOnlyHint?: string;
  }>(),
  {
    variant: 'ledger',
    initialAmount: null,
    allowReal: true,
    amountOnlyLabel: '目标金额',
    amountOnlyHint: ''
  }
);

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'confirm', payload: { type: 'real' | 'mind'; amount: number; note: string }): void;
}>();

const currentType = ref<'real' | 'mind'>('mind');
const raw = ref('');
const note = ref('');

const leftKeys = [
  { label: '1', action: '1' },
  { label: '2', action: '2' },
  { label: '3', action: '3' },
  { label: '4', action: '4' },
  { label: '5', action: '5' },
  { label: '6', action: '6' },
  { label: '7', action: '7' },
  { label: '8', action: '8' },
  { label: '9', action: '9' },
  { label: 'C', action: 'clear' },
  { label: '0', action: '0' },
  { label: '.', action: '.' }
];

const todayLabel = computed(() => formatDateOnly(Date.now()));

const displayAmount = computed(() => {
  if (!raw.value || raw.value === '.') return '0.00';
  const n = parseFloat(raw.value);
  if (Number.isNaN(n)) return '0.00';
  return n.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
});

watch(
  () => props.show,
  (v) => {
    if (v) {
      currentType.value =
        props.allowReal === false
          ? 'mind'
          : props.initialType === 'real'
            ? 'real'
            : 'mind';
      note.value = '';
      if (props.variant === 'amountOnly' && props.initialAmount != null && props.initialAmount > 0) {
        raw.value = String(props.initialAmount);
      } else {
        raw.value = '';
      }
    }
  }
);

watch(
  () => props.initialType,
  (t) => {
    if (props.show && props.allowReal !== false && (t === 'real' || t === 'mind')) {
      currentType.value = t;
    }
  }
);

watch(
  () => props.allowReal,
  (ar) => {
    if (props.show && ar === false) currentType.value = 'mind';
  }
);

const emitClose = () => emit('close');

const onKey = (action: string) => {
  if (action === 'clear') {
    raw.value = '';
    return;
  }
  if (action === 'del') {
    raw.value = raw.value.slice(0, -1);
    return;
  }
  if (action === '.') {
    if (raw.value.includes('.')) return;
    raw.value = raw.value.length ? raw.value + '.' : '0.';
    return;
  }
  const digit = action;
  const parts = raw.value.split('.');
  if (parts[1] && parts[1].length >= 2) return;
  if (raw.value === '0' && digit !== '.') {
    raw.value = digit;
    return;
  }
  raw.value += digit;
};

const onConfirm = () => {
  const n = parseFloat(raw.value || '0');
  if (!raw.value || Number.isNaN(n) || n <= 0) {
    uni.showToast({ title: '请输入有效金额', icon: 'none' });
    return;
  }
  const amount = Math.round(n * 100) / 100;
  if (props.variant === 'amountOnly') {
    emit('confirm', { type: 'real', amount, note: '' });
    return;
  }
  emit('confirm', {
    type: currentType.value,
    amount,
    note: note.value.trim()
  });
};
</script>

<style scoped>
.keypad-root {
  position: fixed;
  inset: 0;
  z-index: 1200;
  background: rgba(0, 0, 0, 0.35);
  display: flex;
  align-items: flex-end;
  justify-content: center;
}

.keypad-panel {
  width: 100%;
  background: var(--color-card);
  border-top-left-radius: var(--radius-xl, 28px);
  border-top-right-radius: var(--radius-xl, 28px);
  padding-bottom: env(safe-area-inset-bottom);
  box-shadow: 0 -12px 40px rgba(0, 0, 0, 0.08);
}

.keypad-top {
  position: relative;
  padding: 14px 16px 8px;
  border-bottom: 1px solid rgba(0, 0, 0, 0.06);
}

.close-x {
  position: absolute;
  left: 16px;
  top: 10px;
  font-size: 28px;
  color: var(--color-text-sub);
  line-height: 1;
  padding: 4px;
}

.type-tabs {
  display: flex;
  justify-content: center;
  gap: 28px;
}

.type-tab {
  font-size: 17px;
  color: var(--color-text-sub);
  padding: 6px 4px 10px;
  border-bottom: 3px solid transparent;
}

.type-tab-mind.active {
  color: var(--color-accent-mind);
  font-weight: 700;
  border-bottom-color: var(--color-accent-mind);
}

.type-tab-real.active {
  color: var(--color-accent-real);
  font-weight: 700;
  border-bottom-color: var(--color-accent-real);
}

.keypad-top-single {
  min-height: 48px;
}

.amount-banner {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 14px;
  margin: 0 14px 14px;
  padding: 18px 18px;
  border-radius: var(--radius-lg, 24px);
  background: var(--color-ink);
}

.banner-icon-wrap {
  width: 44px;
  height: 44px;
  border-radius: var(--radius-md, 18px);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.banner-icon-mind {
  background: var(--color-tile-mind);
}

.banner-icon-real {
  background: var(--color-tile-real);
}

/* 黑底金额条上的现实图标：描边改浅色，否则与 --color-ink 同色不可见 */
.amount-banner .banner-icon-real {
  background: rgba(255, 255, 255, 0.14);
}

.banner-icon {
  width: 22px;
  height: 22px;
}

.banner-copy {
  flex: 1;
  min-width: 0;
}

.banner-label {
  display: block;
  color: rgba(255, 255, 255, 0.82);
  font-size: 13px;
  font-weight: 600;
  font-family: var(--font-display);
  letter-spacing: 0.04em;
  margin-bottom: 4px;
}

.banner-hint {
  display: block;
  color: rgba(255, 255, 255, 0.7);
  font-size: 11px;
  font-weight: 600;
  margin-bottom: 6px;
  font-variant-numeric: tabular-nums;
}

.banner-amount {
  display: block;
  font-size: 26px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  font-family: var(--font-display);
  letter-spacing: -0.02em;
}

.banner-amount-mind {
  color: var(--color-accent-mind);
}

.banner-amount-real {
  color: #ffffff;
}

.note-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 16px 12px;
  border-bottom: 1px solid rgba(0, 0, 0, 0.06);
}

.note-date {
  font-size: 13px;
  color: var(--color-text-sub);
  white-space: nowrap;
}

.note-input {
  flex: 1;
  font-size: 14px;
  color: var(--color-text-main);
  text-align: right;
}

.note-ph {
  color: rgba(0, 0, 0, 0.25);
}

.keys {
  display: flex;
  padding: 10px 12px 16px;
  gap: 8px;
}

.keys-grid {
  flex: 1;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}

.keys-side {
  width: 78px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.key-cell {
  background: #f2f3f2;
  border-radius: var(--radius-pill, 999px);
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 52px;
}

.key-cell:active {
  opacity: 0.85;
}

.key-text {
  font-size: 20px;
  color: var(--color-text-main);
  font-weight: 600;
}

.key-del .key-text {
  font-size: 18px;
}

.key-ok {
  flex: 1;
  min-height: 0;
  background: var(--color-accent);
  border-radius: var(--radius-pill, 999px);
}

.key-ok-text {
  color: var(--color-on-accent);
  font-size: 17px;
  font-weight: 700;
}
</style>

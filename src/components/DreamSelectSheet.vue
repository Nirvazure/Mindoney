<template>
  <view v-if="open" class="overlay" @click="closeSheet">
    <view class="sheet" @click.stop>
      <view class="sheet-inner">
        <view class="sheet-grab" />
        <text class="sheet-title">选择存钱罐</text>
        <scroll-view scroll-y class="sheet-scroll" :show-scrollbar="false" :enable-flex="true">
          <view class="sheet-list">
            <view
              v-for="d in dreams"
              :key="d.id"
              class="sheet-row"
              :class="{ active: d.id === selectedId }"
              @click="pick(d.id)"
            >
              <image class="row-thumb" :src="resolveCover(d)" mode="aspectFill" />
              <view class="row-texts">
                <text class="row-title">{{ d.title }}</text>
                <text class="row-sub">目标 ¥{{ d.totalPrice }}</text>
              </view>
              <text v-if="d.id === selectedId" class="row-check">✓</text>
            </view>
          </view>
        </scroll-view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import type { Dream } from '@/types/dream';
import { resolveCover } from '@/utils/cover';

defineProps<{
  open: boolean;
  dreams: Dream[];
  selectedId: string | null;
}>();

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
  (e: 'select', id: string): void;
}>();

const closeSheet = () => emit('update:open', false);

const pick = (id: string) => {
  emit('select', id);
  emit('update:open', false);
};
</script>

<style scoped>
.overlay {
  position: fixed;
  left: 0;
  right: 0;
  top: 0;
  bottom: 0;
  width: 100%;
  box-sizing: border-box;
  background: rgba(0, 0, 0, 0.35);
  z-index: 1100;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  align-items: stretch;
}

.sheet {
  width: 100%;
  max-width: 100%;
  margin: 0;
  padding: 0;
  box-sizing: border-box;
  flex-shrink: 0;
  background: var(--color-bg-elevated);
  border-top-left-radius: var(--radius-xl, 28px);
  border-top-right-radius: var(--radius-xl, 28px);
  max-height: 72vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-shadow: 0 -8px 32px rgba(0, 0, 0, 0.08);
}

.sheet-inner {
  width: 100%;
  box-sizing: border-box;
  padding-left: 16px;
  padding-right: 16px;
  padding-top: 4px;
  padding-bottom: calc(16px + env(safe-area-inset-bottom));
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
}

.sheet-grab {
  width: 36px;
  height: 5px;
  border-radius: 3px;
  background: rgba(60, 60, 67, 0.3);
  margin: 6px auto 8px;
  flex-shrink: 0;
}

.sheet-title {
  text-align: center;
  font-size: 13px;
  font-weight: 600;
  color: var(--color-text-sub);
  margin-bottom: 10px;
  letter-spacing: 0.02em;
  flex-shrink: 0;
}

.sheet-scroll {
  width: 100%;
  max-height: 52vh;
  box-sizing: border-box;
  flex: 1;
  min-height: 120px;
}

.sheet-list {
  width: 100%;
  box-sizing: border-box;
  padding-bottom: 4px;
}

.sheet-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  margin-bottom: 10px;
  box-sizing: border-box;
  width: 100%;
  border-radius: var(--radius-md, 18px);
  background: var(--color-card);
  border: 1px solid rgba(26, 28, 30, 0.06);
  box-shadow: var(--shadow-soft);
}

.sheet-row:last-child {
  margin-bottom: 0;
}

.sheet-row.active {
  border-color: var(--color-accent);
  background: rgba(176, 242, 71, 0.14);
}

.row-thumb {
  width: 44px;
  height: 44px;
  border-radius: 12px;
  flex-shrink: 0;
}

.row-texts {
  flex: 1;
  min-width: 0;
}

.row-title {
  display: block;
  font-family: var(--font-display);
  font-size: 16px;
  font-weight: 600;
  color: var(--color-text-main);
}

.row-sub {
  font-size: 13px;
  color: var(--color-text-sub);
  margin-top: 2px;
}

.row-check {
  font-size: 16px;
  color: var(--color-ink);
  font-weight: 700;
  flex-shrink: 0;
}
</style>

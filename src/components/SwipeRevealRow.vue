<template>
  <view class="swipe-root" :class="{ 'is-dragging': dragging }">
    <view class="swipe-back" :style="swipeBackStyle">
      <view class="del-btn" @click.stop="onDelete">
        <text class="del-text">删除</text>
      </view>
    </view>
    <view
      class="swipe-front"
      :class="{ 'is-dragging': dragging }"
      :style="{ transform: `translate3d(${offset}px,0,0)` }"
      @touchstart="onStart"
      @touchmove.stop="onMove"
      @touchend="onEnd"
      @touchcancel="onEnd"
      @click="onFrontClick"
    >
      <slot />
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, watch, computed } from 'vue';

const REVEAL = 76;

const props = defineProps<{
  rowId: string;
  activeRowId: string | null;
}>();

const emit = defineEmits<{
  (e: 'update:activeRowId', id: string | null): void;
  (e: 'delete'): void;
  (e: 'content-click'): void;
}>();

const offset = ref(0);
const dragging = ref(false);
let startX = 0;
let startOffset = 0;

watch(
  () => props.activeRowId,
  (id) => {
    if (id !== props.rowId && offset.value !== 0) {
      offset.value = 0;
    }
  }
);

function onStart(e: TouchEvent) {
  dragging.value = true;
  startX = e.touches[0].clientX;
  startOffset = offset.value;
}

function onMove(e: TouchEvent) {
  if (!dragging.value) return;
  const x = e.touches[0].clientX;
  const dx = x - startX;
  let next = startOffset + dx;
  if (next > 0) next = 0;
  if (next < -REVEAL) next = -REVEAL;
  offset.value = next;
}

function onEnd() {
  if (!dragging.value) return;
  dragging.value = false;
  if (offset.value < -REVEAL / 2) {
    offset.value = -REVEAL;
    emit('update:activeRowId', props.rowId);
  } else {
    offset.value = 0;
    if (props.activeRowId === props.rowId) {
      emit('update:activeRowId', null);
    }
  }
}

function onFrontClick() {
  if (offset.value < -4) {
    offset.value = 0;
    if (props.activeRowId === props.rowId) {
      emit('update:activeRowId', null);
    }
    return;
  }
  emit('content-click');
}

function onDelete() {
  emit('delete');
}

const swipeBackStyle = computed(() => {
  const pastHalf = offset.value < -REVEAL / 2;
  const showBack = dragging.value || pastHalf;
  return {
    opacity: showBack ? 1 : 0,
    pointerEvents: pastHalf ? 'auto' : 'none'
  } as Record<string, string | number>;
});
</script>

<style scoped>
.swipe-root {
  position: relative;
  margin-bottom: 12px;
  overflow: hidden;
  border-radius: var(--radius-xl, 28px);
  background: transparent;
}

.swipe-root.is-dragging .swipe-back {
  transition: none;
}

.swipe-back {
  position: absolute;
  right: 0;
  top: 0;
  bottom: 0;
  width: 76px;
  display: flex;
  align-items: stretch;
  justify-content: flex-end;
  z-index: 0;
  transition: opacity 0.2s ease-out;
}

.del-btn {
  width: 76px;
  background: #c62828;
  display: flex;
  align-items: center;
  justify-content: center;
  border-top-right-radius: var(--radius-xl, 28px);
  border-bottom-right-radius: var(--radius-xl, 28px);
}

.del-text {
  color: #fff;
  font-size: 14px;
  font-weight: 600;
}

.swipe-front {
  position: relative;
  z-index: 1;
  transition: transform 0.22s ease-out;
  background: var(--color-card, #fff);
  width: 100%;
  border-radius: inherit;
  overflow: hidden;
}

.swipe-front.is-dragging {
  transition: none;
}
</style>

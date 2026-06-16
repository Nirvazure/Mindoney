<template>
  <view class="page">
    <view v-if="!src" class="loading">
      <text class="loading-t">加载图片…</text>
    </view>
    <template v-else>
      <view class="hint">
        <text class="hint-t">双指缩放 · 单指拖动 · 框内为最终 16:9 区域</text>
      </view>

      <view
        class="frame"
        :style="{ width: vw + 'px', height: vh + 'px' }"
        @touchstart="onTouchStart"
        @touchmove.stop.prevent="onTouchMove"
        @touchend="onTouchEnd"
        @touchcancel="onTouchEnd"
      >
        <image
          v-if="src"
          class="crop-img"
          :src="src"
          :style="{
            width: imgW + 'px',
            height: imgH + 'px',
            left: offsetX + 'px',
            top: offsetY + 'px'
          }"
          mode="scaleToFill"
        />
        <view class="grid-v" />
        <view class="grid-h" />
      </view>

      <view class="zoom-row">
        <view class="zoom-btn" @click="zoomOut">
          <text>−</text>
        </view>
        <text class="zoom-label">{{ Math.round(userScale * 100) }}%</text>
        <view class="zoom-btn" @click="zoomIn">
          <text>+</text>
        </view>
      </view>
    </template>

    <view class="footer safe-bottom">
      <button class="btn ghost" @click="onCancel">取消</button>
      <button class="btn primary" :disabled="!src || exporting" @click="onConfirm">
        {{ exporting ? '导出中…' : '完成' }}
      </button>
    </view>

    <canvas
      canvas-id="coverExport"
      id="coverExport"
      class="export-canvas"
      :width="COVER_CANVAS_LOGICAL_W"
      :height="COVER_CANVAS_LOGICAL_H"
    />
  </view>
</template>

<script setup lang="ts">
import { ref, computed, getCurrentInstance } from 'vue';
import { onLoad, onReady } from '@dcloudio/uni-app';
import {
  COVER_CANVAS_LOGICAL_W,
  COVER_CANVAS_LOGICAL_H,
  COVER_EXPORT_WIDTH,
  COVER_EXPORT_HEIGHT,
  COVER_TEMP_JPEG_QUALITY,
  COVER_RESULT_STORAGE_KEY,
  COVER_CROP_SRC_STORAGE_KEY
} from '@/constants/dreamCover';
import { normalizeCoverDisplayPath } from '@/utils/coverImage';

const src = ref('');
const iw = ref(0);
const ih = ref(0);
const vw = ref(300);
const vh = ref(225);
const baseScale = ref(1);
const userScale = ref(1);
const offsetX = ref(0);
const offsetY = ref(0);

const exporting = ref(false);

let openerChannel: UniApp.EventChannel | null = null;
let ctx: UniApp.CanvasContext | null = null;

let touchMode: 'pan' | 'pinch' | '' = '';
let lastX = 0;
let lastY = 0;
let pinchStartDist = 0;
let pinchStartScale = 1;

const totalScale = computed(() => baseScale.value * userScale.value);

const imgW = computed(() => iw.value * totalScale.value);
const imgH = computed(() => ih.value * totalScale.value);

function clampOffset() {
  const w = imgW.value;
  const h = imgH.value;
  const x = Math.min(0, Math.max(vw.value - w, offsetX.value));
  const y = Math.min(0, Math.max(vh.value - h, offsetY.value));
  offsetX.value = x;
  offsetY.value = y;
}

function loadImageInfo(path: string) {
  uni.getImageInfo({
    src: path,
    success: (info) => {
      iw.value = info.width;
      ih.value = info.height;
      src.value = normalizeCoverDisplayPath((info.path || path) as string);
      recomputeBase();
    },
    fail: () => {
      uni.showToast({ title: '无法读取图片', icon: 'none' });
    }
  });
}

function recomputeBase() {
  if (!iw.value || !ih.value) return;
  const bw = vw.value;
  const bh = vh.value;
  baseScale.value = Math.max(bw / iw.value, bh / ih.value);
  userScale.value = 1;
  const ts = baseScale.value;
  const w = iw.value * ts;
  const h = ih.value * ts;
  offsetX.value = (vw.value - w) / 2;
  offsetY.value = (vh.value - h) / 2;
  clampOffset();
}

onLoad(() => {
  const inst = getCurrentInstance()?.proxy as { getOpenerEventChannel?: () => UniApp.EventChannel };
  if (typeof inst?.getOpenerEventChannel === 'function') {
    openerChannel = inst.getOpenerEventChannel();
  }

  const sys = uni.getSystemInfoSync();
  const sidePad = 20;
  const w = Math.min(sys.windowWidth - sidePad * 2, 400);
  vw.value = w;
  vh.value = (w * 9) / 16;

  const stored = uni.getStorageSync(COVER_CROP_SRC_STORAGE_KEY) as string;
  if (stored) {
    uni.removeStorageSync(COVER_CROP_SRC_STORAGE_KEY);
    src.value = stored;
    loadImageInfo(stored);
  }
});

onReady(() => {
  const inst = getCurrentInstance()?.proxy;
  ctx = uni.createCanvasContext('coverExport', inst);
});

function distance(a: { clientX: number; clientY: number }, b: { clientX: number; clientY: number }): number {
  const dx = a.clientX - b.clientX;
  const dy = a.clientY - b.clientY;
  return Math.sqrt(dx * dx + dy * dy);
}

function onTouchStart(e: TouchEvent) {
  const touches = Array.from(e.touches);
  if (touches.length >= 2) {
    touchMode = 'pinch';
    pinchStartDist = distance(touches[0], touches[1]);
    pinchStartScale = userScale.value;
    return;
  }
  touchMode = 'pan';
  lastX = touches[0].clientX;
  lastY = touches[0].clientY;
}

function onTouchMove(e: TouchEvent) {
  const touches = Array.from(e.touches);
  if (touchMode === 'pinch' && touches.length >= 2) {
    const d = distance(touches[0], touches[1]);
    if (pinchStartDist > 0) {
      const ratio = d / pinchStartDist;
      const next = Math.min(4, Math.max(1, pinchStartScale * ratio));
      adjustScale(next);
    }
    return;
  }
  if (touchMode === 'pan' && touches.length === 1) {
    const x = touches[0].clientX;
    const y = touches[0].clientY;
    offsetX.value += x - lastX;
    offsetY.value += y - lastY;
    lastX = x;
    lastY = y;
    clampOffset();
  }
}

function onTouchEnd() {
  touchMode = '';
  clampOffset();
}

function adjustScale(next: number) {
  const oldTs = baseScale.value * userScale.value;
  const cx = vw.value / 2;
  const cy = vh.value / 2;
  const imgCx = oldTs > 0 ? (cx - offsetX.value) / oldTs : 0;
  const imgCy = oldTs > 0 ? (cy - offsetY.value) / oldTs : 0;
  userScale.value = next;
  const newTs = baseScale.value * userScale.value;
  offsetX.value = cx - imgCx * newTs;
  offsetY.value = cy - imgCy * newTs;
  clampOffset();
}

function zoomIn() {
  adjustScale(Math.min(4, userScale.value * 1.1));
}

function zoomOut() {
  adjustScale(Math.max(1, userScale.value / 1.1));
}

function onCancel() {
  uni.navigateBack();
}

function onConfirm() {
  if (!src.value) return;
  exporting.value = true;
  const displayPath = normalizeCoverDisplayPath(src.value);
  try {
    uni.setStorageSync(COVER_RESULT_STORAGE_KEY, displayPath);
  } catch {
    exporting.value = false;
    uni.showToast({ title: '保存封面失败', icon: 'none' });
    return;
  }
  openerChannel?.emit('coverDone', { path: displayPath });
  setTimeout(() => {
    exporting.value = false;
    uni.navigateBack();
  }, 50);
}
</script>

<style scoped>
.page {
  min-height: 100vh;
  background: var(--color-bg);
  padding: 16px 20px 0;
  box-sizing: border-box;
}

.loading {
  padding: 48px;
  text-align: center;
}

.loading-t {
  color: var(--color-text-sub);
  font-size: 14px;
}

.hint {
  margin-bottom: 12px;
}

.hint-t {
  font-size: 12px;
  color: var(--color-text-sub);
}

.frame {
  position: relative;
  margin: 0 auto;
  overflow: hidden;
  border-radius: var(--radius-lg);
  background: #222;
}

.crop-img {
  position: absolute;
  top: 0;
  left: 0;
}

.grid-v {
  position: absolute;
  left: 33.33%;
  top: 0;
  bottom: 0;
  width: 1px;
  background: rgba(255, 255, 255, 0.2);
  pointer-events: none;
}

.grid-h {
  position: absolute;
  top: 50%;
  left: 0;
  right: 0;
  height: 1px;
  background: rgba(255, 255, 255, 0.2);
  pointer-events: none;
}

.zoom-row {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 20px;
  margin-top: 20px;
}

.zoom-btn {
  width: 44px;
  height: 44px;
  border-radius: var(--radius-pill);
  background: var(--color-card);
  border: 1px solid rgba(26, 28, 30, 0.1);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 22px;
  font-weight: 600;
  color: var(--color-ink);
}

.zoom-label {
  font-size: 14px;
  color: var(--color-text-sub);
  min-width: 56px;
  text-align: center;
}

.footer {
  display: flex;
  gap: 12px;
  padding: 20px 0 16px;
  margin-top: 24px;
}

.safe-bottom {
  padding-bottom: calc(16px + env(safe-area-inset-bottom));
}

.btn {
  flex: 1;
  border-radius: var(--radius-pill);
  font-size: 16px;
  font-weight: 600;
}

.btn.ghost {
  background: var(--color-card);
  color: var(--color-ink);
  border: 1px solid rgba(26, 28, 30, 0.12);
}

.btn.primary {
  background: var(--color-accent);
  color: var(--color-on-accent);
  border: none;
}

.btn.primary[disabled] {
  opacity: 0.55;
}

.export-canvas {
  position: fixed;
  left: -2000px;
  top: 0;
  width: 1px;
  height: 1px;
  opacity: 0;
}
</style>

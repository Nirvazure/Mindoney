<template>
  <view class="dual-progress-rings" :style="wrapStyle">
    <svg
      class="dual-progress-rings-svg"
      :width="size"
      :height="size"
      :viewBox="viewBox"
      xmlns="http://www.w3.org/2000/svg"
    >
      <circle
        :cx="cx"
        :cy="cx"
        :r="rMid"
        fill="none"
        :stroke="trackColor"
        :stroke-width="trackW"
      />
      <circle
        :cx="cx"
        :cy="cx"
        :r="rMid"
        fill="none"
        :stroke="realColor"
        :stroke-width="realW"
        :stroke-dasharray="circMidStr"
        :stroke-dashoffset="dashMidStr"
        stroke-linecap="round"
        :transform="ringTransform"
      />
      <circle
        :cx="cx"
        :cy="cx"
        :r="rInner"
        fill="none"
        :stroke="trackColor"
        :stroke-width="trackW"
      />
      <circle
        :cx="cx"
        :cy="cx"
        :r="rInner"
        fill="none"
        :stroke="mindColor"
        :stroke-width="mindW"
        :stroke-dasharray="circInnerStr"
        :stroke-dashoffset="dashInnerStr"
        stroke-linecap="round"
        :transform="ringTransform"
      />
    </svg>
  </view>
</template>

<script setup lang="ts">
import { computed } from 'vue';

const props = withDefaults(
  defineProps<{
    realPct: number;
    mindPct: number;
    size?: number;
    trackColor?: string;
    realColor?: string;
    mindColor?: string;
  }>(),
  {
    size: 76,
    trackColor: 'rgba(255,255,255,0.28)',
    realColor: '#1a1c1e',
    mindColor: '#b0f247'
  }
);

const clamp = (n: number) => Math.max(0, Math.min(100, n));
const realClamped = computed(() => clamp(props.realPct));
const mindClamped = computed(() => clamp(props.mindPct));

const cx = computed(() => props.size / 2);
const scale = computed(() => props.size / 76);

const rMid = computed(() => (props.size * 33) / 76);
const rInner = computed(() => (props.size * 27) / 76);

const trackW = computed(() => Math.max(1.5, 2.5 * scale.value));
const realW = computed(() => Math.max(2.5, 6 * scale.value));
const mindW = computed(() => Math.max(2.5, 5 * scale.value));

const circMid = computed(() => 2 * Math.PI * rMid.value);
const circInner = computed(() => 2 * Math.PI * rInner.value);

const circMidStr = computed(() => String(circMid.value));
const circInnerStr = computed(() => String(circInner.value));
const dashMidStr = computed(() => String(circMid.value * (1 - realClamped.value / 100)));
const dashInnerStr = computed(() => String(circInner.value * (1 - mindClamped.value / 100)));

const viewBox = computed(() => `0 0 ${props.size} ${props.size}`);
const ringTransform = computed(() => `rotate(-90 ${cx.value} ${cx.value})`);

const wrapStyle = computed(() => ({
  width: `${props.size}px`,
  height: `${props.size}px`
}));
</script>

<style scoped>
.dual-progress-rings {
  pointer-events: none;
  flex-shrink: 0;
}

.dual-progress-rings-svg {
  display: block;
}
</style>

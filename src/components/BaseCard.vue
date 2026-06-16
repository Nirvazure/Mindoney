<template>
  <view class="base-card" :class="customClass">
    <slot />
  </view>
</template>

<script setup lang="ts">
defineProps<{
  customClass?: string;
}>();
</script>

<style scoped>
.base-card {
  display: block;
  width: 100%;
  max-width: 100%;
  box-sizing: border-box;
  background: var(--color-card);
  border-radius: var(--radius-xl, 28px);
  padding: 20px;
  margin-bottom: 16px;
  box-shadow: var(--shadow-card, 0 4px 20px rgba(0, 0, 0, 0.05));
  border: 1px solid rgba(26, 28, 30, 0.06);
}
</style>
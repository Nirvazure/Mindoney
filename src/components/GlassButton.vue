<template>
  <button class="glass-btn" :class="[variant, { disabled }]" :disabled="disabled">
    <slot />
  </button>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    variant?: 'primary' | 'ghost' | 'light';
    disabled?: boolean;
  }>(),
  {
    variant: 'primary',
    disabled: false,
  }
);
</script>

<style scoped>
.glass-btn {
  width: 100%;
  border-radius: 30px;
  font-weight: 600;
  font-size: 18px;
  padding: 6px 0; /* uni-app button padding fix */
  transition: all 0.3s;
}

.glass-btn.primary {
  background: var(--color-accent);
  color: var(--color-on-accent);
  box-shadow: var(--shadow-soft);
}

.glass-btn.light {
  background: var(--color-card);
  color: var(--color-ink);
  border: 1px solid rgba(26, 28, 30, 0.12);
}

.glass-btn.ghost {
  background: transparent;
  color: var(--color-ink);
  border: 1px solid rgba(26, 28, 30, 0.18);
}

.glass-btn.disabled {
  opacity: 0.5;
}
</style>
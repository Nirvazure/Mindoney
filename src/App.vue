<script setup lang="ts">
import { onLaunch, onShow, onHide } from "@dcloudio/uni-app";
import { useAuthStore } from "@/stores/auth";
import { useDreamStore } from "@/stores/dream";
import { useWalletStore } from "@/stores/wallet";

onLaunch(async () => {
  const auth = useAuthStore();
  auth.loadToken();
  const dreamStore = useDreamStore();
  const walletStore = useWalletStore();
  await dreamStore.bootstrap();
  await walletStore.bootstrap();
});
onShow(() => {});
onHide(() => {});
</script>
<style>
@import url('https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700&display=swap');
@import url('https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700&display=swap');
@import './theme/palette.css';

page,
view {
  box-sizing: border-box;
}

/* Neo-minimal · 亮绿 + 炭黑 + 浅底（交易/组合参考） */
page {
  --color-bg: #f8faf8;
  --color-bg-elevated: #ffffff;
  --color-card: #ffffff;
  --color-ink: #1a1c1e;
  --color-text-main: #1a1c1e;
  --color-text-sub: #6b7280;
  /* 观念：亮黄绿；现实轨见 theme/palette.css */
  --color-accent: #b0f247;
  --color-accent-mind: #b0f247;
  --color-accent-press: #9fe038;
  --color-on-accent: #1a1c1e;
  --color-tile-mind: rgba(176, 242, 71, 0.18);
  --color-tile: var(--color-tile-mind);
  --color-danger: #ff6b4a;
  --color-gold: #1a1c1e;
  --ios-separator: rgba(26, 28, 30, 0.08);
  --ios-fill-tertiary: rgba(26, 28, 30, 0.04);
  --shadow-soft: 0 10px 30px rgba(0, 0, 0, 0.04);
  --shadow-card: 0 4px 20px rgba(0, 0, 0, 0.05);
  --radius-xl: 28px;
  --radius-lg: 24px;
  --radius-md: 18px;
  --radius-pill: 999px;
  --font-display: 'Outfit', 'Manrope', 'PingFang SC', 'Microsoft YaHei', sans-serif;
  --font-body: 'Manrope', 'Outfit', 'PingFang SC', 'Microsoft YaHei', sans-serif;

  background-color: var(--color-bg);
  color: var(--color-text-main);
  font-family: var(--font-body);
}

.container {
  padding: 20px;
}

.card {
  background: var(--color-card);
  border-radius: var(--radius-xl);
  padding: 20px;
  margin-bottom: 16px;
  box-shadow: var(--shadow-card);
  border: 1px solid rgba(26, 28, 30, 0.06);
}

.text-gold { color: var(--color-text-main); }
.text-cyan { color: var(--color-accent); }
.text-sub { color: var(--color-text-sub); }

.font-display {
  font-family: var(--font-display);
  font-weight: 600;
  letter-spacing: -0.02em;
}

.flex-center {
  display: flex;
  align-items: center;
  justify-content: center;
}

.flex-between {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
</style>

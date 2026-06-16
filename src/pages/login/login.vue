<template>
  <view class="login-page">
    <view class="login-card">
      <text class="title font-display">登录与同步</text>
      <text class="hint text-sub">
        生产环境使用 Authing 登录；API 根地址用于连接你的 Mindoney 服务端。登录后梦想与主钱包数据将存于服务端 PostgreSQL。
      </text>

      <text class="label">API 地址</text>
      <textarea
        class="token-input api-input"
        v-model="apiBaseInput"
        placeholder="例如 https://api.example.com"
        auto-height
      />

      <GlassButton v-if="canAuthingLogin" class="submit primary" @click="onAuthingLogin">
        使用 Authing 登录
      </GlassButton>
      <text v-if="!canAuthingLogin" class="warn-block text-sub">
        打包或开发时请在 .env 中设置 VITE_AUTHING_APP_ID、VITE_AUTHING_ISSUER，并在 Authing
        控制台配置回调 URL 与下方「登录回调」一致（可用 VITE_OIDC_REDIRECT_URI 显式指定）。
      </text>

      <text class="label subsection">登录回调（须与 Authing 控制台一致）</text>
      <text class="mono-block">{{ redirectPreview || '—' }}</text>

      <view class="divider" />
      <text class="label">开发者：手动 Token</text>
      <text class="mini-hint text-sub">
        仅当服务端 DEV_AUTH_BYPASS=1 时可使用
        <text class="mono">dev:标识</text>
        作为令牌。
      </text>
      <textarea
        class="token-input"
        v-model="tokenInput"
        placeholder="可选；生产勿用"
        auto-height
      />

      <GlassButton class="submit" @click="onSave">保存 API 与令牌</GlassButton>
      <view v-if="loggedIn" class="logout-row">
        <text class="logout-link" @click="onLogout">退出登录</text>
      </view>
      <text v-if="apiHint" class="api-warn">{{ apiHint }}</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import GlassButton from '@/components/GlassButton.vue';
import { useAuthStore } from '@/stores/auth';
import { useDreamStore } from '@/stores/dream';
import { useWalletStore } from '@/stores/wallet';
import { getApiBase, getEnvApiBase, setApiBaseOverride } from '@/api/http';
import * as dreamsApi from '@/api/dreamsApi';
import { fetchWalletBalance } from '@/api/walletApi';
import { getOidcRedirectUri } from '@/utils/oidcRedirect';

const auth = useAuthStore();
const dreamStore = useDreamStore();
const walletStore = useWalletStore();
const apiBaseInput = ref('');
const tokenInput = ref(auth.accessToken || '');

const loggedIn = computed(() => auth.isLoggedIn);

const canAuthingLogin = computed(() => {
  const appId = import.meta.env.VITE_AUTHING_APP_ID;
  const iss = import.meta.env.VITE_AUTHING_ISSUER;
  return Boolean(
    typeof appId === 'string' &&
      appId.trim() &&
      typeof iss === 'string' &&
      iss.trim() &&
      getOidcRedirectUri()
  );
});

const redirectPreview = computed(() => getOidcRedirectUri());

const apiHint = computed(() => {
  if (!getApiBase()) return '请填写 API 地址，或先在 .env 中配置 VITE_API_BASE_URL。';
  return '';
});

const persistApiBase = (): boolean => {
  const baseRaw = apiBaseInput.value.trim();
  if (!baseRaw) {
    uni.showToast({ title: '请填写 API 地址', icon: 'none' });
    return false;
  }
  const envDefault = getEnvApiBase();
  if (envDefault && baseRaw.replace(/\/$/, '') === envDefault) {
    setApiBaseOverride(null);
  } else {
    setApiBaseOverride(baseRaw);
  }
  return true;
};

const hydrateFields = () => {
  apiBaseInput.value = getApiBase() || getEnvApiBase() || '';
  tokenInput.value = auth.accessToken || '';
};

onShow(() => {
  hydrateFields();
});

const onAuthingLogin = () => {
  if (!persistApiBase()) return;

  const issuer = String(import.meta.env.VITE_AUTHING_ISSUER || '')
    .trim()
    .replace(/\/$/, '');
  const appId = String(import.meta.env.VITE_AUTHING_APP_ID || '').trim();
  const redirect = getOidcRedirectUri();
  if (!issuer || !appId || !redirect) {
    uni.showToast({ title: 'Authing 环境未配全', icon: 'none' });
    return;
  }

  const state = `${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
  try {
    uni.setStorageSync('mindoney_oidc_state_v1', state);
  } catch {
    /* ignore */
  }

  const scope = encodeURIComponent('openid profile email');
  const url = `${issuer}/auth?client_id=${encodeURIComponent(appId)}&redirect_uri=${encodeURIComponent(
    redirect
  )}&response_type=code&scope=${scope}&state=${encodeURIComponent(state)}`;

  // #ifdef H5
  if (typeof window !== 'undefined') {
    window.location.href = url;
    return;
  }
  // #endif
  uni.showToast({
    title: '当前端暂仅 H5 支持跳转 Authing；App 请用 Web-view 或后续迭代',
    icon: 'none',
    duration: 3200
  });
};

const onSave = async () => {
  if (!persistApiBase()) return;

  const t = tokenInput.value.trim();
  if (!t) {
    uni.showToast({ title: '已保存 API 地址', icon: 'none' });
    return;
  }

  auth.setToken(t);
  uni.showLoading({ title: '验证中…', mask: true });
  try {
    await Promise.all([dreamsApi.fetchDreams(), fetchWalletBalance()]);
    await dreamStore.bootstrap();
    await walletStore.bootstrap();
    uni.hideLoading();
    uni.showToast({ title: '已保存并同步', icon: 'success' });
    setTimeout(() => uni.navigateBack(), 400);
  } catch (e) {
    console.warn('cloud validate/sync failed', e);
    uni.hideLoading();
    auth.clear();
    tokenInput.value = '';
    try {
      await dreamStore.bootstrap();
      await walletStore.bootstrap();
    } catch {
      /* offline bootstrap best-effort */
    }
    uni.showToast({ title: '令牌无效或网络错误', icon: 'none' });
  }
};

const onLogout = () => {
  uni.showModal({
    title: '退出登录',
    content: '将清除本地令牌（API 地址保留）。',
    success: (res) => {
      if (!res.confirm) return;
      auth.clear();
      tokenInput.value = '';
      uni.showToast({ title: '已退出', icon: 'none' });
    }
  });
};
</script>

<style scoped>
.login-page {
  min-height: 100vh;
  padding: 24px 16px;
  box-sizing: border-box;
  background: var(--color-bg);
}

.login-card {
  background: var(--color-card);
  border-radius: var(--radius-xl);
  padding: 20px 16px;
  border: 1px solid rgba(26, 28, 30, 0.06);
  box-shadow: var(--shadow-card);
}

.title {
  font-size: 22px;
  font-weight: 800;
  display: block;
  margin-bottom: 10px;
  color: var(--color-ink);
}

.hint {
  font-size: 12px;
  line-height: 1.5;
  display: block;
  margin-bottom: 16px;
}

.warn-block {
  display: block;
  font-size: 11px;
  line-height: 1.45;
  margin-bottom: 14px;
  padding: 10px;
  border-radius: var(--radius-md);
  background: rgba(198, 40, 40, 0.06);
}

.mono {
  font-family: ui-monospace, monospace;
  font-weight: 600;
}

.label {
  font-size: 11px;
  font-weight: 700;
  color: var(--color-text-sub);
  letter-spacing: 0.06em;
  display: block;
  margin-bottom: 6px;
}

.subsection {
  margin-top: 12px;
}

.mono-block {
  display: block;
  font-size: 11px;
  font-family: ui-monospace, monospace;
  word-break: break-all;
  color: var(--color-ink);
  margin-bottom: 10px;
  padding: 8px 10px;
  background: rgba(26, 28, 30, 0.04);
  border-radius: var(--radius-md);
}

.divider {
  height: 1px;
  background: rgba(26, 28, 30, 0.08);
  margin: 18px 0 14px;
}

.token-input {
  width: 100%;
  min-height: 88px;
  padding: 10px 12px;
  box-sizing: border-box;
  border-radius: var(--radius-md);
  border: 1px solid rgba(26, 28, 30, 0.1);
  background: #fff;
  font-size: 13px;
  margin-bottom: 10px;
}

.api-input {
  min-height: 52px;
}

.mini-hint {
  display: block;
  font-size: 11px;
  line-height: 1.45;
  margin-bottom: 8px;
}

.submit {
  margin-top: 4px;
}

.submit.primary {
  margin-bottom: 8px;
}

.logout-row {
  margin-top: 14px;
  display: flex;
  justify-content: center;
}

.logout-link {
  font-size: 13px;
  font-weight: 600;
  color: var(--color-text-sub);
  text-decoration: underline;
}

.api-warn {
  display: block;
  margin-top: 12px;
  font-size: 12px;
  color: #c62828;
}
</style>

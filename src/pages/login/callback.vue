<template>
  <view class="wrap">
    <text class="t">正在完成登录…</text>
  </view>
</template>

<script setup lang="ts">
import { onMounted } from 'vue';
import { useAuthStore } from '@/stores/auth';
import { useDreamStore } from '@/stores/dream';
import { useWalletStore } from '@/stores/wallet';
import { exchangeOidcToken } from '@/api/http';
import { getOidcRedirectUri } from '@/utils/oidcRedirect';

const auth = useAuthStore();
const dreamStore = useDreamStore();
const walletStore = useWalletStore();

function parseOAuthParams(): { code: string | null; state: string | null } {
  let code: string | null = null;
  let state: string | null = null;
  // #ifdef H5
  if (typeof window !== 'undefined') {
    const hash = window.location.hash || '';
    const qIdx = hash.indexOf('?');
    if (qIdx >= 0) {
      const qs = hash.slice(qIdx + 1);
      const p = new URLSearchParams(qs);
      code = p.get('code');
      state = p.get('state');
    }
    if (!code && window.location.search) {
      const p2 = new URLSearchParams(window.location.search);
      code = p2.get('code');
      state = state || p2.get('state');
    }
  }
  // #endif
  return { code, state };
}

onMounted(async () => {
  const { code, state } = parseOAuthParams();
  let saved = '';
  try {
    saved = (uni.getStorageSync('mindoney_oidc_state_v1') as string) || '';
  } catch {
    saved = '';
  }
  try {
    uni.removeStorageSync('mindoney_oidc_state_v1');
  } catch {
    /* ignore */
  }

  if (!code) {
    uni.showToast({ title: '缺少授权码', icon: 'none' });
    setTimeout(() => uni.reLaunch({ url: '/pages/profile/profile' }), 500);
    return;
  }
  if (state && saved && state !== saved) {
    uni.showToast({ title: '状态校验失败', icon: 'none' });
    setTimeout(() => uni.reLaunch({ url: '/pages/profile/profile' }), 500);
    return;
  }

  const redirectUri = getOidcRedirectUri();
  if (!redirectUri) {
    uni.showToast({ title: '未配置回调地址', icon: 'none' });
    setTimeout(() => uni.reLaunch({ url: '/pages/profile/profile' }), 500);
    return;
  }

  try {
    uni.showLoading({ title: '登录中…', mask: true });
    const data = await exchangeOidcToken(code, redirectUri);
    auth.setToken(data.access_token);
    await dreamStore.bootstrap();
    await walletStore.bootstrap();
    uni.hideLoading();
    // #ifdef H5
    if (typeof window !== 'undefined' && window.history?.replaceState) {
      const path = window.location.pathname || '/';
      window.history.replaceState({}, '', path);
    }
    // #endif
    uni.showToast({ title: '登录成功', icon: 'success' });
    /* OAuth 为整页跳转返回时 historic 栈不可靠，统一回「我的」 */
    setTimeout(() => uni.reLaunch({ url: '/pages/profile/profile' }), 400);
  } catch (e) {
    console.warn('oidc callback failed', e);
    uni.hideLoading();
    uni.showToast({ title: '登录失败', icon: 'none' });
    setTimeout(() => uni.reLaunch({ url: '/pages/profile/profile' }), 500);
  }
});
</script>

<style scoped>
.wrap {
  min-height: 40vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
}
.t {
  font-size: 14px;
  color: var(--color-text-sub);
}
</style>

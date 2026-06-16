import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import { registerApiTokenGetter } from '@/api/http';

export const ACCESS_TOKEN_KEY = 'mindoney_access_token_v1';

export const useAuthStore = defineStore('auth', () => {
  const accessToken = ref('');
  const authingSub = ref<string | null>(null);

  registerApiTokenGetter(() => accessToken.value || null);

  const isLoggedIn = computed(() => !!accessToken.value.trim());

  const loadToken = () => {
    try {
      const raw = uni.getStorageSync(ACCESS_TOKEN_KEY) as string | null;
      accessToken.value = raw && typeof raw === 'string' ? raw : '';
    } catch {
      accessToken.value = '';
    }
  };

  const setToken = (token: string, sub?: string | null) => {
    accessToken.value = token;
    if (sub !== undefined) authingSub.value = sub;
    try {
      uni.setStorageSync(ACCESS_TOKEN_KEY, token);
    } catch {
      /* ignore */
    }
  };

  const clear = () => {
    accessToken.value = '';
    authingSub.value = null;
    try {
      uni.removeStorageSync(ACCESS_TOKEN_KEY);
    } catch {
      /* ignore */
    }
  };

  loadToken();

  return {
    accessToken,
    authingSub,
    isLoggedIn,
    loadToken,
    setToken,
    clear
  };
});

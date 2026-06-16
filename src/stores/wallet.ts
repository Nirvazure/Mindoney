import { defineStore } from 'pinia';
import { ref } from 'vue';
import { useAuthStore } from '@/stores/auth';
import { getApiBase } from '@/api/http';
import { fetchWalletBalance, topUpApi } from '@/api/walletApi';

const STORAGE_KEY = 'mindoney_main_wallet_v1';

function roundMoney(n: number) {
  return Math.round(n * 100) / 100;
}

function useCloud(): boolean {
  return !!getApiBase() && useAuthStore().isLoggedIn;
}

export const useWalletStore = defineStore('wallet', () => {
  const balance = ref(0);

  const persist = () => {
    try {
      uni.setStorageSync(STORAGE_KEY, JSON.stringify(balance.value));
    } catch (e) {
      console.error('wallet persist failed', e);
    }
  };

  const loadLocal = () => {
    try {
      const raw = uni.getStorageSync(STORAGE_KEY);
      if (raw === '' || raw == null) return;
      const n = Number(JSON.parse(raw as string));
      if (Number.isFinite(n) && n >= 0) balance.value = roundMoney(n);
    } catch (e) {
      console.error('wallet load failed', e);
      balance.value = 0;
    }
  };

  /** 云端权威余额写入 + 本地缓存 */
  const setBalance = (n: number) => {
    if (!Number.isFinite(n) || n < 0) return;
    balance.value = roundMoney(n);
    persist();
  };

  const bootstrap = async () => {
    if (useCloud()) {
      try {
        const b = await fetchWalletBalance();
        setBalance(b);
      } catch {
        balance.value = 0;
      }
      return;
    }
    loadLocal();
  };

  const topUp = async (amount: number): Promise<boolean> => {
    if (!Number.isFinite(amount) || amount <= 0) return false;
    if (useCloud()) {
      try {
        const b = await topUpApi(amount);
        setBalance(b);
        return true;
      } catch {
        return false;
      }
    }
    balance.value = roundMoney(balance.value + amount);
    persist();
    return true;
  };

  const tryDeduct = (amount: number): boolean => {
    if (useCloud()) {
      return false;
    }
    if (!Number.isFinite(amount) || amount <= 0) return false;
    const a = roundMoney(amount);
    if (a > balance.value) return false;
    balance.value = roundMoney(balance.value - a);
    persist();
    return true;
  };

  return { balance, persist, loadLocal, setBalance, bootstrap, topUp, tryDeduct };
});

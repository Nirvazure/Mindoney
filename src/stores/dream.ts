import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import type { Dream, CreateDreamPayload, Transaction } from '@/types/dream';
import { useWalletStore } from '@/stores/wallet';
import { useAuthStore } from '@/stores/auth';
import { getApiBase } from '@/api/http';
import * as dreamsApi from '@/api/dreamsApi';

const STORAGE_KEY = 'mindoney_dreams_v1';
const SELECTED_KEY = 'mindoney_selected_dream_v1';

function finiteNum(n: unknown, fallback: number): number {
  const x = typeof n === 'number' ? n : Number(n);
  return Number.isFinite(x) ? x : fallback;
}

function roundMoney(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.round(n * 100) / 100;
}

function coerceTransaction(t: Transaction): Transaction {
  const type: 'real' | 'mind' = t.type === 'real' ? 'real' : 'mind';
  return {
    id: t.id != null ? String(t.id) : '',
    type,
    amount: roundMoney(finiteNum(t.amount, 0)),
    note: typeof t.note === 'string' ? t.note : '',
    createdAt: Math.trunc(finiteNum(t.createdAt, Date.now()))
  };
}

function coerceDream(d: Dream): Dream {
  const finishedRaw = d.finishedAt != null ? finiteNum(d.finishedAt, NaN) : NaN;
  return {
    ...d,
    walletScope: 'main',
    totalPrice: Math.max(0, roundMoney(finiteNum(d.totalPrice, 0))),
    realTah: roundMoney(finiteNum(d.realTah, 0)),
    mindTah: roundMoney(finiteNum(d.mindTah, 0)),
    createdAt: Math.trunc(finiteNum(d.createdAt, Date.now())),
    finishedAt: Number.isFinite(finishedRaw) ? Math.trunc(finishedRaw) : undefined,
    isFinished: Boolean(d.isFinished),
    mode: d.mode === 'strict' ? 'strict' : 'sacrifice',
    transactions: Array.isArray(d.transactions) ? d.transactions.map(coerceTransaction) : []
  };
}

function normalizeDreamList(list: Dream[]): Dream[] {
  return list.map((d) => coerceDream(d));
}

/** 下一笔现实入账后是否仍不超过目标 */
function canAddRealToDream(dream: Dream, amount: number): boolean {
  if (!Number.isFinite(amount) || amount <= 0) return false;
  return roundMoney(dream.realTah + amount) <= dream.totalPrice + 1e-6;
}

function useCloud(): boolean {
  return !!getApiBase() && useAuthStore().isLoggedIn;
}

export const useDreamStore = defineStore('dream', () => {
  const dreams = ref<Dream[]>([]);
  const selectedDreamId = ref<string | null>(null);

  const saveDreamsLocal = () => {
    try {
      uni.setStorageSync(STORAGE_KEY, JSON.stringify(dreams.value));
    } catch (e) {
      console.error('Failed to save dreams', e);
    }
  };

  const loadDreamsLocalOnly = () => {
    try {
      const saved = uni.getStorageSync(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Dream[];
        dreams.value = normalizeDreamList(Array.isArray(parsed) ? parsed : []);
      }
    } catch (e) {
      console.error('Failed to load dreams', e);
      dreams.value = [];
    }
  };

  const loadSelected = () => {
    try {
      const saved = uni.getStorageSync(SELECTED_KEY);
      if (saved) {
        selectedDreamId.value = saved;
      }
    } catch (e) {
      console.error('Failed to load selected dream', e);
    }
  };

  const saveSelected = () => {
    try {
      if (selectedDreamId.value) {
        uni.setStorageSync(SELECTED_KEY, selectedDreamId.value);
      }
    } catch (e) {
      console.error('Failed to save selected dream', e);
    }
  };

  const ensureSelected = () => {
    if (dreams.value.length === 0) {
      selectedDreamId.value = null;
      return;
    }
    const cur =
      selectedDreamId.value && dreams.value.find((d) => d.id === selectedDreamId.value);
    if (cur && !cur.isFinished) return;

    const firstActive = dreams.value.find((d) => !d.isFinished);
    if (firstActive) {
      selectedDreamId.value = firstActive.id;
      saveSelected();
      return;
    }
    const exists = selectedDreamId.value && dreams.value.some((d) => d.id === selectedDreamId.value);
    if (!exists) {
      selectedDreamId.value = dreams.value[0].id;
      saveSelected();
    }
  };

  const seedSampleIfEmpty = () => {
    if (dreams.value.length > 0) return;
    const sampleDream: Dream = {
      id: 'sample',
      title: '示例存钱罐',
      totalPrice: 1200,
      mode: 'sacrifice',
      realTah: 300,
      mindTah: 200,
      isFinished: false,
      createdAt: Date.now(),
      transactions: [
        { id: 'tx1', type: 'real', amount: 200, note: '第一笔存入', createdAt: Date.now() - 86400000 * 5 },
        { id: 'tx2', type: 'mind', amount: 100, note: '忍住没喝奶茶', createdAt: Date.now() - 86400000 * 3 },
        { id: 'tx3', type: 'real', amount: 100, note: '兼职收入', createdAt: Date.now() - 86400000 * 2 }
      ],
      isSample: true,
      walletScope: 'main',
      coverImage:
        'https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=480&q=80&auto=format&fit=crop'
    };
    dreams.value.unshift(sampleDream);
    selectedDreamId.value = sampleDream.id;
    saveSelected();
    saveDreamsLocal();
  };

  const bootstrap = async () => {
    loadSelected();
    if (useCloud()) {
      try {
        const list = await dreamsApi.fetchDreams();
        dreams.value = normalizeDreamList(list);
        saveDreamsLocal();
      } catch (e) {
        console.warn('dream sync failed', e);
        dreams.value = [];
        uni.showToast({ title: '云端同步失败', icon: 'none' });
      }
      ensureSelected();
      return;
    }
    loadDreamsLocalOnly();
    ensureSelected();
    if (dreams.value.length === 0) {
      seedSampleIfEmpty();
    }
  };

  const selectDream = (id: string) => {
    selectedDreamId.value = id;
    saveSelected();
  };

  const addDream = async (payload: CreateDreamPayload) => {
    if (useCloud()) {
      const d = await dreamsApi.createDreamApi(payload);
      const norm = normalizeDreamList([d])[0];
      dreams.value.unshift(norm);
      if (!selectedDreamId.value) {
        selectedDreamId.value = norm.id;
        saveSelected();
      }
      saveDreamsLocal();
      return;
    }
    const { coverImage, ...rest } = payload;
    const newDream: Dream = {
      id: Date.now().toString(),
      ...rest,
      walletScope: 'main',
      realTah: 0,
      mindTah: 0,
      isFinished: false,
      createdAt: Date.now(),
      transactions: [],
      ...(coverImage ? { coverImage } : {})
    };
    dreams.value.unshift(newDream);
    if (!selectedDreamId.value) {
      selectedDreamId.value = newDream.id;
      saveSelected();
    }
    saveDreamsLocal();
  };

  const deleteDream = async (dreamId: string) => {
    if (useCloud()) {
      try {
        await dreamsApi.deleteDreamApi(dreamId);
      } catch (e) {
        console.warn('deleteDream', e);
        uni.showToast({ title: '删除失败', icon: 'none' });
        throw e;
      }
    }
    const next = dreams.value.filter((d) => d.id !== dreamId);
    dreams.value = next;
    if (selectedDreamId.value === dreamId) {
      selectedDreamId.value = next[0]?.id || null;
      saveSelected();
    }
    saveDreamsLocal();
  };

  const patchDreamInList = (updated: Dream) => {
    const norm = normalizeDreamList([updated])[0];
    const idx = dreams.value.findIndex((d) => d.id === norm.id);
    if (idx >= 0) dreams.value[idx] = norm;
    saveDreamsLocal();
  };

  const addTransaction = async (
    dreamId: string,
    type: 'real' | 'mind',
    amount: number,
    note: string
  ) => {
    const dream = dreams.value.find((d) => d.id === dreamId);
    if (!dream) return;
    if (type === 'real') {
      uni.showToast({ title: '现实请使用「从主钱包划入」', icon: 'none' });
      return;
    }

    if (useCloud()) {
      try {
        const updated = await dreamsApi.addTransactionApi(dreamId, type, amount, note);
        patchDreamInList(updated);
      } catch (e: unknown) {
        console.warn('addTransaction cloud', e);
        const err = e as { data?: { error?: string }; statusCode?: number };
        const code = err?.data?.error;
        if (code === 'real_over_cap') {
          uni.showToast({ title: '现实累计不能超过目标金额', icon: 'none' });
        } else if (code === 'not_found') {
          uni.showToast({ title: '梦想不存在或已归档', icon: 'none' });
        } else if (code === 'forbidden_real') {
          uni.showToast({ title: '请使用主钱包划入记现实', icon: 'none' });
        } else if (code === 'invalid_amount') {
          uni.showToast({ title: '金额无效', icon: 'none' });
        } else {
          uni.showToast({ title: '记账失败，请检查网络或重新登录', icon: 'none' });
        }
      }
      return;
    }

    const tx: Transaction = {
      id: Date.now().toString(),
      type: 'mind',
      amount,
      note,
      createdAt: Date.now()
    };

    dream.transactions.unshift(tx);
    dream.mindTah = roundMoney(dream.mindTah + amount);

    checkAchievement(dream);
    saveDreamsLocal();
  };

  const allocateFromMain = async (dreamId: string, amount: number): Promise<boolean> => {
    if (useCloud()) {
      try {
        const { dream, walletBalance } = await dreamsApi.allocateFromMainApi(dreamId, amount);
        patchDreamInList(dream);
        useWalletStore().setBalance(walletBalance);
        return true;
      } catch (e: unknown) {
        const err = e as { data?: { error?: string } };
        if (err?.data?.error === 'real_over_cap') {
          uni.showToast({ title: '现实累计不能超过目标金额', icon: 'none' });
        }
        return false;
      }
    }
    const dream = dreams.value.find((d) => d.id === dreamId);
    if (!dream) return false;
    if (!Number.isFinite(amount) || amount <= 0) return false;
    const amt = roundMoney(amount);
    if (dream.realTah >= dream.totalPrice - 1e-6) {
      uni.showToast({ title: '已达到目标金额', icon: 'none' });
      return false;
    }
    if (!canAddRealToDream(dream, amt)) {
      uni.showToast({ title: '现实累计不能超过目标金额', icon: 'none' });
      return false;
    }
    const wallet = useWalletStore();
    if (!wallet.tryDeduct(amt)) return false;

    const tx: Transaction = {
      id: Date.now().toString(),
      type: 'real',
      amount: amt,
      note: '主钱包划入',
      createdAt: Date.now()
    };
    dream.transactions.unshift(tx);
    dream.realTah = roundMoney(dream.realTah + amt);
    checkAchievement(dream);
    saveDreamsLocal();
    return true;
  };

  const checkAchievement = (dream: Dream) => {
    if (dream.isFinished) return;
    /* UI uses canFinish */
    void dream;
  };

  const finishDream = async (dreamId: string) => {
    if (useCloud()) {
      const updated = await dreamsApi.finishDreamApi(dreamId);
      patchDreamInList(updated);
      if (selectedDreamId.value === dreamId) {
        const nextActive = dreams.value.find((d) => !d.isFinished);
        selectedDreamId.value = nextActive ? nextActive.id : dreams.value[0]?.id || null;
        saveSelected();
      }
      return;
    }
    const dream = dreams.value.find((d) => d.id === dreamId);
    if (dream) {
      dream.isFinished = true;
      dream.finishedAt = Date.now();
      saveDreamsLocal();
      if (selectedDreamId.value === dreamId) {
        const nextActive = dreams.value.find((d) => !d.isFinished);
        selectedDreamId.value = nextActive ? nextActive.id : dreams.value[0]?.id || null;
        saveSelected();
      }
    }
  };

  const activeDreams = computed(() => dreams.value.filter((d) => !d.isFinished));
  const archivedDreams = computed(() => dreams.value.filter((d) => d.isFinished));

  const getDreamById = (id: string) => dreams.value.find((d) => d.id === id);

  const selectedDream = computed(() => {
    if (!selectedDreamId.value) return undefined;
    return dreams.value.find((d) => d.id === selectedDreamId.value);
  });

  const canFinish = (dream: Dream) => {
    if (dream.mode === 'sacrifice') {
      return dream.realTah + dream.mindTah >= dream.totalPrice;
    }
    return dream.realTah >= dream.totalPrice && dream.mindTah >= dream.totalPrice;
  };

  const getProgress = (dream: Dream) => {
    const tpRaw = finiteNum(dream.totalPrice, 0);
    const tp = tpRaw > 0 ? tpRaw : 1;
    const r = finiteNum(dream.realTah, 0);
    const m = finiteNum(dream.mindTah, 0);
    const realPct = Math.min(100, (r / tp) * 100);
    const mindPct = Math.min(100, (m / tp) * 100);
    return {
      realPct: Number.isFinite(realPct) ? realPct : 0,
      mindPct: Number.isFinite(mindPct) ? mindPct : 0
    };
  };

  /** 首页大卡进度：(现实+观念) / (2×目标) × 100，两轨对称贡献 */
  const getHeroProgressPct = (dream: Dream) => {
    const tpRaw = finiteNum(dream.totalPrice, 0);
    const tp = tpRaw > 0 ? tpRaw : 1;
    const sum = finiteNum(dream.realTah, 0) + finiteNum(dream.mindTah, 0);
    const pct = (sum / (2 * tp)) * 100;
    return Number.isFinite(pct) ? Math.min(100, pct) : 0;
  };

  loadSelected();

  return {
    dreams,
    activeDreams,
    archivedDreams,
    selectedDreamId,
    selectedDream,
    bootstrap,
    ensureSelected,
    selectDream,
    addDream,
    deleteDream,
    addTransaction,
    allocateFromMain,
    finishDream,
    getDreamById,
    canFinish,
    getProgress,
    getHeroProgressPct
  };
});

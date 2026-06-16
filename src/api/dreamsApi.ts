import type { CreateDreamPayload, Dream } from '@/types/dream';
import { apiRequest } from '@/api/http';

export async function fetchDreams(): Promise<Dream[]> {
  const res = await apiRequest<{ dreams: Dream[] }>('/api/dreams', { method: 'GET' });
  return res.dreams;
}

export async function createDreamApi(payload: CreateDreamPayload): Promise<Dream> {
  const res = await apiRequest<{ dream: Dream }>('/api/dreams', {
    method: 'POST',
    data: payload
  });
  return res.dream;
}

export async function addTransactionApi(
  dreamId: string,
  type: 'real' | 'mind',
  amount: number,
  note: string
): Promise<Dream> {
  const res = await apiRequest<{ dream: Dream }>(`/api/dreams/${dreamId}/transactions`, {
    method: 'POST',
    data: { type, amount, note }
  });
  return res.dream;
}

export async function allocateFromMainApi(
  dreamId: string,
  amount: number
): Promise<{ dream: Dream; walletBalance: number }> {
  return apiRequest(`/api/dreams/${dreamId}/allocate-from-main`, {
    method: 'POST',
    data: { amount }
  });
}

export async function finishDreamApi(dreamId: string): Promise<Dream> {
  const res = await apiRequest<{ dream: Dream }>(`/api/dreams/${dreamId}/finish`, {
    method: 'POST'
  });
  return res.dream;
}

export async function deleteDreamApi(dreamId: string): Promise<void> {
  await apiRequest(`/api/dreams/${dreamId}`, { method: 'DELETE' });
}

import { apiRequest } from '@/api/http';

export async function fetchWalletBalance(): Promise<number> {
  const res = await apiRequest<{ balance: number }>('/api/wallet', { method: 'GET' });
  return res.balance;
}

export async function topUpApi(amount: number): Promise<number> {
  const res = await apiRequest<{ balance: number }>('/api/wallet/top-up', {
    method: 'POST',
    data: { amount }
  });
  return res.balance;
}

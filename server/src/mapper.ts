import type { Dream as PrismaDream, Transaction as PrismaTx } from './generated/prisma/client.js';

export type ClientDream = {
  id: string;
  title: string;
  totalPrice: number;
  mode: 'sacrifice' | 'strict';
  realTah: number;
  mindTah: number;
  isFinished: boolean;
  finishedAt?: number;
  createdAt: number;
  transactions: {
    id: string;
    type: 'real' | 'mind';
    amount: number;
    note: string;
    createdAt: number;
  }[];
  isSample?: boolean;
  coverImage?: string;
  walletScope?: 'main' | 'pocket';
};

function round2(n: number) {
  return Math.round(n * 100) / 100;
}

export function toClientDream(d: PrismaDream & { transactions: PrismaTx[] }): ClientDream {
  return {
    id: d.id,
    title: d.title,
    totalPrice: d.totalPrice,
    mode: d.mode === 'strict' ? 'strict' : 'sacrifice',
    realTah: round2(d.realTah),
    mindTah: round2(d.mindTah),
    isFinished: d.isFinished,
    finishedAt: d.finishedAt ? d.finishedAt.getTime() : undefined,
    createdAt: d.createdAt.getTime(),
    isSample: d.isSample || undefined,
    coverImage: d.coverImage ?? undefined,
    walletScope: d.walletScope === 'main' ? 'main' : 'pocket',
    transactions: d.transactions.map((t) => ({
      id: t.id,
      type: t.type === 'mind' ? 'mind' : 'real',
      amount: round2(t.amount),
      note: t.note,
      createdAt: t.createdAt.getTime()
    }))
  };
}

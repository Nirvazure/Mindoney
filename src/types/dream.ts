export type DreamMode = 'sacrifice' | 'strict';

/** main：关联主钱包，现实入账仅能通过「主钱包划入」；pocket：独立小荷包，观念+现实双轨 */
export type DreamWalletScope = 'main' | 'pocket';

export interface Transaction {
  id: string;
  type: 'real' | 'mind';
  amount: number;
  note: string; // "Saving" note or "Effort" description
  createdAt: number;
}

export interface Dream {
  id: string;
  title: string;
  totalPrice: number;
  mode: DreamMode;
  realTah: number; // Current accumulated Real Money
  mindTah: number; // Current accumulated Mind Effort
  isFinished: boolean;
  finishedAt?: number;
  createdAt: number;
  transactions: Transaction[];
  isSample?: boolean;
  /** 头图，可为本地 /static/... 或网络地址 */
  coverImage?: string;
  /** 缺省按 pocket 兼容旧数据 */
  walletScope?: DreamWalletScope;
}

export interface CreateDreamPayload {
  title: string;
  totalPrice: number;
  mode: DreamMode;
  /** H5/App 裁剪导出路径（多为临时）；未传则沿用 resolveCover 占位 */
  coverImage?: string;
  walletScope?: DreamWalletScope;
}

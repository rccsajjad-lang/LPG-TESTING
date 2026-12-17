export type PartyType = 'Client' | 'Vendor';

export type PaymentMode = 'Cash' | 'Cheque' | 'IBFT';

export type TransactionKind = 'cash_in' | 'cash_out' | 'bill';

export interface Party {
  id: string;
  name: string;
  type: PartyType;
  phone: string;
  note: string;
  createdAt: string;
}

export interface Transaction {
  id: string;
  partyId: string;
  date: string; // YYYY-MM-DD
  category: string;
  mode: PaymentMode;
  reference: string;
  details: string;
  kind: TransactionKind;
  amount: number; // positive integer in Rs
  createdAt: number; // epoch ms for deterministic tie-break ordering
}

export interface PartySummary extends Party {
  totalCashIn: number;
  totalCashOut: number;
  totalBills: number;
  /**
   * For Clients: positive = Receivable from client, negative = Client advance.
   * For Vendors: positive = Payable to vendor, negative = Advance with vendor.
   */
  balance: number;
}

export interface LedgerEntryWithBalance extends Transaction {
  runningBalance: number;
}

export type AppView = 'dashboard' | 'parties' | 'daybook' | 'ledger';

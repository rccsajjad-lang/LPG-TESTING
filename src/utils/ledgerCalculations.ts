import {
  LedgerEntryWithBalance,
  Party,
  PartySummary,
  PaymentMode,
  Transaction,
} from '../types/ledger';

export const CLIENT_CATEGORIES = [
  'Cylinder / Gas Supplied',
  'Installment',
  'Payment',
  'Advance',
  'Cash Given',
  'Other',
];

export const VENDOR_CATEGORIES = [
  'Gas purchase',
  'Payment to vendor',
  'Advance',
  'Return / refund',
  'Other',
];

export const PAYMENT_MODES: PaymentMode[] = ['Cash', 'Cheque', 'IBFT'];

export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDisplayDate(isoDate: string): string {
  if (!isoDate || !isoDate.includes('-')) return isoDate;
  const [y, m, d] = isoDate.split('-');
  return `${d}/${m}/${y}`;
}

export function formatShortDayMonth(isoDate: string): string {
  if (!isoDate || !isoDate.includes('-')) return isoDate;
  const [, m, d] = isoDate.split('-');
  return `${d}/${m}`;
}

export function formatMonthLabel(isoDate: string): string {
  if (!isoDate || !isoDate.includes('-')) return '';
  const [y, m] = isoDate.split('-').map(Number);
  const date = new Date(y, m - 1, 1);
  return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

export function formatNumber(amount: number): string {
  return Math.round(amount).toLocaleString('en-US');
}

export function formatRs(amount: number): string {
  const sign = amount < 0 ? '-' : '';
  return `${sign}Rs ${Math.abs(Math.round(amount)).toLocaleString('en-US')}`;
}

export function computePartySummary(
  party: Party,
  transactions: Transaction[]
): PartySummary {
  const partyTxs = transactions.filter((t) => t.partyId === party.id);
  let totalCashIn = 0;
  let totalCashOut = 0;
  let totalBills = 0;

  for (const tx of partyTxs) {
    if (tx.kind === 'cash_in') totalCashIn += tx.amount;
    else if (tx.kind === 'cash_out') totalCashOut += tx.amount;
    else if (tx.kind === 'bill') totalBills += tx.amount;
  }

  const balance =
    party.type === 'Client'
      ? totalCashOut - totalCashIn
      : totalBills - (totalCashOut - totalCashIn);

  return {
    ...party,
    totalCashIn,
    totalCashOut,
    totalBills,
    balance,
  };
}

export function computePartyLedger(
  party: Party,
  transactions: Transaction[]
): LedgerEntryWithBalance[] {
  const partyTxs = transactions
    .filter((t) => t.partyId === party.id)
    .slice()
    .sort((a, b) => {
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      return a.createdAt - b.createdAt;
    });

  let running = 0;
  const chronological: LedgerEntryWithBalance[] = partyTxs.map((tx) => {
    if (party.type === 'Client') {
      if (tx.kind === 'cash_out') running += tx.amount;
      else if (tx.kind === 'cash_in') running -= tx.amount;
    } else {
      if (tx.kind === 'bill') running += tx.amount;
      else if (tx.kind === 'cash_out') running -= tx.amount;
      else if (tx.kind === 'cash_in') running += tx.amount;
    }
    return {
      ...tx,
      runningBalance: running,
    };
  });

  return chronological.reverse();
}

export function formatTransactionDetails(tx: Transaction, includePartyName?: string): string {
  const parts: string[] = [];
  if (includePartyName) {
    parts.push(includePartyName);
    parts.push(tx.mode);
  } else {
    parts.push(tx.category);
    parts.push(tx.mode);
  }
  if (tx.reference.trim()) {
    parts.push(tx.reference.trim());
  }
  if (tx.details.trim()) {
    parts.push(tx.details.trim());
  }
  return parts.join(' · ');
}

export function getLast7DaysDates(anchorIso: string): string[] {
  const [y, m, d] = anchorIso.split('-').map(Number);
  const base = new Date(y, m - 1, d);
  const result: string[] = [];
  for (let i = 6; i >= 0; i--) {
    const dt = new Date(base);
    dt.setDate(base.getDate() - i);
    const yy = dt.getFullYear();
    const mm = String(dt.getMonth() + 1).padStart(2, '0');
    const dd = String(dt.getDate()).padStart(2, '0');
    result.push(`${yy}-${mm}-${dd}`);
  }
  return result;
}

export function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]): void {
  const escapeCell = (val: string | number): string => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csvContent = [
    headers.map(escapeCell).join(','),
    ...rows.map((r) => r.map(escapeCell).join(',')),
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

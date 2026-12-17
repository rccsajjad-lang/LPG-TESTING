import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { INITIAL_PARTIES, INITIAL_TRANSACTIONS } from '../data/seedData';
import { Party, PartySummary, PartyType, PaymentMode, Transaction, TransactionKind } from '../types/ledger';
import { computePartySummary } from '../utils/ledgerCalculations';

const PARTIES_STORAGE_KEY = 'dcf-parties-v1';
const TRANSACTIONS_STORAGE_KEY = 'dcf-transactions-v1';
const THEME_STORAGE_KEY = 'dcf-theme';

interface AddPartyInput {
  type: PartyType;
  name: string;
  phone: string;
  note: string;
}

interface AddTransactionInput {
  partyId: string;
  date: string;
  category: string;
  mode: PaymentMode;
  reference: string;
  details: string;
  kind: TransactionKind;
  amount: number;
}

interface LedgerContextValue {
  parties: Party[];
  partySummaries: PartySummary[];
  transactions: Transaction[];
  isDark: boolean;
  toggleTheme: () => void;
  addParty: (input: AddPartyInput) => { ok: true; party: Party } | { ok: false; error: string };
  deleteParty: (partyId: string) => void;
  addTransaction: (input: AddTransactionInput) => Transaction;
  deleteTransaction: (txId: string) => void;
  resetDemoData: () => void;
}

const LedgerContext = createContext<LedgerContextValue | null>(null);

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed as T;
  } catch {
    return fallback;
  }
}

export function LedgerProvider({ children }: { children: React.ReactNode }) {
  const [parties, setParties] = useState<Party[]>(() =>
    loadFromStorage<Party[]>(PARTIES_STORAGE_KEY, INITIAL_PARTIES)
  );

  const [transactions, setTransactions] = useState<Transaction[]>(() =>
    loadFromStorage<Transaction[]>(TRANSACTIONS_STORAGE_KEY, INITIAL_TRANSACTIONS)
  );

  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
    } catch {
      // ignore storage quota errors
    }
  }, [isDark]);

  useEffect(() => {
    try {
      localStorage.setItem(PARTIES_STORAGE_KEY, JSON.stringify(parties));
    } catch {
      // ignore storage quota errors
    }
  }, [parties]);

  useEffect(() => {
    try {
      localStorage.setItem(TRANSACTIONS_STORAGE_KEY, JSON.stringify(transactions));
    } catch {
      // ignore storage quota errors
    }
  }, [transactions]);

  const partySummaries = useMemo(
    () => parties.map((party) => computePartySummary(party, transactions)),
    [parties, transactions]
  );

  const toggleTheme = () => setIsDark((prev) => !prev);

  const addParty = (
    input: AddPartyInput
  ): { ok: true; party: Party } | { ok: false; error: string } => {
    const trimmedName = input.name.trim();
    if (!trimmedName) {
      return { ok: false, error: 'Please enter a party name.' };
    }
    const duplicate = parties.some(
      (p) => p.name.trim().toLowerCase() === trimmedName.toLowerCase()
    );
    if (duplicate) {
      return {
        ok: false,
        error: 'This name already exists. Please use a different name.',
      };
    }
    const slug = trimmedName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const id = `${slug || 'party'}-${Date.now().toString(36)}`;
    const newParty: Party = {
      id,
      name: trimmedName,
      type: input.type,
      phone: input.phone.trim(),
      note: input.note.trim(),
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setParties((prev) => [newParty, ...prev]);
    return { ok: true, party: newParty };
  };

  const deleteParty = (partyId: string) => {
    setParties((prev) => prev.filter((p) => p.id !== partyId));
    setTransactions((prev) => prev.filter((t) => t.partyId !== partyId));
  };

  const addTransaction = (input: AddTransactionInput): Transaction => {
    const newTx: Transaction = {
      id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      partyId: input.partyId,
      date: input.date,
      category: input.category,
      mode: input.mode,
      reference: input.reference.trim(),
      details: input.details.trim(),
      kind: input.kind,
      amount: Math.round(input.amount),
      createdAt: Date.now(),
    };
    setTransactions((prev) => [newTx, ...prev]);
    return newTx;
  };

  const deleteTransaction = (txId: string) => {
    setTransactions((prev) => prev.filter((t) => t.id !== txId));
  };

  const resetDemoData = () => {
    setParties(INITIAL_PARTIES);
    setTransactions(INITIAL_TRANSACTIONS);
  };

  return (
    <LedgerContext.Provider
      value={{
        parties,
        partySummaries,
        transactions,
        isDark,
        toggleTheme,
        addParty,
        deleteParty,
        addTransaction,
        deleteTransaction,
        resetDemoData,
      }}
    >
      {children}
    </LedgerContext.Provider>
  );
}

export function useLedger(): LedgerContextValue {
  const ctx = useContext(LedgerContext);
  if (!ctx) {
    throw new Error('useLedger must be used inside LedgerProvider');
  }
  return ctx;
}

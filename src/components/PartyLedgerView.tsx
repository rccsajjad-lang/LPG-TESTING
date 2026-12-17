import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Download, Trash2 } from 'lucide-react';
import { useLedger } from '../context/LedgerContext';
import { PaymentMode, TransactionKind } from '../types/ledger';
import {
  CLIENT_CATEGORIES,
  computePartyLedger,
  downloadCsv,
  formatDisplayDate,
  formatNumber,
  formatRs,
  formatTransactionDetails,
  getTodayIso,
  PAYMENT_MODES,
  VENDOR_CATEGORIES,
} from '../utils/ledgerCalculations';

interface PartyLedgerViewProps {
  partyId: string;
  onBack: () => void;
  onSelectParty: (partyId: string) => void;
}

export function PartyLedgerView({
  partyId,
  onBack,
  onSelectParty,
}: PartyLedgerViewProps) {
  const { partySummaries, transactions, addTransaction, deleteTransaction } =
    useLedger();

  const activeParty = useMemo(
    () =>
      partySummaries.find((p) => p.id === partyId) ?? partySummaries[0] ?? null,
    [partySummaries, partyId]
  );

  const isVendor = activeParty?.type === 'Vendor';
  const categories = isVendor ? VENDOR_CATEGORIES : CLIENT_CATEGORIES;

  const [txDate, setTxDate] = useState(getTodayIso());
  const [txCategory, setTxCategory] = useState(categories[0]);
  const [txMode, setTxMode] = useState<PaymentMode>('Cash');
  const [txRef, setTxRef] = useState('');
  const [txDetails, setTxDetails] = useState('');
  const [txAmount, setTxAmount] = useState('');
  const [txError, setTxError] = useState<string | null>(null);

  useEffect(() => {
    setTxCategory(isVendor ? VENDOR_CATEGORIES[0] : CLIENT_CATEGORIES[0]);
    setTxError(null);
  }, [activeParty?.id, isVendor]);

  const ledgerRows = useMemo(() => {
    if (!activeParty) return [];
    return computePartyLedger(activeParty, transactions);
  }, [activeParty, transactions]);

  if (!activeParty) {
    return (
      <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-xl text-center flex flex-col items-center gap-gutter-md">
        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          No parties available. Add a client or vendor first.
        </p>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-gutter-xs min-h-[40px] px-gutter-md py-gutter-sm rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary font-label text-label-lg cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Clients / Vendors</span>
        </button>
      </div>
    );
  }

  const firstClient = partySummaries.find((p) => p.type === 'Client');
  const firstVendor = partySummaries.find((p) => p.type === 'Vendor');

  const handleRecordTx = (kind: TransactionKind) => {
    const parsed = Number(txAmount);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setTxError('Please enter an amount greater than 0.');
      return;
    }
    if (!txDate) {
      setTxError('Please choose a valid date.');
      return;
    }
    setTxError(null);
    addTransaction({
      partyId: activeParty.id,
      date: txDate,
      category: txCategory,
      mode: txMode,
      reference: txRef,
      details: txDetails,
      kind,
      amount: parsed,
    });
    setTxRef('');
    setTxDetails('');
    setTxAmount('');
  };

  const handleDownloadStatementCsv = () => {
    const safeName = activeParty.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const headers = isVendor
      ? ['Date', 'Details', 'Cash In (Rs)', 'Cash Out (Rs)', 'Bill (Rs)', 'Balance (Rs)']
      : ['Date', 'Details', 'Cash In (Rs)', 'Cash Out (Rs)', 'Balance (Rs)'];

    const rows = ledgerRows.map((row) => {
      const base = [
        formatDisplayDate(row.date),
        formatTransactionDetails(row),
        row.kind === 'cash_in' ? row.amount : 0,
        row.kind === 'cash_out' ? row.amount : 0,
      ];
      if (isVendor) {
        base.push(row.kind === 'bill' ? row.amount : 0);
      }
      base.push(row.runningBalance);
      return base;
    });

    downloadCsv(`${safeName || 'party'}-statement.csv`, headers, rows);
  };

  // Header stat configuration matching Party_Ledger.html
  const stat1 = isVendor
    ? {
        label: 'Bill (purchase)',
        value: formatRs(activeParty.totalBills),
        color: 'text-light-primary dark:text-dark-primary',
      }
    : {
        label: 'Cash Out',
        value: formatRs(activeParty.totalCashOut),
        color: 'text-light-cash-out dark:text-dark-cash-out',
      };

  const stat2 = isVendor
    ? {
        label: 'Payment (net)',
        value: formatRs(activeParty.totalCashOut - activeParty.totalCashIn),
        color: 'text-light-cash-in dark:text-dark-cash-in',
      }
    : {
        label: 'Cash In',
        value: formatRs(activeParty.totalCashIn),
        color: 'text-light-cash-in dark:text-dark-cash-in',
      };

  const stat3 = (() => {
    if (activeParty.balance > 0) {
      return {
        label: isVendor ? 'Payable Balance' : 'Receivable Balance',
        value: formatRs(activeParty.balance),
        color: 'text-light-cash-out dark:text-dark-cash-out',
      };
    }
    if (activeParty.balance < 0) {
      return {
        label: 'Advance Balance',
        value: formatRs(Math.abs(activeParty.balance)),
        color: 'text-light-cash-in dark:text-dark-cash-in',
      };
    }
    return {
      label: isVendor ? 'Payable Balance' : 'Receivable Balance',
      value: 'Rs 0',
      color: 'text-light-on-surface-variant dark:text-dark-on-surface-variant',
    };
  })();

  return (
    <>
      {/* Back Button + Client/Vendor Quick View Row */}
      <div className="flex flex-wrap items-center justify-between gap-gutter-md">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-gutter-xs min-h-[40px] px-gutter-md py-gutter-sm rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-lg hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low transition-colors duration-120 cursor-pointer whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back</span>
        </button>

        <div className="flex items-center gap-gutter-sm flex-wrap">
          <select
            aria-label="Switch party"
            value={activeParty.id}
            onChange={(e) => onSelectParty(e.target.value)}
            className="min-h-[40px] px-gutter-md py-gutter-xs rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-body text-body-sm focus:outline-none focus:border-light-primary dark:focus:border-dark-primary"
          >
            {partySummaries.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.type})
              </option>
            ))}
          </select>

          <div className="inline-flex items-center gap-gutter-xs bg-light-surface-container-low dark:bg-dark-surface-container-low p-gutter-xs rounded-md border border-light-outline-variant dark:border-dark-outline-variant">
            <button
              type="button"
              disabled={!firstClient}
              onClick={() => firstClient && onSelectParty(firstClient.id)}
              className={`px-gutter-md py-gutter-xs rounded-DEFAULT font-label text-label-md whitespace-nowrap shrink-0 transition-colors duration-120 cursor-pointer disabled:opacity-40 ${
                !isVendor
                  ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-primary dark:text-dark-primary shadow-sm'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
              }`}
            >
              Client View
            </button>
            <button
              type="button"
              disabled={!firstVendor}
              onClick={() => firstVendor && onSelectParty(firstVendor.id)}
              className={`px-gutter-md py-gutter-xs rounded-DEFAULT font-label text-label-md whitespace-nowrap shrink-0 transition-colors duration-120 cursor-pointer disabled:opacity-40 ${
                isVendor
                  ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-primary dark:text-dark-primary shadow-sm'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
              }`}
            >
              Vendor View
            </button>
          </div>
        </div>
      </div>

      {/* Party Header Card */}
      <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-lg">
        <header className="flex flex-col gap-gutter-xs">
          <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
            {activeParty.name}
          </h2>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {activeParty.type}
            {activeParty.phone ? ` · ${activeParty.phone}` : ''}
            {activeParty.note ? ` · ${activeParty.note}` : ''}
          </p>
        </header>
        <div className="grid grid-cols-3 gap-gutter-sm pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {stat1.label}
            </span>
            <span className={`font-title text-title-md tabular-nums ${stat1.color}`}>
              {stat1.value}
            </span>
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {stat2.label}
            </span>
            <span className={`font-title text-title-md tabular-nums ${stat2.color}`}>
              {stat2.value}
            </span>
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {stat3.label}
            </span>
            <span className={`font-title text-title-md tabular-nums ${stat3.color}`}>
              {stat3.value}
            </span>
          </div>
        </div>
      </article>

      {/* Card: New Transaction */}
      <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
        <header>
          <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
            New Transaction
          </h3>
        </header>
        <form
          onSubmit={(e) => e.preventDefault()}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-md"
        >
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
              Date
            </span>
            <input
              type="date"
              value={txDate}
              onChange={(e) => setTxDate(e.target.value)}
              className="w-full min-h-[44px] px-gutter-md py-gutter-sm rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-body text-body-md focus:outline-none focus:border-light-primary dark:focus:border-dark-primary focus:ring-1 focus:ring-light-primary dark:focus:ring-dark-primary"
            />
          </label>
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
              Category
            </span>
            <select
              value={txCategory}
              onChange={(e) => setTxCategory(e.target.value)}
              className="w-full min-h-[44px] px-gutter-md py-gutter-sm rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-body text-body-md focus:outline-none focus:border-light-primary dark:focus:border-dark-primary focus:ring-1 focus:ring-light-primary dark:focus:ring-dark-primary"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
              Payment mode
            </span>
            <select
              value={txMode}
              onChange={(e) => setTxMode(e.target.value as PaymentMode)}
              className="w-full min-h-[44px] px-gutter-md py-gutter-sm rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-body text-body-md focus:outline-none focus:border-light-primary dark:focus:border-dark-primary focus:ring-1 focus:ring-light-primary dark:focus:ring-dark-primary"
            >
              {PAYMENT_MODES.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
              Cheque no / IBFT ref
            </span>
            <input
              type="text"
              value={txRef}
              onChange={(e) => setTxRef(e.target.value)}
              placeholder="Optional reference"
              className="w-full min-h-[44px] px-gutter-md py-gutter-sm rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-body text-body-md placeholder:text-light-outline dark:placeholder:text-dark-outline focus:outline-none focus:border-light-primary dark:focus:border-dark-primary focus:ring-1 focus:ring-light-primary dark:focus:ring-dark-primary"
            />
          </label>
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
              Details
            </span>
            <input
              type="text"
              value={txDetails}
              onChange={(e) => setTxDetails(e.target.value)}
              placeholder={
                isVendor ? 'e.g. Bulk bowser 10 MT' : 'e.g. 45.4kg × 6 cylinders'
              }
              className="w-full min-h-[44px] px-gutter-md py-gutter-sm rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-body text-body-md placeholder:text-light-outline dark:placeholder:text-dark-outline focus:outline-none focus:border-light-primary dark:focus:border-dark-primary focus:ring-1 focus:ring-light-primary dark:focus:ring-dark-primary"
            />
          </label>
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
              Amount (Rs)
            </span>
            <input
              type="number"
              inputMode="numeric"
              min={1}
              value={txAmount}
              onChange={(e) => {
                setTxAmount(e.target.value);
                if (txError) setTxError(null);
              }}
              placeholder="0"
              className="w-full min-h-[44px] px-gutter-md py-gutter-sm rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-body text-body-md tabular-nums placeholder:text-light-outline dark:placeholder:text-dark-outline focus:outline-none focus:border-light-primary dark:focus:border-dark-primary focus:ring-1 focus:ring-light-primary dark:focus:ring-dark-primary"
            />
          </label>

          {txError && (
            <p
              role="alert"
              className="sm:col-span-2 lg:col-span-3 font-body text-body-sm font-medium text-light-cash-out dark:text-dark-cash-out"
            >
              {txError}
            </p>
          )}

          {/* Action Buttons */}
          {!isVendor ? (
            <div className="sm:col-span-2 lg:col-span-3 grid grid-cols-1 sm:grid-cols-2 gap-gutter-md pt-gutter-xs">
              <button
                type="button"
                onClick={() => handleRecordTx('cash_in')}
                className="w-full inline-flex items-center justify-center min-h-[48px] px-gutter-lg py-gutter-md rounded-md bg-light-cash-in text-light-on-cash-in dark:bg-dark-cash-in dark:text-dark-on-cash-in font-label text-label-lg hover:opacity-95 transition-opacity duration-120 cursor-pointer whitespace-nowrap"
              >
                <span>+ Cash In (received from client)</span>
              </button>
              <button
                type="button"
                onClick={() => handleRecordTx('cash_out')}
                className="w-full inline-flex items-center justify-center min-h-[48px] px-gutter-lg py-gutter-md rounded-md bg-light-cash-out text-light-on-cash-out dark:bg-dark-cash-out dark:text-dark-on-cash-out font-label text-label-lg hover:opacity-95 transition-opacity duration-120 cursor-pointer whitespace-nowrap"
              >
                <span>– Cash Out (given to client)</span>
              </button>
            </div>
          ) : (
            <div className="sm:col-span-2 lg:col-span-3 grid grid-cols-1 sm:grid-cols-3 gap-gutter-md pt-gutter-xs">
              <button
                type="button"
                onClick={() => handleRecordTx('cash_in')}
                className="w-full inline-flex items-center justify-center min-h-[48px] px-gutter-md py-gutter-md rounded-md bg-light-cash-in text-light-on-cash-in dark:bg-dark-cash-in dark:text-dark-on-cash-in font-label text-label-lg hover:opacity-95 transition-opacity duration-120 cursor-pointer whitespace-nowrap"
              >
                <span>+ Cash In (received back from vendor)</span>
              </button>
              <button
                type="button"
                onClick={() => handleRecordTx('cash_out')}
                className="w-full inline-flex items-center justify-center min-h-[48px] px-gutter-md py-gutter-md rounded-md bg-light-cash-out text-light-on-cash-out dark:bg-dark-cash-out dark:text-dark-on-cash-out font-label text-label-lg hover:opacity-95 transition-opacity duration-120 cursor-pointer whitespace-nowrap"
              >
                <span>– Cash Out (paid to vendor)</span>
              </button>
              <button
                type="button"
                onClick={() => handleRecordTx('bill')}
                className="w-full inline-flex items-center justify-center min-h-[48px] px-gutter-md py-gutter-md rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-95 transition-opacity duration-120 cursor-pointer whitespace-nowrap"
              >
                <span>Bill (credit purchase)</span>
              </button>
            </div>
          )}
        </form>
      </article>

      {/* Card: Statement CSV + Ledger Table */}
      <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-md shadow-sm overflow-hidden flex flex-col">
        <header className="px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-md border-b border-light-outline-variant dark:border-dark-outline-variant">
          <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
            Ledger
          </h3>
          <button
            type="button"
            onClick={handleDownloadStatementCsv}
            className="inline-flex items-center gap-gutter-sm min-h-[40px] px-gutter-md py-gutter-sm rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-lg hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-colors duration-120 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download
              className="w-4 h-4 text-light-primary dark:text-dark-primary shrink-0"
              aria-hidden="true"
            />
            <span>Statement CSV</span>
          </button>
        </header>

        <div className="w-full overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-light-surface-container-low dark:bg-dark-surface-container-low border-b border-light-outline-variant dark:border-dark-outline-variant">
              <tr>
                <th scope="col" className="px-gutter-lg py-gutter-md whitespace-nowrap">
                  <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Date
                  </span>
                </th>
                <th scope="col" className="px-gutter-lg py-gutter-md">
                  <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Details
                  </span>
                </th>
                <th scope="col" className="px-gutter-lg py-gutter-md text-right whitespace-nowrap">
                  <span className="font-label text-label-md text-light-cash-in dark:text-dark-cash-in">
                    Cash In
                  </span>
                </th>
                <th scope="col" className="px-gutter-lg py-gutter-md text-right whitespace-nowrap">
                  <span className="font-label text-label-md text-light-cash-out dark:text-dark-cash-out">
                    Cash Out
                  </span>
                </th>
                {isVendor && (
                  <th scope="col" className="px-gutter-lg py-gutter-md text-right whitespace-nowrap">
                    <span className="font-label text-label-md text-light-primary dark:text-dark-primary">
                      Bill
                    </span>
                  </th>
                )}
                <th scope="col" className="px-gutter-lg py-gutter-md text-right whitespace-nowrap">
                  <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Balance
                  </span>
                </th>
                <th scope="col" className="px-gutter-md py-gutter-md text-right whitespace-nowrap">
                  <span className="sr-only">Delete</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
              {ledgerRows.map((row) => {
                const balanceColor =
                  row.runningBalance > 0
                    ? 'text-light-cash-out dark:text-dark-cash-out'
                    : row.runningBalance < 0
                    ? 'text-light-cash-in dark:text-dark-cash-in'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant';

                return (
                  <tr key={row.id}>
                    <td className="px-gutter-lg py-gutter-md whitespace-nowrap">
                      <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                        {formatDisplayDate(row.date)}
                      </span>
                    </td>
                    <td className="px-gutter-lg py-gutter-md">
                      <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                        {formatTransactionDetails(row)}
                      </span>
                    </td>
                    <td className="px-gutter-lg py-gutter-md text-right whitespace-nowrap">
                      {row.kind === 'cash_in' ? (
                        <span className="font-body text-body-md text-light-cash-in dark:text-dark-cash-in font-semibold tabular-nums">
                          {formatNumber(row.amount)}
                        </span>
                      ) : (
                        <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          —
                        </span>
                      )}
                    </td>
                    <td className="px-gutter-lg py-gutter-md text-right whitespace-nowrap">
                      {row.kind === 'cash_out' ? (
                        <span className="font-body text-body-md text-light-cash-out dark:text-dark-cash-out font-semibold tabular-nums">
                          {formatNumber(row.amount)}
                        </span>
                      ) : (
                        <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          —
                        </span>
                      )}
                    </td>
                    {isVendor && (
                      <td className="px-gutter-lg py-gutter-md text-right whitespace-nowrap">
                        {row.kind === 'bill' ? (
                          <span className="font-body text-body-md text-light-primary dark:text-dark-primary font-semibold tabular-nums">
                            {formatNumber(row.amount)}
                          </span>
                        ) : (
                          <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            —
                          </span>
                        )}
                      </td>
                    )}
                    <td className="px-gutter-lg py-gutter-md text-right whitespace-nowrap">
                      <span
                        className={`font-body text-body-md font-semibold tabular-nums ${balanceColor}`}
                      >
                        {row.runningBalance < 0
                          ? `${formatNumber(Math.abs(row.runningBalance))} cr`
                          : formatNumber(row.runningBalance)}
                      </span>
                    </td>
                    <td className="px-gutter-md py-gutter-md text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => deleteTransaction(row.id)}
                        aria-label="Delete entry"
                        className="inline-flex items-center justify-center w-9 h-9 rounded-DEFAULT text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container hover:text-light-cash-out dark:hover:text-dark-cash-out transition-colors duration-120 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {ledgerRows.length === 0 && (
          <div className="px-gutter-lg py-gutter-xl text-center">
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              No entries yet.
            </p>
          </div>
        )}
      </article>
    </>
  );
}

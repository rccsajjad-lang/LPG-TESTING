import React, { useEffect, useMemo, useState } from 'react';
import { CalendarRange, Download } from 'lucide-react';
import { useLedger } from '../context/LedgerContext';
import { PaymentMode } from '../types/ledger';
import {
  downloadCsv,
  formatDisplayDate,
  formatNumber,
  formatRs,
  formatTransactionDetails,
  getTodayIso,
} from '../utils/ledgerCalculations';

interface DayBookViewProps {
  initialDate?: string;
  onOpenPartyLedger: (partyId: string) => void;
}

export function DayBookView({ initialDate, onOpenPartyLedger }: DayBookViewProps) {
  const { parties, transactions } = useLedger();

  const [dateFilter, setDateFilter] = useState<string>(
    initialDate !== undefined ? initialDate : getTodayIso()
  );
  const [modeFilter, setModeFilter] = useState<'All' | PaymentMode>('All');

  useEffect(() => {
    if (initialDate !== undefined) {
      setDateFilter(initialDate);
    }
  }, [initialDate]);

  const partyNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of parties) map.set(p.id, p.name);
    return map;
  }, [parties]);

  const filteredEntries = useMemo(() => {
    return transactions
      .filter((tx) => {
        if (tx.kind === 'bill') return false;
        const matchDate = !dateFilter || tx.date === dateFilter;
        const matchMode = modeFilter === 'All' || tx.mode === modeFilter;
        return matchDate && matchMode;
      })
      .sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        return b.createdAt - a.createdAt;
      });
  }, [transactions, dateFilter, modeFilter]);

  const totals = useMemo(() => {
    let cashIn = 0;
    let cashOut = 0;
    for (const tx of filteredEntries) {
      if (tx.kind === 'cash_in') cashIn += tx.amount;
      else if (tx.kind === 'cash_out') cashOut += tx.amount;
    }
    return { cashIn, cashOut, net: cashIn - cashOut };
  }, [filteredEntries]);

  const handleDownloadCsv = () => {
    const filename = `day-book-${dateFilter || 'all-dates'}.csv`;
    const headers = ['Date', 'Party / Details', 'Mode', 'Cash In (Rs)', 'Cash Out (Rs)'];
    const rows = filteredEntries.map((tx) => {
      const partyName = partyNameMap.get(tx.partyId) ?? 'Unknown Party';
      return [
        formatDisplayDate(tx.date),
        formatTransactionDetails(tx, partyName),
        tx.mode,
        tx.kind === 'cash_in' ? tx.amount : 0,
        tx.kind === 'cash_out' ? tx.amount : 0,
      ];
    });
    downloadCsv(filename, headers, rows);
  };

  return (
    <>
      {/* Filter Card */}
      <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md items-end">
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
              Date
            </span>
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="w-full min-h-[44px] px-gutter-md py-gutter-sm rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-body text-body-md focus:outline-none focus:border-light-primary dark:focus:border-dark-primary focus:ring-1 focus:ring-light-primary dark:focus:ring-dark-primary"
            />
          </label>
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
              Payment mode
            </span>
            <select
              value={modeFilter}
              onChange={(e) => setModeFilter(e.target.value as 'All' | PaymentMode)}
              className="w-full min-h-[44px] px-gutter-md py-gutter-sm rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-body text-body-md focus:outline-none focus:border-light-primary dark:focus:border-dark-primary focus:ring-1 focus:ring-light-primary dark:focus:ring-dark-primary"
            >
              <option value="All">All</option>
              <option value="Cash">Cash</option>
              <option value="Cheque">Cheque</option>
              <option value="IBFT">IBFT</option>
            </select>
          </label>
          <button
            type="button"
            onClick={() => setDateFilter('')}
            className={`w-full inline-flex items-center justify-center gap-gutter-sm min-h-[44px] px-gutter-md py-gutter-sm rounded-md border font-label text-label-lg transition-colors duration-120 cursor-pointer whitespace-nowrap shrink-0 ${
              dateFilter === ''
                ? 'bg-light-primary-container dark:bg-dark-primary-container border-light-primary dark:border-dark-primary text-light-on-primary-container dark:text-dark-on-primary-container'
                : 'bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container'
            }`}
          >
            <CalendarRange
              className="w-4 h-4 text-light-primary dark:text-dark-primary shrink-0"
              aria-hidden="true"
            />
            <span>All dates</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadCsv}
            className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[44px] px-gutter-md py-gutter-sm rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-95 transition-opacity duration-120 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>CSV</span>
          </button>
        </div>
      </article>

      {/* Summary Strip */}
      <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm grid grid-cols-3 gap-gutter-sm">
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Cash In
          </span>
          <span className="font-title text-title-md text-light-cash-in dark:text-dark-cash-in tabular-nums">
            {formatRs(totals.cashIn)}
          </span>
        </div>
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Cash Out
          </span>
          <span className="font-title text-title-md text-light-cash-out dark:text-dark-cash-out tabular-nums">
            {formatRs(totals.cashOut)}
          </span>
        </div>
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Net
          </span>
          <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
            {formatRs(totals.net)}
          </span>
        </div>
      </section>

      {/* Day Book Table */}
      <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-md shadow-sm overflow-hidden flex flex-col">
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
                    Party / details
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
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
              {filteredEntries.map((tx) => {
                const partyName = partyNameMap.get(tx.partyId) ?? 'Unknown Party';
                return (
                  <tr
                    key={tx.id}
                    onClick={() => onOpenPartyLedger(tx.partyId)}
                    className="hover:bg-light-surface-container-low/60 dark:hover:bg-dark-surface-container-low/60 transition-colors duration-120 cursor-pointer"
                  >
                    <td className="px-gutter-lg py-gutter-md whitespace-nowrap">
                      <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                        {formatDisplayDate(tx.date)}
                      </span>
                    </td>
                    <td className="px-gutter-lg py-gutter-md">
                      <span className="font-body text-body-md font-medium text-light-on-surface dark:text-dark-on-surface">
                        {formatTransactionDetails(tx, partyName)}
                      </span>
                    </td>
                    <td className="px-gutter-lg py-gutter-md text-right whitespace-nowrap">
                      {tx.kind === 'cash_in' ? (
                        <span className="font-body text-body-md text-light-cash-in dark:text-dark-cash-in font-semibold tabular-nums">
                          {formatNumber(tx.amount)}
                        </span>
                      ) : (
                        <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          —
                        </span>
                      )}
                    </td>
                    <td className="px-gutter-lg py-gutter-md text-right whitespace-nowrap">
                      {tx.kind === 'cash_out' ? (
                        <span className="font-body text-body-md text-light-cash-out dark:text-dark-cash-out font-semibold tabular-nums">
                          {formatNumber(tx.amount)}
                        </span>
                      ) : (
                        <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          —
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {filteredEntries.length === 0 && (
          <div className="px-gutter-lg py-gutter-xl text-center">
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              No entries.
            </p>
          </div>
        )}
      </article>
    </>
  );
}

import React, { useMemo } from 'react';
import { useLedger } from '../context/LedgerContext';
import { PartyType, PaymentMode } from '../types/ledger';
import {
  formatDisplayDate,
  formatMonthLabel,
  formatNumber,
  formatRs,
  formatShortDayMonth,
  formatTransactionDetails,
  getLast7DaysDates,
  getTodayIso,
  PAYMENT_MODES,
} from '../utils/ledgerCalculations';

interface DashboardViewProps {
  onOpenPartyLedger: (partyId: string) => void;
  onOpenParties: (filterType?: PartyType) => void;
  onOpenDayBook: (dateFilter?: string) => void;
}

export function DashboardView({
  onOpenPartyLedger,
  onOpenParties,
  onOpenDayBook,
}: DashboardViewProps) {
  const { parties, partySummaries, transactions } = useLedger();

  const todayIso = getTodayIso();
  const currentMonthPrefix = todayIso.slice(0, 7); // YYYY-MM

  const partyNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of parties) map.set(p.id, p.name);
    return map;
  }, [parties]);

  const cashTransactions = useMemo(
    () => transactions.filter((t) => t.kind !== 'bill'),
    [transactions]
  );

  // Today (cash)
  const todayStats = useMemo(() => {
    let cashIn = 0;
    let cashOut = 0;
    for (const tx of cashTransactions) {
      if (tx.date === todayIso) {
        if (tx.kind === 'cash_in') cashIn += tx.amount;
        else if (tx.kind === 'cash_out') cashOut += tx.amount;
      }
    }
    return { cashIn, cashOut, net: cashIn - cashOut };
  }, [cashTransactions, todayIso]);

  // This month (cash) & By payment mode
  const { monthStats, modeBreakdown } = useMemo(() => {
    let cashIn = 0;
    let cashOut = 0;
    const modes: Record<PaymentMode, { cashIn: number; cashOut: number }> = {
      Cash: { cashIn: 0, cashOut: 0 },
      Cheque: { cashIn: 0, cashOut: 0 },
      IBFT: { cashIn: 0, cashOut: 0 },
    };

    for (const tx of cashTransactions) {
      if (tx.date.startsWith(currentMonthPrefix)) {
        if (tx.kind === 'cash_in') {
          cashIn += tx.amount;
          modes[tx.mode].cashIn += tx.amount;
        } else if (tx.kind === 'cash_out') {
          cashOut += tx.amount;
          modes[tx.mode].cashOut += tx.amount;
        }
      }
    }

    return {
      monthStats: { cashIn, cashOut, net: cashIn - cashOut },
      modeBreakdown: modes,
    };
  }, [cashTransactions, currentMonthPrefix]);

  // Summary KPIs
  const summaryKpis = useMemo(() => {
    let receivableFromClients = 0;
    let clientAdvances = 0;
    let payableToVendors = 0;

    for (const p of partySummaries) {
      if (p.type === 'Client') {
        if (p.balance > 0) receivableFromClients += p.balance;
        else if (p.balance < 0) clientAdvances += Math.abs(p.balance);
      } else {
        if (p.balance > 0) payableToVendors += p.balance;
      }
    }

    return { receivableFromClients, payableToVendors, clientAdvances };
  }, [partySummaries]);

  // Last 7 days chart
  const last7Days = useMemo(() => {
    const dates = getLast7DaysDates(todayIso);
    const items = dates.map((date) => {
      let cashIn = 0;
      let cashOut = 0;
      for (const tx of cashTransactions) {
        if (tx.date === date) {
          if (tx.kind === 'cash_in') cashIn += tx.amount;
          else if (tx.kind === 'cash_out') cashOut += tx.amount;
        }
      }
      return { date, label: formatShortDayMonth(date), cashIn, cashOut };
    });

    const maxVal = Math.max(
      1,
      ...items.flatMap((d) => [d.cashIn, d.cashOut])
    );

    return items.map((item) => ({
      ...item,
      inPct: item.cashIn > 0 ? Math.max(6, Math.round((item.cashIn / maxVal) * 94)) : 0,
      outPct: item.cashOut > 0 ? Math.max(6, Math.round((item.cashOut / maxVal) * 94)) : 0,
    }));
  }, [cashTransactions, todayIso]);

  // Top 5 Clients (Receivable) & Top 5 Vendors (Payable)
  const top5Clients = useMemo(
    () =>
      partySummaries
        .filter((p) => p.type === 'Client' && p.balance > 0)
        .sort((a, b) => b.balance - a.balance)
        .slice(0, 5),
    [partySummaries]
  );

  const top5Vendors = useMemo(
    () =>
      partySummaries
        .filter((p) => p.type === 'Vendor' && p.balance > 0)
        .sort((a, b) => b.balance - a.balance)
        .slice(0, 5),
    [partySummaries]
  );

  // Recent cash entries (last 8)
  const recentCashEntries = useMemo(
    () =>
      cashTransactions
        .slice()
        .sort((a, b) => {
          if (a.date !== b.date) return b.date.localeCompare(a.date);
          return b.createdAt - a.createdAt;
        })
        .slice(0, 8),
    [cashTransactions]
  );

  return (
    <>
      {/* Top KPI Row: Today, This Month, Summary */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
        {/* Card: Today (cash) */}
        <article className="h-full bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-md">
          <header className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              Today (cash)
            </h2>
            <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              {formatDisplayDate(todayIso)}
            </span>
          </header>
          <div className="grid grid-cols-3 gap-gutter-sm">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Cash In
              </span>
              <span className="font-title text-title-md text-light-cash-in dark:text-dark-cash-in tabular-nums">
                {formatRs(todayStats.cashIn)}
              </span>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Cash Out
              </span>
              <span className="font-title text-title-md text-light-cash-out dark:text-dark-cash-out tabular-nums">
                {formatRs(todayStats.cashOut)}
              </span>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Net
              </span>
              <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                {formatRs(todayStats.net)}
              </span>
            </div>
          </div>
        </article>

        {/* Card: This month (cash) */}
        <article className="h-full bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-md">
          <header className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              This month (cash)
            </h2>
            <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {formatMonthLabel(todayIso)}
            </span>
          </header>
          <div className="grid grid-cols-3 gap-gutter-sm">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Cash In
              </span>
              <span className="font-title text-title-md text-light-cash-in dark:text-dark-cash-in tabular-nums">
                {formatRs(monthStats.cashIn)}
              </span>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Cash Out
              </span>
              <span className="font-title text-title-md text-light-cash-out dark:text-dark-cash-out tabular-nums">
                {formatRs(monthStats.cashOut)}
              </span>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Net
              </span>
              <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                {formatRs(monthStats.net)}
              </span>
            </div>
          </div>
        </article>

        {/* Card: Summary */}
        <article className="h-full bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-md">
          <header>
            <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              Summary
            </h2>
          </header>
          <div className="flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Receivable from Clients
              </span>
              <span className="font-label text-label-lg text-light-cash-out dark:text-dark-cash-out tabular-nums">
                {formatRs(summaryKpis.receivableFromClients)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Payable to Vendors
              </span>
              <span className="font-label text-label-lg text-light-cash-out dark:text-dark-cash-out tabular-nums">
                {formatRs(summaryKpis.payableToVendors)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Client Advances
              </span>
              <span className="font-label text-label-lg text-light-cash-in dark:text-dark-cash-in tabular-nums">
                {formatRs(summaryKpis.clientAdvances)}
              </span>
            </div>
          </div>
        </article>
      </section>

      {/* Middle Row: Payment Mode Table + Last 7 Days Chart */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
        {/* Card: This month by payment mode */}
        <article className="lg:col-span-5 h-full bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <header>
            <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              This month by payment mode
            </h2>
          </header>
          <div className="w-full overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="border-b border-light-outline-variant dark:border-dark-outline-variant">
                <tr>
                  <th scope="col" className="py-gutter-sm pr-gutter-md">
                    <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Mode
                    </span>
                  </th>
                  <th scope="col" className="py-gutter-sm px-gutter-sm text-right">
                    <span className="font-label text-label-md text-light-cash-in dark:text-dark-cash-in">
                      Cash In
                    </span>
                  </th>
                  <th scope="col" className="py-gutter-sm pl-gutter-sm text-right">
                    <span className="font-label text-label-md text-light-cash-out dark:text-dark-cash-out">
                      Cash Out
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                {PAYMENT_MODES.map((mode) => (
                  <tr key={mode}>
                    <td className="py-gutter-md pr-gutter-md">
                      <span className="font-body text-body-md font-medium text-light-on-surface dark:text-dark-on-surface">
                        {mode}
                      </span>
                    </td>
                    <td className="py-gutter-md px-gutter-sm text-right">
                      <span className="font-body text-body-md text-light-cash-in dark:text-dark-cash-in font-semibold tabular-nums">
                        {formatNumber(modeBreakdown[mode].cashIn)}
                      </span>
                    </td>
                    <td className="py-gutter-md pl-gutter-sm text-right">
                      <span className="font-body text-body-md text-light-cash-out dark:text-dark-cash-out font-semibold tabular-nums">
                        {formatNumber(modeBreakdown[mode].cashOut)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>

        {/* Card: Last 7 days */}
        <article className="lg:col-span-7 h-full bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-md">
          <header className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              Last 7 days
            </h2>
            <div className="flex items-center gap-gutter-lg">
              <div className="flex items-center gap-gutter-xs">
                <span className="w-3 h-3 rounded-sm bg-light-cash-in dark:bg-dark-cash-in inline-block" />
                <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Cash In
                </span>
              </div>
              <div className="flex items-center gap-gutter-xs">
                <span className="w-3 h-3 rounded-sm bg-light-cash-out dark:bg-dark-cash-out inline-block" />
                <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Cash Out
                </span>
              </div>
            </div>
          </header>

          {/* Grouped Bar Chart */}
          <div className="grid grid-cols-7 gap-gutter-sm items-end h-44 pt-gutter-md border-b border-light-outline-variant dark:border-dark-outline-variant pb-gutter-sm">
            {last7Days.map((day) => (
              <button
                key={day.date}
                type="button"
                onClick={() => onOpenDayBook(day.date)}
                title={`${formatDisplayDate(day.date)} — Cash In: ${formatRs(day.cashIn)} · Cash Out: ${formatRs(day.cashOut)}`}
                aria-label={`View Day Book for ${formatDisplayDate(day.date)}: Cash In ${formatRs(day.cashIn)}, Cash Out ${formatRs(day.cashOut)}`}
                className="flex flex-col items-center gap-gutter-xs h-full justify-end group cursor-pointer rounded-sm hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
              >
                <div className="flex items-end gap-1 h-32 w-full justify-center">
                  <div
                    className="w-2.5 sm:w-3.5 rounded-t-sm bg-light-cash-in dark:bg-dark-cash-in transition-all duration-200 group-hover:opacity-85"
                    style={{ height: `${day.inPct}%` }}
                  />
                  <div
                    className="w-2.5 sm:w-3.5 rounded-t-sm bg-light-cash-out dark:bg-dark-cash-out transition-all duration-200 group-hover:opacity-85"
                    style={{ height: `${day.outPct}%` }}
                  />
                </div>
              </button>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-gutter-sm text-center">
            {last7Days.map((day) => (
              <span
                key={day.date}
                className={`font-label text-label-sm tabular-nums ${
                  day.date === todayIso
                    ? 'text-light-primary dark:text-dark-primary font-semibold'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
              >
                {day.label}
              </span>
            ))}
          </div>
        </article>
      </section>

      {/* Top 5 Clients & Vendors Row */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg items-stretch">
        {/* Card: Top 5 Clients (Receivable) */}
        <article className="h-full bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <header className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              Top 5 Clients (Receivable)
            </h2>
            <button
              type="button"
              onClick={() => onOpenParties('Client')}
              className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              View all
            </button>
          </header>
          {top5Clients.length === 0 ? (
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant py-gutter-md">
              No outstanding client receivables.
            </p>
          ) : (
            <div className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
              {top5Clients.map((client) => (
                <button
                  key={client.id}
                  type="button"
                  onClick={() => onOpenPartyLedger(client.id)}
                  className="w-full py-gutter-md flex items-center justify-between gap-gutter-md hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low px-gutter-sm -mx-gutter-sm rounded-DEFAULT transition-colors duration-120 text-left cursor-pointer"
                >
                  <span className="font-body text-body-md font-medium text-light-on-surface dark:text-dark-on-surface truncate">
                    {client.name}
                  </span>
                  <span className="font-label text-label-lg text-light-cash-out dark:text-dark-cash-out tabular-nums shrink-0">
                    {formatRs(client.balance)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </article>

        {/* Card: Top 5 Vendors (Payable) */}
        <article className="h-full bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <header className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              Top 5 Vendors (Payable)
            </h2>
            <button
              type="button"
              onClick={() => onOpenParties('Vendor')}
              className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              View all
            </button>
          </header>
          {top5Vendors.length === 0 ? (
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant py-gutter-md">
              No outstanding vendor payables.
            </p>
          ) : (
            <div className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
              {top5Vendors.map((vendor) => (
                <button
                  key={vendor.id}
                  type="button"
                  onClick={() => onOpenPartyLedger(vendor.id)}
                  className="w-full py-gutter-md flex items-center justify-between gap-gutter-md hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low px-gutter-sm -mx-gutter-sm rounded-DEFAULT transition-colors duration-120 text-left cursor-pointer"
                >
                  <span className="font-body text-body-md font-medium text-light-on-surface dark:text-dark-on-surface truncate">
                    {vendor.name}
                  </span>
                  <span className="font-label text-label-lg text-light-cash-out dark:text-dark-cash-out tabular-nums shrink-0">
                    {formatRs(vendor.balance)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </article>
      </section>

      {/* Card: Recent cash entries (last 8 entries) */}
      <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-md shadow-sm overflow-hidden flex flex-col">
        <header className="px-gutter-lg pt-gutter-lg pb-gutter-md flex items-center justify-between gap-gutter-sm">
          <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
            Recent cash entries
          </h2>
          <button
            type="button"
            onClick={() => onOpenDayBook('')}
            className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline cursor-pointer whitespace-nowrap shrink-0"
          >
            Open Day Book
          </button>
        </header>
        <div className="w-full overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-light-surface-container-low dark:bg-dark-surface-container-low border-y border-light-outline-variant dark:border-dark-outline-variant">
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
              {recentCashEntries.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="px-gutter-lg py-gutter-xl text-center font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant"
                  >
                    No cash entries recorded yet.
                  </td>
                </tr>
              ) : (
                recentCashEntries.map((tx) => {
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
                })
              )}
            </tbody>
          </table>
        </div>
      </article>
    </>
  );
}

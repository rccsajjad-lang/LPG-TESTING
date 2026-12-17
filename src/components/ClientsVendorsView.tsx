import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { useLedger } from '../context/LedgerContext';
import { PartyType } from '../types/ledger';
import { formatNumber, formatRs } from '../utils/ledgerCalculations';

interface ClientsVendorsViewProps {
  initialFilterType?: PartyType | 'All';
  onOpenPartyLedger: (partyId: string) => void;
}

export function ClientsVendorsView({
  initialFilterType = 'All',
  onOpenPartyLedger,
}: ClientsVendorsViewProps) {
  const { partySummaries, addParty } = useLedger();

  const [type, setType] = useState<PartyType>('Client');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'All' | PartyType>(initialFilterType);

  const totals = useMemo(() => {
    let receivable = 0;
    let payable = 0;
    for (const p of partySummaries) {
      if (p.type === 'Client' && p.balance > 0) receivable += p.balance;
      if (p.type === 'Vendor' && p.balance > 0) payable += p.balance;
    }
    return {
      receivable,
      payable,
      count: partySummaries.length,
    };
  }, [partySummaries]);

  const filteredParties = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return partySummaries.filter((p) => {
      const matchType = filterType === 'All' || p.type === filterType;
      const matchText =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.phone.toLowerCase().includes(q) ||
        p.note.toLowerCase().includes(q);
      return matchType && matchText;
    });
  }, [partySummaries, searchQuery, filterType]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = addParty({ type, name, phone, note });
    if (res.ok === false) {
      setFormError(res.error);
      return;
    }
    setFormError(null);
    setName('');
    setPhone('');
    setNote('');
  };

  return (
    <>
      {/* Summary Strip */}
      <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Receivable from Clients
          </span>
          <span className="font-title text-title-lg text-light-cash-out dark:text-dark-cash-out tabular-nums">
            {formatRs(totals.receivable)}
          </span>
        </div>
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Payable to Vendors
          </span>
          <span className="font-title text-title-lg text-light-cash-out dark:text-dark-cash-out tabular-nums">
            {formatRs(totals.payable)}
          </span>
        </div>
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Total Parties
          </span>
          <span className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
            {totals.count}
          </span>
        </div>
      </section>

      {/* Form Card: New Client / Vendor */}
      <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
        <header>
          <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
            New Client / Vendor
          </h2>
        </header>
        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md items-end"
        >
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
              Type
            </span>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as PartyType)}
              className="w-full min-h-[44px] px-gutter-md py-gutter-sm rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-body text-body-md focus:outline-none focus:border-light-primary dark:focus:border-dark-primary focus:ring-1 focus:ring-light-primary dark:focus:ring-dark-primary"
            >
              <option value="Client">Client</option>
              <option value="Vendor">Vendor</option>
            </select>
          </label>
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
              Name
            </span>
            <input
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (formError) setFormError(null);
              }}
              aria-invalid={formError ? 'true' : undefined}
              placeholder="e.g. Al-Madina LPG Centre"
              className="w-full min-h-[44px] px-gutter-md py-gutter-sm rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-body text-body-md placeholder:text-light-outline dark:placeholder:text-dark-outline focus:outline-none focus:border-light-primary dark:focus:border-dark-primary focus:ring-1 focus:ring-light-primary dark:focus:ring-dark-primary"
            />
          </label>
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
              Phone
            </span>
            <input
              type="tel"
              inputMode="numeric"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="0300-0000000"
              className="w-full min-h-[44px] px-gutter-md py-gutter-sm rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-body text-body-md placeholder:text-light-outline dark:placeholder:text-dark-outline focus:outline-none focus:border-light-primary dark:focus:border-dark-primary focus:ring-1 focus:ring-light-primary dark:focus:ring-dark-primary"
            />
          </label>
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
              Address / note
            </span>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Area or shop note"
              className="w-full min-h-[44px] px-gutter-md py-gutter-sm rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-body text-body-md placeholder:text-light-outline dark:placeholder:text-dark-outline focus:outline-none focus:border-light-primary dark:focus:border-dark-primary focus:ring-1 focus:ring-light-primary dark:focus:ring-dark-primary"
            />
          </label>
          <div className="sm:col-span-2 lg:col-span-4 flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
            {formError ? (
              <p
                role="alert"
                className="font-body text-body-sm font-medium text-light-cash-out dark:text-dark-cash-out"
              >
                {formError}
              </p>
            ) : (
              <span />
            )}
            <button
              type="submit"
              className="sm:ml-auto w-full sm:w-auto inline-flex items-center justify-center min-h-[44px] px-gutter-xl py-gutter-sm rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-95 transition-opacity duration-120 cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>Save</span>
            </button>
          </div>
        </form>
      </article>

      {/* Search + Filter Bar */}
      <section className="flex flex-col sm:flex-row gap-gutter-md">
        <div className="relative flex-1 flex items-center">
          <Search
            className="w-4 h-4 absolute left-3.5 text-light-outline dark:text-dark-outline pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name or phone..."
            aria-label="Search parties by name or phone"
            className="w-full min-h-[44px] pl-10 pr-gutter-md py-gutter-sm rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-body text-body-md placeholder:text-light-outline dark:placeholder:text-dark-outline focus:outline-none focus:border-light-primary dark:focus:border-dark-primary focus:ring-1 focus:ring-light-primary dark:focus:ring-dark-primary"
          />
        </div>
        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value as 'All' | PartyType)}
          aria-label="Filter parties"
          className="w-full sm:w-48 min-h-[44px] px-gutter-md py-gutter-sm rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-body text-body-md focus:outline-none focus:border-light-primary dark:focus:border-dark-primary focus:ring-1 focus:ring-light-primary dark:focus:ring-dark-primary"
        >
          <option value="All">All</option>
          <option value="Client">Clients</option>
          <option value="Vendor">Vendors</option>
        </select>
      </section>

      {/* List of Parties */}
      <section className="flex flex-col gap-gutter-sm">
        {filteredParties.length === 0 ? (
          <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-xl text-center">
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              No matching parties found.
            </p>
          </div>
        ) : (
          filteredParties.map((party) => {
            let balanceLabel = '0 settled';
            let balanceColor =
              'text-light-on-surface-variant dark:text-dark-on-surface-variant';

            if (party.balance > 0) {
              balanceLabel =
                party.type === 'Client'
                  ? `${formatNumber(party.balance)} receivable`
                  : `${formatNumber(party.balance)} payable`;
              balanceColor = 'text-light-cash-out dark:text-dark-cash-out';
            } else if (party.balance < 0) {
              balanceLabel = `${formatNumber(Math.abs(party.balance))} advance`;
              balanceColor = 'text-light-cash-in dark:text-dark-cash-in';
            }

            return (
              <button
                key={party.id}
                type="button"
                onClick={() => onOpenPartyLedger(party.id)}
                className="w-full text-left bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg flex items-center justify-between gap-gutter-md hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low transition-colors duration-120 cursor-pointer"
              >
                <div className="flex flex-col gap-gutter-xs min-w-0">
                  <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                    {party.name}
                  </h3>
                  <div className="flex items-center gap-gutter-sm flex-wrap">
                    <span
                      className={`font-label text-label-sm px-gutter-sm py-0.5 rounded-DEFAULT ${
                        party.type === 'Client'
                          ? 'bg-light-primary-container text-light-on-primary-container dark:bg-dark-primary-container dark:text-dark-on-primary-container'
                          : 'bg-light-surface-container text-light-on-surface-variant dark:bg-dark-surface-container dark:text-dark-on-surface-variant'
                      }`}
                    >
                      {party.type}
                    </span>
                    <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                      {party.phone || '—'}
                    </span>
                    {party.note && (
                      <>
                        <span
                          aria-hidden="true"
                          className="text-light-on-surface-variant dark:text-dark-on-surface-variant text-body-sm"
                        >
                          ·
                        </span>
                        <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                          {party.note}
                        </span>
                      </>
                    )}
                  </div>
                </div>
                <span
                  className={`font-label text-label-lg tabular-nums shrink-0 text-right ${balanceColor}`}
                >
                  {balanceLabel}
                </span>
              </button>
            );
          })
        )}
      </section>
    </>
  );
}

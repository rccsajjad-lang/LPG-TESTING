/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useState } from 'react';
import { AppShell } from './components/AppShell';
import { ClientsVendorsView } from './components/ClientsVendorsView';
import { DashboardView } from './components/DashboardView';
import { DayBookView } from './components/DayBookView';
import { PartyLedgerView } from './components/PartyLedgerView';
import { LedgerProvider } from './context/LedgerContext';
import { AppView, PartyType } from './types/ledger';
import { getTodayIso } from './utils/ledgerCalculations';

function DailyCashFlowApp() {
  const [activeView, setActiveView] = useState<AppView>('dashboard');
  const [selectedPartyId, setSelectedPartyId] = useState<string>('al-madina');
  const [partiesFilter, setPartiesFilter] = useState<'All' | PartyType>('All');
  const [dayBookDate, setDayBookDate] = useState<string>(getTodayIso());

  const handleNavigate = (view: AppView) => {
    if (view === 'parties') {
      setPartiesFilter('All');
    } else if (view === 'daybook') {
      setDayBookDate(getTodayIso());
    }
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleOpenPartyLedger = (partyId: string) => {
    setSelectedPartyId(partyId);
    setActiveView('ledger');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleOpenParties = (filterType?: PartyType) => {
    setPartiesFilter(filterType ?? 'All');
    setActiveView('parties');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleOpenDayBook = (dateFilter?: string) => {
    setDayBookDate(dateFilter !== undefined ? dateFilter : getTodayIso());
    setActiveView('daybook');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  return (
    <AppShell activeView={activeView} onNavigate={handleNavigate}>
      {activeView === 'dashboard' && (
        <DashboardView
          onOpenPartyLedger={handleOpenPartyLedger}
          onOpenParties={handleOpenParties}
          onOpenDayBook={handleOpenDayBook}
        />
      )}
      {activeView === 'parties' && (
        <ClientsVendorsView
          key={partiesFilter}
          initialFilterType={partiesFilter}
          onOpenPartyLedger={handleOpenPartyLedger}
        />
      )}
      {activeView === 'daybook' && (
        <DayBookView
          initialDate={dayBookDate}
          onOpenPartyLedger={handleOpenPartyLedger}
        />
      )}
      {activeView === 'ledger' && (
        <PartyLedgerView
          partyId={selectedPartyId}
          onBack={() => handleNavigate('parties')}
          onSelectParty={(id) => setSelectedPartyId(id)}
        />
      )}
    </AppShell>
  );
}

export default function App() {
  return (
    <LedgerProvider>
      <DailyCashFlowApp />
    </LedgerProvider>
  );
}

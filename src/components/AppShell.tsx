import React from 'react';
import { BookOpen, Flame, LayoutDashboard, Moon, Sun, Users } from 'lucide-react';
import { useLedger } from '../context/LedgerContext';
import { AppView } from '../types/ledger';

interface AppShellProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  children: React.ReactNode;
}

export function AppShell({ activeView, onNavigate, children }: AppShellProps) {
  const { isDark, toggleTheme } = useLedger();

  const isPartiesActive = activeView === 'parties' || activeView === 'ledger';

  return (
    <div className="min-h-screen flex flex-col bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface">
      {/* App Header */}
      <header className="sticky top-0 z-30 bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border-b border-light-outline-variant dark:border-dark-outline-variant">
        <div className="max-w-5xl mx-auto px-page-margin py-gutter-md flex items-center justify-between gap-gutter-md">
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="flex items-center gap-gutter-md min-w-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary rounded-md"
          >
            <div className="w-10 h-10 shrink-0 rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary flex items-center justify-center">
              <Flame className="w-5 h-5" fill="currentColor" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h1 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface leading-tight truncate">
                Daily Cash Flow
              </h1>
              <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                Design By. Mr. Sajjad Bhatti
              </p>
            </div>
          </button>

          {/* Desktop Top Tabs */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-gutter-xs bg-light-surface-container-low dark:bg-dark-surface-container-low p-gutter-xs rounded-md border border-light-outline-variant dark:border-dark-outline-variant"
          >
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              aria-current={activeView === 'dashboard' ? 'page' : undefined}
              className={`inline-flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-DEFAULT font-label text-label-lg whitespace-nowrap shrink-0 transition-colors duration-120 cursor-pointer ${
                activeView === 'dashboard'
                  ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-primary dark:text-dark-primary shadow-sm'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
              }`}
            >
              <LayoutDashboard className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Dashboard</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('parties')}
              aria-current={isPartiesActive ? 'page' : undefined}
              className={`inline-flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-DEFAULT font-label text-label-lg whitespace-nowrap shrink-0 transition-colors duration-120 cursor-pointer ${
                isPartiesActive
                  ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-primary dark:text-dark-primary shadow-sm'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
              }`}
            >
              <Users className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Clients / Vendors</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('daybook')}
              aria-current={activeView === 'daybook' ? 'page' : undefined}
              className={`inline-flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-DEFAULT font-label text-label-lg whitespace-nowrap shrink-0 transition-colors duration-120 cursor-pointer ${
                activeView === 'daybook'
                  ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-primary dark:text-dark-primary shadow-sm'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
              }`}
            >
              <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Day Book</span>
            </button>
          </nav>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex items-center justify-center w-10 h-10 shrink-0 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-colors duration-120 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
          >
            {isDark ? (
              <Sun className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Moon className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-page-margin pt-gutter-lg pb-24 md:pb-gutter-xl flex flex-col gap-gutter-lg">
        {children}
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border-t border-light-outline-variant dark:border-dark-outline-variant grid grid-cols-3"
      >
        <button
          type="button"
          onClick={() => onNavigate('dashboard')}
          aria-current={activeView === 'dashboard' ? 'page' : undefined}
          className={`flex flex-col items-center justify-center py-gutter-sm gap-gutter-xs min-h-[56px] cursor-pointer ${
            activeView === 'dashboard'
              ? 'text-light-primary dark:text-dark-primary'
              : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
          }`}
        >
          <LayoutDashboard className="w-5 h-5" aria-hidden="true" />
          <span
            className={`font-label text-label-sm ${
              activeView === 'dashboard' ? 'font-semibold' : ''
            }`}
          >
            Dashboard
          </span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('parties')}
          aria-current={isPartiesActive ? 'page' : undefined}
          className={`flex flex-col items-center justify-center py-gutter-sm gap-gutter-xs min-h-[56px] cursor-pointer ${
            isPartiesActive
              ? 'text-light-primary dark:text-dark-primary'
              : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
          }`}
        >
          <Users className="w-5 h-5" aria-hidden="true" />
          <span
            className={`font-label text-label-sm ${
              isPartiesActive ? 'font-semibold' : ''
            }`}
          >
            Clients / Vendors
          </span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('daybook')}
          aria-current={activeView === 'daybook' ? 'page' : undefined}
          className={`flex flex-col items-center justify-center py-gutter-sm gap-gutter-xs min-h-[56px] cursor-pointer ${
            activeView === 'daybook'
              ? 'text-light-primary dark:text-dark-primary'
              : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
          }`}
        >
          <BookOpen className="w-5 h-5" aria-hidden="true" />
          <span
            className={`font-label text-label-sm ${
              activeView === 'daybook' ? 'font-semibold' : ''
            }`}
          >
            Day Book
          </span>
        </button>
      </nav>
    </div>
  );
}

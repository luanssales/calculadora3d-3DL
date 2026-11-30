import React from 'react';
import { Calculator, Clock, FileText, Layers, Lock, Palette, Settings } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { usePlan } from '../context/PlanContext';
import type { ActiveTab } from '../types';

const NAV_ITEMS: {
  id: ActiveTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'quick', label: 'Rápido', icon: Calculator },
  { id: 'batch', label: 'Lote', icon: Layers },
  { id: 'quote', label: 'Orçamento A4', icon: FileText },
  { id: 'custom', label: 'Customização', icon: Palette },
  { id: 'settings', label: 'Cadastros', icon: Settings },
  { id: 'history', label: 'Histórico', icon: Clock },
];

export const Header: React.FC = () => {
  const { state, activeTab, setActiveTab } = useApp();
  const { can } = usePlan();
  const logoSrc =
    can('quoteA4WhiteLabel') && state.company.logoDataUrl
      ? state.company.logoDataUrl
      : './logo.png';

  const isTabLocked = (id: ActiveTab) => {
    if (id === 'batch') return !can('batchQuotes');
    if (id === 'quote') return !can('quoteA4WhiteLabel');
    if (id === 'custom') return !can('customThemes');
    return false;
  };

  return (
    <header
      className="sticky top-0 z-30 border-b border-[var(--border-subtle)] backdrop-blur-lg"
      style={{ backgroundColor: 'var(--header-bg)' }}
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 md:h-20 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setActiveTab('quick')}
          className="flex items-center gap-2.5 sm:gap-3 text-left group focus:outline-none min-w-0 shrink"
        >
          <div className="w-10 h-10 md:w-11 md:h-11 rounded-xl bg-[var(--bg-card)] border border-[var(--border-strong)] p-1.5 flex items-center justify-center group-hover:border-[var(--color-accent)] transition-colors shrink-0">
            <img
              src={logoSrc}
              alt={state.company.name || '3DL - Soluções em Impressão 3D'}
              className="w-full h-full object-contain"
            />
          </div>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-bold tracking-tight text-[var(--text-main)] truncate max-w-[200px] lg:max-w-[260px]">
              {state.company.name}
            </h1>
            <p className="text-[11px] text-[var(--text-muted)] truncate">
              Calculadora FDM
            </p>
          </div>
        </button>

        {/* Navegação Desktop — 6 Abas Visíveis no Topo */}
        <nav aria-label="Navegação principal" className="hidden md:flex items-center gap-1 shrink-0">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const isActive = activeTab === id;
            const locked = isTabLocked(id);
            const badge = locked
              ? null
              : id === 'batch' && state.batchItems.length > 0
                ? state.batchItems.length
                : id === 'quote' && state.quoteA4.items.length > 0
                  ? state.quoteA4.items.length
                  : id === 'history' && state.history.length > 0
                    ? state.history.length
                    : null;

            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`relative inline-flex items-center gap-1.5 px-2.5 lg:px-3 py-2 rounded-xl text-xs lg:text-sm font-medium transition-all cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'pill-active'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-card)] border border-transparent'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{label}</span>
                {locked && (
                  <Lock className="w-3 h-3 text-amber-300 shrink-0" aria-label="Recurso Full" />
                )}
                {badge !== null && (
                  <span
                    className={`ml-0.5 px-1.5 py-0.5 text-[10px] font-bold rounded-full num-tabular ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-[var(--bg-card-hover)] text-[var(--color-accent-soft)]'
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
};

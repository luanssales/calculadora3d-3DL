import React from 'react';
import { Calculator, Clock, FileText, Layers, Palette, Settings } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { ActiveTab } from '../types';

const MOBILE_TABS: {
  id: ActiveTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'quick', label: 'Rápido', icon: Calculator },
  { id: 'batch', label: 'Lote', icon: Layers },
  { id: 'quote', label: 'A4', icon: FileText },
  { id: 'custom', label: 'Temas', icon: Palette },
  { id: 'settings', label: 'Config.', icon: Settings },
  { id: 'history', label: 'Hist.', icon: Clock },
];

export const BottomNav: React.FC = () => {
  const { state, activeTab, setActiveTab } = useApp();

  return (
    <nav
      aria-label="Navegação mobile"
      style={{ backgroundColor: 'var(--header-bg)' }}
      className="md:hidden fixed bottom-0 inset-x-0 z-30 backdrop-blur-xl border-t border-[var(--border-subtle)] safe-bottom"
    >
      <div className="grid grid-cols-6 gap-0.5 px-1 pt-1.5">
        {MOBILE_TABS.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;
          const badge =
            id === 'batch' && state.batchItems.length > 0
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
              className={`relative flex flex-col items-center justify-center gap-1 min-h-[54px] rounded-xl transition-all touch-manipulation ${
                isActive
                  ? 'bg-[var(--color-primary)] text-[var(--text-main)]'
                  : 'text-[var(--text-muted)] active:bg-[var(--bg-card)]'
              }`}
            >
              <div className="relative">
                <Icon className="w-4 h-4" />
                {badge !== null && (
                  <span className="absolute -top-1.5 -right-2 min-w-[16px] h-[16px] px-1 flex items-center justify-center rounded-full bg-[var(--color-accent)] text-white text-[9px] font-bold num-tabular">
                    {badge}
                  </span>
                )}
              </div>
              <span className="text-[10px] font-medium leading-none">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};

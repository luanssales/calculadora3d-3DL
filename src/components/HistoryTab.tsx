import React, { useMemo, useState } from 'react';
import {
  Calculator,
  Clock,
  Copy,
  FileDown,
  FolderOpen,
  Layers,
  Search,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { usePlan } from '../context/PlanContext';
import type { QuoteType, SavedQuote } from '../types';
import { formatBRL, formatDateTime, formatHours, formatWeight } from '../utils/format';
import { exportQuotePDF } from '../utils/pdf';
import { calculateItemPricing } from '../utils/pricing';
import { buildWhatsAppMessage, copyTextToClipboard } from '../utils/whatsapp';
import { FullLockBadge } from './PlanGate';

export const HistoryTab: React.FC = () => {
  const {
    state,
    loadQuoteFromHistory,
    duplicateHistoryQuote,
    deleteHistoryQuote,
    setActiveTab,
    showToast,
  } = useApp();

  const { can, openUpgradeModal } = usePlan();
  const allowQuoteA4 = can('quoteA4WhiteLabel');
  const allowAdvanced = can('advancedPricingRules');

  const [query, setQuery] = useState('');
  const [filterType, setFilterType] = useState<'all' | QuoteType>('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.history.filter((entry) => {
      if (filterType !== 'all' && entry.type !== filterType) return false;
      if (!q) return true;
      const inTitle = entry.title.toLowerCase().includes(q);
      const inClient = entry.clientName.toLowerCase().includes(q);
      const inItems = entry.items.some((it) => it.description.toLowerCase().includes(q));
      return inTitle || inClient || inItems;
    });
  }, [state.history, query, filterType]);

  const buildPayload = (quote: SavedQuote) => ({
    title: quote.title,
    clientName: quote.clientName,
    notes: quote.notes,
    items: quote.items.map((input) => ({
      input,
      result: calculateItemPricing(input, state.filaments, state.equipments, state.params, {
        enableAdvancedRules: allowAdvanced,
      }),
    })),
    company: state.company,
  });

  const handleCopyWhatsApp = async (quote: SavedQuote) => {
    const msg = buildWhatsAppMessage(buildPayload(quote));
    const ok = await copyTextToClipboard(msg);
    showToast(
      ok ? 'Orçamento copiado para o WhatsApp!' : 'Erro ao copiar.',
      ok ? 'success' : 'error'
    );
  };

  const handleExportPdf = async (quote: SavedQuote) => {
    if (!allowQuoteA4) {
      openUpgradeModal('quoteA4WhiteLabel');
      return;
    }
    try {
      await exportQuotePDF(buildPayload(quote));
      showToast('PDF gerado com sucesso!');
    } catch {
      showToast('Erro ao gerar PDF.', 'error');
    }
  };

  return (
    <div className="space-y-5">
      <section className="card-3dl p-4 sm:p-5 flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[var(--text-dim)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por peça, projeto ou cliente..."
            className="input-3dl pl-10"
          />
        </div>

        <div className="flex items-center gap-1.5">
          {(
            [
              { id: 'all', label: 'Todos' },
              { id: 'quick', label: 'Rápido' },
              { id: 'batch', label: 'Lote' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilterType(f.id)}
              className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                filterType === f.id ? 'pill-active' : 'pill-inactive'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </section>

      {state.history.length === 0 ? (
        <section className="card-3dl p-8 sm:p-12 text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[var(--primary-soft-bg)] border border-[var(--border-strong)] flex items-center justify-center">
            <Clock className="w-7 h-7 text-[var(--color-accent-soft)]" />
          </div>
          <div className="space-y-1 max-w-md mx-auto">
            <h3 className="text-lg font-bold text-[var(--text-main)]">
              Nenhum orçamento salvo ainda
            </h3>
            <p className="text-sm text-[var(--text-muted)]">
              Clique em &ldquo;Salvar no Histórico&rdquo; no Orçamento Rápido ou em &ldquo;Salvar
              Lote&rdquo; para guardar propostas e recarregar quando precisar.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('quick')}
            className="btn-primary-3dl"
          >
            Criar Primeiro Orçamento
          </button>
        </section>
      ) : filtered.length === 0 ? (
        <section className="card-3dl p-8 text-center text-sm text-[var(--text-muted)]">
          Nenhum orçamento encontrado para o filtro aplicado.
        </section>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((quote) => (
            <article
              key={quote.id}
              className="card-3dl p-4 sm:p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          quote.type === 'batch'
                            ? 'bg-[var(--primary-soft-bg)] text-[var(--color-accent-soft)]'
                            : 'bg-indigo-500/25 text-indigo-200'
                        }`}
                      >
                        {quote.type === 'batch' ? (
                          <Layers className="w-3 h-3" />
                        ) : (
                          <Calculator className="w-3 h-3" />
                        )}
                        {quote.type === 'batch' ? 'Lote' : 'Rápido'}
                      </span>
                      <span className="text-[11px] text-[var(--text-dim)] num-tabular">
                        {formatDateTime(quote.createdAt)}
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-[var(--text-main)] mt-1.5 truncate">
                      {quote.title}
                    </h3>
                    {quote.clientName && (
                      <p className="text-xs text-[var(--color-accent-soft)] truncate">
                        Cliente: {quote.clientName}
                      </p>
                    )}
                  </div>

                  <div className="text-right shrink-0">
                    <p className="text-xl font-extrabold text-[var(--text-main)] num-tabular">
                      {formatBRL(quote.snapshot.totalRevenue)}
                    </p>
                    <p className="text-xs font-semibold text-emerald-300 num-tabular">
                      Lucro: {formatBRL(quote.snapshot.totalProfit)}
                    </p>
                  </div>
                </div>

                <div className="card-3dl-subtle px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)] num-tabular">
                  <span>
                    {quote.items.length} {quote.items.length === 1 ? 'item' : 'itens'} (
                    {quote.snapshot.totalPieces}{' '}
                    {quote.snapshot.totalPieces === 1 ? 'peça' : 'peças'})
                  </span>
                  <span>
                    {formatHours(quote.snapshot.totalTimeH)} •{' '}
                    {formatWeight(quote.snapshot.totalWeightG)}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--border-subtle)]">
                <button
                  type="button"
                  onClick={() => loadQuoteFromHistory(quote.id)}
                  className="btn-primary-3dl min-h-[40px] px-3.5 py-2 text-xs flex-1"
                >
                  <FolderOpen className="w-3.5 h-3.5" />
                  Carregar
                </button>

                <button
                  type="button"
                  onClick={() => duplicateHistoryQuote(quote.id)}
                  title="Duplicar orçamento"
                  className="btn-secondary-3dl min-h-[40px] px-3 py-2 text-xs"
                >
                  <Copy className="w-3.5 h-3.5" />
                  Duplicar
                </button>

                <button
                  type="button"
                  onClick={() => handleCopyWhatsApp(quote)}
                  title="Copiar para WhatsApp"
                  className="btn-whatsapp-3dl min-h-[40px] px-3 py-2 text-xs"
                  aria-label="Copiar orçamento para WhatsApp"
                >
                  WhatsApp
                </button>

                <button
                  type="button"
                  onClick={() => handleExportPdf(quote)}
                  title="Exportar PDF"
                  className="btn-secondary-3dl min-h-[40px] px-3 py-2 text-xs"
                  aria-label="Exportar orçamento em PDF"
                >
                  <FileDown className="w-3.5 h-3.5 text-[var(--color-accent)]" />
                  PDF
                  {!allowQuoteA4 && <FullLockBadge />}
                </button>

                <button
                  type="button"
                  onClick={() => deleteHistoryQuote(quote.id)}
                  title="Excluir orçamento"
                  className="btn-danger-3dl min-h-[40px] px-2.5 py-2 text-xs"
                  aria-label="Excluir orçamento"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </article>
          ))}
        </section>
      )}
    </div>
  );
};

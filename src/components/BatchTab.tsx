import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookmarkPlus,
  Clock,
  Copy,
  Edit3,
  FileDown,
  FileText,
  Layers,
  PiggyBank,
  Plus,
  Scale,
  Tag,
  Trash2,
  TrendingUp,
  Wallet,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { usePlan } from '../context/PlanContext';
import { APPLY_MODE_OPTIONS, createEmptyItem } from '../data/defaults';
import type { QuoteItemInput } from '../types';
import { formatBRL, formatHours, formatWeight } from '../utils/format';
import { exportQuotePDF } from '../utils/pdf';
import { calculateBatchSummary, calculateItemPricing } from '../utils/pricing';
import { buildWhatsAppMessage, copyTextToClipboard } from '../utils/whatsapp';
import { ItemFormFields } from './ItemFormFields';
import { PlanGateCard } from './PlanGate';
import { PriceBar } from './PriceBar';

export const BatchTab: React.FC = () => {
  const {
    state,
    setActiveTab,
    setBatchTitle,
    setBatchClientName,
    addBatchItem,
    updateBatchItem,
    duplicateBatchItem,
    removeBatchItem,
    clearBatch,
    sendToQuoteA4,
    saveQuoteToHistory,
    updateParams,
    showToast,
  } = useApp();

  const { can } = usePlan();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftItem, setDraftItem] = useState<QuoteItemInput>(() =>
    createEmptyItem(state.params.defaultFilamentId, state.params.defaultEquipmentId)
  );
  const [exportingPdf, setExportingPdf] = useState(false);

  const { results, summary } = useMemo(
    () =>
      calculateBatchSummary(
        state.batchItems,
        state.filaments,
        state.equipments,
        state.params
      ),
    [state.batchItems, state.filaments, state.equipments, state.params]
  );

  const draftPreview = useMemo(
    () =>
      calculateItemPricing(draftItem, state.filaments, state.equipments, state.params),
    [draftItem, state.filaments, state.equipments, state.params]
  );

  const openNewItemModal = () => {
    setEditingId(null);
    setDraftItem(
      createEmptyItem(state.params.defaultFilamentId, state.params.defaultEquipmentId, {
        description: '',
        plateWeightG: 50,
        printHours: 1,
        printMinutes: 30,
        piecesPerPlate: 1,
        profitMarginPercent: 100,
      })
    );
    setModalOpen(true);
  };

  const openEditItemModal = (item: QuoteItemInput) => {
    setEditingId(item.id);
    setDraftItem({ ...item });
    setModalOpen(true);
  };

  const handleSaveDraft = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = {
      ...draftItem,
      description:
        draftItem.description.trim() || `Peça ${state.batchItems.length + 1}`,
    };
    if (editingId) {
      updateBatchItem(editingId, cleaned);
      showToast('Item atualizado no lote.');
    } else {
      const { id: _ignore, ...rest } = cleaned;
      addBatchItem(rest);
    }
    setModalOpen(false);
  };

  const handleCopyWhatsApp = async () => {
    if (state.batchItems.length === 0) {
      showToast('Adicione pelo menos 1 item ao lote.', 'warning');
      return;
    }
    const message = buildWhatsAppMessage({
      title: state.batchTitle,
      clientName: state.batchClientName,
      items: state.batchItems.map((input, idx) => ({ input, result: results[idx] })),
      company: state.company,
    });
    const ok = await copyTextToClipboard(message);
    showToast(
      ok ? 'Orçamento do lote copiado para o WhatsApp!' : 'Falha ao copiar.',
      ok ? 'success' : 'error'
    );
  };

  const handleExportPdf = async () => {
    if (state.batchItems.length === 0) {
      showToast('Adicione pelo menos 1 item ao lote.', 'warning');
      return;
    }
    try {
      setExportingPdf(true);
      await exportQuotePDF({
        title: state.batchTitle || 'Lote de Produção 3D',
        clientName: state.batchClientName,
        items: state.batchItems.map((input, idx) => ({ input, result: results[idx] })),
        company: state.company,
      });
      showToast('PDF do lote gerado com sucesso!');
    } catch {
      showToast('Erro ao gerar PDF do lote.', 'error');
    } finally {
      setExportingPdf(false);
    }
  };

  const handleSaveBatchHistory = () => {
    saveQuoteToHistory({
      type: 'batch',
      title: state.batchTitle || 'Lote de Produção',
      clientName: state.batchClientName,
      items: state.batchItems,
    });
  };

  const handleSendBatchToQuoteA4 = () => {
    if (state.batchItems.length === 0) {
      showToast('Adicione pelo menos 1 item ao lote.', 'warning');
      return;
    }
    const sanitized = state.batchItems.map((input, idx) => ({
      description: input.description.trim() || `Peça ${idx + 1}`,
      material: results[idx].effectiveFilament?.name ?? '',
      color: (input.color ?? '').trim(),
      quantity: results[idx].piecesPerPlate,
      unitPrice: results[idx].finalPrice,
      autoUnitPrice: results[idx].autoFinalPrice,
      unitCost: results[idx].totalUnitCost,
      isManualPrice: results[idx].isManualPrice,
    }));
    sendToQuoteA4(sanitized, state.batchClientName);
  };

  const currentModeLabel =
    APPLY_MODE_OPTIONS.find((m) => m.value === state.params.applyMode)?.label ?? 'Individual';
  const showGlobalFilament =
    state.params.applyMode === 'global_all' || state.params.applyMode === 'global_filament';
  const showGlobalEquipment =
    state.params.applyMode === 'global_all' || state.params.applyMode === 'global_equipment';

  if (!can('batchQuotes')) {
    return <PlanGateCard feature="batchQuotes" />;
  }

  return (
    <div className="space-y-5">
      {/* Cards de Resumo no Topo (5 KPIs) */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <div
          className="card-3dl p-4 col-span-2 sm:col-span-1 border-[var(--border-strong)]"
          style={{
            background:
              'linear-gradient(135deg, var(--primary-soft-bg) 0%, var(--card-bg-alpha) 100%)',
          }}
        >
          <div className="flex items-center justify-between text-xs text-[var(--color-accent-soft)]">
            <span>Faturamento Total</span>
            <Wallet className="w-4 h-4 text-[var(--color-accent)]" />
          </div>
          <p className="text-2xl font-extrabold text-[var(--text-main)] num-tabular mt-1.5">
            {formatBRL(summary.totalRevenue)}
          </p>
          <p className="text-[11px] text-[var(--text-muted)] mt-1 num-tabular">
            {summary.totalPieces} {summary.totalPieces === 1 ? 'peça' : 'peças'} em{' '}
            {summary.itemCount} {summary.itemCount === 1 ? 'item' : 'itens'}
          </p>
        </div>

        <div className="card-3dl p-4">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Custo Total</span>
            <Layers className="w-4 h-4 text-indigo-400" />
          </div>
          <p className="text-xl sm:text-2xl font-bold text-[var(--text-main)] num-tabular mt-1.5">
            {formatBRL(summary.totalCost)}
          </p>
          <p className="text-[11px] text-[var(--text-dim)] mt-1 num-tabular">
            Taxas: {formatBRL(summary.totalMarketplaceFee)}
          </p>
        </div>

        <div className="card-3dl p-4">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Lucro Líquido</span>
            <TrendingUp className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-xl sm:text-2xl font-bold text-emerald-300 num-tabular mt-1.5">
            {formatBRL(summary.totalNetProfit)}
          </p>
          <p className="text-[11px] text-[var(--text-dim)] mt-1 num-tabular">
            50/50: {formatBRL(summary.totalReinvestmentFund)}
          </p>
        </div>

        <div className="card-3dl p-4">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Tempo Total</span>
            <Clock className="w-4 h-4 text-[var(--color-accent)]" />
          </div>
          <p className="text-xl sm:text-2xl font-bold text-[var(--text-main)] num-tabular mt-1.5">
            {formatHours(summary.totalTimeH)}
          </p>
          <p className="text-[11px] text-[var(--text-dim)] mt-1">Tempo acumulado</p>
        </div>

        <div className="card-3dl p-4">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Filamento Total</span>
            <Scale className="w-4 h-4 text-[var(--color-accent-soft)]" />
          </div>
          <p className="text-xl sm:text-2xl font-bold text-[var(--text-main)] num-tabular mt-1.5">
            {formatWeight(summary.totalWeightG)}
          </p>
          <p className="text-[11px] text-[var(--text-dim)] mt-1">Consumo estimado</p>
        </div>
      </section>

      {summary.isBelowMinOrder && (
        <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-amber-500/15 border border-amber-400/40 text-amber-100 text-sm">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
          <span>
            O faturamento total do lote está abaixo do pedido mínimo sugerido de{' '}
            <strong className="num-tabular">{formatBRL(state.params.minOrderValue)}</strong>.
          </span>
        </div>
      )}

      {/* Barra de Identificação do Lote + Modo Global + Ações */}
      <section className="card-3dl p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <div>
            <label className="label-3dl" htmlFor="batch-title">
              Nome do Lote / Projeto
            </label>
            <input
              id="batch-title"
              type="text"
              value={state.batchTitle}
              onChange={(e) => setBatchTitle(e.target.value)}
              placeholder="Ex: Kit Brinde Corporativo"
              className="input-3dl"
            />
          </div>

          <div>
            <label className="label-3dl" htmlFor="batch-client">
              Cliente (Opcional)
            </label>
            <input
              id="batch-client"
              type="text"
              value={state.batchClientName}
              onChange={(e) => setBatchClientName(e.target.value)}
              placeholder="Ex: Loja Tech 3D"
              className="input-3dl"
            />
          </div>
        </div>

        {(showGlobalFilament || showGlobalEquipment) && (
          <div className="card-3dl-subtle p-3.5 flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="text-xs text-[var(--color-accent-soft)] shrink-0">
              <span className="font-semibold">Modo ativo:</span> {currentModeLabel}
            </div>
            <div className="flex flex-wrap items-center gap-2 flex-1">
              {showGlobalFilament && (
                <select
                  aria-label="Filamento Global"
                  value={state.params.defaultFilamentId}
                  onChange={(e) => updateParams({ defaultFilamentId: e.target.value })}
                  className="select-3dl min-h-[38px] py-1.5 text-xs w-auto flex-1 min-w-[160px]"
                >
                  {state.filaments.map((f) => (
                    <option key={f.id} value={f.id} className="bg-[#111118]">
                      Filamento Global: {f.name}
                    </option>
                  ))}
                </select>
              )}
              {showGlobalEquipment && (
                <select
                  aria-label="Equipamento Global"
                  value={state.params.defaultEquipmentId}
                  onChange={(e) => updateParams({ defaultEquipmentId: e.target.value })}
                  className="select-3dl min-h-[38px] py-1.5 text-xs w-auto flex-1 min-w-[180px]"
                >
                  {state.equipments.map((eq) => (
                    <option key={eq.id} value={eq.id} className="bg-[#111118]">
                      Equipamento Global: {eq.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2.5">
          <button type="button" onClick={openNewItemModal} className="btn-primary-3dl">
            <Plus className="w-4 h-4" />
            Adicionar Peça
          </button>

          <button
            type="button"
            onClick={handleSendBatchToQuoteA4}
            disabled={state.batchItems.length === 0}
            className="btn-primary-3dl disabled:opacity-45 disabled:pointer-events-none"
          >
            <FileText className="w-4 h-4" />
            Gerar Orçamento A4
          </button>

          <button
            type="button"
            onClick={handleCopyWhatsApp}
            disabled={state.batchItems.length === 0}
            className="btn-whatsapp-3dl disabled:opacity-45 disabled:pointer-events-none"
          >
            <Copy className="w-4 h-4" />
            Copiar p/ WhatsApp
          </button>

          <button
            type="button"
            onClick={handleExportPdf}
            disabled={state.batchItems.length === 0 || exportingPdf}
            className="btn-secondary-3dl disabled:opacity-45 disabled:pointer-events-none"
          >
            <FileDown className="w-4 h-4 text-[var(--color-accent)]" />
            {exportingPdf ? 'Gerando...' : 'Exportar PDF'}
          </button>

          <button
            type="button"
            onClick={handleSaveBatchHistory}
            disabled={state.batchItems.length === 0}
            className="btn-secondary-3dl disabled:opacity-45 disabled:pointer-events-none"
          >
            <BookmarkPlus className="w-4 h-4 text-[var(--color-accent)]" />
            Salvar Lote
          </button>

          {state.batchItems.length > 0 && (
            <button type="button" onClick={clearBatch} className="btn-danger-3dl ml-auto">
              <Trash2 className="w-4 h-4" />
              Limpar Lote
            </button>
          )}
        </div>
      </section>

      {state.batchItems.length === 0 ? (
        <section className="card-3dl p-8 sm:p-12 text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[var(--primary-soft-bg)] border border-[var(--border-strong)] flex items-center justify-center">
            <Layers className="w-7 h-7 text-[var(--color-accent-soft)]" />
          </div>
          <div className="space-y-1 max-w-md mx-auto">
            <h3 className="text-lg font-bold text-[var(--text-main)]">Seu lote está vazio</h3>
            <p className="text-sm text-[var(--text-muted)]">
              Adicione várias peças para montar um orçamento completo com cálculo consolidado de
              tempo, filamento, custos e lucro.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3 pt-1">
            <button type="button" onClick={openNewItemModal} className="btn-primary-3dl">
              <Plus className="w-4 h-4" />
              Adicionar Primeira Peça
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('quick')}
              className="btn-secondary-3dl"
            >
              Ir para Orçamento Rápido
            </button>
          </div>
        </section>
      ) : (
        <>
          {/* Mobile Cards */}
          <section className="md:hidden space-y-3">
            {state.batchItems.map((item, index) => {
              const r = results[index];
              return (
                <article key={item.id} className="card-3dl p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <h3 className="font-bold text-[var(--text-main)] truncate">
                          {item.description || `Peça ${index + 1}`}
                        </h3>
                        {r.isManualPrice && (
                          <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide bg-amber-500/20 text-amber-200 border border-amber-400/40 shrink-0">
                            Manual
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[var(--text-muted)] mt-0.5">
                        {[
                          r.effectiveFilament?.name ?? '—',
                          (item.color ?? '').trim() || null,
                          r.effectiveEquipment?.name ?? '—',
                        ]
                          .filter(Boolean)
                          .join(' • ')}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-lg font-extrabold text-[var(--text-main)] num-tabular">
                        {formatBRL(r.plateFinalPrice)}
                      </p>
                      <p className="text-[11px] text-[var(--color-accent-soft)] num-tabular">
                        {r.piecesPerPlate}x {formatBRL(r.finalPrice)}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-xs card-3dl-subtle p-2.5 num-tabular">
                    <div>
                      <span className="text-[var(--text-dim)] block text-[11px]">Tempo / Peso</span>
                      <span className="font-medium text-[var(--text-main)]">
                        {formatHours(r.totalPlateTimeH)} • {formatWeight(item.plateWeightG)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[var(--text-dim)] block text-[11px]">Custo</span>
                      <span className="font-medium text-[var(--text-main)]">
                        {formatBRL(r.plateTotalCost)}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-[var(--text-dim)] block text-[11px]">
                        Lucro ({r.effectiveProfitMarginPercent.toFixed(0)}%)
                      </span>
                      <span
                        className={`font-semibold ${
                          r.plateNetProfit < 0 ? 'text-red-300' : 'text-emerald-300'
                        }`}
                      >
                        {formatBRL(r.plateNetProfit)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => openEditItemModal(item)}
                      className="btn-secondary-3dl min-h-[38px] px-3 py-1.5 text-xs"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => duplicateBatchItem(item.id)}
                      className="btn-secondary-3dl min-h-[38px] px-3 py-1.5 text-xs"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      Duplicar
                    </button>
                    <button
                      type="button"
                      onClick={() => removeBatchItem(item.id)}
                      className="btn-danger-3dl min-h-[38px] px-3 py-1.5 text-xs"
                      aria-label="Excluir item"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </article>
              );
            })}
          </section>

          {/* Desktop Table */}
          <section className="hidden md:block card-3dl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-card-subtle)] text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                    <th className="py-3.5 px-4 font-semibold">Peça</th>
                    <th className="py-3.5 px-3 font-semibold">Material / Máquina</th>
                    <th className="py-3.5 px-3 font-semibold text-center">Qtd.</th>
                    <th className="py-3.5 px-3 font-semibold text-right">Peso / Tempo</th>
                    <th className="py-3.5 px-3 font-semibold text-right">Custo</th>
                    <th className="py-3.5 px-3 font-semibold text-right">Unitário</th>
                    <th className="py-3.5 px-3 font-semibold text-right">Total Venda</th>
                    <th className="py-3.5 px-3 font-semibold text-right">Lucro Líq.</th>
                    <th className="py-3.5 px-4 font-semibold text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)] text-sm">
                  {state.batchItems.map((item, index) => {
                    const r = results[index];
                    return (
                      <tr
                        key={item.id}
                        className="hover:bg-[var(--bg-card-hover)] transition-colors"
                      >
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-[var(--text-main)]">
                            {item.description || `Peça ${index + 1}`}
                          </div>
                          {r.longPrintLossTriggered && (
                            <span className="inline-block mt-0.5 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-200">
                              &gt;7h ({r.appliedLossPercent}% perda)
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-3 text-xs text-[var(--text-muted)]">
                          <div className="font-medium text-[var(--color-accent-soft)]">
                            {r.effectiveFilament?.name ?? '—'}
                          </div>
                          <div>{r.effectiveEquipment?.name ?? '—'}</div>
                        </td>
                        <td className="py-3.5 px-3 text-center font-semibold num-tabular">
                          {r.piecesPerPlate}
                        </td>
                        <td className="py-3.5 px-3 text-right text-xs num-tabular text-[var(--text-muted)]">
                          <div className="text-[var(--text-main)]">
                            {formatWeight(item.plateWeightG)}
                          </div>
                          <div>{formatHours(r.totalPlateTimeH)}</div>
                        </td>
                        <td className="py-3.5 px-3 text-right num-tabular text-[var(--text-muted)]">
                          {formatBRL(r.plateTotalCost)}
                        </td>
                        <td className="py-3.5 px-3 text-right num-tabular text-[var(--color-accent-soft)]">
                          {formatBRL(r.finalPrice)}
                        </td>
                        <td className="py-3.5 px-3 text-right font-bold num-tabular text-[var(--text-main)]">
                          {formatBRL(r.plateFinalPrice)}
                        </td>
                        <td className="py-3.5 px-3 text-right font-semibold num-tabular text-emerald-300">
                          {formatBRL(r.plateNetProfit)}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditItemModal(item)}
                              title="Editar item"
                              className="p-2 rounded-lg bg-[var(--bg-card-subtle)] hover:bg-[var(--color-primary)] text-[var(--color-accent-soft)] hover:text-white transition-colors cursor-pointer"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => duplicateBatchItem(item.id)}
                              title="Duplicar item"
                              className="p-2 rounded-lg bg-[var(--bg-card-subtle)] hover:bg-[var(--color-primary)] text-[var(--color-accent-soft)] hover:text-white transition-colors cursor-pointer"
                            >
                              <Copy className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeBatchItem(item.id)}
                              title="Excluir item"
                              className="p-2 rounded-lg bg-red-950/50 hover:bg-red-700/70 text-red-300 hover:text-white transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Painel Financeiro Consolidado */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-6 card-3dl p-5 space-y-4">
              <PriceBar
                cost={summary.totalCost}
                fees={summary.totalMarketplaceFee}
                profit={summary.totalNetProfit}
                total={summary.totalRevenue}
              />

              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[var(--border-subtle)]">
                <div className="card-3dl-subtle p-3">
                  <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                    <TrendingUp className="w-3.5 h-3.5 text-[var(--color-accent)]" />
                    <span>50% Reinvestimento</span>
                  </div>
                  <p className="text-lg font-bold text-[var(--text-main)] num-tabular mt-1">
                    {formatBRL(summary.totalReinvestmentFund)}
                  </p>
                </div>
                <div className="card-3dl-subtle p-3">
                  <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                    <PiggyBank className="w-3.5 h-3.5 text-emerald-400" />
                    <span>50% Caixa Reserva</span>
                  </div>
                  <p className="text-lg font-bold text-[var(--text-main)] num-tabular mt-1">
                    {formatBRL(summary.totalReserveCash)}
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 card-3dl p-5 space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                <Tag className="w-3.5 h-3.5 text-[var(--color-accent)]" />
                <span>Simulação de Descontos do Lote</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div
                  className={`p-3.5 rounded-xl border ${
                    summary.totalDiscount15Profit < -0.0001
                      ? 'bg-red-950/50 border-red-500/50'
                      : 'bg-[var(--bg-card-subtle)] border-[var(--border-subtle)]'
                  }`}
                >
                  <p className="text-xs font-semibold text-[var(--color-accent-soft)]">
                    Com 15% de Desconto
                  </p>
                  <p className="text-xl font-extrabold text-[var(--text-main)] num-tabular mt-1">
                    {formatBRL(summary.totalDiscount15Revenue)}
                  </p>
                  <p
                    className={`text-xs font-semibold num-tabular mt-1 ${
                      summary.totalDiscount15Profit < -0.0001
                        ? 'text-red-300'
                        : 'text-emerald-300'
                    }`}
                  >
                    Lucro líq.: {formatBRL(summary.totalDiscount15Profit)}
                  </p>
                </div>

                <div
                  className={`p-3.5 rounded-xl border ${
                    summary.isDiscount30BelowCost
                      ? 'bg-red-950/70 border-red-500/75 shadow-[0_0_16px_-4px_rgba(239,68,68,0.45)]'
                      : 'bg-[var(--bg-card-subtle)] border-[var(--border-subtle)]'
                  }`}
                >
                  <p
                    className={`text-xs font-semibold ${
                      summary.isDiscount30BelowCost
                        ? 'text-red-300'
                        : 'text-[var(--color-accent-soft)]'
                    }`}
                  >
                    Com 30% de Desconto
                  </p>
                  <p className="text-xl font-extrabold text-[var(--text-main)] num-tabular mt-1">
                    {formatBRL(summary.totalDiscount30Revenue)}
                  </p>
                  <p
                    className={`text-xs font-semibold num-tabular mt-1 ${
                      summary.isDiscount30BelowCost ? 'text-red-300' : 'text-emerald-300'
                    }`}
                  >
                    Lucro líq.: {formatBRL(summary.totalDiscount30Profit)}
                  </p>
                  {summary.isDiscount30BelowCost && (
                    <div className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-red-200 bg-red-600/35 px-2 py-1 rounded-lg">
                      <AlertTriangle className="w-3.5 h-3.5 text-red-300" />
                      <span>Abaixo do custo total!</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>
        </>
      )}

      {/* Modal Adicionar / Editar Peça no Lote */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveDraft}
            className="w-full sm:max-w-2xl max-h-[92dvh] flex flex-col bg-[var(--bg-card)] border border-[var(--border-strong)] rounded-t-3xl sm:rounded-2xl shadow-card overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between">
              <h3 className="text-base font-bold text-[var(--text-main)]">
                {editingId ? 'Editar Peça do Lote' : 'Nova Peça no Lote'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-2 rounded-xl hover:bg-[var(--bg-input)] text-[var(--text-muted)] hover:text-white cursor-pointer"
                aria-label="Fechar modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4">
              <ItemFormFields
                item={draftItem}
                onChange={(patch) => setDraftItem((prev) => ({ ...prev, ...patch }))}
                filaments={state.filaments}
                equipments={state.equipments}
                params={state.params}
                onOpenSettings={() => {
                  setModalOpen(false);
                  setActiveTab('settings');
                }}
              />
            </div>

            <div className="px-5 py-4 border-t border-[var(--border-subtle)] bg-[var(--bg-card-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1.5 text-xs num-tabular">
                <div className="flex items-center gap-4">
                  <div>
                    <span className="text-[var(--text-muted)] block">Total do Item</span>
                    <span className="text-lg font-extrabold text-[var(--text-main)]">
                      {formatBRL(draftPreview.plateFinalPrice)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[var(--text-muted)] block">Lucro Líq.</span>
                    <span
                      className={`text-sm font-bold ${
                        draftPreview.plateNetProfit < 0 ? 'text-red-300' : 'text-emerald-300'
                      }`}
                    >
                      {formatBRL(draftPreview.plateNetProfit)}
                    </span>
                  </div>
                </div>
                {draftPreview.piecesPerPlate > 1 && (
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-[var(--text-muted)]">
                    <span>
                      Valor por peça{draftPreview.isManualPrice ? ' (manual)' : ''}:{' '}
                      <strong className="text-[var(--text-main)]">
                        {formatBRL(draftPreview.finalPrice)}
                      </strong>
                    </span>
                    <span>•</span>
                    <span>
                      Custo por peça:{' '}
                      <strong className="text-[var(--text-main)]">
                        {formatBRL(draftPreview.totalUnitCost)}
                      </strong>
                    </span>
                  </div>
                )}
                {draftPreview.netProfit < -0.0001 && (
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-red-200 bg-red-600/25 border border-red-500/40 px-2 py-0.5 rounded-lg">
                    <AlertTriangle className="w-3.5 h-3.5 text-red-300 shrink-0" />
                    <span>Valor unitário abaixo do custo por peça!</span>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="btn-secondary-3dl flex-1 sm:flex-none"
                >
                  Cancelar
                </button>
                <button type="submit" className="btn-primary-3dl flex-1 sm:flex-none">
                  {editingId ? 'Salvar Alterações' : 'Adicionar ao Lote'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

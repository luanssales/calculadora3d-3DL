import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookmarkPlus,
  ChevronDown,
  ChevronUp,
  Copy,
  FileDown,
  FileText,
  Layers,
  PiggyBank,
  RotateCcw,
  ShieldCheck,
  Tag,
  TrendingUp,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { usePlan } from '../context/PlanContext';
import {
  formatBRL,
  formatBRLPrecise,
  formatHours,
  formatPercent,
  formatWeight,
} from '../utils/format';
import { exportQuotePDF } from '../utils/pdf';
import { calculateItemPricing } from '../utils/pricing';
import { buildWhatsAppMessage, copyTextToClipboard } from '../utils/whatsapp';
import { ItemFormFields } from './ItemFormFields';
import { FullLockBadge, PlanLockedBox } from './PlanGate';
import { PriceBar } from './PriceBar';

export const QuickQuoteTab: React.FC = () => {
  const {
    state,
    setActiveTab,
    updateQuickItem,
    resetQuickItem,
    setQuickClientName,
    sendQuickItemToBatch,
    sendToQuoteA4,
    saveQuoteToHistory,
    showToast,
  } = useApp();

  const { can, openUpgradeModal } = usePlan();
  const allowAdvanced = can('advancedPricingRules');
  const allowQuoteA4 = can('quoteA4WhiteLabel');
  const allowBatch = can('batchQuotes');

  const [detailsOpen, setDetailsOpen] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);

  const result = useMemo(
    () =>
      calculateItemPricing(
        state.quickItem,
        state.filaments,
        state.equipments,
        state.params,
        { enableAdvancedRules: allowAdvanced }
      ),
    [state.quickItem, state.filaments, state.equipments, state.params, allowAdvanced]
  );

  const isMultiPiece = result.piecesPerPlate > 1;

  const handleCopyWhatsApp = async () => {
    const message = buildWhatsAppMessage({
      title: state.quickItem.description,
      clientName: state.quickClientName,
      items: [{ input: state.quickItem, result }],
      company: state.company,
    });
    const ok = await copyTextToClipboard(message);
    if (ok) {
      showToast('Orçamento copiado para o WhatsApp!');
    } else {
      showToast('Não foi possível copiar automaticamente.', 'error');
    }
  };

  const handleExportPdf = async () => {
    if (!allowQuoteA4) {
      openUpgradeModal('quoteA4WhiteLabel');
      return;
    }
    try {
      setExportingPdf(true);
      await exportQuotePDF({
        title: state.quickItem.description || 'Orçamento Rápido 3D',
        clientName: state.quickClientName,
        items: [{ input: state.quickItem, result }],
        company: state.company,
      });
      showToast('PDF da proposta gerado com sucesso!');
    } catch {
      showToast('Erro ao gerar PDF.', 'error');
    } finally {
      setExportingPdf(false);
    }
  };

  const handleSaveHistory = () => {
    saveQuoteToHistory({
      type: 'quick',
      title: state.quickItem.description.trim() || 'Peça Sem Descrição',
      clientName: state.quickClientName,
      items: [state.quickItem],
    });
  };

  const handleSendToQuoteA4 = () => {
    sendToQuoteA4(
      [
        {
          description: state.quickItem.description.trim() || 'Peça 3D Personalizada',
          material: result.effectiveFilament?.name ?? '',
          color: (state.quickItem.color ?? '').trim(),
          quantity: result.piecesPerPlate,
          unitPrice: result.finalPrice,
          autoUnitPrice: result.autoFinalPrice,
          unitCost: result.totalUnitCost,
          isManualPrice: result.isManualPrice,
        },
      ],
      state.quickClientName
    );
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
      {/* Coluna Esquerda: Entradas */}
      <section className="lg:col-span-7 card-3dl p-4 sm:p-6 space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[var(--text-main)]">Orçamento Rápido</h2>
            <p className="text-xs text-[var(--text-muted)]">
              Cálculo instantâneo por peça ou mesa completa
            </p>
          </div>
          <button
            type="button"
            onClick={resetQuickItem}
            className="btn-secondary-3dl min-h-[38px] px-3 py-1.5 text-xs"
            title="Limpar campos"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Limpar
          </button>
        </div>

        <ItemFormFields
          item={state.quickItem}
          onChange={updateQuickItem}
          filaments={state.filaments}
          equipments={state.equipments}
          params={state.params}
          onOpenSettings={() => setActiveTab('settings')}
        />

        <div className="pt-2 border-t border-[var(--border-subtle)]">
          <label className="label-3dl" htmlFor="quick-client">
            Cliente (Opcional — usado no WhatsApp, A4 e PDF)
          </label>
          <input
            id="quick-client"
            type="text"
            value={state.quickClientName}
            onChange={(e) => setQuickClientName(e.target.value)}
            placeholder="Ex: João Silva / Empresa XYZ"
            className="input-3dl"
          />
        </div>
      </section>

      {/* Coluna Direita: Resultado ao Vivo */}
      <aside className="lg:col-span-5 space-y-4 lg:sticky lg:top-24">
        <div className="card-3dl p-5 sm:p-6 space-y-5 relative overflow-hidden">
          <div
            className="absolute -top-24 -right-24 w-48 h-48 rounded-full blur-3xl pointer-events-none"
            style={{ backgroundColor: 'var(--aura-top)' }}
          />

          {/* Cabeçalho de Preço */}
          <div className="relative space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--color-accent-soft)]">
                <span>Preço de Venda Final</span>
                {result.isManualPrice && (
                  <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide bg-amber-500/20 text-amber-200 border border-amber-400/40">
                    Manual
                  </span>
                )}
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--color-accent-soft)] num-tabular">
                {formatHours(result.timePerPieceH)} • {formatWeight(result.weightPerPieceG)}/un.
              </span>
            </div>

            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <div>
                <p className="text-4xl sm:text-[42px] font-extrabold tracking-tight text-[var(--text-main)] num-tabular leading-none">
                  {formatBRL(result.finalPrice)}
                </p>
                <p className="text-xs text-[var(--text-muted)] mt-1.5">
                  {isMultiPiece
                    ? `Valor por peça${result.isManualPrice ? ' (manual)' : ''} • Custo/un.: ${formatBRL(result.totalUnitCost)}`
                    : 'Valor unitário final'}
                </p>
                {result.isManualPrice && (
                  <div className="flex flex-wrap items-center gap-2 mt-1.5 text-[11px] num-tabular">
                    <span className="text-[var(--text-muted)]">
                      Auto: <strong className="text-[var(--text-main)]">{formatBRL(result.autoFinalPrice)}</strong>
                    </span>
                    <span className="text-[var(--text-dim)]">•</span>
                    <span
                      className={
                        result.netProfit < 0
                          ? 'text-red-300 font-semibold'
                          : 'text-emerald-300 font-semibold'
                      }
                    >
                      Margem real: {result.effectiveProfitMarginPercent.toFixed(1)}%
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQuickItem({ manualUnitPrice: null })}
                      className="text-[var(--color-accent-soft)] hover:text-white underline cursor-pointer"
                    >
                      Voltar ao automático
                    </button>
                  </div>
                )}
              </div>

              {isMultiPiece && (
                <div className="text-right px-3.5 py-2 rounded-xl bg-[var(--bg-input)] border border-[var(--border-strong)]">
                  <p className="text-[11px] uppercase tracking-wider text-[var(--color-accent-soft)]">
                    Total da Mesa ({result.piecesPerPlate}x)
                  </p>
                  <p className="text-xl font-bold text-[var(--text-main)] num-tabular">
                    {formatBRL(result.plateFinalPrice)}
                  </p>
                </div>
              )}
            </div>

            {result.netProfit < -0.0001 && (
              <div className="flex items-start gap-2.5 p-3 rounded-xl bg-red-950/70 border border-red-500/60 text-red-100 text-xs">
                <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="font-semibold">Valor unitário abaixo do custo unitário!</p>
                  <p className="text-red-200/90 mt-0.5 num-tabular">
                    Unitário: <strong>{formatBRL(result.finalPrice)}</strong> vs. Custo por peça:{' '}
                    <strong>{formatBRL(result.totalUnitCost)}</strong>.
                  </p>
                </div>
              </div>
            )}

            {result.isBelowMinOrderPlate && (
              <div className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-100 text-xs">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Abaixo do Pedido Mínimo Sugerido</p>
                  <p className="text-amber-200/90 mt-0.5">
                    O valor final está abaixo de{' '}
                    <span className="font-bold num-tabular">
                      {formatBRL(state.params.minOrderValue)}
                    </span>
                    . Considere ajustar o preço ou agrupar mais peças.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Barra visual: Custo vs. Taxas vs. Lucro */}
          <div className="pt-4 border-t border-[var(--border-subtle)]">
            <PriceBar
              cost={isMultiPiece ? result.plateTotalCost : result.totalUnitCost}
              fees={isMultiPiece ? result.plateMarketplaceFee : result.marketplaceFeeAmount}
              profit={isMultiPiece ? result.plateNetProfit : result.netProfit}
              total={isMultiPiece ? result.plateFinalPrice : result.finalPrice}
            />
          </div>

          {/* Divisão do Lucro 50/50 */}
          {allowAdvanced ? (
            <div className="grid grid-cols-2 gap-3">
              <div className="card-3dl-subtle p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-muted)]">
                  <TrendingUp className="w-3.5 h-3.5 text-[var(--color-accent)]" />
                  <span>50% Reinvestimento</span>
                </div>
                <p className="text-base font-bold text-[var(--text-main)] num-tabular mt-1">
                  {formatBRL(isMultiPiece ? result.plateReinvestmentFund : result.reinvestmentFund)}
                </p>
                {isMultiPiece && (
                  <p className="text-[11px] text-[var(--text-dim)] num-tabular">
                    {formatBRL(result.reinvestmentFund)}/un.
                  </p>
                )}
              </div>

              <div className="card-3dl-subtle p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-muted)]">
                  <PiggyBank className="w-3.5 h-3.5 text-emerald-400" />
                  <span>50% Caixa Reserva</span>
                </div>
                <p className="text-base font-bold text-[var(--text-main)] num-tabular mt-1">
                  {formatBRL(isMultiPiece ? result.plateReserveCash : result.reserveCash)}
                </p>
                {isMultiPiece && (
                  <p className="text-[11px] text-[var(--text-dim)] num-tabular">
                    {formatBRL(result.reserveCash)}/un.
                  </p>
                )}
              </div>
            </div>
          ) : (
            <PlanLockedBox
              feature="advancedPricingRules"
              title="Divisão 50/50 do Lucro Líquido"
              description="Separe automaticamente Fundo de Reinvestimento e Caixa Reserva na Versão Full."
            />
          )}

          {/* Descontos sobre o PREÇO DE VENDA FINAL */}
          {allowAdvanced ? (
            <div className="space-y-2.5 pt-2 border-t border-[var(--border-subtle)]">
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                <Tag className="w-3.5 h-3.5 text-[var(--color-accent)]" />
                <span>Descontos sobre o Preço Final</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div
                  className={`p-3 rounded-xl border ${
                    result.isDiscount15BelowCost
                      ? 'bg-red-950/50 border-red-500/50'
                      : 'bg-[var(--bg-card-subtle)] border-[var(--border-subtle)]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[var(--color-accent-soft)]">
                      15% OFF
                    </span>
                    <span className="text-sm font-bold text-[var(--text-main)] num-tabular">
                      {formatBRL(result.discount15Price)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between mt-1.5 text-xs">
                    <span className="text-[var(--text-muted)]">Lucro líq.:</span>
                    <span
                      className={`font-semibold num-tabular ${
                        result.isDiscount15BelowCost ? 'text-red-300' : 'text-emerald-300'
                      }`}
                    >
                      {formatBRL(result.discount15Profit)}
                    </span>
                  </div>
                  {isMultiPiece && (
                    <p className="text-[11px] text-[var(--text-dim)] mt-1 num-tabular">
                      Mesa: {formatBRL(result.plateDiscount15Price)}
                    </p>
                  )}
                </div>

                <div
                  className={`p-3 rounded-xl border ${
                    result.isDiscount30BelowCost
                      ? 'bg-red-950/70 border-red-500/75 shadow-[0_0_16px_-4px_rgba(239,68,68,0.45)]'
                      : 'bg-[var(--bg-card-subtle)] border-[var(--border-subtle)]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-xs font-semibold ${
                        result.isDiscount30BelowCost
                          ? 'text-red-300'
                          : 'text-[var(--color-accent-soft)]'
                      }`}
                    >
                      30% OFF
                    </span>
                    <span className="text-sm font-bold text-[var(--text-main)] num-tabular">
                      {formatBRL(result.discount30Price)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between mt-1.5 text-xs">
                    <span className="text-[var(--text-muted)]">Lucro líq.:</span>
                    <span
                      className={`font-semibold num-tabular ${
                        result.isDiscount30BelowCost ? 'text-red-300' : 'text-emerald-300'
                      }`}
                    >
                      {formatBRL(result.discount30Profit)}
                    </span>
                  </div>
                  {result.isDiscount30BelowCost ? (
                    <div className="mt-2 flex items-center gap-1 text-[11px] font-bold text-red-200 bg-red-600/35 px-2 py-1 rounded-lg">
                      <AlertTriangle className="w-3.5 h-3.5 text-red-300 shrink-0" />
                      <span>Abaixo do custo! Prejuízo</span>
                    </div>
                  ) : (
                    isMultiPiece && (
                      <p className="text-[11px] text-[var(--text-dim)] mt-1 num-tabular">
                        Mesa: {formatBRL(result.plateDiscount30Price)}
                      </p>
                    )
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="pt-2 border-t border-[var(--border-subtle)]">
              <PlanLockedBox
                feature="advancedPricingRules"
                title="Descontos Reais (15% e 30% OFF)"
                description="Simule descontos sobre o preço final com lucro restante e alerta de prejuízo na Versão Full."
              />
            </div>
          )}

          {/* Detalhamento Técnico (Acordeão) */}
          <div className="card-3dl-subtle overflow-hidden">
            <button
              type="button"
              onClick={() => setDetailsOpen((v) => !v)}
              className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-semibold text-[var(--color-accent-soft)] hover:bg-[var(--bg-card-hover)] transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[var(--color-accent)]" />
                Detalhamento Interno (Unitário)
              </span>
              {detailsOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>

            {detailsOpen && (
              <div className="px-3.5 pb-3.5 pt-2 border-t border-[var(--border-subtle)] space-y-1.5 text-xs num-tabular">
                <div className="flex justify-between text-[var(--text-muted)]">
                  <span>
                    Material ({formatWeight(result.weightPerPieceG)} ×{' '}
                    {formatBRLPrecise(result.costPerGram)}/g)
                  </span>
                  <span className="text-[var(--text-main)]">{formatBRL(result.materialCost)}</span>
                </div>
                <div className="flex justify-between text-[var(--text-muted)]">
                  <span>
                    Energia ({formatHours(result.timePerPieceH)} ×{' '}
                    {result.effectiveEquipment?.powerW ?? 0}W)
                  </span>
                  <span className="text-[var(--text-main)]">{formatBRL(result.energyCost)}</span>
                </div>
                <div className="flex justify-between text-[var(--text-muted)]">
                  <span>Depreciação ({formatBRL(result.depreciationPerHour)}/h)</span>
                  <span className="text-[var(--text-main)]">
                    {formatBRL(result.depreciationCost)}
                  </span>
                </div>
                <div className="flex justify-between text-[var(--text-muted)]">
                  <span>
                    Margem de Perda ({formatPercent(result.appliedLossPercent, 0)}
                    {result.longPrintLossTriggered ? ' • >7h' : ''})
                  </span>
                  <span className="text-[var(--text-main)]">{formatBRL(result.lossCost)}</span>
                </div>
                {result.extrasCost > 0 && (
                  <div className="flex justify-between text-[var(--text-muted)]">
                    <span>Extras (Emb. + M.O. + Acess.)</span>
                    <span className="text-[var(--text-main)]">{formatBRL(result.extrasCost)}</span>
                  </div>
                )}
                <div className="flex justify-between font-semibold text-[var(--text-main)] pt-1.5 border-t border-[var(--border-subtle)]">
                  <span>Custo Total Unitário</span>
                  <span>{formatBRL(result.totalUnitCost)}</span>
                </div>
                {result.marketplaceFeePercent > 0 && (
                  <div className="flex justify-between text-amber-200">
                    <span>Taxa Marketplace ({formatPercent(result.marketplaceFeePercent, 1)})</span>
                    <span>{formatBRL(result.marketplaceFeeAmount)}</span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Ações Principais */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleSendToQuoteA4}
              className="btn-primary-3dl w-full sm:col-span-2"
            >
              <FileText className="w-4 h-4" />
              Gerar Orçamento A4
              {!allowQuoteA4 && <FullLockBadge />}
            </button>

            <button
              type="button"
              onClick={handleCopyWhatsApp}
              className="btn-whatsapp-3dl w-full"
            >
              <Copy className="w-4 h-4" />
              Copiar p/ WhatsApp
            </button>

            <button
              type="button"
              onClick={handleExportPdf}
              disabled={exportingPdf}
              className="btn-secondary-3dl w-full disabled:opacity-60"
            >
              <FileDown className="w-4 h-4 text-[var(--color-accent)]" />
              {exportingPdf ? 'Gerando PDF...' : 'Exportar PDF'}
              {!allowQuoteA4 && <FullLockBadge />}
            </button>

            <button
              type="button"
              onClick={handleSaveHistory}
              className="btn-secondary-3dl w-full"
            >
              <BookmarkPlus className="w-4 h-4 text-[var(--color-accent)]" />
              Salvar no Histórico
            </button>

            <button
              type="button"
              onClick={sendQuickItemToBatch}
              className="btn-secondary-3dl w-full"
            >
              <Layers className="w-4 h-4 text-[var(--color-accent)]" />
              Enviar para Lote
              {!allowBatch && <FullLockBadge />}
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
};

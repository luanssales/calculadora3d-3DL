import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Clock,
  Lock,
  Minus,
  Package,
  Plus,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { usePlan } from '../context/PlanContext';
import type { Equipment, Filament, GlobalParams, QuoteItemInput } from '../types';
import { formatBRL, formatBRLPrecise } from '../utils/format';
import { getEquipmentDepreciationPerHour, getFilamentCostPerGram } from '../utils/pricing';
import { ColorCombobox } from './ColorCombobox';
import { FullLockBadge } from './PlanGate';

interface ItemFormFieldsProps {
  item: QuoteItemInput;
  onChange: (patch: Partial<QuoteItemInput>) => void;
  filaments: Filament[];
  equipments: Equipment[];
  params: GlobalParams;
  onOpenSettings?: () => void;
}

const MARGIN_PRESETS = [50, 100, 150, 200];

function parseNumericInput(raw: string): number {
  if (raw.trim() === '') return 0;
  const normalized = raw.replace(',', '.');
  const parsed = Number(normalized);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

export const ItemFormFields: React.FC<ItemFormFieldsProps> = ({
  item,
  onChange,
  filaments,
  equipments,
  params,
  onOpenSettings,
}) => {
  const { state, saveColorMemory, removeSavedColor } = useApp();
  const { can, openUpgradeModal } = usePlan();
  const allowAdvanced = can('advancedPricingRules');

  const hasAnyExtras =
    item.packagingCost > 0 ||
    item.laborCost > 0 ||
    item.accessoriesCost > 0 ||
    (allowAdvanced && item.marketplaceFeePercent > 0);

  const [extrasOpen, setExtrasOpen] = useState(hasAnyExtras);

  const filamentLocked =
    params.applyMode === 'global_all' || params.applyMode === 'global_filament';
  const equipmentLocked =
    params.applyMode === 'global_all' || params.applyMode === 'global_equipment';

  const effectiveFilamentId = filamentLocked ? params.defaultFilamentId : item.filamentId;
  const effectiveEquipmentId = equipmentLocked ? params.defaultEquipmentId : item.equipmentId;

  const totalHours = item.printHours + item.printMinutes / 60;
  const isLongPrint = totalHours > 7;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
        <div className="sm:col-span-7">
          <label className="label-3dl" htmlFor={`desc-${item.id}`}>
            Descrição da Peça
          </label>
          <input
            id={`desc-${item.id}`}
            type="text"
            value={item.description}
            onChange={(e) => onChange({ description: e.target.value })}
            placeholder="Ex: Suporte de Controle, Chaveiro Logo, Vaso..."
            className="input-3dl"
          />
        </div>

        <div className="sm:col-span-5">
          <label className="label-3dl" htmlFor={`color-${item.id}`}>
            Cor (Opcional)
          </label>
          <ColorCombobox
            id={`color-${item.id}`}
            value={item.color ?? ''}
            onChange={(nextColor) => onChange({ color: nextColor })}
            savedColors={state.savedColors}
            onSaveColor={saveColorMemory}
            onRemoveSavedColor={removeSavedColor}
            placeholder="Ex: Preto, Branco..."
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label
              className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]"
              htmlFor={`fil-${item.id}`}
            >
              Filamento
            </label>
            {filamentLocked && (
              <button
                type="button"
                onClick={onOpenSettings}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--color-accent-soft)] hover:text-white"
                title="Definido pelo Modo Global nas Configurações"
              >
                <Lock className="w-3 h-3" />
                Global
              </button>
            )}
          </div>
          <select
            id={`fil-${item.id}`}
            value={effectiveFilamentId}
            disabled={filamentLocked}
            onChange={(e) => onChange({ filamentId: e.target.value })}
            className={`select-3dl ${filamentLocked ? 'opacity-70 cursor-not-allowed' : ''}`}
          >
            {filaments.map((f) => (
              <option key={f.id} value={f.id} className="bg-[#111118] text-white">
                {f.name} ({formatBRLPrecise(getFilamentCostPerGram(f))}/g)
              </option>
            ))}
          </select>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label
              className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]"
              htmlFor={`eq-${item.id}`}
            >
              Equipamento
            </label>
            {equipmentLocked && (
              <button
                type="button"
                onClick={onOpenSettings}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--color-accent-soft)] hover:text-white"
                title="Definido pelo Modo Global nas Configurações"
              >
                <Lock className="w-3 h-3" />
                Global
              </button>
            )}
          </div>
          <select
            id={`eq-${item.id}`}
            value={effectiveEquipmentId}
            disabled={equipmentLocked}
            onChange={(e) => onChange({ equipmentId: e.target.value })}
            className={`select-3dl ${equipmentLocked ? 'opacity-70 cursor-not-allowed' : ''}`}
          >
            {equipments.map((eq) => (
              <option key={eq.id} value={eq.id} className="bg-[#111118] text-white">
                {eq.name} ({eq.powerW}W •{' '}
                {formatBRL(getEquipmentDepreciationPerHour(eq, params.depreciationLifeHours))}/h)
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label className="label-3dl" htmlFor={`weight-${item.id}`}>
            Peso Total da Mesa (g)
          </label>
          <div className="relative">
            <input
              id={`weight-${item.id}`}
              type="number"
              inputMode="decimal"
              min="0"
              step="0.1"
              value={item.plateWeightG || ''}
              onChange={(e) => onChange({ plateWeightG: parseNumericInput(e.target.value) })}
              placeholder="0"
              className="input-3dl pr-10 num-tabular"
            />
            <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-[var(--text-dim)]">
              g
            </span>
          </div>
        </div>

        <div>
          <label className="label-3dl" htmlFor={`pieces-${item.id}`}>
            Peças na Mesa
          </label>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Diminuir peças na mesa"
              onClick={() =>
                onChange({ piecesPerPlate: Math.max(1, (item.piecesPerPlate || 1) - 1) })
              }
              className="w-12 h-[46px] rounded-xl bg-[var(--bg-input)] border border-[var(--border-subtle)] hover:border-[var(--color-accent)] flex items-center justify-center text-[var(--text-main)] active:scale-95 transition-all shrink-0 cursor-pointer"
            >
              <Minus className="w-4 h-4" />
            </button>
            <input
              id={`pieces-${item.id}`}
              type="number"
              inputMode="numeric"
              min="1"
              step="1"
              value={item.piecesPerPlate || 1}
              onChange={(e) =>
                onChange({
                  piecesPerPlate: Math.max(1, Math.floor(parseNumericInput(e.target.value)) || 1),
                })
              }
              className="input-3dl text-center font-semibold num-tabular"
            />
            <button
              type="button"
              aria-label="Aumentar peças na mesa"
              onClick={() => onChange({ piecesPerPlate: (item.piecesPerPlate || 1) + 1 })}
              className="w-12 h-[46px] rounded-xl bg-[var(--bg-input)] border border-[var(--border-subtle)] hover:border-[var(--color-accent)] flex items-center justify-center text-[var(--text-main)] active:scale-95 transition-all shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)] inline-flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-[var(--color-accent)]" />
            Tempo de Impressão da Mesa
          </span>
          {isLongPrint &&
            (allowAdvanced ? (
              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/20 text-amber-200 border border-amber-400/35">
                &gt; 7h: perda mín. 10%
              </span>
            ) : (
              <button
                type="button"
                onClick={() => openUpgradeModal('advancedPricingRules')}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/15 text-amber-200 border border-amber-400/35 hover:border-amber-300 cursor-pointer"
                title="Regra automática de perda mínima de 10% acima de 7h (Versão Full)"
              >
                <Lock className="w-3 h-3" />
                &gt; 7h (Full)
              </button>
            ))}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="relative">
            <input
              id={`hours-${item.id}`}
              aria-label="Horas de impressão"
              type="number"
              inputMode="numeric"
              min="0"
              step="1"
              value={item.printHours || ''}
              onChange={(e) =>
                onChange({ printHours: Math.floor(parseNumericInput(e.target.value)) })
              }
              placeholder="0"
              className="input-3dl pr-12 num-tabular"
            />
            <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-[var(--text-dim)]">
              h
            </span>
          </div>

          <div className="relative">
            <input
              id={`minutes-${item.id}`}
              aria-label="Minutos de impressão"
              type="number"
              inputMode="numeric"
              min="0"
              max="59"
              step="1"
              value={item.printMinutes || ''}
              onChange={(e) => {
                const raw = Math.floor(parseNumericInput(e.target.value));
                onChange({ printMinutes: Math.min(59, raw) });
              }}
              placeholder="0"
              className="input-3dl pr-14 num-tabular"
            />
            <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-[var(--text-dim)]">
              min
            </span>
          </div>
        </div>
      </div>

      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
          <label
            className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)] inline-flex items-center gap-1.5"
            htmlFor={`margin-${item.id}`}
          >
            <Sparkles className="w-3.5 h-3.5 text-[var(--color-accent)]" />
            Margem de Lucro (%)
          </label>
          <div className="flex items-center gap-1">
            {MARGIN_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => onChange({ profitMarginPercent: preset })}
                className={`px-2 py-1 rounded-lg text-xs font-semibold num-tabular transition-all cursor-pointer ${
                  item.profitMarginPercent === preset
                    ? 'bg-[var(--color-primary)] text-white border border-[var(--color-accent)]'
                    : 'bg-[var(--bg-input)] text-[var(--text-muted)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                }`}
              >
                {preset}%
              </button>
            ))}
          </div>
        </div>
        <div className="relative">
          <input
            id={`margin-${item.id}`}
            type="number"
            inputMode="decimal"
            min="0"
            step="5"
            value={item.profitMarginPercent || ''}
            onChange={(e) => onChange({ profitMarginPercent: parseNumericInput(e.target.value) })}
            placeholder="100"
            className="input-3dl pr-10 font-semibold num-tabular"
          />
          <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-[var(--color-accent)]">
            %
          </span>
        </div>
      </div>

      {/* Preço Final / Manual (Opcional) */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
          <label
            className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)] inline-flex items-center gap-1.5"
            htmlFor={`manual-price-${item.id}`}
          >
            <span>Preço Final / Manual (R$)</span>
            {typeof item.manualUnitPrice === 'number' && item.manualUnitPrice > 0 && (
              <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide bg-amber-500/20 text-amber-200 border border-amber-400/40">
                Manual
              </span>
            )}
          </label>
          {typeof item.manualUnitPrice === 'number' && item.manualUnitPrice > 0 && (
            <button
              type="button"
              onClick={() => onChange({ manualUnitPrice: null })}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--color-accent-soft)] hover:text-white cursor-pointer"
              title="Limpar preço manual e voltar ao cálculo automático"
            >
              <RotateCcw className="w-3 h-3" />
              Voltar ao automático
            </button>
          )}
        </div>
        <div className="relative">
          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-[var(--text-dim)]">
            R$
          </span>
          <input
            id={`manual-price-${item.id}`}
            type="number"
            inputMode="decimal"
            min="0"
            step="0.5"
            value={
              typeof item.manualUnitPrice === 'number' && item.manualUnitPrice > 0
                ? item.manualUnitPrice
                : ''
            }
            onChange={(e) => {
              const raw = e.target.value.trim();
              if (!raw) {
                onChange({ manualUnitPrice: null });
                return;
              }
              const parsed = parseNumericInput(raw);
              onChange({ manualUnitPrice: parsed > 0 ? parsed : null });
            }}
            placeholder="Automático (opcional — recalcula lucro e margem)"
            className="input-3dl pl-10 font-semibold num-tabular"
          />
        </div>
      </div>

      {/* Custos Extras */}
      <div className="card-3dl-subtle overflow-hidden">
        <button
          type="button"
          onClick={() => setExtrasOpen((v) => !v)}
          className="w-full px-4 py-3 flex items-center justify-between gap-2 text-left hover:bg-[var(--bg-card-hover)] transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Package className="w-4 h-4 text-[var(--color-accent)] shrink-0" />
            <span className="text-sm font-medium text-[var(--text-main)]">
              Custos Extras & Taxas
            </span>
            {hasAnyExtras && (
              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--color-primary)] text-white">
                Ativo
              </span>
            )}
          </div>
          {extrasOpen ? (
            <ChevronUp className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
          )}
        </button>

        {extrasOpen && (
          <div className="px-4 pb-4 pt-2 border-t border-[var(--border-subtle)] grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="label-3dl" htmlFor={`pack-${item.id}`}>
                Embalagem / Etiqueta (R$)
              </label>
              <input
                id={`pack-${item.id}`}
                type="number"
                inputMode="decimal"
                min="0"
                step="0.5"
                value={item.packagingCost || ''}
                onChange={(e) => onChange({ packagingCost: parseNumericInput(e.target.value) })}
                placeholder="0,00"
                className="input-3dl num-tabular"
              />
            </div>

            <div>
              <label className="label-3dl" htmlFor={`labor-${item.id}`}>
                Mão de obra / Pós-proc. (R$)
              </label>
              <input
                id={`labor-${item.id}`}
                type="number"
                inputMode="decimal"
                min="0"
                step="0.5"
                value={item.laborCost || ''}
                onChange={(e) => onChange({ laborCost: parseNumericInput(e.target.value) })}
                placeholder="0,00"
                className="input-3dl num-tabular"
              />
            </div>

            <div>
              <label className="label-3dl" htmlFor={`acc-${item.id}`}>
                Acessórios / Hardware (R$)
              </label>
              <input
                id={`acc-${item.id}`}
                type="number"
                inputMode="decimal"
                min="0"
                step="0.5"
                value={item.accessoriesCost || ''}
                onChange={(e) => onChange({ accessoriesCost: parseNumericInput(e.target.value) })}
                placeholder="0,00"
                className="input-3dl num-tabular"
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label
                  className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]"
                  htmlFor={`fee-${item.id}`}
                >
                  Taxa Marketplace / Maquininha (%)
                </label>
                {!allowAdvanced && <FullLockBadge />}
              </div>
              {allowAdvanced ? (
                <div className="relative">
                  <input
                    id={`fee-${item.id}`}
                    type="number"
                    inputMode="decimal"
                    min="0"
                    max="99"
                    step="0.5"
                    value={item.marketplaceFeePercent || ''}
                    onChange={(e) =>
                      onChange({
                        marketplaceFeePercent: Math.min(99, parseNumericInput(e.target.value)),
                      })
                    }
                    placeholder="0"
                    className="input-3dl pr-10 num-tabular"
                  />
                  <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-amber-300">
                    %
                  </span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => openUpgradeModal('advancedPricingRules')}
                  className="input-3dl flex items-center justify-between gap-2 text-left text-xs text-amber-200/90 border-dashed border-amber-400/40 hover:border-amber-300 cursor-pointer"
                >
                  <span className="inline-flex items-center gap-1.5 truncate">
                    <Lock className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    Taxas de venda na Versão Full
                  </span>
                  <span className="font-semibold text-[var(--color-accent-soft)] shrink-0">
                    Liberar
                  </span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

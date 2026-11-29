import React from 'react';
import { formatBRL, formatPercent } from '../utils/format';

interface PriceBarProps {
  cost: number;
  fees: number;
  profit: number;
  total: number;
}

export const PriceBar: React.FC<PriceBarProps> = ({ cost, fees, profit, total }) => {
  const safeTotal = total > 0 ? total : 1;
  const costPct = total > 0 ? Math.max(0, Math.min(100, (cost / safeTotal) * 100)) : 0;
  const feesPct = total > 0 ? Math.max(0, Math.min(100 - costPct, (fees / safeTotal) * 100)) : 0;
  const profitPct = total > 0 ? Math.max(0, 100 - costPct - feesPct) : 0;

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Composição do Preço
        </span>
        <span className="text-[var(--text-muted)] num-tabular">100%</span>
      </div>

      {/* Barra segmentada */}
      <div className="h-3.5 w-full rounded-full bg-[var(--bg-input)] border border-[var(--border-subtle)] overflow-hidden flex">
        {costPct > 0 && (
          <div
            style={{ width: `${costPct}%` }}
            className="h-full bg-indigo-500 transition-all duration-300"
            title={`Custo: ${formatBRL(cost)} (${formatPercent(costPct)})`}
          />
        )}
        {feesPct > 0 && (
          <div
            style={{ width: `${feesPct}%` }}
            className="h-full bg-amber-400 transition-all duration-300"
            title={`Taxas: ${formatBRL(fees)} (${formatPercent(feesPct)})`}
          />
        )}
        {profitPct > 0 && (
          <div
            style={{
              width: `${profitPct}%`,
              background: 'linear-gradient(90deg, var(--color-primary), var(--color-accent))',
            }}
            className="h-full transition-all duration-300"
            title={`Lucro: ${formatBRL(profit)} (${formatPercent(profitPct)})`}
          />
        )}
      </div>

      {/* Legenda */}
      <div className="grid grid-cols-3 gap-2 text-xs">
        <div className="flex items-start gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 mt-0.5 shrink-0" />
          <div className="min-w-0">
            <p className="text-[var(--text-muted)] leading-tight">Custo</p>
            <p className="font-semibold text-[var(--text-main)] num-tabular truncate">
              {formatBRL(cost)}
            </p>
            <p className="text-[11px] text-[var(--text-dim)] num-tabular">
              {formatPercent(costPct)}
            </p>
          </div>
        </div>

        <div className="flex items-start gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-400 mt-0.5 shrink-0" />
          <div className="min-w-0">
            <p className="text-[var(--text-muted)] leading-tight">Taxas</p>
            <p className="font-semibold text-[var(--text-main)] num-tabular truncate">
              {formatBRL(fees)}
            </p>
            <p className="text-[11px] text-[var(--text-dim)] num-tabular">
              {formatPercent(feesPct)}
            </p>
          </div>
        </div>

        <div className="flex items-start gap-1.5">
          <span
            className="w-2.5 h-2.5 rounded-full mt-0.5 shrink-0"
            style={{ backgroundColor: 'var(--color-accent)' }}
          />
          <div className="min-w-0">
            <p className="text-[var(--text-muted)] leading-tight">Lucro</p>
            <p className="font-semibold text-emerald-300 num-tabular truncate">
              {formatBRL(profit)}
            </p>
            <p className="text-[11px] text-[var(--text-dim)] num-tabular">
              {formatPercent(profitPct)}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

import React, { useMemo, useState } from 'react';
import {
  Check,
  FileText,
  Palette,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { usePlan } from '../context/PlanContext';
import type { AppThemeColors } from '../types';
import { resolveA4Theme } from '../utils/a4Theme';
import { APP_THEME_PRESETS } from '../utils/appTheme';
import { OtaUpdateCard } from './OtaUpdateCard';
import { PlanGateCard, PlanStatusCard } from './PlanGate';

const COLOR_FIELDS: {
  key: keyof Pick<AppThemeColors, 'bgMain' | 'bgCard' | 'primary' | 'accent' | 'textMain'>;
  label: string;
  hint: string;
}[] = [
  { key: 'bgMain', label: 'Fundo Principal', hint: 'Plano de fundo geral do app' },
  { key: 'bgCard', label: 'Fundo dos Cards', hint: 'Superfície de cards e painéis' },
  { key: 'primary', label: 'Cor Primária (Botões)', hint: 'Botões principais e aba ativa' },
  { key: 'accent', label: 'Cor de Destaque / Neon', hint: 'Bordas, foco, brilho e badges' },
  { key: 'textMain', label: 'Cor do Texto Principal', hint: 'Títulos, valores e alto contraste' },
];

export const CustomizationTab: React.FC = () => {
  const {
    state,
    setActiveTab,
    selectAppTheme,
    updateAppThemeColors,
    saveCustomAppTheme,
    deleteCustomAppTheme,
    resetAppThemeTo3DL,
  } = useApp();

  const { can } = usePlan();
  const [newThemeName, setNewThemeName] = useState('');
  const { activeThemeId, colors, savedThemes } = state.appTheme;
  const a4PreviewTheme = useMemo(() => resolveA4Theme(state.appTheme), [state.appTheme]);

  const handleSaveTheme = (e: React.FormEvent) => {
    e.preventDefault();
    if (saveCustomAppTheme(newThemeName)) {
      setNewThemeName('');
    }
  };

  if (!can('customThemes')) {
    return (
      <div className="space-y-6">
        <PlanGateCard feature="customThemes" />
        <PlanStatusCard />
        <OtaUpdateCard />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Cabeçalho da Aba */}
      <section className="card-3dl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[var(--primary-soft-bg)] border border-[var(--border-strong)] flex items-center justify-center shrink-0">
            <Palette className="w-5 h-5 text-[var(--color-accent-soft)]" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-[var(--text-main)]">
              Customização de Temas e Cores
            </h2>
            <p className="text-xs sm:text-sm text-[var(--text-muted)]">
              Personalize todo o aplicativo e a folha A4 em tempo real — salvo offline e incluído no Backup JSON.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={resetAppThemeTo3DL}
          className="btn-secondary-3dl"
        >
          <RotateCcw className="w-4 h-4 text-[var(--color-accent)]" />
          Restaurar Padrão 3DL
        </button>
      </section>

      {/* A) TEMAS PRONTOS + TEMAS SALVOS PELO USUÁRIO */}
      <section className="card-3dl p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-[var(--text-main)]">
              Temas Prontos {savedThemes.length > 0 && `& Meus Temas (${savedThemes.length})`}
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              Clique em qualquer card para aplicar instantaneamente no aplicativo inteiro.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {APP_THEME_PRESETS.map((preset) => {
            const isSelected = activeThemeId === preset.id;
            const dots = [
              preset.colors.bgMain,
              preset.colors.bgCard,
              preset.colors.primary,
              preset.colors.accent,
              preset.colors.textMain,
            ];

            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => selectAppTheme(preset.id)}
                className={`group p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-[var(--bg-card-hover)] border-[var(--color-accent)] shadow-glow-sm'
                    : 'bg-[var(--bg-card-subtle)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                }`}
              >
                {/* Faixa degradê de preview */}
                <div
                  className="h-3 w-full rounded-full mb-3"
                  style={{
                    background: `linear-gradient(90deg, ${preset.colors.primary} 0%, ${preset.colors.accent} 100%)`,
                  }}
                />

                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-[var(--text-main)] leading-tight">
                      {preset.name}
                    </p>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">{preset.subtitle}</p>
                  </div>
                  {isSelected && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-[var(--color-primary)] text-white shrink-0">
                      <Check className="w-3 h-3 stroke-[3]" />
                      Ativo
                    </span>
                  )}
                </div>

                {/* Bolinhas de preview das 5 cores */}
                <div className="flex items-center gap-2 mt-3.5 pt-3 border-t border-[var(--border-subtle)]">
                  {dots.map((hex, i) => (
                    <span
                      key={i}
                      title={hex}
                      className="w-5 h-5 rounded-full border border-white/25 shadow-sm"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                  <span className="ml-auto text-[11px] font-mono text-[var(--text-dim)] uppercase">
                    {preset.colors.primary}
                  </span>
                </div>
              </button>
            );
          })}

          {/* Temas salvos pelo usuário */}
          {savedThemes.map((saved) => {
            const isSelected = activeThemeId === saved.id;
            const dots = [
              saved.colors.bgMain,
              saved.colors.bgCard,
              saved.colors.primary,
              saved.colors.accent,
              saved.colors.textMain,
            ];

            return (
              <div
                key={saved.id}
                className={`p-4 rounded-2xl border transition-all flex flex-col justify-between ${
                  isSelected
                    ? 'bg-[var(--bg-card-hover)] border-[var(--color-accent)] shadow-glow-sm'
                    : 'bg-[var(--bg-card-subtle)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => selectAppTheme(saved.id)}
                  className="text-left w-full cursor-pointer"
                >
                  <div
                    className="h-3 w-full rounded-full mb-3"
                    style={{
                      background: `linear-gradient(90deg, ${saved.colors.primary} 0%, ${saved.colors.accent} 100%)`,
                    }}
                  />
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[var(--text-main)] truncate">
                        {saved.name}
                      </p>
                      <p className="text-xs text-[var(--color-accent-soft)] mt-0.5">
                        Tema Personalizado
                      </p>
                    </div>
                    {isSelected && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-[var(--color-primary)] text-white shrink-0">
                        <Check className="w-3 h-3 stroke-[3]" />
                        Ativo
                      </span>
                    )}
                  </div>
                </button>

                <div className="flex items-center justify-between gap-2 mt-3.5 pt-3 border-t border-[var(--border-subtle)]">
                  <div className="flex items-center gap-1.5">
                    {dots.map((hex, i) => (
                      <span
                        key={i}
                        title={hex}
                        className="w-5 h-5 rounded-full border border-white/25"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                  <div className="flex items-center gap-1.5">
                    {!isSelected && (
                      <button
                        type="button"
                        onClick={() => selectAppTheme(saved.id)}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[var(--color-primary)] text-white hover:bg-[var(--color-primary-hover)] cursor-pointer"
                      >
                        Aplicar
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => deleteCustomAppTheme(saved.id)}
                      aria-label={`Excluir tema ${saved.name}`}
                      title="Excluir tema salvo"
                      className="p-1.5 rounded-lg bg-red-950/50 hover:bg-red-700/70 text-red-300 hover:text-white transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* B) EDITOR COMPLETO DE CORES + SALVAR COMO TEMA */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section className="lg:col-span-7 card-3dl p-5 sm:p-6 space-y-5">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[var(--color-accent)]" />
            <div>
              <h3 className="text-base font-bold text-[var(--text-main)]">
                Editor Completo de Cores (Personalização Livre)
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                Ajuste qualquer cor individualmente e veja o resultado em tempo real.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {COLOR_FIELDS.map(({ key, label, hint }) => (
              <div key={key} className="card-3dl-subtle p-3.5 space-y-2">
                <div>
                  <label className="label-3dl mb-0.5" htmlFor={`color-${key}`}>
                    {label}
                  </label>
                  <p className="text-[11px] text-[var(--text-dim)]">{hint}</p>
                </div>
                <div className="flex items-center gap-2.5">
                  <input
                    id={`color-${key}`}
                    type="color"
                    value={colors[key]}
                    onChange={(e) => updateAppThemeColors({ [key]: e.target.value })}
                    className="w-12 h-11 rounded-xl bg-[var(--bg-input)] border border-[var(--border-subtle)] p-1 cursor-pointer shrink-0"
                  />
                  <input
                    type="text"
                    aria-label={`Código hex de ${label}`}
                    value={colors[key]}
                    onChange={(e) => updateAppThemeColors({ [key]: e.target.value })}
                    className="input-3dl min-h-[44px] py-2 font-mono text-sm uppercase"
                  />
                </div>
              </div>
            ))}

            {/* Cor do Destaque da Folha A4 + Checkbox de Sincronização */}
            <div className="card-3dl-subtle p-3.5 space-y-2.5 sm:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <label className="label-3dl mb-0.5" htmlFor="color-a4Accent">
                    Cor do Destaque da Folha A4
                  </label>
                  <p className="text-[11px] text-[var(--text-dim)]">
                    Define o degradê superior, cabeçalho da tabela, totais e QR Code da folha A4 e PDF.
                  </p>
                </div>

                <label className="inline-flex items-center gap-2 cursor-pointer select-none px-3 py-1.5 rounded-xl bg-[var(--bg-input)] border border-[var(--border-subtle)]">
                  <input
                    type="checkbox"
                    checked={colors.syncA4WithAppPrimary}
                    onChange={(e) =>
                      updateAppThemeColors({
                        syncA4WithAppPrimary: e.target.checked,
                        a4Accent: e.target.checked ? colors.primary : colors.a4Accent,
                      })
                    }
                    className="w-4 h-4 accent-[var(--color-accent)] rounded cursor-pointer"
                  />
                  <span className="text-xs font-medium text-[var(--text-main)]">
                    Usar mesma cor primária do app na Folha A4
                  </span>
                </label>
              </div>

              <div className="flex items-center gap-2.5">
                <input
                  id="color-a4Accent"
                  type="color"
                  disabled={colors.syncA4WithAppPrimary}
                  value={colors.syncA4WithAppPrimary ? colors.primary : colors.a4Accent}
                  onChange={(e) => updateAppThemeColors({ a4Accent: e.target.value })}
                  className={`w-12 h-11 rounded-xl bg-[var(--bg-input)] border border-[var(--border-subtle)] p-1 shrink-0 ${
                    colors.syncA4WithAppPrimary ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
                  }`}
                />
                <input
                  type="text"
                  disabled={colors.syncA4WithAppPrimary}
                  aria-label="Código hex da cor da Folha A4"
                  value={colors.syncA4WithAppPrimary ? colors.primary : colors.a4Accent}
                  onChange={(e) => updateAppThemeColors({ a4Accent: e.target.value })}
                  className={`input-3dl min-h-[44px] py-2 font-mono text-sm uppercase ${
                    colors.syncA4WithAppPrimary ? 'opacity-60 cursor-not-allowed' : ''
                  }`}
                />
              </div>
            </div>
          </div>
        </section>

        {/* Coluna Direita: Salvar como Tema + Mini Preview da Folha A4 */}
        <aside className="lg:col-span-5 space-y-5">
          <form onSubmit={handleSaveTheme} className="card-3dl p-5 space-y-4">
            <div>
              <h3 className="text-base font-bold text-[var(--text-main)]">Salvar como Tema</h3>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Guarde sua combinação atual na lista de temas prontos para reutilizar quando quiser.
              </p>
            </div>

            <div>
              <label className="label-3dl" htmlFor="save-theme-name">
                Nome do Tema
              </label>
              <input
                id="save-theme-name"
                type="text"
                value={newThemeName}
                onChange={(e) => setNewThemeName(e.target.value)}
                placeholder="Ex: Meu Estúdio"
                className="input-3dl"
              />
            </div>

            <button type="submit" className="btn-primary-3dl w-full">
              <Save className="w-4 h-4" />
              Salvar Tema
            </button>
          </form>

          {/* Mini Preview da Paleta na Folha A4 */}
          <div className="card-3dl p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Preview Rápido na Folha A4
              </span>
              <button
                type="button"
                onClick={() => setActiveTab('quote')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-accent-soft)] hover:underline cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                Abrir A4
              </button>
            </div>

            <div className="rounded-xl bg-white overflow-hidden border border-[var(--border-subtle)] shadow-md">
              <div
                className="h-2 w-full"
                style={{
                  background: `linear-gradient(90deg, ${a4PreviewTheme.primary} 0%, ${a4PreviewTheme.secondary} 100%)`,
                }}
              />
              <div className="p-4 space-y-3 text-[#18181B]">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p
                      className="text-sm font-extrabold"
                      style={{ color: a4PreviewTheme.darkTitle }}
                    >
                      {state.company.name || 'Seu Estúdio 3D'}
                    </p>
                    <p className="text-[11px] text-[#71717A]">Proposta Executiva A4</p>
                  </div>
                  <span
                    className="px-2.5 py-1 rounded-lg text-[10px] font-extrabold border"
                    style={{
                      backgroundColor: a4PreviewTheme.tintBg,
                      borderColor: a4PreviewTheme.tintBorder,
                      color: a4PreviewTheme.primary,
                    }}
                  >
                    ORÇAMENTO
                  </span>
                </div>

                <div
                  className="h-6 rounded-md px-2.5 flex items-center justify-between text-[10px] font-bold text-white"
                  style={{ backgroundColor: a4PreviewTheme.darkTitle }}
                >
                  <span>DESCRIÇÃO DO ITEM</span>
                  <span>TOTAL</span>
                </div>

                <div
                  className="rounded-lg px-3 py-2 flex items-center justify-between text-white text-xs font-bold"
                  style={{
                    background: `linear-gradient(90deg, ${a4PreviewTheme.primary} 0%, ${a4PreviewTheme.secondary} 100%)`,
                  }}
                >
                  <span>TOTAL FINAL</span>
                  <span className="num-tabular">R$ 149,90</span>
                </div>
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* Licença & Simulador de Plano + Atualização do App (OTA Android) */}
      <PlanStatusCard />
      <OtaUpdateCard />
    </div>
  );
};

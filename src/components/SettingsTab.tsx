import React, { useRef, useState } from 'react';
import {
  Building2,
  Cpu,
  Crown,
  Database,
  Disc3,
  Download,
  Edit3,
  Lock,
  Plus,
  RotateCcw,
  Sliders,
  Trash2,
  Upload,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { usePlan } from '../context/PlanContext';
import { APPLY_MODE_OPTIONS } from '../data/defaults';
import type { Equipment, Filament } from '../types';
import { formatBRL, formatBRLPrecise } from '../utils/format';
import { getEquipmentDepreciationPerHour, getFilamentCostPerGram } from '../utils/pricing';
import { OtaUpdateCard } from './OtaUpdateCard';
import { FullLockBadge, PlanStatusCard } from './PlanGate';

type SettingsSection = 'params' | 'filaments' | 'equipments' | 'company';

function parseNum(raw: string): number {
  if (raw.trim() === '') return 0;
  const n = Number(raw.replace(',', '.'));
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

export const SettingsTab: React.FC = () => {
  const {
    state,
    updateCompany,
    updateParams,
    addFilament,
    updateFilament,
    deleteFilament,
    addEquipment,
    updateEquipment,
    deleteEquipment,
    exportBackup,
    importBackup,
    resetAllDefaults,
    showToast,
  } = useApp();

  const { policy, can, canAddFilament, canAddEquipment, openUpgradeModal } = usePlan();
  const maxFilaments = policy.limits.maxFilaments;
  const maxEquipments = policy.limits.maxEquipments;
  const filamentLimitReached = !canAddFilament(state.filaments.length);
  const equipmentLimitReached = !canAddEquipment(state.equipments.length);
  const allowBackup = can('jsonBackup');
  const allowAdvanced = can('advancedPricingRules');

  const [section, setSection] = useState<SettingsSection>('params');

  const [editingFilId, setEditingFilId] = useState<string | null>(null);
  const [filName, setFilName] = useState('');
  const [filWeight, setFilWeight] = useState('1000');
  const [filPrice, setFilPrice] = useState('110');

  const [editingEqId, setEditingEqId] = useState<string | null>(null);
  const [eqName, setEqName] = useState('');
  const [eqPower, setEqPower] = useState('350');
  const [eqValue, setEqValue] = useState('4000');
  const [eqUseFixed, setEqUseFixed] = useState(false);
  const [eqFixedDep, setEqFixedDep] = useState('1');

  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSubmitFilament = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingFilId && filamentLimitReached) {
      openUpgradeModal('unlimitedCatalog');
      return;
    }
    const name = filName.trim();
    const spoolWeightG = parseNum(filWeight);
    const spoolPrice = parseNum(filPrice);
    if (!name || spoolWeightG <= 0) {
      showToast('Informe o nome e o peso do rolo (> 0g).', 'warning');
      return;
    }

    if (editingFilId) {
      updateFilament(editingFilId, { name, spoolWeightG, spoolPrice });
      setEditingFilId(null);
    } else {
      addFilament({ name, spoolWeightG, spoolPrice });
    }
    setFilName('');
    setFilWeight('1000');
    setFilPrice('100');
  };

  const startEditFilament = (fil: Filament) => {
    setEditingFilId(fil.id);
    setFilName(fil.name);
    setFilWeight(String(fil.spoolWeightG));
    setFilPrice(String(fil.spoolPrice));
  };

  const handleSubmitEquipment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEqId && equipmentLimitReached) {
      openUpgradeModal('unlimitedCatalog');
      return;
    }
    const name = eqName.trim();
    const powerW = parseNum(eqPower);
    const machineValue = parseNum(eqValue);
    const fixedDepreciationPerHour = parseNum(eqFixedDep);
    if (!name) {
      showToast('Informe o nome do equipamento.', 'warning');
      return;
    }

    const payload = {
      name,
      powerW,
      machineValue,
      useFixedDepreciation: eqUseFixed,
      fixedDepreciationPerHour,
    };

    if (editingEqId) {
      updateEquipment(editingEqId, payload);
      setEditingEqId(null);
    } else {
      addEquipment(payload);
    }
    setEqName('');
    setEqPower('350');
    setEqValue('4000');
    setEqUseFixed(false);
    setEqFixedDep('1');
  };

  const startEditEquipment = (eq: Equipment) => {
    setEditingEqId(eq.id);
    setEqName(eq.name);
    setEqPower(String(eq.powerW));
    setEqValue(String(eq.machineValue));
    setEqUseFixed(eq.useFixedDepreciation);
    setEqFixedDep(String(eq.fixedDepreciationPerHour));
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        importBackup(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const SECTIONS: {
    id: SettingsSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'params', label: 'Parâmetros Globais', icon: Sliders },
    {
      id: 'filaments',
      label:
        maxFilaments !== null
          ? `Filamentos (${state.filaments.length}/${maxFilaments})`
          : `Filamentos (${state.filaments.length})`,
      icon: Disc3,
    },
    {
      id: 'equipments',
      label:
        maxEquipments !== null
          ? `Equipamentos (${state.equipments.length}/${maxEquipments})`
          : `Equipamentos (${state.equipments.length})`,
      icon: Cpu,
    },
    { id: 'company', label: '3DL, Licença, Backup & OTA', icon: Building2 },
  ];

  const previewAutoDep =
    state.params.depreciationLifeHours > 0
      ? parseNum(eqValue) / state.params.depreciationLifeHours
      : 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {SECTIONS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setSection(id)}
            className={`inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
              section === id ? 'pill-active' : 'pill-inactive'
            }`}
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* A) PARÂMETROS GLOBAIS */}
      {section === 'params' && (
        <section className="card-3dl p-5 sm:p-6 space-y-6">
          <div>
            <h2 className="text-lg font-bold text-[var(--text-main)]">
              Parâmetros Globais de Cálculo
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Todas as alterações são salvas automaticamente e aplicadas em tempo real.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="label-3dl" htmlFor="param-energy">
                Taxa de Energia (R$/kWh)
              </label>
              <input
                id="param-energy"
                type="number"
                inputMode="decimal"
                min="0"
                step="0.01"
                value={state.params.energyRate}
                onChange={(e) => updateParams({ energyRate: parseNum(e.target.value) })}
                className="input-3dl num-tabular"
              />
            </div>

            <div>
              <label className="label-3dl" htmlFor="param-life">
                Vida Útil Depreciação (Horas)
              </label>
              <input
                id="param-life"
                type="number"
                inputMode="numeric"
                min="1"
                step="100"
                value={state.params.depreciationLifeHours}
                onChange={(e) =>
                  updateParams({
                    depreciationLifeHours: Math.max(1, parseNum(e.target.value)),
                  })
                }
                className="input-3dl num-tabular"
              />
              <p className="text-[11px] text-[var(--text-dim)] mt-1 num-tabular">
                Ex: R$ 4.000 ÷ {state.params.depreciationLifeHours}h ={' '}
                {formatBRL(4000 / Math.max(1, state.params.depreciationLifeHours))}/h
              </p>
            </div>

            <div>
              <label className="label-3dl" htmlFor="param-loss">
                Margem de Perda / Falha (%)
              </label>
              <input
                id="param-loss"
                type="number"
                inputMode="decimal"
                min="0"
                step="1"
                value={state.params.lossMarginPercent}
                onChange={(e) => updateParams({ lossMarginPercent: parseNum(e.target.value) })}
                className="input-3dl num-tabular"
              />
              <p className="text-[11px] text-[var(--text-dim)] mt-1 flex items-center flex-wrap gap-1">
                {allowAdvanced ? (
                  'Impressões > 7h aplicam no mínimo 10%.'
                ) : (
                  <>
                    <span>Regra automática &gt; 7h (mín. 10%) na Versão Full.</span>
                    <FullLockBadge />
                  </>
                )}
              </p>
            </div>

            <div>
              <label className="label-3dl" htmlFor="param-min">
                Pedido Mínimo Sugerido (R$)
              </label>
              <input
                id="param-min"
                type="number"
                inputMode="decimal"
                min="0"
                step="1"
                value={state.params.minOrderValue}
                onChange={(e) => updateParams({ minOrderValue: parseNum(e.target.value) })}
                className="input-3dl num-tabular"
              />
              <p className="text-[11px] text-[var(--text-dim)] mt-1">
                Exibe alerta se o preço final ficar abaixo.
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-[var(--border-subtle)] space-y-3">
            <div>
              <h3 className="text-sm font-bold text-[var(--text-main)]">Modo de Aplicação</h3>
              <p className="text-xs text-[var(--text-muted)]">
                Define se filamento e equipamento são padronizados globalmente ou escolhidos item a item.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {APPLY_MODE_OPTIONS.map((opt) => {
                const selected = state.params.applyMode === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => updateParams({ applyMode: opt.value })}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                      selected
                        ? 'bg-[var(--primary-soft-bg)] border-[var(--color-accent)]'
                        : 'bg-[var(--bg-card-subtle)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <p className="text-sm font-bold text-[var(--text-main)]">{opt.label}</p>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">{opt.description}</p>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div>
                <label className="label-3dl" htmlFor="default-fil">
                  Filamento Padrão / Global
                </label>
                <select
                  id="default-fil"
                  value={state.params.defaultFilamentId}
                  onChange={(e) => updateParams({ defaultFilamentId: e.target.value })}
                  className="select-3dl"
                >
                  {state.filaments.map((f) => (
                    <option key={f.id} value={f.id} className="bg-[#111118]">
                      {f.name} ({formatBRLPrecise(getFilamentCostPerGram(f))}/g)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="label-3dl" htmlFor="default-eq">
                  Equipamento Padrão / Global
                </label>
                <select
                  id="default-eq"
                  value={state.params.defaultEquipmentId}
                  onChange={(e) => updateParams({ defaultEquipmentId: e.target.value })}
                  className="select-3dl"
                >
                  {state.equipments.map((eq) => (
                    <option key={eq.id} value={eq.id} className="bg-[#111118]">
                      {eq.name} ({eq.powerW}W)
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* B) FILAMENTOS (CRUD) */}
      {section === 'filaments' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form onSubmit={handleSubmitFilament} className="lg:col-span-5 card-3dl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[var(--text-main)]">
                {editingFilId ? 'Editar Filamento' : 'Novo Filamento'}
              </h2>
              {maxFilaments !== null && (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/20 text-amber-200 border border-amber-400/35 num-tabular">
                  {state.filaments.length}/{maxFilaments} Free
                </span>
              )}
            </div>

            {!editingFilId && filamentLimitReached && (
              <div className="p-3.5 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-100 text-xs space-y-2.5">
                <div className="flex items-start gap-2">
                  <Lock className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                  <p>
                    A Versão Teste (Free) permite adicionar até{' '}
                    <strong>{maxFilaments} filamentos</strong>. Você ainda pode editar ou excluir os
                    itens existentes, ou liberar cadastros ilimitados na Versão Full.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openUpgradeModal('unlimitedCatalog')}
                  className="btn-primary-3dl w-full min-h-[38px] text-xs"
                >
                  <Crown className="w-3.5 h-3.5" />
                  Desbloquear Filamentos Ilimitados
                </button>
              </div>
            )}

            <div>
              <label className="label-3dl" htmlFor="fil-name">
                Nome do Filamento
              </label>
              <input
                id="fil-name"
                type="text"
                value={filName}
                onChange={(e) => setFilName(e.target.value)}
                placeholder="Ex: PLA Silk, PETG Preto, TPU..."
                disabled={!editingFilId && filamentLimitReached}
                className="input-3dl disabled:opacity-55 disabled:cursor-not-allowed"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label-3dl" htmlFor="fil-weight">
                  Peso do Rolo (g)
                </label>
                <input
                  id="fil-weight"
                  type="number"
                  inputMode="numeric"
                  min="1"
                  step="50"
                  value={filWeight}
                  onChange={(e) => setFilWeight(e.target.value)}
                  disabled={!editingFilId && filamentLimitReached}
                  className="input-3dl num-tabular disabled:opacity-55 disabled:cursor-not-allowed"
                  required
                />
              </div>

              <div>
                <label className="label-3dl" htmlFor="fil-price">
                  Preço do Rolo (R$)
                </label>
                <input
                  id="fil-price"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="0.5"
                  value={filPrice}
                  onChange={(e) => setFilPrice(e.target.value)}
                  disabled={!editingFilId && filamentLimitReached}
                  className="input-3dl num-tabular disabled:opacity-55 disabled:cursor-not-allowed"
                  required
                />
              </div>
            </div>

            <div className="card-3dl-subtle p-3 flex items-center justify-between text-xs">
              <span className="text-[var(--text-muted)]">Custo automático por grama:</span>
              <span className="text-sm font-bold text-[var(--color-accent-soft)] num-tabular">
                {formatBRLPrecise(
                  parseNum(filWeight) > 0 ? parseNum(filPrice) / parseNum(filWeight) : 0
                )}
                /g
              </span>
            </div>

            <div className="flex gap-2">
              {!editingFilId && filamentLimitReached ? (
                <button
                  type="button"
                  onClick={() => openUpgradeModal('unlimitedCatalog')}
                  className="btn-secondary-3dl flex-1"
                >
                  <Lock className="w-4 h-4 text-amber-300" />
                  Limite Free atingido
                  <FullLockBadge />
                </button>
              ) : (
                <button type="submit" className="btn-primary-3dl flex-1">
                  <Plus className="w-4 h-4" />
                  {editingFilId ? 'Salvar Alterações' : 'Adicionar Filamento'}
                </button>
              )}
              {editingFilId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingFilId(null);
                    setFilName('');
                    setFilWeight('1000');
                    setFilPrice('110');
                  }}
                  className="btn-secondary-3dl"
                >
                  Cancelar
                </button>
              )}
            </div>
          </form>

          <section className="lg:col-span-7 card-3dl p-5 space-y-3">
            <h3 className="text-base font-bold text-[var(--text-main)]">Filamentos Cadastrados</h3>
            <div className="space-y-2.5">
              {state.filaments.map((fil) => (
                <div
                  key={fil.id}
                  className="card-3dl-subtle p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-[var(--text-main)] truncate">{fil.name}</p>
                    <p className="text-xs text-[var(--text-muted)] num-tabular mt-0.5">
                      Rolo {fil.spoolWeightG}g • {formatBRL(fil.spoolPrice)} •{' '}
                      <span className="text-[var(--color-accent-soft)] font-semibold">
                        {formatBRLPrecise(getFilamentCostPerGram(fil))}/g
                      </span>
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => startEditFilament(fil)}
                      className="p-2.5 rounded-xl bg-[var(--bg-card)] hover:bg-[var(--color-primary)] text-[var(--color-accent-soft)] hover:text-white transition-colors cursor-pointer"
                      aria-label={`Editar ${fil.name}`}
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteFilament(fil.id)}
                      className="p-2.5 rounded-xl bg-red-950/50 hover:bg-red-700/70 text-red-300 hover:text-white transition-colors cursor-pointer"
                      aria-label={`Excluir ${fil.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* C) EQUIPAMENTOS (CRUD) */}
      {section === 'equipments' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form onSubmit={handleSubmitEquipment} className="lg:col-span-5 card-3dl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[var(--text-main)]">
                {editingEqId ? 'Editar Equipamento' : 'Novo Equipamento'}
              </h2>
              {maxEquipments !== null && (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/20 text-amber-200 border border-amber-400/35 num-tabular">
                  {state.equipments.length}/{maxEquipments} Free
                </span>
              )}
            </div>

            {!editingEqId && equipmentLimitReached && (
              <div className="p-3.5 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-100 text-xs space-y-2.5">
                <div className="flex items-start gap-2">
                  <Lock className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                  <p>
                    A Versão Teste (Free) permite adicionar até{' '}
                    <strong>{maxEquipments} impressoras</strong>. Você ainda pode editar ou excluir
                    os itens existentes, ou liberar cadastros ilimitados na Versão Full.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openUpgradeModal('unlimitedCatalog')}
                  className="btn-primary-3dl w-full min-h-[38px] text-xs"
                >
                  <Crown className="w-3.5 h-3.5" />
                  Desbloquear Impressoras Ilimitadas
                </button>
              </div>
            )}

            <div>
              <label className="label-3dl" htmlFor="eq-name">
                Nome da Impressora
              </label>
              <input
                id="eq-name"
                type="text"
                value={eqName}
                onChange={(e) => setEqName(e.target.value)}
                placeholder="Ex: Bambu A1 Combo, K1C, Ender 3..."
                disabled={!editingEqId && equipmentLimitReached}
                className="input-3dl disabled:opacity-55 disabled:cursor-not-allowed"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label-3dl" htmlFor="eq-power">
                  Potência (W)
                </label>
                <input
                  id="eq-power"
                  type="number"
                  inputMode="numeric"
                  min="0"
                  step="10"
                  value={eqPower}
                  onChange={(e) => setEqPower(e.target.value)}
                  disabled={!editingEqId && equipmentLimitReached}
                  className="input-3dl num-tabular disabled:opacity-55 disabled:cursor-not-allowed"
                  required
                />
              </div>

              <div>
                <label className="label-3dl" htmlFor="eq-value">
                  Valor Máquina (R$)
                </label>
                <input
                  id="eq-value"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="50"
                  value={eqValue}
                  onChange={(e) => setEqValue(e.target.value)}
                  disabled={!editingEqId && equipmentLimitReached}
                  className="input-3dl num-tabular disabled:opacity-55 disabled:cursor-not-allowed"
                  required
                />
              </div>
            </div>

            <div className="card-3dl-subtle p-3.5 space-y-3">
              <label className="flex items-center gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={eqUseFixed}
                  disabled={!editingEqId && equipmentLimitReached}
                  onChange={(e) => setEqUseFixed(e.target.checked)}
                  className="w-4 h-4 accent-[var(--color-accent)] rounded cursor-pointer disabled:opacity-55"
                />
                <span className="text-xs font-medium text-[var(--text-main)]">
                  Digitar depreciação fixa por hora (manual)
                </span>
              </label>

              {eqUseFixed ? (
                <div>
                  <label className="label-3dl" htmlFor="eq-fixed-dep">
                    Depreciação Fixa (R$/h)
                  </label>
                  <input
                    id="eq-fixed-dep"
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="0.1"
                    value={eqFixedDep}
                    disabled={!editingEqId && equipmentLimitReached}
                    onChange={(e) => setEqFixedDep(e.target.value)}
                    className="input-3dl num-tabular disabled:opacity-55 disabled:cursor-not-allowed"
                  />
                </div>
              ) : (
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[var(--text-muted)]">
                    Automática (Valor ÷ {state.params.depreciationLifeHours}h):
                  </span>
                  <span className="text-sm font-bold text-[var(--color-accent-soft)] num-tabular">
                    {formatBRL(previewAutoDep)}/h
                  </span>
                </div>
              )}
            </div>

            <div className="flex gap-2">
              {!editingEqId && equipmentLimitReached ? (
                <button
                  type="button"
                  onClick={() => openUpgradeModal('unlimitedCatalog')}
                  className="btn-secondary-3dl flex-1"
                >
                  <Lock className="w-4 h-4 text-amber-300" />
                  Limite Free atingido
                  <FullLockBadge />
                </button>
              ) : (
                <button type="submit" className="btn-primary-3dl flex-1">
                  <Plus className="w-4 h-4" />
                  {editingEqId ? 'Salvar Alterações' : 'Adicionar Equipamento'}
                </button>
              )}
              {editingEqId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingEqId(null);
                    setEqName('');
                    setEqPower('350');
                    setEqValue('4000');
                    setEqUseFixed(false);
                    setEqFixedDep('1');
                  }}
                  className="btn-secondary-3dl"
                >
                  Cancelar
                </button>
              )}
            </div>
          </form>

          <section className="lg:col-span-7 card-3dl p-5 space-y-3">
            <h3 className="text-base font-bold text-[var(--text-main)]">
              Equipamentos Cadastrados
            </h3>
            <div className="space-y-2.5">
              {state.equipments.map((eq) => {
                const depH = getEquipmentDepreciationPerHour(
                  eq,
                  state.params.depreciationLifeHours
                );
                return (
                  <div
                    key={eq.id}
                    className="card-3dl-subtle p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-bold text-[var(--text-main)] truncate">{eq.name}</p>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[var(--primary-soft-bg)] text-[var(--color-accent-soft)]">
                          {eq.useFixedDepreciation ? 'Fixo/h' : 'Auto'}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--text-muted)] num-tabular mt-0.5">
                        {eq.powerW}W • Máquina {formatBRL(eq.machineValue)} •{' '}
                        <span className="text-[var(--color-accent-soft)] font-semibold">
                          {formatBRL(depH)}/h
                        </span>
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEditEquipment(eq)}
                        className="p-2.5 rounded-xl bg-[var(--bg-card)] hover:bg-[var(--color-primary)] text-[var(--color-accent-soft)] hover:text-white transition-colors cursor-pointer"
                        aria-label={`Editar ${eq.name}`}
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteEquipment(eq.id)}
                        className="p-2.5 rounded-xl bg-red-950/50 hover:bg-red-700/70 text-red-300 hover:text-white transition-colors cursor-pointer"
                        aria-label={`Excluir ${eq.name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* D) DADOS DA EMPRESA, BACKUP JSON & ATUALIZAÇÃO OTA */}
      {section === 'company' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <section className="lg:col-span-7 card-3dl p-5 sm:p-6 space-y-4">
            <div>
              <h2 className="text-base font-bold text-[var(--text-main)]">
                Dados da Empresa (3DL)
              </h2>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Exibidos no cabeçalho, na mensagem de WhatsApp, no Orçamento A4 e na proposta em PDF.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="label-3dl" htmlFor="comp-name">
                  Nome da Empresa
                </label>
                <input
                  id="comp-name"
                  type="text"
                  value={state.company.name}
                  onChange={(e) => updateCompany({ name: e.target.value })}
                  className="input-3dl"
                />
              </div>

              <div>
                <label className="label-3dl" htmlFor="comp-owner">
                  Responsável
                </label>
                <input
                  id="comp-owner"
                  type="text"
                  value={state.company.owner}
                  onChange={(e) => updateCompany({ owner: e.target.value })}
                  className="input-3dl"
                />
              </div>

              <div>
                <label className="label-3dl" htmlFor="comp-whatsapp">
                  WhatsApp
                </label>
                <input
                  id="comp-whatsapp"
                  type="text"
                  value={state.company.whatsapp}
                  onChange={(e) => updateCompany({ whatsapp: e.target.value })}
                  className="input-3dl"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="label-3dl" htmlFor="comp-insta">
                  Instagram
                </label>
                <input
                  id="comp-insta"
                  type="text"
                  value={state.company.instagram}
                  onChange={(e) => updateCompany({ instagram: e.target.value })}
                  className="input-3dl"
                />
              </div>
            </div>
          </section>

          <section className="lg:col-span-5 card-3dl p-5 sm:p-6 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <Database className="w-5 h-5 text-[var(--color-accent)] shrink-0" />
                <div>
                  <h2 className="text-base font-bold text-[var(--text-main)]">
                    Backup Offline (JSON)
                  </h2>
                  <p className="text-xs text-[var(--text-muted)]">
                    Inclui cadastros, histórico, Meus Dados A4, temas personalizados e sua chave de
                    licença Full.
                  </p>
                </div>
              </div>
              {!allowBackup && <FullLockBadge />}
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={allowBackup ? exportBackup : () => openUpgradeModal('jsonBackup')}
                className="btn-primary-3dl w-full"
              >
                <Download className="w-4 h-4" />
                Exportar Backup JSON
                {!allowBackup && <FullLockBadge />}
              </button>

              <button
                type="button"
                onClick={() =>
                  allowBackup ? fileInputRef.current?.click() : openUpgradeModal('jsonBackup')
                }
                className="btn-secondary-3dl w-full"
              >
                <Upload className="w-4 h-4 text-[var(--color-accent)]" />
                Importar Backup JSON
                {!allowBackup && <FullLockBadge />}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleFileImport}
                className="hidden"
              />
            </div>

            <div className="pt-4 border-t border-[var(--border-subtle)] space-y-2">
              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="btn-danger-3dl w-full"
                >
                  <RotateCcw className="w-4 h-4" />
                  Restaurar Padrões 3DL
                </button>
              ) : (
                <div className="p-3 rounded-xl bg-red-950/60 border border-red-500/45 space-y-2.5">
                  <p className="text-xs text-red-100">
                    Tem certeza? Isso apagará cadastros personalizados, temas e histórico local.
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        resetAllDefaults();
                        setConfirmReset(false);
                      }}
                      className="btn-danger-3dl flex-1 text-xs"
                    >
                      Confirmar Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="btn-secondary-3dl flex-1 text-xs min-h-[40px]"
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>
          </div>

          <PlanStatusCard />
          <OtaUpdateCard />
        </div>
      )}
    </div>
  );
};

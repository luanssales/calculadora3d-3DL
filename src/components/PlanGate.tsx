import React, { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Crown,
  ExternalLink,
  KeyRound,
  Lock,
  Shield,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import {
  buildUpgradeWhatsAppUrl,
  FEATURE_UPGRADE_COPY,
  PLAN_POLICIES,
  type PlanFeatureKey,
  type PlanMode,
} from '../config/planConfig';
import { useApp } from '../context/AppContext';
import { usePlan } from '../context/PlanContext';
import { formatDateTime } from '../utils/format';

export const FullLockBadge: React.FC<{ className?: string }> = ({ className = '' }) => (
  <span
    className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-amber-500/20 text-amber-200 border border-amber-400/40 ${className}`}
  >
    <Lock className="w-2.5 h-2.5" />
    Full
  </span>
);

interface PlanGateCardProps {
  feature: PlanFeatureKey;
}

export const PlanGateCard: React.FC<PlanGateCardProps> = ({ feature }) => {
  const { openUpgradeModal } = usePlan();
  const copy = FEATURE_UPGRADE_COPY[feature];

  return (
    <section className="card-3dl p-6 sm:p-8 max-w-2xl mx-auto text-center space-y-5">
      <div className="w-14 h-14 mx-auto rounded-2xl bg-[var(--primary-soft-bg)] border border-[var(--color-accent)] flex items-center justify-center shadow-glow-sm">
        <Crown className="w-7 h-7 text-[var(--color-accent-soft)]" />
      </div>

      <div className="space-y-2">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-amber-500/20 text-amber-200 border border-amber-400/40">
          <Lock className="w-3.5 h-3.5" />
          Recurso da Versão Completa (Full)
        </span>
        <h2 className="text-xl sm:text-2xl font-extrabold text-[var(--text-main)]">
          {copy.title}
        </h2>
        <p className="text-sm text-[var(--text-muted)] max-w-xl mx-auto">{copy.summary}</p>
      </div>

      <ul className="card-3dl-subtle p-4 sm:p-5 text-left space-y-2.5 max-w-xl mx-auto">
        {copy.bullets.map((bullet, idx) => (
          <li key={idx} className="flex items-start gap-2.5 text-xs sm:text-sm text-[var(--text-main)]">
            <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>{bullet}</span>
          </li>
        ))}
      </ul>

      <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
        <button
          type="button"
          onClick={() => openUpgradeModal(feature)}
          className="btn-primary-3dl px-5"
        >
          <Sparkles className="w-4 h-4" />
          Desbloquear Versão Full
        </button>

        <a
          href={buildUpgradeWhatsAppUrl(feature)}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-whatsapp-3dl px-5"
        >
          Falar no WhatsApp 3DL
          <ExternalLink className="w-4 h-4" />
        </a>
      </div>
    </section>
  );
};

interface PlanLockedBoxProps {
  feature: PlanFeatureKey;
  title: string;
  description: string;
}

export const PlanLockedBox: React.FC<PlanLockedBoxProps> = ({
  feature,
  title,
  description,
}) => {
  const { openUpgradeModal } = usePlan();

  return (
    <button
      type="button"
      onClick={() => openUpgradeModal(feature)}
      className="w-full text-left card-3dl-subtle p-3.5 border-dashed border-[var(--border-strong)] hover:border-[var(--color-accent)] transition-all flex items-center justify-between gap-3 cursor-pointer group"
    >
      <div className="min-w-0 space-y-0.5">
        <div className="flex items-center gap-2">
          <Lock className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          <p className="text-xs font-bold text-[var(--text-main)]">{title}</p>
          <FullLockBadge />
        </div>
        <p className="text-[11px] text-[var(--text-muted)]">{description}</p>
      </div>
      <span className="shrink-0 text-xs font-semibold text-[var(--color-accent-soft)] group-hover:underline">
        Liberar
      </span>
    </button>
  );
};

export const PlanFreeTopBar: React.FC = () => {
  const { isFree, isDevBuild, openUpgradeModal, setDevPreviewPlan } = usePlan();
  if (!isFree) return null;

  return (
    <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 pt-3">
      <div className="rounded-2xl px-4 py-2.5 bg-amber-500/15 border border-amber-400/40 text-amber-100 flex flex-wrap items-center justify-between gap-2.5 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <Crown className="w-4 h-4 text-amber-300 shrink-0" />
          <span className="truncate">
            <strong>Versão Teste (Free):</strong> cálculo unitário básico liberado (até 2 filamentos
            e 2 impressoras).
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => openUpgradeModal()}
            className="btn-primary-3dl min-h-[32px] px-3 py-1 text-xs"
          >
            Desbloquear Full
          </button>
          {isDevBuild && (
            <button
              type="button"
              onClick={() => setDevPreviewPlan('dev_open')}
              className="btn-secondary-3dl min-h-[32px] px-2.5 py-1 text-xs"
            >
              Voltar p/ Dev
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export const PlanUpgradeModal: React.FC = () => {
  const {
    upgradeModalOpen,
    upgradeModalFeature,
    closeUpgradeModal,
    activateLicense,
  } = usePlan();
  const { showToast } = useApp();

  const [keyInput, setKeyInput] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!upgradeModalOpen) return null;

  const copy = upgradeModalFeature
    ? FEATURE_UPGRADE_COPY[upgradeModalFeature]
    : {
        title: 'Versão Completa (Full) — Calculadora 3DL',
        summary:
          'Desbloqueie todos os recursos profissionais de precificação FDM, Lotes, Orçamento A4 White-Label com QR Code, Temas e Backup JSON.',
        bullets: [
          'Cadastros ilimitados de filamentos e impressoras',
          'Orçamento em Lote / múltiplos itens consolidados',
          'Orçamento A4 White-Label com logo própria, QR Code e PDF limpo',
          'Regras avançadas (>7h, taxas, lucro 50/50, descontos 15%/30%)',
          'Temas personalizados, editor livre de cores e Backup JSON',
        ],
      };

  const handleSubmitKey = (e: React.FormEvent) => {
    e.preventDefault();
    const res = activateLicense(keyInput);
    if (res.ok) {
      setKeyInput('');
      setErrorMsg(null);
      showToast(res.message, 'success');
    } else {
      setErrorMsg(res.message);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Desbloquear Versão Completa"
    >
      <div className="w-full sm:max-w-lg max-h-[92dvh] flex flex-col bg-[var(--bg-card)] border border-[var(--color-accent)] rounded-t-3xl sm:rounded-2xl shadow-card overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[var(--primary-soft-bg)] border border-[var(--color-accent)] flex items-center justify-center">
              <Crown className="w-4 h-4 text-[var(--color-accent-soft)]" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[var(--text-main)]">
                Desbloquear Versão Full
              </h3>
              <p className="text-[11px] text-[var(--text-muted)]">
                3DL — Soluções em Impressão 3D
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeUpgradeModal}
            aria-label="Fechar janela de upgrade"
            className="p-2 rounded-xl hover:bg-[var(--bg-input)] text-[var(--text-muted)] hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          <div className="space-y-1">
            <h4 className="text-sm font-bold text-[var(--text-main)]">{copy.title}</h4>
            <p className="text-xs text-[var(--text-muted)]">{copy.summary}</p>
          </div>

          <ul className="card-3dl-subtle p-3.5 space-y-2">
            {copy.bullets.map((b, i) => (
              <li key={i} className="flex items-start gap-2 text-xs text-[var(--text-main)]">
                <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                <span>{b}</span>
              </li>
            ))}
          </ul>

          <a
            href={buildUpgradeWhatsAppUrl(upgradeModalFeature ?? undefined)}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-whatsapp-3dl w-full"
          >
            Adquirir Licença Full pelo WhatsApp
            <ExternalLink className="w-4 h-4" />
          </a>

          <form
            onSubmit={handleSubmitKey}
            className="pt-3 border-t border-[var(--border-subtle)] space-y-2.5"
          >
            <label className="label-3dl flex items-center gap-1.5" htmlFor="license-modal-input">
              <KeyRound className="w-3.5 h-3.5 text-[var(--color-accent)]" />
              Já tem uma chave de licença Full?
            </label>
            <div className="flex gap-2">
              <input
                id="license-modal-input"
                type="text"
                value={keyInput}
                onChange={(e) => {
                  setKeyInput(e.target.value);
                  setErrorMsg(null);
                }}
                placeholder="3DL-XXXX-XXXX-XXXX"
                className="input-3dl font-mono text-sm uppercase flex-1"
              />
              <button type="submit" className="btn-primary-3dl shrink-0">
                Ativar
              </button>
            </div>
            {errorMsg && <p className="text-xs text-red-300">{errorMsg}</p>}
          </form>
        </div>
      </div>
    </div>
  );
};

export const PlanStatusCard: React.FC = () => {
  const {
    buildPlan,
    effectivePlan,
    isDevBuild,
    policy,
    license,
    activateLicense,
    deactivateLicense,
    setDevPreviewPlan,
  } = usePlan();
  const { showToast } = useApp();

  const [keyInput, setKeyInput] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleActivate = (e: React.FormEvent) => {
    e.preventDefault();
    const res = activateLicense(keyInput);
    if (res.ok) {
      setKeyInput('');
      setErrorMsg(null);
      showToast(res.message, 'success');
    } else {
      setErrorMsg(res.message);
    }
  };

  const DEV_MODES: { mode: PlanMode; label: string }[] = [
    { mode: 'dev_open', label: 'dev_open (Liberado)' },
    { mode: 'free', label: 'free (Teste)' },
    { mode: 'full', label: 'full (Completa)' },
  ];

  return (
    <section className="card-3dl p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-[var(--primary-soft-bg)] border border-[var(--border-strong)] flex items-center justify-center shrink-0">
            <Shield className="w-5 h-5 text-[var(--color-accent-soft)]" />
          </div>
          <div>
            <h3 className="text-base font-bold text-[var(--text-main)]">
              Plano & Licença da Calculadora 3DL
            </h3>
            <p className="text-xs text-[var(--text-muted)]">{policy.description}</p>
          </div>
        </div>

        <span
          className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border ${
            effectivePlan === 'free'
              ? 'bg-amber-500/20 text-amber-200 border-amber-400/40'
              : effectivePlan === 'full'
                ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40'
                : 'bg-[var(--primary-soft-bg)] text-[var(--color-accent-soft)] border-[var(--color-accent)]'
          }`}
        >
          {policy.label}
        </span>
      </div>

      {/* Licença local ativa */}
      {license && (
        <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-100 text-xs">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <div>
              <p className="font-semibold">
                Chave Full ativa: <code className="font-mono">{license.key}</code>
              </p>
              <p className="text-emerald-200/80 text-[11px]">
                Ativada em {formatDateTime(license.activatedAt)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              deactivateLicense();
              showToast('Chave local removida.', 'info');
            }}
            className="btn-secondary-3dl min-h-[34px] px-3 py-1 text-xs"
          >
            Remover chave
          </button>
        </div>
      )}

      {/* Formulário de ativação de chave (exibido no Free ou quando não há chave ativa) */}
      {(effectivePlan === 'free' || (buildPlan === 'free' && !license)) && (
        <form onSubmit={handleActivate} className="card-3dl-subtle p-4 space-y-2.5">
          <label className="label-3dl flex items-center gap-1.5" htmlFor="settings-license-key">
            <KeyRound className="w-3.5 h-3.5 text-[var(--color-accent)]" />
            Ativar Licença Completa (Full) Offline
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              id="settings-license-key"
              type="text"
              value={keyInput}
              onChange={(e) => {
                setKeyInput(e.target.value);
                setErrorMsg(null);
              }}
              placeholder="3DL-XXXX-XXXX-XXXX"
              className="input-3dl font-mono text-sm uppercase flex-1"
            />
            <button type="submit" className="btn-primary-3dl shrink-0">
              Ativar Chave
            </button>
          </div>
          {errorMsg && <p className="text-xs text-red-300">{errorMsg}</p>}
        </form>
      )}

      {/* Simulador exclusivo de builds dev_open (nunca exibido em builds free ou full) */}
      {isDevBuild && (
        <div className="card-3dl-subtle p-4 space-y-3 border-dashed border-[var(--border-strong)]">
          <div className="flex items-center gap-2 text-xs">
            <Wrench className="w-4 h-4 text-[var(--color-accent)] shrink-0" />
            <span className="font-bold text-[var(--text-main)]">
              Simulador de Plano (exclusivo do modo dev_open)
            </span>
          </div>
          <p className="text-[11px] text-[var(--text-muted)]">
            Teste em tempo real as travas da Versão Teste (<code>free</code>) e o desbloqueio{' '}
            <code>full</code> sem sair do desenvolvimento. Em builds publicadas com{' '}
            <code>VITE_APP_PLAN=free</code> ou <code>full</code>, este bloco não aparece.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {DEV_MODES.map(({ mode, label }) => {
              const active = effectivePlan === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => {
                    setDevPreviewPlan(mode);
                    showToast(`Modo simulado: ${PLAN_POLICIES[mode].label}`, 'info');
                  }}
                  className={`min-h-[40px] px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    active ? 'pill-active' : 'pill-inactive'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};

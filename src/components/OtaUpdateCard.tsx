import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CloudDownload,
  Loader2,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  WifiOff,
} from 'lucide-react';
import { useOta } from '../context/OtaContext';
import { formatDateTime } from '../utils/format';
import { formatBytesCompact } from '../utils/ota';

export const OtaUpdateCard: React.FC = () => {
  const {
    buildInfo,
    platform,
    isNative,
    bundleInfo,
    manifestUrl,
    status,
    progress,
    remoteManifest,
    errorMessage,
    lastCheckedAt,
    checkForUpdates,
    applyAvailableUpdate,
    restoreBuiltinBundle,
    updateManifestUrl,
    restoreDefaultManifestUrl,
  } = useOta();

  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [urlDraft, setUrlDraft] = useState(manifestUrl);

  const isBusy = status === 'checking' || status === 'downloading' || status === 'applying';

  const platformLabel = {
    android: 'Android (Capacitor APK)',
    ios: 'iOS (Capacitor)',
    desktop: 'Windows Desktop (Electron)',
    web: 'Web / PWA',
  }[platform];

  const sourceLabel = {
    builtin: 'Bundle embutido (APK)',
    ota: `Pacote OTA (${bundleInfo.bundleId.slice(0, 12)})`,
    desktop: 'Executável Desktop',
    web: 'Navegador / PWA',
  }[bundleInfo.source];

  const statusBadge = (() => {
    switch (status) {
      case 'checking':
        return {
          text: 'Verificando...',
          cls: 'bg-[var(--primary-soft-bg)] text-[var(--color-accent-soft)] border-[var(--border-strong)]',
        };
      case 'up_to_date':
        return {
          text: 'Atualizado',
          cls: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40',
        };
      case 'available':
        return {
          text: 'Nova versão disponível',
          cls: 'bg-[var(--color-primary)] text-white border-[var(--color-accent)]',
        };
      case 'native_required':
        return {
          text: 'Exige novo APK',
          cls: 'bg-amber-500/20 text-amber-200 border-amber-400/45',
        };
      case 'downloading':
        return {
          text: `Baixando ${progress}%`,
          cls: 'bg-[var(--primary-soft-bg)] text-[var(--color-accent-soft)] border-[var(--color-accent)]',
        };
      case 'applying':
        return {
          text: 'Aplicando...',
          cls: 'bg-[var(--primary-soft-bg)] text-[var(--color-accent-soft)] border-[var(--color-accent)]',
        };
      case 'error':
        return {
          text: 'Erro / Sem conexão',
          cls: 'bg-red-950/60 text-red-200 border-red-500/45',
        };
      default:
        return {
          text: 'Pronto',
          cls: 'bg-[var(--bg-input)] text-[var(--text-muted)] border-[var(--border-subtle)]',
        };
    }
  })();

  const handleSaveUrl = (e: React.FormEvent) => {
    e.preventDefault();
    updateManifestUrl(urlDraft);
  };

  return (
    <section className="card-3dl p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-[var(--primary-soft-bg)] border border-[var(--border-strong)] flex items-center justify-center shrink-0">
            <Smartphone className="w-5 h-5 text-[var(--color-accent-soft)]" />
          </div>
          <div>
            <h3 className="text-base font-bold text-[var(--text-main)]">
              Atualização do App (OTA Android)
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              Checagem por pacote (<code className="text-[var(--color-accent-soft)]">version.json</code>) com validação e fallback seguro
            </p>
          </div>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border num-tabular ${statusBadge.cls}`}
        >
          {isBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
          {statusBadge.text}
        </span>
      </div>

      {/* Metadados da Versão Atual */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
        <div className="card-3dl-subtle p-3">
          <span className="text-[var(--text-dim)] block text-[11px] uppercase tracking-wider">
            Versão Atual
          </span>
          <p className="text-sm font-bold text-[var(--text-main)] num-tabular mt-0.5">
            v{buildInfo.version} • Build {buildInfo.buildCode}
          </p>
        </div>

        <div className="card-3dl-subtle p-3">
          <span className="text-[var(--text-dim)] block text-[11px] uppercase tracking-wider">
            Ambiente
          </span>
          <p className="text-sm font-semibold text-[var(--text-main)] mt-0.5 truncate">
            {platformLabel}
          </p>
        </div>

        <div className="card-3dl-subtle p-3">
          <span className="text-[var(--text-dim)] block text-[11px] uppercase tracking-wider">
            Origem Ativa
          </span>
          <p className="text-sm font-semibold text-[var(--color-accent-soft)] mt-0.5 truncate">
            {sourceLabel}
          </p>
        </div>
      </div>

      {/* Feedback Visual de Status */}
      {status === 'up_to_date' && (
        <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-100 text-xs">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Aplicativo atualizado!</p>
            <p className="text-emerald-200/85 mt-0.5">
              Você já está usando a versão mais recente (v{buildInfo.version} • Build{' '}
              {buildInfo.buildCode}).
              {lastCheckedAt ? ` Verificado em ${formatDateTime(lastCheckedAt)}.` : ''}
            </p>
          </div>
        </div>
      )}

      {status === 'available' && remoteManifest && (
        <div className="p-4 rounded-xl bg-[var(--primary-soft-bg)] border border-[var(--color-accent)] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm font-bold text-[var(--text-main)] num-tabular">
                Nova versão v{remoteManifest.version} (Build {remoteManifest.buildCode})
              </p>
              {remoteManifest.sizeBytes && (
                <p className="text-[11px] text-[var(--color-accent-soft)] num-tabular">
                  Tamanho do pacote: {formatBytesCompact(remoteManifest.sizeBytes)}
                  {remoteManifest.sha256 ? ' • Validação SHA-256 ativa' : ''}
                </p>
              )}
            </div>
          </div>

          {remoteManifest.notes && (
            <p className="text-xs text-[var(--text-main)]/90 bg-[var(--bg-input)]/75 rounded-lg p-2.5 border border-[var(--border-subtle)]">
              {remoteManifest.notes}
            </p>
          )}

          {isNative ? (
            <button
              type="button"
              onClick={applyAvailableUpdate}
              disabled={isBusy}
              className="btn-primary-3dl w-full"
            >
              <CloudDownload className="w-4 h-4" />
              Baixar e Aplicar Atualização Agora
            </button>
          ) : (
            <p className="text-xs text-[var(--text-muted)]">
              No Android (APK), o botão de instalação OTA aplica o pacote automaticamente. Na Web,
              basta recarregar a página; no PC Windows, utilize a nova versão do instalador/portable.
            </p>
          )}
        </div>
      )}

      {status === 'native_required' && remoteManifest && (
        <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-100 text-xs">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold">
              A versão v{remoteManifest.version} (Build {remoteManifest.buildCode}) exige um novo APK
            </p>
            <p className="text-amber-200/90">
              Esta atualização inclui alterações nativas (mínimo nativo Build{' '}
              {remoteManifest.minNativeBuildCode}) e não pode ser aplicada apenas via pacote OTA.
              Instale o novo arquivo <code className="font-mono">.apk</code> para atualizar.
            </p>
            {remoteManifest.notes && <p className="italic opacity-90">{remoteManifest.notes}</p>}
          </div>
        </div>
      )}

      {(status === 'downloading' || status === 'applying') && (
        <div className="card-3dl-subtle p-4 space-y-2.5">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-main)]">
            <span className="inline-flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-[var(--color-accent)]" />
              {status === 'downloading'
                ? 'Baixando pacote de atualização...'
                : 'Validando pacote e recarregando aplicativo...'}
            </span>
            <span className="num-tabular text-[var(--color-accent-soft)]">{progress}%</span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-[var(--bg-input)] overflow-hidden border border-[var(--border-subtle)]">
            <div
              className="h-full transition-all duration-200"
              style={{
                width: `${status === 'applying' ? 100 : progress}%`,
                background: 'linear-gradient(90deg, var(--color-primary), var(--color-accent))',
              }}
            />
          </div>
        </div>
      )}

      {status === 'error' && errorMessage && (
        <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-950/50 border border-red-500/40 text-red-100 text-xs">
          <WifiOff className="w-4 h-4 text-red-300 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Não foi possível concluir a verificação/atualização</p>
            <p className="text-red-200/90 mt-0.5">{errorMessage}</p>
            <p className="text-[11px] text-red-200/70 mt-1">
              O aplicativo continua funcionando 100% offline com sua versão atual segura.
            </p>
          </div>
        </div>
      )}

      {/* Botões de Ação */}
      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => checkForUpdates({ silent: false })}
          disabled={isBusy}
          className="btn-primary-3dl flex-1 sm:flex-none disabled:opacity-60"
        >
          <RefreshCw className={`w-4 h-4 ${status === 'checking' ? 'animate-spin' : ''}`} />
          {status === 'checking' ? 'Verificando...' : 'Verificar atualização'}
        </button>

        {isNative && bundleInfo.source === 'ota' && (
          <button
            type="button"
            onClick={restoreBuiltinBundle}
            disabled={isBusy}
            className="btn-secondary-3dl text-xs"
            title="Voltar para o bundle embutido originalmente no APK"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[var(--color-accent)]" />
            Restaurar versão embutida
          </button>
        )}

        <span className="ml-auto hidden sm:inline-flex items-center gap-1.5 text-[11px] text-[var(--text-dim)]">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
          Fallback seguro ativo
        </span>
      </div>

      {/* Configuração Avançada: URL do version.json */}
      <div className="card-3dl-subtle overflow-hidden">
        <button
          type="button"
          onClick={() => {
            setUrlDraft(manifestUrl);
            setAdvancedOpen((v) => !v);
          }}
          className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-main)] transition-colors cursor-pointer"
        >
          <span>URL do manifesto (version.json)</span>
          {advancedOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>

        {advancedOpen && (
          <form
            onSubmit={handleSaveUrl}
            className="px-3.5 pb-3.5 pt-2 border-t border-[var(--border-subtle)] space-y-2.5"
          >
            <input
              type="url"
              aria-label="URL do arquivo version.json"
              value={urlDraft}
              onChange={(e) => setUrlDraft(e.target.value)}
              placeholder="https://luanssales.github.io/calculadora3d-3DL/version.json"
              className="input-3dl min-h-[40px] py-2 text-xs font-mono"
            />
            <div className="flex flex-wrap gap-2">
              <button type="submit" className="btn-primary-3dl min-h-[38px] px-3 py-1.5 text-xs">
                Salvar URL
              </button>
              <button
                type="button"
                onClick={() => {
                  restoreDefaultManifestUrl();
                  setUrlDraft(buildInfo.defaultManifestUrl);
                }}
                className="btn-secondary-3dl min-h-[38px] px-3 py-1.5 text-xs"
              >
                Restaurar Padrão
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
};

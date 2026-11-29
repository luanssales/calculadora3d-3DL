import React from 'react';
import { AlertTriangle, CloudDownload, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useOta } from '../context/OtaContext';

export const OtaBanner: React.FC = () => {
  const { setActiveTab } = useApp();
  const {
    isNative,
    status,
    remoteManifest,
    bannerDismissed,
    applyAvailableUpdate,
    dismissBanner,
  } = useOta();

  if (bannerDismissed || !remoteManifest) return null;
  if (status !== 'available' && status !== 'native_required') return null;

  const isNativeRequired = status === 'native_required';

  return (
    <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 pt-3">
      <div
        className={`rounded-2xl px-4 py-3 border flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm ${
          isNativeRequired
            ? 'bg-amber-500/15 border-amber-400/45 text-amber-100'
            : 'bg-[var(--primary-soft-bg)] border-[var(--color-accent)] text-[var(--text-main)]'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          {isNativeRequired ? (
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
          ) : (
            <CloudDownload className="w-4 h-4 text-[var(--color-accent-soft)] shrink-0" />
          )}
          <span className="truncate">
            {isNativeRequired ? (
              <>
                Nova versão <strong>v{remoteManifest.version}</strong> exige instalar o novo APK.
              </>
            ) : (
              <>
                Atualização <strong>v{remoteManifest.version}</strong> disponível!
              </>
            )}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!isNativeRequired && isNative ? (
            <button
              type="button"
              onClick={applyAvailableUpdate}
              className="btn-primary-3dl min-h-[34px] px-3 py-1 text-xs"
            >
              Atualizar agora
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className="btn-secondary-3dl min-h-[34px] px-3 py-1 text-xs"
            >
              Ver detalhes
            </button>
          )}

          <button
            type="button"
            onClick={dismissBanner}
            aria-label="Fechar aviso de atualização"
            className="p-1.5 rounded-lg hover:bg-white/10 text-[var(--text-muted)] hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

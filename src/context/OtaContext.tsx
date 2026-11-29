import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  detectRuntimePlatform,
  downloadAndApplyOtaBundle,
  evaluateOtaManifest,
  fetchOtaManifest,
  getAppBuildInfo,
  getCurrentOtaBundleInfo,
  getSavedOtaManifestUrl,
  isNativeOtaSupported,
  notifyOtaAppReady,
  resetOtaManifestUrl,
  resolveNativeApkBuildCode,
  restoreBuiltinOtaBundle,
  saveOtaManifestUrl,
  type AppBuildInfo,
  type OtaBundleInfo,
  type OtaManifest,
  type OtaRuntimePlatform,
  type OtaStatus,
} from '../utils/ota';
import { useApp } from './AppContext';

interface OtaContextValue {
  buildInfo: AppBuildInfo;
  platform: OtaRuntimePlatform;
  isNative: boolean;
  bundleInfo: OtaBundleInfo;
  manifestUrl: string;
  status: OtaStatus;
  progress: number;
  remoteManifest: OtaManifest | null;
  errorMessage: string | null;
  lastCheckedAt: string | null;
  bannerDismissed: boolean;
  checkForUpdates: (options?: { silent?: boolean }) => Promise<void>;
  applyAvailableUpdate: () => Promise<void>;
  restoreBuiltinBundle: () => Promise<void>;
  updateManifestUrl: (url: string) => void;
  restoreDefaultManifestUrl: () => void;
  dismissBanner: () => void;
}

const OtaContext = createContext<OtaContextValue | null>(null);

export const OtaProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { showToast } = useApp();
  const buildInfo = useRef<AppBuildInfo>(getAppBuildInfo()).current;
  const platform = useRef<OtaRuntimePlatform>(detectRuntimePlatform()).current;
  const isNative = isNativeOtaSupported();

  const [bundleInfo, setBundleInfo] = useState<OtaBundleInfo>({
    source: isNative ? 'builtin' : platform === 'desktop' ? 'desktop' : 'web',
    bundleId: isNative ? 'builtin' : platform,
    nativeVersion: buildInfo.version,
  });
  const [manifestUrl, setManifestUrl] = useState<string>(() => getSavedOtaManifestUrl());
  const [status, setStatus] = useState<OtaStatus>('idle');
  const [progress, setProgress] = useState<number>(0);
  const [remoteManifest, setRemoteManifest] = useState<OtaManifest | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lastCheckedAt, setLastCheckedAt] = useState<string | null>(null);
  const [bannerDismissed, setBannerDismissed] = useState<boolean>(false);

  const busyRef = useRef(false);
  const nativeApkBuildCodeRef = useRef<number>(buildInfo.buildCode);

  const checkForUpdates = useCallback(
    async ({ silent = false }: { silent?: boolean } = {}) => {
      if (busyRef.current) return;
      busyRef.current = true;

      if (!silent) {
        setStatus('checking');
        setErrorMessage(null);
      }

      try {
        const currentBundle = await getCurrentOtaBundleInfo();
        setBundleInfo(currentBundle);
        const nativeBuildCode = resolveNativeApkBuildCode(currentBundle, buildInfo.buildCode);
        nativeApkBuildCodeRef.current = nativeBuildCode;

        const manifest = await fetchOtaManifest(manifestUrl, 5000);
        setRemoteManifest(manifest);
        setLastCheckedAt(new Date().toISOString());

        const evaluation = evaluateOtaManifest(
          manifest,
          buildInfo.buildCode,
          buildInfo.version,
          nativeBuildCode
        );

        setStatus(evaluation);
        setErrorMessage(null);

        if (evaluation === 'available' || evaluation === 'native_required') {
          setBannerDismissed(false);
          if (!silent) {
            showToast(
              evaluation === 'available'
                ? `Nova versão v${manifest.version} disponível!`
                : `Nova versão v${manifest.version} exige atualização do APK.`,
              'info'
            );
          }
        } else if (!silent) {
          showToast('Você já está na versão mais recente!', 'success');
        }
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Não foi possível verificar atualizações.';
        if (silent) {
          // Tratamento silencioso em segundo plano (sem internet ou timeout)
          setStatus((prev) => (prev === 'checking' ? 'idle' : prev));
        } else {
          setStatus('error');
          setErrorMessage(message);
          showToast(message, 'warning');
        }
      } finally {
        busyRef.current = false;
      }
    },
    [buildInfo.buildCode, buildInfo.version, manifestUrl, showToast]
  );

  // Boot no Android: confirma saúde do bundle (evita rollback falso) e faz check silencioso
  useEffect(() => {
    let cancelled = false;

    async function bootOta() {
      await notifyOtaAppReady();
      const info = await getCurrentOtaBundleInfo();
      if (cancelled) return;
      setBundleInfo(info);
      nativeApkBuildCodeRef.current = resolveNativeApkBuildCode(info, buildInfo.buildCode);

      if (isNative) {
        await checkForUpdates({ silent: true });
      }
    }

    bootOta();
    return () => {
      cancelled = true;
    };
    // Executa apenas na inicialização do app
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const applyAvailableUpdate = useCallback(async () => {
    if (!remoteManifest || busyRef.current) return;
    if (!isNative) {
      showToast(
        'Atualização por pacote OTA é aplicada apenas no app Android (APK). Na Web/PC, recarregue ou baixe o novo instalador.',
        'info'
      );
      return;
    }

    busyRef.current = true;
    setErrorMessage(null);
    setProgress(0);
    setStatus('downloading');

    try {
      await downloadAndApplyOtaBundle(remoteManifest, (pct, stage) => {
        setProgress(pct);
        setStatus(stage);
      });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Erro ao aplicar atualização. O bundle atual foi mantido com segurança.';
      setStatus('error');
      setErrorMessage(message);
      showToast(message, 'error');
    } finally {
      busyRef.current = false;
    }
  }, [isNative, remoteManifest, showToast]);

  const restoreBuiltinBundle = useCallback(async () => {
    if (!isNative || busyRef.current) return;
    busyRef.current = true;
    setStatus('applying');
    try {
      await restoreBuiltinOtaBundle();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Erro ao restaurar versão embutida.';
      setStatus('error');
      setErrorMessage(message);
      showToast(message, 'error');
    } finally {
      busyRef.current = false;
    }
  }, [isNative, showToast]);

  const updateManifestUrl = useCallback(
    (url: string) => {
      const saved = saveOtaManifestUrl(url);
      setManifestUrl(saved);
      showToast('URL do manifesto OTA atualizada.', 'info');
    },
    [showToast]
  );

  const restoreDefaultManifestUrl = useCallback(() => {
    const def = resetOtaManifestUrl();
    setManifestUrl(def);
    showToast('URL padrão do manifesto restaurada.', 'info');
  }, [showToast]);

  const dismissBanner = useCallback(() => {
    setBannerDismissed(true);
  }, []);

  return (
    <OtaContext.Provider
      value={{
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
        bannerDismissed,
        checkForUpdates,
        applyAvailableUpdate,
        restoreBuiltinBundle,
        updateManifestUrl,
        restoreDefaultManifestUrl,
        dismissBanner,
      }}
    >
      {children}
    </OtaContext.Provider>
  );
};

export function useOta(): OtaContextValue {
  const ctx = useContext(OtaContext);
  if (!ctx) {
    throw new Error('useOta deve ser usado dentro de OtaProvider');
  }
  return ctx;
}

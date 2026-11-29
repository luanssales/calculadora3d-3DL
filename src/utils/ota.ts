import { Capacitor } from '@capacitor/core';
import { CapacitorUpdater } from '@capgo/capacitor-updater';

export interface OtaManifest {
  version: string;
  buildCode: number;
  minNativeBuildCode: number;
  bundleUrl: string;
  sha256?: string;
  sizeBytes?: number;
  publishedAt?: string;
  notes: string;
}

export type OtaRuntimePlatform = 'android' | 'ios' | 'desktop' | 'web';

export type OtaStatus =
  | 'idle'
  | 'checking'
  | 'up_to_date'
  | 'available'
  | 'native_required'
  | 'downloading'
  | 'applying'
  | 'error';

export type OtaBundleSource = 'builtin' | 'ota' | 'web' | 'desktop';

export interface AppBuildInfo {
  version: string;
  buildCode: number;
  minNativeBuildCode: number;
  defaultManifestUrl: string;
}

export interface OtaBundleInfo {
  source: OtaBundleSource;
  bundleId: string;
  nativeVersion: string;
}

const OTA_URL_STORAGE_KEY = 'calculadora_3dl_ota_manifest_url_v1';
const NATIVE_BUILD_MAP_KEY = 'calculadora_3dl_native_build_map_v1';

export function getAppBuildInfo(): AppBuildInfo {
  const version = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '1.0.0';
  const buildCode = typeof __APP_BUILD_CODE__ !== 'undefined' ? Number(__APP_BUILD_CODE__) : 1;
  const minNativeBuildCode =
    typeof __MIN_NATIVE_BUILD_CODE__ !== 'undefined' ? Number(__MIN_NATIVE_BUILD_CODE__) : 1;
  const defaultManifestUrl =
    typeof __OTA_MANIFEST_URL__ !== 'undefined'
      ? __OTA_MANIFEST_URL__
      : 'https://luanssales.github.io/calculadora3d-3DL/version.json';

  return {
    version,
    buildCode: Number.isFinite(buildCode) && buildCode >= 1 ? Math.floor(buildCode) : 1,
    minNativeBuildCode:
      Number.isFinite(minNativeBuildCode) && minNativeBuildCode >= 1
        ? Math.floor(minNativeBuildCode)
        : 1,
    defaultManifestUrl,
  };
}

export function detectRuntimePlatform(): OtaRuntimePlatform {
  try {
    if (Capacitor.isNativePlatform()) {
      const p = Capacitor.getPlatform();
      if (p === 'android') return 'android';
      if (p === 'ios') return 'ios';
    }
  } catch {
    // Fallback outside native runtime
  }
  if (typeof window !== 'undefined' && window.desktop3DL?.isElectron) {
    return 'desktop';
  }
  return 'web';
}

export function isNativeOtaSupported(): boolean {
  const platform = detectRuntimePlatform();
  return platform === 'android' || platform === 'ios';
}

export function getSavedOtaManifestUrl(): string {
  const fallback = getAppBuildInfo().defaultManifestUrl;
  try {
    const saved = localStorage.getItem(OTA_URL_STORAGE_KEY);
    if (saved && /^https?:\/\//i.test(saved.trim())) {
      return saved.trim();
    }
  } catch {
    // Ignore storage errors
  }
  return fallback;
}

export function saveOtaManifestUrl(url: string): string {
  const trimmed = url.trim();
  const valid = /^https?:\/\//i.test(trimmed) ? trimmed : getAppBuildInfo().defaultManifestUrl;
  try {
    localStorage.setItem(OTA_URL_STORAGE_KEY, valid);
  } catch {
    // Ignore storage errors
  }
  return valid;
}

export function resetOtaManifestUrl(): string {
  const fallback = getAppBuildInfo().defaultManifestUrl;
  try {
    localStorage.removeItem(OTA_URL_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
  return fallback;
}

/**
 * Registra o buildCode nativo do APK quando rodando no bundle embutido,
 * para validar minNativeBuildCode mesmo após futuras atualizações OTA.
 */
export function resolveNativeApkBuildCode(
  bundleInfo: OtaBundleInfo,
  currentBuildCode: number
): number {
  const key = bundleInfo.nativeVersion || 'default';
  try {
    const raw = localStorage.getItem(NATIVE_BUILD_MAP_KEY);
    const map: Record<string, number> = raw ? JSON.parse(raw) : {};
    if (bundleInfo.source === 'builtin') {
      map[key] = currentBuildCode;
      localStorage.setItem(NATIVE_BUILD_MAP_KEY, JSON.stringify(map));
      return currentBuildCode;
    }
    if (typeof map[key] === 'number' && map[key] >= 1) {
      return map[key];
    }
  } catch {
    // Ignore storage errors
  }
  return currentBuildCode;
}

export function compareSemver(a: string, b: string): number {
  const parse = (v: string) =>
    v
      .replace(/^v/i, '')
      .split('-')[0]
      .split('.')
      .map((part) => {
        const n = Number.parseInt(part, 10);
        return Number.isFinite(n) ? n : 0;
      });

  const pa = parse(a);
  const pb = parse(b);
  const len = Math.max(pa.length, pb.length, 3);
  for (let i = 0; i < len; i++) {
    const na = pa[i] ?? 0;
    const nb = pb[i] ?? 0;
    if (na > nb) return 1;
    if (na < nb) return -1;
  }
  return 0;
}

export function parseOtaManifest(raw: unknown): OtaManifest {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Manifesto de versão inválido.');
  }

  const obj = raw as Record<string, unknown>;
  const version = typeof obj.version === 'string' ? obj.version.trim() : '';
  const buildCode = Math.floor(Number(obj.buildCode));
  const minNativeBuildCode =
    obj.minNativeBuildCode !== undefined ? Math.floor(Number(obj.minNativeBuildCode)) : 1;
  const bundleUrl = typeof obj.bundleUrl === 'string' ? obj.bundleUrl.trim() : '';
  const sha256 = typeof obj.sha256 === 'string' ? obj.sha256.trim() : undefined;
  const sizeBytes =
    typeof obj.sizeBytes === 'number' && Number.isFinite(obj.sizeBytes) && obj.sizeBytes >= 0
      ? obj.sizeBytes
      : undefined;
  const publishedAt = typeof obj.publishedAt === 'string' ? obj.publishedAt.trim() : undefined;
  const notes = typeof obj.notes === 'string' ? obj.notes.trim() : '';

  if (!version) {
    throw new Error('Campo "version" ausente no version.json.');
  }
  if (!Number.isFinite(buildCode) || buildCode < 1) {
    throw new Error('Campo "buildCode" inválido no version.json.');
  }
  if (!/^https?:\/\/.+/i.test(bundleUrl)) {
    throw new Error('Campo "bundleUrl" inválido no version.json.');
  }

  return {
    version,
    buildCode,
    minNativeBuildCode:
      Number.isFinite(minNativeBuildCode) && minNativeBuildCode >= 1 ? minNativeBuildCode : 1,
    bundleUrl,
    sha256: sha256 && /^[a-fA-F0-9]{64}$/.test(sha256) ? sha256 : undefined,
    sizeBytes,
    publishedAt,
    notes,
  };
}

export type OtaEvaluationResult = 'up_to_date' | 'available' | 'native_required';

export function evaluateOtaManifest(
  manifest: OtaManifest,
  localBuildCode: number,
  localVersion: string,
  nativeApkBuildCode: number = localBuildCode
): OtaEvaluationResult {
  const hasNewer =
    manifest.buildCode > localBuildCode ||
    (manifest.buildCode === localBuildCode && compareSemver(manifest.version, localVersion) > 0);

  if (!hasNewer) {
    return 'up_to_date';
  }

  if (manifest.minNativeBuildCode > nativeApkBuildCode) {
    return 'native_required';
  }

  return 'available';
}

export async function fetchOtaManifest(
  manifestUrl: string,
  timeoutMs = 5000,
  fetchImpl: typeof fetch = fetch
): Promise<OtaManifest> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error('Sem conexão com a internet.');
  }

  const separator = manifestUrl.includes('?') ? '&' : '?';
  const antiCacheUrl = `${manifestUrl}${separator}t=${Date.now()}`;

  const controller = new AbortController();
  const timer = globalThis.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetchImpl(antiCacheUrl, {
      method: 'GET',
      cache: 'no-store',
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`Servidor retornou HTTP ${response.status} ao consultar version.json.`);
    }

    const data = await response.json();
    return parseOtaManifest(data);
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('Tempo limite esgotado ao verificar atualização.');
    }
    if (err instanceof TypeError) {
      throw new Error('Sem conexão ou servidor de atualização indisponível.');
    }
    throw err instanceof Error ? err : new Error('Erro ao verificar atualização.');
  } finally {
    globalThis.clearTimeout(timer);
  }
}

/**
 * Confirma ao plugin nativo que o bundle atual iniciou corretamente.
 * Evita rollback falso para a versão anterior / embutida.
 */
export async function notifyOtaAppReady(): Promise<void> {
  if (!isNativeOtaSupported()) return;
  try {
    await CapacitorUpdater.notifyAppReady();
  } catch {
    // Nunca impede o carregamento do app
  }
}

export async function getCurrentOtaBundleInfo(): Promise<OtaBundleInfo> {
  const platform = detectRuntimePlatform();
  if (platform === 'desktop') {
    return { source: 'desktop', bundleId: 'desktop', nativeVersion: getAppBuildInfo().version };
  }
  if (platform === 'web') {
    return { source: 'web', bundleId: 'web', nativeVersion: getAppBuildInfo().version };
  }

  try {
    const res = await CapacitorUpdater.current();
    const id = res?.bundle?.id || 'builtin';
    return {
      source: id === 'builtin' ? 'builtin' : 'ota',
      bundleId: id,
      nativeVersion: res?.native || getAppBuildInfo().version,
    };
  } catch {
    return { source: 'builtin', bundleId: 'builtin', nativeVersion: getAppBuildInfo().version };
  }
}

/**
 * Baixa, valida (SHA-256 quando presente), extrai em armazenamento isolado
 * e recarrega o WebView apontando para o novo bundle OTA.
 * Mantém fallback seguro para o bundle embutido em caso de falha.
 */
export async function downloadAndApplyOtaBundle(
  manifest: OtaManifest,
  onProgress: (percent: number, stage: 'downloading' | 'applying') => void
): Promise<void> {
  if (!isNativeOtaSupported()) {
    throw new Error('A aplicação de pacotes OTA está disponível apenas no aplicativo Android (APK).');
  }

  let listener: { remove: () => Promise<void> } | null = null;
  let downloadedBundleId: string | null = null;

  try {
    onProgress(0, 'downloading');

    listener = await CapacitorUpdater.addListener('download', (event) => {
      const pct = Math.max(0, Math.min(100, Math.round(event.percent || 0)));
      onProgress(pct, 'downloading');
    });

    const bundle = await CapacitorUpdater.download({
      url: manifest.bundleUrl,
      version: `${manifest.version}+b${manifest.buildCode}`,
      checksum: manifest.sha256,
    });

    if (!bundle || !bundle.id || bundle.id === 'builtin') {
      throw new Error('Pacote de atualização inválido ou corrompido.');
    }

    downloadedBundleId = bundle.id;
    onProgress(100, 'applying');

    // Troca o WebView atomicamente para o novo bundle e recarrega o app
    await CapacitorUpdater.set({ id: bundle.id });
  } catch (err) {
    // Limpa bundle corrompido/parcial se necessário, mantendo o bundle atual/embutido intacto
    if (downloadedBundleId) {
      try {
        await CapacitorUpdater.delete({ id: downloadedBundleId });
      } catch {
        // Ignora erro na limpeza
      }
    }
    throw err instanceof Error
      ? err
      : new Error('Falha ao baixar ou aplicar o pacote de atualização.');
  } finally {
    if (listener) {
      try {
        await listener.remove();
      } catch {
        // Ignora falha ao remover listener
      }
    }
  }
}

export async function restoreBuiltinOtaBundle(): Promise<void> {
  if (!isNativeOtaSupported()) return;
  await CapacitorUpdater.reset({ toLastSuccessful: false });
}

export function formatBytesCompact(bytes?: number): string {
  if (!bytes || !Number.isFinite(bytes) || bytes <= 0) return '';
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2).replace('.', ',')} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

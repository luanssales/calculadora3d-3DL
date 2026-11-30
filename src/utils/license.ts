import { DEFAULT_PLAN_MODE, isValidPlanMode, type PlanMode } from '../config/planConfig';

export interface StoredLicenseRecord {
  key: string;
  activatedAt: string;
}

const LICENSE_STORAGE_KEY = 'calculadora_3dl_license_v1';
const DEV_PREVIEW_STORAGE_KEY = 'calculadora_3dl_dev_preview_plan_v1';
const LICENSE_SALT = '3DL-FULL-2026-FDM';

function computeChecksum(payload: string): string {
  const input = `${payload}:${LICENSE_SALT}`;
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(36).toUpperCase().padStart(4, '0').slice(-4);
}

export function normalizeLicenseKey(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, '');
}

/**
 * Valida chave de licença offline no formato 3DL-XXXX-XXXX-CCCC.
 */
export function validateLicenseKey(raw: string): boolean {
  const normalized = normalizeLicenseKey(raw);
  const match = /^3DL-([A-Z0-9]{4}-[A-Z0-9]{4})-([A-Z0-9]{4})$/.exec(normalized);
  if (!match) return false;
  const payload = match[1];
  const providedChecksum = match[2];
  return computeChecksum(payload) === providedChecksum;
}

/**
 * Gera uma chave de licença offline válida (útil para testes e emissão futura de licenças).
 */
export function generateLicenseKey(seed?: string): string {
  const rawSeed = (seed || `${Date.now()}${Math.random().toString(36).slice(2)}`)
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
  const padded = (rawSeed + '3DLFDM2026').slice(0, 8);
  const payload = `${padded.slice(0, 4)}-${padded.slice(4, 8)}`;
  const checksum = computeChecksum(payload);
  return `3DL-${payload}-${checksum}`;
}

export function getBuildPlanMode(): PlanMode {
  if (typeof __APP_PLAN_MODE__ !== 'undefined' && isValidPlanMode(__APP_PLAN_MODE__)) {
    return __APP_PLAN_MODE__;
  }
  return DEFAULT_PLAN_MODE;
}

export function loadStoredLicense(): StoredLicenseRecord | null {
  try {
    const raw = localStorage.getItem(LICENSE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredLicenseRecord>;
    if (typeof parsed.key === 'string' && validateLicenseKey(parsed.key)) {
      return {
        key: normalizeLicenseKey(parsed.key),
        activatedAt:
          typeof parsed.activatedAt === 'string' ? parsed.activatedAt : new Date().toISOString(),
      };
    }
  } catch {
    // Ignore storage errors
  }
  return null;
}

export function saveStoredLicense(rawKey: string): StoredLicenseRecord | null {
  if (!validateLicenseKey(rawKey)) return null;
  const record: StoredLicenseRecord = {
    key: normalizeLicenseKey(rawKey),
    activatedAt: new Date().toISOString(),
  };
  try {
    localStorage.setItem(LICENSE_STORAGE_KEY, JSON.stringify(record));
  } catch {
    // Ignore storage errors
  }
  return record;
}

export function clearStoredLicense(): void {
  try {
    localStorage.removeItem(LICENSE_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function loadDevPreviewPlan(): PlanMode | null {
  if (getBuildPlanMode() !== 'dev_open') return null;
  try {
    const raw = localStorage.getItem(DEV_PREVIEW_STORAGE_KEY);
    if (isValidPlanMode(raw)) return raw;
  } catch {
    // Ignore storage errors
  }
  return null;
}

export function saveDevPreviewPlan(mode: PlanMode | null): void {
  if (getBuildPlanMode() !== 'dev_open') return;
  try {
    if (!mode || mode === 'dev_open') {
      localStorage.removeItem(DEV_PREVIEW_STORAGE_KEY);
    } else {
      localStorage.setItem(DEV_PREVIEW_STORAGE_KEY, mode);
    }
  } catch {
    // Ignore storage errors
  }
}

export function resolveEffectivePlan(params: {
  buildPlan: PlanMode;
  hasValidLicense: boolean;
  devPreviewPlan: PlanMode | null;
}): PlanMode {
  const { buildPlan, hasValidLicense, devPreviewPlan } = params;
  if (buildPlan === 'dev_open') {
    return devPreviewPlan ?? 'dev_open';
  }
  if (buildPlan === 'full') {
    return 'full';
  }
  return hasValidLicense ? 'full' : 'free';
}

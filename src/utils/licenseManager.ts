import { DEFAULT_APP_MODE, isValidPlanMode, type PlanMode } from '../config/planConfig';

export interface StoredLicenseRecord {
  key: string;
  activatedAt: string;
}

export const LICENSE_STORAGE_KEY = 'calculadora_3dl_license_v2';
const LEGACY_LICENSE_STORAGE_KEY = 'calculadora_3dl_license_v1';
const DEV_PREVIEW_STORAGE_KEY = 'calculadora_3dl_dev_preview_plan_v1';

/**
 * Alfabeto Crockford Base32 (32 caracteres sem I, L, O, U para evitar erros de digitação).
 */
export const LICENSE_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const LICENSE_DOMAIN_PREFIX = '3DL:LICENSE:FULL:V1:';
const LICENSE_KEY_REGEX =
  /^3DL-([0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4})-([0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4})$/;

/**
 * Segredo interno usado na validação offline via HMAC-SHA256 (Web Crypto API).
 * Pode ser sobrescrito em builds privadas via VITE_LICENSE_SECRET.
 */
function resolveLicenseSecret(): string {
  const envSecret =
    typeof import.meta !== 'undefined' &&
    typeof (import.meta as { env?: Record<string, string | undefined> }).env
      ?.VITE_LICENSE_SECRET === 'string'
      ? (import.meta as { env: Record<string, string | undefined> }).env.VITE_LICENSE_SECRET?.trim()
      : '';

  if (envSecret) return envSecret;

  // Montado em segmentos para evitar literal direto óbvio no bundle
  return ['3DL', 'FDM', '7K9M', 'PRO', '2026', 'H4X8', 'OFFLINE', 'KEY'].join('#');
}

const textEncoder = new TextEncoder();

// --- Pure-TS RFC 2104 / FIPS 180-4 SHA-256 + HMAC-SHA256 (fallback para contextos HTTP sem crypto.subtle e hidratação síncrona) ---

const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

function rotr(value: number, bits: number): number {
  return (value >>> bits) | (value << (32 - bits));
}

function sha256Fallback(data: Uint8Array): Uint8Array {
  const bitLenHi = Math.floor((data.length * 8) / 0x100000000);
  const bitLenLo = (data.length * 8) >>> 0;
  const paddedLen = Math.ceil((data.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(data);
  padded[data.length] = 0x80;

  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, bitLenHi, false);
  view.setUint32(paddedLen - 4, bitLenLo, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const w = new Uint32Array(64);

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;

    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  const out = new Uint8Array(32);
  const outView = new DataView(out.buffer);
  outView.setUint32(0, h0, false);
  outView.setUint32(4, h1, false);
  outView.setUint32(8, h2, false);
  outView.setUint32(12, h3, false);
  outView.setUint32(16, h4, false);
  outView.setUint32(20, h5, false);
  outView.setUint32(24, h6, false);
  outView.setUint32(28, h7, false);
  return out;
}

export function hmacSha256Sync(secret: string, message: string): Uint8Array {
  const blockSize = 64;
  let keyBytes: Uint8Array = textEncoder.encode(secret);
  if (keyBytes.length > blockSize) {
    keyBytes = sha256Fallback(keyBytes);
  }

  const paddedKey = new Uint8Array(blockSize);
  paddedKey.set(keyBytes);

  const ipad = new Uint8Array(blockSize);
  const opad = new Uint8Array(blockSize);
  for (let i = 0; i < blockSize; i++) {
    ipad[i] = paddedKey[i] ^ 0x36;
    opad[i] = paddedKey[i] ^ 0x5c;
  }

  const msgBytes = textEncoder.encode(message);
  const inner = new Uint8Array(blockSize + msgBytes.length);
  inner.set(ipad, 0);
  inner.set(msgBytes, blockSize);
  const innerHash = sha256Fallback(inner);

  const outer = new Uint8Array(blockSize + innerHash.length);
  outer.set(opad, 0);
  outer.set(innerHash, blockSize);
  return sha256Fallback(outer);
}

/**
 * Calcula HMAC-SHA256 usando Web Crypto API (crypto.subtle), com fallback
 * bit-a-bit idêntico caso o ambiente não exponha crypto.subtle (ex.: HTTP na rede local).
 */
export async function computeHmacSha256(secret: string, message: string): Promise<Uint8Array> {
  const subtle = globalThis.crypto?.subtle;
  if (subtle) {
    try {
      const cryptoKey = await subtle.importKey(
        'raw',
        textEncoder.encode(secret),
        { name: 'HMAC', hash: 'SHA-256' },
        false,
        ['sign']
      );
      const signature = await subtle.sign('HMAC', cryptoKey, textEncoder.encode(message));
      return new Uint8Array(signature);
    } catch {
      // Fallback seguro abaixo
    }
  }
  return hmacSha256Sync(secret, message);
}

function encodeSignatureBlock(hmacBytes: Uint8Array): string {
  let raw = '';
  for (let i = 0; i < 8; i++) {
    raw += LICENSE_ALPHABET[hmacBytes[i] & 31];
  }
  return `${raw.slice(0, 4)}-${raw.slice(4, 8)}`;
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export function normalizeLicenseKey(raw: string): string {
  const cleaned = raw.trim().toUpperCase().replace(/\s+/g, '');
  // Se colarem sem hifens (ex.: 3DLXXXXXXXXXXXXXXXX), formata automaticamente
  const compact = cleaned.replace(/-/g, '');
  if (/^3DL[0-9A-Z]{16}$/.test(compact)) {
    return `3DL-${compact.slice(3, 7)}-${compact.slice(7, 11)}-${compact.slice(11, 15)}-${compact.slice(15, 19)}`;
  }
  return cleaned;
}

/**
 * Valida uma chave no formato 3DL-XXXX-XXXX-XXXX-XXXX usando HMAC-SHA256 (Web Crypto API).
 */
export async function validateLicenseKey(rawKey: string): Promise<boolean> {
  const normalized = normalizeLicenseKey(rawKey);
  const match = LICENSE_KEY_REGEX.exec(normalized);
  if (!match) return false;

  const payload = match[1];
  const providedSignature = match[2];
  const digest = await computeHmacSha256(
    resolveLicenseSecret(),
    `${LICENSE_DOMAIN_PREFIX}${payload}`
  );
  const expectedSignature = encodeSignatureBlock(digest);
  return constantTimeEqual(expectedSignature, providedSignature);
}

/**
 * Validação síncrona bit-a-bit idêntica usada na inicialização instantânea da UI
 * (sempre reconfirmada via validateLicenseKey / crypto.subtle no carregamento).
 */
export function validateLicenseKeySync(rawKey: string): boolean {
  const normalized = normalizeLicenseKey(rawKey);
  const match = LICENSE_KEY_REGEX.exec(normalized);
  if (!match) return false;

  const payload = match[1];
  const providedSignature = match[2];
  const digest = hmacSha256Sync(resolveLicenseSecret(), `${LICENSE_DOMAIN_PREFIX}${payload}`);
  const expectedSignature = encodeSignatureBlock(digest);
  return constantTimeEqual(expectedSignature, providedSignature);
}

/**
 * Gera uma chave assinada HMAC-SHA256 no formato 3DL-XXXX-XXXX-XXXX-XXXX (usada em testes).
 */
export async function generateLicenseKey(identifier = 'CLIENTE'): Promise<string> {
  const seedDigest = await computeHmacSha256(
    resolveLicenseSecret(),
    `SEED:${identifier.trim().toUpperCase()}`
  );
  let payloadRaw = '';
  for (let i = 0; i < 8; i++) {
    payloadRaw += LICENSE_ALPHABET[seedDigest[i] & 31];
  }
  const payload = `${payloadRaw.slice(0, 4)}-${payloadRaw.slice(4, 8)}`;
  const sigDigest = await computeHmacSha256(
    resolveLicenseSecret(),
    `${LICENSE_DOMAIN_PREFIX}${payload}`
  );
  const signature = encodeSignatureBlock(sigDigest);
  return `3DL-${payload}-${signature}`;
}

export function getBuildPlanMode(): PlanMode {
  if (typeof __APP_PLAN_MODE__ !== 'undefined' && isValidPlanMode(__APP_PLAN_MODE__)) {
    return __APP_PLAN_MODE__;
  }
  return DEFAULT_APP_MODE;
}

export function loadStoredLicense(): StoredLicenseRecord | null {
  try {
    // Limpa formato antigo incompatível (v1) se existir
    if (localStorage.getItem(LEGACY_LICENSE_STORAGE_KEY)) {
      localStorage.removeItem(LEGACY_LICENSE_STORAGE_KEY);
    }

    const raw = localStorage.getItem(LICENSE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredLicenseRecord>;
    if (typeof parsed.key === 'string' && validateLicenseKeySync(parsed.key)) {
      return {
        key: normalizeLicenseKey(parsed.key),
        activatedAt:
          typeof parsed.activatedAt === 'string' ? parsed.activatedAt : new Date().toISOString(),
      };
    }
  } catch {
    // Ignora falhas de acesso ao localStorage
  }
  return null;
}

export async function saveStoredLicense(rawKey: string): Promise<StoredLicenseRecord | null> {
  const valid = await validateLicenseKey(rawKey);
  if (!valid) return null;

  const record: StoredLicenseRecord = {
    key: normalizeLicenseKey(rawKey),
    activatedAt: new Date().toISOString(),
  };
  try {
    localStorage.setItem(LICENSE_STORAGE_KEY, JSON.stringify(record));
  } catch {
    // Ignora erros de cota
  }
  return record;
}

export function clearStoredLicense(): void {
  try {
    localStorage.removeItem(LICENSE_STORAGE_KEY);
  } catch {
    // Ignora erros de storage
  }
}

export function loadDevPreviewPlan(): PlanMode | null {
  if (getBuildPlanMode() !== 'dev_open') return null;
  try {
    const raw = localStorage.getItem(DEV_PREVIEW_STORAGE_KEY);
    if (isValidPlanMode(raw)) return raw;
  } catch {
    // Ignora erros de storage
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
    // Ignora erros de storage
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

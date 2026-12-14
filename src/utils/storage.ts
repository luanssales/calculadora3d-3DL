import {
  createDefaultQuoteA4Draft,
  createDefaultState,
  DEFAULT_COMPANY,
  DEFAULT_EQUIPMENTS,
  DEFAULT_FILAMENTS,
  DEFAULT_PARAMS,
  DEFAULT_SAVED_COLORS,
  STATE_VERSION,
  STORAGE_KEY,
} from '../data/defaults';
import type { PersistedAppState } from '../types';
import { createDefaultAppThemeState, DEFAULT_APP_THEME_COLORS } from './appTheme';
import type { StoredLicenseRecord } from './licenseManager';

export function loadPersistedState(): PersistedAppState {
  const fallback = createDefaultState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PersistedAppState>;
    return mergeWithDefaults(parsed);
  } catch {
    return fallback;
  }
}

export function savePersistedState(state: PersistedAppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function mergeWithDefaults(parsed: Partial<PersistedAppState>): PersistedAppState {
  const fallback = createDefaultState();

  const filaments =
    Array.isArray(parsed.filaments) && parsed.filaments.length > 0
      ? parsed.filaments
      : DEFAULT_FILAMENTS.map((f) => ({ ...f }));

  const equipments =
    Array.isArray(parsed.equipments) && parsed.equipments.length > 0
      ? parsed.equipments
      : DEFAULT_EQUIPMENTS.map((e) => ({ ...e }));

  const params = {
    ...DEFAULT_PARAMS,
    ...(parsed.params ?? {}),
  };

  if (!filaments.some((f) => f.id === params.defaultFilamentId)) {
    params.defaultFilamentId = filaments[0].id;
  }
  if (!equipments.some((e) => e.id === params.defaultEquipmentId)) {
    params.defaultEquipmentId = equipments[0].id;
  }

  const company = {
    ...DEFAULT_COMPANY,
    ...(parsed.company ?? {}),
  };

  const defaultAppTheme = createDefaultAppThemeState();
  const rawTheme = parsed.appTheme;
  const appTheme = rawTheme
    ? {
        activeThemeId:
          typeof rawTheme.activeThemeId === 'string' && rawTheme.activeThemeId
            ? rawTheme.activeThemeId
            : defaultAppTheme.activeThemeId,
        colors: {
          ...DEFAULT_APP_THEME_COLORS,
          ...(rawTheme.colors ?? {}),
        },
        savedThemes: Array.isArray(rawTheme.savedThemes)
          ? rawTheme.savedThemes
              .filter((t) => t && typeof t.id === 'string' && typeof t.name === 'string')
              .map((t) => ({
                id: t.id,
                name: t.name,
                colors: {
                  ...DEFAULT_APP_THEME_COLORS,
                  ...(t.colors ?? {}),
                },
              }))
          : [],
      }
    : defaultAppTheme;

  const nextQuoteSeq =
    typeof parsed.nextQuoteSeq === 'number' && parsed.nextQuoteSeq >= 1
      ? Math.floor(parsed.nextQuoteSeq)
      : 1;

  const defaultDraft = createDefaultQuoteA4Draft(company, nextQuoteSeq);
  const rawDraft = parsed.quoteA4;

  const quoteA4 = rawDraft
    ? {
        ...defaultDraft,
        ...rawDraft,
        items: Array.isArray(rawDraft.items)
          ? rawDraft.items.map((it) => ({
              id: String(it.id || `a4-${Math.random().toString(36).slice(2, 7)}`),
              description: typeof it.description === 'string' ? it.description : '',
              material: typeof it.material === 'string' ? it.material : '',
              color: typeof it.color === 'string' ? it.color : '',
              quantity: Math.max(1, Math.floor(Number(it.quantity) || 1)),
              unitPrice: Math.max(0, Number(it.unitPrice) || 0),
              autoUnitPrice:
                typeof it.autoUnitPrice === 'number' && Number.isFinite(it.autoUnitPrice)
                  ? Math.max(0, it.autoUnitPrice)
                  : null,
              isManualPrice: Boolean(it.isManualPrice),
            }))
          : [],
      }
    : defaultDraft;

  const savedColors: string[] = Array.isArray(parsed.savedColors)
    ? (() => {
        const seen = new Set<string>();
        const list: string[] = [];
        for (const raw of parsed.savedColors) {
          if (typeof raw !== 'string') continue;
          const trimmed = raw.trim();
          if (!trimmed) continue;
          const key = trimmed.toLocaleLowerCase('pt-BR');
          if (seen.has(key)) continue;
          seen.add(key);
          list.push(trimmed);
        }
        return list;
      })()
    : [...DEFAULT_SAVED_COLORS];

  return {
    version: STATE_VERSION,
    company,
    appTheme,
    params,
    filaments,
    equipments,
    savedColors,
    quickItem: {
      ...fallback.quickItem,
      ...(parsed.quickItem ?? {}),
      color: typeof parsed.quickItem?.color === 'string' ? parsed.quickItem.color : '',
      manualUnitPrice:
        typeof parsed.quickItem?.manualUnitPrice === 'number' &&
        Number.isFinite(parsed.quickItem.manualUnitPrice) &&
        parsed.quickItem.manualUnitPrice > 0
          ? parsed.quickItem.manualUnitPrice
          : null,
    },
    quickClientName:
      typeof parsed.quickClientName === 'string' ? parsed.quickClientName : '',
    batchItems: Array.isArray(parsed.batchItems)
      ? parsed.batchItems.map((it) => ({
          ...it,
          color: typeof it.color === 'string' ? it.color : '',
          manualUnitPrice:
            typeof it.manualUnitPrice === 'number' &&
            Number.isFinite(it.manualUnitPrice) &&
            it.manualUnitPrice > 0
              ? it.manualUnitPrice
              : null,
        }))
      : [],
    batchTitle:
      typeof parsed.batchTitle === 'string' && parsed.batchTitle.trim()
        ? parsed.batchTitle
        : fallback.batchTitle,
    batchClientName:
      typeof parsed.batchClientName === 'string' ? parsed.batchClientName : '',
    history: Array.isArray(parsed.history) ? parsed.history : [],
    quoteA4,
    nextQuoteSeq,
  };
}

export interface BackupPayloadWithLicense {
  state: PersistedAppState;
  licenseKey: string | null;
  licenseHolder: string | null;
}

export function exportBackupJSON(
  state: PersistedAppState,
  license?: StoredLicenseRecord | null
): void {
  const payload = {
    app: 'Calculadora 3DL',
    exportedAt: new Date().toISOString(),
    license: license
      ? {
          key: license.key,
          activatedAt: license.activatedAt,
          ...(license.holder ? { holder: license.holder } : {}),
        }
      : null,
    data: state,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `backup-calculadora-3dl-${stamp}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseBackupJSONWithLicense(rawText: string): BackupPayloadWithLicense {
  const parsed = JSON.parse(rawText);
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Arquivo JSON inválido.');
  }
  const candidate =
    parsed.data && typeof parsed.data === 'object' ? parsed.data : parsed;

  if (!candidate.company && !candidate.filaments && !candidate.params) {
    throw new Error('O JSON não contém dados válidos da Calculadora 3DL.');
  }

  let licenseKey: string | null = null;
  let licenseHolder: string | null = null;
  if (parsed.license && typeof parsed.license === 'object' && typeof parsed.license.key === 'string') {
    licenseKey = parsed.license.key;
    if (typeof parsed.license.holder === 'string' && parsed.license.holder.trim()) {
      licenseHolder = parsed.license.holder.trim();
    }
  } else if (typeof parsed.licenseKey === 'string') {
    licenseKey = parsed.licenseKey;
  }

  return {
    state: mergeWithDefaults(candidate as Partial<PersistedAppState>),
    licenseKey,
    licenseHolder,
  };
}

export function parseBackupJSON(rawText: string): PersistedAppState {
  return parseBackupJSONWithLicense(rawText).state;
}

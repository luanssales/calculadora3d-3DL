import type { AppThemeColors, AppThemeState } from '../types';

export type RgbTuple = [number, number, number];

export interface AppThemePreset {
  id: string;
  name: string;
  subtitle: string;
  colors: AppThemeColors;
}

export const APP_THEME_PRESETS: AppThemePreset[] = [
  {
    id: '3dl',
    name: '3DL Padrão',
    subtitle: 'Roxo Neon',
    colors: {
      bgMain: '#181030',
      bgCard: '#281848',
      primary: '#502098',
      accent: '#8B5CF6',
      textMain: '#F8F8F8',
      a4Accent: '#502098',
      syncA4WithAppPrimary: true,
    },
  },
  {
    id: 'graphite',
    name: 'Grafite Executivo',
    subtitle: 'Minimalista Dark',
    colors: {
      bgMain: '#09090B',
      bgCard: '#18181B',
      primary: '#3F3F46',
      accent: '#A1A1AA',
      textMain: '#FAFAFA',
      a4Accent: '#3F3F46',
      syncA4WithAppPrimary: true,
    },
  },
  {
    id: 'blue',
    name: 'Azul Cyber Tech',
    subtitle: 'Engenharia & CAD',
    colors: {
      bgMain: '#0B1120',
      bgCard: '#1E293B',
      primary: '#1D4ED8',
      accent: '#38BDF8',
      textMain: '#F8FAFC',
      a4Accent: '#1D4ED8',
      syncA4WithAppPrimary: true,
    },
  },
  {
    id: 'emerald',
    name: 'Esmeralda Studio',
    subtitle: 'Moderno & Preciso',
    colors: {
      bgMain: '#022C22',
      bgCard: '#064E3B',
      primary: '#059669',
      accent: '#34D399',
      textMain: '#ECFDF5',
      a4Accent: '#059669',
      syncA4WithAppPrimary: true,
    },
  },
  {
    id: 'orange',
    name: 'Laranja Maker',
    subtitle: 'Oficina Industrial',
    colors: {
      bgMain: '#1C1917',
      bgCard: '#292524',
      primary: '#C2410C',
      accent: '#FB923C',
      textMain: '#FAFAF9',
      a4Accent: '#C2410C',
      syncA4WithAppPrimary: true,
    },
  },
  {
    id: 'crimson',
    name: 'Crimson Dark',
    subtitle: 'Sofisticado',
    colors: {
      bgMain: '#1A0B12',
      bgCard: '#2D111C',
      primary: '#9F1239',
      accent: '#FB7185',
      textMain: '#FFF1F2',
      a4Accent: '#9F1239',
      syncA4WithAppPrimary: true,
    },
  },
];

export const DEFAULT_APP_THEME_COLORS: AppThemeColors = {
  ...APP_THEME_PRESETS[0].colors,
};

export function createDefaultAppThemeState(): AppThemeState {
  return {
    activeThemeId: '3dl',
    colors: { ...DEFAULT_APP_THEME_COLORS },
    savedThemes: [],
  };
}

export function sanitizeHexColor(hex: string | undefined, fallback: string): string {
  if (!hex) return fallback;
  const cleaned = hex.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(cleaned)) return cleaned;
  return fallback;
}

export function hexToRgbTuple(hex: string, fallback = '#502098'): RgbTuple {
  const safe = sanitizeHexColor(hex, fallback).slice(1);
  return [
    parseInt(safe.slice(0, 2), 16),
    parseInt(safe.slice(2, 4), 16),
    parseInt(safe.slice(4, 6), 16),
  ];
}

export function rgbTupleToHex([r, g, b]: RgbTuple): string {
  return (
    '#' +
    [r, g, b]
      .map((c) => Math.max(0, Math.min(255, Math.round(c))).toString(16).padStart(2, '0'))
      .join('')
  );
}

export function mixRgbTuple(a: RgbTuple, b: RgbTuple, ratioB: number): RgbTuple {
  return [
    Math.round(a[0] * (1 - ratioB) + b[0] * ratioB),
    Math.round(a[1] * (1 - ratioB) + b[1] * ratioB),
    Math.round(a[2] * (1 - ratioB) + b[2] * ratioB),
  ];
}

function rgbaStr([r, g, b]: RgbTuple, alpha: number): string {
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Aplica as variáveis CSS do tema escolhido no elemento :root em tempo real.
 */
export function applyAppThemeToRoot(rawColors: AppThemeColors): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;

  const bgMain = sanitizeHexColor(rawColors.bgMain, DEFAULT_APP_THEME_COLORS.bgMain);
  const bgCard = sanitizeHexColor(rawColors.bgCard, DEFAULT_APP_THEME_COLORS.bgCard);
  const primary = sanitizeHexColor(rawColors.primary, DEFAULT_APP_THEME_COLORS.primary);
  const accent = sanitizeHexColor(rawColors.accent, DEFAULT_APP_THEME_COLORS.accent);
  const textMain = sanitizeHexColor(rawColors.textMain, DEFAULT_APP_THEME_COLORS.textMain);

  const bgMainRgb = hexToRgbTuple(bgMain);
  const bgCardRgb = hexToRgbTuple(bgCard);
  const primaryRgb = hexToRgbTuple(primary);
  const accentRgb = hexToRgbTuple(accent);
  const textMainRgb = hexToRgbTuple(textMain);

  const bgMainDeep = rgbTupleToHex(mixRgbTuple(bgMainRgb, primaryRgb, 0.18));
  const bgCardSubtle = rgbTupleToHex(mixRgbTuple(bgMainRgb, bgCardRgb, 0.52));
  const bgCardHover = rgbTupleToHex(mixRgbTuple(bgCardRgb, accentRgb, 0.16));
  const bgInput = rgbTupleToHex(mixRgbTuple(bgMainRgb, [0, 0, 0], 0.12));
  const primaryHover = rgbTupleToHex(mixRgbTuple(primaryRgb, accentRgb, 0.28));
  const accentSoft = rgbTupleToHex(mixRgbTuple(accentRgb, [255, 255, 255], 0.48));
  const textMuted = rgbTupleToHex(mixRgbTuple(textMainRgb, bgCardRgb, 0.34));
  const textDim = rgbTupleToHex(mixRgbTuple(textMainRgb, bgCardRgb, 0.5));

  // Variáveis principais solicitadas
  root.style.setProperty('--bg-main', bgMain);
  root.style.setProperty('--bg-card', bgCard);
  root.style.setProperty('--bg-input', bgInput);
  root.style.setProperty('--color-primary', primary);
  root.style.setProperty('--color-accent', accent);
  root.style.setProperty('--text-main', textMain);
  root.style.setProperty('--text-muted', textMuted);

  // Variáveis derivadas para gradientes, bordas, hover e glows consistentes
  root.style.setProperty('--bg-main-deep', bgMainDeep);
  root.style.setProperty('--bg-card-subtle', bgCardSubtle);
  root.style.setProperty('--bg-card-hover', bgCardHover);
  root.style.setProperty('--color-primary-hover', primaryHover);
  root.style.setProperty('--color-accent-soft', accentSoft);
  root.style.setProperty('--text-dim', textDim);
  root.style.setProperty('--border-subtle', rgbaStr(accentRgb, 0.24));
  root.style.setProperty('--border-strong', rgbaStr(accentRgb, 0.52));
  root.style.setProperty('--glow-accent', rgbaStr(accentRgb, 0.42));
  root.style.setProperty('--aura-top', rgbaStr(accentRgb, 0.16));
  root.style.setProperty('--aura-side', rgbaStr(primaryRgb, 0.24));
  root.style.setProperty('--header-bg', rgbaStr(bgMainRgb, 0.92));
  root.style.setProperty('--card-bg-alpha', rgbaStr(bgCardRgb, 0.96));
  root.style.setProperty('--primary-soft-bg', rgbaStr(primaryRgb, 0.38));

  // Atualiza theme-color da barra de status mobile/PWA
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', bgMain);
  }
}

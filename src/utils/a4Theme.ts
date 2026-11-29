import QRCode from 'qrcode';
import type { A4QrMode, AppThemeState, CompanyData } from '../types';
import {
  APP_THEME_PRESETS,
  hexToRgbTuple,
  mixRgbTuple,
  rgbTupleToHex,
  sanitizeHexColor,
  type RgbTuple,
} from './appTheme';

export interface ResolvedA4Theme {
  name: string;
  primary: string;
  secondary: string;
  darkTitle: string;
  tintBg: string;
  tintBorder: string;
  zebraBg: string;
  primaryRgb: RgbTuple;
  secondaryRgb: RgbTuple;
  darkTitleRgb: RgbTuple;
  tintBgRgb: RgbTuple;
  tintBorderRgb: RgbTuple;
  zebraBgRgb: RgbTuple;
}

export const A4_QR_MODE_OPTIONS: {
  id: A4QrMode;
  label: string;
  defaultCaption: string;
}[] = [
  { id: 'whatsapp', label: 'WhatsApp', defaultCaption: 'Fale no WhatsApp' },
  { id: 'instagram', label: 'Instagram', defaultCaption: 'Siga no Instagram' },
  { id: 'pix', label: 'Chave Pix', defaultCaption: 'Pague via Pix' },
  { id: 'custom', label: 'Link Personalizado', defaultCaption: 'Acesse nosso link' },
];

export function getDefaultQrCaption(mode: A4QrMode): string {
  return A4_QR_MODE_OPTIONS.find((opt) => opt.id === mode)?.defaultCaption ?? 'Escaneie o QR Code';
}

const WHITE_RGB: RgbTuple = [255, 255, 255];
const DARK_RGB: RgbTuple = [18, 18, 22];

/**
 * Resolve as cores da Folha A4 (e PDF) a partir do tema global do app.
 * Se syncA4WithAppPrimary = true, usa primary -> accent do app;
 * caso contrário, usa a4Accent dedicado com degradê harmonioso derivado.
 */
export function resolveA4Theme(appTheme: AppThemeState): ResolvedA4Theme {
  const { colors, activeThemeId, savedThemes } = appTheme;

  const primary = colors.syncA4WithAppPrimary
    ? sanitizeHexColor(colors.primary, '#502098')
    : sanitizeHexColor(colors.a4Accent, '#502098');

  const primaryRgb = hexToRgbTuple(primary);

  const secondary = colors.syncA4WithAppPrimary
    ? sanitizeHexColor(colors.accent, '#8B5CF6')
    : rgbTupleToHex(mixRgbTuple(primaryRgb, WHITE_RGB, 0.3));

  const secondaryRgb = hexToRgbTuple(secondary);
  const darkTitleRgb = mixRgbTuple(primaryRgb, DARK_RGB, 0.34);
  const darkTitle = rgbTupleToHex(darkTitleRgb);

  const tintBgRgb = mixRgbTuple(primaryRgb, WHITE_RGB, 0.94);
  const tintBorderRgb = mixRgbTuple(primaryRgb, WHITE_RGB, 0.78);
  const zebraBgRgb = mixRgbTuple(primaryRgb, WHITE_RGB, 0.97);

  const presetMatch = APP_THEME_PRESETS.find((p) => p.id === activeThemeId);
  const savedMatch = savedThemes.find((s) => s.id === activeThemeId);
  const baseName = presetMatch?.name ?? savedMatch?.name ?? 'Personalizado';
  const name = colors.syncA4WithAppPrimary ? baseName : `${baseName} (A4 Custom)`;

  return {
    name,
    primary,
    secondary,
    darkTitle,
    tintBg: rgbTupleToHex(tintBgRgb),
    tintBorder: rgbTupleToHex(tintBorderRgb),
    zebraBg: rgbTupleToHex(zebraBgRgb),
    primaryRgb,
    secondaryRgb,
    darkTitleRgb,
    tintBgRgb,
    tintBorderRgb,
    zebraBgRgb,
  };
}

export interface ResolvedQrPayload {
  enabled: boolean;
  value: string;
  caption: string;
  missingHint: string;
}

export function resolveA4QrPayload(
  company: Pick<
    CompanyData,
    'qrEnabled' | 'qrMode' | 'whatsapp' | 'instagram' | 'pixKey' | 'qrCustomUrl' | 'qrCaption'
  >
): ResolvedQrPayload {
  if (!company.qrEnabled) {
    return { enabled: false, value: '', caption: '', missingHint: '' };
  }

  const caption = (company.qrCaption || '').trim() || getDefaultQrCaption(company.qrMode);

  switch (company.qrMode) {
    case 'whatsapp': {
      const digits = (company.whatsapp || '').replace(/\D/g, '');
      if (!digits) {
        return {
          enabled: true,
          value: '',
          caption,
          missingHint: 'Preencha o campo WhatsApp para gerar o QR Code.',
        };
      }
      const fullNumber = digits.startsWith('55') && digits.length >= 12 ? digits : `55${digits}`;
      return {
        enabled: true,
        value: `https://wa.me/${fullNumber}`,
        caption,
        missingHint: '',
      };
    }

    case 'instagram': {
      const raw = (company.instagram || '').trim();
      if (!raw) {
        return {
          enabled: true,
          value: '',
          caption,
          missingHint: 'Preencha o campo Instagram / Site para gerar o QR Code.',
        };
      }
      const value = /^https?:\/\//i.test(raw)
        ? raw
        : `https://instagram.com/${raw
            .replace(/^@+/, '')
            .replace(/^instagram\.com\//i, '')
            .replace(/^\/+/, '')}`;
      return {
        enabled: true,
        value,
        caption,
        missingHint: '',
      };
    }

    case 'pix': {
      const pix = (company.pixKey || '').trim();
      if (!pix) {
        return {
          enabled: true,
          value: '',
          caption,
          missingHint: 'Preencha a Chave Pix para gerar o QR Code.',
        };
      }
      return {
        enabled: true,
        value: pix,
        caption,
        missingHint: '',
      };
    }

    case 'custom': {
      const link = (company.qrCustomUrl || '').trim();
      if (!link) {
        return {
          enabled: true,
          value: '',
          caption,
          missingHint: 'Informe o link personalizado para gerar o QR Code.',
        };
      }
      return {
        enabled: true,
        value: link,
        caption,
        missingHint: '',
      };
    }
  }
}

export async function generateA4QrDataUrl(
  value: string,
  darkHex: string = '#18181B'
): Promise<string | null> {
  if (!value.trim()) return null;
  try {
    return await QRCode.toDataURL(value.trim(), {
      width: 240,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: {
        dark: sanitizeHexColor(darkHex, '#18181B'),
        light: '#FFFFFF',
      },
    });
  } catch {
    return null;
  }
}

import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  createDefaultState,
  DEFAULT_EQUIPMENTS,
  DEFAULT_FILAMENTS,
  DEFAULT_PARAMS,
} from '../data/defaults';
import type { GlobalParams, QuoteItemInput } from '../types';
import {
  computeHmacSha256,
  generateLicenseKey,
  hmacSha256Sync,
  normalizeLicenseKey,
  resolveEffectivePlan,
  validateLicenseKey,
  validateLicenseKeySync,
} from '../utils/licenseManager';
import { calculateItemPricing } from '../utils/pricing';
import { parseBackupJSONWithLicense } from '../utils/storage';
import {
  buildUpgradeWhatsAppUrl,
  canAddToCatalog,
  DEFAULT_APP_MODE,
  isFeatureAllowed,
  PLAN_POLICIES,
  UPGRADE_WHATSAPP_DIRECT_URL,
  type PlanFeatureKey,
} from './planConfig';

const ALL_FEATURES: PlanFeatureKey[] = [
  'quickBasicCalc',
  'unlimitedCatalog',
  'batchQuotes',
  'quoteA4WhiteLabel',
  'advancedPricingRules',
  'customThemes',
  'jsonBackup',
];

describe('Controle de Planos e Licença HMAC-SHA256 — Calculadora 3DL', () => {
  it('mantém DEFAULT_APP_MODE em dev_open e libera 100% dos recursos em dev_open e full', () => {
    expect(DEFAULT_APP_MODE).toBe('dev_open');

    for (const mode of ['dev_open', 'full'] as const) {
      for (const feature of ALL_FEATURES) {
        expect(isFeatureAllowed(mode, feature)).toBe(true);
      }
      expect(PLAN_POLICIES[mode].limits.maxFilaments).toBeNull();
      expect(PLAN_POLICIES[mode].limits.maxEquipments).toBeNull();
    }
  });

  it('aplica exatamente as regras de bloqueio e limites da Versão Teste (free)', () => {
    expect(isFeatureAllowed('free', 'quickBasicCalc')).toBe(true);
    expect(isFeatureAllowed('free', 'unlimitedCatalog')).toBe(false);
    expect(isFeatureAllowed('free', 'batchQuotes')).toBe(false);
    expect(isFeatureAllowed('free', 'quoteA4WhiteLabel')).toBe(false);
    expect(isFeatureAllowed('free', 'advancedPricingRules')).toBe(false);
    expect(isFeatureAllowed('free', 'customThemes')).toBe(false);
    expect(isFeatureAllowed('free', 'jsonBackup')).toBe(false);

    expect(PLAN_POLICIES.free.limits.maxFilaments).toBe(2);
    expect(PLAN_POLICIES.free.limits.maxEquipments).toBe(2);

    // Fronteira de adição no catálogo Free (até 2 permitidos)
    expect(canAddToCatalog('free', 'filament', 0)).toBe(true);
    expect(canAddToCatalog('free', 'filament', 1)).toBe(true);
    expect(canAddToCatalog('free', 'filament', 2)).toBe(false);
    expect(canAddToCatalog('free', 'filament', 4)).toBe(false);

    expect(canAddToCatalog('free', 'equipment', 1)).toBe(true);
    expect(canAddToCatalog('free', 'equipment', 2)).toBe(false);

    // Sem limite no dev_open e no full
    expect(canAddToCatalog('dev_open', 'filament', 50)).toBe(true);
    expect(canAddToCatalog('full', 'equipment', 50)).toBe(true);
  });

  it('desativa regra >7h e taxa de marketplace quando enableAdvancedRules é false (plano free)', () => {
    const paramsLowLoss: GlobalParams = { ...DEFAULT_PARAMS, lossMarginPercent: 4 };
    const longItemWithFee: QuoteItemInput = {
      id: 'plan-test-item',
      description: 'Peça Longa',
      filamentId: 'fil-pla',
      equipmentId: 'eq-bambu-a1',
      plateWeightG: 150,
      printHours: 8,
      printMinutes: 30, // > 7h
      piecesPerPlate: 1,
      profitMarginPercent: 100,
      packagingCost: 0,
      laborCost: 0,
      accessoriesCost: 0,
      marketplaceFeePercent: 18,
    };

    const fullRes = calculateItemPricing(
      longItemWithFee,
      DEFAULT_FILAMENTS,
      DEFAULT_EQUIPMENTS,
      paramsLowLoss,
      { enableAdvancedRules: true }
    );
    expect(fullRes.longPrintLossTriggered).toBe(true);
    expect(fullRes.appliedLossPercent).toBe(10);
    expect(fullRes.marketplaceFeePercent).toBe(18);
    expect(fullRes.marketplaceFeeAmount).toBeGreaterThan(0);

    const freeRes = calculateItemPricing(
      longItemWithFee,
      DEFAULT_FILAMENTS,
      DEFAULT_EQUIPMENTS,
      paramsLowLoss,
      { enableAdvancedRules: false }
    );
    expect(freeRes.longPrintLossTriggered).toBe(false);
    expect(freeRes.appliedLossPercent).toBe(4);
    expect(freeRes.marketplaceFeePercent).toBe(0);
    expect(freeRes.marketplaceFeeAmount).toBe(0);
    expect(freeRes.finalPrice).toBeCloseTo(freeRes.basePrice, 5);
  });

  it('garante paridade bit-a-bit entre Web Crypto HMAC-SHA256, fallback TS e Node crypto', async () => {
    const secret = '3DL-TEST-SECRET-2026';
    const message = '3DL:LICENSE:FULL:V1:ABCD-2345';

    const webCryptoBytes = await computeHmacSha256(secret, message);
    const syncFallbackBytes = hmacSha256Sync(secret, message);
    const nodeCryptoBytes = new Uint8Array(
      createHmac('sha256', secret).update(message).digest()
    );

    expect(Array.from(webCryptoBytes)).toEqual(Array.from(nodeCryptoBytes));
    expect(Array.from(syncFallbackBytes)).toEqual(Array.from(nodeCryptoBytes));
  });

  it('valida chaves HMAC-SHA256 no formato 3DL-XXXX-XXXX-XXXX-XXXX e recusa chaves adulteradas', async () => {
    const key = await generateLicenseKey('João Silva');
    expect(key).toMatch(/^3DL-[0-9A-Z]{4}-[0-9A-Z]{4}-[0-9A-Z]{4}-[0-9A-Z]{4}$/);
    expect(await validateLicenseKey(key)).toBe(true);
    expect(validateLicenseKeySync(key)).toBe(true);

    // Aceita minúsculas, espaços extras ou colado sem hifens
    expect(await validateLicenseKey(`  ${key.toLowerCase()}  `)).toBe(true);
    expect(await validateLicenseKey(key.replace(/-/g, ''))).toBe(true);
    expect(normalizeLicenseKey(key.replace(/-/g, '').toLowerCase())).toBe(key);

    // Recusa chave adulterada em 1 caractere ou inválida
    const tampered = `${key.slice(0, -1)}${key.endsWith('A') ? 'B' : 'A'}`;
    expect(await validateLicenseKey(tampered)).toBe(false);
    expect(validateLicenseKeySync(tampered)).toBe(false);
    expect(await validateLicenseKey('3DL-AAAA-BBBB-CCCC-DDDD')).toBe(false);
    expect(await validateLicenseKey('')).toBe(false);
  });

  it('preserva e extrai a chave de licença embutida no backup JSON', async () => {
    const key = await generateLicenseKey('Estúdio 3DL');
    const rawBackup = JSON.stringify({
      app: 'Calculadora 3DL',
      exportedAt: new Date().toISOString(),
      license: { key, activatedAt: '2026-11-30T12:00:00.000Z' },
      data: createDefaultState(),
    });

    const parsed = parseBackupJSONWithLicense(rawBackup);
    expect(parsed.licenseKey).toBe(key);
    expect(await validateLicenseKey(parsed.licenseKey!)).toBe(true);
    expect(parsed.state.filaments.length).toBeGreaterThan(0);
  });

  it('resolve corretamente o plano efetivo e gera link direto do WhatsApp', () => {
    expect(
      resolveEffectivePlan({ buildPlan: 'dev_open', hasValidLicense: false, devPreviewPlan: null })
    ).toBe('dev_open');
    expect(
      resolveEffectivePlan({ buildPlan: 'dev_open', hasValidLicense: false, devPreviewPlan: 'free' })
    ).toBe('free');
    expect(
      resolveEffectivePlan({ buildPlan: 'dev_open', hasValidLicense: false, devPreviewPlan: 'full' })
    ).toBe('full');

    expect(
      resolveEffectivePlan({ buildPlan: 'free', hasValidLicense: false, devPreviewPlan: 'dev_open' })
    ).toBe('free');
    expect(
      resolveEffectivePlan({ buildPlan: 'free', hasValidLicense: true, devPreviewPlan: null })
    ).toBe('full');

    expect(
      resolveEffectivePlan({ buildPlan: 'full', hasValidLicense: false, devPreviewPlan: 'free' })
    ).toBe('full');

    expect(UPGRADE_WHATSAPP_DIRECT_URL).toBe(
      'https://wa.me/5519992723145?text=Ol%C3%A1!%20Quero%20adquirir%20a%20licen%C3%A7a%20Full%20da%20Calculadora%203DL.'
    );
    expect(buildUpgradeWhatsAppUrl()).toBe(UPGRADE_WHATSAPP_DIRECT_URL);
  });
});

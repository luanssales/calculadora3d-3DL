import { describe, expect, it } from 'vitest';
import {
  DEFAULT_EQUIPMENTS,
  DEFAULT_FILAMENTS,
  DEFAULT_PARAMS,
} from '../data/defaults';
import type { GlobalParams, QuoteItemInput } from '../types';
import {
  generateLicenseKey,
  normalizeLicenseKey,
  resolveEffectivePlan,
  validateLicenseKey,
} from '../utils/license';
import { calculateItemPricing } from '../utils/pricing';
import {
  buildUpgradeWhatsAppUrl,
  canAddToCatalog,
  DEFAULT_PLAN_MODE,
  isFeatureAllowed,
  PLAN_POLICIES,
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

describe('Controle de Planos e Licença — Calculadora 3DL', () => {
  it('mantém dev_open como modo padrão e libera 100% dos recursos em dev_open e full', () => {
    expect(DEFAULT_PLAN_MODE).toBe('dev_open');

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

  it('valida geração e checksum de chaves de licença offline', () => {
    const key = generateLicenseKey('CLIENTE01');
    expect(key).toMatch(/^3DL-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/);
    expect(validateLicenseKey(key)).toBe(true);
    expect(validateLicenseKey(`  ${key.toLowerCase()}  `)).toBe(true);
    expect(normalizeLicenseKey(` ${key.toLowerCase()} `)).toBe(key);

    // Chave adulterada ou malformada deve ser recusada
    const tampered = `${key.slice(0, -1)}${key.endsWith('A') ? 'B' : 'A'}`;
    expect(validateLicenseKey(tampered)).toBe(false);
    expect(validateLicenseKey('3DL-AAAA-BBBB-CCCC')).toBe(false);
    expect(validateLicenseKey('')).toBe(false);
  });

  it('resolve corretamente o plano efetivo conforme build, licença local e simulador dev', () => {
    // Build dev_open: padrão dev_open, mas permite simular free e full
    expect(
      resolveEffectivePlan({ buildPlan: 'dev_open', hasValidLicense: false, devPreviewPlan: null })
    ).toBe('dev_open');
    expect(
      resolveEffectivePlan({ buildPlan: 'dev_open', hasValidLicense: false, devPreviewPlan: 'free' })
    ).toBe('free');
    expect(
      resolveEffectivePlan({ buildPlan: 'dev_open', hasValidLicense: false, devPreviewPlan: 'full' })
    ).toBe('full');

    // Build free: trava em free sem chave e libera full com chave válida (ignora simulador)
    expect(
      resolveEffectivePlan({ buildPlan: 'free', hasValidLicense: false, devPreviewPlan: 'dev_open' })
    ).toBe('free');
    expect(
      resolveEffectivePlan({ buildPlan: 'free', hasValidLicense: true, devPreviewPlan: null })
    ).toBe('full');

    // Build full: sempre full
    expect(
      resolveEffectivePlan({ buildPlan: 'full', hasValidLicense: false, devPreviewPlan: 'free' })
    ).toBe('full');

    // Link de upgrade do WhatsApp inclui número oficial e recurso
    const url = buildUpgradeWhatsAppUrl('batchQuotes');
    expect(url).toContain('https://wa.me/5519992723145?text=');
    expect(decodeURIComponent(url)).toContain('Lote');
  });
});

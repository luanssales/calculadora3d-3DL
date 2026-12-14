import { describe, expect, it } from 'vitest';
import {
  DEFAULT_COMPANY,
  DEFAULT_EQUIPMENTS,
  DEFAULT_FILAMENTS,
  DEFAULT_PARAMS,
} from '../data/defaults';
import type { Equipment, GlobalParams, QuoteA4Draft, QuoteItemInput } from '../types';
import {
  calculateBatchSummary,
  calculateItemPricing,
  getEquipmentDepreciationPerHour,
  getFilamentCostPerGram,
} from './pricing';
import { buildQuoteA4WhatsAppMessage, calculateQuoteA4Totals } from './whatsapp';
import { resolveA4QrPayload, resolveA4Theme } from './a4Theme';
import { APP_THEME_PRESETS } from './appTheme';

describe('Motor de Precificação 3DL', () => {
  it('calcula custo por grama e depreciação/hora automática corretamente', () => {
    expect(getFilamentCostPerGram(DEFAULT_FILAMENTS[0])).toBeCloseTo(0.11, 5); // PLA 110/1000
    expect(getFilamentCostPerGram(DEFAULT_FILAMENTS[1])).toBeCloseTo(0.077, 5); // PETG 77/1000
    expect(getFilamentCostPerGram(DEFAULT_FILAMENTS[2])).toBeCloseTo(0.19, 5); // FLEX 190/1000
    expect(getFilamentCostPerGram(DEFAULT_FILAMENTS[3])).toBeCloseTo(0.065, 5); // ABS 65/1000

    // Bambu A1 Combo: R$ 4000 / 4000h = R$ 1,00/h
    expect(getEquipmentDepreciationPerHour(DEFAULT_EQUIPMENTS[0], 4000)).toBeCloseTo(1.0, 5);
  });

  it('calcula item padrão com tempo em horas e minutos separados e divisão 50/50 do lucro', () => {
    const item: QuoteItemInput = {
      id: 't1',
      description: 'Peça Teste',
      filamentId: 'fil-pla', // 0.11/g
      equipmentId: 'eq-bambu-a1', // 350W, R$1/h
      plateWeightG: 100,
      printHours: 2,
      printMinutes: 30, // 2.5h
      piecesPerPlate: 1,
      profitMarginPercent: 100,
      packagingCost: 2,
      laborCost: 5,
      accessoriesCost: 3,
      marketplaceFeePercent: 0,
    };

    const res = calculateItemPricing(item, DEFAULT_FILAMENTS, DEFAULT_EQUIPMENTS, DEFAULT_PARAMS);

    // Material: 100 * 0.11 = 11
    expect(res.materialCost).toBeCloseTo(11, 5);
    // Energia: 2.5 * 0.35 * 0.95 = 0.83125
    expect(res.energyCost).toBeCloseTo(0.83125, 5);
    // Depreciação: 2.5 * 1.0 = 2.5
    expect(res.depreciationCost).toBeCloseTo(2.5, 5);
    // Perda 10%: (11 + 0.83125 + 2.5) * 1.10 = 14.33125 * 1.10 = 15.764375
    expect(res.appliedLossPercent).toBe(10);
    expect(res.longPrintLossTriggered).toBe(false);
    expect(res.basePrintCost).toBeCloseTo(15.764375, 5);
    // Extras: 2 + 5 + 3 = 10 -> Custo Total = 25.764375
    expect(res.totalUnitCost).toBeCloseTo(25.764375, 5);
    // Margem 100%: Preço Base = Preço Final = 51.52875
    expect(res.finalPrice).toBeCloseTo(51.52875, 5);
    expect(res.netProfit).toBeCloseTo(25.764375, 5);
    expect(res.reinvestmentFund).toBeCloseTo(res.netProfit / 2, 5);
    expect(res.reserveCash).toBeCloseTo(res.netProfit / 2, 5);
  });

  it('aplica no mínimo 10% de perda quando tempo total da mesa > 7h', () => {
    const paramsLowLoss: GlobalParams = { ...DEFAULT_PARAMS, lossMarginPercent: 4 };
    const item: QuoteItemInput = {
      id: 't2',
      description: 'Impressão Longa',
      filamentId: 'fil-pla',
      equipmentId: 'eq-bambu-a1',
      plateWeightG: 200,
      printHours: 7,
      printMinutes: 15, // 7.25h > 7h
      piecesPerPlate: 2,
      profitMarginPercent: 80,
      packagingCost: 0,
      laborCost: 0,
      accessoriesCost: 0,
      marketplaceFeePercent: 0,
    };

    const res = calculateItemPricing(item, DEFAULT_FILAMENTS, DEFAULT_EQUIPMENTS, paramsLowLoss);
    expect(res.longPrintLossTriggered).toBe(true);
    expect(res.appliedLossPercent).toBe(10);

    // Se a perda global já for maior que 10% (ex: 15%), mantém 15%
    const resHighLoss = calculateItemPricing(item, DEFAULT_FILAMENTS, DEFAULT_EQUIPMENTS, {
      ...DEFAULT_PARAMS,
      lossMarginPercent: 15,
    });
    expect(resHighLoss.appliedLossPercent).toBe(15);
  });

  it('calcula gross-up de Taxa de Marketplace e alertas de desconto 15% e 30%', () => {
    const item: QuoteItemInput = {
      id: 't3',
      description: 'Chaveiro',
      filamentId: 'fil-pla',
      equipmentId: 'eq-bambu-a1',
      plateWeightG: 20,
      printHours: 0,
      printMinutes: 30,
      piecesPerPlate: 1,
      profitMarginPercent: 30, // margem pequena para 30% de desconto ficar abaixo do custo!
      packagingCost: 0,
      laborCost: 0,
      accessoriesCost: 0,
      marketplaceFeePercent: 18,
    };

    const res = calculateItemPricing(item, DEFAULT_FILAMENTS, DEFAULT_EQUIPMENTS, DEFAULT_PARAMS);

    // Preço final com gross-up: basePrice / (1 - 0.18)
    expect(res.finalPrice).toBeCloseTo(res.basePrice / 0.82, 5);
    // Lucro líquido = finalPrice * 0.82 - totalUnitCost === totalUnitCost * 0.30
    expect(res.netProfit).toBeCloseTo(res.totalUnitCost * 0.3, 5);

    // Desconto 15% sobre finalPrice: 0.85 * 1.30 = 1.105x custo -> ainda positivo
    expect(res.discount15Price).toBeCloseTo(res.finalPrice * 0.85, 5);
    expect(res.discount15Profit).toBeGreaterThan(0);
    expect(res.isDiscount15BelowCost).toBe(false);

    // Desconto 30% sobre finalPrice: 0.70 * 1.30 = 0.91x custo -> prejuízo!
    expect(res.discount30Price).toBeCloseTo(res.finalPrice * 0.7, 5);
    expect(res.discount30Profit).toBeLessThan(0);
    expect(res.isDiscount30BelowCost).toBe(true);
    // Pedido mínimo: abaixo de R$20
    expect(res.isBelowMinOrderPlate).toBe(true);
  });

  it('respeita depreciação fixa por hora e modos de aplicação global no lote', () => {
    const customEquipments: Equipment[] = [
      ...DEFAULT_EQUIPMENTS,
      {
        id: 'eq-fixed',
        name: 'K1 Max',
        powerW: 500,
        machineValue: 6000,
        useFixedDepreciation: true,
        fixedDepreciationPerHour: 2.5,
      },
    ];

    const paramsGlobalAll: GlobalParams = {
      ...DEFAULT_PARAMS,
      applyMode: 'global_all',
      defaultFilamentId: 'fil-abs',
      defaultEquipmentId: 'eq-fixed',
    };

    const items: QuoteItemInput[] = [
      {
        id: 'b1',
        description: 'Peça A',
        filamentId: 'fil-flex', // deve ser sobrescrito para ABS pelo global_all
        equipmentId: 'eq-bambu-a1', // deve ser sobrescrito para eq-fixed pelo global_all
        plateWeightG: 50,
        printHours: 1,
        printMinutes: 0,
        piecesPerPlate: 2,
        profitMarginPercent: 100,
        packagingCost: 0,
        laborCost: 0,
        accessoriesCost: 0,
        marketplaceFeePercent: 0,
      },
    ];

    const { results, summary } = calculateBatchSummary(
      items,
      DEFAULT_FILAMENTS,
      customEquipments,
      paramsGlobalAll
    );

    expect(results[0].effectiveFilament?.id).toBe('fil-abs');
    expect(results[0].effectiveEquipment?.id).toBe('eq-fixed');
    expect(results[0].depreciationPerHour).toBe(2.5);
    expect(summary.totalPieces).toBe(2);
    expect(summary.totalWeightG).toBe(50);
    expect(summary.totalTimeH).toBe(1);
  });

  it('calcula totais e desconto (R$ e %) no Orçamento A4 e gera resumo WhatsApp sem custos internos', () => {
    const draft: QuoteA4Draft = {
      quoteNumber: '#ORC-2026-001',
      issueDate: '2026-11-28',
      validity: '7 dias',
      clientName: 'Maria Souza',
      clientWhatsapp: '(19) 99999-1234',
      deliveryTime: '3 dias úteis',
      discountType: 'percent',
      discountValue: 10,
      extraNotes: 'Cor preto fosco',
      items: [
        { id: '1', description: 'Suporte Controle', material: 'PLA', quantity: 2, unitPrice: 40 },
        { id: '2', description: 'Frete', material: '', quantity: 1, unitPrice: 20 },
      ],
    };

    const totalsPct = calculateQuoteA4Totals(draft);
    expect(totalsPct.subtotal).toBeCloseTo(100, 5);
    expect(totalsPct.discountAmount).toBeCloseTo(10, 5);
    expect(totalsPct.finalTotal).toBeCloseTo(90, 5);

    const totalsFixed = calculateQuoteA4Totals({
      ...draft,
      discountType: 'fixed',
      discountValue: 15,
    });
    expect(totalsFixed.discountAmount).toBeCloseTo(15, 5);
    expect(totalsFixed.finalTotal).toBeCloseTo(85, 5);

    const msg = buildQuoteA4WhatsAppMessage(draft, {
      ...DEFAULT_COMPANY,
      pixKey: 'pix@3dl.com.br',
    });
    expect(msg).toContain('#ORC-2026-001');
    expect(msg).toContain('Maria Souza');
    expect(msg).toContain('pix@3dl.com.br');
    expect(msg.toLowerCase()).not.toContain('lucro');
    expect(msg.toLowerCase()).not.toContain('deprecia');
  });

  it('resolve os temas globais do app, cor sincronizada/dedicada da Folha A4 e payloads do QR Code', () => {
    expect(APP_THEME_PRESETS).toHaveLength(6);
    const emeraldPreset = APP_THEME_PRESETS.find((t) => t.id === 'emerald')!;
    expect(emeraldPreset.colors.primary).toBe('#059669');

    const syncedA4 = resolveA4Theme({
      activeThemeId: 'emerald',
      colors: emeraldPreset.colors,
      savedThemes: [],
    });
    expect(syncedA4.primary).toBe('#059669');
    expect(syncedA4.secondary).toBe('#34D399');

    const independentA4 = resolveA4Theme({
      activeThemeId: 'custom',
      colors: {
        ...emeraldPreset.colors,
        syncA4WithAppPrimary: false,
        a4Accent: '#0F766E',
      },
      savedThemes: [],
    });
    expect(independentA4.primary).toBe('#0F766E');

    const qrWpp = resolveA4QrPayload({
      ...DEFAULT_COMPANY,
      qrEnabled: true,
      qrMode: 'whatsapp',
      whatsapp: '(19) 99272-3145',
      qrCaption: 'Fale conosco',
    });
    expect(qrWpp.value).toBe('https://wa.me/5519992723145');
    expect(qrWpp.caption).toBe('Fale conosco');

    const qrInsta = resolveA4QrPayload({
      ...DEFAULT_COMPANY,
      qrEnabled: true,
      qrMode: 'instagram',
      instagram: '@luanssales',
      qrCaption: '',
    });
    expect(qrInsta.value).toBe('https://instagram.com/luanssales');
    expect(qrInsta.caption).toBe('Siga no Instagram');

    const qrPix = resolveA4QrPayload({
      ...DEFAULT_COMPANY,
      qrEnabled: true,
      qrMode: 'pix',
      pixKey: '19992723145',
      qrCaption: 'Pague via Pix',
    });
    expect(qrPix.value).toBe('19992723145');
    expect(qrPix.caption).toBe('Pague via Pix');

    const qrOff = resolveA4QrPayload({
      ...DEFAULT_COMPANY,
      qrEnabled: false,
      qrMode: 'whatsapp',
      qrCaption: '',
    });
    expect(qrOff.enabled).toBe(false);
    expect(qrOff.value).toBe('');
  });

  it('suporta preço de venda manual preservando custo base e recalculando lucro, margem e lote', () => {
    const item: QuoteItemInput = {
      id: 't-manual',
      description: 'Peça Manual',
      color: 'Preto',
      filamentId: 'fil-pla',
      equipmentId: 'eq-bambu-a1',
      plateWeightG: 50,
      printHours: 1,
      printMinutes: 0,
      piecesPerPlate: 2,
      profitMarginPercent: 100,
      packagingCost: 0,
      laborCost: 0,
      accessoriesCost: 0,
      marketplaceFeePercent: 0,
      manualUnitPrice: 10,
    };

    const res = calculateItemPricing(item, DEFAULT_FILAMENTS, DEFAULT_EQUIPMENTS, DEFAULT_PARAMS);

    expect(res.isManualPrice).toBe(true);
    expect(res.finalPrice).toBeCloseTo(10, 5);
    expect(res.autoFinalPrice).toBeCloseTo(res.totalUnitCost * 2, 5);
    expect(res.netProfit).toBeCloseTo(10 - res.totalUnitCost, 5);
    expect(res.effectiveProfitMarginPercent).toBeCloseTo(
      ((10 - res.totalUnitCost) / res.totalUnitCost) * 100,
      5
    );
    expect(res.plateFinalPrice).toBeCloseTo(20, 5);

    const { summary } = calculateBatchSummary(
      [item],
      DEFAULT_FILAMENTS,
      DEFAULT_EQUIPMENTS,
      DEFAULT_PARAMS
    );
    expect(summary.totalRevenue).toBeCloseTo(20, 5);
    expect(summary.totalNetProfit).toBeCloseTo(res.plateNetProfit, 5);
  });
});

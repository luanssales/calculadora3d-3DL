import type {
  BatchSummary,
  Equipment,
  Filament,
  GlobalParams,
  ItemPricingResult,
  QuoteItemInput,
} from '../types';

export function getFilamentCostPerGram(filament: Filament | null | undefined): number {
  if (!filament || filament.spoolWeightG <= 0 || filament.spoolPrice < 0) return 0;
  return filament.spoolPrice / filament.spoolWeightG;
}

export function getEquipmentDepreciationPerHour(
  equipment: Equipment | null | undefined,
  depreciationLifeHours: number
): number {
  if (!equipment) return 0;
  if (equipment.useFixedDepreciation) {
    return Math.max(0, equipment.fixedDepreciationPerHour || 0);
  }
  if (depreciationLifeHours <= 0) return 0;
  return Math.max(0, equipment.machineValue || 0) / depreciationLifeHours;
}

export function resolveEffectiveFilament(
  item: QuoteItemInput,
  filaments: Filament[],
  params: GlobalParams
): Filament | null {
  const useGlobal =
    params.applyMode === 'global_all' || params.applyMode === 'global_filament';
  const targetId = useGlobal ? params.defaultFilamentId : item.filamentId;
  return filaments.find((f) => f.id === targetId) ?? filaments[0] ?? null;
}

export function resolveEffectiveEquipment(
  item: QuoteItemInput,
  equipments: Equipment[],
  params: GlobalParams
): Equipment | null {
  const useGlobal =
    params.applyMode === 'global_all' || params.applyMode === 'global_equipment';
  const targetId = useGlobal ? params.defaultEquipmentId : item.equipmentId;
  return equipments.find((e) => e.id === targetId) ?? equipments[0] ?? null;
}

function safeNonNegative(value: number): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  return value;
}

export interface PricingOptions {
  /** false no plano Free: desativa regra automática >7h e taxa de marketplace */
  enableAdvancedRules?: boolean;
}

export function calculateItemPricing(
  item: QuoteItemInput,
  filaments: Filament[],
  equipments: Equipment[],
  params: GlobalParams,
  options: PricingOptions = {}
): ItemPricingResult {
  const enableAdvancedRules = options.enableAdvancedRules ?? true;
  const effectiveFilament = resolveEffectiveFilament(item, filaments, params);
  const effectiveEquipment = resolveEffectiveEquipment(item, equipments, params);

  const costPerGram = getFilamentCostPerGram(effectiveFilament);
  const depreciationPerHour = getEquipmentDepreciationPerHour(
    effectiveEquipment,
    params.depreciationLifeHours
  );

  const hours = safeNonNegative(item.printHours);
  const minutes = safeNonNegative(item.printMinutes);
  const plateWeightG = safeNonNegative(item.plateWeightG);
  const piecesPerPlate = Math.max(1, Math.floor(Number.isFinite(item.piecesPerPlate) ? item.piecesPerPlate : 1));

  // Tempo e Peso
  const totalPlateTimeH = hours + minutes / 60;
  const timePerPieceH = totalPlateTimeH / piecesPerPlate;
  const weightPerPieceG = plateWeightG / piecesPerPlate;

  // Custos de impressão
  const powerW = safeNonNegative(effectiveEquipment?.powerW ?? 0);
  const energyRate = safeNonNegative(params.energyRate);

  const materialCost = weightPerPieceG * costPerGram;
  const energyCost = timePerPieceH * (powerW / 1000) * energyRate;
  const depreciationCost = timePerPieceH * depreciationPerHour;

  // Taxa de perda: se Tempo Total Mesa > 7h (recurso avançado), aplicar no mínimo 10% (ou Margem Global)
  const globalLossPct = safeNonNegative(params.lossMarginPercent);
  const longPrintLossTriggered = enableAdvancedRules && totalPlateTimeH > 7;
  const appliedLossPercent = longPrintLossTriggered
    ? Math.max(10, globalLossPct)
    : globalLossPct;

  const printSubtotalBeforeLoss = materialCost + energyCost + depreciationCost;
  const lossCost = printSubtotalBeforeLoss * (appliedLossPercent / 100);
  const basePrintCost = printSubtotalBeforeLoss * (1 + appliedLossPercent / 100);

  // Custos extras por unidade
  const packagingCost = safeNonNegative(item.packagingCost);
  const laborCost = safeNonNegative(item.laborCost);
  const accessoriesCost = safeNonNegative(item.accessoriesCost);
  const extrasCost = packagingCost + laborCost + accessoriesCost;

  const totalUnitCost = basePrintCost + extrasCost;

  // Preço base (sem taxa de marketplace)
  const profitMarginPct = safeNonNegative(item.profitMarginPercent);
  const basePrice = totalUnitCost * (1 + profitMarginPct / 100);

  // Taxa de marketplace / maquininha (%) — ativa apenas com regras avançadas
  const rawFee = enableAdvancedRules ? safeNonNegative(item.marketplaceFeePercent) : 0;
  const marketplaceFeePercent = Math.min(rawFee, 99.9);
  const feeRatio = marketplaceFeePercent / 100;

  const autoFinalPrice = feeRatio > 0 ? basePrice / (1 - feeRatio) : basePrice;
  const isManualPrice =
    typeof item.manualUnitPrice === 'number' &&
    Number.isFinite(item.manualUnitPrice) &&
    item.manualUnitPrice > 0;
  const finalPrice = isManualPrice ? item.manualUnitPrice! : autoFinalPrice;
  const marketplaceFeeAmount = finalPrice * feeRatio;

  // Lucro líquido e divisão 50/50
  const netProfit = finalPrice * (1 - feeRatio) - totalUnitCost;
  const effectiveProfitMarginPercent =
    totalUnitCost > 0 ? (netProfit / totalUnitCost) * 100 : profitMarginPct;
  const reinvestmentFund = netProfit * 0.5;
  const reserveCash = netProfit * 0.5;

  // Descontos sobre o PREÇO DE VENDA FINAL
  const discount15Price = finalPrice * 0.85;
  const discount15Profit = discount15Price * (1 - feeRatio) - totalUnitCost;
  const isDiscount15BelowCost = discount15Profit < -0.0001;

  const discount30Price = finalPrice * 0.7;
  const discount30Profit = discount30Price * (1 - feeRatio) - totalUnitCost;
  const isDiscount30BelowCost = discount30Profit < -0.0001;

  // Totais da Mesa
  const plateTotalCost = totalUnitCost * piecesPerPlate;
  const plateMarketplaceFee = marketplaceFeeAmount * piecesPerPlate;
  const plateFinalPrice = finalPrice * piecesPerPlate;
  const plateNetProfit = netProfit * piecesPerPlate;
  const plateReinvestmentFund = reinvestmentFund * piecesPerPlate;
  const plateReserveCash = reserveCash * piecesPerPlate;
  const plateDiscount15Price = discount15Price * piecesPerPlate;
  const plateDiscount15Profit = discount15Profit * piecesPerPlate;
  const plateDiscount30Price = discount30Price * piecesPerPlate;
  const plateDiscount30Profit = discount30Profit * piecesPerPlate;

  const minOrder = safeNonNegative(params.minOrderValue);
  const isBelowMinOrderUnit = finalPrice > 0 && finalPrice < minOrder;
  const isBelowMinOrderPlate = plateFinalPrice > 0 && plateFinalPrice < minOrder;

  return {
    effectiveFilament,
    effectiveEquipment,
    costPerGram,
    depreciationPerHour,
    totalPlateTimeH,
    timePerPieceH,
    weightPerPieceG,
    piecesPerPlate,
    appliedLossPercent,
    longPrintLossTriggered,
    materialCost,
    energyCost,
    depreciationCost,
    printSubtotalBeforeLoss,
    lossCost,
    basePrintCost,
    extrasCost,
    totalUnitCost,
    basePrice,
    marketplaceFeePercent,
    marketplaceFeeAmount,
    autoFinalPrice,
    isManualPrice,
    effectiveProfitMarginPercent,
    finalPrice,
    netProfit,
    reinvestmentFund,
    reserveCash,
    discount15Price,
    discount15Profit,
    isDiscount15BelowCost,
    discount30Price,
    discount30Profit,
    isDiscount30BelowCost,
    plateTotalCost,
    plateMarketplaceFee,
    plateFinalPrice,
    plateNetProfit,
    plateReinvestmentFund,
    plateReserveCash,
    plateDiscount15Price,
    plateDiscount15Profit,
    plateDiscount30Price,
    plateDiscount30Profit,
    isBelowMinOrderUnit,
    isBelowMinOrderPlate,
  };
}

export function calculateBatchSummary(
  items: QuoteItemInput[],
  filaments: Filament[],
  equipments: Equipment[],
  params: GlobalParams,
  options: PricingOptions = {}
): { results: ItemPricingResult[]; summary: BatchSummary } {
  const results = items.map((item) =>
    calculateItemPricing(item, filaments, equipments, params, options)
  );

  const summary = results.reduce<BatchSummary>(
    (acc, r, idx) => {
      acc.itemCount += 1;
      acc.totalPieces += r.piecesPerPlate;
      acc.totalCost += r.plateTotalCost;
      acc.totalMarketplaceFee += r.plateMarketplaceFee;
      acc.totalRevenue += r.plateFinalPrice;
      acc.totalNetProfit += r.plateNetProfit;
      acc.totalReinvestmentFund += r.plateReinvestmentFund;
      acc.totalReserveCash += r.plateReserveCash;
      acc.totalTimeH += r.totalPlateTimeH;
      acc.totalWeightG += safeNonNegative(items[idx].plateWeightG);
      acc.totalDiscount15Revenue += r.plateDiscount15Price;
      acc.totalDiscount15Profit += r.plateDiscount15Profit;
      acc.totalDiscount30Revenue += r.plateDiscount30Price;
      acc.totalDiscount30Profit += r.plateDiscount30Profit;
      return acc;
    },
    {
      itemCount: 0,
      totalPieces: 0,
      totalCost: 0,
      totalMarketplaceFee: 0,
      totalRevenue: 0,
      totalNetProfit: 0,
      totalReinvestmentFund: 0,
      totalReserveCash: 0,
      totalTimeH: 0,
      totalWeightG: 0,
      totalDiscount15Revenue: 0,
      totalDiscount15Profit: 0,
      totalDiscount30Revenue: 0,
      totalDiscount30Profit: 0,
      isDiscount30BelowCost: false,
      isBelowMinOrder: false,
    }
  );

  summary.isDiscount30BelowCost =
    summary.totalRevenue > 0 && summary.totalDiscount30Profit < -0.0001;
  summary.isBelowMinOrder =
    summary.totalRevenue > 0 && summary.totalRevenue < safeNonNegative(params.minOrderValue);

  return { results, summary };
}

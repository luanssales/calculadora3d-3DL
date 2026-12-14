export type ApplyMode =
  | 'global_all'
  | 'global_filament'
  | 'global_equipment'
  | 'individual';

export type A4QrMode = 'whatsapp' | 'instagram' | 'pix' | 'custom';

export interface AppThemeColors {
  bgMain: string;
  bgCard: string;
  primary: string;
  accent: string;
  textMain: string;
  a4Accent: string;
  syncA4WithAppPrimary: boolean;
}

export interface SavedCustomTheme {
  id: string;
  name: string;
  colors: AppThemeColors;
}

export interface AppThemeState {
  activeThemeId: string;
  colors: AppThemeColors;
  savedThemes: SavedCustomTheme[];
}

export interface CompanyData {
  logoDataUrl: string | null; // Base64 personalizada; null usa ./logo.png padrão
  name: string;
  owner: string;
  whatsapp: string;
  instagram: string;
  cityState: string;
  document: string; // CNPJ ou CPF (opcional)
  pixKey: string;
  defaultPaymentTerms: string;
  defaultValidity: string;
  defaultNotes: string;
  qrEnabled: boolean;
  qrMode: A4QrMode;
  qrCustomUrl: string;
  qrCaption: string;
}

export interface GlobalParams {
  energyRate: number; // R$/kWh
  depreciationLifeHours: number; // Horas de vida útil
  lossMarginPercent: number; // % de perda/falha padrão
  minOrderValue: number; // R$ pedido mínimo sugerido
  applyMode: ApplyMode;
  defaultFilamentId: string;
  defaultEquipmentId: string;
}

export interface Filament {
  id: string;
  name: string;
  spoolWeightG: number;
  spoolPrice: number;
}

export interface Equipment {
  id: string;
  name: string;
  powerW: number;
  machineValue: number;
  useFixedDepreciation: boolean;
  fixedDepreciationPerHour: number;
}

export interface QuoteItemInput {
  id: string;
  description: string;
  color?: string;
  filamentId: string;
  equipmentId: string;
  plateWeightG: number;
  printHours: number;
  printMinutes: number;
  piecesPerPlate: number;
  profitMarginPercent: number;
  packagingCost: number;
  laborCost: number;
  accessoriesCost: number;
  marketplaceFeePercent: number;
  manualUnitPrice?: number | null;
}

export interface ItemPricingResult {
  effectiveFilament: Filament | null;
  effectiveEquipment: Equipment | null;
  costPerGram: number;
  depreciationPerHour: number;

  totalPlateTimeH: number;
  timePerPieceH: number;
  weightPerPieceG: number;
  piecesPerPlate: number;

  appliedLossPercent: number;
  longPrintLossTriggered: boolean;

  materialCost: number;
  energyCost: number;
  depreciationCost: number;
  printSubtotalBeforeLoss: number;
  lossCost: number;
  basePrintCost: number;
  extrasCost: number;
  totalUnitCost: number;

  basePrice: number;
  marketplaceFeePercent: number;
  marketplaceFeeAmount: number;
  autoFinalPrice: number;
  isManualPrice: boolean;
  effectiveProfitMarginPercent: number;
  finalPrice: number;
  netProfit: number;
  reinvestmentFund: number;
  reserveCash: number;

  discount15Price: number;
  discount15Profit: number;
  isDiscount15BelowCost: boolean;
  discount30Price: number;
  discount30Profit: number;
  isDiscount30BelowCost: boolean;

  plateTotalCost: number;
  plateMarketplaceFee: number;
  plateFinalPrice: number;
  plateNetProfit: number;
  plateReinvestmentFund: number;
  plateReserveCash: number;
  plateDiscount15Price: number;
  plateDiscount15Profit: number;
  plateDiscount30Price: number;
  plateDiscount30Profit: number;

  isBelowMinOrderUnit: boolean;
  isBelowMinOrderPlate: boolean;
}

export interface BatchSummary {
  itemCount: number;
  totalPieces: number;
  totalCost: number;
  totalMarketplaceFee: number;
  totalRevenue: number;
  totalNetProfit: number;
  totalReinvestmentFund: number;
  totalReserveCash: number;
  totalTimeH: number;
  totalWeightG: number;
  totalDiscount15Revenue: number;
  totalDiscount15Profit: number;
  totalDiscount30Revenue: number;
  totalDiscount30Profit: number;
  isDiscount30BelowCost: boolean;
  isBelowMinOrder: boolean;
}

export type QuoteType = 'quick' | 'batch';

export interface SavedQuote {
  id: string;
  title: string;
  clientName: string;
  notes: string;
  type: QuoteType;
  createdAt: string;
  items: QuoteItemInput[];
  snapshot: {
    totalRevenue: number;
    totalCost: number;
    totalProfit: number;
    totalPieces: number;
    totalTimeH: number;
    totalWeightG: number;
  };
}

/**
 * Item sanitizado exclusivo da Folha A4 do Cliente.
 * Nunca armazena custos internos, depreciação, energia, taxas ou margem.
 */
export interface QuoteA4Item {
  id: string;
  description: string;
  material: string;
  color?: string;
  quantity: number;
  unitPrice: number;
  autoUnitPrice?: number | null;
  unitCost?: number | null;
  isManualPrice?: boolean;
}

export type QuoteA4DiscountType = 'fixed' | 'percent';

export interface QuoteA4Draft {
  quoteNumber: string;
  issueDate: string; // YYYY-MM-DD
  validity: string;
  clientName: string;
  clientWhatsapp: string;
  deliveryTime: string;
  discountType: QuoteA4DiscountType;
  discountValue: number;
  extraNotes: string;
  items: QuoteA4Item[];
}

export type QuoteA4SubTab = 'company' | 'sheet';

export type ActiveTab = 'quick' | 'batch' | 'quote' | 'custom' | 'settings' | 'history';

export interface PersistedAppState {
  version: number;
  company: CompanyData;
  appTheme: AppThemeState;
  params: GlobalParams;
  filaments: Filament[];
  equipments: Equipment[];
  savedColors: string[];
  quickItem: QuoteItemInput;
  quickClientName: string;
  batchItems: QuoteItemInput[];
  batchTitle: string;
  batchClientName: string;
  history: SavedQuote[];
  quoteA4: QuoteA4Draft;
  nextQuoteSeq: number;
}

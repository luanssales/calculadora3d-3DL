import type {
  ApplyMode,
  CompanyData,
  Equipment,
  Filament,
  GlobalParams,
  PersistedAppState,
  QuoteA4Draft,
  QuoteItemInput,
} from '../types';
import { createDefaultAppThemeState } from '../utils/appTheme';

export const STORAGE_KEY = 'calculadora_3dl_state_v1';
export const STATE_VERSION = 3;

export const APPLY_MODE_OPTIONS: { value: ApplyMode; label: string; description: string }[] = [
  {
    value: 'global_all',
    label: 'Global (Todos)',
    description: 'Aplica o mesmo filamento e equipamento padrão em todos os itens.',
  },
  {
    value: 'global_filament',
    label: 'Global (Só Filamento)',
    description: 'Usa o filamento padrão em tudo; equipamento livre por item.',
  },
  {
    value: 'global_equipment',
    label: 'Global (Só Equipamento)',
    description: 'Usa o equipamento padrão em tudo; filamento livre por item.',
  },
  {
    value: 'individual',
    label: 'Individual',
    description: 'Escolhe filamento e equipamento livremente em cada item.',
  },
];

export const DEFAULT_COMPANY: CompanyData = {
  logoDataUrl: null,
  name: '3DL - Soluções em Impressão 3D',
  owner: 'Luan Sales',
  whatsapp: '(19) 99272-3145',
  instagram: '@luanssales',
  cityState: '',
  document: '',
  pixKey: '',
  defaultPaymentTerms: '50% na aprovação e 50% na entrega',
  defaultValidity: '7 dias',
  defaultNotes: 'Cores sujeitas à disponibilidade de estoque.',
  qrEnabled: true,
  qrMode: 'whatsapp',
  qrCustomUrl: '',
  qrCaption: 'Fale no WhatsApp',
};

export const DEFAULT_FILAMENTS: Filament[] = [
  { id: 'fil-pla', name: 'PLA', spoolWeightG: 1000, spoolPrice: 110 },
  { id: 'fil-petg', name: 'PETG', spoolWeightG: 1000, spoolPrice: 77 },
  { id: 'fil-flex', name: 'FLEX', spoolWeightG: 1000, spoolPrice: 190 },
  { id: 'fil-abs', name: 'ABS', spoolWeightG: 1000, spoolPrice: 65 },
];

export const DEFAULT_SAVED_COLORS: string[] = [
  'Preto',
  'Branco',
  'Cinza',
  'Vermelho',
  'Azul',
  'Verde',
  'Amarelo',
  'Laranja',
  'Roxo',
  'Dourado',
  'Prata',
  'Transparente',
];

export const DEFAULT_EQUIPMENTS: Equipment[] = [
  {
    id: 'eq-bambu-a1',
    name: 'Bambu A1 Combo',
    powerW: 350,
    machineValue: 4000,
    useFixedDepreciation: false,
    fixedDepreciationPerHour: 1,
  },
];

export const DEFAULT_PARAMS: GlobalParams = {
  energyRate: 0.95,
  depreciationLifeHours: 4000,
  lossMarginPercent: 10,
  minOrderValue: 20,
  applyMode: 'individual',
  defaultFilamentId: 'fil-pla',
  defaultEquipmentId: 'eq-bambu-a1',
};

export function getTodayIsoDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatQuoteNumber(seq: number, date: Date = new Date()): string {
  const year = date.getFullYear();
  const safeSeq = Math.max(1, Math.floor(seq || 1));
  return `#ORC-${year}-${String(safeSeq).padStart(3, '0')}`;
}

export function createDefaultQuoteA4Draft(
  company: CompanyData = DEFAULT_COMPANY,
  seq = 1
): QuoteA4Draft {
  return {
    quoteNumber: formatQuoteNumber(seq),
    issueDate: getTodayIsoDate(),
    validity: company.defaultValidity || '7 dias',
    clientName: '',
    clientWhatsapp: '',
    deliveryTime: '3 dias úteis',
    discountType: 'fixed',
    discountValue: 0,
    extraNotes: '',
    items: [],
  };
}

export function createEmptyItem(
  filamentId: string = DEFAULT_FILAMENTS[0].id,
  equipmentId: string = DEFAULT_EQUIPMENTS[0].id,
  overrides: Partial<QuoteItemInput> = {}
): QuoteItemInput {
  return {
    id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    description: '',
    color: '',
    filamentId,
    equipmentId,
    plateWeightG: 45,
    printHours: 2,
    printMinutes: 30,
    piecesPerPlate: 1,
    profitMarginPercent: 100,
    packagingCost: 0,
    laborCost: 0,
    accessoriesCost: 0,
    marketplaceFeePercent: 0,
    ...overrides,
  };
}

export function createDefaultState(): PersistedAppState {
  return {
    version: STATE_VERSION,
    company: { ...DEFAULT_COMPANY },
    appTheme: createDefaultAppThemeState(),
    params: { ...DEFAULT_PARAMS },
    filaments: DEFAULT_FILAMENTS.map((f) => ({ ...f })),
    equipments: DEFAULT_EQUIPMENTS.map((e) => ({ ...e })),
    savedColors: [...DEFAULT_SAVED_COLORS],
    quickItem: createEmptyItem('fil-pla', 'eq-bambu-a1', {
      id: 'quick-default',
      description: 'Suporte Personalizado',
      plateWeightG: 65,
      printHours: 2,
      printMinutes: 15,
      piecesPerPlate: 1,
      profitMarginPercent: 100,
    }),
    quickClientName: '',
    batchItems: [],
    batchTitle: 'Lote de Produção',
    batchClientName: '',
    history: [],
    quoteA4: createDefaultQuoteA4Draft(DEFAULT_COMPANY, 1),
    nextQuoteSeq: 1,
  };
}

export type PlanMode = 'dev_open' | 'free' | 'full';

export type PlanFeatureKey =
  | 'quickBasicCalc'
  | 'unlimitedCatalog'
  | 'batchQuotes'
  | 'quoteA4WhiteLabel'
  | 'advancedPricingRules'
  | 'customThemes'
  | 'jsonBackup';

export interface PlanLimits {
  /** null = ilimitado */
  maxFilaments: number | null;
  /** null = ilimitado */
  maxEquipments: number | null;
}

export interface PlanPolicy {
  mode: PlanMode;
  label: string;
  shortBadge: string;
  description: string;
  features: Record<PlanFeatureKey, boolean>;
  limits: PlanLimits;
}

/**
 * Modo padrão enquanto o app está em desenvolvimento e testes.
 * Para lançar a versão teste via build, defina VITE_APP_PLAN=free (ou use npm run build:free).
 */
export const DEFAULT_PLAN_MODE: PlanMode = 'dev_open';

export const UPGRADE_WHATSAPP_NUMBER = '5519992723145';

export const PLAN_POLICIES: Record<PlanMode, PlanPolicy> = {
  dev_open: {
    mode: 'dev_open',
    label: 'Desenvolvimento (Aberto)',
    shortBadge: 'DEV',
    description: 'Todos os recursos liberados para desenvolvimento e testes.',
    features: {
      quickBasicCalc: true,
      unlimitedCatalog: true,
      batchQuotes: true,
      quoteA4WhiteLabel: true,
      advancedPricingRules: true,
      customThemes: true,
      jsonBackup: true,
    },
    limits: {
      maxFilaments: null,
      maxEquipments: null,
    },
  },

  free: {
    mode: 'free',
    label: 'Versão Teste (Free)',
    shortBadge: 'FREE',
    description:
      'Cálculo unitário básico liberado com limite de cadastros. Faça upgrade para o plano Full para liberar todos os recursos.',
    features: {
      quickBasicCalc: true,
      unlimitedCatalog: false,
      batchQuotes: false,
      quoteA4WhiteLabel: false,
      advancedPricingRules: false,
      customThemes: false,
      jsonBackup: false,
    },
    limits: {
      maxFilaments: 2,
      maxEquipments: 2,
    },
  },

  full: {
    mode: 'full',
    label: 'Versão Completa (Full)',
    shortBadge: 'FULL',
    description: 'Licença completa ativa com todos os módulos e cadastros ilimitados.',
    features: {
      quickBasicCalc: true,
      unlimitedCatalog: true,
      batchQuotes: true,
      quoteA4WhiteLabel: true,
      advancedPricingRules: true,
      customThemes: true,
      jsonBackup: true,
    },
    limits: {
      maxFilaments: null,
      maxEquipments: null,
    },
  },
};

export interface FeatureUpgradeCopy {
  title: string;
  summary: string;
  bullets: string[];
}

export const FEATURE_UPGRADE_COPY: Record<PlanFeatureKey, FeatureUpgradeCopy> = {
  quickBasicCalc: {
    title: 'Cálculo Unitário Básico',
    summary: 'Cálculo rápido de custo e preço final por peça.',
    bullets: ['Peso, tempo em horas/minutos e margem em porcentagem.'],
  },
  unlimitedCatalog: {
    title: 'Cadastros Ilimitados de Filamentos e Impressoras',
    summary:
      'Na Versão Teste (Free) você pode manter até 2 filamentos e 2 impressoras. Na Versão Completa (Full) os cadastros são ilimitados.',
    bullets: [
      'Cadastre todos os seus materiais (PLA, PETG, ABS, TPU, Silk, Resinas e cores)',
      'Gerencie múltiplas impressoras com potências e depreciações independentes',
      'Alterne entre modos globais e individuais em qualquer pedido',
    ],
  },
  batchQuotes: {
    title: 'Orçamento em Lote / Produção',
    summary:
      'Monte pedidos com várias peças simultâneas e veja o resumo consolidado de faturamento, custo, lucro, tempo e filamento.',
    bullets: [
      'Múltiplos itens no mesmo orçamento com cards mobile e tabela no PC',
      'Resumo automático de faturamento, custo total, lucro líquido, tempo e filamento',
      'Envio direto do lote inteiro para o Orçamento A4, PDF ou WhatsApp',
    ],
  },
  quoteA4WhiteLabel: {
    title: 'Orçamento A4 White-Label, QR Code e PDF Limpo',
    summary:
      'Envie propostas comerciais profissionais com sua própria logo, dados do estúdio, QR Code no rodapé e impressão/PDF A4 sem expor custos internos.',
    bullets: [
      'Sua logo própria e dados do estúdio preenchidos automaticamente',
      'Folha A4 executiva (210mm × 297mm) com prévia ao vivo e impressão direta',
      'QR Code automático (WhatsApp, Instagram, Pix ou link) e PDF limpo para o cliente',
    ],
  },
  advancedPricingRules: {
    title: 'Regras Avançadas de Precificação',
    summary:
      'Proteja sua margem com proteção automática acima de 7h, cálculo real de taxas de marketplace/maquininha, divisão 50/50 do lucro e descontos reais de 15% e 30%.',
    bullets: [
      'Proteção automática de perda mínima (10%) para impressões acima de 7h',
      'Ajuste real (gross-up) de taxa de marketplace / maquininha (%)',
      'Divisão automática do lucro líquido (50% Reinvestimento / 50% Caixa de Reserva)',
      'Simulação de descontos de 15% e 30% sobre o preço final com alerta de prejuízo',
    ],
  },
  customThemes: {
    title: 'Temas Personalizados e Editor Livre de Cores',
    summary:
      'Personalize o visual completo do aplicativo e da folha A4 com 6 temas prontos ou escolha cada cor livremente com a identidade da sua marca.',
    bullets: [
      '6 temas prontos profissionais (Roxo Neon, Grafite, Azul Tech, Esmeralda, Laranja e Crimson)',
      'Editor completo de cores em tempo real + cor dedicada para a folha A4',
      'Salve e reutilize quantos temas personalizados quiser',
    ],
  },
  jsonBackup: {
    title: 'Backup e Restauração Completa em JSON',
    summary:
      'Exporte e restaure todos os seus filamentos, impressoras, histórico, dados A4 e temas personalizados em um único arquivo JSON.',
    bullets: [
      'Transfira todos os seus dados entre celular e PC em segundos',
      'Mantenha cópias de segurança offline dos seus cadastros e orçamentos',
    ],
  },
};

export function isValidPlanMode(value: unknown): value is PlanMode {
  return value === 'dev_open' || value === 'free' || value === 'full';
}

export function getPlanPolicy(mode: PlanMode): PlanPolicy {
  return PLAN_POLICIES[mode] ?? PLAN_POLICIES.dev_open;
}

export function isFeatureAllowed(mode: PlanMode, feature: PlanFeatureKey): boolean {
  return getPlanPolicy(mode).features[feature];
}

export function canAddToCatalog(
  mode: PlanMode,
  kind: 'filament' | 'equipment',
  currentCount: number
): boolean {
  const limits = getPlanPolicy(mode).limits;
  const max = kind === 'filament' ? limits.maxFilaments : limits.maxEquipments;
  if (max === null) return true;
  return currentCount < max;
}

export function buildUpgradeWhatsAppUrl(feature?: PlanFeatureKey): string {
  const focus = feature ? ` (recurso: ${FEATURE_UPGRADE_COPY[feature].title})` : '';
  const text = encodeURIComponent(
    `Olá! Quero adquirir a Versão Completa (Full) da Calculadora 3DL${focus}.`
  );
  return `https://wa.me/${UPGRADE_WHATSAPP_NUMBER}?text=${text}`;
}

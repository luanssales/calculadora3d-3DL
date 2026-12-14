import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createDefaultState,
  createEmptyItem,
  formatQuoteNumber,
  getTodayIsoDate,
} from '../data/defaults';
import type {
  ActiveTab,
  AppThemeColors,
  CompanyData,
  Equipment,
  Filament,
  GlobalParams,
  PersistedAppState,
  QuoteA4Draft,
  QuoteA4Item,
  QuoteA4SubTab,
  QuoteItemInput,
  QuoteType,
  SavedCustomTheme,
  SavedQuote,
} from '../types';
import {
  APP_THEME_PRESETS,
  applyAppThemeToRoot,
  DEFAULT_APP_THEME_COLORS,
} from '../utils/appTheme';
import { calculateBatchSummary, calculateItemPricing } from '../utils/pricing';
import {
  exportBackupJSON,
  loadPersistedState,
  parseBackupJSONWithLicense,
  savePersistedState,
} from '../utils/storage';
import { usePlan } from './PlanContext';

export interface ToastMessage {
  id: number;
  text: string;
  tone: 'success' | 'warning' | 'error' | 'info';
}

interface AppContextValue {
  state: PersistedAppState;
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  quoteA4SubTab: QuoteA4SubTab;
  setQuoteA4SubTab: (sub: QuoteA4SubTab) => void;
  toast: ToastMessage | null;
  showToast: (text: string, tone?: ToastMessage['tone']) => void;

  // Empresa e Parâmetros
  updateCompany: (patch: Partial<CompanyData>) => void;
  updateParams: (patch: Partial<GlobalParams>) => void;

  // Customização de Temas do App
  selectAppTheme: (themeId: string) => void;
  updateAppThemeColors: (patch: Partial<AppThemeColors>) => void;
  saveCustomAppTheme: (name: string) => boolean;
  deleteCustomAppTheme: (id: string) => void;
  resetAppThemeTo3DL: () => void;

  // Filamentos CRUD
  addFilament: (filament: Omit<Filament, 'id'>) => void;
  updateFilament: (id: string, patch: Partial<Omit<Filament, 'id'>>) => void;
  deleteFilament: (id: string) => void;

  // Equipamentos CRUD
  addEquipment: (equipment: Omit<Equipment, 'id'>) => void;
  updateEquipment: (id: string, patch: Partial<Omit<Equipment, 'id'>>) => void;
  deleteEquipment: (id: string) => void;

  // Cores salvas (memória persistente)
  saveColorMemory: (rawColor: string) => void;
  removeSavedColor: (colorToRemove: string) => void;

  // Orçamento Rápido
  updateQuickItem: (patch: Partial<QuoteItemInput>) => void;
  resetQuickItem: () => void;
  setQuickClientName: (name: string) => void;
  sendQuickItemToBatch: () => void;

  // Lote / Produção
  setBatchTitle: (title: string) => void;
  setBatchClientName: (name: string) => void;
  addBatchItem: (item: Omit<QuoteItemInput, 'id'>) => void;
  updateBatchItem: (id: string, patch: Partial<QuoteItemInput>) => void;
  duplicateBatchItem: (id: string) => void;
  removeBatchItem: (id: string) => void;
  clearBatch: () => void;

  // Orçamento A4 (White-label, sanitizado sem custos internos)
  sendToQuoteA4: (items: Omit<QuoteA4Item, 'id'>[], clientName?: string) => void;
  updateQuoteA4: (patch: Partial<QuoteA4Draft>) => void;
  generateNextQuoteNumber: () => void;
  addQuoteA4Item: (item?: Partial<Omit<QuoteA4Item, 'id'>>) => void;
  updateQuoteA4Item: (id: string, patch: Partial<Omit<QuoteA4Item, 'id'>>) => void;
  removeQuoteA4Item: (id: string) => void;
  clearQuoteA4Items: () => void;

  // Histórico
  saveQuoteToHistory: (options: {
    type: QuoteType;
    title: string;
    clientName: string;
    notes?: string;
    items: QuoteItemInput[];
  }) => void;
  loadQuoteFromHistory: (id: string) => void;
  duplicateHistoryQuote: (id: string) => void;
  deleteHistoryQuote: (id: string) => void;

  // Backup JSON e Reset
  exportBackup: () => void;
  importBackup: (jsonText: string) => Promise<boolean>;
  resetAllDefaults: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    can,
    canAddFilament,
    canAddEquipment,
    openUpgradeModal,
    license,
    restoreLicenseFromBackup,
  } = usePlan();
  const [state, setState] = useState<PersistedAppState>(() => loadPersistedState());
  const [activeTab, setActiveTab] = useState<ActiveTab>('quick');
  const [quoteA4SubTab, setQuoteA4SubTab] = useState<QuoteA4SubTab>('sheet');
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const allowCustomThemes = can('customThemes');

  useEffect(() => {
    savePersistedState(state);
  }, [state]);

  // Aplica imediatamente as Variáveis CSS no :root (no modo Free, mantém o tema padrão 3DL sem apagar temas salvos)
  useEffect(() => {
    applyAppThemeToRoot(allowCustomThemes ? state.appTheme.colors : DEFAULT_APP_THEME_COLORS);
  }, [allowCustomThemes, state.appTheme.colors]);

  const showToast = useCallback((text: string, tone: ToastMessage['tone'] = 'success') => {
    const id = Date.now();
    setToast({ id, text, tone });
    window.setTimeout(() => {
      setToast((current) => (current?.id === id ? null : current));
    }, 3200);
  }, []);

  const updateCompany = useCallback((patch: Partial<CompanyData>) => {
    setState((prev) => ({
      ...prev,
      company: { ...prev.company, ...patch },
    }));
  }, []);

  const updateParams = useCallback((patch: Partial<GlobalParams>) => {
    setState((prev) => ({
      ...prev,
      params: { ...prev.params, ...patch },
    }));
  }, []);

  // Customização de Temas
  const selectAppTheme = useCallback(
    (themeId: string) => {
      if (!can('customThemes')) {
        openUpgradeModal('customThemes');
        return;
      }
      setState((prev) => {
        const preset = APP_THEME_PRESETS.find((p) => p.id === themeId);
        if (preset) {
          return {
            ...prev,
            appTheme: {
              ...prev.appTheme,
              activeThemeId: preset.id,
              colors: {
                ...preset.colors,
                syncA4WithAppPrimary: prev.appTheme.colors.syncA4WithAppPrimary,
                a4Accent: prev.appTheme.colors.syncA4WithAppPrimary
                  ? preset.colors.primary
                  : prev.appTheme.colors.a4Accent,
              },
            },
          };
        }

        const custom = prev.appTheme.savedThemes.find((s) => s.id === themeId);
        if (custom) {
          return {
            ...prev,
            appTheme: {
              ...prev.appTheme,
              activeThemeId: custom.id,
              colors: { ...custom.colors },
            },
          };
        }
        return prev;
      });
      showToast('Tema aplicado em todo o aplicativo!');
    },
    [can, openUpgradeModal, showToast]
  );

  const updateAppThemeColors = useCallback(
    (patch: Partial<AppThemeColors>) => {
      if (!can('customThemes')) {
        openUpgradeModal('customThemes');
        return;
      }
      setState((prev) => {
        const nextColors: AppThemeColors = {
          ...prev.appTheme.colors,
          ...patch,
        };
        if (nextColors.syncA4WithAppPrimary && patch.primary) {
          nextColors.a4Accent = patch.primary;
        }
        return {
          ...prev,
          appTheme: {
            ...prev.appTheme,
            activeThemeId: 'custom',
            colors: nextColors,
          },
        };
      });
    },
    [can, openUpgradeModal]
  );

  const saveCustomAppTheme = useCallback(
    (rawName: string): boolean => {
      if (!can('customThemes')) {
        openUpgradeModal('customThemes');
        return false;
      }
      const name = rawName.trim();
      if (!name) {
        showToast('Digite um nome para salvar o tema.', 'warning');
        return false;
      }
      const newTheme: SavedCustomTheme = {
        id: `theme-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name,
        colors: { ...state.appTheme.colors },
      };
      setState((prev) => ({
        ...prev,
        appTheme: {
          ...prev.appTheme,
          activeThemeId: newTheme.id,
          savedThemes: [...prev.appTheme.savedThemes, newTheme],
        },
      }));
      showToast(`Tema "${name}" salvo com sucesso!`);
      return true;
    },
    [can, openUpgradeModal, state.appTheme.colors, showToast]
  );

  const deleteCustomAppTheme = useCallback(
    (id: string) => {
      setState((prev) => {
        const remaining = prev.appTheme.savedThemes.filter((t) => t.id !== id);
        return {
          ...prev,
          appTheme: {
            ...prev.appTheme,
            activeThemeId:
              prev.appTheme.activeThemeId === id ? 'custom' : prev.appTheme.activeThemeId,
            savedThemes: remaining,
          },
        };
      });
      showToast('Tema personalizado excluído.', 'info');
    },
    [showToast]
  );

  const resetAppThemeTo3DL = useCallback(() => {
    setState((prev) => ({
      ...prev,
      appTheme: {
        ...prev.appTheme,
        activeThemeId: '3dl',
        colors: { ...DEFAULT_APP_THEME_COLORS },
      },
    }));
    showToast('Tema restaurado para 3DL Padrão (Roxo Neon).', 'info');
  }, [showToast]);

  // Filamentos CRUD
  const addFilament = useCallback(
    (filament: Omit<Filament, 'id'>) => {
      if (!canAddFilament(state.filaments.length)) {
        openUpgradeModal('unlimitedCatalog');
        showToast('Limite de filamentos da Versão Teste atingido.', 'warning');
        return;
      }
      const newFilament: Filament = {
        ...filament,
        id: `fil-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      };
      setState((prev) => ({
        ...prev,
        filaments: [...prev.filaments, newFilament],
      }));
      showToast(`Filamento "${filament.name}" adicionado.`);
    },
    [canAddFilament, openUpgradeModal, state.filaments.length, showToast]
  );

  const updateFilament = useCallback(
    (id: string, patch: Partial<Omit<Filament, 'id'>>) => {
      setState((prev) => ({
        ...prev,
        filaments: prev.filaments.map((f) => (f.id === id ? { ...f, ...patch } : f)),
      }));
      showToast('Filamento atualizado.');
    },
    [showToast]
  );

  const deleteFilament = useCallback(
    (id: string) => {
      setState((prev) => {
        if (prev.filaments.length <= 1) {
          showToast('Mantenha pelo menos 1 filamento cadastrado.', 'warning');
          return prev;
        }
        const remaining = prev.filaments.filter((f) => f.id !== id);
        const fallbackId = remaining[0].id;
        return {
          ...prev,
          filaments: remaining,
          params:
            prev.params.defaultFilamentId === id
              ? { ...prev.params, defaultFilamentId: fallbackId }
              : prev.params,
          quickItem:
            prev.quickItem.filamentId === id
              ? { ...prev.quickItem, filamentId: fallbackId }
              : prev.quickItem,
          batchItems: prev.batchItems.map((item) =>
            item.filamentId === id ? { ...item, filamentId: fallbackId } : item
          ),
        };
      });
      showToast('Filamento removido.', 'info');
    },
    [showToast]
  );

  // Equipamentos CRUD
  const addEquipment = useCallback(
    (equipment: Omit<Equipment, 'id'>) => {
      if (!canAddEquipment(state.equipments.length)) {
        openUpgradeModal('unlimitedCatalog');
        showToast('Limite de impressoras da Versão Teste atingido.', 'warning');
        return;
      }
      const newEq: Equipment = {
        ...equipment,
        id: `eq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      };
      setState((prev) => ({
        ...prev,
        equipments: [...prev.equipments, newEq],
      }));
      showToast(`Equipamento "${equipment.name}" adicionado.`);
    },
    [canAddEquipment, openUpgradeModal, state.equipments.length, showToast]
  );

  const updateEquipment = useCallback(
    (id: string, patch: Partial<Omit<Equipment, 'id'>>) => {
      setState((prev) => ({
        ...prev,
        equipments: prev.equipments.map((e) => (e.id === id ? { ...e, ...patch } : e)),
      }));
      showToast('Equipamento atualizado.');
    },
    [showToast]
  );

  const deleteEquipment = useCallback(
    (id: string) => {
      setState((prev) => {
        if (prev.equipments.length <= 1) {
          showToast('Mantenha pelo menos 1 equipamento cadastrado.', 'warning');
          return prev;
        }
        const remaining = prev.equipments.filter((e) => e.id !== id);
        const fallbackId = remaining[0].id;
        return {
          ...prev,
          equipments: remaining,
          params:
            prev.params.defaultEquipmentId === id
              ? { ...prev.params, defaultEquipmentId: fallbackId }
              : prev.params,
          quickItem:
            prev.quickItem.equipmentId === id
              ? { ...prev.quickItem, equipmentId: fallbackId }
              : prev.quickItem,
          batchItems: prev.batchItems.map((item) =>
            item.equipmentId === id ? { ...item, equipmentId: fallbackId } : item
          ),
        };
      });
      showToast('Equipamento removido.', 'info');
    },
    [showToast]
  );

  // Orçamento Rápido
  const updateQuickItem = useCallback((patch: Partial<QuoteItemInput>) => {
    setState((prev) => ({
      ...prev,
      quickItem: { ...prev.quickItem, ...patch },
    }));
  }, []);

  const resetQuickItem = useCallback(() => {
    setState((prev) => ({
      ...prev,
      quickItem: createEmptyItem(prev.params.defaultFilamentId, prev.params.defaultEquipmentId, {
        id: 'quick-default',
        description: '',
        plateWeightG: 0,
        printHours: 0,
        printMinutes: 0,
        piecesPerPlate: 1,
        profitMarginPercent: 100,
      }),
      quickClientName: '',
    }));
    showToast('Campos do orçamento limpos.', 'info');
  }, [showToast]);

  const setQuickClientName = useCallback((name: string) => {
    setState((prev) => ({ ...prev, quickClientName: name }));
  }, []);

  const sendQuickItemToBatch = useCallback(() => {
    if (!can('batchQuotes')) {
      openUpgradeModal('batchQuotes');
      return;
    }
    setState((prev) => {
      const cloned: QuoteItemInput = {
        ...prev.quickItem,
        id: `batch-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        description: prev.quickItem.description.trim() || `Peça ${prev.batchItems.length + 1}`,
      };
      return {
        ...prev,
        batchItems: [...prev.batchItems, cloned],
      };
    });
    setActiveTab('batch');
    showToast('Peça enviada para o Lote de Produção!');
  }, [can, openUpgradeModal, showToast]);

  // Lote / Produção
  const setBatchTitle = useCallback((title: string) => {
    setState((prev) => ({ ...prev, batchTitle: title }));
  }, []);

  const setBatchClientName = useCallback((name: string) => {
    setState((prev) => ({ ...prev, batchClientName: name }));
  }, []);

  const addBatchItem = useCallback(
    (item: Omit<QuoteItemInput, 'id'>) => {
      if (!can('batchQuotes')) {
        openUpgradeModal('batchQuotes');
        return;
      }
      const newItem: QuoteItemInput = {
        ...item,
        id: `batch-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      };
      setState((prev) => ({
        ...prev,
        batchItems: [...prev.batchItems, newItem],
      }));
      showToast('Item adicionado ao lote.');
    },
    [can, openUpgradeModal, showToast]
  );

  const updateBatchItem = useCallback((id: string, patch: Partial<QuoteItemInput>) => {
    setState((prev) => ({
      ...prev,
      batchItems: prev.batchItems.map((it) => (it.id === id ? { ...it, ...patch } : it)),
    }));
  }, []);

  const duplicateBatchItem = useCallback(
    (id: string) => {
      setState((prev) => {
        const idx = prev.batchItems.findIndex((it) => it.id === id);
        if (idx === -1) return prev;
        const original = prev.batchItems[idx];
        const copy: QuoteItemInput = {
          ...original,
          id: `batch-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          description: `${original.description || 'Peça'} (cópia)`,
        };
        const next = [...prev.batchItems];
        next.splice(idx + 1, 0, copy);
        return { ...prev, batchItems: next };
      });
      showToast('Item duplicado no lote.', 'info');
    },
    [showToast]
  );

  const removeBatchItem = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        batchItems: prev.batchItems.filter((it) => it.id !== id),
      }));
      showToast('Item removido do lote.', 'info');
    },
    [showToast]
  );

  const clearBatch = useCallback(() => {
    setState((prev) => ({
      ...prev,
      batchItems: [],
      batchTitle: 'Lote de Produção',
      batchClientName: '',
    }));
    showToast('Lote limpo.', 'info');
  }, [showToast]);

  // Orçamento A4 (sanitizado — nunca leva custos internos ou margem)
  const saveColorMemory = useCallback((rawColor: string) => {
    const trimmed = rawColor.trim();
    if (!trimmed) return;
    setState((prev) => {
      const targetKey = trimmed.toLocaleLowerCase('pt-BR');
      const exists = prev.savedColors.some((c) => c.toLocaleLowerCase('pt-BR') === targetKey);
      if (exists) return prev;
      return {
        ...prev,
        savedColors: [trimmed, ...prev.savedColors],
      };
    });
  }, []);

  const removeSavedColor = useCallback(
    (colorToRemove: string) => {
      const targetKey = colorToRemove.trim().toLocaleLowerCase('pt-BR');
      if (!targetKey) return;
      setState((prev) => ({
        ...prev,
        savedColors: prev.savedColors.filter((c) => c.toLocaleLowerCase('pt-BR') !== targetKey),
      }));
      showToast(`Cor "${colorToRemove.trim()}" removida da lista.`, 'info');
    },
    [showToast]
  );

  const sendToQuoteA4 = useCallback(
    (items: Omit<QuoteA4Item, 'id'>[], clientName?: string) => {
      if (!can('quoteA4WhiteLabel')) {
        openUpgradeModal('quoteA4WhiteLabel');
        return;
      }
      if (items.length === 0) {
        showToast('Nenhum item disponível para enviar ao Orçamento A4.', 'warning');
        return;
      }

      const sanitizedItems: QuoteA4Item[] = items.map((it, idx) => ({
        id: `a4-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        description: it.description.trim() || `Peça ${idx + 1}`,
        material: it.material.trim(),
        color: (it.color ?? '').trim(),
        quantity: Math.max(1, Math.floor(Number(it.quantity) || 1)),
        unitPrice: Math.max(0, Number(Number(it.unitPrice || 0).toFixed(2))),
        autoUnitPrice:
          typeof it.autoUnitPrice === 'number' && Number.isFinite(it.autoUnitPrice)
            ? Math.max(0, Number(it.autoUnitPrice.toFixed(2)))
            : null,
        unitCost:
          typeof it.unitCost === 'number' && Number.isFinite(it.unitCost)
            ? Math.max(0, Number(it.unitCost.toFixed(2)))
            : null,
        isManualPrice: Boolean(it.isManualPrice),
      }));

      setState((prev) => {
        const nextSavedColors = [...prev.savedColors];
        for (const it of sanitizedItems) {
          if (it.color) {
            const key = it.color.toLocaleLowerCase('pt-BR');
            if (!nextSavedColors.some((c) => c.toLocaleLowerCase('pt-BR') === key)) {
              nextSavedColors.unshift(it.color);
            }
          }
        }
        return {
          ...prev,
          savedColors: nextSavedColors,
          quoteA4: {
            ...prev.quoteA4,
            issueDate: getTodayIsoDate(),
            validity: prev.quoteA4.validity || prev.company.defaultValidity || '7 dias',
            clientName:
              clientName && clientName.trim() ? clientName.trim() : prev.quoteA4.clientName,
            items: sanitizedItems,
          },
        };
      });
      setQuoteA4SubTab('sheet');
      setActiveTab('quote');
      showToast(
        sanitizedItems.length === 1
          ? 'Item enviado para o Orçamento A4!'
          : `${sanitizedItems.length} itens enviados para o Orçamento A4!`
      );
    },
    [can, openUpgradeModal, showToast]
  );

  const updateQuoteA4 = useCallback((patch: Partial<QuoteA4Draft>) => {
    setState((prev) => ({
      ...prev,
      quoteA4: { ...prev.quoteA4, ...patch },
    }));
  }, []);

  const generateNextQuoteNumber = useCallback(() => {
    setState((prev) => {
      const nextSeq = prev.nextQuoteSeq + 1;
      return {
        ...prev,
        nextQuoteSeq: nextSeq,
        quoteA4: {
          ...prev.quoteA4,
          quoteNumber: formatQuoteNumber(nextSeq),
          issueDate: getTodayIsoDate(),
        },
      };
    });
    showToast('Novo número de orçamento gerado!', 'info');
  }, [showToast]);

  const addQuoteA4Item = useCallback((item: Partial<Omit<QuoteA4Item, 'id'>> = {}) => {
    const newItem: QuoteA4Item = {
      id: `a4-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      description: item.description ?? '',
      material: item.material ?? '',
      color: item.color ?? '',
      quantity: Math.max(1, Math.floor(Number(item.quantity) || 1)),
      unitPrice: Math.max(0, Number(item.unitPrice) || 0),
    };
    setState((prev) => ({
      ...prev,
      quoteA4: {
        ...prev.quoteA4,
        items: [...prev.quoteA4.items, newItem],
      },
    }));
  }, []);

  const updateQuoteA4Item = useCallback(
    (id: string, patch: Partial<Omit<QuoteA4Item, 'id'>>) => {
      setState((prev) => ({
        ...prev,
        quoteA4: {
          ...prev.quoteA4,
          items: prev.quoteA4.items.map((it) => (it.id === id ? { ...it, ...patch } : it)),
        },
      }));
    },
    []
  );

  const removeQuoteA4Item = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      quoteA4: {
        ...prev.quoteA4,
        items: prev.quoteA4.items.filter((it) => it.id !== id),
      },
    }));
  }, []);

  const clearQuoteA4Items = useCallback(() => {
    setState((prev) => ({
      ...prev,
      quoteA4: {
        ...prev.quoteA4,
        items: [],
        discountValue: 0,
      },
    }));
    showToast('Itens do orçamento A4 limpos.', 'info');
  }, [showToast]);

  // Histórico
  const saveQuoteToHistory = useCallback(
    ({
      type,
      title,
      clientName,
      notes = '',
      items,
    }: {
      type: QuoteType;
      title: string;
      clientName: string;
      notes?: string;
      items: QuoteItemInput[];
    }) => {
      if (items.length === 0) {
        showToast('Adicione pelo menos 1 item antes de salvar.', 'warning');
        return;
      }
      const enableAdvancedRules = can('advancedPricingRules');
      setState((prev) => {
        const snapshot =
          type === 'quick'
            ? (() => {
                const r = calculateItemPricing(
                  items[0],
                  prev.filaments,
                  prev.equipments,
                  prev.params,
                  { enableAdvancedRules }
                );
                return {
                  totalRevenue: r.plateFinalPrice,
                  totalCost: r.plateTotalCost,
                  totalProfit: r.plateNetProfit,
                  totalPieces: r.piecesPerPlate,
                  totalTimeH: r.totalPlateTimeH,
                  totalWeightG: Math.max(0, items[0].plateWeightG),
                };
              })()
            : (() => {
                const { summary } = calculateBatchSummary(
                  items,
                  prev.filaments,
                  prev.equipments,
                  prev.params,
                  { enableAdvancedRules }
                );
                return {
                  totalRevenue: summary.totalRevenue,
                  totalCost: summary.totalCost,
                  totalProfit: summary.totalNetProfit,
                  totalPieces: summary.totalPieces,
                  totalTimeH: summary.totalTimeH,
                  totalWeightG: summary.totalWeightG,
                };
              })();

        const saved: SavedQuote = {
          id: `quote-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          title: title.trim() || (type === 'quick' ? 'Orçamento Rápido' : 'Lote de Produção'),
          clientName: clientName.trim(),
          notes: notes.trim(),
          type,
          createdAt: new Date().toISOString(),
          items: items.map((it) => ({ ...it })),
          snapshot,
        };

        return {
          ...prev,
          history: [saved, ...prev.history],
        };
      });
      showToast('Orçamento salvo no Histórico!');
    },
    [can, showToast]
  );

  const loadQuoteFromHistory = useCallback(
    (id: string) => {
      const target = state.history.find((q) => q.id === id);
      if (!target) return;

      if (target.type === 'quick' && target.items[0]) {
        setState((prev) => ({
          ...prev,
          quickItem: { ...target.items[0] },
          quickClientName: target.clientName,
        }));
        setActiveTab('quick');
        showToast(`"${target.title}" carregado no Orçamento Rápido.`);
      } else {
        setState((prev) => ({
          ...prev,
          batchTitle: target.title,
          batchClientName: target.clientName,
          batchItems: target.items.map((it) => ({
            ...it,
            id: `batch-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          })),
        }));
        setActiveTab('batch');
        showToast(`"${target.title}" carregado no Lote.`);
      }
    },
    [state.history, showToast]
  );

  const duplicateHistoryQuote = useCallback(
    (id: string) => {
      setState((prev) => {
        const original = prev.history.find((q) => q.id === id);
        if (!original) return prev;
        const copy: SavedQuote = {
          ...original,
          id: `quote-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          title: `${original.title} (cópia)`,
          createdAt: new Date().toISOString(),
          items: original.items.map((it) => ({ ...it })),
          snapshot: { ...original.snapshot },
        };
        return {
          ...prev,
          history: [copy, ...prev.history],
        };
      });
      showToast('Orçamento duplicado no Histórico.', 'info');
    },
    [showToast]
  );

  const deleteHistoryQuote = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        history: prev.history.filter((q) => q.id !== id),
      }));
      showToast('Orçamento excluído do Histórico.', 'info');
    },
    [showToast]
  );

  const exportBackup = useCallback(() => {
    if (!can('jsonBackup')) {
      openUpgradeModal('jsonBackup');
      return;
    }
    exportBackupJSON(state, license);
    showToast(
      license
        ? 'Backup JSON exportado com sucesso (incluindo sua licença Full)!'
        : 'Backup JSON exportado com sucesso!'
    );
  }, [can, license, openUpgradeModal, state, showToast]);

  const importBackup = useCallback(
    async (jsonText: string): Promise<boolean> => {
      if (!can('jsonBackup')) {
        openUpgradeModal('jsonBackup');
        return false;
      }
      try {
        const { state: restored, licenseKey, licenseHolder } = parseBackupJSONWithLicense(jsonText);
        setState(restored);
        const restoredLicense = licenseKey
          ? await restoreLicenseFromBackup(licenseKey, licenseHolder ?? undefined)
          : false;
        showToast(
          restoredLicense
            ? 'Backup JSON e licença Full restaurados com sucesso!'
            : 'Backup JSON importado com sucesso!'
        );
        return true;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Erro ao importar backup.';
        showToast(msg, 'error');
        return false;
      }
    },
    [can, openUpgradeModal, restoreLicenseFromBackup, showToast]
  );

  const resetAllDefaults = useCallback(() => {
    setState(createDefaultState());
    showToast('Configurações restauradas para o padrão 3DL.', 'info');
  }, [showToast]);

  return (
    <AppContext.Provider
      value={{
        state,
        activeTab,
        setActiveTab,
        quoteA4SubTab,
        setQuoteA4SubTab,
        toast,
        showToast,
        updateCompany,
        updateParams,
        selectAppTheme,
        updateAppThemeColors,
        saveCustomAppTheme,
        deleteCustomAppTheme,
        resetAppThemeTo3DL,
        addFilament,
        updateFilament,
        deleteFilament,
        addEquipment,
        updateEquipment,
        deleteEquipment,
        saveColorMemory,
        removeSavedColor,
        updateQuickItem,
        resetQuickItem,
        setQuickClientName,
        sendQuickItemToBatch,
        setBatchTitle,
        setBatchClientName,
        addBatchItem,
        updateBatchItem,
        duplicateBatchItem,
        removeBatchItem,
        clearBatch,
        sendToQuoteA4,
        updateQuoteA4,
        generateNextQuoteNumber,
        addQuoteA4Item,
        updateQuoteA4Item,
        removeQuoteA4Item,
        clearQuoteA4Items,
        saveQuoteToHistory,
        loadQuoteFromHistory,
        duplicateHistoryQuote,
        deleteHistoryQuote,
        exportBackup,
        importBackup,
        resetAllDefaults,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp deve ser usado dentro de AppProvider');
  }
  return ctx;
}

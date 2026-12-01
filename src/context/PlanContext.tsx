import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  canAddToCatalog,
  getPlanPolicy,
  isFeatureAllowed,
  type PlanFeatureKey,
  type PlanMode,
  type PlanPolicy,
} from '../config/planConfig';
import {
  clearStoredLicense,
  getBuildPlanMode,
  loadStoredLicense,
  resolveEffectivePlan,
  saveStoredLicense,
  validateLicenseKey,
  type StoredLicenseRecord,
} from '../utils/licenseManager';

interface PlanContextValue {
  buildPlan: PlanMode;
  effectivePlan: PlanMode;
  isFree: boolean;
  policy: PlanPolicy;
  license: StoredLicenseRecord | null;
  can: (feature: PlanFeatureKey) => boolean;
  canAddFilament: (currentCount: number) => boolean;
  canAddEquipment: (currentCount: number) => boolean;
  upgradeModalOpen: boolean;
  upgradeModalFeature: PlanFeatureKey | null;
  openUpgradeModal: (feature?: PlanFeatureKey) => void;
  closeUpgradeModal: () => void;
  activateLicense: (
    rawKey: string,
    holder?: string
  ) => Promise<{ ok: boolean; message: string }>;
  restoreLicenseFromBackup: (rawKey: string, holder?: string) => Promise<boolean>;
  deactivateLicense: () => void;
}

const PlanContext = createContext<PlanContextValue | null>(null);

export const PlanProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const buildPlan = useMemo(() => getBuildPlanMode(), []);

  const [license, setLicense] = useState<StoredLicenseRecord | null>(() => loadStoredLicense());
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);
  const [upgradeModalFeature, setUpgradeModalFeature] = useState<PlanFeatureKey | null>(null);

  // Reconfirmação assíncrona via Web Crypto API (crypto.subtle HMAC-SHA256) na inicialização
  useEffect(() => {
    if (!license?.key) return;
    let active = true;
    void validateLicenseKey(license.key).then((valid) => {
      if (active && !valid) {
        clearStoredLicense();
        setLicense(null);
      }
    });
    return () => {
      active = false;
    };
  }, [license?.key]);

  const effectivePlan = useMemo(
    () =>
      resolveEffectivePlan({
        buildPlan,
        hasValidLicense: Boolean(license),
      }),
    [buildPlan, license]
  );

  const policy = useMemo(() => getPlanPolicy(effectivePlan), [effectivePlan]);
  const isFree = effectivePlan === 'free';

  const can = useCallback(
    (feature: PlanFeatureKey) => isFeatureAllowed(effectivePlan, feature),
    [effectivePlan]
  );

  const canAddFilament = useCallback(
    (currentCount: number) => canAddToCatalog(effectivePlan, 'filament', currentCount),
    [effectivePlan]
  );

  const canAddEquipment = useCallback(
    (currentCount: number) => canAddToCatalog(effectivePlan, 'equipment', currentCount),
    [effectivePlan]
  );

  const openUpgradeModal = useCallback((feature?: PlanFeatureKey) => {
    setUpgradeModalFeature(feature ?? null);
    setUpgradeModalOpen(true);
  }, []);

  const closeUpgradeModal = useCallback(() => {
    setUpgradeModalOpen(false);
  }, []);

  const activateLicense = useCallback(
    async (rawKey: string, holder?: string): Promise<{ ok: boolean; message: string }> => {
      const saved = await saveStoredLicense(rawKey, holder);
      if (!saved) {
        return {
          ok: false,
          message: 'Chave inválida. Verifique o código no formato 3DL-XXXX-XXXX-XXXX-XXXX.',
        };
      }
      setLicense(saved);
      setUpgradeModalOpen(false);
      return {
        ok: true,
        message: 'Licença Full ativada com sucesso neste dispositivo!',
      };
    },
    []
  );

  const restoreLicenseFromBackup = useCallback(
    async (rawKey: string, holder?: string): Promise<boolean> => {
      const saved = await saveStoredLicense(rawKey, holder);
      if (!saved) return false;
      setLicense(saved);
      return true;
    },
    []
  );

  const deactivateLicense = useCallback(() => {
    clearStoredLicense();
    setLicense(null);
  }, []);

  return (
    <PlanContext.Provider
      value={{
        buildPlan,
        effectivePlan,
        isFree,
        policy,
        license,
        can,
        canAddFilament,
        canAddEquipment,
        upgradeModalOpen,
        upgradeModalFeature,
        openUpgradeModal,
        closeUpgradeModal,
        activateLicense,
        restoreLicenseFromBackup,
        deactivateLicense,
      }}
    >
      {children}
    </PlanContext.Provider>
  );
};

export function usePlan(): PlanContextValue {
  const ctx = useContext(PlanContext);
  if (!ctx) {
    throw new Error('usePlan deve ser usado dentro de PlanProvider');
  }
  return ctx;
}

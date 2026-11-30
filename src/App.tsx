import React from 'react';
import { BatchTab } from './components/BatchTab';
import { BottomNav } from './components/BottomNav';
import { CustomizationTab } from './components/CustomizationTab';
import { Header } from './components/Header';
import { HistoryTab } from './components/HistoryTab';
import { OtaBanner } from './components/OtaBanner';
import { PlanFreeTopBar, PlanUpgradeModal } from './components/PlanGate';
import { QuickQuoteTab } from './components/QuickQuoteTab';
import { QuoteA4Sheet } from './components/QuoteA4Sheet';
import { QuoteA4Tab } from './components/QuoteA4Tab';
import { SettingsTab } from './components/SettingsTab';
import { Toast } from './components/Toast';
import { AppProvider, useApp } from './context/AppContext';
import { OtaProvider } from './context/OtaContext';
import { PlanProvider, usePlan } from './context/PlanContext';

const AppShell: React.FC = () => {
  const { state, activeTab } = useApp();
  const { can } = usePlan();

  return (
    <>
      {/* Interface principal do aplicativo (100% oculta na impressão A4) */}
      <div className="no-print min-h-[100dvh] flex flex-col">
        <Header />
        <PlanFreeTopBar />
        <OtaBanner />

        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 pt-5 pb-24 md:pb-10">
          {activeTab === 'quick' && <QuickQuoteTab />}
          {activeTab === 'batch' && <BatchTab />}
          {activeTab === 'quote' && <QuoteA4Tab />}
          {activeTab === 'custom' && <CustomizationTab />}
          {activeTab === 'settings' && <SettingsTab />}
          {activeTab === 'history' && <HistoryTab />}
        </main>

        <BottomNav />
        <Toast />
        <PlanUpgradeModal />
      </div>

      {/* Folha A4 dedicada em escala real para impressão direta (@media print) */}
      {can('quoteA4WhiteLabel') && (
        <div className="print-only-sheet" aria-hidden="true">
          <QuoteA4Sheet
            draft={state.quoteA4}
            company={state.company}
            appTheme={state.appTheme}
          />
        </div>
      )}
    </>
  );
};

export function App() {
  return (
    <PlanProvider>
      <AppProvider>
        <OtaProvider>
          <AppShell />
        </OtaProvider>
      </AppProvider>
    </PlanProvider>
  );
}

export default App;

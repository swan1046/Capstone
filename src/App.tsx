import React, { useState } from 'react';
import { Header } from './components/Header.tsx';
import { SafetyBanner } from './components/SafetyBanner.tsx';
import { DiagnosticView } from './components/DiagnosticView.tsx';
import { HomeView } from './components/HomeView.tsx';
import { CalibrateVerifyView } from './components/CalibrateVerifyView.tsx';
import { DeviceHistoryView } from './components/DeviceHistoryView.tsx';
import { BenchHistoryView } from './components/BenchHistoryView.tsx';
import { PartsCatalogView } from './components/PartsCatalogView.tsx';
import { ServiceGuideDrawer } from './components/ServiceGuideDrawer.tsx';
import { DiagnosticCaseInput, WorkOrder } from './types/index.ts';
import { AuthProvider } from './contexts/AuthContext.tsx';

export default function App() {
  return (
    <AuthProvider>
      <MainApp />
    </AuthProvider>
  );
}

function MainApp() {
  const [activeTab, setActiveTab] = useState<string>('home');
  const [presetCase, setPresetCase] = useState<DiagnosticCaseInput | null>(null);
  const [diagnoseAssetId, setDiagnoseAssetId] = useState<string | null>('PM-1037');

  // Service Guide Drawer State
  const [isServiceGuideOpen, setIsServiceGuideOpen] = useState<boolean>(false);
  const [serviceGuideSectionId, setServiceGuideSectionId] = useState<string>('limits');

  const handleOpenServiceGuide = (target?: { sectionId?: string }) => {
    if (target?.sectionId) {
      setServiceGuideSectionId(target.sectionId);
    }
    setIsServiceGuideOpen(true);
  };

  const handleSelectCasePreset = (preset: DiagnosticCaseInput) => {
    setPresetCase(preset);
    setDiagnoseAssetId(preset.assetId && preset.assetId !== 'not provided' ? preset.assetId : null);
    setActiveTab('diagnostics');
  };

  const handleSwitchToTriageWithCase = (preset: DiagnosticCaseInput) => {
    setPresetCase(preset);
    setDiagnoseAssetId(preset.assetId && preset.assetId !== 'not provided' ? preset.assetId : null);
    setActiveTab('diagnostics');
  };

  const handleSelectAssetForDiagnosis = (assetCase: DiagnosticCaseInput) => {
    setPresetCase(assetCase);
    setDiagnoseAssetId(assetCase.assetId && assetCase.assetId !== 'not provided' ? assetCase.assetId : null);
    setActiveTab('diagnostics');
  };

  const handleLoadWorkOrderIntoDiagnosis = (wo: WorkOrder) => {
    setPresetCase({
      model: wo.device_model,
      firmware: wo.firmware_version,
      errorCode: wo.error_code,
      reportedProblem: wo.reported_problem,
      assetId: wo.asset_id,
      facility: wo.facility,
      technicianNotes: wo.tech_findings,
    });
    setDiagnoseAssetId(wo.asset_id);
    setActiveTab('diagnostics');
  };

  const handleNewCase = () => {
    setPresetCase({
      model: '8100',
      firmware: '9.14.0-sim',
      errorCode: 'NONE',
      reportedProblem: '',
      assetId: 'not provided',
      technicianNotes: '',
    });
    setDiagnoseAssetId(null);
    setActiveTab('diagnostics');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans selection:bg-emerald-500/20">
      {/* Universal BMET Top Bar - Exactly 5 Navigation Tabs */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onNewCase={handleNewCase}
      />

      {/* Amber Tag-out Protocol / Safety Mandate Banner */}
      <SafetyBanner
        currentAssetId={diagnoseAssetId}
        isDiagnoseView={activeTab === 'diagnostics'}
      />

      {/* Main Content Viewport */}
      <main className="flex-1">
        {activeTab === 'home' && (
          <HomeView
            onNavigateTab={setActiveTab}
            onSelectCasePreset={handleSelectCasePreset}
            onSwitchToTriageWithCase={handleSwitchToTriageWithCase}
            onOpenServiceGuide={handleOpenServiceGuide}
          />
        )}

        {activeTab === 'diagnostics' && (
          <DiagnosticView
            presetCase={presetCase}
            onClearPreset={() => setPresetCase(null)}
            onOpenServiceGuide={handleOpenServiceGuide}
            onAssetChange={(assetId) => setDiagnoseAssetId(assetId)}
            onNavigateTab={setActiveTab}
          />
        )}

        {activeTab === 'calibrate' && (
          <CalibrateVerifyView
            onNavigateTab={setActiveTab}
            onOpenServiceGuide={handleOpenServiceGuide}
            initialAssetId={diagnoseAssetId || 'PM-1035'}
          />
        )}

        {activeTab === 'bench-history' && (
          <BenchHistoryView
            onNavigateTab={setActiveTab}
            onSelectCasePreset={handleSelectCasePreset}
          />
        )}

        {activeTab === 'history' && (
          <DeviceHistoryView
            onSelectAssetForDiagnosis={handleSelectAssetForDiagnosis}
            onLoadWorkOrderIntoDiagnosis={handleLoadWorkOrderIntoDiagnosis}
          />
        )}

        {activeTab === 'parts' && <PartsCatalogView />}
      </main>

      {/* Slide-over Service Guide Drawer */}
      <ServiceGuideDrawer
        isOpen={isServiceGuideOpen}
        onClose={() => setIsServiceGuideOpen(false)}
        initialSectionId={serviceGuideSectionId}
      />

      {/* Anti-Slop Footer matching Stitch 1 & 2 */}
      <footer className="bg-slate-900 text-slate-400 border-t border-slate-800 text-xs py-3.5 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-200">Fault Finder</span>
            <span>|</span>
            <span className="text-slate-400">
              Synthetic data. Not affiliated with or endorsed by BD.
            </span>
          </div>

          <div className="flex items-center gap-3 text-2xs text-slate-500 font-mono">
            <span>Ground truth: repair_history.csv · service_manual_sim.json</span>
            <span className="flex items-center gap-1 text-emerald-400 font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
              Fleet Live (160 Modules Active)
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}

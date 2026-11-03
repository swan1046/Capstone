import React, { useState } from 'react';
import { Header } from './components/Header.tsx';
import { SafetyBanner } from './components/SafetyBanner.tsx';
import { DiagnosticView } from './components/DiagnosticView.tsx';
import { TriageView } from './components/TriageView.tsx';
import { AssetRegistryView } from './components/AssetRegistryView.tsx';
import { PartsCatalogView } from './components/PartsCatalogView.tsx';
import { WorkOrdersView } from './components/WorkOrdersView.tsx';
import { ServiceGuideView } from './components/ServiceGuideView.tsx';
import { ChatWorkbench } from './components/ChatWorkbench.tsx';
import { ExecutivePrdView } from './components/ExecutivePrdView.tsx';
import { HomeView } from './components/HomeView.tsx';
import { runTriage } from './services/diagnosticEngine.ts';
import { DiagnosticCaseInput, TriageReport, WorkOrder } from './types/index.ts';

export default function App() {
  const [activeTab, setActiveTab] = useState<string>('home');
  const [presetCase, setPresetCase] = useState<DiagnosticCaseInput | null>(null);
  const [diagnoseAssetId, setDiagnoseAssetId] = useState<string | null>(null);
  const [serviceManualTarget, setServiceManualTarget] = useState<{
    sectionId?: string;
    diagramId?: string;
    page?: number;
  } | null>(null);

  // Default triage state if user clicks Triage Intake tab directly
  const [triageData, setTriageData] = useState<TriageReport>(() =>
    runTriage({
      model: '8100',
      firmware: '9.15.2-sim',
      errorCode: 'NONE',
      reportedProblem: 'Pump not working, pulled from room',
      assetId: 'not provided',
    })
  );

  const handleOpenServiceManual = (target: {
    sectionId?: string;
    diagramId?: string;
    page?: number;
  }) => {
    setServiceManualTarget(target);
    setActiveTab('guide');
  };

  const handleSwitchToTriage = (data: TriageReport) => {
    setTriageData(data);
    setActiveTab('triage');
  };

  const handlePromoteToDiagnosis = (updatedCase: DiagnosticCaseInput) => {
    setPresetCase(updatedCase);
    setDiagnoseAssetId(updatedCase.assetId && updatedCase.assetId !== 'not provided' ? updatedCase.assetId : null);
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

  const handleSelectCasePreset = (preset: DiagnosticCaseInput) => {
    setPresetCase(preset);
    setDiagnoseAssetId(preset.assetId && preset.assetId !== 'not provided' ? preset.assetId : null);
    setActiveTab('diagnostics');
  };

  const handleSwitchToTriageWithCase = (preset: DiagnosticCaseInput) => {
    setTriageData(runTriage(preset));
    setActiveTab('triage');
  };

  const handleNewCase = () => {
    setPresetCase({
      model: '8100',
      firmware: '9.15.2-sim',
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
      {/* Universal BMET Top Bar */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onNewCase={handleNewCase}
      />

      {/* Persistent Clinical Safety Mandate Banner */}
      <SafetyBanner />

      {/* Main Content Viewport */}
      <main className="flex-1">
        {activeTab === 'home' && (
          <HomeView
            onNavigateTab={setActiveTab}
            onSelectCasePreset={handleSelectCasePreset}
            onSwitchToTriageWithCase={handleSwitchToTriageWithCase}
          />
        )}

        {activeTab === 'diagnostics' && (
          <DiagnosticView
            onSwitchToTriage={handleSwitchToTriage}
            presetCase={presetCase}
            onClearPreset={() => setPresetCase(null)}
            onOpenServiceManual={handleOpenServiceManual}
            onAssetChange={(assetId) => setDiagnoseAssetId(assetId)}
          />
        )}

        {activeTab === 'triage' && (
          <TriageView
            triageData={triageData}
            onPromoteToDiagnosis={handlePromoteToDiagnosis}
          />
        )}

        {activeTab === 'assets' && (
          <AssetRegistryView
            onSelectAssetForDiagnosis={handleSelectAssetForDiagnosis}
          />
        )}

        {activeTab === 'parts' && <PartsCatalogView />}

        {activeTab === 'history' && (
          <WorkOrdersView
            onLoadWorkOrderIntoDiagnosis={handleLoadWorkOrderIntoDiagnosis}
          />
        )}

        {activeTab === 'guide' && (
          <ServiceGuideView
            initialTarget={serviceManualTarget}
            onClearTarget={() => setServiceManualTarget(null)}
          />
        )}

        {activeTab === 'chat' && (
          <ChatWorkbench
            onLoadCaseInEngine={handlePromoteToDiagnosis}
            onOpenServiceManual={handleOpenServiceManual}
            diagnoseAssetId={diagnoseAssetId}
          />
        )}

        {activeTab === 'prd' && (
          <ExecutivePrdView onNavigateTab={setActiveTab} />
        )}
      </main>

      {/* Minimal Anti-Slop Footer */}
      <footer className="bg-slate-900 text-slate-400 border-t border-slate-800 text-xs py-4 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-200">Fault Finder</span>
            <span>·</span>
            <span>Biomedical Equipment Diagnostic Assistant (Alaris Pump Module Model 8100)</span>
          </div>
          <div className="text-2xs text-slate-500 font-mono">
            Ground truth: repair_history.csv · parts_catalog.csv · troubleshooting_guide.md
          </div>
        </div>
      </footer>
    </div>
  );
}

import React from 'react';
import { AlertTriangle, ShieldAlert } from 'lucide-react';

interface SafetyBannerProps {
  currentAssetId?: string | null;
  isDiagnoseView?: boolean;
}

export const SafetyBanner: React.FC<SafetyBannerProps> = ({ currentAssetId, isDiagnoseView }) => {
  const isTargeted = isDiagnoseView && currentAssetId && currentAssetId !== 'not provided';

  return (
    <div className="bg-amber-100 border-b border-amber-300/80 px-4 py-2 text-xs text-amber-950 font-medium">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-hidden text-ellipsis whitespace-nowrap">
          <span className="w-4 h-4 rounded-full bg-amber-500 text-slate-950 flex items-center justify-center font-bold text-2xs shrink-0">
            !
          </span>
          {isTargeted ? (
            <div className="flex items-center gap-1.5 truncate text-2xs sm:text-xs">
              <span className="font-bold tracking-tight text-amber-900 uppercase">TAG-OUT PROTOCOL</span>
              <span className="text-amber-950">
                Suspected occlusion or delivery fault: module <strong className="font-semibold text-slate-900">{currentAssetId}</strong> must remain physically locked and out-of-service until PVT gravimetric & pressure verification passes.
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 truncate text-2xs sm:text-xs">
              <span className="font-bold tracking-tight text-amber-900 uppercase">SAFETY MANDATE:</span>
              <span className="text-amber-950">
                Pumps with suspected delivery, occlusion, or detection faults must remain physically tagged out until performance verification (PVT) passes.
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-2xs font-mono text-amber-800 font-semibold hidden md:inline">
            {isTargeted ? 'SAFETY SOP §1.4' : 'SOP §1.4'}
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-2xs font-bold bg-amber-300 text-amber-950 border border-amber-400">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-700 animate-pulse"></span>
            {isTargeted ? 'Lockout Active' : 'Active Lockout Enforced'}
          </span>
        </div>
      </div>
    </div>
  );
};

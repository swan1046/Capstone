import React from 'react';
import { AlertOctagon, ShieldCheck } from 'lucide-react';

export const SafetyBanner: React.FC = () => {
  return (
    <div className="bg-amber-950/40 border-b border-amber-800/50 px-4 py-2 text-xs text-amber-200">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <AlertOctagon className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span className="font-semibold text-amber-300">CLINICAL SAFETY MANDATE:</span>
          <span>
            Pumps with suspected delivery, occlusion, or detection faults must remain out of service and tagged until full performance verification passes.
          </span>
        </div>
        <div className="flex items-center gap-3 text-amber-300/80 shrink-0">
          <span>Never bypass safety alarms</span>
          <span aria-hidden="true">·</span>
          <span>Electrical safety required on all repairs</span>
        </div>
      </div>
    </div>
  );
};

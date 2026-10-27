import React, { useState } from 'react';
import { AlertOctagon, ChevronDown, ChevronUp } from 'lucide-react';

export const SafetyBanner: React.FC = () => {
  const [collapsed, setCollapsed] = useState<boolean>(true);

  return (
    <div className="bg-amber-950/30 border-b border-amber-900/40 px-4 py-1.5 text-xs text-amber-200/90 transition-all">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 overflow-hidden text-ellipsis whitespace-nowrap">
          <AlertOctagon className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span className="font-semibold text-amber-300 shrink-0 text-2xs sm:text-xs">CLINICAL SAFETY MANDATE:</span>
          <span className="truncate text-slate-300 text-2xs sm:text-xs">
            {collapsed
              ? 'Pumps with suspected delivery or occlusion faults must remain tagged out until PVT verification passes.'
              : 'Pumps with suspected delivery, occlusion, or detection faults must remain out of service and tagged until full performance verification passes.'}
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {!collapsed && (
            <div className="hidden md:flex items-center gap-2 text-2xs text-amber-300/70 border-r border-amber-800/40 pr-2">
              <span>Never bypass alarms</span>
              <span>·</span>
              <span>Electrical safety required</span>
            </div>
          )}
          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            className="text-2xs font-mono text-amber-400 hover:text-amber-200 px-1.5 py-0.5 rounded hover:bg-amber-900/40 flex items-center gap-1 transition-colors cursor-pointer"
            title={collapsed ? 'Expand safety mandate' : 'Collapse safety mandate'}
          >
            <span>{collapsed ? 'Details' : 'Minimize'}</span>
            {collapsed ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
          </button>
        </div>
      </div>
    </div>
  );
};

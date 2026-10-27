import React from 'react';
import { Activity, AlertTriangle, Cpu, Wrench } from 'lucide-react';

interface HeaderProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onNewCase: () => void;
}

export const Header: React.FC<HeaderProps> = ({ activeTab, setActiveTab, onNewCase }) => {
  const navItems = [
    { id: 'diagnostics', label: 'Diagnostic Engine' },
    { id: 'triage', label: 'Triage Intake' },
    { id: 'assets', label: 'Asset Registry' },
    { id: 'parts', label: 'Parts & Catalog' },
    { id: 'history', label: 'Work Orders' },
    { id: 'guide', label: 'Service Guide' },
    { id: 'chat', label: 'BMET Consult' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-slate-900 border-b border-slate-800 text-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-8 h-16">
          {/* Zone 1: Brand Wordmark (Single text element) */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <Activity className="w-4 h-4" />
            </div>
            <a
              href="#"
              onClick={(e) => {
                e.preventDefault();
                setActiveTab('diagnostics');
              }}
              className="text-lg font-bold tracking-tight text-white whitespace-nowrap"
            >
              Fault Finder
            </a>
          </div>

          {/* Zone 2: Navigation Links */}
          <nav className="hidden md:flex items-center gap-1 text-sm font-medium">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-slate-800 text-emerald-400 font-semibold'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={onNewCase}
              className="px-3.5 py-1.5 text-xs font-semibold text-slate-900 bg-emerald-400 hover:bg-emerald-300 rounded-md transition-colors whitespace-nowrap shrink-0 shadow-sm flex items-center gap-1.5"
            >
              <Wrench className="w-3.5 h-3.5" />
              <span>New Intake</span>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile navigation strip */}
      <div className="md:hidden flex overflow-x-auto border-t border-slate-800 px-3 py-1.5 gap-1 scrollbar-none">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id)}
            className={`px-2.5 py-1 text-xs rounded whitespace-nowrap shrink-0 ${
              activeTab === item.id
                ? 'bg-emerald-500/20 text-emerald-300 font-medium'
                : 'text-slate-400'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>
    </header>
  );
};

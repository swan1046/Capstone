import React, { useState, useRef, useEffect } from 'react';
import { Activity, Plus, LogIn, LogOut, User as UserIcon, Shield, Database, CheckCircle2, ChevronDown, Clock, History as HistoryIcon } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.tsx';

interface HeaderProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onNewCase: () => void;
}

export const Header: React.FC<HeaderProps> = ({ activeTab, setActiveTab, onNewCase }) => {
  const { user, userProfile, signIn, signOut, loading } = useAuth();
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const navItems = [
    { id: 'home', label: 'Fleet Home' },
    { id: 'diagnostics', label: 'Diagnose' },
    { id: 'calibrate', label: 'Calibrate & Verify' },
    { id: 'bench-history', label: 'History' },
    { id: 'history', label: 'Device History' },
    { id: 'parts', label: 'Parts' },
  ];

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSignIn = async () => {
    try {
      await signIn();
    } catch (err) {
      console.error('Sign-in failed:', err);
    }
  };

  const handleSignOut = async () => {
    try {
      setIsProfileMenuOpen(false);
      await signOut();
    } catch (err) {
      console.error('Sign-out failed:', err);
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-slate-900 border-b border-slate-800 text-slate-100 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4 h-16">
          {/* Zone 1: Brand & Model Identifier */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <Activity className="w-4 h-4" />
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <a
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    setActiveTab('home');
                  }}
                  className="text-base font-bold tracking-tight text-white hover:text-emerald-300 transition-colors"
                >
                  Fault Finder
                </a>
                <span className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded text-3xs font-mono font-bold uppercase tracking-wider bg-emerald-950/60 text-emerald-400 border border-emerald-700/50">
                  Pump 8100 Series
                </span>
              </div>
              <span className="text-2xs text-slate-400 hidden sm:inline">
                Concept for the Alaris Pump Module
              </span>
            </div>
          </div>

          {/* Zone 2: Navigation Tabs & Workspace/History Switcher */}
          <div className="hidden md:flex items-center gap-2.5">
            {/* Simple Switcher between Main Workspace and History */}
            <div className="flex items-center bg-slate-950/80 p-0.5 rounded-lg border border-slate-800 text-xs font-medium">
              <button
                onClick={() => {
                  if (activeTab === 'bench-history') setActiveTab('home');
                }}
                className={`px-2.5 py-1 rounded-md transition-all flex items-center gap-1.5 cursor-pointer ${
                  activeTab !== 'bench-history'
                    ? 'bg-slate-800 text-white font-bold shadow-xs'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
                title="Switch to Main Workspace"
              >
                <Activity className="w-3.5 h-3.5 text-emerald-400" />
                <span>Main</span>
              </button>

              <button
                onClick={() => setActiveTab('bench-history')}
                className={`px-2.5 py-1 rounded-md transition-all flex items-center gap-1.5 cursor-pointer ${
                  activeTab === 'bench-history'
                    ? 'bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/30 shadow-xs'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
                title="Switch to Bench History"
              >
                <Clock className="w-3.5 h-3.5 text-emerald-400" />
                <span>History</span>
              </button>
            </div>

            {/* Detail Tabs */}
            <nav className="flex items-center gap-0.5 border-l border-slate-800 pl-2">
              {navItems.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id)}
                    className={`relative px-3 py-1.5 rounded-md text-xs font-medium transition-all whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                      isActive
                        ? 'bg-slate-800 text-emerald-400 font-semibold shadow-inner'
                        : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                    }`}
                  >
                    {isActive && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Zone 3: Header Badge, Auth & + New Intake Action */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Concept prototype badge */}
            <div className="hidden xl:flex items-center gap-1.5 px-3 py-1 rounded-full text-2xs font-mono text-slate-300 bg-slate-800/80 border border-slate-700">
              <span className="w-2 h-2 rounded-full bg-amber-400"></span>
              <span>Concept prototype · synthetic data · not for clinical use</span>
            </div>

            {/* Authentication & User Profile */}
            {loading ? (
              <div className="w-8 h-8 rounded-full border-2 border-slate-700 border-t-emerald-400 animate-spin"></div>
            ) : user ? (
              <div className="relative" ref={menuRef}>
                <button
                  onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
                  className="flex items-center gap-2 px-2.5 py-1 rounded-lg bg-slate-800/90 hover:bg-slate-800 border border-slate-700 hover:border-slate-600 transition-all cursor-pointer text-left"
                >
                  {userProfile?.photoURL ? (
                    <img
                      src={userProfile.photoURL}
                      alt={userProfile.displayName || 'BMET'}
                      className="w-6 h-6 rounded-full object-cover ring-1 ring-emerald-500/50"
                    />
                  ) : (
                    <div className="w-6 h-6 rounded-full bg-emerald-900/60 border border-emerald-500/40 text-emerald-300 flex items-center justify-center text-xs font-bold font-mono">
                      {(userProfile?.displayName || user.email || 'B')[0].toUpperCase()}
                    </div>
                  )}
                  <div className="hidden lg:flex flex-col text-left">
                    <span className="text-2xs font-bold text-slate-200 leading-none">
                      {userProfile?.techId || 'BMET Tech'}
                    </span>
                    <span className="text-3xs text-emerald-400 font-mono leading-none mt-0.5 flex items-center gap-1">
                      <span className="w-1 h-1 rounded-full bg-emerald-400 animate-pulse"></span>
                      DB Synced
                    </span>
                  </div>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400 ml-0.5" />
                </button>

                {/* Profile dropdown menu */}
                {isProfileMenuOpen && (
                  <div className="absolute right-0 mt-2 w-72 rounded-lg bg-slate-900 border border-slate-700 shadow-xl py-2 z-50 text-slate-200 animate-in fade-in-50 duration-150">
                    <div className="px-3.5 py-2.5 border-b border-slate-800">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="px-1.5 py-0.5 rounded text-3xs font-mono font-bold bg-emerald-950 text-emerald-400 border border-emerald-700/50">
                          {userProfile?.techId || 'TECH-AUTHENTICATED'}
                        </span>
                        <span className="text-3xs font-mono text-emerald-400 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Cloud Firestore Live
                        </span>
                      </div>
                      <p className="text-xs font-bold text-white truncate">
                        {userProfile?.displayName || user.displayName || 'Biomedical Technician'}
                      </p>
                      <p className="text-2xs text-slate-400 font-mono truncate">{user.email}</p>
                      <p className="text-3xs text-slate-400 mt-1">
                        Facility: <span className="text-slate-300">{userProfile?.facility || 'Synthetic Central Hospital'}</span>
                      </p>
                    </div>

                    <div className="px-2 py-1.5">
                      <div className="px-2 py-1.5 text-3xs font-mono uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                        <Database className="w-3 h-3 text-indigo-400" />
                        <span>Isolated User Database</span>
                      </div>
                      <p className="px-2 pb-2 text-2xs text-slate-400">
                        Evaluations, custom work orders, and tagged-out pumps are scoped to your user ID and persist across sessions.
                      </p>
                    </div>

                    <div className="border-t border-slate-800 px-1 pt-1">
                      <button
                        onClick={handleSignOut}
                        className="w-full flex items-center gap-2 px-3 py-2 text-xs text-rose-300 hover:text-rose-200 hover:bg-rose-950/40 rounded-md transition-colors text-left cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5 text-rose-400" />
                        <span>Sign Out of Bench</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <button
                onClick={handleSignIn}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-200 bg-slate-800 hover:bg-slate-700 border border-slate-700 hover:border-slate-600 rounded-md transition-colors cursor-pointer"
                title="Sign in with Google to persist your diagnostic evaluations and work orders"
              >
                <LogIn className="w-3.5 h-3.5 text-emerald-400" />
                <span className="hidden sm:inline">Sign In</span>
              </button>
            )}

            {/* + New Intake Button */}
            <button
              onClick={onNewCase}
              className="px-3.5 py-1.5 text-xs font-bold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-md transition-colors whitespace-nowrap shrink-0 shadow-sm flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>New Intake</span>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation strip */}
      <div className="md:hidden flex overflow-x-auto border-t border-slate-800 px-3 py-1.5 gap-1 scrollbar-none">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id)}
            className={`px-3 py-1 text-xs rounded whitespace-nowrap shrink-0 font-medium ${
              activeTab === item.id
                ? 'bg-emerald-500/20 text-emerald-300'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>
    </header>
  );
};

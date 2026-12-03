import React from 'react';
import { 
  Wrench, 
  PlusCircle, 
  LayoutDashboard, 
  History, 
  Settings, 
  LogOut, 
  Building2, 
  Clock,
  Sparkles,
  Search,
  Share2,
  FileText,
  Boxes
} from 'lucide-react';
import { UserAccount, WorkshopSettings, NavigationTab } from '../types';

interface NavbarProps {
  currentTab: NavigationTab;
  onSelectTab: (tab: NavigationTab) => void;
  pendingCount: number;
  lowStockCount?: number;
  currentUser: UserAccount;
  workshopSettings: WorkshopSettings;
  onLogout: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentTab,
  onSelectTab,
  pendingCount,
  lowStockCount = 0,
  currentUser,
  workshopSettings,
  onLogout,
}) => {
  return (
    <header className="sticky top-0 z-30 bg-[#0f172a] border-b border-slate-800 text-slate-200 shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14 sm:h-15">
          {/* Brand & Workshop Info */}
          <div className="flex items-center gap-3">
            <button 
              onClick={() => onSelectTab('dashboard')} 
              className="flex items-center gap-2.5 group text-left cursor-pointer"
            >
              <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white font-bold shadow-sm shadow-blue-500/20 group-hover:bg-blue-500 transition-colors">
                <Wrench className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="font-extrabold text-white text-sm sm:text-base tracking-tight leading-none">
                    AutoFix <span className="text-blue-400">Pro</span>
                  </span>
                  <span className="hidden sm:inline-flex text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-300 border border-blue-500/30">
                    Oficina
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 font-medium truncate max-w-[140px] sm:max-w-[200px] leading-tight">
                  {workshopSettings.tradeName || workshopSettings.name}
                </p>
              </div>
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="hidden md:flex items-center gap-1 bg-slate-900/90 p-1 rounded-lg border border-slate-800">
            <button
              onClick={() => onSelectTab('dashboard')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                currentTab === 'dashboard'
                  ? 'bg-blue-600 text-white shadow-sm font-bold'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              <span>Dashboard</span>
              {pendingCount > 0 && (
                <span className={`text-[10px] font-extrabold px-1.5 py-0.2 rounded-full ${
                  currentTab === 'dashboard' ? 'bg-slate-950 text-blue-300' : 'bg-blue-500/20 text-blue-300'
                }`}>
                  {pendingCount}
                </span>
              )}
            </button>

            <button
              onClick={() => onSelectTab('new_os')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                currentTab === 'new_os'
                  ? 'bg-blue-600 text-white shadow-sm font-bold'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Lançar O.S.</span>
            </button>

            <button
              onClick={() => onSelectTab('os_list')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                currentTab === 'os_list'
                  ? 'bg-blue-600 text-white shadow-sm font-bold'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              <span>Histórico & Ordens</span>
            </button>

            <button
              onClick={() => onSelectTab('inventory')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                currentTab === 'inventory'
                  ? 'bg-blue-600 text-white shadow-sm font-bold'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Boxes className="w-3.5 h-3.5" />
              <span>Estoque & Peças</span>
              {lowStockCount > 0 && (
                <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-amber-500 text-slate-950 font-mono">
                  {lowStockCount}
                </span>
              )}
            </button>

            <button
              onClick={() => onSelectTab('settings')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                currentTab === 'settings'
                  ? 'bg-blue-600 text-white shadow-sm font-bold'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Oficina</span>
            </button>
          </nav>

          {/* User Profile & Actions */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Fast Launch Button */}
            <button
              onClick={() => onSelectTab('new_os')}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-sm transition-all"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Nova O.S.</span>
            </button>

            {/* Quick Action Button for Mobile */}
            <button
              onClick={() => onSelectTab('new_os')}
              className="sm:hidden flex items-center justify-center w-8 h-8 rounded-lg bg-blue-600 text-white font-bold shadow-sm"
              title="Nova Ordem de Serviço"
            >
              <PlusCircle className="w-4 h-4" />
            </button>

            <div className="hidden sm:flex items-center gap-2 pl-2.5 border-l border-slate-800">
              <div className="w-7 h-7 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-blue-400 font-bold text-xs">
                {currentUser.name.charAt(0)}
              </div>
              <div className="text-left hidden lg:block">
                <p className="text-xs font-semibold text-slate-200 leading-none">
                  {currentUser.name}
                </p>
                <p className="text-[10px] text-blue-400 font-medium capitalize mt-0.5">
                  {currentUser.role === 'admin' ? 'Administrador' : currentUser.role === 'mechanic' ? 'Mecânico' : 'Recepção'}
                </p>
              </div>
            </div>

            <button
              onClick={onLogout}
              className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-lg transition-colors"
              title="Sair do Sistema"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Mobile Navigation Bar */}
        <div className="md:hidden flex items-center justify-around py-1.5 border-t border-slate-800 text-xs">
          <button
            onClick={() => onSelectTab('dashboard')}
            className={`flex flex-col items-center gap-0.5 py-1 px-2 rounded ${
              currentTab === 'dashboard' ? 'text-blue-400 font-bold' : 'text-slate-400'
            }`}
          >
            <LayoutDashboard className="w-3.5 h-3.5" />
            <span className="text-[10px]">Dashboard</span>
          </button>
          <button
            onClick={() => onSelectTab('new_os')}
            className={`flex flex-col items-center gap-0.5 py-1 px-2 rounded ${
              currentTab === 'new_os' ? 'text-blue-400 font-bold' : 'text-slate-400'
            }`}
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span className="text-[10px]">Nova O.S.</span>
          </button>
          <button
            onClick={() => onSelectTab('os_list')}
            className={`flex flex-col items-center gap-0.5 py-1 px-2 rounded ${
              currentTab === 'os_list' ? 'text-blue-400 font-bold' : 'text-slate-400'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span className="text-[10px]">Ordens</span>
          </button>
          <button
            onClick={() => onSelectTab('inventory')}
            className={`flex flex-col items-center gap-0.5 py-1 px-2 rounded ${
              currentTab === 'inventory' ? 'text-blue-400 font-bold' : 'text-slate-400'
            }`}
          >
            <Boxes className="w-3.5 h-3.5" />
            <span className="text-[10px]">Estoque</span>
          </button>
          <button
            onClick={() => onSelectTab('settings')}
            className={`flex flex-col items-center gap-0.5 py-1 px-2 rounded ${
              currentTab === 'settings' ? 'text-blue-400 font-bold' : 'text-slate-400'
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
            <span className="text-[10px]">Config</span>
          </button>
        </div>
      </div>
    </header>
  );
};

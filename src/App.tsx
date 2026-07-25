/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { repository } from './data/repository';
import { Utilizador } from './types/dominio';
import LoginView from './views/LoginView';
import TerminalView from './views/TerminalView';
import DashboardView from './views/DashboardView';
import ScheduleView from './views/ScheduleView';
import JustificationsView from './views/JustificationsView';
import CrudView from './views/CrudView';
import ReportsView from './views/ReportsView';
import {
  LayoutDashboard, Calendar, FileText, Settings, FileSpreadsheet, LogOut, Terminal, BookOpen, Sparkles, User
} from 'lucide-react';

type ActiveTab = 'DASHBOARD' | 'SCHEDULE' | 'JUSTIFICATIONS' | 'CRUD' | 'REPORTS';

export default function App() {
  const [currentUser, setCurrentUser] = useState<Utilizador | null>(() => repository.getCurrentUser());
  const [activeMode, setActiveMode] = useState<'PORTAL' | 'TERMINAL'>('PORTAL');
  const [activeTab, setActiveTab] = useState<ActiveTab>('DASHBOARD');
  // Force dark class to keep the layout consistent with the beautiful dark theme
  useEffect(() => {
    document.documentElement.classList.add('dark');
  }, []);

  // Handle successful login
  const handleLoginSuccess = (user: Utilizador) => {
    setCurrentUser(user);
    setActiveTab('DASHBOARD');
  };

  // Handle logout
  const handleLogout = () => {
    repository.logout();
    setCurrentUser(null);
  };

  // Switch to terminal directly
  const handleGoToTerminal = () => {
    setActiveMode('TERMINAL');
  };

  // Switch back to portal
  const handleGoToPortal = () => {
    setActiveMode('PORTAL');
  };

  // Render active view under SIGAD Portal
  const renderActiveTabContent = () => {
    switch (activeTab) {
      case 'DASHBOARD':
        return <DashboardView />;
      case 'SCHEDULE':
        return <ScheduleView />;
      case 'JUSTIFICATIONS':
        return <JustificationsView />;
      case 'CRUD':
        return <CrudView />;
      case 'REPORTS':
        return <ReportsView />;
      default:
        return <DashboardView />;
    }
  };

  // If we are strictly in Terminal Kiosk simulator mode, display TerminalView instantly
  if (activeMode === 'TERMINAL') {
    return (
      <div id="kiosk-mode-canvas" className="relative h-screen bg-slate-950 text-white">
        <TerminalView />
        {/* Floating switch to return to Portal */}
        <button
          type="button"
          id="exit-terminal-btn"
          onClick={handleGoToPortal}
          className="fixed bottom-6 right-6 px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-black rounded-full shadow-lg border border-amber-400 flex items-center gap-2 transition-all z-50 hover:scale-105"
        >
          <Sparkles className="w-4 h-4 animate-spin-slow" />
          Voltar ao Portal SIGAD
        </button>
      </div>
    );
  }

  // If not logged in and in portal mode, redirect to login
  if (!currentUser) {
    return (
      <div id="auth-gate-canvas">
        <LoginView onLoginSuccess={handleLoginSuccess} onGoToTerminal={handleGoToTerminal} />
      </div>
    );
  }

  return (
    <div id="sigad-app-frame" className="flex h-screen bg-[#0a0a0a] text-gray-300 font-sans transition-colors duration-200 overflow-hidden">
      
      {/* SIDEBAR NAVIGATION WORKSPACE */}
      <aside id="sigad-primary-sidebar" className="w-64 bg-[#0a0a0a] text-white flex flex-col justify-between p-5 border-r border-white/10 shadow-xl shrink-0">
        
        {/* TOP branding */}
        <div className="space-y-6">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-gradient-to-tr from-amber-500 to-orange-600 text-white rounded-xl font-black text-sm shadow-md">
              UÓR
            </div>
            <div>
              <span className="block text-sm font-black tracking-wider text-amber-500 uppercase">SIGAD PORTAL</span>
              <span className="block text-[10px] text-white/60 font-medium uppercase tracking-widest">Geral Óscar Ribas</span>
            </div>
          </div>

          {/* Nav Tabs */}
          <nav className="flex flex-col gap-1.5">
            {[
              { id: 'DASHBOARD', label: 'Dashboard Analítico', icon: <LayoutDashboard className="w-4 h-4" /> },
              { id: 'SCHEDULE', label: 'Horários Semanais', icon: <Calendar className="w-4 h-4" /> },
              { id: 'JUSTIFICATIONS', label: 'Justificação Faltas', icon: <FileText className="w-4 h-4" /> },
              { id: 'REPORTS', label: 'Relatórios & Mapas', icon: <FileSpreadsheet className="w-4 h-4" /> },
              { id: 'CRUD', label: 'Tabelas de Domínio', icon: <Settings className="w-4 h-4" /> }
            ].map(tab => {
              // Gating specific tabs depending on user roles
              if (tab.id === 'CRUD' && currentUser.papel === 'DOCENTE') return null;

              return (
                <button
                  key={tab.id}
                  id={`sidebar-tab-btn-${tab.id}`}
                  type="button"
                  onClick={() => setActiveTab(tab.id as ActiveTab)}
                  className={`flex items-center gap-2.5 px-4 py-2.5 text-xs font-semibold rounded-xl text-left transition-all border border-transparent ${
                    activeTab === tab.id
                      ? 'bg-gradient-to-tr from-amber-500 to-orange-600 text-white font-bold shadow-md shadow-amber-500/10'
                      : 'hover:bg-white/5 text-gray-400 hover:text-white hover:border-white/5'
                  }`}
                >
                  {tab.icon}
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* BOTTOM User Actions & Configs */}
        <div className="space-y-4 pt-4 border-t border-white/10">

          {/* Log Out */}
          <button
            type="button"
            id="sidebar-logout-btn"
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs font-bold text-red-400 hover:text-red-300 hover:bg-red-950/20 border border-transparent hover:border-red-900/30 rounded-xl text-left transition-all"
          >
            <LogOut className="w-4 h-4" />
            Sair do SIGAD
          </button>

        </div>
      </aside>

      {/* CORE WORKSPACE VIEW */}
      <main id="sigad-primary-workspace" className="flex-1 flex flex-col overflow-hidden">
        
        {/* Top Mini bar */}
        <header className="h-14 bg-[#0a0a0a] border-b border-white/10 shrink-0 flex items-center justify-between px-6">
          <div className="text-xs font-bold text-gray-400">
            Ano Académico: <span className="text-gray-200">2025-2026</span> · Semestre: <span className="text-gray-200">II Semestre</span>
          </div>

          {/* Current Actor avatar */}
          <div className="flex items-center gap-2.5 bg-white/[0.03] px-3 py-1.5 rounded-xl border border-white/5 max-h-[44px]">
            <div className="w-7 h-7 rounded-full bg-amber-500/10 flex items-center justify-center text-amber-500 font-black text-xs shrink-0">
              <User className="w-3.5 h-3.5" />
            </div>
            <div className="overflow-hidden">
              <span className="block text-xs font-extrabold text-white truncate max-w-[150px]">{currentUser.nome}</span>
              <span className="block text-[8px] text-white/60 uppercase font-mono tracking-wider truncate">{currentUser.papel}</span>
            </div>
          </div>
        </header>

        {/* Dynamic content canvas */}
        <div className="flex-1 overflow-y-auto bg-[#0a0a0a]">
          {renderActiveTabContent()}
        </div>

      </main>

    </div>
  );
}

import React from 'react';
import {
  LayoutDashboard,
  FileText,
  Calculator,
  MessageSquare,
  ShieldCheck,
  KanbanSquare,
  Settings,
  QrCode,
  Plus,
  Check,
} from 'lucide-react';
import { FreelancerProfile } from '../types';

export type NavTab =
  | 'dashboard'
  | 'proposals'
  | 'calculator'
  | 'bot'
  | 'contracts'
  | 'kanban'
  | 'settings';

interface SidebarProps {
  currentTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  profile: FreelancerProfile;
}

const NAV_ITEMS: { id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Visão Geral', icon: LayoutDashboard },
  { id: 'proposals', label: 'Propostas', icon: FileText },
  { id: 'calculator', label: 'Precificação', icon: Calculator },
  { id: 'bot', label: 'Respostas', icon: MessageSquare },
  { id: 'contracts', label: 'Contratos', icon: ShieldCheck },
  { id: 'kanban', label: 'Projetos', icon: KanbanSquare },
  { id: 'settings', label: 'Configurações', icon: Settings },
];

const TAB_TITLES: Record<NavTab, string> = {
  dashboard: 'Visão Geral',
  proposals: 'Propostas Comerciais',
  calculator: 'Calculadora de Precificação',
  bot: 'Respostas de Negociação',
  contracts: 'Contratos e Termos',
  kanban: 'Quadro de Projetos',
  settings: 'Configurações do Perfil',
};

export const Sidebar: React.FC<SidebarProps> = ({ currentTab, onSelectTab, profile }) => {
  return (
    <aside className="hidden lg:flex lg:flex-col lg:w-60 lg:shrink-0 border-r border-slate-800 bg-slate-900/60 min-h-screen print:hidden">
      <div className="h-16 px-5 flex items-center border-b border-slate-800">
        <button
          type="button"
          onClick={() => onSelectTab('dashboard')}
          className="text-base font-bold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer"
        >
          FreelanceBot
        </button>
      </div>

      <nav className="flex-1 p-3 space-y-1" aria-label="Navegação principal">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = currentTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isActive
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/70'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-800 text-xs text-slate-400 space-y-0.5">
        <div className="font-medium text-slate-200 truncate">{profile.name}</div>
        <div className="truncate">{profile.role}</div>
      </div>
    </aside>
  );
};

interface TopBarProps {
  currentTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  profile: FreelancerProfile;
  onCopyPix: () => void;
  copiedPix: boolean;
}

export const TopBar: React.FC<TopBarProps> = ({
  currentTab,
  onSelectTab,
  profile,
  onCopyPix,
  copiedPix,
}) => {
  return (
    <header className="sticky top-0 z-40 bg-slate-950/90 backdrop-blur-md border-b border-slate-800 print:hidden">
      <div className="h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <span className="lg:hidden font-bold text-base text-white whitespace-nowrap shrink-0">
            FreelanceBot
          </span>
          <span className="hidden lg:inline text-xs text-slate-500 whitespace-nowrap">Operações</span>
          <span className="hidden lg:inline text-xs text-slate-600" aria-hidden="true">/</span>
          <span className="text-sm font-semibold text-slate-100 truncate">
            {TAB_TITLES[currentTab]}
          </span>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onCopyPix}
            title={`Copiar chave PIX: ${profile.pixKey}`}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copiedPix ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <QrCode className="w-3.5 h-3.5 text-slate-400" />}
            <span>{copiedPix ? 'PIX copiado' : 'Copiar PIX'}</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('proposals')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Nova Proposta</span>
          </button>
        </div>
      </div>

      {/* Compact mobile navigation row */}
      <nav
        className="lg:hidden flex items-center gap-1 px-4 py-2 overflow-x-auto border-t border-slate-800/80"
        aria-label="Navegação móvel"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = currentTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                isActive
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </header>
  );
};

import React from 'react';
import {
  Compass,
  Briefcase,
  SlidersHorizontal,
  MessageSquare,
  Settings,
  User,
} from 'lucide-react';
import { FreelancerProfile } from '../types';

export type NavTab = 'radar' | 'projetos' | 'filtros' | 'mensagens' | 'configuracoes';

interface SidebarProps {
  currentTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  profile: FreelancerProfile;
}

const NAV_ITEMS: { id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'radar', label: 'Novas Vagas', icon: Compass },
  { id: 'projetos', label: 'Meus Projetos', icon: Briefcase },
  { id: 'filtros', label: 'Preferências', icon: SlidersHorizontal },
  { id: 'mensagens', label: 'Mensagens', icon: MessageSquare },
  { id: 'configuracoes', label: 'Configurações', icon: Settings },
];

export const Sidebar: React.FC<SidebarProps> = ({ currentTab, onSelectTab, profile }) => {
  return (
    <>
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-[#111827] border-r border-slate-800/80 min-h-screen select-none">
        {/* Top Logo */}
        <div className="h-20 px-5 flex items-center gap-3">
          <button
            type="button"
            onClick={() => onSelectTab('radar')}
            className="flex items-center gap-3 text-left cursor-pointer group"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-blue-600 flex items-center justify-center text-white shadow-md shadow-indigo-500/20">
              <Compass className="w-5 h-5" />
            </div>
            <span className="text-lg font-bold tracking-tight text-white">
              Central Freela
            </span>
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-3 py-2 space-y-1.5" aria-label="Navegação principal">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-gradient-to-r from-indigo-600 to-indigo-500 text-white shadow-lg shadow-indigo-600/25'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Footer User Profile Card */}
        <div className="p-4 border-t border-slate-800/80">
          <button
            type="button"
            onClick={() => onSelectTab('configuracoes')}
            className="w-full flex items-center gap-3 p-2 rounded-xl hover:bg-slate-800/40 transition-colors text-left cursor-pointer"
          >
            <div className="w-9 h-9 rounded-full bg-slate-800/90 border border-slate-700/80 flex items-center justify-center text-slate-300 shrink-0">
              <User className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-white truncate">{profile.name || 'Carlos Henrique'}</div>
              <div className="text-xs text-slate-400 truncate">{profile.role || 'Desenvolvedor Web'}</div>
            </div>
          </button>
        </div>
      </aside>

      {/* Mobile / Tablet Top Header & Navigation */}
      <header className="lg:hidden sticky top-0 z-40 bg-[#111827]/95 backdrop-blur-md border-b border-slate-800/80">
        <div className="px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-blue-600 flex items-center justify-center text-white">
              <Compass className="w-4 h-4" />
            </div>
            <span className="font-bold text-base text-white">Central Freela</span>
          </div>
          <div className="text-xs text-slate-400 truncate max-w-[160px]">
            {profile.name || 'Carlos Henrique'} · {profile.role || 'Desenvolvedor Web'}
          </div>
        </div>

        <nav className="flex items-center gap-1.5 px-4 pb-2.5 overflow-x-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-400 hover:text-slate-200 bg-slate-800/40'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </header>
    </>
  );
};

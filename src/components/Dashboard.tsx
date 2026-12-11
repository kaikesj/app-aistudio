import React from 'react';
import {
  TrendingUp,
  Clock,
  CheckCircle2,
  FileText,
  Calculator,
  MessageSquare,
  ArrowUpRight,
  Plus,
  DollarSign,
} from 'lucide-react';
import { FreelancerProfile, PricingFactors, ProjectTask, Proposal } from '../types';
import { formatBRL, formatDateBR } from '../utils/storage';
import { NavTab } from './Navbar';

interface DashboardProps {
  profile: FreelancerProfile;
  projects: ProjectTask[];
  proposals: Proposal[];
  pricing: PricingFactors;
  onNavigate: (tab: NavTab) => void;
  onOpenNewProject: () => void;
}

const STATUS_LABELS: Record<string, { label: string; textClass: string }> = {
  briefing: { label: 'Briefing', textClass: 'text-amber-400' },
  in_progress: { label: 'Em produção', textClass: 'text-sky-400' },
  review: { label: 'Em revisão', textClass: 'text-indigo-400' },
  completed: { label: 'A receber', textClass: 'text-amber-400' },
  paid: { label: 'Recebido', textClass: 'text-emerald-400' },
};

export const Dashboard: React.FC<DashboardProps> = ({
  profile,
  projects,
  proposals,
  pricing,
  onNavigate,
  onOpenNewProject,
}) => {
  const totalPaid = projects
    .filter((p) => p.status === 'paid')
    .reduce((sum, p) => sum + p.value, 0);

  const totalInPipeline = projects
    .filter((p) => p.status !== 'paid')
    .reduce((sum, p) => sum + p.value, 0);

  const activeProjectsCount = projects.filter(
    (p) => p.status === 'in_progress' || p.status === 'review'
  ).length;

  const approvedProposalsCount = proposals.filter((p) => p.status === 'approved').length;
  const conversionRate =
    proposals.length > 0 ? Math.round((approvedProposalsCount / proposals.length) * 100) : 0;

  const totalMonthlyTarget =
    (pricing.monthlyFixedCosts + pricing.desiredNetIncome) *
    (1 + (pricing.taxRatePercent + pricing.profitMarginPercent + pricing.vacationReservePercent) / 100);
  const totalMonthlyHours = pricing.workDaysPerMonth * pricing.productiveHoursPerDay;
  const calculatedHour =
    totalMonthlyHours > 0 ? Math.round(totalMonthlyTarget / totalMonthlyHours) : profile.baseHourlyRate;

  return (
    <div className="space-y-8">
      {/* Summary Header */}
      <section className="rounded-xl bg-slate-900 border border-slate-800 p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1.5">
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Olá, {profile.name.split(' ')[0]}
          </h1>
          <p className="text-sm text-slate-300 max-w-2xl leading-relaxed">
            Você tem <span className="font-semibold text-white tabular-nums">{activeProjectsCount}</span> projetos em produção ou revisão e{' '}
            <span className="font-semibold text-emerald-400 tabular-nums">{formatBRL(totalInPipeline)}</span> previstos no pipeline.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('proposals')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileText className="w-4 h-4" />
            <span>Gerar Proposta</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onNavigate('kanban');
              onOpenNewProject();
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 font-semibold text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Novo Projeto</span>
          </button>
        </div>
      </section>

      {/* KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900 rounded-xl border border-slate-800 p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Recebido no mês</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-emerald-400 tabular-nums">
            {formatBRL(totalPaid)}
          </div>
          <div className="text-xs text-slate-400 flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
            <span>Faturado e compensado</span>
          </div>
        </div>

        <div className="bg-slate-900 rounded-xl border border-slate-800 p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>A receber / Pipeline</span>
            <DollarSign className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="text-2xl font-bold text-white tabular-nums">
            {formatBRL(totalInPipeline)}
          </div>
          <div className="text-xs text-slate-400 flex items-center gap-1 tabular-nums">
            <Clock className="w-3.5 h-3.5 text-indigo-400" />
            <span>{projects.filter((p) => p.status !== 'paid').length} projetos em andamento</span>
          </div>
        </div>

        <div className="bg-slate-900 rounded-xl border border-slate-800 p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Taxa de conversão</span>
            <ArrowUpRight className="w-4 h-4 text-sky-400" />
          </div>
          <div className="text-2xl font-bold text-white tabular-nums">
            {conversionRate}%
          </div>
          <div className="text-xs text-slate-400 tabular-nums">
            {approvedProposalsCount} de {proposals.length} propostas aprovadas
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('calculator')}
          className="text-left bg-slate-900 hover:border-slate-700 rounded-xl border border-slate-800 p-5 space-y-2 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Valor/hora ideal</span>
            <Calculator className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold text-amber-400 tabular-nums">
            {formatBRL(calculatedHour)}
            <span className="text-xs font-normal text-slate-400"> /h</span>
          </div>
          <div className="text-xs text-slate-400 tabular-nums">
            Meta líquida: {formatBRL(pricing.desiredNetIncome)}
          </div>
        </button>
      </section>

      {/* Main Split: Active Projects Table + Quick Tools */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-slate-900 rounded-xl border border-slate-800 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <span>Projetos Recentes</span>
              <span className="text-xs font-normal text-slate-400 tabular-nums">({projects.length})</span>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('kanban')}
              className="text-xs font-medium text-indigo-400 hover:text-indigo-300 inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
            >
              <span>Abrir quadro</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {projects.length === 0 ? (
            <div className="p-8 text-center space-y-3">
              <p className="text-sm text-slate-400">Nenhum projeto cadastrado ainda.</p>
              <button
                type="button"
                onClick={() => {
                  onNavigate('kanban');
                  onOpenNewProject();
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Cadastrar Primeiro Projeto</span>
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-800">
              {projects.slice(0, 6).map((project) => {
                const statusCfg = STATUS_LABELS[project.status] || STATUS_LABELS.in_progress;
                return (
                  <div
                    key={project.id}
                    className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-800/40 transition-colors"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="font-medium text-sm text-white truncate">
                        {project.title}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400">
                        <span className="text-slate-300">{project.client}</span>
                        <span aria-hidden="true">·</span>
                        <span>{project.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">Entrega {formatDateBR(project.deadline)}</span>
                        <span aria-hidden="true">·</span>
                        <span className={`font-medium ${statusCfg.textClass}`}>{statusCfg.label}</span>
                      </div>
                    </div>

                    <div className="text-sm font-semibold text-white tabular-nums shrink-0 sm:text-right">
                      {formatBRL(project.value)}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="bg-slate-900 rounded-xl border border-slate-800 divide-y divide-slate-800">
            <div className="px-5 py-4">
              <h2 className="text-sm font-semibold text-white">Atalhos Operacionais</h2>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('bot')}
              className="w-full px-5 py-4 flex items-center justify-between text-left hover:bg-slate-800/40 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <MessageSquare className="w-4 h-4 text-indigo-400 shrink-0" />
                <div>
                  <div className="text-sm font-medium text-white">Mensagens de Negociação</div>
                  <div className="text-xs text-slate-400">Descontos, cobranças e escopo extra</div>
                </div>
              </div>
              <ArrowUpRight className="w-4 h-4 text-slate-500 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('calculator')}
              className="w-full px-5 py-4 flex items-center justify-between text-left hover:bg-slate-800/40 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <Calculator className="w-4 h-4 text-emerald-400 shrink-0" />
                <div>
                  <div className="text-sm font-medium text-white">Calculadora de Preço</div>
                  <div className="text-xs text-slate-400">Simule horas, impostos e margem</div>
                </div>
              </div>
              <ArrowUpRight className="w-4 h-4 text-slate-500 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('contracts')}
              className="w-full px-5 py-4 flex items-center justify-between text-left hover:bg-slate-800/40 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <FileText className="w-4 h-4 text-sky-400 shrink-0" />
                <div>
                  <div className="text-sm font-medium text-white">Gerador de Contrato</div>
                  <div className="text-xs text-slate-400">Termo com proteção de escopo e entrega</div>
                </div>
              </div>
              <ArrowUpRight className="w-4 h-4 text-slate-500 shrink-0" />
            </button>
          </div>

          <div className="bg-slate-900 rounded-xl border border-slate-800 p-5 space-y-2">
            <h3 className="text-xs font-semibold text-slate-300">Regra recomendada de entrada</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Solicite entre 40% e 50% de sinal no aceite da proposta antes de iniciar o desenvolvimento. Isso protege seu fluxo de caixa e confirma o compromisso de prazo.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};

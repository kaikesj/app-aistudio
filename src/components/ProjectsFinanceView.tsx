import React, { useState } from 'react';
import {
  Plus,
  Trash2,
  ArrowRight,
  ArrowLeft,
  Clock,
  CheckCircle2,
  DollarSign,
  Briefcase,
  X,
  AlertTriangle,
} from 'lucide-react';
import { ProjectStatus, ProjectTask } from '../types';
import { formatBRL, formatDateBR } from '../utils/storage';

interface ProjectsFinanceViewProps {
  projects: ProjectTask[];
  firestoreError?: string | null;
  onAddProject: (project: Omit<ProjectTask, 'id' | 'createdAt'>) => Promise<void>;
  onUpdateProjectStatus: (id: string, newStatus: ProjectStatus) => Promise<void>;
  onDeleteProject: (id: string) => Promise<void>;
}

const COLUMNS: { id: ProjectStatus; title: string; colorClass: string }[] = [
  { id: 'briefing', title: 'Briefing', colorClass: 'text-amber-400' },
  { id: 'in_progress', title: 'Em andamento', colorClass: 'text-indigo-400' },
  { id: 'review', title: 'Em revisão', colorClass: 'text-sky-400' },
  { id: 'completed', title: 'A receber', colorClass: 'text-amber-300' },
  { id: 'paid', title: 'Recebido', colorClass: 'text-emerald-400' },
];

export const ProjectsFinanceView: React.FC<ProjectsFinanceViewProps> = ({
  projects,
  firestoreError,
  onAddProject,
  onUpdateProjectStatus,
  onDeleteProject,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [title, setTitle] = useState('');
  const [client, setClient] = useState('');
  const [value, setValue] = useState<number>(0);
  const [status, setStatus] = useState<ProjectStatus>('in_progress');
  const [deadline, setDeadline] = useState('');
  const [category, setCategory] = useState('Desenvolvimento Web');
  const [notes, setNotes] = useState('');

  const totalRecebido = projects
    .filter((p) => p.status === 'paid')
    .reduce((sum, p) => sum + (Number(p.value) || 0), 0);

  const totalAReceber = projects
    .filter((p) => p.status === 'completed')
    .reduce((sum, p) => sum + (Number(p.value) || 0), 0);

  const totalEmAndamento = projects
    .filter((p) => p.status === 'briefing' || p.status === 'in_progress' || p.status === 'review')
    .reduce((sum, p) => sum + (Number(p.value) || 0), 0);

  const emAndamentoCount = projects.filter(
    (p) => p.status === 'briefing' || p.status === 'in_progress' || p.status === 'review'
  ).length;

  const sequence: ProjectStatus[] = ['briefing', 'in_progress', 'review', 'completed', 'paid'];

  const handleAdvance = (id: string, current: ProjectStatus) => {
    const idx = sequence.indexOf(current);
    if (idx < sequence.length - 1) {
      onUpdateProjectStatus(id, sequence[idx + 1]);
    }
  };

  const handleRewind = (id: string, current: ProjectStatus) => {
    const idx = sequence.indexOf(current);
    if (idx > 0) {
      onUpdateProjectStatus(id, sequence[idx - 1]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !client.trim()) return;
    setIsSubmitting(true);
    try {
      await onAddProject({
        title: title.trim(),
        client: client.trim(),
        value: Number(value) || 0,
        status,
        deadline: deadline || new Date().toISOString().split('T')[0],
        category: category.trim() || 'Geral',
        notes: notes.trim(),
      });
      setIsModalOpen(false);
      setTitle('');
      setClient('');
      setValue(0);
      setDeadline('');
      setNotes('');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Meus Projetos</h1>
          <p className="text-xs text-slate-400 mt-1">
            Acompanhamento de entregas, valores recebidos e faturamento previsto.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Novo Projeto</span>
        </button>
      </div>

      {firestoreError && (
        <div className="bg-amber-950/35 border border-amber-500/35 rounded-xl px-4 py-3 text-xs text-amber-200 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold text-amber-100">
              Sem permissão para acessar a coleção &quot;projetos_financeiro&quot; no Firestore
            </p>
            <p className="text-amber-200/85">
              Atualize e publique as regras do arquivo <code className="text-amber-100">firestore.rules</code> no Console do Firebase (projeto <code className="text-amber-100">app-aistudio-2026</code>) para liberar leitura e escrita em <code className="text-amber-100">projetos_financeiro</code>.
            </p>
          </div>
        </div>
      )}

      {/* Financial Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-[#131a29] border border-slate-800/90 rounded-xl p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Recebido</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-emerald-400 tabular-nums">
            {formatBRL(totalRecebido)}
          </div>
          <div className="text-xs text-slate-400">Pagamentos compensados</div>
        </div>

        <div className="bg-[#131a29] border border-slate-800/90 rounded-xl p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>A Receber (Entregues)</span>
            <DollarSign className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold text-amber-300 tabular-nums">
            {formatBRL(totalAReceber)}
          </div>
          <div className="text-xs text-slate-400">Aguardando pagamento</div>
        </div>

        <div className="bg-[#131a29] border border-slate-800/90 rounded-xl p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Em Andamento</span>
            <Briefcase className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="text-2xl font-bold text-white tabular-nums">
            {formatBRL(totalEmAndamento)}
          </div>
          <div className="text-xs text-slate-400 tabular-nums">
            {emAndamentoCount} projetos em andamento
          </div>
        </div>
      </div>

      {/* 5-Column Pipeline */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {COLUMNS.map((col) => {
          const items = projects.filter((p) => p.status === col.id);
          const colTotal = items.reduce((sum, p) => sum + (Number(p.value) || 0), 0);

          return (
            <div
              key={col.id}
              className="bg-[#131a29] border border-slate-800/90 rounded-xl flex flex-col max-h-[680px]"
            >
              <div className="p-3.5 border-b border-slate-800/80 flex items-center justify-between">
                <span className={`text-xs font-semibold ${col.colorClass}`}>
                  {col.title} ({items.length})
                </span>
                <span className="text-xs font-semibold text-slate-300 tabular-nums">
                  {formatBRL(colTotal)}
                </span>
              </div>

              <div className="p-2.5 space-y-2.5 overflow-y-auto flex-1">
                {items.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-500">Sem projetos nesta etapa</div>
                ) : (
                  items.map((item) => (
                    <div
                      key={item.id}
                      className="bg-[#0b101b] border border-slate-800 rounded-lg p-3 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="text-slate-400 truncate">{item.category}</span>
                        <span className="font-semibold text-emerald-400 tabular-nums shrink-0">
                          {formatBRL(item.value)}
                        </span>
                      </div>

                      <div className="text-xs font-semibold text-white leading-snug">
                        {item.title}
                      </div>
                      <div className="text-[11px] text-slate-400">{item.client}</div>

                      {item.notes && (
                        <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">
                          {item.notes}
                        </p>
                      )}

                      <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Clock className="w-3 h-3 text-slate-500" />
                          <span>{formatDateBR(item.deadline)}</span>
                        </span>

                        <div className="flex items-center gap-1">
                          {col.id !== 'briefing' && (
                            <button
                              type="button"
                              onClick={() => handleRewind(item.id, item.status)}
                              aria-label="Voltar etapa"
                              className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                            >
                              <ArrowLeft className="w-3 h-3" />
                            </button>
                          )}
                          {col.id !== 'paid' && (
                            <button
                              type="button"
                              onClick={() => handleAdvance(item.id, item.status)}
                              aria-label="Avançar etapa"
                              className="p-1 rounded bg-indigo-600/25 hover:bg-indigo-600 text-indigo-300 hover:text-white cursor-pointer"
                            >
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onDeleteProject(item.id)}
                            aria-label="Excluir"
                            className="p-1 rounded hover:bg-red-500/20 text-slate-500 hover:text-red-400 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-[#131a29] border border-slate-800 rounded-xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <h3 className="font-semibold text-base text-white">Cadastrar Novo Projeto</h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3 text-xs">
              <div>
                <label className="text-slate-300 block mb-1">Título do Projeto</label>
                <input
                  required
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#0b101b] border border-slate-800 text-white"
                  placeholder="Ex: Desenvolvimento de Site Institucional"
                />
              </div>

              <div>
                <label className="text-slate-300 block mb-1">Cliente / Empresa</label>
                <input
                  required
                  type="text"
                  value={client}
                  onChange={(e) => setClient(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#0b101b] border border-slate-800 text-white"
                  placeholder="Ex: Studio Alpha Design"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-300 block mb-1">Valor do Projeto (R$)</label>
                  <input
                    required
                    type="number"
                    min="0"
                    step="0.01"
                    value={value}
                    onChange={(e) => setValue(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg bg-[#0b101b] border border-slate-800 text-emerald-400 font-semibold tabular-nums"
                  />
                </div>
                <div>
                  <label className="text-slate-300 block mb-1">Prazo de Entrega</label>
                  <input
                    type="date"
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#0b101b] border border-slate-800 text-white tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-300 block mb-1">Etapa Inicial</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as ProjectStatus)}
                    className="w-full px-3 py-2 rounded-lg bg-[#0b101b] border border-slate-800 text-white"
                  >
                    <option value="briefing">Briefing</option>
                    <option value="in_progress">Em andamento</option>
                    <option value="review">Em revisão</option>
                    <option value="completed">A receber</option>
                    <option value="paid">Recebido</option>
                  </select>
                </div>
                <div>
                  <label className="text-slate-300 block mb-1">Área / Categoria</label>
                  <input
                    type="text"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#0b101b] border border-slate-800 text-white"
                    placeholder="Ex: Web, Design, Consultoria"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-300 block mb-1">Anotações e Escopo</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#0b101b] border border-slate-800 text-white resize-none"
                  placeholder="Detalhes ou entregáveis combinados..."
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? 'Salvando...' : 'Salvar Projeto'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

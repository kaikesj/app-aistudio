import React, { useState } from 'react';
import { Plus, Trash2, ArrowRight, ArrowLeft, Clock, Search, X } from 'lucide-react';
import { ProjectStatus, ProjectTask } from '../types';
import { formatBRL, formatDateBR } from '../utils/storage';

interface ProjectKanbanProps {
  projects: ProjectTask[];
  onAddProject: (project: ProjectTask) => void;
  onUpdateProjectStatus: (id: string, newStatus: ProjectStatus) => void;
  onDeleteProject: (id: string) => void;
  isAddModalOpen: boolean;
  setIsAddModalOpen: (open: boolean) => void;
}

const COLUMNS: { id: ProjectStatus; title: string; accentClass: string }[] = [
  { id: 'briefing', title: 'Briefing', accentClass: 'text-amber-400' },
  { id: 'in_progress', title: 'Em produção', accentClass: 'text-sky-400' },
  { id: 'review', title: 'Em revisão', accentClass: 'text-indigo-400' },
  { id: 'completed', title: 'A receber', accentClass: 'text-amber-400' },
  { id: 'paid', title: 'Recebido', accentClass: 'text-emerald-400' },
];

export const ProjectKanban: React.FC<ProjectKanbanProps> = ({
  projects,
  onAddProject,
  onUpdateProjectStatus,
  onDeleteProject,
  isAddModalOpen,
  setIsAddModalOpen,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [title, setTitle] = useState('');
  const [client, setClient] = useState('');
  const [value, setValue] = useState<number>(3000);
  const [status, setStatus] = useState<ProjectStatus>('in_progress');
  const [deadline, setDeadline] = useState('2026-12-25');
  const [category, setCategory] = useState('Desenvolvimento Web');
  const [notes, setNotes] = useState('');

  const filteredProjects = projects.filter(
    (p) =>
      p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.client.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const sequence: ProjectStatus[] = ['briefing', 'in_progress', 'review', 'completed', 'paid'];

  const handleStatusAdvance = (id: string, current: ProjectStatus) => {
    const idx = sequence.indexOf(current);
    if (idx < sequence.length - 1) {
      onUpdateProjectStatus(id, sequence[idx + 1]);
    }
  };

  const handleStatusRewind = (id: string, current: ProjectStatus) => {
    const idx = sequence.indexOf(current);
    if (idx > 0) {
      onUpdateProjectStatus(id, sequence[idx - 1]);
    }
  };

  const handleCreateProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !client.trim()) return;

    onAddProject({
      id: `proj-${Date.now()}`,
      title: title.trim(),
      client: client.trim(),
      value: Number(value),
      status,
      deadline,
      category,
      notes,
      createdAt: new Date().toISOString().split('T')[0],
    });
    setIsAddModalOpen(false);
    setTitle('');
    setClient('');
    setValue(3000);
    setNotes('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Quadro de Projetos</h1>
          <p className="text-xs text-slate-400 mt-1 tabular-nums">
            {projects.length} projetos cadastrados no pipeline.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Filtrar por cliente ou título..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 pr-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Novo Projeto</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {COLUMNS.map((col) => {
          const colProjects = filteredProjects.filter((p) => p.status === col.id);
          const colTotalValue = colProjects.reduce((sum, p) => sum + p.value, 0);

          return (
            <div
              key={col.id}
              className="bg-slate-900 rounded-xl border border-slate-800 flex flex-col max-h-[720px]"
            >
              <div className="p-3.5 border-b border-slate-800 flex items-center justify-between">
                <span className={`font-semibold text-xs ${col.accentClass}`}>
                  {col.title} ({colProjects.length})
                </span>
                <span className="text-xs font-semibold text-slate-300 tabular-nums">
                  {formatBRL(colTotalValue)}
                </span>
              </div>

              <div className="divide-y divide-slate-800 overflow-y-auto flex-1">
                {colProjects.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-500">Sem itens</div>
                ) : (
                  colProjects.map((p) => (
                    <div key={p.id} className="p-3.5 space-y-2 hover:bg-slate-800/30 transition-colors">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="text-slate-400 truncate">{p.category}</span>
                        <span className="font-semibold text-emerald-400 tabular-nums shrink-0">
                          {formatBRL(p.value)}
                        </span>
                      </div>

                      <h3 className="font-medium text-xs text-white leading-snug">{p.title}</h3>
                      <div className="text-xs text-slate-400">{p.client}</div>

                      {p.notes && (
                        <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">{p.notes}</p>
                      )}

                      <div className="pt-1 flex items-center justify-between text-[11px] text-slate-400">
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Clock className="w-3 h-3 text-slate-500" />
                          <span>{formatDateBR(p.deadline)}</span>
                        </span>

                        <div className="flex items-center gap-1">
                          {col.id !== 'briefing' && (
                            <button
                              type="button"
                              onClick={() => handleStatusRewind(p.id, p.status)}
                              aria-label="Voltar etapa"
                              className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                            >
                              <ArrowLeft className="w-3 h-3" />
                            </button>
                          )}
                          {col.id !== 'paid' && (
                            <button
                              type="button"
                              onClick={() => handleStatusAdvance(p.id, p.status)}
                              aria-label="Avançar etapa"
                              className="p-1 rounded bg-indigo-600/25 hover:bg-indigo-600 text-indigo-300 hover:text-white cursor-pointer"
                            >
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onDeleteProject(p.id)}
                            aria-label="Excluir projeto"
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

      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <h3 className="font-semibold text-base text-white">Novo Projeto</h3>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                aria-label="Fechar modal"
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateProject} className="space-y-3 text-xs">
              <div>
                <label className="text-slate-300 block mb-1">Título do Projeto</label>
                <input
                  required
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex: Landing Page de Lançamento"
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white"
                />
              </div>

              <div>
                <label className="text-slate-300 block mb-1">Nome do Cliente</label>
                <input
                  required
                  type="text"
                  value={client}
                  onChange={(e) => setClient(e.target.value)}
                  placeholder="Ex: Clínica Odonto Alpha"
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-300 block mb-1">Valor Total (R$)</label>
                  <input
                    required
                    type="number"
                    value={value}
                    onChange={(e) => setValue(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-emerald-400 font-semibold tabular-nums"
                  />
                </div>
                <div>
                  <label className="text-slate-300 block mb-1">Prazo de Entrega</label>
                  <input
                    type="date"
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-300 block mb-1">Etapa Inicial</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as ProjectStatus)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white"
                  >
                    <option value="briefing">Briefing</option>
                    <option value="in_progress">Em produção</option>
                    <option value="review">Em revisão</option>
                    <option value="completed">A receber</option>
                    <option value="paid">Recebido</option>
                  </select>
                </div>
                <div>
                  <label className="text-slate-300 block mb-1">Categoria</label>
                  <input
                    type="text"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-300 block mb-1">Notas</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white resize-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold cursor-pointer"
                >
                  Salvar Projeto
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

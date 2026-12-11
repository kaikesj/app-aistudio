import React, { useState } from 'react';
import {
  FileText,
  Copy,
  Check,
  Printer,
  Plus,
  Trash2,
  Save,
  FolderCheck,
  CheckCircle2,
  Calendar,
} from 'lucide-react';
import { FreelancerProfile, Proposal } from '../types';
import { PROPOSAL_PRESETS } from '../data/presets';
import { formatBRL, formatDateBR } from '../utils/storage';

interface ProposalGeneratorProps {
  profile: FreelancerProfile;
  proposals: Proposal[];
  onSaveProposal: (proposal: Proposal) => void;
  onConvertToProject: (proposal: Proposal) => void;
  onDeleteProposal: (id: string) => void;
}

export const ProposalGenerator: React.FC<ProposalGeneratorProps> = ({
  profile,
  proposals,
  onSaveProposal,
  onConvertToProject,
  onDeleteProposal,
}) => {
  const [selectedPresetIndex, setSelectedPresetIndex] = useState<number | null>(0);
  const [clientName, setClientName] = useState('Roberto Almeida');
  const [clientCompany, setClientCompany] = useState('Studio Fitness Alpha');
  const [clientEmail, setClientEmail] = useState('roberto@fitnessalpha.com.br');
  const [projectTitle, setProjectTitle] = useState(
    PROPOSAL_PRESETS[0].projectTitle || 'Desenvolvimento de Landing Page de Alta Conversão'
  );
  const [category, setCategory] = useState(PROPOSAL_PRESETS[0].category || 'Desenvolvimento Web');
  const [description, setDescription] = useState(PROPOSAL_PRESETS[0].description || '');
  const [deliverables, setDeliverables] = useState<string[]>(
    PROPOSAL_PRESETS[0].deliverables ? [...PROPOSAL_PRESETS[0].deliverables] : []
  );
  const [newDeliverableInput, setNewDeliverableInput] = useState('');
  const [estimatedTimeline, setEstimatedTimeline] = useState(
    PROPOSAL_PRESETS[0].estimatedTimeline || '10 a 14 dias úteis'
  );
  const [investment, setInvestment] = useState<number>(PROPOSAL_PRESETS[0].investment || 2800);
  const [paymentTerms, setPaymentTerms] = useState(
    PROPOSAL_PRESETS[0].paymentTerms || '50% de entrada no aceite e 50% na aprovação final'
  );
  const [validityDays, setValidityDays] = useState<number>(PROPOSAL_PRESETS[0].validityDays || 15);
  const [notes, setNotes] = useState(PROPOSAL_PRESETS[0].notes || '');

  const [copiedType, setCopiedType] = useState<'whatsapp' | 'text' | null>(null);
  const [activeTab, setActiveTab] = useState<'editor' | 'preview' | 'history'>('editor');

  const handleApplyPreset = (index: number) => {
    const preset = PROPOSAL_PRESETS[index];
    if (!preset) return;
    setSelectedPresetIndex(index);
    if (preset.projectTitle) setProjectTitle(preset.projectTitle);
    if (preset.category) setCategory(preset.category);
    if (preset.description) setDescription(preset.description);
    if (preset.deliverables) setDeliverables([...preset.deliverables]);
    if (preset.estimatedTimeline) setEstimatedTimeline(preset.estimatedTimeline);
    if (preset.investment) setInvestment(preset.investment);
    if (preset.paymentTerms) setPaymentTerms(preset.paymentTerms);
    if (preset.validityDays) setValidityDays(preset.validityDays);
    if (preset.notes) setNotes(preset.notes);
  };

  const handleAddDeliverable = () => {
    if (!newDeliverableInput.trim()) return;
    setDeliverables([...deliverables, newDeliverableInput.trim()]);
    setNewDeliverableInput('');
  };

  const handleRemoveDeliverable = (index: number) => {
    setDeliverables(deliverables.filter((_, i) => i !== index));
  };

  const generateProposalText = (forWhatsApp: boolean) => {
    const divider = '----------------------------------------';
    const bold = (txt: string) => (forWhatsApp ? `*${txt}*` : txt);

    return `
${bold(`PROPOSTA COMERCIAL: ${projectTitle.toUpperCase()}`)}
${divider}

${bold('PRESTADOR:')}
${profile.name} - ${profile.role}
CNPJ/CPF: ${profile.cnpjCpf} | E-mail: ${profile.email}
Chave PIX: ${profile.pixKey} (${profile.bankName})

${bold('CLIENTE:')}
${clientName}${clientCompany ? ` (${clientCompany})` : ''}
${clientEmail ? `E-mail: ${clientEmail}` : ''}

${bold('OBJETIVO E ESCOPO:')}
${description}

${bold('ENTREGÁVEIS INCLUSOS:')}
${deliverables.map((d, i) => `${i + 1}. ${d}`).join('\n')}

${bold('CRONOGRAMA ESTIMADO:')}
${estimatedTimeline} a partir do pagamento da entrada e envio dos acessos.

${bold('INVESTIMENTO:')}
${formatBRL(investment)}
Condições: ${paymentTerms}
Validade: ${validityDays} dias corridos.

${notes ? `${bold('OBSERVAÇÕES:')}\n${notes}\n` : ''}${divider}
${forWhatsApp ? 'Para aprovar esta proposta, responda com "APROVADO" neste chat.' : 'Para aprovar, formalize via resposta por este canal.'}
    `.trim();
  };

  const handleCopy = (type: 'whatsapp' | 'text') => {
    navigator.clipboard.writeText(generateProposalText(type === 'whatsapp'));
    setCopiedType(type);
    setTimeout(() => setCopiedType(null), 2500);
  };

  const handleSave = () => {
    const newProposal: Proposal = {
      id: `prop-${Date.now()}`,
      clientName,
      clientCompany,
      clientEmail,
      projectTitle,
      category,
      description,
      deliverables,
      estimatedTimeline,
      investment,
      paymentTerms,
      validityDays,
      notes,
      createdAt: new Date().toISOString().split('T')[0],
      status: 'draft',
    };
    onSaveProposal(newProposal);
    setActiveTab('history');
  };

  return (
    <div className="space-y-6">
      {/* Header & Mode Switch */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-2xl font-bold text-white">Propostas Comerciais</h1>
          <p className="text-xs text-slate-400 mt-1">
            Monte orçamentos claros e prontos para envio por WhatsApp, e-mail ou impressão em PDF.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 bg-slate-900 p-1 rounded-lg border border-slate-800 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setActiveTab('editor')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeTab === 'editor' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Editar
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('preview')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeTab === 'preview' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Visualizar Documento
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer tabular-nums ${
              activeTab === 'history' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Histórico ({proposals.length})
          </button>
        </div>
      </div>

      {/* Presets Selector */}
      {activeTab === 'editor' && (
        <div className="bg-slate-900 rounded-xl border border-slate-800 p-4 space-y-3">
          <div className="text-xs font-semibold text-slate-300">Modelos iniciais</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {PROPOSAL_PRESETS.map((preset, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleApplyPreset(idx)}
                className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                  selectedPresetIndex === idx
                    ? 'bg-indigo-600/15 border-indigo-500 text-white'
                    : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="text-xs font-semibold truncate">{preset.category}</div>
                <div className="text-xs text-slate-400 tabular-nums mt-0.5">
                  {formatBRL(preset.investment || 0)}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Editor */}
      {activeTab === 'editor' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-slate-900 rounded-xl border border-slate-800 p-6 space-y-6">
            <div className="space-y-4">
              <h2 className="text-sm font-semibold text-white border-b border-slate-800 pb-2">
                01. Dados do Cliente e Escopo
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Nome do Cliente</label>
                  <input
                    type="text"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Empresa (opcional)</label>
                  <input
                    type="text"
                    value={clientCompany}
                    onChange={(e) => setClientCompany(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">E-mail do Cliente</label>
                  <input
                    type="email"
                    value={clientEmail}
                    onChange={(e) => setClientEmail(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Categoria</label>
                  <input
                    type="text"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Título da Proposta</label>
                <input
                  type="text"
                  value={projectTitle}
                  onChange={(e) => setProjectTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white font-medium focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Descrição e Objetivo</label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-indigo-500 resize-none leading-relaxed"
                />
              </div>
            </div>

            <div className="space-y-3 pt-2 border-t border-slate-800">
              <h2 className="text-sm font-semibold text-white">
                02. Entregáveis Inclusos ({deliverables.length})
              </h2>

              <div className="divide-y divide-slate-800 border border-slate-800 rounded-lg bg-slate-950">
                {deliverables.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs text-slate-200">
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-slate-500 tabular-nums">{String(idx + 1).padStart(2, '0')}</span>
                      <span>{item}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveDeliverable(idx)}
                      aria-label="Remover entregável"
                      className="text-slate-500 hover:text-red-400 p-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={newDeliverableInput}
                  onChange={(e) => setNewDeliverableInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddDeliverable();
                    }
                  }}
                  placeholder="Adicionar entregável..."
                  className="flex-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-indigo-500"
                />
                <button
                  type="button"
                  onClick={handleAddDeliverable}
                  className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Adicionar</span>
                </button>
              </div>
            </div>

            <div className="space-y-4 pt-2 border-t border-slate-800">
              <h2 className="text-sm font-semibold text-white">
                03. Investimento e Prazos
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Valor Total (R$)</label>
                  <input
                    type="number"
                    value={investment}
                    onChange={(e) => setInvestment(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm font-semibold text-emerald-400 tabular-nums focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Prazo Estimado</label>
                  <input
                    type="text"
                    value={estimatedTimeline}
                    onChange={(e) => setEstimatedTimeline(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Validade (dias)</label>
                  <input
                    type="number"
                    value={validityDays}
                    onChange={(e) => setValidityDays(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white tabular-nums focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Condições de Pagamento</label>
                <input
                  type="text"
                  value={paymentTerms}
                  onChange={(e) => setPaymentTerms(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Observações</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-indigo-500 resize-none"
                />
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="bg-slate-900 rounded-xl border border-slate-800 p-5 space-y-4">
              <h3 className="text-sm font-semibold text-white">Exportar e Salvar</h3>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => handleCopy('whatsapp')}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition-colors whitespace-nowrap cursor-pointer"
                >
                  {copiedType === 'whatsapp' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedType === 'whatsapp' ? 'Copiado para WhatsApp' : 'Copiar para WhatsApp'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleCopy('text')}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-semibold text-xs transition-colors whitespace-nowrap cursor-pointer"
                >
                  {copiedType === 'text' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedType === 'text' ? 'Copiado' : 'Copiar para E-mail'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleSave}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>Salvar no Histórico</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('preview')}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-slate-950 hover:bg-slate-800 text-slate-300 border border-slate-800 text-xs transition-colors whitespace-nowrap cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Visualizar PDF</span>
                </button>
              </div>

              <div className="pt-3 border-t border-slate-800 text-xs space-y-2 text-slate-400">
                <div className="flex justify-between gap-2">
                  <span>Prestador</span>
                  <span className="text-slate-200 font-medium truncate">{profile.name}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span>PIX</span>
                  <span className="text-emerald-400 font-mono truncate">{profile.pixKey}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span>Total</span>
                  <span className="text-white font-semibold tabular-nums">{formatBRL(investment)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Document Preview */}
      {activeTab === 'preview' && (
        <div className="space-y-4">
          <div className="flex justify-end gap-2 print:hidden">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-medium cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Imprimir / PDF</span>
            </button>
            <button
              type="button"
              onClick={() => handleCopy('whatsapp')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
            >
              <Copy className="w-4 h-4" />
              <span>{copiedType === 'whatsapp' ? 'Copiado' : 'Copiar para WhatsApp'}</span>
            </button>
          </div>

          <div className="bg-white text-slate-900 rounded-xl p-8 sm:p-12 max-w-4xl mx-auto space-y-8 border border-slate-200">
            <div className="flex flex-col sm:flex-row justify-between items-start gap-6 border-b border-slate-200 pb-6">
              <div>
                <div className="text-xs font-semibold text-indigo-600">Proposta Comercial</div>
                <h2 className="text-2xl font-bold text-slate-900 mt-1">{projectTitle}</h2>
                <p className="text-xs text-slate-500 mt-1">{category}</p>
              </div>
              <div className="text-left sm:text-right space-y-0.5 text-xs text-slate-600">
                <div className="font-bold text-sm text-slate-900">{profile.name}</div>
                <div>{profile.role}</div>
                <div className="tabular-nums">CNPJ/CPF: {profile.cnpjCpf}</div>
                <div>{profile.email} · {profile.phone}</div>
                <div className="text-indigo-700 font-mono">PIX: {profile.pixKey}</div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-3 border-y border-slate-200 text-xs">
              <div>
                <div className="text-slate-500">Cliente</div>
                <div className="font-semibold text-slate-900 mt-0.5">{clientName}</div>
                {clientCompany && <div className="text-slate-600">{clientCompany}</div>}
              </div>
              <div>
                <div className="text-slate-500">Emissão</div>
                <div className="font-semibold text-slate-900 tabular-nums mt-0.5">
                  {formatDateBR(new Date().toISOString().split('T')[0])}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Validade</div>
                <div className="font-semibold text-slate-900 tabular-nums mt-0.5">{validityDays} dias</div>
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-bold text-slate-700">1. Objetivo e Escopo</h3>
              <p className="text-sm text-slate-700 leading-relaxed">{description}</p>
            </div>

            <div className="space-y-2.5">
              <h3 className="text-xs font-bold text-slate-700">2. Entregáveis Inclusos</h3>
              <ul className="space-y-2">
                {deliverables.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-xs text-slate-700">
                    <CheckCircle2 className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-slate-900 text-white rounded-xl p-6 flex flex-col sm:flex-row justify-between sm:items-center gap-4">
              <div>
                <div className="text-xs text-slate-300">Investimento Total</div>
                <div className="text-2xl font-bold tabular-nums mt-1">{formatBRL(investment)}</div>
                <div className="text-xs text-slate-300 mt-1">{paymentTerms}</div>
              </div>
              <div className="sm:text-right text-xs">
                <div className="text-slate-400">Prazo estimado</div>
                <div className="text-sm font-semibold text-white mt-0.5">{estimatedTimeline}</div>
              </div>
            </div>

            {notes && (
              <div className="text-xs text-slate-600 pt-2 border-t border-slate-200">
                <strong>Observações:</strong> {notes}
              </div>
            )}
          </div>
        </div>
      )}

      {/* History */}
      {activeTab === 'history' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-white tabular-nums">
              Propostas Salvas ({proposals.length})
            </h2>
            <button
              type="button"
              onClick={() => setActiveTab('editor')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Nova Proposta</span>
            </button>
          </div>

          {proposals.length === 0 ? (
            <div className="bg-slate-900 rounded-xl border border-slate-800 p-8 text-center text-sm text-slate-400">
              Nenhuma proposta salva no histórico.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {proposals.map((prop) => (
                <div
                  key={prop.id}
                  className="bg-slate-900 rounded-xl border border-slate-800 p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-xs text-slate-400 truncate">
                          {prop.category} · {prop.clientName}
                          {prop.clientCompany ? ` (${prop.clientCompany})` : ''}
                        </div>
                        <h3 className="text-sm font-semibold text-white mt-1">{prop.projectTitle}</h3>
                      </div>
                      <span className="text-base font-bold text-emerald-400 tabular-nums shrink-0">
                        {formatBRL(prop.investment)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">{prop.description}</p>
                  </div>

                  <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
                    <div className="flex items-center gap-1.5 tabular-nums">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>{formatDateBR(prop.createdAt)}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onConvertToProject(prop)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-600/20 text-indigo-300 hover:bg-indigo-600/30 text-xs font-medium whitespace-nowrap cursor-pointer"
                      >
                        <FolderCheck className="w-3.5 h-3.5" />
                        <span>Criar Projeto</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteProposal(prop.id)}
                        aria-label="Excluir proposta"
                        className="text-slate-500 hover:text-red-400 p-1.5 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

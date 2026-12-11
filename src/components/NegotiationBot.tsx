import React, { useState } from 'react';
import { Copy, Check, Sliders } from 'lucide-react';
import { FreelancerProfile } from '../types';
import { NEGOTIATION_TEMPLATES } from '../data/presets';

interface NegotiationBotProps {
  profile: FreelancerProfile;
}

export const NegotiationBot: React.FC<NegotiationBotProps> = ({ profile }) => {
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(NEGOTIATION_TEMPLATES[0].id);
  const [selectedTone, setSelectedTone] = useState<'diplomatic' | 'assertive' | 'friendly' | 'firm'>('diplomatic');

  const [clientName, setClientName] = useState('Roberto');
  const [projectName, setProjectName] = useState('Landing Page Alpha');
  const [amountValue, setAmountValue] = useState('2.800,00');
  const [dueDate, setDueDate] = useState('10/12/2026');
  const [adjustmentItem, setAdjustmentItem] = useState('integração com gateway de pagamento');
  const [extraAmount, setExtraAmount] = useState('650,00');
  const [extraDays, setExtraDays] = useState('4');
  const [copied, setCopied] = useState(false);

  const activeTemplate =
    NEGOTIATION_TEMPLATES.find((t) => t.id === selectedTemplateId) || NEGOTIATION_TEMPLATES[0];

  const finalMessage = activeTemplate.tones[selectedTone]
    .replace(/{cliente}/g, clientName)
    .replace(/{projeto}/g, projectName)
    .replace(/{valor}/g, `R$ ${amountValue}`)
    .replace(/{pix}/g, profile.pixKey)
    .replace(/{data_vencimento}/g, dueDate)
    .replace(/{ajuste}/g, adjustmentItem)
    .replace(/{valor_extra}/g, extraAmount)
    .replace(/{dias}/g, extraDays)
    .replace(/{data_envio}/g, 'ontem')
    .replace(/{data_limite}/g, 'esta sexta-feira');

  const handleCopy = () => {
    navigator.clipboard.writeText(finalMessage);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const tonesList = [
    { id: 'diplomatic' as const, label: 'Diplomático', desc: 'Polido e construtivo' },
    { id: 'assertive' as const, label: 'Assertivo', desc: 'Direto e profissional' },
    { id: 'friendly' as const, label: 'Amigável', desc: 'Leve para WhatsApp' },
    { id: 'firm' as const, label: 'Firme', desc: 'Para cobranças e limites' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Respostas de Negociação</h1>
        <p className="text-xs text-slate-400 mt-1">
          Modelos prontos para lidar com pedidos de desconto, faturas vencidas, escopo extra e aprovações pendentes.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-slate-900 rounded-xl border border-slate-800 p-5 space-y-3">
            <h2 className="text-xs font-semibold text-slate-300">01. Cenário</h2>
            <div className="space-y-2">
              {NEGOTIATION_TEMPLATES.map((tmpl) => (
                <button
                  key={tmpl.id}
                  type="button"
                  onClick={() => setSelectedTemplateId(tmpl.id)}
                  className={`w-full text-left p-3 rounded-lg border text-xs transition-colors cursor-pointer ${
                    selectedTemplateId === tmpl.id
                      ? 'bg-indigo-600/15 border-indigo-500 text-white font-semibold'
                      : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  {tmpl.title}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-slate-900 rounded-xl border border-slate-800 p-5 space-y-3">
            <h2 className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-indigo-400" />
              <span>02. Dados da Mensagem</span>
            </h2>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="text-slate-400 block mb-1">Cliente</label>
                <input
                  type="text"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-white"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Projeto</label>
                <input
                  type="text"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-white"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Valor (R$)</label>
                <input
                  type="text"
                  value={amountValue}
                  onChange={(e) => setAmountValue(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-emerald-400 font-semibold tabular-nums"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Vencimento</label>
                <input
                  type="text"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-white tabular-nums"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Item extra</label>
                <input
                  type="text"
                  value={adjustmentItem}
                  onChange={(e) => setAdjustmentItem(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-slate-400 block mb-1">Aditivo (R$)</label>
                  <input
                    type="text"
                    value={extraAmount}
                    onChange={(e) => setExtraAmount(e.target.value)}
                    className="w-full px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-white tabular-nums"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Dias</label>
                  <input
                    type="text"
                    value={extraDays}
                    onChange={(e) => setExtraDays(e.target.value)}
                    className="w-full px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-white tabular-nums"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-4">
          <div className="bg-slate-900 rounded-xl border border-slate-800 p-5 space-y-4">
            <h2 className="text-xs font-semibold text-slate-300">03. Tom da Resposta</h2>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {tonesList.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedTone(t.id)}
                  className={`p-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                    selectedTone === t.id
                      ? 'bg-indigo-600 border-indigo-500 text-white'
                      : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="font-semibold text-xs">{t.label}</div>
                  <div className="text-[11px] opacity-80 truncate">{t.desc}</div>
                </button>
              ))}
            </div>

            <div className="pt-3 border-t border-slate-800 text-xs text-slate-300 leading-relaxed">
              <strong className="text-white">Orientação:</strong> {activeTemplate.tip}
            </div>
          </div>

          <div className="bg-slate-900 rounded-xl border border-slate-800 p-6 space-y-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span className="font-semibold text-slate-200">Texto pronto para envio</span>
              <span>Chave PIX: <span className="font-mono text-emerald-400">{profile.pixKey}</span></span>
            </div>

            <textarea
              readOnly
              rows={8}
              value={finalMessage}
              className="w-full p-4 rounded-lg bg-slate-950 border border-slate-800 text-sm text-slate-100 leading-relaxed focus:outline-none resize-none"
            />

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition-colors cursor-pointer"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? 'Mensagem Copiada' : 'Copiar Mensagem'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

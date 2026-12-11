import React, { useState } from 'react';
import { Printer, Copy, Check, FileText } from 'lucide-react';
import { FreelancerProfile } from '../types';
import { formatBRL, formatDateBR } from '../utils/storage';

interface ContractGeneratorProps {
  profile: FreelancerProfile;
}

export const ContractGenerator: React.FC<ContractGeneratorProps> = ({ profile }) => {
  const [clientName, setClientName] = useState('Studio Fitness Alpha Ltda');
  const [clientDoc, setClientDoc] = useState('23.456.789/0001-01');
  const [clientAddress, setClientAddress] = useState('Av. Paulista, 1000 - São Paulo, SP');
  const [projectName, setProjectName] = useState('Desenvolvimento de Landing Page e Automação');
  const [scopeDetails, setScopeDetails] = useState(
    'Desenvolvimento de landing page responsiva em React/Tailwind, integração com webhook do CRM e WhatsApp, e configuração de tags de mensuração.'
  );
  const [totalValue, setTotalValue] = useState<number>(2800);
  const [installmentsText, setInstallmentsText] = useState('50% no início do projeto e 50% na aprovação final');
  const [deliveryDays, setDeliveryDays] = useState('15 dias úteis');
  const [revisionRounds, setRevisionRounds] = useState(2);
  const [copied, setCopied] = useState(false);

  const generateContractText = (): string => {
    return `
CONTRATO DE PRESTAÇÃO DE SERVIÇOS TÉCNICOS PROFISSIONAIS

CONTRATADA:
${profile.name}, com CPF/CNPJ nº ${profile.cnpjCpf}, e-mail: ${profile.email}.

CONTRATANTE:
${clientName}, inscrito(a) sob o CNPJ/CPF nº ${clientDoc}, com sede/domicílio em ${clientAddress}.

CLÁUSULA 1ª - DO OBJETO E ESCOPO
O presente instrumento tem por objeto a prestação de serviços de ${projectName}, compreendendo especificamente:
${scopeDetails}

Parágrafo Único: Quaisquer funcionalidades ou alterações não previstas nesta cláusula serão consideradas alteração de escopo, devendo ser orçadas mediante aditivo complementar.

CLÁUSULA 2ª - DOS PRAZOS E REVISÕES
O prazo estimado para entrega é de ${deliveryDays}, contados a partir da confirmação do pagamento da entrada e envio dos acessos necessários pela CONTRATANTE.
A CONTRATANTE terá direito a até ${revisionRounds} rodadas de ajustes dentro do escopo contratado. Revisões adicionais serão cobradas com base na hora técnica de R$ ${profile.baseHourlyRate},00.

CLÁUSULA 3ª - DO PREÇO E FORMA DE PAGAMENTO
Pela prestação dos serviços, a CONTRATANTE pagará à CONTRATADA o valor total de ${formatBRL(totalValue)}, na seguinte condição:
${installmentsText}
Chave PIX para pagamento: ${profile.pixKey} (${profile.bankName}).

CLÁUSULA 4ª - DOS DIREITOS AUTORAIS E PROPRIEDADE
A titularidade dos arquivos-fonte e credenciais definitivas será transferida à CONTRATANTE exclusivamente após a quitação integral de todos os valores contratados.

CLÁUSULA 5ª - DA RESCISÃO
Em caso de rescisão imotivada por parte da CONTRATANTE, os valores referentes às etapas já desenvolvidas não serão restituídos, aplicando-se multa compensatória de 30% sobre o saldo restante.

Data: ${formatDateBR(new Date().toISOString().split('T')[0])}

__________________________________________
${profile.name} (CONTRATADA)

__________________________________________
${clientName} (CONTRATANTE)
    `.trim();
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(generateContractText());
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-2xl font-bold text-white">Contratos e Termos</h1>
          <p className="text-xs text-slate-400 mt-1">
            Termo de prestação de serviços com cláusulas de limite de revisões, proteção de escopo e entrega condicionada à quitação.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'Copiado' : 'Copiar Texto'}</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Imprimir / PDF</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-slate-900 rounded-xl border border-slate-800 p-5 space-y-3 text-xs print:hidden">
          <h2 className="text-sm font-semibold text-white pb-2 border-b border-slate-800 flex items-center gap-2">
            <FileText className="w-4 h-4 text-indigo-400" />
            <span>Dados da Contratação</span>
          </h2>

          <div>
            <label className="text-slate-400 block mb-1">Nome / Razão Social do Cliente</label>
            <input
              type="text"
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white"
            />
          </div>

          <div>
            <label className="text-slate-400 block mb-1">CNPJ ou CPF do Cliente</label>
            <input
              type="text"
              value={clientDoc}
              onChange={(e) => setClientDoc(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white tabular-nums"
            />
          </div>

          <div>
            <label className="text-slate-400 block mb-1">Endereço do Cliente</label>
            <input
              type="text"
              value={clientAddress}
              onChange={(e) => setClientAddress(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white"
            />
          </div>

          <div>
            <label className="text-slate-400 block mb-1">Nome do Projeto</label>
            <input
              type="text"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white font-medium"
            />
          </div>

          <div>
            <label className="text-slate-400 block mb-1">Resumo do Escopo Contratado</label>
            <textarea
              rows={3}
              value={scopeDetails}
              onChange={(e) => setScopeDetails(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white resize-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-slate-400 block mb-1">Valor Total (R$)</label>
              <input
                type="number"
                value={totalValue}
                onChange={(e) => setTotalValue(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-emerald-400 font-semibold tabular-nums"
              />
            </div>
            <div>
              <label className="text-slate-400 block mb-1">Prazo de Entrega</label>
              <input
                type="text"
                value={deliveryDays}
                onChange={(e) => setDeliveryDays(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white"
              />
            </div>
          </div>

          <div>
            <label className="text-slate-400 block mb-1">Condição de Pagamento</label>
            <input
              type="text"
              value={installmentsText}
              onChange={(e) => setInstallmentsText(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white"
            />
          </div>

          <div>
            <label className="text-slate-400 block mb-1">Rodadas de Revisão Inclusas</label>
            <input
              type="number"
              value={revisionRounds}
              onChange={(e) => setRevisionRounds(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white tabular-nums"
            />
          </div>
        </div>

        <div className="lg:col-span-7 bg-white text-slate-900 rounded-xl p-6 sm:p-8 border border-slate-200 text-xs space-y-4">
          <div className="text-center pb-4 border-b border-slate-200">
            <h2 className="text-base font-bold uppercase text-slate-900 tracking-wide">
              Contrato de Prestação de Serviços Técnicos
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Instrumento particular de prestação de serviços profissionais
            </p>
          </div>

          <div className="space-y-3 leading-relaxed text-slate-700">
            <p>
              <strong>CONTRATADA:</strong> {profile.name}, CPF/CNPJ nº {profile.cnpjCpf}, e-mail: {profile.email}.
            </p>
            <p>
              <strong>CONTRATANTE:</strong> {clientName}, CNPJ/CPF nº {clientDoc}, com sede/domicílio em {clientAddress}.
            </p>

            <h3 className="font-bold text-slate-900 pt-2">Cláusula 1ª — Objeto e Escopo</h3>
            <p>
              Prestação dos serviços referentes ao projeto <strong>{projectName}</strong>: {scopeDetails}
            </p>
            <p className="text-slate-600">
              Demandas adicionais não especificadas serão orçadas separadamente mediante aditivo.
            </p>

            <h3 className="font-bold text-slate-900 pt-2">Cláusula 2ª — Prazos e Revisões</h3>
            <p>
              Prazo estimado de <strong>{deliveryDays}</strong>, com até <strong>{revisionRounds} rodadas</strong> de revisões inclusas.
            </p>

            <h3 className="font-bold text-slate-900 pt-2">Cláusula 3ª — Preço e Pagamento</h3>
            <p>
              Valor total de <strong className="tabular-nums">{formatBRL(totalValue)}</strong> ({installmentsText}). Chave PIX:{' '}
              <strong className="font-mono">{profile.pixKey}</strong> ({profile.bankName}).
            </p>

            <h3 className="font-bold text-slate-900 pt-2">Cláusula 4ª — Entrega Definitiva</h3>
            <p>
              A transferência dos arquivos finais, repositórios e acessos ocorre exclusivamente após a quitação integral do valor contratado.
            </p>

            <div className="pt-8 grid grid-cols-2 gap-8 text-center text-xs border-t border-slate-200 mt-8">
              <div>
                <div className="border-b border-slate-400 pb-1 mb-1 font-semibold">{profile.name}</div>
                <div className="text-slate-500">CONTRATADA</div>
              </div>
              <div>
                <div className="border-b border-slate-400 pb-1 mb-1 font-semibold">{clientName}</div>
                <div className="text-slate-500">CONTRATANTE</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

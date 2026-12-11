import React, { useState, useEffect } from 'react';
import { Filter, Plus, X, Save, Check, Calculator, User } from 'lucide-react';
import { PricingFactors, RadarConfig } from '../types';
import { formatBRL } from '../utils/storage';

interface FiltersProfileViewProps {
  radarConfig: RadarConfig;
  pricing: PricingFactors;
  onSaveRadarFilters: (updates: Pick<RadarConfig, 'palavrasChave' | 'palavrasExcluidas' | 'perfilBase'>) => Promise<void>;
  onSavePricing: (pricing: PricingFactors) => void;
}

export const FiltersProfileView: React.FC<FiltersProfileViewProps> = ({
  radarConfig,
  pricing,
  onSaveRadarFilters,
  onSavePricing,
}) => {
  const [palavrasChave, setPalavrasChave] = useState<string[]>(radarConfig.palavrasChave);
  const [palavrasExcluidas, setPalavrasExcluidas] = useState<string[]>(radarConfig.palavrasExcluidas);
  const [perfilBase, setPerfilBase] = useState<string>(radarConfig.perfilBase);

  const [newKeyword, setNewKeyword] = useState('');
  const [newExcluded, setNewExcluded] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedOk, setSavedOk] = useState(false);

  // Portfolio / Hourly Rate Pricing Factors
  const [monthlyFixedCosts, setMonthlyFixedCosts] = useState(pricing.monthlyFixedCosts);
  const [desiredNetIncome, setDesiredNetIncome] = useState(pricing.desiredNetIncome);
  const [workDaysPerMonth, setWorkDaysPerMonth] = useState(pricing.workDaysPerMonth);
  const [productiveHoursPerDay, setProductiveHoursPerDay] = useState(pricing.productiveHoursPerDay);
  const [taxRatePercent, setTaxRatePercent] = useState(pricing.taxRatePercent);
  const [profitMarginPercent, setProfitMarginPercent] = useState(pricing.profitMarginPercent);

  useEffect(() => {
    setPalavrasChave(radarConfig.palavrasChave);
    setPalavrasExcluidas(radarConfig.palavrasExcluidas);
    setPerfilBase(radarConfig.perfilBase);
  }, [radarConfig.palavrasChave, radarConfig.palavrasExcluidas, radarConfig.perfilBase]);

  const totalHoursMonth = workDaysPerMonth * productiveHoursPerDay;
  const loadMultiplier = 1 + (taxRatePercent + profitMarginPercent + pricing.vacationReservePercent + pricing.emergencyReservePercent) / 100;
  const idealHourlyRate =
    totalHoursMonth > 0
      ? Math.round(((monthlyFixedCosts + desiredNetIncome) * loadMultiplier) / totalHoursMonth)
      : 120;

  const handleAddKeyword = () => {
    const trimmed = newKeyword.trim();
    if (!trimmed || palavrasChave.includes(trimmed)) return;
    setPalavrasChave([...palavrasChave, trimmed]);
    setNewKeyword('');
  };

  const handleAddExcluded = () => {
    const trimmed = newExcluded.trim();
    if (!trimmed || palavrasExcluidas.includes(trimmed)) return;
    setPalavrasExcluidas([...palavrasExcluidas, trimmed]);
    setNewExcluded('');
  };

  const handleSaveAll = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveRadarFilters({
        palavrasChave,
        palavrasExcluidas,
        perfilBase,
      });
      onSavePricing({
        ...pricing,
        monthlyFixedCosts,
        desiredNetIncome,
        workDaysPerMonth,
        productiveHoursPerDay,
        taxRatePercent,
        profitMarginPercent,
      });
      setSavedOk(true);
      setTimeout(() => setSavedOk(false), 2500);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSaveAll} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Filtros & Perfil</h1>
          <p className="text-xs text-slate-400 mt-1">
            Configure palavras-chave monitoradas pelo script Python no documento <code className="text-indigo-300">config_bot/radar</code> e calibre seu valor/hora de portfólio.
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
        >
          {savedOk ? <Check className="w-4 h-4 text-emerald-300" /> : <Save className="w-4 h-4" />}
          <span>{saving ? 'Salvando...' : savedOk ? 'Salvo no Firestore!' : 'Salvar Filtros e Perfil'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Keywords & Excluded Words */}
        <div className="bg-[#131a29] border border-slate-800/90 rounded-xl p-5 space-y-5">
          <h2 className="text-sm font-semibold text-white flex items-center gap-2 pb-2 border-b border-slate-800/80">
            <Filter className="w-4 h-4 text-indigo-400" />
            <span>Palavras-Chave do Radar</span>
          </h2>

          {/* Included keywords */}
          <div className="space-y-2.5">
            <label className="block text-xs font-medium text-slate-300">
              Palavras-chave incluídas ({palavrasChave.length})
            </label>
            <div className="flex flex-wrap gap-2">
              {palavrasChave.map((kw) => (
                <span
                  key={kw}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-indigo-500/20 text-indigo-200 border border-indigo-500/30"
                >
                  <span>{kw}</span>
                  <button
                    type="button"
                    onClick={() => setPalavrasChave(palavrasChave.filter((k) => k !== kw))}
                    className="hover:text-white cursor-pointer"
                    aria-label={`Remover ${kw}`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
              {palavrasChave.length === 0 && (
                <span className="text-xs text-slate-500">Nenhuma palavra-chave cadastrada.</span>
              )}
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={newKeyword}
                onChange={(e) => setNewKeyword(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddKeyword();
                  }
                }}
                placeholder="Ex: React, Python, Automação"
                className="flex-1 px-3 py-2 rounded-lg bg-[#0b101b] border border-slate-800 text-xs text-white focus:outline-none focus:border-indigo-500"
              />
              <button
                type="button"
                onClick={handleAddKeyword}
                className="px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Adicionar</span>
              </button>
            </div>
          </div>

          {/* Excluded keywords */}
          <div className="space-y-2.5 pt-2 border-t border-slate-800/80">
            <label className="block text-xs font-medium text-slate-300">
              Palavras excluídas / negativas ({palavrasExcluidas.length})
            </label>
            <div className="flex flex-wrap gap-2">
              {palavrasExcluidas.map((kw) => (
                <span
                  key={kw}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-red-500/15 text-red-300 border border-red-500/30"
                >
                  <span>{kw}</span>
                  <button
                    type="button"
                    onClick={() => setPalavrasExcluidas(palavrasExcluidas.filter((k) => k !== kw))}
                    className="hover:text-white cursor-pointer"
                    aria-label={`Remover ${kw}`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={newExcluded}
                onChange={(e) => setNewExcluded(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddExcluded();
                  }
                }}
                placeholder="Ex: WordPress, Estágio, Presencial"
                className="flex-1 px-3 py-2 rounded-lg bg-[#0b101b] border border-slate-800 text-xs text-white focus:outline-none focus:border-indigo-500"
              />
              <button
                type="button"
                onClick={handleAddExcluded}
                className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Excluir</span>
              </button>
            </div>
          </div>

          {/* Perfil Base */}
          <div className="space-y-2 pt-2 border-t border-slate-800/80">
            <label className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
              <User className="w-3.5 h-3.5 text-indigo-400" />
              <span>Perfil Base (usado para gerar propostas e prompts)</span>
            </label>
            <textarea
              rows={4}
              value={perfilBase}
              onChange={(e) => setPerfilBase(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg bg-[#0b101b] border border-slate-800 text-xs text-slate-200 leading-relaxed focus:outline-none focus:border-indigo-500 resize-none"
              placeholder="Descreva sua stack, diferenciais, prazo padrão e posicionamento..."
            />
          </div>
        </div>

        {/* Portfolio Pricing Calibration */}
        <div className="bg-[#131a29] border border-slate-800/90 rounded-xl p-5 space-y-5">
          <h2 className="text-sm font-semibold text-white flex items-center gap-2 pb-2 border-b border-slate-800/80">
            <Calculator className="w-4 h-4 text-emerald-400" />
            <span>Cálculo de Preço de Portfólio</span>
          </h2>

          <div className="bg-[#0b101b] border border-indigo-500/30 rounded-xl p-4 flex items-center justify-between gap-4">
            <div>
              <div className="text-xs text-slate-400">Valor/Hora Recomendado</div>
              <div className="text-2xl font-bold text-white tabular-nums mt-0.5">
                {formatBRL(idealHourlyRate)} <span className="text-xs font-normal text-slate-400">/h</span>
              </div>
            </div>
            <div className="text-right text-xs text-slate-400 tabular-nums">
              <div>{totalHoursMonth.toFixed(0)}h úteis / mês</div>
              <div>Sprint 15h: {formatBRL(idealHourlyRate * 15)}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="text-slate-400 block mb-1">Renda Líquida Desejada (R$)</label>
              <input
                type="number"
                value={desiredNetIncome}
                onChange={(e) => setDesiredNetIncome(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg bg-[#0b101b] border border-slate-800 text-white font-semibold tabular-nums"
              />
            </div>

            <div>
              <label className="text-slate-400 block mb-1">Custos Fixos Mensais (R$)</label>
              <input
                type="number"
                value={monthlyFixedCosts}
                onChange={(e) => setMonthlyFixedCosts(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg bg-[#0b101b] border border-slate-800 text-white font-semibold tabular-nums"
              />
            </div>

            <div>
              <label className="text-slate-400 block mb-1">Dias Úteis / Mês</label>
              <input
                type="number"
                value={workDaysPerMonth}
                onChange={(e) => setWorkDaysPerMonth(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg bg-[#0b101b] border border-slate-800 text-white tabular-nums"
              />
            </div>

            <div>
              <label className="text-slate-400 block mb-1">Horas Faturáveis / Dia</label>
              <input
                type="number"
                step="0.5"
                value={productiveHoursPerDay}
                onChange={(e) => setProductiveHoursPerDay(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg bg-[#0b101b] border border-slate-800 text-white tabular-nums"
              />
            </div>

            <div>
              <label className="text-slate-400 block mb-1">Impostos (%)</label>
              <input
                type="number"
                value={taxRatePercent}
                onChange={(e) => setTaxRatePercent(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg bg-[#0b101b] border border-slate-800 text-white tabular-nums"
              />
            </div>

            <div>
              <label className="text-slate-400 block mb-1">Margem de Lucro (%)</label>
              <input
                type="number"
                value={profitMarginPercent}
                onChange={(e) => setProfitMarginPercent(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg bg-[#0b101b] border border-slate-800 text-white tabular-nums"
              />
            </div>
          </div>
        </div>
      </div>
    </form>
  );
};

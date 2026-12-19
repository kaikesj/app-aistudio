import React, { useState, useEffect } from 'react';
import { Filter, Plus, X, Save, Check, Calculator, User } from 'lucide-react';
import { PricingFactors, RadarConfig } from '../types';
import { formatBRL, DEFAULT_KEYWORDS } from '../utils/storage';

interface FiltersProfileViewProps {
  radarConfig: RadarConfig;
  pricing: PricingFactors;
  onSaveRadarFilters: (updates: {
    palavrasChave: string[];
    palavrasExcluidas: string[];
    perfilBase: string;
    pricing: PricingFactors;
  }) => Promise<void>;
}

export const FiltersProfileView: React.FC<FiltersProfileViewProps> = ({
  radarConfig,
  pricing,
  onSaveRadarFilters,
}) => {
  const [palavrasChave, setPalavrasChave] = useState<string[]>(radarConfig.palavrasChave || []);
  const [palavrasExcluidas, setPalavrasExcluidas] = useState<string[]>(radarConfig.palavrasExcluidas || []);
  const [perfilBase, setPerfilBase] = useState<string>(radarConfig.perfilBase || '');

  const [newKeyword, setNewKeyword] = useState('');
  const [newExcluded, setNewExcluded] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedOk, setSavedOk] = useState(false);

  // Portfolio / Hourly Rate Pricing Factors
  const [monthlyFixedCosts, setMonthlyFixedCosts] = useState(pricing.monthlyFixedCosts || 0);
  const [desiredNetIncome, setDesiredNetIncome] = useState(pricing.desiredNetIncome || 0);
  const [workDaysPerMonth, setWorkDaysPerMonth] = useState(pricing.workDaysPerMonth || 21);
  const [productiveHoursPerDay, setProductiveHoursPerDay] = useState(pricing.productiveHoursPerDay || 6);
  const [taxRatePercent, setTaxRatePercent] = useState(pricing.taxRatePercent || 6);
  const [profitMarginPercent, setProfitMarginPercent] = useState(pricing.profitMarginPercent || 20);

  useEffect(() => {
    setPalavrasChave(radarConfig.palavrasChave || []);
    setPalavrasExcluidas(radarConfig.palavrasExcluidas || []);
    setPerfilBase(radarConfig.perfilBase || '');
  }, [radarConfig.palavrasChave, radarConfig.palavrasExcluidas, radarConfig.perfilBase]);

  useEffect(() => {
    setMonthlyFixedCosts(pricing.monthlyFixedCosts || 0);
    setDesiredNetIncome(pricing.desiredNetIncome || 0);
    setWorkDaysPerMonth(pricing.workDaysPerMonth || 21);
    setProductiveHoursPerDay(pricing.productiveHoursPerDay || 6);
    setTaxRatePercent(pricing.taxRatePercent || 6);
    setProfitMarginPercent(pricing.profitMarginPercent || 20);
  }, [pricing]);

  const totalHoursMonth = workDaysPerMonth * productiveHoursPerDay;
  const loadMultiplier =
    1 + (taxRatePercent + profitMarginPercent + (pricing.vacationReservePercent || 8.33) + (pricing.emergencyReservePercent || 10)) / 100;
  const idealHourlyRate =
    totalHoursMonth > 0
      ? Math.round(((monthlyFixedCosts + desiredNetIncome) * loadMultiplier) / totalHoursMonth)
      : 0;

  const mergeUniqueTags = (current: string[], rawInput: string): string[] => {
    const existingLower = new Set(current.map((item) => item.trim().toLowerCase()));
    const next = [...current];

    rawInput
      .split(/[,;]+/)
      .map((item) => item.trim())
      .filter(Boolean)
      .forEach((item) => {
        const lower = item.toLowerCase();
        if (!existingLower.has(lower)) {
          existingLower.add(lower);
          next.push(item);
        }
      });

    return next;
  };

  const handleAddKeyword = () => {
    const next = mergeUniqueTags(palavrasChave, newKeyword);
    if (next.length !== palavrasChave.length) {
      setPalavrasChave(next);
    }
    setNewKeyword('');
  };

  const handleAddExcluded = () => {
    const next = mergeUniqueTags(palavrasExcluidas, newExcluded);
    if (next.length !== palavrasExcluidas.length) {
      setPalavrasExcluidas(next);
    }
    setNewExcluded('');
  };

  const handleSaveAll = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updatedPricing: PricingFactors = {
        monthlyFixedCosts: Number(monthlyFixedCosts) || 0,
        desiredNetIncome: Number(desiredNetIncome) || 0,
        workDaysPerMonth: Number(workDaysPerMonth) || 21,
        productiveHoursPerDay: Number(productiveHoursPerDay) || 6,
        taxRatePercent: Number(taxRatePercent) || 0,
        profitMarginPercent: Number(profitMarginPercent) || 0,
        vacationReservePercent: pricing.vacationReservePercent || 8.33,
        emergencyReservePercent: pricing.emergencyReservePercent || 10,
      };

      await onSaveRadarFilters({
        palavrasChave,
        palavrasExcluidas,
        perfilBase,
        pricing: updatedPricing,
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
          <h1 className="text-2xl font-bold text-white">Preferências</h1>
          <p className="text-xs text-slate-400 mt-1">
            Configure suas áreas de interesse, palavras-chave e cálculo de valor/hora.
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
        >
          {savedOk ? <Check className="w-4 h-4 text-emerald-300" /> : <Save className="w-4 h-4" />}
          <span>{saving ? 'Salvando...' : savedOk ? 'Preferências Salvas!' : 'Salvar Preferências'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Keywords & Excluded Words */}
        <div className="bg-[#131a29] border border-slate-800/90 rounded-xl p-5 space-y-5">
          <h2 className="text-sm font-semibold text-white flex items-center gap-2 pb-2 border-b border-slate-800/80">
            <Filter className="w-4 h-4 text-indigo-400" />
            <span>Palavras de Interesse</span>
          </h2>

          {/* Included keywords */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-medium text-slate-300">
                Palavras-chave desejadas ({palavrasChave.length})
              </label>
              {palavrasChave.length === 0 && (
                <button
                  type="button"
                  onClick={() => setPalavrasChave(DEFAULT_KEYWORDS)}
                  className="text-xs text-indigo-400 hover:text-indigo-300 cursor-pointer"
                >
                  Restaurar sugeridas
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-2 min-h-[32px] items-center">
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
                <span className="text-xs text-slate-500">Nenhuma palavra-chave configurada ainda.</span>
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
                placeholder="Ex: React, TypeScript, Landing Page"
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
              Palavras a evitar ({palavrasExcluidas.length})
            </label>
            <div className="flex flex-wrap gap-2 min-h-[32px] items-center">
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
              {palavrasExcluidas.length === 0 && (
                <span className="text-xs text-slate-500">Nenhuma palavra a evitar configurada.</span>
              )}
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
                placeholder="Ex: Estágio, Presencial, Suporte"
                className="flex-1 px-3 py-2 rounded-lg bg-[#0b101b] border border-slate-800 text-xs text-white focus:outline-none focus:border-indigo-500"
              />
              <button
                type="button"
                onClick={handleAddExcluded}
                className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Adicionar</span>
              </button>
            </div>
          </div>

          {/* Perfil Base / Apresentação Profissional */}
          <div className="space-y-2 pt-2 border-t border-slate-800/80">
            <label className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
              <User className="w-3.5 h-3.5 text-indigo-400" />
              <span>Apresentação Profissional (usada para propostas e contato)</span>
            </label>
            <textarea
              rows={4}
              value={perfilBase}
              onChange={(e) => setPerfilBase(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg bg-[#0b101b] border border-slate-800 text-xs text-slate-200 leading-relaxed focus:outline-none focus:border-indigo-500 resize-none"
              placeholder="Descreva suas principais tecnologias, áreas de experiência, diferenciais e serviços oferecidos..."
            />
          </div>
        </div>

        {/* Pricing Calibration */}
        <div className="bg-[#131a29] border border-slate-800/90 rounded-xl p-5 space-y-5">
          <h2 className="text-sm font-semibold text-white flex items-center gap-2 pb-2 border-b border-slate-800/80">
            <Calculator className="w-4 h-4 text-emerald-400" />
            <span>Cálculo de Preço e Valor/Hora</span>
          </h2>

          <div className="bg-[#0b101b] border border-indigo-500/30 rounded-xl p-4 flex items-center justify-between gap-4">
            <div>
              <div className="text-xs text-slate-400">Valor/Hora Calculado</div>
              <div className="text-2xl font-bold text-white tabular-nums mt-0.5">
                {formatBRL(idealHourlyRate)} <span className="text-xs font-normal text-slate-400">/h</span>
              </div>
            </div>
            <div className="text-right text-xs text-slate-400 tabular-nums">
              <div>{totalHoursMonth.toFixed(0)}h produtivas / mês</div>
              <div>Projeto de 15h: {formatBRL(idealHourlyRate * 15)}</div>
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
              <label className="text-slate-400 block mb-1">Horas Trabalhadas / Dia</label>
              <input
                type="number"
                step="0.5"
                value={productiveHoursPerDay}
                onChange={(e) => setProductiveHoursPerDay(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg bg-[#0b101b] border border-slate-800 text-white tabular-nums"
              />
            </div>

            <div>
              <label className="text-slate-400 block mb-1">Impostos Estimados (%)</label>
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

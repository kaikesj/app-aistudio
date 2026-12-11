import React, { useState } from 'react';
import { Calculator, TrendingUp, ShieldAlert, Clock, ArrowRight, Check } from 'lucide-react';
import { FreelancerProfile, PricingFactors } from '../types';
import { formatBRL } from '../utils/storage';

interface PricingCalculatorProps {
  profile: FreelancerProfile;
  pricing: PricingFactors;
  onSavePricing: (pricing: PricingFactors) => void;
  onUsePriceInProposal?: () => void;
}

export const PricingCalculator: React.FC<PricingCalculatorProps> = ({
  profile,
  pricing,
  onSavePricing,
  onUsePriceInProposal,
}) => {
  const [monthlyFixedCosts, setMonthlyFixedCosts] = useState<number>(pricing.monthlyFixedCosts);
  const [desiredNetIncome, setDesiredNetIncome] = useState<number>(pricing.desiredNetIncome);
  const [workDaysPerMonth, setWorkDaysPerMonth] = useState<number>(pricing.workDaysPerMonth);
  const [productiveHoursPerDay, setProductiveHoursPerDay] = useState<number>(pricing.productiveHoursPerDay);
  const [taxRatePercent, setTaxRatePercent] = useState<number>(pricing.taxRatePercent);
  const [profitMarginPercent, setProfitMarginPercent] = useState<number>(pricing.profitMarginPercent);
  const [vacationReservePercent, setVacationReservePercent] = useState<number>(pricing.vacationReservePercent);
  const [emergencyReservePercent, setEmergencyReservePercent] = useState<number>(pricing.emergencyReservePercent);
  const [savedNotice, setSavedNotice] = useState(false);

  const [estimatedHours, setEstimatedHours] = useState<number>(30);
  const [complexity, setComplexity] = useState<number>(1.2);
  const [urgency, setUrgency] = useState<number>(1.0);
  const [extraCosts, setExtraCosts] = useState<number>(200);

  const totalBillableHoursMonth = workDaysPerMonth * productiveHoursPerDay;
  const baseMonthlyNeeds = monthlyFixedCosts + desiredNetIncome;
  const totalLoadMultiplier =
    1 + (taxRatePercent + profitMarginPercent + vacationReservePercent + emergencyReservePercent) / 100;
  const totalGrossMonthlyTarget = baseMonthlyNeeds * totalLoadMultiplier;

  const calculatedMinHourlyRate =
    totalBillableHoursMonth > 0 ? Math.round(baseMonthlyNeeds / totalBillableHoursMonth) : 50;

  const calculatedIdealHourlyRate =
    totalBillableHoursMonth > 0
      ? Math.round(totalGrossMonthlyTarget / totalBillableHoursMonth)
      : profile.baseHourlyRate;

  const projectFinalPrice = Math.round(estimatedHours * calculatedIdealHourlyRate * complexity * urgency + extraCosts);

  const handleSave = () => {
    onSavePricing({
      monthlyFixedCosts,
      desiredNetIncome,
      workDaysPerMonth,
      productiveHoursPerDay,
      taxRatePercent,
      profitMarginPercent,
      vacationReservePercent,
      emergencyReservePercent,
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Calculadora de Precificação</h1>
        <p className="text-xs text-slate-400 mt-1">
          Calcule o valor/hora mínimo e ideal considerando custos fixos, impostos, reservas e margem de lucro.
        </p>
      </div>

      {/* Results Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-slate-900 border border-indigo-500/40 rounded-xl p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-indigo-300 font-medium">
            <span>Valor/Hora Ideal</span>
            <TrendingUp className="w-4 h-4" />
          </div>
          <div className="text-3xl font-bold text-white tabular-nums">
            {formatBRL(calculatedIdealHourlyRate)}
            <span className="text-xs font-normal text-slate-400"> /h</span>
          </div>
          <p className="text-xs text-slate-400 tabular-nums">
            Cobre pró-labore de {formatBRL(desiredNetIncome)} + reservas e impostos.
          </p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-400 font-medium">
            <span>Valor/Hora Mínimo (Piso)</span>
            <ShieldAlert className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-3xl font-bold text-amber-400 tabular-nums">
            {formatBRL(calculatedMinHourlyRate)}
            <span className="text-xs font-normal text-slate-400"> /h</span>
          </div>
          <p className="text-xs text-slate-400">
            Cobre apenas custos fixos e salário líquido, sem margem ou reservas.
          </p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-400 font-medium">
            <span>Horas Vendáveis / Mês</span>
            <Clock className="w-4 h-4 text-sky-400" />
          </div>
          <div className="text-3xl font-bold text-sky-400 tabular-nums">
            {totalBillableHoursMonth.toFixed(0)}h
          </div>
          <p className="text-xs text-slate-400 tabular-nums">
            {workDaysPerMonth} dias úteis × {productiveHoursPerDay}h faturáveis por dia.
          </p>
        </div>
      </div>

      {/* Inputs + Simulator */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-slate-900 rounded-xl border border-slate-800 p-6 space-y-4">
          <h2 className="text-sm font-semibold text-white flex items-center gap-2 pb-2 border-b border-slate-800">
            <Calculator className="w-4 h-4 text-indigo-400" />
            <span>01. Custos Fixos e Metas Mensais</span>
          </h2>

          <div className="space-y-4 text-xs">
            <div>
              <label className="block font-medium text-slate-300 mb-1">Salário Líquido Desejado (R$)</label>
              <input
                type="number"
                value={desiredNetIncome}
                onChange={(e) => setDesiredNetIncome(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm font-semibold text-white tabular-nums"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-300 mb-1">Custos Fixos Mensais (R$)</label>
              <input
                type="number"
                value={monthlyFixedCosts}
                onChange={(e) => setMonthlyFixedCosts(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm font-semibold text-white tabular-nums"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block font-medium text-slate-300 mb-1">Dias Úteis / Mês</label>
                <input
                  type="number"
                  value={workDaysPerMonth}
                  onChange={(e) => setWorkDaysPerMonth(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white tabular-nums"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-300 mb-1">Horas Cobráveis / Dia</label>
                <input
                  type="number"
                  step="0.5"
                  value={productiveHoursPerDay}
                  onChange={(e) => setProductiveHoursPerDay(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block font-medium text-slate-300 mb-1">Impostos / NF (%)</label>
                <input
                  type="number"
                  value={taxRatePercent}
                  onChange={(e) => setTaxRatePercent(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white tabular-nums"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-300 mb-1">Margem de Lucro (%)</label>
                <input
                  type="number"
                  value={profitMarginPercent}
                  onChange={(e) => setProfitMarginPercent(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block font-medium text-slate-300 mb-1">Férias / 13º (%)</label>
                <input
                  type="number"
                  step="0.1"
                  value={vacationReservePercent}
                  onChange={(e) => setVacationReservePercent(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white tabular-nums"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-300 mb-1">Reserva de Emergência (%)</label>
                <input
                  type="number"
                  value={emergencyReservePercent}
                  onChange={(e) => setEmergencyReservePercent(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white tabular-nums"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={handleSave}
              className="w-full py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              {savedNotice && <Check className="w-3.5 h-3.5" />}
              <span>{savedNotice ? 'Parâmetros Salvos' : 'Salvar Parâmetros Financeiros'}</span>
            </button>
          </div>
        </div>

        <div className="bg-slate-900 rounded-xl border border-slate-800 p-6 space-y-5">
          <h2 className="text-sm font-semibold text-white flex items-center gap-2 pb-2 border-b border-slate-800">
            <TrendingUp className="w-4 h-4 text-emerald-400" />
            <span>02. Simulador de Orçamento de Projeto</span>
          </h2>

          <div className="space-y-4 text-xs">
            <div>
              <div className="flex justify-between font-medium text-slate-300 mb-1.5">
                <span>Horas Estimadas de Execução</span>
                <span className="font-bold text-indigo-400 tabular-nums">{estimatedHours} horas</span>
              </div>
              <input
                type="range"
                min="5"
                max="120"
                step="5"
                value={estimatedHours}
                onChange={(e) => setEstimatedHours(Number(e.target.value))}
                className="w-full accent-indigo-500 cursor-pointer"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-300 mb-1.5">Complexidade Técnica</label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { label: 'Padrão (1.0x)', val: 1.0 },
                  { label: 'Média (1.2x)', val: 1.2 },
                  { label: 'Alta (1.5x)', val: 1.5 },
                ].map((item) => (
                  <button
                    key={item.val}
                    type="button"
                    onClick={() => setComplexity(item.val)}
                    className={`py-2 px-2 rounded-lg font-medium border transition-colors cursor-pointer ${
                      complexity === item.val
                        ? 'bg-indigo-600/20 border-indigo-500 text-indigo-200'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block font-medium text-slate-300 mb-1.5">Urgência de Prazo</label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { label: 'Normal (1.0x)', val: 1.0 },
                  { label: 'Rápido (+20%)', val: 1.2 },
                  { label: 'Crítico (+50%)', val: 1.5 },
                ].map((item) => (
                  <button
                    key={item.val}
                    type="button"
                    onClick={() => setUrgency(item.val)}
                    className={`py-2 px-2 rounded-lg font-medium border transition-colors cursor-pointer ${
                      urgency === item.val
                        ? 'bg-emerald-600/20 border-emerald-500 text-emerald-200'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block font-medium text-slate-300 mb-1">Custos Diretos Extras (R$)</label>
              <input
                type="number"
                value={extraCosts}
                onChange={(e) => setExtraCosts(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white tabular-nums"
              />
            </div>

            <div className="bg-slate-950 rounded-xl border border-slate-800 p-5 space-y-3">
              <div className="text-xs font-medium text-slate-400">Preço Sugerido para o Projeto</div>
              <div className="text-3xl font-bold text-emerald-400 tabular-nums">
                {formatBRL(projectFinalPrice)}
              </div>
              <div className="text-xs text-slate-400 tabular-nums leading-relaxed">
                {estimatedHours}h × {formatBRL(calculatedIdealHourlyRate)}/h × {complexity}x complexidade × {urgency}x urgência + {formatBRL(extraCosts)} extras.
              </div>

              {onUsePriceInProposal && (
                <button
                  type="button"
                  onClick={onUsePriceInProposal}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition-colors cursor-pointer"
                >
                  <span>Abrir Gerador de Propostas</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

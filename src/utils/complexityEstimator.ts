import { AjusteComplexidade } from '../types';

export interface ComplexityEstimateInput {
  titulo?: string;
  descricao?: string;
  valorBase?: number;
  prazoBase?: string;
  prazoDiasBase?: number;
}

export interface ComplexityEstimateResult {
  valorSugerido: number;
  valorBase: number;
  prazo: string;
  prazoBase: string;
  ajusteComplexidade: AjusteComplexidade;
}

const MIN_BROKER_SIGNAL_VALUE = 650;

function normalizeText(value: string): string {
  return (value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function parsePrazoDias(prazo?: string, prazoDias?: number): number {
  if (typeof prazoDias === 'number' && Number.isFinite(prazoDias) && prazoDias > 0) {
    return Math.round(prazoDias);
  }
  const text = normalizeText(prazo || '');
  const match = text.match(/(\d+)\s*dia/);
  if (match) {
    const parsed = Number(match[1]);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  }
  const genericNum = text.match(/^(\d+)$/);
  if (genericNum) {
    const parsed = Number(genericNum[1]);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  }
  return 0;
}

function joinPortuguese(items: string[]): string {
  if (items.length === 0) return '';
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} e ${items[1]}`;
  return `${items.slice(0, -1).join(', ')} e ${items[items.length - 1]}`;
}

export function estimateOpportunityComplexity(
  input: ComplexityEstimateInput
): ComplexityEstimateResult {
  const rawBaseValue = Number(input.valorBase) || 0;
  const rawBasePrazo = String(input.prazoBase || '').trim() || 'A combinar';
  const baseDays = parsePrazoDias(rawBasePrazo, input.prazoDiasBase);

  const combinedNormalized = normalizeText(
    `${input.titulo || ''} ${input.descricao || ''}`
  );

  const hasCorretora = /\bcorretoras?\b/.test(combinedNormalized);
  const hasSinais =
    /\bsinais\b|\bsala de sinais\b|\bsinal\b/.test(combinedNormalized);
  const hasCallPut =
    /\bcall\s*\/\s*put\b|\bcall\s+e\s+put\b|\bcall\b.{0,12}\bput\b/.test(
      combinedNormalized
    );
  const hasMartingale = /\bmartingale\b/.test(combinedNormalized);
  const hasStopWin = /\bstop[\s-]*win\b/.test(combinedNormalized);
  const hasStopLoss = /\bstop[\s-]*loss\b/.test(combinedNormalized);
  const hasContaDemo = /\bconta\s+demo\b|\bmodo\s+demo\b/.test(combinedNormalized);
  const hasContaReal = /\bconta\s+real\b/.test(combinedNormalized);

  const hasBrokerOrSignalGroup = hasCorretora || hasSinais || hasCallPut;
  const hasRiskGroup = hasMartingale || hasStopWin || hasStopLoss;
  const hasAccountGroup = hasContaDemo || hasContaReal;

  const matchedGroupCount =
    Number(hasBrokerOrSignalGroup) +
    Number(hasRiskGroup) +
    Number(hasAccountGroup);

  if (matchedGroupCount === 0) {
    return {
      valorSugerido: rawBaseValue,
      valorBase: rawBaseValue,
      prazo: rawBasePrazo,
      prazoBase: rawBasePrazo,
      ajusteComplexidade: {
        aplicado: false,
        motivo: '',
        percentualAcrescimo: 0,
        pisoAplicado: false,
        fatores: [],
      },
    };
  }

  // Percentual de acréscimo (+35% a +50%) proporcional aos blocos técnicos detectados
  const percentualAcrescimo =
    matchedGroupCount >= 3 ? 50 : matchedGroupCount === 2 ? 45 : 35;

  const upliftedValue =
    rawBaseValue > 0
      ? Math.round((rawBaseValue * (1 + percentualAcrescimo / 100)) / 10) * 10
      : 0;

  const valorSugerido = Math.max(MIN_BROKER_SIGNAL_VALUE, upliftedValue);
  const pisoAplicado = valorSugerido === MIN_BROKER_SIGNAL_VALUE && upliftedValue < MIN_BROKER_SIGNAL_VALUE;

  // Prazo mínimo de 5 a 7 dias conforme complexidade
  const minRequiredDays =
    matchedGroupCount >= 3 ? 7 : matchedGroupCount === 2 ? 6 : 5;
  const finalDays = Math.max(baseDays, minRequiredDays);
  const prazo = `${finalDays} dias`;

  // Construção do resumo natural do motivo do ajuste
  const reasonParts: string[] = [];
  const fatores: string[] = [];

  if (hasCorretora && (hasSinais || hasCallPut)) {
    reasonParts.push('integração de corretora e sinais');
    fatores.push('Corretora / Sinais');
  } else if (hasCorretora) {
    reasonParts.push('integração de corretora');
    fatores.push('Corretora');
  } else if (hasSinais || hasCallPut) {
    reasonParts.push(hasCallPut ? 'automação de sinais Call/Put' : 'automação de sinais');
    fatores.push(hasCallPut ? 'Sinais Call/Put' : 'Sinais');
  }

  if (hasRiskGroup) {
    reasonParts.push('regras de risco');
    if (hasMartingale) fatores.push('Martingale');
    if (hasStopWin || hasStopLoss) fatores.push('Stop Win / Stop Loss');
  }

  if (hasContaDemo && hasContaReal) {
    reasonParts.push('validação em Demo e Conta Real');
    fatores.push('Demo & Real');
  } else if (hasContaDemo) {
    reasonParts.push('validação em Demo');
    fatores.push('Conta Demo');
  } else if (hasContaReal) {
    reasonParts.push('operação em Conta Real');
    fatores.push('Conta Real');
  }

  const motivo = `Inclui ${joinPortuguese(reasonParts)}`;

  return {
    valorSugerido,
    valorBase: rawBaseValue,
    prazo,
    prazoBase: rawBasePrazo,
    ajusteComplexidade: {
      aplicado: true,
      motivo,
      percentualAcrescimo,
      pisoAplicado,
      fatores,
    },
  };
}

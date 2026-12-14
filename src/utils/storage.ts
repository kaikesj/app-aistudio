import { FreelancerProfile, PricingFactors, RadarConfig } from '../types';

export const DEFAULT_KEYWORDS = [
  'sistema web',
  'automação',
  'landing page',
  'dashboard',
  'bot whatsapp',
  'integração api',
  'site institucional',
  'script python',
];

export const DEFAULT_RADAR_CONFIG: RadarConfig = {
  ativo: false,
  intervaloSegundos: 30,
  pararAoEncontrarUm: true,
  maxPropostas: 95,
  palavrasChave: DEFAULT_KEYWORDS,
  palavrasExcluidas: [],
  perfilBase: '',
  githubToken: '',
};

export const DEFAULT_PROFILE: FreelancerProfile = {
  name: 'Carlos Henrique',
  email: 'carlos.hdejesus@gmail.com',
  phone: '',
  role: 'Desenvolvedor Web',
  cnpjCpf: '',
  pixKey: '',
  pixType: 'email',
  bankName: '',
  baseHourlyRate: 0,
};

export const DEFAULT_PRICING: PricingFactors = {
  monthlyFixedCosts: 0,
  desiredNetIncome: 0,
  workDaysPerMonth: 21,
  productiveHoursPerDay: 6,
  taxRatePercent: 6,
  profitMarginPercent: 20,
  vacationReservePercent: 8.33,
  emergencyReservePercent: 10,
};

export function formatBRL(value: number): string {
  const safeNumber = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: 2,
  }).format(safeNumber);
}

export function formatDateBR(dateStr: string): string {
  if (!dateStr) return '';
  try {
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
    const d = new Date(dateStr);
    return Number.isNaN(d.getTime()) ? dateStr : d.toLocaleDateString('pt-BR');
  } catch {
    return dateStr;
  }
}

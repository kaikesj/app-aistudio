import { FreelancerProfile, PricingFactors, ProjectTask, Proposal } from '../types';
import { INITIAL_PROJECTS, PROPOSAL_PRESETS } from '../data/presets';

const STORAGE_KEYS = {
  PROFILE: 'freelancebot_profile',
  PROJECTS: 'freelancebot_projects',
  PROPOSALS: 'freelancebot_proposals',
  PRICING: 'freelancebot_pricing',
};

export const DEFAULT_PROFILE: FreelancerProfile = {
  name: 'Carlos Henrique',
  email: 'carlos.hdejesus@gmail.com',
  phone: '(11) 98765-4321',
  role: 'Desenvolvedor Full Stack & Especialista em Automação',
  cnpjCpf: '12.345.678/0001-90',
  pixKey: 'carlos.hdejesus@gmail.com',
  pixType: 'email',
  bankName: 'Nubank (260)',
  baseHourlyRate: 95,
};

export const DEFAULT_PRICING: PricingFactors = {
  monthlyFixedCosts: 1650,
  desiredNetIncome: 7500,
  workDaysPerMonth: 21,
  productiveHoursPerDay: 5.5,
  taxRatePercent: 6,
  profitMarginPercent: 20,
  vacationReservePercent: 8.33,
  emergencyReservePercent: 10,
};

export const DEFAULT_INITIAL_PROPOSALS: Proposal[] = [
  {
    id: 'prop-1',
    clientName: 'Roberto Almeida',
    clientCompany: 'Studio Fitness Alpha',
    clientEmail: 'roberto@fitnessalpha.com.br',
    projectTitle: 'Desenvolvimento de Landing Page de Alta Conversão',
    category: 'Desenvolvimento Web',
    description: PROPOSAL_PRESETS[0].description || '',
    deliverables: PROPOSAL_PRESETS[0].deliverables || [],
    estimatedTimeline: '10 a 14 dias úteis',
    investment: 2800,
    paymentTerms: '50% de entrada no aceite e 50% na aprovação final',
    validityDays: 15,
    notes: 'Inclusa consultoria inicial de 45min para alinhamento de métricas.',
    createdAt: '2026-12-05',
    status: 'approved',
  },
  {
    id: 'prop-2',
    clientName: 'Dra. Mariana Costa',
    clientCompany: 'Clínica Odonto Prime',
    clientEmail: 'contato@odontoprime.med.br',
    projectTitle: 'Atendimento Automatizado e Triagem de Leads',
    category: 'Automação & IA',
    description: PROPOSAL_PRESETS[1].description || '',
    deliverables: PROPOSAL_PRESETS[1].deliverables || [],
    estimatedTimeline: '15 a 20 dias úteis',
    investment: 4200,
    paymentTerms: '40% entrada, 30% homologação e 30% entrega',
    validityDays: 10,
    notes: 'Conexão via webhook pronta com agendador.',
    createdAt: '2026-11-28',
    status: 'approved',
  },
];

export function getStoredProfile(): FreelancerProfile {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PROFILE);
    return raw ? { ...DEFAULT_PROFILE, ...JSON.parse(raw) } : DEFAULT_PROFILE;
  } catch {
    return DEFAULT_PROFILE;
  }
}

export function saveStoredProfile(profile: FreelancerProfile): void {
  localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(profile));
}

export function getStoredProjects(): ProjectTask[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PROJECTS);
    return raw ? JSON.parse(raw) : INITIAL_PROJECTS;
  } catch {
    return INITIAL_PROJECTS;
  }
}

export function saveStoredProjects(projects: ProjectTask[]): void {
  localStorage.setItem(STORAGE_KEYS.PROJECTS, JSON.stringify(projects));
}

export function getStoredProposals(): Proposal[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PROPOSALS);
    return raw ? JSON.parse(raw) : DEFAULT_INITIAL_PROPOSALS;
  } catch {
    return DEFAULT_INITIAL_PROPOSALS;
  }
}

export function saveStoredProposals(proposals: Proposal[]): void {
  localStorage.setItem(STORAGE_KEYS.PROPOSALS, JSON.stringify(proposals));
}

export function getStoredPricing(): PricingFactors {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PRICING);
    return raw ? { ...DEFAULT_PRICING, ...JSON.parse(raw) } : DEFAULT_PRICING;
  } catch {
    return DEFAULT_PRICING;
  }
}

export function saveStoredPricing(pricing: PricingFactors): void {
  localStorage.setItem(STORAGE_KEYS.PRICING, JSON.stringify(pricing));
}

export function formatBRL(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatDateBR(dateStr: string): string {
  if (!dateStr) return '';
  try {
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
    const d = new Date(dateStr);
    return d.toLocaleDateString('pt-BR');
  } catch {
    return dateStr;
  }
}

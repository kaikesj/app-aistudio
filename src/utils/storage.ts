import { FreelancerProfile, PricingFactors, ProjectTask, RadarConfig } from '../types';
import { INITIAL_PROJECTS } from '../data/presets';

const STORAGE_KEYS = {
  PROFILE: 'freelancebot_profile',
  PROJECTS: 'freelancebot_projects',
  PRICING: 'freelancebot_pricing',
  RADAR_CONFIG: 'freelancebot_radar_config',
  SOUND_ENABLED: 'freelancebot_sound_enabled',
};

export const DEFAULT_PROFILE: FreelancerProfile = {
  name: 'Carlos Henrique',
  email: 'carlos.hdejesus@gmail.com',
  phone: '(11) 98765-4321',
  role: 'Dev Full Stack',
  cnpjCpf: '12.345.678/0001-90',
  pixKey: 'carlos.hdejesus@gmail.com',
  pixType: 'email',
  bankName: 'Nubank (260)',
  baseHourlyRate: 120,
};

export const DEFAULT_RADAR_CONFIG: RadarConfig = {
  ativo: false,
  intervaloSegundos: 30,
  pararAoEncontrarUm: true,
  palavrasChave: ['React', 'Python', 'Automação'],
  palavrasExcluidas: ['WordPress', 'Estágio', 'Presencial'],
  perfilBase:
    'Desenvolvedor Full Stack especializado em React, TypeScript, Python, integrações de API, bots de WhatsApp e automações com IA.',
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

export function getStoredRadarConfig(): RadarConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.RADAR_CONFIG);
    return raw ? { ...DEFAULT_RADAR_CONFIG, ...JSON.parse(raw) } : DEFAULT_RADAR_CONFIG;
  } catch {
    return DEFAULT_RADAR_CONFIG;
  }
}

export function saveStoredRadarConfig(config: RadarConfig): void {
  localStorage.setItem(STORAGE_KEYS.RADAR_CONFIG, JSON.stringify(config));
}

export function getStoredSoundEnabled(): boolean {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SOUND_ENABLED);
    return raw === null ? true : raw === 'true';
  } catch {
    return true;
  }
}

export function saveStoredSoundEnabled(enabled: boolean): void {
  localStorage.setItem(STORAGE_KEYS.SOUND_ENABLED, String(enabled));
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

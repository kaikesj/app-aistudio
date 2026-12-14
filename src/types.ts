export type ProjectStatus = 'briefing' | 'in_progress' | 'review' | 'completed' | 'paid';

export interface AjusteComplexidade {
  aplicado: boolean;
  motivo: string;
  percentualAcrescimo: number;
  pisoAplicado: boolean;
  fatores: string[];
}

export interface OportunidadeFreela {
  id: string;
  titulo: string;
  plataforma: string;
  link: string;
  valorSugerido: number;
  valorBase?: number;
  prazo: string;
  prazoBase?: string;
  ajusteComplexidade?: AjusteComplexidade;
  promptAiStudio: string;
  propostaCliente: string;
  propostaGerada?: string;
  propostaPendente?: boolean;
  erroProposta?: string;
  propostas?: number;
  criadoEm: any;
}

export interface RadarConfig {
  ativo: boolean;
  intervaloSegundos: number;
  pararAoEncontrarUm: boolean;
  maxPropostas?: number;
  palavrasChave: string[];
  palavrasExcluidas: string[];
  perfilBase: string;
  githubToken?: string;
  pricing?: PricingFactors;
}

export interface FreelancerProfile {
  name: string;
  email: string;
  phone: string;
  role: string;
  cnpjCpf: string;
  pixKey: string;
  pixType: 'cpf' | 'email' | 'phone' | 'random';
  bankName: string;
  baseHourlyRate: number;
}

export interface Proposal {
  id: string;
  clientName: string;
  clientCompany: string;
  clientEmail: string;
  projectTitle: string;
  category: string;
  description: string;
  deliverables: string[];
  estimatedTimeline: string;
  investment: number;
  paymentTerms: string;
  validityDays: number;
  notes: string;
  createdAt: string;
  status: 'draft' | 'sent' | 'approved' | 'declined';
}

export interface PricingFactors {
  monthlyFixedCosts: number;
  desiredNetIncome: number;
  workDaysPerMonth: number;
  productiveHoursPerDay: number;
  taxRatePercent: number;
  profitMarginPercent: number;
  vacationReservePercent: number;
  emergencyReservePercent: number;
}

export interface NegotiationMessage {
  id: string;
  title: string;
  category: 'price' | 'payment' | 'scope' | 'feedback' | 'unpaid_test';
  tones: {
    diplomatic: string;
    assertive: string;
    friendly: string;
    firm: string;
  };
  context: string;
  tip: string;
}

export interface ProjectTask {
  id: string;
  title: string;
  client: string;
  value: number;
  status: ProjectStatus;
  deadline: string;
  category: string;
  notes: string;
  createdAt: string;
}

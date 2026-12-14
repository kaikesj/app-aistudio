import React, { useState, useEffect } from 'react';
import { User, QrCode, Check, Bell, Server, KeyRound, Eye, EyeOff, Cloud } from 'lucide-react';
import { FreelancerProfile } from '../types';
import { getStoredGithubToken } from '../utils/cloudRadar';

interface ProfileSettingsProps {
  profile: FreelancerProfile;
  githubToken: string;
  isFirebaseConfigured: boolean;
  soundEnabled: boolean;
  notificationPermission: NotificationPermission | 'unsupported';
  onSaveProfile: (profile: FreelancerProfile) => Promise<void>;
  onSaveGithubToken: (token: string) => Promise<void>;
  onToggleSound: () => void;
  onRequestNotifications: () => void;
}

export const ProfileSettings: React.FC<ProfileSettingsProps> = ({
  profile,
  githubToken,
  isFirebaseConfigured,
  soundEnabled,
  notificationPermission,
  onSaveProfile,
  onSaveGithubToken,
  onToggleSound,
  onRequestNotifications,
}) => {
  const [name, setName] = useState(profile.name || '');
  const [role, setRole] = useState(profile.role || '');
  const [email, setEmail] = useState(profile.email || '');
  const [phone, setPhone] = useState(profile.phone || '');
  const [cnpjCpf, setCnpjCpf] = useState(profile.cnpjCpf || '');
  const [pixKey, setPixKey] = useState(profile.pixKey || '');
  const [pixType, setPixType] = useState(profile.pixType || 'email');
  const [bankName, setBankName] = useState(profile.bankName || '');
  const [baseHourlyRate, setBaseHourlyRate] = useState(profile.baseHourlyRate || 0);

  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const [tokenInput, setTokenInput] = useState<string>(() => githubToken || getStoredGithubToken());
  const [showToken, setShowToken] = useState(false);
  const [savingToken, setSavingToken] = useState(false);
  const [tokenSavedFeedback, setTokenSavedFeedback] = useState(false);

  useEffect(() => {
    setTokenInput(githubToken || getStoredGithubToken());
  }, [githubToken]);

  const handleSaveGithubToken = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingToken(true);
    try {
      await onSaveGithubToken(tokenInput);
      setTokenSavedFeedback(true);
      setTimeout(() => setTokenSavedFeedback(false), 2500);
    } finally {
      setSavingToken(false);
    }
  };

  useEffect(() => {
    setName(profile.name || '');
    setRole(profile.role || '');
    setEmail(profile.email || '');
    setPhone(profile.phone || '');
    setCnpjCpf(profile.cnpjCpf || '');
    setPixKey(profile.pixKey || '');
    setPixType(profile.pixType || 'email');
    setBankName(profile.bankName || '');
    setBaseHourlyRate(profile.baseHourlyRate || 0);
  }, [profile]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveProfile({
        name,
        role,
        email,
        phone,
        cnpjCpf,
        pixKey,
        pixType,
        bankName,
        baseHourlyRate: Number(baseHourlyRate) || 0,
      });
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 2500);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-white">Configurações</h1>
        <p className="text-xs text-slate-400 mt-1">
          Gerencie seus dados profissionais, recebimentos via PIX e preferências de avisos.
        </p>
      </div>

      {/* Connectivity & Notifications Status */}
      <div className="bg-[#131a29] rounded-xl border border-slate-800/90 p-6 space-y-4">
        <h2 className="text-sm font-semibold text-white flex items-center gap-2">
          <Server className="w-4 h-4 text-indigo-400" />
          <span>Status e Notificações</span>
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="bg-[#0b101b] border border-slate-800 rounded-lg p-3.5 space-y-1">
            <div className="text-slate-400">Ambiente</div>
            <div className="font-semibold text-white">Central Freela</div>
          </div>
          <div className="bg-[#0b101b] border border-slate-800 rounded-lg p-3.5 space-y-1">
            <div className="text-slate-400">Status da Sincronização</div>
            <div className={`font-semibold ${isFirebaseConfigured ? 'text-emerald-400' : 'text-amber-400'}`}>
              {isFirebaseConfigured ? 'Conectado em tempo real' : 'Pendente de configuração'}
            </div>
          </div>
          <div className="bg-[#0b101b] border border-slate-800 rounded-lg p-3.5 space-y-1">
            <div className="text-slate-400">Notificações no Navegador</div>
            <div className="font-semibold text-slate-200 capitalize">
              {notificationPermission === 'granted'
                ? 'Ativas'
                : notificationPermission === 'denied'
                  ? 'Bloqueadas'
                  : 'Pendente'}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            onClick={onRequestNotifications}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#0b101b] hover:bg-slate-800 border border-slate-700 text-xs font-medium text-slate-200 cursor-pointer"
          >
            <Bell className="w-3.5 h-3.5 text-indigo-400" />
            <span>Permitir Notificações no Navegador</span>
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#0b101b] hover:bg-slate-800 border border-slate-700 text-xs font-medium text-slate-200 cursor-pointer"
          >
            <span>Aviso Sonoro: {soundEnabled ? 'Ativado' : 'Desativado'}</span>
          </button>
        </div>
      </div>

      {/* GitHub Cloud Execution Token */}
      <form
        onSubmit={handleSaveGithubToken}
        className="bg-[#131a29] rounded-xl border border-slate-800/90 p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800/80">
          <h2 className="text-sm font-semibold text-white flex items-center gap-2">
            <Cloud className="w-4 h-4 text-indigo-400" />
            <span>Busca na Nuvem (GitHub Actions)</span>
          </h2>
          <span
            className={`text-xs font-medium px-2.5 py-0.5 rounded-md border ${
              (githubToken || tokenInput).trim()
                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
            }`}
          >
            {(githubToken || tokenInput).trim() ? 'Token sincronizado' : 'Token não configurado'}
          </span>
        </div>

        <p className="text-xs text-slate-400 leading-relaxed">
          Cole seu <strong className="text-slate-200">GitHub Personal Access Token</strong> (com permissão de{' '}
          <span className="text-slate-200">Actions: Read and write</span> ou escopo <code className="text-indigo-300">workflow</code>) para disparar a busca na nuvem mesmo com o computador desligado. O token é salvo no banco de dados em tempo real com cópia local no navegador.
        </p>

        <div className="space-y-2">
          <label htmlFor="github-pat-input" className="text-xs text-slate-300 flex items-center gap-1.5">
            <KeyRound className="w-3.5 h-3.5 text-indigo-400" />
            <span>GitHub Personal Access Token</span>
          </label>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <input
                id="github-pat-input"
                type={showToken ? 'text' : 'password'}
                value={tokenInput}
                onChange={(e) => setTokenInput(e.target.value)}
                placeholder="ghp_... ou github_pat_..."
                autoComplete="off"
                className="w-full pl-3 pr-10 py-2 rounded-lg bg-[#0b101b] border border-slate-800 text-xs font-mono text-white focus:outline-none focus:border-indigo-500"
              />
              <button
                type="button"
                onClick={() => setShowToken((prev) => !prev)}
                aria-label={showToken ? 'Ocultar token' : 'Mostrar token'}
                title={showToken ? 'Ocultar token' : 'Mostrar token'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer p-0.5"
              >
                {showToken ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <button
              type="submit"
              disabled={savingToken}
              className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs whitespace-nowrap cursor-pointer inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
            >
              {savingToken ? (
                <span>Salvando...</span>
              ) : tokenSavedFeedback ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-300" />
                  <span>Token Salvo!</span>
                </>
              ) : (
                <span>Salvar Token</span>
              )}
            </button>
          </div>
        </div>
      </form>

      {/* Freelancer Profile Form */}
      <form onSubmit={handleSubmit} className="bg-[#131a29] rounded-xl border border-slate-800/90 p-6 space-y-6">
        <h2 className="text-sm font-semibold text-white pb-2 border-b border-slate-800/80 flex items-center gap-2">
          <User className="w-4 h-4 text-indigo-400" />
          <span>Identificação Profissional</span>
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="text-slate-400 block mb-1">Nome Completo</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#0b101b] border border-slate-800 text-white"
            />
          </div>
          <div>
            <label className="text-slate-400 block mb-1">Cargo / Especialidade</label>
            <input
              type="text"
              required
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#0b101b] border border-slate-800 text-white"
            />
          </div>
          <div>
            <label className="text-slate-400 block mb-1">E-mail</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#0b101b] border border-slate-800 text-white"
            />
          </div>
          <div>
            <label className="text-slate-400 block mb-1">WhatsApp / Telefone</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#0b101b] border border-slate-800 text-white tabular-nums"
            />
          </div>
          <div>
            <label className="text-slate-400 block mb-1">CNPJ ou CPF</label>
            <input
              type="text"
              value={cnpjCpf}
              onChange={(e) => setCnpjCpf(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#0b101b] border border-slate-800 text-white tabular-nums"
            />
          </div>
          <div>
            <label className="text-slate-400 block mb-1">Valor/Hora Base (R$)</label>
            <input
              type="number"
              value={baseHourlyRate}
              onChange={(e) => setBaseHourlyRate(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg bg-[#0b101b] border border-slate-800 text-emerald-400 font-semibold tabular-nums"
            />
          </div>
        </div>

        <h2 className="text-sm font-semibold text-white pt-2 pb-2 border-b border-slate-800/80 flex items-center gap-2">
          <QrCode className="w-4 h-4 text-emerald-400" />
          <span>Dados de Recebimento (PIX)</span>
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="text-slate-400 block mb-1">Chave PIX</label>
            <input
              type="text"
              value={pixKey}
              onChange={(e) => setPixKey(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#0b101b] border border-slate-800 text-emerald-400 font-mono"
            />
          </div>
          <div>
            <label className="text-slate-400 block mb-1">Tipo de Chave</label>
            <select
              value={pixType}
              onChange={(e) => setPixType(e.target.value as FreelancerProfile['pixType'])}
              className="w-full px-3 py-2 rounded-lg bg-[#0b101b] border border-slate-800 text-white"
            >
              <option value="email">E-mail</option>
              <option value="cpf">CPF / CNPJ</option>
              <option value="phone">Telefone Celular</option>
              <option value="random">Chave Aleatória</option>
            </select>
          </div>
          <div>
            <label className="text-slate-400 block mb-1">Banco</label>
            <input
              type="text"
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#0b101b] border border-slate-800 text-white"
            />
          </div>
        </div>

        <div className="pt-2 flex items-center justify-between gap-4">
          <span className="text-xs text-emerald-400">
            {savedSuccess && (
              <span className="inline-flex items-center gap-1 font-medium">
                <Check className="w-3.5 h-3.5" />
                <span>Dados atualizados com sucesso!</span>
              </span>
            )}
          </span>

          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs cursor-pointer disabled:opacity-50"
          >
            {saving ? 'Salvando...' : savedSuccess ? 'Dados Atualizados!' : 'Salvar Dados'}
          </button>
        </div>
      </form>
    </div>
  );
};

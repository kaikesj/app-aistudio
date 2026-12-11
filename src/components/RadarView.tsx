import React, { useState, useEffect } from 'react';
import {
  Play,
  Pause,
  Bell,
  BellOff,
  ChevronRight,
  ChevronDown,
  ExternalLink,
  Copy,
  Check,
  Volume2,
  VolumeX,
  Radar,
} from 'lucide-react';
import { OportunidadeFreela, RadarConfig } from '../types';
import { formatBRL } from '../utils/storage';
import { formatElapsedTimer, formatRelativeTime, isToday } from '../utils/time';

interface RadarViewProps {
  oportunidades: OportunidadeFreela[];
  radarConfig: RadarConfig;
  isFirebaseConfigured: boolean;
  firestoreError: string | null;
  isSavingConfig: boolean;
  loopElapsedSeconds: number;
  countdownSeconds: number;
  notificationPermission: NotificationPermission | 'unsupported';
  soundEnabled: boolean;
  onToggleLoop: () => void;
  onUpdateInterval: (intervaloSegundos: number) => void;
  onToggleStopOnFirst: () => void;
  onRequestNotifications: () => void;
  onToggleSound: () => void;
}

export const RadarView: React.FC<RadarViewProps> = ({
  oportunidades,
  radarConfig,
  isFirebaseConfigured,
  firestoreError,
  isSavingConfig,
  loopElapsedSeconds,
  countdownSeconds,
  notificationPermission,
  soundEnabled,
  onToggleLoop,
  onUpdateInterval,
  onToggleStopOnFirst,
  onRequestNotifications,
  onToggleSound,
}) => {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Interval local input + unit ("seg" / "min") synced with radarConfig.intervaloSegundos
  const initialUseMinutes =
    radarConfig.intervaloSegundos >= 60 && radarConfig.intervaloSegundos % 60 === 0;
  const [unit, setUnit] = useState<'seg' | 'min'>(initialUseMinutes ? 'min' : 'seg');
  const [intervalInput, setIntervalInput] = useState<number>(
    initialUseMinutes
      ? Math.max(1, Math.round(radarConfig.intervaloSegundos / 60))
      : radarConfig.intervaloSegundos || 30
  );

  useEffect(() => {
    const useMin =
      radarConfig.intervaloSegundos >= 60 && radarConfig.intervaloSegundos % 60 === 0;
    setUnit(useMin ? 'min' : 'seg');
    setIntervalInput(
      useMin
        ? Math.max(1, Math.round(radarConfig.intervaloSegundos / 60))
        : radarConfig.intervaloSegundos || 30
    );
  }, [radarConfig.intervaloSegundos]);

  const handleIntervalValueChange = (rawValue: number) => {
    const safeVal = Math.max(1, Number.isFinite(rawValue) ? rawValue : 1);
    setIntervalInput(safeVal);
    const totalSeconds = unit === 'min' ? safeVal * 60 : Math.max(5, safeVal);
    onUpdateInterval(totalSeconds);
  };

  const handleUnitChange = (newUnit: 'seg' | 'min') => {
    setUnit(newUnit);
    const totalSeconds = newUnit === 'min' ? intervalInput * 60 : Math.max(5, intervalInput);
    onUpdateInterval(totalSeconds);
  };

  const handleCopy = (key: string, text: string) => {
    navigator.clipboard.writeText(text || '');
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  // Metrics calculated strictly from real Firestore state
  const oportunidadesHojeCount = oportunidades.filter((op) => isToday(op.criadoEm)).length;
  const mediaValor =
    oportunidades.length > 0
      ? oportunidades.reduce((acc, item) => acc + (Number(item.valorSugerido) || 0), 0) /
        oportunidades.length
      : 0;
  const filtrosResumo =
    radarConfig.palavrasChave.length > 0
      ? radarConfig.palavrasChave.join(', ')
      : 'Nenhum filtro definido';

  const formattedIntervalBadge =
    radarConfig.intervaloSegundos >= 60 && radarConfig.intervaloSegundos % 60 === 0
      ? `${radarConfig.intervaloSegundos / 60}min`
      : `${radarConfig.intervaloSegundos}s`;

  const formatSafeUrl = (url: string): string => {
    if (!url) return '#';
    if (url.startsWith('http://') || url.startsWith('https://')) return url;
    return `https://${url}`;
  };

  const notificationButtonLabel =
    notificationPermission === 'granted'
      ? 'Notificações Ativas'
      : notificationPermission === 'denied'
        ? 'Notificações Bloqueadas'
        : notificationPermission === 'unsupported'
          ? 'Sem Suporte a Alertas'
          : 'Ativar Notificações';

  return (
    <div className="space-y-6">
      {/* 1. Top Title + Live Loop Status Badge */}
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold tracking-tight text-white">
          Radar de Oportunidades
        </h1>

        {radarConfig.ativo ? (
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium bg-emerald-950/70 border border-emerald-500/30 text-emerald-400">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Buscando em loop - Ativo (Intervalo: {formattedIntervalBadge})</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium bg-slate-800/80 border border-slate-700 text-slate-400">
            <span className="w-2 h-2 rounded-full bg-slate-500" />
            <span>Parado</span>
          </span>
        )}
      </div>

      {/* Firebase Env Notice (only shown if API key missing or Firestore error occurs) */}
      {(!isFirebaseConfigured || firestoreError) && (
        <div className="bg-amber-950/30 border border-amber-500/30 rounded-xl px-4 py-3 text-xs text-amber-200 flex flex-wrap items-center justify-between gap-2">
          <span>
            {!isFirebaseConfigured
              ? 'Variável VITE_FIREBASE_API_KEY não detectada no ambiente. Configure-a para sincronizar em tempo real com o Firestore (app-aistudio-2026).'
              : `Aviso Firestore: ${firestoreError}`}
          </span>
        </div>
      )}

      {/* 2. Loop Control Bar */}
      <section className="bg-[#131a29] border border-slate-800/90 rounded-xl p-4 sm:px-5 sm:py-4 flex flex-col xl:flex-row xl:items-end justify-between gap-4">
        <div className="flex flex-wrap items-end gap-4">
          {/* Iniciar / Parar Busca */}
          <div>
            <div className="text-xs text-slate-400 mb-1.5">Iniciar / Parar Busca</div>
            <button
              type="button"
              disabled={isSavingConfig}
              onClick={onToggleLoop}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold text-white transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60 ${
                radarConfig.ativo
                  ? 'bg-red-600 hover:bg-red-500 shadow-md shadow-red-600/20'
                  : 'bg-indigo-600 hover:bg-indigo-500 shadow-md shadow-indigo-600/20'
              }`}
            >
              {radarConfig.ativo ? (
                <>
                  <Pause className="w-4 h-4 fill-current" />
                  <span>Parar Busca</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-current" />
                  <span>Iniciar Busca</span>
                </>
              )}
            </button>
          </div>

          {/* Intervalo */}
          <div>
            <label htmlFor="radar-interval-input" className="block text-xs text-slate-400 mb-1.5">
              Intervalo
            </label>
            <div className="inline-flex items-center bg-[#0b101b] border border-slate-700/80 rounded-lg px-2.5 py-1.5 gap-2">
              <input
                id="radar-interval-input"
                type="number"
                min={unit === 'seg' ? 5 : 1}
                value={intervalInput}
                onChange={(e) => handleIntervalValueChange(Number(e.target.value))}
                className="w-12 bg-transparent text-sm font-medium text-white tabular-nums focus:outline-none text-center"
              />
              <select
                aria-label="Unidade do intervalo"
                value={unit}
                onChange={(e) => handleUnitChange(e.target.value as 'seg' | 'min')}
                className="bg-transparent text-xs text-slate-300 focus:outline-none cursor-pointer pr-1"
              >
                <option value="seg" className="bg-[#131a29]">seg</option>
                <option value="min" className="bg-[#131a29]">min</option>
              </select>
            </div>
          </div>

          {/* Toggle Parar ao encontrar 1 oportunidade */}
          <div className="flex items-center gap-2.5 pb-1.5">
            <button
              type="button"
              role="switch"
              aria-checked={radarConfig.pararAoEncontrarUm}
              onClick={onToggleStopOnFirst}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none ${
                radarConfig.pararAoEncontrarUm ? 'bg-indigo-600' : 'bg-slate-700'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition duration-200 ${
                  radarConfig.pararAoEncontrarUm ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
            <span
              onClick={onToggleStopOnFirst}
              className="text-xs sm:text-sm text-slate-200 cursor-pointer select-none"
            >
              Parar ao encontrar 1 oportunidade
            </span>
          </div>
        </div>

        {/* Right Side: Countdown + Notifications + Sound */}
        <div className="flex flex-wrap items-center gap-3 xl:pb-0.5">
          <span className="text-xs sm:text-sm text-slate-400 tabular-nums mr-1">
            {radarConfig.ativo
              ? `Próxima verificação em ${countdownSeconds}s`
              : 'Verificação em espera'}
          </span>

          <button
            type="button"
            onClick={onToggleSound}
            title={soundEnabled ? 'Som discreto ativado' : 'Som discreto desativado'}
            className="inline-flex items-center justify-center p-2 rounded-lg bg-[#0b101b] border border-slate-700/80 text-slate-300 hover:text-white hover:border-slate-600 transition-colors cursor-pointer"
          >
            {soundEnabled ? <Volume2 className="w-4 h-4 text-indigo-400" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
          </button>

          <button
            type="button"
            onClick={onRequestNotifications}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
              notificationPermission === 'granted'
                ? 'bg-[#0b101b] border-slate-700/80 text-slate-200 hover:border-slate-600'
                : 'bg-indigo-600/15 border-indigo-500/40 text-indigo-300 hover:bg-indigo-600/25'
            }`}
          >
            {notificationPermission === 'denied' ? (
              <BellOff className="w-3.5 h-3.5 text-amber-400" />
            ) : (
              <Bell className="w-3.5 h-3.5 text-slate-300" />
            )}
            <span>{notificationButtonLabel}</span>
          </button>
        </div>
      </section>

      {/* 3. Compact 4-Column Metric Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#131a29] border border-slate-800/90 rounded-xl p-4 space-y-1.5">
          <div className="text-xs text-slate-400">Oportunidades Hoje</div>
          <div className="text-2xl font-bold text-white tabular-nums">
            {oportunidadesHojeCount}
          </div>
        </div>

        <div className="bg-[#131a29] border border-slate-800/90 rounded-xl p-4 space-y-1.5">
          <div className="text-xs text-slate-400">Loop Ativo</div>
          <div className="text-2xl font-bold text-white tabular-nums">
            {formatElapsedTimer(loopElapsedSeconds)}
          </div>
        </div>

        <div className="bg-[#131a29] border border-slate-800/90 rounded-xl p-4 space-y-1.5">
          <div className="text-xs text-slate-400">Média de Valor</div>
          <div className="text-2xl font-bold text-white tabular-nums">
            {formatBRL(mediaValor)}
          </div>
        </div>

        <div className="bg-[#131a29] border border-slate-800/90 rounded-xl p-4 space-y-1.5">
          <div className="text-xs text-slate-400">Filtros</div>
          <div className="text-lg font-bold text-white truncate" title={filtrosResumo}>
            {filtrosResumo}
          </div>
        </div>
      </section>

      {/* 4. Opportunities List */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-white tabular-nums">
          Oportunidades Encontradas ({oportunidades.length})
        </h2>

        {oportunidades.length === 0 ? (
          <div className="bg-[#131a29] border border-slate-800/90 rounded-xl p-10 text-center space-y-2.5">
            <div className="w-10 h-10 rounded-xl bg-slate-800/80 border border-slate-700/70 flex items-center justify-center mx-auto text-slate-400">
              <Radar className="w-5 h-5" />
            </div>
            <div className="text-sm font-semibold text-slate-200">
              Nenhuma oportunidade encontrada ainda
            </div>
            <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
              {radarConfig.ativo
                ? 'O radar está ativo e monitorando novas vagas na coleção oportunidades_freela em tempo real.'
                : 'Clique em "Iniciar Busca" e execute seu script Python local para receber oportunidades automaticamente.'}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {oportunidades.map((op) => {
              const isExpanded = expandedId === op.id;
              const promptCopyKey = `${op.id}-prompt`;
              const proposalCopyKey = `${op.id}-proposal`;

              return (
                <div
                  key={op.id}
                  className={`rounded-xl border transition-all ${
                    isExpanded
                      ? 'bg-[#131a29] border-indigo-500/60 shadow-[0_0_24px_rgba(99,102,241,0.12)]'
                      : 'bg-[#131a29] border-slate-800/90 hover:border-slate-700'
                  }`}
                >
                  {/* Collapsed / Header Row (ONLY Title on left; platform tag + elapsed time + chevron on right) */}
                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : op.id)}
                    aria-expanded={isExpanded}
                    className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left cursor-pointer"
                  >
                    <span className="text-sm font-semibold text-white truncate">
                      {op.titulo || 'Oportunidade sem título'}
                    </span>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="px-2.5 py-0.5 rounded-md text-xs font-medium bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                        {op.plataforma || '99Freelas'}
                      </span>
                      <span className="text-xs text-slate-400 tabular-nums whitespace-nowrap">
                        {formatRelativeTime(op.criadoEm)}
                      </span>
                      {isExpanded ? (
                        <ChevronDown className="w-4 h-4 text-slate-400" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-slate-400" />
                      )}
                    </div>
                  </button>

                  {/* Expanded Details Panel */}
                  {isExpanded && (
                    <div className="px-5 pb-5 pt-1 space-y-4">
                      {/* Top Row: Valor Sugerido, Prazo, External Link */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div className="bg-[#0b101b] border border-slate-800/90 rounded-lg p-3.5 space-y-1">
                          <div className="text-xs text-slate-400">Valor Sugerido</div>
                          <div className="text-lg font-bold text-white tabular-nums">
                            {formatBRL(Number(op.valorSugerido) || 0)}
                          </div>
                        </div>

                        <div className="bg-[#0b101b] border border-slate-800/90 rounded-lg p-3.5 space-y-1">
                          <div className="text-xs text-slate-400">Prazo</div>
                          <div className="text-lg font-bold text-white">
                            {op.prazo || 'A combinar'}
                          </div>
                        </div>

                        <div className="bg-[#0b101b] border border-slate-800/90 rounded-lg p-3.5 flex items-center justify-center">
                          <a
                            href={formatSafeUrl(op.link)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-[#161e2e] hover:bg-[#1e293b] border border-slate-700/80 text-xs font-medium text-slate-100 transition-colors whitespace-nowrap"
                          >
                            <ExternalLink className="w-3.5 h-3.5 text-slate-300" />
                            <span>Abrir no {op.plataforma || '99Freelas'} (Link)</span>
                          </a>
                        </div>
                      </div>

                      {/* Bottom Row: 2 Columns (Prompt AI Studio + Proposta para o Cliente) */}
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        {/* Left Column: Prompt para AI Studio */}
                        <div className="bg-[#0b101b] border border-slate-800/90 rounded-xl p-4 space-y-3">
                          <div className="text-xs font-semibold text-slate-200">
                            Prompt para AI Studio (HTML / Código)
                          </div>
                          <textarea
                            readOnly
                            rows={5}
                            value={op.promptAiStudio || ''}
                            className="w-full bg-[#070a12] border border-slate-800 rounded-lg p-3 text-xs font-mono text-slate-300 leading-relaxed resize-none focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => handleCopy(promptCopyKey, op.promptAiStudio || '')}
                            className="w-full inline-flex items-center justify-center gap-2 py-2 rounded-lg bg-[#161e2e] hover:bg-[#1e293b] border border-slate-700/80 text-xs font-medium text-slate-100 transition-colors cursor-pointer"
                          >
                            {copiedKey === promptCopyKey ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-400" />
                                <span className="text-emerald-400">Copiado!</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5 text-slate-400" />
                                <span>Copiar Prompt AI Studio</span>
                              </>
                            )}
                          </button>
                        </div>

                        {/* Right Column: Proposta para o Cliente */}
                        <div className="bg-[#0b101b] border border-slate-800/90 rounded-xl p-4 space-y-3">
                          <div className="text-xs font-semibold text-slate-200">
                            Proposta para o Cliente
                          </div>
                          <textarea
                            readOnly
                            rows={5}
                            value={op.propostaCliente || ''}
                            className="w-full bg-[#070a12] border border-slate-800 rounded-lg p-3 text-xs text-slate-300 leading-relaxed resize-none focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => handleCopy(proposalCopyKey, op.propostaCliente || '')}
                            className="w-full inline-flex items-center justify-center gap-2 py-2 rounded-lg bg-[#161e2e] hover:bg-[#1e293b] border border-slate-700/80 text-xs font-medium text-slate-100 transition-colors cursor-pointer"
                          >
                            {copiedKey === proposalCopyKey ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-400" />
                                <span className="text-emerald-400">Copiado!</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5 text-slate-400" />
                                <span>Copiar Proposta</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};

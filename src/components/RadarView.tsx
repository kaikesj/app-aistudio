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
  Compass,
  Trash2,
  AlertTriangle,
  Cloud,
  Loader2,
  CheckCircle2,
  X,
  SlidersHorizontal,
  Code2,
} from 'lucide-react';
import { OportunidadeFreela, RadarConfig } from '../types';
import { formatBRL } from '../utils/storage';
import { formatElapsedTimer, formatRelativeTime, isToday } from '../utils/time';
import {
  buildEnrichedProposal,
  buildHtmlPrototypePrompt,
} from '../utils/proposalHelpers';

interface RadarViewProps {
  oportunidades: OportunidadeFreela[];
  radarConfig: RadarConfig;
  isFirebaseConfigured: boolean;
  firestoreError: string | null;
  isSavingConfig: boolean;
  isClearingOpportunities: boolean;
  isCloudSearching: boolean;
  cloudWaitSeconds: number;
  cloudDispatchStatus: {
    type: 'success' | 'error' | 'missing_token';
    message: string;
  } | null;
  loopElapsedSeconds: number;
  countdownSeconds: number;
  notificationPermission: NotificationPermission | 'unsupported';
  soundEnabled: boolean;
  onToggleLoop: () => void;
  onSearchNow: () => void;
  onDismissCloudStatus: () => void;
  onGoToSettings: () => void;
  onUpdateInterval: (intervaloSegundos: number) => void;
  onUpdateMaxPropostas: (maxPropostas: number) => void;
  onToggleStopOnFirst: () => void;
  onRequestNotifications: () => void;
  onToggleSound: () => void;
  onClearAllOpportunities: () => void;
  onDeleteOpportunity: (id: string) => void;
}

export const RadarView: React.FC<RadarViewProps> = ({
  oportunidades,
  radarConfig,
  isFirebaseConfigured,
  firestoreError,
  isSavingConfig,
  isClearingOpportunities,
  isCloudSearching,
  cloudWaitSeconds,
  cloudDispatchStatus,
  loopElapsedSeconds,
  countdownSeconds,
  notificationPermission,
  soundEnabled,
  onToggleLoop,
  onSearchNow,
  onDismissCloudStatus,
  onGoToSettings,
  onUpdateInterval,
  onUpdateMaxPropostas,
  onToggleStopOnFirst,
  onRequestNotifications,
  onToggleSound,
  onClearAllOpportunities,
  onDeleteOpportunity,
}) => {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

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

  const [maxPropostasInput, setMaxPropostasInput] = useState<number>(
    radarConfig.maxPropostas ?? 95
  );

  useEffect(() => {
    setMaxPropostasInput(radarConfig.maxPropostas ?? 95);
  }, [radarConfig.maxPropostas]);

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

  const handleMaxPropostasChange = (rawValue: number) => {
    const safeVal = Math.max(1, Number.isFinite(rawValue) && rawValue > 0 ? rawValue : 10);
    setMaxPropostasInput(safeVal);
    onUpdateMaxPropostas(safeVal);
  };

  const handleCopy = (key: string, text: string) => {
    navigator.clipboard.writeText(text || '');
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  // Metrics calculated strictly from real state
  const vagasHojeCount = oportunidades.filter((op) => isToday(op.criadoEm)).length;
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
          ? 'Alertas Indisponíveis'
          : 'Ativar Notificações';

  return (
    <div className="space-y-6">
      {/* 1. Top Title + Live Status Badge */}
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold tracking-tight text-white">
          Novas Vagas
        </h1>

        {radarConfig.ativo ? (
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium bg-emerald-950/70 border border-emerald-500/30 text-emerald-400">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Buscando vagas... (Intervalo: {formattedIntervalBadge})</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium bg-slate-800/80 border border-slate-700 text-slate-400">
            <span className="w-2 h-2 rounded-full bg-slate-500" />
            <span>Pausado</span>
          </span>
        )}
      </div>

      {/* Env Notice (only shown if connection issues occur) */}
      {(!isFirebaseConfigured || firestoreError) && (
        <div className="bg-amber-950/30 border border-amber-500/30 rounded-xl px-4 py-3 text-xs text-amber-200 flex flex-wrap items-center justify-between gap-2">
          <span>
            {!isFirebaseConfigured
              ? 'Conexão com o banco de dados pendente de configuração da chave de acesso.'
              : `Aviso do banco de dados: ${firestoreError}`}
          </span>
        </div>
      )}

      {/* 2. Control Bar */}
      <section className="bg-[#131a29] border border-slate-800/90 rounded-xl p-4 sm:px-5 sm:py-4 flex flex-col xl:flex-row xl:items-end justify-between gap-4">
        <div className="flex flex-wrap items-end gap-4">
          {/* Ativar / Pausar Busca + Buscar Agora */}
          <div>
            <div className="text-xs text-slate-400 mb-1.5">Busca de Vagas</div>
            <div className="flex flex-wrap items-center gap-2">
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
                    <span>Pausar Busca</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-current" />
                    <span>Ativar Busca</span>
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={isSavingConfig || isCloudSearching}
                onClick={onSearchNow}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold bg-[#0b101b] hover:bg-slate-800 border border-indigo-500/40 text-indigo-300 hover:text-white transition-colors whitespace-nowrap cursor-pointer disabled:opacity-70"
                title="Executa imediatamente uma busca na nuvem pelo GitHub Actions"
              >
                {isCloudSearching ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-indigo-400" />
                    <span className="tabular-nums">
                      {cloudWaitSeconds > 0
                        ? `Buscando na nuvem (${cloudWaitSeconds}s)`
                        : 'Conectando à nuvem...'}
                    </span>
                  </>
                ) : (
                  <>
                    <Cloud className="w-4 h-4 text-indigo-400" />
                    <span>Buscar Agora</span>
                  </>
                )}
              </button>
            </div>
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

          {/* Máx. propostas na vaga */}
          <div>
            <label
              htmlFor="radar-max-propostas-input"
              className="block text-xs text-slate-400 mb-1.5 cursor-help"
              title="Ignora vagas que já tenham mais propostas que este limite"
            >
              Máx. propostas na vaga
            </label>
            <div className="inline-flex items-center bg-[#0b101b] border border-slate-700/80 rounded-lg px-2.5 py-1.5 gap-2">
              <select
                id="radar-max-propostas-input"
                aria-label="Máximo de propostas na vaga"
                value={maxPropostasInput}
                onChange={(e) => handleMaxPropostasChange(Number(e.target.value))}
                className="bg-transparent text-sm font-medium text-white focus:outline-none cursor-pointer pr-1"
              >
                {Array.from({ length: 20 }, (_, i) => (i + 1) * 10).map((val) => (
                  <option key={val} value={val} className="bg-[#131a29]">
                    Até {val} propostas
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Toggle Pausar ao achar uma vaga */}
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
              Pausar ao achar uma vaga
            </span>
          </div>

          {/* Indicador discreto da regra fixa de publicação */}
          <div className="flex items-center pb-1.5">
            <span
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium bg-[#0b101b] border border-slate-700/70 text-slate-300 whitespace-nowrap"
              title="Filtro de tempo de publicação pré-configurado"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-400" />
              <span>Janela fixa: 24h a 3 dias</span>
            </span>
          </div>
        </div>

        {/* Right Side: Countdown + Notifications + Sound */}
        <div className="flex flex-wrap items-center gap-3 xl:pb-0.5">
          <span className="text-xs sm:text-sm text-slate-400 tabular-nums mr-1">
            {radarConfig.ativo
              ? `Nova checagem em ${countdownSeconds}s`
              : 'Checagem em espera'}
          </span>

          <button
            type="button"
            onClick={onToggleSound}
            title={soundEnabled ? 'Aviso sonoro ativado' : 'Aviso sonoro desativado'}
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

      {/* Cloud Dispatch Feedback Banner */}
      {cloudDispatchStatus && (
        <div
          role="status"
          className={`rounded-xl border px-4 py-3 text-xs flex flex-wrap items-center justify-between gap-3 ${
            cloudDispatchStatus.type === 'success'
              ? 'bg-emerald-950/35 border-emerald-500/35 text-emerald-200'
              : cloudDispatchStatus.type === 'missing_token'
                ? 'bg-amber-950/35 border-amber-500/35 text-amber-200'
                : 'bg-red-950/35 border-red-500/35 text-red-200'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            {cloudDispatchStatus.type === 'success' ? (
              isCloudSearching ? (
                <Loader2 className="w-4 h-4 text-emerald-400 animate-spin shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              )
            ) : (
              <AlertTriangle
                className={`w-4 h-4 shrink-0 ${
                  cloudDispatchStatus.type === 'missing_token'
                    ? 'text-amber-400'
                    : 'text-red-400'
                }`}
              />
            )}
            <span className="leading-relaxed">{cloudDispatchStatus.message}</span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {cloudDispatchStatus.type === 'missing_token' && (
              <button
                type="button"
                onClick={onGoToSettings}
                className="px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 font-semibold text-xs cursor-pointer whitespace-nowrap"
              >
                Ir para Configurações
              </button>
            )}
            <button
              type="button"
              onClick={onDismissCloudStatus}
              aria-label="Fechar aviso"
              className="p-1 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* 3. Compact 4-Column Metric Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#131a29] border border-slate-800/90 rounded-xl p-4 space-y-1.5">
          <div className="text-xs text-slate-400">Vagas hoje</div>
          <div className="text-2xl font-bold text-white tabular-nums">
            {vagasHojeCount}
          </div>
        </div>

        <div className="bg-[#131a29] border border-slate-800/90 rounded-xl p-4 space-y-1.5">
          <div className="text-xs text-slate-400">Tempo ativo</div>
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
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-white tabular-nums">
            Vagas Encontradas ({oportunidades.length})
          </h2>

          {oportunidades.length > 0 && (
            <div className="flex items-center gap-2">
              {!confirmClear ? (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  disabled={isClearingOpportunities}
                  className="text-xs text-slate-400 hover:text-red-400 inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                  title="Excluir todas as vagas da lista"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{isClearingOpportunities ? 'Limpando...' : 'Limpar lista'}</span>
                </button>
              ) : (
                <div className="flex items-center gap-2 bg-[#0b101b] border border-slate-800 px-2 py-1 rounded-lg">
                  <span className="text-xs text-slate-300">Confirmar exclusão de todas?</span>
                  <button
                    type="button"
                    onClick={() => {
                      onClearAllOpportunities();
                      setConfirmClear(false);
                    }}
                    className="text-xs font-semibold text-red-400 hover:text-red-300 cursor-pointer"
                  >
                    Sim, limpar
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="text-xs text-slate-400 hover:text-slate-200 cursor-pointer"
                  >
                    Cancelar
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {oportunidades.length === 0 ? (
          <div className="bg-[#131a29] border border-slate-800/90 rounded-xl p-10 text-center space-y-2.5">
            <div className="w-10 h-10 rounded-xl bg-slate-800/80 border border-slate-700/70 flex items-center justify-center mx-auto text-slate-400">
              <Compass className="w-5 h-5" />
            </div>
            <div className="text-sm font-semibold text-slate-200">
              Nenhuma vaga encontrada por enquanto. Clique em Ativar Busca para começar.
            </div>
            <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
              {radarConfig.ativo
                ? 'A busca está ativa e monitorando novas vagas em tempo real.'
                : 'Clique no botão "Ativar Busca" para começar o monitoramento automático de novas oportunidades.'}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {oportunidades.map((op) => {
              const isExpanded = expandedId === op.id;
              const promptCopyKey = `${op.id}-prompt`;
              const proposalCopyKey = `${op.id}-proposal`;
              const htmlPromptCopyKey = `${op.id}-html-prompt`;
              const enrichedProposal = buildEnrichedProposal(op);
              const htmlPrototypePrompt = buildHtmlPrototypePrompt(op);

              return (
                <div
                  key={op.id}
                  className={`rounded-xl border transition-all ${
                    isExpanded
                      ? 'bg-[#131a29] border-indigo-500/60 shadow-[0_0_24px_rgba(99,102,241,0.12)]'
                      : 'bg-[#131a29] border-slate-800/90 hover:border-slate-700'
                  }`}
                >
                  {/* Collapsed Header Row */}
                  <div className="w-full px-5 py-4 flex items-center justify-between gap-4">
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : op.id)}
                      aria-expanded={isExpanded}
                      className="flex-1 min-w-0 text-left cursor-pointer"
                    >
                      <span className="text-sm font-semibold text-white truncate block">
                        {op.titulo || 'Vaga sem título'}
                      </span>
                      {op.ajusteComplexidade?.aplicado && (
                        <span className="text-[11px] text-indigo-300/90 truncate block mt-0.5">
                          {op.ajusteComplexidade.motivo}
                        </span>
                      )}
                    </button>

                    <div className="flex items-center gap-3 shrink-0">
                      {op.propostaPendente && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-medium bg-amber-500/15 text-amber-300 border border-amber-500/30 whitespace-nowrap">
                          <AlertTriangle className="w-3 h-3 text-amber-400 shrink-0" />
                          <span>Proposta pendente</span>
                        </span>
                      )}
                      <span className="px-2.5 py-0.5 rounded-md text-xs font-medium bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                        {op.plataforma || '99Freelas'}
                      </span>
                      <span className="text-xs text-slate-400 tabular-nums whitespace-nowrap">
                        {formatRelativeTime(op.criadoEm)}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteOpportunity(op.id);
                        }}
                        title="Remover vaga"
                        className="text-slate-500 hover:text-red-400 p-1 cursor-pointer transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : op.id)}
                        className="text-slate-400 hover:text-white cursor-pointer p-0.5"
                      >
                        {isExpanded ? (
                          <ChevronDown className="w-4 h-4 text-slate-400" />
                        ) : (
                          <ChevronRight className="w-4 h-4 text-slate-400" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Expanded Details Panel */}
                  {isExpanded && (
                    <div className="px-5 pb-5 pt-1 space-y-4">
                      {/* Top Row: Valor Sugerido, Prazo, Ver vaga original */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div className="bg-[#0b101b] border border-slate-800/90 rounded-lg p-3.5 space-y-1">
                          <div className="text-xs text-slate-400">Valor Sugerido</div>
                          <div className="text-lg font-bold text-white tabular-nums">
                            {formatBRL(Number(op.valorSugerido) || 0)}
                          </div>
                          {op.ajusteComplexidade?.aplicado && (
                            <div className="text-[11px] text-indigo-300/90 tabular-nums">
                              {op.valorBase && op.valorBase > 0
                                ? `Base ${formatBRL(op.valorBase)} (+${op.ajusteComplexidade.percentualAcrescimo}%${
                                    op.ajusteComplexidade.pisoAplicado ? ' · piso R$ 650' : ''
                                  })`
                                : 'Piso mínimo sugerido (R$ 650)'}
                            </div>
                          )}
                        </div>

                        <div className="bg-[#0b101b] border border-slate-800/90 rounded-lg p-3.5 space-y-1">
                          <div className="text-xs text-slate-400">Prazo</div>
                          <div className="text-lg font-bold text-white">
                            {op.prazo || 'A combinar'}
                          </div>
                          {op.ajusteComplexidade?.aplicado &&
                            op.prazoBase &&
                            op.prazoBase !== op.prazo && (
                              <div className="text-[11px] text-slate-400">
                                Prazo inicial: {op.prazoBase}
                              </div>
                            )}
                        </div>

                        <div className="bg-[#0b101b] border border-slate-800/90 rounded-lg p-3.5 flex items-center justify-center">
                          <a
                            href={formatSafeUrl(op.link)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-[#161e2e] hover:bg-[#1e293b] border border-slate-700/80 text-xs font-medium text-slate-100 transition-colors whitespace-nowrap"
                          >
                            <ExternalLink className="w-3.5 h-3.5 text-slate-300" />
                            <span>Ver vaga original</span>
                          </a>
                        </div>
                      </div>

                      {op.ajusteComplexidade?.aplicado && (
                        <div className="bg-indigo-950/30 border border-indigo-500/25 rounded-lg px-3.5 py-2.5 text-xs text-indigo-200 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <SlidersHorizontal className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                            <span>
                              <strong className="font-semibold text-indigo-100">
                                Ajuste de complexidade:
                              </strong>{' '}
                              {op.ajusteComplexidade.motivo}.
                            </span>
                          </div>
                          {op.ajusteComplexidade.fatores.length > 0 && (
                            <span className="text-[11px] text-indigo-300/90 whitespace-nowrap">
                              {op.ajusteComplexidade.fatores.join(' · ')}
                            </span>
                          )}
                        </div>
                      )}

                      {/* Bottom Row: 2 Columns (Roteiro do Projeto + Texto da Proposta) */}
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        {/* Left Column: Roteiro do Projeto */}
                        <div className="bg-[#0b101b] border border-slate-800/90 rounded-xl p-4 space-y-3">
                          <div className="text-xs font-semibold text-slate-200">
                            Roteiro do Projeto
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
                                <span>Copiar Roteiro</span>
                              </>
                            )}
                          </button>
                        </div>

                        {/* Right Column: Texto da Proposta */}
                        <div className="bg-[#0b101b] border border-slate-800/90 rounded-xl p-4 space-y-3 flex flex-col">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-slate-200">
                              Texto da Proposta
                            </span>
                            {op.propostaPendente && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-amber-500/15 text-amber-300 border border-amber-500/30">
                                <AlertTriangle className="w-3 h-3 text-amber-400" />
                                <span>Proposta pendente</span>
                              </span>
                            )}
                          </div>

                          {op.propostaPendente ? (
                            <div className="flex-1 bg-amber-950/30 border border-amber-500/30 rounded-lg p-3.5 space-y-2 text-xs">
                              <div className="flex items-center gap-2 font-semibold text-amber-300">
                                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                                <span>A proposta automática não pôde ser gerada</span>
                              </div>
                              <p className="text-amber-200/80 leading-relaxed">
                                Esta vaga foi salva para você não perder a oportunidade. Abra o link da vaga para enviar sua proposta manualmente.
                              </p>
                              {op.erroProposta && (
                                <div className="mt-2 pt-2 border-t border-amber-500/20">
                                  <div className="text-[11px] font-medium text-amber-300/90 mb-1">
                                    Motivo técnico:
                                  </div>
                                  <pre className="text-[11px] font-mono text-amber-100/90 bg-[#070a12] border border-amber-500/20 rounded p-2 whitespace-pre-wrap break-words">
                                    {op.erroProposta}
                                  </pre>
                                </div>
                              )}
                            </div>
                          ) : (
                            <>
                              <textarea
                                readOnly
                                rows={5}
                                value={enrichedProposal}
                                className="w-full bg-[#070a12] border border-slate-800 rounded-lg p-3 text-xs text-slate-300 leading-relaxed resize-none focus:outline-none"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  handleCopy(proposalCopyKey, enrichedProposal)
                                }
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
                            </>
                          )}
                        </div>
                      </div>

                      {/* Prompt para Protótipo HTML */}
                      <div className="bg-[#0b101b] border border-slate-800/90 rounded-xl p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
                            <Code2 className="w-4 h-4 text-indigo-400" />
                            <span>Prompt para Protótipo HTML</span>
                          </div>
                          <span className="text-[11px] text-slate-400">
                            Página HTML única com visual dark dashboard e dados simulados
                          </span>
                        </div>
                        <textarea
                          readOnly
                          rows={6}
                          value={htmlPrototypePrompt}
                          className="w-full bg-[#070a12] border border-slate-800 rounded-lg p-3 text-xs font-mono text-slate-300 leading-relaxed resize-none focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleCopy(htmlPromptCopyKey, htmlPrototypePrompt)}
                          className="w-full inline-flex items-center justify-center gap-2 py-2 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/40 text-xs font-medium text-indigo-100 transition-colors cursor-pointer"
                        >
                          {copiedKey === htmlPromptCopyKey ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                              <span className="text-emerald-400">Copiado!</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5 text-indigo-300" />
                              <span>Copiar Prompt HTML</span>
                            </>
                          )}
                        </button>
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

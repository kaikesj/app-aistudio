import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
} from 'firebase/firestore';
import {
  db,
  isFirebaseConfigured,
  handleFirestoreError,
  OperationType,
  signalStopRadarOnUnload,
  testConnection,
} from './firebase';
import {
  FreelancerProfile,
  OportunidadeFreela,
  PricingFactors,
  ProjectStatus,
  ProjectTask,
  RadarConfig,
} from './types';
import {
  DEFAULT_PRICING,
  DEFAULT_PROFILE,
  DEFAULT_RADAR_CONFIG,
  getStoredPricing,
  getStoredProfile,
  getStoredProjects,
  getStoredRadarConfig,
  getStoredSoundEnabled,
  saveStoredPricing,
  saveStoredProfile,
  saveStoredProjects,
  saveStoredRadarConfig,
  saveStoredSoundEnabled,
} from './utils/storage';
import { INITIAL_PROJECTS } from './data/presets';
import { playSubtleNotificationChime } from './utils/sound';
import { Sidebar, NavTab } from './components/Sidebar';
import { RadarView } from './components/RadarView';
import { ProjectsFinanceView } from './components/ProjectsFinanceView';
import { FiltersProfileView } from './components/FiltersProfileView';
import { NegotiationBot } from './components/NegotiationBot';
import { ProfileSettings } from './components/ProfileSettings';

export function App() {
  const [currentTab, setCurrentTab] = useState<NavTab>('radar');

  // Persisted local preferences & secondary tabs
  const [profile, setProfile] = useState<FreelancerProfile>(getStoredProfile);
  const [projects, setProjects] = useState<ProjectTask[]>(getStoredProjects);
  const [pricing, setPricing] = useState<PricingFactors>(getStoredPricing);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(getStoredSoundEnabled);
  const [importMessage, setImportMessage] = useState<string | null>(null);

  // Real-time Firestore state
  const [radarConfig, setRadarConfig] = useState<RadarConfig>(getStoredRadarConfig);
  const [oportunidades, setOportunidades] = useState<OportunidadeFreela[]>([]);
  const [firestoreError, setFirestoreError] = useState<string | null>(null);
  const [isSavingConfig, setIsSavingConfig] = useState(false);

  // Loop timers
  const [loopElapsedSeconds, setLoopElapsedSeconds] = useState(0);
  const [countdownSeconds, setCountdownSeconds] = useState(radarConfig.intervaloSegundos || 30);

  // Browser notification permission state
  const [notificationPermission, setNotificationPermission] = useState<
    NotificationPermission | 'unsupported'
  >(() => (typeof Notification === 'undefined' ? 'unsupported' : Notification.permission));

  // Track seen opportunity IDs so initial load doesn't spam notifications
  const initialSnapshotDoneRef = useRef(false);
  const seenIdsRef = useRef<Set<string>>(new Set());
  const radarConfigRef = useRef(radarConfig);
  const soundEnabledRef = useRef(soundEnabled);

  useEffect(() => {
    radarConfigRef.current = radarConfig;
    saveStoredRadarConfig(radarConfig);
  }, [radarConfig]);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
    saveStoredSoundEnabled(soundEnabled);
  }, [soundEnabled]);

  useEffect(() => {
    saveStoredProfile(profile);
  }, [profile]);

  useEffect(() => {
    saveStoredProjects(projects);
  }, [projects]);

  useEffect(() => {
    saveStoredPricing(pricing);
  }, [pricing]);

  // Write config_bot/radar helper
  const persistRadarConfig = useCallback(async (nextConfig: RadarConfig) => {
    setRadarConfig(nextConfig);
    if (!db) return;

    setIsSavingConfig(true);
    try {
      await setDoc(doc(db, 'config_bot', 'radar'), nextConfig, { merge: true });
      setFirestoreError(null);
    } catch (error) {
      const info = handleFirestoreError(error, OperationType.WRITE, 'config_bot/radar');
      setFirestoreError(info.error);
    } finally {
      setIsSavingConfig(false);
    }
  }, []);

  // Test Firestore connection at boot
  useEffect(() => {
    if (!isFirebaseConfigured) return;
    testConnection().then((res) => {
      if (!res.ok && res.error) {
        setFirestoreError(res.error);
      }
    });
  }, []);

  // Subscribe to config_bot/radar in real time
  useEffect(() => {
    if (!db) return;
    const configRef = doc(db, 'config_bot', 'radar');
    const unsubscribe = onSnapshot(
      configRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as Partial<RadarConfig>;
          setRadarConfig((prev) => ({
            ativo: typeof data.ativo === 'boolean' ? data.ativo : prev.ativo,
            intervaloSegundos:
              typeof data.intervaloSegundos === 'number' && data.intervaloSegundos > 0
                ? data.intervaloSegundos
                : prev.intervaloSegundos,
            pararAoEncontrarUm:
              typeof data.pararAoEncontrarUm === 'boolean'
                ? data.pararAoEncontrarUm
                : prev.pararAoEncontrarUm,
            palavrasChave: Array.isArray(data.palavrasChave) ? data.palavrasChave : prev.palavrasChave,
            palavrasExcluidas: Array.isArray(data.palavrasExcluidas)
              ? data.palavrasExcluidas
              : prev.palavrasExcluidas,
            perfilBase: typeof data.perfilBase === 'string' ? data.perfilBase : prev.perfilBase,
          }));
        }
      },
      (error) => {
        const info = handleFirestoreError(error, OperationType.GET, 'config_bot/radar');
        setFirestoreError(info.error);
      }
    );
    return unsubscribe;
  }, []);

  // Trigger browser notification + optional sound + auto-stop when new opportunity arrives
  const handleNewOpportunitiesDetected = useCallback(
    (newItems: OportunidadeFreela[]) => {
      if (newItems.length === 0) return;

      const latest = newItems[0];
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        try {
          new Notification('Nova oportunidade encontrada!', {
            body: `${latest.titulo} (${latest.plataforma || '99Freelas'})`,
            tag: latest.id,
          });
        } catch {
          // Ignore Notification constructor errors in restricted frames
        }
      }

      if (soundEnabledRef.current) {
        playSubtleNotificationChime();
      }

      if (radarConfigRef.current.pararAoEncontrarUm && radarConfigRef.current.ativo) {
        const stoppedConfig: RadarConfig = { ...radarConfigRef.current, ativo: false };
        setTimeout(() => {
          persistRadarConfig(stoppedConfig);
        }, 0);
      }
    },
    [persistRadarConfig]
  );

  // Subscribe to oportunidades_freela collection in real time
  useEffect(() => {
    if (!db) return;

    const oportunidadesQuery = query(
      collection(db, 'oportunidades_freela'),
      orderBy('criadoEm', 'desc'),
      limit(100)
    );

    const unsubscribe = onSnapshot(
      oportunidadesQuery,
      (snapshot) => {
        const list: OportunidadeFreela[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            titulo: String(d.titulo || ''),
            plataforma: String(d.plataforma || '99Freelas'),
            link: String(d.link || ''),
            valorSugerido: Number(d.valorSugerido) || 0,
            prazo: String(d.prazo || ''),
            promptAiStudio: String(d.promptAiStudio || ''),
            propostaCliente: String(d.propostaCliente || ''),
            criadoEm: d.criadoEm,
          };
        });

        if (!initialSnapshotDoneRef.current) {
          list.forEach((item) => seenIdsRef.current.add(item.id));
          initialSnapshotDoneRef.current = true;
        } else {
          const newlyAdded = list.filter((item) => !seenIdsRef.current.has(item.id));
          list.forEach((item) => seenIdsRef.current.add(item.id));
          if (newlyAdded.length > 0 && radarConfigRef.current.ativo) {
            handleNewOpportunitiesDetected(newlyAdded);
          }
        }

        setOportunidades(list);
        setFirestoreError(null);
      },
      (error) => {
        const info = handleFirestoreError(error, OperationType.LIST, 'oportunidades_freela');
        setFirestoreError(info.error);
      }
    );

    return unsubscribe;
  }, [handleNewOpportunitiesDetected]);

  // Loop stopwatch and countdown timer
  useEffect(() => {
    if (!radarConfig.ativo) {
      setLoopElapsedSeconds(0);
      setCountdownSeconds(radarConfig.intervaloSegundos || 30);
      return;
    }

    setCountdownSeconds(radarConfig.intervaloSegundos || 30);

    const timer = window.setInterval(() => {
      setLoopElapsedSeconds((prev) => prev + 1);
      setCountdownSeconds((prev) => {
        if (prev <= 1) {
          return radarConfigRef.current.intervaloSegundos || 30;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [radarConfig.ativo, radarConfig.intervaloSegundos]);

  // Stop loop automatically in Firestore if browser tab/window closes
  useEffect(() => {
    const handleUnload = () => {
      if (!radarConfigRef.current.ativo) return;
      if (db) {
        setDoc(doc(db, 'config_bot', 'radar'), { ativo: false }, { merge: true }).catch(() => {});
      }
      signalStopRadarOnUnload();
    };

    window.addEventListener('beforeunload', handleUnload);
    window.addEventListener('pagehide', handleUnload);
    return () => {
      window.removeEventListener('beforeunload', handleUnload);
      window.removeEventListener('pagehide', handleUnload);
    };
  }, []);

  // Radar handlers
  const handleToggleLoop = async () => {
    const nextActive = !radarConfig.ativo;
    if (nextActive && typeof Notification !== 'undefined' && Notification.permission === 'default') {
      Notification.requestPermission()
        .then((perm) => setNotificationPermission(perm))
        .catch(() => {});
    }
    await persistRadarConfig({
      ...radarConfig,
      ativo: nextActive,
    });
  };

  const handleUpdateInterval = (intervaloSegundos: number) => {
    const safeSeconds = Math.max(5, intervaloSegundos);
    setCountdownSeconds(safeSeconds);
    persistRadarConfig({
      ...radarConfig,
      intervaloSegundos: safeSeconds,
    });
  };

  const handleToggleStopOnFirst = () => {
    persistRadarConfig({
      ...radarConfig,
      pararAoEncontrarUm: !radarConfig.pararAoEncontrarUm,
    });
  };

  const handleRequestNotifications = () => {
    if (typeof Notification === 'undefined') {
      setNotificationPermission('unsupported');
      return;
    }
    Notification.requestPermission()
      .then((perm) => {
        setNotificationPermission(perm);
        if (perm === 'granted') {
          new Notification('FreelanceBot', {
            body: 'Notificações do Radar de Oportunidades ativadas!',
          });
        }
      })
      .catch(() => {});
  };

  const handleSaveRadarFilters = async (
    updates: Pick<RadarConfig, 'palavrasChave' | 'palavrasExcluidas' | 'perfilBase'>
  ) => {
    await persistRadarConfig({
      ...radarConfig,
      ...updates,
    });
  };

  // Secondary tabs handlers
  const handleAddProject = (newProject: ProjectTask) => {
    setProjects([newProject, ...projects]);
  };

  const handleUpdateProjectStatus = (id: string, newStatus: ProjectStatus) => {
    setProjects(projects.map((p) => (p.id === id ? { ...p, status: newStatus } : p)));
  };

  const handleDeleteProject = (id: string) => {
    setProjects(projects.filter((p) => p.id !== id));
  };

  const handleExportData = () => {
    const backupData = {
      profile,
      projects,
      pricing,
      radarConfig,
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `freelancebot-backup-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportData = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (parsed.profile) setProfile(parsed.profile);
        if (parsed.projects) setProjects(parsed.projects);
        if (parsed.pricing) setPricing(parsed.pricing);
        if (parsed.radarConfig) persistRadarConfig(parsed.radarConfig);
        setImportMessage('Backup restaurado com sucesso.');
      } catch {
        setImportMessage('Arquivo inválido. Selecione um JSON válido.');
      }
      setTimeout(() => setImportMessage(null), 4000);
    };
    reader.readAsText(file);
  };

  const handleResetData = () => {
    localStorage.clear();
    setProfile(DEFAULT_PROFILE);
    setProjects(INITIAL_PROJECTS);
    setPricing(DEFAULT_PRICING);
    persistRadarConfig(DEFAULT_RADAR_CONFIG);
    setImportMessage('Dados padrão restaurados.');
    setTimeout(() => setImportMessage(null), 3000);
  };

  return (
    <div className="min-h-screen bg-[#0b101b] text-slate-100 flex flex-col lg:flex-row font-sans">
      <Sidebar currentTab={currentTab} onSelectTab={setCurrentTab} profile={profile} />

      <main className="flex-1 min-w-0 px-4 sm:px-8 py-6 sm:py-8">
        <div className="max-w-6xl mx-auto">
          {currentTab === 'radar' && (
            <RadarView
              oportunidades={oportunidades}
              radarConfig={radarConfig}
              isFirebaseConfigured={isFirebaseConfigured}
              firestoreError={firestoreError}
              isSavingConfig={isSavingConfig}
              loopElapsedSeconds={loopElapsedSeconds}
              countdownSeconds={countdownSeconds}
              notificationPermission={notificationPermission}
              soundEnabled={soundEnabled}
              onToggleLoop={handleToggleLoop}
              onUpdateInterval={handleUpdateInterval}
              onToggleStopOnFirst={handleToggleStopOnFirst}
              onRequestNotifications={handleRequestNotifications}
              onToggleSound={() => setSoundEnabled((prev) => !prev)}
            />
          )}

          {currentTab === 'projetos' && (
            <ProjectsFinanceView
              projects={projects}
              onAddProject={handleAddProject}
              onUpdateProjectStatus={handleUpdateProjectStatus}
              onDeleteProject={handleDeleteProject}
            />
          )}

          {currentTab === 'filtros' && (
            <FiltersProfileView
              radarConfig={radarConfig}
              pricing={pricing}
              onSaveRadarFilters={handleSaveRadarFilters}
              onSavePricing={setPricing}
            />
          )}

          {currentTab === 'mensagens' && <NegotiationBot profile={profile} />}

          {currentTab === 'configuracoes' && (
            <ProfileSettings
              profile={profile}
              isFirebaseConfigured={isFirebaseConfigured}
              soundEnabled={soundEnabled}
              notificationPermission={notificationPermission}
              onSaveProfile={setProfile}
              onToggleSound={() => setSoundEnabled((prev) => !prev)}
              onRequestNotifications={handleRequestNotifications}
              onExportData={handleExportData}
              onImportData={handleImportData}
              onResetData={handleResetData}
              importMessage={importMessage}
            />
          )}
        </div>
      </main>
    </div>
  );
}

export default App;

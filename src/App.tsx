import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  setDoc,
  writeBatch,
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
  DEFAULT_KEYWORDS,
  DEFAULT_PRICING,
  DEFAULT_PROFILE,
  DEFAULT_RADAR_CONFIG,
} from './utils/storage';
import {
  dispararRadarNuvem,
  getStoredGithubToken,
  saveStoredGithubToken,
} from './utils/cloudRadar';
import { estimateOpportunityComplexity } from './utils/complexityEstimator';
import { playSubtleNotificationChime } from './utils/sound';
import { Sidebar, NavTab } from './components/Sidebar';
import { RadarView } from './components/RadarView';
import { ProjectsFinanceView } from './components/ProjectsFinanceView';
import { FiltersProfileView } from './components/FiltersProfileView';
import { NegotiationBot } from './components/NegotiationBot';
import { ProfileSettings } from './components/ProfileSettings';

export function App() {
  const [currentTab, setCurrentTab] = useState<NavTab>('radar');

  // Firestore real-time state
  const [profile, setProfile] = useState<FreelancerProfile>(DEFAULT_PROFILE);
  const [projects, setProjects] = useState<ProjectTask[]>([]);
  const [pricing, setPricing] = useState<PricingFactors>(DEFAULT_PRICING);
  const [radarConfig, setRadarConfig] = useState<RadarConfig>(() => ({
    ...DEFAULT_RADAR_CONFIG,
    githubToken: getStoredGithubToken(),
  }));
  const [oportunidades, setOportunidades] = useState<OportunidadeFreela[]>([]);

  // UI state
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [firestoreErrors, setFirestoreErrors] = useState<{
    connection?: string | null;
    radar?: string | null;
    oportunidades?: string | null;
    projetos?: string | null;
  }>({});
  const [isSavingConfig, setIsSavingConfig] = useState(false);
  const [isClearingOpportunities, setIsClearingOpportunities] = useState(false);

  const setScopedFirestoreError = useCallback(
    (scope: 'connection' | 'radar' | 'oportunidades' | 'projetos', error: string | null) => {
      setFirestoreErrors((prev) => {
        if (prev[scope] === error) return prev;
        return { ...prev, [scope]: error };
      });
    },
    []
  );

  const firestoreError =
    firestoreErrors.connection ||
    firestoreErrors.radar ||
    firestoreErrors.oportunidades ||
    firestoreErrors.projetos ||
    null;

  // Cloud GitHub Actions dispatch state
  const [isCloudSearching, setIsCloudSearching] = useState(false);
  const [cloudWaitSeconds, setCloudWaitSeconds] = useState(0);
  const [cloudDispatchStatus, setCloudDispatchStatus] = useState<{
    type: 'success' | 'error' | 'missing_token';
    message: string;
  } | null>(null);

  // Loop timers
  const [loopElapsedSeconds, setLoopElapsedSeconds] = useState(0);
  const [countdownSeconds, setCountdownSeconds] = useState(DEFAULT_RADAR_CONFIG.intervaloSegundos || 30);

  // Browser notification permission state
  const [notificationPermission, setNotificationPermission] = useState<
    NotificationPermission | 'unsupported'
  >(() => (typeof Notification === 'undefined' ? 'unsupported' : Notification.permission));

  // Refs for tracking seen opportunities and closures
  const initialSnapshotDoneRef = useRef(false);
  const seenIdsRef = useRef<Set<string>>(new Set());
  const radarConfigRef = useRef(radarConfig);
  const soundEnabledRef = useRef(soundEnabled);

  useEffect(() => {
    radarConfigRef.current = radarConfig;
  }, [radarConfig]);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  // Test Firestore connection on mount
  useEffect(() => {
    if (!isFirebaseConfigured) return;
    testConnection().then((res) => {
      if (!res.ok && res.error) {
        setScopedFirestoreError('connection', res.error);
      } else {
        setScopedFirestoreError('connection', null);
      }
    });
  }, [setScopedFirestoreError]);

  // 1. Subscribe to config_bot/radar and auto-initialize if not existing
  useEffect(() => {
    if (!db) return;
    const configDocRef = doc(db, 'config_bot', 'radar');

    // Check if doc exists; if not, initialize with default empty values
    getDoc(configDocRef)
      .then((snap) => {
        if (!snap.exists()) {
          setDoc(configDocRef, DEFAULT_RADAR_CONFIG, { merge: true }).catch(() => {});
        }
      })
      .catch((err) => {
        handleFirestoreError(err, OperationType.GET, 'config_bot/radar');
      });

    const unsubscribe = onSnapshot(
      configDocRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          const hasKeywords = Array.isArray(data.palavrasChave) && data.palavrasChave.length > 0;
          const resolvedKeywords = hasKeywords ? data.palavrasChave : DEFAULT_KEYWORDS;

          // If palavrasChave was empty in Firestore, persist DEFAULT_KEYWORDS
          if (!hasKeywords) {
            setDoc(configDocRef, { palavrasChave: DEFAULT_KEYWORDS }, { merge: true }).catch(() => {});
          }

          // If maxPropostas was missing in Firestore, persist default 95
          if (typeof data.maxPropostas !== 'number') {
            setDoc(configDocRef, { maxPropostas: 95 }, { merge: true }).catch(() => {});
          }

          const firestoreGithubToken =
            typeof data.githubToken === 'string' ? data.githubToken.trim() : '';
          const resolvedGithubToken = firestoreGithubToken || getStoredGithubToken();

          if (firestoreGithubToken) {
            saveStoredGithubToken(firestoreGithubToken);
          }

          setRadarConfig({
            ativo: typeof data.ativo === 'boolean' ? data.ativo : false,
            intervaloSegundos:
              typeof data.intervaloSegundos === 'number' && data.intervaloSegundos > 0
                ? data.intervaloSegundos
                : 30,
            pararAoEncontrarUm:
              typeof data.pararAoEncontrarUm === 'boolean' ? data.pararAoEncontrarUm : true,
            maxPropostas:
              typeof data.maxPropostas === 'number' && data.maxPropostas > 0
                ? data.maxPropostas
                : 95,
            palavrasChave: resolvedKeywords,
            palavrasExcluidas: Array.isArray(data.palavrasExcluidas) ? data.palavrasExcluidas : [],
            perfilBase: typeof data.perfilBase === 'string' ? data.perfilBase : '',
            githubToken: resolvedGithubToken,
          });

          if (data.pricing) {
            setPricing((prev) => ({
              ...prev,
              ...data.pricing,
            }));
          }
          setScopedFirestoreError('radar', null);
        }
      },
      (error) => {
        const info = handleFirestoreError(error, OperationType.GET, 'config_bot/radar');
        setScopedFirestoreError('radar', info.error);
      }
    );

    return unsubscribe;
  }, [setScopedFirestoreError]);

  // 2. Subscribe to config_bot/perfil and auto-initialize if not existing
  useEffect(() => {
    if (!db) return;
    const perfilDocRef = doc(db, 'config_bot', 'perfil');

    getDoc(perfilDocRef)
      .then((snap) => {
        if (!snap.exists()) {
          setDoc(perfilDocRef, DEFAULT_PROFILE, { merge: true }).catch(() => {});
        }
      })
      .catch(() => {});

    const unsubscribe = onSnapshot(
      perfilDocRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as FreelancerProfile;
          setProfile({
            name: data.name || DEFAULT_PROFILE.name,
            role: data.role || DEFAULT_PROFILE.role,
            email: data.email || DEFAULT_PROFILE.email,
            phone: data.phone || '',
            cnpjCpf: data.cnpjCpf || '',
            pixKey: data.pixKey || '',
            pixType: data.pixType || 'email',
            bankName: data.bankName || '',
            baseHourlyRate: Number(data.baseHourlyRate) || 0,
          });
        }
      },
      () => {
        // Fallback silently to in-memory profile if permissions restricted
      }
    );

    return unsubscribe;
  }, []);

  // 3. Helper to update config_bot/radar exclusively on Firestore
  const persistRadarConfig = useCallback(async (nextConfig: Partial<RadarConfig>) => {
    if (!db) return;
    setIsSavingConfig(true);
    try {
      await setDoc(doc(db, 'config_bot', 'radar'), nextConfig, { merge: true });
      setScopedFirestoreError('radar', null);
    } catch (error) {
      const info = handleFirestoreError(error, OperationType.WRITE, 'config_bot/radar');
      setScopedFirestoreError('radar', info.error);
    } finally {
      setIsSavingConfig(false);
    }
  }, []);

  // 4. Trigger browser notification + sound + auto-stop when a new opportunity enters Firestore
  const handleNewOpportunitiesDetected = useCallback(
    (newItems: OportunidadeFreela[]) => {
      if (newItems.length === 0) return;

      const latest = newItems[0];
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        try {
          new Notification('Nova vaga encontrada!', {
            body: `${latest.titulo} (${latest.plataforma || '99Freelas'})`,
            tag: latest.id,
          });
        } catch {
          // Ignore Notification constructor restrictions in some browsers/sandboxes
        }
      }

      if (soundEnabledRef.current) {
        playSubtleNotificationChime();
      }

      if (radarConfigRef.current.pararAoEncontrarUm && radarConfigRef.current.ativo) {
        setTimeout(() => {
          persistRadarConfig({ ativo: false });
        }, 0);
      }
    },
    [persistRadarConfig]
  );

  // 5. Subscribe to oportunidades_freela collection in real time
  useEffect(() => {
    if (!db) return;

    const oportunidadesQuery = query(
      collection(db, 'oportunidades_freela'),
      limit(100)
    );

    const unsubscribe = onSnapshot(
      oportunidadesQuery,
      (snapshot) => {
        const list: OportunidadeFreela[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data();
          const rawPlataforma = String(d.fonte || d.plataforma || '99Freelas');
          const plataformaLabel =
            rawPlataforma.toLowerCase() === '99freelas' ? '99Freelas' : rawPlataforma;
          const resolvedProposta = String(d.propostaGerada || d.propostaCliente || '');
          const titulo = String(d.titulo || '');
          const promptAiStudio = String(d.promptAiStudio || d.descricao || '');
          const combinedDescription = [d.descricao, d.promptAiStudio]
            .map((part) => String(part || '').trim())
            .filter(Boolean)
            .join(' ');
          const estimate = estimateOpportunityComplexity({
            titulo,
            descricao: combinedDescription,
            valorBase: Number(d.valorSugerido) || 0,
            prazoBase: String(d.prazo || ''),
            prazoDiasBase: typeof d.prazoDias === 'number' ? d.prazoDias : undefined,
          });
          return {
            id: docSnap.id,
            titulo,
            plataforma: plataformaLabel,
            link: String(d.url || d.link || ''),
            valorSugerido: estimate.valorSugerido,
            valorBase: estimate.valorBase,
            prazo: estimate.prazo,
            prazoBase: estimate.prazoBase,
            ajusteComplexidade: estimate.ajusteComplexidade,
            promptAiStudio,
            propostaCliente: resolvedProposta,
            propostaGerada: resolvedProposta,
            propostaPendente: Boolean(d.propostaPendente),
            erroProposta: String(d.erroProposta || ''),
            propostas: typeof d.propostas === 'number' ? d.propostas : undefined,
            criadoEm: d.criadoEm || d.capturadoEm || d.publicadoEm || d.atualizadoEm,
          };
        });

        // Ensure order descending by date even if index not created
        list.sort((a, b) => {
          const parseMs = (val: any) => {
            if (!val) return 0;
            if (typeof val === 'number') return val;
            if (val && typeof val.toDate === 'function') return val.toDate().getTime();
            if (val && typeof val.toMillis === 'function') return val.toMillis();
            const d = new Date(val);
            return Number.isNaN(d.getTime()) ? 0 : d.getTime();
          };
          return parseMs(b.criadoEm) - parseMs(a.criadoEm);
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
        setScopedFirestoreError('oportunidades', null);
      },
      (error) => {
        const info = handleFirestoreError(error, OperationType.LIST, 'oportunidades_freela');
        setScopedFirestoreError('oportunidades', info.error);
      }
    );

    return unsubscribe;
  }, [handleNewOpportunitiesDetected, setScopedFirestoreError]);

  // 6. Subscribe to projetos_financeiro collection in real time
  useEffect(() => {
    if (!db) return;

    const projectsQuery = query(
      collection(db, 'projetos_financeiro'),
      limit(100)
    );
    const unsubscribe = onSnapshot(
      projectsQuery,
      (snapshot) => {
        const list: ProjectTask[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            title: String(d.title || ''),
            client: String(d.client || ''),
            value: Number(d.value) || 0,
            status: (d.status as ProjectStatus) || 'in_progress',
            deadline: String(d.deadline || ''),
            category: String(d.category || 'Geral'),
            notes: String(d.notes || ''),
            createdAt: String(d.createdAt || ''),
          };
        });

        // Sort by createdAt descending
        list.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());

        setProjects(list);
        setScopedFirestoreError('projetos', null);
      },
      (error) => {
        const info = handleFirestoreError(error, OperationType.LIST, 'projetos_financeiro');
        setScopedFirestoreError('projetos', info.error);
      }
    );

    return unsubscribe;
  }, [setScopedFirestoreError]);

  // 7. Loop stopwatch and countdown timer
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

  // Countdown while cloud workflow executes (~30s)
  useEffect(() => {
    if (cloudWaitSeconds <= 0) return;

    const timer = window.setInterval(() => {
      setCloudWaitSeconds((prev) => {
        if (prev <= 1) {
          setIsCloudSearching(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [cloudWaitSeconds]);

  // 8. Stop local loop automatically in Firestore if browser tab/window closes (skip when cloud token is configured)
  useEffect(() => {
    const handleUnload = () => {
      if (!radarConfigRef.current.ativo) return;
      if (radarConfigRef.current.githubToken || getStoredGithubToken()) return;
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

  const triggerCloudRadarDispatch = async () => {
    setIsCloudSearching(true);
    setCloudWaitSeconds(0);
    setCloudDispatchStatus(null);

    const githubToken = (radarConfigRef.current.githubToken || getStoredGithubToken()).trim();
    const result = await dispararRadarNuvem(githubToken);
    if (result.ok) {
      setCloudDispatchStatus({ type: 'success', message: result.message });
      setCloudWaitSeconds(30);
    } else if (result.missingToken) {
      setIsCloudSearching(false);
      setCloudDispatchStatus({ type: 'missing_token', message: result.message });
    } else {
      setIsCloudSearching(false);
      setCloudDispatchStatus({ type: 'error', message: result.message });
    }
  };

  // Radar handlers
  const handleToggleLoop = async () => {
    const nextActive = !radarConfig.ativo;
    if (nextActive && typeof Notification !== 'undefined' && Notification.permission === 'default') {
      Notification.requestPermission()
        .then((perm) => setNotificationPermission(perm))
        .catch(() => {});
    }

    await persistRadarConfig({ ativo: nextActive });

    if (nextActive) {
      await triggerCloudRadarDispatch();
    } else {
      setIsCloudSearching(false);
      setCloudWaitSeconds(0);
    }
  };

  const handleSearchNow = async () => {
    if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
      Notification.requestPermission()
        .then((perm) => setNotificationPermission(perm))
        .catch(() => {});
    }
    await persistRadarConfig({ ativo: true });
    await triggerCloudRadarDispatch();
  };

  const handleUpdateInterval = async (intervaloSegundos: number) => {
    const safeSeconds = Math.max(5, intervaloSegundos);
    setCountdownSeconds(safeSeconds);
    await persistRadarConfig({ intervaloSegundos: safeSeconds });
  };

  const handleToggleStopOnFirst = async () => {
    await persistRadarConfig({ pararAoEncontrarUm: !radarConfig.pararAoEncontrarUm });
  };

  const handleUpdateMaxPropostas = async (maxPropostas: number) => {
    const safeMax = Math.max(1, maxPropostas || 10);
    await persistRadarConfig({ maxPropostas: safeMax });
  };

  const handleSaveGithubToken = async (token: string) => {
    const trimmed = token.trim();
    saveStoredGithubToken(trimmed);
    setRadarConfig((prev) => ({ ...prev, githubToken: trimmed }));
    await persistRadarConfig({ githubToken: trimmed });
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
          new Notification('Central Freela', {
            body: 'Alertas de novas vagas ativados com sucesso!',
          });
        }
      })
      .catch(() => {});
  };

  const handleSaveRadarFilters = async (updates: {
    palavrasChave: string[];
    palavrasExcluidas: string[];
    perfilBase: string;
    pricing: PricingFactors;
  }) => {
    setPricing(updates.pricing);
    await persistRadarConfig({
      palavrasChave: updates.palavrasChave,
      palavrasExcluidas: updates.palavrasExcluidas,
      perfilBase: updates.perfilBase,
      pricing: updates.pricing,
    });
  };

  const handleSaveProfile = async (updatedProfile: FreelancerProfile) => {
    setProfile(updatedProfile);
    const firestore = db;
    if (!firestore) return;
    try {
      await setDoc(doc(firestore, 'config_bot', 'perfil'), updatedProfile, { merge: true });
    } catch (error) {
      const info = handleFirestoreError(error, OperationType.WRITE, 'config_bot/perfil');
      setScopedFirestoreError('radar', info.error);
    }
  };

  // Delete single opportunity directly from Firestore
  const handleDeleteOpportunity = async (id: string) => {
    const firestore = db;
    if (!firestore) return;
    try {
      await deleteDoc(doc(firestore, 'oportunidades_freela', id));
    } catch (error) {
      const info = handleFirestoreError(error, OperationType.DELETE, `oportunidades_freela/${id}`);
      setScopedFirestoreError('oportunidades', info.error);
    }
  };

  // Clear all opportunities directly from Firestore
  const handleClearAllOpportunities = async () => {
    const firestore = db;
    if (!firestore || oportunidades.length === 0) return;
    setIsClearingOpportunities(true);
    try {
      const batch = writeBatch(firestore);
      oportunidades.forEach((op) => {
        batch.delete(doc(firestore, 'oportunidades_freela', op.id));
      });
      await batch.commit();
    } catch (error) {
      const info = handleFirestoreError(error, OperationType.DELETE, 'oportunidades_freela');
      setScopedFirestoreError('oportunidades', info.error);
    } finally {
      setIsClearingOpportunities(false);
    }
  };

  // Projects & Finance handlers directly with Firestore
  const handleAddProject = async (projectData: Omit<ProjectTask, 'id' | 'createdAt'>) => {
    const firestore = db;
    if (!firestore) return;
    try {
      await addDoc(collection(firestore, 'projetos_financeiro'), {
        ...projectData,
        createdAt: new Date().toISOString(),
      });
      setScopedFirestoreError('projetos', null);
    } catch (error) {
      const info = handleFirestoreError(error, OperationType.CREATE, 'projetos_financeiro');
      setScopedFirestoreError('projetos', info.error);
    }
  };

  const handleUpdateProjectStatus = async (id: string, newStatus: ProjectStatus) => {
    const firestore = db;
    if (!firestore) return;
    try {
      await setDoc(doc(firestore, 'projetos_financeiro', id), { status: newStatus }, { merge: true });
      setScopedFirestoreError('projetos', null);
    } catch (error) {
      const info = handleFirestoreError(error, OperationType.UPDATE, `projetos_financeiro/${id}`);
      setScopedFirestoreError('projetos', info.error);
    }
  };

  const handleDeleteProject = async (id: string) => {
    const firestore = db;
    if (!firestore) return;
    try {
      await deleteDoc(doc(firestore, 'projetos_financeiro', id));
      setScopedFirestoreError('projetos', null);
    } catch (error) {
      const info = handleFirestoreError(error, OperationType.DELETE, `projetos_financeiro/${id}`);
      setScopedFirestoreError('projetos', info.error);
    }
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
              isClearingOpportunities={isClearingOpportunities}
              isCloudSearching={isCloudSearching}
              cloudWaitSeconds={cloudWaitSeconds}
              cloudDispatchStatus={cloudDispatchStatus}
              loopElapsedSeconds={loopElapsedSeconds}
              countdownSeconds={countdownSeconds}
              notificationPermission={notificationPermission}
              soundEnabled={soundEnabled}
              onToggleLoop={handleToggleLoop}
              onSearchNow={handleSearchNow}
              onDismissCloudStatus={() => setCloudDispatchStatus(null)}
              onGoToSettings={() => setCurrentTab('configuracoes')}
              onUpdateInterval={handleUpdateInterval}
              onUpdateMaxPropostas={handleUpdateMaxPropostas}
              onToggleStopOnFirst={handleToggleStopOnFirst}
              onRequestNotifications={handleRequestNotifications}
              onToggleSound={() => setSoundEnabled((prev) => !prev)}
              onClearAllOpportunities={handleClearAllOpportunities}
              onDeleteOpportunity={handleDeleteOpportunity}
            />
          )}

          {currentTab === 'projetos' && (
            <ProjectsFinanceView
              projects={projects}
              firestoreError={firestoreErrors.projetos || firestoreErrors.connection || null}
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
            />
          )}

          {currentTab === 'mensagens' && <NegotiationBot profile={profile} />}

          {currentTab === 'configuracoes' && (
            <ProfileSettings
              profile={profile}
              githubToken={radarConfig.githubToken || ''}
              isFirebaseConfigured={isFirebaseConfigured}
              soundEnabled={soundEnabled}
              notificationPermission={notificationPermission}
              onSaveProfile={handleSaveProfile}
              onSaveGithubToken={handleSaveGithubToken}
              onToggleSound={() => setSoundEnabled((prev) => !prev)}
              onRequestNotifications={handleRequestNotifications}
            />
          )}
        </div>
      </main>
    </div>
  );
}

export default App;

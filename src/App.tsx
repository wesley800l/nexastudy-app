/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { 
  GraduationCap, 
  LayoutDashboard, 
  Timer, 
  Calendar, 
  MessageSquare, 
  ShieldAlert, 
  LogOut,
  Flame,
  Award,
  Zap,
  Sparkles,
  CheckCircle2,
  X,
  Bell,
  RefreshCw,
  Menu,
  Smartphone,
  Tablet,
  Monitor,
  ChevronLeft,
  ChevronRight
} from "lucide-react";
import { AppState, UserProfile, DayPlan, StudyTask, StudyLog, AppNotification } from "./types";
import { INITIAL_BADGES } from "./badges";
import Onboarding from "./components/Onboarding";
import logoSrc from "./assets/images/nexar_study_logo_1780142833600.png";
import Dashboard from "./components/Dashboard";
import PomodoroTimer from "./components/PomodoroTimer";
import Planner from "./components/Planner";
import EducationalAssistant from "./components/EducationalAssistant";
import FiscalCop from "./components/FiscalCop";
import NotificationCenter from "./components/NotificationCenter";
import Auth from "./components/Auth";
import { db, auth, isFirebaseReady, handleFirestoreError, OperationType, subscribeFirestoreError } from "./firebase";
import { onAuthStateChanged, signOut as firebaseSignOut } from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";

const LOCAL_STORAGE_KEY = "nexastudy_master_state_v1";

const DEFAULT_NOTIFICATIONS: AppNotification[] = [
  {
    id: "notif-1",
    title: "⚡ Pico de Foco Próximo",
    text: "Seu melhor horário de produtividade começa em 10 minutos. Prepare um copo d'água!",
    type: "produtividade",
    timestamp: "Agora",
    read: false
  },
  {
    id: "notif-2",
    title: "📊 Meta Semanal",
    text: "Você concluiu 85% da meta semanal. Vamos fechar com chave de ouro?",
    type: "progresso",
    timestamp: "Há 1 h",
    read: false
  },
  {
    id: "notif-3",
    title: "🏆 Caminho da Aprovação",
    text: "Hoje você está mais próximo da aprovação. Cada ciclo de foco conta para o seu diploma!",
    type: "conquista",
    timestamp: "Há 2 h",
    read: false
  },
  {
    id: "notif-4",
    title: "🛡️ Alerta de Produtividade",
    text: "Mais um Pomodoro e você finalizará o conteúdo programado para hoje. Força!",
    type: "alerta",
    timestamp: "Há 3 h",
    read: false
  }
];

export default function App() {
  const [appState, setAppState] = useState<AppState | null>(() => {
    const cached = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (cached) {
      try {
        const parsed = JSON.parse(cached);
        // Keep existing loggedIn status during silent initialization to prevent screen flicker and guarantee automatic fast load
        return parsed;
      } catch (err) {
        console.warn("Failed to parse cached state, starting empty.");
      }
    }
    return null;
  });
  const [selectedTask, setSelectedTask] = useState<StudyTask | null>(null);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [isGeneratingNotifications, setIsGeneratingNotifications] = useState(false);
  
  // Real-time device and orientation tracking
  const [deviceType, setDeviceType] = useState<'mobile' | 'tablet' | 'desktop'>('desktop');
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>('portrait');
  const [isHamburgerOpen, setIsHamburgerOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  // Auto-detect screen size and orientation
  useEffect(() => {
    const handleDeviceAdjustments = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      
      // Categorize screen dimensions
      let detectedDevice: 'mobile' | 'tablet' | 'desktop';
      if (width < 768) {
        detectedDevice = 'mobile';
      } else if (width < 1024) {
        detectedDevice = 'tablet';
      } else {
        detectedDevice = 'desktop';
      }
      
      setDeviceType(detectedDevice);
      setOrientation(height > width ? 'portrait' : 'landscape');
      
      // Ambient default collapsing for tablet views
      if (detectedDevice === 'tablet') {
        setIsSidebarCollapsed(true);
      } else if (detectedDevice === 'desktop') {
        setIsSidebarCollapsed(false);
      }
    };

    handleDeviceAdjustments();
    window.addEventListener('resize', handleDeviceAdjustments);
    return () => window.removeEventListener('resize', handleDeviceAdjustments);
  }, []);
  
  // Confetti/Experience Milestone alerts
  const [activeNotification, setActiveNotification] = useState<{
    title: string;
    description: string;
    type: 'level' | 'xp' | 'badge' | 'general' | 'error';
  } | null>(null);

  // Notification helper
  function showNotification(notif: { title: string; description: string; type: 'level' | 'xp' | 'badge' | 'general' | 'error' }) {
    setActiveNotification(notif);
    setTimeout(() => {
      setActiveNotification(null);
    }, 5000);
  }

  // Subscribe to cloud sync/Firestore errors
  useEffect(() => {
    const unsubscribe = subscribeFirestoreError((errMsg, op, path) => {
      let title = "Sincronização Falhou ☁️";
      let friendlyDescription = "Não foi possível sincronizar suas alterações com a nuvem no momento.";

      if (op === OperationType.WRITE) {
        title = "Cloud Sync Pendente ⚠️";
        friendlyDescription = "Suas últimas alterações estão salvas localmente, mas não puderam ser transmitidas para a nuvem.";
      } else if (op === OperationType.GET) {
        title = "Erro de Sincronização 🔒";
        friendlyDescription = "Não conseguimos carregar seu plano da nuvem. Exibindo progresso offline temporariamente.";
      }

      showNotification({
        title,
        description: friendlyDescription,
        type: "error"
      });
    });

    return () => unsubscribe();
  }, []);

  // Initialize stream / listen to Firebase Auth changes
  useEffect(() => {
    if (!isFirebaseReady || !auth) {
      // Offline Local Mode Fallback
      const cached = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (cached) {
        try {
          const parsed = JSON.parse(cached);
          if (!parsed.notifications) {
            parsed.notifications = [...DEFAULT_NOTIFICATIONS];
          }
          setAppState(parsed);
          return;
        } catch (err) {
          console.warn("Failed to parse cached state, starting fresh.");
        }
      }
      setAppState({
        profile: {
          name: "",
          course: "",
          institution: "",
          subjects: [],
          availableHoursPerDay: 4,
          availableTimes: [],
          goal: "",
          onboarded: false
        },
        gamification: {
          xp: 0,
          level: 1,
          streak: 0,
          badges: INITIAL_BADGES.map((b) => ({ ...b })),
          totalMinutesStudied: 0,
          minutesPerSubject: {}
        },
        dailySchedule: [],
        logs: [],
        fiscalEnabled: true,
        procrastinatedMinutesCount: 0,
        currentTab: 'onboarding',
        notifications: [...DEFAULT_NOTIFICATIONS]
      });
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        console.log("Firebase user detected in Workspace:", firebaseUser.email);
        try {
          const userDocRef = doc(db, "users", firebaseUser.uid);
          const docSnap = await getDoc(userDocRef);
          
          if (docSnap.exists()) {
            const data = docSnap.data();
            console.log("Safely restored student from secure cloud...");
            
            const cloudState: AppState = {
              profile: data.profile,
              gamification: data.gamification,
              dailySchedule: data.dailySchedule || [],
              logs: data.logs || [],
              fiscalEnabled: data.fiscalEnabled ?? true,
              procrastinatedMinutesCount: data.procrastinatedMinutesCount ?? 0,
              currentTab: data.currentTab || 'dashboard',
              notifications: data.notifications || [...DEFAULT_NOTIFICATIONS],
              chatHistory: data.chatHistory || [], // SYNC CHAT HISTORY LOAD
              auth: {
                loggedIn: true,
                email: firebaseUser.email || "",
                name: firebaseUser.displayName || data.profile?.name || "Estudante",
                token: (firebaseUser as any).accessToken || "firebase_sync_jwt"
              }
            };
            setAppState(cloudState);
            localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(cloudState));
            
            showNotification({
              title: "Sessão Nuvem Sincronizada! ☁️",
              description: `Progresso de ${cloudState.profile.name || firebaseUser.displayName || 'Estudante'} restaurado com maestria.`,
              type: "general"
            });
          } else {
            // First cloud session for this authenticated user
            const cached = localStorage.getItem(LOCAL_STORAGE_KEY);
            let mergedState: AppState;
            if (cached) {
              try {
                const parsed = JSON.parse(cached);
                mergedState = {
                  ...parsed,
                  auth: {
                    loggedIn: true,
                    email: firebaseUser.email || "",
                    name: firebaseUser.displayName || parsed.profile?.name || "Estudante",
                    token: (firebaseUser as any).accessToken || "firebase_sync_jwt"
                  }
                };
              } catch {
                mergedState = getFreshDefaultState(firebaseUser);
              }
            } else {
              mergedState = getFreshDefaultState(firebaseUser);
            }
            
            setAppState(mergedState);
            localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(mergedState));
            
            // Build the cloud representation asynchronously
            await setDoc(userDocRef, {
              ownerId: firebaseUser.uid,
              email: firebaseUser.email,
              profile: mergedState.profile,
              gamification: mergedState.gamification,
              dailySchedule: mergedState.dailySchedule || [],
              logs: mergedState.logs || [],
              fiscalEnabled: mergedState.fiscalEnabled,
              procrastinatedMinutesCount: mergedState.procrastinatedMinutesCount,
              currentTab: mergedState.currentTab,
              notifications: mergedState.notifications || [],
              chatHistory: mergedState.chatHistory || [], // SYNC CHAT HISTORY SAVE
              updatedAt: new Date().toISOString()
            });
          }
        } catch (error) {
          console.error("Failed to read user cloud file:", error);
          handleFirestoreError(error, OperationType.GET, `users/${firebaseUser.uid}`);
        }
      } else {
        console.log("No Firebase Session.");
        // Make sure appState is initialized by loading cached local copy or default template
        const cached = localStorage.getItem(LOCAL_STORAGE_KEY);
        let localState: AppState | null = null;
        if (cached) {
          try {
            localState = JSON.parse(cached);
          } catch {
            console.warn("Failed to parse cached state.");
          }
        }

        if (!localState) {
          localState = {
            profile: {
              name: "",
              course: "",
              institution: "",
              subjects: [],
              availableHoursPerDay: 4,
              availableTimes: [],
              goal: "",
              onboarded: false
            },
            gamification: {
              xp: 0,
              level: 1,
              streak: 0,
              badges: INITIAL_BADGES.map((b) => ({ ...b })),
              totalMinutesStudied: 0,
              minutesPerSubject: {}
            },
            dailySchedule: [],
            logs: [],
            fiscalEnabled: true,
            procrastinatedMinutesCount: 0,
            currentTab: 'onboarding',
            notifications: [...DEFAULT_NOTIFICATIONS]
          };
        }

        // Keep localState.auth present if they are logged in so they stay connected!
        setAppState(localState);
      }
    });

    return () => unsubscribe();
  }, [isFirebaseReady]);

  function getFreshDefaultState(firebaseUser: any): AppState {
    return {
      profile: {
        name: firebaseUser.displayName || "",
        course: "",
        institution: "",
        subjects: [],
        availableHoursPerDay: 4,
        availableTimes: [],
        goal: "",
        onboarded: false
      },
      gamification: {
        xp: 0,
        level: 1,
        streak: 0,
        badges: INITIAL_BADGES.map((b) => ({ ...b })),
        totalMinutesStudied: 0,
        minutesPerSubject: {}
      },
      dailySchedule: [],
      logs: [],
      fiscalEnabled: true,
      procrastinatedMinutesCount: 0,
      currentTab: 'onboarding',
      notifications: [...DEFAULT_NOTIFICATIONS]
    };
  }

  // Save state to local storage and push to Firebase in the background
  const saveState = (newState: AppState) => {
    setAppState(newState);
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(newState));

    if (isFirebaseReady && auth?.currentUser) {
      const userId = auth.currentUser.uid;
      const userDocRef = doc(db, "users", userId);
      setDoc(userDocRef, {
        ownerId: userId,
        email: auth.currentUser.email,
        profile: newState.profile,
        gamification: newState.gamification,
        dailySchedule: newState.dailySchedule || [],
        logs: newState.logs || [],
        fiscalEnabled: newState.fiscalEnabled,
        procrastinatedMinutesCount: newState.procrastinatedMinutesCount,
        currentTab: newState.currentTab,
        notifications: newState.notifications || [],
        chatHistory: newState.chatHistory || [], // SYNC CHAT HISTORY
        updatedAt: new Date().toISOString()
      }, { merge: true })
      .then(() => {
        console.log("☁️ Progress successfully synchronized to cloud Firestore.");
      })
      .catch((error) => {
        console.error("Cloud synchronization fails background worker:", error);
        handleFirestoreError(error, OperationType.WRITE, `users/${userId}`);
      });
    }
  };

  if (!appState) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center font-sans">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500" />
      </div>
    );
  }

  const handleLoginSuccess = (authData: any, isSignUp: boolean) => {
    const newState: AppState = {
      ...appState,
      auth: authData,
      profile: {
        ...appState.profile,
        name: authData.name || appState.profile.name
      },
      currentTab: isSignUp ? 'onboarding' : appState.profile.onboarded ? 'dashboard' : 'onboarding'
    };
    saveState(newState);

    showNotification({
      title: "Acesso Autorizado! 🔐",
      description: isSignUp 
        ? "Sua conta foi criada. Vamos começar seu planejamento inteligente!" 
        : `Bem-vindo de volta, ${authData.name}!`,
      type: "general"
    });
  };

  if (!appState.auth || !appState.auth.loggedIn) {
    return <Auth onLoginSuccess={handleLoginSuccess} />;
  }

  // Handle onboarding complete
  const handleOnboardingComplete = (profile: UserProfile, generatedSchedule?: any) => {
    const schedule: DayPlan[] = (generatedSchedule && generatedSchedule.dailySchedule) 
      ? generatedSchedule.dailySchedule 
      : [];

    const newState: AppState = {
      ...appState,
      profile,
      dailySchedule: schedule,
      currentTab: 'dashboard',
      gamification: {
        ...appState.gamification,
        streak: 1, // Start with streak of 1 on onboarding!
        lastActiveDate: new Date().toISOString().split('T')[0]
      }
    };
    saveState(newState);
    
    showNotification({
      title: "Treinamento Iniciado!",
      description: "Sua agenda personalizada de EAD foi gerada com IA pioneira.",
      type: "general"
    });
  };



  // Complete a Pomodoro session
  const handleTimerComplete = (minutes: number, subject: string, taskId?: string) => {
    const xpGained = minutes * 10;
    const previousXp = appState.gamification.xp;
    const newXp = previousXp + xpGained;
    
    // Level calculation: every 500 XP is 1 level
    const previousLevel = appState.gamification.level;
    const newLevel = Math.floor(newXp / 500) + 1;
    const didLevelUp = newLevel > previousLevel;

    // Track active date for Streak check
    const todayStr = new Date().toISOString().split('T')[0];
    let newStreak = appState.gamification.streak;
    
    if (appState.gamification.lastActiveDate) {
      if (appState.gamification.lastActiveDate !== todayStr) {
        // If yesterday was last study, increment or reset
        const lastActive = new Date(appState.gamification.lastActiveDate);
        const today = new Date(todayStr);
        const differenceInTime = today.getTime() - lastActive.getTime();
        const differenceInDays = differenceInTime / (1000 * 3600 * 24);
        
        if (differenceInDays <= 1.5) {
          newStreak += 1;
        } else {
          newStreak = 1; // reset streak but keep it going today
        }
      }
    } else {
      newStreak = 1;
    }

    // Minutes breakdown per subject
    const updatedMinutesPerSubject = { ...appState.gamification.minutesPerSubject };
    updatedMinutesPerSubject[subject] = (updatedMinutesPerSubject[subject] || 0) + minutes;

    // Log history entry
    const newLog: StudyLog = {
      id: `log-${Date.now()}`,
      date: todayStr,
      subject,
      duration: minutes,
      xpEarned: xpGained
    };

    // Verify system Badge accomplishments
    const updatedBadges = appState.gamification.badges.map((badge) => {
      if (badge.unlockedAt) return badge; // Already unlocked

      let shouldUnlock = false;

      if (badge.id === "first_pomodoro") {
        shouldUnlock = true;
      }
      if (badge.id === "streak_3" && newStreak >= 3) {
        shouldUnlock = true;
      }
      if (badge.id === "streak_7" && newStreak >= 7) {
        shouldUnlock = true;
      }
      if (badge.id === "hours_5" && (appState.gamification.totalMinutesStudied + minutes) >= 300) {
        shouldUnlock = true;
      }
      if (badge.id === "hours_10" && (appState.gamification.totalMinutesStudied + minutes) >= 600) {
        shouldUnlock = true;
      }

      if (shouldUnlock) {
        showNotification({
          title: `🏅 Conquista Desbloqueada: ${badge.name}!`,
          description: badge.description,
          type: "badge"
        });
        return { ...badge, unlockedAt: new Date().toISOString() };
      }

      return badge;
    });

    // Mark today's task completed if applicable
    const updatedSchedule = appState.dailySchedule.map((dayPlan) => {
      return {
        ...dayPlan,
        tasks: dayPlan.tasks.map((task) => {
          if (taskId && task.id === taskId) {
            return { ...task, completed: true };
          }
          // Also check by subject match for extra reliability
          if (!taskId && task.subject === subject && !task.completed) {
            return { ...task, completed: true };
          }
          return task;
        })
      };
    });

    const newState: AppState = {
      ...appState,
      gamification: {
        ...appState.gamification,
        xp: newXp,
        level: newLevel,
        streak: newStreak,
        lastActiveDate: todayStr,
        badges: updatedBadges,
        totalMinutesStudied: appState.gamification.totalMinutesStudied + minutes,
        minutesPerSubject: updatedMinutesPerSubject
      },
      dailySchedule: updatedSchedule,
      logs: [...appState.logs, newLog],
      currentTab: 'dashboard'
    };

    saveState(newState);
    setSelectedTask(null);

    // Level celebratory popups
    if (didLevelUp) {
      showNotification({
        title: `⚡ LEVEL UP! Avançou para o Nível ${newLevel}`,
        description: "Você está construindo uma mente de aço. Parabéns, continue assim EAD!",
        type: "level"
      });
    } else {
      showNotification({
        title: `Sessão Concluída! +${xpGained} XP`,
        description: `Belo progresso em ${subject}. Continue mantendo seu foco!`,
        type: "xp"
      });
    }
  };

  // Manual tasks administration
  const handleAddTask = (day: string, task: Omit<StudyTask, "id" | "completed">) => {
    const newTask: StudyTask = {
      ...task,
      id: `custom-${Date.now()}`,
      completed: false
    };

    const updatedSchedule = appState.dailySchedule.map((dayPlan) => {
      if (dayPlan.day === day) {
        return {
          ...dayPlan,
          tasks: [...dayPlan.tasks, newTask]
        };
      }
      return dayPlan;
    });

    saveState({
      ...appState,
      dailySchedule: updatedSchedule
    });

    showNotification({
      title: "Tarefa Adicionada",
      description: `Disciplina agendada com sucesso para ${day}.`,
      type: "general"
    });
  };

  const handleToggleTaskComplete = (day: string, taskId: string) => {
    let taskDuration = 30;
    let taskSubject = "";

    const updatedSchedule = appState.dailySchedule.map((dayPlan) => {
      if (dayPlan.day === day) {
        return {
          ...dayPlan,
          tasks: dayPlan.tasks.map((task) => {
            if (task.id === taskId) {
              taskDuration = task.duration;
              taskSubject = task.subject;
              return { ...task, completed: !task.completed };
            }
            return task;
          })
        };
      }
      return dayPlan;
    });

    // If marked as completed, allocate XP but do not run full Pomodoro checklist
    const isCompletedNow = appState.dailySchedule
      .find((d) => d.day === day)?.tasks
      .find((t) => t.id === taskId)?.completed === false;

    let updatedGamification = { ...appState.gamification };
    if (isCompletedNow) {
      const addedXp = taskDuration * 10;
      const finalXp = updatedGamification.xp + addedXp;
      const finalLevel = Math.floor(finalXp / 500) + 1;
      
      updatedGamification.xp = finalXp;
      updatedGamification.level = finalLevel;
      updatedGamification.totalMinutesStudied += taskDuration;
      if (taskSubject) {
        updatedGamification.minutesPerSubject[taskSubject] = (updatedGamification.minutesPerSubject[taskSubject] || 0) + taskDuration;
      }

      showNotification({
        title: "Tarefa cumprintada! +XP",
        description: `Ganhou +${addedXp} XP de disciplina manual.`,
        type: "xp"
      });
    }

    saveState({
      ...appState,
      dailySchedule: updatedSchedule,
      gamification: updatedGamification
    });
  };

  // Procrastination adjustment triggers
  const handleApplyRescueSchedule = (extraMinutesPerDay: number, daysToRescue: number) => {
    // Distribute procrastinated studies to the next few days in schedule!
    const daysOfWeek = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"];
    
    const updatedSchedule = appState.dailySchedule.map((dayPlan) => {
      // Add extra workload duration to any active tasks for the next few days
      const isRescueDay = daysOfWeek.slice(0, daysToRescue).includes(dayPlan.day);
      if (isRescueDay && dayPlan.tasks.length > 0) {
        return {
          ...dayPlan,
          tasks: dayPlan.tasks.map((task, index) => {
            if (index === 0) {
              return { 
                ...task, 
                duration: task.duration + extraMinutesPerDay,
                recommendedTime: `${task.recommendedTime} (+${extraMinutesPerDay}min)`
              };
            }
            return task;
          })
        };
      }
      return dayPlan;
    });

    saveState({
      ...appState,
      dailySchedule: updatedSchedule,
      procrastinatedMinutesCount: 0 // Debt cleared on calendar!
    });

    showNotification({
      title: "Resgate Aplicado!",
      description: "Cronograma de EAD balanceado. Prontinho para continuar focado sem dores de cabeça.",
      type: "general"
    });
  };

  // Simulate missed classes
  const handleSimulateMissedStudies = (minutes: number) => {
    saveState({
      ...appState,
      procrastinatedMinutesCount: appState.procrastinatedMinutesCount + minutes
    });

    showNotification({
      title: "Estudos Perdidos Simpáticos",
      description: `Adicionados +${minutes} minutos de atraso. Use a IA para resgatar!`,
      type: "general"
    });
  };

  // Notification actions
  const handleMarkNotificationAsRead = (id: string) => {
    const updatedNotifications = (appState.notifications || []).map((notif) => {
      if (notif.id === id) return { ...notif, read: true };
      return notif;
    });
    saveState({
      ...appState,
      notifications: updatedNotifications
    });
  };

  const handleClearAllNotifications = () => {
    saveState({
      ...appState,
      notifications: []
    });
  };

  const handleGenerateNotificationsWithAI = async () => {
    setIsGeneratingNotifications(true);
    try {
      // Calculate today's completed tasks percentage
      const days = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
      const currentDayOfWeek = days[new Date().getDay()];
      const todayPlan = appState.dailySchedule.find(d => d.day.toLowerCase() === currentDayOfWeek.toLowerCase() || d.day.startsWith(currentDayOfWeek.substring(0, 3)))?.tasks || [];
      const completedCount = todayPlan.filter(t => t.completed).length;
      const totalCount = todayPlan.length;
      const weeklyProgressPercent = totalCount ? Math.floor((completedCount / totalCount) * 100) : 35;

      const response = await fetch("/api/gemini/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: appState.profile.name,
          course: appState.profile.course,
          goal: appState.profile.goal,
          level: appState.gamification.level,
          streak: appState.gamification.streak,
          totalMinutes: appState.gamification.totalMinutesStudied,
          procrastinatedMinutes: appState.procrastinatedMinutesCount,
          weeklyProgressPercent: weeklyProgressPercent,
          bestTimePeriod: appState.profile.availableTimes[0] || "Noite"
        })
      });

      if (!response.ok) {
        throw new Error("Erro na rede");
      }

      const freshNotifs = await response.json();
      
      // Transform keys or append properties
      const parsedNotifs: AppNotification[] = Array.isArray(freshNotifs) ? freshNotifs.map((n, i) => ({
        id: `gen-${Date.now()}-${i}`,
        title: n.title || "⚡ Novo Alerta",
        text: n.text || "Continue focado nos seus estudos",
        type: n.type || "geral",
        timestamp: "Agora",
        read: false
      })) : [];

      if (parsedNotifs.length > 0) {
        saveState({
          ...appState,
          notifications: [...parsedNotifs, ...(appState.notifications || [])]
        });

        showNotification({
          title: "Notificações Sincronizadas!",
          description: "Novas dicas inteligentes foram enviadas pelo seu Tutor IA.",
          type: "general"
        });
      }
    } catch (err) {
      console.error(err);
      // Offline fallback
      const offlineNotifs: AppNotification[] = [
        {
          id: `off-${Date.now()}-1`,
          title: "🦉 Dica Contra Procrastinação",
          text: `Evite quebrar sua sequência de ${appState.gamification.streak} dias de estudo consecutivos em ${appState.profile.course}.`,
          type: "alerta",
          timestamp: "Agora",
          read: false
        },
        {
          id: `off-${Date.now()}-2`,
          title: "📈 Curva de Aprendizado",
          text: `Você já acumulou ${appState.gamification.totalMinutesStudied} minutos focados. Hoje você está mais próximo da aprovação.`,
          type: "conquista",
          timestamp: "Agora",
          read: false
        }
      ];

      saveState({
        ...appState,
        notifications: [...offlineNotifs, ...(appState.notifications || [])]
      });

      showNotification({
        title: "Sincronização Offline",
        description: "Adicionamos dicas de backup do treinador.",
        type: "general"
      });
    } finally {
      setIsGeneratingNotifications(false);
    }
  };

  // Clear state and reset course template in cloud
  const handleResetProfile = async () => {
    if (window.confirm("Deseja mesmo redefinir seu perfil, apagar a planilha inteligente e reiniciar o Nexastudy?")) {
      const defaultState: AppState = {
        profile: {
          name: auth?.currentUser?.displayName || appState?.profile?.name || "",
          course: "",
          institution: "",
          subjects: [],
          availableHoursPerDay: 4,
          availableTimes: [],
          goal: "",
          onboarded: false
        },
        gamification: {
          xp: 0,
          level: 1,
          streak: 0,
          badges: INITIAL_BADGES.map((b) => ({ ...b })),
          totalMinutesStudied: 0,
          minutesPerSubject: {}
        },
        dailySchedule: [],
        logs: [],
        fiscalEnabled: true,
        procrastinatedMinutesCount: 0,
        currentTab: 'onboarding',
        notifications: [...DEFAULT_NOTIFICATIONS]
      };

      localStorage.removeItem("estuda_ai_chat_messages");
      saveState(defaultState);

      showNotification({
        title: "Perfil Zerado",
        description: "Suas configurações locais e na nuvem foram limpas para recomeçar.",
        type: "general"
      });
    }
  };

  const handleLogout = async () => {
    if (window.confirm("Deseja realmente encerrar sua sessão segura no Nexastudy?")) {
      if (isFirebaseReady && auth) {
        try {
          await firebaseSignOut(auth);
          console.log("Safe disconnect from cloud auth worker.");
        } catch (err) {
          console.error("Safe disconnect error:", err);
        }
      }

      const newState: AppState = {
        ...appState,
        auth: {
          loggedIn: false,
          email: "",
          name: ""
        }
      };
      
      saveState(newState);
      localStorage.removeItem(LOCAL_STORAGE_KEY);
      localStorage.removeItem("estuda_ai_chat_messages");
    }
  };

  // Router tab rendering selector
  const renderCurrentTab = () => {
    if (!appState.profile.onboarded) {
      return <Onboarding onComplete={handleOnboardingComplete} initialName={appState.auth?.name || appState.profile.name} />;
    }

    switch (appState.currentTab) {
      case 'pomodoro':
        return (
          <PomodoroTimer 
            state={appState}
            selectedTaskFromDashboard={selectedTask}
            onTimerComplete={handleTimerComplete}
            onBackToDashboard={() => {
              setSelectedTask(null);
              saveState({ ...appState, currentTab: 'dashboard' });
            }}
          />
        );
      case 'planner':
        return (
          <Planner 
            state={appState}
            onAddTask={handleAddTask}
            onToggleTaskComplete={handleToggleTaskComplete}
            onApplyRescueSchedule={handleApplyRescueSchedule}
            onSimulateMissedStudies={handleSimulateMissedStudies}
          />
        );
      case 'assistant':
        return (
          <EducationalAssistant 
            state={appState} 
            onUpdateChatHistory={(history) => {
              saveState({
                ...appState,
                chatHistory: history
              });
            }}
          />
        );
      case 'fiscal':
        return (
          <FiscalCop 
            state={appState}
            onToggleFiscal={(enabled) => saveState({ ...appState, fiscalEnabled: enabled })}
          />
        );
      case 'dashboard':
      default:
        return (
          <Dashboard 
            state={appState}
            onSelectTask={(task) => {
              setSelectedTask(task);
              saveState({ ...appState, currentTab: 'pomodoro' });
            }}
            onNavigate={(tab) => saveState({ ...appState, currentTab: tab })}
          />
        );
    }
  };

  // Layout Sidebar Navigation
  const navigationItems = [
    { id: 'dashboard', label: 'Painel', icon: LayoutDashboard },
    { id: 'pomodoro', label: 'Pomodoro', icon: Timer },
    { id: 'planner', label: 'Cronograma', icon: Calendar },
    { id: 'assistant', label: 'Assistente IA', icon: MessageSquare },
    { id: 'fiscal', label: 'Fiscal IA', icon: ShieldAlert },
  ];

  const onboarded = appState.profile.onboarded;

  return (
    <div className="min-h-screen bg-slate-950 font-sans text-slate-100 flex flex-col relative pb-20 lg:pb-0">
      
      {/* Dynamic Popups celebratory alerts */}
      {activeNotification && (
        <div className="fixed top-4 right-4 z-50 p-4 rounded-2xl border bg-slate-900 shadow-2xl flex items-start gap-3 w-80 animate-slide-in relative overflow-hidden">
          {activeNotification.type === 'level' && (
            <div className="p-2 bg-gradient-to-br from-yellow-400 to-amber-500 rounded-xl text-slate-950">
              <Zap className="w-5 h-5 fill-slate-950" />
            </div>
          )}
          {activeNotification.type === 'badge' && (
            <div className="p-2 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-xl">
              <Award className="w-5 h-5 text-amber-400" />
            </div>
          )}
          {activeNotification.type === 'xp' && (
            <div className="p-2 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl">
              <Sparkles className="w-5 h-5 text-emerald-400" />
            </div>
          )}
          {activeNotification.type === 'general' && (
            <div className="p-2 bg-blue-500/10 border border-blue-500/20 text-blue-400 rounded-xl">
              <CheckCircle2 className="w-5 h-5 text-blue-400" />
            </div>
          )}
          {activeNotification.type === 'error' && (
            <div className="p-2 bg-rose-500/10 border border-rose-500/20 text-rose-450 rounded-xl animate-pulse">
              <ShieldAlert className="w-5 h-5 text-rose-550" />
            </div>
          )}
          
          <div className="space-y-0.5 pr-4">
            <h4 className="text-xs font-bold text-white leading-normal">{activeNotification.title}</h4>
            <p className="text-[11px] text-slate-400 leading-normal">{activeNotification.description}</p>
          </div>

          <button 
            onClick={() => setActiveNotification(null)}
            className="absolute top-3 right-3 text-slate-500 hover:text-slate-350"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Mobile sliding Hamburger Menu Drawer */}
      {onboarded && isHamburgerOpen && deviceType === "mobile" && (
        <div className="fixed inset-0 z-50 flex sm:hidden">
          {/* Backdrop screen filter */}
          <div 
            className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm transition-opacity duration-300"
            onClick={() => setIsHamburgerOpen(false)}
          />
          
          {/* Mobile Drawer content modal */}
          <div className="relative flex-1 flex flex-col max-w-xs w-full bg-slate-900 border-r border-slate-800 p-6 space-y-6 shadow-2xl h-full overflow-y-auto z-50 animate-slide-in">
            {/* Drawer header branding */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <img 
                  src={logoSrc} 
                  alt="Nexastudy Logo" 
                  className="w-8 h-8 object-contain" 
                  referrerPolicy="no-referrer"
                />
                <span className="font-display font-black text-sm text-white tracking-tight uppercase">
                  Nexastudy
                </span>
              </div>
              <button 
                onClick={() => setIsHamburgerOpen(false)}
                className="p-2 border border-slate-800 rounded-xl text-slate-400 hover:text-white cursor-pointer min-h-[44px] min-w-[44px] flex items-center justify-center bg-slate-950/40"
                title="Fechar Menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Profile info inside hamburger */}
            <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-850 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center font-bold text-white font-display">
                {appState.profile.name.substring(0, 2).toUpperCase() || "EA"}
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="text-xs font-bold text-white truncate">{appState.profile.name}</h4>
                <p className="text-[10px] text-slate-450 truncate">{appState.profile.course}</p>
              </div>
            </div>

            {/* Device-adaptive stats overview in phone overlay */}
            <div className="bg-orange-500/5 border border-orange-500/10 p-3 rounded-xl flex items-center gap-2 text-orange-400">
              <Flame className="w-4 h-4 fill-orange-500/20 text-orange-400" />
              <div className="text-[11px] font-bold font-mono">
                {appState.gamification.streak} Dias de Consistência!
              </div>
            </div>

            {/* Navigation block (Touch target friendly >= 48px height for finger tapping) */}
            <div className="space-y-1.5 flex-grow">
              <span className="text-[9px] font-mono font-black text-slate-500 uppercase tracking-widest block px-2 mb-2">
                MENU DE NAVEGAÇÃO
              </span>
              {navigationItems.map((item) => {
                const Icon = item.icon;
                const isActive = appState.currentTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      saveState({ ...appState, currentTab: item.id as any });
                      setIsHamburgerOpen(false);
                    }}
                    className={`w-full flex items-center gap-3.5 px-4 py-3.5 rounded-2xl border text-sm font-bold smooth-transition text-left cursor-pointer min-h-[48px] ${
                      isActive 
                        ? 'bg-blue-600 text-white border-blue-500 shadow-md shadow-blue-900/30' 
                        : 'bg-slate-950/20 border-transparent text-slate-400 hover:bg-slate-850 hover:text-slate-200'
                    }`}
                  >
                    <Icon className="w-5 h-5 flex-shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Redesigned safe exit / reset keys */}
            <div className="pt-4 border-t border-slate-850 space-y-2">
              <span className="text-[9px] font-mono font-black text-slate-500 uppercase tracking-widest block px-2">
                CONFIGURAÇÃO E AJUSTES
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    handleLogout();
                    setIsHamburgerOpen(false);
                  }}
                  className="flex-1 flex items-center justify-center gap-1.5 py-3 border border-slate-800 rounded-xl text-rose-400 text-xs font-bold hover:bg-rose-950/20 min-h-[44px]"
                >
                  <LogOut className="w-4 h-4" />
                  Sair
                </button>
                <button
                  onClick={() => {
                    handleResetProfile();
                    setIsHamburgerOpen(false);
                  }}
                  className="flex-1 flex items-center justify-center gap-1.5 py-3 border border-slate-800 rounded-xl text-amber-500 text-xs font-bold hover:bg-amber-950/20 min-h-[44px]"
                >
                  <RefreshCw className="w-4 h-4" />
                  Zerar tudo
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Header Onboarded Workspace */}
      {onboarded && (
        <header className="bg-slate-900 border-b border-slate-850 px-4 py-3 sm:px-6 sm:py-4 flex items-center justify-between z-30 shrink-0 select-none">
          <div className="flex items-center gap-3">
            {/* Hamburger trigger button for mobile screen widths (< 768px) */}
            <button
              onClick={() => setIsHamburgerOpen(!isHamburgerOpen)}
              className="p-2 border border-slate-800 rounded-xl hover:bg-slate-950 sm:hidden block text-slate-400 hover:text-white shrink-0 bg-slate-950/30 hover:border-slate-700 smooth-transition"
              title="Abrir Roteiros"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3">
              <img 
                src={logoSrc} 
                alt="Nexastudy Logo" 
                className="w-8 h-8 object-contain shrink-0" 
                referrerPolicy="no-referrer"
              />
              <div>
                <span className="font-display text-sm sm:text-[15px] font-black tracking-tight bg-gradient-to-r from-blue-400 to-indigo-300 bg-clip-text text-transparent block sm:inline-block leading-none">
                  Nexastudy
                </span>
                <span className="text-[8px] bg-slate-950 text-slate-400 px-1.5 py-0.5 rounded font-mono ml-2 hidden sm:inline-block tracking-wider">
                  APRENDA. EVOLUA. ALCANCE MAIS.
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            
            {/* Dynamically detected device type tag */}
            <div className="hidden md:flex items-center gap-1.5 px-3 py-1 bg-slate-950 border border-slate-850 rounded-full font-mono text-[9px] font-extrabold text-slate-400 shadow-inner">
              {deviceType === 'mobile' && (
                <>
                  <Smartphone className="w-3.5 h-3.5 text-blue-400" />
                  <span>CELULAR • {orientation.toUpperCase()}</span>
                </>
              )}
              {deviceType === 'tablet' && (
                <>
                  <Tablet className="w-3.5 h-3.5 text-indigo-400 animate-pulse" />
                  <span>TABLET • {orientation.toUpperCase()}</span>
                </>
              )}
              {deviceType === 'desktop' && (
                <>
                  <Monitor className="w-3.5 h-3.5 text-emerald-400" />
                  <span>COMPUTADOR • {orientation.toUpperCase()}</span>
                </>
              )}
            </div>

            {/* Streak count indicator with dynamic responsive label length */}
            <div className="flex items-center gap-1.5 bg-orange-500/10 border border-orange-500/15 py-1 px-2.5 sm:px-3 sm:py-1.5 rounded-full text-xs text-orange-400 font-bold font-mono">
              <Flame className="w-4 h-4 text-orange-400 fill-orange-500/30" />
              <span>
                {appState.gamification.streak}
                <span className="hidden sm:inline"> Dias Seguidos</span>
                <span className="sm:hidden"> d</span>
              </span>
            </div>

            {/* Smart Notification Dropdown Trigger */}
            <div className="relative">
              <button
                onClick={() => setIsNotificationOpen(!isNotificationOpen)}
                className={`p-2 border rounded-xl hover:bg-slate-950 smooth-transition cursor-pointer relative ${
                  isNotificationOpen ? 'bg-slate-950 border-indigo-500 text-indigo-400' : 'border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
                title="Notificações Inteligentes"
              >
                <Bell className="w-4 h-4" />
                {appState.notifications && appState.notifications.filter(n => !n.read).length > 0 && (
                  <span className="absolute top-0.5 right-0.5 w-1.5 h-1.5 bg-rose-500 rounded-full" />
                )}
              </button>

              {isNotificationOpen && (
                <NotificationCenter
                  notifications={appState.notifications || []}
                  onMarkAsRead={handleMarkNotificationAsRead}
                  onClearAll={handleClearAllNotifications}
                  onGenerateWithAI={handleGenerateNotificationsWithAI}
                  isGenerating={isGeneratingNotifications}
                  onClose={() => setIsNotificationOpen(false)}
                />
              )}
            </div>

            {/* Secondary action tools - placed inside side drawer on mobile, kept in top-header on desktop / laptop */}
            <button
              onClick={handleLogout}
              title="Sair da Conta (Logout)"
              className="text-slate-400 hover:text-rose-400 p-2 border border-slate-800 rounded-xl hover:bg-slate-950 smooth-transition cursor-pointer hidden sm:block bg-slate-950/30"
            >
              <LogOut className="w-4 h-4" />
            </button>

            <button
              onClick={handleResetProfile}
              title="Redefinir Dados / Reiniciar Aplicativo"
              className="text-slate-500 hover:text-amber-500 p-2 border border-slate-800 rounded-xl hover:bg-slate-950 smooth-transition cursor-pointer hidden sm:block bg-slate-950/30"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </header>
      )}

      {/* Layout Wrapper: Left Navigation Sidebar/Drawer + main container */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* Collapsible Left Side menu (fully active on tablets as narrow icons/floating items & on desktop as full/collapsed layouts) */}
        {onboarded && deviceType !== 'mobile' && (
          <aside className={`bg-slate-900 border-r border-slate-850 p-4 space-y-2 overflow-y-auto z-20 transition-all duration-300 flex flex-col shrink-0 select-none ${
            isSidebarCollapsed ? 'w-20' : 'w-64'
          }`}>
            
            {/* Mini header tool for expanding / collapsing sidebar manually */}
            <div className={`flex items-center mb-4 ${isSidebarCollapsed ? 'justify-center' : 'justify-between px-1.5'}`}>
              {!isSidebarCollapsed && (
                <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest font-black">
                  Menu EAD
                </span>
              )}
              <button
                onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
                className="p-1.5 rounded-lg border border-slate-800 bg-slate-950 hover:bg-slate-900 text-slate-400 hover:text-white transition-colors cursor-pointer"
                title={isSidebarCollapsed ? "Expandir menu lateral" : "Recolher menu lateral"}
              >
                {isSidebarCollapsed ? (
                  <ChevronRight className="w-4 h-4" />
                ) : (
                  <ChevronLeft className="w-4 h-4" />
                )}
              </button>
            </div>

            {/* Adaptive nav link items */}
            <div className="space-y-1.5 flex-1">
              {navigationItems.map((item) => {
                const Icon = item.icon;
                const isActive = appState.currentTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => saveState({ ...appState, currentTab: item.id as any })}
                    className={`w-full flex items-center rounded-2xl border text-sm font-bold smooth-transition text-left cursor-pointer shrink-0 ${
                      isSidebarCollapsed ? 'justify-center p-3' : 'px-4 py-3 gap-3'
                    } ${
                      isActive 
                        ? 'bg-blue-600 text-white border-blue-500 shadow-md shadow-blue-900/40' 
                        : 'bg-transparent border-transparent text-slate-400 hover:bg-slate-850 hover:text-slate-300'
                    }`}
                    title={isSidebarCollapsed ? item.label : undefined}
                  >
                    <Icon className="w-5 h-5 flex-shrink-0" />
                    {!isSidebarCollapsed && (
                      <span className="truncate leading-none">{item.label}</span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Quick help reference bottom panel inside fixed margins */}
            {!isSidebarCollapsed && (
              <div className="p-3 bg-slate-950/45 border border-slate-850/60 rounded-2xl text-[10px] text-slate-500 font-mono tracking-tight leading-normal">
                💡 Clique em <span className="text-amber-500 font-bold">Zerar Tudo</span> no cabeçalho se desejar configurar outro curso EAD.
              </div>
            )}
          </aside>
        )}

        {/* Adaptive content viewer module wrapper (flex layouts and automatic scaling) */}
        <main className="flex-1 p-3 sm:p-5 md:p-6 lg:p-8 overflow-y-auto max-w-7xl mx-auto w-full z-10 transition-all duration-300 pb-24 sm:pb-8">
          {renderCurrentTab()}
        </main>

      </div>

      {/* Elegant, high-touch bottom adhesive navigation bar for easy accessibility on smartphones */}
      {onboarded && deviceType === "mobile" && (
        <nav className="fixed bottom-0 left-0 right-0 bg-slate-900/95 backdrop-blur-md border-t border-slate-850/80 px-2 py-1.5 flex justify-around items-center z-40 shadow-2xl pb-safe-bottom">
          {navigationItems.map((item) => {
            const Icon = item.icon;
            const isActive = appState.currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => saveState({ ...appState, currentTab: item.id as any })}
                className={`flex flex-col items-center gap-1 py-1.5 px-3 rounded-2xl smooth-transition min-h-[46px] min-w-[50px] cursor-pointer ${
                  isActive ? 'text-blue-400 font-bold bg-slate-950/40' : 'text-slate-500 hover:text-slate-350'
                }`}
              >
                <Icon className="w-5 h-5 flex-shrink-0" />
                <span className="text-[8px] font-black font-display uppercase tracking-wider">{item.label}</span>
              </button>
            );
          })}
        </nav>
      )}

    </div>
  );
}

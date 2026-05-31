/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState, useEffect, useRef } from "react";
import { 
  Flame, 
  Award, 
  Clock, 
  BookOpen, 
  Play, 
  CheckCircle, 
  TrendingUp, 
  User, 
  Lock, 
  ChevronRight, 
  Coffee,
  CheckCircle2, 
  Target,
  Sparkles,
  Zap,
  Calendar,
  MessageSquare,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  Send,
  HelpCircle,
  FileText,
  UserCheck
} from "lucide-react";
import { AppState, StudyTask, StudyLog } from "../types";

interface DashboardProps {
  state: AppState;
  onSelectTask: (task: StudyTask) => void;
  onNavigate: (tab: AppState['currentTab']) => void;
}

export default function Dashboard({ state, onSelectTask, onNavigate }: DashboardProps) {
  const { profile, gamification, dailySchedule, logs } = state;

  // Real-time welcome greeting based on hours
  const greeting = useMemo(() => {
    const hrs = new Date().getHours();
    if (hrs < 12) return "Bom dia";
    if (hrs < 18) return "Boa tarde";
    return "Boa noite";
  }, []);

  // Motivational quote state loaded or customized
  const [motivationalQuote, setMotivationalQuote] = useState(
    "Pequenos progressos diários geram grandes resultados. Você está mais próximo do seu objetivo do que ontem!"
  );
  const [generatingQuote, setGeneratingQuote] = useState(false);

  const fetchInteractiveQuote = async () => {
    setGeneratingQuote(true);
    try {
      const response = await fetch("/api/gemini/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [
            {
              id: `quote-req-${Date.now()}`,
              sender: "user",
              text: `Escreva uma única frase motivacional de estudos curta, inspiradora e cativante em português para o estudante ${profile.name} focando no objetivo "${profile.goal}". Use emojis amigáveis no início e limite a exatamente uma linha curta (máximo de 130 caracteres).`
            }
          ]
        })
      });

      if (!response.ok) throw new Error();
      const resJson = await response.json();
      if (resJson && resJson.text) {
        setMotivationalQuote(resJson.text.replace(/["']/g, "").trim());
      }
    } catch {
      // Rotation lists fallback
      const offlineQuotes = [
        "💪 Mais um Pomodoro focado e seu futuro acadêmico agradecerá enormemente!",
        "🌱 A consistência diária supera qualquer correria de última hora. Vá em frente!",
        "🧠 Seu cérebro absorve melhor o conteúdo em intervalos ritmados de imersão.",
        "✨ Cada minuto conta. Seu compromisso é o motor de sua transformação digital!"
      ];
      const randomQuote = offlineQuotes[Math.floor(Math.random() * offlineQuotes.length)];
      setMotivationalQuote(randomQuote);
    } finally {
      setGeneratingQuote(false);
    }
  };

  // Determine current day of the week in Portuguese
  const currentDayOfWeek = useMemo(() => {
    const days = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
    return days[new Date().getDay()];
  }, []);

  // Filter today's primary task
  const todayPlan = useMemo(() => {
    const matchedDay = dailySchedule.find(d => 
      d.day.toLowerCase() === currentDayOfWeek.toLowerCase() || 
      d.day.startsWith(currentDayOfWeek.substring(0, 3))
    );
    return matchedDay ? matchedDay.tasks : [];
  }, [dailySchedule, currentDayOfWeek]);

  // Retrieve today's study details
  const todayStats = useMemo(() => {
    const todayStr = new Date().toISOString().split('T')[0];
    const todayLogs = logs.filter(l => l.date === todayStr);
    
    const minutesStudiedToday = todayLogs.reduce((sum, curr) => sum + curr.duration, 0);
    const pomodorosCompletedToday = todayLogs.length;
    
    const dailyGoalMinutes = profile.availableHoursPerDay * 60;
    const progressPercent = Math.min(100, Math.floor((minutesStudiedToday / dailyGoalMinutes) * 100));

    return {
      minutesStudiedToday,
      pomodorosCompletedToday,
      dailyGoalMinutes,
      progressPercent
    };
  }, [logs, profile.availableHoursPerDay]);

  // Find the primary uncompleted task of today, or general default task
  const primaryTask = useMemo(() => {
    const incomplete = todayPlan.find(t => !t.completed);
    if (incomplete) return incomplete;
    return todayPlan[0] || null; // fallback to first
  }, [todayPlan]);

  // Render a smart learning recommendation using subject metric tracking
  const studyRecommendation = useMemo(() => {
    if (profile.subjects.length === 0) {
      return {
        subject: "Estudos Gerais",
        duration: 45,
        reason: "Explore técnicas de memorização ativa para turbinar seu crivo de fixação."
      };
    }

    // Try finding the subject with the absolute least focus minutes
    let neglectedSubject = profile.subjects[0].name;
    let minMinutes = Infinity;

    profile.subjects.forEach(sub => {
      const minsObj = gamification.minutesPerSubject || {};
      const mins = minsObj[sub.name] || 0;
      if (mins < minMinutes) {
        minMinutes = mins;
        neglectedSubject = sub.name;
      }
    });

    return {
      subject: neglectedSubject,
      duration: 45,
      reason: `Você dedicou menos tempo a esta matéria recentemente. Sugerimos focar para balancear seu aprendizado cooperativo de nível ${profile.subjects.find(s => s.name === neglectedSubject)?.difficulty || 'Médio'}.`
    };
  }, [profile.subjects, gamification.minutesPerSubject]);

  // Consistency Calendar data structure (last 28 days)
  const calendarDays = useMemo(() => {
    const list = [];
    const today = new Date();
    // Go 28 days back
    for (let i = 27; i >= 0; i--) {
      const d = new Date();
      d.setDate(today.getDate() - i);
      const dateString = d.toISOString().split('T')[0];
      
      const minutesOnDate = logs
        .filter(l => l.date === dateString)
        .reduce((sum, curr) => sum + curr.duration, 0);

      list.push({
        date: dateString,
        minutes: minutesOnDate,
        dayOfMonth: d.getDate(),
        month: d.toLocaleDateString('pt-BR', { month: 'short' }),
        dayName: d.toLocaleDateString('pt-BR', { weekday: 'narrow' })
      });
    }
    return list;
  }, [logs]);

  // Color mappings for contribution blocks
  const getCalendarColor = (minutes: number) => {
    if (minutes === 0) return "bg-slate-900 border-slate-850 hover:bg-slate-850";
    if (minutes <= 15) return "bg-emerald-950/50 border-emerald-900/40 text-emerald-400 hover:bg-emerald-950 shadow-inner";
    if (minutes <= 30) return "bg-emerald-800/40 border-emerald-700/50 text-emerald-300 hover:bg-emerald-800/60";
    if (minutes <= 60) return "bg-emerald-600 border-emerald-500/80 text-white hover:bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.2)]";
    return "bg-emerald-500 text-slate-950 font-bold hover:bg-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.45)] animate-pulse";
  };

  // Prepopulated other students on the dynamic EAD Leaderboard
  const leaderBoardList = useMemo(() => {
    const prepopulated = [
      { name: "Ana Beatriz", level: 14, xp: 6850, isUser: false, avatar: "👩‍🎓" },
      { name: "Bruno Souza", level: 11, xp: 5120, isUser: false, avatar: "🧑‍💻" },
      { name: "Carla Mendes", level: 9, xp: 4250, isUser: false, avatar: "👩‍🏫" },
      { name: "Wesley de Sousa", level: 6, xp: 2840, isUser: false, avatar: "👨‍🎓" },
      { name: "Renata Ribeiro", level: 4, xp: 1950, isUser: false, avatar: "👩‍🔬" },
      { name: "Diego Pereira", level: 3, xp: 1120, isUser: false, avatar: "👨‍💻" }
    ];

    // Filter Wesley if user has same name or custom
    const filtered = prepopulated.filter(x => x.name.toLowerCase() !== profile.name.toLowerCase());

    const userStats = {
      name: `${profile.name} (Você)`,
      level: gamification.level,
      xp: gamification.xp,
      isUser: true,
      avatar: "⚡"
    };

    const combined = [...filtered, userStats];
    combined.sort((a, b) => b.xp - a.xp);
    return combined;
  }, [profile.name, gamification.level, gamification.xp]);

  // Formatter for studied hours & minutes
  const formatHourMinute = (totalMinutes: number) => {
    if (totalMinutes === 0) return "0min";
    const hours = Math.floor(totalMinutes / 60);
    const m = totalMinutes % 60;
    if (hours === 0) return `${m}min`;
    return m > 0 ? `${hours}h ${m}m` : `${hours}h`;
  };

  // Immediate start custom study
  const handleStartQuickStudy = (minutes: number, label: string) => {
    const quickTask: StudyTask = {
      id: `quick-${Date.now()}`,
      subject: todayPlan[0]?.subject || profile.subjects[0]?.name || "Geral",
      duration: minutes,
      completed: false,
      recommendedTime: "Início Rápido • Agora",
      day: currentDayOfWeek
    };
    onSelectTask(quickTask);
  };

  const handleStartCustomManualStudy = () => {
    onNavigate('pomodoro');
  };

  // Floating Assistant panel states
  const [isFloatOpen, setIsFloatOpen] = useState(false);
  const [floatQuestions, setFloatQuestions] = useState<any[]>([
    { 
      id: "ai-f-1", 
      sender: "assistant", 
      text: `Olá, ${profile.name}! Sou o seu Copiloto IA de Atração de Foco. Qual a sua dúvida sobre suas matérias EAD hoje?`, 
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) 
    }
  ]);
  const [floatInput, setFloatInput] = useState("");
  const [floatSending, setFloatSending] = useState(false);
  const floatChatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isFloatOpen) {
      setTimeout(() => {
        floatChatEndRef.current?.scrollIntoView({ behavior: "smooth" });
      }, 100);
    }
  }, [floatQuestions, isFloatOpen]);

  const handleSendFloatMessage = async (e?: React.FormEvent, customSuggestion?: string) => {
    if (e) e.preventDefault();
    
    let text = (customSuggestion || floatInput).trim();
    if (!text) return;

    const userMessage = {
      id: `user-${Date.now()}`,
      sender: "user" as const,
      text: text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setFloatQuestions(prev => [...prev, userMessage]);
    setFloatInput("");
    setFloatSending(true);

    try {
      const response = await fetch("/api/gemini/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [...floatQuestions, userMessage].map(m => ({
            id: m.id,
            sender: m.sender,
            text: m.text,
            timestamp: m.timestamp
          })),
          activeSubject: todayPlan[0]?.subject || profile.subjects[0]?.name || "Geral"
        })
      });

      if (!response.ok) throw new Error();
      const resJson = await response.json();

      setFloatQuestions(prev => [
        ...prev,
        {
          id: `ai-f-${Date.now()}`,
          sender: "assistant",
          text: resJson.text,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    } catch {
      // simulated response
      const responses = [
        "Para fixar este conteúdo, faça um ciclo Pomodoro clássico focado e no fim tente resumir a matéria sem ler suas anotações.",
        "Essa dúvida é comum! Tente dividir o tópico em subtópicos menores para não cansar o cérebro.",
        "Aqui está uma dica rápida de memorização ativa: Explique esse assunto para você mesmo em voz alta, como se estivesse dando aula."
      ];
      const randomAns = responses[Math.floor(Math.random() * responses.length)];
      setFloatQuestions(prev => [
        ...prev,
        {
          id: `ai-f-${Date.now()}`,
          sender: "assistant",
          text: `[Offline] ${randomAns}`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    } finally {
      setFloatSending(false);
    }
  };

  return (
    <div className="space-y-6 relative pb-10">

      {/* HEADER SECTION WITH USER LEVEL, XP, AND PROFILE PICTURE */}
      <div className="bg-slate-900 border border-slate-800 p-6 rounded-3xl flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-505/5 rounded-full blur-3xl pointer-events-none" />
        
        <div className="flex items-center gap-4 flex-wrap md:flex-nowrap">
          {/* Avatar frame */}
          <div className="relative">
            <div className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-amber-500 p-0.5 shadow-xl animate-fade-in">
              <div className="w-full h-full bg-slate-950 rounded-[22px] flex items-center justify-center font-display text-2xl font-bold text-white tracking-tight">
                {profile.name.substring(0, 2).toUpperCase() || "EA"}
              </div>
            </div>
            {/* Level status floating badge */}
            <span className="absolute -bottom-1 -right-1 bg-amber-500 text-slate-950 text-[10px] font-mono font-black py-0.5 px-2 rounded-xl border-2 border-slate-900 shadow">
              Lvl {gamification.level}
            </span>
          </div>

          <div className="space-y-1 text-center md:text-left">
            <h1 className="text-2xl font-display font-black text-slate-100 tracking-tight">
              {greeting}, {profile.name}!
            </h1>
            <p className="text-xs text-slate-400 font-medium">
              Foco: {profile.course} • Você está no Nível <span className="text-amber-400 font-bold">{gamification.level}</span> e possui <span className="text-indigo-400 font-bold">{gamification.xp.toLocaleString('pt-BR')} XP</span> acumulados.
            </p>
          </div>
        </div>

        {/* Floating XP progression bubble */}
        <div className="flex gap-4 items-center bg-slate-950/40 p-3 rounded-2xl border border-slate-850 w-full md:w-auto">
          <div className="flex-1 md:flex-initial">
            <div className="flex justify-between text-[10px] font-mono font-bold text-slate-400 mb-1">
              <span>PROGRESSO XP</span>
              <span className="text-amber-400">{(gamification.xp % 500)} / 500 XP</span>
            </div>
            <div className="w-[180px] bg-slate-900 h-2 rounded-full border border-slate-800 overflow-hidden">
              <div 
                className="bg-indigo-600 h-full rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, Math.floor(((gamification.xp % 500) / 500) * 100))}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-stretch">

        {/* LEFT COLUMN: PRIMARY MISSIONS & PROGRESS */}
        <div className="lg:col-span-8 space-y-6">

          {/* MAIN MISSION CARD (CARTÃO PRINCIPAL DE MISSÃO) */}
          <div className="bg-gradient-to-r from-blue-600/10 via-indigo-600/5 to-transparent border border-blue-500/20 p-6 sm:p-7 rounded-3xl relative overflow-hidden flex flex-col justify-between min-h-[190px]">
            <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none" />
            
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[10px] bg-blue-600/15 text-blue-400 font-mono font-extrabold px-3 py-1 rounded-full border border-blue-500/20 uppercase tracking-widest">
                  📚 Meta mais importante do Dia
                </span>
                <span className="text-[10px] text-slate-450 font-mono font-semibold bg-slate-950 px-2 py-0.5 rounded border border-slate-850">
                  Prazo: Hoje
                </span>
              </div>

              {primaryTask ? (
                <div>
                  <h2 className="text-xl sm:text-2xl font-display font-extrabold text-white leading-tight">
                    {primaryTask.subject}
                  </h2>
                  <p className="text-slate-350 text-xs mt-1.5 flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-indigo-400" /> 
                    Faltam <span className="text-indigo-300 font-bold">{primaryTask.duration} minutos</span> de dedicação planejada para hoje.
                  </p>
                </div>
              ) : (
                <div>
                  <h2 className="text-xl sm:text-2xl font-display font-extrabold text-emerald-400 flex items-center gap-2">
                    🎯 Metas Cumpridas!
                  </h2>
                  <p className="text-slate-350 text-xs mt-1.5">
                    Você aniquilou todas as atividades do seu roteiro hoje de forma impecável. Prossiga com o foco livre!
                  </p>
                </div>
              )}
            </div>

            <div className="mt-6 pt-4 border-t border-slate-800/50 flex justify-end">
              {primaryTask ? (
                <button
                  onClick={() => onSelectTask(primaryTask)}
                  className="bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs py-3 px-6 rounded-2xl flex items-center justify-center gap-2 cursor-pointer smooth-transition shadow-lg shadow-blue-950/40"
                >
                  <Play className="w-3.5 h-3.5 fill-white" /> ▶️ Iniciar Estudo
                </button>
              ) : (
                <button
                  onClick={() => handleStartQuickStudy(25, "Pomodoro")}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs py-3 px-6 rounded-2xl flex items-center justify-center gap-2 cursor-pointer smooth-transition shadow-lg"
                >
                  <Play className="w-3.5 h-3.5 fill-white" /> ▶️ Iniciar Pomodoro Livre
                </button>
              )}
            </div>
          </div>

          {/* DAILY PROGRESS PANEL (PROGRESSO DIÁRIO) */}
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-3xl space-y-4">
            <div className="flex justify-between items-end">
              <div className="space-y-1">
                <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest block font-bold">Resumo Diário</span>
                <h3 className="text-sm font-bold text-slate-100">Seu Progresso de Hoje</h3>
              </div>
              <span className="text-xs font-mono font-bold text-slate-400">
                Meta diária: {formatHourMinute(todayStats.dailyGoalMinutes)}
              </span>
            </div>

            {/* Custom animated progress line */}
            <div className="space-y-2">
              <div className="w-full bg-slate-950 h-3.5 rounded-full border border-slate-850 overflow-hidden relative shadow-inner">
                <div 
                  className="bg-gradient-to-r from-blue-500 via-indigo-500 to-emerald-400 h-full rounded-full transition-all duration-1000 shadow-[0_0_12px_rgba(59,130,246,0.35)]"
                  style={{ width: `${todayStats.progressPercent}%` }}
                />
              </div>
              
              <div className="flex justify-between items-center text-xs text-slate-400 font-mono pt-1">
                <span>Progresso: {formatHourMinute(todayStats.minutesStudiedToday)}</span>
                <span className="text-emerald-400 font-bold">{todayStats.progressPercent}% concluído</span>
              </div>
            </div>

            {/* Microstats banner */}
            <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-800/50">
              <div className="p-3 bg-slate-950/40 rounded-2xl border border-slate-850 text-center">
                <span className="block text-slate-500 text-[10px] font-mono font-bold uppercase tracking-wider">Ciclos Efetuados</span>
                <span className="text-sm sm:text-base font-bold font-mono text-indigo-400 mt-1 block">🍅 {todayStats.pomodorosCompletedToday} Pomodoro(s)</span>
              </div>
              <div className="p-3 bg-slate-950/40 rounded-2xl border border-slate-850 text-center">
                <span className="block text-slate-500 text-[10px] font-mono font-bold uppercase tracking-wider">Carga Horária</span>
                <span className="text-sm sm:text-base font-bold font-mono text-emerald-400 mt-1 block">⏱️ {formatHourMinute(todayStats.minutesStudiedToday)} concluído</span>
              </div>
            </div>
          </div>

          {/* DYNAMIC QUICK POMODORO SYSTEM (POMODORO RÁPIDO) */}
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-3xl space-y-4">
            <div>
              <h3 className="font-display text-sm font-bold text-slate-100">🍅 Pomodoro Rápido</h3>
              <p className="text-slate-450 text-xs mt-0.5">Selecione uma duração para entrar no túnel de foco imediatamente.</p>
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              <button
                onClick={() => handleStartQuickStudy(25, "Pomodoro Clássico")}
                className="p-4 bg-slate-950 border border-slate-850 hover:border-blue-500/40 text-left rounded-2xl smooth-transition group cursor-pointer hover:bg-slate-900"
              >
                <span className="text-xl block">🍅</span>
                <span className="block font-bold text-slate-100 text-xs sm:text-sm mt-2">Pomodoro Clássico</span>
                <span className="text-[11px] text-slate-400 font-mono block mt-1">Duração: 25 min</span>
              </button>

              <button
                onClick={() => handleStartQuickStudy(60, "Foco Profundo")}
                className="p-4 bg-slate-950 border border-slate-850 hover:border-indigo-500/40 text-left rounded-2xl smooth-transition group cursor-pointer hover:bg-slate-900"
              >
                <span className="text-xl block">🔥</span>
                <span className="block font-bold text-slate-100 text-xs sm:text-sm mt-2">Foco Profundo</span>
                <span className="text-[11px] text-indigo-400 font-mono block mt-1">Duração: 60 min</span>
              </button>

              <button
                onClick={handleStartCustomManualStudy}
                className="p-4 bg-slate-950 border border-slate-850 hover:border-emerald-500/40 text-left rounded-2xl smooth-transition group cursor-pointer hover:bg-slate-900"
              >
                <span className="text-xl block">⚙️</span>
                <span className="block font-bold text-slate-100 text-xs sm:text-sm mt-2">Personalizado</span>
                <span className="text-[11px] text-slate-400 font-mono block mt-1">Ajuste seus tempos</span>
              </button>
            </div>
          </div>

          {/* DYNAMIC CONSISTENCY CALENDAR (CALENDÁRIO DE CONSISTÊNCIA) */}
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-3xl space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="font-display text-sm font-bold text-slate-100 flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-emerald-400" /> Calendário de Consistência
                </h3>
                <p className="text-slate-450 text-xs mt-0.5">Visão de hábito nos últimos 28 dias de estudo semelhante ao GitHub.</p>
              </div>
              <span className="text-[9px] font-mono uppercase bg-slate-950 text-slate-450 px-2.5 py-1 rounded border border-slate-850">
                Consistência Ativa
              </span>
            </div>

            {/* GitHub style contributions grid layout */}
            <div className="bg-slate-950/40 p-4 rounded-2xl border border-slate-850">
              <div className="grid grid-cols-7 sm:grid-cols-14 gap-2 text-center">
                {calendarDays.map((dayItem, index) => (
                  <div key={index} className="flex flex-col items-center gap-1">
                    <span className="text-[9px] font-mono text-slate-500 font-bold">
                      {dayItem.dayOfMonth}
                    </span>
                    <div 
                      title={`${dayItem.dayOfMonth} de ${dayItem.month}: ${dayItem.minutes} minutos focados`}
                      className={`w-7 h-7 rounded-lg border smooth-transition flex items-center justify-center text-[10px] ${getCalendarColor(dayItem.minutes)}`}
                    >
                      {dayItem.minutes > 0 ? "✓" : ""}
                    </div>
                    <span className="text-[8px] font-mono text-slate-600 block uppercase">
                      {dayItem.dayName}
                    </span>
                  </div>
                ))}
              </div>

              {/* Subtitle Indicators */}
              <div className="flex justify-between items-center mt-4 pt-3 border-t border-slate-900 text-[10px] text-slate-500 font-mono">
                <span>Tranquilo</span>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded bg-slate-900 border border-slate-800" />
                  <span className="w-2.5 h-2.5 rounded bg-emerald-950/50 border border-emerald-930" />
                  <span className="w-2.5 h-2.5 rounded bg-emerald-800/40 border border-emerald-700" />
                  <span className="w-2.5 h-2.5 rounded bg-emerald-600" />
                  <span className="w-2.5 h-2.5 rounded bg-emerald-500 shadow" />
                </div>
                <span>Insano ⚡</span>
              </div>
            </div>
          </div>

          {/* DYNAMIC STUDY RECOMMENDATION CARD (RECOMENDAÇÃO DA IA) */}
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-3xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-44 h-44 bg-blue-500/5 rounded-full blur-2xl pointer-events-none" />
            
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <span className="text-[10px] font-mono text-indigo-400 uppercase tracking-widest font-bold flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-400 animate-pulse" /> RECOMENDAÇÃO DE FOCO DA IA
                </span>
                <h4 className="text-sm font-bold text-slate-100">
                  Estudar de maneira ritmada: <span className="text-indigo-350">{studyRecommendation.subject}</span>
                </h4>
                <p className="text-xs text-slate-400 leading-normal max-w-xl">
                  {studyRecommendation.reason}
                </p>
              </div>

              <button
                onClick={() => handleStartQuickStudy(studyRecommendation.duration, studyRecommendation.subject)}
                className="bg-slate-800 hover:bg-slate-750 text-slate-200 font-semibold text-xs py-2.5 px-4 rounded-xl border border-slate-700 whitespace-nowrap cursor-pointer smooth-transition"
              >
                ✨ Seguir recomendação
              </button>
            </div>
          </div>

        </div>

        {/* RIGHT COLUMN: LEADERS RANKING, DYNAMIC QUOTES & CHEATS */}
        <div className="lg:col-span-4 space-y-6">

          {/* DYNAMIC STATISTICS (ESTATÍSTICAS) */}
          <div className="bg-slate-900/60 p-5 rounded-3xl border border-slate-800/80 space-y-4">
            <h3 className="font-display text-sm font-bold text-slate-100 flex items-center gap-1.5 uppercase tracking-wider">
              🏆 Suas Estatísticas
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 bg-slate-950 rounded-2xl border border-slate-850 flex flex-col justify-between">
                <span className="text-[10px] text-slate-500 font-mono font-bold uppercase block">Sequência</span>
                <span className="text-base sm:text-lg font-mono font-bold text-orange-400 mt-1 block flex items-center gap-1">
                  🔥 {gamification.streak} dias
                </span>
              </div>
              <div className="p-3 bg-slate-950 rounded-2xl border border-slate-850 flex flex-col justify-between">
                <span className="text-[10px] text-slate-500 font-mono font-bold uppercase block">XP Total</span>
                <span className="text-base sm:text-lg font-mono font-bold text-blue-400 mt-1 block">
                  ⭐ {gamification.xp}
                </span>
              </div>
              <div className="p-3 bg-slate-950 rounded-2xl border border-slate-850 flex flex-col justify-between">
                <span className="text-[10px] text-slate-500 font-mono font-bold uppercase block">Carga Horária</span>
                <span className="text-base sm:text-lg font-mono font-bold text-emerald-400 mt-1 block">
                  📚 {formatHourMinute(gamification.totalMinutesStudied)}
                </span>
              </div>
              <div className="p-3 bg-slate-950 rounded-2xl border border-slate-850 flex flex-col justify-between">
                <span className="text-[10px] text-slate-500 font-mono font-bold uppercase block">Tarefas</span>
                <span className="text-base sm:text-lg font-mono font-bold text-indigo-400 mt-1 block">
                  🎯 {logs.length} conc.
                </span>
              </div>
            </div>
          </div>

          {/* DYNAMIC LEADERS RANKING (RANKING GLOBAL) */}
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-3xl space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-sm font-bold text-slate-100">🏆 Ranking Educacional</h3>
                <p className="text-[10px] text-slate-450 mt-0.5">Ranking interativo de XP do NexarStudy.</p>
              </div>
              <span className="text-[9px] bg-indigo-950 text-indigo-400 font-mono border border-indigo-900/30 px-2 py-0.5 rounded">
                Liga Ouro
              </span>
            </div>

            {/* Sorted dynamic leaderboard layout */}
            <div className="space-y-2 bg-slate-950/40 p-3 rounded-2xl border border-slate-850">
              {leaderBoardList.map((competitor, idx) => {
                const isUser = competitor.isUser;
                const userPosition = idx + 1;
                return (
                  <div 
                    key={idx}
                    className={`p-2.5 rounded-xl border flex items-center justify-between smooth-transition ${
                      isUser 
                        ? 'bg-blue-600/10 border-blue-500/50 text-blue-200' 
                        : 'bg-slate-950 border-slate-900 text-slate-400'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 text-xs">
                      <span className={`w-5 font-mono font-black text-center ${
                        userPosition === 1 ? 'text-yellow-400' : userPosition === 2 ? 'text-slate-300' : 'text-slate-500'
                      }`}>
                        {userPosition}º
                      </span>
                      <span className="text-lg">{competitor.avatar}</span>
                      <span className={`font-semibold overflow-hidden text-ellipsis whitespace-nowrap max-w-[120px] ${isUser ? 'text-white' : 'text-slate-300'}`}>
                        {competitor.name}
                      </span>
                    </div>

                    <div className="text-right text-[10px] font-mono leading-none">
                      <span className="block font-bold text-slate-200">{competitor.xp} XP</span>
                      <span className="text-slate-500 text-[9px] mt-0.5 block">Lvl {competitor.level}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Active Challenges list (Desafios Ativos) */}
            <div className="space-y-2.5 pt-4 border-t border-slate-800/60">
              <span className="text-[10px] text-amber-500 font-mono font-bold uppercase tracking-wider block">⚡ Desafios Ativos</span>
              
              <div className="p-3 bg-slate-950 rounded-2xl border border-slate-850 text-xs">
                <span className="font-bold text-slate-200 block">🏆 Maratona de Estudos</span>
                <p className="text-[11px] text-slate-450 leading-relaxed mt-1">Conclua 3 pomodoros consecutivos nesta semana.</p>
                <span className="text-[10px] text-indigo-400 font-mono font-bold mt-2 block">+200 XP</span>
              </div>
            </div>
          </div>

          {/* DYNAMIC MOTIVATIONAL FRASING COMPLIANT (FRASE MOTIVACIONAL) */}
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-3xl space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-[10px] text-slate-500 uppercase font-mono tracking-widest font-bold">Incentivo do Coach</span>
              <button
                disabled={generatingQuote}
                onClick={fetchInteractiveQuote}
                title="Sincronizar Frase motivacional com IA"
                className="text-slate-500 hover:text-indigo-400 font-mono text-[10px] flex items-center gap-1.5 cursor-pointer disabled:opacity-50 smooth-transition"
              >
                <RefreshCw className={`w-3 h-3 ${generatingQuote ? 'animate-spin text-indigo-400' : ''}`} />
                IA Sincronizar
              </button>
            </div>

            <div className="p-4 bg-slate-950 rounded-2xl border border-slate-850 border-l-4 border-l-amber-500 relative">
              <p className="text-xs sm:text-sm text-slate-200 leading-normal italic font-sans font-medium">
                "{motivationalQuote}"
              </p>
              <div className="h-[1px] bg-slate-900 my-2" />
              <span className="text-[9px] text-slate-500 font-mono uppercase tracking-wider">Tutor EAD do NexarStudy</span>
            </div>
          </div>

        </div>

      </div>

      {/* FLOATING AI ASSISTANT OVERLAY CONV (ASSISTENTE IA FLUTUANTE) */}
      <div className="fixed bottom-6 right-6 z-50">
        
        {/* The Float Action Button trigger */}
        <button
          onClick={() => setIsFloatOpen(!isFloatOpen)}
          className={`w-14 h-14 rounded-full flex items-center justify-center cursor-pointer shadow-2xl scale-100 hover:scale-105 active:scale-95 smooth-transition relative border-2 ${
            isFloatOpen 
              ? 'bg-slate-900 text-rose-400 border-rose-500/40' 
              : 'bg-blue-600 hover:bg-blue-500 text-white border-blue-500 shadow-blue-500/10'
          }`}
          title="Abrir Assistente EAD"
          id="is_float_copilot_trigger"
        >
          {isFloatOpen ? (
            <span className="text-xl font-bold">✕</span>
          ) : (
            <>
              <MessageSquare className="w-6 h-6 text-white" />
              <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-rose-500 border-2 border-slate-950 rounded-full animate-ping" />
              <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-rose-500 border-2 border-slate-950 rounded-full" />
            </>
          )}
        </button>

        {/* Float conversational assistant dialogue card */}
        {isFloatOpen && (
          <div className="absolute bottom-16 right-0 w-80 sm:w-96 bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[440px] animate-slide-in">
            
            {/* Header title */}
            <div className="p-4 bg-slate-950 border-b border-slate-850 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-indigo-500/10 rounded-lg text-indigo-400">
                  <Sparkles className="w-4 h-4 animate-pulse" />
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-white font-display">Assistente IA de Estudos</h4>
                  <span className="text-[9px] text-indigo-400 font-mono">Modo Co-piloto EAD</span>
                </div>
              </div>

              <div className="text-[10px] bg-slate-900 text-slate-500 font-mono py-0.5 px-2 rounded-md">
                Online
              </div>
            </div>

            {/* Bubble conversation flow lists */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 max-h-[220px] bg-slate-900/60 min-h-[140px]">
              {floatQuestions.map((msg, index) => {
                const isAI = msg.sender === 'assistant';
                return (
                  <div key={msg.id || index} className={`flex ${isAI ? 'justify-start' : 'justify-end'}`}>
                    <div className={`p-3 rounded-2xl max-w-[240px] text-xs leading-relaxed ${
                      isAI 
                        ? 'bg-slate-950 border border-slate-850 text-slate-200' 
                        : 'bg-indigo-650 text-white font-medium shadow-md'
                    }`}>
                      <p className="whitespace-pre-wrap">{msg.text}</p>
                    </div>
                  </div>
                );
              })}
              <div ref={floatChatEndRef} />
            </div>

            {/* Shortcut action chips widget */}
            <div className="px-4 py-2 border-t border-slate-850 bg-slate-950 flex flex-wrap gap-1.5 items-center">
              <span className="text-[9px] font-mono text-slate-500 font-bold uppercase">Assistência Rápida:</span>
              <button
                onClick={() => handleSendFloatMessage(undefined, "Gere um resumo didático sobre a meta de estudo de hoje!")}
                className="text-[10px] bg-slate-900 hover:bg-slate-800 text-slate-300 py-1 px-2 rounded-lg border border-slate-800 smooth-transition cursor-pointer"
              >
                Summarize
              </button>
              <button
                onClick={() => handleSendFloatMessage(undefined, "Gere alguns exercícios rápidos baseados nas minhas matérias.")}
                className="text-[10px] bg-slate-900 hover:bg-slate-800 text-slate-300 py-1 px-2 rounded-lg border border-slate-800 smooth-transition cursor-pointer"
              >
                Exercícios
              </button>
              <button
                onClick={() => handleSendFloatMessage(undefined, "Qual seu melhor conselho prático para evitar o cansaço mental?")}
                className="text-[10px] bg-slate-900 hover:bg-slate-800 text-slate-300 py-1 px-2 rounded-lg border border-slate-800 smooth-transition cursor-pointer"
              >
                Dicas de Foco
              </button>
            </div>

            {/* Text Send Form input */}
            <form onSubmit={handleSendFloatMessage} className="p-3 bg-slate-900 border-t border-slate-850 flex gap-2">
              <input
                type="text"
                placeholder="Pergunte algo ao co-piloto..."
                value={floatInput}
                onChange={(e) => setFloatInput(e.target.value)}
                disabled={floatSending}
                className="flex-1 bg-slate-950 border border-slate-850 rounded-xl py-2 px-3 text-slate-100 text-xs focus:outline-none focus:border-indigo-600 font-sans"
              />
              <button
                type="submit"
                disabled={floatSending || !floatInput.trim()}
                className="bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl p-2 cursor-pointer smooth-transition transition-opacity disabled:opacity-40 flex items-center justify-center"
              >
                <Send className="w-3.5 h-3.5 fill-white" />
              </button>
            </form>

          </div>
        )}

      </div>

    </div>
  );
}

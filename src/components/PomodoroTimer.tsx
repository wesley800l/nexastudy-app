/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useMemo } from "react";
import { 
  Play, 
  Pause, 
  RotateCcw, 
  Sparkles, 
  CheckCircle, 
  Volume2, 
  TrendingUp, 
  ArrowLeft, 
  Clock, 
  Zap,
  Check,
  AlertTriangle
} from "lucide-react";
import { StudyTask, AppState } from "../types";

interface PomodoroTimerProps {
  state: AppState;
  selectedTaskFromDashboard?: StudyTask | null;
  onTimerComplete: (minutes: number, subject: string, taskId?: string) => void;
  onBackToDashboard: () => void;
}

type PomodoroMode = 'classic' | 'intermediate' | 'deep' | 'custom';

export default function PomodoroTimer({ 
  state, 
  selectedTaskFromDashboard, 
  onTimerComplete, 
  onBackToDashboard 
}: PomodoroTimerProps) {
  
  const subjectsList = state.profile.subjects;
  
  // Choose subject
  const [selectedSubject, setSelectedSubject] = useState<string>(
    selectedTaskFromDashboard ? selectedTaskFromDashboard.subject : (subjectsList[0]?.name || "Geral")
  );

  const [mode, setMode] = useState<PomodoroMode>(() => {
    if (selectedTaskFromDashboard) {
      const dur = selectedTaskFromDashboard.duration;
      if (dur === 25) return 'classic';
      if (dur === 45) return 'intermediate';
      if (dur === 60) return 'deep';
      return 'custom';
    }
    return 'classic';
  });
  
  // Custom mode parameters (editable)
  const [customFocus, setCustomFocus] = useState(() => {
    return selectedTaskFromDashboard ? selectedTaskFromDashboard.duration : 30;
  });
  const [customBreak, setCustomBreak] = useState(7);

  // Focus times mapped by mode (in minutes)
  const times = useMemo(() => {
    switch (mode) {
      case 'intermediate': return { focus: 45, breakTime: 10 };
      case 'deep': return { focus: 60, breakTime: 15 };
      case 'custom': return { focus: customFocus, breakTime: customBreak };
      case 'classic':
      default: return { focus: 25, breakTime: 5 };
    }
  }, [mode, customFocus, customBreak]);

  const [isBreak, setIsBreak] = useState(false);
  const [timeLeft, setTimeLeft] = useState(() => {
    const defaultFocus = selectedTaskFromDashboard ? selectedTaskFromDashboard.duration : 25;
    return defaultFocus * 60;
  });
  const [isRunning, setIsRunning] = useState(selectedTaskFromDashboard?.id.startsWith("quick-") || false);
  const [cheatMode, setCheatMode] = useState(false); // Speed up timer 100x for easy review!
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [vibeEnabled, setVibeEnabled] = useState(true);

  const isFirstMount = useRef(true);

  // Update timer remaining value when modes change
  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      if (selectedTaskFromDashboard?.id.startsWith("quick-")) {
        setIsRunning(true);
        return;
      }
    }
    setTimeLeft((isBreak ? times.breakTime : times.focus) * 60);
    setIsRunning(false);
  }, [times, isBreak, mode]);

  // Audio simulation trigger
  const playSound = () => {
    try {
      // Create synthesizer tone to warn the user safely in sandbox environments
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = "sine";
      osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5 note
      gain.gain.setValueAtTime(0, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.4, ctx.currentTime + 0.1);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8);
      osc.start();
      osc.stop(ctx.currentTime + 0.9);
    } catch (e) {
      console.log("Audio API is blocked or unavailable inside sandbox.");
    }
  };

  // Main tick Loop
  useEffect(() => {
    let intervalId: any = null;
    if (isRunning) {
      intervalId = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(intervalId);
            setIsRunning(false);
            handleTimeComplete();
            return 0;
          }
          return prev - 1;
        });
      }, cheatMode ? 10 : 1000); // 10ms tick when accelerated!
    } else {
      if (intervalId) clearInterval(intervalId);
    }

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [isRunning, cheatMode, isBreak, times, selectedSubject]);

  const handleTimeComplete = () => {
    if (soundEnabled) {
      playSound();
    }
    if (vibeEnabled && typeof navigator !== "undefined" && navigator.vibrate) {
      navigator.vibrate([200, 100, 200]);
    }
    if (!isBreak) {
      // Focus complete! Track time
      const minutesSpent = times.focus;
      onTimerComplete(minutesSpent, selectedSubject, selectedTaskFromDashboard?.id);
      setIsBreak(true);
      setTimeLeft(times.breakTime * 60);
    } else {
      // Break complete, switch back to study
      setIsBreak(false);
      setTimeLeft(times.focus * 60);
    }
  };

  const handleReset = () => {
    setIsRunning(false);
    setIsBreak(false);
    setTimeLeft(times.focus * 60);
  };

  const completedMinutesRatio = useMemo(() => {
    const totalSecs = (isBreak ? times.breakTime : times.focus) * 60;
    const elapsedSecs = totalSecs - timeLeft;
    return totalSecs > 0 ? elapsedSecs / totalSecs : 0;
  }, [timeLeft, times, isBreak]);

  // Real-time AI quotes during study
  const timerCoachMessage = useMemo(() => {
    if (isBreak) {
      return {
        quote: "Excelente esforço! Agora levante-se, alongue-se e beba um copo de água.",
        subinfo: "Estudos comprovam que pausas ativas aumentam a retenção em 22%."
      };
    }

    const elapsedPercent = Math.floor(completedMinutesRatio * 100);
    const weeklyProgress = Math.min(95, 60 + Math.floor(state.gamification.totalMinutesStudied / 6));

    if (elapsedPercent < 15) {
      return {
        quote: `Excelente início para estudar ${selectedSubject}. Mantenha a respiração calma.`,
        subinfo: `Você já acumulou ${formatMinutesDisplay(state.gamification.totalMinutesStudied)} focados esta semana.`
      };
    } else if (elapsedPercent < 45) {
      return {
        quote: "Muito bom! Sua mente está entrando no estado de fluxo cognitivo.",
        subinfo: "Dica: Mantenha o celular em outro cômodo ou no modo silencioso."
      };
    } else if (elapsedPercent < 80) {
      return {
        quote: `Você já concluiu cerca de ${weeklyProgress}% da sua meta semanal sugerida em EAD.`,
        subinfo: `Mais alguns minutos e você conquistará +${times.focus * 10} XP para subir de nível.`
      };
    } else {
      return {
        quote: "Reta final! Mais uns instantes e você finalizará o conteúdo planejado para hoje.",
        subinfo: "A consistência diária vence a genialidade desorganizada. Quase lá!"
      };
    }
  }, [completedMinutesRatio, isBreak, selectedSubject, times.focus, state.gamification.totalMinutesStudied]);

  function formatMinutesDisplay(totalMins: number) {
    if (totalMins < 60) return `${totalMins}m`;
    const h = Math.floor(totalMins / 60);
    const m = totalMins % 60;
    return m > 0 ? `${h}h ${m}m` : `${h}h`;
  }

  // Format MM:SS
  const formatTimerDigits = (totalSecs: number) => {
    const m = Math.floor(totalSecs / 60);
    const s = totalSecs % 60;
    const mStr = m < 10 ? `0${m}` : `${m}`;
    const sStr = s < 10 ? `0${s}` : `${s}`;
    return `${mStr}:${sStr}`;
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      
      {/* Back Header navigation */}
      <div className="flex items-center justify-between">
        <button 
          onClick={onBackToDashboard}
          className="flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-slate-100 smooth-transition cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Voltar ao Painel
        </button>

        {selectedTaskFromDashboard && (
          <span className="text-xs bg-blue-600/10 text-blue-400 border border-blue-500/15 py-1 px-3 rounded-lg font-mono">
            Focado na tarefa ativa
          </span>
        )}
      </div>

      <div className="grid md:grid-cols-12 gap-6 items-stretch">
        
        {/* Left column: Timer Display & Modes control */}
        <div className="md:col-span-8 bg-slate-900 border border-slate-800 p-6 sm:p-8 rounded-3xl flex flex-col justify-between">
          <div>
            <h2 className="font-display text-xl font-bold tracking-tight mb-2 text-slate-100 flex items-center gap-2">
              <Clock className="w-5 h-5 text-blue-400" /> Pomodoro Inteligente
            </h2>
            <p className="text-slate-400 text-xs mb-6">Selecione o nível de foco que mais se adapta ao seu pique mental hoje.</p>

            {/* Mode selection tabs */}
            <div className="grid grid-cols-4 gap-2 bg-slate-950 p-1 rounded-xl mb-6 border border-slate-850">
              {(['classic', 'intermediate', 'deep', 'custom'] as PomodoroMode[]).map((tabMode) => {
                const labels: Record<string, string> = {
                  classic: "Clássico",
                  intermediate: "Médio",
                  deep: "Profundo",
                  custom: "Manual"
                };
                return (
                  <button
                    key={tabMode}
                    onClick={() => {
                      setMode(tabMode);
                      setIsBreak(false);
                    }}
                    className={`text-[11px] font-medium py-1.5 rounded-lg smooth-transition ${
                      mode === tabMode 
                        ? 'bg-blue-600 text-white shadow-md' 
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {labels[tabMode]}
                  </button>
                );
              })}
            </div>

            {/* Custom Mode options if custom mode active */}
            {mode === 'custom' && (
              <div className="grid grid-cols-2 gap-4 bg-slate-950/60 p-4 rounded-2xl border border-slate-850 mb-6">
                <div>
                  <label className="block text-[10px] font-mono font-bold text-slate-400 uppercase mb-1">Minutos Foco</label>
                  <input 
                    type="number"
                    min="1"
                    max="180"
                    value={customFocus}
                    onChange={(e) => setCustomFocus(Math.max(1, Number(e.target.value)))}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg text-slate-100 font-mono py-1 px-2.5 text-xs focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono font-bold text-slate-400 uppercase mb-1">Minutos Intervalo</label>
                  <input 
                    type="number"
                    min="1"
                    max="60"
                    value={customBreak}
                    onChange={(e) => setCustomBreak(Math.max(1, Number(e.target.value)))}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg text-slate-100 font-mono py-1 px-2.5 text-xs focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>
            )}

            {/* Choose Subject inline */}
            {!selectedTaskFromDashboard && (
              <div className="mb-6">
                <label className="block text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider mb-2">Com o que focar agora?</label>
                <div className="flex gap-1.5 overflow-x-auto pb-2">
                  {subjectsList.map((sub, index) => (
                    <button
                      key={index}
                      onClick={() => {
                        setSelectedSubject(sub.name);
                        handleReset();
                      }}
                      className={`text-xs px-3 py-1.5 rounded-xl border font-medium whitespace-nowrap smooth-transition ${
                        selectedSubject === sub.name
                          ? 'bg-blue-600/10 border-blue-500 text-blue-300'
                          : 'bg-slate-950 border-slate-850 text-slate-400 hover:border-slate-800'
                      }`}
                    >
                      {sub.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Selected Subject banner */}
            <div className="bg-slate-950 p-3 rounded-2xl border border-slate-850 mb-8 flex justify-between items-center text-xs">
              <span className="text-slate-400 font-mono">Disciplinando:</span>
              <span className="text-blue-300 font-bold">{selectedSubject}</span>
            </div>
          </div>

          {/* Big timer circle */}
          <div className="flex flex-col items-center justify-center my-6">
            <div className={`w-52 h-52 sm:w-60 sm:h-60 rounded-full border-4 flex flex-col items-center justify-center relative smooth-transition shadow-[0_0_50px_rgba(30,41,59,0.5)] ${
              isBreak
                ? 'border-emerald-500/20' 
                : 'border-blue-500/20'
            }`}>
              
              {/* Spinning visual wrapper */}
              <svg className="absolute inset-0 w-full h-full -rotate-90">
                <circle 
                  cx="50%" 
                  cy="50%" 
                  r="48%" 
                  className={`fill-none stroke-[4] transition-all duration-300 ${
                    isBreak ? 'stroke-emerald-400' : 'stroke-blue-500'
                  }`}
                  strokeDasharray={`${2 * Math.PI * 110}`}
                  strokeDashoffset={`${2 * Math.PI * 110 * (1 - completedMinutesRatio)}`}
                />
              </svg>

              <span className={`text-[10px] font-bold uppercase tracking-widest ${isBreak ? 'text-emerald-400 animate-pulse' : 'text-blue-400'}`}>
                {isBreak ? 'Intervalo de Descanso' : 'Foco Ativo'}
              </span>
              <span className="text-4xl sm:text-5xl font-mono font-bold tracking-tight text-white mt-1">
                {formatTimerDigits(timeLeft)}
              </span>
              <span className="text-[10px] text-slate-500 mt-2 font-mono">
                {isBreak ? `${times.breakTime} min totais` : `${times.focus} min totais`}
              </span>
            </div>

            {/* Play/Pause control buttons */}
            <div className="flex items-center gap-4 mt-8">
              <button
                onClick={handleReset}
                title="Reiniciar Timer"
                className="p-3 bg-slate-950 hover:bg-slate-850 border border-slate-800 text-slate-400 hover:text-slate-100 rounded-xl smooth-transition cursor-pointer"
              >
                <RotateCcw className="w-5 h-5" />
              </button>

              <button
                onClick={() => setIsRunning(!isRunning)}
                className={`py-3.5 px-8 rounded-full font-bold flex items-center gap-2 text-white smooth-transition cursor-pointer shadow-lg ${
                  isRunning 
                    ? 'bg-amber-600 hover:bg-amber-500 shadow-amber-950/20' 
                    : isBreak
                      ? 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-950/20'
                      : 'bg-blue-600 hover:bg-blue-500 shadow-blue-950/20'
                }`}
              >
                {isRunning ? (
                  <>
                    <Pause className="w-5 h-5 fill-white" /> Pausar
                  </>
                ) : (
                  <>
                    <Play className="w-5 h-5 fill-white" /> Iniciar
                  </>
                )}
              </button>

              {/* Developer Cheat Mode simulator */}
              <button
                onClick={() => setIsRunning(false) || handleTimeComplete()}
                title="Avançar diretamente para o fim"
                className="p-3 bg-slate-950 hover:bg-teal-950/40 border border-slate-800 hover:border-teal-800 text-slate-400 hover:text-teal-400 rounded-xl smooth-transition cursor-pointer"
              >
                <Check className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Right column: Copilot Motivation & Stats tracking */}
        <div className="md:col-span-4 bg-slate-900 border border-slate-800 p-6 sm:p-8 rounded-3xl flex flex-col justify-between">
          
          <div className="space-y-6">
            <h3 className="font-display text-sm font-semibold text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-yellow-500 animate-pulse" /> Treinador Inteligente
            </h3>

            {/* Main AI Speech bubble container */}
            <div className="p-4 bg-slate-950 rounded-2xl border border-slate-850 relative">
              <div className="absolute top-4 -left-2 w-4 h-4 bg-slate-950 border-l border-b border-slate-850 rotate-45" />
              <p className="text-xs sm:text-sm text-slate-200 leading-normal font-sans italic">
                "{timerCoachMessage.quote}"
              </p>
              <div className="h-[1px] bg-slate-850 my-3" />
              <p className="text-[10px] text-slate-400 leading-normal">
                {timerCoachMessage.subinfo}
              </p>
            </div>

            {/* Streak & level reward alerts */}
            <div className="p-4 bg-blue-950/30 border border-blue-900/30 rounded-2xl space-y-3">
              <h4 className="text-xs font-bold text-blue-300 flex items-center gap-1">
                <Zap className="w-3.5 h-3.5 text-blue-400" /> Recompensa de Conclusão:
              </h4>
              <div className="space-y-2 text-xs text-slate-400">
                <p className="flex justify-between">
                  <span>Pontos de Experiência</span>
                  <span className="font-mono text-emerald-400">+{times.focus * 10} XP</span>
                </p>
                <p className="flex justify-between">
                  <span>Status do Nível</span>
                  <span className="text-blue-300">Nível {state.gamification.level}</span>
                </p>
                <p className="flex justify-between">
                  <span>Sequência Atual</span>
                  <span className="text-orange-400 font-bold">{state.gamification.streak} dias</span>
                </p>
              </div>
            </div>
          </div>

          {/* Sound & vibration toggles */}
          <div className="space-y-4 pt-4 border-t border-slate-850/60">
            <div className="flex items-center justify-between">
              <div className="flex flex-col">
                <span className="text-xs font-semibold text-slate-300">Som de Conclusão</span>
                <span className="text-[10px] text-slate-500">Alerta sonoro de fim de ciclo</span>
              </div>
              <button
                onClick={() => setSoundEnabled(!soundEnabled)}
                className={`w-10 h-5.5 rounded-full p-0.5 smooth-transition flex items-center ${
                  soundEnabled ? 'bg-blue-600 justify-end' : 'bg-slate-950 border border-slate-800 justify-start'
                }`}
              >
                <div className="w-4 h-4 bg-white rounded-full shadow-sm" />
              </button>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex flex-col">
                <span className="text-xs font-semibold text-slate-300">Vibração no Celular</span>
                <span className="text-[10px] text-slate-500">Feedback físico de alerta</span>
              </div>
              <button
                onClick={() => setVibeEnabled(!vibeEnabled)}
                className={`w-10 h-5.5 rounded-full p-0.5 smooth-transition flex items-center ${
                  vibeEnabled ? 'bg-blue-600 justify-end' : 'bg-slate-950 border border-slate-800 justify-start'
                }`}
              >
                <div className="w-4 h-4 bg-white rounded-full shadow-sm" />
              </button>
            </div>
          </div>

          {/* Cheat Mode speed toggle option */}
          <div className="mt-8 pt-6 border-t border-slate-850/60 flex items-center justify-between">
            <div className="flex flex-col">
              <span className="text-xs font-semibold text-slate-300 flex items-center gap-1">
                Acelerar Tempo (100x)
              </span>
              <span className="text-[10px] text-slate-500">Útil para validar fluxos</span>
            </div>
            <button
              onClick={() => setCheatMode(!cheatMode)}
              className={`w-12 h-6 rounded-full p-1 smooth-transition ${
                cheatMode ? 'bg-indigo-600' : 'bg-slate-950 border border-slate-800'
              }`}
            >
              <div className={`w-4 h-4 bg-white rounded-full transition-transform duration-300 ${
                cheatMode ? 'translate-x-6' : 'translate-x-0'
              }`} />
            </button>
          </div>

        </div>

      </div>
    </div>
  );
}

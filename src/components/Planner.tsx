/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from "react";
import { 
  Calendar, 
  Clock, 
  Sparkles, 
  Check, 
  Plus, 
  AlertTriangle, 
  TrendingUp, 
  Zap, 
  RefreshCw, 
  CheckCircle2, 
  X,
  BookOpen
} from "lucide-react";
import { AppState, StudyTask, DayPlan } from "../types";

interface PlannerProps {
  state: AppState;
  onAddTask: (day: string, task: Omit<StudyTask, "id" | "completed">) => void;
  onToggleTaskComplete: (day: string, taskId: string) => void;
  onApplyRescueSchedule: (extraMinutesPerDay: number, daysToRescue: number) => void;
  onSimulateMissedStudies: (minutes: number) => void;
}

export default function Planner({ 
  state, 
  onAddTask, 
  onToggleTaskComplete, 
  onApplyRescueSchedule,
  onSimulateMissedStudies
}: PlannerProps) {
  
  const { dailySchedule, profile, procrastinatedMinutesCount } = state;
  const [selectedDay, setSelectedDay] = useState<string>("Segunda");

  // Custom task form
  const [showAddForm, setShowAddForm] = useState(false);
  const [subName, setSubName] = useState(profile.subjects[0]?.name || "");
  const [duration, setDuration] = useState(30);
  const [timeRange, setTimeRange] = useState("19:00 - 19:30");

  // IA Rescue generation state
  const [loadingRescue, setLoadingRescue] = useState(false);
  const [rescuePlan, setRescuePlan] = useState<{
    impactText: string;
    solutionText: string;
    suggestedSplitMinutes: number;
    daysNeeded: number;
    motivationQuote: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const selectedDayPlan = useMemo(() => {
    return dailySchedule.find((d) => d.day === selectedDay) || { day: selectedDay, tasks: [] };
  }, [dailySchedule, selectedDay]);

  const handleAddNewTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subName) return;
    onAddTask(selectedDay, {
      subject: subName,
      duration,
      recommendedTime: timeRange,
      day: selectedDay
    });
    setShowAddForm(false);
  };

  // Call the AI Anti-Procrastination Rescue API endpoint
  const requestIARescue = async () => {
    if (procrastinatedMinutesCount <= 0) {
      setError("Você não tem minutos procrastinados para resgatar. Se quiser testar o resgate automático, use o botão de simulação abaixo!");
      return;
    }

    setLoadingRescue(true);
    setRescuePlan(null);
    setError(null);

    try {
      const response = await fetch("/api/gemini/rescue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          procrastinatedMinutes: procrastinatedMinutesCount,
          subjects: profile.subjects.map(s => s.name)
        })
      });

      if (!response.ok) {
        throw new Error("Erro no servidor de IA");
      }

      const plan = await response.json();
      setRescuePlan(plan);
    } catch (err) {
      console.error(err);
      // Offline fallback plan if Gemini request fails or isn't set up yet
      const fallbackDays = 5;
      const split = Math.round(procrastinatedMinutesCount / fallbackDays);
      setRescuePlan({
        impactText: `Deixar de estudar ${procrastinatedMinutesCount} minutos desequilibra sua curva de esquecimento, fazendo com que você esqueça até 50% do conteúdo na próxima prova.`,
        solutionText: `Dividimos esses ${procrastinatedMinutesCount} minutos em parcelas amigáveis de +${split} minutos por dia nos próximos ${fallbackDays} dias.`,
        suggestedSplitMinutes: split,
        daysNeeded: fallbackDays,
        motivationQuote: "O sucesso é o produto de pequenos hábitos diários, não de grandes saltos únicos na véspera da prova."
      });
    } finally {
      setLoadingRescue(false);
    }
  };

  const applyRescue = () => {
    if (!rescuePlan) return;
    onApplyRescueSchedule(rescuePlan.suggestedSplitMinutes, rescuePlan.daysNeeded);
    setRescuePlan(null);
  };

  return (
    <div className="space-y-6">
      
      {/* Intro Banner */}
      <div className="bg-slate-900/60 p-6 rounded-3xl border border-slate-800/80">
        <h2 className="font-display text-lg font-bold">📅 Planejador e Cronograma Semanal</h2>
        <p className="text-slate-400 text-xs mt-1">Acompanhe seu roteiro diário estruturado para maximizar os resultados do EAD baseado nas matérias de maior dificuldade.</p>
      </div>

      {/* Grid: 7 days switcher + current day details */}
      <div className="grid lg:grid-cols-12 gap-6">
        
        {/* Days of week picker (collapsible/list) */}
        <div className="lg:col-span-4 bg-slate-900 border border-slate-800 p-4 sm:p-5 rounded-3xl space-y-2">
          <h3 className="text-xs font-mono font-bold text-slate-400 uppercase px-2 mb-3">Dias da Semana</h3>
          {dailySchedule.map((dayPlan) => {
            const isSelected = dayPlan.day === selectedDay;
            const completedCount = dayPlan.tasks.filter((t) => t.completed).length;
            const totalCount = dayPlan.tasks.length;
            const isPerfect = totalCount > 0 && completedCount === totalCount;

            return (
              <button
                key={dayPlan.day}
                onClick={() => setSelectedDay(dayPlan.day)}
                className={`w-full flex items-center justify-between p-3.5 rounded-2xl border text-sm font-semibold smooth-transition ${
                  isSelected 
                    ? 'bg-blue-600/10 border-blue-500 text-blue-300' 
                    : 'bg-slate-950/40 border-slate-900 text-slate-400 hover:border-slate-800'
                }`}
              >
                <span>{dayPlan.day}</span>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono text-slate-500">
                    {completedCount}/{totalCount} tarefas
                  </span>
                  {isPerfect && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 fill-emerald-500/10" />
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Tasks list of chosen day */}
        <div className="lg:col-span-8 bg-slate-900 border border-slate-800 p-6 rounded-3xl relative">
          
          <div className="flex justify-between items-center mb-6">
            <div>
              <h3 className="font-display text-base font-bold text-slate-100">Roteiro de {selectedDay}</h3>
              <p className="text-slate-400 text-xs">Acompanhe o check-list de atividades para esse dia</p>
            </div>
            
            <button 
              onClick={() => setShowAddForm(!showAddForm)}
              className="text-xs font-semibold bg-slate-800 hover:bg-slate-750 text-slate-300 py-1.5 px-3 rounded-lg border border-slate-705 flex items-center gap-1.5 cursor-pointer smooth-transition"
            >
              {showAddForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5 text-blue-400" />}
              {showAddForm ? 'Cancelar' : 'Nova Tarefa'}
            </button>
          </div>

          {/* Add custom Study Task panel style */}
          {showAddForm && (
            <form onSubmit={handleAddNewTask} className="mb-6 p-4 bg-slate-950/80 rounded-2xl border border-slate-800 space-y-4">
              <h4 className="text-xs font-bold text-blue-400 uppercase tracking-wider">Adicionar Bloco de Trabalho</h4>
              
              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[10px] text-slate-400 font-mono mb-1">Matéria</label>
                  <select
                    value={subName}
                    onChange={(e) => setSubName(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 px-3 text-slate-300 text-xs focus:outline-none focus:border-blue-500"
                  >
                    {profile.subjects.map((sub, i) => (
                      <option key={i} value={sub.name}>{sub.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] text-slate-400 font-mono mb-1">Duração (Minutos)</label>
                  <input
                    type="number"
                    min="15"
                    max="180"
                    value={duration}
                    onChange={(e) => setDuration(Number(e.target.value))}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 px-3 text-slate-100 text-xs font-mono focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[10px] text-slate-400 font-mono mb-1">Horário Sugerido</label>
                  <input
                    type="text"
                    value={timeRange}
                    onChange={(e) => setTimeRange(e.target.value)}
                    placeholder="Ex: 19:00 - 19:30"
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 px-3 text-slate-100 text-xs focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs py-2 px-4 rounded-xl flex items-center gap-1 cursor-pointer smooth-transition"
                >
                  Confirmar Bloco
                </button>
              </div>
            </form>
          )}

          {/* Render tasks list */}
          {selectedDayPlan.tasks.length === 0 ? (
            <div className="text-center py-12 bg-slate-950/40 rounded-2xl border border-dashed border-slate-800">
              <Calendar className="w-8 h-8 text-slate-650 mx-auto mb-2" />
              <p className="text-sm text-slate-400 italic">Sem estudos marcados para {selectedDay}.</p>
              <p className="text-xs text-slate-500 mt-1">Insira uma tarefa personalizada ou aproveite de folga!</p>
            </div>
          ) : (
            <div className="space-y-3">
              {selectedDayPlan.tasks.map((task) => (
                <div 
                  key={task.id}
                  className={`p-4 rounded-2xl border flex items-center justify-between smooth-transition ${
                    task.completed 
                      ? 'bg-emerald-500/5 border-emerald-500/10 text-slate-450' 
                      : 'bg-slate-950/60 border-slate-850/80 hover:border-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => onToggleTaskComplete(selectedDay, task.id)}
                      className={`w-5 h-5 rounded-md border flex items-center justify-center smooth-transition cursor-pointer ${
                        task.completed 
                          ? 'bg-emerald-600 border-emerald-500 text-white' 
                          : 'bg-slate-900 border-slate-700 text-transparent hover:border-slate-600'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5 font-bold" />
                    </button>
                    <div>
                      <span className={`text-xs font-semibold ${task.completed ? 'line-through text-slate-500' : 'text-slate-100'}`}>
                        {task.subject}
                      </span>
                      <div className="flex items-center gap-2 text-[10px] text-slate-450 mt-0.5 font-mono">
                        <span className="flex items-center gap-1 text-slate-400"><Clock className="w-3 h-3 text-slate-500" /> {task.duration} min</span>
                        <span>•</span>
                        <span className="text-slate-400">{task.recommendedTime}</span>
                      </div>
                    </div>
                  </div>

                  <span className={`text-[10px] font-mono font-semibold uppercase tracking-wider py-0.5 px-2.5 rounded-full ${
                    task.completed 
                      ? 'bg-emerald-500/10 text-emerald-300' 
                      : 'bg-blue-600/10 text-blue-300'
                  }`}>
                    {task.completed ? 'Cumprido' : 'Pendente'}
                  </span>
                </div>
              ))}
            </div>
          )}

        </div>

      </div>

      {/* Procrastination Rescue panel */}
      <div className="bg-gradient-to-br from-slate-900 to-amber-950/20 p-6 rounded-3xl border border-slate-800 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-amber-500/5 rounded-full blur-3xl opacity-60" />
        
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div className="space-y-1 max-w-xl">
            <h3 className="font-display text-base font-bold text-slate-150 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-500" /> Painel Anti-Procrastinação EAD
            </h3>
            <p className="text-slate-350 text-xs">
              Deixou de estudar nos dias passados quebrando a sequência? O treinador faz a redistribuição matemática automática de metas de forma segura.
            </p>
          </div>

          <div className="flex items-center gap-3 bg-slate-950 p-2 rounded-2xl border border-slate-850">
            <div className="text-right">
              <span className="block text-xs font-semibold text-slate-400">Dívida de Estudos</span>
              <span className="text-sm font-bold font-mono text-amber-400">{procrastinatedMinutesCount} min procrastinados</span>
            </div>
            
            <button
              onClick={requestIARescue}
              disabled={loadingRescue}
              className="bg-amber-600 hover:bg-amber-500 text-white font-semibold text-xs py-2 px-4 rounded-xl cursor-pointer disabled:opacity-50 smooth-transition flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingRescue ? 'animate-spin' : ''}`} />
              Reorganizar com IA
            </button>
          </div>
        </div>

        {/* AI response panel inside */}
        {rescuePlan && (
          <div className="mt-6 p-4 bg-slate-950/90 rounded-2xl border border-amber-500/20 space-y-4 animate-fade-in z-10 relative">
            <h4 className="text-xs font-bold text-amber-400 flex items-center gap-1">
              <Sparkles className="w-4 h-4 text-yellow-400 animate-bounce" /> Plano de Recuperação Recomendado pela IA:
            </h4>

            <div className="grid sm:grid-cols-2 gap-4 text-xs">
              <div className="p-3 bg-slate-900 rounded-xl space-y-1">
                <span className="block uppercase text-[10px] font-bold text-rose-400 tracking-wider">Impacto Analisado</span>
                <p className="text-slate-300 leading-normal">{rescuePlan.impactText}</p>
              </div>

              <div className="p-3 bg-slate-900 rounded-xl space-y-1">
                <span className="block uppercase text-[10px] font-bold text-amber-400 tracking-wider">Metodologia Proposta</span>
                <p className="text-slate-300 leading-normal">{rescuePlan.solutionText}</p>
              </div>
            </div>

            <div className="p-3 bg-amber-500/5 rounded-xl border border-amber-500/10 text-xs italic text-slate-350">
              "{rescuePlan.motivationQuote}"
            </div>

            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setRescuePlan(null)}
                className="bg-slate-900 hover:bg-slate-800 text-slate-350 py-1.5 px-4 rounded-xl text-xs border border-slate-750 smooth-transition"
              >
                Ignorar
              </button>
              
              <button
                onClick={applyRescue}
                className="bg-amber-600 hover:bg-amber-500 text-white py-1.5 px-4 rounded-xl text-xs font-semibold smooth-transition"
              >
                Aplicar Resgate (+{rescuePlan.suggestedSplitMinutes}min diários por {rescuePlan.daysNeeded} dias)
              </button>
            </div>
          </div>
        )}

        {error && (
          <div className="mt-4 p-3 bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs rounded-xl">
            {error}
          </div>
        )}

        {/* Developer Simulation Controls for Procrastination */}
        <div className="mt-6 pt-5 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="text-slate-550 font-mono">⚠️ Controles de Simulação Acadêmica para testes:</span>
          <div className="flex gap-2">
            <button
              onClick={() => onSimulateMissedStudies(30)}
              className="bg-slate-950 hover:bg-slate-900 text-slate-400 py-1.5 px-3 rounded-lg border border-slate-850 text-[11px]"
            >
              +30 min procrastinados (Simular ontem)
            </button>
            
            <button
              onClick={() => onSimulateMissedStudies(60)}
              className="bg-slate-950 hover:bg-slate-900 text-slate-405 py-1.5 px-3 rounded-lg border border-slate-850 text-[11px]"
            >
              +60 min procrastinados (Simular ontem)
            </button>
          </div>
        </div>

      </div>

    </div>
  );
}

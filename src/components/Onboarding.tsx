/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import logoSrc from "../assets/images/nexar_study_logo_1780142833600.png";
import { 
  Sparkles, 
  Plus, 
  Trash2, 
  BookOpen, 
  Calendar, 
  Clock, 
  Zap, 
  ChevronRight, 
  Target, 
  GraduationCap, 
  Building 
} from "lucide-react";
import { UserProfile, Subject } from "../types";

interface OnboardingProps {
  onComplete: (profile: UserProfile, generatedSchedule?: any) => void;
  initialName?: string;
}

export default function Onboarding({ onComplete, initialName }: OnboardingProps) {
  const [name, setName] = useState(initialName || "");
  const [course, setCourse] = useState("");
  const [institution, setInstitution] = useState("");
  const [goal, setGoal] = useState("Ser aprovado com ótimas notas e criar rotina");
  const [availableHours, setAvailableHours] = useState(2);
  const [selectedShifts, setSelectedShifts] = useState<string[]>(["Noite"]);
  
  // Subject state
  const [subjects, setSubjects] = useState<Subject[]>([
    { name: "Cálculo I", difficulty: "Difícil" },
    { name: "Algoritmos", difficulty: "Médio" }
  ]);
  const [newSubName, setNewSubName] = useState("");
  const [newSubDiff, setNewSubDiff] = useState<"Fácil" | "Médio" | "Difícil">("Médio");
  const [newSubExam, setNewSubExam] = useState("");
  const [newSubWork, setNewSubWork] = useState("");
  
  const [loading, setLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const toggleShift = (shift: string) => {
    if (selectedShifts.includes(shift)) {
      setSelectedShifts(selectedShifts.filter((s) => s !== shift));
    } else {
      setSelectedShifts([...selectedShifts, shift]);
    }
  };

  const addSubject = () => {
    if (!newSubName.trim()) return;
    const sub: Subject = {
      name: newSubName.trim(),
      difficulty: newSubDiff,
      examDate: newSubExam || undefined,
      workDate: newSubWork || undefined
    };
    setSubjects([...subjects, sub]);
    setNewSubName("");
    setNewSubDiff("Médio");
    setNewSubExam("");
    setNewSubWork("");
  };

  const removeSubject = (index: number) => {
    setSubjects(subjects.filter((_, i) => i !== index));
  };

  const startLoadingAnimation = () => {
    const steps = [
      "Analisando seus horários livres...",
      "Identificando disciplinas críticas de maior dificuldade...",
      "Calculando intervalos saudáveis de descanso (Pomodoro)...",
      "Sincronizando datas de provas e entregas...",
      "Estruturando seu cronograma sob medida com a IA..."
    ];
    
    setLoadingStep(0);
    const interval = setInterval(() => {
      setLoadingStep((prev) => {
        if (prev >= steps.length - 1) {
          clearInterval(interval);
          return prev;
        }
        return prev + 1;
      });
    }, 2000);

    return () => clearInterval(interval);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Por favor, digite seu nome.");
      return;
    }
    if (!course.trim()) {
      setError("Por favor, informe seu curso.");
      return;
    }
    if (subjects.length === 0) {
      setError("Adicione pelo menos uma matéria para estudar!");
      return;
    }
    if (selectedShifts.length === 0) {
      setError("Selecione pelo menos um período disponível para estudar.");
      return;
    }

    setLoading(true);
    setError(null);
    const cancelAnim = startLoadingAnimation();

    const profile: UserProfile = {
      name: name.trim(),
      course: course.trim(),
      institution: institution.trim(),
      subjects,
      availableHoursPerDay: Number(availableHours),
      availableTimes: selectedShifts,
      goal: goal.trim(),
      onboarded: true,
    };

    try {
      const response = await fetch("/api/gemini/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profile),
      });

      if (!response.ok) {
        const errJson = await response.json();
        throw new Error(errJson.error || "Erro de rede no servidor backend");
      }

      const generatedSchedule = await response.json();
      onComplete(profile, generatedSchedule);
    } catch (err: any) {
      console.error(err);
      // Generate standard fallback offline schedule to guarantee seamless experience
      const defaultTasks = subjects.map((sub, idx) => ({
        id: `offline-${idx}-${Date.now()}`,
        subject: sub.name,
        duration: 35,
        completed: false,
        recommendedTime: selectedShifts.includes("Noite") ? "19:00 - 19:35" : selectedShifts.includes("Tarde") ? "14:00 - 14:35" : "09:00 - 09:35",
      }));

      const daysOfWeek = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"];
      const fallbackSchedule = {
        dailySchedule: daysOfWeek.map((day, dIdx) => ({
          day,
          tasks: [
            {
              ...defaultTasks[dIdx % defaultTasks.length],
              id: `offline-${day}-${Date.now()}`
            }
          ]
        }))
      };

      setError("Não foi possível conectar com a IA para estruturar a agenda. Mas não se preocupe! Geramos uma agenda local de segurança para você começar já!");
      setTimeout(() => {
        onComplete(profile, fallbackSchedule);
      }, 3500);
    } finally {
      cancelAnim();
      setLoading(false);
    }
  };

  const stepsText = [
    "Analisando seus horários livres...",
    "Identificando disciplinas críticas de maior dificuldade...",
    "Calculando intervalos saudáveis de descanso (Pomodoro)...",
    "Sincronizando datas de provas e entregas...",
    "Estruturando seu cronograma sob medida com a IA..."
  ];

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-950 text-slate-100 p-6 relative overflow-hidden">
        {/* Decorative Grid */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] opacity-30" />
        
        <div className="z-10 text-center max-w-md w-full px-4">
          <div className="w-20 h-20 bg-blue-600/10 border-2 border-blue-500 rounded-2xl flex items-center justify-center mx-auto mb-6 relative">
            <Sparkles className="w-10 h-10 text-blue-400 animate-pulse" />
            <div className="absolute -inset-1 rounded-2xl border border-blue-500/50 animate-ping opacity-75" />
          </div>
          
          <h2 className="font-display text-2xl font-bold tracking-tight mb-2">
            Montando Seu Treinamento Inteligente
          </h2>
          <p className="text-slate-400 text-sm mb-8">
            Analisando seus hábitos e definindo táticas personalizadas...
          </p>
          
          {/* Progress bar */}
          <div className="w-full bg-slate-800 rounded-full h-2 mb-4 overflow-hidden">
            <div 
              className="bg-blue-500 h-full rounded-full transition-all duration-1000"
              style={{ width: `${((loadingStep + 1) / stepsText.length) * 100}%` }}
            />
          </div>

          <p className="text-blue-400 text-sm font-mono tracking-wide animate-pulse">
            &gt; {stepsText[loadingStep]}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-slate-950 text-slate-100">
      {/* Visual side panel */}
      <div className="lg:col-span-5 bg-slate-900 border-r border-slate-800 p-8 flex flex-col justify-between relative overflow-hidden hidden lg:flex">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 via-transparent to-purple-500/5" />
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-blue-600/20 rounded-full blur-3xl opacity-50" />
        
        <div className="z-10">
          <div className="flex items-center gap-3 mb-12">
            <img 
              src={logoSrc} 
              alt="NexarStudy Logo" 
              className="w-12 h-12 object-contain" 
              referrerPolicy="no-referrer"
            />
            <div>
              <span className="font-display text-2xl font-black tracking-tight bg-gradient-to-r from-blue-400 to-indigo-300 bg-clip-text text-transparent block">
                NexarStudy
              </span>
              <span className="text-[10px] uppercase tracking-wider font-mono text-slate-400 block -mt-1 font-semibold">
                APRENDA. EVOLUA. ALCANCE MAIS.
              </span>
            </div>
          </div>

          <div className="space-y-6 mt-12">
            <h1 className="font-display text-4xl font-extrabold tracking-tight leading-tight">
              Seu treinador pessoal de estudos EAD.
            </h1>
            <p className="text-slate-400 text-base leading-relaxed">
              Diga adeus à procrastinação acadêmica. Com Pomodoro Inteligente, acompanhamento comportamental da IA e gamificação, criamos a disciplina necessária para acelerar seus resultados.
            </p>
          </div>
        </div>

        <div className="z-10 space-y-4">
          <div className="p-4 bg-slate-950/60 border border-slate-800/80 rounded-2xl flex items-start gap-3">
            <Zap className="w-5 h-5 text-amber-400 mt-1 flex-shrink-0" />
            <div>
              <h4 className="text-sm font-semibold">Orientação Direta</h4>
              <p className="text-xs text-slate-400 mt-0.5">Sem perguntas vagas. O NexarStudy te direciona exatamente ao que precisa ser praticado para atingir a meta.</p>
            </div>
          </div>
          
          <div className="p-4 bg-slate-950/60 border border-slate-800/80 rounded-2xl flex items-start gap-3">
            <Target className="w-5 h-5 text-indigo-400 mt-1 flex-shrink-0" />
            <div>
              <h4 className="text-sm font-semibold">Sistema Recuperador</h4>
              <p className="text-xs text-slate-400 mt-0.5">Se você falhar em um dia, a nossa IA recalcula as metas para recuperar o cronograma sem cansaço extremo.</p>
            </div>
          </div>
        </div>

        <div className="z-10 text-xs text-slate-500 font-mono">
          Desenvolvido com IA Avançada para Universitários & Concursandos
        </div>
      </div>

      {/* Main onboarding form panel */}
      <div className="lg:col-span-7 p-6 sm:p-12 flex flex-col justify-center overflow-y-auto max-h-screen">
        <div className="max-w-2xl mx-auto w-full">
          {/* Header Mobile Only */}
          <div className="flex items-center gap-3 mb-8 lg:hidden">
            <img 
              src={logoSrc} 
              alt="NexarStudy Logo" 
              className="w-10 h-10 object-contain" 
              referrerPolicy="no-referrer"
            />
            <div>
              <span className="font-display text-lg font-black tracking-tight bg-gradient-to-r from-blue-400 to-indigo-300 bg-clip-text text-transparent block leading-tight">
                NexarStudy
              </span>
              <span className="text-[8px] uppercase tracking-wider font-mono text-slate-450 block leading-none font-semibold">
                APRENDA. EVOLUA. ALCANCE MAIS.
              </span>
            </div>
          </div>

          <div className="mb-8">
            <div className="inline-flex items-center gap-1.5 font-mono text-xs text-blue-400 font-medium tracking-wide uppercase bg-blue-400/5 px-2.5 py-1 rounded-full border border-blue-400/20 mb-3">
              <Sparkles className="w-3.5 h-3.5" /> Cadastro Inteligente
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-100">
              Personalize seu Treinamento
            </h2>
            <p className="text-slate-400 text-sm mt-1">
              Forneça suas disciplinas acadêmicas e horários. O algoritmo de IA estruturará seu plano exclusivo.
            </p>
          </div>

          {error && (
            <div className="mb-6 p-4 bg-amber-500/10 border border-amber-500/30 text-amber-300 text-sm rounded-xl">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Step 1: Basic Stats */}
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                  Como quer ser chamado?
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    placeholder="Seu nome"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2.5 px-4 text-slate-100 text-sm focus:outline-none focus:border-blue-500 font-sans"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                  Qual é o seu Curso ou Foco?
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Engenharia de Software, Medicina"
                  value={course}
                  onChange={(e) => setCourse(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2.5 px-4 text-slate-100 text-sm focus:outline-none focus:border-blue-500 font-sans"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1">
                  <Building className="w-3.5 h-3.5" /> Instituição de Ensino
                </label>
                <input
                  type="text"
                  placeholder="Ex: USP EAD, Uninter, Estácio"
                  value={institution}
                  onChange={(e) => setInstitution(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2.5 px-4 text-slate-100 text-sm focus:outline-none focus:border-blue-500 font-sans"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1">
                  <Target className="w-3.5 h-3.5" /> Descreva seu Objetivo Principal
                </label>
                <input
                  type="text"
                  required
                  value={goal}
                  onChange={(e) => setGoal(e.target.value)}
                  placeholder="Ex: Passar no Concurso, nota 10 no TCC"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2.5 px-4 text-slate-100 text-sm focus:outline-none focus:border-blue-500 font-sans"
                />
              </div>
            </div>

            {/* Time constraints */}
            <div className="bg-slate-900/60 p-4 border border-slate-800 rounded-xl grid sm:grid-cols-2 gap-6">
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-blue-400" /> Horas livres por dia: {availableHours}h
                </label>
                <input
                  type="range"
                  min="1"
                  max="12"
                  value={availableHours}
                  onChange={(e) => setAvailableHours(Number(e.target.value))}
                  className="w-full accent-blue-500"
                />
                <div className="flex justify-between text-[10px] text-slate-500 mt-1 font-mono">
                  <span>1 hora</span>
                  <span>6 horas</span>
                  <span>12 horas</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                  Períodos Disponíveis
                </label>
                <div className="flex gap-2">
                  {["Manhã", "Tarde", "Noite"].map((shift) => (
                    <button
                      key={shift}
                      type="button"
                      onClick={() => toggleShift(shift)}
                      className={`flex-1 text-xs py-2 px-3 rounded-lg border font-medium smooth-transition ${
                        selectedShifts.includes(shift)
                          ? "bg-blue-600/20 border-blue-500 text-blue-300"
                          : "bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700"
                      }`}
                    >
                      {shift}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Step 3: Add Subjects with metadata */}
            <div className="p-4 border border-slate-850 bg-slate-925 rounded-2xl space-y-4">
              <h3 className="text-sm font-semibold text-slate-200 flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-indigo-400" /> Adicionar Matérias de Estudo
              </h3>
              
              {/* Form elements to add new subject */}
              <div className="grid sm:grid-cols-12 gap-3">
                <div className="sm:col-span-5">
                  <input
                    type="text"
                    placeholder="Nome da matéria (ex: Cálculo I)"
                    value={newSubName}
                    onChange={(e) => setNewSubName(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 px-3 text-slate-100 text-sm focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div className="sm:col-span-3">
                  <select
                    value={newSubDiff}
                    onChange={(e: any) => setNewSubDiff(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 px-3 text-slate-300 text-sm focus:outline-none focus:border-blue-500"
                  >
                    <option value="Fácil">Fácil</option>
                    <option value="Médio">Médio</option>
                    <option value="Difícil">Difícil</option>
                  </select>
                </div>

                <div className="sm:col-span-4 flex gap-1">
                  <button
                    type="button"
                    onClick={addSubject}
                    className="w-full bg-slate-800 hover:bg-slate-750 text-slate-200 font-medium py-2 px-4 rounded-xl text-xs flex items-center justify-center gap-1 border border-slate-700"
                  >
                    <Plus className="w-4 h-4 text-blue-400" /> Incluir
                  </button>
                </div>
              </div>

              {/* Optional exam or project deadlines */}
              <div className="grid sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-[10px] font-mono text-slate-400 mb-1 flex items-center gap-1">
                    <Calendar className="w-3 h-3" /> (Opcional) Data da Prova
                  </label>
                  <input
                    type="date"
                    value={newSubExam}
                    onChange={(e) => setNewSubExam(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg py-1 px-3 text-slate-300 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono text-slate-400 mb-1 flex items-center gap-1">
                    <Calendar className="w-3 h-3" /> (Opcional) Data de Trabalho
                  </label>
                  <input
                    type="date"
                    value={newSubWork}
                    onChange={(e) => setNewSubWork(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg py-1 px-3 text-slate-300 text-xs"
                  />
                </div>
              </div>

              {/* Active subjects list */}
              <div className="space-y-1.5 pt-2">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Matérias Planejadas ({subjects.length})</p>
                {subjects.length === 0 ? (
                  <p className="text-xs text-slate-500 italic py-2">Nenhuma matéria adicionada ainda. Insira ao menos uma.</p>
                ) : (
                  <div className="max-h-36 overflow-y-auto space-y-2 pr-1">
                    {subjects.map((sub, index) => (
                      <div key={index} className="flex items-center justify-between bg-slate-900 p-2.5 rounded-xl border border-slate-800">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium">{sub.name}</span>
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                            sub.difficulty === 'Difícil' ? 'bg-rose-500/10 text-rose-300 border border-rose-500/20' :
                            sub.difficulty === 'Médio' ? 'bg-amber-500/10 text-amber-300 border border-amber-500/20' :
                            'bg-emerald-500/10 text-emerald-300 border border-emerald-500/20'
                          }`}>
                            {sub.difficulty}
                          </span>
                        </div>
                        <div className="flex items-center gap-3">
                          {(sub.examDate || sub.workDate) && (
                            <span className="text-[10px] text-slate-400 bg-slate-800 px-2 py-0.5 rounded font-mono">
                              {sub.examDate ? 'P' : 'T'}: {sub.examDate || sub.workDate}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => removeSubject(index)}
                            className="text-slate-500 hover:text-rose-400 p-1 smooth-transition"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <button
              type="submit"
              className="w-full bg-blue-600 hover:bg-blue-500 text-white font-semibold py-3 px-6 rounded-xl text-sm flex items-center justify-center gap-2 cursor-pointer smooth-transition lg:text-base border border-blue-400/30 shadow-[0_4px_20px_rgba(37,99,235,0.25)] hover:shadow-[0_4px_25px_rgba(37,99,235,0.45)] mt-4"
            >
              <Sparkles className="w-5 h-5 text-yellow-300 animate-pulse" />
              Gerar Planejamento Inteligente EAD
              <ChevronRight className="w-5 h-5" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

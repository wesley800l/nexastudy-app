/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { 
  ShieldAlert, 
  Sparkles, 
  Volume2, 
  Flame, 
  Tv, 
  HelpCircle, 
  BellRing, 
  ChevronRight,
  UserCheck,
  ShieldAlert as AlertIcon,
  Smile,
  Zap,
  Coffee
} from "lucide-react";
import { AppState } from "../types";

interface FiscalCopProps {
  state: AppState;
  onToggleFiscal: (enabled: boolean) => void;
}

type PersonalityType = 'coruja' | 'general' | 'amigo';

export default function FiscalCop({ state, onToggleFiscal }: FiscalCopProps) {
  const { profile, gamification, fiscalEnabled, dailySchedule } = state;

  const [personality, setPersonality] = useState<PersonalityType>('coruja');
  const [loadingFiscal, setLoadingFiscal] = useState(false);
  const [fiscalReport, setFiscalReport] = useState<{
    cobrançaGentil: string;
    cobrançaFocal: string;
    cobrançaGamificada: string;
  } | null>(null);

  const pendingTasksList = dailySchedule
    .flatMap(d => d.tasks)
    .filter(t => !t.completed)
    .map(t => t.subject);

  // Trigger Gemini based Disciplinary Callout
  const pullDisciplineReport = async () => {
    setLoadingFiscal(true);
    setFiscalReport(null);

    try {
      const response = await fetch("/api/gemini/fiscal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: profile.name,
          level: gamification.level,
          streak: gamification.streak,
          pendingTasks: pendingTasksList.slice(0, 3)
        })
      });

      if (!response.ok) {
        throw new Error("Erro no servidor");
      }

      const reportData = await response.json();
      setFiscalReport(reportData);
    } catch (err) {
      console.error(err);
      // Offline fallback
      setFiscalReport({
        cobrançaGentil: `Olá, ${profile.name}! Estudar ${pendingTasksList[0] || 'suas matérias'} hoje vai te ajudar a descomplicar as provas finais. Vamos?`,
        cobrançaFocal: `Alerta Vermelho! Sua sequência de ${gamification.streak} dias consecutivos está sob séria ameaça! Não quebre a constância.`,
        cobrançaGamificada: `Mais 35 minutos de estudo de hoje e você garante +350 XP para avançar para o próximo nível!`
      });
    } finally {
      setLoadingFiscal(false);
    }
  };

  // Play alert audio tone
  const triggerAudioAlert = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      osc.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      osc.frequency.setValueAtTime(880, audioCtx.currentTime); // High pitch notification D
      gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
      gainNode.gain.linearRampToValueAtTime(0.3, audioCtx.currentTime + 0.05);
      gainNode.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.3);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.4);
    } catch (e) {
      console.log("Audio node is blocked before interaction.");
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      
      {/* Intro explain card */}
      <div className="bg-slate-900 border border-slate-800 p-6 sm:p-8 rounded-3xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-rose-500/5 rounded-full blur-3xl" />
        
        <div className="relative z-10 flex flex-col md:flex-row gap-6 justify-between items-start md:items-center">
          <div className="space-y-1.5 max-w-xl">
            <div className="inline-flex items-center gap-1.5 font-mono text-xs text-rose-400 font-medium bg-rose-450/5 px-2.5 py-1 rounded-full border border-rose-500/15 mb-2 uppercase">
              <ShieldAlert className="w-4 h-4 animate-pulse text-rose-500" /> Sistema Opcional Ativo
            </div>
            <h2 className="font-display text-lg sm:text-xl font-bold tracking-tight text-white leading-tight">
              Modo Fiscal de Disciplina IA
            </h2>
            <p className="text-slate-400 text-xs leading-relaxed">
              Está com dificuldades de foco e deixa para estudar de última hora? Ative o Fiscal de Disciplina. Ele analisa os atrasos e envia lembretes contextualizados, cobrando o aluno de forma empática porém direta no início do dia.
            </p>
          </div>

          <div className="flex flex-col items-end gap-2 pr-1">
            <span className="text-[10px] font-mono text-slate-500 uppercase">Ativar Fiscal?</span>
            <button
              onClick={() => {
                onToggleFiscal(!fiscalEnabled);
                triggerAudioAlert();
              }}
              className={`w-16 h-8 rounded-full p-1 smooth-transition cursor-pointer ${
                fiscalEnabled ? 'bg-rose-600' : 'bg-slate-950 border border-slate-850'
              }`}
            >
              <div className={`w-6 h-6 bg-white rounded-full transition-transform duration-300 ${
                fiscalEnabled ? 'translate-x-8' : 'translate-x-0'
              }`} />
            </button>
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-12 gap-6 items-stretch">
        
        {/* Left Column: Personality adjustments */}
        <div className="md:col-span-4 bg-slate-900 border border-slate-800 p-6 sm:p-7 rounded-3xl space-y-6 flex flex-col justify-between">
          <div className="space-y-4">
            <h3 className="font-display text-sm font-semibold text-slate-200 uppercase tracking-wider">
              Personalidade do Coach
            </h3>
            <p className="text-slate-400 text-xs">Ajuste o tom e o nível de flexibilidade das broncas da inteligência artificial.</p>

            <div className="space-y-2">
              <button
                onClick={() => setPersonality('coruja')}
                className={`w-full text-left p-3.5 rounded-2xl border text-xs font-semibold smooth-transition flex items-center gap-3.5 ${
                  personality === 'coruja'
                    ? 'bg-rose-500/10 border-rose-500/40 text-rose-350'
                    : 'bg-slate-950/40 border-slate-900 text-slate-400 hover:border-slate-800'
                }`}
              >
                <div className="p-2 rounded-xl bg-slate-900 flex-shrink-0">
                  🦉
                </div>
                <div>
                  <span className="font-bold block">Coruja Cobradora</span>
                  <span className="text-[10px] text-slate-450 font-normal">Estilo Duolingo. Broncas divertidas e insistentes.</span>
                </div>
              </button>

              <button
                onClick={() => setPersonality('general')}
                className={`w-full text-left p-3.5 rounded-2xl border text-xs font-semibold smooth-transition flex items-center gap-3.5 ${
                  personality === 'general'
                    ? 'bg-rose-500/10 border-rose-500/40 text-rose-350'
                    : 'bg-slate-950/40 border-slate-900 text-slate-400 hover:border-slate-800'
                }`}
              >
                <div className="p-2 rounded-xl bg-slate-900 flex-shrink-0">
                  🎖️
                </div>
                <div>
                  <span className="font-bold block">General da Rotina</span>
                  <span className="text-[10px] text-slate-450 font-normal">Firme e matemático. Foco no perigo de quebrar sequências.</span>
                </div>
              </button>

              <button
                onClick={() => setPersonality('amigo')}
                className={`w-full text-left p-3.5 rounded-2xl border text-xs font-semibold smooth-transition flex items-center gap-3.5 ${
                  personality === 'amigo'
                    ? 'bg-rose-500/10 border-rose-500/40 text-rose-350'
                    : 'bg-slate-950/40 border-slate-900 text-slate-400 hover:border-slate-800'
                }`}
              >
                <div className="p-2 rounded-xl bg-slate-900 flex-shrink-0">
                  🤝
                </div>
                <div>
                  <span className="font-bold block">Amigo Empático</span>
                  <span className="text-[10px] text-slate-450 font-normal">Grito de incentivo gentil e calmo para foco mental.</span>
                </div>
              </button>
            </div>
          </div>

          <div className="pt-6 border-t border-slate-800/60 text-xs text-slate-500 font-mono">
            * Conectado à central de telemetria EAD corporativo do NexarStudy
          </div>
        </div>

        {/* Right Column: Interative charging alerts simulation */}
        <div className="md:col-span-8 bg-slate-900 border border-slate-800 p-6 sm:p-8 rounded-3xl space-y-6">
          <div className="flex justify-between items-center pb-2">
            <div>
              <h3 className="font-display text-base font-bold text-slate-100 flex items-center gap-1.5">
                <BellRing className="w-5 h-5 text-rose-500" /> Cobranças Recentes do Fiscal
              </h3>
              <p className="text-slate-400 text-xs">Simule alertas customizados de incentivo do Fiscal de Disciplina nos Secrets.</p>
            </div>

            <button
              onClick={pullDisciplineReport}
              disabled={loadingFiscal || !fiscalEnabled}
              className="bg-slate-800 hover:bg-slate-750 text-slate-200 border border-slate-700 py-1.5 px-3 rounded-lg text-xs font-semibold smooth-transition cursor-pointer disabled:opacity-40 flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5 text-yellow-400" /> Carregar Alertas com IA
            </button>
          </div>

          {!fiscalEnabled ? (
            <div className="text-center py-12 bg-slate-950/40 border border-rose-500/10 rounded-2xl">
              <ShieldAlert className="w-10 h-10 text-slate-600 mx-auto mb-2" />
              <p className="text-slate-400 text-xs max-w-sm mx-auto">O Fiscal de Disciplina IA está desativado no momento. Use o seletor no topo para habilitá-lo e testar as inteligências de cobrança.</p>
            </div>
          ) : (
            <div className="space-y-4">
              
              {/* Alert 1 */}
              <div className="p-4 bg-slate-900 rounded-2xl border border-slate-850 space-y-2 relative">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] bg-slate-900 border border-slate-800 text-indigo-400 font-mono font-bold tracking-wider uppercase py-0.5 px-2 rounded-md">
                    COBRANÇA GENTIL
                  </span>
                  <span className="text-[10px] text-slate-500 font-mono">Agora</span>
                </div>
                <p className="text-xs sm:text-sm text-slate-200 leading-normal">
                  {fiscalReport ? fiscalReport.cobrançaGentil : `"${profile.name}, você ainda não iniciou seu Pomodoro de hoje das matérias planejadas! Vamos começar com apenas 15 minutos?"`}
                </p>
              </div>

              {/* Alert 2 */}
              <div className="p-4 bg-slate-900 rounded-2xl border border-slate-850 space-y-2 relative">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] bg-slate-900 border border-slate-800 text-rose-400 font-mono font-bold tracking-wider uppercase py-0.5 px-2 rounded-md">
                    COBRANÇA FOCAL
                  </span>
                  <span className="text-[10px] text-slate-500 font-mono">Há 5 minutos</span>
                </div>
                <p className="text-xs sm:text-sm text-slate-200 leading-normal">
                  {fiscalReport ? fiscalReport.cobrançaFocal : `"Sua sequência de estudos consecutivos está sob risco hoje! Completar qualquer atividade de 15 minutos já salva seu recorde no NexarStudy."`}
                </p>
              </div>

              {/* Alert 3 */}
              <div className="p-4 bg-slate-900 rounded-2xl border border-slate-850 space-y-2 relative">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] bg-slate-900 border border-slate-850 text-amber-500 font-mono font-bold tracking-wider uppercase py-0.5 px-2 rounded-md">
                    CHAMADO GAMIFICADO
                  </span>
                  <span className="text-[10px] text-slate-500 font-mono">Há 10 minutos</span>
                </div>
                <p className="text-xs sm:text-sm text-slate-200 leading-normal">
                  {fiscalReport ? fiscalReport.cobrançaGamificada : `"Mais uma sessão resolvida no Pomodoro de Hoje e você garantirá os pontos de XP finais para avançar ao Nível 10 do ranking global."`}
                </p>
              </div>

            </div>
          )}

        </div>

      </div>

    </div>
  );
}

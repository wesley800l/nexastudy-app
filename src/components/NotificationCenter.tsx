/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { 
  Bell, 
  BellOff,
  Clock, 
  Sparkles, 
  TrendingUp, 
  AlertTriangle, 
  X, 
  CheckCheck, 
  Trash2, 
  HelpCircle,
  Zap,
  Volume2
} from "lucide-react";
import { AppNotification } from "../types";

interface NotificationCenterProps {
  notifications: AppNotification[];
  onMarkAsRead: (id: string) => void;
  onClearAll: () => void;
  onGenerateWithAI: () => void;
  isGenerating: boolean;
  onClose: () => void;
}

export default function NotificationCenter({
  notifications = [],
  onMarkAsRead,
  onClearAll,
  onGenerateWithAI,
  isGenerating,
  onClose
}: NotificationCenterProps) {

  // Play micro chime sound
  const playAlertChime = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      osc.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      osc.type = "sine";
      osc.frequency.setValueAtTime(523.25, audioCtx.currentTime); // C5
      osc.frequency.setValueAtTime(659.25, audioCtx.currentTime + 0.1); // E5
      osc.frequency.setValueAtTime(783.99, audioCtx.currentTime + 0.2); // G5
      gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
      gainNode.gain.linearRampToValueAtTime(0.15, audioCtx.currentTime + 0.05);
      gainNode.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.4);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.55);
    } catch (e) {
      console.log("Audio contexts can't play until user interacts.");
    }
  };

  const getTypeIcon = (type: AppNotification['type']) => {
    switch (type) {
      case "produtividade":
        return (
          <div className="p-2 bg-blue-500/10 border border-blue-500/20 text-blue-400 rounded-xl">
            <Clock className="w-4 h-4" />
          </div>
        );
      case "conquista":
        return (
          <div className="p-2 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-xl">
            <Sparkles className="w-4 h-4" />
          </div>
        );
      case "progresso":
        return (
          <div className="p-2 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl">
            <TrendingUp className="w-4 h-4" />
          </div>
        );
      case "alerta":
        return (
          <div className="p-2 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-xl">
            <AlertTriangle className="w-4 h-4" />
          </div>
        );
      default:
        return (
          <div className="p-2 bg-slate-800 text-slate-350 rounded-xl">
            <Bell className="w-4 h-4" />
          </div>
        );
    }
  };

  const getThemeClass = (type: AppNotification['type'], read: boolean) => {
    if (read) return "bg-slate-950/40 border-slate-900 opacity-60";
    switch (type) {
      case "produtividade": return "bg-blue-950/10 border-blue-900/30 ring-1 ring-blue-500/5";
      case "conquista": return "bg-amber-950/10 border-amber-900/30 ring-1 ring-amber-500/5";
      case "progresso": return "bg-emerald-950/10 border-emerald-900/30 ring-1 ring-emerald-500/5";
      case "alerta": return "bg-rose-950/10 border-rose-900/30 ring-1 ring-rose-500/5";
      default: return "bg-slate-900 border-slate-800";
    }
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <div className="absolute right-0 top-14 w-80 sm:w-96 bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl z-50 overflow-hidden flex flex-col max-h-[480px]">
      
      {/* Header Panel */}
      <div className="px-5 py-4 border-b border-slate-850 flex items-center justify-between bg-slate-900 shrink-0">
        <div className="flex items-center gap-2">
          <div className="relative">
            <Bell className="w-5 h-5 text-indigo-400" />
            {unreadCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 bg-rose-600 text-white text-[9px] font-bold font-mono px-1 rounded-full animate-pulse">
                {unreadCount}
              </span>
            )}
          </div>
          <div>
            <h3 className="text-xs sm:text-sm font-display font-bold text-slate-100">Smart Notificações</h3>
            <p className="text-[10px] text-slate-400">Alertas personalizados criados pelo Treinador IA</p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button 
            onClick={playAlertChime}
            title="Testar Som da Central"
            className="p-1 text-slate-500 hover:text-indigo-400 rounded-lg smooth-transition"
          >
            <Volume2 className="w-4 h-4" />
          </button>
          <button 
            onClick={onClose}
            className="p-1 text-slate-500 hover:text-slate-300 rounded-lg smooth-transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Body Notification list */}
      <div className="overflow-y-auto flex-1 p-4 space-y-3 bg-slate-900/55 min-h-[120px]">
        {notifications.length === 0 ? (
          <div className="text-center py-12 flex flex-col items-center justify-center space-y-2">
            <div className="p-3 bg-slate-950 rounded-2xl border border-slate-850 text-slate-650">
              <BellOff className="w-6 h-6" />
            </div>
            <p className="text-xs text-slate-400 font-medium font-sans">Sua central está limpa!</p>
            <p className="text-[10px] text-slate-550 max-w-[200px] leading-relaxed mx-auto">
              Nenhuma notificação por enquanto. Use o sincronizador de IA abaixo para buscar atualizações.
            </p>
          </div>
        ) : (
          notifications.map((notif) => (
            <div 
              key={notif.id}
              className={`p-3.5 rounded-2xl border flex items-start gap-3 smooth-transition group relative ${getThemeClass(notif.type, notif.read)}`}
            >
              <div className="flex-shrink-0">
                {getTypeIcon(notif.type)}
              </div>

              <div className="space-y-1 flex-1 pr-6">
                <div className="flex items-center justify-between">
                  <span className={`text-[10px] uppercase font-mono font-bold tracking-wider ${
                    notif.read ? 'text-slate-600' : 'text-slate-400'
                  }`}>
                    {notif.type}
                  </span>
                  <span className="text-[9px] text-slate-500 font-mono">
                    {notif.timestamp}
                  </span>
                </div>
                
                <h4 className={`text-xs font-bold leading-normal tracking-tight ${
                  notif.read ? 'text-slate-500' : 'text-slate-100'
                }`}>
                  {notif.title}
                </h4>

                <p className={`text-[11px] leading-normal ${
                  notif.read ? 'text-slate-550' : 'text-slate-350'
                }`}>
                  {notif.text}
                </p>
              </div>

              {/* Individual read button */}
              {!notif.read && (
                <button
                  onClick={() => onMarkAsRead(notif.id)}
                  title="Marcar como lida"
                  className="absolute top-3.5 right-3.5 text-slate-500 hover:text-emerald-400 p-0.5 rounded smooth-transition"
                >
                  <CheckCheck className="w-4 h-4" />
                </button>
              )}
            </div>
          ))
        )}
      </div>

      {/* Footer controls */}
      <div className="p-4 bg-slate-950 border-t border-slate-850 flex items-center justify-between gap-3 shrink-0">
        <button
          onClick={onClearAll}
          disabled={notifications.length === 0}
          className="text-[11px] text-slate-500 hover:text-rose-400 flex items-center gap-1 cursor-pointer disabled:opacity-40 smooth-transition"
        >
          <Trash2 className="w-3.5 h-3.5" /> Limpar tudo
        </button>

        <button
          onClick={onGenerateWithAI}
          disabled={isGenerating}
          className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold text-[11px] py-1.5 px-3.5 rounded-xl border border-indigo-500 flex items-center gap-1.5 cursor-pointer shadow-md smooth-transition"
        >
          <Zap className="w-3.5 h-3.5 fill-white animate-pulse text-yellow-300" />
          {isGenerating ? "Buscando..." : "Sincronizar IA"}
        </button>
      </div>

    </div>
  );
}

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useMemo } from "react";
import { 
  Send, 
  Sparkles, 
  BookOpen, 
  HelpCircle, 
  Layers, 
  Trash2, 
  ArrowRight, 
  CheckCircle,
  FileText,
  User,
  GraduationCap
} from "lucide-react";
import { ChatMessage, AppState, Subject } from "../types";

interface EducationalAssistantProps {
  state: AppState;
  onUpdateChatHistory?: (messages: ChatMessage[]) => void;
}

export default function EducationalAssistant({ state, onUpdateChatHistory }: EducationalAssistantProps) {
  const subjectsList = state.profile.subjects;
  
  const [activeSubject, setActiveSubject] = useState<string>(
    subjectsList[0]?.name || "Geral"
  );

  const onUpdateRef = useRef(onUpdateChatHistory);
  useEffect(() => {
    onUpdateRef.current = onUpdateChatHistory;
  }, [onUpdateChatHistory]);

  // Load chat history from state or localStorage or seed simple welcome messages
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    if (state.chatHistory && state.chatHistory.length > 0) {
      return state.chatHistory;
    }
    const cached = localStorage.getItem("estuda_ai_chat_messages");
    if (cached) {
      try {
        return JSON.parse(cached);
      } catch (e) {
        // Fallback
      }
    }
    return [
      {
        id: "welc-1",
        sender: "assistant",
        text: `Olá, ${state.profile.name}! Sou o seu Assistente IA Educacional. Como posso turbinar sua fixação hoje?
Utilize as ações rápidas abaixo para acelerar seus estudos focado em **${subjectsList[0]?.name || 'Geral'}**! Posso resumir matérias, gerar flashcards de memorização ativa ou criar exercícios simulados para você treinar antes da prova verdadeira.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ];
  });

  const [inputText, setInputText] = useState("");
  const [sending, setSending] = useState(false);
  const [activeTab, setActiveTab] = useState<'chat' | 'flashcards'>('chat');
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Sync to local storage and dispatch to parent state
  useEffect(() => {
    localStorage.setItem("estuda_ai_chat_messages", JSON.stringify(messages));
    onUpdateRef.current?.(messages);
  }, [messages]);

  // Automatically sync incoming cloud history changes
  useEffect(() => {
    if (state.chatHistory && state.chatHistory.length > 0) {
      const isDiff = state.chatHistory.length !== messages.length || 
                     state.chatHistory[state.chatHistory.length - 1]?.id !== messages[messages.length - 1]?.id;
      if (isDiff) {
        setMessages(state.chatHistory);
      }
    }
  }, [state.chatHistory, messages]);

  // Autoscroll
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const activeSubjectData = useMemo(() => {
    return subjectsList.find(s => s.name === activeSubject);
  }, [subjectsList, activeSubject]);

  const handleSendMessage = async (e?: React.FormEvent, optionType?: 'general' | 'summary' | 'exercise' | 'flashcard') => {
    if (e) e.preventDefault();
    
    let textToSend = inputText.trim();
    if (optionType && !textToSend) {
      if (optionType === 'summary') textToSend = `Gere um Resumo Didático Inteligente sobre os principais fundamentos de ${activeSubject}`;
      if (optionType === 'exercise') textToSend = `Crie 3 exercícios com gabarito de fixação cognitiva para ${activeSubject}`;
      if (optionType === 'flashcard') textToSend = `Gere 4 flashcards práticos no formato Pergunta // Resposta sobre os tópicos fundamentais recomendados para ${activeSubject}`;
    }

    if (!textToSend) return;

    // Append user message
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      type: optionType || 'general'
    };

    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    setInputText("");
    setSending(true);

    try {
      const response = await fetch("/api/gemini/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: updatedMessages,
          optionType: optionType || 'general',
          activeSubject: activeSubject
        })
      });

      if (!response.ok) {
        throw new Error("Erro de rede no servidor");
      }

      const resJson = await response.json();
      
      const assistantMsg: ChatMessage = {
        id: `assistant-${Date.now()}`,
        sender: 'assistant',
        text: resJson.text,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        type: optionType || 'general'
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: any) {
      console.error(err);
      // Offline robust simulated tutor fallback
      const fallbackMsgText = `⚠️ **Modo Demonstração (IA Desconectada)**
      
      Não consegui conectar com o cérebro do Nexastudy agora. Isso geralmente acontece quando a chave da API (GEMINI_API_KEY) não está configurada na hospedagem.
      
      **Dica de Estudo para ${activeSubject}:**
Entendi sua dúvida sobre **${activeSubject}**!
Aqui está uma tática especial para o seu nível: **${activeSubjectData?.difficulty || 'Médio'}**:
• Estude focando no Pomodoro Intermediário (45 minutos) para ter maior tempo de imersão.
• Faça anotações ativas escrevendo em um papel com suas próprias palavras para aumentar a retenção.

Para dúvidas avançadas, reconecte-se à internet ou verifique o segredo GEMINI_API_KEY do seu Applet.`;

      const assistantMsg: ChatMessage = {
        id: `assistant-${Date.now()}`,
        sender: 'assistant',
        text: fallbackMsgText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setTimeout(() => {
        setMessages((prev) => [...prev, assistantMsg]);
      }, 1000);
    } finally {
      setSending(false);
    }
  };

  const clearChat = () => {
    if (window.confirm("Deseja realmente limpar o histórico do assistente educacional?")) {
      setMessages([
        {
          id: `welc-${Date.now()}`,
          sender: "assistant",
          text: `Conversa redefinida. Como posso turbinar seus estudos de **${activeSubject}** agora?`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    }
  };

  // Extract simulated flashcards specifically from messages to list them in the desk
  const extractedFlashcards = useMemo(() => {
    const list: Array<{ question: string; answer: string }> = [];
    messages.forEach((m) => {
      if (m.sender === 'assistant' && (m.text.includes('//') || m.text.includes('Question:') || m.text.includes('Pergunta:'))) {
        // Parse simple Pergunta: X // Resposta: Y or question // answer pattern
        const lines = m.text.split('\n');
        lines.forEach(l => {
          if (l.includes('//')) {
            const parts = l.split('//');
            const cleanQ = parts[0].replace(/^\d+[\.\-\)]\s*/, '').replace(/Pergunta:\s*/, '').trim();
            const cleanA = parts[1].replace(/Resposta:\s*/, '').trim();
            if (cleanQ && cleanA) {
              list.push({ question: cleanQ, answer: cleanA });
            }
          }
        });
      }
    });

    // Default static cards if none generated
    if (list.length === 0) {
      return [
        { question: "Qual a melhor técnica recomendada contra procrastinação para estudantes EAD?", answer: "Dividir o estudo em ciclos curtos de Pomodoro (ex: 25 minutos) e programar o celular em outro cômodo." },
        { question: "Como funciona a repetição espaçada?", answer: "Revisar o conceito aprendido após 1 dia, depois 3 dias, depois 7 dias, estendendo o tempo antes de esquecer." },
        { question: "Por que o estudante EAD se cansa mais rápido?", answer: "Falta de estrutura delimitada para estudo físico e isolamento comunitário. O pomodoro e recompensas ativas evitam essa fadiga." }
      ];
    }
    return list;
  }, [messages]);

  // Flashcards state indicator for flipping
  const [flippedCards, setFlippedCards] = useState<Record<number, boolean>>({});

  const toggleFlip = (index: number) => {
    setFlippedCards(prev => ({
      ...prev,
      [index]: !prev[index]
    }));
  };

  return (
    <div className="max-w-4xl mx-auto grid lg:grid-cols-12 gap-6 items-stretch">
      
      {/* Sidebar options */}
      <div className="lg:col-span-4 bg-slate-900 border border-slate-850 p-5 rounded-3xl space-y-6 flex flex-col justify-between">
        <div className="space-y-6">
          <div>
            <h3 className="font-display text-base font-bold text-slate-100 flex items-center gap-1.5">
              <GraduationCap className="w-5 h-5 text-indigo-400" /> Assistência EAD
            </h3>
            <p className="text-slate-400 text-xs mt-1">Sua IA de curadoria didática e suporte mental nos momentos de maior cansaço.</p>
          </div>

          {/* Subject picker selector */}
          <div>
            <label className="block text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider mb-2">
              Selecione o Foco Curricular
            </label>
            <div className="space-y-2">
              {subjectsList.map((sub, i) => (
                <button
                  key={i}
                  onClick={() => {
                    setActiveSubject(sub.name);
                    setMessages(prev => [
                      ...prev,
                      {
                        id: `sys-${Date.now()}`,
                        sender: "assistant",
                        text: `Foco curricular alterado para **${sub.name}**. O que você deseja aprender hoje de nível ${sub.difficulty}?`,
                        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                      }
                    ]);
                  }}
                  className={`w-full text-left p-3 rounded-2xl border text-xs font-semibold smooth-transition flex justify-between items-center ${
                    activeSubject === sub.name
                      ? 'bg-blue-600/10 border-blue-500 text-blue-300'
                      : 'bg-slate-950/40 border-slate-900 text-slate-400 hover:border-slate-800'
                  }`}
                >
                  <span>{sub.name}</span>
                  <span className="text-[10px] uppercase font-bold text-slate-500 bg-slate-900 px-2 py-0.5 rounded border border-slate-800">{sub.difficulty}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="h-[1px] bg-slate-800" />

          {/* Navigation view tabs */}
          <div className="space-y-1">
            <button
              onClick={() => setActiveTab('chat')}
              className={`w-full flex items-center gap-2 p-3 font-semibold text-xs rounded-xl border text-left smooth-transition leading-none ${
                activeTab === 'chat'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-400 border-transparent hover:bg-slate-850'
              }`}
            >
              <Send className="w-4 h-4" /> Chat Conversacional
            </button>
            <button
              onClick={() => setActiveTab('flashcards')}
              className={`w-full flex items-center gap-2 p-3 font-semibold text-xs rounded-xl border text-left smooth-transition leading-none ${
                activeTab === 'flashcards'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-400 border-transparent hover:bg-slate-850'
              }`}
            >
              <Layers className="w-4 h-4" /> Meus Flashcards ({extractedFlashcards.length})
            </button>
          </div>
        </div>

        <button
          onClick={clearChat}
          className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-rose-400 smooth-transition cursor-pointer pt-4 border-t border-slate-800/60"
        >
          <Trash2 className="w-4 h-4" /> Limpar conversas
        </button>
      </div>

      {/* Main chat / Flashcards panel */}
      <div className="lg:col-span-8 bg-slate-900 border border-slate-800 rounded-3xl flex flex-col justify-between overflow-hidden min-h-[500px]">
        
        {activeTab === 'chat' ? (
          <>
            {/* Scroll messages window */}
            <div className="p-6 overflow-y-auto flex-1 max-h-[420px] space-y-4">
              {messages.map((m) => {
                const isAI = m.sender === 'assistant';
                return (
                  <div key={m.id} className={`flex gap-3 ${isAI ? 'justify-start' : 'justify-end'}`}>
                    
                    {isAI && (
                      <div className="w-8 h-8 rounded-xl bg-indigo-600/10 border border-indigo-500/20 flex items-center justify-center flex-shrink-0">
                        <Sparkles className="w-4 h-4 text-indigo-400 animate-pulse" />
                      </div>
                    )}

                    <div className={`p-4 rounded-2xl max-w-xl text-xs sm:text-sm leading-relaxed border ${
                      isAI
                        ? 'bg-slate-950 border-slate-850 text-slate-200'
                        : 'bg-blue-600 border-blue-500 text-white shadow-md'
                    }`}>
                      {/* Formatted inline markdown bullet simulation for list outputs */}
                      <p className="whitespace-pre-wrap font-sans">
                        {m.text}
                      </p>
                      <span className={`block text-[9px] mt-2 font-mono text-right ${isAI ? 'text-slate-500' : 'text-blue-300'}`}>
                        {m.timestamp}
                      </span>
                    </div>

                    {!isAI && (
                      <div className="w-8 h-8 rounded-full bg-blue-500/10 border border-blue-500/20 flex items-center justify-center flex-shrink-0">
                        <User className="w-4 h-4 text-blue-400" />
                      </div>
                    )}

                  </div>
                );
              })}
              <div ref={chatEndRef} />
            </div>

            {/* AI Assistant Pedagogic Shortcuts */}
            <div className="px-6 py-3 bg-slate-950 border-t border-b border-slate-850 flex flex-wrap gap-2 items-center">
              <span className="text-[10px] font-mono text-slate-500 mr-1 uppercase">Ações Rápidas:</span>
              
              <button
                onClick={() => handleSendMessage(undefined, 'summary')}
                className="text-[11px] bg-slate-905 hover:bg-slate-800 text-slate-300 py-1 px-2.5 rounded-xl border border-slate-800 hover:border-slate-700 flex items-center gap-1.5 smooth-transition cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5 text-indigo-400" /> Resumo Rápido
              </button>

              <button
                onClick={() => handleSendMessage(undefined, 'exercise')}
                className="text-[11px] bg-slate-905 hover:bg-slate-800 text-slate-300 py-1 px-2.5 rounded-xl border border-slate-800 hover:border-slate-700 flex items-center gap-1.5 smooth-transition cursor-pointer"
              >
                <HelpCircle className="w-3.5 h-3.5 text-blue-400" /> Criar Exercícios
              </button>

              <button
                onClick={() => handleSendMessage(undefined, 'flashcard')}
                className="text-[11px] bg-slate-905 hover:bg-slate-800 text-slate-300 py-1 px-2.5 rounded-xl border border-slate-800 hover:border-slate-700 flex items-center gap-1.5 smooth-transition cursor-pointer"
              >
                <Layers className="w-3.5 h-3.5 text-amber-400" /> Criar Flashcards
              </button>
            </div>

            {/* Send input text box */}
            <form onSubmit={(e) => handleSendMessage(e)} className="p-4 bg-slate-900 border-t border-slate-800 flex gap-2">
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder={`Pergunte algo sobre ${activeSubject} de nível ${activeSubjectData?.difficulty || "Fácil"}...`}
                disabled={sending}
                className="flex-1 bg-slate-950 border border-slate-805 rounded-xl py-2.5 px-4 text-slate-100 text-xs sm:text-sm focus:outline-none focus:border-blue-500 font-sans"
              />
              <button
                type="submit"
                disabled={sending || !inputText.trim()}
                className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white rounded-xl px-4 flex items-center justify-center smooth-transition cursor-pointer shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </>
        ) : (
          <div className="p-6 space-y-6 flex-1 max-h-[500px] overflow-y-auto">
            {/* Flashcards View Panel */}
            <div>
              <h3 className="font-display text-sm font-bold text-slate-100 mb-2">Meus Flashcards Gerados</h3>
              <p className="text-slate-400 text-xs mb-4">Clique no card para rotacionar e ver a resposta cognitiva correspondente.</p>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              {extractedFlashcards.map((card, idx) => {
                const isFlipped = flippedCards[idx] || false;
                return (
                  <div 
                    key={idx}
                    onClick={() => toggleFlip(idx)}
                    className={`h-36 rounded-2xl p-5 border cursor-pointer select-none flex flex-col justify-between smooth-transition relative ${
                      isFlipped 
                        ? 'bg-indigo-950/20 border-indigo-500/40 text-indigo-200' 
                        : 'bg-slate-950 border-slate-850 hover:border-slate-750 text-slate-300'
                    }`}
                  >
                    <div>
                      <span className="text-[10px] font-mono tracking-wider font-bold mb-2 block uppercase text-slate-500">
                        {isFlipped ? "⚡ RESPOSTA" : "❓ PERGUNTA"}
                      </span>
                      <p className="font-sans text-xs sm:text-sm font-semibold leading-relaxed">
                        {isFlipped ? card.answer : card.question}
                      </p>
                    </div>
                    
                    <span className="text-[9px] font-mono text-slate-500 text-right">
                      Clique para girar
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

      </div>

    </div>
  );
}

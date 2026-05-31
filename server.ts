/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI, Type } from "@google/genai";
import { createServer as createViteServer } from "vite";

dotenv.config();

// Initialize Gemini SDK with custom agent header
const apiKey = process.env.GEMINI_API_KEY;
let aiClient: GoogleGenAI | null = null;

function getAIClient() {
  if (!aiClient) {
    if (!apiKey) {
      console.warn("WARN: GEMINI_API_KEY environment variable is not defined.");
      // We will handle this error during requests rather than crashing on boot
    }
    aiClient = new GoogleGenAI({
      apiKey: apiKey || "MOCK_KEY_FOR_BUILD",
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiClient;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Check if Gemini API is available
  app.get("/api/health", (req, res) => {
    res.json({
      status: "ok",
      aiAvailable: !!apiKey,
    });
  });

  // Endpoints: AI study planner
  app.post("/api/gemini/plan", async (req, res) => {
    try {
      const client = getAIClient();
      if (!apiKey) {
        return res.status(400).json({
          error: "Configuração Pendente: A chave GEMINI_API_KEY não foi encontrada. Adicione-a nas variáveis de ambiente da sua hospedagem (Vercel) para ativar a IA."
        });
      }

      const { name, course, institution, subjects, availableHoursPerDay, availableTimes, goal } = req.body;

      const promptText = `Crie um planejamento de estudos personalizado para o estudante de EAD:
Estudante: ${name}
Curso: ${course}
Instituição: ${institution}
Trabalhos/Objetivos: ${goal}
Horas disponíveis por dia: ${availableHoursPerDay} horas
Períodos disponíveis: ${availableTimes.join(", ")}
Matérias e Dificuldade:
${subjects.map((sub: any) => `- ${sub.name} (Dificuldade: ${sub.difficulty}, Prova: ${sub.examDate || 'Não informada'}, Trabalho: ${sub.workDate || 'Não informado'})`).join("\n")}

A IA deve organizar um cronograma semanal detalhado com matérias distribuídas equilibradamente de Segunda a Domingo.
Utilize de 1 a 3 tarefas por dia, limitadas às horas diárias disponíveis do estudante.
Cada tarefa deve conter a matéria, duração recomendada (em minutos, entre 20 e 60 minutos ideal para Pomodoros de foco), e os horários recomendados representados no formato "HH:MM - HH:MM" com base nos períodos disponíveis (${availableTimes.join(", ")}).

Gere apenas um objeto JSON com o seguinte formato exato de resposta:
{
  "dailySchedule": [
    {
      "day": "Segunda",
      "tasks": [
        {
          "id": "string único ou amigável",
          "subject": "Nome exato da matéria",
          "duration": 45,
          "completed": false,
          "recommendedTime": "19:00 - 19:45"
        }
      ]
    },
    ... (repetido para Terça, Quarta, Quinta, Sexta, Sábado, Domingo)
  ]
}`;

      const response = await client.models.generateContent({
        model: "gemini-3.5-flash",
        contents: promptText,
        config: {
          responseMimeType: "application/json",
          systemInstruction: "Você é um especialista em planejamento acadêmico, psicopedagogia e produtividade para estudantes de EAD. Sempre responda no idioma Português Brasileiro (PT-BR) retornando apenas o JSON exigido."
        }
      });

      const responseText = response.text || "{}";
      const planData = JSON.parse(responseText.trim());
      res.json(planData);
    } catch (err: any) {
      console.error("Erro no planejador de estudos:", err);
      res.status(500).json({ error: "Falha ao gerar planejamento inteligente: " + err.message });
    }
  });

  // Endpoints: Educational assistant chat
  app.post("/api/gemini/chat", async (req, res) => {
    try {
      const client = getAIClient();
      if (!apiKey) {
        return res.status(400).json({
          error: "Tutor Offline: Para ativar o chat com IA, configure a GEMINI_API_KEY nas variáveis de ambiente."
        });
      }

      const { messages, optionType, activeSubject } = req.body;
      const recentHistory = messages.map((m: any) => `${m.sender === 'user' ? 'Aluno' : 'Assistente IA'}: ${m.text}`).join("\n");

      let promptText = "";
      if (optionType === 'summary') {
        promptText = `Como treinador educacional focado em ${activeSubject || 'estudos'}, por favor, responda à última mensagem produzindo um RESUMO estruturado de alta relevância com marcadores claros e uma explicação objetiva do tópico.\n\nHistórico:\n${recentHistory}`;
      } else if (optionType === 'exercise') {
        promptText = `Como treinador educacional focado em ${activeSubject || 'estudos'}, por favor, responda à última mensagem criando 3 exercícios conceituais ou práticos do assunto com gabarito oculto ou opcional para testar o aluno.\n\nHistórico:\n${recentHistory}`;
      } else if (optionType === 'flashcard') {
        promptText = `Como treinador educacional focado em ${activeSubject || 'estudos'}, por favor, responda à última mensagem gerando 4 flashcards rápidos no formato (Pergunta // Resposta) para memorização ativa.\n\nHistórico:\n${recentHistory}`;
      } else {
        promptText = `Como treinador educacional amigável, produtivo e didático, por favor ajude o estudante e responda de forma clara à última dúvida sobre ${activeSubject || 'estudos'}.\n\nHistórico:\n${recentHistory}`;
      }

      const response = await client.models.generateContent({
        model: "gemini-3.5-flash",
        contents: promptText,
        config: {
          systemInstruction: "Você é o Assistente IA Educacional do Nexastudy. Você ajuda estudantes de EAD a entender conteúdos, criar resumos, flashcards, simular questionários rápidos e explicar temas difíceis com analogias gentis e eficientes. Responda em Português Brasileiro (PT-BR) de forma elegante e limpa."
        }
      });

      res.json({ text: response.text });
    } catch (err: any) {
      console.error("Erro no chat educacional:", err);
      res.status(500).json({ error: "Falha na resposta do assistente: " + err.message });
    }
  });

  // Endpoints: Anti-Procrastination Rescheduling
  app.post("/api/gemini/rescue", async (req, res) => {
    try {
      const client = getAIClient();
      if (!apiKey) {
        return res.status(400).json({
          error: "GEMINI_API_KEY requerida."
        });
      }

      const { procrastinatedMinutes, subjects } = req.body;

      const promptText = `O aluno deixou de cumprir ${procrastinatedMinutes} minutos de estudo recomendados nas seguintes matérias: ${subjects.join(", ")}.
Calcule o impacto da procrastinação (acumulando horas) e crie um plano de recuperação estruturado distribuindo esses minutos em parcelas diárias curtas (ex: somar 10 ou 15 minutos extras por dia nos próximos 5 dias) para não sobrecarregar. Use um tom firme, empático e de incentivo (como um Coach de esporte ou de hábitos).
Exponha o plano detalhado no seguinte formato JSON:
{
  "impactText": "Sua análise amigável do impacto cumulativo de atraso...",
  "solutionText": "A proposta exata de divisão (ex: adicionar 10 minutos diários nos próximos X dias)...",
  "suggestedSplitMinutes": 10,
  "daysNeeded": 5,
  "motivationQuote": "Uma citação motivadora com o tema de hábitos e foco."
}`;

      const response = await client.models.generateContent({
        model: "gemini-3.5-flash",
        contents: promptText,
        config: {
          responseMimeType: "application/json",
          systemInstruction: "Você é o Treinador de Hábitos Contra-Procrastinação do Nexastudy. Seu trabalho é reorganizar a agenda do aluno sem punição agressiva, mas evidenciando estatisticamente como pequenas adições diárias evitam o acúmulo e salvam prazos acadêmicos."
        }
      });

      res.json(JSON.parse(response.text?.trim() || "{}"));
    } catch (err: any) {
      console.error("Erro no resgate de atrasos:", err);
      res.status(500).json({ error: "Falha ao calcular plano de resgate: " + err.message });
    }
  });

  // Endpoints: Disciplined charging alert (Fiscal de Disciplina)
  app.post("/api/gemini/fiscal", async (req, res) => {
    try {
      const client = getAIClient();
      if (!apiKey) {
        return res.status(400).json({
          error: "GEMINI_API_KEY requerida."
        });
      }

      const { name, level, streak, pendingTasks } = req.body;

      const promptText = `Estudante: ${name} (Nível ${level}, Sequência atual: ${streak} dias)
Tarefas pendentes hoje: ${pendingTasks.map((t: string) => t).join(", ") || "Nenhuma tarefa listada"}.

Crie 3 mensagens personalizadas e estimulantes do Fiscal de Disciplina. Cada uma deve ter uma abordagem motivacional diferente:
1. "cobrançaGentil": Um lembrete amigável focando no objetivo e no tempo precioso.
2. "cobrançaFocal": Uma cobrança objetiva focando no perigo de quebrar a sequência de dias consecutivos.
3. "cobrançaGamificada": Um chamado épico focado nos pontos de XP necessários para subir de nível.

Gere apenas um objeto JSON com o formato:
{
  "cobrançaGentil": "texto da mensagem...",
  "cobrançaFocal": "texto da mensagem...",
  "cobrançaGamificada": "texto da mensagem..."
}`;

      const response = await client.models.generateContent({
        model: "gemini-3.5-flash",
        contents: promptText,
        config: {
          responseMimeType: "application/json",
          systemInstruction: "Você é o Fiscal de Disciplina do Nexastudy, um alter-ego amigável e focado, parecido com a coruja do Duolingo. Você dá bronquinhas construtivas e divertidas para evitar que o aluno desista e lembrá-lo do seu compromisso diário."
        }
      });

      res.json(JSON.parse(response.text?.trim() || "{}"));
    } catch (err: any) {
      console.error("Erro no fiscal IA:", err);
      res.status(500).json({ error: "Falha ao acionar fiscal de disciplina: " + err.message });
    }
  });

  // Endpoints: Generate highly contextualized notifications with Gemini
  app.post("/api/gemini/notifications", async (req, res) => {
    try {
      const client = getAIClient();
      if (!apiKey) {
        return res.status(400).json({
          error: "GEMINI_API_KEY requerida."
        });
      }

      const { name, course, goal, level, streak, totalMinutes, procrastinatedMinutes, weeklyProgressPercent, bestTimePeriod } = req.body;

      const promptText = `Estudante EAD: ${name} (Curso: ${course}, Nível: ${level}, Sequência: ${streak} dias)
Objetivo de foco: "${goal}"
Minutos totais estudados: ${totalMinutes}
Minutos atrasados: ${procrastinatedMinutes}
Progresso da meta semanal: ${weeklyProgressPercent || 0}%
Período preferencial de produtividade: ${bestTimePeriod || 'Tarde'}

Crie 4 notificações altamente contextualizadas com dicas baseadas em neurociência para motivar o estudante. Siga estritamente as regras:
- Devem parecer avisos rápidos (máximo de 120 caracteres cada).
- Uma relacionada ao horário de estudo ideal ("Seu melhor horário de produtividade começa em 10 minutos" ou similar, adaptado para o período ${bestTimePeriod || 'Tarde'}).
- Uma direcionada ao objetivo acadêmico de forma inspiradora/gloriosa ("Hoje você está mais próximo da aprovação" ou focado em "${goal}").
- Uma evidenciando o progresso percentual acumulado ou semanal ("Você concluiu ${weeklyProgressPercent || 35}% da meta semanal").
- Uma com uma dica prática do próximo passo ("Mais um Pomodoro e você finalizará o conteúdo programado" ou focado no atraso de ${procrastinatedMinutes} min).

Gere apenas um array JSON com o seguinte formato exato de resposta:
[
  {
    "title": "Título curto e chamativo (ex: ⚡ Hora de Brilhar, 🎯 Meta à Vista, 🛡️ Alerta de Foco)",
    "text": "Conteúdo contextualizado da notificação",
    "type": "um dos seguintes tipos exatos: 'produtividade', 'conquista', 'progresso', 'alerta'"
  }
]`;

      const response = await client.models.generateContent({
        model: "gemini-3.5-flash",
        contents: promptText,
        config: {
          responseMimeType: "application/json",
          systemInstruction: "Você é o Gerador de Notificações Inteligentes do Nexastudy. Suas mensagens são curtas, amigáveis, impactantes e usam emojis sutis no início dos títulos. Foque em incentivo de alta qualidade e neurociência cognitiva para estudantes de EAD."
        }
      });

      res.json(JSON.parse(response.text?.trim() || "[]"));
    } catch (err: any) {
      console.error("Erro no gerador de notificações:", err);
      res.status(500).json({ error: "Falha ao gerar notificações: " + err.message });
    }
  });

  // Setup Vite Dev Server / Static Assets
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    // Support SPA routing - serve index.html for all unnamed requests
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[NEXASTUDY] Servidor executando em http://0.0.0.0:${PORT}`);
  });
}

startServer();

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Badge } from "./types";

export const INITIAL_BADGES: Badge[] = [
  {
    id: "first_pomodoro",
    name: "Primeiro Passo",
    description: "Completou seu primeiro ciclo Pomodoro de foco.",
    icon: "Tv", // Will be mapped to Lucide icons
  },
  {
    id: "streak_3",
    name: "Constância Inicial",
    description: "Estudou por 3 dias seguidos.",
    icon: "Flame",
  },
  {
    id: "streak_7",
    name: "Semana Inabalável",
    description: "Estudou por 7 dias seguidos.",
    icon: "Award",
  },
  {
    id: "hours_5",
    name: "Mestre do Foco",
    description: "Acumulou 5 horas totais de estudo focado.",
    icon: "Target",
  },
  {
    id: "hours_10",
    name: "Imparável",
    description: "Acumulou 10 horas totais de estudo focado.",
    icon: "Zap",
  },
  {
    id: "all_cleared",
    name: "Meta Cumprida",
    description: "Finalizou todas as matérias planejadas do dia.",
    icon: "CheckCircle",
  },
];

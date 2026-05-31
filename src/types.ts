/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Subject {
  name: string;
  difficulty: 'Fácil' | 'Médio' | 'Difícil';
  examDate?: string;
  workDate?: string;
}

export interface UserProfile {
  name: string;
  course: string;
  institution: string;
  subjects: Subject[];
  availableHoursPerDay: number;
  availableTimes: string[]; // e.g., ["Manhã", "Tarde", "Noite"]
  goal: string;
  onboarded: boolean;
}

export interface StudyTask {
  id: string;
  subject: string;
  duration: number; // in minutes
  completed: boolean;
  recommendedTime: string; // e.g., "19:00 - 19:35"
  day: string; // e.g., "Segunda", "Terça"
}

export interface DayPlan {
  day: string;
  tasks: StudyTask[];
}

export interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string; // lucide icon name
  unlockedAt?: string;
}

export interface GamificationState {
  xp: number;
  level: number;
  streak: number;
  lastActiveDate?: string;
  badges: Badge[];
  totalMinutesStudied: number;
  minutesPerSubject: Record<string, number>;
}

export interface StudyLog {
  id: string;
  date: string;
  subject: string;
  duration: number; // minutes
  xpEarned: number;
}

export interface AppNotification {
  id: string;
  title: string;
  text: string;
  type: 'produtividade' | 'conquista' | 'progresso' | 'alerta' | 'geral';
  timestamp: string;
  read: boolean;
}

export interface UserAuth {
  loggedIn: boolean;
  email: string;
  name: string;
  token?: string; // JWT simulation
}

export interface AppState {
  profile: UserProfile;
  gamification: GamificationState;
  dailySchedule: DayPlan[];
  logs: StudyLog[];
  fiscalEnabled: boolean;
  procrastinatedMinutesCount: number; // Accumulates missed times
  currentTab: 'dashboard' | 'pomodoro' | 'planner' | 'assistant' | 'fiscal' | 'onboarding';
  notifications?: AppNotification[];
  auth?: UserAuth;
  chatHistory?: ChatMessage[];
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  type?: 'general' | 'summary' | 'exercise' | 'flashcard';
}

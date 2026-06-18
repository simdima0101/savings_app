// Core domain types for the Savings app.
// The data layer (store.ts) persists these to localStorage today and can be
// swapped for Supabase later without touching the rest of the app.

export interface Goal {
  id: string;
  title: string; // user-entered goal name
  emoji: string; // user-picked icon
  targetAmount: number;
  currentAmount: number; // amount saved toward this goal
  monthlyIncome: number;
  periodMonths: number;
  deadlineDate: string; // ISO date
  dailyTarget: number;
  weeklyTarget: number;
  monthlyTarget: number;
  createdAt: string; // ISO date
  completedAt: string | null; // ISO date the goal was reached → moves to history
  note?: string; // свободная заметка к цели (мотивация/описание)
}

export type LogType = "deposit" | "withdrawal";

export interface SavingsLog {
  id: string;
  goalId: string; // which goal this entry belongs to
  type: LogType;
  amount: number;
  note?: string;
  date: string; // ISO date
}

export interface Profile {
  name: string;
  rank: number; // rises by 1 with each amount set aside (deposit / resisted buy)
  streakDays: number;
  lastDepositDate: string | null; // ISO date (yyyy-mm-dd)
  selfDebt: number; // amount withdrawn that the user "owes" themselves
  impulseRecovered: number; // impulse spend "recovered" by later deposits
  resistStreak: number; // consecutive days with a "resisted" purchase decision
  lastResistDate: string | null; // ISO date of the last resisted decision
}

// A spontaneous-purchase decision: the moment money would have leaked.
// "resisted" rewards self-control, "bought" records the spend, "pending"
// parks the decision for a 24h cool-off.
export type DecisionStatus = "bought" | "resisted" | "pending";

export interface PurchaseDecision {
  id: string;
  amount: number;
  what?: string; // optional "what is it" description
  status: DecisionStatus;
  date: string; // ISO date the decision was created
  resolvedDate?: string; // ISO date it was resolved (bought/resisted)
  remindAt?: number; // epoch ms (created + 24h) for pending reminders
  wasPending?: boolean; // resolved out of the pause → patience bonus
}

export type Currency = "USD";

export interface AppState {
  profile: Profile;
  goals: Goal[]; // active + completed goals (completed have completedAt set)
  logs: SavingsLog[];
  decisions: PurchaseDecision[]; // purchase-decision history (buy/resist/pending)
  currency: Currency;
}

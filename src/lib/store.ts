// Data layer: pure state transitions + localStorage persistence.
// Everything here is storage-agnostic except load()/save(); swapping in
// Supabase later means reimplementing just those two and the action calls.

import { AppState, Goal, Profile, PurchaseDecision, SavingsLog } from "./types";
import { breakdownFor, recomputeTargets } from "./calculations";
import { rankInfo } from "./rpg";
import { daysBetween, todayKey } from "./format";

const STORAGE_KEY = "savings.appstate.v1";

// Map legacy goal kinds (from older saves) to an emoji, so goals created
// before custom titles/icons still render. New goals carry their own emoji.
const LEGACY_KIND_EMOJI: Record<string, string> = {
  apartment: "🏠",
  car: "🚗",
  travel: "✈️",
  safety: "🛡️",
};

export function initialState(): AppState {
  return {
    profile: {
      name: "",
      rank: 0,
      streakDays: 0,
      lastDepositDate: null,
      selfDebt: 0,
      impulseRecovered: 0,
      resistStreak: 0,
      lastResistDate: null,
    },
    goals: [],
    logs: [],
    decisions: [],
    currency: "USD",
  };
}

function uid(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

// ---- Persistence + migration ----

// Loose shape of older/foreign saves we may have to heal on load.
interface LegacyGoal {
  id?: string;
  kind?: string;
  title?: string;
  emoji?: string;
  targetAmount?: number;
  currentAmount?: number;
  monthlyIncome?: number;
  periodMonths?: number;
  deadlineDate?: string;
  dailyTarget?: number;
  weeklyTarget?: number;
  monthlyTarget?: number;
  createdAt?: string;
  completedAt?: string | null;
  note?: string;
}
interface LegacyLog {
  id?: string;
  goalId?: string;
  type?: string;
  amount?: number;
  note?: string;
  date?: string;
}
interface LegacyState {
  profile?: Partial<Profile> & { xp?: number; level?: number };
  goals?: LegacyGoal[];
  goal?: LegacyGoal | null;
  logs?: LegacyLog[];
  decisions?: PurchaseDecision[];
}

export function load(): AppState {
  if (typeof window === "undefined") return initialState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return initialState();
    return normalize(JSON.parse(raw) as LegacyState);
  } catch {
    return initialState();
  }
}

// Heal a goal from older saves: ensure id/emoji/title/completedAt exist.
function healGoal(goal: LegacyGoal): Goal {
  const target = goal.targetAmount ?? 0;
  const current = goal.currentAmount ?? 0;
  const createdAt = goal.createdAt ?? todayKey();
  // A pre-migration goal already at its target counts as completed so it lands
  // in history rather than showing as active.
  const completedAt =
    goal.completedAt ?? (target > 0 && current >= target ? createdAt : null);
  return {
    id: goal.id || uid(),
    title: goal.title || "Моя цель",
    emoji: goal.emoji || (goal.kind && LEGACY_KIND_EMOJI[goal.kind]) || "🎯",
    targetAmount: target,
    currentAmount: current,
    monthlyIncome: goal.monthlyIncome ?? 0,
    periodMonths: goal.periodMonths ?? 12,
    deadlineDate: goal.deadlineDate ?? todayKey(),
    dailyTarget: goal.dailyTarget ?? 0,
    weeklyTarget: goal.weeklyTarget ?? 0,
    monthlyTarget: goal.monthlyTarget ?? 0,
    createdAt,
    completedAt,
    note: goal.note,
  };
}

// Migrate any saved state to the current shape: single `goal` → `goals[]`,
// xp/level → rank, drop badges/quests, fold legacy "investment" logs into
// deposits. Money is preserved.
function normalize(raw: LegacyState): AppState {
  const base = initialState();
  const p = raw.profile ?? {};

  const goals: Goal[] = Array.isArray(raw.goals)
    ? raw.goals.map(healGoal)
    : raw.goal
      ? [healGoal(raw.goal)]
      : [];
  const firstGoalId = goals[0]?.id ?? "";

  const logs: SavingsLog[] = (raw.logs ?? []).map((l) => ({
    id: l.id || uid(),
    goalId: l.goalId || firstGoalId,
    type: l.type === "withdrawal" ? "withdrawal" : "deposit",
    amount: l.amount ?? 0,
    note: l.note,
    date: l.date ?? todayKey(),
  }));

  // Carry rank if present, else seed it from how many deposits have happened.
  const rank =
    typeof p.rank === "number"
      ? p.rank
      : logs.filter((l) => l.type === "deposit").length;

  return {
    profile: {
      ...base.profile,
      name: p.name ?? "",
      rank,
      streakDays: p.streakDays ?? 0,
      lastDepositDate: p.lastDepositDate ?? null,
      selfDebt: p.selfDebt ?? 0,
      impulseRecovered: p.impulseRecovered ?? 0,
      resistStreak: p.resistStreak ?? 0,
      lastResistDate: p.lastResistDate ?? null,
    },
    goals,
    logs,
    decisions: raw.decisions ?? [],
    currency: "USD",
  };
}

export function save(state: AppState): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

// ---- Goal selectors ----

export function activeGoals(state: AppState): Goal[] {
  return state.goals.filter((g) => !g.completedAt);
}

export function completedGoals(state: AppState): Goal[] {
  return state.goals
    .filter((g) => g.completedAt)
    .sort((a, b) => (b.completedAt ?? "").localeCompare(a.completedAt ?? ""));
}

// Operations (deposits/withdrawals) belonging to one goal. Logs are stored
// newest-first (prepended on write), so no extra sorting is needed.
export function logsForGoal(state: AppState, goalId: string): SavingsLog[] {
  return state.logs.filter((l) => l.goalId === goalId);
}

// ---- Goal creation ----

export interface NewGoalInput {
  name: string;
  title: string;
  emoji: string;
  targetAmount: number;
  monthlyIncome: number;
  periodMonths: number;
}

export function createGoal(state: AppState, input: NewGoalInput): AppState {
  const now = new Date();
  const deadline = new Date(now);
  deadline.setMonth(deadline.getMonth() + input.periodMonths);
  const b = breakdownFor(input.targetAmount, input.periodMonths);

  const goal: Goal = {
    id: uid(),
    title: input.title.trim() || "Моя цель",
    emoji: input.emoji || "🎯",
    targetAmount: input.targetAmount,
    currentAmount: 0,
    monthlyIncome: input.monthlyIncome,
    periodMonths: input.periodMonths,
    deadlineDate: deadline.toISOString().slice(0, 10),
    dailyTarget: b.perDay,
    weeklyTarget: b.perWeek,
    monthlyTarget: b.perMonth,
    createdAt: todayKey(),
    completedAt: null,
  };

  return {
    ...state,
    profile: { ...state.profile, name: input.name || state.profile.name },
    goals: [...state.goals, goal],
  };
}

// Free-text note on a goal (motivation/description). Empty note clears the field.
export function updateGoalNote(
  state: AppState,
  goalId: string,
  note: string,
): AppState {
  const trimmed = note.trim();
  return {
    ...state,
    goals: state.goals.map((g) =>
      g.id === goalId ? { ...g, note: trimmed || undefined } : g,
    ),
  };
}

// ---- Action result surfaced to the UI for popups ----

export interface ActionResult {
  state: AppState;
  rankedUp: boolean; // crossed into a new rank tier
  newRank: number;
  newTierName: string;
  justCompleted: boolean; // a goal just reached 100%
  completedGoalId?: string;
}

function refreshTargets(goal: Goal): Goal {
  const b = recomputeTargets(
    goal.targetAmount,
    goal.currentAmount,
    goal.deadlineDate,
    todayKey(),
  );
  return {
    ...goal,
    dailyTarget: b.perDay,
    weeklyTarget: b.perWeek,
    monthlyTarget: b.perMonth,
  };
}

// Wrap a committed state into an ActionResult, comparing rank tiers before/after.
function buildResult(
  state: AppState,
  prevRank: number,
  completedGoalId?: string,
): ActionResult {
  const before = rankInfo(prevRank);
  const after = rankInfo(state.profile.rank);
  return {
    state,
    rankedUp: after.index > before.index,
    newRank: state.profile.rank,
    newTierName: after.current.name,
    justCompleted: completedGoalId !== undefined,
    completedGoalId,
  };
}

// Streak: same day keeps it, consecutive day +1, gap resets to 1.
function nextStreak(current: number, last: string | null, today: string): number {
  if (!last) return 1;
  const gap = daysBetween(last, today);
  if (gap === 0) return current || 1;
  if (gap === 1) return current + 1;
  return 1;
}

// ---- Deposit ----

export function addDeposit(
  state: AppState,
  goalId: string,
  amount: number,
  note?: string,
): ActionResult {
  const goal = state.goals.find((g) => g.id === goalId && !g.completedAt);
  if (!goal) throw new Error("no goal");
  const today = todayKey();

  const streak = nextStreak(
    state.profile.streakDays,
    state.profile.lastDepositDate,
    today,
  );

  const log: SavingsLog = {
    id: uid(),
    goalId,
    type: "deposit",
    amount,
    note,
    date: today,
  };
  const newAmount = goal.currentAmount + amount;
  const reached = newAmount >= goal.targetAmount;
  const repaid = Math.min(state.profile.selfDebt, amount);

  // Putting money back also "recovers" what previously leaked on impulse, so
  // the "Утекло на импульс" figure winds down as the user saves.
  const impulseSpent = decisionTotals(state.decisions).impulseSpent;
  const impulseRecovered = Math.min(
    impulseSpent,
    state.profile.impulseRecovered + amount,
  );

  let updated = refreshTargets({ ...goal, currentAmount: newAmount });
  if (reached) updated = { ...updated, completedAt: today };

  const prevRank = state.profile.rank;
  const newState: AppState = {
    ...state,
    goals: state.goals.map((g) => (g.id === goalId ? updated : g)),
    logs: [log, ...state.logs],
    profile: {
      ...state.profile,
      rank: prevRank + 1,
      streakDays: streak,
      lastDepositDate: today,
      selfDebt: Math.max(state.profile.selfDebt - repaid, 0),
      impulseRecovered,
    },
  };

  return buildResult(newState, prevRank, reached ? goalId : undefined);
}

// ---- Withdrawal ("взял из накоплений") ----

export function addWithdrawal(
  state: AppState,
  goalId: string,
  amount: number,
  note?: string,
): AppState {
  const goal = state.goals.find((g) => g.id === goalId);
  if (!goal) throw new Error("no goal");
  const today = todayKey();
  const log: SavingsLog = {
    id: uid(),
    goalId,
    type: "withdrawal",
    amount,
    note,
    date: today,
  };
  const newAmount = Math.max(goal.currentAmount - amount, 0);
  let updated = refreshTargets({ ...goal, currentAmount: newAmount });
  // Dropping below target reopens a previously completed goal.
  updated = {
    ...updated,
    completedAt: newAmount >= goal.targetAmount ? goal.completedAt : null,
  };

  // No streak penalty — withdrawals are life, not failure.
  return {
    ...state,
    goals: state.goals.map((g) => (g.id === goalId ? updated : g)),
    logs: [log, ...state.logs],
    profile: { ...state.profile, selfDebt: state.profile.selfDebt + amount },
  };
}

// ---- Purchase decisions ("Куплю / Удержался / Подумать 24 часа") ----
// "Удержался" routes the saved money into a chosen goal; "Куплю всё равно"
// records an impulse spend without touching any goal.

function upsertDecision(
  decisions: PurchaseDecision[],
  fresh: PurchaseDecision,
  fromPendingId?: string,
): PurchaseDecision[] {
  if (fromPendingId) {
    return decisions.map((d) =>
      d.id === fromPendingId
        ? {
            ...d,
            status: fresh.status,
            resolvedDate: fresh.resolvedDate,
            wasPending: true,
          }
        : d,
    );
  }
  return [fresh, ...decisions];
}

// "Удержался" — the saved money flows into the chosen goal, the rank ticks up
// and a separate resistance streak grows. Reuses the shared reward pipeline.
export function resistPurchase(
  state: AppState,
  goalId: string,
  amount: number,
  what?: string,
  fromPendingId?: string,
): ActionResult {
  const today = todayKey();
  const pending = fromPendingId
    ? state.decisions.find((d) => d.id === fromPendingId)
    : undefined;
  const amt = pending ? pending.amount : amount;
  const desc = pending ? pending.what : what;
  const patient = fromPendingId !== undefined;

  const streak = nextStreak(
    state.profile.resistStreak,
    state.profile.lastResistDate,
    today,
  );

  const decisions = upsertDecision(
    state.decisions,
    {
      id: uid(),
      amount: amt,
      what: desc,
      status: "resisted",
      date: today,
      resolvedDate: today,
      wasPending: patient,
    },
    fromPendingId,
  );

  // Top up the chosen goal (if still active); it may complete the goal.
  const goal = state.goals.find((g) => g.id === goalId && !g.completedAt);
  let goals = state.goals;
  let completedGoalId: string | undefined;
  if (goal) {
    const newAmount = goal.currentAmount + amt;
    const reached = newAmount >= goal.targetAmount;
    let updated = refreshTargets({ ...goal, currentAmount: newAmount });
    if (reached) {
      updated = { ...updated, completedAt: today };
      completedGoalId = goalId;
    }
    goals = state.goals.map((g) => (g.id === goalId ? updated : g));
  }

  const prevRank = state.profile.rank;
  const newState: AppState = {
    ...state,
    goals,
    decisions,
    profile: {
      ...state.profile,
      rank: prevRank + 1,
      resistStreak: streak,
      lastResistDate: today,
    },
  };
  return buildResult(newState, prevRank, completedGoalId);
}

// "Куплю всё равно" — recorded as an impulse spend (no goal touched).
export function confirmPurchase(
  state: AppState,
  amount: number,
  what?: string,
  fromPendingId?: string,
): AppState {
  const pending = fromPendingId
    ? state.decisions.find((d) => d.id === fromPendingId)
    : undefined;
  const amt = pending ? pending.amount : amount;
  const desc = pending ? pending.what : what;
  const today = todayKey();

  const decisions = upsertDecision(
    state.decisions,
    {
      id: uid(),
      amount: amt,
      what: desc,
      status: "bought",
      date: today,
      resolvedDate: today,
    },
    fromPendingId,
  );
  return { ...state, decisions };
}

// "Подумать 24 часа" — park the decision; it resurfaces after remindAt.
export function postponePurchase(
  state: AppState,
  amount: number,
  what?: string,
): AppState {
  const decision: PurchaseDecision = {
    id: uid(),
    amount,
    what,
    status: "pending",
    date: todayKey(),
    remindAt: Date.now() + 24 * 60 * 60 * 1000,
  };
  return { ...state, decisions: [decision, ...state.decisions] };
}

// ---- Stats helpers ----

export function totalsByType(logs: SavingsLog[]) {
  let deposited = 0;
  let withdrawn = 0;
  for (const l of logs) {
    if (l.type === "deposit") deposited += l.amount;
    else if (l.type === "withdrawal") withdrawn += l.amount;
  }
  return { deposited, withdrawn };
}

export function decisionTotals(decisions: PurchaseDecision[]) {
  let resisted = 0;
  let impulseSpent = 0;
  let resistCount = 0;
  for (const d of decisions) {
    if (d.status === "resisted") {
      resisted += d.amount;
      resistCount++;
    } else if (d.status === "bought") {
      impulseSpent += d.amount;
    }
  }
  return { resisted, impulseSpent, resistCount };
}

// Pending decisions whose 24h cool-off has elapsed — surfaced as reminders.
export function dueDecisions(
  decisions: PurchaseDecision[],
  now: number,
): PurchaseDecision[] {
  return decisions.filter(
    (d) => d.status === "pending" && (d.remindAt ?? 0) <= now,
  );
}

export function resetAll(): AppState {
  if (typeof window !== "undefined") window.localStorage.removeItem(STORAGE_KEY);
  return initialState();
}

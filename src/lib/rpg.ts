// Rank layer: the single progression system. Your rank is a running count
// that ticks up by one with every amount you set aside; named tiers (with a
// frame colour) are derived from that count. Also holds character stats.

import type { AppState } from "./types";

export type FrameTier = "bronze" | "silver" | "gold" | "diamond";

export interface FrameStyle {
  tier: FrameTier;
  label: string;
  ring: string; // CSS gradient for the frame ring
  gem: string; // accent color
}

const FRAME_STYLES: Record<FrameTier, FrameStyle> = {
  bronze: {
    tier: "bronze",
    label: "Бронза",
    ring: "linear-gradient(135deg,#d8a36a,#a96b3c)",
    gem: "#c97b3c",
  },
  silver: {
    tier: "silver",
    label: "Серебро",
    ring: "linear-gradient(135deg,#e8edf3,#9aa6b2)",
    gem: "#b8c2cc",
  },
  gold: {
    tier: "gold",
    label: "Золото",
    ring: "linear-gradient(135deg,#ffe27a,#e0a528)",
    gem: "#f5c43c",
  },
  diamond: {
    tier: "diamond",
    label: "Алмаз",
    ring: "linear-gradient(135deg,#a5f3fc,#6366f1)",
    gem: "#67e8f9",
  },
};

export function frameStyle(tier: FrameTier): FrameStyle {
  return FRAME_STYLES[tier];
}

// ---- Ranks ----

export interface RankTier {
  min: number; // rank count needed to reach this tier
  name: string;
  icon: string;
  tier: FrameTier;
  perk: string; // short reward text for the ladder
}

// Ascending by `min`. The raw rank count crosses these thresholds over time.
export const RANK_TIERS: RankTier[] = [
  { min: 0, name: "Новичок", icon: "🌱", tier: "bronze", perk: "Старт пути" },
  { min: 3, name: "Копитель", icon: "👟", tier: "bronze", perk: "Привычка откладывать" },
  { min: 7, name: "Усердный", icon: "🔥", tier: "silver", perk: "Серебряная рамка" },
  { min: 14, name: "Дисциплина", icon: "🛡️", tier: "silver", perk: "Уверенный ритм" },
  { min: 24, name: "Профи", icon: "📈", tier: "gold", perk: "Золотая рамка" },
  { min: 40, name: "Мастер", icon: "🎯", tier: "gold", perk: "Мастерский темп" },
  { min: 60, name: "Эксперт", icon: "💎", tier: "diamond", perk: "Алмазная рамка" },
  { min: 90, name: "Магнат", icon: "👑", tier: "diamond", perk: "Вершина" },
];

export interface RankInfo {
  rank: number; // raw count
  index: number; // tier index
  current: RankTier;
  next: RankTier | null;
  intoTier: number; // count into the current tier
  forNextTier: number; // span of the current tier (0 at max)
  progress: number; // 0..1 toward the next tier
}

export function rankInfo(rank: number): RankInfo {
  let index = 0;
  for (let i = 0; i < RANK_TIERS.length; i++) {
    if (rank >= RANK_TIERS[i].min) index = i;
  }
  const current = RANK_TIERS[index];
  const next = RANK_TIERS[index + 1] ?? null;
  const intoTier = rank - current.min;
  const forNextTier = next ? next.min - current.min : 0;
  const progress = next ? Math.min(1, intoTier / forNextTier) : 1;
  return { rank, index, current, next, intoTier, forNextTier, progress };
}

export function frameForRank(rank: number): FrameStyle {
  return frameStyle(rankInfo(rank).current.tier);
}

// ---- Character stats (computed from state) ----

export interface Stat {
  key: string;
  label: string;
  icon: string;
  value: number; // 0..100 for the bar
  display: string; // human-readable value
}

export function computeStats(state: AppState): Stat[] {
  const info = rankInfo(state.profile.rank);

  const active = state.goals.filter((g) => !g.completedAt);
  const saved = active.reduce((s, g) => s + g.currentAmount, 0);
  const target = active.reduce((s, g) => s + g.targetAmount, 0);
  const progress = target > 0 ? Math.min((saved / target) * 100, 100) : 0;

  const streak = state.profile.streakDays;
  const resistCount = state.decisions.filter(
    (d) => d.status === "resisted",
  ).length;
  const discipline = Math.min(100, streak * 8 + resistCount * 4);

  return [
    {
      key: "rank",
      label: "Ранг",
      icon: "🏅",
      value: info.progress * 100,
      display: `Ранг ${info.rank} · ${info.current.name}`,
    },
    {
      key: "capital",
      label: "Капитал",
      icon: "💰",
      value: progress,
      display: `${Math.round(progress)}% целей`,
    },
    {
      key: "discipline",
      label: "Дисциплина",
      icon: "🛡️",
      value: discipline,
      display: `${Math.round(discipline)}/100`,
    },
    {
      key: "streak",
      label: "Серия",
      icon: "🔥",
      value: Math.min(100, (streak / 30) * 100),
      display: `${streak} дн.`,
    },
  ];
}

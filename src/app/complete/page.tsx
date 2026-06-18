"use client";

// Goal completion celebration: confetti, stats recap, and a choice to start a
// new goal or keep saving on the others.

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/lib/AppContext";
import { completedGoals } from "@/lib/store";
import { formatMoney, daysBetween, todayKey } from "@/lib/format";

export default function Complete() {
  const { state, ready } = useApp();
  const router = useRouter();

  const goal = completedGoals(state)[0] ?? null;

  useEffect(() => {
    if (ready && !goal) router.replace("/dashboard");
  }, [ready, goal, router]);

  if (!ready || !goal) return null;

  const cur = state.currency;
  const goalLogs = state.logs.filter((l) => l.goalId === goal.id);
  const deposited = goalLogs
    .filter((l) => l.type === "deposit")
    .reduce((s, l) => s + l.amount, 0);
  const daysTaken = Math.max(
    daysBetween(goal.createdAt, goal.completedAt ?? todayKey()),
    1,
  );
  const depositDays = new Set(
    goalLogs.filter((l) => l.type === "deposit").map((l) => l.date),
  ).size;

  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-b from-amber-400 to-amber-500 px-5 py-10 text-center">
      {/* Confetti */}
      {Array.from({ length: 30 }).map((_, i) => (
        <span
          key={i}
          className="pointer-events-none absolute animate-float text-xl"
          style={{
            left: `${(i * 37) % 100}%`,
            top: `${(i * 53) % 100}%`,
            animationDelay: `${(i % 5) * 0.3}s`,
          }}
        >
          {["🎉", "✨", "🎊", "⭐"][i % 4]}
        </span>
      ))}

      <div className="relative z-10">
        <p className="text-lg font-semibold text-amber-900">Цель достигнута!</p>
        <div className="my-6 flex justify-center">
          <div className="flex h-32 w-32 items-center justify-center rounded-full bg-white/90 text-6xl shadow-lg">
            {goal.emoji}
          </div>
        </div>
        <h1 className="text-3xl font-extrabold text-white drop-shadow">
          {goal.emoji} {goal.title}
        </h1>
        <p className="mt-1 text-amber-900">
          {formatMoney(goal.targetAmount, cur)} накоплено!
        </p>

        <div className="mx-auto mt-6 grid max-w-sm grid-cols-2 gap-3 text-left">
          <Stat label="Дней в пути" value={`${daysTaken}`} />
          <Stat label="Дней откладывал" value={`${depositDays}`} />
          <Stat label="Лучшая серия" value={`🔥 ${state.profile.streakDays}`} />
          <Stat label="Всего отложено" value={formatMoney(deposited, cur)} />
        </div>

        <div className="mx-auto mt-8 flex max-w-sm flex-col gap-3">
          <button
            onClick={() => router.replace("/onboarding")}
            className="rounded-2xl bg-white py-4 text-lg font-bold text-amber-700"
          >
            Поставить новую цель
          </button>
          <button
            onClick={() => router.replace("/dashboard")}
            className="rounded-2xl bg-amber-700/30 py-4 font-semibold text-white"
          >
            К моим целям
          </button>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-white/90 p-3">
      <p className="text-xs text-amber-700">{label}</p>
      <p className="text-lg font-bold text-amber-900">{value}</p>
    </div>
  );
}

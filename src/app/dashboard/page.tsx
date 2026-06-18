"use client";

// Home screen = rank + your goals + actions. Shows a small rank chip up top,
// a card per active goal, and the two primary actions. Completed goals live on
// the History tab; rank progression on Profile.

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useApp } from "@/lib/AppContext";
import { GoalRing } from "@/components/GoalRing";
import { BottomNav } from "@/components/BottomNav";
import { activeGoals, dueDecisions } from "@/lib/store";
import { rankInfo } from "@/lib/rpg";
import { formatMoney } from "@/lib/format";

export default function Dashboard() {
  const { state, ready, reset } = useApp();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (ready && state.goals.length === 0) router.replace("/onboarding");
  }, [ready, state.goals.length, router]);

  const resetProgress = () => {
    if (confirm("Сбросить весь прогресс? Это нельзя отменить.")) {
      reset();
      router.push("/onboarding");
    }
  };

  if (!ready || state.goals.length === 0) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="animate-float text-5xl">🐷</div>
      </div>
    );
  }

  const goals = activeGoals(state);
  const due = dueDecisions(state.decisions, Date.now());
  const rank = rankInfo(state.profile.rank);

  return (
    <div className="min-h-screen pb-36">
      {/* Greeting + rank + menu */}
      <header className="flex items-start justify-between px-5 pt-8">
        <div>
          <p className="text-sm text-gray-400">Привет,</p>
          <h1 className="text-xl font-bold">
            {state.profile.name || "Накопитель"} 👋
          </h1>
          <Link
            href="/character"
            className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700"
          >
            <span>{rank.current.icon}</span>
            {rank.current.name} · Ранг {rank.rank}
          </Link>
        </div>
        <div className="relative">
          <button
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Меню"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-gray-100 text-xl leading-none text-gray-500"
          >
            ⋯
          </button>
          {menuOpen && (
            <>
              <div
                className="fixed inset-0 z-10"
                onClick={() => setMenuOpen(false)}
              />
              <div className="absolute right-0 z-20 mt-2 w-48 overflow-hidden rounded-2xl bg-white text-left text-gray-800 shadow-xl ring-1 ring-gray-100">
                <Link
                  href="/onboarding"
                  className="block w-full px-4 py-3 text-sm hover:bg-gray-50"
                >
                  🎯 Новая цель
                </Link>
                <button
                  onClick={resetProgress}
                  className="block w-full border-t border-gray-100 px-4 py-3 text-sm text-red-600 hover:bg-gray-50"
                >
                  🗑 Сбросить прогресс
                </button>
              </div>
            </>
          )}
        </div>
      </header>

      <div className="space-y-4 px-5 pt-5">
        {/* Self-debt reminder (global) */}
        {state.profile.selfDebt > 0 && (
          <p className="rounded-2xl bg-amber-50 px-4 py-2.5 text-xs text-amber-700">
            💳 Долг себе: {formatMoney(state.profile.selfDebt, state.currency)} —
            вернёшь и снова в плюсе
          </p>
        )}

        {/* Pending-decision reminder */}
        {due.length > 0 && (
          <Link
            href="/decide"
            className="flex items-center justify-between gap-3 rounded-3xl bg-amber-50 p-4 ring-1 ring-amber-200"
          >
            <span className="text-sm font-medium text-amber-800">
              ⏳ Ты хотел купить {due[0].what || "кое-что"} за{" "}
              {formatMoney(due[0].amount, state.currency)} — что решил?
            </span>
            <span className="shrink-0 text-amber-500">→</span>
          </Link>
        )}

        {/* Active goals */}
        {goals.map((goal) => {
          const progress = Math.min(goal.currentAmount / goal.targetAmount, 1);
          const remaining = Math.max(goal.targetAmount - goal.currentAmount, 0);
          return (
            <Link
              key={goal.id}
              href={`/goals/${goal.id}`}
              className="block rounded-3xl bg-white p-5 shadow-sm transition active:scale-[0.99]"
            >
              <div className="flex items-center gap-4">
                <GoalRing progress={progress} emoji={goal.emoji} size={92} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-gray-700">
                    {goal.title}
                  </p>
                  <p className="mt-0.5 text-2xl font-extrabold">
                    {formatMoney(goal.currentAmount, state.currency)}
                  </p>
                  <p className="text-xs text-gray-400">
                    из {formatMoney(goal.targetAmount, state.currency)} ·
                    осталось {formatMoney(remaining, state.currency)}
                  </p>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 text-center">
                <div className="rounded-2xl bg-gray-50 p-2">
                  <p className="text-[11px] text-gray-400">В день</p>
                  <p className="text-sm font-bold">
                    {formatMoney(goal.dailyTarget, state.currency)}
                  </p>
                </div>
                <div className="rounded-2xl bg-gray-50 p-2">
                  <p className="text-[11px] text-gray-400">В неделю</p>
                  <p className="text-sm font-bold">
                    {formatMoney(goal.weeklyTarget, state.currency)}
                  </p>
                </div>
              </div>
            </Link>
          );
        })}

        {goals.length === 0 && (
          <div className="rounded-3xl bg-white p-6 text-center shadow-sm">
            <p className="text-3xl">🏁</p>
            <p className="mt-2 font-semibold">Все цели достигнуты!</p>
            <Link
              href="/onboarding"
              className="mt-4 inline-block rounded-2xl bg-indigo-600 px-5 py-3 font-bold text-white"
            >
              Поставить новую
            </Link>
          </div>
        )}
      </div>

      {/* Primary actions */}
      {goals.length > 0 && (
        <div className="fixed inset-x-0 bottom-16 z-20 mx-auto flex max-w-md gap-3 px-5">
          <Link
            href="/log"
            className="flex-1 rounded-2xl bg-indigo-600 py-3.5 text-center font-bold text-white shadow-lg shadow-indigo-200 transition active:scale-95"
          >
            ＋ Записать
          </Link>
          <Link
            href="/decide"
            className="flex-1 rounded-2xl bg-emerald-600 py-3.5 text-center font-bold text-white shadow-lg shadow-emerald-200 transition active:scale-95"
          >
            ✋ Купить?
          </Link>
        </div>
      )}

      <BottomNav />
    </div>
  );
}

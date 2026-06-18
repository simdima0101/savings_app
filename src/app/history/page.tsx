"use client";

// History: the goals you successfully saved up for. A trophy shelf of done
// goals with what each one was and how long it took.

import { useApp } from "@/lib/AppContext";
import { BottomNav } from "@/components/BottomNav";
import { completedGoals } from "@/lib/store";
import { formatMoney, formatDate, daysBetween } from "@/lib/format";

export default function History() {
  const { state, ready } = useApp();
  if (!ready) return null;

  const done = completedGoals(state);
  const totalSaved = done.reduce((s, g) => s + g.targetAmount, 0);

  return (
    <div className="min-h-screen px-5 py-6 pb-24">
      <h1 className="mb-1 text-2xl font-extrabold">История</h1>
      <p className="mb-5 text-sm text-gray-500">
        На что ты успешно накопил
      </p>

      {done.length === 0 ? (
        <div className="rounded-3xl bg-white p-8 text-center shadow-sm">
          <p className="text-4xl">🎯</p>
          <p className="mt-3 font-semibold">Пока пусто</p>
          <p className="mt-1 text-sm text-gray-400">
            Достигнутые цели появятся здесь — продолжай копить!
          </p>
        </div>
      ) : (
        <>
          <div className="mb-5 rounded-3xl bg-gradient-to-r from-amber-400 to-amber-500 p-5 text-white shadow-sm">
            <p className="text-sm opacity-90">Целей достигнуто</p>
            <p className="text-3xl font-extrabold">{done.length}</p>
            <p className="mt-1 text-sm opacity-90">
              Всего накоплено {formatMoney(totalSaved, state.currency)}
            </p>
          </div>

          <ul className="space-y-3">
            {done.map((g) => {
              const days = Math.max(
                daysBetween(g.createdAt, g.completedAt ?? g.createdAt),
                1,
              );
              return (
                <li
                  key={g.id}
                  className="flex items-center gap-4 rounded-3xl bg-white p-4 shadow-sm"
                >
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-amber-50 text-3xl">
                    {g.emoji}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{g.title}</p>
                    <p className="text-sm font-bold text-amber-600">
                      {formatMoney(g.targetAmount, state.currency)}
                    </p>
                    <p className="text-xs text-gray-400">
                      {g.completedAt ? formatDate(g.completedAt) : ""} · за{" "}
                      {days} дн.
                    </p>
                  </div>
                  <span className="text-xl">🏆</span>
                </li>
              );
            })}
          </ul>
        </>
      )}

      <BottomNav />
    </div>
  );
}

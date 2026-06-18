"use client";

// Goal detail: a drill-down from a dashboard card. Shows the goal's progress,
// per-period targets, an editable free-text note, and the operation history
// (deposits/withdrawals) for THIS goal only.

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useApp } from "@/lib/AppContext";
import { GoalRing } from "@/components/GoalRing";
import { logsForGoal } from "@/lib/store";
import { formatMoney, formatDate, daysBetween, todayKey } from "@/lib/format";

export default function GoalDetail() {
  const { id } = useParams<{ id: string }>();
  const { state, ready, setGoalNote } = useApp();
  const router = useRouter();

  const goal = state.goals.find((g) => g.id === id);

  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");

  // No such goal (e.g. stale link / after reset) → back to the dashboard.
  useEffect(() => {
    if (ready && !goal) router.replace("/dashboard");
  }, [ready, goal, router]);

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="animate-float text-5xl">🐷</div>
      </div>
    );
  }
  if (!goal) return null;

  const progress = Math.min(goal.currentAmount / goal.targetAmount, 1);
  const remaining = Math.max(goal.targetAmount - goal.currentAmount, 0);
  const days = Math.max(
    daysBetween(goal.createdAt, goal.completedAt ?? todayKey()),
    1,
  );
  const logs = logsForGoal(state, goal.id);

  const startEdit = () => {
    setDraft(goal.note ?? "");
    setEditing(true);
  };
  const saveNote = () => {
    setGoalNote(goal.id, draft);
    setEditing(false);
  };

  return (
    <div className="min-h-screen px-5 py-6">
      <header className="mb-4 flex items-center gap-3">
        <Link
          href="/dashboard"
          className="text-2xl text-gray-400"
          aria-label="Назад"
        >
          ←
        </Link>
        <h1 className="truncate text-xl font-bold">
          {goal.emoji} {goal.title}
        </h1>
      </header>

      <div className="space-y-4">
        {/* Hero: progress ring + amounts + meta */}
        <div className="rounded-3xl bg-white p-6 shadow-sm">
          <div className="flex flex-col items-center text-center">
            <GoalRing progress={progress} emoji={goal.emoji} size={140} />
            {goal.completedAt && (
              <span className="mt-3 rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-700">
                🏆 Достигнута
              </span>
            )}
            <p className="mt-3 text-3xl font-extrabold">
              {formatMoney(goal.currentAmount, state.currency)}
            </p>
            <p className="text-sm text-gray-400">
              из {formatMoney(goal.targetAmount, state.currency)} · осталось{" "}
              {formatMoney(remaining, state.currency)}
            </p>
          </div>
          <div className="mt-4 flex border-t border-gray-100 pt-4 text-center text-xs">
            <div className="flex-1">
              <p className="text-gray-400">Срок</p>
              <p className="font-semibold text-gray-700">
                {formatDate(goal.deadlineDate)}
              </p>
            </div>
            <div className="flex-1">
              <p className="text-gray-400">Идёт</p>
              <p className="font-semibold text-gray-700">{days} дн.</p>
            </div>
          </div>
        </div>

        {/* Per-period targets */}
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-2xl bg-white p-3 shadow-sm">
            <p className="text-[11px] text-gray-400">В день</p>
            <p className="text-sm font-bold">
              {formatMoney(goal.dailyTarget, state.currency)}
            </p>
          </div>
          <div className="rounded-2xl bg-white p-3 shadow-sm">
            <p className="text-[11px] text-gray-400">В неделю</p>
            <p className="text-sm font-bold">
              {formatMoney(goal.weeklyTarget, state.currency)}
            </p>
          </div>
          <div className="rounded-2xl bg-white p-3 shadow-sm">
            <p className="text-[11px] text-gray-400">В месяц</p>
            <p className="text-sm font-bold">
              {formatMoney(goal.monthlyTarget, state.currency)}
            </p>
          </div>
        </div>

        {/* Note (motivation / details). Photo block lands here later (Supabase). */}
        <section>
          <h2 className="mb-2 text-sm font-semibold text-gray-500">Заметка</h2>
          <div className="rounded-3xl bg-white p-4 shadow-sm">
            {editing ? (
              <>
                <textarea
                  autoFocus
                  rows={4}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Зачем коплю, детали…"
                  className="w-full resize-none rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-indigo-400"
                />
                <div className="mt-3 flex gap-2">
                  <button
                    onClick={saveNote}
                    className="flex-1 rounded-2xl bg-indigo-600 py-2.5 font-semibold text-white"
                  >
                    Сохранить
                  </button>
                  <button
                    onClick={() => setEditing(false)}
                    className="flex-1 rounded-2xl bg-gray-100 py-2.5 font-semibold text-gray-600"
                  >
                    Отмена
                  </button>
                </div>
              </>
            ) : goal.note ? (
              <>
                <p className="whitespace-pre-wrap text-sm text-gray-700">
                  {goal.note}
                </p>
                <button
                  onClick={startEdit}
                  className="mt-3 text-sm font-medium text-indigo-600"
                >
                  Изменить
                </button>
              </>
            ) : (
              <button
                onClick={startEdit}
                className="text-sm font-medium text-indigo-600"
              >
                ➕ Добавить заметку
              </button>
            )}
          </div>
        </section>

        {/* Operation history for this goal */}
        <section>
          <h2 className="mb-2 text-sm font-semibold text-gray-500">
            История операций
          </h2>
          {logs.length > 0 ? (
            <ul className="space-y-2">
              {logs.map((l) => (
                <li
                  key={l.id}
                  className="flex items-start justify-between rounded-2xl bg-white px-4 py-3 text-sm shadow-sm"
                >
                  <div className="min-w-0">
                    <span className="font-medium">
                      {l.type === "deposit" ? "💰 Отложено" : "💳 Снятие"}
                    </span>
                    <p className="text-xs text-gray-400">{formatDate(l.date)}</p>
                    {l.note && (
                      <p className="mt-0.5 text-xs text-gray-400">{l.note}</p>
                    )}
                  </div>
                  <span
                    className={`shrink-0 font-bold ${
                      l.type === "withdrawal" ? "text-amber-600" : "text-gray-900"
                    }`}
                  >
                    {l.type === "withdrawal" ? "−" : "+"}
                    {formatMoney(l.amount, state.currency)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="rounded-3xl bg-white p-6 text-center text-sm text-gray-400 shadow-sm">
              Пока нет операций
            </div>
          )}
        </section>

        {!goal.completedAt && (
          <Link
            href="/log"
            className="block rounded-2xl bg-indigo-600 py-3.5 text-center font-bold text-white shadow-lg shadow-indigo-200 transition active:scale-95"
          >
            ＋ Записать
          </Link>
        )}
      </div>
    </div>
  );
}

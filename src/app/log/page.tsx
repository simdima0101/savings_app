"use client";

// Log screen: deposit or withdraw ("взял из накоплений") on a chosen goal.
// Deposits trigger the rank popup; completing a goal routes to the celebration.

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useApp } from "@/lib/AppContext";
import { RewardPopup } from "@/components/RewardPopup";
import { ActionResult, activeGoals } from "@/lib/store";
import { formatMoney, formatDate } from "@/lib/format";

type Mode = "deposit" | "withdrawal";

const MODE_TABS: { key: Mode; label: string }[] = [
  { key: "deposit", label: "Отложить" },
  { key: "withdrawal", label: "Взял" },
];

export default function LogPage() {
  const { state, ready, deposit, withdraw } = useApp();
  const router = useRouter();

  const goals = activeGoals(state);
  const [mode, setMode] = useState<Mode>("deposit");
  const [goalId, setGoalId] = useState("");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [reward, setReward] = useState<ActionResult | null>(null);

  useEffect(() => {
    if (ready && state.goals.length === 0) router.replace("/onboarding");
  }, [ready, state.goals.length, router]);

  // Default the selected goal to the first active one once state is ready.
  useEffect(() => {
    if (!goalId && goals.length > 0) setGoalId(goals[0].id);
  }, [goalId, goals]);

  if (!ready || state.goals.length === 0) return null;

  const value = Number(amount) || 0;
  const titleById = new Map(state.goals.map((g) => [g.id, g]));

  const submit = () => {
    if (value <= 0 || !goalId) return;
    if (mode === "deposit") {
      const res = deposit(goalId, value, note || undefined);
      if (res.justCompleted) {
        router.replace("/complete");
        return;
      }
      setReward(res);
    } else {
      withdraw(goalId, value, note || undefined);
      router.replace("/dashboard");
    }
  };

  const recentLogs = state.logs.slice(0, 8);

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
        <h1 className="text-xl font-bold">Записать</h1>
      </header>

      {/* Mode tabs */}
      <div className="mb-4 grid grid-cols-2 gap-2 rounded-2xl bg-gray-100 p-1">
        {MODE_TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setMode(t.key)}
            className={`rounded-xl py-2 text-sm font-medium transition ${
              mode === t.key ? "bg-white text-indigo-700 shadow-sm" : "text-gray-500"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Goal picker */}
      <label className="mb-4 block">
        <span className="mb-1 block text-sm font-medium text-gray-600">
          На какую цель
        </span>
        <select
          value={goalId}
          onChange={(e) => setGoalId(e.target.value)}
          className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-base outline-none focus:border-indigo-400"
        >
          {goals.map((g) => (
            <option key={g.id} value={g.id}>
              {g.emoji} {g.title}
            </option>
          ))}
        </select>
      </label>

      {/* Amount */}
      <input
        autoFocus
        inputMode="numeric"
        value={amount}
        onChange={(e) => setAmount(e.target.value.replace(/\D/g, ""))}
        placeholder="0"
        className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-4 text-center text-3xl font-bold outline-none focus:border-indigo-400"
      />

      {mode === "withdrawal" && (
        <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-700">
          Это не провал — жизнь бывает разной. Серия дней сохранится, а план
          пересчитается под новый остаток.
        </p>
      )}

      <input
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Комментарий (необязательно)"
        className="mt-3 w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 outline-none focus:border-indigo-400"
      />

      <button
        disabled={value <= 0 || !goalId}
        onClick={submit}
        className={`mt-5 w-full rounded-2xl py-4 text-lg font-bold text-white disabled:opacity-40 ${
          mode === "withdrawal" ? "bg-amber-500" : "bg-indigo-600"
        }`}
      >
        {mode === "deposit" ? "Отложить" : "Взять из накоплений"}
      </button>

      {/* Recent history */}
      {recentLogs.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-2 text-sm font-semibold text-gray-500">История</h2>
          <ul className="space-y-2">
            {recentLogs.map((l) => {
              const g = titleById.get(l.goalId);
              return (
                <li
                  key={l.id}
                  className="flex items-center justify-between rounded-2xl bg-white px-4 py-3 text-sm shadow-sm"
                >
                  <div className="min-w-0">
                    <span className="font-medium">
                      {l.type === "deposit" ? "💰 Отложено" : "💳 Снятие"}
                      {g ? ` · ${g.emoji} ${g.title}` : ""}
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
              );
            })}
          </ul>
        </section>
      )}

      {reward && (
        <RewardPopup
          result={reward}
          onClose={() => router.replace("/dashboard")}
        />
      )}
    </div>
  );
}

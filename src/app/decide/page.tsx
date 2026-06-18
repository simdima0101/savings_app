"use client";

// Decision screen: catch the moment of a spontaneous purchase.
// "Удержался" routes the saved money into a chosen goal (and ticks your rank
// up); "Куплю всё равно" records an impulse spend; "Подумать 24 часа" parks it.

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useApp } from "@/lib/AppContext";
import { BottomNav } from "@/components/BottomNav";
import { RewardPopup } from "@/components/RewardPopup";
import { ActionResult, activeGoals } from "@/lib/store";
import { costInGoalDays } from "@/lib/calculations";
import { formatMoney } from "@/lib/format";

export default function DecidePage() {
  const { state, ready, resistPurchase, confirmPurchase, postponePurchase } =
    useApp();
  const router = useRouter();

  const goals = activeGoals(state);
  const [goalId, setGoalId] = useState("");
  const [amount, setAmount] = useState("");
  const [what, setWhat] = useState("");
  const [reward, setReward] = useState<ActionResult | null>(null);
  const [subtitle, setSubtitle] = useState<string>("");

  useEffect(() => {
    if (ready && state.goals.length === 0) router.replace("/onboarding");
  }, [ready, state.goals.length, router]);

  useEffect(() => {
    if (!goalId && goals.length > 0) setGoalId(goals[0].id);
  }, [goalId, goals]);

  if (!ready || state.goals.length === 0) return null;

  const cur = state.currency;
  const value = Number(amount) || 0;
  const pending = state.decisions.filter((d) => d.status === "pending");
  const selected = goals.find((g) => g.id === goalId);
  const days = selected ? costInGoalDays(value, selected.dailyTarget) : 0;

  const victoryText = (amt: number) => {
    const d = selected ? costInGoalDays(amt, selected.dailyTarget) : 0;
    const closer = d > 0 ? ` — это ${d} дн. ближе к цели` : "";
    return `Ты сэкономил ${formatMoney(amt, cur)}${closer}`;
  };

  const handleResult = (res: ActionResult, amt: number) => {
    if (res.justCompleted) {
      router.replace("/complete");
      return;
    }
    setSubtitle(victoryText(amt));
    setReward(res);
  };

  const onResist = () => {
    if (value <= 0) return;
    const res = resistPurchase(goalId, value, what || undefined);
    setAmount("");
    setWhat("");
    handleResult(res, value);
  };

  const onPostpone = () => {
    if (value <= 0) return;
    postponePurchase(value, what || undefined);
    setAmount("");
    setWhat("");
  };

  const onConfirm = () => {
    if (value <= 0) return;
    confirmPurchase(value, what || undefined);
    router.replace("/dashboard");
  };

  const resolveResist = (id: string, amt: number) => {
    const res = resistPurchase(goalId, 0, undefined, id);
    handleResult(res, amt);
  };

  return (
    <div className="min-h-screen px-5 py-6 pb-24">
      <header className="mb-4 flex items-center gap-3">
        <Link
          href="/dashboard"
          className="text-2xl text-gray-400"
          aria-label="Назад"
        >
          ←
        </Link>
        <h1 className="text-xl font-bold">Хочу что-то купить</h1>
      </header>

      <p className="mb-5 text-sm text-gray-500">
        Запиши порыв, прежде чем поддаться. Часто этого достаточно, чтобы
        передумать.
      </p>

      {/* Goal the saved money goes to */}
      <label className="mb-4 block">
        <span className="mb-1 block text-sm font-medium text-gray-600">
          Сэкономленное — в цель
        </span>
        <select
          value={goalId}
          onChange={(e) => setGoalId(e.target.value)}
          className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-base outline-none focus:border-emerald-400"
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
        placeholder="Сколько стоит?"
        className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-4 text-center text-3xl font-bold outline-none focus:border-emerald-400"
      />

      <input
        value={what}
        onChange={(e) => setWhat(e.target.value)}
        placeholder="Что это? (необязательно)"
        className="mt-3 w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 outline-none focus:border-emerald-400"
      />

      {/* Goal-unit hint */}
      {days > 0 && (
        <p className="mt-3 rounded-xl bg-indigo-50 px-3 py-2 text-sm text-indigo-700">
          Эта покупка отодвинет цель примерно на {days} дн.
        </p>
      )}

      {/* Actions */}
      <div className="mt-5 space-y-3">
        <button
          disabled={value <= 0}
          onClick={onResist}
          className="w-full rounded-2xl bg-emerald-600 py-4 text-lg font-bold text-white transition active:scale-95 disabled:opacity-40"
        >
          💪 Удержался
        </button>
        <button
          disabled={value <= 0}
          onClick={onPostpone}
          className="w-full rounded-2xl bg-white py-3 font-semibold text-indigo-700 ring-1 ring-indigo-200 disabled:opacity-40"
        >
          ⏳ Подумать 24 часа
        </button>
        <button
          disabled={value <= 0}
          onClick={onConfirm}
          className="w-full rounded-2xl py-3 text-sm font-medium text-gray-400 disabled:opacity-40"
        >
          Куплю всё равно
        </button>
      </div>

      {/* Paused decisions */}
      {pending.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-2 text-sm font-semibold text-gray-500">На паузе</h2>
          <ul className="space-y-2">
            {pending.map((d) => {
              const due = (d.remindAt ?? 0) <= Date.now();
              return (
                <li key={d.id} className="rounded-2xl bg-white px-4 py-3 shadow-sm">
                  <div className="flex items-center justify-between">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{d.what || "Покупка"}</p>
                      <p className="text-xs text-gray-400">
                        {formatMoney(d.amount, cur)}
                        {due ? " · пора решить" : " · ждём сутки"}
                      </p>
                    </div>
                  </div>
                  <div className="mt-2 flex gap-2">
                    <button
                      onClick={() => resolveResist(d.id, d.amount)}
                      className="flex-1 rounded-xl bg-emerald-600 py-2 text-sm font-semibold text-white"
                    >
                      Удержался
                    </button>
                    <button
                      onClick={() => confirmPurchase(0, undefined, d.id)}
                      className="flex-1 rounded-xl bg-gray-100 py-2 text-sm font-medium text-gray-500"
                    >
                      Купил
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {reward && (
        <RewardPopup
          result={reward}
          subtitle={subtitle}
          onClose={() => setReward(null)}
        />
      )}

      <BottomNav />
    </div>
  );
}

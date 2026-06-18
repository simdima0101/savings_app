"use client";

// Onboarding wizard: name + your own goal (custom title & icon), enter
// amount + income, choose a period with a live calculator and realism check.

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/lib/AppContext";
import { assessRealism, breakdownFor } from "@/lib/calculations";
import { formatMoney } from "@/lib/format";

const PERIOD_PRESETS = [3, 6, 12, 24, 36];
// A palette of icons to pick for the goal; the user can choose any.
const GOAL_EMOJIS = [
  "🎯", "🏠", "🚗", "✈️", "🏖️", "💻", "📱", "🎓", "💍", "👶",
  "🐶", "🚲", "🏍️", "⌚", "🎮", "📷", "🛋️", "🏝️", "💰", "🎸",
];
const REALISM_STYLE = {
  comfortable: "bg-green-50 text-green-700 border-green-200",
  tight: "bg-amber-50 text-amber-700 border-amber-200",
  unrealistic: "bg-red-50 text-red-700 border-red-200",
};

export default function Onboarding() {
  const { createGoal, state, ready } = useApp();
  const router = useRouter();

  const [step, setStep] = useState(0);
  const [name, setName] = useState(state.profile.name);
  const [title, setTitle] = useState("");
  const [emoji, setEmoji] = useState("🎯");
  const [amount, setAmount] = useState("");
  const [income, setIncome] = useState("");
  const [months, setMonths] = useState(12);

  // Prefill the name from the existing profile (e.g. when setting a new goal)
  // once state has loaded — so we don't ask for it again.
  useEffect(() => {
    if (ready && state.profile.name) setName(state.profile.name);
  }, [ready, state.profile.name]);

  const targetAmount = Number(amount) || 0;
  const monthlyIncome = Number(income) || 0;

  const breakdown = useMemo(
    () => breakdownFor(targetAmount, months),
    [targetAmount, months],
  );
  const realism = useMemo(
    () => assessRealism(breakdown.perMonth, monthlyIncome),
    [breakdown.perMonth, monthlyIncome],
  );

  const deadlineLabel = useMemo(() => {
    const d = new Date();
    d.setMonth(d.getMonth() + months);
    return new Intl.DateTimeFormat("ru-RU", {
      month: "long",
      year: "numeric",
    }).format(d);
  }, [months]);

  // Show the name field only on first-ever setup; for a new goal we already
  // know the user's name and shouldn't ask again.
  const askName = !state.profile.name;
  const canContinueStep0 =
    title.trim().length > 0 && (!askName || name.trim().length > 0);

  const finish = () => {
    if (!title.trim()) return;
    createGoal({
      name,
      title: title.trim(),
      emoji,
      targetAmount,
      monthlyIncome,
      periodMonths: months,
    });
    router.replace("/dashboard");
  };

  return (
    <div className="flex min-h-screen flex-col px-5 py-8">
      <header className="mb-6">
        <div className="mb-3 flex gap-1.5">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className={`h-1.5 flex-1 rounded-full ${
                i <= step ? "bg-indigo-600" : "bg-gray-200"
              }`}
            />
          ))}
        </div>
        <h1 className="text-2xl font-extrabold">
          {step === 0 && "Какая у тебя цель?"}
          {step === 1 && "Сколько нужно накопить?"}
          {step === 2 && "За какой срок?"}
        </h1>
      </header>

      {/* Step 0: name (first time only) + custom goal title & icon */}
      {step === 0 && (
        <div className="flex flex-1 flex-col gap-4">
          {askName && (
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Как тебя зовут?"
              className="rounded-2xl border border-gray-200 bg-white px-4 py-3 text-lg outline-none focus:border-indigo-400"
            />
          )}

          {/* Live preview of the picked icon + entered title */}
          <div className="flex items-center gap-3 rounded-2xl bg-white p-4 ring-1 ring-gray-100">
            <span className="text-4xl">{emoji}</span>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Например: Машина мечты"
              className="flex-1 bg-transparent text-lg font-semibold outline-none"
            />
          </div>

          {/* Icon picker */}
          <div>
            <p className="mb-2 text-sm font-medium text-gray-600">
              Выбери иконку
            </p>
            <div className="grid grid-cols-5 gap-2">
              {GOAL_EMOJIS.map((e) => (
                <button
                  key={e}
                  onClick={() => setEmoji(e)}
                  className={`flex aspect-square items-center justify-center rounded-2xl border-2 text-2xl transition ${
                    emoji === e
                      ? "border-indigo-500 bg-indigo-50"
                      : "border-gray-200 bg-white"
                  }`}
                >
                  {e}
                </button>
              ))}
            </div>
          </div>

          <button
            disabled={!canContinueStep0}
            onClick={() => setStep(1)}
            className="mt-auto rounded-2xl bg-indigo-600 py-4 text-lg font-semibold text-white disabled:opacity-40"
          >
            Дальше
          </button>
        </div>
      )}

      {/* Step 1: amount + income */}
      {step === 1 && (
        <div className="flex flex-1 flex-col gap-5">
          <label className="flex flex-col gap-2">
            <span className="text-sm font-medium text-gray-600">
              Сумма цели
            </span>
            <input
              inputMode="numeric"
              value={amount}
              onChange={(e) => setAmount(e.target.value.replace(/\D/g, ""))}
              placeholder="5000"
              className="rounded-2xl border border-gray-200 bg-white px-4 py-3 text-2xl font-bold outline-none focus:border-indigo-400"
            />
          </label>
          <label className="flex flex-col gap-2">
            <span className="text-sm font-medium text-gray-600">
              Твой доход в месяц
            </span>
            <input
              inputMode="numeric"
              value={income}
              onChange={(e) => setIncome(e.target.value.replace(/\D/g, ""))}
              placeholder="1000"
              className="rounded-2xl border border-gray-200 bg-white px-4 py-3 text-2xl font-bold outline-none focus:border-indigo-400"
            />
            <span className="text-xs text-gray-400">
              Нужно, чтобы проверить, реалистичен ли план.
            </span>
          </label>
          <div className="mt-auto flex gap-3">
            <button
              onClick={() => setStep(0)}
              className="rounded-2xl border border-gray-200 px-6 py-4 font-semibold text-gray-600"
            >
              Назад
            </button>
            <button
              disabled={targetAmount <= 0 || monthlyIncome <= 0}
              onClick={() => setStep(2)}
              className="flex-1 rounded-2xl bg-indigo-600 py-4 text-lg font-semibold text-white disabled:opacity-40"
            >
              Дальше
            </button>
          </div>
        </div>
      )}

      {/* Step 2: period slider + live calculator */}
      {step === 2 && (
        <div className="flex flex-1 flex-col gap-5">
          <div className="flex flex-wrap gap-2">
            {PERIOD_PRESETS.map((p) => (
              <button
                key={p}
                onClick={() => setMonths(p)}
                className={`rounded-full px-4 py-2 text-sm font-medium ${
                  months === p
                    ? "bg-indigo-600 text-white"
                    : "bg-white text-gray-600 ring-1 ring-gray-200"
                }`}
              >
                {p} мес
              </button>
            ))}
          </div>

          <div>
            <div className="mb-2 flex items-baseline justify-between">
              <span className="text-sm text-gray-500">Срок</span>
              <span className="font-semibold">
                {months} мес · до {deadlineLabel}
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={60}
              value={months}
              onChange={(e) => setMonths(Number(e.target.value))}
              className="w-full accent-indigo-600"
            />
          </div>

          {/* Live breakdown */}
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: "В день", value: breakdown.perDay },
              { label: "В неделю", value: breakdown.perWeek },
              { label: "В месяц", value: breakdown.perMonth },
            ].map((c) => (
              <div
                key={c.label}
                className="rounded-2xl bg-white p-3 text-center ring-1 ring-gray-100"
              >
                <p className="text-xs text-gray-400">{c.label}</p>
                <p className="mt-1 text-base font-bold text-indigo-700">
                  {formatMoney(c.value)}
                </p>
              </div>
            ))}
          </div>

          <div
            className={`rounded-2xl border p-4 text-sm ${REALISM_STYLE[realism.level]}`}
          >
            {realism.message}
            {monthlyIncome > 0 && (
              <span className="mt-1 block text-xs opacity-70">
                Это {Math.round(realism.ratio * 100)}% твоего дохода.
              </span>
            )}
          </div>

          <div className="mt-auto flex gap-3">
            <button
              onClick={() => setStep(1)}
              className="rounded-2xl border border-gray-200 px-6 py-4 font-semibold text-gray-600"
            >
              Назад
            </button>
            <button
              onClick={finish}
              className="flex-1 rounded-2xl bg-indigo-600 py-4 text-lg font-semibold text-white"
            >
              Начать копить 🚀
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

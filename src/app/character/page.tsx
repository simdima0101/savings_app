"use client";

// Profile screen: rank medallion, rank progression, stat bars, and a recap of
// purchase-decision discipline. The completed-goals history lives on its tab.

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/lib/AppContext";
import { BottomNav } from "@/components/BottomNav";
import { decisionTotals } from "@/lib/store";
import { computeStats, frameForRank, rankInfo, RANK_TIERS } from "@/lib/rpg";
import { formatMoney } from "@/lib/format";

export default function Character() {
  const { state, ready } = useApp();
  const router = useRouter();

  useEffect(() => {
    if (ready && state.goals.length === 0) router.replace("/onboarding");
  }, [ready, state.goals.length, router]);

  if (!ready) return null;

  const info = rankInfo(state.profile.rank);
  const frame = frameForRank(state.profile.rank);
  const stats = computeStats(state);
  const cur = state.currency;
  const { resisted, impulseSpent } = decisionTotals(state.decisions);
  const impulseLeft = Math.max(impulseSpent - state.profile.impulseRecovered, 0);

  return (
    <div className="min-h-screen pb-24">
      {/* Header with rank medallion */}
      <div className="rounded-b-[2.5rem] bg-gradient-to-b from-indigo-500 to-indigo-600 px-5 pb-8 pt-10 text-center text-white">
        <div
          className="inline-flex h-28 w-28 items-center justify-center rounded-full p-1.5 shadow-lg"
          style={{ background: frame.ring }}
        >
          <div className="flex h-full w-full flex-col items-center justify-center rounded-full bg-indigo-700/40">
            <span className="text-3xl leading-none">{info.current.icon}</span>
            <span className="mt-0.5 text-[10px] uppercase tracking-wide text-indigo-100">
              {frame.label}
            </span>
          </div>
        </div>
        <h1 className="mt-4 text-xl font-bold">
          {state.profile.name || "Накопитель"}
        </h1>
        <p className="text-sm text-indigo-100">
          {info.current.name} · Ранг {info.rank}
        </p>
        {/* Progress toward the next rank tier */}
        <div className="mx-auto mt-3 max-w-[220px]">
          <div className="h-2 overflow-hidden rounded-full bg-white/25">
            <div
              className="h-full rounded-full bg-amber-300 transition-all"
              style={{ width: `${Math.round(info.progress * 100)}%` }}
            />
          </div>
          <p className="mt-1 text-xs text-indigo-100">
            {info.next
              ? `${info.intoTier} / ${info.forNextTier} до «${info.next.name}»`
              : "Максимальный ранг"}
          </p>
        </div>
      </div>

      <div className="space-y-6 px-5 pt-5">
        {/* Stats */}
        <section>
          <h2 className="mb-2 text-sm font-semibold text-gray-500">
            Характеристики
          </h2>
          <div className="space-y-3 rounded-3xl bg-white p-4 shadow-sm">
            {stats.map((s) => (
              <div key={s.key}>
                <div className="mb-1 flex justify-between text-sm">
                  <span className="font-medium">
                    {s.icon} {s.label}
                  </span>
                  <span className="text-gray-500">{s.display}</span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-gray-100">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-indigo-400 to-indigo-600"
                    style={{ width: `${Math.min(100, Math.round(s.value))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Decision discipline */}
        {(resisted > 0 || impulseLeft > 0) && (
          <section>
            <h2 className="mb-2 text-sm font-semibold text-gray-500">
              Решения о покупках
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-3xl bg-emerald-50 p-4">
                <p className="text-xs text-emerald-700">Удержал от трат</p>
                <p className="mt-1 text-lg font-bold text-emerald-700">
                  {formatMoney(resisted, cur)}
                </p>
              </div>
              <div className="rounded-3xl bg-amber-50 p-4">
                <p className="text-xs text-amber-700">Утекло на импульс</p>
                <p className="mt-1 text-lg font-bold text-amber-700">
                  {formatMoney(impulseLeft, cur)}
                </p>
              </div>
            </div>
          </section>
        )}

        {/* Rank ladder */}
        <section>
          <h2 className="mb-2 text-sm font-semibold text-gray-500">
            Путь рангов
          </h2>
          <div className="space-y-2 rounded-3xl bg-white p-4 shadow-sm">
            {RANK_TIERS.map((t, i) => {
              const reached = state.profile.rank >= t.min;
              const current = i === info.index;
              return (
                <div
                  key={t.name}
                  className={`flex items-center gap-3 rounded-2xl px-3 py-2 ${
                    current
                      ? "bg-amber-50 ring-1 ring-amber-200"
                      : reached
                        ? "bg-indigo-50"
                        : "bg-gray-50 opacity-60"
                  }`}
                >
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-lg ${
                      reached ? "bg-indigo-600 text-white" : "bg-gray-200"
                    }`}
                  >
                    {reached ? t.icon : "🔒"}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold">{t.name}</p>
                    <p className="truncate text-xs text-gray-500">{t.perk}</p>
                  </div>
                  <span className="text-xs text-gray-400">
                    {current ? "сейчас" : `от ${t.min}`}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <BottomNav />
    </div>
  );
}

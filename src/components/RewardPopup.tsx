"use client";

// Celebratory overlay shown after an action that ticked the rank up.

import { ActionResult } from "@/lib/store";

export function RewardPopup({
  result,
  onClose,
  subtitle,
}: {
  result: ActionResult;
  onClose: () => void;
  subtitle?: string;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-3xl bg-white p-6 text-center shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-2 text-5xl">{result.rankedUp ? "⬆️" : "🎉"}</div>
        <p className="text-lg font-bold text-gray-900">Ранг {result.newRank}</p>
        {subtitle && (
          <p className="mt-1 text-sm font-medium text-emerald-700">{subtitle}</p>
        )}

        {result.rankedUp && (
          <div className="mt-4 rounded-2xl bg-indigo-50 p-4">
            <p className="text-sm text-indigo-500">Новый ранг!</p>
            <p className="text-2xl font-extrabold text-indigo-700">
              {result.newTierName}
            </p>
          </div>
        )}

        <button
          onClick={onClose}
          className="mt-6 w-full rounded-xl bg-indigo-600 py-3 font-semibold text-white transition hover:bg-indigo-700"
        >
          Класс!
        </button>
      </div>
    </div>
  );
}

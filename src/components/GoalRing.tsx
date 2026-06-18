"use client";

// Goal progress ring: the dashboard hero. Hand-rolled inline SVG (no deps) —
// a circular progress track with the goal emoji and percent in the centre.
// Tuned for a light card (gray track, indigo progress arc).

export function GoalRing({
  progress,
  emoji,
  size = 160,
}: {
  progress: number;
  emoji: string;
  size?: number;
}) {
  const p = Math.min(Math.max(progress, 0), 1);
  const stroke = Math.max(8, Math.round(size * 0.07));
  const r = (size - stroke) / 2;
  const circumference = 2 * Math.PI * r;
  const dash = circumference * p;
  const pct = Math.round(p * 100);

  return (
    <div
      className="relative inline-flex items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="#e5e7eb"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="#4f46e5"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circumference}`}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span style={{ fontSize: size * 0.3, lineHeight: 1 }}>{emoji}</span>
        <span className="mt-1 text-lg font-extrabold text-gray-900">{pct}%</span>
      </div>
    </div>
  );
}

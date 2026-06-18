"use client";

// Persistent bottom navigation across the main app screens.

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/dashboard", label: "Главная", icon: "🏠" },
  { href: "/history", label: "История", icon: "🏆" },
  { href: "/character", label: "Профиль", icon: "📊" },
];

export function BottomNav() {
  const path = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-md border-t border-gray-200 bg-white/95 backdrop-blur">
      <ul className="flex justify-around">
        {ITEMS.map((it) => {
          const active = path === it.href;
          return (
            <li key={it.href} className="flex-1">
              <Link
                href={it.href}
                className={`flex flex-col items-center gap-0.5 py-2 text-xs ${
                  active ? "text-indigo-600" : "text-gray-400"
                }`}
              >
                <span className="text-xl">{it.icon}</span>
                {it.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

"use client";

// Entry point: route to onboarding (no goal yet) or dashboard.

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/lib/AppContext";

export default function Home() {
  const { state, ready } = useApp();
  const router = useRouter();

  useEffect(() => {
    if (!ready) return;
    router.replace(state.goals.length > 0 ? "/dashboard" : "/onboarding");
  }, [ready, state.goals.length, router]);

  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="animate-float text-6xl">🐷</div>
    </div>
  );
}

"use client";

import { type ReactNode, useEffect } from "react";
import { useOnboarding } from "@/hooks/use-onboarding";
import { useAuthStore } from "@/stores/auth-store";

export function AppProvider({ children }: { children: ReactNode }) {
  useOnboarding();
  const initialize = useAuthStore((s) => s.initialize);

  useEffect(() => {
    initialize();
  }, [initialize]);

  return children;
}

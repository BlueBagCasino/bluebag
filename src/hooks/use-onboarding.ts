"use client";

import { useEffect } from "react";
import { useWalletStore } from "@/stores/wallet-store";

type LocationResponse = {
  countryCode?: string;
};

export function useOnboarding() {
  const isInitialized = useWalletStore((state) => state.isInitialized);
  const initialize = useWalletStore((state) => state.initialize);

  useEffect(() => {
    if (isInitialized) return;

    const controller = new AbortController();

    async function detectCountry() {
      try {
        const response = await fetch("/api/location", {
          signal: controller.signal,
          cache: "no-store",
        });
        const data = (await response.json()) as LocationResponse;
        initialize(data.countryCode ?? "US");
      } catch {
        if (!controller.signal.aborted) initialize("US");
      }
    }

    void detectCountry();
    return () => controller.abort();
  }, [initialize, isInitialized]);
}

"use client";

import { createContext, useContext, useState, useCallback, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import { DEFAULT_STOREFRONT, STOREFRONT_COOKIE, normalizeStorefront } from "@/lib/storefront";

type StorefrontListener = (nextStorefront: string) => void;

interface StorefrontContextValue {
  storefront: string;
  setStorefront: (code: string) => void;
  subscribe: (listener: StorefrontListener) => () => void;
}

const StorefrontContext = createContext<StorefrontContextValue>({
  storefront: DEFAULT_STOREFRONT,
  setStorefront: () => {},
  subscribe: () => () => {},
});

export function StorefrontProvider({
  initialStorefront = DEFAULT_STOREFRONT,
  children,
}: {
  initialStorefront?: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [storefront, setStorefrontState] = useState(() => normalizeStorefront(initialStorefront));
  const listenersRef = useRef<Set<StorefrontListener>>(new Set());

  const subscribe = useCallback((listener: StorefrontListener) => {
    listenersRef.current.add(listener);
    return () => {
      listenersRef.current.delete(listener);
    };
  }, []);

  const setStorefront = useCallback(
    (code: string) => {
      const next = normalizeStorefront(code);
      if (next === storefront) return;
      if (typeof document !== "undefined") {
        document.cookie = `${STOREFRONT_COOKIE}=${encodeURIComponent(next)}; path=/; max-age=31536000; samesite=lax`;
      }
      setStorefrontState(next);
      for (const listener of listenersRef.current) {
        listener(next);
      }
      router.refresh();
    },
    [router, storefront],
  );

  const value = useMemo(
    () => ({ storefront, setStorefront, subscribe }),
    [storefront, setStorefront, subscribe],
  );

  return <StorefrontContext.Provider value={value}>{children}</StorefrontContext.Provider>;
}

export function useStorefront() {
  return useContext(StorefrontContext);
}

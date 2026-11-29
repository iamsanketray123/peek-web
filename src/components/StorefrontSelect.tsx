"use client";

import { ChevronDown, Globe } from "lucide-react";
import { COUNTRIES } from "@/lib/format";
import { useStorefront } from "@/components/StorefrontProvider";

export default function StorefrontSelect({
  compact = false,
  collapsed = false,
  className = "",
}: {
  compact?: boolean;
  collapsed?: boolean;
  className?: string;
}) {
  const { storefront, setStorefront } = useStorefront();
  const current = COUNTRIES.find((c) => c.code === storefront) ?? COUNTRIES[0];

  if (collapsed) {
    return (
      <div
        className={`relative mx-auto flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-surface-2/70 transition-colors hover:border-lime/40 ${className}`}
        title={`Global App Storefront: ${current.name} (${current.code.toUpperCase()})`}
      >
        <span className="pointer-events-none text-base leading-none" aria-hidden="true">
          {current.flag}
        </span>
        <select
          aria-label="Global App Store storefront"
          value={storefront}
          onChange={(e) => setStorefront(e.target.value)}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        >
          {COUNTRIES.map((c) => (
            <option key={c.code} value={c.code} className="bg-surface text-white">
              {c.flag} {c.name} ({c.code.toUpperCase()})
            </option>
          ))}
        </select>
      </div>
    );
  }

  if (compact) {
    return (
      <label
        className={`relative inline-flex items-center rounded-lg border border-line bg-surface-2 transition-colors hover:border-lime/40 ${className}`}
      >
        <Globe size={12} className="pointer-events-none absolute left-2.5 shrink-0 text-lime" />
        <select
          aria-label="Global App Store storefront"
          value={storefront}
          onChange={(e) => setStorefront(e.target.value)}
          className="cursor-pointer appearance-none bg-transparent py-1.5 pl-7 pr-8 text-xs font-medium text-white outline-none"
        >
          {COUNTRIES.map((c) => (
            <option key={c.code} value={c.code} className="bg-surface text-white">
              {c.flag} {c.code.toUpperCase()} — {c.name}
            </option>
          ))}
        </select>
        <ChevronDown
          size={13}
          className="pointer-events-none absolute right-2.5 text-faint"
          aria-hidden="true"
        />
      </label>
    );
  }

  return (
    <div className={`rounded-xl border border-line bg-surface-2/60 p-2.5 ${className}`}>
      <div className="mb-1.5 flex items-center justify-between px-0.5">
        <span className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-widest text-faint">
          <Globe size={11} className="text-lime" />
          App Storefront
        </span>
        <span className="rounded border border-lime/25 bg-lime/10 px-1.5 py-0.25 font-mono text-[9px] font-bold uppercase text-lime">
          Global
        </span>
      </div>
      <div className="relative flex items-center">
        <select
          aria-label="Global App Store storefront"
          value={storefront}
          onChange={(e) => setStorefront(e.target.value)}
          className="w-full cursor-pointer appearance-none rounded-lg border border-line/60 bg-surface py-1.5 pl-3 pr-9 text-xs font-medium text-white outline-none transition-colors focus:border-lime/60"
        >
          {COUNTRIES.map((c) => (
            <option key={c.code} value={c.code} className="bg-surface text-white">
              {c.flag} {c.name} ({c.code.toUpperCase()})
            </option>
          ))}
        </select>
        <ChevronDown
          size={14}
          className="pointer-events-none absolute right-3 text-faint"
          aria-hidden="true"
        />
      </div>
    </div>
  );
}

"use client";

import { Globe } from "lucide-react";
import { COUNTRIES } from "@/lib/format";
import { useStorefront } from "@/components/StorefrontProvider";

export default function StorefrontSelect({
  compact = false,
  className = "",
}: {
  compact?: boolean;
  className?: string;
}) {
  const { storefront, setStorefront } = useStorefront();
  const current = COUNTRIES.find((c) => c.code === storefront) ?? COUNTRIES[0];

  if (compact) {
    return (
      <label className={`relative inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface-2 px-2.5 py-1.5 text-xs text-white transition-colors hover:border-lime/40 ${className}`}>
        <Globe size={12} className="shrink-0 text-lime" />
        <select
          aria-label="Global App Store storefront"
          value={storefront}
          onChange={(e) => setStorefront(e.target.value)}
          className="cursor-pointer bg-transparent pr-1 font-medium text-white outline-none"
        >
          {COUNTRIES.map((c) => (
            <option key={c.code} value={c.code} className="bg-surface text-white">
              {c.flag} {c.code.toUpperCase()} — {c.name}
            </option>
          ))}
        </select>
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
        <span className="pointer-events-none mr-1.5 text-sm leading-none" aria-hidden="true">
          {current.flag}
        </span>
        <select
          aria-label="Global App Store storefront"
          value={storefront}
          onChange={(e) => setStorefront(e.target.value)}
          className="w-full cursor-pointer rounded-lg border border-line/60 bg-surface px-2 py-1.5 text-xs font-medium text-white outline-none transition-colors focus:border-lime/60"
        >
          {COUNTRIES.map((c) => (
            <option key={c.code} value={c.code} className="bg-surface text-white">
              {c.flag} {c.name} ({c.code.toUpperCase()})
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

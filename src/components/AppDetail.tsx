"use client";

import { useState, useEffect, useTransition, Fragment } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  Smartphone,
  Plus,
  Loader2,
  Trash2,
  RefreshCw,
  ArrowUp,
  ArrowDown,
  Minus,
  ExternalLink,
  Star,
  Globe,
  Menu,
} from "lucide-react";
import GlobalMatrixModal from "@/components/GlobalMatrixModal";
import MetadataOptimizer from "@/components/MetadataOptimizer";
import {
  addAppKeyword,
  removeAppKeyword,
  refreshAppRanks,
  getTrackedApp,
  addCompetitorApp,
  removeCompetitorApp,
  fetchGlobalRatings,
  fetchAppStorefrontKeywords,
  type TrackedAppDTO,
  type AppKeywordDTO,
  type GlobalRatingsResult,
  type AppStorefrontKeywordsResult,
} from "@/app/actions/apps";
import { MetricBar } from "@/components/MetricBar";
import { compact } from "@/lib/format";
import { getCountryInfo } from "@/lib/storefront";
import { useStorefront } from "@/components/StorefrontProvider";
import RankChart from "@/components/RankChart";
import AppKeywordTrendPanel from "@/components/AppKeywordTrendPanel";

type Tab = "keywords" | "history" | "optimizer";

export default function AppDetail({
  app,
  initialKeywords,
}: {
  app: TrackedAppDTO;
  initialKeywords: AppKeywordDTO[];
}) {
  const router = useRouter();
  const { storefront } = useStorefront();
  const [currentApp, setCurrentApp] = useState<TrackedAppDTO>(app);
  const [keywords, setKeywords] = useState<AppKeywordDTO[]>(initialKeywords);
  const [tab, setTab] = useState<Tab>("keywords");
  const [term, setTerm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [expandedTrendId, setExpandedTrendId] = useState<string | null>(null);
  const [adding, startAdd] = useTransition();
  const [refreshing, startRefresh] = useTransition();
  const [removingId, setRemovingId] = useState<string | null>(null);

  // Live non-home storefront state & per-session cache
  const isCrossStorefront = storefront !== currentApp.country;
  const cacheKey = `${currentApp.id}:${storefront}`;
  const [storefrontViews, setStorefrontViews] = useState<
    Record<string, AppStorefrontKeywordsResult>
  >({});
  const [storefrontErrors, setStorefrontErrors] = useState<Record<string, string>>({});

  const storefrontView = isCrossStorefront ? (storefrontViews[cacheKey] ?? null) : null;
  const storefrontFetchError = isCrossStorefront ? (storefrontErrors[cacheKey] ?? null) : null;
  const loadingStorefront =
    isCrossStorefront && storefrontView === null && storefrontFetchError === null;

  // Drag and drop keyword repositioning state
  const [customOrder, setCustomOrder] = useState<string[]>([]);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  // Competitor tracking state
  const [isAddingCompetitor, setIsAddingCompetitor] = useState(false);
  const [competitorQuery, setCompetitorQuery] = useState("");
  const [addingComp, startAddComp] = useTransition();

  // Global storefront localization state
  const [activeGlobalTerm, setActiveGlobalTerm] = useState<string | null>(null);

  // Global ratings state
  const [globalRatings, setGlobalRatings] = useState<GlobalRatingsResult | null>(null);
  const [loadingGlobalRatings, setLoadingGlobalRatings] = useState(false);
  const [showGlobalDropdown, setShowGlobalDropdown] = useState(false);

  // Fetch cross-storefront keyword performance when global storefront !== app.country
  useEffect(() => {
    if (!isCrossStorefront || storefrontView !== null || storefrontFetchError !== null) {
      return;
    }

    let cancelled = false;
    fetchAppStorefrontKeywords(currentApp.id, storefront)
      .then((res) => {
        if (cancelled) return;
        setStorefrontViews((prev) => ({ ...prev, [cacheKey]: res }));
      })
      .catch((err) => {
        if (!cancelled) {
          setStorefrontErrors((prev) => ({
            ...prev,
            [cacheKey]: (err as Error).message,
          }));
        }
      });

    return () => {
      cancelled = true;
    };
  }, [currentApp.id, storefront, cacheKey, isCrossStorefront, storefrontView, storefrontFetchError]);

  useEffect(() => {
    if (!currentApp.appleId) return;
    setLoadingGlobalRatings(true);
    fetchGlobalRatings(currentApp.appleId, currentApp.country)
      .then((res) => {
        setGlobalRatings(res);
        if (res.currentStoreRating) {
          setCurrentApp((prev) => ({
            ...prev,
            ratingCount: res.currentStoreRating!.ratingCount,
            avgRating: res.currentStoreRating!.avgRating,
          }));
        }
      })
      .catch((err) => {
        console.error("Failed to fetch global ratings:", err);
      })
      .finally(() => {
        setLoadingGlobalRatings(false);
      });
  }, [currentApp.appleId, currentApp.country]);

  // Synchronize component state with fresh server props when layout/sidebar refreshes
  useEffect(() => {
    setCurrentApp((prev) => {
      if (prev.id !== app.id) return app;
      return {
        ...app,
        ratingCount: Math.max(prev.ratingCount ?? 0, app.ratingCount ?? 0),
        avgRating: prev.avgRating || app.avgRating,
      };
    });
  }, [app]);

  useEffect(() => {
    setKeywords(initialKeywords);
  }, [initialKeywords]);

  // Active polling: check status every 2 seconds if app is seeding in the background
  useEffect(() => {
    const isSeeding = currentApp.seedStatus === "pending" || currentApp.seedStatus === "seeding";
    if (!isSeeding) return;

    const interval = setInterval(async () => {
      try {
        const fresh = await getTrackedApp(currentApp.id);
        if (fresh) {
          setCurrentApp(fresh.app);
          if (fresh.app.seedStatus === "completed" || fresh.app.seedStatus === "error") {
            setKeywords(fresh.keywords);
            router.refresh();
          }
        }
      } catch (err) {
        console.error("Failed to poll app background status:", err);
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [currentApp.id, currentApp.seedStatus, router]);

  // Load saved keyword reposition order from localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem(`peek_kw_order_${currentApp.id}`);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          setCustomOrder(parsed);
        }
      } else {
        setCustomOrder([]);
      }
    } catch {
      // Ignore localStorage errors
    }
  }, [currentApp.id]);

  const activeKeywords =
    isCrossStorefront && storefrontView?.country === storefront
      ? storefrontView.keywords
      : keywords;

  const sortedKeywords = [...activeKeywords].sort((a, b) => {
    const idxA = customOrder.indexOf(a.id);
    const idxB = customOrder.indexOf(b.id);
    if (idxA !== -1 && idxB !== -1) {
      return idxA - idxB;
    }
    if (idxA !== -1) return -1;
    if (idxB !== -1) return 1;

    const posA = a.position;
    const posB = b.position;
    if (posA !== null && posB !== null) {
      return posA - posB;
    }
    if (posA !== null) return -1;
    if (posB !== null) return 1;
    
    // Both not ranked: sort by popularity descending
    const popA = a.popularity ?? 0;
    const popB = b.popularity ?? 0;
    return popB - popA;
  });

  function handleReorder(sourceId: string, targetId: string) {
    if (sourceId === targetId) return;
    const currentIds = sortedKeywords.map((k) => k.id);
    const fromIndex = currentIds.indexOf(sourceId);
    const toIndex = currentIds.indexOf(targetId);
    if (fromIndex === -1 || toIndex === -1) return;

    const nextOrder = [...currentIds];
    const [moved] = nextOrder.splice(fromIndex, 1);
    nextOrder.splice(toIndex, 0, moved);

    setCustomOrder(nextOrder);
    try {
      localStorage.setItem(`peek_kw_order_${currentApp.id}`, JSON.stringify(nextOrder));
    } catch (err) {
      console.error("Failed to save keyword order:", err);
    }
  }

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const t = term.trim();
    if (!t) return;
    startAdd(async () => {
      try {
        const kw = await addAppKeyword(currentApp.id, t, storefront);
        if (isCrossStorefront) {
          setStorefrontViews((prev) => {
            const curr = prev[cacheKey];
            if (!curr) return prev;
            return {
              ...prev,
              [cacheKey]: {
                ...curr,
                keywords: [...curr.keywords.filter((k) => k.id !== kw.id), kw],
              },
            };
          });
          // Keep home keyword list & sidebar count synced cleanly
          const freshHome = await getTrackedApp(currentApp.id);
          if (freshHome) setKeywords(freshHome.keywords);
        } else {
          setKeywords((prev) => [...prev.filter((k) => k.id !== kw.id), kw]);
        }
        setTerm("");
      } catch (err) {
        setError((err as Error).message);
      }
    });
  }

  function handleRemove(id: string) {
    setRemovingId(id);
    // Optimistic: remove from UI immediately
    const prev = keywords;
    const prevViews = storefrontViews;
    setKeywords((kws) => kws.filter((k) => k.id !== id));
    setStorefrontViews((views) => {
      const next: Record<string, AppStorefrontKeywordsResult> = {};
      for (const [k, v] of Object.entries(views)) {
        next[k] = { ...v, keywords: v.keywords.filter((kw) => kw.id !== id) };
      }
      return next;
    });
    setCustomOrder((prevOrder) => {
      const next = prevOrder.filter((item) => item !== id);
      try {
        localStorage.setItem(`peek_kw_order_${currentApp.id}`, JSON.stringify(next));
      } catch {}
      return next;
    });
    startAdd(async () => {
      try {
        await removeAppKeyword(id);
      } catch (err) {
        // Rollback on failure
        setKeywords(prev);
        setStorefrontViews(prevViews);
        setError((err as Error).message);
      } finally {
        setRemovingId(null);
      }
    });
  }

  function handleRefresh() {
    setError(null);
    startRefresh(async () => {
      try {
        if (isCrossStorefront) {
          const res = await fetchAppStorefrontKeywords(currentApp.id, storefront, true);
          setStorefrontErrors((prev) => {
            const next = { ...prev };
            delete next[cacheKey];
            return next;
          });
          setStorefrontViews((prev) => ({ ...prev, [cacheKey]: res }));
          return;
        }
        await refreshAppRanks(currentApp.id);
        const fresh = await getTrackedApp(currentApp.id);
        if (fresh) {
          setCurrentApp(fresh.app);
          setKeywords(fresh.keywords);
        }
        if (currentApp.appleId) {
          const res = await fetchGlobalRatings(currentApp.appleId, currentApp.country);
          setGlobalRatings(res);
          if (res.currentStoreRating) {
            setCurrentApp((prev) => ({
              ...prev,
              ratingCount: res.currentStoreRating!.ratingCount,
              avgRating: res.currentStoreRating!.avgRating,
            }));
          }
        }
      } catch (err) {
        setError((err as Error).message);
      }
    });
  }

  function handleAddCompetitor(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const q = competitorQuery.trim();
    if (!q) return;
    startAddComp(async () => {
      try {
        const comp = await addCompetitorApp(currentApp.id, q);
        setCurrentApp((prev) => ({
          ...prev,
          competitors: [...(prev.competitors || []), comp],
        }));
        setIsAddingCompetitor(false);
        setCompetitorQuery("");

        // Refetch keywords to populate competitor positions immediately
        const fresh = await getTrackedApp(currentApp.id);
        if (fresh) {
          setKeywords(fresh.keywords);
        }
        if (isCrossStorefront) {
          const res = await fetchAppStorefrontKeywords(currentApp.id, storefront);
          setStorefrontViews({ [cacheKey]: res });
        } else {
          setStorefrontViews({});
        }
      } catch (err) {
        setError((err as Error).message);
      }
    });
  }

  function handleRemoveCompetitor(compId: string) {
    setError(null);
    const prevCompetitors = currentApp.competitors || [];
    setCurrentApp((prev) => ({
      ...prev,
      competitors: prev.competitors?.filter((c) => c.id !== compId) || [],
    }));

    startAddComp(async () => {
      try {
        await removeCompetitorApp(compId);
        const comp = prevCompetitors.find((c) => c.id === compId);
        // Clean up competitor positions from keywords locally
        const stripComp = (list: AppKeywordDTO[]) =>
          list.map((k) => {
            const nextPositions = { ...k.competitorPositions };
            if (comp) delete nextPositions[comp.appleId];
            return { ...k, competitorPositions: nextPositions };
          });
        setKeywords(stripComp);
        setStorefrontViews((prev) => {
          const curr = prev[cacheKey];
          if (!curr) return {};
          return { [cacheKey]: { ...curr, keywords: stripComp(curr.keywords) } };
        });
      } catch (err) {
        setCurrentApp((prev) => ({
          ...prev,
          competitors: prevCompetitors,
        }));
        setError((err as Error).message);
      }
    });
  }

  const activeMeta =
    isCrossStorefront && storefrontView?.country === storefront
      ? storefrontView.appMeta
      : null;
  const globalMatch = globalRatings?.breakdown.find(
    (b) => b.country.toLowerCase() === storefront
  );
  const displayRatingCount = activeMeta
    ? activeMeta.ratingCount
    : isCrossStorefront
      ? (globalMatch?.ratingCount ?? 0)
      : currentApp.ratingCount;
  const displayAvgRating = activeMeta
    ? activeMeta.avgRating
    : isCrossStorefront
      ? (globalMatch?.avgRating ?? 0)
      : currentApp.avgRating;
  const activeCountryInfo = getCountryInfo(storefront);
  const storeUrl = `https://apps.apple.com/${storefront}/app/id${currentApp.appleId}`;
  const isBackgroundProcessing = currentApp.seedStatus === "pending" || currentApp.seedStatus === "seeding";

  return (
    <div>
      {/* App header */}
      <div className="mb-6 flex items-start gap-4">
        {currentApp.iconUrl ? (
          <Image
            src={currentApp.iconUrl}
            alt=""
            width={64}
            height={64}
            unoptimized
            className="h-16 w-16 shrink-0 rounded-2xl border border-line/45 shadow-lg"
          />
        ) : (
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-surface-3 border border-line/45 shadow-lg">
            <Smartphone size={26} className="text-faint" />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-xl font-semibold tracking-tight text-white">{currentApp.name}</h1>
          <p className="truncate text-sm text-muted">{currentApp.developer}</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-faint">
            <span className="flex items-center gap-1">
              <Star size={12} className="fill-amber-400 text-amber-400" />
              <span className="text-white font-semibold">{displayAvgRating ? displayAvgRating.toFixed(1) : "—"}</span> ({compact(displayRatingCount)})
              <span className={`uppercase text-[9px] font-mono ml-0.5 ${isCrossStorefront ? "text-lime font-semibold" : "text-faint"}`}>
                {activeCountryInfo.flag} {storefront} store
              </span>
            </span>

            {/* Premium Global Ratings Aggregator Dropdown */}
            {loadingGlobalRatings ? (
              <span className="flex items-center gap-1 bg-surface-3/40 px-2 py-0.75 rounded-lg border border-line text-[10px] text-faint animate-pulse">
                <Loader2 size={10} className="animate-spin text-lime" />
                Loading Global Ratings...
              </span>
            ) : globalRatings && globalRatings.aggregatedCount > 0 ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowGlobalDropdown(!showGlobalDropdown)}
                  className="flex items-center gap-1.5 rounded-lg border border-line bg-surface-3/60 px-2 py-0.75 text-[10px] text-white hover:border-lime/30 active:scale-[0.98] transition-all cursor-pointer font-medium hover:shadow-[0_0_10px_rgba(198,244,50,0.03)]"
                  title="Click to view global storefront breakdown"
                >
                  <Globe size={11} className="text-lime shrink-0" />
                  <span>
                    Global Ratings: <span className="font-semibold text-lime">{globalRatings.globalAvgRating.toFixed(1)}★</span> ({compact(globalRatings.aggregatedCount)})
                  </span>
                </button>

                {showGlobalDropdown && (
                  <>
                    {/* Invisible click-away overlay to dismiss dropdown */}
                    <div 
                      className="fixed inset-0 z-30" 
                      onClick={() => setShowGlobalDropdown(false)}
                    />
                    <div className="absolute left-0 mt-2 z-40 w-64 rounded-xl border border-line bg-surface-2 p-3.5 shadow-2xl animate-scale-in border-lime/10">
                      <h4 className="text-xs font-bold text-white mb-2 flex items-center justify-between">
                        <span>Global Storefronts</span>
                        <span className="text-[8px] font-mono text-faint uppercase tracking-wider">Top Markets</span>
                      </h4>
                      <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                        {globalRatings.breakdown.map((b) => (
                          <div key={b.country} className="flex items-center justify-between text-[11px] py-1 border-b border-line/30 last:border-0">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="uppercase font-mono bg-surface-3 text-[9px] px-1 py-0.25 rounded text-faint border border-line/45 shrink-0">{b.country}</span>
                              <span className="truncate text-white/90 font-medium">{b.name}</span>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0 font-mono text-[10px]">
                              <span className="text-white font-semibold">{b.avgRating.toFixed(1)}★</span>
                              <span className="text-faint">({compact(b.ratingCount)})</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </div>
            ) : null}

            {currentApp.primaryGenre && <span>{currentApp.primaryGenre}</span>}
            <a
              href={storeUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1 text-lime hover:underline hover:text-lime-dim transition-colors"
            >
              App Store <ExternalLink size={11} />
            </a>
          </div>
        </div>
        <button
          onClick={handleRefresh}
          disabled={refreshing || isBackgroundProcessing}
          className="flex items-center gap-2 rounded-xl border border-line bg-surface px-4 py-2 text-sm font-medium transition-all duration-200 hover:border-lime/30 active:scale-[0.98] disabled:active:scale-100 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed hover:shadow-[0_0_15px_rgba(198,244,50,0.05)] text-white"
          title={isBackgroundProcessing ? "ASO keywords are seeding..." : "Re-check ranks and keywords"}
        >
          <RefreshCw size={15} className={refreshing ? "animate-spin text-lime" : "text-faint transition-colors"} />
          Refresh
        </button>
      </div>

      {isBackgroundProcessing ? (
        /* Gorgeous premium background keyword seeding loader matching AppKittie */
        <div className="relative overflow-hidden rounded-2xl border border-line bg-surface/35 p-8 text-center backdrop-blur-md shadow-2xl border-lime/10 animate-fade-in">
          {/* Background glowing gradients */}
          <div className="absolute -top-40 -left-40 h-80 w-80 rounded-full bg-lime/10 blur-[100px] pointer-events-none" />
          <div className="absolute -bottom-40 -right-40 h-80 w-80 rounded-full bg-blue-500/10 blur-[100px] pointer-events-none" />

          {/* Animated pulsing spinner */}
          <div className="relative mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-surface-2 border border-line shadow-inner">
            <div className="absolute inset-0 rounded-2xl border border-dashed border-lime/40 animate-spin duration-[4000ms]" />
            <Loader2 size={32} className="animate-spin text-lime" />
          </div>

          <h3 className="text-lg font-bold text-white tracking-tight">Analyzing App Store Data</h3>
          <p className="mx-auto mt-2 max-w-md text-xs text-muted leading-relaxed">
            Peek Web is scanning metadata for <span className="font-semibold text-white">{currentApp.name}</span> in the <span className="uppercase text-white font-mono">{currentApp.country}</span> store. We are compiling high-value semantic keywords, evaluating search volume, and resolving rank positions.
          </p>

          {/* Active Step Indicator Checklist */}
          <div className="mx-auto mt-8 max-w-sm text-left space-y-3.5 border-t border-line/60 pt-6">
            <div className="flex items-start gap-3">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-lime/25 text-[10px] font-bold text-lime">
                ✓
              </span>
              <div>
                <p className="text-xs font-semibold text-white">Parsed app identity</p>
                <p className="text-[10px] text-faint">Identified category: {currentApp.primaryGenre || "Unknown Genre"}</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-lime/25 text-[10px] font-bold text-lime">
                ✓
              </span>
              <div>
                <p className="text-xs font-semibold text-white">Extracted brand tokens</p>
                <p className="text-[10px] text-faint">Filtered company tags and developer name: {currentApp.developer}</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              {currentApp.seedStatus === "pending" ? (
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-line bg-surface-2 text-[10px] font-bold text-faint">
                  3
                </span>
              ) : (
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-lime/15 border border-lime/30 text-[10px] font-bold text-lime animate-pulse">
                  <Loader2 size={10} className="animate-spin" />
                </span>
              )}
              <div>
                <p className={`text-xs font-semibold ${currentApp.seedStatus === "seeding" ? "text-lime animate-pulse" : "text-white"}`}>
                  {currentApp.seedStatus === "seeding" ? "Synthesizing modifier combinations..." : "Queued: modifier combinations"}
                </p>
                <p className="text-[10px] text-faint">Generating compound keyword seeds & industry ASO phrases</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-line bg-surface-2 text-[10px] font-bold text-faint">
                4
              </span>
              <div>
                <p className="text-xs font-semibold text-muted">Calculating search metrics & ranks</p>
                <p className="text-[10px] text-faint">Querying Apple API in parallel and resolving ASO volumes</p>
              </div>
            </div>
          </div>

          {/* Interactive Loading Bar */}
          <div className="mx-auto mt-8 max-w-xs overflow-hidden rounded-full bg-surface-2 border border-line p-0.5 shadow-inner">
            <div className={`h-1.5 rounded-full bg-gradient-to-r from-lime to-lime-dim shadow-[0_0_12px_rgba(198,244,50,0.4)] transition-all duration-[8000ms] ease-out ${
              currentApp.seedStatus === "seeding" ? "w-[85%]" : "w-[20%]"
            }`} />
          </div>
          <p className="mt-3.5 text-[9px] text-faint uppercase font-bold tracking-widest animate-pulse">
            Processing in background (times out after 2m) — feel free to explore other apps meanwhile
          </p>
        </div>
      ) : (
        <>
          {currentApp.seedStatus === "error" && (
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-200 animate-fade-in">
              <div>
                <p className="font-semibold text-red-300">Analysis timed out or failed</p>
                <p className="text-[11px] text-red-200/80">
                  Background keyword analysis did not finish within 2 minutes. Retry to scan again.
                </p>
              </div>
              <button
                type="button"
                onClick={handleRefresh}
                disabled={refreshing}
                className="flex items-center gap-1.5 rounded-xl bg-lime px-3.5 py-2 text-xs font-semibold text-ink transition hover:bg-lime-dim disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw size={13} className={refreshing ? "animate-spin" : ""} />
                {refreshing ? "Retrying..." : "Retry Analysis"}
              </button>
            </div>
          )}

          {/* Competitor section */}
          <div className="mb-6 rounded-2xl border border-line bg-surface/20 p-4 backdrop-blur-sm shadow-[0_4px_30px_rgba(0,0,0,0.2)] animate-fade-in">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-[10px] font-bold uppercase tracking-widest text-faint">Competitors ({currentApp.competitors?.length ?? 0}/5)</span>
                <div className="flex flex-wrap items-center gap-2">
                  {currentApp.competitors?.map((comp) => (
                    <div
                      key={comp.id}
                      className="group relative flex items-center gap-2 rounded-xl border border-line bg-surface/50 px-2.5 py-1.5 transition-all hover:border-red-500/30"
                    >
                      {comp.iconUrl ? (
                        <Image
                          src={comp.iconUrl}
                          alt=""
                          width={20}
                          height={20}
                          unoptimized
                          className="h-5 w-5 rounded-md border border-line/45 shadow-sm"
                        />
                      ) : (
                        <div className="flex h-5 w-5 items-center justify-center rounded-md bg-surface-3 border border-line/40">
                          <Smartphone size={10} className="text-faint" />
                        </div>
                      )}
                      <div className="max-w-[120px]">
                        <p className="truncate text-xs font-semibold text-white/90" title={comp.name}>{comp.name}</p>
                      </div>
                      <button
                        onClick={() => handleRemoveCompetitor(comp.id)}
                        className="absolute -top-1.5 -right-1.5 hidden h-4.5 w-4.5 items-center justify-center rounded-full bg-surface-3 border border-line text-[9px] text-faint hover:text-red-400 hover:border-red-500/40 group-hover:flex cursor-pointer transition-colors"
                        title="Remove competitor"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                  {(!currentApp.competitors || currentApp.competitors.length === 0) && (
                    <span className="text-xs text-muted">No competitors added. Compare your keyword rankings head-to-head.</span>
                  )}
                </div>
              </div>

              {/* Add Competitor Trigger / Input */}
              {(currentApp.competitors?.length ?? 0) < 5 && (
                <div className="relative">
                  {isAddingCompetitor ? (
                    <form onSubmit={handleAddCompetitor} className="flex items-center gap-1.5 animate-slide-left">
                      <input
                        value={competitorQuery}
                        onChange={(e) => setCompetitorQuery(e.target.value)}
                        placeholder="Search App Name or paste Link..."
                        autoFocus
                        className="w-56 rounded-xl border border-line bg-surface px-3 py-1.5 text-xs text-white outline-none focus:border-lime/80"
                      />
                      <button
                        type="submit"
                        disabled={addingComp}
                        className="rounded-xl bg-lime px-3 py-1.5 text-xs font-bold text-ink hover:bg-lime-dim disabled:opacity-40 flex items-center gap-1 cursor-pointer"
                      >
                        {addingComp ? <Loader2 size={12} className="animate-spin" /> : <Plus size={12} />}
                        Add
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsAddingCompetitor(false);
                          setCompetitorQuery("");
                          setError(null);
                        }}
                        className="rounded-xl border border-line bg-surface/50 px-2 py-1.5 text-xs text-faint hover:text-white cursor-pointer"
                      >
                        Cancel
                      </button>
                    </form>
                  ) : (
                    <button
                      onClick={() => setIsAddingCompetitor(true)}
                      className="flex items-center gap-1.5 rounded-xl border border-line bg-surface/50 px-3 py-1.5 text-xs font-semibold text-white hover:border-lime/30 active:scale-[0.98] transition-all cursor-pointer hover:shadow-[0_0_12px_rgba(198,244,50,0.03)]"
                    >
                      <Plus size={12} className="text-lime" />
                      Add Competitor
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Tabs */}
          <div className="mb-5 flex gap-1 border-b border-line">
            {(["keywords", "history", "optimizer"] as Tab[]).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={[
                  "px-4 py-2.5 text-sm font-medium capitalize transition-all duration-200 border-b-2 relative -mb-[1px] cursor-pointer",
                  tab === t
                    ? "border-lime text-lime font-semibold"
                    : "border-transparent text-muted hover:text-white hover:border-line/50",
                ].join(" ")}
              >
                {t === "history" ? "Position History" : t === "optimizer" ? "AI Optimizer" : "Keywords"}
              </button>
            ))}
          </div>

          {(error || storefrontFetchError) && (
            <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300 animate-slide-up">
              {error ?? storefrontFetchError}
            </div>
          )}

          {isCrossStorefront && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-lime/20 bg-lime/5 px-4 py-2.5 text-xs text-muted">
              <div className="flex items-center gap-2">
                <span>{activeCountryInfo.flag}</span>
                <span>
                  Viewing live keyword performance in{" "}
                  <span className="font-semibold text-white">{activeCountryInfo.name}</span>{" "}
                  (<span className="font-mono uppercase text-lime">{storefront}</span>)
                  {activeMeta && !activeMeta.available && (
                    <span className="ml-2 rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300 border border-amber-500/25">
                      Not listed in {storefront.toUpperCase()}
                    </span>
                  )}
                </span>
              </div>
              {loadingStorefront ? (
                <span className="flex items-center gap-1.5 text-[11px] font-medium text-lime">
                  <Loader2 size={12} className="animate-spin" />
                  Checking {storefront.toUpperCase()} ranks…
                </span>
              ) : (
                <span className="text-[11px] text-faint">
                  Tracked home: <span className="font-mono uppercase text-white">{currentApp.country}</span>
                </span>
              )}
            </div>
          )}

          {tab === "keywords" ? (
            <>
              {/* Add keyword */}
              <form onSubmit={handleAdd} className="mb-5 flex gap-2">
                <input
                  value={term}
                  onChange={(e) => setTerm(e.target.value)}
                  placeholder="Add a keyword to track (e.g. habit tracker)…"
                  className="flex-1 rounded-xl border border-line bg-surface px-4 py-2.5 text-sm text-white outline-none transition-all duration-200 focus:border-lime/80 focus:ring-2 focus:ring-lime/10"
                />
                <button
                  type="submit"
                  disabled={adding}
                  className="flex items-center gap-2 rounded-xl bg-lime px-5 py-2.5 text-sm font-semibold text-ink transition-all duration-200 hover:bg-lime-dim active:scale-[0.98] disabled:active:scale-100 disabled:opacity-40 cursor-pointer hover:shadow-[0_0_20px_rgba(198,244,50,0.15)]"
                >
                  {adding ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
                  Add
                </button>
              </form>

              {loadingStorefront && isCrossStorefront ? (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-line bg-surface/20 px-6 py-16 text-center">
                  <Loader2 size={28} className="animate-spin text-lime" />
                  <p className="mt-3 text-sm font-medium text-white">
                    Checking {sortedKeywords.length} keyword{sortedKeywords.length === 1 ? "" : "s"} in {activeCountryInfo.flag} {activeCountryInfo.name}…
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    Fetching localized App Store search positions, search volume, and difficulty.
                  </p>
                </div>
              ) : sortedKeywords.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-line bg-surface/40 px-6 py-14 text-center">
                  <p className="text-sm font-medium text-white">No keywords tracked yet</p>
                  <p className="mt-1 text-sm text-muted">
                    Add a keyword above to record this app&apos;s current rank.
                  </p>
                </div>
              ) : (
                <div className="overflow-hidden rounded-2xl border border-line bg-surface/20 shadow-xl border-line/60">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-line bg-surface/85 text-left text-xs uppercase tracking-wide text-faint">
                        <th className="px-5 py-3.5 font-semibold">Keyword</th>
                        <th className="w-28 px-5 py-3.5 font-semibold">Position</th>
                        {currentApp.competitors?.map((comp) => (
                          <th key={comp.id} className="w-32 px-5 py-3.5 font-semibold">
                            <div className="flex items-center gap-1.5" title={comp.name}>
                              {comp.iconUrl && (
                                <Image
                                  src={comp.iconUrl}
                                  alt=""
                                  width={16}
                                  height={16}
                                  unoptimized
                                  className="h-4 w-4 rounded-md border border-line/30"
                                />
                              )}
                              <span className="truncate max-w-[80px]">{comp.name}</span>
                            </div>
                          </th>
                        ))}
                        <th className="w-40 px-5 py-3.5 font-semibold">Popularity</th>
                        <th className="w-44 px-5 py-3.5 font-semibold">Difficulty</th>
                        <th className="w-24 px-5 py-3.5 font-semibold">Trend</th>
                        <th className="w-12 px-5 py-3.5"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line/40">
                      {sortedKeywords.map((k) => (
                        <Fragment key={k.id}>
                          <tr
                            draggable
                            onDragStart={(e) => {
                              e.dataTransfer.setData("text/plain", k.id);
                              e.dataTransfer.effectAllowed = "move";
                              setDraggedId(k.id);
                            }}
                            onDragOver={(e) => {
                              e.preventDefault();
                              e.dataTransfer.dropEffect = "move";
                              if (dragOverId !== k.id) {
                                setDragOverId(k.id);
                              }
                            }}
                            onDragLeave={() => {
                              if (dragOverId === k.id) {
                                setDragOverId(null);
                              }
                            }}
                            onDrop={(e) => {
                              e.preventDefault();
                              const sourceId = e.dataTransfer.getData("text/plain") || draggedId;
                              if (sourceId) {
                                handleReorder(sourceId, k.id);
                              }
                              setDraggedId(null);
                              setDragOverId(null);
                            }}
                            onDragEnd={() => {
                              setDraggedId(null);
                              setDragOverId(null);
                            }}
                            className={[
                              "group border-b border-line/60 last:border-0 hover:bg-surface/40 transition-colors duration-150",
                              draggedId === k.id ? "opacity-35 bg-surface/60" : "",
                              dragOverId === k.id && draggedId !== k.id ? "border-t-2 border-t-lime bg-lime/5" : "",
                            ].join(" ")}
                          >
                          <td className="px-5 py-4 font-medium text-white">
                            <div className="flex items-center gap-2">
                              <div
                                className="cursor-grab active:cursor-grabbing text-faint hover:text-white transition-colors p-1 -ml-1 rounded hover:bg-surface-3/60 shrink-0"
                                title="Drag to reposition keyword"
                              >
                                <Menu size={13} />
                              </div>
                              <span>{k.term}</span>
                              <button
                                onClick={() => setActiveGlobalTerm(k.term)}
                                className="opacity-0 group-hover:opacity-100 hover:text-lime text-faint transition-all duration-200 cursor-pointer p-0.5"
                                title="View localized global ranks"
                              >
                                <Globe size={13} />
                              </button>
                            </div>
                          </td>
                          <td className="px-5 py-4">
                            <PositionCell position={k.position} delta={k.delta} />
                          </td>
                          {currentApp.competitors?.map((comp) => {
                            const compPos = k.competitorPositions?.[comp.appleId] ?? null;
                            return (
                              <td key={comp.id} className="px-5 py-4">
                                <CompetitorPositionCell
                                  position={compPos}
                                  mainPosition={k.position}
                                />
                              </td>
                            );
                          })}
                          <td className="px-5 py-4">
                            <MetricBar value={k.popularity} tone="pop" />
                          </td>
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <div className="flex-1">
                                <MetricBar value={k.difficulty} tone="diff" />
                              </div>
                              {k.difficultyLabel && (
                                <span className="shrink-0 text-[11px] font-medium text-faint">{k.difficultyLabel}</span>
                              )}
                            </div>
                          </td>
                          <td className="px-5 py-4">
                            {isCrossStorefront ? (
                              <span
                                className="text-xs text-faint"
                                title={`Daily rank snapshots are recorded in ${currentApp.country.toUpperCase()} (home storefront)`}
                              >
                                Live ({storefront.toUpperCase()})
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setExpandedTrendId(prev => prev === k.id ? null : k.id)}
                                className={[
                                  "focus:outline-none hover:opacity-85 transition-all cursor-pointer block active:scale-95 p-1 rounded hover:bg-surface-3/50",
                                  expandedTrendId === k.id ? "bg-lime/10 ring-1 ring-lime/20" : ""
                                ].join(" ")}
                                title="Click to view detailed trend history"
                              >
                                <RankChart history={k.history} width={72} height={26} />
                              </button>
                            )}
                          </td>
                          <td className="px-5 py-4 text-right">
                            <button
                              onClick={() => handleRemove(k.id)}
                              disabled={removingId === k.id}
                              className="rounded-lg p-2 text-faint opacity-0 group-hover:opacity-100 focus:opacity-100 transition-all duration-200 hover:bg-surface-3 hover:text-red-300 disabled:opacity-40 cursor-pointer"
                              title="Remove keyword"
                            >
                              {removingId === k.id ? (
                                <Loader2 size={15} className="animate-spin text-red-400" />
                              ) : (
                                <Trash2 size={15} />
                              )}
                            </button>
                          </td>
                        </tr>
                        {expandedTrendId === k.id && (
                          <tr className="bg-surface/30">
                            <td
                              colSpan={6 + (currentApp.competitors?.length ?? 0)}
                              className="px-5 py-4 border-t border-line/30"
                            >
                              <AppKeywordTrendPanel
                                appKeywordId={k.id}
                                term={k.term}
                                onClose={() => setExpandedTrendId(null)}
                                competitors={currentApp.competitors ?? []}
                                appName={currentApp.name}
                                appIconUrl={currentApp.iconUrl}
                              />
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    ))}
                  </tbody>
                  </table>
                </div>
              )}
              <p className="mt-3 text-xs text-faint">
                Position is the app&apos;s rank in App Store search results for the keyword (estimated
                from Apple&apos;s relevance ordering). Ranks update daily; use Refresh to check now.
              </p>
            </>
          ) : tab === "history" ? (
            <HistoryTab
              keywords={keywords}
              homeCountry={currentApp.country}
              activeCountry={storefront}
            />
          ) : (
            <MetadataOptimizer key={`${currentApp.id}:${storefront}`} appId={currentApp.id} country={storefront} />
          )}
        </>
      )}
      {activeGlobalTerm && (
        <GlobalMatrixModal
          appId={currentApp.id}
          term={activeGlobalTerm}
          onClose={() => setActiveGlobalTerm(null)}
        />
      )}
    </div>
  );
}

function PositionCell({ position, delta }: { position: number | null; delta: number | null }) {
  if (position == null) {
    return <span className="text-sm text-faint">Not ranked</span>;
  }
  return (
    <span className="flex items-center gap-2">
      <span className="font-mono text-sm font-semibold tabular-nums text-white">#{position}</span>
      {delta != null && delta !== 0 ? (
        <span
          className={[
            "flex items-center gap-0.5 text-xs font-medium",
            delta > 0 ? "text-green-400" : "text-red-400",
          ].join(" ")}
        >
          {delta > 0 ? <ArrowUp size={12} /> : <ArrowDown size={12} />}
          {Math.abs(delta)}
        </span>
      ) : delta === 0 ? (
        <Minus size={12} className="text-faint" />
      ) : null}
    </span>
  );
}

function CompetitorPositionCell({
  position,
  mainPosition,
}: {
  position: number | null;
  mainPosition: number | null;
}) {
  if (position == null) {
    return <span className="text-sm text-faint">Not ranked</span>;
  }

  let comparisonElement = null;
  if (mainPosition != null) {
    if (position < mainPosition) {
      comparisonElement = (
        <span className="text-[9px] font-bold text-amber-500/80 uppercase px-1 py-0.25 rounded bg-amber-500/10 border border-amber-500/20 ml-2 whitespace-nowrap">
          Beating Us
        </span>
      );
    } else if (position > mainPosition) {
      comparisonElement = (
        <span className="text-[9px] font-bold text-emerald-400/80 uppercase px-1 py-0.25 rounded bg-emerald-500/10 border border-emerald-500/20 ml-2 whitespace-nowrap">
          Winning
        </span>
      );
    }
  }

  return (
    <div className="flex items-center">
      <span className="font-mono text-sm font-semibold tabular-nums text-white/95">#{position}</span>
      {comparisonElement}
    </div>
  );
}

function HistoryTab({
  keywords,
  homeCountry,
  activeCountry,
}: {
  keywords: AppKeywordDTO[];
  homeCountry: string;
  activeCountry: string;
}) {
  const withHistory = keywords.filter((k) => k.history.length > 0);
  if (withHistory.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-line bg-surface/40 px-6 py-14 text-center">
        <p className="text-sm font-medium text-white">No position history yet</p>
        <p className="mt-1 text-sm text-muted">
          History builds up as ranks are checked daily. Add keywords and hit Refresh to seed it.
        </p>
      </div>
    );
  }
  return (
    <div className="space-y-4">
      {activeCountry !== homeCountry && (
        <div className="rounded-xl border border-line bg-surface/60 px-4 py-2.5 text-xs text-muted">
          Daily position history snapshots are recorded for this app&apos;s home storefront (<span className="font-mono uppercase text-white">{homeCountry}</span>). Switch back to the Keywords tab to inspect live <span className="font-mono uppercase text-lime">{activeCountry}</span> ranks.
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        {withHistory.map((k) => (
          <div key={k.id} className="rounded-2xl border border-line bg-surface p-4 transition-all duration-200 hover:border-lime/30 hover:shadow-[0_4px_20px_rgba(198,244,50,0.02)]">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-sm font-medium text-white">{k.term}</p>
              <PositionCell position={k.position} delta={k.delta} />
            </div>
            <RankChart history={k.history} width={520} height={120} showAxis />
            <p className="mt-2 text-xs text-faint">
              {k.history.length} check{k.history.length === 1 ? "" : "s"} recorded
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

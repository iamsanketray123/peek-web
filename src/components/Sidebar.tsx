"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Search,
  Database,
  TrendingUp,
  Sparkles,
  LineChart,
  Star,
  Settings,
  Smartphone,
  FlaskConical,
  LogOut,
  LogIn,
  PanelLeftClose,
  PanelLeftOpen,
  type LucideIcon,
} from "lucide-react";
import StorefrontSelect from "@/components/StorefrontSelect";

interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  ready?: boolean;
}

interface NavSection {
  title: string;
  items: NavItem[];
}

const SECTIONS: NavSection[] = [
  {
    title: "Explore",
    items: [
      { label: "Database", href: "/soon", icon: Database },
      { label: "Trending", href: "/soon", icon: TrendingUp },
      { label: "Rising", href: "/soon", icon: Sparkles },
    ],
  },
  {
    title: "ASO",
    items: [
      { label: "Keyword Explorer", href: "/keywords", icon: Search, ready: true },
      { label: "App Tracking", href: "/apps", icon: Smartphone, ready: true },
      { label: "Experiments", href: "/experiments", icon: FlaskConical, ready: true },
    ],
  },
  {
    title: "Analytics",
    items: [
      { label: "Reviews", href: "/reviews", icon: Star, ready: true },
      { label: "Insights", href: "/soon", icon: LineChart },
    ],
  },
];

export default function Sidebar({ userEmail }: { userEmail: string | null }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      className={[
        "hidden shrink-0 flex-col border-r border-line bg-surface transition-[width] duration-200 md:flex",
        collapsed ? "w-16" : "w-60",
      ].join(" ")}
    >
      <div
        className={[
          "flex items-center py-5",
          collapsed ? "flex-col gap-3 px-2" : "justify-between px-5",
        ].join(" ")}
      >
        <Link href="/apps" className="flex items-center gap-2" title="peek">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-lime text-ink">
            <Search size={18} strokeWidth={2.5} />
          </div>
          {!collapsed && <span className="text-lg font-semibold tracking-tight">peek</span>}
        </Link>
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-faint transition-colors hover:bg-surface-2 hover:text-white cursor-pointer"
        >
          {collapsed ? <PanelLeftOpen size={15} /> : <PanelLeftClose size={15} />}
        </button>
      </div>

      <div className={collapsed ? "px-2 pb-4" : "px-3 pb-4"}>
        <StorefrontSelect collapsed={collapsed} />
      </div>

      <nav className={collapsed ? "flex-1 space-y-5 px-2 py-2" : "flex-1 space-y-6 px-3 py-2"}>
        {SECTIONS.map((section) => (
          <div key={section.title}>
            {!collapsed && (
              <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-widest text-faint">
                {section.title}
              </p>
            )}
            <ul className="space-y-0.5">
              {section.items.map((item) => {
                const active =
                  item.ready &&
                  (pathname === item.href || pathname.startsWith(item.href + "/"));
                const Icon = item.icon;
                return (
                  <li key={item.label}>
                    <Link
                      href={item.href}
                      title={collapsed ? item.label : undefined}
                      className={[
                        "group flex items-center rounded-lg py-2 text-sm transition-all duration-100 active:scale-[0.98] cursor-pointer",
                        collapsed ? "justify-center px-2" : "gap-3 px-3",
                        active
                          ? "bg-lime/10 font-medium text-lime"
                          : "text-muted hover:bg-surface-2 hover:text-white",
                      ].join(" ")}
                    >
                      <Icon size={17} className="shrink-0" />
                      {!collapsed && (
                        <>
                          <span className="flex-1">{item.label}</span>
                          {!item.ready && (
                            <span className="rounded bg-surface-3 px-1.5 py-0.5 text-[9px] uppercase tracking-wide text-faint">
                              soon
                            </span>
                          )}
                        </>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className={collapsed ? "space-y-1 border-t border-line p-2" : "space-y-1 border-t border-line p-3"}>
        <Link
          href="/soon"
          title={collapsed ? "Settings" : undefined}
          className={[
            "flex items-center rounded-lg py-2 text-sm text-muted hover:bg-surface-2 hover:text-white active:scale-[0.98] transition-all duration-100 cursor-pointer",
            collapsed ? "justify-center px-2" : "gap-3 px-3",
          ].join(" ")}
        >
          <Settings size={17} className="shrink-0" />
          {!collapsed && "Settings"}
        </Link>

        {userEmail ? (
          collapsed ? (
            <form action="/auth/signout" method="post" className="flex justify-center">
              <button
                type="submit"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-faint hover:bg-surface-2 hover:text-red-400 active:scale-90 transition-all duration-150 cursor-pointer"
                title={`Sign out (${userEmail})`}
                aria-label="Sign out"
              >
                <LogOut size={15} />
              </button>
            </form>
          ) : (
            <div className="flex items-center gap-2 rounded-lg px-3 py-2 bg-surface-2/30 border border-line/30">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface-3 text-xs font-medium uppercase border border-line">
                {userEmail[0]}
              </div>
              <span className="min-w-0 flex-1 truncate text-xs text-muted font-medium" title={userEmail}>
                {userEmail}
              </span>
              <form action="/auth/signout" method="post">
                <button
                  type="submit"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-faint hover:bg-surface-3 hover:text-red-400 active:scale-90 transition-all duration-150 cursor-pointer"
                  title="Sign out"
                  aria-label="Sign out"
                >
                  <LogOut size={14} />
                </button>
              </form>
            </div>
          )
        ) : (
          <Link
            href="/login"
            title={collapsed ? "Log in" : undefined}
            className={[
              "flex items-center rounded-lg py-2 text-sm text-muted hover:bg-surface-2 hover:text-white active:scale-[0.98] transition-all duration-100 cursor-pointer",
              collapsed ? "justify-center px-2" : "gap-3 px-3",
            ].join(" ")}
          >
            <LogIn size={17} className="shrink-0" />
            {!collapsed && "Log in"}
          </Link>
        )}
      </div>
    </aside>
  );
}

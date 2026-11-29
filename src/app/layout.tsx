import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { Geist, Geist_Mono } from "next/font/google";
import { Search } from "lucide-react";
import "./globals.css";
import Sidebar from "@/components/Sidebar";
import { TopLoader } from "@/components/TopLoader";
import { StorefrontProvider } from "@/components/StorefrontProvider";
import StorefrontSelect from "@/components/StorefrontSelect";
import { getUser } from "@/lib/supabase/server";
import { STOREFRONT_COOKIE, normalizeStorefront } from "@/lib/storefront";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Peek — ASO Keyword Research",
  description: "App Store Optimization keyword research: popularity, difficulty, and competitor analysis.",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const [user, cookieStore] = await Promise.all([getUser(), cookies()]);
  const initialStorefront = normalizeStorefront(cookieStore.get(STOREFRONT_COOKIE)?.value);

  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="h-full bg-ink font-sans text-white">
        <TopLoader />
        <StorefrontProvider initialStorefront={initialStorefront}>
          <div className="flex h-screen overflow-hidden">
            <Sidebar userEmail={user?.email ?? null} />
            <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
              <header className="flex items-center justify-between gap-2 border-b border-line bg-surface px-4 py-2.5 md:hidden">
                <Link href="/apps" className="flex items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-lime text-ink">
                    <Search size={15} strokeWidth={2.5} />
                  </div>
                  <span className="text-base font-semibold tracking-tight">peek</span>
                </Link>
                <StorefrontSelect compact />
              </header>
              <main className="min-w-0 flex-1 overflow-y-auto">{children}</main>
            </div>
          </div>
        </StorefrontProvider>
      </body>
    </html>
  );
}

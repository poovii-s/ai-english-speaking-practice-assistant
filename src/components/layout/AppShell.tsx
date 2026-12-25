"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Mic,
  Compass,
  FileText,
  SpellCheck2,
  BookA,
  MessageSquare,
  Gamepad2,
  BarChart3,
  UserCog,
  LogOut,
  Menu,
  X,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";

export interface ShellUser {
  id: string;
  name: string;
  email: string;
  proficiencyLevel: "beginner" | "intermediate" | "advanced";
}

interface HealthSummary {
  aiConfigured: boolean;
  dbConnected: boolean;
  dbDriver: string;
}

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/voice-practice", label: "Voice Practice", icon: Mic },
  { href: "/topics", label: "Daily Topics", icon: Compass },
  { href: "/speech-generator", label: "Speech Generator", icon: FileText },
  { href: "/grammar-checker", label: "Grammar Checker", icon: SpellCheck2 },
  { href: "/vocabulary", label: "Vocabulary Builder", icon: BookA },
  { href: "/conversation", label: "AI Conversation", icon: MessageSquare },
  { href: "/games", label: "Practice Games", icon: Gamepad2 },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/profile", label: "Profile & Settings", icon: UserCog },
];

export function AppShell({
  user,
  children,
}: {
  user: ShellUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [health, setHealth] = useState<HealthSummary | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/health")
      .then((r) => r.json())
      .then((data) => {
        if (!active || !data?.services) return;
        setHealth({
          aiConfigured: Boolean(data.services.ai?.configured),
          dbConnected: Boolean(data.services.database?.connected),
          dbDriver: String(data.services.database?.driver || "postgres"),
        });
      })
      .catch(() => {
        // Ignore transient health check failures
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  const currentNav = NAV_ITEMS.find((item) => pathname.startsWith(item.href));

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white">
      <div className="flex items-center justify-between border-b border-slate-200/80 px-5 py-4">
        <Link href="/dashboard" className="flex items-center gap-2.5 min-w-0" onClick={() => setMobileOpen(false)}>
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#4338CA] to-[#7C3AED] text-white shadow-xs">
            <Mic className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <span className="block text-sm font-bold leading-snug tracking-tight text-[#172554]">
              AI English Speaking Practice Assistant
            </span>
          </div>
        </Link>
        <button
          type="button"
          className="rounded-lg p-1.5 text-[#64748B] hover:bg-slate-100 lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Primary Navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                active
                  ? "bg-indigo-50 text-[#4338CA] font-semibold"
                  : "text-[#64748B] hover:bg-slate-50 hover:text-[#172554]"
              }`}
            >
              <Icon className={`h-4.5 w-4.5 shrink-0 ${active ? "text-[#4338CA]" : "text-slate-400"}`} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-slate-200/80 p-3">
        <div className="rounded-xl bg-slate-50 p-3 mb-2">
          <p className="truncate text-sm font-semibold text-[#172554]">{user.name}</p>
          <p className="truncate text-xs text-[#64748B]">{user.email}</p>
          <span className="mt-1.5 inline-block rounded-md bg-indigo-100/80 px-2 py-0.5 text-[11px] font-semibold capitalize text-[#4338CA]">
            {user.proficiencyLevel} level
          </span>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2 text-sm font-medium text-[#64748B] transition hover:bg-red-50 hover:text-[#DC2626]"
        >
          <LogOut className="h-4 w-4" />
          <span>{loggingOut ? "Signing out..." : "Sign Out"}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F8FAFC]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-200/90 lg:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[85vw] shadow-xl">{sidebarContent}</div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-slate-200 p-2 text-[#172554] hover:bg-slate-50 lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-base font-bold text-[#172554] sm:text-lg">
                {currentNav?.label || "Workspace"}
              </h1>
              <p className="hidden text-xs font-medium text-[#64748B] md:block">
                AI English Speaking Practice Assistant
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {health && (
              <div
                className={`hidden items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium sm:inline-flex ${
                  health.aiConfigured
                    ? "border-green-200 bg-green-50 text-[#16A34A]"
                    : "border-amber-200 bg-amber-50 text-amber-800"
                }`}
                title={
                  health.aiConfigured
                    ? "Gemini AI service is configured"
                    : "Set GEMINI_API_KEY in .env.local to enable live AI generation and evaluation"
                }
              >
                {health.aiConfigured ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Gemini AI Ready</span>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="h-3.5 w-3.5" />
                    <span>AI Key Required</span>
                  </>
                )}
              </div>
            )}
            <Link
              href="/voice-practice"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#4338CA] px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#3730A3] sm:text-sm"
            >
              <Mic className="h-4 w-4" />
              <span className="hidden sm:inline">Practice Now</span>
            </Link>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  );
}

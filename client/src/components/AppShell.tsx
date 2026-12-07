import { useState, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import {
  Home,
  Send,
  Search,
  Package,
  User,
  Menu,
  X,
  LogOut,
  Shield,
  Bell,
  Car,
} from "lucide-react";
import { useAuth } from "@/_core/useAuth";
import { trpc } from "@/_core/trpc";
import { cn } from "@/lib/utils";

const DESKTOP_NAV = [
  { href: "/", label: "Home", icon: Home },
  { href: "/send", label: "Send Parcel", icon: Send },
  { href: "/find", label: "Find Traveller", icon: Search },
  { href: "/traveller", label: "Become a Traveller", icon: Car },
  { href: "/deliveries", label: "My Deliveries", icon: Package },
  { href: "/profile", label: "Profile", icon: User },
];

const MOBILE_NAV = [
  { href: "/", label: "Home", icon: Home },
  { href: "/send", label: "Send", icon: Send },
  { href: "/find", label: "Find", icon: Search },
  { href: "/deliveries", label: "Deliveries", icon: Package },
  { href: "/profile", label: "Profile", icon: User },
];

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link to="/" className="flex items-center gap-2.5">
      <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-blue-500 shadow-lg shadow-sky-500/25">
        <Package className="h-5 w-5 text-white" strokeWidth={2.4} />
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "font-display text-[17px] font-extrabold tracking-tight",
            light ? "text-white" : "text-[#0a2540]",
          )}
        >
          GO PARCEL
        </span>
        <span
          className={cn(
            "mt-0.5 text-[9px] font-semibold uppercase tracking-[0.14em]",
            light ? "text-sky-200/80" : "text-slate-400",
          )}
        >
          Connecting People
        </span>
      </span>
    </Link>
  );
}

function isActive(path: string, href: string) {
  if (href === "/") return path === "/";
  return path === href || path.startsWith(href + "/");
}

export function AppShell({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const [path, navigate] = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const notifications = trpc.notifications.list.useQuery(undefined, {
    enabled: !!user,
    refetchInterval: 30_000,
  });
  const markRead = trpc.notifications.markRead.useMutation({
    onSuccess: () => notifications.refetch(),
  });
  const unread = (notifications.data ?? []).filter((n) => !n.read).length;

  async function onLogout() {
    await logout();
    navigate("/");
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#f7fafd]">
      {/* ── desktop header ─────────────────────────────────────────────── */}
      <header className="sticky top-0 z-50 hidden border-b border-slate-200/80 bg-white/90 backdrop-blur-md md:block">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-6">
          <Logo />
          <nav className="ml-2 flex flex-1 items-center gap-0.5">
            {DESKTOP_NAV.map((item) => {
              const active = isActive(path, item.href);
              return (
                <Link
                  key={item.href}
                  to={item.href}
                  className={cn(
                    "relative rounded-lg px-3 py-2 text-[13px] font-semibold transition",
                    active
                      ? "text-[#0a2540]"
                      : "text-slate-500 hover:bg-slate-50 hover:text-[#0a2540]",
                  )}
                >
                  {item.label}
                  {active && (
                    <span className="absolute inset-x-3 -bottom-[13px] h-[2.5px] rounded-full bg-gradient-to-r from-sky-400 to-blue-500" />
                  )}
                </Link>
              );
            })}
          </nav>

          {user ? (
            <div className="flex items-center gap-2">
              {user.role === "admin" && (
                <Link
                  to="/admin"
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-600 transition hover:border-sky-300 hover:text-[#0a2540]"
                >
                  <Shield className="h-3.5 w-3.5" /> Admin
                </Link>
              )}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setBellOpen((v) => !v);
                    if (!bellOpen && unread > 0) markRead.mutate();
                  }}
                  className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-sky-300 hover:text-[#0a2540]"
                  aria-label="Notifications"
                >
                  <Bell className="h-4 w-4" />
                  {unread > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                      {unread}
                    </span>
                  )}
                </button>
                {bellOpen && (
                  <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
                    <div className="border-b border-slate-100 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-slate-400">
                      Notifications
                    </div>
                    <div className="max-h-80 overflow-auto">
                      {(notifications.data ?? []).length === 0 && (
                        <p className="px-4 py-6 text-center text-xs text-slate-500">
                          Nothing yet. Activity on your parcels shows up here.
                        </p>
                      )}
                      {(notifications.data ?? []).map((n) => (
                        <Link
                          key={n.id}
                          to={n.link ?? "/deliveries"}
                          onClick={() => setBellOpen(false)}
                          className="block border-b border-slate-50 px-4 py-3 transition last:border-0 hover:bg-slate-50"
                        >
                          <p className="text-[13px] font-semibold text-slate-900">{n.title}</p>
                          {n.body && (
                            <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">{n.body}</p>
                          )}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              <Link
                to="/profile"
                className="flex items-center gap-2 rounded-lg border border-slate-200 py-1 pl-1 pr-3 transition hover:border-sky-300"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-md bg-gradient-to-br from-sky-400 to-blue-500 text-[11px] font-bold text-white">
                  {(user.name ?? user.email)[0]?.toUpperCase()}
                </span>
                <span className="max-w-[110px] truncate text-xs font-semibold text-slate-700">
                  {user.name ?? user.email.split("@")[0]}
                </span>
              </Link>
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                aria-label="Log out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="inline-flex h-9 items-center rounded-lg px-3.5 text-[13px] font-semibold text-slate-600 transition hover:text-[#0a2540]"
              >
                Log in
              </Link>
              <Link
                to="/signup"
                className="inline-flex h-9 items-center rounded-lg bg-[#0a2540] px-4 text-[13px] font-semibold text-white shadow-sm transition hover:bg-[#0b2a5b]"
              >
                Get started
              </Link>
            </div>
          )}
        </div>
      </header>

      {/* ── mobile header ──────────────────────────────────────────────── */}
      <header className="sticky top-0 z-50 flex h-14 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur md:hidden">
        <Logo />
        <div className="flex items-center gap-1">
          {user && (
            <Link
              to="/profile"
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-sky-400 to-blue-500 text-[11px] font-bold text-white"
            >
              {(user.name ?? user.email)[0]?.toUpperCase()}
            </Link>
          )}
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-600"
            aria-label="Menu"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </header>

      {menuOpen && (
        <div className="border-b border-slate-200 bg-white px-4 py-3 md:hidden">
          <div className="flex flex-col gap-1">
            {DESKTOP_NAV.map((item) => (
              <Link
                key={item.href}
                to={item.href}
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                <item.icon className="h-4 w-4 text-slate-400" />
                {item.label}
              </Link>
            ))}
            {user?.role === "admin" && (
              <Link
                to="/admin"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Shield className="h-4 w-4 text-slate-400" /> Admin panel
              </Link>
            )}
            {user ? (
              <button
                type="button"
                onClick={onLogout}
                className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-rose-600 hover:bg-rose-50"
              >
                <LogOut className="h-4 w-4" /> Log out
              </button>
            ) : (
              <div className="mt-1 flex gap-2">
                <Link
                  to="/login"
                  onClick={() => setMenuOpen(false)}
                  className="flex h-10 flex-1 items-center justify-center rounded-lg border border-slate-200 text-sm font-semibold text-slate-700"
                >
                  Log in
                </Link>
                <Link
                  to="/signup"
                  onClick={() => setMenuOpen(false)}
                  className="flex h-10 flex-1 items-center justify-center rounded-lg bg-[#0a2540] text-sm font-semibold text-white"
                >
                  Sign up
                </Link>
              </div>
            )}
          </div>
        </div>
      )}

      <main className="flex-1 pb-20 md:pb-0">{children}</main>

      {/* ── footer (desktop) ───────────────────────────────────────────── */}
      <footer className="hidden border-t border-slate-200 bg-white md:block">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-6 py-8 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <Logo />
          </div>
          <p className="text-xs text-slate-500">
            Connecting People. Delivering Parcels. · Built for villages, towns, cities and metros
            across India.
          </p>
          <div className="flex gap-4 text-xs font-semibold text-slate-500">
            <Link to="/send" className="hover:text-[#0a2540]">
              Send
            </Link>
            <Link to="/find" className="hover:text-[#0a2540]">
              Find
            </Link>
            <Link to="/traveller" className="hover:text-[#0a2540]">
              Travel
            </Link>
          </div>
        </div>
      </footer>

      {/* ── mobile bottom nav ──────────────────────────────────────────── */}
      <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        <div className="flex h-16 items-stretch">
          {MOBILE_NAV.map((item) => {
            const active = isActive(path, item.href);
            return (
              <Link
                key={item.href}
                to={item.href}
                className={cn(
                  "flex flex-1 flex-col items-center justify-center gap-1 text-[10px] font-semibold transition",
                  active ? "text-[#0a2540]" : "text-slate-400",
                )}
              >
                <span
                  className={cn(
                    "flex h-8 w-12 items-center justify-center rounded-lg transition",
                    active && "bg-sky-50",
                  )}
                >
                  <item.icon
                    className={cn("h-[18px] w-[18px]", active && "text-sky-500")}
                    strokeWidth={active ? 2.4 : 2}
                  />
                </span>
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

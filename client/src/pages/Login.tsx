import { useState, type FormEvent } from "react";
import { Link, Redirect } from "wouter";
import { Package, ArrowRight, ShieldCheck, KeyRound, MessageSquare } from "lucide-react";
import { useAuth } from "@/_core/useAuth";

export default function Login() {
  const { login, user } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await login(email, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setBusy(false);
    }
  }

  if (user) return <Redirect to="/deliveries" />;

  return (
    <div className="grid min-h-[calc(100vh-4rem)] lg:grid-cols-2">
      {/* left: form */}
      <div className="flex items-center justify-center px-5 py-12 sm:px-8">
        <div className="w-full max-w-sm">
          <Link to="/" className="mb-8 inline-flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-blue-500 shadow-lg shadow-sky-500/25">
              <Package className="h-5 w-5 text-white" strokeWidth={2.4} />
            </span>
            <span className="font-display text-[17px] font-extrabold tracking-tight text-[#0a2540]">
              GO PARCEL
            </span>
          </Link>

          <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#0a2540]">
            Welcome back
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Log in to track your parcels and journeys.
          </p>

          <form onSubmit={onSubmit} className="mt-7 space-y-4">
            <div>
              <label htmlFor="email" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                Email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="flex h-11 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
                placeholder="you@example.com"
              />
            </div>
            <div>
              <label htmlFor="password" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                Password
              </label>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="flex h-11 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
                placeholder="••••••••"
              />
            </div>

            {error && (
              <p className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#0a2540] text-sm font-bold text-white transition hover:bg-[#0b2a5b] disabled:opacity-60"
            >
              {busy ? "Logging in…" : "Log in"}
              {!busy && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-500">
            No account?{" "}
            <Link to="/signup" className="font-semibold text-sky-600 hover:text-sky-700">
              Create one free
            </Link>
          </p>
        </div>
      </div>

      {/* right: brand panel */}
      <div className="gp-hero relative hidden overflow-hidden lg:flex lg:flex-col lg:justify-center lg:px-14">
        <div className="pointer-events-none absolute inset-0 opacity-[0.06]">
          <svg width="100%" height="100%" aria-hidden="true">
            <defs>
              <pattern id="lgrid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M40 0H0v40" fill="none" stroke="white" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#lgrid)" />
          </svg>
        </div>
        <div className="relative max-w-md">
          <h2 className="font-display text-4xl font-extrabold leading-tight tracking-tight text-white">
            Every parcel has a person behind it.
          </h2>
          <p className="mt-4 text-[15px] leading-relaxed text-slate-300">
            Track the six statuses, verify the handover with an OTP, and talk to the traveller
            carrying it.
          </p>
          <div className="mt-9 space-y-4">
            {[
              { icon: KeyRound, text: "Server-generated pickup and delivery OTPs" },
              { icon: MessageSquare, text: "In-app chat once a traveller accepts" },
              { icon: ShieldCheck, text: "Role-based admin oversight and blocking" },
            ].map((f) => (
              <div key={f.text} className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-sky-200">
                  <f.icon className="h-4 w-4" />
                </span>
                <span className="text-sm text-slate-200">{f.text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

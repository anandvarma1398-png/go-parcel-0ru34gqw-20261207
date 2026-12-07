import { useState } from "react";
import { Link, useLocation } from "wouter";
import {
  ArrowRight,
  MapPin,
  Calendar,
  ShieldCheck,
  MessageSquare,
  KeyRound,
  Package,
  Truck,
  Users,
  CheckCircle2,
  Sparkles,
  FileText,
  Smartphone,
  Shirt,
  Cookie,
  Pill,
  BookOpen,
  Gift,
  Home as HomeIcon,
  Wrench,
  Star,
  Route,
} from "lucide-react";
import { trpc } from "@/_core/trpc";
import { useAuth } from "@/_core/useAuth";
import { LocationInput, type PickedLocation } from "@/components/LocationInput";
import { PARCEL_CATEGORIES } from "@shared/constants";

const CATEGORY_ICONS: Record<string, typeof FileText> = {
  FileText,
  Smartphone,
  Shirt,
  Cookie,
  Pill,
  BookOpen,
  Gift,
  Home: HomeIcon,
  Wrench,
  Package,
};

const HOW_IT_WORKS = [
  {
    icon: Package,
    title: "Post your parcel",
    body: "Pickup, destination, category, weight and your budget. Add a photo so the traveller knows what they are carrying.",
  },
  {
    icon: Route,
    title: "Match with a traveller",
    body: "Travellers already heading your way see your parcel. They accept, or you send it to a specific journey.",
  },
  {
    icon: KeyRound,
    title: "Hand over with an OTP",
    body: "A 6-digit pickup OTP proves the right parcel changed hands. A second OTP confirms delivery.",
  },
];

const TRUST = [
  {
    icon: ShieldCheck,
    title: "OTP-verified handover",
    body: "Two separate 6-digit codes — one for pickup, one for delivery — generated on the server and shown only to the sender.",
  },
  {
    icon: MessageSquare,
    title: "Contact after acceptance",
    body: "Phone, WhatsApp and in-app chat unlock only once a traveller accepts. No numbers floating around before that.",
  },
  {
    icon: Users,
    title: "Verified traveller badges",
    body: "Admins can mark trusted members. Blocked accounts cannot post parcels or journeys at all.",
  },
  {
    icon: Star,
    title: "Built for every PIN code",
    body: "Villages, towns, cities and metros — search by name, district or PIN code across all of India.",
  },
];

export default function Home() {
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const [from, setFrom] = useState<PickedLocation>({ name: "", pin: null });
  const [to, setTo] = useState<PickedLocation>({ name: "", pin: null });
  const [date, setDate] = useState("");
  const stats = trpc.home.stats.useQuery();

  function onSearch(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (from.name) params.set("from", from.name);
    if (to.name) params.set("to", to.name);
    if (date) params.set("date", date);
    navigate(`/find?${params.toString()}`);
  }

  return (
    <div>
      {/* ── HERO ──────────────────────────────────────────────────────── */}
      <section className="gp-hero relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 opacity-[0.07]">
          <svg width="100%" height="100%" aria-hidden="true">
            <defs>
              <pattern id="grid" width="44" height="44" patternUnits="userSpaceOnUse">
                <path d="M44 0H0v44" fill="none" stroke="white" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid)" />
          </svg>
        </div>

        <div className="relative mx-auto max-w-7xl px-5 pb-16 pt-14 sm:px-6 md:pb-24 md:pt-20">
          <div className="grid items-center gap-12 lg:grid-cols-[1.05fr_0.95fr]">
            <div className="gp-fade">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-sky-100 backdrop-blur">
                <Sparkles className="h-3.5 w-3.5" />
                India&apos;s people-powered parcel network
              </span>

              <h1 className="mt-6 font-display text-[2.6rem] font-extrabold leading-[1.06] tracking-tight text-white sm:text-5xl lg:text-[3.6rem]">
                Send anything,
                <br />
                <span className="bg-gradient-to-r from-sky-300 via-sky-200 to-blue-200 bg-clip-text text-transparent">
                  with someone already going.
                </span>
              </h1>

              <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-slate-300 sm:text-base">
                GO PARCEL connects senders with travellers heading the same way — from a village
                in Bihar to a metro in Maharashtra. Post a parcel, match a route, hand over with an
                OTP.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  to={user ? "/send" : "/signup"}
                  className="inline-flex h-12 items-center gap-2 rounded-xl bg-gradient-to-r from-sky-400 to-blue-500 px-6 text-sm font-bold text-[#04121f] shadow-lg shadow-sky-500/25 transition hover:brightness-110"
                >
                  Send a parcel <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to={user ? "/traveller" : "/signup"}
                  className="inline-flex h-12 items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-6 text-sm font-bold text-white backdrop-blur transition hover:bg-white/10"
                >
                  <Truck className="h-4 w-4" /> Earn as a traveller
                </Link>
              </div>

              <div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-3 text-[13px] text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" /> Free to post
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" /> OTP handover
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />{" "}
                  {stats.data?.locations ? `${stats.data.locations}+ locations` : "All-India coverage"}
                </span>
              </div>
            </div>

            {/* route search card */}
            <div className="gp-fade" style={{ animationDelay: "90ms" }}>
              <form
                onSubmit={onSearch}
                className="rounded-2xl border border-white/15 bg-white p-5 shadow-2xl shadow-black/25 sm:p-6"
              >
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="font-display text-base font-bold text-[#0a2540]">
                    Find a traveller on your route
                  </h2>
                  <span className="rounded-full bg-sky-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-sky-600">
                    Live
                  </span>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      From
                    </label>
                    <LocationInput value={from} onChange={setFrom} placeholder="Pickup city, town or PIN" />
                  </div>

                  <div className="relative flex items-center">
                    <div className="h-px flex-1 bg-slate-200" />
                    <span className="mx-2 flex h-6 w-6 items-center justify-center rounded-full border border-slate-200 bg-white">
                      <ArrowRight className="h-3 w-3 rotate-90 text-slate-400" />
                    </span>
                    <div className="h-px flex-1 bg-slate-200" />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      To
                    </label>
                    <LocationInput value={to} onChange={setTo} placeholder="Destination city, town or PIN" />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Travel date (optional)
                    </label>
                    <div className="relative">
                      <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        type="date"
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        className="flex h-11 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-900 shadow-sm outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
                      />
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#0a2540] text-sm font-bold text-white transition hover:bg-[#0b2a5b]"
                >
                  <MapPin className="h-4 w-4" /> Search travellers
                </button>
                <p className="mt-3 text-center text-[11px] text-slate-400">
                  Searching {stats.data?.journeys ?? 0} published journeys
                </p>
              </form>
            </div>
          </div>
        </div>

        {/* route-line motif */}
        <div className="relative h-1.5 w-full gp-route-line opacity-40" />
      </section>

      {/* ── LIVE STATS ────────────────────────────────────────────────── */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-px bg-slate-200 px-0 sm:grid-cols-4">
          {[
            { label: "Parcels posted", value: stats.data?.parcels ?? 0 },
            { label: "Journeys published", value: stats.data?.journeys ?? 0 },
            { label: "Parcels delivered", value: stats.data?.delivered ?? 0 },
            { label: "Members", value: stats.data?.members ?? 0 },
          ].map((s) => (
            <div key={s.label} className="bg-white px-5 py-7 text-center sm:px-6">
              <p className="font-display text-3xl font-extrabold tracking-tight text-[#0a2540]">
                {s.value.toLocaleString("en-IN")}
              </p>
              <p className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                {s.label}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* ── HOW IT WORKS ──────────────────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-6 md:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-sky-500">
            How it works
          </p>
          <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-[#0a2540] sm:text-4xl">
            Three steps from doorstep to doorstep
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-slate-500">
            No courier counter, no minimum weight, no waiting for a van to fill up.
          </p>
        </div>

        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {HOW_IT_WORKS.map((step, i) => (
            <div key={step.title} className="gp-card gp-lift relative p-6">
              <span className="absolute right-5 top-5 font-display text-4xl font-extrabold text-slate-100">
                0{i + 1}
              </span>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-blue-500 text-white shadow-md shadow-sky-500/20">
                <step.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-display text-lg font-bold text-[#0a2540]">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-500">{step.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── CATEGORIES ────────────────────────────────────────────────── */}
      <section className="border-y border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-5 py-16 sm:px-6 md:py-20">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-sky-500">
                What travels
              </p>
              <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#0a2540]">
                Everyday things, moved by real people
              </h2>
            </div>
            <Link
              to="/send"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-sky-600 hover:text-sky-700"
            >
              Post a parcel <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-9 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {PARCEL_CATEGORIES.map((c) => {
              const Icon = CATEGORY_ICONS[c.icon] ?? Package;
              return (
                <Link
                  key={c.id}
                  to="/send"
                  className="group flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3.5 transition hover:border-sky-300 hover:bg-sky-50/50"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-50 text-slate-500 transition group-hover:bg-white group-hover:text-sky-500">
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="text-[13px] font-semibold text-slate-700 group-hover:text-[#0a2540]">
                    {c.label}
                  </span>
                </Link>
              );
            })}
          </div>

          <p className="mt-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-800">
            <strong className="font-bold">Not allowed:</strong> cash, jewellery, firearms,
            narcotics, live animals, hazardous chemicals, human remains, counterfeit goods, or
            anything illegal under Indian law. Posting a prohibited item gets the account blocked.
          </p>
        </div>
      </section>

      {/* ── TRUST ─────────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-6 md:py-20">
        <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:items-center">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-sky-500">
              Why people trust it
            </p>
            <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-[#0a2540] sm:text-4xl">
              A handover you can actually verify
            </h2>
            <p className="mt-4 text-[15px] leading-relaxed text-slate-500">
              The whole point of GO PARCEL is that a stranger carries your parcel and you still
              know exactly when it changed hands. Two OTPs, one timeline, both sides watching.
            </p>
            <Link
              to={user ? "/deliveries" : "/signup"}
              className="mt-6 inline-flex h-11 items-center gap-2 rounded-xl bg-[#0a2540] px-5 text-sm font-bold text-white transition hover:bg-[#0b2a5b]"
            >
              {user ? "Open my deliveries" : "Create a free account"}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {TRUST.map((t) => (
              <div key={t.title} className="gp-card p-5">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-sky-50 text-sky-500">
                  <t.icon className="h-5 w-5" />
                </div>
                <h3 className="mt-3.5 font-display text-[15px] font-bold text-[#0a2540]">
                  {t.title}
                </h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-slate-500">{t.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ───────────────────────────────────────────────────────── */}
      <section className="px-5 pb-16 sm:px-6 md:pb-20">
        <div className="gp-hero mx-auto max-w-7xl overflow-hidden rounded-3xl px-6 py-12 text-center sm:px-10 md:py-16">
          <h2 className="mx-auto max-w-2xl font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            Going somewhere? Take a parcel with you.
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-[15px] leading-relaxed text-slate-300">
            Publish your journey once. Senders on your route find you, and you set your own
            charges.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link
              to={user ? "/traveller" : "/signup"}
              className="inline-flex h-12 items-center gap-2 rounded-xl bg-white px-6 text-sm font-bold text-[#0a2540] transition hover:bg-slate-100"
            >
              <Truck className="h-4 w-4" /> Publish a journey
            </Link>
            <Link
              to={user ? "/find" : "/login"}
              className="inline-flex h-12 items-center gap-2 rounded-xl border border-white/20 px-6 text-sm font-bold text-white transition hover:bg-white/10"
            >
              Browse travellers
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

import { useState } from "react";
import { Link } from "wouter";
import {
  Package,
  Send,
  Car,
  Inbox,
  ArrowRight,
  MapPin,
  Weight,
  IndianRupee,
  Calendar,
  CheckCircle2,
  XCircle,
  Loader2,
} from "lucide-react";
import { trpc } from "@/_core/trpc";
import { EmptyState, LoadingBlock } from "@/components/EmptyState";
import { StatusBadge, JourneyBadge, RequestBadge } from "@/components/StatusBadge";
import { cn } from "@/lib/utils";

const TABS = [
  { id: "sent", label: "Parcels I sent", icon: Send },
  { id: "carrying", label: "Parcels I carry", icon: Car },
  { id: "requests", label: "Requests", icon: Inbox },
  { id: "journeys", label: "My journeys", icon: Package },
] as const;

type TabId = (typeof TABS)[number]["id"];

export default function Deliveries() {
  const [tab, setTab] = useState<TabId>("sent");
  const sent = trpc.parcels.mine.useQuery();
  const carrying = trpc.parcels.asTraveller.useQuery();
  const requests = trpc.requests.mine.useQuery(undefined, {
    refetchInterval: () => (tab === "requests" ? 30_000 : false),
  });
  const journeys = trpc.journeys.mine.useQuery();
  const utils = trpc.useUtils();

  const accept = trpc.requests.accept.useMutation({
    onSuccess: () => {
      utils.requests.mine.invalidate();
      utils.parcels.asTraveller.invalidate();
      utils.journeys.mine.invalidate();
    },
  });
  const reject = trpc.requests.reject.useMutation({
    onSuccess: () => utils.requests.mine.invalidate(),
  });

  const pendingIncoming = (requests.data?.asTraveller ?? []).filter((r) => r.status === "pending");

  return (
    <div className="mx-auto max-w-6xl px-5 py-8 sm:px-6 md:py-12">
      <div className="mb-6">
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-sky-500">
          My deliveries
        </p>
        <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#0a2540] sm:text-4xl">
          Everything in motion
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Parcels you sent, parcels you are carrying, and the requests waiting on you.
        </p>
      </div>

      {/* tabs */}
      <div className="gp-scroll-x mb-6 flex gap-1.5 overflow-x-auto rounded-xl border border-slate-200 bg-white p-1.5">
        {TABS.map((t) => {
          const active = tab === t.id;
          const badge =
            t.id === "requests" && pendingIncoming.length > 0 ? pendingIncoming.length : null;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={cn(
                "flex shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-2 text-[13px] font-semibold transition",
                active
                  ? "bg-[#0a2540] text-white shadow-sm"
                  : "text-slate-500 hover:bg-slate-50 hover:text-[#0a2540]",
              )}
            >
              <t.icon className="h-3.5 w-3.5" />
              {t.label}
              {badge && (
                <span
                  className={cn(
                    "ml-0.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold",
                    active ? "bg-white/20 text-white" : "bg-rose-500 text-white",
                  )}
                >
                  {badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ── sent ─────────────────────────────────────────────────────── */}
      {tab === "sent" && (
        <>
          {sent.isLoading ? (
            <LoadingBlock />
          ) : (sent.data ?? []).length === 0 ? (
            <EmptyState
              icon={<Send className="h-6 w-6" />}
              title="You haven't sent a parcel yet"
              description="Post your first parcel and travellers already heading that way will see it. You set the route, the weight and your budget."
              actionLabel="Send a parcel"
              actionHref="/send"
            />
          ) : (
            <div className="space-y-3">
              {(sent.data ?? []).map((p) => (
                <Link
                  key={p.id}
                  to={`/parcel/${p.id}`}
                  className="gp-card gp-lift block p-4 sm:p-5"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[15px] font-bold text-[#0a2540]">
                          <MapPin className="h-4 w-4 text-sky-500" /> {p.pickupName}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 text-slate-300" />
                        <span className="inline-flex items-center gap-1.5 text-[15px] font-bold text-[#0a2540]">
                          <MapPin className="h-4 w-4 text-emerald-500" /> {p.dropName}
                        </span>
                        <StatusBadge status={p.status} />
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px] text-slate-500">
                        <span className="capitalize">{p.category.replace("_", " ")}</span>
                        <span className="inline-flex items-center gap-1">
                          <Weight className="h-3.5 w-3.5" /> {p.weightKg} kg
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <IndianRupee className="h-3.5 w-3.5" /> {p.budget}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" />
                          {new Date(p.createdAt).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                          })}
                        </span>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-sky-600">
                      Track <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </>
      )}

      {/* ── carrying ─────────────────────────────────────────────────── */}
      {tab === "carrying" && (
        <>
          {carrying.isLoading ? (
            <LoadingBlock />
          ) : (carrying.data ?? []).length === 0 ? (
            <EmptyState
              icon={<Car className="h-6 w-6" />}
              title="No parcels assigned to you"
              description="Publish a journey, then accept requests from senders on your route. Accepted parcels appear here with their pickup and delivery steps."
              actionLabel="Publish a journey"
              actionHref="/traveller"
            />
          ) : (
            <div className="space-y-3">
              {(carrying.data ?? []).map((p) => (
                <Link
                  key={p.id}
                  to={`/parcel/${p.id}`}
                  className="gp-card gp-lift block p-4 sm:p-5"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[15px] font-bold text-[#0a2540]">
                          <MapPin className="h-4 w-4 text-sky-500" /> {p.pickupName}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 text-slate-300" />
                        <span className="inline-flex items-center gap-1.5 text-[15px] font-bold text-[#0a2540]">
                          <MapPin className="h-4 w-4 text-emerald-500" /> {p.dropName}
                        </span>
                        <StatusBadge status={p.status} />
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px] text-slate-500">
                        <span className="capitalize">{p.category.replace("_", " ")}</span>
                        <span className="inline-flex items-center gap-1">
                          <Weight className="h-3.5 w-3.5" /> {p.weightKg} kg
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <IndianRupee className="h-3.5 w-3.5" /> {p.budget}
                        </span>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-sky-600">
                      Open <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </>
      )}

      {/* ── requests ─────────────────────────────────────────────────── */}
      {tab === "requests" && (
        <>
          {requests.isLoading ? (
            <LoadingBlock />
          ) : (requests.data?.asTraveller ?? []).length === 0 &&
            (requests.data?.asSender ?? []).length === 0 ? (
            <EmptyState
              icon={<Inbox className="h-6 w-6" />}
              title="No requests yet"
              description="When a sender asks you to carry their parcel — or a traveller offers on yours — it shows up here with Accept and Decline."
              actionLabel="Find a traveller"
              actionHref="/find"
            />
          ) : (
            <div className="space-y-6">
              {(requests.data?.asTraveller ?? []).length > 0 && (
                <div>
                  <h2 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-400">
                    Incoming — senders asking you
                  </h2>
                  <div className="space-y-3">
                    {(requests.data?.asTraveller ?? []).map((r) => (
                      <div key={r.id} className="gp-card p-4">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-[14px] font-bold text-[#0a2540]">
                                {r.parcel?.pickupName} → {r.parcel?.dropName}
                              </span>
                              <RequestBadge status={r.status} />
                            </div>
                            <p className="mt-1 text-[12.5px] text-slate-500">
                              From {r.sender?.fullName ?? "a sender"} ·{" "}
                              {r.parcel?.weightKg ?? "?"} kg · ₹{r.parcel?.budget ?? 0} · on your{" "}
                              {r.journey?.fromName} → {r.journey?.toName} trip
                            </p>
                            {r.parcel?.senderNote && (
                              <div className="mt-2 rounded-lg border border-sky-100 bg-sky-50/70 px-3 py-2">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-sky-600">
                                  Note from the sender
                                </p>
                                <p className="mt-0.5 whitespace-pre-line text-[12.5px] leading-relaxed text-slate-700">
                                  {r.parcel.senderNote}
                                </p>
                              </div>
                            )}
                          </div>
                          <div className="flex shrink-0 gap-2">
                            {r.status === "pending" && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => accept.mutate({ id: r.id })}
                                  disabled={accept.isPending}
                                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 text-[12.5px] font-bold text-white transition hover:bg-emerald-700 disabled:opacity-60"
                                >
                                  {accept.isPending ? (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  ) : (
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                  )}
                                  Accept
                                </button>
                                <button
                                  type="button"
                                  onClick={() => reject.mutate({ id: r.id })}
                                  disabled={reject.isPending}
                                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 text-[12.5px] font-semibold text-slate-600 transition hover:border-rose-300 hover:text-rose-600"
                                >
                                  <XCircle className="h-3.5 w-3.5" /> Decline
                                </button>
                              </>
                            )}
                            {r.parcel && (
                              <Link
                                to={`/parcel/${r.parcel.id}`}
                                className="inline-flex h-9 items-center rounded-lg border border-slate-200 px-3.5 text-[12.5px] font-semibold text-slate-600 transition hover:border-sky-300"
                              >
                                Open
                              </Link>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {(requests.data?.asSender ?? []).length > 0 && (
                <div>
                  <h2 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-400">
                    Outgoing — travellers you asked
                  </h2>
                  <div className="space-y-3">
                    {(requests.data?.asSender ?? []).map((r) => (
                      <div key={r.id} className="gp-card p-4">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-[14px] font-bold text-[#0a2540]">
                                {r.parcel?.pickupName} → {r.parcel?.dropName}
                              </span>
                              <RequestBadge status={r.status} />
                            </div>
                            <p className="mt-1 text-[12.5px] text-slate-500">
                              To {r.traveller?.fullName ?? "a traveller"} ·{" "}
                              {r.journey?.fromName} → {r.journey?.toName}
                            </p>
                          </div>
                          {r.parcel && (
                            <Link
                              to={`/parcel/${r.parcel.id}`}
                              className="inline-flex h-9 shrink-0 items-center rounded-lg border border-slate-200 px-3.5 text-[12.5px] font-semibold text-slate-600 transition hover:border-sky-300"
                            >
                              Open
                            </Link>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* ── journeys ─────────────────────────────────────────────────── */}
      {tab === "journeys" && (
        <>
          {journeys.isLoading ? (
            <LoadingBlock />
          ) : (journeys.data ?? []).length === 0 ? (
            <EmptyState
              icon={<Package className="h-6 w-6" />}
              title="No journeys published"
              description="Publish a trip you are already making and earn by carrying a parcel along the way."
              actionLabel="Publish a journey"
              actionHref="/traveller"
            />
          ) : (
            <div className="space-y-3">
              {(journeys.data ?? []).map((j) => (
                <Link
                  key={j.id}
                  to={`/journey/${j.id}`}
                  className="gp-card gp-lift block p-4 sm:p-5"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[15px] font-bold text-[#0a2540]">
                          <MapPin className="h-4 w-4 text-sky-500" /> {j.fromName}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 text-slate-300" />
                        <span className="inline-flex items-center gap-1.5 text-[15px] font-bold text-[#0a2540]">
                          <MapPin className="h-4 w-4 text-emerald-500" /> {j.toName}
                        </span>
                        <JourneyBadge status={j.status} />
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px] text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" />
                          {new Date(j.journeyDate + "T00:00:00").toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Weight className="h-3.5 w-3.5" /> {j.capacityKg} kg
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <IndianRupee className="h-3.5 w-3.5" /> {j.charges > 0 ? j.charges : "Free"}
                        </span>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-sky-600">
                      Requests <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

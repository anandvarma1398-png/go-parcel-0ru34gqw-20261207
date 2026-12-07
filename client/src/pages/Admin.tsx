import { useState } from "react";
import {
  Shield,
  Users,
  Package,
  Car,
  Flag,
  CheckCircle2,
  Ban,
  BadgeCheck,
  ArrowRight,
  MapPin,
  XCircle,
  RotateCcw,
} from "lucide-react";
import { trpc } from "@/_core/trpc";
import { LoadingBlock, EmptyState } from "@/components/EmptyState";
import { StatusBadge, JourneyBadge } from "@/components/StatusBadge";
import { cn } from "@/lib/utils";

const TABS = [
  { id: "overview", label: "Overview", icon: Shield },
  { id: "users", label: "Users", icon: Users },
  { id: "parcels", label: "Parcels", icon: Package },
  { id: "journeys", label: "Journeys", icon: Car },
  { id: "reports", label: "Reports", icon: Flag },
] as const;

type TabId = (typeof TABS)[number]["id"];

export default function Admin() {
  const [tab, setTab] = useState<TabId>("overview");
  const utils = trpc.useUtils();
  const stats = trpc.admin.stats.useQuery();
  const users = trpc.admin.users.useQuery(undefined, { enabled: tab === "users" });
  const parcels = trpc.admin.parcels.useQuery(undefined, { enabled: tab === "parcels" });
  const journeys = trpc.admin.journeys.useQuery(undefined, { enabled: tab === "journeys" });
  const reports = trpc.admin.reports.useQuery(undefined, { enabled: tab === "reports" });

  const setFlags = trpc.admin.setUserFlags.useMutation({
    onSuccess: () => {
      utils.admin.users.invalidate();
      utils.admin.stats.invalidate();
    },
  });
  const setReport = trpc.admin.setReportStatus.useMutation({
    onSuccess: () => {
      utils.admin.reports.invalidate();
      utils.admin.stats.invalidate();
    },
  });

  return (
    <div className="mx-auto max-w-7xl px-5 py-8 sm:px-6 md:py-10">
      <div className="mb-6 flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0a2540] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
          <Shield className="h-3 w-3" /> Admin
        </span>
      </div>
      <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#0a2540] sm:text-4xl">
        Admin panel
      </h1>
      <p className="mt-2 text-sm text-slate-500">
        Platform stats, member management, and abuse reports.
      </p>

      <div className="gp-scroll-x mt-6 mb-6 flex gap-1.5 overflow-x-auto rounded-xl border border-slate-200 bg-white p-1.5">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={cn(
              "flex shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-2 text-[13px] font-semibold transition",
              tab === t.id
                ? "bg-[#0a2540] text-white shadow-sm"
                : "text-slate-500 hover:bg-slate-50 hover:text-[#0a2540]",
            )}
          >
            <t.icon className="h-3.5 w-3.5" />
            {t.label}
          </button>
        ))}
      </div>

      {/* ── overview ─────────────────────────────────────────────────── */}
      {tab === "overview" && (
        <>
          {stats.isLoading ? (
            <LoadingBlock />
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: "Members", value: stats.data?.users ?? 0, icon: Users, tone: "text-sky-500" },
                { label: "Verified", value: stats.data?.verifiedUsers ?? 0, icon: BadgeCheck, tone: "text-emerald-500" },
                { label: "Blocked", value: stats.data?.blockedUsers ?? 0, icon: Ban, tone: "text-rose-500" },
                { label: "Open reports", value: stats.data?.openReports ?? 0, icon: Flag, tone: "text-amber-500" },
                { label: "Parcels", value: stats.data?.parcels ?? 0, icon: Package, tone: "text-sky-500" },
                { label: "Delivered", value: stats.data?.delivered ?? 0, icon: CheckCircle2, tone: "text-emerald-500" },
                { label: "Journeys", value: stats.data?.journeys ?? 0, icon: Car, tone: "text-sky-500" },
                { label: "Active journeys", value: stats.data?.activeJourneys ?? 0, icon: Car, tone: "text-emerald-500" },
              ].map((s) => (
                <div key={s.label} className="gp-card p-4">
                  <s.icon className={cn("h-4 w-4", s.tone)} />
                  <p className="mt-2 font-display text-2xl font-extrabold text-[#0a2540]">
                    {s.value.toLocaleString("en-IN")}
                  </p>
                  <p className="text-[10.5px] font-semibold uppercase tracking-wide text-slate-400">
                    {s.label}
                  </p>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* ── users ────────────────────────────────────────────────────── */}
      {tab === "users" && (
        <>
          {users.isLoading ? (
            <LoadingBlock />
          ) : (users.data ?? []).length === 0 ? (
            <EmptyState
              icon={<Users className="h-6 w-6" />}
              title="No members yet"
              description="Accounts appear here as people sign up."
            />
          ) : (
            <div className="gp-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-left text-[13px]">
                  <thead className="border-b border-slate-100 bg-slate-50/70 text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                    <tr>
                      <th className="px-4 py-2.5">Member</th>
                      <th className="px-4 py-2.5">Contact</th>
                      <th className="px-4 py-2.5">Role</th>
                      <th className="px-4 py-2.5">Status</th>
                      <th className="px-4 py-2.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(users.data ?? []).map((u) => (
                      <tr key={u.userId} className="border-b border-slate-50 last:border-0">
                        <td className="px-4 py-3">
                          <p className="font-semibold text-[#0a2540]">{u.fullName}</p>
                          <p className="text-[11.5px] text-slate-400">
                            {u.city ?? "—"} · joined{" "}
                            {new Date(u.createdAt).toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "short",
                              year: "2-digit",
                            })}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="text-slate-600">{u.email}</p>
                          <p className="text-[11.5px] text-slate-400">{u.phone ?? "no phone"}</p>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={cn(
                              "rounded-full px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-wide",
                              u.role === "admin"
                                ? "bg-sky-50 text-sky-700"
                                : "bg-slate-100 text-slate-500",
                            )}
                          >
                            {u.role}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1">
                            {u.verified && (
                              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10.5px] font-bold text-emerald-700">
                                verified
                              </span>
                            )}
                            {u.blocked && (
                              <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10.5px] font-bold text-rose-700">
                                blocked
                              </span>
                            )}
                            {!u.verified && !u.blocked && (
                              <span className="text-[11.5px] text-slate-400">active</span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                setFlags.mutate({ userId: u.userId, verified: !u.verified })
                              }
                              className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-200 px-2 text-[11px] font-semibold text-slate-600 transition hover:border-emerald-300 hover:text-emerald-700"
                            >
                              <BadgeCheck className="h-3 w-3" />
                              {u.verified ? "Unverify" : "Verify"}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setFlags.mutate({ userId: u.userId, blocked: !u.blocked })
                              }
                              className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-200 px-2 text-[11px] font-semibold text-slate-600 transition hover:border-rose-300 hover:text-rose-700"
                            >
                              <Ban className="h-3 w-3" />
                              {u.blocked ? "Unblock" : "Block"}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setFlags.mutate({
                                  userId: u.userId,
                                  role: u.role === "admin" ? "user" : "admin",
                                })
                              }
                              className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-200 px-2 text-[11px] font-semibold text-slate-600 transition hover:border-sky-300 hover:text-sky-700"
                            >
                              <Shield className="h-3 w-3" />
                              {u.role === "admin" ? "Demote" : "Make admin"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* ── parcels ──────────────────────────────────────────────────── */}
      {tab === "parcels" && (
        <>
          {parcels.isLoading ? (
            <LoadingBlock />
          ) : (parcels.data ?? []).length === 0 ? (
            <EmptyState
              icon={<Package className="h-6 w-6" />}
              title="No parcels posted"
              description="Parcels appear here as senders post them."
            />
          ) : (
            <div className="space-y-2.5">
              {(parcels.data ?? []).map((p) => (
                <div key={p.id} className="gp-card flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-1.5 text-[13.5px] font-bold text-[#0a2540]">
                      <MapPin className="h-3.5 w-3.5 text-sky-500" /> {p.pickupName}
                      <ArrowRight className="h-3 w-3 text-slate-300" />
                      <MapPin className="h-3.5 w-3.5 text-emerald-500" /> {p.dropName}
                    </p>
                    <p className="mt-0.5 text-[11.5px] text-slate-500">
                      {p.senderName ?? "—"} · {p.category.replace("_", " ")} · ₹{p.budget} ·{" "}
                      {new Date(p.createdAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                      })}
                    </p>
                    {p.description && (
                      <p className="mt-1.5 line-clamp-2 text-[11.5px] leading-relaxed text-slate-500">
                        {p.description}
                      </p>
                    )}
                    {p.senderNote && (
                      <div className="mt-2 rounded-lg border border-sky-100 bg-sky-50/70 px-2.5 py-1.5">
                        <p className="text-[9.5px] font-bold uppercase tracking-wider text-sky-600">
                          Sender's note
                        </p>
                        <p className="mt-0.5 whitespace-pre-line text-[11.5px] leading-relaxed text-slate-700">
                          {p.senderNote}
                        </p>
                      </div>
                    )}
                  </div>
                  <StatusBadge status={p.status} />
                </div>
              ))}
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
              icon={<Car className="h-6 w-6" />}
              title="No journeys published"
              description="Traveller journeys appear here once published."
            />
          ) : (
            <div className="space-y-2.5">
              {(journeys.data ?? []).map((j) => (
                <div key={j.id} className="gp-card flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-1.5 text-[13.5px] font-bold text-[#0a2540]">
                      <MapPin className="h-3.5 w-3.5 text-sky-500" /> {j.fromName}
                      <ArrowRight className="h-3 w-3 text-slate-300" />
                      <MapPin className="h-3.5 w-3.5 text-emerald-500" /> {j.toName}
                    </p>
                    <p className="mt-0.5 text-[11.5px] text-slate-500">
                      {j.travellerName ?? "—"} · {j.journeyDate} · ₹{j.charges}
                    </p>
                  </div>
                  <JourneyBadge status={j.status} />
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* ── reports ──────────────────────────────────────────────────── */}
      {tab === "reports" && (
        <>
          {reports.isLoading ? (
            <LoadingBlock />
          ) : (reports.data ?? []).length === 0 ? (
            <EmptyState
              icon={<Flag className="h-6 w-6" />}
              title="No reports"
              description="Abuse reports raised by members appear here for review."
            />
          ) : (
            <div className="space-y-2.5">
              {(reports.data ?? []).map((r) => (
                <div key={r.id} className="gp-card p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[13.5px] font-bold text-[#0a2540]">{r.reason}</span>
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-wide",
                            r.status === "open"
                              ? "bg-amber-50 text-amber-700"
                              : r.status === "resolved"
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-slate-100 text-slate-500",
                          )}
                        >
                          {r.status}
                        </span>
                      </div>
                      {r.details && (
                        <p className="mt-1 text-[12.5px] leading-relaxed text-slate-600">
                          {r.details}
                        </p>
                      )}
                      <p className="mt-1 text-[11px] text-slate-400">
                        {new Date(r.createdAt).toLocaleString("en-IN", {
                          day: "numeric",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-1.5">
                      {r.status !== "resolved" && (
                        <button
                          type="button"
                          onClick={() => setReport.mutate({ id: r.id, status: "resolved" })}
                          className="inline-flex h-8 items-center gap-1 rounded-md bg-emerald-600 px-2.5 text-[11.5px] font-bold text-white transition hover:bg-emerald-700"
                        >
                          <CheckCircle2 className="h-3 w-3" /> Resolve
                        </button>
                      )}
                      {r.status !== "dismissed" && (
                        <button
                          type="button"
                          onClick={() => setReport.mutate({ id: r.id, status: "dismissed" })}
                          className="inline-flex h-8 items-center gap-1 rounded-md border border-slate-200 px-2.5 text-[11.5px] font-semibold text-slate-600 transition hover:border-slate-300"
                        >
                          <XCircle className="h-3 w-3" /> Dismiss
                        </button>
                      )}
                      {r.status !== "open" && (
                        <button
                          type="button"
                          onClick={() => setReport.mutate({ id: r.id, status: "open" })}
                          className="inline-flex h-8 items-center gap-1 rounded-md border border-slate-200 px-2.5 text-[11.5px] font-semibold text-slate-600 transition hover:border-amber-300"
                        >
                          <RotateCcw className="h-3 w-3" /> Reopen
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

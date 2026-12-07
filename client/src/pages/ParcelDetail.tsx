import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "wouter";
import {
  ArrowLeft,
  MapPin,
  ArrowRight,
  Weight,
  IndianRupee,
  Calendar,
  Package,
  KeyRound,
  MessageSquare,
  Phone,
  ShieldAlert,
  CheckCircle2,
  Truck,
  Loader2,
  Send,
  Copy,
  Check,
  XCircle,
  BadgeCheck,
  Flag,
} from "lucide-react";
import { trpc } from "@/_core/trpc";
import { LoadingBlock, ErrorBlock } from "@/components/EmptyState";
import { StatusBadge, RequestBadge } from "@/components/StatusBadge";
import { REPORT_REASONS, PARCEL_CATEGORIES } from "@shared/constants";
import { cn } from "@/lib/utils";

const TIMELINE = [
  { key: "pending", label: "Posted", icon: Package },
  { key: "accepted", label: "Traveller assigned", icon: BadgeCheck },
  { key: "picked_up", label: "Picked up", icon: KeyRound },
  { key: "in_transit", label: "In transit", icon: Truck },
  { key: "delivered", label: "Delivered", icon: CheckCircle2 },
] as const;

function CopyButton({ value }: { value: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setDone(true);
          setTimeout(() => setDone(false), 1600);
        } catch {
          /* clipboard blocked — the digits are on screen anyway */
        }
      }}
      className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-200 px-2 text-[11px] font-semibold text-slate-500 transition hover:border-sky-300 hover:text-sky-600"
    >
      {done ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
      {done ? "Copied" : "Copy"}
    </button>
  );
}

export default function ParcelDetail() {
  const { id } = useParams<{ id: string }>();
  const utils = trpc.useUtils();
  const detail = trpc.parcels.get.useQuery({ id: id! }, { enabled: !!id });
  // Chat only exists between the two parties, so it is not fetched until a
  // traveller is assigned — a traveller reviewing a pending request would
  // otherwise get a 403 from messages.list on a page that is meant to load.
  const messages = trpc.messages.list.useQuery(
    { parcelId: id! },
    { enabled: !!id && !!detail.data?.parcel.travellerId },
  );
  const [draft, setDraft] = useState("");
  const [otp, setOtp] = useState("");
  const [actionError, setActionError] = useState<string | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState<string>(REPORT_REASONS[0]);
  const [reportDetails, setReportDetails] = useState("");
  const [reportDone, setReportDone] = useState(false);
  const chatEnd = useRef<HTMLDivElement>(null);

  const send = trpc.messages.send.useMutation({
    onSuccess: () => {
      setDraft("");
      utils.messages.list.invalidate({ parcelId: id! });
    },
  });
  const advance = trpc.parcels.advance.useMutation({
    onSuccess: () => {
      setOtp("");
      setActionError(null);
      utils.parcels.get.invalidate({ id: id! });
      utils.parcels.mine.invalidate();
      utils.parcels.asTraveller.invalidate();
    },
    onError: (e) => setActionError(e.message),
  });
  const cancel = trpc.parcels.cancel.useMutation({
    onSuccess: () => {
      utils.parcels.get.invalidate({ id: id! });
      utils.parcels.mine.invalidate();
    },
    onError: (e) => setActionError(e.message),
  });
  const report = trpc.reports.create.useMutation({
    onSuccess: () => {
      setReportDone(true);
      setReportOpen(false);
    },
    onError: (e) => setActionError(e.message),
  });

  useEffect(() => {
    chatEnd.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.data?.length]);

  if (detail.isLoading) return <div className="mx-auto max-w-5xl px-5 py-10"><LoadingBlock /></div>;
  if (detail.error)
    return (
      <div className="mx-auto max-w-5xl px-5 py-10">
        <ErrorBlock message={detail.error.message} />
        <Link to="/deliveries" className="mt-4 inline-flex text-sm font-semibold text-sky-600">
          ← Back to my deliveries
        </Link>
      </div>
    );

  const d = detail.data!;
  const p = d.parcel;
  const currentIdx = TIMELINE.findIndex((t) => t.key === p.status);
  const cancelled = p.status === "cancelled";
  const counterpart = d.isSender ? d.travellerProfile : d.senderProfile;
  const counterpartId = d.isSender ? p.travellerId : p.senderId;
  // A traveller who has a pending request but is not yet assigned: they may
  // read the parcel (and the sender's note) to decide, nothing more.
  const reviewing = !d.isSender && !d.isTraveller && d.hasRequest;

  const nextStep =
    d.isTraveller && p.status === "accepted"
      ? { next: "picked_up" as const, label: "Confirm pickup", needsOtp: true }
      : d.isTraveller && p.status === "picked_up"
        ? { next: "in_transit" as const, label: "Mark in transit", needsOtp: false }
        : d.isTraveller && p.status === "in_transit"
          ? { next: "delivered" as const, label: "Confirm delivery", needsOtp: true }
          : null;

  return (
    <div className="mx-auto max-w-5xl px-5 py-8 sm:px-6 md:py-10">
      <Link
        to="/deliveries"
        className="mb-5 inline-flex items-center gap-1.5 text-[13px] font-semibold text-slate-500 transition hover:text-[#0a2540]"
      >
        <ArrowLeft className="h-4 w-4" /> My deliveries
      </Link>

      {reviewing && (
        <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
          <p className="text-[13px] font-semibold text-amber-900">
            You have a pending request on this parcel.
          </p>
          <p className="mt-0.5 text-[12.5px] leading-relaxed text-amber-800">
            Read the sender's note below, then accept or decline it from your journey page or
            the Incoming list in My Deliveries. Contact details unlock once you accept.
          </p>
        </div>
      )}

      {/* header */}
      <div className="gp-card p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={p.status} />
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold capitalize text-slate-600">
                {PARCEL_CATEGORIES.find((c) => c.id === p.category)?.label ?? p.category}
              </span>
              <span className="text-[11px] font-semibold text-slate-400">
                #{p.id.slice(0, 8).toUpperCase()}
              </span>
            </div>
            <h1 className="mt-3 flex flex-wrap items-center gap-2 font-display text-xl font-extrabold tracking-tight text-[#0a2540] sm:text-2xl">
              <MapPin className="h-5 w-5 text-sky-500" />
              {p.pickupName}
              <ArrowRight className="h-4 w-4 text-slate-300" />
              <MapPin className="h-5 w-5 text-emerald-500" />
              {p.dropName}
            </h1>
            <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12.5px] text-slate-500">
              <span className="inline-flex items-center gap-1">
                <Weight className="h-3.5 w-3.5" /> {p.weightKg} kg
              </span>
              <span className="inline-flex items-center gap-1">
                <IndianRupee className="h-3.5 w-3.5" /> {p.budget}
              </span>
              {p.dimensions && <span>{p.dimensions}</span>}
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                {p.pickupDate ? `Pickup ${p.pickupDate}` : "Pickup flexible"}
                {p.deliveryDate ? ` · by ${p.deliveryDate}` : ""}
              </span>
            </div>
          </div>

          <div className="flex shrink-0 gap-2">
            {d.isSender && (p.status === "pending" || p.status === "accepted") && (
              <button
                type="button"
                onClick={() => cancel.mutate({ id: p.id })}
                disabled={cancel.isPending}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 text-[12.5px] font-semibold text-slate-600 transition hover:border-rose-300 hover:text-rose-600"
              >
                <XCircle className="h-3.5 w-3.5" /> Cancel parcel
              </button>
            )}
            {counterpartId && (
              <button
                type="button"
                onClick={() => setReportOpen((v) => !v)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 text-[12.5px] font-semibold text-slate-600 transition hover:border-amber-300 hover:text-amber-700"
              >
                <Flag className="h-3.5 w-3.5" /> Report
              </button>
            )}
          </div>
        </div>

        {p.description && (
          <p className="mt-4 rounded-lg bg-slate-50 px-3.5 py-3 text-[13px] leading-relaxed text-slate-600">
            {p.description}
          </p>
        )}

        {p.senderNote && (
          <div className="mt-3 rounded-lg border border-sky-200 bg-sky-50/70 px-3.5 py-3">
            <p className="text-[10.5px] font-bold uppercase tracking-wider text-sky-600">
              Note from the sender
            </p>
            <p className="mt-1 whitespace-pre-line text-[13px] leading-relaxed text-slate-700">
              {p.senderNote}
            </p>
          </div>
        )}

        {p.photoUrls.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {p.photoUrls.map((u) => (
              <a
                key={u}
                href={u}
                target="_blank"
                rel="noreferrer"
                className="h-20 w-20 overflow-hidden rounded-lg border border-slate-200"
              >
                <img src={u} alt="Parcel" className="h-full w-full object-cover" />
              </a>
            ))}
          </div>
        )}
      </div>

      {reportDone && (
        <p className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-700">
          Report submitted. An admin will review it.
        </p>
      )}

      {reportOpen && counterpartId && (
        <div className="gp-card mt-4 p-5">
          <h3 className="font-display text-base font-bold text-[#0a2540]">
            Report {counterpart?.fullName ?? "this member"}
          </h3>
          <div className="mt-3 space-y-3">
            <select
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none focus:border-sky-400"
            >
              {REPORT_REASONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
            <textarea
              value={reportDetails}
              onChange={(e) => setReportDetails(e.target.value)}
              rows={3}
              maxLength={1000}
              placeholder="What happened?"
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-sky-400"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() =>
                  report.mutate({
                    targetUserId: counterpartId,
                    parcelId: p.id,
                    reason: reportReason,
                    details: reportDetails.trim() || null,
                  })
                }
                disabled={report.isPending}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-amber-600 px-4 text-[12.5px] font-bold text-white transition hover:bg-amber-700 disabled:opacity-60"
              >
                {report.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ShieldAlert className="h-3.5 w-3.5" />}
                Submit report
              </button>
              <button
                type="button"
                onClick={() => setReportOpen(false)}
                className="inline-flex h-9 items-center rounded-lg px-3 text-[12.5px] font-semibold text-slate-500"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="space-y-5">
          {/* timeline */}
          <div className="gp-card p-5">
            <h2 className="font-display text-base font-bold text-[#0a2540]">Delivery tracking</h2>
            {cancelled ? (
              <div className="mt-4 flex items-center gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700">
                <XCircle className="h-4 w-4" /> This parcel was cancelled.
              </div>
            ) : (
              <ol className="mt-4 space-y-0">
                {TIMELINE.map((t, i) => {
                  const done = i <= currentIdx;
                  const active = i === currentIdx;
                  return (
                    <li key={t.key} className="relative flex gap-3 pb-5 last:pb-0">
                      {i < TIMELINE.length - 1 && (
                        <span
                          className={cn(
                            "absolute left-[15px] top-8 h-[calc(100%-1.5rem)] w-0.5",
                            i < currentIdx ? "bg-emerald-400" : "bg-slate-200",
                          )}
                        />
                      )}
                      <span
                        className={cn(
                          "relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ring-4 ring-white",
                          done
                            ? "bg-emerald-500 text-white"
                            : "bg-slate-100 text-slate-400",
                          active && "ring-emerald-50",
                        )}
                      >
                        <t.icon className="h-4 w-4" />
                      </span>
                      <div className="pt-1">
                        <p
                          className={cn(
                            "text-[13.5px] font-bold",
                            done ? "text-[#0a2540]" : "text-slate-400",
                          )}
                        >
                          {t.label}
                        </p>
                        {active && (
                          <p className="mt-0.5 text-[11.5px] font-semibold uppercase tracking-wide text-emerald-600">
                            Current status
                          </p>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}

            {d.events.length > 0 && (
              <div className="mt-4 border-t border-slate-100 pt-3">
                <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Activity
                </p>
                <ul className="space-y-1.5">
                  {d.events.map((e) => (
                    <li key={e.id} className="flex items-baseline justify-between gap-3 text-[12px]">
                      <span className="text-slate-600">{e.note ?? e.status}</span>
                      <span className="shrink-0 text-slate-400">
                        {new Date(e.createdAt).toLocaleString("en-IN", {
                          day: "numeric",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* OTP handover */}
          {d.otps && !cancelled && (
            <div className="gp-card border-sky-200 p-5">
              <h2 className="flex items-center gap-1.5 font-display text-base font-bold text-[#0a2540]">
                <KeyRound className="h-4 w-4 text-sky-500" /> Handover codes
              </h2>
              <p className="mt-1 text-[12.5px] leading-relaxed text-slate-500">
                Share the pickup code with the traveller when they collect the parcel, and the
                delivery code only when it reaches the recipient. Never post them publicly.
              </p>
              <div className="mt-3.5 grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Pickup OTP
                  </p>
                  <div className="mt-1.5 flex items-center justify-between gap-2">
                    <span className="font-display text-2xl font-extrabold tracking-[0.18em] text-[#0a2540]">
                      {d.otps.pickup}
                    </span>
                    <CopyButton value={d.otps.pickup} />
                  </div>
                  {p.pickedUpAt && (
                    <p className="mt-1 text-[11px] font-semibold text-emerald-600">Used</p>
                  )}
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Delivery OTP
                  </p>
                  <div className="mt-1.5 flex items-center justify-between gap-2">
                    <span className="font-display text-2xl font-extrabold tracking-[0.18em] text-[#0a2540]">
                      {d.otps.delivery}
                    </span>
                    <CopyButton value={d.otps.delivery} />
                  </div>
                  {p.deliveredAt && (
                    <p className="mt-1 text-[11px] font-semibold text-emerald-600">Used</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* traveller actions */}
          {nextStep && (
            <div className="gp-card border-emerald-200 p-5">
              <h2 className="font-display text-base font-bold text-[#0a2540]">
                Your next step as traveller
              </h2>
              <p className="mt-1 text-[12.5px] text-slate-500">
                {nextStep.needsOtp
                  ? "Ask the sender for the 6-digit code and enter it here."
                  : "Confirm you are on the way with the parcel."}
              </p>
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                {nextStep.needsOtp && (
                  <input
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    inputMode="numeric"
                    placeholder="6-digit OTP"
                    className="h-11 flex-1 rounded-lg border border-slate-200 bg-white px-3.5 text-center font-display text-lg font-bold tracking-[0.3em] text-[#0a2540] outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
                  />
                )}
                <button
                  type="button"
                  onClick={() => advance.mutate({ id: p.id, next: nextStep.next, otp })}
                  disabled={advance.isPending || (nextStep.needsOtp && otp.length !== 6)}
                  className="inline-flex h-11 items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-5 text-sm font-bold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                >
                  {advance.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" />
                  )}
                  {nextStep.label}
                </button>
              </div>
              {actionError && (
                <p className="mt-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[12.5px] text-rose-700">
                  {actionError}
                </p>
              )}
            </div>
          )}

          {/* chat */}
          {p.travellerId && (
            <div className="gp-card overflow-hidden">
              <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-3.5">
                <MessageSquare className="h-4 w-4 text-sky-500" />
                <h2 className="font-display text-base font-bold text-[#0a2540]">In-app chat</h2>
              </div>
              <div className="max-h-80 space-y-2.5 overflow-y-auto bg-slate-50/50 px-4 py-4">
                {(messages.data ?? []).length === 0 && (
                  <p className="py-6 text-center text-[12.5px] text-slate-400">
                    No messages yet. Say hello and agree on a meeting point.
                  </p>
                )}
                {(messages.data ?? []).map((m) => (
                  <div
                    key={m.id}
                    className={cn("flex", m.mine ? "justify-end" : "justify-start")}
                  >
                    <div
                      className={cn(
                        "max-w-[78%] rounded-2xl px-3.5 py-2 text-[13px] leading-relaxed",
                        m.mine
                          ? "rounded-br-md bg-[#0a2540] text-white"
                          : "rounded-bl-md border border-slate-200 bg-white text-slate-700",
                      )}
                    >
                      {m.body}
                      <span
                        className={cn(
                          "mt-1 block text-[10px]",
                          m.mine ? "text-slate-400" : "text-slate-400",
                        )}
                      >
                        {new Date(m.createdAt).toLocaleTimeString("en-IN", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                  </div>
                ))}
                <div ref={chatEnd} />
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!draft.trim()) return;
                  send.mutate({ parcelId: p.id, body: draft.trim() });
                }}
                className="flex gap-2 border-t border-slate-100 p-3"
              >
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Write a message…"
                  maxLength={2000}
                  className="h-10 flex-1 rounded-lg border border-slate-200 bg-white px-3.5 text-sm outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
                />
                <button
                  type="submit"
                  disabled={send.isPending || !draft.trim()}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#0a2540] text-white transition hover:bg-[#0b2a5b] disabled:opacity-40"
                  aria-label="Send message"
                >
                  {send.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                </button>
              </form>
            </div>
          )}
        </div>

        {/* sidebar */}
        <div className="space-y-5">
          {/* counterpart */}
          <div className="gp-card p-5">
            <h2 className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              {d.isSender ? "Your traveller" : "Sender"}
            </h2>
            {counterpart ? (
              <>
                <div className="mt-2.5 flex items-center gap-2.5">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-sky-400 to-blue-500 text-sm font-bold text-white">
                    {counterpart.fullName[0]?.toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 truncate text-[14px] font-bold text-[#0a2540]">
                      {counterpart.fullName}
                      {counterpart.verified && <BadgeCheck className="h-3.5 w-3.5 text-emerald-500" />}
                    </p>
                    {counterpart.city && (
                      <p className="truncate text-[12px] text-slate-500">{counterpart.city}</p>
                    )}
                  </div>
                </div>

                {d.contact ? (
                  <div className="mt-3.5 space-y-2">
                    {d.contact.phone ? (
                      <>
                        <a
                          href={`tel:${d.contact.phone}`}
                          className="flex h-10 items-center justify-center gap-1.5 rounded-lg bg-[#0a2540] text-[13px] font-bold text-white transition hover:bg-[#0b2a5b]"
                        >
                          <Phone className="h-3.5 w-3.5" /> Call {d.contact.phone}
                        </a>
                        <a
                          href={`https://wa.me/${d.contact.phone.replace(/\D/g, "")}`}
                          target="_blank"
                          rel="noreferrer"
                          className="flex h-10 items-center justify-center gap-1.5 rounded-lg bg-emerald-600 text-[13px] font-bold text-white transition hover:bg-emerald-700"
                        >
                          <MessageSquare className="h-3.5 w-3.5" /> WhatsApp
                        </a>
                      </>
                    ) : (
                      <p className="rounded-lg bg-slate-50 px-3 py-2.5 text-[12px] text-slate-500">
                        This member has not added a phone number. Use the in-app chat below.
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="mt-3.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-[12px] leading-relaxed text-slate-500">
                    Contact details unlock once a traveller accepts this parcel.
                  </p>
                )}
              </>
            ) : (
              <p className="mt-2.5 text-[12.5px] text-slate-500">
                No traveller assigned yet. Your parcel is visible to travellers on this route.
              </p>
            )}
          </div>

          {/* requests on this parcel */}
          {d.isSender && d.requests.length > 0 && (
            <div className="gp-card p-5">
              <h2 className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Offers on this parcel
              </h2>
              <ul className="mt-2.5 space-y-2">
                {d.requests.map((r) => (
                  <li
                    key={r.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-100 px-3 py-2"
                  >
                    <span className="text-[12px] text-slate-600">
                      {new Date(r.createdAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                      })}
                    </span>
                    <RequestBadge status={r.status} />
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* journey */}
          {d.journey && (
            <div className="gp-card p-5">
              <h2 className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Carried on journey
              </h2>
              <Link
                to={`/journey/${d.journey.id}`}
                className="mt-2 flex items-center gap-1.5 text-[13px] font-bold text-[#0a2540] hover:text-sky-600"
              >
                {d.journey.fromName} <ArrowRight className="h-3 w-3 text-slate-300" />{" "}
                {d.journey.toName}
              </Link>
              <p className="mt-1 text-[12px] text-slate-500">
                {new Date(d.journey.journeyDate + "T00:00:00").toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
                {d.journey.departureTime ? ` · ${d.journey.departureTime}` : ""}
              </p>
            </div>
          )}

          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-800">
              <ShieldAlert className="h-3.5 w-3.5" /> Safety
            </p>
            <p className="mt-1.5 text-[12px] leading-relaxed text-amber-800">
              Never share your OTP with anyone except the assigned traveller at handover. GO PARCEL
              never asks for it by phone or email.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

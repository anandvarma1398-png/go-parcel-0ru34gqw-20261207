import { Link, useParams } from "wouter";
import {
  ArrowLeft,
  MapPin,
  ArrowRight,
  Calendar,
  Weight,
  IndianRupee,
  Car,
  BadgeCheck,
  CheckCircle2,
  XCircle,
  Loader2,
  Package,
  Clock,
} from "lucide-react";
import { trpc } from "@/_core/trpc";
import { LoadingBlock, ErrorBlock, EmptyState } from "@/components/EmptyState";
import { JourneyBadge, RequestBadge } from "@/components/StatusBadge";

export default function JourneyDetail() {
  const { id } = useParams<{ id: string }>();
  const utils = trpc.useUtils();
  const detail = trpc.journeys.get.useQuery(
    { id: id! },
    {
      enabled: !!id,
      refetchInterval: (query) => (query.state.data?.isOwner ? 15_000 : false),
    },
  );
  const accept = trpc.requests.accept.useMutation({
    onSuccess: () => {
      utils.journeys.get.invalidate({ id: id! });
      utils.journeys.mine.invalidate();
      utils.requests.mine.invalidate();
    },
  });
  const reject = trpc.requests.reject.useMutation({
    onSuccess: () => {
      utils.journeys.get.invalidate({ id: id! });
      utils.requests.mine.invalidate();
    },
  });

  if (detail.isLoading) return <div className="mx-auto max-w-4xl px-5 py-10"><LoadingBlock /></div>;
  if (detail.error)
    return (
      <div className="mx-auto max-w-4xl px-5 py-10">
        <ErrorBlock message={detail.error.message} />
      </div>
    );

  const d = detail.data!;
  const j = d.journey;
  const pending = d.requests.filter((r) => r.status === "pending");

  return (
    <div className="mx-auto max-w-4xl px-5 py-8 sm:px-6 md:py-10">
      <Link
        to={d.isOwner ? "/traveller" : "/find"}
        className="mb-5 inline-flex items-center gap-1.5 text-[13px] font-semibold text-slate-500 transition hover:text-[#0a2540]"
      >
        <ArrowLeft className="h-4 w-4" /> {d.isOwner ? "My journeys" : "Find traveller"}
      </Link>

      <div className="gp-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <JourneyBadge status={j.status} />
          {j.vehicle && (
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
              <Car className="h-3 w-3" /> {j.vehicle}
            </span>
          )}
        </div>

        <h1 className="mt-3 flex flex-wrap items-center gap-2 font-display text-xl font-extrabold tracking-tight text-[#0a2540] sm:text-2xl">
          <MapPin className="h-5 w-5 text-sky-500" />
          {j.fromName}
          <ArrowRight className="h-4 w-4 text-slate-300" />
          <MapPin className="h-5 w-5 text-emerald-500" />
          {j.toName}
        </h1>

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12.5px] text-slate-500">
          <span className="inline-flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5" />
            {new Date(j.journeyDate + "T00:00:00").toLocaleDateString("en-IN", {
              weekday: "short",
              day: "numeric",
              month: "short",
              year: "numeric",
            })}
          </span>
          {j.departureTime && (
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" /> {j.departureTime}
            </span>
          )}
          <span className="inline-flex items-center gap-1">
            <Weight className="h-3.5 w-3.5" /> {j.capacityKg} kg free
          </span>
          <span className="inline-flex items-center gap-1">
            <IndianRupee className="h-3.5 w-3.5" /> {j.charges > 0 ? j.charges : "Free"}
          </span>
        </div>

        {j.notes && (
          <p className="mt-4 rounded-lg bg-slate-50 px-3.5 py-3 text-[13px] leading-relaxed text-slate-600">
            {j.notes}
          </p>
        )}

        {d.traveller && (
          <div className="mt-4 flex items-center gap-2.5 border-t border-slate-100 pt-4">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-sky-400 to-blue-500 text-[12px] font-bold text-white">
              {d.traveller.fullName[0]?.toUpperCase()}
            </span>
            <div>
              <p className="flex items-center gap-1.5 text-[13.5px] font-bold text-[#0a2540]">
                {d.traveller.fullName}
                {d.traveller.verified && <BadgeCheck className="h-3.5 w-3.5 text-emerald-500" />}
              </p>
              {d.traveller.city && (
                <p className="text-[11.5px] text-slate-500">{d.traveller.city}</p>
              )}
            </div>
          </div>
        )}
      </div>

      {d.isOwner && (
        <div className="mt-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[#0a2540]">
              Requests on this journey
            </h2>
            <span className="text-xs font-semibold text-slate-400">
              {pending.length} pending
            </span>
          </div>

          {d.requests.length === 0 ? (
            <EmptyState
              icon={<Package className="h-6 w-6" />}
              title="No requests yet"
              description="Senders on this route will find your journey and send requests. They appear here with Accept and Decline."
              actionLabel="Browse parcels to carry"
              actionHref="/find"
            />
          ) : (
            <div className="space-y-3">
              {d.requests.map((r) => (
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
                        {r.sender?.fullName ?? "A sender"} · {r.parcel?.weightKg ?? "?"} kg · ₹
                        {r.parcel?.budget ?? 0}
                        {r.parcel?.category ? ` · ${r.parcel.category.replace("_", " ")}` : ""}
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
          )}
        </div>
      )}

      {!d.isOwner && (
        <div className="mt-5 rounded-xl border border-sky-200 bg-sky-50/70 p-4">
          <p className="text-[13px] leading-relaxed text-[#0a2540]">
            Want this traveller to carry your parcel? Post the parcel first, then choose it on the{" "}
            <Link to="/find" className="font-bold text-sky-600 underline">
              Find Traveller
            </Link>{" "}
            page and press Request.
          </p>
        </div>
      )}
    </div>
  );
}

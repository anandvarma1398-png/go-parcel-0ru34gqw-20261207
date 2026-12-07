import { useEffect, useState } from "react";
import { Link, useSearch } from "wouter";
import {
  Search,
  MapPin,
  ArrowRight,
  Calendar,
  Weight,
  IndianRupee,
  Car,
  BadgeCheck,
  Package,
  Loader2,
} from "lucide-react";
import { trpc } from "@/_core/trpc";
import { LocationInput, type PickedLocation } from "@/components/LocationInput";
import { EmptyState, LoadingBlock } from "@/components/EmptyState";
import { JourneyBadge } from "@/components/StatusBadge";

export default function FindTraveller() {
  const search = useSearch();
  const params = new URLSearchParams(search);
  const [from, setFrom] = useState<PickedLocation>({ name: params.get("from") ?? "", pin: null });
  const [to, setTo] = useState<PickedLocation>({ name: params.get("to") ?? "", pin: null });
  const [date, setDate] = useState(params.get("date") ?? "");
  const [submitted, setSubmitted] = useState({
    from: params.get("from") ?? "",
    to: params.get("to") ?? "",
    date: params.get("date") ?? "",
  });

  useEffect(() => {
    setSubmitted({
      from: params.get("from") ?? "",
      to: params.get("to") ?? "",
      date: params.get("date") ?? "",
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const journeys = trpc.journeys.search.useQuery(submitted, { staleTime: 15_000 });
  const myParcels = trpc.parcels.mine.useQuery();
  const pendingParcels = (myParcels.data ?? []).filter((p) => p.status === "pending");
  const [parcelId, setParcelId] = useState<string>("");
  const [notice, setNotice] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const invite = trpc.requests.invite.useMutation({
    onSuccess: () => {
      setNotice("Request sent. The traveller will see it on their journey.");
      setErr(null);
    },
    onError: (e) => {
      setErr(e.message);
      setNotice(null);
    },
  });

  function onSearch(e: React.FormEvent) {
    e.preventDefault();
    setSubmitted({ from: from.name, to: to.name, date });
  }

  const rows = journeys.data ?? [];

  return (
    <div className="mx-auto max-w-6xl px-5 py-8 sm:px-6 md:py-12">
      <div className="mb-7">
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-sky-500">
          Find traveller
        </p>
        <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#0a2540] sm:text-4xl">
          Travellers already going your way
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Every journey below is published by a real member with spare capacity.
        </p>
      </div>

      {/* search bar */}
      <form onSubmit={onSearch} className="gp-card mb-7 p-4 sm:p-5">
        <div className="grid gap-3 md:grid-cols-[1fr_1fr_auto_auto] md:items-end">
          <div>
            <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
              From
            </label>
            <LocationInput value={from} onChange={setFrom} placeholder="Pickup city or town" />
          </div>
          <div>
            <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
              To
            </label>
            <LocationInput value={to} onChange={setTo} placeholder="Destination" />
          </div>
          <div>
            <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
              On or after
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="flex h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 shadow-sm outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
            />
          </div>
          <button
            type="submit"
            className="inline-flex h-11 items-center justify-center gap-1.5 rounded-lg bg-[#0a2540] px-5 text-sm font-bold text-white transition hover:bg-[#0b2a5b]"
          >
            <Search className="h-4 w-4" /> Search
          </button>
        </div>
      </form>

      {/* optional: attach one of my parcels */}
      {pendingParcels.length > 0 && (
        <div className="mb-6 rounded-xl border border-sky-200 bg-sky-50/70 p-4">
          <p className="text-[13px] font-semibold text-[#0a2540]">
            Sending something? Pick a parcel to request a traveller with.
          </p>
          <div className="mt-2.5 flex flex-col gap-2 sm:flex-row sm:items-center">
            <select
              value={parcelId}
              onChange={(e) => setParcelId(e.target.value)}
              className="h-10 flex-1 rounded-lg border border-sky-200 bg-white px-3 text-sm text-slate-800 outline-none focus:border-sky-400"
            >
              <option value="">— choose a pending parcel —</option>
              {pendingParcels.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.pickupName} → {p.dropName} ({p.weightKg} kg)
                </option>
              ))}
            </select>
            <span className="text-xs text-slate-500">
              Then press <strong>Request</strong> on a journey below.
            </span>
          </div>
        </div>
      )}

      {notice && (
        <p className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-700">
          {notice}
        </p>
      )}
      {err && (
        <p className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
          {err}
        </p>
      )}

      {journeys.isLoading ? (
        <LoadingBlock label="Searching journeys…" />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={<Car className="h-6 w-6" />}
          title="No journeys match that route yet"
          description="Try a broader search — just the destination, or clear the date. New journeys are published every day, and you can post your parcel so travellers find you instead."
          actionLabel="Post a parcel"
          actionHref="/send"
        />
      ) : (
        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            {rows.length} journey{rows.length === 1 ? "" : "s"}
          </p>
          {rows.map((j) => (
            <div key={j.id} className="gp-card gp-lift p-4 sm:p-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[15px] font-bold text-[#0a2540]">
                      <MapPin className="h-4 w-4 text-sky-500" />
                      {j.fromName}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-slate-300" />
                    <span className="inline-flex items-center gap-1.5 text-[15px] font-bold text-[#0a2540]">
                      <MapPin className="h-4 w-4 text-emerald-500" />
                      {j.toName}
                    </span>
                    <JourneyBadge status={j.status} />
                  </div>

                  <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12.5px] text-slate-500">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5" />
                      {new Date(j.journeyDate + "T00:00:00").toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                      {j.departureTime ? ` · ${j.departureTime}` : ""}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Weight className="h-3.5 w-3.5" /> {j.capacityKg} kg free
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <IndianRupee className="h-3.5 w-3.5" /> {j.charges > 0 ? j.charges : "Free"}
                    </span>
                    {j.vehicle && (
                      <span className="inline-flex items-center gap-1.5">
                        <Car className="h-3.5 w-3.5" /> {j.vehicle}
                      </span>
                    )}
                  </div>

                  <div className="mt-2.5 flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-sky-400 to-blue-500 text-[10px] font-bold text-white">
                      {(j.traveller?.fullName ?? "?")[0]?.toUpperCase()}
                    </span>
                    <span className="text-[12.5px] font-semibold text-slate-700">
                      {j.traveller?.fullName ?? "GO PARCEL member"}
                    </span>
                    {j.traveller?.verified && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-700">
                        <BadgeCheck className="h-3 w-3" /> Verified
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 gap-2">
                  <Link
                    to={`/journey/${j.id}`}
                    className="inline-flex h-10 items-center rounded-lg border border-slate-200 px-4 text-[13px] font-semibold text-slate-600 transition hover:border-sky-300 hover:text-[#0a2540]"
                  >
                    View
                  </Link>
                  <button
                    type="button"
                    disabled={!parcelId || invite.isPending}
                    onClick={() => {
                      if (!parcelId) {
                        setErr("Choose one of your pending parcels above first.");
                        return;
                      }
                      invite.mutate({ parcelId, journeyId: j.id });
                    }}
                    className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#0a2540] px-4 text-[13px] font-bold text-white transition hover:bg-[#0b2a5b] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {invite.isPending ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Package className="h-3.5 w-3.5" />
                    )}
                    Request
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

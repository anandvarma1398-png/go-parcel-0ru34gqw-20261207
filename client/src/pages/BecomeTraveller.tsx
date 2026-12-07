import { useState } from "react";
import { Link } from "wouter";
import {
  Car,
  MapPin,
  Calendar,
  Weight,
  IndianRupee,
  Loader2,
  ArrowRight,
  CheckCircle2,
  Clock,
  Package,
} from "lucide-react";
import { trpc } from "@/_core/trpc";
import { LocationInput, type PickedLocation } from "@/components/LocationInput";
import { EmptyState, LoadingBlock } from "@/components/EmptyState";
import { JourneyBadge } from "@/components/StatusBadge";
import { VEHICLES } from "@shared/constants";

export default function BecomeTraveller() {
  const utils = trpc.useUtils();
  const [from, setFrom] = useState<PickedLocation>({ name: "", pin: null });
  const [to, setTo] = useState<PickedLocation>({ name: "", pin: null });
  const [journeyDate, setJourneyDate] = useState("");
  const [departureTime, setDepartureTime] = useState("");
  const [capacityKg, setCapacityKg] = useState("5");
  const [charges, setCharges] = useState("300");
  const [vehicle, setVehicle] = useState<string>("Train");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState(false);

  const mine = trpc.journeys.mine.useQuery();
  const create = trpc.journeys.create.useMutation({
    onSuccess: () => {
      utils.journeys.mine.invalidate();
      setOk(true);
      setError(null);
      setFrom({ name: "", pin: null });
      setTo({ name: "", pin: null });
      setJourneyDate("");
      setDepartureTime("");
      setNotes("");
    },
    onError: (e) => setError(e.message),
  });
  const setStatus = trpc.journeys.setStatus.useMutation({
    onSuccess: () => utils.journeys.mine.invalidate(),
  });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setOk(false);
    setError(null);
    if (!from.name.trim() || !to.name.trim()) {
      setError("Enter both the origin and destination.");
      return;
    }
    if (!journeyDate) {
      setError("Pick the date you are travelling.");
      return;
    }
    await create.mutateAsync({
      fromName: from.name.trim(),
      fromPin: from.pin,
      toName: to.name.trim(),
      toPin: to.pin,
      journeyDate,
      departureTime: departureTime || null,
      capacityKg: Number(capacityKg) || 1,
      charges: Number(charges) || 0,
      vehicle,
      notes: notes.trim() || null,
    });
  }

  return (
    <div className="mx-auto max-w-6xl px-5 py-8 sm:px-6 md:py-12">
      <div className="mb-7">
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-sky-500">
          Travel and deliver
        </p>
        <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#0a2540] sm:text-4xl">
          Publish a journey
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-500">
          Tell us where you are going and how much space you have. Senders on your route will find
          you and send requests.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
        {/* form */}
        <form onSubmit={submit} className="gp-card p-5 sm:p-6">
          <h2 className="font-display text-lg font-bold text-[#0a2540]">Journey details</h2>

          <div className="mt-4 space-y-4">
            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                <MapPin className="h-3.5 w-3.5 text-sky-500" /> From
              </label>
              <LocationInput value={from} onChange={setFrom} placeholder="Where you start" />
            </div>
            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                <MapPin className="h-3.5 w-3.5 text-emerald-500" /> To
              </label>
              <LocationInput value={to} onChange={setTo} placeholder="Where you are going" />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="jdate" className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <Calendar className="h-3.5 w-3.5" /> Travel date
                </label>
                <input
                  id="jdate"
                  type="date"
                  value={journeyDate}
                  onChange={(e) => setJourneyDate(e.target.value)}
                  required
                  className="flex h-11 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-900 shadow-sm outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
                />
              </div>
              <div>
                <label htmlFor="jtime" className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <Clock className="h-3.5 w-3.5" /> Departure
                </label>
                <input
                  id="jtime"
                  type="time"
                  value={departureTime}
                  onChange={(e) => setDepartureTime(e.target.value)}
                  className="flex h-11 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-900 shadow-sm outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="cap" className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <Weight className="h-3.5 w-3.5" /> Free capacity (kg)
                </label>
                <input
                  id="cap"
                  type="number"
                  min="0.1"
                  step="0.5"
                  value={capacityKg}
                  onChange={(e) => setCapacityKg(e.target.value)}
                  className="flex h-11 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-900 shadow-sm outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
                />
              </div>
              <div>
                <label htmlFor="chg" className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <IndianRupee className="h-3.5 w-3.5" /> Your charge
                </label>
                <input
                  id="chg"
                  type="number"
                  min="0"
                  step="10"
                  value={charges}
                  onChange={(e) => setCharges(e.target.value)}
                  className="flex h-11 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-900 shadow-sm outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
                How are you travelling?
              </label>
              <div className="flex flex-wrap gap-2">
                {VEHICLES.map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setVehicle(v)}
                    className={
                      "rounded-lg border px-3 py-1.5 text-[12.5px] font-semibold transition " +
                      (vehicle === v
                        ? "border-sky-400 bg-sky-50 text-[#0a2540] ring-1 ring-sky-200"
                        : "border-slate-200 text-slate-600 hover:border-slate-300")
                    }
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="notes" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                Notes <span className="font-normal normal-case text-slate-400">(optional)</span>
              </label>
              <textarea
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={2}
                maxLength={600}
                placeholder="Leaving from the railway station at 6am, can meet near the platform…"
                className="flex w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
              />
            </div>
          </div>

          {error && (
            <p className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
              {error}
            </p>
          )}
          {ok && (
            <p className="mt-4 flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-700">
              <CheckCircle2 className="h-4 w-4" /> Journey published — senders can find it now.
            </p>
          )}

          <button
            type="submit"
            disabled={create.isPending}
            className="mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#0a2540] text-sm font-bold text-white transition hover:bg-[#0b2a5b] disabled:opacity-60"
          >
            {create.isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Publishing…
              </>
            ) : (
              <>
                <Car className="h-4 w-4" /> Publish journey
              </>
            )}
          </button>
        </form>

        {/* my journeys */}
        <div>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[#0a2540]">My journeys</h2>
            <span className="text-xs font-semibold text-slate-400">
              {mine.data?.length ?? 0} published
            </span>
          </div>

          {mine.isLoading ? (
            <LoadingBlock label="Loading your journeys…" />
          ) : (mine.data ?? []).length === 0 ? (
            <EmptyState
              icon={<Car className="h-6 w-6" />}
              title="No journeys yet"
              description="Publish your first trip and senders heading the same way will be able to request you."
            />
          ) : (
            <div className="space-y-3">
              {(mine.data ?? []).map((j) => (
                <div key={j.id} className="gp-card p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-1.5 text-[14px] font-bold text-[#0a2540]">
                        {j.fromName}
                        <ArrowRight className="h-3 w-3 text-slate-300" />
                        {j.toName}
                      </p>
                      <p className="mt-1 text-[12px] text-slate-500">
                        {new Date(j.journeyDate + "T00:00:00").toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                        {j.departureTime ? ` · ${j.departureTime}` : ""} · {j.capacityKg} kg ·{" "}
                        {j.charges > 0 ? `₹${j.charges}` : "Free"}
                      </p>
                    </div>
                    <JourneyBadge status={j.status} />
                  </div>
                  <div className="mt-3 flex gap-2">
                    <Link
                      to={`/journey/${j.id}`}
                      className="inline-flex h-8 items-center rounded-lg border border-slate-200 px-3 text-[12px] font-semibold text-slate-600 transition hover:border-sky-300 hover:text-[#0a2540]"
                    >
                      <Package className="mr-1 h-3 w-3" /> Requests
                    </Link>
                    {j.status === "active" && (
                      <button
                        type="button"
                        onClick={() => setStatus.mutate({ id: j.id, status: "cancelled" })}
                        className="inline-flex h-8 items-center rounded-lg px-3 text-[12px] font-semibold text-rose-600 transition hover:bg-rose-50"
                      >
                        Cancel
                      </button>
                    )}
                    {j.status === "cancelled" && (
                      <button
                        type="button"
                        onClick={() => setStatus.mutate({ id: j.id, status: "active" })}
                        className="inline-flex h-8 items-center rounded-lg px-3 text-[12px] font-semibold text-emerald-600 transition hover:bg-emerald-50"
                      >
                        Reactivate
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

import { useState } from "react";
import { useLocation } from "wouter";
import {
  ArrowRight,
  ArrowLeft,
  Check,
  Package,
  MapPin,
  Calendar,
  IndianRupee,
  ImagePlus,
  X,
  Loader2,
  AlertTriangle,
} from "lucide-react";
import { trpc } from "@/_core/trpc";
import { LocationInput, type PickedLocation } from "@/components/LocationInput";
import { PARCEL_CATEGORIES, PROHIBITED_CATEGORIES } from "@shared/constants";
import { cn } from "@/lib/utils";

const STEPS = ["Route", "Parcel", "Schedule", "Review"];

export default function SendParcel() {
  const [, navigate] = useLocation();
  const utils = trpc.useUtils();
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const [pickup, setPickup] = useState<PickedLocation>({ name: "", pin: null });
  const [drop, setDrop] = useState<PickedLocation>({ name: "", pin: null });
  const [category, setCategory] = useState("documents");
  const [description, setDescription] = useState("");
  const [senderNote, setSenderNote] = useState("");
  const [weightKg, setWeightKg] = useState("1");
  const [dimensions, setDimensions] = useState("");
  const [pickupDate, setPickupDate] = useState("");
  const [deliveryDate, setDeliveryDate] = useState("");
  const [budget, setBudget] = useState("200");
  const [photos, setPhotos] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [agreed, setAgreed] = useState(false);

  const uploadUrl = trpc.files.uploadUrl.useMutation();
  const commit = trpc.files.commit.useMutation();
  const create = trpc.parcels.create.useMutation({
    onSuccess: (p) => {
      utils.parcels.mine.invalidate();
      navigate(`/parcel/${p.id}`);
    },
    onError: (e) => setError(e.message),
  });

  async function onPickFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (photos.length >= 4) {
      setError("You can attach up to 4 photos.");
      return;
    }
    setError(null);
    setUploading(true);
    try {
      const { key, uploadUrl: put } = await uploadUrl.mutateAsync({
        name: file.name,
        contentType: file.type || "image/jpeg",
      });
      const res = await fetch(put, {
        method: "PUT",
        body: file,
        headers: { "content-type": file.type || "image/jpeg" },
      });
      if (!res.ok) throw new Error("Upload failed — please try a smaller image.");
      await commit.mutateAsync({ key, name: file.name });
      setPhotos((p) => [...p, `/app-storage/${key}`]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  function next() {
    setError(null);
    if (step === 0) {
      if (!pickup.name.trim() || !drop.name.trim()) {
        setError("Enter both a pickup and a destination location.");
        return;
      }
    }
    if (step === 1) {
      const w = Number(weightKg);
      if (!Number.isFinite(w) || w <= 0) {
        setError("Enter a weight greater than 0 kg.");
        return;
      }
    }
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  }

  async function submit() {
    setError(null);
    if (!agreed) {
      setError("Please confirm the parcel does not contain a prohibited item.");
      return;
    }
    await create.mutateAsync({
      pickupName: pickup.name.trim(),
      pickupPin: pickup.pin,
      dropName: drop.name.trim(),
      dropPin: drop.pin,
      category,
      description: description.trim() || null,
      senderNote: senderNote.trim() || null,
      weightKg: Number(weightKg),
      dimensions: dimensions.trim() || null,
      pickupDate: pickupDate || null,
      deliveryDate: deliveryDate || null,
      budget: Number(budget) || 0,
      photoUrls: photos,
    });
  }

  return (
    <div className="mx-auto max-w-3xl px-5 py-8 sm:px-6 md:py-12">
      <div className="mb-7">
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-sky-500">
          Send a parcel
        </p>
        <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#0a2540] sm:text-4xl">
          Post your parcel
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Four short steps. Travellers on your route will see it straight away.
        </p>
      </div>

      {/* stepper */}
      <div className="mb-7 flex items-center gap-1.5">
        {STEPS.map((label, i) => (
          <div key={label} className="flex flex-1 items-center gap-1.5">
            <div className="flex flex-1 flex-col gap-1.5">
              <div
                className={cn(
                  "h-1.5 rounded-full transition",
                  i <= step ? "bg-gradient-to-r from-sky-400 to-blue-500" : "bg-slate-200",
                )}
              />
              <span
                className={cn(
                  "text-[10px] font-bold uppercase tracking-wider",
                  i <= step ? "text-[#0a2540]" : "text-slate-400",
                )}
              >
                {label}
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className="gp-card p-5 sm:p-7">
        {/* ── step 0: route ─────────────────────────────────────────── */}
        {step === 0 && (
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0a2540]">Where is it going?</h2>
              <p className="mt-1 text-sm text-slate-500">
                Search any village, town, city or PIN code in India.
              </p>
            </div>
            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                <MapPin className="h-3.5 w-3.5 text-sky-500" /> Pickup location
              </label>
              <LocationInput value={pickup} onChange={setPickup} placeholder="e.g. Patna, Bihar or 800001" />
            </div>
            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                <MapPin className="h-3.5 w-3.5 text-emerald-500" /> Destination
              </label>
              <LocationInput value={drop} onChange={setDrop} placeholder="e.g. Pune, Maharashtra or 411001" />
            </div>
          </div>
        )}

        {/* ── step 1: parcel ────────────────────────────────────────── */}
        {step === 1 && (
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0a2540]">What is inside?</h2>
              <p className="mt-1 text-sm text-slate-500">
                Be accurate — the traveller needs to know what they are carrying.
              </p>
            </div>

            <div>
              <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
                Category
              </label>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {PARCEL_CATEGORIES.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCategory(c.id)}
                    className={cn(
                      "flex items-center gap-2 rounded-lg border px-3 py-2.5 text-left text-[13px] font-semibold transition",
                      category === c.id
                        ? "border-sky-400 bg-sky-50 text-[#0a2540] ring-1 ring-sky-200"
                        : "border-slate-200 text-slate-600 hover:border-slate-300",
                    )}
                  >
                    {category === c.id && <Check className="h-3.5 w-3.5 text-sky-500" />}
                    {c.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="desc" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                Description
              </label>
              <textarea
                id="desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                maxLength={800}
                placeholder="A sealed envelope with documents, roughly A4 size…"
                className="flex w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
              />
            </div>

            <div>
              <label htmlFor="note" className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                Note for the traveller
                <span className="rounded bg-sky-50 px-1.5 py-0.5 text-[10px] font-bold normal-case tracking-normal text-sky-600">
                  Optional
                </span>
              </label>
              <textarea
                id="note"
                value={senderNote}
                onChange={(e) => setSenderNote(e.target.value)}
                rows={3}
                maxLength={500}
                placeholder="Anything the traveller should know before accepting — fragile, call before pickup, hand over to my brother at the gate…"
                className="flex w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
              />
              <p className="mt-1.5 text-[11.5px] text-slate-400">
                Shown to the traveller on your request before they accept or decline. {senderNote.length}/500
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="weight" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Weight (kg)
                </label>
                <input
                  id="weight"
                  type="number"
                  min="0.1"
                  step="0.1"
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                  className="flex h-11 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-900 shadow-sm outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
                />
              </div>
              <div>
                <label htmlFor="dims" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Dimensions <span className="font-normal normal-case text-slate-400">(optional)</span>
                </label>
                <input
                  id="dims"
                  value={dimensions}
                  onChange={(e) => setDimensions(e.target.value)}
                  placeholder="30 × 20 × 10 cm"
                  className="flex h-11 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
                Photos <span className="font-normal normal-case text-slate-400">(up to 4)</span>
              </label>
              <div className="flex flex-wrap gap-2.5">
                {photos.map((url) => (
                  <div key={url} className="group relative h-20 w-20 overflow-hidden rounded-lg border border-slate-200">
                    <img src={url} alt="Parcel" className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setPhotos((p) => p.filter((u) => u !== url))}
                      className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/60 text-white opacity-0 transition group-hover:opacity-100"
                      aria-label="Remove photo"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
                {photos.length < 4 && (
                  <label className="flex h-20 w-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-slate-300 text-slate-400 transition hover:border-sky-400 hover:text-sky-500">
                    {uploading ? (
                      <Loader2 className="h-5 w-5 animate-spin" />
                    ) : (
                      <>
                        <ImagePlus className="h-5 w-5" />
                        <span className="text-[10px] font-semibold">Add</span>
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
                      className="hidden"
                      onChange={onPickFile}
                      disabled={uploading}
                    />
                  </label>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ── step 2: schedule ──────────────────────────────────────── */}
        {step === 2 && (
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0a2540]">When and how much?</h2>
              <p className="mt-1 text-sm text-slate-500">
                Dates are a guide for travellers. Your budget is what you are willing to pay.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="pdate" className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <Calendar className="h-3.5 w-3.5" /> Earliest pickup
                </label>
                <input
                  id="pdate"
                  type="date"
                  value={pickupDate}
                  onChange={(e) => setPickupDate(e.target.value)}
                  className="flex h-11 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-900 shadow-sm outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
                />
              </div>
              <div>
                <label htmlFor="ddate" className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <Calendar className="h-3.5 w-3.5" /> Needed by
                </label>
                <input
                  id="ddate"
                  type="date"
                  value={deliveryDate}
                  onChange={(e) => setDeliveryDate(e.target.value)}
                  className="flex h-11 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-900 shadow-sm outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
                />
              </div>
            </div>
            <div>
              <label htmlFor="budget" className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                <IndianRupee className="h-3.5 w-3.5" /> Your budget
              </label>
              <input
                id="budget"
                type="number"
                min="0"
                step="10"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                className="flex h-11 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-900 shadow-sm outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
              />
              <p className="mt-1.5 text-xs text-slate-400">
                No money moves through GO PARCEL — you settle with the traveller directly.
              </p>
            </div>
          </div>
        )}

        {/* ── step 3: review ────────────────────────────────────────── */}
        {step === 3 && (
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0a2540]">Review and post</h2>
              <p className="mt-1 text-sm text-slate-500">
                Check the details. You can cancel while it is still awaiting a traveller.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#0a2540]">
                <MapPin className="h-4 w-4 text-sky-500" />
                {pickup.name}
                <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                <MapPin className="h-4 w-4 text-emerald-500" />
                {drop.name}
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-[13px]">
                <div>
                  <dt className="text-slate-400">Category</dt>
                  <dd className="font-semibold capitalize text-slate-700">
                    {PARCEL_CATEGORIES.find((c) => c.id === category)?.label ?? category}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-400">Weight</dt>
                  <dd className="font-semibold text-slate-700">{weightKg} kg</dd>
                </div>
                <div>
                  <dt className="text-slate-400">Pickup from</dt>
                  <dd className="font-semibold text-slate-700">{pickupDate || "Flexible"}</dd>
                </div>
                <div>
                  <dt className="text-slate-400">Needed by</dt>
                  <dd className="font-semibold text-slate-700">{deliveryDate || "Flexible"}</dd>
                </div>
                <div>
                  <dt className="text-slate-400">Budget</dt>
                  <dd className="font-semibold text-slate-700">₹{budget}</dd>
                </div>
                <div>
                  <dt className="text-slate-400">Photos</dt>
                  <dd className="font-semibold text-slate-700">{photos.length}</dd>
                </div>
              </dl>
              {description && (
                <p className="mt-3 border-t border-slate-200 pt-3 text-[13px] leading-relaxed text-slate-600">
                  {description}
                </p>
              )}
              {senderNote && (
                <div className="mt-3 border-t border-slate-200 pt-3">
                  <p className="text-[10.5px] font-bold uppercase tracking-wider text-sky-600">
                    Note for the traveller
                  </p>
                  <p className="mt-1 text-[13px] leading-relaxed text-slate-600">{senderNote}</p>
                </div>
              )}
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-800">
                <AlertTriangle className="h-3.5 w-3.5" /> Prohibited items
              </p>
              <ul className="mt-2 grid gap-1 text-[12px] leading-relaxed text-amber-800 sm:grid-cols-2">
                {PROHIBITED_CATEGORIES.map((p) => (
                  <li key={p}>• {p}</li>
                ))}
              </ul>
              <label className="mt-3 flex cursor-pointer items-start gap-2 text-[13px] font-semibold text-amber-900">
                <input
                  type="checkbox"
                  checked={agreed}
                  onChange={(e) => setAgreed(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-amber-400 text-amber-600"
                />
                My parcel contains none of the above.
              </label>
            </div>
          </div>
        )}

        {error && (
          <p className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
            {error}
          </p>
        )}

        {/* nav */}
        <div className="mt-6 flex items-center justify-between gap-3 border-t border-slate-100 pt-5">
          <button
            type="button"
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            disabled={step === 0}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold text-slate-500 transition hover:text-[#0a2540] disabled:opacity-40"
          >
            <ArrowLeft className="h-4 w-4" /> Back
          </button>

          {step < STEPS.length - 1 ? (
            <button
              type="button"
              onClick={next}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#0a2540] px-5 text-sm font-bold text-white transition hover:bg-[#0b2a5b]"
            >
              Continue <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={submit}
              disabled={create.isPending}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-gradient-to-r from-sky-400 to-blue-500 px-5 text-sm font-bold text-[#04121f] transition hover:brightness-110 disabled:opacity-60"
            >
              {create.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Posting…
                </>
              ) : (
                <>
                  <Package className="h-4 w-4" /> Post parcel
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import {
  User,
  Mail,
  Phone,
  MapPin,
  Save,
  Loader2,
  LogOut,
  Package,
  Truck,
  CheckCircle2,
  Car,
  BadgeCheck,
  Shield,
  ImagePlus,
} from "lucide-react";
import { trpc } from "@/_core/trpc";
import { useAuth } from "@/_core/useAuth";
import { LoadingBlock } from "@/components/EmptyState";

export default function Profile() {
  const { user, logout } = useAuth();
  const [, navigate] = useLocation();
  const utils = trpc.useUtils();
  const me = trpc.profile.me.useQuery();
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [bio, setBio] = useState("");
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const uploadUrl = trpc.files.uploadUrl.useMutation();
  const commit = trpc.files.commit.useMutation();
  const update = trpc.profile.update.useMutation({
    onSuccess: () => {
      setSaved(true);
      setError(null);
      utils.profile.me.invalidate();
      setTimeout(() => setSaved(false), 2500);
    },
    onError: (e) => setError(e.message),
  });

  useEffect(() => {
    const p = me.data?.profile;
    if (p) {
      setFullName(p.fullName ?? "");
      setPhone(p.phone ?? "");
      setCity(p.city ?? "");
      setBio(p.bio ?? "");
      setPhotoUrl(p.photoUrl ?? null);
    }
  }, [me.data?.profile]);

  async function onPickPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploading(true);
    setError(null);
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
      if (!res.ok) throw new Error("Upload failed — try a smaller image.");
      await commit.mutateAsync({ key, name: file.name });
      setPhotoUrl(`/app-storage/${key}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  async function onLogout() {
    await logout();
    navigate("/");
  }

  if (me.isLoading) return <div className="mx-auto max-w-3xl px-5 py-10"><LoadingBlock /></div>;

  const stats = me.data?.stats;
  const profile = me.data?.profile;

  return (
    <div className="mx-auto max-w-3xl px-5 py-8 sm:px-6 md:py-12">
      <div className="mb-6">
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-sky-500">Profile</p>
        <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#0a2540] sm:text-4xl">
          Your account
        </h1>
      </div>

      {/* identity card */}
      <div className="gp-card mb-5 p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="relative">
            {photoUrl ? (
              <img
                src={photoUrl}
                alt="Profile"
                className="h-16 w-16 rounded-2xl object-cover ring-2 ring-white shadow"
              />
            ) : (
              <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-400 to-blue-500 font-display text-2xl font-extrabold text-white shadow">
                {(fullName || user?.email || "?")[0]?.toUpperCase()}
              </span>
            )}
            <label className="absolute -bottom-1 -right-1 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border-2 border-white bg-[#0a2540] text-white shadow">
              {uploading ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <ImagePlus className="h-3 w-3" />
              )}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
                className="hidden"
                onChange={onPickPhoto}
                disabled={uploading}
              />
            </label>
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg font-bold text-[#0a2540]">
                {profile?.fullName ?? user?.name ?? "Member"}
              </h2>
              {profile?.verified && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-700">
                  <BadgeCheck className="h-3 w-3" /> Verified
                </span>
              )}
              {profile?.role === "admin" && (
                <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-sky-700">
                  <Shield className="h-3 w-3" /> Admin
                </span>
              )}
            </div>
            <p className="mt-0.5 flex items-center gap-1.5 text-[12.5px] text-slate-500">
              <Mail className="h-3.5 w-3.5" /> {user?.email}
            </p>
            {profile?.createdAt && (
              <p className="mt-0.5 text-[11.5px] text-slate-400">
                Member since{" "}
                {new Date(profile.createdAt).toLocaleDateString("en-IN", {
                  month: "long",
                  year: "numeric",
                })}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 text-[12.5px] font-semibold text-slate-600 transition hover:border-rose-300 hover:text-rose-600"
          >
            <LogOut className="h-3.5 w-3.5" /> Log out
          </button>
        </div>

        {/* stats */}
        <div className="mt-5 grid grid-cols-2 gap-2.5 border-t border-slate-100 pt-4 sm:grid-cols-4">
          {[
            { icon: Package, label: "Parcels sent", value: stats?.parcelsSent ?? 0 },
            { icon: CheckCircle2, label: "Delivered", value: stats?.parcelsDelivered ?? 0 },
            { icon: Truck, label: "Carried", value: stats?.parcelsCarried ?? 0 },
            { icon: Car, label: "Journeys", value: stats?.journeysPublished ?? 0 },
          ].map((s) => (
            <div key={s.label} className="rounded-lg bg-slate-50 px-3 py-2.5">
              <s.icon className="h-3.5 w-3.5 text-sky-500" />
              <p className="mt-1 font-display text-lg font-extrabold text-[#0a2540]">{s.value}</p>
              <p className="text-[10.5px] font-semibold uppercase tracking-wide text-slate-400">
                {s.label}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* edit form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          update.mutate({
            fullName: fullName.trim(),
            phone: phone.trim() || null,
            city: city.trim() || null,
            bio: bio.trim() || null,
            photoUrl,
          });
        }}
        className="gp-card p-5 sm:p-6"
      >
        <h2 className="font-display text-base font-bold text-[#0a2540]">Edit details</h2>
        <p className="mt-1 text-[12.5px] text-slate-500">
          Your phone number is only shared with the other party once a parcel is accepted.
        </p>

        <div className="mt-4 space-y-4">
          <div>
            <label htmlFor="fn" className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
              <User className="h-3.5 w-3.5" /> Full name
            </label>
            <input
              id="fn"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
              maxLength={80}
              className="flex h-11 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-900 shadow-sm outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="ph" className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                <Phone className="h-3.5 w-3.5" /> Phone
              </label>
              <input
                id="ph"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                maxLength={20}
                placeholder="+91 98765 43210"
                className="flex h-11 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
              />
            </div>
            <div>
              <label htmlFor="ct" className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                <MapPin className="h-3.5 w-3.5" /> City / town
              </label>
              <input
                id="ct"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                maxLength={80}
                placeholder="Pune, Maharashtra"
                className="flex h-11 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
              />
            </div>
          </div>
          <div>
            <label htmlFor="bio" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
              About you <span className="font-normal normal-case text-slate-400">(optional)</span>
            </label>
            <textarea
              id="bio"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              rows={3}
              maxLength={500}
              placeholder="I travel between Pune and Nagpur most weekends…"
              className="flex w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
            />
          </div>
        </div>

        {error && (
          <p className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
            {error}
          </p>
        )}
        {saved && (
          <p className="mt-4 flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-700">
            <CheckCircle2 className="h-4 w-4" /> Profile saved.
          </p>
        )}

        <button
          type="submit"
          disabled={update.isPending}
          className="mt-5 inline-flex h-11 items-center gap-2 rounded-lg bg-[#0a2540] px-5 text-sm font-bold text-white transition hover:bg-[#0b2a5b] disabled:opacity-60"
        >
          {update.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          Save changes
        </button>
      </form>
    </div>
  );
}

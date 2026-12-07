import { cn } from "@/lib/utils";
import { PARCEL_STATUS_LABEL, type ParcelStatus } from "@shared/constants";

const STYLES: Record<ParcelStatus, string> = {
  pending: "bg-slate-100 text-slate-700 ring-slate-200",
  accepted: "bg-sky-50 text-sky-700 ring-sky-200",
  picked_up: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  in_transit: "bg-amber-50 text-amber-700 ring-amber-200",
  delivered: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  cancelled: "bg-rose-50 text-rose-700 ring-rose-200",
};

const DOT: Record<ParcelStatus, string> = {
  pending: "bg-slate-400",
  accepted: "bg-sky-500",
  picked_up: "bg-indigo-500",
  in_transit: "bg-amber-500",
  delivered: "bg-emerald-500",
  cancelled: "bg-rose-500",
};

export function StatusBadge({
  status,
  className,
}: {
  status: string;
  className?: string;
}) {
  const s = (status in STYLES ? status : "pending") as ParcelStatus;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset",
        STYLES[s],
        className,
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", DOT[s])} />
      {PARCEL_STATUS_LABEL[s]}
    </span>
  );
}

const JOURNEY_STYLES: Record<string, string> = {
  active: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  full: "bg-amber-50 text-amber-700 ring-amber-200",
  completed: "bg-slate-100 text-slate-600 ring-slate-200",
  cancelled: "bg-rose-50 text-rose-700 ring-rose-200",
};

export function JourneyBadge({ status }: { status: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold capitalize ring-1 ring-inset",
        JOURNEY_STYLES[status] ?? JOURNEY_STYLES.completed,
      )}
    >
      {status}
    </span>
  );
}

const REQUEST_STYLES: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700 ring-amber-200",
  accepted: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  rejected: "bg-rose-50 text-rose-700 ring-rose-200",
  withdrawn: "bg-slate-100 text-slate-600 ring-slate-200",
};

export function RequestBadge({ status }: { status: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold capitalize ring-1 ring-inset",
        REQUEST_STYLES[status] ?? REQUEST_STYLES.pending,
      )}
    >
      {status}
    </span>
  );
}

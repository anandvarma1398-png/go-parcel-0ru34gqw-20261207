import { useEffect, useRef, useState } from "react";
import { MapPin, Loader2, Search } from "lucide-react";
import { trpc } from "@/_core/trpc";
import { cn } from "@/lib/utils";

export type PickedLocation = { name: string; pin: string | null; state?: string | null };

/**
 * Real, server-backed India location search (villages, towns, cities, states,
 * PIN codes). Upgrades to live Google Places results when the owner has added
 * GOOGLE_MAPS_API_KEY under Web Admin → Secrets.
 */
export function LocationInput({
  value,
  onChange,
  placeholder = "Village, town, city or PIN code",
  id,
  required,
  className,
}: {
  value: PickedLocation;
  onChange: (v: PickedLocation) => void;
  placeholder?: string;
  id?: string;
  required?: boolean;
  className?: string;
}) {
  const [text, setText] = useState(value.name);
  const [open, setOpen] = useState(false);
  const [debounced, setDebounced] = useState("");
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setText(value.name);
  }, [value.name]);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(text.trim()), 220);
    return () => clearTimeout(t);
  }, [text]);

  const enabled = open && debounced.length >= 2;
  const { data, isFetching } = trpc.locations.search.useQuery(
    { q: debounced, limit: 8 },
    { enabled, staleTime: 30_000 },
  );

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const local = data?.local ?? [];
  const google = data?.google ?? [];

  function pick(name: string, pin: string | null, state?: string | null) {
    onChange({ name, pin, state });
    setText(name);
    setOpen(false);
  }

  return (
    <div ref={boxRef} className={cn("relative", className)}>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          id={id}
          value={text}
          required={required}
          autoComplete="off"
          placeholder={placeholder}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setText(e.target.value);
            setOpen(true);
            if (!e.target.value.trim()) onChange({ name: "", pin: null });
          }}
          className="flex h-11 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-9 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
        />
        {isFetching && enabled && (
          <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-sky-500" />
        )}
      </div>

      {enabled && (
        <div className="absolute z-40 mt-1.5 max-h-72 w-full overflow-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl">
          {local.length === 0 && google.length === 0 && !isFetching && (
            <p className="px-3 py-3 text-xs text-slate-500">
              No match in the India location database. Try a nearby town, district or the PIN code.
            </p>
          )}
          {local.map((l) => (
            <button
              key={l.id}
              type="button"
              onClick={() => pick(l.name, l.pin, l.state)}
              className="flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left transition hover:bg-sky-50"
            >
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-sky-500" />
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium text-slate-900">{l.name}</span>
                <span className="block truncate text-xs text-slate-500">
                  {[l.district, l.state].filter(Boolean).join(", ")}
                  {l.pin ? ` · ${l.pin}` : ""}
                  <span className="ml-1.5 rounded bg-slate-100 px-1 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                    {l.type}
                  </span>
                </span>
              </span>
            </button>
          ))}
          {google.length > 0 && (
            <>
              <p className="px-3 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Google Places
              </p>
              {google.map((g, i) => (
                <button
                  key={`g-${i}`}
                  type="button"
                  onClick={() => pick(g.name, g.pin, g.state)}
                  className="flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left transition hover:bg-sky-50"
                >
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium text-slate-900">{g.name}</span>
                    <span className="block truncate text-xs text-slate-500">{g.state}</span>
                  </span>
                </button>
              ))}
            </>
          )}
        </div>
      )}
    </div>
  );
}

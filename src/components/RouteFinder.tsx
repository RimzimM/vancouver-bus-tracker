"use client";

import { useId, useMemo, useState } from "react";
import { ago } from "@/lib/format";
import { useNow } from "@/lib/hooks";
import type { RouteInfo, Vehicle } from "@/lib/types";
import { RouteBadge } from "./RouteBadge";

interface Props {
  routes: RouteInfo[];
  route: RouteInfo | null;
  vehicles: Vehicle[];
  onSelect: (route: RouteInfo | null) => void;
}

export function RouteFinder({ routes, route, vehicles, onSelect }: Props) {
  const inputId = useId();
  const [query, setQuery] = useState("");
  const now = useNow();

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return routes
      .filter((r) => r.short.toLowerCase().startsWith(q) || r.long.toLowerCase().includes(q))
      .slice(0, 10);
  }, [routes, query]);

  if (route) {
    const sorted = [...vehicles].sort((a, b) => a.headsign.localeCompare(b.headsign) || a.label.localeCompare(b.label));
    return (
      <section aria-labelledby="route-heading" className="flex flex-col gap-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <RouteBadge route={route.short} color={route.color} textColor={route.text} />
            <h2 id="route-heading" className="font-semibold text-slate-900">
              {route.long}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onSelect(null)}
            className="shrink-0 rounded-md px-2 py-1 text-sm text-slate-600 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-sky-600"
          >
            All routes
          </button>
        </div>
        <p className="text-sm text-slate-600" aria-live="polite">
          {vehicles.length === 0 ? "No buses on this route are reporting right now." : `${vehicles.length} bus${vehicles.length === 1 ? "" : "es"} on the road`}
        </p>
        {sorted.length > 0 && (
          <ul aria-label={`Buses on route ${route.short}`} className="divide-y divide-slate-100 rounded-lg border border-slate-200">
            {sorted.map((v) => (
              <li key={v.id} className="flex items-baseline justify-between gap-2 px-3 py-2 text-sm">
                <span className="text-slate-800">
                  To {v.headsign || "—"} <span className="text-xs text-slate-500">· bus {v.label}</span>
                </span>
                <span className="shrink-0 text-xs text-slate-500">reported {ago(v.timestamp, now)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    );
  }

  return (
    <div>
      <label htmlFor={inputId} className="text-sm font-semibold text-slate-800">
        Show one route
      </label>
      <input
        id={inputId}
        type="search"
        autoComplete="off"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="e.g. 99 or R4"
        className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-200"
      />
      {matches.length > 0 && (
        <ul aria-label="Matching routes" className="mt-2 divide-y divide-slate-100 rounded-lg border border-slate-200">
          {matches.map((r) => (
            <li key={r.id}>
              <button
                type="button"
                onClick={() => {
                  onSelect(r);
                  setQuery("");
                }}
                className="flex w-full items-center gap-3 px-3 py-2 text-left text-sm hover:bg-slate-50 focus-visible:bg-sky-50 focus-visible:outline-none"
              >
                <RouteBadge route={r.short} color={r.color} textColor={r.text} size="sm" />
                <span className="text-slate-800">{r.long}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

"use client";

import { useId, useState } from "react";
import { clockTime, delayLabel, minutesUntil, minutesUntilLong, ago } from "@/lib/format";
import { useDebounced, useNow, usePolling, useSavedStops } from "@/lib/hooks";
import type { ArrivalsResponse, StopInfo } from "@/lib/types";
import { RouteBadge } from "./RouteBadge";

interface Props {
  stop: StopInfo | null;
  onSelect: (stop: StopInfo | null) => void;
}

export function StopFinder({ stop, onSelect }: Props) {
  const inputId = useId();
  const [query, setQuery] = useState("");
  const q = useDebounced(query.trim());
  const results = usePolling<{ stops: StopInfo[] }>(q ? `/api/stops?q=${encodeURIComponent(q)}` : null, 3_600_000);
  const arrivals = usePolling<ArrivalsResponse>(stop ? `/api/stops/${encodeURIComponent(stop.id)}/arrivals` : null);
  const { saved, isSaved, toggle } = useSavedStops();
  const now = useNow();

  const choose = (s: StopInfo) => {
    onSelect(s);
    setQuery("");
  };

  return (
    <div className="flex flex-col gap-4">
      <div>
        <label htmlFor={inputId} className="text-sm font-semibold text-slate-800">
          Find a stop
        </label>
        <p className="text-xs text-slate-500">Enter the 5-digit number on the bus stop sign, or a street name.</p>
        <input
          id={inputId}
          type="search"
          inputMode="search"
          autoComplete="off"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="e.g. 50001 or Broadway"
          className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-200"
        />
        {q && (
          <div className="mt-2">
            {results.data?.stops.length ? (
              <ul aria-label="Matching stops" className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                {results.data.stops.map((s) => (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => choose(s)}
                      className="flex w-full items-baseline gap-3 px-3 py-2 text-left text-sm hover:bg-slate-50 focus-visible:bg-sky-50 focus-visible:outline-none"
                    >
                      <span className="font-mono text-xs text-slate-500">{s.code}</span>
                      <span className="text-slate-800">{s.name}</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              results.data && <p className="text-sm text-slate-500">No stops match “{q}”.</p>
            )}
          </div>
        )}
      </div>

      {!stop && saved.length > 0 && (
        <section aria-labelledby="saved-heading">
          <h2 id="saved-heading" className="text-sm font-semibold text-slate-800">
            Saved stops
          </h2>
          <ul className="mt-2 space-y-1">
            {saved.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => choose(s)}
                  className="flex w-full items-baseline gap-3 rounded-lg px-3 py-2 text-left text-sm ring-1 ring-slate-200 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-sky-600"
                >
                  <span className="font-mono text-xs text-slate-500">{s.code}</span>
                  <span>{s.name}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {stop && (
        <section aria-labelledby="arrivals-heading" className="rounded-xl border border-slate-200 p-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 id="arrivals-heading" className="font-semibold text-slate-900">
                {stop.name}
              </h2>
              <p className="font-mono text-xs text-slate-500">Stop {stop.code}</p>
            </div>
            <div className="flex shrink-0 gap-1">
              <button
                type="button"
                onClick={() => toggle(stop)}
                aria-pressed={isSaved(stop.id)}
                className="rounded-md px-2 py-1 text-sm font-medium text-sky-800 ring-1 ring-sky-200 hover:bg-sky-50 focus-visible:outline-2 focus-visible:outline-sky-600"
              >
                {isSaved(stop.id) ? "★ Saved" : "☆ Save"}
              </button>
              <button
                type="button"
                onClick={() => onSelect(null)}
                className="rounded-md px-2 py-1 text-sm text-slate-600 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-sky-600"
              >
                Close
              </button>
            </div>
          </div>

          {arrivals.error && (
            <p role="alert" className="mt-3 text-sm text-rose-700">
              {arrivals.error}
            </p>
          )}
          {!arrivals.data && !arrivals.error && <p className="mt-3 text-sm text-slate-500">Loading arrivals…</p>}
          {arrivals.data && (
            <>
              {arrivals.data.arrivals.length === 0 ? (
                <p className="mt-3 text-sm text-slate-600">No buses predicted in the next while.</p>
              ) : (
                <ol aria-label={`Next buses at stop ${stop.code}`} className="mt-3 divide-y divide-slate-100">
                  {arrivals.data.arrivals.map((a) => {
                    const delay = delayLabel(a.delay);
                    return (
                      <li key={`${a.tripId}-${a.time}`} className="flex items-center gap-3 py-2">
                        <RouteBadge route={a.route} color={a.color} textColor={a.textColor} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm text-slate-800">{a.headsign || "—"}</p>
                          <p className="text-xs text-slate-500">
                            {clockTime(a.time)}
                            {delay && ` · ${delay}`}
                          </p>
                        </div>
                        <p className="text-right font-semibold tabular-nums text-slate-900">
                          <span aria-hidden="true">{minutesUntil(a.time, now)}</span>
                          <span className="sr-only">{minutesUntilLong(a.time, now)}</span>
                        </p>
                      </li>
                    );
                  })}
                </ol>
              )}
              <p className="mt-2 text-xs text-slate-500" aria-live="polite">
                Predictions updated {ago(Date.parse(arrivals.data.fetchedAt) / 1000, now)}
              </p>
            </>
          )}
        </section>
      )}
    </div>
  );
}

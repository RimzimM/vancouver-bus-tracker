"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { ago } from "@/lib/format";
import { useNow, usePolling } from "@/lib/hooks";
import type { DataSource, RouteInfo, StopInfo, VehiclesResponse } from "@/lib/types";
import { RouteFinder } from "./RouteFinder";
import { StopFinder } from "./StopFinder";

// MapLibre needs the browser (WebGL), so it never renders on the server.
const BusMap = dynamic(() => import("./BusMap"), {
  ssr: false,
  loading: () => <div className="flex h-full min-h-[360px] items-center justify-center text-sm text-slate-500">Loading map…</div>,
});

type Tab = "stops" | "routes";

export function BusTracker({ routes, source }: { routes: RouteInfo[]; source: DataSource }) {
  const [tab, setTab] = useState<Tab>("stops");
  const [stop, setStop] = useState<StopInfo | null>(null);
  const [route, setRoute] = useState<RouteInfo | null>(null);
  const vehicles = usePolling<VehiclesResponse>(`/api/vehicles${route ? `?route=${encodeURIComponent(route.id)}` : ""}`);
  const now = useNow();

  const tabs: Array<{ id: Tab; label: string }> = [
    { id: "stops", label: "Stops" },
    { id: "routes", label: "Routes" },
  ];

  return (
    <div className="grid min-h-0 flex-1 lg:grid-cols-[minmax(0,1fr)_24rem]">
      <div className="relative h-[55vh] border-b border-slate-200 lg:h-auto lg:border-b-0 lg:border-r">
        <BusMap vehicles={vehicles.data?.vehicles ?? []} stop={stop} focusKey={route?.id ?? null} />
        <div className="pointer-events-none absolute bottom-8 left-2 rounded-md bg-white/90 px-2 py-1 text-xs text-slate-600 shadow-sm">
          {vehicles.error
            ? vehicles.error
            : vehicles.data
              ? `${vehicles.data.vehicles.length} buses · positions updated ${ago(Date.parse(vehicles.data.fetchedAt) / 1000, now)}`
              : "Loading buses…"}
        </div>
      </div>

      <aside className="flex flex-col gap-4 overflow-y-auto p-4" aria-label="Stops and routes">
        {source === "sample" && (
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900 ring-1 ring-amber-200">
            <strong>Sample data.</strong> Buses and arrivals are simulated until a TransLink API key is added. Try stop{" "}
            <span className="font-mono">50002</span> or route <span className="font-mono">99</span>.
          </p>
        )}

        <div role="tablist" aria-label="Find by" className="grid grid-cols-2 rounded-lg bg-slate-100 p-1">
          {tabs.map((t) => (
            <button
              key={t.id}
              role="tab"
              id={`tab-${t.id}`}
              aria-selected={tab === t.id}
              aria-controls={`panel-${t.id}`}
              tabIndex={tab === t.id ? 0 : -1}
              onClick={() => setTab(t.id)}
              onKeyDown={(e) => {
                if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
                  const next = tab === "stops" ? "routes" : "stops";
                  setTab(next);
                  document.getElementById(`tab-${next}`)?.focus();
                }
              }}
              className={`rounded-md px-3 py-1.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-sky-600 ${
                tab === t.id ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div role="tabpanel" id="panel-stops" aria-labelledby="tab-stops" hidden={tab !== "stops"}>
          <StopFinder stop={stop} onSelect={setStop} />
        </div>
        <div role="tabpanel" id="panel-routes" aria-labelledby="tab-routes" hidden={tab !== "routes"}>
          <RouteFinder
            routes={routes}
            route={route}
            vehicles={route ? (vehicles.data?.vehicles ?? []) : []}
            onSelect={setRoute}
          />
        </div>
      </aside>
    </div>
  );
}

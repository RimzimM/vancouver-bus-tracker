"use client";

import * as maplibregl from "maplibre-gl";
import type { GeoJSONSource, MapLayerMouseEvent, Map as MapLibreMap } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef, useState } from "react";
import type { StopInfo, Vehicle } from "@/lib/types";

/** Free vector basemap from OpenFreeMap (no API key, OpenStreetMap data). */
const STYLE = "https://tiles.openfreemap.org/styles/positron";
const VANCOUVER: [number, number] = [-123.1, 49.255];

// Served from /public by scripts/copy-maplibre-worker.mjs.
maplibregl.setWorkerUrl("/maplibre-gl-worker.mjs");

interface Props {
  vehicles: Vehicle[];
  stop: StopInfo | null;
  /** Changes when the user picks a route, so the map can zoom to it once. */
  focusKey: string | null;
}

function toGeoJSON(vehicles: Vehicle[]): GeoJSON.FeatureCollection<GeoJSON.Point> {
  return {
    type: "FeatureCollection",
    features: vehicles.map((v) => ({
      type: "Feature",
      geometry: { type: "Point", coordinates: [v.lon, v.lat] },
      properties: {
        id: v.id,
        route: v.route,
        color: `#${v.color}`,
        text: `#${v.textColor}`,
        headsign: v.headsign,
        label: v.label,
      },
    })),
  };
}

/**
 * MapLibre map with every bus as a coloured circle labelled with its route.
 * Visual only: the same information is available as lists in the side panel.
 */
export default function BusMap({ vehicles, stop, focusKey }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<MapLibreMap | null>(null);
  const ready = useRef(false);
  const stopMarker = useRef<maplibregl.Marker | null>(null);
  const latest = useRef(vehicles);
  latest.current = vehicles;
  const focused = useRef<string | null>(null);
  const [failed, setFailed] = useState(false);

  // Create the map once.
  useEffect(() => {
    if (!container.current) return;
    let m: MapLibreMap;
    try {
      m = new maplibregl.Map({
        container: container.current,
        style: STYLE,
        center: VANCOUVER,
        zoom: 11.2,
        attributionControl: { compact: true },
      });
    } catch (err) {
      // e.g. WebGL disabled: keep the rest of the app usable.
      console.error(err);
      setFailed(true);
      return;
    }
    m.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    m.on("load", () => {
      m.addSource("buses", { type: "geojson", data: toGeoJSON(latest.current) });
      m.addLayer({
        id: "buses",
        type: "circle",
        source: "buses",
        paint: {
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 10, 5, 14, 11],
          "circle-color": ["get", "color"],
          "circle-stroke-color": "#ffffff",
          "circle-stroke-width": 1.5,
        },
      });
      m.addLayer({
        id: "bus-labels",
        type: "symbol",
        source: "buses",
        minzoom: 12.5,
        layout: {
          "text-field": ["get", "route"],
          "text-size": 10,
          "text-font": ["Noto Sans Bold"],
          "text-allow-overlap": true,
        },
        paint: { "text-color": ["get", "text"] },
      });
      m.on("click", "buses", (e: MapLayerMouseEvent) => {
        const f = e.features?.[0];
        if (!f) return;
        const p = f.properties as Record<string, string>;
        const html = document.createElement("div");
        html.className = "text-sm";
        const title = document.createElement("strong");
        title.textContent = `${p.route}${p.headsign ? ` to ${p.headsign}` : ""}`;
        const sub = document.createElement("div");
        sub.textContent = `Bus ${p.label}`;
        html.append(title, sub);
        new maplibregl.Popup({ closeButton: false })
          .setLngLat((f.geometry as GeoJSON.Point).coordinates as [number, number])
          .setDOMContent(html)
          .addTo(m);
      });
      m.on("mouseenter", "buses", () => (m.getCanvas().style.cursor = "pointer"));
      m.on("mouseleave", "buses", () => (m.getCanvas().style.cursor = ""));
      ready.current = true;
    });
    map.current = m;
    return () => {
      ready.current = false;
      m.remove();
      map.current = null;
    };
  }, []);

  // Update bus positions, and zoom to a newly picked route once.
  useEffect(() => {
    const m = map.current;
    if (!m || !ready.current) return;
    (m.getSource("buses") as GeoJSONSource | undefined)?.setData(toGeoJSON(vehicles));
    if (focusKey && focused.current !== focusKey && vehicles.length > 0) {
      const bounds = new maplibregl.LngLatBounds();
      vehicles.forEach((v) => bounds.extend([v.lon, v.lat]));
      m.fitBounds(bounds, { padding: 60, maxZoom: 14, duration: 600 });
      focused.current = focusKey;
    }
    if (!focusKey) focused.current = null;
  }, [vehicles, focusKey]);

  // Show and fly to the selected stop.
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    stopMarker.current?.remove();
    stopMarker.current = null;
    if (!stop) return;
    const el = document.createElement("div");
    el.className = "h-4 w-4 rounded-full border-2 border-white bg-slate-900 shadow";
    stopMarker.current = new maplibregl.Marker({ element: el }).setLngLat([stop.lon, stop.lat]).addTo(m);
    m.flyTo({ center: [stop.lon, stop.lat], zoom: 15, duration: 600 });
  }, [stop]);

  if (failed) {
    return (
      <div className="flex h-full min-h-[360px] items-center justify-center p-6 text-center text-sm text-slate-600">
        The map can&apos;t be shown in this browser (WebGL is unavailable). Stops, arrivals and routes still work in the
        panel.
      </div>
    );
  }

  return (
    <div
      ref={container}
      role="region"
      aria-label="Map of buses. The panel lists the same information."
      className="h-full min-h-[360px] w-full"
    />
  );
}

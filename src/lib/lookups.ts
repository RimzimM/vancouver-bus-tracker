import type { RouteInfo, StopInfo } from "./types";

/** Raw shapes written by scripts/build-gtfs.mjs. */
export interface RawStatic {
  routes: Record<string, { short: string; long: string; color: string; text: string; type: number }>;
  stops: Array<[id: string, code: string, name: string, lat: number, lon: number]>;
  trips: Record<string, [routeId: string, headsign: string]>;
}

export interface Lookups {
  routes: RouteInfo[];
  route(id: string | null | undefined): RouteInfo | undefined;
  trip(id: string | null | undefined): { routeId: string; headsign: string } | undefined;
  stopById(id: string): StopInfo | undefined;
  searchStops(query: string, limit?: number): StopInfo[];
}

const FALLBACK_COLOR = "0060A9";

/** Sorts route numbers the way riders expect: 2, 9, 10, 99, R4, N8. */
export function compareRoutes(a: string, b: string): number {
  return a.localeCompare(b, "en", { numeric: true });
}

const normalize = (s: string) =>
  s
    .toLowerCase()
    .replace(/\bstn\b/g, "station")
    .replace(/[^a-z0-9 ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

export function createLookups(raw: RawStatic): Lookups {
  const routes: RouteInfo[] = Object.entries(raw.routes)
    .map(([id, r]) => ({ id, short: r.short, long: r.long, color: r.color || FALLBACK_COLOR, text: r.text || "FFFFFF" }))
    .sort((a, b) => compareRoutes(a.short, b.short));
  const routeMap = new Map(routes.map((r) => [r.id, r]));

  const stops: StopInfo[] = raw.stops.map(([id, code, name, lat, lon]) => ({ id, code, name, lat, lon }));
  const stopMap = new Map(stops.map((s) => [s.id, s]));
  const searchIndex = stops.map((s) => ({ stop: s, text: normalize(s.name) }));

  return {
    routes,
    route: (id) => (id ? routeMap.get(id) : undefined),
    trip: (id) => {
      const t = id ? raw.trips[id] : undefined;
      return t ? { routeId: t[0], headsign: t[1] } : undefined;
    },
    stopById: (id) => stopMap.get(id),
    searchStops(query, limit = 12) {
      const q = query.trim();
      if (!q) return [];
      // Riders know the 5-digit number printed on the stop sign.
      if (/^\d+$/.test(q)) {
        return stops
          .filter((s) => s.code.startsWith(q))
          .sort((a, b) => a.code.localeCompare(b.code))
          .slice(0, limit);
      }
      const words = normalize(q).split(" ");
      return searchIndex
        .filter(({ text }) => words.every((w) => text.includes(w)))
        .sort((a, b) => Number(!a.text.startsWith(words[0])) - Number(!b.text.startsWith(words[0])) || a.text.localeCompare(b.text))
        .slice(0, limit)
        .map(({ stop }) => stop);
    },
  };
}

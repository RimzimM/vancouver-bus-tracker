import type { transit_realtime } from "gtfs-realtime-bindings";

/**
 * Synthetic feeds used until a TransLink API key is configured.
 * They reference the IDs in scripts/sample-gtfs.json (when the real static
 * data is loaded instead, sample buses simply show as unknown routes).
 */

type Feed = transit_realtime.IFeedMessage;

// Simple corridors (lat/lon pairs) for sample buses to move along.
const CORRIDORS: Record<string, Array<[number, number]>> = {
  broadway: [
    [49.2626, -123.0693],
    [49.2628, -123.1003],
    [49.2632, -123.115],
    [49.2634, -123.1388],
    [49.2641, -123.1855],
    [49.2676, -123.247],
  ],
  fortyfirst: [
    [49.2384, -123.0318],
    [49.2337, -123.1004],
    [49.2344, -123.1855],
    [49.2676, -123.247],
  ],
  hastings: [
    [49.2811, -123.0349],
    [49.2817, -123.0693],
    [49.2853, -123.114],
    [49.2788, -123.1302],
    [49.2676, -123.247],
  ],
};

const SAMPLE_BUSES: Array<{ id: string; trip: string; route: string; corridor: string; offset: number; reverse?: boolean }> = [
  { id: "9101", trip: "T99A", route: "R99", corridor: "broadway", offset: 0 },
  { id: "9102", trip: "T99C", route: "R99", corridor: "broadway", offset: 0.35 },
  { id: "9103", trip: "T99B", route: "R99", corridor: "broadway", offset: 0.6, reverse: true },
  { id: "4201", trip: "T4A", route: "R4", corridor: "fortyfirst", offset: 0.2 },
  { id: "4202", trip: "T4B", route: "R4", corridor: "fortyfirst", offset: 0.7, reverse: true },
  { id: "1401", trip: "T14A", route: "R14", corridor: "hastings", offset: 0.1 },
  { id: "1402", trip: "T14B", route: "R14", corridor: "hastings", offset: 0.55, reverse: true },
];

const LOOP_SECONDS = 40 * 60;

function along(points: Array<[number, number]>, t: number): [number, number] {
  const segs = points.length - 1;
  const x = Math.min(Math.max(t, 0), 0.9999) * segs;
  const i = Math.floor(x);
  const f = x - i;
  const [a, b] = [points[i], points[i + 1]];
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
}

export function samplePositions(now: number): Feed {
  const ts = Math.floor(now);
  return {
    header: { gtfsRealtimeVersion: "2.0", timestamp: ts },
    entity: SAMPLE_BUSES.map((b) => {
      let t = ((now / LOOP_SECONDS + b.offset) % 1 + 1) % 1;
      if (b.reverse) t = 1 - t;
      const [lat, lon] = along(CORRIDORS[b.corridor], t);
      return {
        id: b.id,
        vehicle: {
          trip: { tripId: b.trip, routeId: b.route },
          vehicle: { id: b.id, label: b.id },
          position: { latitude: lat, longitude: lon },
          timestamp: ts - 20,
        },
      };
    }),
  };
}

const STOP_SERVICE: Record<string, Array<{ trip: string; route: string; every: number; phase: number }>> = {
  S1: [{ trip: "T99A", route: "R99", every: 4, phase: 1 }, { trip: "T9A", route: "R9", every: 9, phase: 3 }],
  S2: [{ trip: "T99A", route: "R99", every: 4, phase: 2 }, { trip: "T14A", route: "R14", every: 8, phase: 5 }],
  S3: [{ trip: "T99A", route: "R99", every: 4, phase: 0 }],
  S4: [{ trip: "T99B", route: "R99", every: 4, phase: 3 }, { trip: "T4B", route: "R4", every: 7, phase: 1 }, { trip: "T25A", route: "R25", every: 12, phase: 6 }],
  S5: [{ trip: "T4A", route: "R4", every: 7, phase: 2 }],
  S6: [{ trip: "T14A", route: "R14", every: 8, phase: 4 }],
  S7: [{ trip: "T4A", route: "R4", every: 7, phase: 5 }],
  S8: [{ trip: "T99A", route: "R99", every: 4, phase: 1 }, { trip: "T9A", route: "R9", every: 9, phase: 7 }],
};

export function sampleTripUpdates(now: number): Feed {
  const entity: transit_realtime.IFeedEntity[] = [];
  const minute = Math.floor(now / 60);
  for (const [stopId, services] of Object.entries(STOP_SERVICE)) {
    for (const s of services) {
      for (let k = 0; k < 4; k++) {
        const nextMinute = minute + ((s.every - ((minute - s.phase) % s.every) + s.every) % s.every) + k * s.every;
        entity.push({
          id: `${stopId}-${s.trip}-${k}`,
          tripUpdate: {
            trip: { tripId: s.trip, routeId: s.route },
            stopTimeUpdate: [{ stopId, arrival: { time: nextMinute * 60 + 30, delay: (k % 3) * 60 } }],
          },
        });
      }
    }
  }
  return { header: { gtfsRealtimeVersion: "2.0", timestamp: Math.floor(now) }, entity };
}

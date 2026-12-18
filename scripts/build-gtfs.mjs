// Downloads TransLink's static GTFS feed (routes, stops, trips) and writes
// compact JSON lookups to src/generated/. Runs before `dev` and `build`.
//
// The real-time feeds only carry IDs; these lookups turn them into route
// numbers, destinations and stop names.
//
// If the download fails (no network), falls back to a small sample so the
// app still builds and runs.

import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { strFromU8, unzipSync } from "fflate";
import { parseCsv } from "./csv.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "src", "generated");
const SAMPLE = join(ROOT, "src", "lib", "sample-gtfs.json");
const URL = process.env.GTFS_STATIC_URL ?? "https://gtfs-static.translink.ca/gtfs/google_transit.zip";
const MAX_AGE_MS = 24 * 60 * 60 * 1000;

const force = process.argv.includes("--force");
const meta = join(OUT, "meta.json");

if (!force && existsSync(meta) && Date.now() - statSync(meta).mtimeMs < MAX_AGE_MS) {
  console.log("[gtfs] static data is less than a day old, skipping download");
  process.exit(0);
}

function build(files) {
  const routes = {};
  for (const r of parseCsv(files["routes.txt"])) {
    routes[r.route_id] = {
      short: r.route_short_name || r.route_long_name,
      long: r.route_long_name,
      color: r.route_color || "0060A9",
      text: r.route_text_color || "FFFFFF",
      type: Number(r.route_type),
    };
  }

  // [id, code, name, lat, lon] for boardable stops only
  const stops = parseCsv(files["stops.txt"])
    .filter((s) => !s.location_type || s.location_type === "0")
    .map((s) => [s.stop_id, s.stop_code, s.stop_name, Number(s.stop_lat), Number(s.stop_lon)]);

  // trip_id -> [route_id, headsign]
  const trips = {};
  for (const t of parseCsv(files["trips.txt"])) trips[t.trip_id] = [t.route_id, t.trip_headsign];

  return { routes, stops, trips };
}

async function download() {
  const res = await fetch(URL, { signal: AbortSignal.timeout(60_000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const zip = unzipSync(new Uint8Array(await res.arrayBuffer()), {
    filter: (f) => ["routes.txt", "stops.txt", "trips.txt"].includes(f.name),
  });
  return Object.fromEntries(Object.entries(zip).map(([k, v]) => [k, strFromU8(v)]));
}

let data;
let source;
try {
  data = build(await download());
  source = "translink";
  console.log(
    `[gtfs] downloaded: ${Object.keys(data.routes).length} routes, ${data.stops.length} stops, ${Object.keys(data.trips).length} trips`,
  );
} catch (err) {
  if (existsSync(meta) && !force) {
    console.warn(`[gtfs] download failed (${err.message}); keeping existing data`);
    process.exit(0);
  }
  console.warn(`[gtfs] download failed (${err.message}); using built-in sample data`);
  data = JSON.parse(readFileSync(SAMPLE, "utf8"));
  source = "sample";
}

mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, "routes.json"), JSON.stringify(data.routes));
writeFileSync(join(OUT, "stops.json"), JSON.stringify(data.stops));
writeFileSync(join(OUT, "trips.json"), JSON.stringify(data.trips));
writeFileSync(meta, JSON.stringify({ source, builtAt: new Date().toISOString() }));

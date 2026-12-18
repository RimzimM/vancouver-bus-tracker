import "server-only";
import GtfsRealtimeBindings from "gtfs-realtime-bindings";
import type { DataSource } from "../types";
import { FeedCache } from "./feedCache";
import { samplePositions, sampleTripUpdates } from "./sampleFeeds";

type Feed = GtfsRealtimeBindings.transit_realtime.IFeedMessage;

const BASE = "https://gtfsapi.translink.ca/v3";

/**
 * TransLink allows 1,000 requests per API key per day. With these refresh
 * intervals, even a server busy around the clock stays under the limit:
 *   positions every 150 s  -> 576 requests/day
 *   trip updates every 240 s -> 360 requests/day
 * Arrival countdowns keep ticking in the browser between refreshes.
 */
export const POSITIONS_TTL_S = 150;
export const TRIP_UPDATES_TTL_S = 240;

export const dataSource = (): DataSource => (process.env.TRANSLINK_API_KEY ? "live" : "sample");

async function fetchFeed(path: "gtfsposition" | "gtfsrealtime"): Promise<Feed> {
  const key = process.env.TRANSLINK_API_KEY;
  if (!key) throw new Error("TRANSLINK_API_KEY is not set");
  const res = await fetch(`${BASE}/${path}?apikey=${encodeURIComponent(key)}`, {
    cache: "no-store", // our own cache below controls the request rate
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`TransLink ${path} responded ${res.status}`);
  const buf = new Uint8Array(await res.arrayBuffer());
  return GtfsRealtimeBindings.transit_realtime.FeedMessage.decode(buf);
}

const positions = new FeedCache<Feed>(POSITIONS_TTL_S * 1000, () =>
  dataSource() === "live" ? fetchFeed("gtfsposition") : Promise.resolve(samplePositions(Date.now() / 1000)),
);

const tripUpdates = new FeedCache<Feed>(TRIP_UPDATES_TTL_S * 1000, () =>
  dataSource() === "live" ? fetchFeed("gtfsrealtime") : Promise.resolve(sampleTripUpdates(Date.now() / 1000)),
);

export async function getPositions() {
  const feed = await positions.get();
  return { feed, fetchedAt: new Date(positions.fetchedAt).toISOString() };
}

export async function getTripUpdates() {
  const feed = await tripUpdates.get();
  return { feed, fetchedAt: new Date(tripUpdates.fetchedAt).toISOString() };
}

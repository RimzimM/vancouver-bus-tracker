/**
 * @jest-environment node
 */
import GtfsRealtimeBindings from "gtfs-realtime-bindings";
import { createLookups } from "@/lib/lookups";
import { arrivalsForStop, toNumber, vehiclesFromFeed } from "@/lib/transform";

const { FeedMessage } = GtfsRealtimeBindings.transit_realtime;

const lookups = createLookups({
  routes: {
    R99: { short: "99", long: "B-Line", color: "F7941D", text: "000000", type: 3 },
    R4: { short: "R4", long: "41st", color: "0060A9", text: "FFFFFF", type: 3 },
  },
  stops: [["S1", "50001", "Stop one", 49, -123]],
  trips: { T1: ["R99", "UBC"], T2: ["R4", "Joyce Stn"], T3: ["R99", "Commercial-Broadway Stn"] },
});

/** Encode then decode, so tests see the same Long/number types as production. */
const roundTrip = (obj: object) => FeedMessage.decode(FeedMessage.encode(FeedMessage.fromObject(obj)).finish());

const NOW = 1_800_000_000;

describe("vehiclesFromFeed", () => {
  const feed = roundTrip({
    header: { gtfsRealtimeVersion: "2.0", timestamp: NOW },
    entity: [
      { id: "1", vehicle: { trip: { tripId: "T1" }, vehicle: { id: "9101", label: "9101" }, position: { latitude: 49.26, longitude: -123.1 }, timestamp: NOW - 30 } },
      { id: "2", vehicle: { trip: { tripId: "T2", routeId: "R4" }, vehicle: { id: "4201" }, position: { latitude: 49.23, longitude: -123.18, bearing: 90 } } },
      { id: "3", vehicle: { trip: { tripId: "T1" }, vehicle: { id: "no-position" } } },
    ],
  });

  it("joins positions with route and destination, using the trip when route is missing", () => {
    const vs = vehiclesFromFeed(feed, lookups);
    expect(vs).toHaveLength(2); // the one without a position is skipped
    expect(vs[0]).toMatchObject({ id: "9101", route: "99", headsign: "UBC", color: "F7941D", timestamp: NOW - 30 });
    expect(vs[0].lat).toBeCloseTo(49.26, 4);
  });

  it("falls back to the feed timestamp and keeps bearing", () => {
    const v = vehiclesFromFeed(feed, lookups)[1];
    expect(v).toMatchObject({ route: "R4", headsign: "Joyce Stn", bearing: 90, timestamp: NOW, label: "4201" });
  });

  it("filters to one route", () => {
    expect(vehiclesFromFeed(feed, lookups, "R4").map((v) => v.id)).toEqual(["4201"]);
  });
});

describe("arrivalsForStop", () => {
  const stu = (time: number, extra: object = {}) => ({ stopId: "S1", arrival: { time, delay: 120 }, ...extra });
  const feed = roundTrip({
    header: { gtfsRealtimeVersion: "2.0" },
    entity: [
      { id: "a", tripUpdate: { trip: { tripId: "T1" }, stopTimeUpdate: [stu(NOW + 600)] } },
      { id: "b", tripUpdate: { trip: { tripId: "T2" }, stopTimeUpdate: [stu(NOW + 120), { stopId: "OTHER", arrival: { time: NOW + 60 } }] } },
      { id: "c", tripUpdate: { trip: { tripId: "T3" }, stopTimeUpdate: [stu(NOW - 300)] } }, // already gone
      { id: "d", tripUpdate: { trip: { tripId: "T3" }, stopTimeUpdate: [stu(NOW + 200, { scheduleRelationship: "SKIPPED" })] } },
      { id: "e", tripUpdate: { trip: { tripId: "T1", scheduleRelationship: "CANCELED" }, stopTimeUpdate: [stu(NOW + 300)] } },
      { id: "f", tripUpdate: { trip: { tripId: "T3" }, stopTimeUpdate: [{ stopId: "S1", departure: { time: NOW + 900 } }] } },
    ],
  });

  it("lists upcoming buses at the stop, soonest first, with route and destination", () => {
    const a = arrivalsForStop(feed, "S1", lookups, NOW);
    expect(a.map((x) => [x.route, x.headsign, x.time - NOW])).toEqual([
      ["R4", "Joyce Stn", 120],
      ["99", "UBC", 600],
      ["99", "Commercial-Broadway Stn", 900], // departure used when arrival is missing
    ]);
    expect(a[0].delay).toBe(120);
    expect(a[2].delay).toBeNull();
  });

  it("respects the limit", () => {
    expect(arrivalsForStop(feed, "S1", lookups, NOW, { limit: 1 })).toHaveLength(1);
  });
});

describe("toNumber", () => {
  it("handles numbers, Longs and missing values", () => {
    expect(toNumber(5)).toBe(5);
    expect(toNumber({ toNumber: () => 7 })).toBe(7);
    expect(toNumber(undefined)).toBeNull();
  });
});

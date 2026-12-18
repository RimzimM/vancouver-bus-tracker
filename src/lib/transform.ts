import type { transit_realtime } from "gtfs-realtime-bindings";
import type { Lookups } from "./lookups";
import type { Arrival, Vehicle } from "./types";

type Feed = transit_realtime.IFeedMessage;

/**
 * protobufjs fills unset optional fields with defaults (0, "") from the
 * prototype, so "not sent" and "sent as 0" look the same. Check presence.
 */
export function has(msg: object | null | undefined, key: string): boolean {
  return msg != null && Object.prototype.hasOwnProperty.call(msg, key);
}

/** protobufjs returns 64-bit ints as Long objects; normalise to number. */
export function toNumber(v: number | { toNumber(): number } | null | undefined): number | null {
  if (v == null) return null;
  return typeof v === "number" ? v : v.toNumber();
}

/** Joins the vehicle-positions feed with route and trip names. */
export function vehiclesFromFeed(feed: Feed, lookups: Lookups, routeFilter?: string): Vehicle[] {
  const out: Vehicle[] = [];
  for (const e of feed.entity ?? []) {
    const v = e.vehicle;
    const pos = v?.position;
    if (!v || !pos || pos.latitude == null || pos.longitude == null) continue;

    const trip = lookups.trip(v.trip?.tripId);
    const routeId = v.trip?.routeId || trip?.routeId || "";
    const route = lookups.route(routeId);
    if (routeFilter && route?.id !== routeFilter) continue;

    out.push({
      id: v.vehicle?.id || e.id || "",
      label: v.vehicle?.label || v.vehicle?.id || "",
      routeId,
      route: route?.short ?? "?",
      color: route?.color ?? "6B7280",
      textColor: route?.text ?? "FFFFFF",
      headsign: trip?.headsign ?? "",
      lat: pos.latitude,
      lon: pos.longitude,
      bearing: has(pos, "bearing") ? (pos.bearing ?? null) : null,
      timestamp:
        (has(v, "timestamp") ? toNumber(v.timestamp as never) : null) ??
        (has(feed.header, "timestamp") ? toNumber(feed.header!.timestamp as never) : null) ??
        0,
    });
  }
  return out;
}

/**
 * Upcoming arrivals at one stop from the trip-updates feed.
 * Drops buses that left more than `graceSeconds` ago, and updates
 * TransLink marked as skipped.
 */
export function arrivalsForStop(
  feed: Feed,
  stopId: string,
  lookups: Lookups,
  now: number,
  { limit = 10, graceSeconds = 30 } = {},
): Arrival[] {
  const SKIPPED = 1; // StopTimeUpdate.ScheduleRelationship.SKIPPED
  const CANCELED = 3; // TripDescriptor.ScheduleRelationship.CANCELED
  const out: Arrival[] = [];

  for (const e of feed.entity ?? []) {
    const tu = e.tripUpdate;
    if (!tu || tu.trip?.scheduleRelationship === CANCELED) continue;

    for (const stu of tu.stopTimeUpdate ?? []) {
      if (stu.stopId !== stopId || stu.scheduleRelationship === SKIPPED) continue;
      const event = has(stu, "arrival") && has(stu.arrival, "time") ? stu.arrival : stu.departure;
      const time = has(event, "time") ? toNumber(event!.time as never) : null;
      if (time == null || time < now - graceSeconds) continue;

      const trip = lookups.trip(tu.trip?.tripId);
      const routeId = tu.trip?.routeId || trip?.routeId || "";
      const route = lookups.route(routeId);
      out.push({
        tripId: tu.trip?.tripId ?? "",
        routeId,
        route: route?.short ?? "?",
        color: route?.color ?? "6B7280",
        textColor: route?.text ?? "FFFFFF",
        headsign: trip?.headsign ?? "",
        time,
        delay: has(event, "delay") ? (event!.delay ?? null) : null,
      });
    }
  }

  return out.sort((a, b) => a.time - b.time).slice(0, limit);
}

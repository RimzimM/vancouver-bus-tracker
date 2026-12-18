/** Shapes shared by the API routes and the browser. */

export interface RouteInfo {
  id: string;
  short: string;
  long: string;
  color: string;
  text: string;
}

export interface StopInfo {
  id: string;
  code: string;
  name: string;
  lat: number;
  lon: number;
}

export interface Vehicle {
  id: string;
  label: string;
  routeId: string;
  route: string;
  color: string;
  textColor: string;
  headsign: string;
  lat: number;
  lon: number;
  bearing: number | null;
  /** When the bus reported this position (Unix seconds). */
  timestamp: number;
}

export interface Arrival {
  tripId: string;
  routeId: string;
  route: string;
  color: string;
  textColor: string;
  headsign: string;
  /** Predicted arrival (Unix seconds). */
  time: number;
  /** Seconds late (positive) or early (negative), when TransLink reports it. */
  delay: number | null;
}

export type DataSource = "live" | "sample";

export interface FeedMeta {
  source: DataSource;
  /** When this server last fetched from TransLink (ISO). */
  fetchedAt: string;
}

export interface VehiclesResponse extends FeedMeta {
  vehicles: Vehicle[];
}

export interface ArrivalsResponse extends FeedMeta {
  stop: StopInfo;
  arrivals: Arrival[];
}

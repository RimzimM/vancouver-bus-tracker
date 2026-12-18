import "server-only";
import { readFileSync } from "node:fs";
import path from "node:path";
import sampleJson from "../sample-gtfs.json";
import { createLookups, type Lookups, type RawStatic } from "../lookups";
import { dataSource } from "./feeds";

/**
 * Static GTFS lookups written at deploy time by scripts/build-gtfs.mjs.
 * Read from disk (not imported) so TypeScript never has to type-check
 * megabytes of JSON; next.config.ts ships these files with the server.
 */
const GENERATED = path.join(process.cwd(), "src", "generated");
const read = <T,>(file: string): T => JSON.parse(readFileSync(path.join(GENERATED, file), "utf8")) as T;

let real: Lookups | undefined;
const realLookups = () =>
  (real ??= createLookups({
    routes: read<RawStatic["routes"]>("routes.json"),
    stops: read<RawStatic["stops"]>("stops.json"),
    trips: read<RawStatic["trips"]>("trips.json"),
  }));

/** Matches the synthetic feeds used before an API key is configured. */
const sampleLookups: Lookups = createLookups(sampleJson as unknown as RawStatic);

/** Real TransLink data with a key; the self-consistent sample without one. */
export function lookups(): Lookups {
  return dataSource() === "live" ? realLookups() : sampleLookups;
}

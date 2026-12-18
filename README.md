# Vancouver Bus Tracker

Live TransLink buses on a map, plus countdowns to the next buses at any stop. Find a stop by the 5-digit number on the sign or by street name, save the stops you use, and follow a single route.

**Live:** https://vancouver-bus-tracker.vercel.app

Built with **Next.js 15, React 19, TypeScript, MapLibre GL, GTFS-realtime (protobuf) and Tailwind CSS**.

## Features

- **Live map** of every bus, coloured and labelled by route ([OpenFreeMap](https://openfreemap.org) vector tiles, no map API key)
- **Stop search** by stop number (prefix match) or by words in any order (`granville broadway`, `city hall station`)
- **Arrival countdowns** with clock times and "2 min late / on time" from TransLink's predictions; countdowns tick in the browser between data refreshes
- **Route view:** pick a route to see only its buses, zoom to them, and list each bus with its destination and when it last reported
- **Saved stops** kept in the browser
- **Accessible:** everything on the map is also available as lists; keyboard-operable tabs; countdowns have screen-reader text ("in 3 minutes")
- **Sample mode:** runs on simulated buses and arrivals until an API key is added, so the app is always demo-able

## How it works

```
Browser ── polls every 30 s ──► Next.js API routes ──► in-memory feed cache ──► TransLink GTFS-RT (protobuf)
                                   │                         (150 s / 240 s TTL)
                                   └── static lookups (routes, stops, trips) built from TransLink's GTFS zip at deploy time
```

- **Two kinds of data.** TransLink's real-time feeds (vehicle positions, trip updates) only carry IDs. `scripts/build-gtfs.mjs` downloads the weekly static GTFS zip at build time and writes compact lookups (route numbers and colours, 8,000+ stops, trip destinations) so the API can turn IDs into "99 to UBC" and stop names.
- **Staying inside the rate limit.** TransLink allows **1,000 requests per key per day**. A small TTL cache (`src/lib/server/feedCache.ts`) refreshes positions at most every 150 s and arrival predictions every 240 s, de-duplicates concurrent loads and serves the last good data if TransLink has a hiccup. Even busy around the clock, that's 936 requests a day, however many people are using the app.
- **Protobuf gotcha.** protobufjs fills unset optional fields with defaults, so a missing `delay` decodes as `0` ("on time") and a missing timestamp as 1970. `has()` in `src/lib/transform.ts` checks whether a field was actually sent; tests encode and decode real protobuf messages to cover it.

## Project structure

```
scripts/build-gtfs.mjs        downloads static GTFS, writes src/generated/*.json
scripts/csv.mjs               RFC 4180 CSV parser (tested with node:test)
src/app/api/vehicles          GET buses, ?route= to filter
src/app/api/stops             GET ?q= stop search
src/app/api/stops/[id]/arrivals  GET next buses at a stop
src/lib/server/feeds.ts       TransLink fetch + decode + cache, sample fallback
src/lib/transform.ts          pure: feed → vehicles / arrivals
src/lib/lookups.ts            pure: route sorting, stop search
src/components/               map, stop finder, route finder
```

## Run it locally

```bash
npm install
cp .env.example .env.local     # add your TransLink API key, or leave empty for sample mode
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm test` | 25 Jest tests (protobuf decoding, arrivals, cache, search, API routes, UI) + CSV parser tests |
| `npm run lint` / `npm run typecheck` | ESLint and TypeScript |
| `npm run gtfs` | Re-download TransLink's static GTFS now |

## Deploy

On Vercel, set `TRANSLINK_API_KEY` (free from [developer.translink.ca](https://developer.translink.ca)) and redeploy. Static GTFS is refreshed on every deploy; TransLink publishes a new file weekly, so redeploy after schedule changes (or add a weekly Vercel deploy hook).

## Data

Some of the data used in this product or service is provided by permission of TransLink. TransLink assumes no responsibility for the accuracy or currency of the Data used in this product or service. Map data © OpenStreetMap contributors, tiles by OpenFreeMap.

import { NextResponse } from "next/server";
import { dataSource, getPositions } from "@/lib/server/feeds";
import { lookups } from "@/lib/server/staticData";
import { vehiclesFromFeed } from "@/lib/transform";
import type { VehiclesResponse } from "@/lib/types";

export const dynamic = "force-dynamic";

/** GET /api/vehicles?route=<route id> — live bus positions, optionally for one route. */
export async function GET(request: Request) {
  const route = new URL(request.url).searchParams.get("route") || undefined;
  try {
    const { feed, fetchedAt } = await getPositions();
    const body: VehiclesResponse = {
      source: dataSource(),
      fetchedAt,
      vehicles: vehiclesFromFeed(feed, lookups(), route),
    };
    return NextResponse.json(body, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Live bus positions are unavailable right now." }, { status: 502 });
  }
}

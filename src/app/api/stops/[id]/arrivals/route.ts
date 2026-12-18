import { NextResponse } from "next/server";
import { dataSource, getTripUpdates } from "@/lib/server/feeds";
import { lookups } from "@/lib/server/staticData";
import { arrivalsForStop } from "@/lib/transform";
import type { ArrivalsResponse } from "@/lib/types";

export const dynamic = "force-dynamic";

/** GET /api/stops/<stop id>/arrivals — next buses at a stop. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const l = lookups();
  const stop = l.stopById(id);
  if (!stop) return NextResponse.json({ error: "Stop not found" }, { status: 404 });

  try {
    const { feed, fetchedAt } = await getTripUpdates();
    const body: ArrivalsResponse = {
      source: dataSource(),
      fetchedAt,
      stop,
      arrivals: arrivalsForStop(feed, id, l, Date.now() / 1000),
    };
    return NextResponse.json(body, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Arrival times are unavailable right now." }, { status: 502 });
  }
}

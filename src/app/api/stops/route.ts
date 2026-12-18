import { NextResponse } from "next/server";
import { lookups } from "@/lib/server/staticData";

/** GET /api/stops?q=<stop number or name> */
export async function GET(request: Request) {
  const q = (new URL(request.url).searchParams.get("q") ?? "").slice(0, 80);
  return NextResponse.json({ stops: lookups().searchStops(q) });
}

/**
 * @jest-environment node
 */
describe("API routes in sample mode (no API key)", () => {
  beforeAll(() => delete process.env.TRANSLINK_API_KEY);

  it("returns buses, optionally for one route", async () => {
    const { GET } = await import("@/app/api/vehicles/route");
    const all = await (await GET(new Request("http://x/api/vehicles"))).json();
    expect(all.source).toBe("sample");
    expect(all.vehicles.length).toBeGreaterThan(3);
    const r4 = await (await GET(new Request("http://x/api/vehicles?route=R4"))).json();
    expect(r4.vehicles.every((v: { route: string }) => v.route === "R4")).toBe(true);
  });

  it("searches stops", async () => {
    const { GET } = await import("@/app/api/stops/route");
    const body = await (await GET(new Request("http://x/api/stops?q=50002"))).json();
    expect(body.stops[0].name).toMatch(/Granville/);
  });

  it("returns future arrivals for a stop and 404 for an unknown stop", async () => {
    const { GET } = await import("@/app/api/stops/[id]/arrivals/route");
    const ok = await GET(new Request("http://x"), { params: Promise.resolve({ id: "S2" }) });
    const body = await ok.json();
    expect(body.stop.code).toBe("50002");
    expect(body.arrivals.length).toBeGreaterThan(0);
    expect(body.arrivals.every((a: { time: number }) => a.time >= Date.now() / 1000 - 30)).toBe(true);
    const missing = await GET(new Request("http://x"), { params: Promise.resolve({ id: "NOPE" }) });
    expect(missing.status).toBe(404);
  });
});

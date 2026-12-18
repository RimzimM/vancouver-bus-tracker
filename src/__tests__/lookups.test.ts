import { compareRoutes, createLookups, type RawStatic } from "@/lib/lookups";

const raw: RawStatic = {
  routes: {
    a: { short: "99", long: "B-Line", color: "F7941D", text: "000000", type: 3 },
    b: { short: "R4", long: "41st Ave", color: "", text: "", type: 3 },
    c: { short: "9", long: "Broadway", color: "0060A9", text: "FFFFFF", type: 3 },
    d: { short: "10", long: "Granville", color: "0060A9", text: "FFFFFF", type: 3 },
  },
  stops: [
    ["1", "50586", "Commercial-Broadway Stn @ Bay 1", 49.26, -123.07],
    ["2", "50001", "WB W Broadway @ Granville St", 49.26, -123.14],
    ["3", "50002", "Broadway-City Hall Stn @ Bay 2", 49.26, -123.11],
    ["4", "61234", "EB Hastings St @ Main St", 49.28, -123.1],
  ],
  trips: { t1: ["a", "UBC"] },
};

describe("lookups", () => {
  const l = createLookups(raw);

  it("sorts routes numerically, then lettered routes", () => {
    expect(l.routes.map((r) => r.short)).toEqual(["9", "10", "99", "R4"]);
    expect(compareRoutes("2", "10")).toBeLessThan(0);
  });

  it("fills in default colours", () => {
    expect(l.route("b")).toMatchObject({ color: "0060A9", text: "FFFFFF" });
  });

  it("finds stops by the number on the sign (prefix match)", () => {
    expect(l.searchStops("5000").map((s) => s.code)).toEqual(["50001", "50002"]);
    expect(l.searchStops("50586")[0].name).toMatch(/Commercial/);
  });

  it("finds stops by words in any order, ignoring case and 'Stn' vs 'Station'", () => {
    expect(l.searchStops("granville broadway").map((s) => s.id)).toEqual(["2"]);
    expect(l.searchStops("city hall station").map((s) => s.id)).toEqual(["3"]);
    expect(l.searchStops("  ")).toEqual([]);
  });

  it("ranks names that start with the search first", () => {
    expect(l.searchStops("broadway")[0].id).toBe("3");
  });

  it("looks up trips", () => {
    expect(l.trip("t1")).toEqual({ routeId: "a", headsign: "UBC" });
    expect(l.trip("nope")).toBeUndefined();
    expect(l.trip(null)).toBeUndefined();
  });
});

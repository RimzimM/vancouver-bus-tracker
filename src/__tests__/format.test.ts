import { ago, clockTime, delayLabel, minutesUntil, minutesUntilLong } from "@/lib/format";

describe("format", () => {
  const now = 1_800_000_000;
  it("counts down in whole minutes", () => {
    expect(minutesUntil(now + 30, now)).toBe("Now");
    expect(minutesUntil(now + 61, now)).toBe("1 min");
    expect(minutesUntil(now + 12 * 60 + 5, now)).toBe("12 min");
    expect(minutesUntilLong(now + 61, now)).toBe("in 1 minute");
    expect(minutesUntilLong(now + 180, now)).toBe("in 3 minutes");
    expect(minutesUntilLong(now - 10, now)).toBe("arriving now");
  });

  it("describes delays", () => {
    expect(delayLabel(null)).toBeNull();
    expect(delayLabel(20)).toBe("On time");
    expect(delayLabel(150)).toBe("3 min late");
    expect(delayLabel(-60)).toBe("1 min early");
  });

  it("says how old data is", () => {
    expect(ago(now - 3, now)).toBe("just now");
    expect(ago(now - 45, now)).toBe("45 s ago");
    expect(ago(now - 200, now)).toBe("3 min ago");
  });

  it("shows Vancouver local time", () => {
    // 2027-07-15 00:30 UTC is 5:30 p.m. the previous day in Vancouver (UTC-7)
    expect(clockTime(Date.UTC(2027, 6, 15, 0, 30) / 1000)).toMatch(/^5:30/);
  });
});

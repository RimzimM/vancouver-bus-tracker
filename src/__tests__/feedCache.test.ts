import { FeedCache } from "@/lib/server/feedCache";

describe("FeedCache", () => {
  let t = 0;
  const clock = () => t;
  beforeEach(() => (t = 0));

  it("reuses the value until the TTL passes", async () => {
    const load = jest.fn().mockResolvedValueOnce("a").mockResolvedValueOnce("b");
    const c = new FeedCache(1000, load, clock);
    expect(await c.get()).toBe("a");
    t = 999;
    expect(await c.get()).toBe("a");
    t = 1000;
    expect(await c.get()).toBe("b");
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("shares one upstream request between concurrent callers", async () => {
    let resolve!: (v: string) => void;
    const load = jest.fn(() => new Promise<string>((r) => (resolve = r)));
    const c = new FeedCache(1000, load, clock);
    const both = Promise.all([c.get(), c.get(), c.get()]);
    resolve("x");
    expect(await both).toEqual(["x", "x", "x"]);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("serves the last good value if a refresh fails", async () => {
    const load = jest.fn().mockResolvedValueOnce("good").mockRejectedValueOnce(new Error("503"));
    const c = new FeedCache(1000, load, clock);
    await c.get();
    t = 5000;
    expect(await c.get()).toBe("good");
  });

  it("throws when there is nothing cached yet", async () => {
    const c = new FeedCache(1000, () => Promise.reject(new Error("down")), clock);
    await expect(c.get()).rejects.toThrow("down");
  });
});

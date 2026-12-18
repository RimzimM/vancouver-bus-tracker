/**
 * A tiny TTL cache that also de-duplicates concurrent loads, so a burst of
 * visitors triggers at most one upstream request per feed per TTL.
 * If a refresh fails, the last good value is served instead of an error.
 */
export class FeedCache<T> {
  private value: T | undefined;
  private loadedAt = 0;
  private inflight: Promise<T> | null = null;

  constructor(
    private readonly ttlMs: number,
    private readonly load: () => Promise<T>,
    private readonly now: () => number = Date.now,
  ) {}

  get fetchedAt(): number {
    return this.loadedAt;
  }

  async get(): Promise<T> {
    if (this.value !== undefined && this.now() - this.loadedAt < this.ttlMs) return this.value;
    if (this.inflight) return this.inflight;

    this.inflight = this.load()
      .then((v) => {
        this.value = v;
        this.loadedAt = this.now();
        return v;
      })
      .catch((err) => {
        if (this.value !== undefined) return this.value; // serve stale
        throw err;
      })
      .finally(() => {
        this.inflight = null;
      });
    return this.inflight;
  }
}

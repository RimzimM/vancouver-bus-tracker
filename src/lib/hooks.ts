"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { StopInfo } from "./types";

/**
 * Fetches JSON from our own API and re-fetches on an interval while the tab
 * is visible. The server caches TransLink's feeds, so polling here is cheap.
 */
export function usePolling<T>(url: string | null, intervalMs = 30_000) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const urlRef = useRef(url);
  urlRef.current = url;

  const load = useCallback(async () => {
    const current = urlRef.current;
    if (!current) return;
    setLoading(true);
    try {
      const res = await fetch(current);
      const body = await res.json();
      if (urlRef.current !== current) return; // a newer request superseded this one
      if (!res.ok) throw new Error(body.error ?? `Request failed (${res.status})`);
      setData(body as T);
      setError(null);
    } catch (e) {
      if (urlRef.current === current) setError((e as Error).message);
    } finally {
      if (urlRef.current === current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    setData(null);
    setError(null);
    if (!url) return;
    void load();
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") void load();
    }, intervalMs);
    const onVisible = () => document.visibilityState === "visible" && void load();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [url, intervalMs, load]);

  return { data, error, loading, reload: load };
}

/** Current time in Unix seconds, ticking every `everyMs`. */
export function useNow(everyMs = 10_000): number {
  const [now, setNow] = useState(() => Date.now() / 1000);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now() / 1000), everyMs);
    return () => clearInterval(t);
  }, [everyMs]);
  return now;
}

const SAVED_KEY = "bus-tracker:saved-stops";

/** Favourite stops, kept in this browser only. */
export function useSavedStops() {
  const [saved, setSaved] = useState<StopInfo[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(SAVED_KEY);
      if (raw) setSaved(JSON.parse(raw));
    } catch {
      // storage blocked or corrupt: start empty
    }
  }, []);

  const persist = (next: StopInfo[]) => {
    setSaved(next);
    try {
      localStorage.setItem(SAVED_KEY, JSON.stringify(next));
    } catch {
      // storage unavailable: keep for this visit only
    }
  };

  const isSaved = (id: string) => saved.some((s) => s.id === id);
  const toggle = (stop: StopInfo) =>
    persist(isSaved(stop.id) ? saved.filter((s) => s.id !== stop.id) : [stop, ...saved].slice(0, 12));

  return { saved, isSaved, toggle };
}

/** Debounces a fast-changing value (e.g. search input). */
export function useDebounced<T>(value: T, ms = 250): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

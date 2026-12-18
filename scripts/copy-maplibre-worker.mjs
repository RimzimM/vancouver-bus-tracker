// MapLibre GL v6 runs map work in a module Web Worker that it locates relative
// to its own file. Bundlers don't serve that file, so copy it to /public and
// point MapLibre at it with setWorkerUrl (see src/components/BusMap.tsx).
import { copyFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = join(dirname(require.resolve("maplibre-gl/package.json")), "dist", "maplibre-gl-worker.mjs");
mkdirSync(join(root, "public"), { recursive: true });
copyFileSync(src, join(root, "public", "maplibre-gl-worker.mjs"));
console.log("[maplibre] worker copied to public/");

import { BusTracker } from "@/components/BusTracker";
import { dataSource } from "@/lib/server/feeds";
import { lookups } from "@/lib/server/staticData";

export const dynamic = "force-dynamic";

export default function Home() {
  const source = dataSource();
  return (
    <div className="flex h-dvh flex-col">
      <header className="flex items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 py-3">
        <div className="flex items-center gap-3">
          <span aria-hidden="true" className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-700 text-lg text-white">
            🚌
          </span>
          <div>
            <h1 className="text-lg font-bold leading-tight text-slate-900">Vancouver Bus Tracker</h1>
            <p className="text-xs text-slate-500">Live TransLink buses and arrival times</p>
          </div>
        </div>
        <a
          href="https://github.com/RimzimM/vancouver-bus-tracker"
          className="text-sm text-slate-600 underline-offset-2 hover:text-slate-900 hover:underline"
        >
          Source
        </a>
      </header>

      <main id="main" className="flex min-h-0 flex-1 flex-col">
        <BusTracker routes={lookups().routes} source={source} />
      </main>

      <footer className="border-t border-slate-200 bg-white px-4 py-2 text-[11px] leading-snug text-slate-500">
        Some of the data used in this product or service is provided by permission of TransLink. TransLink assumes no
        responsibility for the accuracy or currency of the Data used in this product or service. Map ©{" "}
        <a className="underline" href="https://openfreemap.org">OpenFreeMap</a>,{" "}
        <a className="underline" href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>. Built by{" "}
        <a className="underline" href="https://rimzim-dev.vercel.app">Rimzim Maliwal</a>.
      </footer>
    </div>
  );
}

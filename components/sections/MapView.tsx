"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, motion } from "framer-motion";
import { Search, X, Maximize2, List, Thermometer, Users } from "lucide-react";
import { busStops, StopStatus } from "@/lib/mockData";
import { drift, waitingAt } from "@/lib/smartStop";
import { EASE_OUT, SimTag, useNav, useTick } from "@/components/live";
import StopDetail, { statusMeta } from "@/components/stop/StopDetail";
import type { MapLayer } from "@/components/StopMap";

const StopMap = dynamic(() => import("@/components/StopMap"), {
  ssr: false,
  loading: () => (
    <div className="absolute inset-0 flex items-center justify-center bg-[#f5f7fa]" role="status">
      <p className="text-sm text-slate-600">Carregant el mapa de parades…</p>
    </div>
  ),
});

const layers: { id: MapLayer; label: string; short: string }[] = [
  { id: "status", label: "Estat", short: "Estat" },
  { id: "people", label: "Persones esperant", short: "Persones" },
  { id: "temp", label: "Temperatura", short: "Temp." },
];

const filters: { id: StopStatus | "all"; label: string }[] = [
  { id: "all", label: "Totes" },
  { id: "online", label: "En línia" },
  { id: "warning", label: "Avís" },
  { id: "offline", label: "Fora de línia" },
  { id: "maintenance", label: "Manteniment" },
];

function useIsDesktop() {
  const [desktop, setDesktop] = useState(true);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const update = () => setDesktop(mq.matches);
    const first = setTimeout(update, 0);
    mq.addEventListener("change", update);
    return () => {
      clearTimeout(first);
      mq.removeEventListener("change", update);
    };
  }, []);
  return desktop;
}

export default function MapView() {
  const { stopId } = useNav();
  const tick = useTick(3000);
  const desktop = useIsDesktop();
  const [selectedId, setSelectedId] = useState<string | null>(stopId);
  const [filter, setFilter] = useState<StopStatus | "all">("all");
  const [query, setQuery] = useState("");
  const [layer, setLayer] = useState<MapLayer>("status");
  const [listOpen, setListOpen] = useState(false);
  const [reset, setReset] = useState(0);

  const q = query.trim().toLowerCase();
  const visible = busStops.filter(
    (s) =>
      (filter === "all" || s.status === filter) &&
      (!q || `${s.name} ${s.municipality} ${s.code}`.toLowerCase().includes(q))
  );
  const selected = busStops.find((s) => s.id === selectedId) ?? null;
  const count = (st: StopStatus) => busStops.filter((s) => s.status === st).length;

  // Sensor layers change with time; the status layer does not, so it ignores the tick
  const layerTick = layer === "status" ? 0 : tick;
  const values = useMemo(() => {
    const out: Record<string, string | null> = {};
    for (const s of busStops) {
      if (s.status === "offline") out[s.id] = null;
      else if (layer === "people") {
        const n = waitingAt(s.id, layerTick);
        out[s.id] = n === null ? null : String(n);
      } else if (layer === "temp") {
        out[s.id] = `${drift(s.temperature, 0.6, Number(s.id.slice(-3)), layerTick).toFixed(0)}°`;
      }
    }
    return out;
  }, [layer, layerTick]);

  const LIST_W = 320;
  const PANEL_W = 400;
  const leftInset = desktop ? LIST_W + 24 : 0;
  const rightInset = desktop && selected ? PANEL_W + 24 : 0;

  const list = (
    <div className="flex flex-col h-full">
      <div className="p-3 border-b border-slate-100 space-y-2.5">
        <div className="relative">
          <label htmlFor="stop-search" className="sr-only">Cerca una parada</label>
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" aria-hidden="true" />
          <input
            id="stop-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cerca per nom, municipi o codi"
            className="w-full h-10 rounded-lg border border-slate-300 bg-white pl-9 pr-9 text-sm text-slate-800 placeholder:text-slate-500"
          />
          {query && (
            <button
              onClick={() => setQuery("")}
              aria-label="Esborrar la cerca"
              className="absolute right-1 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-md hover:bg-slate-100"
            >
              <X className="w-4 h-4 text-slate-500" aria-hidden="true" />
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-1" role="group" aria-label="Filtrar per estat">
          {filters.map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              aria-pressed={filter === f.id}
              className={`press h-8 px-2.5 rounded-md text-xs font-bold border inline-flex items-center gap-1.5 ${
                filter === f.id ? "bg-etra text-white border-etra" : "bg-white text-slate-700 border-slate-200 hover:border-blue-300"
              }`}
            >
              {f.id !== "all" && (
                <span className="w-2 h-2 rounded-full" style={{ background: statusMeta[f.id].dot }} aria-hidden="true" />
              )}
              {f.label}
              <span className={filter === f.id ? "text-blue-200" : "text-slate-500"}>
                {f.id === "all" ? busStops.length : count(f.id)}
              </span>
            </button>
          ))}
        </div>
      </div>

      <ul className="flex-1 overflow-y-auto p-2 space-y-1" aria-label="Parades">
        {visible.length === 0 && (
          <li className="p-4 text-sm text-slate-700">
            Cap parada coincideix amb la cerca.{" "}
            <button
              onClick={() => {
                setQuery("");
                setFilter("all");
              }}
              className="font-bold text-etra underline"
            >
              Mostrar-les totes
            </button>
          </li>
        )}
        {visible.map((s) => {
          const sel = s.id === selectedId;
          const offline = s.status === "offline";
          const temp = drift(s.temperature, 0.6, Number(s.id.slice(-3)), tick);
          const people = waitingAt(s.id, tick);
          return (
            <li key={s.id}>
              <button
                onClick={() => {
                  setSelectedId(s.id);
                  setListOpen(false);
                }}
                aria-current={sel ? "true" : undefined}
                className={`w-full text-left rounded-lg px-3 py-2.5 flex items-center gap-3 transition-colors ${
                  sel ? "bg-blue-50 ring-1 ring-blue-200" : "hover:bg-slate-50"
                }`}
              >
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: statusMeta[s.status].dot }} aria-hidden="true" />
                <span className="flex-1 min-w-0">
                  <span className={`block text-sm truncate ${sel ? "font-extrabold text-etra" : "font-bold text-slate-800"}`}>{s.name}</span>
                  <span className="block text-xs text-slate-500 truncate">
                    {statusMeta[s.status].label} · {s.municipality}
                  </span>
                </span>
                <span className="flex flex-col items-end gap-0.5 text-xs font-bold text-slate-700 tabular-nums shrink-0">
                  {offline ? (
                    <span className="text-slate-400">sense dades</span>
                  ) : (
                    <>
                      <span className="inline-flex items-center gap-1">
                        <Thermometer className="w-3 h-3 text-slate-400" aria-hidden="true" />
                        {temp.toFixed(0)}°
                      </span>
                      {people !== null && (
                        <span className="inline-flex items-center gap-1">
                          <Users className="w-3 h-3 text-slate-400" aria-hidden="true" />
                          {people}
                        </span>
                      )}
                    </>
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <div className="p-2 border-t border-slate-100">
        <button
          onClick={() => {
            setSelectedId(null);
            setReset((r) => r + 1);
            setListOpen(false);
          }}
          className="press w-full h-10 rounded-lg text-sm font-bold text-etra hover:bg-blue-50 inline-flex items-center justify-center gap-2"
        >
          <Maximize2 className="w-4 h-4" aria-hidden="true" />
          Veure tota la xarxa
        </button>
      </div>
    </div>
  );

  return (
    <div
      className="relative rounded-2xl border border-slate-200 overflow-hidden bg-[#f5f7fa]"
      style={{ height: "calc(100vh - 140px)", minHeight: 540 }}
    >
      <StopMap
        stops={visible}
        allStops={busStops}
        selectedId={selectedId}
        onSelect={setSelectedId}
        layer={layer}
        values={values}
        leftInset={leftInset}
        rightInset={rightInset}
        resetSignal={reset}
      />

      {/* Stop list: floating panel on desktop, sheet on mobile */}
      {desktop ? (
        <aside
          className="absolute top-3 left-3 bottom-3 z-10 bg-white/95 backdrop-blur rounded-xl border border-slate-200 shadow-lg overflow-hidden"
          style={{ width: LIST_W }}
          aria-label="Llista de parades"
        >
          {list}
        </aside>
      ) : (
        <>
          <button
            onClick={() => setListOpen(true)}
            className="press absolute top-3 left-3 z-10 h-10 px-3 rounded-lg bg-white border border-slate-200 shadow text-sm font-bold text-slate-800 inline-flex items-center gap-2"
          >
            <List className="w-4 h-4" aria-hidden="true" />
            Parades ({visible.length})
          </button>
          <AnimatePresence>
            {listOpen && (
              <motion.aside
                initial={{ opacity: 0, transform: "translateY(12px)" }}
                animate={{ opacity: 1, transform: "translateY(0px)" }}
                exit={{ opacity: 0, transform: "translateY(12px)", transition: { duration: 0.15 } }}
                transition={{ duration: 0.25, ease: EASE_OUT }}
                className="absolute inset-0 z-30 bg-white flex flex-col"
                aria-label="Llista de parades"
              >
                <div className="flex items-center justify-between px-3 pt-3">
                  <p className="font-extrabold text-slate-900">Parades</p>
                  <button
                    onClick={() => setListOpen(false)}
                    aria-label="Tancar la llista"
                    className="w-10 h-10 flex items-center justify-center rounded-lg hover:bg-slate-100"
                  >
                    <X className="w-5 h-5 text-slate-600" aria-hidden="true" />
                  </button>
                </div>
                {list}
              </motion.aside>
            )}
          </AnimatePresence>
        </>
      )}

      {/* Layer switch */}
      <div
        role="group"
        aria-label="Què mostren els marcadors"
        className="absolute z-10 top-3 inline-flex rounded-lg border border-slate-200 bg-white p-1 shadow"
        style={{ left: desktop ? LIST_W + 24 : undefined, right: desktop ? undefined : 12 }}
      >
        {layers.map((l) => (
          <button
            key={l.id}
            onClick={() => setLayer(l.id)}
            aria-pressed={layer === l.id}
            className={`relative h-8 px-3 rounded-md text-sm font-bold transition-colors ${
              layer === l.id ? "text-white" : "text-slate-600 hover:text-etra"
            }`}
          >
            {layer === l.id && (
              <motion.span layoutId="map-layer" className="absolute inset-0 rounded-md bg-etra" transition={{ type: "spring", duration: 0.3, bounce: 0.1 }} />
            )}
            <span className="relative">{desktop && !selected ? l.label : l.short}</span>
          </button>
        ))}
      </div>

      {/* Legend follows the active layer */}
      <div
        className="absolute z-10 bottom-3 bg-white rounded-xl border border-slate-200 shadow px-3 py-2.5 max-w-[15rem]"
        style={{ left: desktop ? LIST_W + 24 : 12 }}
      >
        {layer === "status" ? (
          <ul className="grid grid-cols-2 gap-x-3 gap-y-1">
            {(Object.keys(statusMeta) as StopStatus[]).map((s) => (
              <li key={s} className="flex items-center gap-1.5 text-xs text-slate-700">
                <span className="w-2.5 h-2.5 rounded-full" style={{ background: statusMeta[s].dot }} aria-hidden="true" />
                {statusMeta[s].label}
              </li>
            ))}
          </ul>
        ) : (
          <div className="space-y-1 text-xs text-slate-700">
            <p>{layer === "people" ? "Recompte de la càmera, cada 3 s." : "Sensor integrat a cada pantalla."}</p>
            <p className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-slate-400" aria-hidden="true" />
              {layer === "people" ? "Sense càmera o fora de línia" : "Fora de línia"}
            </p>
            {layer === "people" && <SimTag>Pilot simulat</SimTag>}
          </div>
        )}
      </div>

      {/* Stop file: sensors, screen, device, incidents */}
      <AnimatePresence>
        {selected && (
          <motion.div
            key="detail"
            initial={{ opacity: 0, transform: "translateX(24px)" }}
            animate={{ opacity: 1, transform: "translateX(0px)" }}
            exit={{ opacity: 0, transform: "translateX(24px)", transition: { duration: 0.15 } }}
            transition={{ duration: 0.3, ease: EASE_OUT }}
            className="absolute z-20 inset-0 md:inset-auto md:top-3 md:right-3 md:bottom-3 md:rounded-xl overflow-hidden border border-slate-200 shadow-xl"
            style={desktop ? { width: PANEL_W } : undefined}
            role="dialog"
            aria-label={`Fitxa de ${selected.name}`}
          >
            <StopDetail key={selected.id} stop={selected} tick={tick} context="map" onClose={() => setSelectedId(null)} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

"use client";

import { useState, useEffect, useMemo } from "react";
import dynamic from "next/dynamic";
import { motion, AnimatePresence } from "framer-motion";
import {
  Wifi,
  WifiOff,
  AlertTriangle,
  Wrench,
  Signal,
  Battery,
  RefreshCw,
  X,
  FileEdit,
  Activity,
  Zap,
  Thermometer,
  Droplets,
  Users,
} from "lucide-react";
import { busStops, BusStop, StopStatus } from "@/lib/mockData";
import { drift, profileFor, waitingAt } from "@/lib/smartStop";
import { AnimatedNumber, SimTag, useNav, useTick } from "@/components/live";
import type { MapLayer } from "@/components/LeafletMap";

// ─── Status config ─────────────────────────────────────────────────────────────

const statusConfig: Record<
  StopStatus,
  {
    color: string;
    bg: string;
    border: string;
    label: string;
    icon: React.ElementType;
    dot: string;
    markerColor: string;
  }
> = {
  online: {
    color: "text-green-700",
    bg: "bg-green-50",
    border: "border-green-200",
    label: "En línia",
    icon: Wifi,
    dot: "bg-green-500",
    markerColor: "#16a34a",
  },
  warning: {
    color: "text-amber-700",
    bg: "bg-amber-50",
    border: "border-amber-200",
    label: "Avís",
    icon: AlertTriangle,
    dot: "bg-amber-400",
    markerColor: "#d97706",
  },
  offline: {
    color: "text-red-700",
    bg: "bg-red-50",
    border: "border-red-200",
    label: "Fora de línia",
    icon: WifiOff,
    dot: "bg-red-500",
    markerColor: "#dc2626",
  },
  maintenance: {
    color: "text-indigo-700",
    bg: "bg-indigo-50",
    border: "border-indigo-200",
    label: "Manteniment",
    icon: Wrench,
    dot: "bg-indigo-400",
    markerColor: "#6366f1",
  },
};

// ─── Side panel ────────────────────────────────────────────────────────────────

function StopPanel({ stop, onClose, tick }: { stop: BusStop; onClose: () => void; tick: number }) {
  const cfg = statusConfig[stop.status];
  const StatusIcon = cfg.icon;
  const { navigate } = useNav();
  const profile = profileFor(stop.id);
  const seed = Number(stop.id.slice(-3));
  const waiting = waitingAt(stop.id, tick);
  const offline = stop.status === "offline";

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <motion.div
      initial={{ opacity: 0, transform: "translateX(24px)" }}
      animate={{ opacity: 1, transform: "translateX(0px)" }}
      exit={{ opacity: 0, transform: "translateX(24px)", transition: { duration: 0.15 } }}
      transition={{ duration: 0.28, ease: [0.23, 1, 0.32, 1] }}
      className="absolute top-0 right-0 bottom-0 w-full sm:w-80 bg-white border-l border-slate-200 shadow-xl z-[1000] flex flex-col overflow-y-auto"
      role="dialog"
      aria-label={`Detall de ${stop.name}`}
    >
      {/* Header */}
      <div className="bg-etra px-5 py-4 flex items-start justify-between shrink-0">
        <div>
          <p className="text-blue-200 text-xs font-semibold mb-0.5">
            {stop.displayId} · {stop.code}
          </p>
          <h3 className="text-white font-extrabold text-lg leading-tight">
            {stop.name}
          </h3>
          <p className="text-blue-200 text-xs mt-1">{stop.location}</p>
        </div>
        <button
          onClick={onClose}
          aria-label="Tancar el detall"
          className="press w-10 h-10 flex items-center justify-center rounded-lg bg-white/15 hover:bg-white/25"
        >
          <X className="w-4 h-4 text-white" aria-hidden="true" />
        </button>
      </div>

      <div className="flex-1 p-5 space-y-4">
        {/* Status */}
        <div
          className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg ${cfg.bg} ${cfg.border} border text-sm font-bold ${cfg.color}`}
        >
          <StatusIcon className="w-3.5 h-3.5" aria-hidden="true" />
          {cfg.label}
        </div>

        {/* Live sensors */}
        <div className="rounded-xl border border-slate-200 p-3">
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs font-bold text-slate-600">Sensors ara</p>
            {waiting !== null && !offline && <SimTag>Pilot</SimTag>}
          </div>
          {offline ? (
            <p className="text-sm text-slate-600">Sense lectures: la pantalla no respon.</p>
          ) : (
            <div className="grid grid-cols-3 gap-2 text-center">
              <div>
                <Thermometer className="w-4 h-4 mx-auto text-slate-500" aria-hidden="true" />
                <p className="text-base font-extrabold text-slate-900">
                  <AnimatedNumber value={drift(stop.temperature, 0.6, seed, tick)} decimals={1} />°
                </p>
                <p className="text-[11px] text-slate-500">Temp.</p>
              </div>
              <div>
                <Droplets className="w-4 h-4 mx-auto text-slate-500" aria-hidden="true" />
                <p className="text-base font-extrabold text-slate-900">
                  <AnimatedNumber value={drift(profile.humidity, 2, seed + 50, tick)} />%
                </p>
                <p className="text-[11px] text-slate-500">Humitat</p>
              </div>
              <div>
                <Users className="w-4 h-4 mx-auto text-slate-500" aria-hidden="true" />
                <p className="text-base font-extrabold text-slate-900">
                  {waiting !== null ? <AnimatedNumber value={waiting} /> : <span className="text-slate-400">–</span>}
                </p>
                <p className="text-[11px] text-slate-500">{waiting !== null ? "Esperant" : "Sense càmera"}</p>
              </div>
            </div>
          )}
        </div>

        {/* Metrics */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-slate-50 rounded-xl p-3">
            <div className="flex items-center gap-1.5 mb-1">
              <RefreshCw className="w-3 h-3 text-slate-400" />
              <p className="text-xs text-slate-500">Última sync</p>
            </div>
            <p className="text-sm font-semibold text-slate-800">
              {stop.lastSync}
            </p>
          </div>
          <div className="bg-slate-50 rounded-xl p-3">
            <div className="flex items-center gap-1.5 mb-1">
              <Signal className="w-3 h-3 text-slate-400" />
              <p className="text-xs text-slate-500">Senyal</p>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="flex-1 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    stop.signal > 70
                      ? "bg-green-500"
                      : stop.signal > 40
                      ? "bg-amber-400"
                      : "bg-red-500"
                  }`}
                  style={{ width: `${stop.signal}%` }}
                />
              </div>
              <span className="text-xs font-semibold text-slate-700">
                {stop.signal}%
              </span>
            </div>
          </div>
          <div className="bg-slate-50 rounded-xl p-3">
            <div className="flex items-center gap-1.5 mb-1">
              <Zap className="w-3 h-3 text-slate-400" />
              <p className="text-xs text-slate-500">Alimentació</p>
            </div>
            <p className="text-sm font-semibold text-slate-800">
              {stop.powerSource === "mains"
                ? "Xarxa elèctrica"
                : stop.powerSource === "solar"
                ? "Solar"
                : "Bateria"}
            </p>
          </div>
          <div className="bg-slate-50 rounded-xl p-3">
            <div className="flex items-center gap-1.5 mb-1">
              <Battery className="w-3 h-3 text-slate-400" />
              <p className="text-xs text-slate-500">Bateria</p>
            </div>
            <p className="text-sm font-semibold text-slate-800">
              {stop.battery !== null ? `${stop.battery}%` : "No en té (xarxa)"}
            </p>
          </div>
        </div>

        {/* Content */}
        <div className="bg-blue-50 rounded-xl p-3 border border-blue-100">
          <p className="text-xs text-blue-600 font-medium mb-1">
            Contingut actual
          </p>
          <p className="text-sm text-blue-900">
            {stop.currentContent || "Sense contingut actiu"}
          </p>
        </div>

        {/* Lines */}
        {stop.lines.length > 0 && (
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">
              Línies en servei
            </p>
            <div className="space-y-1.5">
              {stop.lines.map((line, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between bg-slate-50 rounded-lg px-3 py-2"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-white bg-[#002E5F] px-1.5 py-0.5 rounded min-w-[2rem] text-center">
                      {line.line}
                    </span>
                    <span className="text-sm text-slate-700">
                      {line.destination}
                    </span>
                  </div>
                  <span className="text-xs font-semibold text-[#002E5F] bg-blue-50 px-2 py-0.5 rounded-full border border-blue-100">
                    {line.minutes} min
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Campaign */}
        {stop.campaign && (
          <div className="bg-indigo-50 rounded-xl p-3 border border-indigo-100">
            <p className="text-xs text-indigo-600 font-medium mb-0.5">
              Campanya activa
            </p>
            <p className="text-sm text-indigo-900">{stop.campaign}</p>
          </div>
        )}

        {/* Incident */}
        {stop.incident && (
          <div className="bg-red-50 rounded-xl p-3 border border-red-100">
            <p className="text-xs text-red-600 font-medium mb-0.5">
              Incidència
            </p>
            <p className="text-sm text-red-900">{stop.incident}</p>
          </div>
        )}

        <div className="text-xs text-slate-400 flex gap-3">
          <span>Firmware: {stop.firmware}</span>
          <span>Àrea: {stop.area}</span>
        </div>
      </div>

      {/* Actions */}
      <div className="p-4 border-t border-slate-100 space-y-2 shrink-0">
        <button
          onClick={() => navigate("content")}
          className="press w-full h-11 flex items-center justify-center gap-2 bg-etra text-white rounded-lg text-sm font-bold hover:bg-etra-dark"
        >
          <FileEdit className="w-4 h-4" aria-hidden="true" />
          Publicar contingut aquí
        </button>
        <button
          onClick={() => navigate("smart", stop.id)}
          className="press w-full h-11 flex items-center justify-center gap-2 border border-slate-300 text-slate-700 rounded-lg text-sm font-bold hover:bg-slate-50"
        >
          <Activity className="w-4 h-4" aria-hidden="true" />
          Sensors de la parada
        </button>
      </div>
    </motion.div>
  );
}

// ─── Leaflet map (dynamically imported, no SSR) ────────────────────────────────

const LeafletMap = dynamic(() => import("@/components/LeafletMap"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center bg-[#EDF2F7]">
      <div className="flex flex-col items-center gap-3" role="status">
        <div className="w-8 h-8 border-2 border-[#002E5F] border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-slate-600">Carregant el mapa de parades…</p>
      </div>
    </div>
  ),
});

// ─── Filter bar ────────────────────────────────────────────────────────────────

const filters: { status: StopStatus | "all"; label: string }[] = [
  { status: "all", label: "Totes" },
  { status: "online", label: "En línia" },
  { status: "warning", label: "Avís" },
  { status: "offline", label: "Fora de línia" },
  { status: "maintenance", label: "Manteniment" },
];

// ─── Main component ────────────────────────────────────────────────────────────

const layers: { id: MapLayer; label: string }[] = [
  { id: "status", label: "Estat del dispositiu" },
  { id: "people", label: "Persones esperant" },
  { id: "temp", label: "Temperatura" },
];

export default function MapView() {
  const { stopId } = useNav();
  const [picked, setSelected] = useState<BusStop | null>(
    () => busStops.find((s) => s.id === stopId) ?? null
  );
  const [filter, setFilter] = useState<StopStatus | "all">("all");
  const [layer, setLayer] = useState<MapLayer>("status");
  const tick = useTick(3000);

  // Labels for the sensor layers; null = the stop has no such sensor or is not reporting
  // The status layer does not change over time, so it ignores the tick (keeps the ring animation steady)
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

  const visible =
    filter === "all" ? busStops : busStops.filter((s) => s.status === filter);

  const counts = {
    online: busStops.filter((s) => s.status === "online").length,
    warning: busStops.filter((s) => s.status === "warning").length,
    offline: busStops.filter((s) => s.status === "offline").length,
    maintenance: busStops.filter((s) => s.status === "maintenance").length,
  };

  // A stop hidden by the filter is not shown as selected
  const selected = picked && (filter === "all" || picked.status === filter) ? picked : null;

  return (
    <div className="space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center gap-3">
        {/* Layer: what the markers show */}
        <div role="group" aria-label="Capa del mapa" className="inline-flex self-start rounded-lg border border-slate-300 bg-white p-1">
          {layers.map((l) => (
            <button
              key={l.id}
              onClick={() => setLayer(l.id)}
              aria-pressed={layer === l.id}
              className={`relative h-9 px-3 rounded-md text-sm font-bold transition-colors ${
                layer === l.id ? "text-white" : "text-slate-600 hover:text-etra"
              }`}
            >
              {layer === l.id && (
                <motion.span
                  layoutId="map-layer"
                  className="absolute inset-0 rounded-md bg-etra"
                  transition={{ type: "spring", duration: 0.3, bounce: 0.1 }}
                />
              )}
              <span className="relative">{l.label}</span>
            </button>
          ))}
        </div>

        {/* Status filter */}
        <div className="flex items-center gap-1.5 flex-wrap lg:ml-auto" role="group" aria-label="Filtrar per estat">
          {filters.map((f) => (
            <button
              key={f.status}
              onClick={() => setFilter(f.status)}
              aria-pressed={filter === f.status}
              className={`press h-9 px-3 rounded-lg text-sm font-semibold border ${
                filter === f.status
                  ? "bg-blue-50 text-etra border-blue-200"
                  : "bg-white text-slate-600 border-slate-200 hover:border-blue-200 hover:text-etra"
              }`}
            >
              {f.label}
              {f.status !== "all" && (
                <span className="ml-1 tabular-nums text-slate-500">
                  {counts[f.status as StopStatus]}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Map container */}
      <div
        className="etra-map bg-white rounded-2xl border border-slate-200 overflow-hidden relative"
        style={{ height: "calc(100vh - 230px)", minHeight: 460 }}
      >
        <LeafletMap
          stops={visible}
          selected={selected}
          onSelect={setSelected}
          layer={layer}
          values={values}
        />

        {visible.length === 0 && (
          <div className="absolute inset-0 z-[998] flex items-center justify-center pointer-events-none">
            <p className="bg-white rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-700 shadow-sm pointer-events-auto">
              Cap parada en aquest estat.{" "}
              <button onClick={() => setFilter("all")} className="font-bold text-etra underline">
                Mostrar-les totes
              </button>
            </p>
          </div>
        )}

        {/* Side panel */}
        <AnimatePresence>
          {selected && (
            <StopPanel stop={selected} tick={tick} onClose={() => setSelected(null)} />
          )}
        </AnimatePresence>

        {/* Legend follows the active layer */}
        <div className="absolute bottom-4 left-4 bg-white rounded-xl border border-slate-200 p-3 shadow-sm z-[999] max-w-[14rem]">
          <p className="text-xs font-bold text-slate-700 mb-2">
            {layers.find((l) => l.id === layer)?.label}
          </p>
          {layer === "status" ? (
            (["online", "warning", "offline", "maintenance"] as StopStatus[]).map((s) => {
              const cfg = statusConfig[s];
              return (
                <div key={s} className="flex items-center gap-2 mb-1 last:mb-0">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: cfg.markerColor }} />
                  <span className="text-xs text-slate-700">{cfg.label}</span>
                </div>
              );
            })
          ) : layer === "people" ? (
            <div className="space-y-1">
              <p className="text-xs text-slate-700">Recompte de la càmera, cada 3 s.</p>
              <p className="text-xs text-slate-700 flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-slate-400 shrink-0" aria-hidden="true" />
                Sense càmera o fora de línia
              </p>
              <SimTag>Pilot simulat</SimTag>
            </div>
          ) : (
            <div className="space-y-1">
              <p className="text-xs text-slate-700">Sensor integrat a cada pantalla.</p>
              <p className="text-xs text-slate-700 flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-slate-400 shrink-0" aria-hidden="true" />
                Fora de línia
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

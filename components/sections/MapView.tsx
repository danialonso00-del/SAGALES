"use client";

import { useState, useEffect } from "react";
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
  Filter,
} from "lucide-react";
import { busStops, BusStop, StopStatus } from "@/lib/mockData";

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

function StopPanel({ stop, onClose }: { stop: BusStop; onClose: () => void }) {
  const cfg = statusConfig[stop.status];
  const StatusIcon = cfg.icon;

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      transition={{ type: "spring", stiffness: 320, damping: 32 }}
      className="absolute top-0 right-0 bottom-0 w-80 bg-white border-l border-slate-200 shadow-2xl z-[1000] flex flex-col overflow-y-auto"
    >
      {/* Header */}
      <div className="bg-[#002E5F] px-5 py-4 flex items-start justify-between shrink-0">
        <div>
          <p className="text-blue-200 text-xs font-medium mb-0.5">
            {stop.displayId} · {stop.code}
          </p>
          <h3 className="text-white font-bold text-lg leading-tight">
            {stop.name}
          </h3>
          <p className="text-blue-200 text-xs mt-1">{stop.location}</p>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 transition-colors"
        >
          <X className="w-4 h-4 text-white" />
        </button>
      </div>

      <div className="flex-1 p-5 space-y-4">
        {/* Status */}
        <div
          className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full ${cfg.bg} ${cfg.border} border text-sm font-medium ${cfg.color}`}
        >
          <div className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
          <StatusIcon className="w-3.5 h-3.5" />
          {cfg.label}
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
              <p className="text-xs text-slate-500">Bateria / Temp.</p>
            </div>
            <p className="text-sm font-semibold text-slate-800">
              {stop.battery !== null ? `${stop.battery}%` : "—"} ·{" "}
              {stop.temperature}°C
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
        <button className="w-full flex items-center justify-center gap-2 bg-[#002E5F] text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-[#001F42] transition-colors">
          <FileEdit className="w-4 h-4" />
          Edita el contingut
        </button>
        <button className="w-full flex items-center justify-center gap-2 border border-slate-200 text-slate-700 py-2.5 rounded-xl text-sm font-medium hover:bg-slate-50 transition-colors">
          <Activity className="w-4 h-4" />
          Estat del dispositiu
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
      <div className="flex flex-col items-center gap-3">
        <div className="w-8 h-8 border-2 border-[#002E5F] border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-slate-500">Carregant el mapa…</p>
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

export default function MapView() {
  const [selected, setSelected] = useState<BusStop | null>(null);
  const [filter, setFilter] = useState<StopStatus | "all">("all");

  const visible =
    filter === "all" ? busStops : busStops.filter((s) => s.status === filter);

  const counts = {
    online: busStops.filter((s) => s.status === "online").length,
    warning: busStops.filter((s) => s.status === "warning").length,
    offline: busStops.filter((s) => s.status === "offline").length,
    maintenance: busStops.filter((s) => s.status === "maintenance").length,
  };

  // Close panel when filter changes and selected stop is no longer visible
  useEffect(() => {
    if (selected && filter !== "all" && selected.status !== filter) {
      setSelected(null);
    }
  }, [filter, selected]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-4"
    >
      {/* Filter bar */}
      <div className="flex items-center gap-2 flex-wrap">
        <Filter className="w-3.5 h-3.5 text-slate-400" />
        {filters.map((f) => (
          <button
            key={f.status}
            onClick={() => setFilter(f.status)}
            className={`px-4 py-1.5 rounded-full text-xs font-medium border transition-all ${
              filter === f.status
                ? "bg-[#002E5F] text-white border-[#002E5F]"
                : "bg-white text-slate-600 border-slate-200 hover:border-[#002E5F] hover:text-[#002E5F]"
            }`}
          >
            {f.label}
            {f.status !== "all" && (
              <span className="ml-1.5 opacity-70">
                ({counts[f.status as StopStatus]})
              </span>
            )}
          </button>
        ))}
        <div className="ml-auto text-xs text-slate-400">
          {visible.length} parades mostrades
        </div>
      </div>

      {/* Map container */}
      <div
        className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden relative"
        style={{ height: "calc(100vh - 260px)", minHeight: 480 }}
      >
        <LeafletMap
          stops={visible}
          selected={selected}
          onSelect={setSelected}
        />

        {/* Side panel */}
        <AnimatePresence>
          {selected && (
            <StopPanel stop={selected} onClose={() => setSelected(null)} />
          )}
        </AnimatePresence>

        {/* Legend */}
        <div className="absolute bottom-4 left-4 bg-white/95 backdrop-blur-sm rounded-xl border border-slate-200 p-3 shadow-sm z-[999]">
          <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wide mb-2">
            Llegenda
          </p>
          {(["online", "warning", "offline", "maintenance"] as StopStatus[]).map(
            (s) => {
              const cfg = statusConfig[s];
              return (
                <div key={s} className="flex items-center gap-2 mb-1 last:mb-0">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: cfg.markerColor }}
                  />
                  <span className="text-xs text-slate-600">{cfg.label}</span>
                </div>
              );
            }
          )}
        </div>
      </div>
    </motion.div>
  );
}

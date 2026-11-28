"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Wrench,
  AlertTriangle,
  CheckCircle,
  Clock,
  Download,
  Zap,
  Thermometer,
  HardDrive,
  RefreshCw,
  Signal,
  XCircle,
  ChevronRight,
} from "lucide-react";
import { busStops, incidents, StopStatus } from "@/lib/mockData";
import { drift, profileFor } from "@/lib/smartStop";
import { AnimatedNumber, EASE_OUT, useNav, useTick } from "@/components/live";
import StopDetail, { DetailTab, statusMeta } from "@/components/stop/StopDetail";

const incidentSeverityConfig = {
  low: { text: "text-slate-700", bg: "bg-slate-100", label: "Baixa", dot: "bg-slate-400" },
  medium: { text: "text-amber-800", bg: "bg-amber-50", label: "Mitjana", dot: "bg-amber-500" },
  high: { text: "text-red-800", bg: "bg-red-50", label: "Alta", dot: "bg-red-600" },
};

const incidentStatusConfig = {
  open: { icon: XCircle, text: "text-red-700", label: "Oberta" },
  resolved: { icon: CheckCircle, text: "text-green-700", label: "Resolta" },
  scheduled: { icon: Clock, text: "text-indigo-700", label: "Programada" },
};

// Every card is derived from the device list, so the numbers always agree with the table
const total = busStops.length;
const pct = (n: number) => Math.round((n / total) * 100);
const connected = busStops.filter((s) => s.status !== "offline").length;
const lowPower = busStops.filter((s) => s.battery !== null && s.battery < 30).length;
const latestFw = "v2.4.1";
const onLatest = busStops.filter((s) => s.firmware === latestFw).length;
const syncedRecently = busStops.filter((s) => /min/.test(s.lastSync)).length;
const climateOk = busStops.filter((s) => s.status !== "offline" && s.temperature >= 0 && s.temperature <= 40).length;

const healthCards = [
  { label: "Connectivitat", icon: Signal, value: pct(connected), good: connected === total, detail: `${connected} de ${total} dispositius responen` },
  { label: "Alimentació", icon: Zap, value: pct(total - lowPower), good: !lowPower, detail: lowPower ? `${lowPower} amb bateria per sota del 30%` : "Cap dispositiu amb bateria baixa" },
  { label: "Firmware", icon: HardDrive, value: pct(onLatest), good: onLatest === total, detail: `${total - onLatest} pendents d'actualitzar a ${latestFw}` },
  { label: "Sincronització", icon: RefreshCw, value: pct(syncedRecently), good: syncedRecently === total, detail: `${syncedRecently} sincronitzats l'última hora` },
  { label: "Temperatura", icon: Thermometer, value: pct(climateOk), good: climateOk === connected, detail: "Dins del rang de 0 a 40 °C" },
];

function exportCsv() {
  const header = ["ID", "Parada", "Estat", "Senyal %", "Firmware", "Alimentació", "Bateria %", "Temp °C", "Humitat %", "Última sync", "Incidència"];
  const rows = busStops.map((s) => [
    s.displayId, s.name, statusMeta[s.status].label, s.signal, s.firmware, s.powerSource,
    s.battery ?? "", s.temperature, profileFor(s.id).humidity, s.lastSync, s.incident ?? "",
  ]);
  const csv = [header, ...rows].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(";")).join("\r\n");
  const url = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "inventari-pantalles-etra.csv";
  a.click();
  URL.revokeObjectURL(url);
}

function StatusChip({ status }: { status: StopStatus }) {
  const m = statusMeta[status];
  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md border text-xs font-bold whitespace-nowrap ${m.cls}`}>
      <span className="w-1.5 h-1.5 rounded-full" style={{ background: m.dot }} aria-hidden="true" />
      {m.label}
    </span>
  );
}

function SignalBar({ value }: { value: number }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className="w-14 h-1.5 bg-slate-100 rounded-full overflow-hidden">
        <span
          className={`block h-full rounded-full ${value > 70 ? "bg-green-600" : value > 40 ? "bg-amber-500" : "bg-red-600"}`}
          style={{ width: `${value}%` }}
        />
      </span>
      <span className="text-xs text-slate-700 tabular-nums">{value}%</span>
    </span>
  );
}

export default function Maintenance() {
  const { stopId } = useNav();
  const tick = useTick(3000);
  const [statusFilter, setStatusFilter] = useState<StopStatus | "all">("all");
  const [incidentFilter, setIncidentFilter] = useState<"all" | "open" | "resolved" | "scheduled">("all");
  // Arriving from the map with a stop opens its file straight away
  const [open, setOpen] = useState<{ id: string; tab: DetailTab } | null>(stopId ? { id: stopId, tab: "device" } : null);

  const filteredStops = statusFilter === "all" ? busStops : busStops.filter((s) => s.status === statusFilter);
  const filteredIncidents = incidentFilter === "all" ? incidents : incidents.filter((i) => i.status === incidentFilter);
  const openStop = busStops.find((s) => s.id === open?.id) ?? null;

  const climate = (id: string, temp: number) => {
    const seed = Number(id.slice(-3));
    return {
      t: drift(temp, 0.6, seed, tick),
      h: drift(profileFor(id).humidity, 2, seed + 50, tick),
    };
  };

  return (
    <div className="space-y-6">
      {/* Health cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {healthCards.map((card, i) => {
          const Icon = card.icon;
          return (
            <motion.div
              key={card.label}
              initial={{ opacity: 0, transform: "translateY(6px)" }}
              animate={{ opacity: 1, transform: "translateY(0px)" }}
              transition={{ duration: 0.3, delay: i * 0.04, ease: EASE_OUT }}
              className="bg-white rounded-2xl border border-slate-200 p-4"
            >
              <div className="flex items-center gap-2">
                <Icon className={`w-4 h-4 ${card.good ? "text-green-700" : "text-amber-700"}`} aria-hidden="true" />
                <p className="text-sm font-bold text-slate-800">{card.label}</p>
              </div>
              <p className="mt-2 text-2xl font-extrabold text-slate-900">
                <AnimatedNumber value={card.value} />
                <span className="text-sm font-bold text-slate-500">%</span>
              </p>
              <p className="text-xs text-slate-600 leading-snug">{card.detail}</p>
              <div className="mt-2 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${card.value}%` }}
                  transition={{ duration: 0.7, ease: EASE_OUT }}
                  className={`h-full rounded-full ${card.good ? "bg-green-600" : "bg-amber-500"}`}
                />
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Device inventory */}
      <section aria-labelledby="inv-title" className="bg-white rounded-2xl border border-slate-200">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between flex-wrap gap-3">
          <div>
            <h2 id="inv-title" className="text-base font-extrabold text-slate-900 flex items-center gap-2">
              <Wrench className="w-4 h-4 text-etra" aria-hidden="true" />
              Pantalles instal·lades
            </h2>
            <p className="text-sm text-slate-600">Obre qualsevol pantalla per veure-la, consultar els sensors o enviar-li ordres.</p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-1 flex-wrap rounded-lg border border-slate-200 p-1" role="group" aria-label="Filtrar per estat">
              {(["all", "online", "warning", "offline", "maintenance"] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setStatusFilter(f)}
                  aria-pressed={statusFilter === f}
                  className={`whitespace-nowrap h-8 px-2.5 rounded-md text-xs font-bold transition-colors ${
                    statusFilter === f ? "bg-etra text-white" : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {f === "all" ? "Totes" : statusMeta[f].label}
                </button>
              ))}
            </div>
            <button
              onClick={exportCsv}
              className="press flex items-center gap-1.5 h-10 px-3 border border-slate-300 rounded-lg text-sm font-bold text-slate-700 hover:bg-slate-50"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              Exportar CSV
            </button>
          </div>
        </div>

        {filteredStops.length === 0 && (
          <p className="px-5 py-6 text-sm text-slate-700">
            Cap pantalla en aquest estat.{" "}
            <button onClick={() => setStatusFilter("all")} className="font-bold text-etra underline">
              Veure-les totes
            </button>
          </p>
        )}

        {/* Desktop: table. Every row opens the screen's file */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100 text-left">
                {["Pantalla", "Estat", "Senyal", "Firmware", "Alimentació", "Clima", "Última sync", "Incidència", ""].map((h, i) => (
                  <th key={i} className="px-4 py-2.5 text-xs font-bold text-slate-600 whitespace-nowrap">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredStops.map((s) => {
                const c = climate(s.id, s.temperature);
                const isOpen = open?.id === s.id;
                return (
                  <tr
                    key={s.id}
                    onClick={() => setOpen({ id: s.id, tab: "device" })}
                    className={`group cursor-pointer transition-colors ${isOpen ? "bg-blue-50" : "hover:bg-slate-50"}`}
                  >
                    <td className="px-4 py-3">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpen({ id: s.id, tab: "device" });
                        }}
                        className="text-left"
                      >
                        <span className="block font-bold text-slate-900 group-hover:text-etra whitespace-nowrap">{s.name}</span>
                        <span className="block text-xs text-slate-500 font-mono">{s.displayId}</span>
                      </button>
                    </td>
                    <td className="px-4 py-3"><StatusChip status={s.status} /></td>
                    <td className="px-4 py-3"><SignalBar value={s.signal} /></td>
                    <td className={`px-4 py-3 text-xs font-mono ${s.firmware !== latestFw ? "text-amber-800 font-bold" : "text-slate-600"}`}>{s.firmware}</td>
                    <td className="px-4 py-3 text-xs text-slate-700 whitespace-nowrap">
                      {s.powerSource === "mains" ? "Xarxa" : s.powerSource === "solar" ? "Solar" : "Bateria"}
                      {s.battery !== null && (
                        <span className={`ml-1 font-bold ${s.battery < 30 ? "text-red-700" : ""}`}>{s.battery}%</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700 whitespace-nowrap tabular-nums">
                      {s.status === "offline" ? <span className="text-slate-400">sense dades</span> : `${c.t.toFixed(1)}° · ${c.h.toFixed(0)}%`}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">{s.lastSync}</td>
                    <td className="px-4 py-3 text-xs">
                      {s.incident ? (
                        <span className="text-red-800 font-semibold inline-flex items-center gap-1">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span className="truncate max-w-[11rem]">{s.incident}</span>
                        </span>
                      ) : (
                        <span className="text-green-800 inline-flex items-center gap-1">
                          <CheckCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          Cap
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-right">
                      <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-etra inline" aria-hidden="true" />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Mobile: cards */}
        <ul className="md:hidden divide-y divide-slate-100">
          {filteredStops.map((s) => (
            <li key={s.id}>
              <button onClick={() => setOpen({ id: s.id, tab: "device" })} className="w-full text-left px-4 py-3 flex items-center gap-3 active:bg-slate-50">
                <span className="flex-1 min-w-0">
                  <span className="block font-bold text-slate-900">{s.name}</span>
                  <span className="mt-1 flex flex-wrap items-center gap-2">
                    <StatusChip status={s.status} />
                    <span className="text-xs text-slate-600">{s.firmware} · {s.lastSync}</span>
                  </span>
                  {s.incident && <span className="mt-1 block text-xs font-semibold text-red-800">{s.incident}</span>}
                </span>
                <ChevronRight className="w-5 h-5 text-slate-400 shrink-0" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      </section>

      {/* Incidents: each opens the stop's file on its incidents tab */}
      <section aria-labelledby="inc-title" className="bg-white rounded-2xl border border-slate-200">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between flex-wrap gap-3">
          <h2 id="inc-title" className="text-base font-extrabold text-slate-900 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600" aria-hidden="true" />
            Historial d&apos;incidències
          </h2>
          <div className="flex flex-wrap gap-1 rounded-lg border border-slate-200 p-1" role="group" aria-label="Filtrar incidències">
            {(["all", "open", "scheduled", "resolved"] as const).map((f) => (
              <button
                key={f}
                onClick={() => setIncidentFilter(f)}
                aria-pressed={incidentFilter === f}
                className={`h-8 px-3 rounded-md text-xs font-bold transition-colors ${
                  incidentFilter === f ? "bg-etra text-white" : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {f === "all" ? "Totes" : f === "open" ? "Obertes" : f === "scheduled" ? "Programades" : "Resoltes"}
              </button>
            ))}
          </div>
        </div>
        {filteredIncidents.length === 0 ? (
          <p className="px-5 py-6 text-sm text-slate-700">Cap incidència en aquest estat.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {filteredIncidents.map((inc) => {
              const sev = incidentSeverityConfig[inc.severity];
              const stat = incidentStatusConfig[inc.status];
              const StatIcon = stat.icon;
              return (
                <li key={inc.id}>
                  <button
                    onClick={() => setOpen({ id: inc.stopId, tab: "incidents" })}
                    className="group w-full text-left px-5 py-4 flex items-start gap-4 hover:bg-slate-50 transition-colors"
                  >
                    <span className={`w-2 h-2 rounded-full mt-2 shrink-0 ${sev.dot}`} aria-hidden="true" />
                    <span className="flex-1 min-w-0">
                      <span className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-extrabold text-slate-900">{inc.type}</span>
                        <span className={`text-[11px] px-1.5 py-0.5 rounded-md font-bold ${sev.bg} ${sev.text}`}>{sev.label}</span>
                      </span>
                      <span className="block text-sm text-slate-700">{inc.description}</span>
                      <span className="block text-xs text-slate-500 mt-0.5">
                        <span className="font-bold text-slate-700 group-hover:text-etra">{inc.stopName}</span> · {inc.date}
                      </span>
                    </span>
                    <span className={`flex items-center gap-1.5 text-xs font-bold ${stat.text} whitespace-nowrap`}>
                      <StatIcon className="w-3.5 h-3.5" aria-hidden="true" />
                      {stat.label}
                    </span>
                    <ChevronRight className="w-4 h-4 mt-0.5 text-slate-300 group-hover:text-etra shrink-0" aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Screen file drawer */}
      <AnimatePresence>
        {openStop && open && (
          <div className="fixed inset-0 z-[1500]" role="dialog" aria-modal="true" aria-label={`Fitxa de ${openStop.name}`}>
            <motion.div
              className="absolute inset-0 bg-slate-900/30"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setOpen(null)}
            />
            <motion.div
              className="absolute right-0 top-0 bottom-0 w-full sm:w-[420px] shadow-2xl"
              initial={{ transform: "translateX(100%)" }}
              animate={{ transform: "translateX(0%)" }}
              exit={{ transform: "translateX(100%)", transition: { duration: 0.2 } }}
              transition={{ duration: 0.32, ease: [0.32, 0.72, 0, 1] }}
            >
              <StopDetail
                key={openStop.id + open.tab}
                stop={openStop}
                tick={tick}
                context="maintenance"
                initialTab={open.tab}
                onClose={() => setOpen(null)}
              />
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

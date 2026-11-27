"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  Wrench,
  Wifi,
  WifiOff,
  AlertTriangle,
  CheckCircle,
  Clock,
  Filter,
  Download,
  Zap,
  Thermometer,
  HardDrive,
  RefreshCw,
  Signal,
  XCircle,
} from "lucide-react";
import { busStops, incidents, StopStatus } from "@/lib/mockData";
import { AnimatedNumber } from "@/components/live";

const statusColors: Record<StopStatus, { text: string; bg: string; dot: string }> = {
  online: { text: "text-green-700", bg: "bg-green-50", dot: "bg-green-500" },
  warning: { text: "text-amber-700", bg: "bg-amber-50", dot: "bg-amber-400" },
  offline: { text: "text-red-700", bg: "bg-red-50", dot: "bg-red-500" },
  maintenance: {
    text: "text-indigo-700",
    bg: "bg-indigo-50",
    dot: "bg-indigo-400",
  },
};

const statusLabels: Record<StopStatus, string> = {
  online: "En línia",
  warning: "Avís",
  offline: "Fora de línia",
  maintenance: "Manteniment",
};

const incidentSeverityConfig = {
  low: { text: "text-slate-600", bg: "bg-slate-100", label: "Baixa" },
  medium: { text: "text-amber-700", bg: "bg-amber-50", label: "Mitja" },
  high: { text: "text-red-700", bg: "bg-red-50", label: "Alta" },
};

const incidentStatusConfig = {
  open: { icon: XCircle, text: "text-red-600", label: "Oberta" },
  resolved: { icon: CheckCircle, text: "text-green-600", label: "Resolta" },
  scheduled: { icon: Clock, text: "text-indigo-600", label: "Programada" },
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
  {
    label: "Connectivitat",
    icon: Signal,
    value: pct(connected),
    status: connected === total ? "good" : "warning",
    detail: `${connected} de ${total} dispositius responen`,
  },
  {
    label: "Alimentació",
    icon: Zap,
    value: pct(total - lowPower),
    status: lowPower ? "warning" : "good",
    detail: lowPower ? `${lowPower} amb bateria per sota del 30%` : "Cap dispositiu amb bateria baixa",
  },
  {
    label: "Firmware",
    icon: HardDrive,
    value: pct(onLatest),
    status: onLatest === total ? "good" : "warning",
    detail: `${total - onLatest} pendents d'actualitzar a ${latestFw}`,
  },
  {
    label: "Sincronització",
    icon: RefreshCw,
    value: pct(syncedRecently),
    status: syncedRecently === total ? "good" : "warning",
    detail: `${syncedRecently} sincronitzats l'última hora`,
  },
  {
    label: "Temperatura",
    icon: Thermometer,
    value: pct(climateOk),
    status: climateOk === connected ? "good" : "warning",
    detail: "Dins del rang de 0 a 40 °C",
  },
];

function exportCsv() {
  const header = ["ID", "Parada", "Estat", "Senyal %", "Firmware", "Alimentació", "Bateria %", "Temp °C", "Última sync", "Incidència"];
  const rows = busStops.map((s) => [
    s.displayId, s.name, statusLabels[s.status], s.signal, s.firmware, s.powerSource,
    s.battery ?? "", s.temperature, s.lastSync, s.incident ?? "",
  ]);
  const csv = [header, ...rows]
    .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(";"))
    .join("\r\n");
  const url = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `inventari-dispositius-etra.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.04 } },
};
const item = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0 },
};

export default function Maintenance() {
  const [statusFilter, setStatusFilter] = useState<StopStatus | "all">("all");
  const [incidentFilter, setIncidentFilter] = useState<"all" | "open" | "resolved" | "scheduled">("all");

  const filteredStops =
    statusFilter === "all"
      ? busStops
      : busStops.filter((s) => s.status === statusFilter);

  const filteredIncidents =
    incidentFilter === "all"
      ? incidents
      : incidents.filter((i) => i.status === incidentFilter);

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="space-y-6"
    >
      {/* Health cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {healthCards.map((card) => {
          const Icon = card.icon;
          const isGood = card.status === "good";
          return (
            <motion.div
              key={card.label}
              variants={item}
              className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4"
            >
              <div
                className={`w-8 h-8 rounded-lg mb-3 flex items-center justify-center ${
                  isGood ? "bg-green-50" : "bg-amber-50"
                }`}
              >
                <Icon
                  className={`w-4 h-4 ${
                    isGood ? "text-green-600" : "text-amber-600"
                  }`}
                />
              </div>
              <div className="flex items-baseline gap-0.5 mb-1">
                <span className="text-2xl font-bold text-slate-900">
                  <AnimatedNumber value={card.value} />
                </span>
                <span className="text-sm text-slate-500">%</span>
              </div>
              <p className="text-xs font-semibold text-slate-700 mb-0.5">
                {card.label}
              </p>
              <p className="text-[10px] text-slate-400 leading-tight">
                {card.detail}
              </p>
              <div className="mt-2 h-1 bg-slate-100 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${card.value}%` }}
                  transition={{ duration: 0.7, ease: "easeOut" }}
                  className={`h-full rounded-full ${
                    isGood ? "bg-green-500" : "bg-amber-400"
                  }`}
                />
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Device table */}
      <motion.div
        variants={item}
        className="bg-white rounded-2xl border border-slate-200 shadow-sm"
      >
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-2">
            <Wrench className="w-4 h-4 text-[#002E5F]" />
            <h3 className="text-sm font-semibold text-slate-800">
              Inventari de dispositius
            </h3>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {/* Status filter */}
            <div className="flex items-center gap-1 flex-wrap border border-slate-200 rounded-xl p-1">
              <Filter className="w-3 h-3 text-slate-400 ml-1" />
              {(["all", "online", "warning", "offline", "maintenance"] as const).map(
                (f) => (
                  <button
                    key={f}
                    onClick={() => setStatusFilter(f)}
                    className={`whitespace-nowrap px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      statusFilter === f
                        ? "bg-[#002E5F] text-white"
                        : "text-slate-500 hover:bg-slate-100"
                    }`}
                  >
                    {f === "all"
                      ? "Tots"
                      : statusLabels[f as StopStatus]}
                  </button>
                )
              )}
            </div>
            <button
              onClick={exportCsv}
              className="press flex items-center gap-1.5 h-9 px-3 border border-slate-300 rounded-lg text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Exportar CSV
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100">
                {[
                  "ID Dispositiu",
                  "Parada",
                  "Estat",
                  "Connectivitat",
                  "Senyal",
                  "Firmware",
                  "Alimentació",
                  "Temp.",
                  "Última sync",
                  "Incidència",
                ].map((h) => (
                  <th
                    key={h}
                    className="px-4 py-3 text-left text-[11px] font-semibold text-slate-500 uppercase tracking-wide whitespace-nowrap"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filteredStops.map((stop) => {
                const sc = statusColors[stop.status];
                return (
                  <motion.tr
                    key={stop.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="hover:bg-slate-50 transition-colors"
                  >
                    <td className="px-4 py-3 font-mono text-xs text-slate-500">
                      {stop.displayId}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-800 whitespace-nowrap">
                      {stop.name}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${sc.bg} ${sc.text}`}
                      >
                        <div className={`w-1.5 h-1.5 rounded-full ${sc.dot}`} />
                        {statusLabels[stop.status]}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {stop.status === "offline" ? (
                        <WifiOff className="w-4 h-4 text-red-500" />
                      ) : (
                        <Wifi className="w-4 h-4 text-green-500" />
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <div className="w-16 h-1.5 bg-slate-100 rounded-full overflow-hidden">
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
                        <span className="text-xs text-slate-500 tabular-nums">
                          {stop.signal}%
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-500">
                      {stop.firmware}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                      {stop.powerSource === "mains"
                        ? "Xarxa elèctrica"
                        : stop.powerSource === "solar"
                        ? "Solar"
                        : "Bateria"}
                      {stop.battery !== null && (
                        <span
                          className={`ml-1 font-semibold ${
                            stop.battery < 30 ? "text-red-600" : "text-slate-600"
                          }`}
                        >
                          ({stop.battery}%)
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {stop.temperature}°C
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                      {stop.lastSync}
                    </td>
                    <td className="px-4 py-3">
                      {stop.incident ? (
                        <span className="text-xs text-red-600 flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3 shrink-0" />
                          <span className="truncate max-w-[120px]">
                            {stop.incident}
                          </span>
                        </span>
                      ) : (
                        <span className="text-xs text-green-600 flex items-center gap-1">
                          <CheckCircle className="w-3 h-3" />
                          OK
                        </span>
                      )}
                    </td>
                  </motion.tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </motion.div>

      {/* Incident history */}
      <motion.div
        variants={item}
        className="bg-white rounded-2xl border border-slate-200 shadow-sm"
      >
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-500" />
            <h3 className="text-sm font-semibold text-slate-800">
              Historial d&apos;incidències
            </h3>
          </div>
          <div className="flex flex-wrap gap-1 border border-slate-200 rounded-xl p-1">
            {(["all", "open", "scheduled", "resolved"] as const).map((f) => (
              <button
                key={f}
                onClick={() => setIncidentFilter(f)}
                className={`px-3 py-1 rounded-lg text-xs font-medium transition-all ${
                  incidentFilter === f
                    ? "bg-[#002E5F] text-white"
                    : "text-slate-500 hover:bg-slate-100"
                }`}
              >
                {f === "all"
                  ? "Totes"
                  : f === "open"
                  ? "Obertes"
                  : f === "scheduled"
                  ? "Programades"
                  : "Resoltes"}
              </button>
            ))}
          </div>
        </div>
        <div className="divide-y divide-slate-50">
          {filteredIncidents.map((inc) => {
            const sev = incidentSeverityConfig[inc.severity];
            const stat = incidentStatusConfig[inc.status];
            const StatIcon = stat.icon;
            return (
              <div
                key={inc.id}
                className="px-6 py-4 flex items-start gap-4 hover:bg-slate-50 transition-colors"
              >
                <div
                  className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                    inc.severity === "high"
                      ? "bg-red-500"
                      : inc.severity === "medium"
                      ? "bg-amber-400"
                      : "bg-slate-300"
                  }`}
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="text-sm font-semibold text-slate-800">
                      {inc.type}
                    </span>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${sev.bg} ${sev.text}`}
                    >
                      {sev.label}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mb-1">{inc.description}</p>
                  <p className="text-xs text-slate-400">
                    {inc.stopName} · {inc.date}
                  </p>
                </div>
                <div
                  className={`flex items-center gap-1.5 text-xs font-medium ${stat.text} whitespace-nowrap`}
                >
                  <StatIcon className="w-3.5 h-3.5" />
                  {stat.label}
                </div>
              </div>
            );
          })}
        </div>
      </motion.div>
    </motion.div>
  );
}

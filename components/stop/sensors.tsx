"use client";

import {
  Thermometer,
  Droplets,
  Users,
  Wind,
  Factory,
  Volume2,
  LifeBuoy,
  Bluetooth,
  ChevronRight,
} from "lucide-react";
import { BusStop } from "@/lib/mockData";
import { ModuleId, ModuleState, drift, moduleCatalog, profileFor, series, waitingAt } from "@/lib/smartStop";
import { AnimatedNumber, Sparkline } from "@/components/live";

export type ReadingKey = "temp" | "hum" | "people" | "pm25" | "no2" | "noise" | "sos" | "beacon";

export interface Reading {
  key: ReadingKey;
  module: ModuleId;
  label: string;
  icon: React.ElementType;
  state: ModuleState | "none";
  value: number | null; // null = no number to show
  text?: string; // status-type sensors (help button, beacon)
  unit: string;
  decimals: number;
  series?: number[];
  note: string;
  tone: "ok" | "warn" | "muted";
}

const seedOf = (stop: BusStop) => Number(stop.id.slice(-3));

/** Every reading a stop can offer, in a fixed order. Offline stops report nothing. */
export function readingsFor(stop: BusStop, tick: number): Reading[] {
  const p = profileFor(stop.id);
  const seed = seedOf(stop);
  const offline = stop.status === "offline";
  const st = (m: ModuleId): ModuleState | "none" => p.modules[m] ?? "none";
  const live = (m: ModuleId) => !offline && (st(m) === "installed" || st(m) === "pilot");

  const temp = drift(stop.temperature, 0.6, seed, tick);
  const hum = drift(p.humidity, 2, seed + 50, tick);
  const people = waitingAt(stop.id, tick);
  const cap = p.capacity ?? 0;
  const pm25 = p.pm25 !== undefined ? drift(p.pm25, 2, seed + 9, tick) : null;
  const no2 = p.no2 !== undefined ? drift(p.no2, 4, seed + 17, tick) : null;
  const noise = p.noise !== undefined ? drift(p.noise, 3, seed + 23, tick) : null;
  const lastSos = p.events?.find((e) => e.kind === "sos");

  const off = "Sense dades: la pantalla no respon";

  return [
    {
      key: "temp", module: "climate", label: "Temperatura", icon: Thermometer, state: st("climate"),
      value: live("climate") ? temp : null, unit: "°C", decimals: 1,
      series: live("climate") ? series(stop.temperature, 0.6, seed, tick) : undefined,
      note: offline ? off : temp < 0 || temp > 40 ? "Fora del rang de la pantalla (0 a 40 °C)" : "Dins del rang de la pantalla",
      tone: offline ? "muted" : temp < 0 || temp > 40 ? "warn" : "ok",
    },
    {
      key: "hum", module: "climate", label: "Humitat", icon: Droplets, state: st("climate"),
      value: live("climate") ? hum : null, unit: "%", decimals: 0,
      series: live("climate") ? series(p.humidity, 2, seed + 50, tick) : undefined,
      note: offline ? off : hum > 75 && temp < 20 ? "Risc de condensació a la pantalla" : "Sense risc de condensació",
      tone: offline ? "muted" : hum > 75 && temp < 20 ? "warn" : "ok",
    },
    {
      key: "people", module: "camera", label: "Persones esperant", icon: Users, state: st("camera"),
      value: live("camera") && people !== null ? people : null, unit: cap ? `/ ${cap}` : "", decimals: 0,
      series: live("camera") && p.waiting ? series(p.waiting, p.waiting * 0.35, seed, tick).map(Math.round) : undefined,
      note: !live("camera") ? (offline ? off : moduleCatalog.camera.measures) : people !== null && people / cap > 0.8 ? "A prop de l'aforament de la marquesina" : "Ocupació normal",
      tone: !live("camera") ? "muted" : people !== null && people / cap > 0.8 ? "warn" : "ok",
    },
    {
      key: "pm25", module: "air", label: "Partícules PM2.5", icon: Wind, state: st("air"),
      value: live("air") && pm25 !== null ? pm25 : null, unit: "µg/m³", decimals: 0,
      series: live("air") && p.pm25 ? series(p.pm25, 2, seed + 9, tick) : undefined,
      note: !live("air") || pm25 === null ? (offline ? off : moduleCatalog.air.measures) : pm25 > 15 ? "Per sobre de la guia diària de l'OMS (15)" : "Per sota de la guia diària de l'OMS (15)",
      tone: !live("air") || pm25 === null ? "muted" : pm25 > 15 ? "warn" : "ok",
    },
    {
      key: "no2", module: "air", label: "Diòxid de nitrogen", icon: Factory, state: st("air"),
      value: live("air") && no2 !== null ? no2 : null, unit: "µg/m³", decimals: 0,
      series: live("air") && p.no2 ? series(p.no2, 4, seed + 17, tick) : undefined,
      note: !live("air") || no2 === null ? (offline ? off : "NO₂ del trànsit, cada 5 minuts") : no2 > 25 ? "Per sobre de la guia diària de l'OMS (25)" : "Per sota de la guia diària de l'OMS (25)",
      tone: !live("air") || no2 === null ? "muted" : no2 > 25 ? "warn" : "ok",
    },
    {
      key: "noise", module: "noise", label: "Soroll", icon: Volume2, state: st("noise"),
      value: live("noise") && noise !== null ? noise : null, unit: "dB(A)", decimals: 0,
      series: live("noise") && p.noise ? series(p.noise, 3, seed + 23, tick) : undefined,
      note: !live("noise") || noise === null ? (offline ? off : moduleCatalog.noise.measures) : "Nivell sonor a la marquesina. No es grava àudio",
      tone: !live("noise") || noise === null ? "muted" : "ok",
    },
    {
      key: "sos", module: "sos", label: "Botó d'ajuda", icon: LifeBuoy, state: st("sos"),
      value: null, text: live("sos") ? "Operatiu" : undefined, unit: "", decimals: 0,
      note: !live("sos") ? (offline ? off : moduleCatalog.sos.measures) : lastSos ? `Última trucada: ${lastSos.time.toLowerCase()}. ${lastSos.action}` : "Cap trucada les últimes 24 hores",
      tone: live("sos") ? "ok" : "muted",
    },
    {
      key: "beacon", module: "beacon", label: "Avís per veu", icon: Bluetooth, state: st("beacon"),
      value: null, text: live("beacon") ? "Actiu" : undefined, unit: "", decimals: 0,
      note: live("beacon") ? "Llegeix les properes sortides en prémer el botó o des del mòbil" : offline ? off : moduleCatalog.beacon.measures,
      tone: live("beacon") ? "ok" : "muted",
    },
  ];
}

export const stateBadge: Record<ModuleState | "none", { label: string; cls: string }> = {
  installed: { label: "Instal·lat", cls: "bg-green-50 text-green-800 border-green-200" },
  pilot: { label: "Pilot simulat", cls: "bg-blue-50 text-etra border-blue-200" },
  proposed: { label: "Proposat", cls: "bg-white text-slate-600 border-dashed border-slate-300" },
  none: { label: "No inclòs", cls: "bg-white text-slate-500 border-slate-200" },
};

export function StateBadge({ state, short = false }: { state: ModuleState | "none"; short?: boolean }) {
  const b = stateBadge[state];
  const label = short && state === "pilot" ? "Pilot" : b.label;
  return (
    <span
      className={`text-[11px] font-bold border rounded-md px-1.5 py-0.5 whitespace-nowrap shrink-0 ${b.cls}`}
      title={short ? b.label : undefined}
    >
      {label}
    </span>
  );
}

/** One sensor. Clickable when `onOpen` is given (opens its detail). */
export function SensorTile({
  r,
  onOpen,
  size = "md",
}: {
  r: Reading;
  onOpen?: () => void;
  size?: "md" | "lg";
}) {
  const Icon = r.icon;
  const hasData = r.value !== null || r.text !== undefined;
  const body = (
    <>
      <span className="flex items-start justify-between gap-2">
        <span className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
          <Icon className={`w-4 h-4 ${hasData ? "text-etra" : "text-slate-400"}`} aria-hidden="true" />
          {r.label}
        </span>
        {r.state !== "installed" && <StateBadge state={r.state} short={size === "md"} />}
      </span>

      {hasData ? (
        <span className="mt-2 flex items-end justify-between gap-2">
          <span className={`${size === "lg" ? "text-4xl" : "text-2xl"} font-extrabold text-slate-900 leading-none`}>
            {r.value !== null ? <AnimatedNumber value={r.value} decimals={r.decimals} /> : r.text}
            {r.unit && <span className="ml-0.5 text-sm font-bold text-slate-500">{r.unit}</span>}
          </span>
          {r.series && (
            <Sparkline
              values={r.series}
              width={size === "lg" ? 120 : 76}
              height={size === "lg" ? 36 : 26}
              color={r.tone === "warn" ? "#b45309" : "#0B4A8F"}
              label={`Tendència de ${r.label.toLowerCase()}`}
            />
          )}
        </span>
      ) : (
        <span className="mt-2 block text-sm font-semibold text-slate-400">Sense lectura</span>
      )}

      <span className={`mt-2 block text-xs ${r.tone === "warn" ? "text-amber-800 font-semibold" : "text-slate-600"}`}>
        {r.note}
      </span>
    </>
  );

  const cls = `block w-full text-left rounded-xl border p-3.5 ${
    r.tone === "warn" ? "border-amber-300 bg-amber-50/40" : hasData ? "border-slate-200 bg-white" : "border-dashed border-slate-300 bg-slate-50/60"
  }`;

  if (!onOpen) return <div className={cls}>{body}</div>;
  return (
    <button onClick={onOpen} className={`press group relative ${cls} hover:border-blue-300 hover:shadow-sm`}>
      {body}
      <ChevronRight
        className="absolute right-2 bottom-2 w-4 h-4 text-slate-300 group-hover:text-etra transition-colors"
        aria-hidden="true"
      />
    </button>
  );
}

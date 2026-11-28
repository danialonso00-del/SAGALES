"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  X,
  ArrowLeft,
  Wifi,
  WifiOff,
  AlertTriangle,
  Wrench,
  RefreshCw,
  Power,
  Download,
  UserCog,
  Check,
  FileEdit,
  MapPin,
  Radar,
  CheckCircle,
  Clock,
  XCircle,
} from "lucide-react";
import { BusStop, StopStatus, campaigns, incidents } from "@/lib/mockData";
import { moduleCatalog } from "@/lib/smartStop";
import { EASE_OUT, SimTag, Sparkline, AnimatedNumber, useNav } from "@/components/live";
import { EpaperScreen, DisplayContent } from "@/components/sections/EpaperPreview";
import { Reading, ReadingKey, SensorTile, StateBadge, readingsFor } from "./sensors";

export type DetailTab = "sensors" | "screen" | "device" | "incidents";

export const statusMeta: Record<StopStatus, { label: string; icon: React.ElementType; cls: string; dot: string }> = {
  online: { label: "En línia", icon: Wifi, cls: "bg-green-50 text-green-800 border-green-200", dot: "#16a34a" },
  warning: { label: "Amb avís", icon: AlertTriangle, cls: "bg-amber-50 text-amber-800 border-amber-200", dot: "#d97706" },
  offline: { label: "Fora de línia", icon: WifiOff, cls: "bg-red-50 text-red-800 border-red-200", dot: "#dc2626" },
  maintenance: { label: "Manteniment", icon: Wrench, cls: "bg-indigo-50 text-indigo-800 border-indigo-200", dot: "#6366f1" },
};

const LATEST_FW = "v2.4.1";

function displayFor(stop: BusStop): DisplayContent {
  const camp = campaigns.find((c) => c.name === stop.campaign);
  return {
    stopName: stop.name,
    stopCode: stop.code,
    lines: stop.lines,
    alert:
      stop.status === "warning"
        ? "Pantalla en mode d'estalvi d'energia"
        : stop.status === "maintenance"
        ? "Parada en manteniment fins a les 14:00"
        : null,
    qrLabel: "Escaneja el QR per consultar horaris en temps real",
    adBanner: camp?.message ?? "ETRA · Informació al viatger",
    weather: { icon: "sun", temp: stop.temperature },
  };
}

// ─── Sensor detail ────────────────────────────────────────────────────────────

function SensorDetail({ r, onBack }: { r: Reading; onBack: () => void }) {
  const { navigate } = useNav();
  const m = moduleCatalog[r.module];
  const Icon = r.icon;
  const hasData = r.value !== null || r.text !== undefined;
  return (
    <div className="space-y-4">
      <button onClick={onBack} className="press inline-flex items-center gap-1.5 h-9 -ml-1 px-2 rounded-lg text-sm font-bold text-etra hover:bg-blue-50">
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        Tots els sensors
      </button>

      <div className="rounded-2xl border border-slate-200 p-4">
        <div className="flex items-start justify-between gap-2">
          <p className="flex items-center gap-2 font-extrabold text-slate-900">
            <Icon className="w-5 h-5 text-etra" aria-hidden="true" />
            {r.label}
          </p>
          <StateBadge state={r.state} />
        </div>
        {hasData ? (
          <>
            <p className="mt-3 text-5xl font-extrabold text-slate-900 leading-none">
              {r.value !== null ? <AnimatedNumber value={r.value} decimals={r.decimals} /> : r.text}
              {r.unit && <span className="ml-1 text-lg font-bold text-slate-500">{r.unit}</span>}
            </p>
            {r.series && (
              <div className="mt-4">
                <Sparkline
                  values={r.series}
                  width={320}
                  height={80}
                  color={r.tone === "warn" ? "#b45309" : "#0B4A8F"}
                  label={`Evolució de ${r.label.toLowerCase()}`}
                />
                <p className="mt-1 flex justify-between text-[11px] text-slate-500">
                  <span>fa 72 s</span>
                  <span>ara</span>
                </p>
              </div>
            )}
          </>
        ) : (
          <p className="mt-3 text-sm font-semibold text-slate-500">Sense lectura</p>
        )}
        <p className={`mt-3 text-sm ${r.tone === "warn" ? "text-amber-800 font-semibold" : "text-slate-700"}`}>{r.note}</p>
      </div>

      <dl className="rounded-2xl bg-slate-50 p-4 grid grid-cols-1 gap-3 text-sm">
        <div>
          <dt className="text-xs font-bold text-slate-500">Mòdul</dt>
          <dd className="text-slate-800">{m.name}</dd>
        </div>
        <div>
          <dt className="text-xs font-bold text-slate-500">Maquinari</dt>
          <dd className="text-slate-800">{m.hardware}</dd>
        </div>
        <div>
          <dt className="text-xs font-bold text-slate-500">Què mesura</dt>
          <dd className="text-slate-800">{m.measures}</dd>
        </div>
      </dl>

      {r.state === "pilot" && (
        <p className="text-xs text-slate-600 flex items-center gap-2">
          <SimTag /> Valors simulats per mostrar com funcionaria el mòdul.
        </p>
      )}
      <button
        onClick={() => navigate("smart")}
        className="press w-full h-11 rounded-lg border border-slate-300 text-sm font-bold text-slate-700 hover:bg-slate-50 inline-flex items-center justify-center gap-2"
      >
        <Radar className="w-4 h-4" aria-hidden="true" />
        Veure tots els mòduls a Parada intel·ligent
      </button>
    </div>
  );
}

// ─── Device actions (simulated) ───────────────────────────────────────────────

type ActionId = "sync" | "reboot" | "firmware" | "tech";
interface LogEntry { id: number; text: string; time: string }

function DeviceTab({ stop }: { stop: BusStop }) {
  const offline = stop.status === "offline";
  const [running, setRunning] = useState<ActionId | null>(null);
  const [firmware, setFirmware] = useState(stop.firmware);
  const [log, setLog] = useState<LogEntry[]>([]);

  const run = (id: ActionId, ms: number, done: string) => {
    setRunning(id);
    setTimeout(() => {
      setRunning(null);
      if (id === "firmware") setFirmware(LATEST_FW);
      const t = new Date().toLocaleTimeString("ca-ES", { hour: "2-digit", minute: "2-digit" });
      setLog((l) => [{ id: Date.now(), text: done, time: t }, ...l]);
    }, ms);
  };

  const actions: { id: ActionId; label: string; icon: React.ElementType; ms: number; done: string; disabled?: string; show: boolean }[] = [
    { id: "sync", label: "Forçar sincronització", icon: RefreshCw, ms: 1400, done: "Contingut sincronitzat amb la pantalla", disabled: offline ? "La pantalla no respon" : undefined, show: true },
    { id: "reboot", label: "Reiniciar la pantalla", icon: Power, ms: 2200, done: "Pantalla reiniciada i en línia", disabled: offline ? "La pantalla no respon" : undefined, show: true },
    { id: "firmware", label: `Actualitzar a ${LATEST_FW}`, icon: Download, ms: 2600, done: `Firmware actualitzat a ${LATEST_FW}`, disabled: offline ? "La pantalla no respon" : undefined, show: firmware !== LATEST_FW },
    { id: "tech", label: "Enviar un tècnic", icon: UserCog, ms: 900, done: "Ordre de treball creada per a manteniment", show: true },
  ];

  const facts = [
    ["Dispositiu", stop.displayId],
    ["Firmware", firmware],
    ["Alimentació", stop.powerSource === "mains" ? "Xarxa elèctrica" : stop.powerSource === "solar" ? "Solar" : "Bateria"],
    ["Bateria", stop.battery !== null ? `${stop.battery}%` : "No en té"],
    ["Última sincronització", stop.lastSync],
    ["Àrea", stop.area],
  ];

  return (
    <div className="space-y-4">
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
        {facts.map(([k, v]) => (
          <div key={k}>
            <dt className="text-xs font-bold text-slate-500">{k}</dt>
            <dd className={`font-semibold ${k === "Firmware" && v !== LATEST_FW ? "text-amber-800" : "text-slate-800"}`}>{v}</dd>
          </div>
        ))}
        <div className="col-span-2">
          <dt className="text-xs font-bold text-slate-500">Senyal mòbil</dt>
          <dd className="flex items-center gap-2">
            <span className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
              <motion.span
                className={`block h-full rounded-full ${stop.signal > 70 ? "bg-green-600" : stop.signal > 40 ? "bg-amber-500" : "bg-red-600"}`}
                initial={{ width: 0 }}
                animate={{ width: `${stop.signal}%` }}
                transition={{ duration: 0.6, ease: EASE_OUT }}
              />
            </span>
            <span className="text-sm font-bold text-slate-800 tabular-nums">{stop.signal}%</span>
          </dd>
        </div>
      </dl>

      <div>
        <p className="text-xs font-bold text-slate-500 mb-2">Accions remotes</p>
        <div className="grid grid-cols-1 gap-2">
          {actions.filter((a) => a.show).map((a) => {
            const Icon = a.icon;
            const busy = running === a.id;
            return (
              <button
                key={a.id}
                onClick={() => run(a.id, a.ms, a.done)}
                disabled={!!a.disabled || running !== null}
                title={a.disabled}
                className="press h-11 px-3 rounded-lg border border-slate-300 bg-white text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50 inline-flex items-center gap-2"
              >
                <Icon className={`w-4 h-4 text-etra ${busy && a.id !== "tech" ? "animate-spin" : ""}`} aria-hidden="true" />
                <span className="flex-1 text-left">{busy ? "Enviant l'ordre…" : a.label}</span>
                {a.disabled && <span className="text-xs font-semibold text-slate-500">{a.disabled}</span>}
              </button>
            );
          })}
        </div>
      </div>

      <div aria-live="polite">
        {log.length > 0 && (
          <ul className="space-y-1.5">
            <AnimatePresence initial={false}>
              {log.map((e) => (
                <motion.li
                  key={e.id}
                  initial={{ opacity: 0, transform: "translateY(-4px)" }}
                  animate={{ opacity: 1, transform: "translateY(0px)" }}
                  transition={{ duration: 0.2, ease: EASE_OUT }}
                  className="flex items-center gap-2 text-sm text-green-900 bg-green-50 rounded-lg px-3 py-2"
                >
                  <Check className="w-4 h-4 text-green-700 shrink-0" aria-hidden="true" />
                  <span className="flex-1">{e.text}</span>
                  <span className="text-xs tabular-nums text-green-800">{e.time}</span>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        )}
      </div>
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────

const incStatus = {
  open: { icon: XCircle, cls: "text-red-700", label: "Oberta" },
  scheduled: { icon: Clock, cls: "text-indigo-700", label: "Programada" },
  resolved: { icon: CheckCircle, cls: "text-green-700", label: "Resolta" },
};

export default function StopDetail({
  stop,
  tick,
  onClose,
  context,
  initialTab = "sensors",
}: {
  stop: BusStop;
  tick: number;
  onClose: () => void;
  context: "map" | "maintenance";
  initialTab?: DetailTab;
}) {
  const { navigate } = useNav();
  const [tab, setTab] = useState<DetailTab>(initialTab);
  const [sensor, setSensor] = useState<ReadingKey | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  const readings = readingsFor(stop, tick);
  const active = readings.filter((r) => r.state === "installed" || r.state === "pilot");
  const missing = readings.filter((r) => !(r.state === "installed" || r.state === "pilot"));
  const stopIncidents = incidents.filter((i) => i.stopId === stop.id);
  const meta = statusMeta[stop.status];
  const StatusIcon = meta.icon;
  const openSensor = readings.find((r) => r.key === sensor);

  const onCloseRef = useRef(onClose);
  const sensorRef = useRef(sensor);
  useEffect(() => {
    onCloseRef.current = onClose;
    sensorRef.current = sensor;
  });

  // Focus once when the file opens; Escape steps back from a sensor, then closes
  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (sensorRef.current) setSensor(null);
      else onCloseRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const tabs: { id: DetailTab; label: string }[] = [
    { id: "sensors", label: "Sensors" },
    { id: "screen", label: "Pantalla" },
    { id: "device", label: "Dispositiu" },
    { id: "incidents", label: `Incidències${stopIncidents.length ? ` (${stopIncidents.length})` : ""}` },
  ];

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Header */}
      <div className="bg-etra px-5 pt-4 pb-0 shrink-0">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-blue-200 text-xs font-semibold">{stop.displayId} · {stop.code}</p>
            <h2 className="text-white font-extrabold text-xl leading-tight truncate">{stop.name}</h2>
            <p className="text-blue-200 text-xs mt-0.5 truncate">{stop.location}</p>
          </div>
          <button
            ref={closeRef}
            onClick={onClose}
            aria-label="Tancar la fitxa"
            className="press w-10 h-10 shrink-0 flex items-center justify-center rounded-lg bg-white/15 hover:bg-white/25"
          >
            <X className="w-4 h-4 text-white" aria-hidden="true" />
          </button>
        </div>
        <span className={`mt-3 inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs font-bold ${meta.cls}`}>
          <StatusIcon className="w-3.5 h-3.5" aria-hidden="true" />
          {meta.label}
          {stop.incident ? ` · ${stop.incident}` : ""}
        </span>

        <div
          role="tablist"
          aria-label="Seccions de la fitxa"
          className="mt-3 flex gap-1 -mb-px overflow-x-auto"
          onKeyDown={(e) => {
            if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
            const i = tabs.findIndex((t) => t.id === tab);
            const next = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
            setTab(next.id);
            setSensor(null);
            (e.currentTarget.querySelector(`[data-tab="${next.id}"]`) as HTMLElement | null)?.focus();
          }}
        >
          {tabs.map((t) => (
            <button
              key={t.id}
              data-tab={t.id}
              role="tab"
              tabIndex={tab === t.id ? 0 : -1}
              aria-selected={tab === t.id}
              onClick={() => {
                setTab(t.id);
                setSensor(null);
              }}
              className={`relative h-10 px-3 text-sm font-bold whitespace-nowrap rounded-t-lg transition-colors ${
                tab === t.id ? "text-etra" : "text-blue-100 hover:text-white"
              }`}
            >
              {tab === t.id && (
                <motion.span
                  layoutId={`detail-tab-${context}`}
                  className="absolute inset-0 bg-white rounded-t-lg"
                  transition={{ type: "spring", duration: 0.3, bounce: 0.1 }}
                />
              )}
              <span className="relative">{t.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Body */}
      <div role="tabpanel" className="flex-1 overflow-y-auto p-5">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={tab + (sensor ?? "")}
            initial={{ opacity: 0, transform: "translateY(4px)" }}
            animate={{ opacity: 1, transform: "translateY(0px)" }}
            exit={{ opacity: 0, transition: { duration: 0.08 } }}
            transition={{ duration: 0.2, ease: EASE_OUT }}
          >
            {tab === "sensors" &&
              (openSensor ? (
                <SensorDetail r={openSensor} onBack={() => setSensor(null)} />
              ) : (
                <div className="space-y-4">
                  {stop.status === "offline" && (
                    <p className="rounded-xl bg-red-50 border border-red-200 p-3 text-sm text-red-900">
                      <span className="font-bold">Sense lectures.</span> La pantalla no respon des de fa {stop.lastSync.replace(/^Fa /, "")}. Les dades tornaran quan es reconnecti.
                    </p>
                  )}
                  <div className="grid grid-cols-2 gap-2.5">
                    {active.map((r) => (
                      <SensorTile key={r.key} r={r} onOpen={() => setSensor(r.key)} />
                    ))}
                  </div>
                  {missing.length > 0 && (
                    <div className="rounded-xl bg-slate-50 p-3">
                      <p className="text-xs font-bold text-slate-600">Encara no instal·lats en aquesta parada</p>
                      <p className="mt-1 text-sm text-slate-700">
                        {Array.from(new Set(missing.map((r) => moduleCatalog[r.module].name))).join(", ")}
                      </p>
                    </div>
                  )}
                </div>
              ))}

            {tab === "screen" && (
              <div className="space-y-4">
                <div className="bg-[#1a1a1a] rounded-xl p-2.5 shadow-lg">
                  <div className="relative epaper-texture rounded-md overflow-hidden" style={{ aspectRatio: "10/7" }}>
                    <EpaperScreen content={displayFor(stop)} />
                    {stop.status === "offline" && (
                      <div className="absolute inset-0 bg-slate-900/55 flex items-center justify-center p-4">
                        <p className="bg-white rounded-lg px-3 py-2 text-xs font-bold text-slate-800 text-center">
                          Sense connexió. La pantalla mostra l&apos;últim contingut rebut ({stop.lastSync.toLowerCase()}).
                        </p>
                      </div>
                    )}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-xs font-bold text-slate-500">Contingut publicat</p>
                  <p className="text-sm text-slate-800">{stop.currentContent || "Sense contingut actiu"}</p>
                  {stop.campaign && (
                    <p className="mt-1 text-sm text-slate-800">
                      <span className="font-bold">Banner:</span> {stop.campaign}
                    </p>
                  )}
                </div>
                <button
                  onClick={() => navigate("content")}
                  className="press w-full h-11 rounded-lg bg-etra text-white text-sm font-bold hover:bg-etra-dark inline-flex items-center justify-center gap-2"
                >
                  <FileEdit className="w-4 h-4" aria-hidden="true" />
                  Publicar contingut en aquesta pantalla
                </button>
              </div>
            )}

            {tab === "device" && <DeviceTab stop={stop} />}

            {tab === "incidents" &&
              (stopIncidents.length === 0 ? (
                <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-700">
                  Cap incidència registrada en aquesta parada. Si la pantalla deixa de respondre se n&apos;obrirà una automàticament.
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {stopIncidents.map((inc) => {
                    const s = incStatus[inc.status];
                    const SI = s.icon;
                    return (
                      <li key={inc.id} className="rounded-xl border border-slate-200 p-3">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-extrabold text-slate-900">{inc.type}</p>
                          <span className={`inline-flex items-center gap-1 text-xs font-bold ${s.cls}`}>
                            <SI className="w-3.5 h-3.5" aria-hidden="true" />
                            {s.label}
                          </span>
                        </div>
                        <p className="mt-1 text-sm text-slate-700">{inc.description}</p>
                        <p className="mt-1 text-xs text-slate-500">{inc.date}</p>
                      </li>
                    );
                  })}
                </ul>
              ))}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Footer: jump to the other place this stop lives */}
      <div className="p-4 border-t border-slate-100 shrink-0">
        {context === "map" ? (
          <button
            onClick={() => navigate("maintenance", stop.id)}
            className="press w-full h-11 rounded-lg border border-slate-300 text-sm font-bold text-slate-700 hover:bg-slate-50 inline-flex items-center justify-center gap-2"
          >
            <Wrench className="w-4 h-4" aria-hidden="true" />
            Obrir a Manteniment
          </button>
        ) : (
          <button
            onClick={() => navigate("map", stop.id)}
            className="press w-full h-11 rounded-lg border border-slate-300 text-sm font-bold text-slate-700 hover:bg-slate-50 inline-flex items-center justify-center gap-2"
          >
            <MapPin className="w-4 h-4" aria-hidden="true" />
            Veure al mapa
          </button>
        )}
      </div>
    </div>
  );
}

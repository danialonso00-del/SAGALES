"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Thermometer,
  Camera,
  Wind,
  Volume2,
  LifeBuoy,
  Bluetooth,
  Bus,
  Users,
  Hammer,
  Moon,
  Droplets,
  Lock,
  ArrowRight,
} from "lucide-react";
import { busStops } from "@/lib/mockData";
import { ModuleId, SafetyEventKind, hash, moduleCatalog, profileFor } from "@/lib/smartStop";
import { EASE_OUT, SimTag, useNav, useNow, useTick } from "@/components/live";
import { SensorTile, readingsFor } from "@/components/stop/sensors";
import { statusMeta } from "@/components/stop/StopDetail";

const moduleIcons: Record<ModuleId, React.ElementType> = {
  climate: Thermometer,
  camera: Camera,
  air: Wind,
  noise: Volume2,
  sos: LifeBuoy,
  beacon: Bluetooth,
};

const eventIcons: Record<SafetyEventKind, { icon: React.ElementType; cls: string }> = {
  crowd: { icon: Users, cls: "text-amber-800 bg-amber-50" },
  "alone-night": { icon: Moon, cls: "text-indigo-800 bg-indigo-50" },
  vandalism: { icon: Hammer, cls: "text-red-800 bg-red-50" },
  "bus-pass": { icon: Bus, cls: "text-etra bg-blue-50" },
  sos: { icon: LifeBuoy, cls: "text-red-800 bg-red-50" },
};

// ─── Occupancy by hour (camera) ───────────────────────────────────────────────

const HOURS = Array.from({ length: 18 }, (_, i) => i + 6); // 06:00 to 23:00

function occupancyAt(stopId: string, hour: number, capacity: number) {
  const seed = Number(stopId.slice(-3));
  const morning = Math.exp(-((hour - 8) ** 2) / 2);
  const evening = 0.7 * Math.exp(-((hour - 18) ** 2) / 3);
  const base = 0.12 + 0.75 * morning + evening + 0.08 * hash(hour * 31 + seed);
  return Math.min(capacity, Math.round(base * capacity));
}

function OccupancyChart({ stopId, capacity }: { stopId: string; capacity: number }) {
  const now = useNow(60000);
  const current = now ? now.getHours() : 12;
  const values = HOURS.map((h) => occupancyAt(stopId, h, capacity));
  const peakIdx = values.indexOf(Math.max(...values));

  return (
    <div>
      <p className="text-sm text-slate-700">
        Pic a les <span className="font-extrabold text-slate-900">{String(HOURS[peakIdx]).padStart(2, "0")}:00</span> amb{" "}
        <span className="font-extrabold text-slate-900">{values[peakIdx]}</span> persones de {capacity} places.
      </p>
      <div className="mt-4 relative h-44" role="img" aria-label={`Ocupació per hores. Pic a les ${HOURS[peakIdx]}:00 amb ${values[peakIdx]} persones.`}>
        {/* Capacity line */}
        <div className="absolute inset-x-0 top-0 border-t border-dashed border-slate-300" aria-hidden="true">
          <span className="absolute right-0 -top-5 text-[11px] font-semibold text-slate-500">aforament {capacity}</span>
        </div>
        <div className="absolute inset-0 flex items-end gap-1">
          {HOURS.map((h, i) => {
            const future = h > current;
            const isNow = h === current;
            const pct = (values[i] / capacity) * 100;
            return (
              <div key={h} className="flex-1 h-full flex flex-col justify-end" title={`${h}:00 · ${values[i]} persones${future ? " (previsió)" : ""}`}>
                <motion.div
                  initial={{ height: 0 }}
                  animate={{ height: `${pct}%` }}
                  transition={{ duration: 0.55, delay: i * 0.025, ease: EASE_OUT }}
                  className={`rounded-t-[4px] ${
                    isNow
                      ? "bg-etra"
                      : future
                      ? "bg-white border border-dashed border-slate-400"
                      : pct > 80
                      ? "bg-amber-500"
                      : "bg-blue-300"
                  }`}
                />
              </div>
            );
          })}
        </div>
      </div>
      <div className="mt-1.5 flex gap-1 text-[11px] text-slate-500 tabular-nums" aria-hidden="true">
        {HOURS.map((h) => (
          <span key={h} className={`flex-1 text-center ${h === current ? "font-extrabold text-etra" : ""}`}>
            {h % 3 === 0 || h === current ? h : ""}
          </span>
        ))}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-700">
        <li className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-blue-300" aria-hidden="true" />Mesurat</li>
        <li className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-etra" aria-hidden="true" />Ara</li>
        <li className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-amber-500" aria-hidden="true" />Més del 80%</li>
        <li className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm border border-dashed border-slate-400" aria-hidden="true" />Previsió</li>
      </ul>
    </div>
  );
}

// ─── Automatic rules ──────────────────────────────────────────────────────────

interface Rule {
  id: string;
  needs: ModuleId;
  icon: React.ElementType;
  when: string;
  then: string;
  lastKind?: SafetyEventKind;
}

const rules: Rule[] = [
  { id: "night", needs: "camera", icon: Moon, when: "Una persona espera sola entre les 22:00 i les 6:00", then: "La marquesina puja la llum al 100% i el centre de control rep un avís", lastKind: "alone-night" },
  { id: "crowd", needs: "camera", icon: Users, when: "L'ocupació supera el 80% de l'aforament", then: "Explotació rep una proposta de reforç de la línia", lastKind: "crowd" },
  { id: "vandal", needs: "camera", icon: Hammer, when: "Es detecta un impacte al vidre o una pintada", then: "Es crea una ordre de treball amb una imatge fixa de l'incident", lastKind: "vandalism" },
  { id: "bus", needs: "camera", icon: Bus, when: "Passa un autobús per davant de la parada", then: "S'envia l'hora de pas real al sistema d'ajuda a l'explotació", lastKind: "bus-pass" },
  { id: "sos", needs: "sos", icon: LifeBuoy, when: "Algú prem el botó d'ajuda", then: "Truca al centre de control i obre la càmera per donar context", lastKind: "sos" },
  { id: "cond", needs: "climate", icon: Droplets, when: "Humitat per sobre del 75% amb menys de 20 °C", then: "Manteniment rep un avís de risc de condensació a la pantalla" },
];

function RuleList({ stopId }: { stopId: string }) {
  const p = profileFor(stopId);
  const [off, setOff] = useState<Set<string>>(new Set());
  const toggle = (id: string) =>
    setOff((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  return (
    <ul className="space-y-2.5">
      {rules.map((r) => {
        const available = p.modules[r.needs] === "installed" || p.modules[r.needs] === "pilot";
        const on = available && !off.has(r.id);
        const last = r.lastKind ? p.events?.find((e) => e.kind === r.lastKind) : undefined;
        const Icon = r.icon;
        return (
          <li key={r.id} className={`rounded-xl border p-3 flex gap-3 ${available ? "border-slate-200 bg-white" : "border-dashed border-slate-300 bg-slate-50/60"}`}>
            <span className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${on ? "bg-blue-50 text-etra" : "bg-slate-100 text-slate-400"}`}>
              <Icon className="w-4 h-4" aria-hidden="true" />
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-sm text-slate-800">
                <span className="font-bold">Si</span> {r.when.charAt(0).toLowerCase() + r.when.slice(1)}
              </p>
              <p className="text-sm text-slate-700 flex gap-1">
                <ArrowRight className="w-4 h-4 mt-0.5 shrink-0 text-slate-400" aria-hidden="true" />
                {r.then}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {!available
                  ? `Requereix: ${moduleCatalog[r.needs].name.toLowerCase()}`
                  : last
                  ? `Última vegada: ${last.time.toLowerCase()}`
                  : "No s'ha activat avui"}
              </p>
            </div>
            {available && (
              <button
                role="switch"
                aria-checked={on}
                aria-label={`${on ? "Desactivar" : "Activar"} la regla`}
                onClick={() => toggle(r.id)}
                className={`relative self-start mt-1 w-11 h-6 rounded-full transition-colors shrink-0 ${on ? "bg-etra" : "bg-slate-300"}`}
              >
                <span
                  className="absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform duration-200"
                  style={{ transform: on ? "translateX(20px)" : "translateX(0)", transitionTimingFunction: "var(--ease-out)" }}
                />
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}

// ─── Section ──────────────────────────────────────────────────────────────────

const useCases: { group: string; items: { title: string; text: string; needs: ModuleId[] }[] }[] = [
  {
    group: "Seguretat",
    items: [
      { title: "Ningú espera sol a les fosques", text: "Si la càmera detecta una persona sola de nit, la marquesina puja la llum i el centre de control rep un avís.", needs: ["camera"] },
      { title: "Botó d'ajuda amb veu", text: "El viatger parla directament amb el centre de control. La càmera dona context a qui respon.", needs: ["sos", "camera"] },
    ],
  },
  {
    group: "Servei",
    items: [
      { title: "Reforços quan la parada s'omple", text: "El recompte de persones per franja horària mostra on falta oferta, amb dades de la parada i no només de validacions.", needs: ["camera"] },
      { title: "Hora de pas real", text: "La càmera reconeix l'autobús quan passa i en registra l'hora, per contrastar-la amb l'horari previst.", needs: ["camera"] },
    ],
  },
  {
    group: "Manteniment",
    items: [
      { title: "Vandalisme detectat a l'instant", text: "Un impacte al vidre o una pintada generen una ordre de treball amb la foto de l'incident, no amb vídeo continu.", needs: ["camera"] },
      { title: "Pantalla protegida del clima", text: "Amb humitat alta i temperatura baixa hi ha risc de condensació. El sensor avisa abans que la pantalla falli.", needs: ["climate"] },
    ],
  },
  {
    group: "Ciutat i accessibilitat",
    items: [
      { title: "Dades d'aire i soroll per als ajuntaments", text: "Cada parada es converteix en un punt de mesura a peu de carrer que es pot compartir amb el municipi.", needs: ["air", "noise"] },
      { title: "Properes sortides en veu alta", text: "Una persona amb discapacitat visual prem un botó o rep l'avís al mòbil per Bluetooth.", needs: ["beacon"] },
    ],
  },
];

export default function SmartStop() {
  const { stopId, navigate } = useNav();
  const [selectedId, setSelectedId] = useState(stopId ?? "stop-001");
  const tick = useTick(3000);

  const stop = busStops.find((s) => s.id === selectedId) ?? busStops[0];
  const profile = profileFor(stop.id);
  const readings = readingsFor(stop, tick);
  const active = readings.filter((r) => r.state === "installed" || r.state === "pilot");
  const missing = readings.filter((r) => !(r.state === "installed" || r.state === "pilot"));
  const hasCam = profile.modules.camera === "pilot";
  const offline = stop.status === "offline";
  const pilotStops = busStops.filter((s) => profileFor(s.id).modules.camera === "pilot");

  return (
    <div className="space-y-8">
      {/* Stop picker */}
      <div role="group" aria-label="Tria una parada" className="flex flex-wrap gap-1.5">
        {busStops.map((s) => {
          const sel = s.id === selectedId;
          const pilot = profileFor(s.id).modules.camera === "pilot";
          return (
            <button
              key={s.id}
              onClick={() => setSelectedId(s.id)}
              aria-pressed={sel}
              className={`press h-10 px-3 rounded-lg border text-sm font-bold inline-flex items-center gap-2 ${
                sel ? "bg-etra text-white border-etra" : "bg-white text-slate-700 border-slate-200 hover:border-blue-300"
              }`}
            >
              <span className="w-2 h-2 rounded-full" style={{ background: statusMeta[s.status].dot }} aria-hidden="true" />
              {s.name}
              {pilot && (
                <span className={`text-[10px] font-bold rounded px-1 ${sel ? "bg-white/20 text-white" : "bg-blue-50 text-etra"}`}>
                  pilot
                </span>
              )}
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={stop.id}
          initial={{ opacity: 0, transform: "translateY(6px)" }}
          animate={{ opacity: 1, transform: "translateY(0px)" }}
          exit={{ opacity: 0, transition: { duration: 0.1 } }}
          transition={{ duration: 0.25, ease: EASE_OUT }}
          className="space-y-6"
        >
          {/* Sensors */}
          <section aria-labelledby="sens-title">
            <div className="flex flex-wrap items-end justify-between gap-3 mb-3">
              <div>
                <h2 id="sens-title" className="text-xl font-extrabold text-slate-900">
                  Sensors de {stop.name}
                </h2>
                <p className="text-sm text-slate-600">
                  {offline
                    ? `Sense lectures: la pantalla no respon (${stop.lastSync.toLowerCase()}).`
                    : `${active.length} lectures actives${missing.length ? `, ${new Set(missing.map((m) => m.module)).size} mòduls encara per instal·lar` : ""}.`}
                </p>
              </div>
              <button
                onClick={() => navigate("map", stop.id)}
                className="press h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm font-bold text-etra hover:bg-blue-50"
              >
                Veure al mapa
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
              {active.map((r) => (
                <SensorTile key={r.key} r={r} size="lg" />
              ))}
            </div>
            {missing.length > 0 && (
              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
                {missing.map((r) => (
                  <SensorTile key={r.key} r={r} />
                ))}
              </div>
            )}
          </section>

          <div className="grid grid-cols-1 xl:grid-cols-5 gap-6 items-start">
            {/* Occupancy */}
            <section aria-labelledby="occ-title" className="xl:col-span-3 bg-white rounded-2xl border border-slate-200 p-5">
              <div className="flex items-start justify-between gap-2 mb-2">
                <h3 id="occ-title" className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <Camera className="w-4 h-4 text-etra" aria-hidden="true" />
                  Ocupació d&apos;avui per hores
                </h3>
                {hasCam && <SimTag />}
              </div>
              {hasCam && !offline ? (
                <>
                  <OccupancyChart stopId={stop.id} capacity={profile.capacity ?? 20} />
                  {profile.events && profile.events.length > 0 && (
                    <div className="mt-6">
                      <h4 className="text-sm font-extrabold text-slate-900 mb-2">Esdeveniments detectats</h4>
                      <ul className="divide-y divide-slate-100">
                        {profile.events.map((ev) => {
                          const cfg = eventIcons[ev.kind];
                          const Icon = cfg.icon;
                          return (
                            <li key={ev.id} className="py-2.5 flex gap-3">
                              <span className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${cfg.cls}`}>
                                <Icon className="w-4 h-4" aria-hidden="true" />
                              </span>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-semibold text-slate-800">{ev.text}</p>
                                <p className="text-xs text-slate-600">{ev.action}</p>
                              </div>
                              <span className="text-xs text-slate-500 tabular-nums whitespace-nowrap">{ev.time}</span>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )}
                </>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-300 p-5">
                  <p className="text-sm font-bold text-slate-800">
                    {offline ? "Sense dades mentre la parada estigui fora de línia" : "Aquesta parada encara no té càmera"}
                  </p>
                  <p className="text-sm text-slate-600 mt-1">
                    Amb el mòdul de càmera, aquí veuries quantes persones esperen a cada hora i quan s&apos;omple la parada.
                    Prova-ho en una parada del pilot:
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {pilotStops.map((s) => (
                      <button
                        key={s.id}
                        onClick={() => setSelectedId(s.id)}
                        className="press h-10 px-3 rounded-lg bg-blue-50 text-sm font-bold text-etra hover:bg-blue-100"
                      >
                        {s.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* Rules */}
            <section aria-labelledby="rules-title" className="xl:col-span-2">
              <h3 id="rules-title" className="text-base font-extrabold text-slate-900">Què fa la parada sola</h3>
              <p className="text-sm text-slate-600 mb-3">Regles que s&apos;executen a la parada sense que ningú hi intervingui.</p>
              <RuleList key={stop.id} stopId={stop.id} />
            </section>
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Why a smart stop */}
      <section aria-labelledby="uc-title" className="border-t border-slate-200 pt-8">
        <div className="max-w-2xl">
          <h2 id="uc-title" className="text-2xl font-extrabold text-slate-900">
            Què guanya ETRA si la parada també veu i escolta
          </h2>
          <p className="mt-1 text-slate-600">
            La pantalla e-paper ja té connexió, alimentació i un sensor de clima. Afegir mòduls a la mateixa marquesina converteix cada parada en un punt de dades i de seguretat.
          </p>
        </div>

        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-8">
          {useCases.map((g) => (
            <div key={g.group}>
              <h3 className="text-sm font-extrabold text-etra mb-3">{g.group}</h3>
              <ul className="space-y-4">
                {g.items.map((uc) => (
                  <li key={uc.title}>
                    <p className="font-bold text-slate-900">{uc.title}</p>
                    <p className="text-sm text-slate-700">{uc.text}</p>
                    <p className="mt-1.5 flex flex-wrap gap-1.5">
                      {uc.needs.map((n) => {
                        const Icon = moduleIcons[n];
                        return (
                          <span key={n} className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                            <Icon className="w-3 h-3" aria-hidden="true" />
                            {moduleCatalog[n].name}
                          </span>
                        );
                      })}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-8 rounded-2xl bg-slate-900 text-white p-5 sm:p-6 flex gap-4">
          <Lock className="w-6 h-6 text-blue-200 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-bold">Privacitat des del disseny (proposta)</p>
            <p className="mt-1 text-sm text-slate-200 max-w-3xl">
              El vídeo es processa al mateix equip de la marquesina i no surt de la parada. Al servidor només arriben recomptes, esdeveniments i, si hi ha un incident, una imatge fixa difuminada. El micròfon mesura decibels i no grava. Aquest plantejament s&apos;ha de validar amb el delegat de protecció de dades d&apos;ETRA abans del pilot.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

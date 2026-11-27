"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Thermometer,
  Droplets,
  Camera,
  Wind,
  Volume2,
  LifeBuoy,
  Bluetooth,
  Bus,
  Users,
  ShieldAlert,
  Hammer,
  Moon,
  WifiOff,
  Lock,
} from "lucide-react";
import { busStops } from "@/lib/mockData";
import {
  ModuleId,
  ModuleState,
  SafetyEventKind,
  drift,
  hash,
  moduleCatalog,
  profileFor,
  series,
  waitingAt,
} from "@/lib/smartStop";
import { AnimatedNumber, EASE_OUT, SimTag, Sparkline, useNav, useTick } from "@/components/live";

const moduleIcons: Record<ModuleId, React.ElementType> = {
  climate: Thermometer,
  camera: Camera,
  air: Wind,
  noise: Volume2,
  sos: LifeBuoy,
  beacon: Bluetooth,
};

const stateBadge: Record<ModuleState | "none", { label: string; cls: string }> = {
  installed: { label: "Instal·lat", cls: "bg-green-50 text-green-800 border-green-200" },
  pilot: { label: "Pilot (simulat)", cls: "bg-blue-50 text-etra border-blue-200" },
  proposed: { label: "Proposat", cls: "bg-white text-slate-600 border-dashed border-slate-300" },
  none: { label: "No inclòs", cls: "bg-white text-slate-500 border-slate-200" },
};

const eventIcons: Record<SafetyEventKind, { icon: React.ElementType; cls: string }> = {
  crowd: { icon: Users, cls: "text-amber-700 bg-amber-50" },
  "alone-night": { icon: Moon, cls: "text-indigo-700 bg-indigo-50" },
  vandalism: { icon: Hammer, cls: "text-red-700 bg-red-50" },
  "bus-pass": { icon: Bus, cls: "text-etra bg-blue-50" },
  sos: { icon: LifeBuoy, cls: "text-red-700 bg-red-50" },
};

type Scenario = "now" | "peak" | "night";

// ─── Anonymised camera view ───────────────────────────────────────────────────
// What leaves the stop is positions and counts. Drawn as a plan, never as video.

function OccupancyPlan({ count, capacity, tick, scenario }: { count: number; capacity: number; tick: number; scenario: Scenario }) {
  const night = scenario === "night";
  const people = Array.from({ length: count }, (_, i) => {
    // Each person keeps an anchor and shuffles a little every tick
    // Waiting area: under the roof, left of the e-paper screen
    const ax = 40 + hash(i * 13 + 1) * 170;
    const ay = 40 + hash(i * 29 + 2) * 46;
    const jx = (hash(i * 7 + tick * 3) - 0.5) * 10;
    const jy = (hash(i * 11 + tick * 5) - 0.5) * 6;
    return { id: i, x: ax + jx, y: ay + jy };
  });
  const busVisible = tick % 5 === 0;

  return (
    <svg viewBox="0 0 320 160" className="w-full h-auto rounded-xl" role="img" aria-label={`Vista anonimitzada: ${count} persones esperant`}>
      <rect width="320" height="160" fill={night ? "#0b1f3a" : "#f1f5f9"} style={{ transition: "fill 400ms ease" }} />
      {/* Shelter roof and back wall */}
      <rect x="24" y="16" width="272" height="10" rx="3" fill={night ? "#1e3a5f" : "#cbd5e1"} />
      {/* Lighting: full when someone waits alone at night */}
      <motion.rect
        x="24" y="26" width="272" height="72"
        fill="#fde68a"
        animate={{ opacity: night ? (count > 0 ? 0.28 : 0.08) : 0 }}
        transition={{ duration: 0.5 }}
      />
      <rect x="40" y="88" width="120" height="6" rx="2" fill={night ? "#334155" : "#94a3b8"} />
      {/* E-paper screen */}
      <rect x="230" y="30" width="44" height="30" rx="3" fill={night ? "#e2e8f0" : "#ffffff"} stroke="#002E5F" strokeWidth="1.5" />
      <text x="252" y="49" textAnchor="middle" fontSize="8" fontWeight="700" fill="#002E5F">e-paper</text>
      {/* Curb and road */}
      <rect x="0" y="104" width="320" height="4" fill={night ? "#475569" : "#94a3b8"} />
      <rect x="0" y="108" width="320" height="52" fill={night ? "#111827" : "#e2e8f0"} />
      <line x1="0" y1="134" x2="320" y2="134" stroke={night ? "#475569" : "#ffffff"} strokeWidth="2" strokeDasharray="12 10" />

      <AnimatePresence>
        {busVisible && (
          <motion.g
            key={`bus-${tick}`}
            initial={{ x: -90 }}
            animate={{ x: 330 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 2.6, ease: [0.45, 0, 0.55, 1] }}
          >
            <rect x="0" y="112" width="80" height="20" rx="4" fill="#002E5F" />
            <rect x="6" y="116" width="54" height="7" rx="1" fill="#bdd2e8" />
            <text x="70" y="126" textAnchor="middle" fontSize="7" fontWeight="800" fill="#ffffff">e13</text>
          </motion.g>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {people.map((p) => (
          <motion.g
            key={p.id}
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1, x: p.x, y: p.y }}
            exit={{ opacity: 0, scale: 0.6 }}
            transition={{ duration: 0.8, ease: EASE_OUT }}
          >
            <circle r="9" fill={night ? "#fbbf24" : "#0B4A8F"} opacity="0.15" />
            <circle r="4.5" fill={night ? "#fbbf24" : "#0B4A8F"} />
          </motion.g>
        ))}
      </AnimatePresence>

      <text x="296" y="152" textAnchor="end" fontSize="8" fill={night ? "#cbd5e1" : "#475569"}>
        aforament {capacity}
      </text>
    </svg>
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
  const [scenario, setScenario] = useState<Scenario>("now");
  const tick = useTick(3000);

  const stop = busStops.find((s) => s.id === selectedId) ?? busStops[0];
  const profile = profileFor(stop.id);
  const seed = Number(stop.id.slice(-3));
  const offline = stop.status === "offline";

  const temp = drift(stop.temperature, 0.6, seed, tick);
  const hum = drift(profile.humidity, 2, seed + 50, tick);
  const condensation = hum > 75 && temp < 20;

  const hasCam = profile.modules.camera === "pilot";
  const baseCount = waitingAt(stop.id, tick) ?? 0;
  const capacity = profile.capacity ?? 0;
  const count = scenario === "peak" ? Math.round(capacity * 0.9) : scenario === "night" ? 1 : baseCount;

  const pilotStops = busStops.filter((s) => profileFor(s.id).modules.camera === "pilot");

  return (
    <div className="space-y-8">
      {/* Stop picker */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <label htmlFor="stop-pick" className="text-sm font-bold text-slate-700 shrink-0">
          Parada
        </label>
        <select
          id="stop-pick"
          value={selectedId}
          onChange={(e) => {
            setSelectedId(e.target.value);
            setScenario("now");
          }}
          className="h-11 w-full sm:w-80 rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-800"
        >
          {busStops.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name} ({s.code}){profileFor(s.id).modules.camera === "pilot" ? " · pilot complet" : ""}
            </option>
          ))}
        </select>
        <p className="text-sm text-slate-600">
          Pilot complet a {pilotStops.map((s) => s.name).join(", ")}.
        </p>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={stop.id}
          initial={{ opacity: 0, filter: "blur(4px)" }}
          animate={{ opacity: 1, filter: "blur(0px)" }}
          exit={{ opacity: 0, filter: "blur(4px)", transition: { duration: 0.12 } }}
          transition={{ duration: 0.25, ease: EASE_OUT }}
          className="grid grid-cols-1 xl:grid-cols-5 gap-6 items-start"
        >
          {/* Camera: the hero of this screen when the stop has one */}
          <section aria-labelledby="cam-title" className="xl:col-span-3 bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="px-5 pt-5 flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 id="cam-title" className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                  <Camera className="w-5 h-5 text-etra" aria-hidden="true" />
                  Què passa a {stop.name}
                </h2>
                <p className="text-sm text-slate-600">Vista anonimitzada: només posicions, mai imatge.</p>
              </div>
              {hasCam && <SimTag />}
            </div>

            {offline ? (
              <div className="m-5 rounded-xl bg-red-50 border border-red-200 p-5 flex gap-3">
                <WifiOff className="w-5 h-5 text-red-700 shrink-0" aria-hidden="true" />
                <div>
                  <p className="text-sm font-bold text-red-900">Sense dades: la parada està fora de línia</p>
                  <p className="text-sm text-red-800">Última connexió {stop.lastSync.toLowerCase()}. Quan torni a connectar es recuperaran les lectures.</p>
                  <button onClick={() => navigate("maintenance")} className="press mt-3 h-10 px-3 rounded-lg bg-white border border-red-300 text-sm font-bold text-red-800 hover:bg-red-100">
                    Veure la incidència
                  </button>
                </div>
              </div>
            ) : !hasCam ? (
              <div className="m-5 rounded-xl border border-dashed border-slate-300 p-6 text-center">
                <Camera className="w-8 h-8 text-slate-400 mx-auto" aria-hidden="true" />
                <p className="mt-2 text-sm font-bold text-slate-800">Aquesta parada encara no té càmera</p>
                <p className="text-sm text-slate-600 max-w-md mx-auto">
                  Ara només mesura temperatura i humitat. Mira com funcionaria amb el mòdul de càmera en una parada del pilot.
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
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
            ) : (
              <div className="p-5 space-y-4">
                <div className="flex flex-wrap items-center gap-3 justify-between">
                  <div role="group" aria-label="Escenari" className="inline-flex rounded-lg border border-slate-300 p-1 bg-slate-50">
                    {([
                      ["now", "Ara"],
                      ["peak", "Hora punta"],
                      ["night", "Nit"],
                    ] as const).map(([id, label]) => (
                      <button
                        key={id}
                        aria-pressed={scenario === id}
                        onClick={() => setScenario(id)}
                        className={`relative h-9 px-3 rounded-md text-sm font-bold transition-colors ${scenario === id ? "text-white" : "text-slate-600 hover:text-etra"}`}
                      >
                        {scenario === id && (
                          <motion.span layoutId="scenario" className="absolute inset-0 rounded-md bg-etra" transition={{ type: "spring", duration: 0.3, bounce: 0.1 }} />
                        )}
                        <span className="relative">{label}</span>
                      </button>
                    ))}
                  </div>
                  <p className="text-sm text-slate-700">
                    <span className="text-2xl font-extrabold text-slate-900 align-middle">
                      <AnimatedNumber value={count} />
                    </span>{" "}
                    {count === 1 ? "persona esperant" : "persones esperant"}
                  </p>
                </div>

                <OccupancyPlan count={count} capacity={capacity} tick={tick} scenario={scenario} />

                <AnimatePresence mode="wait">
                  {scenario !== "now" && (
                    <motion.div
                      key={scenario}
                      initial={{ opacity: 0, transform: "translateY(4px)" }}
                      animate={{ opacity: 1, transform: "translateY(0px)" }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.2, ease: EASE_OUT }}
                      className={`rounded-xl p-4 flex gap-3 ${scenario === "night" ? "bg-indigo-50 border border-indigo-200" : "bg-amber-50 border border-amber-200"}`}
                    >
                      {scenario === "night" ? (
                        <Moon className="w-5 h-5 text-indigo-700 shrink-0" aria-hidden="true" />
                      ) : (
                        <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0" aria-hidden="true" />
                      )}
                      <p className="text-sm text-slate-800">
                        {scenario === "night" ? (
                          <>
                            <span className="font-bold">Una persona sola a les 23:47.</span> La marquesina puja la llum al 100% i el centre de control rep un avís amb la ubicació.
                          </>
                        ) : (
                          <>
                            <span className="font-bold">{count} de {capacity} places ocupades.</span> Explotació rep una proposta de reforç per a la línia e13 abans que la parada es col·lapsi.
                          </>
                        )}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>

                <div>
                  <h3 className="text-sm font-extrabold text-slate-900 mb-2">Esdeveniments detectats</h3>
                  <ul className="divide-y divide-slate-100">
                    {(profile.events ?? []).map((ev) => {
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
              </div>
            )}
          </section>

          <div className="xl:col-span-2 space-y-4">
            {/* Climate: the sensor that already exists */}
            <section aria-labelledby="clim-title" className="bg-white rounded-2xl border border-slate-200 p-5">
              <div className="flex items-center justify-between gap-2">
                <h3 id="clim-title" className="text-sm font-extrabold text-slate-900">Clima a la marquesina</h3>
                <span className={`text-[11px] font-bold border rounded-md px-1.5 py-0.5 ${stateBadge.installed.cls}`}>Instal·lat</span>
              </div>
              {offline ? (
                <p className="mt-3 text-sm text-slate-600">Sense lectures mentre la pantalla estigui fora de línia.</p>
              ) : (
                <>
                  <div className="mt-4 grid grid-cols-2 gap-4">
                    <div>
                      <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                        <Thermometer className="w-3.5 h-3.5" aria-hidden="true" /> Temperatura
                      </p>
                      <p className="text-3xl font-extrabold text-slate-900">
                        <AnimatedNumber value={temp} decimals={1} />
                        <span className="text-base font-bold text-slate-500">°C</span>
                      </p>
                      <Sparkline values={series(stop.temperature, 0.6, seed, tick)} width={130} label="Temperatura, darrers minuts" />
                    </div>
                    <div>
                      <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                        <Droplets className="w-3.5 h-3.5" aria-hidden="true" /> Humitat
                      </p>
                      <p className="text-3xl font-extrabold text-slate-900">
                        <AnimatedNumber value={hum} />
                        <span className="text-base font-bold text-slate-500">%</span>
                      </p>
                      <Sparkline values={series(profile.humidity, 2, seed + 50, tick)} width={130} color="#1d548c" label="Humitat, darrers minuts" />
                    </div>
                  </div>
                  <p className={`mt-3 text-sm rounded-lg px-3 py-2 ${condensation ? "bg-amber-50 text-amber-900" : "bg-slate-50 text-slate-700"}`}>
                    {condensation
                      ? "Risc de condensació a la pantalla. Es recomana revisar el segellat."
                      : "Dins del rang de funcionament de la pantalla."}
                  </p>
                </>
              )}
            </section>

            {/* Air and noise: pilot */}
            {!offline && (profile.pm25 !== undefined || profile.noise !== undefined) && (
              <section aria-labelledby="air-title" className="bg-white rounded-2xl border border-slate-200 p-5">
                <div className="flex items-center justify-between gap-2">
                  <h3 id="air-title" className="text-sm font-extrabold text-slate-900">Aire i soroll</h3>
                  <SimTag />
                </div>
                <dl className="mt-3 grid grid-cols-3 gap-3">
                  {profile.pm25 !== undefined && (
                    <div>
                      <dt className="text-xs font-semibold text-slate-600">PM2.5</dt>
                      <dd className="text-xl font-extrabold text-slate-900">
                        <AnimatedNumber value={drift(profile.pm25, 2, seed + 9, tick)} />
                        <span className="text-xs font-bold text-slate-500"> µg/m³</span>
                      </dd>
                    </div>
                  )}
                  {profile.no2 !== undefined && (
                    <div>
                      <dt className="text-xs font-semibold text-slate-600">NO₂</dt>
                      <dd className="text-xl font-extrabold text-slate-900">
                        <AnimatedNumber value={drift(profile.no2, 4, seed + 17, tick)} />
                        <span className="text-xs font-bold text-slate-500"> µg/m³</span>
                      </dd>
                    </div>
                  )}
                  {profile.noise !== undefined && (
                    <div>
                      <dt className="text-xs font-semibold text-slate-600">Soroll</dt>
                      <dd className="text-xl font-extrabold text-slate-900">
                        <AnimatedNumber value={drift(profile.noise, 3, seed + 23, tick)} />
                        <span className="text-xs font-bold text-slate-500"> dB(A)</span>
                      </dd>
                    </div>
                  )}
                </dl>
              </section>
            )}

            {/* Module inventory for this stop */}
            <section aria-labelledby="mod-title" className="bg-white rounded-2xl border border-slate-200 p-5">
              <h3 id="mod-title" className="text-sm font-extrabold text-slate-900">Mòduls d&apos;aquesta parada</h3>
              <ul className="mt-3 space-y-3">
                {(Object.keys(moduleCatalog) as ModuleId[]).map((id) => {
                  const m = moduleCatalog[id];
                  const state = profile.modules[id] ?? "none";
                  const Icon = moduleIcons[id];
                  return (
                    <li key={id} className="flex gap-3">
                      <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${state === "installed" || state === "pilot" ? "text-etra" : "text-slate-400"}`} aria-hidden="true" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-slate-800">{m.name}</p>
                        <p className="text-xs text-slate-600">{m.measures}</p>
                      </div>
                      <span className={`self-start text-[11px] font-bold border rounded-md px-1.5 py-0.5 whitespace-nowrap ${stateBadge[state].cls}`}>
                        {stateBadge[state].label}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </section>
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Why a smart stop: use cases, grouped by who benefits */}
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

// Smart Stop sensor model.
// "installed" = the e-paper unit already reports it (temperature and humidity).
// "pilot" = proposed module, shown with simulated data on a few stops so ETRA can see it working.
// "proposed" = part of the catalogue, not shown with data on that stop.

export type ModuleId = "climate" | "camera" | "air" | "noise" | "sos" | "beacon";
export type ModuleState = "installed" | "pilot" | "proposed";

export interface ModuleInfo {
  id: ModuleId;
  name: string;
  hardware: string;
  measures: string;
}

export const moduleCatalog: Record<ModuleId, ModuleInfo> = {
  climate: {
    id: "climate",
    name: "Temperatura i humitat",
    hardware: "Sensor integrat a la pantalla e-paper",
    measures: "°C i % d'humitat relativa cada minut",
  },
  camera: {
    id: "camera",
    name: "Càmera amb visió a la vora",
    hardware: "Càmera gran angular i processador a la marquesina",
    measures: "Persones esperant, pas d'autobusos i incidents. Sense enviar vídeo",
  },
  air: {
    id: "air",
    name: "Qualitat de l'aire",
    hardware: "Sensor òptic de partícules i NO₂",
    measures: "PM2.5 i NO₂ cada 5 minuts",
  },
  noise: {
    id: "noise",
    name: "Soroll ambiental",
    hardware: "Micròfon de mesura de nivell (no grava àudio)",
    measures: "Nivell sonor en dB(A)",
  },
  sos: {
    id: "sos",
    name: "Botó d'ajuda",
    hardware: "Polsador amb intercomunicador al centre de control",
    measures: "Trucades d'ajuda i temps de resposta",
  },
  beacon: {
    id: "beacon",
    name: "Avís per veu i balisa BLE",
    hardware: "Altaveu i balisa Bluetooth",
    measures: "Llegeix les properes sortides per a persones amb discapacitat visual",
  },
};

export type SafetyEventKind = "crowd" | "alone-night" | "vandalism" | "bus-pass" | "sos";

export interface SafetyEvent {
  id: string;
  kind: SafetyEventKind;
  time: string;
  text: string;
  action: string;
}

export interface SmartProfile {
  humidity: number;
  modules: Partial<Record<ModuleId, ModuleState>>;
  // Pilot-only baselines for the simulation
  waiting?: number;
  capacity?: number;
  pm25?: number;
  no2?: number;
  noise?: number;
  events?: SafetyEvent[];
}

const climateOnly = (humidity: number): SmartProfile => ({
  humidity,
  modules: { climate: "installed" },
});

export const smartProfiles: Record<string, SmartProfile> = {
  "stop-001": {
    humidity: 58,
    modules: { climate: "installed", camera: "pilot", air: "pilot", noise: "pilot", sos: "pilot", beacon: "pilot" },
    waiting: 9,
    capacity: 18,
    pm25: 14,
    no2: 31,
    noise: 64,
    events: [
      { id: "e1", kind: "bus-pass", time: "08:41", text: "Pas de l'e13 detectat amb 2 min de retard", action: "Temps de pas real enviat al SAE" },
      { id: "e2", kind: "crowd", time: "08:12", text: "16 persones esperant, a prop de l'aforament", action: "Proposta de reforç enviada a explotació" },
      { id: "e3", kind: "alone-night", time: "23:47", text: "Una persona sola esperant a la nit", action: "Il·luminació de la marquesina al 100%" },
      { id: "e4", kind: "vandalism", time: "03:15", text: "Impacte al vidre lateral", action: "Ordre de treball creada per a manteniment" },
    ],
  },
  "stop-002": {
    humidity: 61,
    modules: { climate: "installed", camera: "pilot", air: "pilot", noise: "proposed", sos: "proposed", beacon: "pilot" },
    waiting: 5,
    capacity: 12,
    pm25: 11,
    no2: 24,
    events: [
      { id: "e1", kind: "bus-pass", time: "08:38", text: "Pas del 348 detectat a l'hora", action: "Temps de pas real enviat al SAE" },
      { id: "e2", kind: "sos", time: "Ahir 21:05", text: "Botó d'ajuda premut", action: "Atès pel centre de control en 40 s" },
    ],
  },
  "stop-003": { humidity: 74, modules: { climate: "installed" } },
  "stop-004": climateOnly(57),
  "stop-005": climateOnly(63),
  "stop-006": {
    humidity: 54,
    modules: { climate: "installed", camera: "pilot", air: "pilot", noise: "pilot", sos: "pilot", beacon: "proposed" },
    waiting: 14,
    capacity: 24,
    pm25: 19,
    no2: 46,
    noise: 71,
    events: [
      { id: "e1", kind: "crowd", time: "08:30", text: "22 persones esperant a l'hora punta", action: "Proposta de reforç de l'e13 enviada" },
      { id: "e2", kind: "bus-pass", time: "08:27", text: "Pas de l'e13 detectat a l'hora", action: "Temps de pas real enviat al SAE" },
    ],
  },
  "stop-007": climateOnly(80),
  "stop-008": climateOnly(66),
  "stop-009": climateOnly(59),
};

export function profileFor(stopId: string): SmartProfile {
  return smartProfiles[stopId] ?? climateOnly(60);
}

export function hasCamera(stopId: string) {
  return profileFor(stopId).modules.camera === "pilot";
}

// Deterministic pseudo-random, so the server render and the first client render match.
export function hash(n: number) {
  const x = Math.sin(n * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

/** A value that drifts smoothly over time. `tick` advances every few seconds. */
export function drift(base: number, amplitude: number, seed: number, tick: number) {
  return base + amplitude * Math.sin((tick + seed) / 5) + amplitude * 0.5 * (hash(tick * 7 + seed) - 0.5);
}

/** The last `length` samples ending at `tick`, for sparklines. */
export function series(base: number, amplitude: number, seed: number, tick: number, length = 24) {
  return Array.from({ length }, (_, i) => drift(base, amplitude, seed, tick - length + 1 + i));
}

/** People waiting now at a pilot stop. Whole numbers, never above capacity. */
export function waitingAt(stopId: string, tick: number) {
  const p = profileFor(stopId);
  if (p.waiting === undefined || p.capacity === undefined) return null;
  const seed = Number(stopId.slice(-3));
  const v = Math.round(drift(p.waiting, p.waiting * 0.35, seed, tick));
  return Math.max(0, Math.min(p.capacity, v));
}

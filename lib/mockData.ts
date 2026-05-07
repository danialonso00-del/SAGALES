export type StopStatus = "online" | "warning" | "offline" | "maintenance";

export interface BusStop {
  id: string;
  displayId: string;
  name: string;
  code: string;
  location: string;
  municipality: string;
  status: StopStatus;
  lastSync: string;
  signal: number; // 0-100
  battery: number | null; // null = mains powered
  firmware: string;
  powerSource: "mains" | "solar" | "battery";
  temperature: number;
  currentContent: string;
  campaign: string | null;
  incident: string | null;
  coordinates: { x: number; y: number }; // legacy % position
  latlng: [number, number]; // real WGS-84 coordinates
  lines: BusLine[];
  area: string;
}

export interface BusLine {
  line: string;
  destination: string;
  minutes: number;
}

export interface Campaign {
  id: string;
  name: string;
  client: string;
  status: "active" | "scheduled" | "draft" | "expired";
  type: "commerce" | "transport" | "municipal" | "sagales";
  targets: string[];
  startDate: string;
  endDate: string;
  message: string;
  impressions: number;
  stops: number;
}

export interface Incident {
  id: string;
  stopId: string;
  stopName: string;
  type: string;
  severity: "low" | "medium" | "high";
  status: "open" | "resolved" | "scheduled";
  date: string;
  description: string;
}

export interface ActivityEvent {
  id: string;
  type: "sync" | "alert" | "warning" | "update" | "maintenance";
  message: string;
  time: string;
  stop?: string;
}

// ─── Bus Stops ────────────────────────────────────────────────────────────────

export const busStops: BusStop[] = [
  {
    id: "stop-001",
    displayId: "MTI-SAG-001",
    name: "Sabadell Centre",
    code: "SAB-001",
    location: "Plaça de Catalunya, Sabadell",
    municipality: "Sabadell",
    area: "Vallès Occidental",
    status: "online",
    lastSync: "Fa 2 min",
    signal: 94,
    battery: null,
    firmware: "v2.4.1",
    powerSource: "mains",
    temperature: 24,
    currentContent: "Horaris i alertes de servei actius",
    campaign: "Festa Major Sabadell 2025",
    incident: null,
    coordinates: { x: 28, y: 52 },
    latlng: [41.5483, 2.1082],
    lines: [
      { line: "e13", destination: "Barcelona", minutes: 4 },
      { line: "e13", destination: "Barcelona", minutes: 19 },
      { line: "C4", destination: "Sant Cugat", minutes: 7 },
    ],
  },
  {
    id: "stop-002",
    displayId: "MTI-SAG-002",
    name: "Granollers Estació",
    code: "GRN-001",
    location: "Carrer de la Fusina, Granollers",
    municipality: "Granollers",
    area: "Vallès Oriental",
    status: "online",
    lastSync: "Fa 5 min",
    signal: 87,
    battery: null,
    firmware: "v2.4.1",
    powerSource: "mains",
    temperature: 22,
    currentContent: "Horaris actualitzats · Avís trànsit actiu",
    campaign: "Mercat Municipal Granollers",
    incident: null,
    coordinates: { x: 54, y: 40 },
    latlng: [41.6065, 2.2882],
    lines: [
      { line: "e13", destination: "Barcelona", minutes: 12 },
      { line: "348", destination: "Caldes", minutes: 6 },
      { line: "C3", destination: "Barcelona", minutes: 9 },
    ],
  },
  {
    id: "stop-003",
    displayId: "MTI-SAG-003",
    name: "Caldes de Montbui",
    code: "CAL-001",
    location: "Carretera de Mataró, Caldes de Montbui",
    municipality: "Caldes de Montbui",
    area: "Vallès Oriental",
    status: "warning",
    lastSync: "Fa 18 min",
    signal: 43,
    battery: 28,
    firmware: "v2.3.9",
    powerSource: "solar",
    temperature: 19,
    currentContent: "Horaris bàsics · Pantalla en mode reduït",
    campaign: null,
    incident: "Senyal feble · Bateria baixa",
    coordinates: { x: 45, y: 30 },
    latlng: [41.6327, 2.1664],
    lines: [
      { line: "348", destination: "Granollers", minutes: 9 },
      { line: "348", destination: "Granollers", minutes: 34 },
    ],
  },
  {
    id: "stop-004",
    displayId: "MTI-SAG-004",
    name: "Mollet del Vallès",
    code: "MOL-001",
    location: "Passeig de la Riera, Mollet del Vallès",
    municipality: "Mollet del Vallès",
    area: "Vallès Oriental",
    status: "online",
    lastSync: "Fa 3 min",
    signal: 91,
    battery: null,
    firmware: "v2.4.1",
    powerSource: "mains",
    temperature: 23,
    currentContent: "Servei regular en funcionament",
    campaign: "Campanya Mobilitat Sostenible 2025",
    incident: null,
    coordinates: { x: 42, y: 50 },
    latlng: [41.5436, 2.2126],
    lines: [
      { line: "e13", destination: "Barcelona", minutes: 8 },
      { line: "153", destination: "Granollers", minutes: 14 },
    ],
  },
  {
    id: "stop-005",
    displayId: "MTI-SAG-005",
    name: "La Garriga",
    code: "GAR-001",
    location: "Carretera de Barcelona, La Garriga",
    municipality: "La Garriga",
    area: "Vallès Oriental",
    status: "online",
    lastSync: "Fa 7 min",
    signal: 78,
    battery: null,
    firmware: "v2.4.0",
    powerSource: "mains",
    temperature: 21,
    currentContent: "Horaris i informació de servei",
    campaign: null,
    incident: null,
    coordinates: { x: 62, y: 35 },
    latlng: [41.6825, 2.2914],
    lines: [
      { line: "416", destination: "Barcelona", minutes: 13 },
      { line: "416", destination: "Vic", minutes: 21 },
    ],
  },
  {
    id: "stop-006",
    displayId: "MTI-SAG-006",
    name: "Barcelona Fabra i Puig",
    code: "BCN-001",
    location: "Av. Meridiana, Barcelona",
    municipality: "Barcelona",
    area: "Barcelona",
    status: "online",
    lastSync: "Fa 1 min",
    signal: 99,
    battery: null,
    firmware: "v2.4.1",
    powerSource: "mains",
    temperature: 26,
    currentContent: "Alta freqüència · Servei nocturn actiu",
    campaign: "Transport Públic AMB",
    incident: null,
    coordinates: { x: 22, y: 66 },
    latlng: [41.4372, 2.1868],
    lines: [
      { line: "e13", destination: "Sabadell", minutes: 3 },
      { line: "e13", destination: "Sabadell", minutes: 13 },
      { line: "153", destination: "Granollers", minutes: 6 },
    ],
  },
  {
    id: "stop-007",
    displayId: "MTI-SAG-007",
    name: "Vic Estació",
    code: "VIC-001",
    location: "Carrer de la Palma, Vic",
    municipality: "Vic",
    area: "Osona",
    status: "offline",
    lastSync: "Fa 3 h",
    signal: 0,
    battery: null,
    firmware: "v2.3.8",
    powerSource: "mains",
    temperature: 17,
    currentContent: "—",
    campaign: null,
    incident: "Sense connexió · Revisió programada",
    coordinates: { x: 70, y: 22 },
    latlng: [41.9300, 2.2541],
    lines: [],
  },
  {
    id: "stop-008",
    displayId: "MTI-SAG-008",
    name: "Mataró Centre",
    code: "MAT-001",
    location: "Rambla, Mataró",
    municipality: "Mataró",
    area: "Maresme",
    status: "online",
    lastSync: "Fa 4 min",
    signal: 85,
    battery: null,
    firmware: "v2.4.1",
    powerSource: "mains",
    temperature: 25,
    currentContent: "Horaris costa · Servei platja actiu",
    campaign: "Estiu Maresme 2025",
    incident: null,
    coordinates: { x: 78, y: 57 },
    latlng: [41.5394, 2.4447],
    lines: [
      { line: "C1", destination: "Barcelona", minutes: 5 },
      { line: "C1", destination: "Blanes", minutes: 11 },
    ],
  },
  {
    id: "stop-009",
    displayId: "MTI-SAG-009",
    name: "Montmeló",
    code: "MME-001",
    location: "Carretera de Granollers, Montmeló",
    municipality: "Montmeló",
    area: "Vallès Oriental",
    status: "maintenance",
    lastSync: "Fa 1 h",
    signal: 55,
    battery: null,
    firmware: "v2.4.1",
    powerSource: "mains",
    temperature: 22,
    currentContent: "Manteniment en curs",
    campaign: null,
    incident: "Manteniment preventiu programat",
    coordinates: { x: 48, y: 56 },
    latlng: [41.5536, 2.2549],
    lines: [],
  },
];

// ─── Campaigns ────────────────────────────────────────────────────────────────

export const campaigns: Campaign[] = [
  {
    id: "camp-001",
    name: "Festa Major Sabadell 2025",
    client: "Ajuntament de Sabadell",
    status: "active",
    type: "municipal",
    targets: ["Sabadell", "Vallès Occidental"],
    startDate: "2025-09-05",
    endDate: "2025-09-15",
    message: "Festa Major del 5 al 15 de setembre · Programa complet al web municipal",
    impressions: 14820,
    stops: 3,
  },
  {
    id: "camp-002",
    name: "Mercat Municipal Granollers",
    client: "Mercat Municipal de Granollers",
    status: "active",
    type: "commerce",
    targets: ["Granollers", "Vallès Oriental"],
    startDate: "2025-06-01",
    endDate: "2025-08-31",
    message: "Mercat de proximitat obert de dilluns a dissabte · Producte de temporada",
    impressions: 9340,
    stops: 2,
  },
  {
    id: "camp-003",
    name: "Campanya Mobilitat Sostenible 2025",
    client: "Generalitat de Catalunya",
    status: "active",
    type: "transport",
    targets: ["Vallès Oriental", "Osona", "Maresme"],
    startDate: "2025-05-01",
    endDate: "2025-10-31",
    message: "Viatja en autobús · Redueix emissions · La teva xarxa Sagalés t'hi porta",
    impressions: 31200,
    stops: 7,
  },
  {
    id: "camp-004",
    name: "Estiu Maresme 2025",
    client: "Consell Comarcal del Maresme",
    status: "active",
    type: "municipal",
    targets: ["Maresme"],
    startDate: "2025-06-21",
    endDate: "2025-09-22",
    message: "Descobreix la Costa del Maresme · Platges i cultura a prop teu",
    impressions: 7650,
    stops: 1,
  },
  {
    id: "camp-005",
    name: "Transport Públic AMB",
    client: "Autoritat del Transport Metropolità",
    status: "active",
    type: "transport",
    targets: ["Barcelona"],
    startDate: "2025-01-01",
    endDate: "2025-12-31",
    message: "T-Usual · T-Casual · Bitllet integrat per tota la xarxa metropolitana",
    impressions: 42100,
    stops: 2,
  },
  {
    id: "camp-006",
    name: "Fires de Vic Tardor 2025",
    client: "Ajuntament de Vic",
    status: "scheduled",
    type: "municipal",
    targets: ["Osona"],
    startDate: "2025-10-01",
    endDate: "2025-10-07",
    message: "Fires i Festes de Vic · Un octubre ple d'activitats",
    impressions: 0,
    stops: 1,
  },
  {
    id: "camp-007",
    name: "Promo Abonament Sagalés",
    client: "Sagalés",
    status: "draft",
    type: "sagales",
    targets: [],
    startDate: "",
    endDate: "",
    message: "Abona't i estalvia fins al 40% en els teus trajectes habituals",
    impressions: 0,
    stops: 0,
  },
  {
    id: "camp-008",
    name: "Setmana de la Mobilitat 2024",
    client: "Generalitat de Catalunya",
    status: "expired",
    type: "transport",
    targets: ["Vallès Oriental", "Vallès Occidental"],
    startDate: "2024-09-16",
    endDate: "2024-09-22",
    message: "Setmana Europea de la Mobilitat · Mou-te diferent",
    impressions: 18900,
    stops: 6,
  },
];

// ─── Incidents ────────────────────────────────────────────────────────────────

export const incidents: Incident[] = [
  {
    id: "inc-001",
    stopId: "stop-003",
    stopName: "Caldes de Montbui",
    type: "Senyal feble",
    severity: "medium",
    status: "open",
    date: "07/05/2025 08:12",
    description: "RSSI per sota del llindar mínim. Sincronització parcial afectada.",
  },
  {
    id: "inc-002",
    stopId: "stop-003",
    stopName: "Caldes de Montbui",
    type: "Bateria baixa",
    severity: "high",
    status: "open",
    date: "07/05/2025 08:14",
    description: "Nivell de bateria solar al 28%. Possible pèrdua de servei si no es carrega.",
  },
  {
    id: "inc-003",
    stopId: "stop-007",
    stopName: "Vic Estació",
    type: "Sense connexió",
    severity: "high",
    status: "open",
    date: "07/05/2025 05:32",
    description: "Dispositiu sense resposta des de les 05:32h. Tècnic assignat.",
  },
  {
    id: "inc-004",
    stopId: "stop-009",
    stopName: "Montmeló",
    type: "Manteniment preventiu",
    severity: "low",
    status: "scheduled",
    date: "07/05/2025 14:00",
    description: "Revisió de firmware i neteja programada per avui a les 14:00h.",
  },
  {
    id: "inc-005",
    stopId: "stop-005",
    stopName: "La Garriga",
    type: "Actualització firmware",
    severity: "low",
    status: "resolved",
    date: "06/05/2025 22:15",
    description: "Actualització de v2.3.9 a v2.4.0 completada amb èxit.",
  },
  {
    id: "inc-006",
    stopId: "stop-002",
    stopName: "Granollers Estació",
    type: "Retard en sincronització",
    severity: "low",
    status: "resolved",
    date: "06/05/2025 16:40",
    description: "Contingut sincronitzat amb 22 min de retard per congestió de xarxa.",
  },
];

// ─── Activity Feed ────────────────────────────────────────────────────────────

export const activityFeed: ActivityEvent[] = [
  {
    id: "act-001",
    type: "sync",
    message: "Pantalla a Sabadell Centre sincronitzada correctament",
    time: "Fa 2 min",
    stop: "Sabadell Centre",
  },
  {
    id: "act-002",
    type: "alert",
    message: "Nou avís de servei publicat a la línia e13",
    time: "Fa 8 min",
    stop: "e13 Barcelona — Sabadell",
  },
  {
    id: "act-003",
    type: "warning",
    message: "Avís de bateria detectat a Caldes de Montbui (28%)",
    time: "Fa 18 min",
    stop: "Caldes de Montbui",
  },
  {
    id: "act-004",
    type: "update",
    message: "Banner publicitari actualitzat per a l'àrea de Granollers",
    time: "Fa 31 min",
    stop: "Granollers Estació",
  },
  {
    id: "act-005",
    type: "sync",
    message: "Sincronització massiva completada — 7 pantalles actualitzades",
    time: "Fa 45 min",
  },
  {
    id: "act-006",
    type: "maintenance",
    message: "Manteniment preventiu programat a Montmeló (avui 14:00h)",
    time: "Fa 1 h",
    stop: "Montmeló",
  },
  {
    id: "act-007",
    type: "alert",
    message: "Pantalla a Vic Estació sense connexió des de les 05:32h",
    time: "Fa 3 h",
    stop: "Vic Estació",
  },
  {
    id: "act-008",
    type: "update",
    message: "Campanya 'Mobilitat Sostenible' activada a 7 parades",
    time: "Fa 5 h",
  },
];

// ─── Computed KPIs ────────────────────────────────────────────────────────────

export function getKPIs() {
  const total = busStops.length;
  const online = busStops.filter((s) => s.status === "online").length;
  const warning = busStops.filter((s) => s.status === "warning").length;
  const offline = busStops.filter((s) => s.status === "offline").length;
  const maintenance = busStops.filter((s) => s.status === "maintenance").length;
  const activeCampaigns = campaigns.filter((c) => c.status === "active").length;
  const openIncidents = incidents.filter((i) => i.status === "open").length;

  return { total, online, warning, offline, maintenance, activeCampaigns, openIncidents };
}

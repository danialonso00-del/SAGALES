"use client";

import { motion } from "framer-motion";
import {
  WifiOff,
  BatteryLow,
  Wrench,
  RefreshCw,
  AlertTriangle,
  CheckCircle,
  AlertCircle,
  Thermometer,
  Droplets,
  Users,
  MapPin,
  ChevronRight,
} from "lucide-react";
import { busStops, activityFeed, campaigns, ActivityEvent, BusStop, StopStatus } from "@/lib/mockData";
import { drift, profileFor, series, smartProfiles, waitingAt } from "@/lib/smartStop";
import { AnimatedNumber, EASE_OUT, SimTag, Sparkline, useNav, useTick } from "@/components/live";

const statusMeta: Record<StopStatus, { label: string; bar: string; text: string }> = {
  online: { label: "En línia", bar: "bg-green-600", text: "text-green-700" },
  warning: { label: "Amb avís", bar: "bg-amber-500", text: "text-amber-700" },
  maintenance: { label: "En manteniment", bar: "bg-indigo-500", text: "text-indigo-700" },
  offline: { label: "Fora de línia", bar: "bg-red-600", text: "text-red-700" },
};

const order: StopStatus[] = ["online", "warning", "maintenance", "offline"];

// What the operator has to act on, most serious first
function attentionItems(stops: BusStop[]) {
  const rank: Record<StopStatus, number> = { offline: 0, warning: 1, maintenance: 2, online: 3 };
  return stops
    .filter((s) => s.status !== "online")
    .sort((a, b) => rank[a.status] - rank[b.status])
    .map((s) => {
      if (s.status === "offline")
        return { stop: s, icon: WifiOff, tone: "red", title: "La pantalla no respon", detail: `Última connexió ${s.lastSync.toLowerCase()}. Els viatgers no veuen horaris.` };
      if (s.status === "warning")
        return { stop: s, icon: BatteryLow, tone: "amber", title: "Bateria solar al " + s.battery + "% i senyal feble", detail: "La pantalla ja funciona en mode reduït. Pot apagar-se aquesta nit." };
      return { stop: s, icon: Wrench, tone: "indigo", title: "Manteniment programat avui a les 14:00", detail: "Revisió de firmware i neteja. No cal fer res." };
    });
}

const toneClasses: Record<string, { icon: string; ring: string }> = {
  red: { icon: "text-red-700 bg-red-50", ring: "border-red-200" },
  amber: { icon: "text-amber-700 bg-amber-50", ring: "border-amber-200" },
  indigo: { icon: "text-indigo-700 bg-indigo-50", ring: "border-slate-200" },
};

const activityIcon: Record<ActivityEvent["type"], { icon: React.ElementType; color: string }> = {
  sync: { icon: RefreshCw, color: "text-etra" },
  alert: { icon: AlertCircle, color: "text-red-700" },
  warning: { icon: AlertTriangle, color: "text-amber-700" },
  update: { icon: CheckCircle, color: "text-green-700" },
  maintenance: { icon: Wrench, color: "text-indigo-700" },
};

const list = { hidden: {}, show: { transition: { staggerChildren: 0.05 } } };
const row = {
  hidden: { opacity: 0, transform: "translateY(6px)" },
  show: { opacity: 1, transform: "translateY(0px)", transition: { duration: 0.3, ease: EASE_OUT } },
};

export default function Dashboard() {
  const { navigate } = useNav();
  const tick = useTick(3000);

  const counts = order.map((s) => ({ status: s, n: busStops.filter((b) => b.status === s).length }));
  const total = busStops.length;
  const healthy = counts[0].n;
  const items = attentionItems(busStops);

  // Network climate: average of the stops that are reporting
  const reporting = busStops.filter((s) => s.status !== "offline");
  const tempNow = reporting.reduce((a, s) => a + drift(s.temperature, 0.6, Number(s.id.slice(-3)), tick), 0) / reporting.length;
  const humNow = reporting.reduce((a, s) => a + drift(profileFor(s.id).humidity, 2, Number(s.id.slice(-3)) + 50, tick), 0) / reporting.length;
  const tempSeries = series(22.8, 0.9, 3, tick);

  const pilotStops = busStops.filter((s) => smartProfiles[s.id]?.modules.camera === "pilot");
  const activeCampaigns = campaigns.filter((c) => c.status === "active").length;

  return (
    <div className="space-y-6">
      {/* Focal point: one sentence on the state of the network */}
      <section aria-labelledby="net-title" className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="net-title" className="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-tight">
              <AnimatedNumber value={healthy} /> de {total} parades funcionen amb normalitat
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              {items.length === 0
                ? "Cap parada necessita atenció."
                : `${items.length} necessiten atenció. La més urgent és ${items[0].stop.name}.`}
            </p>
          </div>
          <button
            onClick={() => navigate("map")}
            className="press inline-flex items-center gap-2 h-11 px-4 rounded-lg border border-slate-300 text-sm font-bold text-etra hover:bg-blue-50"
          >
            <MapPin className="w-4 h-4" aria-hidden="true" />
            Veure-les al mapa
          </button>
        </div>

        {/* Segmented bar: each segment grows to its share, so proportions read at a glance */}
        <div className="mt-5 flex h-3 rounded-full overflow-hidden bg-slate-100 gap-0.5" role="img" aria-label={counts.map((c) => `${c.n} ${statusMeta[c.status].label}`).join(", ")}>
          {counts.map((c, i) =>
            c.n ? (
              <motion.div
                key={c.status}
                className={statusMeta[c.status].bar}
                initial={{ flexGrow: 0 }}
                animate={{ flexGrow: c.n }}
                transition={{ duration: 0.7, delay: 0.1 + i * 0.06, ease: EASE_OUT }}
                style={{ flexBasis: 0 }}
              />
            ) : null
          )}
        </div>
        <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
          {counts.map((c) => (
            <li key={c.status} className="flex items-center gap-2">
              <span className={`w-2.5 h-2.5 rounded-sm ${statusMeta[c.status].bar}`} aria-hidden="true" />
              <span className="font-bold text-slate-800 tabular-nums">{c.n}</span>
              <span className="text-slate-600">{statusMeta[c.status].label}</span>
            </li>
          ))}
        </ul>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        <div className="xl:col-span-2 space-y-6">
          {/* Attention list */}
          <section aria-labelledby="att-title">
            <h3 id="att-title" className="text-base font-extrabold text-slate-900 mb-3">
              Necessita atenció
            </h3>
            {items.length === 0 ? (
              <p className="bg-white rounded-xl border border-slate-200 p-5 text-sm text-slate-600">
                Totes les parades funcionen. Si alguna pantalla deixa de respondre, apareixerà aquí.
              </p>
            ) : (
              <motion.ul variants={list} initial="hidden" animate="show" className="space-y-2">
                {items.map(({ stop, icon: Icon, tone, title, detail }) => (
                  <motion.li
                    key={stop.id}
                    variants={row}
                    className={`bg-white rounded-xl border ${toneClasses[tone].ring} p-4 flex flex-col sm:flex-row sm:items-center gap-3`}
                  >
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      <span className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${toneClasses[tone].icon}`}>
                        <Icon className="w-5 h-5" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-extrabold text-slate-900">
                          {stop.name} <span className="font-semibold text-slate-500">· {stop.code}</span>
                        </p>
                        <p className="text-sm font-semibold text-slate-800">{title}</p>
                        <p className="text-sm text-slate-600">{detail}</p>
                      </div>
                    </div>
                    <div className="flex gap-2 sm:shrink-0">
                      <button
                        onClick={() => navigate("map", stop.id)}
                        className="press h-10 px-3 rounded-lg border border-slate-300 text-sm font-bold text-slate-700 hover:bg-slate-50"
                      >
                        Localitzar
                      </button>
                      <button
                        onClick={() => navigate("maintenance")}
                        className="press h-10 px-3 rounded-lg bg-etra text-white text-sm font-bold hover:bg-etra-dark"
                      >
                        Incidència
                      </button>
                    </div>
                  </motion.li>
                ))}
              </motion.ul>
            )}
          </section>

          {/* Activity */}
          <section aria-labelledby="act-title" className="bg-white rounded-2xl border border-slate-200">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 id="act-title" className="text-base font-extrabold text-slate-900">
                Què ha passat avui
              </h3>
              <span className="text-xs text-slate-500">Últimes 6 hores</span>
            </div>
            <ol className="relative px-5 py-4">
              {/* Timeline spine */}
              <span className="absolute left-[29px] top-6 bottom-6 w-px bg-slate-200" aria-hidden="true" />
              {activityFeed.map((event) => {
                const cfg = activityIcon[event.type];
                const Icon = cfg.icon;
                return (
                  <li key={event.id} className="relative flex gap-3 py-2">
                    <span className="relative z-10 w-5 h-5 mt-0.5 rounded-full bg-white flex items-center justify-center">
                      <Icon className={`w-4 h-4 ${cfg.color}`} aria-hidden="true" />
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-slate-800">{event.message}</p>
                      {event.stop && <p className="text-xs text-slate-500">{event.stop}</p>}
                    </div>
                    <span className="text-xs text-slate-500 whitespace-nowrap tabular-nums">{event.time}</span>
                  </li>
                );
              })}
            </ol>
          </section>
        </div>

        {/* Right rail: live readings from the stops */}
        <aside className="space-y-4" aria-label="Lectures en directe">
          <section className="bg-etra text-white rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">Clima a les parades</h3>
              <span className="text-[11px] text-blue-200">Mitjana de {reporting.length} sensors</span>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-4">
              <div>
                <p className="flex items-center gap-1.5 text-xs text-blue-200">
                  <Thermometer className="w-3.5 h-3.5" aria-hidden="true" /> Temperatura
                </p>
                <p className="text-3xl font-extrabold">
                  <AnimatedNumber value={tempNow} decimals={1} />
                  <span className="text-lg font-bold text-blue-200">°C</span>
                </p>
              </div>
              <div>
                <p className="flex items-center gap-1.5 text-xs text-blue-200">
                  <Droplets className="w-3.5 h-3.5" aria-hidden="true" /> Humitat
                </p>
                <p className="text-3xl font-extrabold">
                  <AnimatedNumber value={humNow} />
                  <span className="text-lg font-bold text-blue-200">%</span>
                </p>
              </div>
            </div>
            <div className="mt-3">
              <Sparkline values={tempSeries} width={260} height={40} color="#ffffff" label="Evolució de la temperatura mitjana" />
            </div>
            <p className="mt-2 text-[11px] text-blue-200">Sensor ja integrat a cada pantalla e-paper</p>
          </section>

          <section className="bg-white rounded-2xl border border-slate-200 p-5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <Users className="w-4 h-4 text-etra" aria-hidden="true" />
                Persones esperant
              </h3>
              <SimTag>Pilot càmera</SimTag>
            </div>
            <ul className="mt-3 space-y-3">
              {pilotStops.map((s) => {
                const p = profileFor(s.id);
                const n = waitingAt(s.id, tick) ?? 0;
                const pct = (n / (p.capacity ?? 1)) * 100;
                return (
                  <li key={s.id}>
                    <button
                      onClick={() => navigate("smart", s.id)}
                      className="w-full text-left group"
                    >
                      <span className="flex items-baseline justify-between text-sm">
                        <span className="font-semibold text-slate-800 group-hover:text-etra">{s.name}</span>
                        <span className="font-extrabold text-slate-900">
                          <AnimatedNumber value={n} />
                          <span className="font-semibold text-slate-500"> / {p.capacity}</span>
                        </span>
                      </span>
                      <span className="mt-1.5 block h-2 rounded-full bg-slate-100 overflow-hidden">
                        <motion.span
                          className={`block h-full rounded-full ${pct > 80 ? "bg-amber-500" : "bg-etra-light"}`}
                          animate={{ width: `${pct}%` }}
                          transition={{ duration: 0.6, ease: EASE_OUT }}
                        />
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <button
              onClick={() => navigate("smart")}
              className="press mt-4 w-full h-10 flex items-center justify-center gap-1 rounded-lg bg-blue-50 text-sm font-bold text-etra hover:bg-blue-100"
            >
              Obrir parada intel·ligent
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </section>

          <button
            onClick={() => navigate("campaigns")}
            className="press w-full bg-white rounded-2xl border border-slate-200 p-5 text-left hover:border-blue-200"
          >
            <span className="block text-sm font-extrabold text-slate-900">
              {activeCampaigns} campanyes als banners
            </span>
            <span className="block text-sm text-slate-600">Gestiona què es mostra a la franja inferior de cada pantalla</span>
          </button>
        </aside>
      </div>
    </div>
  );
}

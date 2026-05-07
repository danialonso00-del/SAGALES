"use client";

import { motion } from "framer-motion";
import {
  Monitor,
  Wifi,
  AlertTriangle,
  WifiOff,
  Megaphone,
  Wrench,
  RefreshCw,
  CheckCircle,
  Clock,
  AlertCircle,
  BarChart3,
  TrendingUp,
  Activity,
} from "lucide-react";
import { getKPIs, activityFeed, ActivityEvent } from "@/lib/mockData";

const kpiCards = [
  {
    key: "total",
    label: "Pantalles instal·lades",
    icon: Monitor,
    color: "text-[#1048A4]",
    bg: "bg-blue-50",
    border: "border-blue-100",
  },
  {
    key: "online",
    label: "En línia",
    icon: Wifi,
    color: "text-green-600",
    bg: "bg-green-50",
    border: "border-green-100",
  },
  {
    key: "warning",
    label: "Amb avisos",
    icon: AlertTriangle,
    color: "text-amber-600",
    bg: "bg-amber-50",
    border: "border-amber-100",
  },
  {
    key: "offline",
    label: "Fora de línia",
    icon: WifiOff,
    color: "text-red-600",
    bg: "bg-red-50",
    border: "border-red-100",
  },
  {
    key: "activeCampaigns",
    label: "Campanyes actives",
    icon: Megaphone,
    color: "text-indigo-600",
    bg: "bg-indigo-50",
    border: "border-indigo-100",
  },
  {
    key: "openIncidents",
    label: "Incidències obertes",
    icon: Wrench,
    color: "text-orange-600",
    bg: "bg-orange-50",
    border: "border-orange-100",
  },
];

const activityTypeConfig: Record<
  ActivityEvent["type"],
  { icon: React.ElementType; color: string; bg: string }
> = {
  sync: { icon: RefreshCw, color: "text-blue-600", bg: "bg-blue-50" },
  alert: { icon: AlertCircle, color: "text-red-600", bg: "bg-red-50" },
  warning: { icon: AlertTriangle, color: "text-amber-600", bg: "bg-amber-50" },
  update: { icon: CheckCircle, color: "text-green-600", bg: "bg-green-50" },
  maintenance: { icon: Wrench, color: "text-indigo-600", bg: "bg-indigo-50" },
};

const healthMetrics = [
  { label: "Connectivitat de xarxa", value: 88, status: "good" },
  { label: "Sincronització de contingut", value: 96, status: "good" },
  { label: "Manteniment al dia", value: 72, status: "warning" },
  { label: "Lliurament de campanyes", value: 100, status: "good" },
];

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.05 } },
};

const item = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.35 } },
};

export default function Dashboard() {
  const kpis = getKPIs();

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="space-y-6"
    >
      {/* Top banner */}
      <motion.div
        variants={item}
        className="rounded-2xl bg-gradient-to-r from-[#1048A4] to-[#1a5cc4] p-6 text-white flex items-center justify-between"
      >
        <div>
          <p className="text-blue-200 text-sm font-medium mb-1">
            Plataforma de gestió connectada
          </p>
          <h2 className="text-2xl font-bold leading-tight">
            Una xarxa d&apos;informació al viatger per a parades més intel·ligents.
          </h2>
          <p className="text-blue-200 text-sm mt-2">
            Dissenyat i integrat per{" "}
            <span className="text-white font-semibold">MTI</span> per a Sagalés
          </p>
        </div>
        <div className="hidden lg:flex flex-col items-end gap-1">
          <div className="flex items-center gap-2 bg-white/15 rounded-lg px-3 py-1.5">
            <div className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
            <span className="text-xs font-medium">Sistema operatiu</span>
          </div>
          <div className="flex items-center gap-1.5 text-blue-200 text-xs">
            <RefreshCw className="w-3 h-3" />
            <span>Última sincronització: fa 2 min</span>
          </div>
        </div>
      </motion.div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          const value = kpis[card.key as keyof typeof kpis];
          return (
            <motion.div
              key={card.key}
              variants={item}
              className={`bg-white rounded-xl border ${card.border} p-5 flex flex-col gap-3 shadow-sm hover:shadow-md transition-shadow`}
            >
              <div
                className={`w-9 h-9 rounded-lg ${card.bg} flex items-center justify-center`}
              >
                <Icon className={`w-4 h-4 ${card.color}`} />
              </div>
              <div>
                <p className="text-3xl font-bold text-slate-900 tabular-nums leading-none">
                  {value}
                </p>
                <p className="text-xs text-slate-500 mt-1 leading-tight">
                  {card.label}
                </p>
              </div>
            </motion.div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Activity Feed */}
        <motion.div
          variants={item}
          className="xl:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm"
        >
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#1048A4]" />
              <h3 className="text-sm font-semibold text-slate-800">
                Activitat recent
              </h3>
            </div>
            <span className="text-xs text-slate-400">Últimes 6 hores</span>
          </div>
          <div className="divide-y divide-slate-50">
            {activityFeed.map((event, idx) => {
              const cfg = activityTypeConfig[event.type];
              const Icon = cfg.icon;
              return (
                <motion.div
                  key={event.id}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.04 }}
                  className="px-6 py-3.5 flex items-start gap-3 hover:bg-slate-50 transition-colors"
                >
                  <div
                    className={`w-7 h-7 rounded-lg ${cfg.bg} flex items-center justify-center shrink-0 mt-0.5`}
                  >
                    <Icon className={`w-3.5 h-3.5 ${cfg.color}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-slate-700 leading-snug">
                      {event.message}
                    </p>
                    {event.stop && (
                      <p className="text-xs text-slate-400 mt-0.5">
                        {event.stop}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-1 shrink-0 text-xs text-slate-400">
                    <Clock className="w-3 h-3" />
                    <span>{event.time}</span>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </motion.div>

        {/* System Health */}
        <motion.div variants={item} className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[#1048A4]" />
              <h3 className="text-sm font-semibold text-slate-800">
                Salut del sistema
              </h3>
            </div>
            <div className="px-5 py-4 space-y-4">
              {healthMetrics.map((m) => (
                <div key={m.label}>
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="text-slate-600">{m.label}</span>
                    <span
                      className={`font-semibold ${
                        m.status === "good"
                          ? "text-green-600"
                          : "text-amber-600"
                      }`}
                    >
                      {m.value}%
                    </span>
                  </div>
                  <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${m.value}%` }}
                      transition={{ duration: 0.8, ease: "easeOut" }}
                      className={`h-full rounded-full ${
                        m.status === "good"
                          ? "bg-green-500"
                          : "bg-amber-400"
                      }`}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Stats */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3">
            <div className="flex items-center gap-2 mb-3">
              <TrendingUp className="w-4 h-4 text-[#1048A4]" />
              <h3 className="text-sm font-semibold text-slate-800">
                Resum del dia
              </h3>
            </div>
            {[
              { label: "Sincronitzacions", value: "143", delta: "+12%" },
              { label: "Impressions banners", value: "8.420", delta: "+4%" },
              { label: "Actualitzacions de contingut", value: "31", delta: "0%" },
              { label: "Alertes de servei publicades", value: "4", delta: null },
            ].map((stat) => (
              <div
                key={stat.label}
                className="flex items-center justify-between text-sm"
              >
                <span className="text-slate-500">{stat.label}</span>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-slate-800">
                    {stat.value}
                  </span>
                  {stat.delta && (
                    <span
                      className={`text-xs font-medium ${
                        stat.delta.startsWith("+")
                          ? "text-green-600"
                          : "text-slate-400"
                      }`}
                    >
                      {stat.delta}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}

"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Megaphone,
  Plus,
  Calendar,
  MapPin,
  BarChart2,
  TrendingUp,
  Clock,
  CheckCircle,
  AlertCircle,
  XCircle,
  Eye,
  Edit3,
  Target,
} from "lucide-react";
import { campaigns, Campaign } from "@/lib/mockData";

type StatusFilter = "all" | Campaign["status"];

const statusConfig: Record<
  Campaign["status"],
  { label: string; icon: React.ElementType; text: string; bg: string; border: string }
> = {
  active: {
    label: "Activa",
    icon: CheckCircle,
    text: "text-green-700",
    bg: "bg-green-50",
    border: "border-green-200",
  },
  scheduled: {
    label: "Programada",
    icon: Clock,
    text: "text-blue-700",
    bg: "bg-blue-50",
    border: "border-blue-200",
  },
  draft: {
    label: "Esborrany",
    icon: Edit3,
    text: "text-slate-600",
    bg: "bg-slate-50",
    border: "border-slate-200",
  },
  expired: {
    label: "Caducada",
    icon: XCircle,
    text: "text-slate-400",
    bg: "bg-slate-50",
    border: "border-slate-100",
  },
};

const typeConfig: Record<
  Campaign["type"],
  { label: string; color: string }
> = {
  commerce: { label: "Comerç local", color: "bg-emerald-100 text-emerald-700" },
  transport: { label: "Transport públic", color: "bg-blue-100 text-blue-700" },
  municipal: { label: "Informació municipal", color: "bg-purple-100 text-purple-700" },
  sagales: { label: "Sagalés", color: "bg-[#1048A4]/10 text-[#1048A4]" },
};

const filters: { id: StatusFilter; label: string }[] = [
  { id: "all", label: "Totes" },
  { id: "active", label: "Actives" },
  { id: "scheduled", label: "Programades" },
  { id: "draft", label: "Esborranys" },
  { id: "expired", label: "Caducades" },
];

function CampaignCard({ campaign }: { campaign: Campaign }) {
  const sc = statusConfig[campaign.status];
  const tc = typeConfig[campaign.type];
  const StatusIcon = sc.icon;
  const isExpired = campaign.status === "expired";

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.97 }}
      className={`bg-white rounded-2xl border shadow-sm overflow-hidden transition-opacity ${
        isExpired ? "opacity-60" : ""
      } ${sc.border}`}
    >
      {/* Card header */}
      <div className="px-5 py-4 border-b border-slate-100">
        <div className="flex items-start justify-between gap-2 mb-2">
          <h3 className="text-sm font-bold text-slate-800 leading-tight">
            {campaign.name}
          </h3>
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium shrink-0 ${sc.bg} ${sc.text} border ${sc.border}`}
          >
            <StatusIcon className="w-3 h-3" />
            {sc.label}
          </span>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <span
            className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${tc.color}`}
          >
            {tc.label}
          </span>
          <span className="text-[10px] text-slate-400">{campaign.client}</span>
        </div>
      </div>

      {/* Message preview */}
      <div className="px-5 py-3 bg-slate-50">
        <p className="text-xs text-slate-600 italic leading-relaxed line-clamp-2">
          &ldquo;{campaign.message}&rdquo;
        </p>
      </div>

      {/* Metrics */}
      <div className="px-5 py-3 grid grid-cols-3 gap-3 border-b border-slate-50">
        <div>
          <div className="flex items-center gap-1 mb-0.5">
            <MapPin className="w-3 h-3 text-slate-400" />
            <p className="text-[10px] text-slate-400">Parades</p>
          </div>
          <p className="text-sm font-bold text-slate-800">{campaign.stops}</p>
        </div>
        <div>
          <div className="flex items-center gap-1 mb-0.5">
            <Eye className="w-3 h-3 text-slate-400" />
            <p className="text-[10px] text-slate-400">Impressions</p>
          </div>
          <p className="text-sm font-bold text-slate-800">
            {campaign.impressions.toLocaleString("ca-ES")}
          </p>
        </div>
        <div>
          <div className="flex items-center gap-1 mb-0.5">
            <Target className="w-3 h-3 text-slate-400" />
            <p className="text-[10px] text-slate-400">Àrees</p>
          </div>
          <p className="text-xs font-semibold text-slate-700 truncate">
            {campaign.targets.length > 0
              ? campaign.targets.length === 1
                ? campaign.targets[0]
                : `${campaign.targets.length} zones`
              : "—"}
          </p>
        </div>
      </div>

      {/* Dates & actions */}
      <div className="px-5 py-3 flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-xs text-slate-400">
          <Calendar className="w-3 h-3" />
          {campaign.startDate && campaign.endDate ? (
            <span>
              {campaign.startDate} → {campaign.endDate}
            </span>
          ) : (
            <span>Sense dates</span>
          )}
        </div>
        <div className="flex gap-1.5">
          <button className="p-1.5 rounded-lg hover:bg-slate-100 transition-colors">
            <Eye className="w-3.5 h-3.5 text-slate-400" />
          </button>
          <button className="p-1.5 rounded-lg hover:bg-slate-100 transition-colors">
            <Edit3 className="w-3.5 h-3.5 text-slate-400" />
          </button>
        </div>
      </div>
    </motion.div>
  );
}

export default function Campaigns() {
  const [filter, setFilter] = useState<StatusFilter>("all");

  const visible =
    filter === "all"
      ? campaigns
      : campaigns.filter((c) => c.status === filter);

  const totals = {
    active: campaigns.filter((c) => c.status === "active").length,
    totalImpressions: campaigns
      .filter((c) => c.status === "active")
      .reduce((s, c) => s + c.impressions, 0),
    stops: campaigns.filter((c) => c.status === "active").reduce(
      (s, c) => s + c.stops,
      0
    ),
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      {/* KPI row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
          <div className="w-8 h-8 rounded-lg bg-green-50 flex items-center justify-center mb-3">
            <Megaphone className="w-4 h-4 text-green-600" />
          </div>
          <p className="text-3xl font-bold text-slate-900">{totals.active}</p>
          <p className="text-xs text-slate-500 mt-1">Campanyes actives</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
          <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center mb-3">
            <BarChart2 className="w-4 h-4 text-[#1048A4]" />
          </div>
          <p className="text-3xl font-bold text-slate-900">
            {totals.totalImpressions.toLocaleString("ca-ES")}
          </p>
          <p className="text-xs text-slate-500 mt-1">Impressions totals</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
          <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center mb-3">
            <MapPin className="w-4 h-4 text-indigo-600" />
          </div>
          <p className="text-3xl font-bold text-slate-900">{totals.stops}</p>
          <p className="text-xs text-slate-500 mt-1">Parades amb campanya activa</p>
        </div>
      </div>

      {/* Revenue potential banner */}
      <div className="bg-gradient-to-r from-[#1048A4] to-[#1a5cc4] rounded-2xl p-5 text-white flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp className="w-5 h-5 opacity-80" />
            <span className="text-sm font-semibold">
              Canal de comunicació i ingressos
            </span>
          </div>
          <p className="text-blue-100 text-sm leading-relaxed max-w-xl">
            El banner publicitari de les pantalles e-paper pot ser un canal d&apos;ingressos addicionals per a Sagalés —comerços locals, municipis, campanyes de transport— o un espai de comunicació institucional amb els viatgers.
          </p>
        </div>
        <AlertCircle className="w-5 h-5 shrink-0 opacity-50 mt-0.5" />
      </div>

      {/* Filters + New campaign */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-1.5 flex-wrap">
          {filters.map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={`px-4 py-1.5 rounded-full text-xs font-medium border transition-all ${
                filter === f.id
                  ? "bg-[#1048A4] text-white border-[#1048A4]"
                  : "bg-white text-slate-600 border-slate-200 hover:border-[#1048A4] hover:text-[#1048A4]"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <button className="flex items-center gap-2 bg-[#1048A4] text-white px-4 py-2 rounded-xl text-sm font-semibold hover:bg-[#0c3580] transition-colors">
          <Plus className="w-4 h-4" />
          Nova campanya
        </button>
      </div>

      {/* Campaign grid */}
      <motion.div
        layout
        className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4"
      >
        <AnimatePresence mode="popLayout">
          {visible.map((campaign) => (
            <CampaignCard key={campaign.id} campaign={campaign} />
          ))}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
}

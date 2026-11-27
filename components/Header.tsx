"use client";

import { Bell, Settings, RefreshCw, User } from "lucide-react";
import { Section } from "./Sidebar";

const sectionTitles: Record<Section, { title: string; subtitle: string }> = {
  dashboard: {
    title: "Dashboard",
    subtitle: "Visió general de la xarxa de pantalles",
  },
  map: {
    title: "Mapa de Parades",
    subtitle: "Localització i estat de tots els dispositius",
  },
  content: {
    title: "Gestió de Contingut",
    subtitle: "Publica i programa contingut remotament",
  },
  preview: {
    title: "Previsualització de Pantalla",
    subtitle: "Vista prèvia del contingut en pantalla e-paper",
  },
  campaigns: {
    title: "Campanyes Publicitàries",
    subtitle: "Gestió de campanyes i banners publicitaris",
  },
  maintenance: {
    title: "Manteniment",
    subtitle: "Salut dels dispositius i gestió d'incidències",
  },
};

interface HeaderProps {
  section: Section;
}

export default function Header({ section }: HeaderProps) {
  const { title, subtitle } = sectionTitles[section];
  const now = new Date();
  const timeStr = now.toLocaleTimeString("ca-ES", {
    hour: "2-digit",
    minute: "2-digit",
  });
  const dateStr = now.toLocaleDateString("ca-ES", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <header className="bg-white border-b border-slate-200 px-8 py-4 flex items-center justify-between shrink-0">
      <div>
        <h1 className="text-xl font-bold text-slate-900 leading-tight">{title}</h1>
        <p className="text-sm text-slate-500 mt-0.5">{subtitle}</p>
      </div>

      <div className="flex items-center gap-4">
        {/* Live clock */}
        <div className="hidden lg:flex flex-col items-end">
          <span className="text-sm font-semibold text-slate-700 tabular-nums">
            {timeStr}
          </span>
          <span className="text-xs text-slate-400 capitalize">{dateStr}</span>
        </div>

        <div className="h-6 w-px bg-slate-200" />

        {/* Sync indicator */}
        <button className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-[#002E5F] transition-colors">
          <RefreshCw className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Sincronitzar</span>
        </button>

        {/* Notifications */}
        <button className="relative p-2 rounded-lg hover:bg-slate-100 transition-colors">
          <Bell className="w-4 h-4 text-slate-600" />
          <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" />
        </button>

        {/* Settings */}
        <button className="p-2 rounded-lg hover:bg-slate-100 transition-colors">
          <Settings className="w-4 h-4 text-slate-600" />
        </button>

        {/* User */}
        <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
          <div className="w-8 h-8 rounded-full bg-[#002E5F] flex items-center justify-center">
            <User className="w-4 h-4 text-white" />
          </div>
          <div className="hidden sm:block">
            <p className="text-xs font-semibold text-slate-700 leading-tight">
              Operador MTI
            </p>
            <p className="text-[10px] text-slate-400">Administrador</p>
          </div>
        </div>
      </div>
    </header>
  );
}

"use client";

import { motion } from "framer-motion";
import {
  LayoutDashboard,
  MapPin,
  FileEdit,
  Monitor,
  Wrench,
  Megaphone,
  ChevronRight,
  Wifi,
} from "lucide-react";

export type Section =
  | "dashboard"
  | "map"
  | "content"
  | "preview"
  | "maintenance"
  | "campaigns";

interface NavItem {
  id: Section;
  label: string;
  icon: React.ElementType;
  badge?: number;
}

const navItems: NavItem[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "map", label: "Mapa de Parades", icon: MapPin },
  { id: "content", label: "Gestió de Contingut", icon: FileEdit },
  { id: "preview", label: "Previsualització", icon: Monitor },
  { id: "campaigns", label: "Campanyes", icon: Megaphone },
  { id: "maintenance", label: "Manteniment", icon: Wrench, badge: 3 },
];

interface SidebarProps {
  active: Section;
  onNavigate: (s: Section) => void;
}

export default function Sidebar({ active, onNavigate }: SidebarProps) {
  return (
    <aside className="w-64 min-h-screen bg-[#0c3580] flex flex-col shrink-0">
      {/* Logo / Brand */}
      <div className="px-6 pt-6 pb-4 border-b border-white/10">
        <div className="flex items-center gap-3 mb-1">
          {/* Sagalés wordmark in white */}
          <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-white/15 backdrop-blur-sm">
            <Wifi className="w-5 h-5 text-white" />
          </div>
          <div>
            <p className="text-white font-bold text-lg tracking-tight leading-none">
              Sagalés
            </p>
            <p className="text-blue-200 text-[10px] uppercase tracking-widest leading-tight">
              Smart Stop Platform
            </p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-0.5">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = active === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 group ${
                isActive
                  ? "bg-white/20 text-white"
                  : "text-blue-200 hover:bg-white/10 hover:text-white"
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="sidebar-indicator"
                  className="absolute left-3 w-0.5 h-5 bg-white rounded-full"
                  transition={{ type: "spring", stiffness: 400, damping: 30 }}
                />
              )}
              <Icon className="w-4 h-4 shrink-0" />
              <span className="flex-1 text-left">{item.label}</span>
              {item.badge ? (
                <span className="text-[10px] bg-red-500 text-white rounded-full w-4 h-4 flex items-center justify-center font-bold">
                  {item.badge}
                </span>
              ) : isActive ? (
                <ChevronRight className="w-3 h-3 opacity-60" />
              ) : null}
            </button>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="px-4 py-4 border-t border-white/10">
        <div className="flex items-center gap-2 mb-2">
          <div className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
          <span className="text-blue-200 text-xs">Sistema operatiu</span>
        </div>
        <p className="text-white/40 text-[10px] leading-relaxed">
          Dissenyat i integrat per{" "}
          <span className="text-white/70 font-semibold">MTI</span> per a Sagalés
        </p>
      </div>
    </aside>
  );
}

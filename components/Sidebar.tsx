"use client";

import Image from "next/image";
import {
  LayoutDashboard,
  MapPin,
  FileEdit,
  Monitor,
  Wrench,
  Megaphone,
  ChevronRight,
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
    <aside className="w-64 min-h-screen bg-white border-r border-slate-200 flex flex-col shrink-0">
      {/* Logo / Brand */}
      <div className="px-6 pt-6 pb-5 border-b border-slate-200">
        <Image src="/etra-logo.png" alt="ETRA" width={109} height={49} priority />
        <p className="mt-2 text-etra/70 text-[10px] font-bold uppercase tracking-widest">
          Smart Stop Platform
        </p>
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
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-full text-sm font-semibold transition-all duration-150 group ${
                isActive
                  ? "bg-etra text-white shadow-sm"
                  : "text-slate-600 hover:bg-blue-50 hover:text-etra"
              }`}
            >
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
      <div className="px-4 py-4 border-t border-slate-200">
        <div className="flex items-center gap-2 mb-2">
          <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
          <span className="text-slate-600 text-xs">Sistema operatiu</span>
        </div>
        <p className="text-slate-400 text-[10px] leading-relaxed">
          Dissenyat i integrat per{" "}
          <span className="text-etra font-bold">MTI</span> per a ETRA
        </p>
      </div>
    </aside>
  );
}

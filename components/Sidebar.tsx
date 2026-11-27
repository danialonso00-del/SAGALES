"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import {
  LayoutDashboard,
  MapPin,
  FileEdit,
  Monitor,
  Wrench,
  Megaphone,
  Radar,
  X,
} from "lucide-react";
import { incidents } from "@/lib/mockData";
import { EASE_OUT, Section } from "./live";

export type { Section };

interface NavItem {
  id: Section;
  label: string;
  icon: React.ElementType;
  badge?: number;
}

const openIncidents = incidents.filter((i) => i.status === "open").length;

// Grouped by the job the operator is doing: watching the network, or publishing to it
const groups: { label: string; items: NavItem[] }[] = [
  {
    label: "Operació",
    items: [
      { id: "dashboard", label: "Estat de la xarxa", icon: LayoutDashboard },
      { id: "map", label: "Mapa de parades", icon: MapPin },
      { id: "smart", label: "Parada intel·ligent", icon: Radar },
      { id: "maintenance", label: "Manteniment", icon: Wrench, badge: openIncidents },
    ],
  },
  {
    label: "Contingut",
    items: [
      { id: "content", label: "Publicar contingut", icon: FileEdit },
      { id: "preview", label: "Pantalla e-paper", icon: Monitor },
      { id: "campaigns", label: "Campanyes", icon: Megaphone },
    ],
  },
];

interface SidebarProps {
  active: Section;
  onNavigate: (s: Section) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

function NavList({ active, onNavigate }: { active: Section; onNavigate: (s: Section) => void }) {
  return (
    <nav aria-label="Seccions" className="flex-1 px-3 py-4 space-y-6 overflow-y-auto">
      {groups.map((group) => (
        <div key={group.label}>
          <p className="px-3 mb-1.5 text-[11px] font-bold text-slate-500">{group.label}</p>
          <ul className="space-y-0.5">
            {group.items.map((item) => {
              const Icon = item.icon;
              const isActive = active === item.id;
              return (
                <li key={item.id}>
                  <button
                    onClick={() => onNavigate(item.id)}
                    aria-current={isActive ? "page" : undefined}
                    className={`press relative w-full min-h-11 flex items-center gap-3 px-3 rounded-lg text-sm transition-colors ${
                      isActive
                        ? "text-etra font-bold"
                        : "text-slate-600 font-semibold hover:bg-slate-100 hover:text-etra"
                    }`}
                  >
                    {isActive && (
                      // Shared layout: the highlight slides to the new item, showing where you moved
                      <motion.span
                        layoutId="nav-active"
                        className="absolute inset-0 rounded-lg bg-blue-50 ring-1 ring-blue-100"
                        transition={{ type: "spring", duration: 0.35, bounce: 0.15 }}
                      />
                    )}
                    <Icon className="relative w-4 h-4 shrink-0" aria-hidden="true" />
                    <span className="relative flex-1 text-left">{item.label}</span>
                    {item.badge ? (
                      <span
                        className="relative text-[11px] bg-red-600 text-white rounded-full min-w-5 h-5 px-1 flex items-center justify-center font-bold"
                        aria-label={`${item.badge} incidències obertes`}
                      >
                        {item.badge}
                      </span>
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function Brand() {
  return (
    <div className="px-6 pt-6 pb-5 border-b border-slate-200">
      <Image src="/etra-logo.png" alt="ETRA" width={109} height={49} priority />
      <p className="mt-2 text-etra text-xs font-bold">Smart Stop</p>
    </div>
  );
}

function Footer() {
  return (
    <div className="px-6 py-4 border-t border-slate-200">
      <p className="text-slate-500 text-[11px] leading-relaxed">
        Integrat per <span className="text-etra font-bold">MTI</span> per a ETRA
      </p>
    </div>
  );
}

export default function Sidebar({ active, onNavigate, mobileOpen, onCloseMobile }: SidebarProps) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!mobileOpen) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onCloseMobile();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen, onCloseMobile]);

  return (
    <>
      {/* Desktop rail */}
      <aside className="hidden lg:flex w-64 h-screen sticky top-0 bg-white border-r border-slate-200 flex-col shrink-0">
        <Brand />
        <NavList active={active} onNavigate={onNavigate} />
        <Footer />
      </aside>

      {/* Mobile sheet */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="lg:hidden fixed inset-0 z-[2000]" role="dialog" aria-modal="true" aria-label="Menú">
            <motion.div
              className="absolute inset-0 bg-slate-900/40"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={onCloseMobile}
            />
            <motion.aside
              className="absolute left-0 top-0 bottom-0 w-72 max-w-[85vw] bg-white flex flex-col shadow-xl"
              initial={{ transform: "translateX(-100%)" }}
              animate={{ transform: "translateX(0%)" }}
              exit={{ transform: "translateX(-100%)" }}
              transition={{ duration: 0.28, ease: EASE_OUT }}
            >
              <div className="relative">
                <Brand />
                <button
                  ref={closeRef}
                  onClick={onCloseMobile}
                  aria-label="Tancar el menú"
                  className="press absolute right-3 top-4 w-11 h-11 flex items-center justify-center rounded-lg hover:bg-slate-100"
                >
                  <X className="w-5 h-5 text-slate-600" aria-hidden="true" />
                </button>
              </div>
              <NavList
                active={active}
                onNavigate={(s) => {
                  onNavigate(s);
                  onCloseMobile();
                }}
              />
              <Footer />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}

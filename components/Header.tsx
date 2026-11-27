"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, Menu, RefreshCw, Check } from "lucide-react";
import { incidents } from "@/lib/mockData";
import { EASE_OUT, Section, useNav, useNow } from "./live";

const sectionTitles: Record<Section, { title: string; subtitle: string }> = {
  dashboard: { title: "Estat de la xarxa", subtitle: "Què funciona i què necessita atenció ara mateix" },
  map: { title: "Mapa de parades", subtitle: "On és cada pantalla i en quin estat està" },
  smart: { title: "Parada intel·ligent", subtitle: "Sensors instal·lats i mòduls proposats per a cada parada" },
  content: { title: "Publicar contingut", subtitle: "Envia avisos i informació a les pantalles sense anar a la parada" },
  preview: { title: "Pantalla e-paper", subtitle: "Com es veu el contingut a la pantalla de 13 polzades" },
  campaigns: { title: "Campanyes", subtitle: "Banners publicitaris i comunicació institucional" },
  maintenance: { title: "Manteniment", subtitle: "Salut dels dispositius i incidències" },
};

const openIncidents = incidents.filter((i) => i.status === "open");

export default function Header({ section, onOpenMenu }: { section: Section; onOpenMenu: () => void }) {
  const { title, subtitle } = sectionTitles[section];
  const { navigate } = useNav();
  const now = useNow();
  const [syncState, setSyncState] = useState<"idle" | "syncing" | "done">("idle");
  const [lastSync, setLastSync] = useState<Date | null>(null);
  const [bellOpen, setBellOpen] = useState(false);
  const bellRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!bellOpen) return;
    const onDown = (e: MouseEvent) => {
      if (!bellRef.current?.contains(e.target as Node)) setBellOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setBellOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [bellOpen]);

  const sync = () => {
    if (syncState === "syncing") return;
    setSyncState("syncing");
    setTimeout(() => {
      setSyncState("done");
      setLastSync(new Date());
      setTimeout(() => setSyncState("idle"), 1800);
    }, 1200);
  };

  const secondsAgo = now && lastSync ? Math.max(0, Math.round((now.getTime() - lastSync.getTime()) / 1000)) : null;

  return (
    <header className="bg-white/90 backdrop-blur border-b border-slate-200 px-4 sm:px-6 lg:px-8 py-3 flex items-center gap-3 sticky top-0 z-[1100]">
      <button
        onClick={onOpenMenu}
        aria-label="Obrir el menú"
        className="press lg:hidden -ml-1 w-11 h-11 flex items-center justify-center rounded-lg hover:bg-slate-100"
      >
        <Menu className="w-5 h-5 text-slate-700" aria-hidden="true" />
      </button>

      <div className="min-w-0 flex-1">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={section}
            initial={{ opacity: 0, filter: "blur(3px)" }}
            animate={{ opacity: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, filter: "blur(3px)" }}
            transition={{ duration: 0.18, ease: EASE_OUT }}
          >
            <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 leading-tight truncate">{title}</h1>
            <p className="hidden sm:block text-sm text-slate-600 truncate">{subtitle}</p>
          </motion.div>
        </AnimatePresence>
      </div>

      <span
        className="hidden md:inline-flex items-center rounded-md border border-dashed border-amber-400 bg-amber-50 px-2 py-1 text-[11px] font-bold text-amber-800"
        title="Les xifres, parades i esdeveniments d'aquesta demo són d'exemple"
      >
        Dades de demostració
      </span>

      <div className="hidden xl:flex flex-col items-end min-w-[9rem]">
        <span className="text-sm font-bold text-slate-800 tabular-nums">
          {now ? now.toLocaleTimeString("ca-ES", { hour: "2-digit", minute: "2-digit", second: "2-digit" }) : " "}
        </span>
        <span className="text-xs text-slate-500 first-letter:uppercase">
          {now ? now.toLocaleDateString("ca-ES", { weekday: "long", day: "numeric", month: "long" }) : " "}
        </span>
      </div>

      <button
        onClick={sync}
        disabled={syncState === "syncing"}
        className="press h-11 flex items-center gap-2 px-3 rounded-lg text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-80"
        aria-live="polite"
      >
        {syncState === "done" ? (
          <Check className="w-4 h-4 text-green-600" aria-hidden="true" />
        ) : (
          <RefreshCw className={`w-4 h-4 ${syncState === "syncing" ? "animate-spin" : ""}`} aria-hidden="true" />
        )}
        <span className="hidden sm:inline">
          {syncState === "syncing"
            ? "Sincronitzant…"
            : syncState === "done"
            ? "Sincronitzat"
            : secondsAgo !== null
            ? `Sincronitzat fa ${secondsAgo < 60 ? `${secondsAgo} s` : `${Math.floor(secondsAgo / 60)} min`}`
            : "Sincronitzar"}
        </span>
      </button>

      <div className="relative" ref={bellRef}>
        <button
          onClick={() => setBellOpen((o) => !o)}
          aria-expanded={bellOpen}
          aria-haspopup="true"
          aria-label={`Incidències obertes: ${openIncidents.length}`}
          className="press relative w-11 h-11 flex items-center justify-center rounded-lg hover:bg-slate-100"
        >
          <Bell className="w-5 h-5 text-slate-700" aria-hidden="true" />
          <span className="absolute top-1.5 right-1.5 min-w-4 h-4 px-1 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center">
            {openIncidents.length}
          </span>
        </button>
        <AnimatePresence>
          {bellOpen && (
            <motion.div
              initial={{ opacity: 0, transform: "scale(0.96) translateY(-4px)" }}
              animate={{ opacity: 1, transform: "scale(1) translateY(0px)" }}
              exit={{ opacity: 0, transform: "scale(0.96) translateY(-4px)", transition: { duration: 0.12 } }}
              transition={{ duration: 0.18, ease: EASE_OUT }}
              style={{ transformOrigin: "top right" }}
              className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] bg-white rounded-xl border border-slate-200 shadow-lg overflow-hidden"
            >
              <p className="px-4 pt-3 pb-2 text-xs font-bold text-slate-500">Incidències obertes</p>
              <ul className="divide-y divide-slate-100">
                {openIncidents.map((inc) => (
                  <li key={inc.id}>
                    <button
                      onClick={() => {
                        setBellOpen(false);
                        navigate("maintenance");
                      }}
                      className="w-full text-left px-4 py-3 hover:bg-slate-50 flex gap-3"
                    >
                      <span
                        className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${inc.severity === "high" ? "bg-red-600" : "bg-amber-500"}`}
                        aria-hidden="true"
                      />
                      <span className="min-w-0">
                        <span className="block text-sm font-bold text-slate-800">
                          {inc.type} · {inc.stopName}
                        </span>
                        <span className="block text-xs text-slate-600 truncate">{inc.description}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              <button
                onClick={() => {
                  setBellOpen(false);
                  navigate("maintenance");
                }}
                className="w-full px-4 py-2.5 text-sm font-bold text-etra bg-slate-50 hover:bg-blue-50 border-t border-slate-100"
              >
                Veure-les a Manteniment
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}

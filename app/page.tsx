"use client";

import { useCallback, useMemo, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import Sidebar from "@/components/Sidebar";
import Header from "@/components/Header";
import { EASE_OUT, NavContext, Section } from "@/components/live";
import Dashboard from "@/components/sections/Dashboard";
import MapView from "@/components/sections/MapView";
import SmartStop from "@/components/sections/SmartStop";
import ContentManagement from "@/components/sections/ContentManagement";
import EpaperPreview from "@/components/sections/EpaperPreview";
import Maintenance from "@/components/sections/Maintenance";
import Campaigns from "@/components/sections/Campaigns";

const sectionComponents: Record<Section, React.ElementType> = {
  dashboard: Dashboard,
  map: MapView,
  smart: SmartStop,
  content: ContentManagement,
  preview: EpaperPreview,
  maintenance: Maintenance,
  campaigns: Campaigns,
};

export default function Home() {
  const [section, setSection] = useState<Section>("dashboard");
  const [stopId, setStopId] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const Component = sectionComponents[section];

  const navigate = useCallback((s: Section, stop: string | null = null) => {
    setSection(s);
    setStopId(stop);
    window.scrollTo({ top: 0 });
  }, []);

  const nav = useMemo(() => ({ section, stopId, navigate }), [section, stopId, navigate]);

  return (
    // reducedMotion="user": transforms are dropped for people who ask the OS for less motion
    <MotionConfig reducedMotion="user">
      <NavContext.Provider value={nav}>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[3000] focus:bg-white focus:px-3 focus:py-2 focus:rounded-lg focus:shadow"
        >
          Saltar al contingut
        </a>
        <div className="flex min-h-screen">
          <Sidebar
            active={section}
            onNavigate={(s) => navigate(s)}
            mobileOpen={menuOpen}
            onCloseMobile={() => setMenuOpen(false)}
          />

          <div className="flex-1 flex flex-col min-w-0">
            <Header section={section} onOpenMenu={() => setMenuOpen(true)} />

            <main id="main" className="flex-1 p-4 sm:p-6 lg:p-8 min-w-0">
              <AnimatePresence mode="wait">
                <motion.div
                  key={section + (stopId ?? "")}
                  initial={{ opacity: 0, transform: "translateY(8px)" }}
                  animate={{ opacity: 1, transform: "translateY(0px)" }}
                  exit={{ opacity: 0, transition: { duration: 0.1 } }}
                  transition={{ duration: 0.25, ease: EASE_OUT }}
                >
                  <Component />
                </motion.div>
              </AnimatePresence>
            </main>
          </div>
        </div>
      </NavContext.Provider>
    </MotionConfig>
  );
}

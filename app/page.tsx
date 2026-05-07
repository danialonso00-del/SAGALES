"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Sidebar, { Section } from "@/components/Sidebar";
import Header from "@/components/Header";
import Dashboard from "@/components/sections/Dashboard";
import MapView from "@/components/sections/MapView";
import ContentManagement from "@/components/sections/ContentManagement";
import EpaperPreview from "@/components/sections/EpaperPreview";
import Maintenance from "@/components/sections/Maintenance";
import Campaigns from "@/components/sections/Campaigns";

const sectionComponents: Record<Section, React.ElementType> = {
  dashboard: Dashboard,
  map: MapView,
  content: ContentManagement,
  preview: EpaperPreview,
  maintenance: Maintenance,
  campaigns: Campaigns,
};

export default function Home() {
  const [section, setSection] = useState<Section>("dashboard");
  const Component = sectionComponents[section];

  return (
    <div className="flex min-h-screen">
      <Sidebar active={section} onNavigate={setSection} />

      <div className="flex-1 flex flex-col min-w-0">
        <Header section={section} />

        <main className="flex-1 p-6 lg:p-8 overflow-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={section}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
            >
              <Component />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}

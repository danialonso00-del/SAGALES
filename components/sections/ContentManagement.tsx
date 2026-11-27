"use client";

import { useState } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import {
  FileEdit,
  Send,
  Eye,
  Clock,
  MapPin,
  AlertCircle,
  Megaphone,
  QrCode,
  Calendar,
  ChevronDown,
  CheckCircle,
  Monitor,
  X,
} from "lucide-react";
import { busStops } from "@/lib/mockData";

type Tab = "passenger" | "alerts" | "advertising" | "qr" | "scheduled";

const tabs: { id: Tab; label: string; icon: React.ElementType }[] = [
  { id: "passenger", label: "Informació al viatger", icon: MapPin },
  { id: "alerts", label: "Avisos de servei", icon: AlertCircle },
  { id: "advertising", label: "Banner publicitari", icon: Megaphone },
  { id: "qr", label: "Missatge QR", icon: QrCode },
  { id: "scheduled", label: "Contingut programat", icon: Calendar },
];

const defaultForm = {
  stopName: "Sabadell Centre",
  alertMain: "Avís: servei amb demora per trànsit a la B-30",
  alertSecondary: "Es recomana consultar l'app per a temps actualitzats",
  adBanner: "Mercat de proximitat obert tots els dies · Producte fresc de temporada",
  qrLabel: "Escaneja el QR per consultar horaris en temps real",
  priority: "normal",
  startDate: "",
  startTime: "",
  endDate: "",
  endTime: "",
};

export default function ContentManagement() {
  const [activeTab, setActiveTab] = useState<Tab>("passenger");
  const [form, setForm] = useState(defaultForm);
  const [selectedStops, setSelectedStops] = useState<string[]>(["stop-001"]);
  const [selectMode, setSelectMode] = useState<"single" | "group" | "all">(
    "single"
  );
  const [published, setPublished] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);

  const toggleStop = (id: string) => {
    setSelectedStops((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
    );
  };

  const handlePublish = () => {
    setPublished(true);
    setTimeout(() => setPublished(false), 3000);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      {/* Remote management banner */}
      <div className="flex items-center gap-3 bg-blue-50 border border-blue-100 rounded-xl px-5 py-3">
        <Monitor className="w-4 h-4 text-[#002E5F] shrink-0" />
        <p className="text-sm text-blue-800">
          <span className="font-semibold">Gestió remota activa</span> — Actualitza el contingut de qualsevol pantalla sense visitar físicament la parada.
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
        {/* Stop selector */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm xl:col-span-1">
          <div className="px-5 py-4 border-b border-slate-100">
            <h3 className="text-sm font-semibold text-slate-800 mb-3">
              Selecció de parades
            </h3>
            <div className="flex gap-1">
              {(["single", "group", "all"] as const).map((mode) => (
                <button
                  key={mode}
                  onClick={() => {
                    setSelectMode(mode);
                    if (mode === "all")
                      setSelectedStops(busStops.map((s) => s.id));
                    else setSelectedStops(["stop-001"]);
                  }}
                  className={`flex-1 text-xs py-1.5 rounded-lg font-medium transition-all ${
                    selectMode === mode
                      ? "bg-[#002E5F] text-white"
                      : "text-slate-500 hover:bg-slate-100"
                  }`}
                >
                  {mode === "single"
                    ? "Una"
                    : mode === "group"
                    ? "Grup"
                    : "Totes"}
                </button>
              ))}
            </div>
          </div>
          <div className="p-3 space-y-1 max-h-72 overflow-y-auto">
            {busStops.map((stop) => {
              const sel = selectedStops.includes(stop.id);
              return (
                <button
                  key={stop.id}
                  onClick={() => selectMode !== "all" && toggleStop(stop.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-all ${
                    sel
                      ? "bg-blue-50 border border-blue-200"
                      : "hover:bg-slate-50 border border-transparent"
                  }`}
                >
                  <div
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      stop.status === "online"
                        ? "bg-green-500"
                        : stop.status === "warning"
                        ? "bg-amber-400"
                        : stop.status === "offline"
                        ? "bg-red-500"
                        : "bg-indigo-400"
                    }`}
                  />
                  <div className="flex-1 min-w-0">
                    <p
                      className={`text-xs font-medium truncate ${
                        sel ? "text-[#002E5F]" : "text-slate-700"
                      }`}
                    >
                      {stop.name}
                    </p>
                    <p className="text-[10px] text-slate-400 truncate">
                      {stop.area}
                    </p>
                  </div>
                  {sel && (
                    <CheckCircle className="w-3.5 h-3.5 text-[#002E5F] shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
          <div className="px-4 py-3 border-t border-slate-100 text-xs text-slate-500">
            {selectedStops.length} parada(es) seleccionada(es)
          </div>
        </div>

        {/* CMS editor */}
        <div className="xl:col-span-3 space-y-4">
          {/* Tabs */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm">
            <div className="flex border-b border-slate-100 overflow-x-auto">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-2 px-4 py-3.5 text-xs font-medium whitespace-nowrap border-b-2 transition-all ${
                      isActive
                        ? "border-[#002E5F] text-[#002E5F]"
                        : "border-transparent text-slate-500 hover:text-slate-700"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="p-6">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-4"
                >
                  {activeTab === "passenger" && (
                    <>
                      <Field
                        label="Nom de la parada"
                        value={form.stopName}
                        onChange={(v) => setForm({ ...form, stopName: v })}
                        placeholder="Ex: Sabadell Centre"
                      />
                      <Field
                        label="Avís principal"
                        value={form.alertMain}
                        onChange={(v) => setForm({ ...form, alertMain: v })}
                        placeholder="Missatge principal d'alerta"
                        multiline
                      />
                      <Field
                        label="Missatge secundari"
                        value={form.alertSecondary}
                        onChange={(v) =>
                          setForm({ ...form, alertSecondary: v })
                        }
                        placeholder="Informació addicional"
                        multiline
                      />
                    </>
                  )}
                  {activeTab === "alerts" && (
                    <>
                      <div>
                        <label className="text-xs font-semibold text-slate-600 block mb-1.5">
                          Prioritat de l&apos;avís
                        </label>
                        <div className="relative">
                          <select
                            value={form.priority}
                            onChange={(e) =>
                              setForm({ ...form, priority: e.target.value })
                            }
                            className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-700 bg-white appearance-none focus:outline-none focus:ring-2 focus:ring-[#002E5F]/20 focus:border-[#002E5F]"
                          >
                            <option value="low">Baixa — Informació general</option>
                            <option value="normal">Normal — Avís de servei</option>
                            <option value="high">Alta — Interrupció de servei</option>
                            <option value="critical">Crítica — Emergència</option>
                          </select>
                          <ChevronDown className="absolute right-3 top-3 w-4 h-4 text-slate-400 pointer-events-none" />
                        </div>
                      </div>
                      <Field
                        label="Text de l'avís"
                        value={form.alertMain}
                        onChange={(v) => setForm({ ...form, alertMain: v })}
                        placeholder="Descriu la incidència o avís de servei"
                        multiline
                      />
                      <Field
                        label="Instruccions per al viatger"
                        value={form.alertSecondary}
                        onChange={(v) =>
                          setForm({ ...form, alertSecondary: v })
                        }
                        placeholder="Recomanació o alternativa de servei"
                        multiline
                      />
                    </>
                  )}
                  {activeTab === "advertising" && (
                    <>
                      <Field
                        label="Text del banner publicitari"
                        value={form.adBanner}
                        onChange={(v) => setForm({ ...form, adBanner: v })}
                        placeholder="Missatge del banner (màx. 120 caràcters)"
                        multiline
                      />
                      <div className="bg-amber-50 border border-amber-100 rounded-xl p-4">
                        <p className="text-xs text-amber-700">
                          <span className="font-semibold">Canal d&apos;ingressos addicionals</span> — El banner publicitari a la part inferior de les pantalles pot ser un canal d&apos;ingressos per a ETRA o un espai per a comunicació municipal.
                        </p>
                      </div>
                    </>
                  )}
                  {activeTab === "qr" && (
                    <>
                      <Field
                        label="Etiqueta del QR"
                        value={form.qrLabel}
                        onChange={(v) => setForm({ ...form, qrLabel: v })}
                        placeholder="Text explicatiu del codi QR"
                      />
                      <div className="bg-slate-50 rounded-xl p-4 flex items-center gap-4">
                        <div className="w-16 h-16 border-2 border-slate-300 rounded-lg flex items-center justify-center bg-white">
                          <QrCode className="w-8 h-8 text-slate-400" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-slate-700">
                            Codi QR generat automàticament
                          </p>
                          <p className="text-xs text-slate-400 mt-0.5">
                            Apunta al portal de mobilitat de ETRA per a la parada seleccionada
                          </p>
                        </div>
                      </div>
                    </>
                  )}
                  {activeTab === "scheduled" && (
                    <>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="text-xs font-semibold text-slate-600 block mb-1.5">
                            Data d&apos;inici
                          </label>
                          <input
                            type="date"
                            value={form.startDate}
                            onChange={(e) =>
                              setForm({ ...form, startDate: e.target.value })
                            }
                            className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#002E5F]/20 focus:border-[#002E5F]"
                          />
                        </div>
                        <div>
                          <label className="text-xs font-semibold text-slate-600 block mb-1.5">
                            Hora d&apos;inici
                          </label>
                          <input
                            type="time"
                            value={form.startTime}
                            onChange={(e) =>
                              setForm({ ...form, startTime: e.target.value })
                            }
                            className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#002E5F]/20 focus:border-[#002E5F]"
                          />
                        </div>
                        <div>
                          <label className="text-xs font-semibold text-slate-600 block mb-1.5">
                            Data de fi
                          </label>
                          <input
                            type="date"
                            value={form.endDate}
                            onChange={(e) =>
                              setForm({ ...form, endDate: e.target.value })
                            }
                            className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#002E5F]/20 focus:border-[#002E5F]"
                          />
                        </div>
                        <div>
                          <label className="text-xs font-semibold text-slate-600 block mb-1.5">
                            Hora de fi
                          </label>
                          <input
                            type="time"
                            value={form.endTime}
                            onChange={(e) =>
                              setForm({ ...form, endTime: e.target.value })
                            }
                            className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#002E5F]/20 focus:border-[#002E5F]"
                          />
                        </div>
                      </div>
                      <div className="bg-blue-50 border border-blue-100 rounded-xl p-4">
                        <div className="flex items-start gap-2">
                          <Clock className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" />
                          <p className="text-xs text-blue-700">
                            El contingut programat s&apos;activarà automàticament a l&apos;hora indicada en totes les parades seleccionades, sense cap intervenció manual.
                          </p>
                        </div>
                      </div>
                    </>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex gap-3">
            <button
              onClick={() => setShowPreviewModal(true)}
              className="flex items-center gap-2 px-5 py-3 border border-[#002E5F] text-[#002E5F] rounded-xl text-sm font-semibold hover:bg-blue-50 transition-colors"
            >
              <Eye className="w-4 h-4" />
              Vista prèvia
            </button>
            <button
              onClick={handlePublish}
              className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-semibold transition-all ${
                published
                  ? "bg-green-600 text-white"
                  : "bg-[#002E5F] text-white hover:bg-[#001F42]"
              }`}
            >
              {published ? (
                <>
                  <CheckCircle className="w-4 h-4" />
                  Publicat correctament
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  Publicar actualització a {selectedStops.length} parada(es)
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Preview Modal */}
      <AnimatePresence>
        {showPreviewModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setShowPreviewModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl shadow-2xl p-6 max-w-sm w-full"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-slate-800">Vista prèvia del contingut</h3>
                <button onClick={() => setShowPreviewModal(false)}>
                  <X className="w-4 h-4 text-slate-400" />
                </button>
              </div>
              <MiniEpaperPreview form={form} />
              <p className="text-xs text-slate-400 text-center mt-3">
                Previsualització aproximada de la pantalla e-paper de 13&quot;
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  multiline,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  multiline?: boolean;
}) {
  const cls =
    "w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#002E5F]/20 focus:border-[#002E5F] resize-none transition-all";
  return (
    <div>
      <label className="text-xs font-semibold text-slate-600 block mb-1.5">
        {label}
      </label>
      {multiline ? (
        <textarea
          rows={3}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={cls}
        />
      ) : (
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={cls}
        />
      )}
    </div>
  );
}

function MiniEpaperPreview({ form }: { form: typeof defaultForm }) {
  return (
    <div className="bg-[#f0ece4] rounded-lg border-2 border-slate-800 p-3 font-mono text-[10px]">
      <div className="flex justify-center border-b border-slate-600 pb-1 mb-1">
        <Image src="/etra-logo.png" alt="ETRA" width={45} height={20} className="brightness-0" />
      </div>
      <div className="font-bold text-sm text-center mb-1">
        {form.stopName || "Parada"}
      </div>
      <div className="border-t border-b border-slate-400 py-1 mb-1 space-y-0.5">
        <div className="flex justify-between">
          <span className="font-bold">e13</span>
          <span>Barcelona</span>
          <span className="font-bold">4 min</span>
        </div>
        <div className="flex justify-between">
          <span className="font-bold">348</span>
          <span>Caldes</span>
          <span className="font-bold">9 min</span>
        </div>
      </div>
      {form.alertMain && (
        <div className="text-[9px] italic border-t border-slate-400 pt-1 mb-1 truncate">
          {form.alertMain}
        </div>
      )}
      <div className="border-t border-slate-400 pt-1 text-center text-[9px] truncate">
        {form.adBanner || "Banner publicitari"}
      </div>
    </div>
  );
}

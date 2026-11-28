"use client";

import { useState } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { busStops } from "@/lib/mockData";
import { profileFor } from "@/lib/smartStop";

// Read by the sensor built into the same e-paper unit
const humidityFor = (code: string) => {
  const stop = busStops.find((s) => s.code === code);
  return stop ? profileFor(stop.id).humidity : 60;
};
import {
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Monitor,
  Sun,
  Cloud,
  CloudRain,
} from "lucide-react";

export interface DisplayContent {
  stopName: string;
  stopCode: string;
  lines: { line: string; destination: string; minutes: number }[];
  alert: string | null;
  qrLabel: string;
  adBanner: string;
  weather: { icon: "sun" | "cloud" | "rain"; temp: number };
}

const displayVariants: DisplayContent[] = [
  {
    stopName: "Sabadell Centre",
    stopCode: "SAB-001",
    lines: [
      { line: "e13", destination: "Barcelona", minutes: 4 },
      { line: "e13", destination: "Barcelona", minutes: 19 },
      { line: "C4", destination: "Sant Cugat", minutes: 7 },
    ],
    alert: "Avís: servei amb demora per trànsit",
    qrLabel: "Escaneja el QR per consultar horaris",
    adBanner: "Mercat de proximitat obert cada dia · Producte fresc de temporada",
    weather: { icon: "sun", temp: 24 },
  },
  {
    stopName: "Granollers Estació",
    stopCode: "GRN-001",
    lines: [
      { line: "e13", destination: "Barcelona", minutes: 12 },
      { line: "348", destination: "Caldes", minutes: 6 },
      { line: "C3", destination: "Barcelona", minutes: 9 },
    ],
    alert: null,
    qrLabel: "Escaneja el QR per veure totes les línies",
    adBanner: "Fires de Granollers · 12-15 de juny · Accés gratuït",
    weather: { icon: "cloud", temp: 21 },
  },
  {
    stopName: "Barcelona Fabra i Puig",
    stopCode: "BCN-001",
    lines: [
      { line: "e13", destination: "Sabadell", minutes: 3 },
      { line: "e13", destination: "Sabadell", minutes: 13 },
      { line: "153", destination: "Granollers", minutes: 6 },
    ],
    alert: "Servei nocturn actiu fins a les 00:30h",
    qrLabel: "Horaris i transbordaments disponibles al QR",
    adBanner: "ETRA · Tecnologia per a la mobilitat",
    weather: { icon: "sun", temp: 26 },
  },
  {
    stopName: "Mataró Centre",
    stopCode: "MAT-001",
    lines: [
      { line: "C1", destination: "Barcelona", minutes: 5 },
      { line: "C1", destination: "Blanes", minutes: 11 },
    ],
    alert: null,
    qrLabel: "Consulta horaris i punts de venda al QR",
    adBanner: "Estiu Maresme 2025 · Platja, cultura i gastronomia",
    weather: { icon: "sun", temp: 27 },
  },
];

const WeatherIcon = ({
  type,
  size = 14,
}: {
  type: "sun" | "cloud" | "rain";
  size?: number;
}) => {
  if (type === "sun") return <Sun style={{ width: size, height: size }} />;
  if (type === "cloud") return <Cloud style={{ width: size, height: size }} />;
  return <CloudRain style={{ width: size, height: size }} />;
};

// QR code SVG placeholder
function QrCodePlaceholder({ size = 40 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Top-left finder */}
      <rect x="1" y="1" width="12" height="12" rx="1" fill="black" />
      <rect x="3" y="3" width="8" height="8" rx="0.5" fill="white" />
      <rect x="5" y="5" width="4" height="4" fill="black" />
      {/* Top-right finder */}
      <rect x="27" y="1" width="12" height="12" rx="1" fill="black" />
      <rect x="29" y="3" width="8" height="8" rx="0.5" fill="white" />
      <rect x="31" y="5" width="4" height="4" fill="black" />
      {/* Bottom-left finder */}
      <rect x="1" y="27" width="12" height="12" rx="1" fill="black" />
      <rect x="3" y="29" width="8" height="8" rx="0.5" fill="white" />
      <rect x="5" y="31" width="4" height="4" fill="black" />
      {/* Data modules */}
      {[
        [15,2],[17,2],[19,2],[21,2],[23,2],
        [15,5],[19,5],[21,5],
        [16,8],[18,8],[22,8],[24,8],
        [15,11],[17,11],[20,11],[23,11],
        [2,15],[4,15],[6,15],[10,15],[14,15],[16,15],[20,15],[24,15],[28,15],[32,15],[36,15],[38,15],
        [2,17],[8,17],[12,17],[16,17],[20,17],[26,17],[30,17],[34,17],[38,17],
        [4,19],[6,19],[10,19],[14,19],[18,19],[22,19],[28,19],[32,19],[36,19],
        [2,21],[8,21],[12,21],[18,21],[24,21],[26,21],[30,21],[34,21],[38,21],
        [2,23],[4,23],[8,23],[14,23],[20,23],[28,23],[32,23],[36,23],[38,23],
        [15,28],[17,28],[21,28],[23,28],
        [16,31],[20,31],[24,31],[26,31],[28,31],[30,31],[32,31],[36,31],[38,31],
        [15,34],[19,34],[23,34],[27,34],[33,34],[37,34],
        [16,37],[18,37],[22,37],[26,37],[28,37],[32,37],[34,37],[38,37],
      ].map(([x, y], i) => (
        <rect key={i} x={x} y={y} width="2" height="2" fill="black" />
      ))}
    </svg>
  );
}

export default function EpaperPreview() {
  const [idx, setIdx] = useState(0);
  const content = displayVariants[idx];
  const total = displayVariants.length;

  const next = () => setIdx((i) => (i + 1) % total);
  const prev = () => setIdx((i) => (i - 1 + total) % total);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      {/* Info header */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Monitor className="w-5 h-5 text-[#002E5F]" />
              <h2 className="text-lg font-bold text-slate-900">
                Pantalla e-paper de 13&quot;
              </h2>
            </div>
            <p className="text-sm text-slate-500 max-w-xl">
              Representació fidel d&apos;una pantalla e-paper monocroma instal·lada a les parades d&apos;autobús de ETRA. Resolució 1200×825 px, contrast alt, visible en plena llum solar.
            </p>
          </div>
          <div className="hidden md:flex items-center gap-3">
            <div className="text-right">
              <p className="text-xs text-slate-400">Dispositiu</p>
              <p className="text-sm font-semibold text-slate-700">
                MTI E-INK 13 PRO
              </p>
            </div>
            <div className="w-px h-8 bg-slate-200" />
            <div className="text-right">
              <p className="text-xs text-slate-400">Connexió</p>
              <div className="flex items-center gap-1.5">
                <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                <p className="text-sm font-semibold text-green-700">LTE</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-8 items-start">
        {/* E-paper display */}
        <div className="flex flex-col items-center">
          {/* Navigation */}
          <div className="flex items-center gap-4 mb-5">
            <button
              onClick={prev}
              className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 transition-colors"
            >
              <ChevronLeft className="w-4 h-4 text-slate-600" />
            </button>
            <span className="text-sm text-slate-500">
              {content.stopName}
              <span className="text-slate-300 mx-2">·</span>
              <span className="text-xs">
                {idx + 1}/{total}
              </span>
            </span>
            <button
              onClick={next}
              className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 transition-colors"
            >
              <ChevronRight className="w-4 h-4 text-slate-600" />
            </button>
          </div>

          {/* The display itself */}
          <motion.div
            key={idx}
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3 }}
            className="w-full max-w-sm"
          >
            {/* Outer bezel */}
            <div className="bg-[#1a1a1a] rounded-xl p-3 shadow-2xl">
              {/* Inner bezel */}
              <div className="bg-[#111] rounded-lg p-1">
                {/* Screen */}
                <div
                  className="epaper-texture rounded-md overflow-hidden"
                  style={{ aspectRatio: "10/7" }}
                >
                  <EpaperScreen content={content} />
                </div>
              </div>
              {/* Bezel bottom */}
              <div className="mt-2 flex items-center justify-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-green-500" />
                <p className="text-[9px] text-slate-400 font-mono">
                  {content.stopCode}
                </p>
                <div className="w-1 h-1 rounded-full bg-slate-600" />
                <p className="text-[9px] text-slate-500 font-mono">
                  MTI E-INK 13 PRO
                </p>
              </div>
            </div>
          </motion.div>

          {/* Display specs */}
          <div className="mt-5 flex gap-4 text-center">
            {[
              { label: "Mida", value: '13"' },
              { label: "Resolució", value: "1200×825" },
              { label: "Colors", value: "Monocrom" },
              { label: "Consum", value: "< 1W" },
            ].map((spec) => (
              <div key={spec.label}>
                <p className="text-xs font-semibold text-slate-700">
                  {spec.value}
                </p>
                <p className="text-[10px] text-slate-400">{spec.label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Feature list */}
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
            <h3 className="text-sm font-bold text-slate-800 mb-4">
              Elements de la pantalla
            </h3>
            <div className="space-y-3">
              {[
                {
                  label: "Logo ETRA",
                  desc: "Identificació visual de l'operador",
                  color: "bg-slate-800",
                },
                {
                  label: "Nom de la parada",
                  desc: "Identificació clara de la ubicació",
                  color: "bg-[#002E5F]",
                },
                {
                  label: "Línies i horaris",
                  desc: "Temps en temps real (integrable amb GTFS-RT)",
                  color: "bg-slate-700",
                },
                {
                  label: "Avís de servei",
                  desc: "Alertes publicades remotament per l'operador",
                  color: "bg-slate-600",
                },
                {
                  label: "Temperatura i humitat",
                  desc: "Informació contextual del viatger",
                  color: "bg-slate-500",
                },
                {
                  label: "Codi QR",
                  desc: "Accés al portal de mobilitat de ETRA",
                  color: "bg-slate-700",
                },
                {
                  label: "Banner publicitari",
                  desc: "Canal de comunicació / ingressos addicionals",
                  color: "bg-slate-400",
                },
              ].map((el) => (
                <div key={el.label} className="flex items-center gap-3">
                  <div className={`w-2 h-2 rounded-sm ${el.color} shrink-0`} />
                  <div>
                    <p className="text-xs font-semibold text-slate-700">
                      {el.label}
                    </p>
                    <p className="text-xs text-slate-400">{el.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-[#002E5F] rounded-2xl p-5 text-white">
            <RefreshCw className="w-5 h-5 mb-2 opacity-70" />
            <p className="text-sm font-semibold mb-1">
              Actualització remota en temps real
            </p>
            <p className="text-xs text-blue-200 leading-relaxed">
              El contingut de qualsevol pantalla pot actualitzar-se des d&apos;aquest tauler sense visitar físicament la parada. Temps d&apos;actualització inferior a 2 minuts.
            </p>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export function EpaperScreen({ content }: { content: DisplayContent }) {
  return (
    <div
      className="w-full h-full flex flex-col text-black font-mono select-none"
      style={{ fontSize: "9px", lineHeight: "1.3", padding: "6px 8px" }}
    >
      {/* ── Header ── */}
      <div className="flex items-center justify-between border-b border-black pb-1 mb-1">
        {/* ETRA logo, forced to black for the monochrome panel */}
        <Image src="/etra-logo.png" alt="ETRA" width={36} height={16} className="brightness-0" />
        <div className="flex items-center gap-1.5 text-[8px]">
          <WeatherIcon type={content.weather.icon} size={10} />
          <span className="font-semibold">{content.weather.temp}°C</span>
          <span className="opacity-80">· {humidityFor(content.stopCode)}% HR</span>
        </div>
      </div>

      {/* ── Stop name ── */}
      <div className="font-bold text-[11px] text-center mb-1 leading-tight">
        {content.stopName}
      </div>
      <div className="text-center text-[8px] mb-1.5 opacity-70">
        Parada · {content.stopCode}
      </div>

      {/* ── Lines ── */}
      <div className="border-t border-black pt-1 space-y-0.5 flex-1">
        <div className="flex text-[8px] font-bold opacity-60 px-0.5 mb-0.5">
          <span className="w-8">Línia</span>
          <span className="flex-1">Destí</span>
          <span className="w-10 text-right">Temps</span>
        </div>
        {content.lines.map((line, i) => (
          <div
            key={i}
            className={`flex items-center px-0.5 py-0.5 ${
              i === 0 ? "border border-black bg-black/5 rounded-sm" : ""
            }`}
          >
            <span
              className="w-8 font-bold text-[10px] border border-black rounded-sm text-center"
              style={{ padding: "0 2px" }}
            >
              {line.line}
            </span>
            <span className="flex-1 ml-1 text-[9px] truncate">
              {line.destination}
            </span>
            <span
              className={`w-10 text-right font-bold text-[10px] ${
                i === 0 ? "" : "opacity-80"
              }`}
            >
              {line.minutes} min
            </span>
          </div>
        ))}
      </div>

      {/* ── Alert ── */}
      {content.alert && (
        <div className="border-t border-black mt-1 pt-1 text-[8px] italic leading-tight">
          ▲ {content.alert}
        </div>
      )}

      {/* ── QR row ── */}
      <div className="border-t border-black mt-1 pt-1 flex items-center gap-2">
        <QrCodePlaceholder size={28} />
        <p className="text-[7.5px] leading-tight flex-1">{content.qrLabel}</p>
      </div>

      {/* ── Ad banner ── */}
      <div className="border-t border-black mt-1 pt-0.5 text-center text-[7.5px] leading-tight font-medium opacity-80 truncate">
        {content.adBanner}
      </div>
    </div>
  );
}

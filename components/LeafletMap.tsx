"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { BusStop, StopStatus } from "@/lib/mockData";

// Suppress default marker icon broken-image warnings (we only use DivIcons)
// @ts-expect-error _getIconUrl is a private method
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({ iconUrl: "", shadowUrl: "" });

// ─── Marker colors por estado ──────────────────────────────────────────────────

const markerColors: Record<StopStatus, { fill: string; stroke: string }> = {
  online:      { fill: "#16a34a", stroke: "#14532d" },
  warning:     { fill: "#d97706", stroke: "#92400e" },
  offline:     { fill: "#dc2626", stroke: "#7f1d1d" },
  maintenance: { fill: "#6366f1", stroke: "#3730a3" },
};

// SVG pin shape as DivIcon
function createPinIcon(status: StopStatus, isSelected: boolean): L.DivIcon {
  const { fill, stroke } = markerColors[status];
  const scale = isSelected ? 1.35 : 1;
  const w = Math.round(28 * scale);
  const h = Math.round(36 * scale);

  // Pulse ring only for warning/offline
  const pulse =
    status === "warning" || status === "offline"
      ? `<circle cx="${w / 2}" cy="${h * 0.39}" r="${w * 0.42}" fill="${fill}" opacity="0.25">
           <animate attributeName="r" values="${w * 0.42};${w * 0.62};${w * 0.42}" dur="1.8s" repeatCount="indefinite"/>
           <animate attributeName="opacity" values="0.25;0;0.25" dur="1.8s" repeatCount="indefinite"/>
         </circle>`
      : "";

  const selectedRing = isSelected
    ? `<circle cx="${w / 2}" cy="${h * 0.39}" r="${w * 0.46}" fill="none" stroke="#002E5F" stroke-width="2"/>`
    : "";

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
      ${pulse}
      ${selectedRing}
      <path d="M${w / 2} 1 C${w * 0.18} 1 1 ${h * 0.18} 1 ${h * 0.39} C1 ${h * 0.65} ${w / 2} ${h - 1} ${w / 2} ${h - 1} S${w - 1} ${h * 0.65} ${w - 1} ${h * 0.39} C${w - 1} ${h * 0.18} ${w * 0.82} 1 ${w / 2} 1 Z"
        fill="${fill}" stroke="${stroke}" stroke-width="1.2"/>
      <circle cx="${w / 2}" cy="${h * 0.39}" r="${w * 0.22}" fill="white"/>
    </svg>`;

  return L.divIcon({
    html: svg,
    className: "",
    iconSize: [w, h],
    iconAnchor: [w / 2, h],
    popupAnchor: [0, -h],
  });
}

// ─── Props ─────────────────────────────────────────────────────────────────────

interface LeafletMapProps {
  stops: BusStop[];
  selected: BusStop | null;
  onSelect: (stop: BusStop | null) => void;
}

// ─── Component ─────────────────────────────────────────────────────────────────

export default function LeafletMap({ stops, selected, onSelect }: LeafletMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<Map<string, L.Marker>>(new Map());

  // Initialize map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [41.65, 2.25],
      zoom: 9,
      zoomControl: false,
      attributionControl: true,
    });

    // Clean light tile layer (CartoDB Positron — no API key needed)
    L.tileLayer(
      "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png",
      {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
        subdomains: "abcd",
        maxZoom: 19,
      }
    ).addTo(map);

    // Custom zoom control bottom-right
    L.control.zoom({ position: "bottomright" }).addTo(map);

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Sync markers when stops or selected changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const currentIds = new Set(stops.map((s) => s.id));

    // Remove markers no longer in stops list
    markersRef.current.forEach((marker, id) => {
      if (!currentIds.has(id)) {
        marker.remove();
        markersRef.current.delete(id);
      }
    });

    // Add or update markers
    stops.forEach((stop) => {
      const isSelected = selected?.id === stop.id;
      const icon = createPinIcon(stop.status, isSelected);

      const existing = markersRef.current.get(stop.id);
      if (existing) {
        existing.setIcon(icon);
      } else {
        const marker = L.marker(stop.latlng, { icon })
          .addTo(map)
          .on("click", () => onSelect(stop));
        markersRef.current.set(stop.id, marker);
      }
    });
  }, [stops, selected, onSelect]);

  // Pan to selected stop
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selected) return;
    map.panTo(selected.latlng, { animate: true, duration: 0.5 });
  }, [selected]);

  return (
    <div
      ref={containerRef}
      className="w-full h-full"
      style={{ zIndex: 1 }}
    />
  );
}

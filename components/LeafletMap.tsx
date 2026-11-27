"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { BusStop, StopStatus } from "@/lib/mockData";

// Suppress default marker icon broken-image warnings (we only use DivIcons)
// @ts-expect-error _getIconUrl is a private method
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({ iconUrl: "", shadowUrl: "" });

export type MapLayer = "status" | "people" | "temp";

const markerColors: Record<StopStatus, { fill: string; stroke: string }> = {
  online: { fill: "#16a34a", stroke: "#14532d" },
  warning: { fill: "#d97706", stroke: "#92400e" },
  offline: { fill: "#dc2626", stroke: "#7f1d1d" },
  maintenance: { fill: "#6366f1", stroke: "#3730a3" },
};

function statusPin(status: StopStatus, isSelected: boolean): L.DivIcon {
  const { fill, stroke } = markerColors[status];
  const s = isSelected ? 1.3 : 1;
  const w = Math.round(28 * s);
  const h = Math.round(36 * s);
  const cy = h * 0.39;
  // The ring only appears where the operator has to act
  const ring =
    status === "warning" || status === "offline"
      ? `<circle class="marker-ring" cx="${w / 2}" cy="${cy}" r="${w * 0.42}" fill="${fill}" style="transform-box: fill-box"/>`
      : "";
  const sel = isSelected
    ? `<circle cx="${w / 2}" cy="${cy}" r="${w * 0.47}" fill="none" stroke="#002E5F" stroke-width="2.5"/>`
    : "";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="overflow:visible">
      ${ring}${sel}
      <path d="M${w / 2} 1 C${w * 0.18} 1 1 ${h * 0.18} 1 ${cy} C1 ${h * 0.65} ${w / 2} ${h - 1} ${w / 2} ${h - 1} S${w - 1} ${h * 0.65} ${w - 1} ${cy} C${w - 1} ${h * 0.18} ${w * 0.82} 1 ${w / 2} 1 Z" fill="${fill}" stroke="${stroke}" stroke-width="1.2"/>
      <circle cx="${w / 2}" cy="${cy}" r="${w * 0.2}" fill="white"/>
    </svg>`;
  return L.divIcon({ html: svg, className: "", iconSize: [w, h], iconAnchor: [w / 2, h] });
}

/** Value badge for the sensor layers. `null` means the stop has no such sensor. */
function valueBadge(label: string | null, isSelected: boolean, tone: "navy" | "warm"): L.DivIcon {
  const ring = isSelected ? "box-shadow:0 0 0 3px #ffffff, 0 0 0 5px #002E5F;" : "box-shadow:0 1px 3px rgba(0,0,0,.25);";
  // No reading: a quiet grey dot, so stops with data stay readable
  const html =
    label === null
      ? `<div style="width:12px;height:12px;border-radius:6px;background:#94a3b8;border:2px solid #fff;${ring}transform:translate(-50%,-50%)"></div>`
      : `<div style="display:flex;align-items:center;justify-content:center;min-width:34px;height:26px;padding:0 7px;border-radius:13px;background:${tone === "warm" ? "#9a3412" : "#002E5F"};color:#fff;font:800 12px/1 var(--font-nunito),system-ui;${ring}transform:translate(-50%,-50%)">${label}</div>`;
  return L.divIcon({ html, className: "", iconSize: [0, 0], iconAnchor: [0, 0] });
}

interface LeafletMapProps {
  stops: BusStop[];
  selected: BusStop | null;
  onSelect: (stop: BusStop | null) => void;
  layer: MapLayer;
  values: Record<string, string | null>;
}

export default function LeafletMap({ stops, selected, onSelect, layer, values }: LeafletMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<Map<string, L.Marker>>(new Map());

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [41.65, 2.25],
      zoom: 9,
      zoomControl: false,
      attributionControl: true,
    });

    // OpenStreetMap standard tiles: no API key. CARTO basemaps now require one.
    // For production traffic, move to a tile provider with an SLA (OSM tile usage policy).
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
    }).addTo(map);

    L.control.zoom({ position: "bottomright" }).addTo(map);
    mapRef.current = map;

    const markers = markersRef.current;
    return () => {
      map.remove();
      mapRef.current = null;
      markers.clear();
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const currentIds = new Set(stops.map((s) => s.id));

    markersRef.current.forEach((marker, id) => {
      if (!currentIds.has(id)) {
        marker.remove();
        markersRef.current.delete(id);
      }
    });

    stops.forEach((stop) => {
      const isSelected = selected?.id === stop.id;
      const icon =
        layer === "status"
          ? statusPin(stop.status, isSelected)
          : valueBadge(values[stop.id] ?? null, isSelected, layer === "temp" ? "warm" : "navy");
      const existing = markersRef.current.get(stop.id);
      if (existing) {
        existing.setIcon(icon);
        existing.off("click").on("click", () => onSelect(stop));
        existing.setZIndexOffset(isSelected ? 1000 : 0);
      } else {
        const marker = L.marker(stop.latlng, {
          icon,
          keyboard: true,
          title: stop.name,
          alt: stop.name,
        })
          .addTo(map)
          .on("click", () => onSelect(stop));
        markersRef.current.set(stop.id, marker);
      }
    });
  }, [stops, selected, onSelect, layer, values]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selected) return;
    map.panTo(selected.latlng, { animate: true, duration: 0.5 });
  }, [selected]);

  return <div ref={containerRef} className="w-full h-full" style={{ zIndex: 1 }} />;
}

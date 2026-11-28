"use client";

import { useEffect, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { BusStop, StopStatus } from "@/lib/mockData";

export type MapLayer = "status" | "people" | "temp";

// OpenFreeMap: free vector basemap, no API key
const STYLE_URL = "https://tiles.openfreemap.org/styles/positron";

// The bundler cannot locate MapLibre's worker on its own; it is copied to /public on install
maplibregl.setWorkerUrl("/maplibre-gl-worker.mjs");

const statusColor: Record<StopStatus, string> = {
  online: "#16a34a",
  warning: "#d97706",
  offline: "#dc2626",
  maintenance: "#6366f1",
};

// Small bus glyph inside each pin
const BUS_SVG =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 17V6a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v11"/><path d="M4 11h16"/><path d="M6 17h12"/><circle cx="8" cy="20" r="1.4"/><circle cx="16" cy="20" r="1.4"/></svg>';

function markerHtml(stop: BusStop, layer: MapLayer, value: string | null) {
  const name = `<span class="name">${stop.name}</span>`;
  if (layer === "status") {
    const ring = stop.status === "warning" || stop.status === "offline" ? '<span class="ring"></span>' : "";
    return `${ring}<span class="pin" style="background:${statusColor[stop.status]}">${BUS_SVG}</span>${name}`;
  }
  if (value === null) return `<span class="dot"></span>${name}`;
  return `<span class="pill ${layer === "temp" ? "warm" : ""}">${value}</span>${name}`;
}

function boundsOf(stops: BusStop[]) {
  const b = new maplibregl.LngLatBounds();
  stops.forEach((s) => b.extend([s.latlng[1], s.latlng[0]]));
  return b;
}

/** Brand the basemap: navy-tinted water, near-white land, quiet labels. */
function tint(map: maplibregl.Map) {
  for (const l of map.getStyle().layers ?? []) {
    try {
      if (l.type === "background") map.setPaintProperty(l.id, "background-color", "#f5f7fa");
      else if (l.type === "fill" && /water/.test(l.id)) map.setPaintProperty(l.id, "fill-color", "#cfdbe8");
      else if (l.type === "fill" && /park|wood|grass|landcover/.test(l.id)) map.setPaintProperty(l.id, "fill-color", "#e8efe6");
      else if (l.type === "line" && /waterway/.test(l.id)) map.setPaintProperty(l.id, "line-color", "#b9cbe0");
      else if (l.type === "symbol" && /place|label/.test(l.id)) map.setPaintProperty(l.id, "text-color", "#475569");
    } catch {
      // Some layers use expressions we leave alone
    }
  }
}

interface Props {
  stops: BusStop[];
  allStops: BusStop[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  layer: MapLayer;
  values: Record<string, string | null>;
  rightInset: number;
  leftInset: number;
  resetSignal: number;
}

export default function StopMap({ stops, allStops, selectedId, onSelect, layer, values, rightInset, leftInset, resetSignal }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<Map<string, { marker: maplibregl.Marker; el: HTMLButtonElement }>>(new Map());
  const onSelectRef = useRef(onSelect);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  // Create the map
  useEffect(() => {
    if (!containerRef.current) return;
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: STYLE_URL,
      bounds: boundsOf(allStops),
      fitBoundsOptions: { padding: { top: 80, bottom: 60, left: leftInset + 40, right: 60 } },
      attributionControl: { compact: true },
      cooperativeGestures: false,
      dragRotate: false,
      pitchWithRotate: false,
    });
    map.touchZoomRotate.disableRotation();
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "bottom-right");
    // Ready as soon as the style is in: tiles stream in afterwards, no need to block the UI on them
    map.on("style.load", () => {
      tint(map);
      setState("ready");
    });
    map.on("error", (e: maplibregl.ErrorEvent) => {
      // Only a failing basemap style counts as an error; a single missing tile does not
      if (!map.isStyleLoaded() && /style|Failed to fetch/i.test(String(e.error?.message ?? ""))) setState("error");
    });
    mapRef.current = map;
    const markers = markersRef.current;
    return () => {
      markers.forEach(({ marker }) => marker.remove());
      markers.clear();
      map.remove();
      mapRef.current = null;
    };
    // allStops and leftInset are only needed for the first view
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt]);

  // Markers: create, update, remove
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const ids = new Set(stops.map((s) => s.id));
    markersRef.current.forEach(({ marker }, id) => {
      if (!ids.has(id)) {
        marker.remove();
        markersRef.current.delete(id);
      }
    });
    stops.forEach((stop) => {
      let entry = markersRef.current.get(stop.id);
      if (!entry) {
        const el = document.createElement("button");
        el.type = "button";
        el.className = "stop-marker";
        el.setAttribute("aria-label", `${stop.name}: obrir la fitxa`);
        el.addEventListener("click", (e) => {
          e.stopPropagation();
          onSelectRef.current(stop.id);
        });
        const marker = new maplibregl.Marker({ element: el, anchor: "center" })
          .setLngLat([stop.latlng[1], stop.latlng[0]])
          .addTo(map);
        entry = { marker, el };
        markersRef.current.set(stop.id, entry);
      }
      const html = markerHtml(stop, layer, values[stop.id] ?? null);
      if (entry.el.innerHTML !== html) entry.el.innerHTML = html;
      const sel = stop.id === selectedId;
      entry.el.dataset.selected = String(sel);
      entry.el.dataset.status = stop.status;
      entry.el.style.zIndex = sel ? "10" : "1";
    });
  }, [stops, selectedId, layer, values, attempt]);

  // Fly to the selected stop, leaving room for the side panels
  useEffect(() => {
    const map = mapRef.current;
    const stop = allStops.find((s) => s.id === selectedId);
    if (!map || !stop) return;
    map.flyTo({
      center: [stop.latlng[1], stop.latlng[0]],
      zoom: Math.max(map.getZoom(), 12.5),
      padding: { top: 40, bottom: 40, left: leftInset, right: rightInset },
      speed: 1.4,
      curve: 1.5,
      essential: false, // MapLibre jumps instead of flying when the OS asks for reduced motion
    });
  }, [selectedId, allStops, rightInset, leftInset]);

  // "Whole network" button
  useEffect(() => {
    const map = mapRef.current;
    if (!map || resetSignal === 0) return;
    map.fitBounds(boundsOf(allStops), {
      padding: { top: 80, bottom: 60, left: leftInset + 40, right: rightInset + 40 },
      duration: 900,
      essential: false,
    });
  }, [resetSignal, allStops, leftInset, rightInset]);

  return (
    <div className="absolute inset-0">
      {/* maplibre-gl.css sets position:relative on the container, so it fills its wrapper by size instead */}
      <div ref={containerRef} className="w-full h-full" />
      {state === "loading" && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#f5f7fa]" role="status">
          <div className="flex flex-col items-center gap-3">
            <div className="w-8 h-8 border-2 border-etra border-t-transparent rounded-full animate-spin" />
            <p className="text-sm text-slate-600">Carregant el mapa de parades…</p>
          </div>
        </div>
      )}
      {state === "error" && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#f5f7fa]" role="alert">
          <div className="max-w-sm text-center px-6">
            <p className="font-bold text-slate-900">No s&apos;ha pogut carregar el mapa base</p>
            <p className="mt-1 text-sm text-slate-600">
              Comprova la connexió a internet. Les dades de les parades continuen disponibles a la llista.
            </p>
            <button
              onClick={() => {
                setState("loading");
                setAttempt((a) => a + 1);
              }}
              className="press mt-4 h-11 px-4 rounded-lg bg-etra text-white text-sm font-bold hover:bg-etra-dark"
            >
              Tornar a provar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

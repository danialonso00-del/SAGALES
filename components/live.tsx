"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { animate, motion, useReducedMotion } from "framer-motion";

export const EASE_OUT = [0.23, 1, 0.32, 1] as const;

/** Advances every `ms`. Drives all simulated sensor readings so they move together. */
export function useTick(ms = 3000) {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => {
      // Pause while the tab is hidden, nobody is watching
      if (!document.hidden) setTick((t) => t + 1);
    }, ms);
    return () => clearInterval(id);
  }, [ms]);
  return tick;
}

/** Current time, only on the client (avoids a server/client mismatch). */
export function useNow(ms = 1000) {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const first = setTimeout(() => setNow(new Date()), 0);
    const id = setInterval(() => setNow(new Date()), ms);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [ms]);
  return now;
}

/** Number that glides to its new value, so a change in a reading is noticed. */
export function AnimatedNumber({
  value,
  decimals = 0,
  className = "",
}: {
  value: number;
  decimals?: number;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(value);
  const current = useRef(value);

  useEffect(() => {
    const update = (v: number) => {
      current.current = v;
      setShown(v);
    };
    if (reduce) {
      update(value);
      return;
    }
    const controls = animate(current.current, value, {
      duration: 0.6,
      ease: EASE_OUT,
      onUpdate: update,
    });
    return () => controls.stop();
  }, [value, reduce]);

  return (
    <span className={`tabular-nums ${className}`}>
      {shown.toLocaleString("ca-ES", {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      })}
    </span>
  );
}

/** Small trend line. The last point is marked so the eye lands on "now". */
export function Sparkline({
  values,
  width = 120,
  height = 32,
  color = "#0B4A8F",
  label,
}: {
  values: number[];
  width?: number;
  height?: number;
  color?: string;
  label: string;
}) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pad = 3;
  const pts = values.map((v, i) => [
    pad + (i / (values.length - 1)) * (width - pad * 2),
    pad + (1 - (v - min) / span) * (height - pad * 2),
  ]);
  const d = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  const [lx, ly] = pts[pts.length - 1];

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label}>
      <path d={`${d} L${lx} ${height} L${pad} ${height} Z`} fill={color} opacity={0.08} />
      <motion.path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.9, ease: EASE_OUT }}
      />
      <circle cx={lx} cy={ly} r={2.75} fill={color} />
    </svg>
  );
}

/** Marks data that is simulated for the demo, so nothing is presented as real. */
export function SimTag({ children = "Simulació" }: { children?: React.ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-md border border-dashed border-slate-300 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500">
      {children}
    </span>
  );
}

// ─── Navigation between sections ─────────────────────────────────────────────

export type Section =
  | "dashboard"
  | "map"
  | "smart"
  | "content"
  | "preview"
  | "maintenance"
  | "campaigns";

interface NavState {
  section: Section;
  stopId: string | null;
  navigate: (section: Section, stopId?: string | null) => void;
}

export const NavContext = createContext<NavState>({
  section: "dashboard",
  stopId: null,
  navigate: () => {},
});

export const useNav = () => useContext(NavContext);

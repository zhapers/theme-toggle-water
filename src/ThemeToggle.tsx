"use client";

import { useRef, useSyncExternalStore } from "react";
import { MoonIcon, SunIcon } from "@/components/icons";

const DUR = 2000;
const root = () => document.documentElement;

const subscribe = (cb: () => void) => {
  const mo = new MutationObserver(cb);
  mo.observe(root(), { attributes: true, attributeFilter: ["class"] });
  return () => mo.disconnect();
};

// Air merembes dari titik klik: pelan sampai ~27% layar, lalu mempercepat menutup semuanya.
function shape(cx: number, cy: number, p: number, R: number) {
  const H = 0.55, N = 240, R1 = R * 0.27, pts: string[] = [];
  const q = Math.min(1, p / H), s = p < H ? 0 : (p - H) / (1 - H);
  const base = p < H ? 4 + (R1 - 4) * (q * 0.7 + q * q * 0.3) : R1 + (R * 1.1 - R1) * (s * s * (0.4 + 0.6 * s) + 0.35 * s * (1 - s));
  const g = p < H ? 0.1 + 0.2 * q : 0.3 * Math.pow(1 - s, 1.2);
  const fing = p < H ? 0.18 * q * q : 0.18 * Math.pow(1 - s, 2);
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    const terrain = Math.sin(a * 2 + 1.3) * 0.5 + Math.sin(a * 3 + 4) * 0.35 + Math.sin(a * 5 + 2) * 0.15;
    const flow = Math.sin(a * 4 + p * 6) * 0.04 + Math.sin(a * 8 - p * 10 + 1) * 0.045 + Math.sin(a * 13 + p * 8 + 2) * 0.02;
    const riv = Math.pow(Math.max(0, Math.sin(a * 3 + 2.1)), 2) * fing;
    const r = base * (1 + g * terrain + flow * (1 - s) + riv);
    pts.push(`${(cx + Math.cos(a) * r).toFixed(1)}px ${(cy + Math.sin(a) * r).toFixed(1)}px`);
  }
  return `polygon(${pts.join(",")})`;
}

let busy = false;

function toggle(btn: HTMLElement) {
  if (busy) return;
  const el = root();
  const d = !el.classList.contains("dark");
  const apply = () => {
    el.classList.toggle("dark", d);
    try { localStorage.theme = d ? "dark" : "light"; } catch {}
  };
  if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return apply();
  busy = true;
  const b = btn.getBoundingClientRect(), cx = b.left + b.width / 2, cy = b.top + b.height / 2;
  const R = Math.hypot(Math.max(cx, innerWidth - cx), Math.max(cy, innerHeight - cy)) * 1.15;
  el.classList.add("theme-vt");
  const vt = document.startViewTransition(apply);
  vt.ready.then(() => {
    const t0 = performance.now();
    (function f(now: number) {
      const p = Math.min(1, (now - t0) / DUR);
      el.style.setProperty("--clip", shape(cx, cy, p, R));
      if (p < 1) requestAnimationFrame(f);
    })(t0);
  });
  vt.finished.finally(() => {
    el.style.removeProperty("--clip");
    el.classList.remove("theme-vt");
    busy = false;
  });
}

export default function ThemeToggle({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLButtonElement>(null);
  const dark = useSyncExternalStore(subscribe, () => root().classList.contains("dark"), () => false);
  return (
    <button
      ref={ref}
      type="button"
      aria-pressed={dark}
      aria-label={dark ? "Aktifkan mode terang" : "Aktifkan mode gelap"}
      onClick={() => ref.current && toggle(ref.current)}
      className={`grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary text-white transition-transform hover:-translate-y-px active:scale-95 ${className}`}
    >
      <SunIcon size={18} className="dark:hidden" />
      <MoonIcon size={18} className="hidden dark:block" />
    </button>
  );
}

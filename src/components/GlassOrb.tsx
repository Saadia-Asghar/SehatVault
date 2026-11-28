"use client";
import { useEffect, useRef } from "react";

/**
 * Iridescent glass orb (after the Atomic Motion reference): a dark mesh core inside a wobbling,
 * colour-shifting rim, drawn in the kit palette plus the sea-glass data teal. Decorative only.
 * Pauses when off screen; draws a single still frame when the visitor prefers reduced motion.
 */
const RIM = ["#b1d6cf", "#d0c7b3", "#4a8a84", "#f1f1ec", "#939474", "#b1d6cf"];
const MESH_POINTS = 900;

export default function GlassOrb({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mesh = Array.from({ length: MESH_POINTS }, (_, i) => ({
      a: (i * 137.508 * Math.PI) / 180,
      r: Math.sqrt((i + 0.5) / MESH_POINTS),
    }));
    let frame = 0;
    let visible = true;
    const dpr = () => Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      const { width } = canvas.getBoundingClientRect();
      canvas.width = canvas.height = Math.round(width * dpr());
      ctx.setTransform(dpr(), 0, 0, dpr(), 0, 0);
    };

    const draw = (t: number) => {
      const size = canvas.width / dpr();
      const c = size / 2;
      const R = size * 0.36;
      ctx.clearRect(0, 0, size, size);

      const halo = ctx.createRadialGradient(c, c, R * 0.8, c, c, R * 1.5);
      halo.addColorStop(0, "rgba(177,214,207,0.35)");
      halo.addColorStop(1, "rgba(241,241,236,0)");
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, size, size);

      const path = new Path2D();
      const steps = 96;
      for (let i = 0; i <= steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        const wobble = 1 + 0.009 * Math.sin(a * 3 + t * 0.0009) + 0.006 * Math.sin(a * 7 - t * 0.0013);
        const x = c + Math.cos(a) * R * wobble;
        const y = c + Math.sin(a) * R * wobble;
        if (i === 0) path.moveTo(x, y);
        else path.lineTo(x, y);
      }

      const core = ctx.createRadialGradient(c - R * 0.15, c - R * 0.2, R * 0.05, c, c, R);
      core.addColorStop(0, "#0b0b0c");
      core.addColorStop(0.5, "#1d2423");
      core.addColorStop(0.82, "#2f4a48");
      core.addColorStop(1, "#4a8a84");
      ctx.fillStyle = core;
      ctx.fill(path);

      ctx.save();
      ctx.clip(path);
      ctx.fillStyle = "rgba(225,237,233,0.75)";
      const spin = t * 0.00008;
      for (const p of mesh) {
        const rr = p.r * R * 0.95;
        ctx.globalAlpha = 0.08 + 0.55 * p.r * p.r;
        ctx.fillRect(c + Math.cos(p.a + spin) * rr, c + Math.sin(p.a + spin) * rr * 0.92, 1.1, 1.1);
      }
      ctx.globalAlpha = 1;
      ctx.restore();

      const rim = ctx.createConicGradient(t * 0.0003, c, c);
      RIM.forEach((col, i) => rim.addColorStop(i / (RIM.length - 1), col));
      ctx.lineWidth = R * 0.045;
      ctx.strokeStyle = rim;
      ctx.globalAlpha = 0.9;
      ctx.stroke(path);
      ctx.lineWidth = 1;
      ctx.strokeStyle = "rgba(250,250,247,0.8)";
      ctx.stroke(path);
      ctx.globalAlpha = 1;

      const shine = ctx.createRadialGradient(c - R * 0.45, c - R * 0.5, 0, c - R * 0.45, c - R * 0.5, R * 0.5);
      shine.addColorStop(0, "rgba(250,250,247,0.14)");
      shine.addColorStop(1, "rgba(250,250,247,0)");
      ctx.fillStyle = shine;
      ctx.fill(path);
    };

    const loop = (t: number) => {
      if (visible) draw(t);
      frame = requestAnimationFrame(loop);
    };

    resize();
    window.addEventListener("resize", resize);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
    });
    io.observe(canvas);
    if (still) draw(0);
    else frame = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
      window.removeEventListener("resize", resize);
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" className={`aspect-square w-full ${className}`} />;
}

"use client";

import { useEffect, useRef } from "react";
import { useTheme } from "@/components/shell/ThemeProvider";

interface Particle {
  x: number; y: number; vx: number; vy: number; r: number; alpha: number;
}
interface Ring {
  x: number; y: number; radius: number; maxRadius: number; alpha: number; speed: number;
}

/**
 * Full-viewport animated background canvas.
 * Renders as position:fixed covering the entire screen.
 * Both brand content and form card sit on top of this.
 */
export default function AuthBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { theme } = useTheme();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;
    let W = 0, H = 0;
    const particles: Particle[] = [];
    const rings: Ring[] = [];
    const PARTICLE_COUNT = 100;

    const resize = () => {
      W = canvas.width = window.innerWidth;
      H = canvas.height = window.innerHeight;
    };

    const spawnParticles = () => {
      particles.length = 0;
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        particles.push({
          x: Math.random() * W,
          y: Math.random() * H,
          vx: (Math.random() - 0.5) * 0.5,
          vy: (Math.random() - 0.5) * 0.5,
          r: Math.random() * 2 + 0.5,
          alpha: Math.random() * 0.45 + 0.15,
        });
      }
    };

    const spawnRing = () => {
      rings.push({
        x: Math.random() * W,
        y: Math.random() * H,
        radius: 0,
        maxRadius: 80 + Math.random() * 120,
        alpha: 0.35,
        speed: 0.5 + Math.random() * 0.5,
      });
    };

    let ringTimer = 0;

    const isLight = theme === "light";
    const lime = isLight ? "80,120,0" : "204,255,0";

    const draw = (t: number) => {
      ctx.clearRect(0, 0, W, H);

      // Background gradient — full viewport
      const bg = ctx.createLinearGradient(0, 0, W, H);
      if (isLight) {
        bg.addColorStop(0, "#f2f4ef");
        bg.addColorStop(0.45, "#eef1e8");
        bg.addColorStop(1, "#f6f7f3");
      } else {
        bg.addColorStop(0, "#080A0B");
        bg.addColorStop(0.35, "#0F1316");
        bg.addColorStop(0.65, "#0C1013");
        bg.addColorStop(1, "#080A0B");
      }
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Large radial glow — positioned left-centre
      const glow1 = ctx.createRadialGradient(W * 0.35, H * 0.5, 0, W * 0.35, H * 0.5, W * 0.45);
      glow1.addColorStop(0, `rgba(${lime},${isLight ? 0.16 : 0.12})`);
      glow1.addColorStop(1, "transparent");
      ctx.fillStyle = glow1;
      ctx.fillRect(0, 0, W, H);

      // Secondary glow — positioned right-centre (softer)
      const glow2 = ctx.createRadialGradient(W * 0.72, H * 0.45, 0, W * 0.72, H * 0.45, W * 0.35);
      glow2.addColorStop(0, `rgba(${lime},${isLight ? 0.08 : 0.05})`);
      glow2.addColorStop(1, "transparent");
      ctx.fillStyle = glow2;
      ctx.fillRect(0, 0, W, H);

      // Perspective grid — spans full width
      const HORIZON_Y = H * 0.38;
      const VP_X = W * 0.42;
      ctx.strokeStyle = `rgba(${lime},0.10)`;
      ctx.lineWidth = 0.7;

      const vLines = 24;
      for (let i = 0; i <= vLines; i++) {
        const bx = (W / vLines) * i;
        ctx.beginPath();
        ctx.moveTo(bx, H);
        ctx.lineTo(VP_X + (bx - VP_X) * 0.008, HORIZON_Y);
        ctx.stroke();
      }

      const hLines = 16;
      const scrollOffset = (t * 0.018) % (H / hLines);
      for (let j = 0; j <= hLines; j++) {
        const progress = j / hLines;
        const y = HORIZON_Y + (H - HORIZON_Y) * progress + scrollOffset * progress * 2;
        if (y > H) continue;
        const spread = (y - HORIZON_Y) / (H - HORIZON_Y);
        const x0 = VP_X - spread * W * 0.65;
        const x1 = VP_X + spread * W * 0.75;
        ctx.globalAlpha = 0.07 * progress;
        ctx.beginPath();
        ctx.moveTo(x0, y);
        ctx.lineTo(x1, y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // Rings
      ringTimer += 1;
      if (ringTimer > 100) { spawnRing(); ringTimer = 0; }
      for (let i = rings.length - 1; i >= 0; i--) {
        const ring = rings[i];
        ring.radius += ring.speed;
        ring.alpha = 0.3 * (1 - ring.radius / ring.maxRadius);
        ctx.strokeStyle = `rgba(${lime},${ring.alpha})`;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
        ctx.stroke();
        if (ring.radius >= ring.maxRadius) rings.splice(i, 1);
      }

      // Particles + connections — full viewport
      const CONNECTION_DIST = 130;
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0) p.x = W;
        if (p.x > W) p.x = 0;
        if (p.y < 0) p.y = H;
        if (p.y > H) p.y = 0;

        ctx.fillStyle = `rgba(${lime},${p.alpha})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();

        for (let j = i + 1; j < particles.length; j++) {
          const q = particles[j];
          const dx = p.x - q.x;
          const dy = p.y - q.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < CONNECTION_DIST) {
            ctx.strokeStyle = `rgba(${lime},${(1 - dist / CONNECTION_DIST) * 0.14})`;
            ctx.lineWidth = 0.5;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.stroke();
          }
        }
      }

      // Breathing court arcs — positioned left-of-centre
      const cx = W * 0.38;
      const cy = H * 0.48;
      const phase = t * 0.0008;
      const outerR = Math.min(W, H) * 0.22 + Math.sin(phase) * 6;

      ctx.strokeStyle = `rgba(${lime},0.16)`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = `rgba(${lime},0.10)`;
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.arc(cx, cy, outerR * 0.55, 0, Math.PI * 2);
      ctx.stroke();

      // Centre dot glow
      const dotGlow = ctx.createRadialGradient(cx, cy, 0, cx, cy, 16);
      dotGlow.addColorStop(0, `rgba(${lime},0.5)`);
      dotGlow.addColorStop(1, "transparent");
      ctx.fillStyle = dotGlow;
      ctx.beginPath();
      ctx.arc(cx, cy, 16, 0, Math.PI * 2);
      ctx.fill();

      animId = requestAnimationFrame(draw);
    };

    resize();
    spawnParticles();
    spawnRing(); spawnRing();
    animId = requestAnimationFrame(draw);

    window.addEventListener("resize", () => { resize(); spawnParticles(); });
    return () => { cancelAnimationFrame(animId); };
  }, [theme]);

  return (
    <div
      className="fixed inset-0 pointer-events-none overflow-hidden select-none"
      style={{ zIndex: 0 }}
      aria-hidden="true"
    >
      <canvas
        ref={canvasRef}
        className="h-full w-full pointer-events-none"
      />
    </div>
  );
}

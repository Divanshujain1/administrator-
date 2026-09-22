"use client";

import { useEffect, useRef } from "react";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
}

interface Ring {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  speed: number;
}

export default function AuthBrandPanel() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;
    let W = 0, H = 0;

    // Particles
    const particles: Particle[] = [];
    const PARTICLE_COUNT = 80;

    // Rings (pulse effects)
    const rings: Ring[] = [];

    const resize = () => {
      W = canvas.width = canvas.offsetWidth;
      H = canvas.height = canvas.offsetHeight;
    };

    const spawnParticles = () => {
      particles.length = 0;
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        particles.push({
          x: Math.random() * W,
          y: Math.random() * H,
          vx: (Math.random() - 0.5) * 0.6,
          vy: (Math.random() - 0.5) * 0.6,
          r: Math.random() * 2 + 0.5,
          alpha: Math.random() * 0.5 + 0.2,
        });
      }
    };

    const spawnRing = () => {
      rings.push({
        x: Math.random() * W,
        y: Math.random() * H,
        radius: 0,
        maxRadius: 80 + Math.random() * 100,
        alpha: 0.4,
        speed: 0.6 + Math.random() * 0.6,
      });
    };

    // Spawn rings periodically
    let ringTimer = 0;

    const draw = (t: number) => {
      ctx.clearRect(0, 0, W, H);

      // ── Background gradient ──
      const bg = ctx.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, "#0a0a0a");
      bg.addColorStop(0.5, "#110800");
      bg.addColorStop(1, "#0f0500");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // ── Radial glow centre ──
      const glow = ctx.createRadialGradient(W * 0.5, H * 0.55, 0, W * 0.5, H * 0.55, W * 0.65);
      glow.addColorStop(0, "rgba(201,255,90,0.14)");
      glow.addColorStop(1, "transparent");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, H);

      // ── Animated perspective grid ──
      const HORIZON_Y = H * 0.42;
      const VP_X = W * 0.5;
      const gridAlpha = 0.10;

      ctx.save();
      ctx.strokeStyle = `rgba(201,255,90,${gridAlpha})`;
      ctx.lineWidth = 0.8;

      // Vertical (perspective) lines
      const vLines = 18;
      for (let i = 0; i <= vLines; i++) {
        const bx = (W / vLines) * i;
        ctx.beginPath();
        ctx.moveTo(bx, H);
        ctx.lineTo(VP_X + (bx - VP_X) * 0.01, HORIZON_Y);
        ctx.stroke();
      }

      // Horizontal lines with scroll offset
      const hLines = 14;
      const scrollOffset = ((t * 0.02) % (H / hLines));
      for (let j = 0; j <= hLines; j++) {
        const progress = j / hLines;
        const y = HORIZON_Y + (H - HORIZON_Y) * progress + scrollOffset * progress * 2;
        if (y > H) continue;
        const spread = (y - HORIZON_Y) / (H - HORIZON_Y);
        const x0 = VP_X - spread * W * 0.6;
        const x1 = VP_X + spread * W * 0.6;
        ctx.globalAlpha = gridAlpha * progress;
        ctx.beginPath();
        ctx.moveTo(x0, y);
        ctx.lineTo(x1, y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.restore();

      // ── Rings ──
      ringTimer += 1;
      if (ringTimer > 90) {
        spawnRing();
        ringTimer = 0;
      }
      for (let i = rings.length - 1; i >= 0; i--) {
        const ring = rings[i];
        ring.radius += ring.speed;
        ring.alpha = 0.4 * (1 - ring.radius / ring.maxRadius);
        ctx.strokeStyle = `rgba(201,255,90,${ring.alpha})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
        ctx.stroke();
        if (ring.radius >= ring.maxRadius) rings.splice(i, 1);
      }

      // ── Particles + connections ──
      const CONNECTION_DIST = 120;
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0) p.x = W;
        if (p.x > W) p.x = 0;
        if (p.y < 0) p.y = H;
        if (p.y > H) p.y = 0;

        // Draw dot
        ctx.fillStyle = `rgba(201,255,90,${p.alpha})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();

        // Connect nearby particles
        for (let j = i + 1; j < particles.length; j++) {
          const q = particles[j];
          const dx = p.x - q.x;
          const dy = p.y - q.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < CONNECTION_DIST) {
            const lineAlpha = (1 - dist / CONNECTION_DIST) * 0.18;
            ctx.strokeStyle = `rgba(201,255,90,${lineAlpha})`;
            ctx.lineWidth = 0.6;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.stroke();
          }
        }
      }

      // ── Floating court arc overlay ──
      const cx = W * 0.5;
      const cy = H * 0.48;
      const phase = t * 0.0008;

      // Outer breathe ring
      const outerR = Math.min(W, H) * 0.32 + Math.sin(phase) * 8;
      const grad = ctx.createRadialGradient(cx, cy, outerR * 0.6, cx, cy, outerR);
      grad.addColorStop(0, "rgba(201,255,90,0.06)");
      grad.addColorStop(1, "rgba(201,255,90,0)");
      ctx.strokeStyle = "rgba(201,255,90,0.15)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
      ctx.stroke();

      // Inner ring
      ctx.strokeStyle = "rgba(201,255,90,0.10)";
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.arc(cx, cy, outerR * 0.55, 0, Math.PI * 2);
      ctx.stroke();

      // Centre dot glow
      const dotGlow = ctx.createRadialGradient(cx, cy, 0, cx, cy, 20);
      dotGlow.addColorStop(0, "rgba(201,255,90,0.6)");
      dotGlow.addColorStop(1, "transparent");
      ctx.fillStyle = dotGlow;
      ctx.beginPath();
      ctx.arc(cx, cy, 20, 0, Math.PI * 2);
      ctx.fill();

      animId = requestAnimationFrame(draw);
    };

    resize();
    spawnParticles();
    // Pre-spawn a couple rings
    spawnRing(); spawnRing();
    animId = requestAnimationFrame(draw);

    const ro = new ResizeObserver(() => {
      resize();
      spawnParticles();
    });
    ro.observe(canvas);

    return () => {
      cancelAnimationFrame(animId);
      ro.disconnect();
    };
  }, []);

  return (
    <div className="relative flex h-full flex-col overflow-hidden">
      {/* Full-cover animated canvas */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 h-full w-full"
        aria-hidden="true"
      />

      {/* Overlay gradient — darkens edges */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "linear-gradient(to bottom, rgba(10,10,10,0.5) 0%, transparent 25%, transparent 65%, rgba(10,10,10,0.7) 100%)",
        }}
        aria-hidden="true"
      />

      {/* Content */}
      <div className="relative z-10 flex h-full flex-col justify-between p-10 lg:p-14">
        {/* Top — logo */}
        <div>
          <div className="flex items-center gap-3">
            {/* Icon mark */}
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange shadow-[0_0_20px_rgba(201,255,90,0.5)]">
              <svg className="h-5 w-5 text-ink" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3v11.25A2.25 2.25 0 0 0 6 16.5h2.25M3.75 3h-1.5m1.5 0h16.5m0 0h1.5m-1.5 0v11.25A2.25 2.25 0 0 1 18 16.5h-2.25m-7.5 0h7.5m-7.5 0-1 3m8.5-3 1 3m0 0 .5 1.5m-.5-1.5h-9.5m0 0-.5 1.5M9 11.25v1.5M12 9v3.75m3-6v6" />
              </svg>
            </div>
            <div>
              <p
                className="text-xl font-extrabold leading-none tracking-tight text-cream"
                style={{ fontFamily: "var(--font-syne)" }}
              >
                Venue<span className="text-orange">OS</span>
              </p>
              <p className="mt-0.5 text-[10px] font-bold uppercase tracking-widest text-orange/60">
                PACEE · pacee.in
              </p>
            </div>
          </div>
        </div>

        {/* Middle — hero text */}
        <div className="flex flex-col gap-5">
          <div
            className="inline-flex w-fit items-center gap-2 rounded-full border border-orange/30 bg-orange/10 px-4 py-1.5 backdrop-blur-sm"
          >
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-orange" />
            <span className="text-xs font-semibold uppercase tracking-widest text-orange">
              Sports Venue Platform
            </span>
          </div>

          <h2
            className="text-5xl font-extrabold leading-[1.05] tracking-tight text-cream xl:text-6xl"
            style={{ fontFamily: "var(--font-syne)" }}
          >
            Never Play<br />
            <span
              className="bg-clip-text text-transparent"
              style={{
                backgroundImage: "linear-gradient(135deg, #c9ff5a 0%, #9ae63a 100%)",
              }}
            >
              Alone Again.
            </span>
          </h2>

          <p className="max-w-sm text-sm leading-relaxed text-cream-dim">
            The complete operating system for sports venues — bookings, facilities,
            calendars, members, events and payments in one dashboard.
          </p>
        </div>

        {/* Bottom — stats + trust */}
        <div>
          <div className="mb-6 h-px bg-gradient-to-r from-orange/40 via-orange/10 to-transparent" />
          <div className="grid grid-cols-3 gap-4">
            {[
              { value: "500+", label: "Venues" },
              { value: "2M+", label: "Bookings" },
              { value: "99.9%", label: "Uptime" },
            ].map((s) => (
              <div key={s.label} className="flex flex-col gap-0.5">
                <p
                  className="text-2xl font-extrabold text-orange"
                  style={{ fontFamily: "var(--font-syne)" }}
                >
                  {s.value}
                </p>
                <p className="text-xs font-semibold uppercase tracking-widest text-cream-dim/60">
                  {s.label}
                </p>
              </div>
            ))}
          </div>
          <p className="mt-6 text-xs text-cream-dim/40">
            © 2025 Pacee Arena Private Limited · pacee.in
          </p>
        </div>
      </div>
    </div>
  );
}

import React, { useEffect, useRef, useState } from 'react';
import {
  LogoBersinarSvg,
  LogoKemenagBerdampakSvg,
  LogoKemenagSvg,
  LogoStKemenagSvg,
  SafeLogoImage,
} from './OfficialLogos';

export type SplashScreenProps = {
  durationMs?: number;
  appContainerRef?: React.RefObject<HTMLDivElement | null>;
  onFinish: () => void;
};

const FLOATING_PARTICLES = [
  { left: '8%', top: '18%', size: 5, dur: '3.6s', delay: '0s' },
  { left: '16%', top: '74%', size: 4, dur: '4.1s', delay: '0.4s' },
  { left: '24%', top: '34%', size: 6, dur: '3.9s', delay: '0.9s' },
  { left: '34%', top: '83%', size: 4, dur: '4.3s', delay: '0.2s' },
  { left: '46%', top: '14%', size: 5, dur: '3.7s', delay: '0.7s' },
  { left: '62%', top: '78%', size: 6, dur: '4.0s', delay: '0.3s' },
  { left: '74%', top: '26%', size: 4, dur: '4.4s', delay: '1.0s' },
  { left: '83%', top: '65%', size: 5, dur: '3.8s', delay: '0.1s' },
  { left: '91%', top: '42%', size: 4, dur: '4.2s', delay: '0.6s' },
  { left: '13%', top: '48%', size: 3, dur: '4.1s', delay: '1.1s' },
  { left: '68%', top: '15%', size: 4, dur: '3.5s', delay: '0.5s' },
  { left: '88%', top: '82%', size: 5, dur: '4.3s', delay: '0.8s' },
];

function IslamicStarCorner({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 120"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <g fill="none" stroke="#FBBF24" strokeWidth="1.2" strokeOpacity="0.28">
        <rect x="24" y="24" width="72" height="72" />
        <rect
          x="24"
          y="24"
          width="72"
          height="72"
          transform="rotate(45 60 60)"
        />
        <circle cx="60" cy="60" r="24" />
        <circle cx="60" cy="60" r="52" strokeDasharray="3 4" />
      </g>
    </svg>
  );
}

/** Crisp inline SVG envelope emblem in Kemenag gold & emerald */
function EnvelopeEmblemSvg({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 56 42"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="splashEnvBody" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFBEB" />
          <stop offset="55%" stopColor="#FEF3C7" />
          <stop offset="100%" stopColor="#FDE68A" />
        </linearGradient>
        <linearGradient id="splashEnvFlap" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#047857" />
        </linearGradient>
        <linearGradient id="splashEnvBorder" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#D4AF37" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
      </defs>
      {/* Envelope Base */}
      <rect
        x="2"
        y="4"
        width="52"
        height="34"
        rx="6"
        fill="url(#splashEnvBody)"
        stroke="url(#splashEnvBorder)"
        strokeWidth="2.4"
      />
      {/* Inner Fold Lines */}
      <path
        d="M5 35L22.5 21M51 35L33.5 21"
        stroke="#D4AF37"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeOpacity="0.6"
      />
      {/* Top Flap */}
      <path
        d="M4.5 7.5L28 24.5L51.5 7.5"
        fill="url(#splashEnvFlap)"
        stroke="#D4AF37"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {/* Small Gold Wax Seal Accent */}
      <circle cx="28" cy="23.5" r="4.2" fill="#FBBF24" stroke="#92400E" strokeWidth="1.2" />
    </svg>
  );
}

/** Smooth cubic easing helpers */
function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutQuint(t: number): number {
  return 1 - Math.pow(1 - t, 5);
}

function easeInCubic(t: number): number {
  return t * t * t;
}

function cubicBezierPoint(
  t: number,
  p0: number,
  p1: number,
  p2: number,
  p3: number
): number {
  const u = 1 - t;
  return (
    u * u * u * p0 +
    3 * u * u * t * p1 +
    3 * u * t * t * p2 +
    t * t * t * p3
  );
}

function findSplashTargetElement(): HTMLElement | null {
  const desktopEl = document.querySelector<HTMLElement>(
    '[data-splash-target="editor-surat"]'
  );
  if (desktopEl) {
    const rect = desktopEl.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) return desktopEl;
  }
  const mobileEl = document.querySelector<HTMLElement>(
    '[data-splash-target="editor-surat-mobile"]'
  );
  if (mobileEl) {
    const rect = mobileEl.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) return mobileEl;
  }
  return null;
}

export function SplashScreen({
  durationMs = 5000,
  appContainerRef,
  onFinish,
}: SplashScreenProps) {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const logoWrapRef = useRef<HTMLDivElement | null>(null);
  const envAnchorRef = useRef<HTMLSpanElement | null>(null);
  const flyingEnvRef = useRef<HTMLDivElement | null>(null);
  const fxLayerRef = useRef<HTMLDivElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const progressTextRef = useRef<HTMLSpanElement | null>(null);
  const statusTextRef = useRef<HTMLSpanElement | null>(null);

  const [reducedFadeOut, setReducedFadeOut] = useState(false);
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const htmlEl = document.documentElement;
    htmlEl.classList.add('is-splash-active');

    const cleanupAppShell = () => {
      const shell = appContainerRef?.current;
      if (shell) {
        shell.style.transform = '';
        shell.style.willChange = '';
      }
      htmlEl.classList.remove('is-splash-active');
    };

    // Accessible reduced-motion fallback: calm fade-out only
    if (prefersReduced) {
      const fadeTimer = window.setTimeout(() => {
        setReducedFadeOut(true);
      }, 950);
      const doneTimer = window.setTimeout(() => {
        cleanupAppShell();
        onFinishRef.current();
      }, 1350);
      return () => {
        window.clearTimeout(fadeTimer);
        window.clearTimeout(doneTimer);
        cleanupAppShell();
      };
    }

    const scale = durationMs / 3000;
    const T_INTRO_END = 1150 * scale;
    const T_FLY_OUT_END = 1850 * scale;
    const T_SLIDE_START = 1550 * scale;
    const T_SLIDE_END = 2350 * scale;
    const T_WRAP_START = 2150 * scale;
    const T_WRAP_END = 2800 * scale;
    const T_DONE = durationMs;

    // Initialize main app right offscreen to the right for seamless simultaneous slide
    const shell = appContainerRef?.current;
    if (shell) {
      shell.style.willChange = 'transform';
      shell.style.transform = 'translate3d(100%, 0, 0)';
    }

    const spawnTrailDot = (x: number, y: number, gold = true) => {
      const layer = fxLayerRef.current;
      if (!layer) return;
      const dot = document.createElement('span');
      dot.className = 'splash-trail-dot';
      const size = 4 + Math.random() * 5;
      dot.style.width = `${size}px`;
      dot.style.height = `${size}px`;
      dot.style.left = `${x + (Math.random() - 0.5) * 10}px`;
      dot.style.top = `${y + (Math.random() - 0.5) * 10}px`;
      dot.style.background = gold
        ? 'radial-gradient(circle, #fef3c7 0%, #fbbf24 55%, rgba(245, 158, 11, 0) 100%)'
        : 'radial-gradient(circle, #d1fae5 0%, #10b981 55%, rgba(5, 150, 105, 0) 100%)';
      dot.style.boxShadow = gold
        ? '0 0 10px rgba(251, 191, 36, 0.85)'
        : '0 0 10px rgba(16, 185, 129, 0.85)';
      layer.appendChild(dot);
      window.setTimeout(() => dot.remove(), 520);
    };

    const triggerLandingFx = (x: number, y: number, targetEl: HTMLElement | null) => {
      const layer = fxLayerRef.current;
      if (layer) {
        // Primary emerald-gold ripple glow
        const ring1 = document.createElement('span');
        ring1.className = 'splash-land-ripple';
        ring1.style.left = `${x}px`;
        ring1.style.top = `${y}px`;
        ring1.style.border = '2.5px solid rgba(16, 185, 129, 0.9)';
        ring1.style.boxShadow = '0 0 18px rgba(16, 185, 129, 0.65), inset 0 0 12px rgba(251, 191, 36, 0.45)';
        ring1.style.animationDuration = '210ms';
        layer.appendChild(ring1);
        window.setTimeout(() => ring1.remove(), 240);

        const ring2 = document.createElement('span');
        ring2.className = 'splash-land-ripple';
        ring2.style.left = `${x}px`;
        ring2.style.top = `${y}px`;
        ring2.style.border = '2px solid rgba(251, 191, 36, 0.85)';
        ring2.style.animationDelay = '30ms';
        ring2.style.animationDuration = '210ms';
        ring2.style.boxShadow = '0 0 16px rgba(251, 191, 36, 0.55)';
        layer.appendChild(ring2);
        window.setTimeout(() => ring2.remove(), 260);

        for (let i = 0; i < 6; i += 1) {
          const angle = (i / 6) * Math.PI * 2;
          spawnTrailDot(
            x + Math.cos(angle) * 14,
            y + Math.sin(angle) * 14,
            i % 2 === 0
          );
        }
      }

      if (targetEl) {
        targetEl.classList.remove('splash-target-bounce');
        // Force reflow so rapid replay bounces cleanly
        void targetEl.offsetWidth;
        targetEl.classList.add('splash-target-bounce');
        window.setTimeout(() => {
          targetEl.classList.remove('splash-target-bounce');
        }, 420);
      }
    };

    const startTime = performance.now();
    let frameId = 0;
    let finished = false;
    let landingTriggered = false;
    let lastTrailAt = 0;
    let shellCleared = false;

    let launchOrigin: { x: number; y: number } | null = null;
    let currentAppSlidePercent = 100;
    let targetSnapshot: { x: number; y: number; el: HTMLElement | null } | null = null;

    const measureTargetFinalCenter = () => {
      const el = findSplashTargetElement();
      if (!el) {
        return {
          x: window.innerWidth < 768 ? 52 : 38,
          y: window.innerHeight < 768 ? 40 : 122,
          el: null,
        };
      }
      const rect = el.getBoundingClientRect();
      // Compensate while app container is still translating in from the right
      const shellWidth = shell ? shell.offsetWidth : window.innerWidth;
      const offsetX = (currentAppSlidePercent / 100) * shellWidth;
      return {
        x: rect.left - offsetX + rect.width / 2,
        y: rect.top + rect.height / 2,
        el,
      };
    };

    const tick = (now: number) => {
      const elapsed = Math.min(T_DONE, Math.max(0, now - startTime));
      const vw = window.innerWidth;
      const vh = window.innerHeight;

      // Update lightweight DOM progress bar (zero React re-renders)
      const pct = Math.min(100, (elapsed / T_DONE) * 100);
      if (progressBarRef.current) {
        progressBarRef.current.style.width = `${pct}%`;
      }
      if (progressTextRef.current) {
        progressTextRef.current.textContent = `${Math.round(pct)}%`;
      }
      if (statusTextRef.current) {
        if (elapsed < T_INTRO_END) {
          statusTextRef.current.textContent = 'Menyiapkan STKEMENAG Kab. Jember...';
        } else if (elapsed < T_SLIDE_START) {
          statusTextRef.current.textContent = 'Mengirim surat ke meja kerja...';
        } else if (elapsed < T_SLIDE_END) {
          statusTextRef.current.textContent = 'Membuka ruang kerja utama...';
        } else {
          statusTextRef.current.textContent = 'Siap digunakan';
        }
      }

      const panelEl = panelRef.current;
      const logoEl = logoWrapRef.current;
      const anchorEl = envAnchorRef.current;
      const flyEnvEl = flyingEnvRef.current;

      // -------------------------------------------------------------
      // 1. SEAMLESS PAGE SLIDE (1.55s - 2.35s)
      // -------------------------------------------------------------
      if (elapsed < T_SLIDE_START) {
        currentAppSlidePercent = 100;
        if (panelEl) panelEl.style.transform = 'translate3d(0%, 0, 0)';
        if (shell) shell.style.transform = 'translate3d(100%, 0, 0)';
      } else if (elapsed <= T_SLIDE_END) {
        const p = (elapsed - T_SLIDE_START) / (T_SLIDE_END - T_SLIDE_START);
        const eased = easeInOutCubic(p);
        currentAppSlidePercent = (1 - eased) * 100;
        if (panelEl) {
          panelEl.style.transform = `translate3d(${-eased * 100}%, 0, 0)`;
        }
        if (shell) {
          shell.style.transform = `translate3d(${currentAppSlidePercent}%, 0, 0)`;
        }
      } else if (!shellCleared) {
        shellCleared = true;
        currentAppSlidePercent = 0;
        if (panelEl) {
          panelEl.style.transform = 'translate3d(-100%, 0, 0)';
          panelEl.style.opacity = '0';
          panelEl.style.visibility = 'hidden';
        }
        if (shell) {
          shell.style.transform = '';
          shell.style.willChange = '';
        }
        // Re-measure true final settled target center with zero transform offset
        targetSnapshot = measureTargetFinalCenter();
      }

      // -------------------------------------------------------------
      // 2. INTRO LOGO BOB (0.00s - 1.15s)
      // -------------------------------------------------------------
      if (logoEl && elapsed <= T_FLY_OUT_END) {
        if (elapsed < 420 * scale) {
          const p = elapsed / (420 * scale);
          const s = 0.65 + easeOutQuint(p) * 0.35;
          logoEl.style.transform = `translate3d(0, ${(1 - easeOutQuint(p)) * 18}px, 0) scale(${s})`;
        } else {
          const bob = Math.sin((elapsed / 260) * Math.PI) * 3.5;
          logoEl.style.transform = `translate3d(0, ${bob}px, 0) scale(1)`;
        }
      }

      // -------------------------------------------------------------
      // 3. ENVELOPE CHOREOGRAPHY ON UNCLIPPED GLOBAL LAYER
      // -------------------------------------------------------------
      if (flyEnvEl) {
        if (elapsed < T_INTRO_END) {
          // 0.00s - 1.15s: Cheerful wiggle attached to top-right corner of ST logo
          if (anchorEl) {
            const rect = anchorEl.getBoundingClientRect();
            const cx = rect.left + rect.width / 2;
            const cy = rect.top + rect.height / 2;
            const wiggleRot = Math.sin(elapsed * 0.014) * 11;
            const wiggleBob = Math.cos(elapsed * 0.018) * 3.5;
            const introPop =
              elapsed < 380 * scale
                ? 0.25 + easeOutQuint(elapsed / (380 * scale)) * 0.75
                : 1 + Math.sin(elapsed * 0.01) * 0.04;
            flyEnvEl.style.opacity = '1';
            flyEnvEl.style.transform = `translate3d(${cx}px, ${cy + wiggleBob}px, 0) translate3d(-50%, -50%, 0) rotate(${wiggleRot}deg) scale(${introPop})`;
          }
        } else if (elapsed <= T_FLY_OUT_END) {
          // 1.15s - 1.85s: Detach & shoot curved out past right edge
          if (!launchOrigin && anchorEl) {
            const rect = anchorEl.getBoundingClientRect();
            launchOrigin = {
              x: rect.left + rect.width / 2,
              y: rect.top + rect.height / 2,
            };
          }
          const ox = launchOrigin?.x ?? vw * 0.54;
          const oy = launchOrigin?.y ?? vh * 0.42;
          const p = (elapsed - T_INTRO_END) / (T_FLY_OUT_END - T_INTRO_END);
          const ep = easeInCubic(p);

          const x = cubicBezierPoint(ep, ox, ox + vw * 0.14, vw * 0.85, vw + 120);
          const y = cubicBezierPoint(ep, oy, oy - vh * 0.16, oy - vh * 0.04, oy + vh * 0.06);
          const rot = -8 + ep * 32;
          const s = 1 + Math.sin(p * Math.PI) * 0.22;

          flyEnvEl.style.opacity = '1';
          flyEnvEl.style.transform = `translate3d(${x}px, ${y}px, 0) translate3d(-50%, -50%, 0) rotate(${rot}deg) scale(${s})`;

          if (now - lastTrailAt > 26) {
            lastTrailAt = now;
            spawnTrailDot(x - 16, y, true);
          }
        } else if (elapsed < T_WRAP_START) {
          // Brief invisible gap between exit right & wrap-around left
          flyEnvEl.style.opacity = '0';
        } else if (elapsed <= T_WRAP_END) {
          // 2.15s - 2.80s: Wrap-around from LEFT edge straight to Editor Surat sidebar icon
          if (!targetSnapshot) {
            targetSnapshot = measureTargetFinalCenter();
          } else if (shellCleared) {
            // Keep target center freshly aligned once page stops sliding
            targetSnapshot = measureTargetFinalCenter();
          }
          const destX = targetSnapshot.x;
          const destY = targetSnapshot.y;

          const p = (elapsed - T_WRAP_START) / (T_WRAP_END - T_WRAP_START);
          const ep = easeOutQuint(p);

          const startX = -96;
          const startY = Math.min(vh * 0.62, Math.max(vh * 0.28, destY + 90));
          const x = cubicBezierPoint(
            ep,
            startX,
            Math.max(destX + 95, vw * 0.18),
            Math.max(destX + 42, vw * 0.08),
            destX
          );
          const y = cubicBezierPoint(
            ep,
            startY,
            startY - 65,
            destY - 22,
            destY
          );
          const rot = -18 + ep * 18;
          const s = 1.05 - ep * 0.5;

          flyEnvEl.style.opacity = '1';
          flyEnvEl.style.transform = `translate3d(${x}px, ${y}px, 0) translate3d(-50%, -50%, 0) rotate(${rot}deg) scale(${s})`;

          if (now - lastTrailAt > 30) {
            lastTrailAt = now;
            spawnTrailDot(x - 10, y + 2, p < 0.65);
          }
        } else {
          // 2.80s - 3.00s: Clean landing merge with ripple glow & bounce (NO badge!)
          if (!landingTriggered) {
            landingTriggered = true;
            const finalTarget = measureTargetFinalCenter();
            triggerLandingFx(finalTarget.x, finalTarget.y, finalTarget.el);
          }
          const p = Math.min(1, (elapsed - T_WRAP_END) / Math.max(1, T_DONE - T_WRAP_END));
          const finalPos = targetSnapshot || measureTargetFinalCenter();
          flyEnvEl.style.opacity = String(Math.max(0, 1 - p * 1.4));
          flyEnvEl.style.transform = `translate3d(${finalPos.x}px, ${finalPos.y}px, 0) translate3d(-50%, -50%, 0) scale(${Math.max(0.18, 0.55 - p * 0.37)})`;
        }
      }

      if (elapsed >= T_DONE) {
        if (!finished) {
          finished = true;
          cleanupAppShell();
          onFinishRef.current();
        }
        return;
      }

      frameId = window.requestAnimationFrame(tick);
    };

    frameId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(frameId);
      cleanupAppShell();
    };
  }, [durationMs, appContainerRef]);

  return (
    <>
      {/* FULLSCREEN SPLASH PANEL (slides left seamlessly at 1.55s - 2.35s) */}
      <div
        ref={panelRef}
        role="status"
        aria-live="polite"
        aria-label="Memuat aplikasi STKEMENAG"
        className={`no-print fixed inset-0 w-screen h-[100dvh] z-50 flex flex-col items-center justify-between overflow-visible px-4 py-6 sm:px-8 sm:py-8 text-white select-none will-change-transform ${
          reducedFadeOut ? 'opacity-0 transition-opacity duration-300 pointer-events-none' : 'opacity-100'
        }`}
        style={{
          background:
            'radial-gradient(circle at 50% 44%, #0a3622 0%, #042113 55%, #03180e 100%)',
        }}
      >
        {/* Clipped background ornament layer inside panel */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          {/* Rotating golden-emerald cinematic rays */}
          <div
            className="splash-rays absolute left-1/2 top-1/2 h-[170vmax] w-[170vmax] opacity-30"
            style={{
              background:
                'conic-gradient(from 0deg, transparent 0deg, rgba(250, 204, 21, 0.14) 18deg, transparent 42deg, rgba(16, 185, 129, 0.16) 72deg, transparent 105deg, rgba(250, 204, 21, 0.12) 140deg, transparent 178deg, rgba(16, 185, 129, 0.14) 215deg, transparent 255deg, rgba(250, 204, 21, 0.14) 295deg, transparent 330deg)',
            }}
          />

          {/* Geometric Islamic star ornaments */}
          <IslamicStarCorner className="absolute -left-8 -top-8 w-36 h-36 sm:w-52 sm:h-52 opacity-70" />
          <IslamicStarCorner className="absolute -right-8 -top-8 w-36 h-36 sm:w-52 sm:h-52 opacity-70" />
          <IslamicStarCorner className="absolute -left-8 -bottom-8 w-36 h-36 sm:w-52 sm:h-52 opacity-70" />
          <IslamicStarCorner className="absolute -right-8 -bottom-8 w-36 h-36 sm:w-52 sm:h-52 opacity-70" />

          {/* Floating gold particles */}
          {FLOATING_PARTICLES.map((p, idx) => (
            <span
              key={idx}
              className="splash-particle absolute rounded-full bg-amber-300/80 shadow-[0_0_10px_rgba(251,191,36,0.75)]"
              style={
                {
                  left: p.left,
                  top: p.top,
                  width: `${p.size}px`,
                  height: `${p.size}px`,
                  '--float-dur': p.dur,
                  '--float-delay': p.delay,
                } as React.CSSProperties
              }
            />
          ))}
        </div>

        {/* Feathered luminous emerald-gold seam along right boundary for seamless slide */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 bottom-0 left-full w-16 sm:w-28 -ml-2"
          style={{
            background:
              'linear-gradient(90deg, #03180e 0%, rgba(5, 150, 105, 0.48) 32%, rgba(251, 191, 36, 0.36) 64%, rgba(255, 255, 255, 0) 100%)',
          }}
        />

        {/* TOP: Official 3 Logos & Agency Badge */}
        <div className="relative z-10 w-full max-w-2xl flex flex-col items-center text-center splash-fade-up">
          <div className="inline-flex items-center justify-center gap-3 sm:gap-5 px-3.5 py-2 sm:px-6 sm:py-3 rounded-2xl bg-white/95 border border-amber-200/80 shadow-[0_10px_35px_rgba(251,191,36,0.22),0_4px_16px_rgba(0,0,0,0.35)]">
            <SafeLogoImage
              src="/assets/aistudio/Kementerian_Agama_new_logo_f9b3eec1.png"
              alt="Logo Kementerian Agama RI"
              className="h-9 w-9 sm:h-12 sm:w-12 object-contain shrink-0"
              fallback={<LogoKemenagSvg className="h-9 w-9 sm:h-12 sm:w-12 shrink-0" />}
            />
            <div className="h-7 sm:h-8 w-px bg-slate-200 shrink-0" aria-hidden="true" />
            <SafeLogoImage
              src="/assets/aistudio/Logo_Kemenag_Berdampak_ccdecd80.png"
              alt="Logo Kemenag Berdampak"
              className="h-7 sm:h-10 w-auto object-contain shrink-0"
              fallback={<LogoKemenagBerdampakSvg className="h-7 sm:h-10 w-auto shrink-0" />}
            />
            <div className="h-7 sm:h-8 w-px bg-slate-200 shrink-0" aria-hidden="true" />
            <SafeLogoImage
              src="/assets/aistudio/bersinar_6e347c79.png"
              alt="Logo BERSINAR Kemenag Jember"
              className="h-9 w-9 sm:h-12 sm:w-12 object-contain shrink-0"
              fallback={<LogoBersinarSvg className="h-9 w-9 sm:h-12 sm:w-12 shrink-0" />}
            />
          </div>

          <div className="mt-3 inline-flex items-center px-3 py-1 rounded-full bg-emerald-950/75 border border-amber-300/35">
            <span className="text-[10px] sm:text-[11px] font-bold tracking-[0.14em] text-amber-200 uppercase">
              KEMENTERIAN AGAMA RI — Kankemenag Kab. Jember
            </span>
          </div>
        </div>

        {/* CENTER: ST Monogram Logo + Attached Top-Right Envelope Anchor */}
        <div className="relative z-10 flex flex-col items-center text-center my-auto py-3">
          <div ref={logoWrapRef} className="relative flex items-center justify-center will-change-transform">
            {/* Soft Emerald-Gold Aura */}
            <div
              aria-hidden="true"
              className="absolute -inset-6 rounded-full bg-gradient-to-tr from-emerald-400/30 via-amber-300/25 to-emerald-500/30 blur-2xl"
            />
            {/* Pulse Radar Rings */}
            <span
              aria-hidden="true"
              className="splash-radar-1 absolute inset-0 rounded-3xl border-2 border-amber-300/55"
            />
            <span
              aria-hidden="true"
              className="splash-radar-2 absolute inset-0 rounded-3xl border border-emerald-300/50"
            />

            {/* Main ST Logo Medallion */}
            <div className="relative w-28 h-28 sm:w-36 sm:h-36 rounded-3xl bg-white p-1.5 sm:p-2 overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.45),0_0_32px_rgba(251,191,36,0.28)] border border-amber-200/80 flex items-center justify-center">
              <SafeLogoImage
                src="/assets/aistudio/Gemini_Generated_Image_qqg62dqqg62dqqg6_d775907c.jpeg"
                alt="Logo Utama STKEMENAG"
                className="w-full h-full object-contain scale-[1.18]"
                fallback={<LogoStKemenagSvg className="w-full h-full" />}
              />
            </div>

            {/* Invisible anchor at top-right corner of ST medallion where the flying envelope launches */}
            <span
              ref={envAnchorRef}
              aria-hidden="true"
              className="pointer-events-none absolute -top-3.5 -right-4 sm:-top-4 sm:-right-5 w-12 h-9 sm:w-14 sm:h-10"
            />
          </div>

          {/* Title STKEMENAG with Shimmer */}
          <div
            className="relative mt-5 sm:mt-6 px-4 py-1 splash-fade-up"
            style={{ animationDelay: '140ms' }}
          >
            <h1
              className="font-display text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-[0.14em] text-transparent bg-clip-text drop-shadow-[0_4px_18px_rgba(0,0,0,0.45)] splash-text-shimmer"
              style={{
                backgroundImage:
                  'linear-gradient(110deg, #fefce8 0%, #fde68a 38%, #ffffff 50%, #fde68a 62%, #fef3c7 100%)',
                backgroundSize: '220% 100%',
              }}
            >
              STKEMENAG
            </h1>
          </div>

          <div
            className="mt-2 inline-flex items-center px-3.5 py-1.5 rounded-xl bg-emerald-950/75 border border-amber-300/40 shadow-inner splash-fade-up"
            style={{ animationDelay: '220ms' }}
          >
            <span className="text-[10.5px] sm:text-xs font-bold tracking-[0.13em] text-amber-200 uppercase">
              SISTEM SURAT TUGAS &amp; PERJALANAN DINAS (SPD)
            </span>
          </div>

          <p
            className="mt-2 text-xs sm:text-sm font-medium text-emerald-100/85 tracking-wide splash-fade-up"
            style={{ animationDelay: '300ms' }}
          >
            Subbagian Tata Usaha — Urusan Kepegawaian
          </p>
        </div>

        {/* BOTTOM: Sleek Progress Indicator */}
        <div
          className="relative z-10 w-full max-w-md space-y-2 splash-fade-up"
          style={{ animationDelay: '260ms' }}
        >
          <div className="flex items-center justify-between gap-3 text-xs">
            <span ref={statusTextRef} className="font-medium text-emerald-100/95 truncate">
              Menyiapkan STKEMENAG Kab. Jember...
            </span>
            <span
              ref={progressTextRef}
              className="text-amber-300 font-semibold font-mono-tabular shrink-0"
            >
              0%
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-emerald-950/90 border border-emerald-700/60 overflow-hidden shadow-inner">
            <div
              ref={progressBarRef}
              className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-amber-300 to-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.6)]"
              style={{ width: '0%' }}
            />
          </div>
        </div>
      </div>

      {/* UNCLIPPED GLOBAL FLYING ENVELOPE & TRAIL LAYER (z-[9999]) */}
      <div
        ref={fxLayerRef}
        aria-hidden="true"
        className="no-print fixed inset-0 overflow-visible z-[9999] pointer-events-none"
      >
        <div
          ref={flyingEnvRef}
          className="fixed top-0 left-0 w-12 h-9 sm:w-14 sm:h-10 will-change-transform drop-shadow-[0_8px_16px_rgba(0,0,0,0.42)]"
          style={{ opacity: 0 }}
        >
          <EnvelopeEmblemSvg className="w-full h-full" />
        </div>
      </div>
    </>
  );
}

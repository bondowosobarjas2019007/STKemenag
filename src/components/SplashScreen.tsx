import React, { useEffect, useMemo, useState } from 'react';
import {
  LogoBersinarSvg,
  LogoKemenagBerdampakSvg,
  LogoKemenagSvg,
  LogoStKemenagSvg,
  SafeLogoImage,
} from './OfficialLogos';

type SplashScreenProps = {
  durationMs?: number;
  onFinish: () => void;
};

const FLOATING_PARTICLES = [
  { left: '8%', top: '18%', size: 5, dur: '4.2s', delay: '0s' },
  { left: '16%', top: '72%', size: 4, dur: '5.1s', delay: '0.6s' },
  { left: '24%', top: '34%', size: 6, dur: '4.7s', delay: '1.1s' },
  { left: '33%', top: '84%', size: 4, dur: '5.4s', delay: '0.3s' },
  { left: '46%', top: '14%', size: 5, dur: '4.4s', delay: '0.9s' },
  { left: '61%', top: '78%', size: 6, dur: '4.9s', delay: '0.4s' },
  { left: '74%', top: '26%', size: 4, dur: '5.3s', delay: '1.2s' },
  { left: '83%', top: '64%', size: 5, dur: '4.6s', delay: '0.2s' },
  { left: '91%', top: '42%', size: 4, dur: '5.0s', delay: '0.8s' },
  { left: '12%', top: '49%', size: 3, dur: '4.8s', delay: '1.4s' },
  { left: '68%', top: '15%', size: 4, dur: '4.3s', delay: '0.5s' },
  { left: '88%', top: '82%', size: 5, dur: '5.2s', delay: '1.0s' },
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

export function SplashScreen({ durationMs = 5000, onFinish }: SplashScreenProps) {
  const [progress, setProgress] = useState(0);
  const [remainingSeconds, setRemainingSeconds] = useState(durationMs / 1000);
  const [isExiting, setIsExiting] = useState(false);

  useEffect(() => {
    const startTime = performance.now();
    let frameId = 0;
    let exitTimeoutId: number | undefined;
    let exited = false;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const clampedRatio = Math.min(1, Math.max(0, elapsed / durationMs));
      setProgress(clampedRatio * 100);
      setRemainingSeconds(Math.max(0, (durationMs - elapsed) / 1000));

      if (elapsed >= durationMs) {
        if (!exited) {
          exited = true;
          setIsExiting(true);
          exitTimeoutId = window.setTimeout(() => {
            onFinish();
          }, 700);
        }
        return;
      }

      frameId = window.requestAnimationFrame(tick);
    };

    frameId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(frameId);
      if (exitTimeoutId !== undefined) {
        window.clearTimeout(exitTimeoutId);
      }
    };
  }, [durationMs, onFinish]);

  const statusText = useMemo(() => {
    if (progress < 25) return 'Memuat modul sistem...';
    if (progress < 55) return 'Menyiapkan database ASN...';
    if (progress < 86) return 'Mengaktifkan layanan Surat Tugas & SPD...';
    return 'Siap digunakan';
  }, [progress]);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Memuat aplikasi STKEMENAG"
      className={`no-print fixed inset-0 z-50 flex flex-col items-center justify-between overflow-hidden px-4 py-6 sm:px-8 sm:py-8 text-white select-none transition-all duration-700 ease-out ${
        isExiting
          ? 'opacity-0 scale-105 pointer-events-none'
          : 'opacity-100 scale-100'
      }`}
      style={{
        background:
          'radial-gradient(circle at 50% 44%, #0a3622 0%, #042113 55%, #03180e 100%)',
      }}
    >
      {/* Lapisan Sinar Cahaya Sinematik Berputar */}
      <div
        aria-hidden="true"
        className="splash-rays pointer-events-none absolute left-1/2 top-1/2 h-[170vmax] w-[170vmax] opacity-30"
        style={{
          background:
            'conic-gradient(from 0deg, transparent 0deg, rgba(250, 204, 21, 0.14) 18deg, transparent 42deg, rgba(16, 185, 129, 0.16) 72deg, transparent 105deg, rgba(250, 204, 21, 0.12) 140deg, transparent 178deg, rgba(16, 185, 129, 0.14) 215deg, transparent 255deg, rgba(250, 204, 21, 0.14) 295deg, transparent 330deg)',
        }}
      />

      {/* Ornamen Bintang Segidelapan Geometris di Sudut */}
      <IslamicStarCorner className="pointer-events-none absolute -left-8 -top-8 w-36 h-36 sm:w-52 sm:h-52 opacity-70" />
      <IslamicStarCorner className="pointer-events-none absolute -right-8 -top-8 w-36 h-36 sm:w-52 sm:h-52 opacity-70" />
      <IslamicStarCorner className="pointer-events-none absolute -left-8 -bottom-8 w-36 h-36 sm:w-52 sm:h-52 opacity-70" />
      <IslamicStarCorner className="pointer-events-none absolute -right-8 -bottom-8 w-36 h-36 sm:w-52 sm:h-52 opacity-70" />

      {/* Partikel Emas Melayang Halus */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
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

      {/* BAGIAN ATAS: 3 LOGO RESMI & IDENTITAS INSTANSI */}
      <div className="relative z-10 w-full max-w-2xl flex flex-col items-center text-center splash-fade-up">
        <div className="inline-flex items-center justify-center gap-3 sm:gap-5 px-4 py-2.5 sm:px-6 sm:py-3 rounded-2xl bg-white/95 border border-amber-200/80 shadow-[0_10px_35px_rgba(251,191,36,0.22),0_4px_16px_rgba(0,0,0,0.35)]">
          <SafeLogoImage
            src="/assets/aistudio/Kementerian_Agama_new_logo_f9b3eec1.png"
            alt="Logo Kementerian Agama RI"
            className="h-10 w-10 sm:h-12 sm:w-12 object-contain shrink-0"
            fallback={<LogoKemenagSvg className="h-10 w-10 sm:h-12 sm:w-12 shrink-0" />}
          />
          <div className="h-8 w-px bg-slate-200 shrink-0" aria-hidden="true" />
          <SafeLogoImage
            src="/assets/aistudio/Logo_Kemenag_Berdampak_ccdecd80.png"
            alt="Logo Kemenag Berdampak"
            className="h-8 sm:h-10 w-auto object-contain shrink-0"
            fallback={<LogoKemenagBerdampakSvg className="h-8 sm:h-10 w-auto shrink-0" />}
          />
          <div className="h-8 w-px bg-slate-200 shrink-0" aria-hidden="true" />
          <SafeLogoImage
            src="/assets/aistudio/bersinar_6e347c79.png"
            alt="Logo BERSINAR Kemenag Jember"
            className="h-11 w-11 sm:h-13 sm:w-13 object-contain shrink-0"
            fallback={<LogoBersinarSvg className="h-11 w-11 sm:h-13 sm:w-13 shrink-0" />}
          />
        </div>

        <p className="mt-3 text-[10px] sm:text-xs font-semibold tracking-[0.22em] text-emerald-100/90 uppercase">
          KEMENTERIAN AGAMA REPUBLIK INDONESIA
        </p>
        <h2 className="mt-1 font-display text-xs sm:text-sm md:text-base font-extrabold tracking-[0.14em] text-amber-300 uppercase drop-shadow-[0_2px_8px_rgba(251,191,36,0.35)]">
          KANTOR KEMENTERIAN AGAMA KABUPATEN JEMBER
        </h2>
      </div>

      {/* BAGIAN TENGAH: LOGO UTAMA STKEMENAG + RADAR & SHIMMER */}
      <div className="relative z-10 flex flex-col items-center text-center my-auto py-3">
        <div className="relative flex items-center justify-center">
          {/* Aura Cahaya Emas-Hijau */}
          <div
            aria-hidden="true"
            className="absolute -inset-6 rounded-full bg-gradient-to-tr from-emerald-400/30 via-amber-300/25 to-emerald-500/30 blur-2xl"
          />
          {/* Cincin Radar Berdenyut */}
          <span
            aria-hidden="true"
            className="splash-radar-1 absolute inset-0 rounded-3xl border-2 border-amber-300/55"
          />
          <span
            aria-hidden="true"
            className="splash-radar-2 absolute inset-0 rounded-3xl border border-emerald-300/50"
          />

          {/* Wadah Logo Utama */}
          <div className="splash-swoosh-in relative w-28 h-28 sm:w-36 sm:h-36 rounded-3xl bg-white p-1.5 sm:p-2 overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.45),0_0_32px_rgba(251,191,36,0.28)] border border-amber-200/80 flex items-center justify-center">
            <SafeLogoImage
              src="/assets/aistudio/Gemini_Generated_Image_qqg62dqqg62dqqg6_d775907c.jpeg"
              alt="Logo Utama STKEMENAG"
              className="w-full h-full object-contain scale-[1.18]"
              fallback={<LogoStKemenagSvg className="w-full h-full" />}
            />
          </div>
        </div>

        {/* Judul STKEMENAG dengan Efek Kilau Shimmer di Dalam Teks */}
        <div
          className="relative mt-5 sm:mt-6 px-4 py-1 splash-fade-up"
          style={{ animationDelay: '180ms' }}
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
          className="mt-2.5 inline-flex items-center px-3.5 py-1.5 rounded-xl bg-emerald-950/75 border border-amber-300/40 shadow-inner splash-fade-up"
          style={{ animationDelay: '280ms' }}
        >
          <span className="text-[11px] sm:text-xs font-bold tracking-[0.14em] text-amber-200 uppercase">
            SISTEM SURAT TUGAS &amp; PERJALANAN DINAS (SPD)
          </span>
        </div>

        <p
          className="mt-2 text-xs sm:text-sm font-medium text-emerald-100/85 tracking-wide splash-fade-up"
          style={{ animationDelay: '380ms' }}
        >
          Subbagian Tata Usaha — Urusan Kepegawaian
        </p>
      </div>

      {/* BAGIAN BAWAH: PROGRESS BAR & HITUNG MUNDUR 5.0s -> 0.0s */}
      <div className="relative z-10 w-full max-w-md space-y-2.5 splash-fade-up" style={{ animationDelay: '320ms' }}>
        <div className="flex items-center justify-between gap-3 text-xs">
          <span className="font-medium text-emerald-100/95 truncate">
            {statusText}
          </span>
          <div className="flex items-center gap-2 shrink-0 font-mono-tabular">
            <span className="text-amber-300 font-semibold">
              {Math.round(progress)}%
            </span>
            <span className="text-emerald-200/75">
              ({remainingSeconds.toFixed(1)}s)
            </span>
          </div>
        </div>

        <div
          className="h-2 w-full rounded-full bg-emerald-950/90 border border-emerald-700/60 overflow-hidden shadow-inner"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress)}
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-amber-300 to-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.6)] transition-[width] duration-75 ease-linear"
            style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
          />
        </div>
      </div>
    </div>
  );
}

import React, { useEffect, useRef, useState } from 'react';
import { ThemeMode } from './ThemeSwitcher';

export const CUSTOM_CURSOR_STORAGE_KEY = 'stkemenag_custom_cursor_enabled';

export function readInitialCustomCursorEnabled(): boolean {
  try {
    const saved = localStorage.getItem(CUSTOM_CURSOR_STORAGE_KEY);
    if (saved === 'false' || saved === '0') return false;
    if (saved === 'true' || saved === '1') return true;
  } catch {
    // ignore storage errors
  }
  return true;
}

export function writeCustomCursorEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(CUSTOM_CURSOR_STORAGE_KEY, enabled ? 'true' : 'false');
  } catch {
    // ignore storage errors
  }
}

export function isFinePointerDevice(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(pointer: fine)').matches;
}

interface ClickBurstItem {
  id: number;
  x: number;
  y: number;
  theme: ThemeMode;
}

interface ThemeCursorProps {
  themeMode: ThemeMode;
  enabled: boolean;
}

const NON_TEXT_INPUT_TYPES = new Set([
  'checkbox',
  'radio',
  'button',
  'submit',
  'reset',
  'range',
  'color',
  'file',
  'image',
]);

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  const el = target.closest(
    'input, textarea, select, [contenteditable="true"], [contenteditable=""]'
  );
  if (!el) return false;
  const tag = el.tagName.toLowerCase();
  if (tag === 'textarea' || tag === 'select') return true;
  if (tag === 'input') {
    const type = (el.getAttribute('type') || 'text').toLowerCase();
    return !NON_TEXT_INPUT_TYPES.has(type);
  }
  return true;
}

const CURSOR_THEME_STYLES: Record<
  ThemeMode,
  {
    ringColor: string;
    ringShadow: string;
    glowBg: string;
    arrowFilter: string;
  }
> = {
  // Light Mode: Zamrud Kemenag (#059669) + garis putih + aksen bintang emas (#D4AF37)
  normal: {
    ringColor: 'rgba(5, 150, 105, 0.85)',
    ringShadow:
      '0 0 14px rgba(5, 150, 105, 0.45), 0 0 6px rgba(212, 175, 55, 0.45)',
    glowBg:
      'radial-gradient(circle, rgba(212, 175, 55, 0.9) 0%, rgba(5, 150, 105, 0.55) 50%, transparent 100%)',
    arrowFilter: 'drop-shadow(0 2px 4px rgba(6, 78, 59, 0.36))',
  },
  // Night / Warm Amber Mode: gradasi oranye-emas (#F59E0B / #D97706) + tepi terang
  night: {
    ringColor: 'rgba(245, 158, 11, 0.9)',
    ringShadow:
      '0 0 16px rgba(245, 158, 11, 0.55), 0 0 6px rgba(254, 243, 199, 0.55)',
    glowBg:
      'radial-gradient(circle, rgba(254, 243, 199, 0.95) 0%, rgba(245, 158, 11, 0.6) 52%, transparent 100%)',
    arrowFilter: 'drop-shadow(0 2px 6px rgba(245, 158, 11, 0.5))',
  },
  // Dark Mode: Hijau Zamrud / Forest Green (#34D399 / #10B981) + aksen emas (#FBBF24)
  dark: {
    ringColor: 'rgba(52, 211, 153, 0.92)',
    ringShadow:
      '0 0 18px rgba(16, 185, 129, 0.65), 0 0 8px rgba(251, 191, 36, 0.42)',
    glowBg:
      'radial-gradient(circle, rgba(251, 191, 36, 0.92) 0%, rgba(52, 211, 153, 0.62) 52%, transparent 100%)',
    arrowFilter:
      'drop-shadow(0 0 8px rgba(52, 211, 153, 0.62)) drop-shadow(0 2px 4px rgba(0, 0, 0, 0.45))',
  },
};

export const ThemeCursor: React.FC<ThemeCursorProps> = ({
  themeMode,
  enabled,
}) => {
  const [isFinePointer, setIsFinePointer] = useState<boolean>(() =>
    isFinePointerDevice()
  );
  const [bursts, setBursts] = useState<ClickBurstItem[]>([]);

  const pointerRef = useRef<HTMLDivElement | null>(null);
  const arrowInnerRef = useRef<HTMLDivElement | null>(null);
  const coordsRef = useRef<{ x: number; y: number }>({ x: -120, y: -120 });
  const visibleRef = useRef<boolean>(false);
  const editableRef = useRef<boolean>(false);
  const rafRef = useRef<number>(0);
  const burstSeqRef = useRef<number>(0);
  const themeRef = useRef<ThemeMode>(themeMode);
  const timersRef = useRef<number[]>([]);
  themeRef.current = themeMode;

  // Listen to pointer media query changes (laptop vs touch/tablet)
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(pointer: fine)');
    const handleChange = (e: MediaQueryListEvent) => setIsFinePointer(e.matches);
    setIsFinePointer(mq.matches);
    if (mq.addEventListener) {
      mq.addEventListener('change', handleChange);
      return () => mq.removeEventListener('change', handleChange);
    }
    mq.addListener(handleChange);
    return () => mq.removeListener(handleChange);
  }, []);

  const isActive = enabled && isFinePointer;

  // Toggle root class so native cursor is hidden ONLY when custom cursor is active
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    if (isActive) {
      root.classList.add('has-custom-cursor');
    } else {
      root.classList.remove('has-custom-cursor');
    }
    return () => {
      root.classList.remove('has-custom-cursor');
    };
  }, [isActive]);

  // High-frequency GPU-accelerated pointer tracking via requestAnimationFrame
  useEffect(() => {
    if (!isActive) return;

    const applyVisuals = () => {
      rafRef.current = 0;
      const el = pointerRef.current;
      if (!el) return;
      const { x, y } = coordsRef.current;
      // Offset by (-2, -2) so SVG arrow tip at (2, 2) hits the exact click coordinate
      el.style.transform = `translate3d(${x - 2}px, ${y - 2}px, 0)`;
      el.style.opacity = visibleRef.current && !editableRef.current ? '1' : '0';
    };

    const scheduleFrame = () => {
      if (!rafRef.current) {
        rafRef.current = window.requestAnimationFrame(applyVisuals);
      }
    };

    const handleMove = (e: MouseEvent) => {
      coordsRef.current.x = e.clientX;
      coordsRef.current.y = e.clientY;
      visibleRef.current = true;
      editableRef.current = isEditableElement(e.target);
      scheduleFrame();
    };

    const handleMouseLeave = () => {
      visibleRef.current = false;
      scheduleFrame();
    };

    const handleMouseEnter = (e: MouseEvent) => {
      coordsRef.current.x = e.clientX;
      coordsRef.current.y = e.clientY;
      visibleRef.current = true;
      editableRef.current = isEditableElement(e.target);
      scheduleFrame();
    };

    const handleBlur = () => {
      visibleRef.current = false;
      arrowInnerRef.current?.classList.remove('is-pressed');
      scheduleFrame();
    };

    const handleMouseDown = (e: MouseEvent) => {
      if (e.button !== 0) return;
      coordsRef.current.x = e.clientX;
      coordsRef.current.y = e.clientY;
      visibleRef.current = true;
      editableRef.current = isEditableElement(e.target);
      scheduleFrame();

      arrowInnerRef.current?.classList.add('is-pressed');

      const id = ++burstSeqRef.current;
      const nextBurst: ClickBurstItem = {
        id,
        x: e.clientX,
        y: e.clientY,
        theme: themeRef.current,
      };
      setBursts((prev) => [...prev.slice(-6), nextBurst]);

      const tid = window.setTimeout(() => {
        setBursts((prev) => prev.filter((item) => item.id !== id));
      }, 600);
      timersRef.current.push(tid);
    };

    const handleMouseUp = () => {
      arrowInnerRef.current?.classList.remove('is-pressed');
    };

    window.addEventListener('mousemove', handleMove, { passive: true });
    window.addEventListener('mousedown', handleMouseDown, { passive: true });
    window.addEventListener('mouseup', handleMouseUp, { passive: true });
    window.addEventListener('blur', handleBlur);
    document.addEventListener('mouseleave', handleMouseLeave);
    document.addEventListener('mouseenter', handleMouseEnter);

    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('blur', handleBlur);
      document.removeEventListener('mouseleave', handleMouseLeave);
      document.removeEventListener('mouseenter', handleMouseEnter);
      if (rafRef.current) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, [isActive]);

  if (!isActive) return null;

  const activeStyle = CURSOR_THEME_STYLES[themeMode];

  return (
    <div className="theme-cursor-layer no-print" aria-hidden="true">
      {/* Click-only glowing ring bursts & tip glow pulse (NO default ring on hover/move) */}
      {bursts.map((burst) => {
        const bStyle = CURSOR_THEME_STYLES[burst.theme];
        return (
          <React.Fragment key={burst.id}>
            <span
              className="theme-cursor-burst"
              style={{
                left: `${burst.x}px`,
                top: `${burst.y}px`,
                borderColor: bStyle.ringColor,
                boxShadow: bStyle.ringShadow,
              }}
            />
            <span
              className="theme-cursor-tip-glow"
              style={{
                left: `${burst.x}px`,
                top: `${burst.y}px`,
                background: bStyle.glowBg,
              }}
            />
          </React.Fragment>
        );
      })}

      {/* Pure inline SVG arrow pointer — zero halo/ring while idle or hovering */}
      <div
        ref={pointerRef}
        className="theme-cursor-pointer"
        style={{
          opacity: 0,
          transform: 'translate3d(-120px, -120px, 0)',
        }}
      >
        <div ref={arrowInnerRef} className="theme-cursor-arrow-inner">
          <svg
            width="28"
            height="28"
            viewBox="0 0 28 28"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            style={{ filter: activeStyle.arrowFilter, overflow: 'visible' }}
          >
            <defs>
              <linearGradient
                id="stkemenag-cursor-amber"
                x1="2"
                y1="2"
                x2="20"
                y2="22"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#F59E0B" />
                <stop offset="100%" stopColor="#D97706" />
              </linearGradient>
              <linearGradient
                id="stkemenag-cursor-dark-emerald"
                x1="2"
                y1="2"
                x2="20"
                y2="22"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#34D399" />
                <stop offset="100%" stopColor="#10B981" />
              </linearGradient>
            </defs>

            {/* Arrow tip anchored precisely at (2, 2) */}
            {themeMode === 'normal' && (
              <>
                <path
                  d="M2.5 2.5L2.5 21.8L7.9 16.7L11.7 24.4L15.1 22.7L11.4 15.1L18.7 14.7L2.5 2.5Z"
                  fill="#059669"
                  stroke="#FFFFFF"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
                {/* Tiny gold star accent (#D4AF37) */}
                <path
                  d="M20.2 5.2L20.9 7.2L22.9 7.9L20.9 8.6L20.2 10.6L19.5 8.6L17.5 7.9L19.5 7.2L20.2 5.2Z"
                  fill="#D4AF37"
                />
              </>
            )}

            {themeMode === 'night' && (
              <>
                <path
                  d="M2.5 2.5L2.5 21.8L7.9 16.7L11.7 24.4L15.1 22.7L11.4 15.1L18.7 14.7L2.5 2.5Z"
                  fill="url(#stkemenag-cursor-amber)"
                  stroke="#FFFBEB"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
                {/* Subtle bright amber gleam */}
                <path
                  d="M20.2 5.4L20.8 7.2L22.6 7.8L20.8 8.4L20.2 10.2L19.6 8.4L17.8 7.8L19.6 7.2L20.2 5.4Z"
                  fill="#FEF3C7"
                />
              </>
            )}

            {themeMode === 'dark' && (
              <>
                <path
                  d="M2.5 2.5L2.5 21.8L7.9 16.7L11.7 24.4L15.1 22.7L11.4 15.1L18.7 14.7L2.5 2.5Z"
                  fill="url(#stkemenag-cursor-dark-emerald)"
                  stroke="#ECFDF5"
                  strokeWidth="1.65"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
                {/* Thin gold edge accent (#FBBF24) */}
                <path
                  d="M4.2 5.2L14.5 13.1"
                  stroke="#FBBF24"
                  strokeWidth="0.95"
                  strokeLinecap="round"
                  strokeOpacity="0.88"
                />
                {/* Tiny gold star accent (#FBBF24) */}
                <path
                  d="M20.2 5.2L20.9 7.2L22.9 7.9L20.9 8.6L20.2 10.6L19.5 8.6L17.5 7.9L19.5 7.2L20.2 5.2Z"
                  fill="#FBBF24"
                />
              </>
            )}
          </svg>
        </div>
      </div>
    </div>
  );
};

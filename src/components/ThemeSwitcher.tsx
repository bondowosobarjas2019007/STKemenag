import React from 'react';
import { Flame, Moon, Sun } from 'lucide-react';
import { useViewport } from '../contexts/ViewportContext';

export type ThemeMode = 'normal' | 'night' | 'dark';

export const THEME_STORAGE_KEY = 'stkemenag_theme_mode';

export function readInitialThemeMode(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'night' || saved === 'dark' || saved === 'normal') {
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  return 'normal';
}

export function applyThemeModeToDom(mode: ThemeMode): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.remove('dark', 'theme-night');
  if (mode === 'dark') {
    root.classList.add('dark');
  } else if (mode === 'night') {
    root.classList.add('theme-night');
  }
  root.setAttribute('data-theme', mode);
  try {
    localStorage.setItem(THEME_STORAGE_KEY, mode);
  } catch {
    // ignore storage errors
  }
}

interface ThemeSwitcherProps {
  themeMode: ThemeMode;
  onChange: (mode: ThemeMode) => void;
  compact?: boolean;
  fullWidth?: boolean;
  sidebarMode?: boolean;
  expanded?: boolean;
}

const THEME_OPTIONS: Array<{
  id: ThemeMode;
  label: string;
  shortLabel: string;
  title: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'normal',
    label: 'Light',
    shortLabel: 'Light',
    title: 'Mode Light — Cerah sejuk putih-zamrud & emas Kemenag',
    Icon: Sun,
  },
  {
    id: 'night',
    label: 'Amber',
    shortLabel: 'Amber',
    title: 'Mode Night / Warm Amber — Hangat amber dengan trim zamrud Kemenag',
    Icon: Flame,
  },
  {
    id: 'dark',
    label: 'Navy',
    shortLabel: 'Navy',
    title: 'Mode Dark Midnight Navy — Gelap navy dengan aksen biru & trim zamrud-emas',
    Icon: Moon,
  },
];

export const ThemeSwitcher: React.FC<ThemeSwitcherProps> = ({
  themeMode,
  onChange,
  compact = false,
  fullWidth = false,
  sidebarMode = false,
  expanded = false,
}) => {
  const { isMobileLayout } = useViewport();

  if (sidebarMode) {
    const nextIdx =
      (THEME_OPTIONS.findIndex((o) => o.id === themeMode) + 1) %
      THEME_OPTIONS.length;
    const currentOpt =
      THEME_OPTIONS.find((o) => o.id === themeMode) || THEME_OPTIONS[0];
    const CurrentIcon = currentOpt.Icon;
    return (
      <button
        type="button"
        onClick={() => onChange(THEME_OPTIONS[nextIdx].id)}
        title={`${currentOpt.title} (Klik untuk ganti tema)`}
        aria-label={`Ganti tema (saat ini ${currentOpt.label})`}
        className={`rounded-xl border st-border st-surface-muted st-text-primary lg-nav-idle transition-all ${
          expanded
            ? 'w-full px-3 h-11 flex items-center justify-start gap-3 whitespace-nowrap overflow-hidden'
            : 'w-11 h-11 mx-auto p-0 flex items-center justify-center'
        }`}
      >
        <span
          className={
            expanded
              ? 'w-6 h-6 shrink-0 flex items-center justify-center'
              : 'flex items-center justify-center'
          }
        >
          <CurrentIcon
            className={`w-5 h-5 shrink-0 ${
              themeMode === 'night'
                ? 'text-amber-400'
                : themeMode === 'dark'
                  ? 'text-sky-300'
                  : 'text-emerald-600'
            }`}
          />
        </span>
        {expanded && (
          <span className="flex-1 flex items-center justify-between gap-2 min-w-0">
            <span className="text-xs font-medium truncate">
              Tema: {currentOpt.label}
            </span>
            <span className="flex items-center gap-1 shrink-0" aria-hidden="true">
              {THEME_OPTIONS.map((opt) => (
                <span
                  key={opt.id}
                  className={`w-2 h-2 rounded-full transition-all ${
                    opt.id === themeMode
                      ? opt.id === 'night'
                        ? 'bg-amber-400 scale-125'
                        : opt.id === 'dark'
                          ? 'bg-sky-400 scale-125'
                          : 'bg-emerald-500 scale-125'
                      : 'bg-slate-400/40'
                  }`}
                />
              ))}
            </span>
          </span>
        )}
      </button>
    );
  }

  if (compact) {
    const nextIdx =
      (THEME_OPTIONS.findIndex((o) => o.id === themeMode) + 1) %
      THEME_OPTIONS.length;
    const currentOpt =
      THEME_OPTIONS.find((o) => o.id === themeMode) || THEME_OPTIONS[0];
    const CurrentIcon = currentOpt.Icon;
    return (
      <button
        type="button"
        onClick={() => onChange(THEME_OPTIONS[nextIdx].id)}
        title={`${currentOpt.title} (Klik untuk ganti tema)`}
        aria-label={`Ganti tema (saat ini ${currentOpt.label})`}
        className="w-10 h-10 shrink-0 inline-flex items-center justify-center rounded-xl border st-border st-surface-muted st-text-primary lg-nav-idle"
      >
        <CurrentIcon
          className={`w-5 h-5 shrink-0 ${
            themeMode === 'night'
              ? 'text-amber-400'
              : themeMode === 'dark'
                ? 'text-sky-300'
                : 'text-emerald-600'
          }`}
        />
      </button>
    );
  }

  return (
    <div
      role="group"
      aria-label="Pengaturan tema tampilan"
      className={`inline-flex items-center gap-0.5 p-1 rounded-2xl border st-border st-surface-muted ${
        fullWidth ? 'w-full justify-between' : 'shrink-0'
      }`}
    >
      {THEME_OPTIONS.map(({ id, label, shortLabel, title, Icon }) => {
        const active = themeMode === id;
        return (
          <button
            key={id}
            type="button"
            title={title}
            aria-label={title}
            aria-pressed={active}
            onClick={() => onChange(id)}
            className={`inline-flex items-center justify-center gap-1 ${
              fullWidth ? 'flex-1 py-1.5 px-2' : isMobileLayout ? 'min-w-[30px] min-h-[34px] px-1.5 py-1' : 'px-2.5 py-1'
            } text-[11px] font-semibold rounded-xl transition-all whitespace-nowrap shrink-0 ${
              active
                ? id === 'night'
                  ? 'bg-gradient-to-br from-amber-400 to-orange-600 text-[#1c1006] shadow-[0_4px_14px_-4px_rgba(245,158,11,0.65)] border border-amber-200/70'
                  : id === 'dark'
                    ? 'bg-gradient-to-br from-sky-500 to-blue-700 text-white shadow-[0_4px_14px_-4px_rgba(56,189,248,0.6)] border border-sky-300/60'
                    : 'bg-white text-emerald-800 shadow-[0_4px_12px_-4px_rgba(5,150,105,0.35)] border border-emerald-200/90'
                : 'st-text-muted hover:st-text-primary border border-transparent'
            }`}
          >
            <Icon className="w-3.5 h-3.5 shrink-0" />
            {!isMobileLayout && (
              <>
                <span className={fullWidth ? 'inline' : 'hidden xl:inline'}>{label}</span>
                {!fullWidth && <span className="hidden sm:inline xl:hidden">{shortLabel}</span>}
              </>
            )}
          </button>
        );
      })}
    </div>
  );
};

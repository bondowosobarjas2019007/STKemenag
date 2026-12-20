import React, { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';

function getWibTimeString(date: Date): string {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    })
      .format(date)
      .replace(/\./g, ':');
  } catch {
    const utcMs = date.getTime() + date.getTimezoneOffset() * 60000;
    const wib = new Date(utcMs + 7 * 3600000);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${pad(wib.getHours())}:${pad(wib.getMinutes())}:${pad(wib.getSeconds())}`;
  }
}

function getWibDateShort(date: Date): string {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta',
      weekday: 'short',
      day: '2-digit',
      month: 'short',
    }).format(date);
  } catch {
    return '';
  }
}

interface RollingDigitProps {
  digit: string;
}

const RollingDigit: React.FC<RollingDigitProps> = ({ digit }) => {
  const [current, setCurrent] = useState(digit);
  const [previous, setPrevious] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (digit === current) return;
    setPrevious(current);
    setCurrent(digit);
    setTick((t) => t + 1);
    const timer = window.setTimeout(() => {
      setPrevious(null);
    }, 360);
    return () => window.clearTimeout(timer);
  }, [digit, current]);

  return (
    <span className="relative inline-flex w-[0.65em] h-[1.25em] overflow-hidden align-middle items-center justify-center">
      {previous !== null && (
        <span
          key={`prev-${tick}`}
          aria-hidden="true"
          className="wib-digit-exit absolute inset-0 flex items-center justify-center"
        >
          {previous}
        </span>
      )}
      <span
        key={`curr-${tick}`}
        className={`${
          previous !== null ? 'wib-digit-enter' : ''
        } absolute inset-0 flex items-center justify-center`}
      >
        {current}
      </span>
    </span>
  );
};

interface LiveWibClockProps {
  compact?: boolean;
}

export const LiveWibClock: React.FC<LiveWibClockProps> = ({ compact = false }) => {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const timeStr = getWibTimeString(now);
  const dateStr = compact ? '' : getWibDateShort(now);
  const chars = timeStr.split('');

  return (
    <div
      className={`lg-clock-pill inline-flex items-center ${
        compact ? 'gap-1 px-2 py-1 text-[10.5px]' : 'gap-2 px-3 py-1.5 text-xs'
      } rounded-full font-mono-tabular whitespace-nowrap shrink-0 select-none`}
      title={`Waktu Indonesia Barat (Asia/Jakarta) — ${timeStr} WIB`}
      aria-label={`Jam digital live ${timeStr} WIB`}
    >
      <Clock
        className={`${compact ? 'w-3 h-3' : 'w-3.5 h-3.5'} lg-clock-pill-label shrink-0`}
        aria-hidden="true"
      />
      <span className="inline-flex items-center font-semibold tracking-tight leading-none">
        {chars.map((ch, idx) =>
          ch === ':' ? (
            <span
              key={`sep-${idx}`}
              className="mx-[0.5px] opacity-60 leading-none"
              aria-hidden="true"
            >
              :
            </span>
          ) : (
            <RollingDigit key={`pos-${idx}`} digit={ch} />
          )
        )}
      </span>
      <span
        className={`${
          compact ? 'text-[9.5px]' : 'text-[10px]'
        } font-bold tracking-wider lg-clock-pill-label shrink-0`}
      >
        WIB
      </span>
      {dateStr && (
        <span className="hidden 2xl:inline text-[10.5px] font-medium opacity-75 pl-1.5 border-l border-current/20">
          {dateStr}
        </span>
      )}
    </div>
  );
};

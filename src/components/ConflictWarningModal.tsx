import React, { useEffect } from 'react';
import { AlertTriangle, Calendar, UserX, X } from 'lucide-react';
import { useViewport } from '../contexts/ViewportContext';
import { ScheduleConflict } from '../types/surat';

export function formatConflictNomorDisplay(nomor?: string | null): string {
  const clean = (nomor || '').trim();
  if (
    !clean ||
    clean === '-' ||
    clean.toLowerCase().includes('${nomor_naskah}') ||
    /^\(\s*srikandi\s*\)$/i.test(clean)
  ) {
    return 'Belum Bernomor / Srikandi';
  }
  return clean;
}

interface ConflictWarningModalProps {
  isOpen: boolean;
  conflicts: ScheduleConflict[];
  onProceed: () => void;
  onCancel: () => void;
}

export const ConflictWarningModal: React.FC<ConflictWarningModalProps> = ({
  isOpen,
  conflicts,
  onProceed,
  onCancel,
}) => {
  const { isMobileLayout, isForcedMobile } = useViewport();

  useEffect(() => {
    if (!isOpen || conflicts.length === 0 || typeof document === 'undefined') {
      return;
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, conflicts.length]);

  if (!isOpen || conflicts.length === 0) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm no-print ${
        isMobileLayout ? 'p-3' : 'p-4'
      } ${isForcedMobile ? 'max-w-[430px] mx-auto' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="conflict-modal-title"
    >
      <div className="w-full max-w-lg bg-white night:bg-[#1f140d] dark:bg-slate-900 border border-slate-200 night:border-[#4b3120] dark:border-slate-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col">
        {/* HEADER */}
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-amber-200/80 night:border-[#4b3120] dark:border-slate-700 bg-amber-50 night:bg-[#2f1d10] dark:bg-slate-800 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <AlertTriangle className="w-5 h-5 text-amber-600 night:text-amber-400 dark:text-amber-400 shrink-0" />
            <h2
              id="conflict-modal-title"
              className="text-sm font-bold text-slate-900 night:text-amber-50 dark:text-slate-100 leading-snug"
            >
              Peringatan: Jadwal Tugas Pegawai Bentrok (Anti SPJ Ganda)
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center text-slate-500 night:text-amber-200/80 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-amber-100 night:hover:bg-white/10 dark:hover:bg-slate-700 rounded-lg shrink-0 transition-colors"
            aria-label="Tutup dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* CONTENT */}
        <div className="px-4 sm:px-5 py-4 text-xs bg-white night:bg-[#1f140d] dark:bg-slate-900 text-slate-700 night:text-amber-100/90 dark:text-slate-300 space-y-3 leading-relaxed max-h-[60vh] overflow-y-auto">
          <p className="text-slate-900 night:text-amber-50 dark:text-slate-100">
            Ditemukan pegawai pada Surat Tugas ini yang jadwal keberangkatannya <strong>beririsan dengan penugasan lain</strong> yang sudah tercatat pada buku kendali tahun berjalan:
          </p>

          <div className="space-y-2.5">
            {conflicts.map((conflict, idx) => (
              <div
                key={`${conflict.pegawaiNip}-${conflict.existingIdSurat}-${idx}`}
                className="p-3 rounded-xl border border-amber-300 night:border-amber-700/60 dark:border-amber-500/40 bg-amber-50 night:bg-[#2b1a0e] dark:bg-slate-800 text-xs space-y-1"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-amber-950 night:text-amber-100 dark:text-amber-200 flex items-center gap-1.5">
                    <UserX className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                    {conflict.pegawaiNama}
                  </span>
                  {conflict.pegawaiNip && (
                    <span className="font-mono-tabular text-[11px] text-amber-900/80 night:text-amber-200/80 dark:text-amber-300">
                      NIP. {conflict.pegawaiNip}
                    </span>
                  )}
                </div>

                <div className="text-[11px] text-amber-950/90 night:text-amber-100/90 dark:text-slate-200 pt-0.5 break-words">
                  <span className="font-medium">Kegiatan Sebelumnya: </span>
                  <span className="italic">{conflict.existingKegiatan}</span>
                  <span>
                    {' '}
                    ({formatConflictNomorDisplay(conflict.existingNomorSurat)})
                  </span>
                </div>

                <div className="flex items-center gap-1.5 text-[11px] font-medium text-amber-900 night:text-amber-300 dark:text-amber-300">
                  <Calendar className="w-3 h-3 text-amber-600 dark:text-amber-400 shrink-0" />
                  <span>Jadwal Terdaftar: {conflict.overlapDatesDisplay}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="p-3 rounded-xl border border-slate-200 night:border-[#4b3120] dark:border-slate-700 bg-slate-50 night:bg-[#2a1b11] dark:bg-slate-800 text-[11px] text-slate-600 night:text-amber-100/80 dark:text-slate-300">
            Periksa kembali tanggal pelaksanaan atau tim pegawai yang ditugaskan agar tidak terjadi duplikasi pembayaran SPJ perjalanan dinas.
          </div>
        </div>

        {/* FOOTER ACTIONS */}
        <div
          className={`px-4 sm:px-5 py-3 bg-slate-50 night:bg-[#2a1b11] dark:bg-slate-800 border-t border-slate-200 night:border-[#4b3120] dark:border-slate-700 flex gap-2 shrink-0 ${
            isMobileLayout ? 'flex-col-reverse' : 'flex-row items-center justify-end'
          }`}
        >
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[42px] px-4 py-2 text-xs font-semibold text-slate-800 night:text-amber-100 dark:text-slate-100 bg-white night:bg-[#1f140d] dark:bg-slate-900 border border-slate-300 night:border-[#5a3b26] dark:border-slate-600 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
          >
            Periksa Kembali
          </button>
          <button
            type="button"
            onClick={onProceed}
            className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-lg transition-colors shadow-xs"
          >
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            Tetap Lanjutkan
          </button>
        </div>
      </div>
    </div>
  );
};

import React from 'react';
import {
  Briefcase,
  Download,
  FileEdit,
  FileText,
  Loader2,
  Printer,
  X,
} from 'lucide-react';
import { SpdFormData, SuratTugasData } from '../types/surat';
import { formatTanggalSpdIndo } from '../utils/dateFormat';

export interface SavedSpdHistoryRecord {
  parentIdSurat: string;
  nomorSuratInduk: string;
  namaKegiatan: string;
  tanggalMulai: string;
  tanggalSelesai: string;
  savedAt: string;
  lastFormat: 'docx' | 'pdf';
  spd: SpdFormData;
}

interface SpdAlreadyExistsModalProps {
  isOpen: boolean;
  surat: SuratTugasData | null;
  record: SavedSpdHistoryRecord | null;
  busyFormat: 'docx' | 'pdf' | null;
  onRedownloadDocx: (record: SavedSpdHistoryRecord) => void;
  onRedownloadPdf: (record: SavedSpdHistoryRecord) => void;
  onEditRegenerate: (record: SavedSpdHistoryRecord) => void;
  onCancel: () => void;
}

export const SpdAlreadyExistsModal: React.FC<SpdAlreadyExistsModalProps> = ({
  isOpen,
  surat,
  record,
  busyFormat,
  onRedownloadDocx,
  onRedownloadPdf,
  onEditRegenerate,
  onCancel,
}) => {
  if (!isOpen || !surat || !record) return null;

  const isBusy = busyFormat !== null;
  const savedDate = (() => {
    const d = new Date(record.savedAt);
    if (isNaN(d.getTime())) return record.savedAt;
    return d.toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  })();

  const modeLabel =
    record.spd.formatMode === 'gabung'
      ? `Gabung (${record.spd.pegawaiList.length} pegawai)`
      : `Per File (${record.spd.pegawaiList.length} lembar)`;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/55 backdrop-blur-sm p-4 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="spd-already-exists-title"
      onClick={() => {
        if (!isBusy) onCancel();
      }}
    >
      <div
        className="lg-glass-modal rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl border st-border"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-6 pt-5 pb-4 border-b st-border">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl shrink-0 flex items-center justify-center bg-emerald-500/15 night:bg-amber-500/20 dark:bg-sky-500/20 border border-emerald-500/30 night:border-amber-400/35 dark:border-sky-400/35 text-emerald-700 night:text-amber-300 dark:text-sky-300">
              <Briefcase className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="spd-already-exists-title"
                className="font-display text-base font-bold st-text-primary leading-snug"
              >
                SPD Untuk Surat Ini Sudah Pernah Dibuat
              </h2>
              <p className="text-xs st-text-muted mt-0.5 leading-relaxed">
                Pilih tindakan yang diinginkan tanpa menimbulkan peringatan bentrok atau duplikasi baris di Google Sheets.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={isBusy}
            onClick={onCancel}
            aria-label="Tutup dialog"
            className="w-9 h-9 rounded-xl shrink-0 inline-flex items-center justify-center st-text-muted hover:st-text-primary hover:bg-black/5 dark:hover:bg-white/10 transition-colors disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Summary Card */}
        <div className="px-6 py-4 space-y-4">
          <div className="rounded-2xl border st-border st-surface-muted p-4 space-y-2 text-xs">
            <div className="flex items-center gap-1.5 font-semibold st-text-primary">
              <FileText className="w-3.5 h-3.5 text-emerald-600 night:text-amber-400 dark:text-sky-300 shrink-0" />
              <span className="truncate">
                {surat.namaKegiatan || 'Kegiatan Surat Tugas'}
              </span>
            </div>
            <div className="grid grid-cols-[108px_1fr] gap-y-1 gap-x-2 text-[11.5px]">
              <span className="st-text-muted">Nomor SPD</span>
              <span className="font-mono-tabular st-text-primary font-medium break-all">
                {record.spd.nomorSpd || '-'}
              </span>
              <span className="st-text-muted">PPK</span>
              <span className="st-text-primary font-medium">
                {record.spd.ppkNama || '-'}
              </span>
              <span className="st-text-muted">Format</span>
              <span className="st-text-primary">{modeLabel}</span>
              <span className="st-text-muted">Tanggal Tugas</span>
              <span className="st-text-primary">
                {formatTanggalSpdIndo(record.spd.tanggalBerangkat)} s.d.{' '}
                {formatTanggalSpdIndo(record.spd.tanggalKembali)}
              </span>
              <span className="st-text-muted">Terakhir Dibuat</span>
              <span className="st-text-muted font-mono-tabular">
                {savedDate} ({record.lastFormat.toUpperCase()})
              </span>
            </div>
          </div>

          {/* 3 Choices */}
          <div className="space-y-2.5">
            {/* Option 1: Unduh Ulang SPD Saja */}
            <div className="rounded-2xl border border-emerald-500/30 night:border-amber-400/35 dark:border-sky-400/35 bg-emerald-500/[0.06] night:bg-amber-500/[0.08] dark:bg-sky-500/[0.08] p-3.5 space-y-2.5">
              <div className="flex items-start gap-2">
                <Download className="w-4 h-4 text-emerald-700 night:text-amber-300 dark:text-sky-300 shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-bold st-text-primary">
                    1. Unduh Ulang SPD Saja
                  </div>
                  <p className="text-[11px] st-text-muted leading-snug mt-0.5">
                    Langsung mengunduh file sesuai pengaturan terakhir tanpa menambahkan baris baru di Google Sheets.
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => onRedownloadDocx(record)}
                  className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-xl transition-colors disabled:opacity-60 shadow-xs"
                >
                  {busyFormat === 'docx' ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Word...</span>
                    </>
                  ) : (
                    <>
                      <Download className="w-3.5 h-3.5" />
                      <span>Unduh .docx</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => onRedownloadPdf(record)}
                  className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#0B5D3B] hover:bg-[#09492E] rounded-xl transition-colors disabled:opacity-60 shadow-xs"
                >
                  {busyFormat === 'pdf' ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>PDF...</span>
                    </>
                  ) : (
                    <>
                      <Printer className="w-3.5 h-3.5" />
                      <span>Unduh .pdf</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Option 2: Edit / Buat Ulang SPD */}
            <button
              type="button"
              disabled={isBusy}
              onClick={() => onEditRegenerate(record)}
              className="w-full text-left rounded-2xl border st-border st-surface px-3.5 py-3 flex items-start gap-2.5 hover:bg-black/[0.03] dark:hover:bg-white/[0.06] night:hover:bg-white/[0.06] transition-colors disabled:opacity-60"
            >
              <FileEdit className="w-4 h-4 text-amber-600 night:text-amber-300 dark:text-amber-300 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <div className="text-xs font-bold st-text-primary">
                  2. Edit / Buat Ulang SPD
                </div>
                <p className="text-[11px] st-text-muted leading-snug mt-0.5">
                  Buka generator dengan data SPD tersimpan untuk mengubah mode Gabung/Per File, PPK, atau Nomor SPD, lalu perbarui baris yang ada.
                </p>
              </div>
            </button>

            {/* Option 3: Batal */}
            <button
              type="button"
              disabled={isBusy}
              onClick={onCancel}
              className="w-full min-h-[40px] rounded-xl border st-border st-surface-muted text-xs font-semibold st-text-secondary hover:st-text-primary transition-colors disabled:opacity-50"
            >
              Batal
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

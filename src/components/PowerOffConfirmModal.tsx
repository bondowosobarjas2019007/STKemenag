import React, { useEffect } from 'react';
import { LogOut, Power, X } from 'lucide-react';

interface PowerOffConfirmModalProps {
  isOpen: boolean;
  isAdminMode: boolean;
  adminEmail?: string | null;
  onConfirm: () => void;
  onCancel: () => void;
}

export const PowerOffConfirmModal: React.FC<PowerOffConfirmModalProps> = ({
  isOpen,
  isAdminMode,
  adminEmail,
  onConfirm,
  onCancel,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onCancel]);

  if (!isOpen) return null;

  return (
    <div
      className="no-print fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-950/55 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="power-off-modal-title"
      onClick={onCancel}
    >
      <div
        className="lg-glass-modal w-full max-w-sm rounded-3xl p-5 sm:p-6 space-y-5 relative overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-red-400/70 to-transparent"
        />

        <button
          type="button"
          onClick={onCancel}
          aria-label="Tutup dialog"
          className="absolute top-4 right-4 w-8 h-8 rounded-full inline-flex items-center justify-center st-text-muted hover:st-text-primary hover:bg-black/5 dark:hover:bg-white/10 night:hover:bg-amber-400/15 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex flex-col items-center text-center pt-1">
          <div className="relative flex items-center justify-center w-16 h-16 rounded-2xl bg-red-500/15 border border-red-400/50 shadow-[0_0_28px_-4px_rgba(239,68,68,0.55),inset_0_1px_0_rgba(255,255,255,0.35)] mb-4">
            <Power className="w-7 h-7 text-red-500 dark:text-red-300 night:text-red-300" />
          </div>

          <h2
            id="power-off-modal-title"
            className="font-display text-base sm:text-lg font-bold st-text-primary"
          >
            {isAdminMode ? 'Keluar & Tutup Sesi Admin?' : 'Kembali ke Layar Utama?'}
          </h2>
          <p className="text-xs st-text-secondary mt-2 leading-relaxed">
            {isAdminMode
              ? `Sesi Admin (${adminEmail || 'Pemilik'}) akan diputuskan dan aplikasi kembali ke layar siaga STKEMENAG. Draft & database lokal tetap aman.`
              : 'Aplikasi akan kembali ke layar siaga STKEMENAG. Semua draft tersimpan dan riwayat pegawai Anda tetap aman di perangkat ini.'}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[44px] inline-flex items-center justify-center px-3.5 py-2 text-xs font-semibold rounded-2xl border st-border st-surface-muted st-text-primary hover:opacity-90 transition-all"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white rounded-2xl bg-gradient-to-br from-red-500 to-red-700 border border-red-300/60 shadow-[0_8px_22px_-6px_rgba(239,68,68,0.72),inset_0_1px_0_rgba(255,255,255,0.38)] hover:brightness-110 transition-all"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            <span>{isAdminMode ? 'Keluar Sesi' : 'Tutup Layar'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

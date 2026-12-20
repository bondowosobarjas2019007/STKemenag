import React, { useEffect, useState } from 'react';
import { AlertTriangle, ShieldAlert, ShieldCheck, X } from 'lucide-react';
import { useViewport } from '../contexts/ViewportContext';
import { Pegawai } from '../types/surat';

interface ConfirmAsnCategoryModalProps {
  pegawai: Pegawai | null;
  onConfirmAsn: (pegawai: Pegawai) => void;
  onCancel: () => void;
}

export const ConfirmAsnCategoryModal: React.FC<
  ConfirmAsnCategoryModalProps
> = ({ pegawai, onConfirmAsn, onCancel }) => {
  const { isMobileLayout, isForcedMobile } = useViewport();
  const [step, setStep] = useState<1 | 2>(1);

  useEffect(() => {
    setStep(1);
  }, [pegawai]);

  if (!pegawai) return null;

  const hasNip = Boolean(pegawai.nip && pegawai.nip.trim() && pegawai.nip.trim() !== '-');
  const jabatanUnit = [
    pegawai.jabatan && pegawai.jabatan.trim() !== '-' ? pegawai.jabatan.trim() : '',
    pegawai.unitKerja &&
    pegawai.unitKerja.trim() !== '-' &&
    !(pegawai.jabatan || '')
      .toLowerCase()
      .includes(pegawai.unitKerja.trim().toLowerCase())
      ? pegawai.unitKerja.trim()
      : '',
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <div
      className={`fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 no-print ${
        isMobileLayout ? 'p-3' : 'p-4'
      } ${isForcedMobile ? 'max-w-[430px] mx-auto' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-asn-category-title"
    >
      <div className="w-full max-w-md st-surface border st-border rounded-xl shadow-2xl overflow-hidden flex flex-col">
        {step === 1 ? (
          <>
            <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 border-b st-border bg-amber-50/90 night:bg-[#322013]/75 dark:bg-amber-950/40 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <h2
                  id="confirm-asn-category-title"
                  className="text-sm font-semibold st-text-primary truncate"
                >
                  Peringatan 1/2: Ubah Status ke ASN Kemenag?
                </h2>
              </div>
              <button
                type="button"
                onClick={onCancel}
                className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center st-text-muted hover:text-slate-700 dark:hover:text-slate-200 rounded-lg shrink-0"
                aria-label="Tutup dialog"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-4 sm:px-5 py-4 text-xs st-text-secondary space-y-3 leading-relaxed">
              <div className="p-3 st-surface-muted border st-border rounded-lg space-y-1 text-[11.5px]">
                <div>
                  <span className="st-text-muted">Nama: </span>
                  <span className="font-semibold st-text-primary">
                    {pegawai.nama}
                  </span>
                </div>
                <div>
                  <span className="st-text-muted">NIP: </span>
                  <span className="font-mono-tabular font-semibold st-text-primary">
                    {hasNip ? pegawai.nip.trim() : '- (Belum diisi)'}
                  </span>
                </div>
                <div>
                  <span className="st-text-muted">Jabatan / Unit Kerja: </span>
                  <span className="font-medium st-text-primary">
                    {jabatanUnit || '-'}
                  </span>
                </div>
              </div>

              <p className="st-text-primary">
                Anda akan mengubah status personel ini menjadi ASN Kemenag Jember
                (PNS/PPPK). Pastikan yang bersangkutan memang pegawai resmi
                Kemenag Jember dan memiliki NIP 18 digit yang valid. Lanjutkan?
              </p>
            </div>

            <div className="px-4 sm:px-5 py-3 st-surface-muted border-t st-border flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={onCancel}
                className="min-h-[42px] px-4 py-2 text-xs font-medium st-text-secondary st-surface border st-border rounded-lg hover:opacity-90 whitespace-nowrap"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => setStep(2)}
                className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-lg transition-colors whitespace-nowrap"
              >
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>Lanjutkan (1/2)</span>
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-red-200 dark:border-red-800/80 bg-red-50 night:bg-red-500/20 dark:bg-red-950/50 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <ShieldAlert className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />
                <h2
                  id="confirm-asn-category-title"
                  className="text-sm font-semibold text-red-900 dark:text-red-100 truncate"
                >
                  Peringatan Terakhir (2/2): Konfirmasi Status ASN Kemenag!
                </h2>
              </div>
              <button
                type="button"
                onClick={onCancel}
                className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center text-red-700 night:text-red-300 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-900/50 rounded-lg shrink-0"
                aria-label="Tutup dialog"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-4 sm:px-5 py-4 text-xs st-text-secondary space-y-3 leading-relaxed">
              <div className="p-3 rounded-lg border border-red-300 dark:border-red-800 bg-red-50/90 night:bg-red-500/18 dark:bg-red-950/40 text-red-900 dark:text-red-200 font-medium">
                PERHATIAN: Status orang ini akan dikunci sebagai ASN Kemenag
                Jember di seluruh pencarian Surat Tugas berikutnya. Pastikan
                bukan pegawai honorer Non-ASN atau pihak luar instansi.
              </div>

              <div className="p-3 st-surface-muted border st-border rounded-lg space-y-1 text-[11.5px]">
                <div>
                  <span className="st-text-muted">Nama: </span>
                  <span className="font-semibold st-text-primary">
                    {pegawai.nama}
                  </span>
                </div>
                <div>
                  <span className="st-text-muted">NIP: </span>
                  <span className="font-mono-tabular font-semibold st-text-primary">
                    {hasNip ? pegawai.nip.trim() : '-'}
                  </span>
                </div>
                {jabatanUnit && (
                  <div>
                    <span className="st-text-muted">Jabatan / Unit Kerja: </span>
                    <span className="font-medium st-text-primary">
                      {jabatanUnit}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="px-4 sm:px-5 py-3 st-surface-muted border-t st-border flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={onCancel}
                className="min-h-[42px] px-4 py-2 text-xs font-medium st-text-secondary st-surface border st-border rounded-lg hover:opacity-90 whitespace-nowrap"
              >
                Batal / Periksa Lagi
              </button>
              <button
                type="button"
                onClick={() => onConfirmAsn(pegawai)}
                className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0B5D3B] hover:bg-[#09492E] rounded-lg transition-colors whitespace-nowrap"
              >
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span>Ya, Tetapkan sebagai ASN Kemenag (2/2)</span>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

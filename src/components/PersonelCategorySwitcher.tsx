import React from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { Pegawai, PersonelKategori } from '../types/surat';
import { PERSONEL_KATEGORI_META } from '../utils/personelHistory';

const KATEGORI_OPTIONS: PersonelKategori[] = [
  'ASN_KEMENAG',
  'NON_ASN_KEMENAG',
  'NON_KEMENAG',
];

interface PersonelCategoryTriggerProps {
  isOpen: boolean;
  onToggle: () => void;
  compact?: boolean;
  preventBlurOnMouseDown?: boolean;
}

export const PersonelCategoryTrigger: React.FC<
  PersonelCategoryTriggerProps
> = ({ isOpen, onToggle, compact = false, preventBlurOnMouseDown = false }) => {
  return (
    <button
      type="button"
      onMouseDown={
        preventBlurOnMouseDown ? (e) => e.preventDefault() : undefined
      }
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      aria-expanded={isOpen}
      aria-haspopup="menu"
      title="Ubah kategori personel (ASN Kemenag / Non-ASN Kemenag / Non-Kemenag)"
      className={`${
        compact ? 'px-2 py-1 text-[10px]' : 'min-h-[32px] px-2.5 py-1 text-[10.5px]'
      } inline-flex items-center gap-1 font-medium st-text-secondary st-surface border st-border rounded-md hover:opacity-90 whitespace-nowrap transition-colors ${
        isOpen ? 'ring-2 ring-[#0B5D3B]/25 border-[#0B5D3B]' : ''
      }`}
    >
      <span>Ubah Status</span>
      <ChevronDown
        className={`w-3 h-3 shrink-0 transition-transform ${
          isOpen ? 'rotate-180' : ''
        }`}
      />
    </button>
  );
};

interface PersonelCategoryMenuProps {
  pegawai: Pegawai;
  currentKategori: PersonelKategori;
  onSelectCategory: (nextKategori: PersonelKategori) => void;
  onClose: () => void;
  preventBlurOnMouseDown?: boolean;
}

export const PersonelCategoryMenu: React.FC<PersonelCategoryMenuProps> = ({
  pegawai,
  currentKategori,
  onSelectCategory,
  onClose,
  preventBlurOnMouseDown = false,
}) => {
  return (
    <div
      role="menu"
      aria-label={`Pilih kategori untuk ${pegawai.nama}`}
      onMouseDown={
        preventBlurOnMouseDown ? (e) => e.preventDefault() : undefined
      }
      onClick={(e) => e.stopPropagation()}
      className="mt-2 p-2 rounded-lg border st-border st-surface-muted flex flex-wrap items-center gap-1.5"
    >
      <span className="text-[10.5px] font-medium st-text-muted mr-0.5">
        Ubah kategori ke:
      </span>
      {KATEGORI_OPTIONS.map((katOpt) => {
        const meta = PERSONEL_KATEGORI_META[katOpt];
        const isCurrent = katOpt === currentKategori;
        return (
          <button
            key={katOpt}
            type="button"
            role="menuitemradio"
            aria-checked={isCurrent}
            disabled={isCurrent}
            onMouseDown={
              preventBlurOnMouseDown ? (e) => e.preventDefault() : undefined
            }
            onClick={() => {
              if (!isCurrent) {
                onSelectCategory(katOpt);
              }
              onClose();
            }}
            className={`inline-flex items-center gap-1 px-2 py-1 text-[10.5px] font-semibold rounded border transition-all whitespace-nowrap ${
              meta.badgeClass
            } ${
              isCurrent
                ? 'ring-2 ring-offset-1 ring-[#0B5D3B]/40 opacity-90 cursor-default'
                : 'hover:brightness-95 cursor-pointer'
            }`}
          >
            {isCurrent && <Check className="w-3 h-3 shrink-0" />}
            <span>{meta.label}</span>
          </button>
        );
      })}
    </div>
  );
};

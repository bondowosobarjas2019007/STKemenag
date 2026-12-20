import React, { useMemo, useState } from 'react';
import {
  Check,
  Search,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { useViewport } from '../contexts/ViewportContext';
import { Pegawai, PersonelKategori } from '../types/surat';
import {
  normalizeCleanNip,
  normalizeFullPersonelName,
  PERSONEL_KATEGORI_META,
  PersonelFilterTab,
} from '../utils/personelHistory';
import {
  PersonelCategoryMenu,
  PersonelCategoryTrigger,
} from './PersonelCategorySwitcher';

interface PegawaiDirectoryModalProps {
  isOpen: boolean;
  directory: Pegawai[];
  multiSelect: boolean;
  alreadySelectedNips: string[];
  alreadySelectedNames?: string[];
  onClose: () => void;
  onSelectSingle?: (pegawai: Pegawai) => void;
  onSelectMultiple?: (pegawaiList: Pegawai[]) => void;
  onChangeCategory?: (pegawai: Pegawai, nextKategori: PersonelKategori) => void;
  onDeleteLocalHistory?: (pegawai: Pegawai) => void;
  onRequestManualAdd?: (
    prefillNama?: string,
    defaultKategori?: PersonelKategori
  ) => void;
}

const FILTER_TABS: Array<{ id: PersonelFilterTab; label: string }> = [
  { id: 'ALL', label: 'Semua' },
  { id: 'ASN_KEMENAG', label: 'ASN Kemenag' },
  { id: 'NON_ASN_KEMENAG', label: 'Non-ASN Kemenag' },
  { id: 'NON_KEMENAG', label: 'Non-Kemenag' },
];

export const PegawaiDirectoryModal: React.FC<PegawaiDirectoryModalProps> = ({
  isOpen,
  directory,
  multiSelect,
  alreadySelectedNips,
  alreadySelectedNames = [],
  onClose,
  onSelectSingle,
  onSelectMultiple,
  onChangeCategory,
  onDeleteLocalHistory,
  onRequestManualAdd,
}) => {
  const { isMobileLayout, isForcedMobile } = useViewport();
  const [query, setQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<PersonelFilterTab>('ALL');
  const [checkedIds, setCheckedIds] = useState<string[]>([]);
  const [visibleLimit, setVisibleLimit] = useState(60);
  const [openCategoryMenuId, setOpenCategoryMenuId] = useState<string | null>(
    null
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<PersonelFilterTab, number> = {
      ALL: directory.length,
      ASN_KEMENAG: 0,
      NON_ASN_KEMENAG: 0,
      NON_KEMENAG: 0,
    };
    for (const p of directory) {
      const kat: PersonelKategori = p.kategori || 'ASN_KEMENAG';
      counts[kat] = (counts[kat] || 0) + 1;
    }
    return counts;
  }, [directory]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return directory.filter((p) => {
      const kat: PersonelKategori = p.kategori || 'ASN_KEMENAG';
      if (activeFilter !== 'ALL' && kat !== activeFilter) {
        return false;
      }
      if (!q) return true;
      return (
        p.nama.toLowerCase().includes(q) ||
        p.nip.toLowerCase().includes(q) ||
        p.jabatan.toLowerCase().includes(q) ||
        p.pangkatGolongan.toLowerCase().includes(q) ||
        (p.unitKerja || '').toLowerCase().includes(q)
      );
    });
  }, [activeFilter, directory, query]);

  const visibleItems = useMemo(
    () => filtered.slice(0, visibleLimit),
    [filtered, visibleLimit]
  );

  const selectedNipSet = useMemo(
    () =>
      new Set(
        alreadySelectedNips.map((n) => normalizeCleanNip(n)).filter(Boolean)
      ),
    [alreadySelectedNips]
  );
  const selectedNameSet = useMemo(
    () =>
      new Set(
        alreadySelectedNames
          .map((n) => normalizeFullPersonelName(n))
          .filter(Boolean)
      ),
    [alreadySelectedNames]
  );

  if (!isOpen) return null;

  const toggleId = (id: string) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleConfirmMultiple = () => {
    const selected = directory.filter((p) => checkedIds.includes(p.id));
    if (selected.length > 0 && onSelectMultiple) {
      onSelectMultiple(selected);
    }
    setCheckedIds([]);
    onClose();
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 no-print ${
        isMobileLayout ? 'p-0' : 'p-4'
      } ${isForcedMobile ? 'max-w-[430px] mx-auto' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="Direktori & Memori Personel"
    >
      <div
        className={`w-full st-surface flex flex-col ${
          isMobileLayout
            ? 'h-full max-h-none rounded-none border-0'
            : 'max-w-2xl border rounded-xl shadow-xl max-h-[85vh]'
        }`}
      >
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 border-b st-border shrink-0">
          <div className="min-w-0 pr-2">
            <h2 className="text-base font-semibold st-text-primary truncate">
              Pilih Personel (DUK, Riwayat Sheets &amp; Manual)
            </h2>
            <p className="text-xs st-text-muted mt-0.5">
              {multiSelect
                ? 'Centang satu atau beberapa personel (ASN Kemenag, Non-ASN Kemenag, atau Non-Kemenag).'
                : 'Klik personel untuk mengisi data secara otomatis.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center st-text-muted hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700/60 rounded-lg transition-colors shrink-0"
            aria-label="Tutup direktori"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-4 sm:px-5 py-3 border-b st-border st-surface-muted space-y-2.5 shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 st-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setVisibleLimit(60);
              }}
              placeholder="Cari nama, NIP, jabatan, atau asal instansi/unit kerja..."
              className="w-full min-h-[44px] pl-9 pr-3 py-2 text-sm st-input border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B5D3B]/20 focus:border-[#0B5D3B]"
              autoFocus={!isMobileLayout}
            />
          </div>

          <div
            className="flex flex-wrap items-center gap-1.5"
            role="tablist"
            aria-label="Filter kategori personel"
          >
            {FILTER_TABS.map((tab) => {
              const isActive = activeFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => {
                    setActiveFilter(tab.id);
                    setVisibleLimit(60);
                  }}
                  className={`min-h-[32px] inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold rounded-full border transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-[#0B5D3B] text-white border-[#0B5D3B]'
                      : 'st-surface st-text-secondary st-border hover:opacity-90'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`font-mono-tabular text-[10px] ${
                      isActive ? 'text-emerald-100' : 'st-text-muted'
                    }`}
                  >
                    ({categoryCounts[tab.id].toLocaleString('id-ID')})
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100 night:divide-amber-500/15 dark:divide-slate-700/70">
          {filtered.length === 0 ? (
            <div className="py-10 px-5 text-center space-y-3">
              <p className="text-sm st-text-muted">
                Tidak ada personel yang cocok dengan pencarian &ldquo;{query}
                &rdquo;
                {activeFilter !== 'ALL'
                  ? ` pada kategori ${
                      FILTER_TABS.find((t) => t.id === activeFilter)?.label
                    }`
                  : ''}
                .
              </p>
              {onRequestManualAdd && (
                <button
                  type="button"
                  onClick={() => {
                    const prefill = query.trim();
                    const kat: PersonelKategori =
                      activeFilter === 'ALL' ? 'NON_KEMENAG' : activeFilter;
                    onClose();
                    onRequestManualAdd(prefill, kat);
                  }}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0B5D3B] rounded-lg hover:bg-[#09492E] transition-colors"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  Input Manual {query.trim() ? `"${query.trim()}"` : 'Personel Baru'}
                </button>
              )}
            </div>
          ) : (
            <>
              {visibleItems.map((peg) => {
                const isChecked = checkedIds.includes(peg.id);
                const cleanNip = normalizeCleanNip(peg.nip);
                const fullName = normalizeFullPersonelName(peg.nama);
                const isAlreadyAdded =
                  (cleanNip && selectedNipSet.has(cleanNip)) ||
                  (fullName && selectedNameSet.has(fullName));
                const kat: PersonelKategori = peg.kategori || 'ASN_KEMENAG';
                const katMeta = PERSONEL_KATEGORI_META[kat];
                const isNonDukHistory =
                  peg.sumber !== 'duk' ||
                  Boolean(peg.manualOverride || peg.manualOverrideKategori) ||
                  kat !== 'ASN_KEMENAG';
                const isMenuOpen = openCategoryMenuId === peg.id;

                return (
                  <div
                    key={peg.id}
                    className={`px-4 sm:px-5 py-3 transition-colors hover:bg-slate-50 night:hover:bg-amber-500/15 dark:hover:bg-slate-800/60 ${
                      isChecked
                        ? 'bg-emerald-50/60 night:bg-emerald-500/16 dark:bg-emerald-950/40'
                        : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          if (multiSelect) {
                            toggleId(peg.id);
                          } else if (onSelectSingle) {
                            onSelectSingle(peg);
                            onClose();
                          }
                        }}
                        className="min-w-0 flex-1 text-left focus:outline-none"
                      >
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-sm font-semibold st-text-primary">
                            {peg.nama}
                          </span>
                          <span
                            className={`inline-flex items-center px-1.5 py-0.5 text-[10px] font-semibold rounded border whitespace-nowrap ${katMeta.badgeClass}`}
                          >
                            {katMeta.label}
                          </span>
                          {isAlreadyAdded && (
                            <span className="text-[11px] text-[#0B5D3B] night:text-emerald-300 dark:text-emerald-400 font-medium">
                              · Sudah di daftar
                            </span>
                          )}
                        </div>

                        <div className="text-xs st-text-secondary mt-1 line-clamp-2">
                          {peg.jabatan && peg.jabatan !== '-'
                            ? peg.jabatan
                            : peg.unitKerja || 'Jabatan / instansi belum diisi'}
                          {peg.unitKerja &&
                            peg.jabatan &&
                            !peg.jabatan
                              .toLowerCase()
                              .includes(peg.unitKerja.toLowerCase()) && (
                              <span className="st-text-muted">
                                {' '}
                                · {peg.unitKerja}
                              </span>
                            )}
                        </div>

                        <div className="text-[11px] st-text-muted mt-0.5 flex flex-wrap items-center gap-x-2">
                          <span className="font-mono-tabular">
                            NIP: {peg.nip && peg.nip !== '-' ? peg.nip : '-'}
                          </span>
                          {peg.pangkatGolongan && peg.pangkatGolongan !== '-' && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{peg.pangkatGolongan}</span>
                            </>
                          )}
                        </div>
                      </button>

                      <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
                        {isNonDukHistory && onChangeCategory && (
                          <PersonelCategoryTrigger
                            isOpen={isMenuOpen}
                            onToggle={() =>
                              setOpenCategoryMenuId((cur) =>
                                cur === peg.id ? null : peg.id
                              )
                            }
                          />
                        )}

                        {isNonDukHistory && onDeleteLocalHistory && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteLocalHistory(peg);
                            }}
                            title="Hapus dari riwayat lokal"
                            aria-label={`Hapus ${peg.nama} dari riwayat lokal`}
                            className="min-w-[32px] min-h-[32px] inline-flex items-center justify-center st-text-muted hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-md transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {multiSelect && (
                          <button
                            type="button"
                            onClick={() => toggleId(peg.id)}
                            aria-label={`Pilih ${peg.nama}`}
                            className={`w-6 h-6 rounded border flex items-center justify-center shrink-0 transition-colors ${
                              isChecked
                                ? 'bg-[#0B5D3B] border-[#0B5D3B] text-white'
                                : 'st-input'
                            }`}
                          >
                            {isChecked && <Check className="w-4 h-4" />}
                          </button>
                        )}
                      </div>
                    </div>

                    {isNonDukHistory && onChangeCategory && isMenuOpen && (
                      <PersonelCategoryMenu
                        pegawai={peg}
                        currentKategori={kat}
                        onSelectCategory={(nextKategori) =>
                          onChangeCategory(peg, nextKategori)
                        }
                        onClose={() => setOpenCategoryMenuId(null)}
                      />
                    )}
                  </div>
                );
              })}
              {filtered.length > visibleLimit && (
                <div className="p-3 text-center st-surface-muted">
                  <button
                    type="button"
                    onClick={() => setVisibleLimit((prev) => prev + 60)}
                    className="min-h-[44px] px-4 py-2 text-xs font-medium text-[#0B5D3B] night:text-emerald-300 dark:text-emerald-400 st-surface border rounded-lg hover:opacity-90 transition-colors"
                  >
                    Tampilkan lebih banyak ({filtered.length - visibleLimit} lagi)
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        <div className="px-4 sm:px-5 py-3 border-t st-border st-surface-muted flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs st-text-muted font-mono-tabular">
              {filtered.length.toLocaleString('id-ID')} personel tersedia
            </span>
            {onRequestManualAdd && (
              <button
                type="button"
                onClick={() => {
                  const prefill = query.trim();
                  const kat: PersonelKategori =
                    activeFilter === 'ALL' ? 'NON_ASN_KEMENAG' : activeFilter;
                  onClose();
                  onRequestManualAdd(prefill, kat);
                }}
                className="text-xs font-medium text-[#0B5D3B] night:text-emerald-300 dark:text-emerald-400 hover:underline inline-flex items-center gap-1"
              >
                <UserPlus className="w-3.5 h-3.5" />
                Input Manual Baru
              </button>
            )}
          </div>
          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={() => {
                setCheckedIds([]);
                onClose();
              }}
              className="min-h-[44px] px-4 py-2 text-xs font-medium st-text-secondary st-surface border rounded-lg hover:opacity-90 transition-colors whitespace-nowrap shrink-0"
            >
              Batal
            </button>
            {multiSelect && (
              <button
                type="button"
                disabled={checkedIds.length === 0}
                onClick={handleConfirmMultiple}
                className="min-h-[44px] px-4 py-2 text-xs font-medium text-white bg-[#0B5D3B] rounded-lg hover:bg-[#09492E] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
              >
                Tambahkan ({checkedIds.length})
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

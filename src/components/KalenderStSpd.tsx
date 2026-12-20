import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Briefcase,
  Calculator,
  Calendar as CalendarIcon,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FilePenLine,
  FileText,
  Info,
  MapPin,
  Plus,
  Search,
  Users,
  X,
} from 'lucide-react';
import {
  buildLiburAsnMap,
  LIBUR_ASN_DATA,
  LiburAsnEntry,
} from '../data/liburAsn';
import {
  resolveSuratTugasFromTrackedRow,
  TrackedSuratRow,
} from '../services/googleSheets';
import { ArsipSurat, Pegawai, SuratTugasData } from '../types/surat';
import {
  formatRentangTanggal,
  formatTanggalIndo,
  getNamaHariIndo,
  parseDateRange,
  toIsoDateString,
} from '../utils/dateFormat';
import { getMigrasiSuratDataset } from '../utils/migrasiSurat';
import { SavedSpdHistoryRecord } from './SpdAlreadyExistsModal';

type WorkMode = '5' | '6';
type SubViewTab = 'kalender' | 'simulator';
type EntrySourceLabel = 'Sheets' | 'Draft Lokal' | 'Migrasi 2026' | 'Riwayat SPD';

interface KalenderEntry {
  uid: string;
  jenis: 'ST' | 'SPD';
  source: EntrySourceLabel;
  idSurat: string;
  nomorSurat: string;
  dasarNomor: string;
  namaKegiatan: string;
  lokasiTujuan: string;
  tanggalMulai: string;
  tanggalSelesai: string;
  pegawaiList: Pegawai[];
  kriteria: SuratTugasData['kriteria'];
  draft: SuratTugasData;
  searchBlob: string;
}

export interface KalenderStSpdProps {
  arsipList: ArsipSurat[];
  sheetRows: TrackedSuratRow[];
  spdHistory: SavedSpdHistoryRecord[];
  initialYear?: number;
  isMobileLayout?: boolean;
  onOpenInEditor: (draft: SuratTugasData) => void;
  onCreateSuratOnDate?: (isoDate: string) => void;
}

const WORK_MODE_STORAGE_KEY = 'stkemenag_mode_hari_kerja';

const BULAN_NAMES = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const BULAN_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

function formatTanggalPendekIndo(isoDate: string): string {
  const match = (isoDate || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return formatTanggalIndo(isoDate);
  const day = Number(match[3]);
  const monthIdx = Number(match[2]) - 1;
  const year = match[1];
  return `${day} ${BULAN_SHORT[monthIdx] || match[2]} ${year}`;
}

const HARI_SHORT = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

function readInitialWorkMode(): WorkMode {
  try {
    const saved = localStorage.getItem(WORK_MODE_STORAGE_KEY);
    return saved === '6' ? '6' : '5';
  } catch {
    return '5';
  }
}

function makeLocalDateFromIso(iso: string): Date | null {
  const match = (iso || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const d = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  d.setHours(0, 0, 0, 0);
  if (
    d.getFullYear() !== Number(match[1]) ||
    d.getMonth() !== Number(match[2]) - 1 ||
    d.getDate() !== Number(match[3])
  ) {
    return null;
  }
  return d;
}

function isWeekendForMode(date: Date, workMode: WorkMode): boolean {
  const day = date.getDay(); // 0=Sun, 6=Sat
  return workMode === '5' ? day === 0 || day === 6 : day === 0;
}

function normalizeFingerprint(
  idSurat: string,
  namaKegiatan: string,
  tanggalMulai: string,
  tanggalSelesai: string,
  dasarNomor: string
): string {
  const cleanId = (idSurat || '').trim().toLowerCase();
  if (cleanId && !cleanId.startsWith('draft-')) return `id:${cleanId}`;
  return `keg:${(namaKegiatan || '').trim().toLowerCase()}|${tanggalMulai}|${tanggalSelesai}|${(dasarNomor || '').trim().toLowerCase()}`;
}

function buildSearchBlob(parts: Array<string | undefined>): string {
  return parts
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
}

function formatPegawaiSummary(entry: KalenderEntry): {
  label: string;
  isTerlampir: boolean;
} {
  if (entry.kriteria === 'terlampir' || entry.pegawaiList.length > 3) {
    return {
      label:
        entry.pegawaiList.length > 0
          ? `Terlampir (${entry.pegawaiList.length} pegawai)`
          : 'Terlampir',
      isTerlampir: true,
    };
  }
  if (entry.pegawaiList.length === 0) {
    return { label: 'Terlampir / Belum diisi', isTerlampir: true };
  }
  const names = entry.pegawaiList
    .map((p) => (p.nama || '').trim())
    .filter(Boolean);
  if (names.length === 0) {
    return { label: 'Belum tercantum', isTerlampir: false };
  }
  return { label: names.join(', '), isTerlampir: false };
}

function expandIsoDatesInRange(startIso: string, endIso: string): string[] {
  const range = parseDateRange(startIso, endIso || startIso);
  if (!range) return [];
  const dates: string[] = [];
  const cursor = new Date(range.start.getTime());
  const limit = 366; // Safety cap against malformed date typos
  let count = 0;
  while (cursor.getTime() <= range.end.getTime() && count < limit) {
    dates.push(toIsoDateString(cursor));
    cursor.setDate(cursor.getDate() + 1);
    count += 1;
  }
  return dates;
}

function buildSpdDraftFallback(
  record: SavedSpdHistoryRecord,
  arsipList: ArsipSurat[],
  migrasiMap: Map<string, SuratTugasData>
): SuratTugasData {
  const parentId = (record.parentIdSurat || '').trim();
  const fromArsip = arsipList.find((a) => (a.data.id || '').trim() === parentId)?.data;
  if (fromArsip) {
    return {
      ...fromArsip,
      pegawaiList: fromArsip.pegawaiList.map((p) => ({ ...p })),
    };
  }
  const fromMigrasi = migrasiMap.get(parentId);
  if (fromMigrasi) {
    return {
      ...fromMigrasi,
      pegawaiList: fromMigrasi.pegawaiList.map((p) => ({ ...p })),
    };
  }
  const spd = record.spd;
  return {
    id: parentId || `SPD-${record.tanggalMulai}`,
    kriteria:
      spd.pegawaiList.length > 3
        ? 'terlampir'
        : spd.pegawaiList.length >= 2
          ? 'tiga_orang'
          : 'sendiri',
    modeSrikandi: true,
    nomorSurat: record.nomorSuratInduk || '',
    tanggalNaskah: record.tanggalMulai || spd.tanggalBerangkat,
    kopVarian: 'whatsapp',
    dasarAsal: 'Riwayat SPD Tersimpan',
    dasarNomor: spd.nomorSpd || '',
    dasarTanggal: spd.tanggalSpd || record.tanggalMulai,
    namaKegiatan: record.namaKegiatan || spd.maksudPerjalanan || 'Perjalanan Dinas',
    menimbangCustom: '',
    gunakanMenimbangCustom: false,
    lokasiTujuan: spd.tujuanLengkap || spd.kotaTujuan || 'Jember',
    tanggalMulai: record.tanggalMulai || spd.tanggalBerangkat,
    tanggalSelesai: record.tanggalSelesai || spd.tanggalKembali || record.tanggalMulai,
    pegawaiList: spd.pegawaiList.map((p) => ({ ...p })),
    jabatanPenandatangan: 'Kepala Kantor',
    namaPenandatangan: spd.namaKepalaKantor || spd.ppkNama || 'Dr. SANTOSO, S.Ag, M.Pd.',
    statusSurat: 'Dari Riwayat SPD',
  };
}

function getSourceBadgeClass(source: EntrySourceLabel): string {
  switch (source) {
    case 'Sheets':
      return 'bg-sky-500/15 text-sky-800 border-sky-300/70 night:bg-sky-500/20 night:text-sky-200 night:border-sky-400/40 dark:bg-sky-500/20 dark:text-sky-200 dark:border-sky-400/35';
    case 'Draft Lokal':
      return 'bg-emerald-500/15 text-emerald-800 border-emerald-300/70 night:bg-emerald-500/20 night:text-emerald-200 night:border-emerald-400/40 dark:bg-emerald-500/20 dark:text-emerald-200 dark:border-emerald-400/35';
    case 'Riwayat SPD':
      return 'bg-amber-500/18 text-amber-900 border-amber-300/80 night:bg-amber-500/22 night:text-amber-200 night:border-amber-400/45 dark:bg-amber-500/20 dark:text-amber-200 dark:border-amber-400/40';
    default:
      return 'bg-slate-500/12 text-slate-700 border-slate-300/70 night:bg-amber-100/10 night:text-amber-100/85 night:border-amber-300/25 dark:bg-emerald-100/10 dark:text-emerald-100/85 dark:border-emerald-300/25';
  }
}

export const KalenderStSpd: React.FC<KalenderStSpdProps> = ({
  arsipList,
  sheetRows,
  spdHistory,
  initialYear,
  isMobileLayout = false,
  onOpenInEditor,
  onCreateSuratOnDate,
}) => {
  const todayIso = useMemo(() => toIsoDateString(new Date()), []);
  const defaultMonthDate = useMemo(() => {
    const now = new Date();
    const y = initialYear && initialYear >= 2020 && initialYear <= 2035 ? initialYear : now.getFullYear();
    return { year: y, month: now.getFullYear() === y ? now.getMonth() : 0 };
  }, [initialYear]);

  const [subView, setSubView] = useState<SubViewTab>('kalender');
  const [workMode, setWorkMode] = useState<WorkMode>(readInitialWorkMode);
  const [viewYear, setViewYear] = useState<number>(defaultMonthDate.year);
  const [viewMonth, setViewMonth] = useState<number>(defaultMonthDate.month);
  const [selectedDateIso, setSelectedDateIso] = useState<string>(() => {
    if (todayIso.startsWith(`${defaultMonthDate.year}-`)) return todayIso;
    return `${defaultMonthDate.year}-${String(defaultMonthDate.month + 1).padStart(2, '0')}-01`;
  });

  const [showLibur, setShowLibur] = useState<boolean>(true);
  const [showSt, setShowSt] = useState<boolean>(true);
  const [showSpd, setShowSpd] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Simulator state
  const [simStart, setSimStart] = useState<string>(todayIso);
  const [simEnd, setSimEnd] = useState<string>(() => {
    const d = makeLocalDateFromIso(todayIso) || new Date();
    d.setDate(d.getDate() + 4);
    return toIsoDateString(d);
  });

  useEffect(() => {
    try {
      localStorage.setItem(WORK_MODE_STORAGE_KEY, workMode);
    } catch {
      // ignore storage errors
    }
  }, [workMode]);

  const liburMap = useMemo(() => buildLiburAsnMap(LIBUR_ASN_DATA), []);

  // Merge all ST & SPD data sources cleanly without duplicates
  const allEntries = useMemo<KalenderEntry[]>(() => {
    const migrasiSeeds = getMigrasiSuratDataset('ST_2026');
    const migrasiById = new Map<string, SuratTugasData>();
    for (const m of migrasiSeeds) {
      migrasiById.set((m.id || '').trim(), m);
    }

    const entries: KalenderEntry[] = [];
    const seenStKeys = new Set<string>();
    const seenSpdKeys = new Set<string>();

    const registerSurat = (
      draft: SuratTugasData,
      source: EntrySourceLabel,
      uidPrefix: string,
      forceJenis?: 'ST' | 'SPD'
    ) => {
      const range = parseDateRange(draft.tanggalMulai, draft.tanggalSelesai || draft.tanggalMulai);
      if (!range) return;
      const startIso = toIsoDateString(range.start);
      const endIso = toIsoDateString(range.end);
      const idTrimmed = (draft.id || '').trim();
      const isSpd =
        forceJenis === 'SPD' ||
        idTrimmed.toUpperCase().startsWith('SPD-') ||
        (draft.statusSurat || '').toUpperCase().includes('SPD ONLY');
      const jenis: 'ST' | 'SPD' = isSpd ? 'SPD' : 'ST';

      const fp = normalizeFingerprint(
        idTrimmed,
        draft.namaKegiatan,
        startIso,
        endIso,
        draft.dasarNomor
      );
      const keySet = jenis === 'SPD' ? seenSpdKeys : seenStKeys;
      if (keySet.has(fp)) return;
      keySet.add(fp);

      const pegawaiBlob = draft.pegawaiList
        .map((p) => `${p.nama} ${p.nip} ${p.jabatan}`)
        .join(' ');
      const labelTerlampir =
        draft.kriteria === 'terlampir' || draft.pegawaiList.length === 0 ? 'terlampir' : '';

      entries.push({
        uid: `${uidPrefix}-${jenis}-${fp}`,
        jenis,
        source,
        idSurat: idTrimmed || '-',
        nomorSurat: (draft.nomorSurat || '').trim(),
        dasarNomor: (draft.dasarNomor || '').trim(),
        namaKegiatan: (draft.namaKegiatan || '').trim() || 'Surat Tugas Tanpa Judul',
        lokasiTujuan: (draft.lokasiTujuan || '').trim() || '-',
        tanggalMulai: startIso,
        tanggalSelesai: endIso,
        pegawaiList: draft.pegawaiList || [],
        kriteria: draft.kriteria,
        draft: {
          ...draft,
          tanggalMulai: startIso,
          tanggalSelesai: endIso,
          pegawaiList: (draft.pegawaiList || []).map((p) => ({ ...p })),
        },
        searchBlob: buildSearchBlob([
          idTrimmed,
          draft.nomorSurat,
          draft.dasarNomor,
          draft.dasarAsal,
          draft.namaKegiatan,
          draft.lokasiTujuan,
          pegawaiBlob,
          labelTerlampir,
        ]),
      });
    };

    // 1. Live Google Sheets rows (highest priority for editable fields)
    sheetRows.forEach((row, idx) => {
      const resolved = resolveSuratTugasFromTrackedRow(row);
      const isSpdRow =
        (row.idSurat || '').trim().toUpperCase().startsWith('SPD-') ||
        (row.kriteria || '').toUpperCase().includes('SPD');
      registerSurat(resolved, 'Sheets', `sheet-${idx}`, isSpdRow ? 'SPD' : 'ST');
    });

    // 2. Local drafts & saved archives (localStorage)
    arsipList.forEach((item, idx) => {
      const isMigrasi = item.id.startsWith('arsip-migrasi-');
      registerSurat(
        item.data,
        isMigrasi ? 'Migrasi 2026' : 'Draft Lokal',
        `arsip-${idx}`,
        'ST'
      );
    });

    // 3. Seed riwayat_st_2026.json fallback (guarantees visibility even if local arsip cleared)
    migrasiSeeds.forEach((seed, idx) => {
      registerSurat(seed, 'Migrasi 2026', `seed-${idx}`, 'ST');
    });

    // 4. Local SPD history records
    spdHistory.forEach((record, idx) => {
      const draft = buildSpdDraftFallback(record, arsipList, migrasiById);
      const startRaw = record.spd.tanggalBerangkat || record.tanggalMulai;
      const endRaw = record.spd.tanggalKembali || record.tanggalSelesai || startRaw;
      const range = parseDateRange(startRaw, endRaw);
      if (!range) return;
      const startIso = toIsoDateString(range.start);
      const endIso = toIsoDateString(range.end);
      const spdId = (record.spd.nomorSpd || record.parentIdSurat || `SPD-${idx}`).trim();
      const fp = `spd:${record.parentIdSurat || spdId}|${startIso}|${endIso}`;
      if (seenSpdKeys.has(fp)) return;
      seenSpdKeys.add(fp);

      const pegawaiBlob = record.spd.pegawaiList
        .map((p) => `${p.nama} ${p.nip} ${p.jabatan}`)
        .join(' ');
      const kegiatan =
        (record.namaKegiatan || record.spd.maksudPerjalanan || '').trim() ||
        'Perjalanan Dinas (SPD)';

      entries.push({
        uid: `spd-hist-${idx}-${fp}`,
        jenis: 'SPD',
        source: 'Riwayat SPD',
        idSurat: record.parentIdSurat || spdId,
        nomorSurat: (record.spd.nomorSpd || record.nomorSuratInduk || '').trim(),
        dasarNomor: (record.nomorSuratInduk || draft.dasarNomor || '').trim(),
        namaKegiatan: kegiatan,
        lokasiTujuan:
          (record.spd.tujuanLengkap || record.spd.kotaTujuan || draft.lokasiTujuan || '').trim() ||
          '-',
        tanggalMulai: startIso,
        tanggalSelesai: endIso,
        pegawaiList: record.spd.pegawaiList || [],
        kriteria:
          record.spd.pegawaiList.length > 3
            ? 'terlampir'
            : record.spd.pegawaiList.length >= 2
              ? 'tiga_orang'
              : 'sendiri',
        draft,
        searchBlob: buildSearchBlob([
          record.parentIdSurat,
          record.nomorSuratInduk,
          record.spd.nomorSpd,
          draft.dasarNomor,
          kegiatan,
          record.spd.tujuanLengkap,
          record.spd.kotaTujuan,
          pegawaiBlob,
        ]),
      });
    });

    return entries;
  }, [arsipList, sheetRows, spdHistory]);

  // Apply search + ST/SPD toggles
  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allEntries.filter((entry) => {
      if (entry.jenis === 'ST' && !showSt) return false;
      if (entry.jenis === 'SPD' && !showSpd) return false;
      if (q && !entry.searchBlob.includes(q)) return false;
      return true;
    });
  }, [allEntries, showSt, showSpd, searchQuery]);

  // Index filtered entries by ISO date
  const entriesByDate = useMemo(() => {
    const map = new Map<string, KalenderEntry[]>();
    for (const entry of filteredEntries) {
      const dates = expandIsoDatesInRange(entry.tanggalMulai, entry.tanggalSelesai);
      for (const iso of dates) {
        const list = map.get(iso);
        if (list) {
          list.push(entry);
        } else {
          map.set(iso, [entry]);
        }
      }
    }
    return map;
  }, [filteredEntries]);

  // Index ALL entries (unfiltered by search) for simulator overlap badge
  const allEntriesCountForSimulator = useMemo(() => {
    const range = parseDateRange(simStart, simEnd || simStart);
    if (!range) return { stCount: 0, spdCount: 0 };
    const sIso = toIsoDateString(range.start);
    const eIso = toIsoDateString(range.end);
    let stCount = 0;
    let spdCount = 0;
    for (const entry of allEntries) {
      if (entry.tanggalMulai <= eIso && entry.tanggalSelesai >= sIso) {
        if (entry.jenis === 'ST') stCount += 1;
        else spdCount += 1;
      }
    }
    return { stCount, spdCount };
  }, [allEntries, simStart, simEnd]);

  // Build Monday-first calendar grid cells for current viewYear & viewMonth
  const calendarCells = useMemo(() => {
    const firstOfMonth = new Date(viewYear, viewMonth, 1);
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const startOffset = (firstOfMonth.getDay() + 6) % 7; // Mon=0 ... Sun=6
    const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7;

    const cells: Array<{
      iso: string;
      dayNum: number;
      inCurrentMonth: boolean;
      date: Date;
    }> = [];

    for (let i = 0; i < totalCells; i += 1) {
      const d = new Date(viewYear, viewMonth, 1 - startOffset + i);
      d.setHours(0, 0, 0, 0);
      cells.push({
        iso: toIsoDateString(d),
        dayNum: d.getDate(),
        inCurrentMonth: d.getMonth() === viewMonth && d.getFullYear() === viewYear,
        date: d,
      });
    }
    return cells;
  }, [viewYear, viewMonth]);

  // Monthly statistics
  const monthlyStats = useMemo(() => {
    const monthPrefix = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-`;
    const stIds = new Set<string>();
    const spdIds = new Set<string>();
    let liburCount = 0;
    let cutiCount = 0;
    let conflictDays = 0;

    for (const cell of calendarCells) {
      if (!cell.inCurrentMonth) continue;
      const holidays = liburMap.get(cell.iso) || [];
      const hasLibur = holidays.some((h) => h.jenis === 'libur_nasional');
      const hasCuti = holidays.some((h) => h.jenis === 'cuti_bersama');
      if (hasLibur) liburCount += 1;
      if (hasCuti) cutiCount += 1;

      const dayEntries = entriesByDate.get(cell.iso) || [];
      for (const e of dayEntries) {
        if (e.jenis === 'ST') stIds.add(e.uid);
        else spdIds.add(e.uid);
      }
      if ((hasLibur || hasCuti) && dayEntries.length > 0) {
        conflictDays += 1;
      }
    }

    // Fallback check on prefix in case calendar starts differently (keeps lint clean)
    void monthPrefix;
    return {
      stCount: stIds.size,
      spdCount: spdIds.size,
      liburCount,
      cutiCount,
      conflictDays,
    };
  }, [calendarCells, entriesByDate, liburMap, viewYear, viewMonth]);

  // Selected date detail
  const selectedDateObj = useMemo(
    () => makeLocalDateFromIso(selectedDateIso) || new Date(),
    [selectedDateIso]
  );
  const selectedDayHolidays = useMemo(
    () => liburMap.get(selectedDateIso) || [],
    [liburMap, selectedDateIso]
  );
  const selectedDayEntries = useMemo(
    () => entriesByDate.get(selectedDateIso) || [],
    [entriesByDate, selectedDateIso]
  );
  const selectedIsWeekend = isWeekendForMode(selectedDateObj, workMode);
  const selectedHasHoliday = selectedDayHolidays.length > 0;

  // Working day simulator calculation
  const simResult = useMemo(() => {
    const startDate = makeLocalDateFromIso(simStart);
    const endDate = makeLocalDateFromIso(simEnd);
    if (!startDate || !endDate) {
      return null;
    }
    const [fromDate, toDate] =
      startDate.getTime() <= endDate.getTime()
        ? [startDate, endDate]
        : [endDate, startDate];

    let totalKalender = 0;
    let totalHariKerja = 0;
    let totalAkhirPekan = 0;
    let totalLiburNasional = 0;
    let totalLiburPadaHariKerja = 0;
    let totalCutiBersama = 0;
    let totalCutiPadaHariKerja = 0;
    const holidaysInRange: LiburAsnEntry[] = [];

    const cursor = new Date(fromDate.getTime());
    const maxDays = 731; // 2-year safety limit
    while (cursor.getTime() <= toDate.getTime() && totalKalender < maxDays) {
      const iso = toIsoDateString(cursor);
      const isWknd = isWeekendForMode(cursor, workMode);
      const dayHolidays = liburMap.get(iso) || [];
      const hasLiburNasional = dayHolidays.some((h) => h.jenis === 'libur_nasional');
      const hasCutiBersama = dayHolidays.some((h) => h.jenis === 'cuti_bersama');

      totalKalender += 1;
      if (isWknd) totalAkhirPekan += 1;
      if (hasLiburNasional) {
        totalLiburNasional += 1;
        if (!isWknd) totalLiburPadaHariKerja += 1;
      }
      if (hasCutiBersama) {
        totalCutiBersama += 1;
        if (!isWknd && !hasLiburNasional) totalCutiPadaHariKerja += 1;
      }
      if (!isWknd && !hasLiburNasional) {
        totalHariKerja += 1;
      }
      for (const h of dayHolidays) {
        holidaysInRange.push(h);
      }

      cursor.setDate(cursor.getDate() + 1);
    }

    return {
      fromIso: toIsoDateString(fromDate),
      toIso: toIsoDateString(toDate),
      totalKalender,
      totalHariKerja,
      totalAkhirPekan,
      totalLiburNasional,
      totalLiburPadaHariKerja,
      totalCutiBersama,
      totalCutiPadaHariKerja,
      holidaysInRange,
      truncated: totalKalender >= maxDays,
    };
  }, [simStart, simEnd, workMode, liburMap]);

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleJumpToday = () => {
    const now = new Date();
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
    setSelectedDateIso(toIsoDateString(now));
  };

  const handleSelectCell = (iso: string, inCurrentMonth: boolean, d: Date) => {
    setSelectedDateIso(iso);
    if (!inCurrentMonth) {
      setViewYear(d.getFullYear());
      setViewMonth(d.getMonth());
    }
  };

  const applySimPreset = (preset: '1w' | '2w' | 'month') => {
    if (preset === 'month') {
      const start = new Date(viewYear, viewMonth, 1);
      const end = new Date(viewYear, viewMonth + 1, 0);
      setSimStart(toIsoDateString(start));
      setSimEnd(toIsoDateString(end));
      return;
    }
    const base = makeLocalDateFromIso(selectedDateIso) || new Date();
    const end = new Date(base.getTime());
    end.setDate(end.getDate() + (preset === '1w' ? 6 : 13));
    setSimStart(toIsoDateString(base));
    setSimEnd(toIsoDateString(end));
  };

  return (
    <div className="flex flex-col w-full min-w-0 p-3.5 sm:p-5 gap-4 overflow-x-hidden">
      {/* TOP BAR: Sub-view switch & 5/6 Hari Kerja Mode Toggle */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="inline-flex flex-wrap items-center gap-1.5 p-1 rounded-2xl st-surface-muted border st-border self-start max-w-full">
          <button
            type="button"
            onClick={() => setSubView('kalender')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-2 transition-all whitespace-nowrap ${
              subView === 'kalender'
                ? 'bg-emerald-600 night:bg-amber-600 dark:bg-emerald-500 text-white shadow-md shadow-emerald-600/30 night:shadow-amber-600/35 dark:shadow-emerald-500/35'
                : 'st-text-secondary hover:st-text-primary'
            }`}
          >
            <CalendarDays className="w-4 h-4 shrink-0" />
            <span>Kalender Bulanan</span>
          </button>
          <button
            type="button"
            onClick={() => setSubView('simulator')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-2 transition-all whitespace-nowrap ${
              subView === 'simulator'
                ? 'bg-emerald-600 night:bg-amber-600 dark:bg-emerald-500 text-white shadow-md shadow-emerald-600/30 night:shadow-amber-600/35 dark:shadow-emerald-500/35'
                : 'st-text-secondary hover:st-text-primary'
            }`}
          >
            <Calculator className="w-4 h-4 shrink-0" />
            <span>Simulator Hari Kerja</span>
          </button>
        </div>

        {/* 5 Hari Kerja / 6 Hari Kerja Toggle */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold st-text-muted uppercase tracking-wide whitespace-nowrap">
            Mode Kerja:
          </span>
          <div className="inline-flex p-1 rounded-xl st-surface-muted border st-border max-w-full">
            <button
              type="button"
              aria-pressed={workMode === '5'}
              onClick={() => setWorkMode('5')}
              className={`min-h-[34px] px-2.5 sm:px-3 py-1 rounded-lg text-[11.5px] font-semibold transition-all whitespace-nowrap ${
                workMode === '5'
                  ? 'bg-emerald-700 night:bg-amber-600 dark:bg-emerald-500 text-white shadow-sm'
                  : 'st-text-secondary hover:st-text-primary'
              }`}
            >
              5 Hari Kerja (Kantor)
            </button>
            <button
              type="button"
              aria-pressed={workMode === '6'}
              onClick={() => setWorkMode('6')}
              className={`min-h-[34px] px-2.5 sm:px-3 py-1 rounded-lg text-[11.5px] font-semibold transition-all whitespace-nowrap ${
                workMode === '6'
                  ? 'bg-emerald-700 night:bg-amber-600 dark:bg-emerald-500 text-white shadow-sm'
                  : 'st-text-secondary hover:st-text-primary'
              }`}
            >
              6 Hari Kerja (Madrasah)
            </button>
          </div>
        </div>
      </div>

      {/* ================= VIEW 1: KALENDER BULANAN ================= */}
      {subView === 'kalender' ? (
        <div className="flex flex-col gap-4 min-w-0">
          {/* FILTER & SEARCH BAR */}
          <div className="rounded-2xl st-surface-muted border st-border p-3 flex flex-col xl:flex-row xl:items-center gap-3">
            {/* Toggle Chips */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                aria-pressed={showLibur}
                onClick={() => setShowLibur((v) => !v)}
                className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-semibold border inline-flex items-center gap-1.5 transition-all whitespace-nowrap ${
                  showLibur
                    ? 'bg-rose-500/14 border-rose-400/60 text-rose-700 night:bg-rose-500/20 night:border-rose-400/50 night:text-rose-200 dark:bg-rose-500/20 dark:border-rose-400/45 dark:text-rose-200'
                    : 'st-border st-text-muted opacity-70 hover:opacity-100'
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                <span>Tampilkan Libur ASN</span>
              </button>

              <button
                type="button"
                aria-pressed={showSt}
                onClick={() => setShowSt((v) => !v)}
                className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-semibold border inline-flex items-center gap-1.5 transition-all whitespace-nowrap ${
                  showSt
                    ? 'bg-emerald-500/14 border-emerald-400/60 text-emerald-800 night:bg-emerald-500/20 night:border-emerald-400/50 night:text-emerald-200 dark:bg-emerald-500/22 dark:border-emerald-400/50 dark:text-emerald-200'
                    : 'st-border st-text-muted opacity-70 hover:opacity-100'
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                <span>Tampilkan ST</span>
              </button>

              <button
                type="button"
                aria-pressed={showSpd}
                onClick={() => setShowSpd((v) => !v)}
                className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-semibold border inline-flex items-center gap-1.5 transition-all whitespace-nowrap ${
                  showSpd
                    ? 'bg-amber-500/16 border-amber-400/70 text-amber-900 night:bg-amber-500/24 night:border-amber-400/60 night:text-amber-200 dark:bg-amber-500/22 dark:border-amber-400/50 dark:text-amber-200'
                    : 'st-border st-text-muted opacity-70 hover:opacity-100'
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
                <span>Tampilkan SPD</span>
              </button>
            </div>

            {/* Search Input */}
            <div className="relative flex-1 min-w-0 xl:max-w-sm xl:ml-auto">
              <Search className="w-4 h-4 st-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari Nama / NIP / Kegiatan / Nomor Dasar..."
                aria-label="Cari riwayat ST dan SPD pada kalender"
                className="w-full min-h-[38px] pl-9 pr-8 py-1.5 text-xs st-input border rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/30 night:focus:ring-amber-500/35"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Hapus pencarian"
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full inline-flex items-center justify-center st-text-muted hover:st-text-primary hover:bg-black/5 dark:hover:bg-white/10"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* MONTHLY STATS STRIP */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
            <div className="rounded-2xl p-3 border st-border st-surface-muted min-w-0">
              <div className="text-[11px] font-medium st-text-muted truncate">
                Surat Tugas (ST)
              </div>
              <div className="font-display text-lg font-extrabold text-emerald-700 night:text-emerald-300 dark:text-emerald-400 font-mono-tabular mt-0.5">
                {monthlyStats.stCount}
              </div>
            </div>
            <div className="rounded-2xl p-3 border st-border st-surface-muted min-w-0">
              <div className="text-[11px] font-medium st-text-muted truncate">
                SPD Tercatat
              </div>
              <div className="font-display text-lg font-extrabold text-amber-700 night:text-amber-300 dark:text-amber-400 font-mono-tabular mt-0.5">
                {monthlyStats.spdCount}
              </div>
            </div>
            <div className="rounded-2xl p-3 border st-border st-surface-muted min-w-0">
              <div className="text-[11px] font-medium st-text-muted truncate">
                Libur Nasional
              </div>
              <div className="font-display text-lg font-extrabold text-rose-600 night:text-rose-300 dark:text-rose-400 font-mono-tabular mt-0.5">
                {monthlyStats.liburCount}
              </div>
            </div>
            <div className="rounded-2xl p-3 border st-border st-surface-muted min-w-0">
              <div className="text-[11px] font-medium st-text-muted truncate">
                Cuti Bersama ASN
              </div>
              <div className="font-display text-lg font-extrabold text-amber-600 night:text-amber-300 dark:text-amber-300 font-mono-tabular mt-0.5">
                {monthlyStats.cutiCount}
              </div>
            </div>
            <div className="col-span-2 sm:col-span-1 rounded-2xl p-3 border st-border st-surface-muted min-w-0">
              <div className="text-[11px] font-medium st-text-muted truncate">
                ST/SPD di Libur
              </div>
              <div className="font-display text-lg font-extrabold text-orange-600 night:text-orange-300 dark:text-orange-400 font-mono-tabular mt-0.5 flex items-center gap-1.5">
                <span>{monthlyStats.conflictDays}</span>
                {monthlyStats.conflictDays > 0 && (
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                )}
              </div>
            </div>
          </div>

          {/* MAIN SPLIT: CALENDAR GRID (LEFT) + DETAIL PANEL (RIGHT / BELOW ON MOBILE) */}
          <div
            className={`grid gap-4 min-w-0 ${
              isMobileLayout ? 'grid-cols-1' : 'grid-cols-1 xl:grid-cols-[minmax(0,1fr)_360px]'
            }`}
          >
            {/* CALENDAR CARD */}
            <section className="rounded-3xl border st-border st-surface-muted p-3 sm:p-4 min-w-0 flex flex-col gap-3">
              {/* Month / Year Navigation */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <button
                    type="button"
                    onClick={handlePrevMonth}
                    aria-label="Bulan sebelumnya"
                    className="w-9 h-9 rounded-xl border st-border st-input inline-flex items-center justify-center hover:bg-emerald-500/10 night:hover:bg-amber-500/15 shrink-0"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>

                  <select
                    value={viewMonth}
                    onChange={(e) => setViewMonth(Number(e.target.value))}
                    aria-label="Pilih bulan"
                    className="min-h-[36px] px-2.5 py-1 text-xs sm:text-sm font-bold st-input border rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                  >
                    {BULAN_NAMES.map((name, idx) => (
                      <option key={name} value={idx}>
                        {name}
                      </option>
                    ))}
                  </select>

                  <select
                    value={viewYear}
                    onChange={(e) => setViewYear(Number(e.target.value))}
                    aria-label="Pilih tahun"
                    className="min-h-[36px] px-2.5 py-1 text-xs sm:text-sm font-bold font-mono-tabular st-input border rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                  >
                    {[2024, 2025, 2026, 2027, 2028].map((yr) => (
                      <option key={yr} value={yr}>
                        {yr}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={handleNextMonth}
                    aria-label="Bulan berikutnya"
                    className="w-9 h-9 rounded-xl border st-border st-input inline-flex items-center justify-center hover:bg-emerald-500/10 night:hover:bg-amber-500/15 shrink-0"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleJumpToday}
                  className="min-h-[34px] px-3 py-1 rounded-xl border border-emerald-400/50 night:border-amber-400/50 bg-emerald-500/12 night:bg-amber-500/18 text-emerald-800 night:text-amber-200 dark:text-emerald-200 text-xs font-semibold hover:bg-emerald-500/20 transition-colors whitespace-nowrap"
                >
                  Hari Ini
                </button>
              </div>

              {/* Weekday Headers */}
              <div className="grid grid-cols-7 gap-1 sm:gap-1.5 text-center">
                {HARI_SHORT.map((hari, idx) => {
                  const isWkndCol = workMode === '5' ? idx >= 5 : idx === 6;
                  return (
                    <div
                      key={hari}
                      className={`py-1.5 text-[11px] font-bold uppercase tracking-wide rounded-lg ${
                        isWkndCol
                          ? 'text-rose-600/80 night:text-rose-300/80 dark:text-rose-300/75'
                          : 'st-text-muted'
                      }`}
                    >
                      {hari}
                    </div>
                  );
                })}
              </div>

              {/* Calendar Day Grid */}
              <div className="grid grid-cols-7 gap-1 sm:gap-1.5 min-w-0">
                {calendarCells.map((cell) => {
                  const holidays = showLibur ? liburMap.get(cell.iso) || [] : [];
                  const allHolidays = liburMap.get(cell.iso) || [];
                  const hasLiburNasional = holidays.some((h) => h.jenis === 'libur_nasional');
                  const hasCutiBersama = holidays.some((h) => h.jenis === 'cuti_bersama');
                  const hasAnyHoliday = allHolidays.length > 0;
                  const isWknd = isWeekendForMode(cell.date, workMode);

                  const dayEntries = entriesByDate.get(cell.iso) || [];
                  const stCount = dayEntries.filter((e) => e.jenis === 'ST').length;
                  const spdCount = dayEntries.filter((e) => e.jenis === 'SPD').length;
                  const hasConflict = hasAnyHoliday && dayEntries.length > 0;
                  const isSelected = selectedDateIso === cell.iso;
                  const isToday = todayIso === cell.iso;

                  let cellBg =
                    'bg-white/75 night:bg-[#23160d]/70 dark:bg-[#0d261e]/68 border-slate-200/70 night:border-amber-500/16 dark:border-emerald-500/18';

                  if (hasLiburNasional) {
                    cellBg =
                      'bg-rose-50/90 night:bg-rose-950/45 dark:bg-rose-950/40 border-rose-300/75 night:border-rose-500/40 dark:border-rose-500/35';
                  } else if (hasCutiBersama) {
                    cellBg =
                      'bg-amber-50/95 night:bg-amber-950/50 dark:bg-amber-950/38 border-amber-300/80 night:border-amber-500/45 dark:border-amber-500/35';
                  } else if (isWknd) {
                    cellBg =
                      'bg-slate-200/55 night:bg-black/30 dark:bg-black/28 border-slate-200/60 night:border-amber-500/10 dark:border-emerald-500/10';
                  }

                  const selectedRing = isSelected
                    ? 'cal-cell-selected'
                    : isToday
                      ? 'ring-1.5 ring-emerald-500/70 night:ring-amber-400/70 dark:ring-emerald-400/70'
                      : '';

                  return (
                    <button
                      key={cell.iso}
                      type="button"
                      onClick={() =>
                        handleSelectCell(cell.iso, cell.inCurrentMonth, cell.date)
                      }
                      aria-label={`${getNamaHariIndo(cell.iso)}, ${formatTanggalIndo(cell.iso)}${
                        stCount ? `, ${stCount} ST` : ''
                      }${spdCount ? `, ${spdCount} SPD` : ''}${
                        hasAnyHoliday ? `, ${allHolidays.map((h) => h.nama).join(', ')}` : ''
                      }`}
                      className={`group relative rounded-xl sm:rounded-2xl border p-1 sm:p-1.5 min-h-[64px] sm:min-h-[82px] flex flex-col justify-between text-left transition-all duration-150 min-w-0 hover:border-emerald-400 night:hover:border-amber-400 dark:hover:border-emerald-400 ${cellBg} ${selectedRing} ${
                        !cell.inCurrentMonth ? 'opacity-45' : ''
                      }`}
                    >
                      {/* Top row: Day number + holiday dot / conflict warning */}
                      <div className="flex items-start justify-between gap-0.5 w-full min-w-0">
                        <span
                          className={`text-[11px] sm:text-xs font-bold font-mono-tabular leading-none px-1 py-0.5 rounded-md ${
                            isToday
                              ? 'bg-emerald-600 night:bg-amber-500 dark:bg-emerald-500 text-white'
                              : hasLiburNasional
                                ? 'text-rose-700 night:text-rose-200 dark:text-rose-300'
                                : hasCutiBersama
                                  ? 'text-amber-800 night:text-amber-200 dark:text-amber-300'
                                  : isWknd
                                    ? 'text-slate-500 night:text-amber-200/55 dark:text-emerald-200/50'
                                    : 'st-text-primary'
                          }`}
                        >
                          {cell.dayNum}
                        </span>

                        <div className="flex items-center gap-0.5 shrink-0">
                          {hasConflict && (
                            <span
                              title="Penugasan jatuh pada Hari Libur Nasional / Cuti Bersama"
                              className="inline-flex items-center justify-center text-orange-600 night:text-amber-300 dark:text-amber-400"
                            >
                              <AlertTriangle className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                            </span>
                          )}
                          {!hasConflict && hasLiburNasional && (
                            <span
                              className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-rose-500 shrink-0"
                              title={holidays
                                .filter((h) => h.jenis === 'libur_nasional')
                                .map((h) => h.nama)
                                .join(', ')}
                            />
                          )}
                          {!hasConflict && !hasLiburNasional && hasCutiBersama && (
                            <span
                              className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-amber-500 shrink-0"
                              title={holidays
                                .filter((h) => h.jenis === 'cuti_bersama')
                                .map((h) => h.nama)
                                .join(', ')}
                            />
                          )}
                        </div>
                      </div>

                      {/* Middle holiday label (desktop only, truncated cleanly) */}
                      {holidays.length > 0 && (
                        <div
                          className={`hidden sm:block text-[9.5px] leading-tight font-medium truncate w-full ${
                            hasLiburNasional
                              ? 'text-rose-700 night:text-rose-200 dark:text-rose-300'
                              : 'text-amber-800 night:text-amber-200 dark:text-amber-300'
                          }`}
                          title={holidays.map((h) => h.nama).join(' • ')}
                        >
                          {holidays[0].nama}
                        </div>
                      )}

                      {/* Bottom row: ST & SPD badges */}
                      <div className="flex flex-wrap items-center gap-0.5 sm:gap-1 mt-auto w-full min-w-0">
                        {stCount > 0 && (
                          <span className="inline-flex items-center px-1 sm:px-1.5 py-0.5 rounded-md text-[9px] sm:text-[10px] font-bold font-mono-tabular leading-none bg-emerald-600/90 night:bg-emerald-600/90 dark:bg-emerald-500/90 text-white shadow-xs">
                            <span className="hidden sm:inline mr-0.5">ST</span>
                            <span className="sm:hidden">S</span>
                            {stCount}
                          </span>
                        )}
                        {spdCount > 0 && (
                          <span className="inline-flex items-center px-1 sm:px-1.5 py-0.5 rounded-md text-[9px] sm:text-[10px] font-bold font-mono-tabular leading-none bg-amber-500/95 night:bg-amber-500 dark:bg-amber-500/90 text-white shadow-xs">
                            <span className="hidden sm:inline mr-0.5">SPD</span>
                            <span className="sm:hidden">P</span>
                            {spdCount}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Legend */}
              <div className="pt-2 border-t st-border flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] st-text-secondary">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-rose-200 border border-rose-400" />
                  <span>Libur Nasional</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-amber-200 border border-amber-400" />
                  <span>Cuti Bersama ASN</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-slate-300/70 dark:bg-slate-600/60" />
                  <span>Akhir Pekan ({workMode === '5' ? 'Sab–Min' : 'Min'})</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="px-1.5 py-0.5 rounded text-[9.5px] font-bold bg-emerald-600 text-white leading-none">
                    ST
                  </span>
                  <span>Surat Tugas</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="px-1.5 py-0.5 rounded text-[9.5px] font-bold bg-amber-500 text-white leading-none">
                    SPD
                  </span>
                  <span>SPD Tersimpan</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-orange-500" />
                  <span>ST/SPD di Libur/Cuti</span>
                </span>
              </div>
              <div className="flex items-start gap-1.5 text-[10.5px] st-text-muted">
                <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-emerald-600 night:text-amber-400" />
                <span>
                  Data hari libur keagamaan &amp; cuti bersama ASN 2026–2027 memuat catatan perkiraan; selalu cocokkan dengan SKB 3 Menteri terbaru.
                </span>
              </div>
            </section>

            {/* RIGHT DETAIL PANEL */}
            <aside className="rounded-3xl border st-border st-surface-muted p-4 min-w-0 flex flex-col xl:max-h-[calc(100vh-13rem)] xl:overflow-y-auto">
              <div
                key={selectedDateIso}
                className="cal-detail-enter flex flex-col gap-3.5 min-w-0"
              >
                {/* Selected Date Header */}
                <div className="pb-3 border-b st-border">
                  <div className="flex items-center gap-2 text-emerald-700 night:text-amber-300 dark:text-emerald-400 text-[11px] font-semibold uppercase tracking-wide">
                    <CalendarIcon className="w-3.5 h-3.5 shrink-0" />
                    <span>Detail Tanggal</span>
                  </div>
                  <h2 className="font-display text-base sm:text-lg font-bold st-text-primary mt-1 leading-snug">
                    {getNamaHariIndo(selectedDateIso)}, {formatTanggalIndo(selectedDateIso)}
                  </h2>
                  <div className="flex flex-wrap items-center gap-1.5 mt-2">
                    {selectedDayHolidays.some((h) => h.jenis === 'libur_nasional') ? (
                      <span className="px-2 py-0.5 rounded-lg text-[10.5px] font-bold bg-rose-500/15 text-rose-700 night:text-rose-200 dark:text-rose-300 border border-rose-300/70 dark:border-rose-500/40">
                        Hari Libur Nasional
                      </span>
                    ) : selectedDayHolidays.some((h) => h.jenis === 'cuti_bersama') ? (
                      <span className="px-2 py-0.5 rounded-lg text-[10.5px] font-bold bg-amber-500/18 text-amber-800 night:text-amber-200 dark:text-amber-300 border border-amber-300/70 dark:border-amber-500/40">
                        Cuti Bersama ASN
                      </span>
                    ) : selectedIsWeekend ? (
                      <span className="px-2 py-0.5 rounded-lg text-[10.5px] font-semibold bg-slate-500/14 st-text-secondary border st-border">
                        Akhir Pekan ({workMode === '5' ? 'Mode 5 Hari Kerja' : 'Mode 6 Hari Kerja'})
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-lg text-[10.5px] font-semibold bg-emerald-500/15 text-emerald-800 night:text-emerald-200 dark:text-emerald-300 border border-emerald-300/70 dark:border-emerald-500/40 inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" />
                        Hari Kerja Efektif
                      </span>
                    )}
                  </div>

                  {/* Primary Action CTA: Create ST on Selected Date */}
                  {onCreateSuratOnDate && (
                    <button
                      type="button"
                      onClick={() => onCreateSuratOnDate(selectedDateIso)}
                      className="cal-cta-shimmer mt-3 w-full min-h-[42px] px-3.5 py-2 rounded-2xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Plus className="w-4 h-4 shrink-0" />
                      <span className="flex flex-col items-start leading-tight text-left">
                        <span>Buat Surat Tugas di Tanggal Ini</span>
                        <span className="text-[10.5px] font-medium text-white/90 font-mono-tabular">
                          {formatTanggalPendekIndo(selectedDateIso)}
                        </span>
                      </span>
                    </button>
                  )}
                </div>

                {/* Holiday Info Cards */}
                {selectedDayHolidays.length > 0 && (
                  <div className="space-y-2">
                    {selectedDayHolidays.map((h) => {
                      const isLibur = h.jenis === 'libur_nasional';
                      return (
                        <div
                          key={`${h.tanggal}-${h.nama}`}
                          className={`rounded-2xl p-3 border text-xs ${
                            isLibur
                              ? 'bg-rose-50/85 night:bg-rose-950/45 dark:bg-rose-950/40 border-rose-300/80 night:border-rose-500/40 text-rose-900 night:text-rose-100 dark:text-rose-100'
                              : 'bg-amber-50/90 night:bg-amber-950/50 dark:bg-amber-950/40 border-amber-300/80 night:border-amber-500/45 text-amber-950 night:text-amber-100 dark:text-amber-100'
                          }`}
                        >
                          <div className="font-bold leading-snug">{h.nama}</div>
                          <div className="text-[11px] opacity-85 mt-0.5">
                            {isLibur ? 'Hari Libur Nasional' : 'Cuti Bersama ASN'}
                            {h.keterangan ? ` · ${h.keterangan}` : ''}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* ST & SPD Entries List */}
                <div className="flex flex-col gap-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold st-text-primary">
                      Daftar ST &amp; SPD ({selectedDayEntries.length})
                    </span>
                    {selectedHasHoliday && selectedDayEntries.length > 0 && (
                      <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-orange-600 night:text-amber-300 dark:text-amber-400">
                        <AlertTriangle className="w-3 h-3" />
                        Bentrok Libur
                      </span>
                    )}
                  </div>

                  {selectedDayEntries.length === 0 ? (
                    <div className="rounded-2xl border border-dashed st-border p-5 text-center space-y-1.5">
                      <CalendarDays className="w-7 h-7 mx-auto st-text-muted opacity-55" />
                      <div className="text-xs font-semibold st-text-secondary">
                        Tidak ada penugasan pada tanggal ini
                      </div>
                      <p className="text-[11px] st-text-muted leading-relaxed">
                        {searchQuery
                          ? 'Coba hapus atau ubah kata kunci pencarian untuk melihat surat lain.'
                          : 'Pilih tanggal lain atau gunakan tombol di atas untuk membuat surat baru.'}
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {selectedDayEntries.map((entry) => {
                        const pegInfo = formatPegawaiSummary(entry);
                        const isSpd = entry.jenis === 'SPD';
                        return (
                          <div
                            key={entry.uid}
                            className="rounded-2xl border st-border bg-white/85 night:bg-[#1f140d]/90 dark:bg-[#0a211a]/88 p-3 space-y-2 shadow-xs"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-1.5">
                              <div className="flex items-center gap-1.5">
                                <span
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold ${
                                    isSpd
                                      ? 'bg-amber-500 text-white'
                                      : 'bg-emerald-600 dark:bg-emerald-500 text-white'
                                  }`}
                                >
                                  {isSpd ? (
                                    <Briefcase className="w-2.5 h-2.5" />
                                  ) : (
                                    <FileText className="w-2.5 h-2.5" />
                                  )}
                                  {entry.jenis}
                                </span>
                                <span
                                  className={`px-1.5 py-0.5 rounded-md text-[10px] font-semibold border ${getSourceBadgeClass(
                                    entry.source
                                  )}`}
                                >
                                  {entry.source}
                                </span>
                              </div>
                              {selectedHasHoliday && (
                                <span
                                  title="Jatuh pada hari libur nasional / cuti bersama"
                                  className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-orange-600 night:text-amber-300 dark:text-amber-400"
                                >
                                  <AlertTriangle className="w-3 h-3" />
                                  Libur
                                </span>
                              )}
                            </div>

                            <div className="text-xs font-bold st-text-primary leading-snug break-words">
                              {entry.namaKegiatan}
                            </div>

                            <div className="space-y-1 text-[11px] st-text-secondary">
                              <div className="flex items-start gap-1.5 min-w-0">
                                <Users className="w-3.5 h-3.5 shrink-0 mt-0.5 st-text-muted" />
                                <span className="break-words min-w-0">
                                  <span
                                    className={
                                      pegInfo.isTerlampir
                                        ? 'font-semibold text-emerald-700 night:text-amber-200 dark:text-emerald-300'
                                        : 'font-medium'
                                    }
                                  >
                                    {pegInfo.label}
                                  </span>
                                </span>
                              </div>

                              <div className="flex items-start gap-1.5 min-w-0">
                                <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5 st-text-muted" />
                                <span className="break-words min-w-0">
                                  {entry.lokasiTujuan}
                                </span>
                              </div>

                              <div className="flex items-start gap-1.5 min-w-0">
                                <CalendarIcon className="w-3.5 h-3.5 shrink-0 mt-0.5 st-text-muted" />
                                <span className="font-mono-tabular text-[10.5px]">
                                  {formatRentangTanggal(
                                    entry.tanggalMulai,
                                    entry.tanggalSelesai
                                  )}
                                </span>
                              </div>

                              <div className="text-[10.5px] st-text-muted font-mono-tabular break-words pt-0.5">
                                No. Dasar:{' '}
                                <span className="st-text-secondary font-medium">
                                  {entry.dasarNomor || entry.nomorSurat || 'Belum bernomor'}
                                </span>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => onOpenInEditor(entry.draft)}
                              className="w-full min-h-[34px] px-3 py-1.5 rounded-xl bg-emerald-600/12 hover:bg-emerald-600 hover:text-white night:bg-amber-500/20 night:hover:bg-amber-600 night:text-amber-100 night:hover:text-white dark:bg-emerald-500/20 dark:hover:bg-emerald-500 dark:text-emerald-200 dark:hover:text-white text-emerald-800 border border-emerald-400/45 night:border-amber-400/45 dark:border-emerald-400/45 text-[11.5px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                            >
                              <FilePenLine className="w-3.5 h-3.5 shrink-0" />
                              <span>Buka di Editor</span>
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </aside>
          </div>
        </div>
      ) : (
        /* ================= VIEW 2: SIMULATOR HITUNG HARI KERJA ================= */
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)] gap-4 min-w-0">
          {/* Input Card */}
          <section className="rounded-3xl border st-border st-surface-muted p-4 sm:p-5 space-y-4">
            <div>
              <div className="flex items-center gap-2 text-emerald-700 night:text-amber-300 dark:text-emerald-400 text-xs font-bold uppercase tracking-wide">
                <Calculator className="w-4 h-4 shrink-0" />
                <span>Simulator Hari Kerja</span>
              </div>
              <p className="text-xs st-text-muted mt-1 leading-relaxed">
                Hitung jumlah hari kalender dan hari kerja efektif dengan mengecualikan akhir pekan sesuai mode{' '}
                <strong className="st-text-primary">
                  {workMode === '5' ? '5 Hari Kerja (Kantor)' : '6 Hari Kerja (Madrasah)'}
                </strong>{' '}
                serta Hari Libur Nasional.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold st-text-secondary mb-1.5">
                  Tanggal Mulai
                </label>
                <input
                  type="date"
                  value={simStart}
                  onChange={(e) => setSimStart(e.target.value)}
                  className="w-full min-h-[40px] px-3 py-2 text-xs font-mono-tabular st-input border rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/30 night:focus:ring-amber-500/35"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold st-text-secondary mb-1.5">
                  Tanggal Selesai
                </label>
                <input
                  type="date"
                  value={simEnd}
                  onChange={(e) => setSimEnd(e.target.value)}
                  className="w-full min-h-[40px] px-3 py-2 text-xs font-mono-tabular st-input border rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/30 night:focus:ring-amber-500/35"
                />
              </div>
            </div>

            {/* Quick Presets */}
            <div className="space-y-1.5">
              <span className="text-[11px] font-semibold st-text-muted uppercase tracking-wide">
                Pintasan Rentang
              </span>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => applySimPreset('1w')}
                  className="min-h-[34px] px-3 py-1 rounded-xl border st-border bg-white/75 night:bg-[#23160d]/70 dark:bg-[#0d261e]/70 text-xs font-semibold st-text-primary hover:border-emerald-400 night:hover:border-amber-400 transition-colors"
                >
                  7 Hari
                </button>
                <button
                  type="button"
                  onClick={() => applySimPreset('2w')}
                  className="min-h-[34px] px-3 py-1 rounded-xl border st-border bg-white/75 night:bg-[#23160d]/70 dark:bg-[#0d261e]/70 text-xs font-semibold st-text-primary hover:border-emerald-400 night:hover:border-amber-400 transition-colors"
                >
                  14 Hari
                </button>
                <button
                  type="button"
                  onClick={() => applySimPreset('month')}
                  className="min-h-[34px] px-3 py-1 rounded-xl border st-border bg-white/75 night:bg-[#23160d]/70 dark:bg-[#0d261e]/70 text-xs font-semibold st-text-primary hover:border-emerald-400 night:hover:border-amber-400 transition-colors"
                >
                  Bulan {BULAN_NAMES[viewMonth]} {viewYear}
                </button>
              </div>
            </div>

            {/* Overlap summary with existing ST/SPD */}
            <div className="rounded-2xl border st-border bg-white/65 night:bg-[#1f140d]/70 dark:bg-[#0a211a]/70 p-3 flex items-start gap-2.5 text-xs">
              <Info className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600 night:text-amber-400 dark:text-emerald-400" />
              <div className="space-y-0.5">
                <div className="font-semibold st-text-primary">
                  Riwayat Penugasan di Rentang Ini
                </div>
                <div className="text-[11px] st-text-secondary">
                  Tercatat <strong>{allEntriesCountForSimulator.stCount} ST</strong> dan{' '}
                  <strong>{allEntriesCountForSimulator.spdCount} SPD</strong> yang beririsan
                  dengan tanggal pilihan.
                </div>
              </div>
            </div>
          </section>

          {/* Results Card */}
          <section className="rounded-3xl border st-border st-surface-muted p-4 sm:p-5 space-y-4 min-w-0">
            {simResult ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b st-border">
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wide st-text-muted">
                      Hasil Perhitungan
                    </div>
                    <div className="text-sm font-bold st-text-primary mt-0.5">
                      {formatRentangTanggal(simResult.fromIso, simResult.toIso)}
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-xl text-[11px] font-semibold bg-emerald-500/15 night:bg-amber-500/20 text-emerald-800 night:text-amber-200 dark:text-emerald-200 border border-emerald-300/70 night:border-amber-400/45 dark:border-emerald-400/45">
                    {workMode === '5' ? '5 Hari Kerja' : '6 Hari Kerja'}
                  </span>
                </div>

                {/* Big KPI Row */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-2xl p-4 border border-emerald-300/80 night:border-amber-400/45 dark:border-emerald-500/45 bg-gradient-to-br from-emerald-600 to-emerald-700 night:from-amber-600 night:to-orange-700 dark:from-emerald-600 dark:to-emerald-700 text-white shadow-lg shadow-emerald-600/20 night:shadow-amber-600/25">
                    <div className="text-xs font-medium text-white/85">
                      Total Hari Kerja Efektif
                    </div>
                    <div className="font-display text-3xl font-extrabold font-mono-tabular mt-1">
                      {simResult.totalHariKerja}
                      <span className="text-sm font-semibold ml-1.5 text-white/85">
                        hari
                      </span>
                    </div>
                    <div className="text-[10.5px] text-white/80 mt-1">
                      Akhir pekan ({workMode === '5' ? 'Sab–Min' : 'Min'}) &amp; Libur Nasional dikecualikan
                    </div>
                  </div>

                  <div className="rounded-2xl p-4 border st-border bg-white/85 night:bg-[#1f140d]/85 dark:bg-[#0a211a]/85">
                    <div className="text-xs font-medium st-text-muted">
                      Total Hari Kalender
                    </div>
                    <div className="font-display text-3xl font-extrabold font-mono-tabular st-text-primary mt-1">
                      {simResult.totalKalender}
                      <span className="text-sm font-semibold ml-1.5 st-text-muted">
                        hari
                      </span>
                    </div>
                    <div className="text-[10.5px] st-text-muted mt-1">
                      {simResult.totalAkhirPekan} akhir pekan · {simResult.totalLiburPadaHariKerja} libur nasional di hari kerja
                    </div>
                  </div>
                </div>

                {/* Breakdown Badges */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  <div className="rounded-2xl p-3 border st-border bg-white/70 night:bg-[#23160d]/70 dark:bg-[#0d261e]/70">
                    <div className="text-[11px] st-text-muted">Akhir Pekan</div>
                    <div className="text-lg font-bold font-mono-tabular st-text-primary mt-0.5">
                      {simResult.totalAkhirPekan}
                    </div>
                  </div>
                  <div className="rounded-2xl p-3 border border-rose-300/60 dark:border-rose-500/35 bg-rose-50/75 night:bg-rose-950/35 dark:bg-rose-950/30">
                    <div className="text-[11px] text-rose-700 night:text-rose-200 dark:text-rose-300">
                      Libur Nasional
                    </div>
                    <div className="text-lg font-bold font-mono-tabular text-rose-700 night:text-rose-200 dark:text-rose-300 mt-0.5">
                      {simResult.totalLiburNasional}
                    </div>
                  </div>
                  <div className="col-span-2 sm:col-span-1 rounded-2xl p-3 border border-amber-300/70 dark:border-amber-500/35 bg-amber-50/80 night:bg-amber-950/38 dark:bg-amber-950/30">
                    <div className="text-[11px] text-amber-800 night:text-amber-200 dark:text-amber-300">
                      Cuti Bersama ASN
                    </div>
                    <div className="text-lg font-bold font-mono-tabular text-amber-800 night:text-amber-200 dark:text-amber-300 mt-0.5">
                      {simResult.totalCutiBersama}
                    </div>
                  </div>
                </div>

                {simResult.truncated && (
                  <div className="text-[11px] text-amber-700 night:text-amber-300 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <span>Perhitungan dibatasi maksimal 2 tahun (731 hari) demi performa.</span>
                  </div>
                )}

                {/* Holidays in Range List */}
                <div className="space-y-2 pt-1">
                  <div className="text-xs font-bold st-text-primary">
                    Daftar Libur Nasional &amp; Cuti Bersama di Rentang ({simResult.holidaysInRange.length})
                  </div>
                  {simResult.holidaysInRange.length === 0 ? (
                    <div className="rounded-2xl border border-dashed st-border p-4 text-center text-xs st-text-muted">
                      Tidak ada Hari Libur Nasional maupun Cuti Bersama ASN dalam rentang tanggal ini.
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                      {simResult.holidaysInRange.map((h) => {
                        const isLibur = h.jenis === 'libur_nasional';
                        return (
                          <div
                            key={`${h.tanggal}-${h.nama}`}
                            className={`rounded-xl p-2.5 border flex flex-wrap items-center justify-between gap-2 text-xs ${
                              isLibur
                                ? 'bg-rose-50/80 night:bg-rose-950/38 dark:bg-rose-950/32 border-rose-300/75 dark:border-rose-500/35'
                                : 'bg-amber-50/85 night:bg-amber-950/42 dark:bg-amber-950/32 border-amber-300/80 dark:border-amber-500/35'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="font-bold st-text-primary break-words">
                                {h.nama}
                              </div>
                              <div className="text-[11px] st-text-secondary font-mono-tabular">
                                {getNamaHariIndo(h.tanggal)}, {formatTanggalIndo(h.tanggal)}
                              </div>
                            </div>
                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-bold shrink-0 ${
                                isLibur
                                  ? 'bg-rose-600 text-white'
                                  : 'bg-amber-500 text-white'
                              }`}
                            >
                              {isLibur ? 'Libur Nasional' : 'Cuti Bersama'}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="p-8 text-center text-xs st-text-muted">
                Pilih Tanggal Mulai dan Tanggal Selesai yang valid untuk menghitung hari kerja efektif.
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};

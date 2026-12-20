import dukPegawaiData from '../data/dukPegawai.json';
import riwayatSt2026Data from '../data/riwayat_st_2026.json';
import {
  Pegawai,
  PersonelKategori,
  PersonelSumber,
  SuratTugasData,
} from '../types/surat';

export const MANUAL_PERSONEL_STORAGE_KEY = 'stkemenag_riwayat_personel_v1';
export const SHEETS_PERSONEL_CACHE_KEY = 'stkemenag_sheets_personel_cache';
export const PERSONEL_OVERRIDES_STORAGE_KEY = 'stkemenag_personel_category_overrides_v1';
export const PERSONEL_HIDDEN_STORAGE_KEY = 'stkemenag_personel_hidden_v1';

export type PersonelFilterTab = 'ALL' | PersonelKategori;

export interface PersonelKategoriMeta {
  id: PersonelKategori;
  label: string;
  shortLabel: string;
  formLabel: string;
  badgeClass: string;
}

export const PERSONEL_KATEGORI_META: Record<
  PersonelKategori,
  PersonelKategoriMeta
> = {
  ASN_KEMENAG: {
    id: 'ASN_KEMENAG',
    label: 'ASN Kemenag',
    shortLabel: 'ASN Kemenag',
    formLabel: 'ASN Kemenag Jember',
    badgeClass:
      'bg-emerald-50 night:bg-emerald-500/20 dark:bg-emerald-950/60 text-[#0B5D3B] night:text-emerald-300 dark:text-emerald-300 border-emerald-200 night:border-emerald-400/35 dark:border-emerald-800',
  },
  NON_ASN_KEMENAG: {
    id: 'NON_ASN_KEMENAG',
    label: 'Non-ASN Kemenag',
    shortLabel: 'Non-ASN Kemenag',
    formLabel: 'Non-ASN Kemenag Jember',
    badgeClass:
      'bg-sky-50 night:bg-sky-500/20 dark:bg-sky-950/60 text-sky-800 night:text-sky-200 dark:text-sky-300 border-sky-200 night:border-sky-400/50 dark:border-sky-800',
  },
  NON_KEMENAG: {
    id: 'NON_KEMENAG',
    label: 'Non-Kemenag',
    shortLabel: 'Non-Kemenag',
    formLabel: 'Non-Kemenag / Eksternal',
    badgeClass:
      'bg-amber-50 night:bg-amber-500/16 dark:bg-amber-950/60 text-amber-800 night:text-amber-200 dark:text-amber-300 border-amber-200 night:border-amber-400/50 dark:border-amber-800',
  },
};

export interface TrackedRowPersonelSource {
  idSurat?: string;
  daftarPegawaiRingkas?: string;
  lokasiTujuan?: string;
  rawDraft?: SuratTugasData;
  extractedPegawai?: Array<Partial<Pegawai>>;
}

interface RawMigrasiEntry {
  id?: string;
  pegawai?: Array<{
    nama?: string;
    nip?: string;
    pangkatGolongan?: string;
    jabatan?: string;
  }>;
  namaTampilan?: string;
  nipTampilan?: string;
}

const DEGREE_TOKENS = new Set([
  'prof',
  'dr',
  'drs',
  'dra',
  'ir',
  'kh',
  'h',
  'hj',
  'ust',
  'ustadz',
  'ustadzah',
  'spd',
  'spdi',
  'sag',
  'shi',
  'sh',
  'se',
  'ssos',
  'skom',
  'spsi',
  'ssi',
  'st',
  'sip',
  'sfili',
  'ssy',
  'skep',
  'skm',
  'sth',
  'sm',
  'shum',
  'str',
  'sak',
  'sap',
  'si',
  'mpd',
  'mpdi',
  'mmpd',
  'mm',
  'mhi',
  'mh',
  'mag',
  'msi',
  'ma',
  'mkom',
  'me',
  'msy',
  'mpsi',
  'mth',
  'mhum',
  'mkes',
  'mak',
  'mi',
  'lc',
  'amd',
  'ama',
  'amdkeb',
  'gr',
  'phd',
  'mba',
  'skh',
  'sstat',
  'mp',
  'sp',
  'sos',
  'pd',
  'ag',
  'hi',
  'kom',
  'psi',
  'fil',
  'keb',
  'kep',
  'km',
  'hum',
  'tr',
  'ak',
  'ap',
  'th',
  'md',
]);

export function normalizeCleanNip(nip?: string | null): string {
  const raw = (nip || '').trim();
  if (!raw || raw === '-' || raw.toLowerCase() === 'terlampir') return '';
  const digits = raw.replace(/[^0-9]/g, '');
  if (digits.length < 8) return '';
  return digits;
}

export function isValid18DigitNip(nip?: string | null): boolean {
  return normalizeCleanNip(nip).length === 18;
}

export function normalizeFullPersonelName(name?: string | null): string {
  return (name || '')
    .toLowerCase()
    .replace(/[.,'"`()\/\-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeCorePersonelName(name?: string | null): string {
  let s = (name || '').toLowerCase();
  s = s.replace(
    /\b(s[.,]?\s*pd[.,]?\s*i?|s[.,]?\s*ag|s[.,]?\s*h[.,]?\s*i?|s[.,]?\s*e|s[.,]?\s*sos|s[.,]?\s*kom|s[.,]?\s*psi|s[.,]?\s*si|s[.,]?\s*t|s[.,]?\s*ip|s[.,]?\s*fil[.,]?\s*i?|s[.,]?\s*sy|s[.,]?\s*kep|s[.,]?\s*km|s[.,]?\s*m|s[.,]?\s*ak|m[.,]?\s*pd[.,]?\s*i?|m[.,]?\s*m[.,]?\s*pd|m[.,]?\s*m|m[.,]?\s*hi|m[.,]?\s*h[.,]?\s*i?|m[.,]?\s*ag|m[.,]?\s*si|m[.,]?\s*a|m[.,]?\s*kom|m[.,]?\s*e|m[.,]?\s*sy|m[.,]?\s*psi|a[.,]?\s*md(?:[.,]?\s*keb)?|a[.,]?\s*ma|ph[.,]?\s*d)\b/gi,
    ' '
  );
  const tokens = s
    .replace(/[.,'"`()\/\-]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  const kept = tokens.filter((t, idx) => {
    if (
      idx === 0 &&
      ['prof', 'dr', 'drs', 'dra', 'ir', 'kh', 'h', 'hj', 'ust', 'ustadz'].includes(
        t
      )
    ) {
      return false;
    }
    if (idx <= 1 && ['h', 'hj'].includes(t)) return false;
    if (idx > 0 && DEGREE_TOKENS.has(t)) return false;
    return true;
  });

  return kept.join(' ').trim() || normalizeFullPersonelName(name);
}

export function getPersonelStableKey(peg: {
  nama?: string | null;
  nip?: string | null;
}): string {
  const nip18 = isValid18DigitNip(peg.nip) ? normalizeCleanNip(peg.nip) : '';
  if (nip18) return `nip:${nip18}`;
  const full = normalizeFullPersonelName(peg.nama);
  if (full) return `name:${full}`;
  const cleanNip = normalizeCleanNip(peg.nip);
  return cleanNip ? `nip:${cleanNip}` : '';
}

export function getPersonelOverrideLookupKeys(peg: {
  nama?: string | null;
  nip?: string | null;
}): string[] {
  const keys: string[] = [];
  const nip = normalizeCleanNip(peg.nip);
  const full = normalizeFullPersonelName(peg.nama);
  const core = normalizeCorePersonelName(peg.nama);
  if (nip.length === 18) keys.push(`nip:${nip}`);
  if (full) keys.push(`name:${full}`);
  if (core && core !== full) keys.push(`core:${core}`);
  return keys;
}

export function extractUnitKerja(
  jabatan?: string | null,
  explicitUnit?: string | null
): string {
  const cleanExplicit = (explicitUnit || '').trim();
  if (cleanExplicit && cleanExplicit !== '-') {
    return cleanExplicit;
  }
  const j = (jabatan || '').trim();
  if (!j || j === '-') return '';

  // Clean trailing province/regency boilerplate for display brevity
  const cleaned = j
    .replace(/\s+Provinsi\s+Jawa\s+Timur$/i, '')
    .replace(/\s+Kabupaten\s+Jember$/i, ' Kab. Jember')
    .trim();

  const padaMatch = cleaned.match(/\b(?:pada|di)\s+(.+)$/i);
  if (padaMatch?.[1]) {
    const unit = padaMatch[1]
      .replace(/^Kantor Kementerian Agama Kab\.\s*Jember/i, 'Kankemenag Kab. Jember')
      .replace(/^Kantor Kementerian Agama Kabupaten Jember/i, 'Kankemenag Kab. Jember')
      .replace(/^Kantor Urusan Agama\s+/i, 'KUA ')
      .trim();
    if (unit.length >= 3) return unit;
  }

  const knownMatch = cleaned.match(
    /(Kantor Urusan Agama\s+[A-Za-z0-9\s.-]+|KUA\s+[A-Za-z0-9\s.-]+|MAN\s+\d+\s*[A-Za-z0-9\s.-]*|MTsN\s+\d+\s*[A-Za-z0-9\s.-]*|MIN\s+\d+\s*[A-Za-z0-9\s.-]*|Sub\s*Bagian\s+Tata\s+Usaha|Seksi\s+[A-Za-z0-9\s.-]+|Penyelenggara\s+[A-Za-z0-9\s.-]+|Kantor Kementerian Agama[^,;]*)/i
  );
  if (knownMatch?.[1]) {
    return knownMatch[1]
      .replace(/^Kantor Kementerian Agama Kabupaten Jember/i, 'Kankemenag Kab. Jember')
      .replace(/^Kantor Urusan Agama\s+/i, 'KUA ')
      .trim();
  }

  return '';
}

const KEMENAG_JEMBER_KEYWORDS_REGEX =
  /(kemenag|kankemenag|kementerian agama|\bkua\b|kantor urusan agama|\bman\s*[123]\b|\bmtsn\b|\bmin\b|pramubakti|satpam|ppnpn|honorer)/i;

export function matchesKemenagJemberKeywords(
  jabatan?: string | null,
  unitKerja?: string | null
): boolean {
  const text = `${jabatan || ''} ${unitKerja || ''}`.trim();
  if (!text) return false;
  return KEMENAG_JEMBER_KEYWORDS_REGEX.test(text);
}

export interface DukLookupIndex {
  byNip18: Map<string, Pegawai>;
  byFullName: Map<string, Pegawai[]>;
  byCoreName: Map<string, Pegawai[]>;
}

export function buildDukLookupIndex(dukEntries: Pegawai[]): DukLookupIndex {
  const byNip18 = new Map<string, Pegawai>();
  const byFullName = new Map<string, Pegawai[]>();
  const byCoreName = new Map<string, Pegawai[]>();

  for (const d of dukEntries) {
    if (!d.nama?.trim()) continue;
    const nip = normalizeCleanNip(d.nip);
    if (nip.length === 18 && !byNip18.has(nip)) {
      byNip18.set(nip, d);
    }
    const full = normalizeFullPersonelName(d.nama);
    if (full) {
      const list = byFullName.get(full) || [];
      list.push(d);
      byFullName.set(full, list);
    }
    const core = normalizeCorePersonelName(d.nama);
    if (core) {
      const list = byCoreName.get(core) || [];
      list.push(d);
      byCoreName.set(core, list);
    }
  }

  return { byNip18, byFullName, byCoreName };
}

export function findDukMatch(
  candidate: { nama?: string | null; nip?: string | null },
  index: DukLookupIndex
): Pegawai | null {
  const nip = normalizeCleanNip(candidate.nip);
  if (nip.length === 18) {
    const byNip = index.byNip18.get(nip);
    if (byNip) return byNip;
  }

  const full = normalizeFullPersonelName(candidate.nama);
  if (full) {
    const fullMatches = index.byFullName.get(full);
    if (fullMatches && fullMatches.length === 1) {
      return fullMatches[0];
    }
    if (fullMatches && fullMatches.length > 1 && nip.length >= 8) {
      const birth = nip.slice(0, 8);
      const birthMatch = fullMatches.find((m) =>
        normalizeCleanNip(m.nip).startsWith(birth)
      );
      if (birthMatch) return birthMatch;
    }
  }

  const core = normalizeCorePersonelName(candidate.nama);
  if (core && core.length >= 3) {
    const coreMatches = index.byCoreName.get(core);
    if (coreMatches && coreMatches.length === 1) {
      return coreMatches[0];
    }
    if (coreMatches && coreMatches.length > 1 && nip.length >= 8) {
      const birth = nip.slice(0, 8);
      const birthMatch = coreMatches.find((m) =>
        normalizeCleanNip(m.nip).startsWith(birth)
      );
      if (birthMatch) return birthMatch;
    }
  }

  return null;
}

function isBlankOrMalformedPangkat(val?: string | null): boolean {
  const v = (val || '').trim();
  if (!v || v === '-') return true;
  // Detect truncated parens from Excel migrations such as "Pembina Tk.I (IV/b"
  if (v.includes('(') && !v.includes(')')) return true;
  return false;
}

function isBlankField(val?: string | null): boolean {
  const v = (val || '').trim();
  return !v || v === '-';
}

export function classifyAndEnrichPersonel(
  candidate: Partial<Pegawai> & { nama: string },
  dukIndex: DukLookupIndex,
  overrideKategori?: PersonelKategori
): Pegawai {
  const cleanName = (candidate.nama || '').trim();
  const rawNip = (candidate.nip || '').trim();
  const rawPangkat = (candidate.pangkatGolongan || '').trim();
  const rawJabatan = (candidate.jabatan || '').trim();
  const rawUnit = (candidate.unitKerja || '').trim();

  const dukMatch = findDukMatch({ nama: cleanName, nip: rawNip }, dukIndex);

  if (dukMatch) {
    const resolvedNip = isValid18DigitNip(rawNip)
      ? normalizeCleanNip(rawNip)
      : dukMatch.nip;
    const resolvedPangkat = isBlankOrMalformedPangkat(rawPangkat)
      ? dukMatch.pangkatGolongan || '-'
      : rawPangkat;
    const resolvedJabatan = isBlankField(rawJabatan)
      ? dukMatch.jabatan
      : rawJabatan;
    const resolvedUnit = extractUnitKerja(
      dukMatch.jabatan || resolvedJabatan,
      rawUnit || dukMatch.unitKerja
    );

    return {
      id: candidate.id || dukMatch.id,
      nama: cleanName || dukMatch.nama,
      nip: resolvedNip || dukMatch.nip || '-',
      pangkatGolongan: resolvedPangkat || '-',
      jabatan: resolvedJabatan || dukMatch.jabatan || '-',
      unitKerja: resolvedUnit || 'Kankemenag Kab. Jember',
      kategori: 'ASN_KEMENAG',
      sumber: candidate.sumber || 'duk',
      manualOverrideKategori: false,
    };
  }

  // Not found in DUK
  const resolvedOverride =
    overrideKategori ||
    (candidate.manualOverride || candidate.manualOverrideKategori
      ? candidate.kategori
      : undefined);

  let kategori: PersonelKategori;
  if (resolvedOverride) {
    kategori = resolvedOverride;
  } else if (
    candidate.kategori === 'ASN_KEMENAG' &&
    candidate.sumber === 'manual'
  ) {
    kategori = 'ASN_KEMENAG';
  } else if (
    candidate.kategori === 'NON_ASN_KEMENAG' ||
    matchesKemenagJemberKeywords(rawJabatan, rawUnit)
  ) {
    kategori = 'NON_ASN_KEMENAG';
  } else {
    kategori = 'NON_KEMENAG';
  }

  const defaultDashIfOptional = kategori !== 'ASN_KEMENAG';
  const finalNip = rawNip || (defaultDashIfOptional ? '-' : '');
  const finalPangkat = rawPangkat || (defaultDashIfOptional ? '-' : '');
  const finalUnit = extractUnitKerja(rawJabatan, rawUnit);
  const isManualOverride = Boolean(
    resolvedOverride ||
      candidate.manualOverride ||
      candidate.manualOverrideKategori
  );

  return {
    id:
      candidate.id ||
      `pers-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    nama: cleanName,
    nip: finalNip,
    pangkatGolongan: finalPangkat,
    jabatan: rawJabatan,
    unitKerja: finalUnit,
    kategori,
    sumber: candidate.sumber || 'manual',
    manualOverride: isManualOverride,
    manualOverrideKategori: isManualOverride,
  };
}

export function extractPegawaiFromRingkasText(text?: string | null): Pegawai[] {
  const raw = (text || '').trim();
  if (!raw || raw === '-' || raw.toLowerCase() === 'terlampir') return [];

  const results: Pegawai[] = [];
  const lines = raw
    .split(/\n|;/)
    .map((l) => l.trim())
    .filter(Boolean);

  for (let i = 0; i < lines.length; i++) {
    let line = lines[i].replace(/^\d+\.\s*/, '').trim();
    if (!line || line === '-' || line.toLowerCase() === 'terlampir') continue;

    let nip = '';
    let jabatan = '';

    // Check trailing "(...)"
    const parenMatch = line.match(/^(.*?)\s*\(([^)]+)\)\s*$/);
    if (parenMatch) {
      const inside = parenMatch[2].trim();
      const digits = inside.replace(/[^0-9]/g, '');
      if (digits.length >= 8) {
        nip = digits;
        line = parenMatch[1].trim();
      } else if (inside === '-' || inside.toLowerCase() === 'non-asn') {
        line = parenMatch[1].trim();
      } else {
        jabatan = inside;
        line = parenMatch[1].trim();
      }
    }

    // Check "Nama - 197006172005011004" or "Nama / 197006172005011004"
    if (!nip) {
      const trailingNip = line.match(/^(.*?)\s*[-–/]\s*(\d[\d\s]{7,})$/);
      if (trailingNip) {
        line = trailingNip[1].trim();
        nip = trailingNip[2].replace(/\s+/g, '');
      }
    }

    const cleanName = line.replace(/\s+/g, ' ').trim();
    if (
      !cleanName ||
      cleanName === '-' ||
      cleanName.toLowerCase() === 'terlampir' ||
      /^\d+$/.test(cleanName)
    ) {
      continue;
    }

    results.push({
      id: `sheet-ringkas-${i}-${cleanName.slice(0, 12)}`,
      nama: cleanName,
      nip: nip || '-',
      pangkatGolongan: '-',
      jabatan,
      sumber: 'sheets',
    });
  }

  return results;
}

export function extractPersonelFromTrackedRows(
  rows: TrackedRowPersonelSource[]
): Pegawai[] {
  const harvested: Pegawai[] = [];

  for (let rIdx = 0; rIdx < rows.length; rIdx++) {
    const row = rows[rIdx];
    let addedFromJson = false;

    const jsonPegawaiList =
      row.rawDraft?.pegawaiList && row.rawDraft.pegawaiList.length > 0
        ? row.rawDraft.pegawaiList
        : row.extractedPegawai && row.extractedPegawai.length > 0
          ? row.extractedPegawai
          : [];

    for (let pIdx = 0; pIdx < jsonPegawaiList.length; pIdx++) {
      const p = jsonPegawaiList[pIdx];
      const nama = (p.nama || '').trim();
      if (!nama || nama === '-' || nama.toLowerCase() === 'terlampir') continue;
      addedFromJson = true;
      harvested.push({
        id:
          p.id ||
          `sheets-${row.idSurat || rIdx}-${pIdx}`,
        nama,
        nip: (p.nip || '').trim() || '-',
        pangkatGolongan: (p.pangkatGolongan || '').trim() || '-',
        jabatan: (p.jabatan || '').trim(),
        unitKerja: p.unitKerja,
        kategori: p.kategori,
        sumber: 'sheets',
      });
    }

    if (!addedFromJson && row.daftarPegawaiRingkas) {
      const fromRingkas = extractPegawaiFromRingkasText(row.daftarPegawaiRingkas);
      for (const p of fromRingkas) {
        harvested.push({
          ...p,
          id: `sheets-fb-${row.idSurat || rIdx}-${p.nama.slice(0, 10)}`,
          sumber: 'sheets',
        });
      }
    }
  }

  return harvested;
}

export function extractPersonelFromMigrasi2026(): Pegawai[] {
  const rawList = riwayatSt2026Data as RawMigrasiEntry[];
  const harvested: Pegawai[] = [];

  for (let i = 0; i < rawList.length; i++) {
    const item = rawList[i];
    const pegList = Array.isArray(item.pegawai) ? item.pegawai : [];
    let added = false;

    for (let j = 0; j < pegList.length; j++) {
      const p = pegList[j];
      const nama = (p.nama || '').trim();
      if (!nama || nama === '-' || nama.toLowerCase() === 'terlampir') continue;
      added = true;
      harvested.push({
        id: `mig-${item.id || i}-${j}`,
        nama,
        nip: (p.nip || '').trim() || '-',
        pangkatGolongan: (p.pangkatGolongan || '').trim() || '-',
        jabatan: (p.jabatan || '').trim(),
        sumber: 'migrasi',
      });
    }

    if (!added && item.namaTampilan) {
      const namaTamp = item.namaTampilan.trim();
      if (
        namaTamp &&
        namaTamp !== '-' &&
        namaTamp.toLowerCase() !== 'terlampir'
      ) {
        const nipTamp =
          item.nipTampilan && item.nipTampilan.toLowerCase() !== 'terlampir'
            ? item.nipTampilan.trim()
            : '-';
        harvested.push({
          id: `mig-tamp-${item.id || i}`,
          nama: namaTamp,
          nip: nipTamp || '-',
          pangkatGolongan: '-',
          jabatan: '',
          sumber: 'migrasi',
        });
      }
    }
  }

  return harvested;
}

function mergePersonelListsSimple(
  existing: Pegawai[],
  incoming: Pegawai[]
): Pegawai[] {
  const byKey = new Map<string, Pegawai>();

  const insertOrMerge = (p: Pegawai) => {
    const nama = (p.nama || '').trim();
    if (!nama || nama === '-' || nama.toLowerCase() === 'terlampir') return;
    const key = getPersonelStableKey(p);
    if (!key) return;

    const prev = byKey.get(key);
    if (!prev) {
      byKey.set(key, { ...p, nama });
      return;
    }

    const pOverridden = Boolean(p.manualOverride || p.manualOverrideKategori);
    const prevOverridden = Boolean(
      prev.manualOverride || prev.manualOverrideKategori
    );
    const resolvedOverrideFlag = prevOverridden || pOverridden;

    byKey.set(key, {
      ...prev,
      nip: !isBlankField(p.nip) ? p.nip : prev.nip,
      pangkatGolongan: !isBlankOrMalformedPangkat(p.pangkatGolongan)
        ? p.pangkatGolongan
        : prev.pangkatGolongan,
      jabatan:
        (p.jabatan || '').trim().length > (prev.jabatan || '').trim().length
          ? p.jabatan
          : prev.jabatan,
      unitKerja: p.unitKerja || prev.unitKerja,
      kategori: prevOverridden
        ? prev.kategori
        : pOverridden
          ? p.kategori
          : p.kategori || prev.kategori,
      manualOverride: resolvedOverrideFlag,
      manualOverrideKategori: resolvedOverrideFlag,
    });
  };

  for (const item of existing) insertOrMerge(item);
  for (const item of incoming) insertOrMerge(item);

  return Array.from(byKey.values());
}

export function loadSheetsPersonelCache(): Pegawai[] {
  try {
    const raw = localStorage.getItem(SHEETS_PERSONEL_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Pegawai[]) : [];
  } catch {
    return [];
  }
}

export function saveSheetsPersonelCache(newItems: Pegawai[]): Pegawai[] {
  const existing = loadSheetsPersonelCache();
  const overrides = loadPersonelCategoryOverrides();

  const applyStoredOverrides = (items: Pegawai[]): Pegawai[] =>
    items.map((item) => {
      if (item.manualOverride || item.manualOverrideKategori) {
        return {
          ...item,
          manualOverride: true,
          manualOverrideKategori: true,
        };
      }
      const ov = getEffectiveOverrideForPersonel(item, overrides);
      if (ov) {
        return {
          ...item,
          kategori: ov,
          manualOverride: true,
          manualOverrideKategori: true,
        };
      }
      return item;
    });

  const merged = applyStoredOverrides(
    mergePersonelListsSimple(existing, applyStoredOverrides(newItems))
  );
  try {
    localStorage.setItem(SHEETS_PERSONEL_CACHE_KEY, JSON.stringify(merged));
  } catch {
    // ignore storage quota errors
  }
  return merged;
}

export function harvestPersonelFromTrackedRows(
  rows: TrackedRowPersonelSource[]
): Pegawai[] {
  const extracted = extractPersonelFromTrackedRows(rows);
  if (extracted.length === 0) return loadSheetsPersonelCache();
  return saveSheetsPersonelCache(extracted);
}

export function loadManualPersonelHistory(): Pegawai[] {
  try {
    const raw = localStorage.getItem(MANUAL_PERSONEL_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Pegawai[]) : [];
  } catch {
    return [];
  }
}

export function loadPersonelCategoryOverrides(): Record<string, PersonelKategori> {
  try {
    const raw = localStorage.getItem(PERSONEL_OVERRIDES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object'
      ? (parsed as Record<string, PersonelKategori>)
      : {};
  } catch {
    return {};
  }
}

export function loadHiddenPersonelKeys(): string[] {
  try {
    const raw = localStorage.getItem(PERSONEL_HIDDEN_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string')
      : [];
  } catch {
    return [];
  }
}

export function unhidePersonelKey(peg: { nama?: string; nip?: string }): void {
  const keysToRemove = new Set(getPersonelOverrideLookupKeys(peg));
  const current = loadHiddenPersonelKeys();
  const next = current.filter((k) => !keysToRemove.has(k));
  if (next.length !== current.length) {
    try {
      localStorage.setItem(PERSONEL_HIDDEN_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }
}

export function saveManualPersonelToHistory(
  entry: Omit<Pegawai, 'id'> & { id?: string }
): Pegawai[] {
  const cleanName = (entry.nama || '').trim();
  if (!cleanName) return loadManualPersonelHistory();

  const kategori: PersonelKategori =
    entry.kategori ||
    (matchesKemenagJemberKeywords(entry.jabatan, entry.unitKerja)
      ? 'NON_ASN_KEMENAG'
      : isValid18DigitNip(entry.nip)
        ? 'ASN_KEMENAG'
        : 'NON_KEMENAG');

  const normalizedEntry: Pegawai = {
    id:
      entry.id && !entry.id.startsWith('peg-')
        ? entry.id
        : `manual-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    nama: cleanName,
    nip:
      (entry.nip || '').trim() ||
      (kategori === 'ASN_KEMENAG' ? '' : '-'),
    pangkatGolongan:
      (entry.pangkatGolongan || '').trim() ||
      (kategori === 'ASN_KEMENAG' ? '' : '-'),
    jabatan: (entry.jabatan || '').trim(),
    unitKerja: extractUnitKerja(entry.jabatan, entry.unitKerja),
    kategori,
    sumber: 'manual',
    manualOverride: true,
    manualOverrideKategori: true,
  };

  unhidePersonelKey(normalizedEntry);

  const existing = loadManualPersonelHistory();
  const targetKeys = new Set(getPersonelOverrideLookupKeys(normalizedEntry));
  const filtered = existing.filter((item) => {
    const itemKeys = getPersonelOverrideLookupKeys(item);
    return !itemKeys.some((k) => targetKeys.has(k));
  });

  const next = [normalizedEntry, ...filtered];
  try {
    localStorage.setItem(MANUAL_PERSONEL_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }

  // Also persist explicit category override so it stays synced across sources
  savePersonelCategoryOverride(normalizedEntry, kategori);

  return next;
}

export function saveMultipleManualPersonelToHistory(
  entries: Pegawai[],
  dukDirectory: Pegawai[]
): Pegawai[] {
  const dukIndex = buildDukLookupIndex(
    dukDirectory.length > 0 ? dukDirectory : (dukPegawaiData as Pegawai[])
  );
  let latest = loadManualPersonelHistory();

  for (const peg of entries) {
    const cleanName = (peg.nama || '').trim();
    if (!cleanName || cleanName === '-' || cleanName.toLowerCase() === 'terlampir') {
      continue;
    }
    // Only auto-store into manual history if NOT already an exact DUK match or if it has custom/non-DUK status
    const dukMatch = findDukMatch(peg, dukIndex);
    if (dukMatch && !peg.manualOverride && !peg.manualOverrideKategori) {
      continue;
    }
    latest = saveManualPersonelToHistory({
      ...peg,
      sumber: 'manual',
    });
  }

  return latest;
}

export function savePersonelCategoryOverride(
  peg: Partial<Pegawai> & { nama: string },
  kategori: PersonelKategori
): Record<string, PersonelKategori> {
  unhidePersonelKey(peg);

  const overrides = loadPersonelCategoryOverrides();
  const keys = getPersonelOverrideLookupKeys(peg);
  for (const k of keys) {
    overrides[k] = kategori;
  }
  try {
    localStorage.setItem(
      PERSONEL_OVERRIDES_STORAGE_KEY,
      JSON.stringify(overrides)
    );
  } catch {
    // ignore
  }

  const defaultOptional = kategori !== 'ASN_KEMENAG';
  const cleanNama = (peg.nama || '').trim();
  const cleanNip = (peg.nip || '').trim() || (defaultOptional ? '-' : '');
  const cleanPangkat =
    (peg.pangkatGolongan || '').trim() || (defaultOptional ? '-' : '');
  const cleanJabatan = (peg.jabatan || '').trim();
  const cleanUnit = extractUnitKerja(cleanJabatan, peg.unitKerja);

  // Update or upsert manual history (stkemenag_riwayat_personel_v1) and sheets cache (stkemenag_sheets_personel_cache)
  try {
    const keySet = new Set(keys);
    const matchesTarget = (item: Pick<Pegawai, 'nama' | 'nip'>) =>
      getPersonelOverrideLookupKeys(item).some((k) => keySet.has(k));

    const manual = loadManualPersonelHistory();
    let foundInManual = false;
    const nextManual = manual.map((m) => {
      if (matchesTarget(m)) {
        foundInManual = true;
        return {
          ...m,
          kategori,
          manualOverride: true,
          manualOverrideKategori: true,
        };
      }
      return m;
    });
    if (!foundInManual && cleanNama) {
      nextManual.unshift({
        id:
          peg.id && !peg.id.startsWith('peg-')
            ? peg.id
            : `manual-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        nama: cleanNama,
        nip: cleanNip,
        pangkatGolongan: cleanPangkat,
        jabatan: cleanJabatan,
        unitKerja: cleanUnit,
        kategori,
        sumber: peg.sumber || 'manual',
        manualOverride: true,
        manualOverrideKategori: true,
      });
    }
    localStorage.setItem(
      MANUAL_PERSONEL_STORAGE_KEY,
      JSON.stringify(nextManual)
    );

    const sheetsCache = loadSheetsPersonelCache();
    let foundInSheets = false;
    const nextSheets = sheetsCache.map((s) => {
      if (matchesTarget(s)) {
        foundInSheets = true;
        return {
          ...s,
          kategori,
          manualOverride: true,
          manualOverrideKategori: true,
        };
      }
      return s;
    });
    if (!foundInSheets && cleanNama) {
      nextSheets.unshift({
        id:
          peg.id && !peg.id.startsWith('peg-')
            ? peg.id
            : `sheets-ov-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        nama: cleanNama,
        nip: cleanNip,
        pangkatGolongan: cleanPangkat,
        jabatan: cleanJabatan,
        unitKerja: cleanUnit,
        kategori,
        sumber: peg.sumber || 'sheets',
        manualOverride: true,
        manualOverrideKategori: true,
      });
    }
    localStorage.setItem(
      SHEETS_PERSONEL_CACHE_KEY,
      JSON.stringify(nextSheets)
    );
  } catch {
    // ignore
  }

  return overrides;
}

export function deletePersonelFromLocalHistory(
  peg: Pick<Pegawai, 'nama' | 'nip'>
): {
  manualHistory: Pegawai[];
  sheetsCache: Pegawai[];
  hiddenKeys: string[];
} {
  const targetKeys = new Set(getPersonelOverrideLookupKeys(peg));

  const manualHistory = loadManualPersonelHistory().filter(
    (item) => !getPersonelOverrideLookupKeys(item).some((k) => targetKeys.has(k))
  );
  const sheetsCache = loadSheetsPersonelCache().filter(
    (item) => !getPersonelOverrideLookupKeys(item).some((k) => targetKeys.has(k))
  );
  const hiddenKeysSet = new Set(loadHiddenPersonelKeys());
  for (const k of targetKeys) {
    hiddenKeysSet.add(k);
  }
  const hiddenKeys = Array.from(hiddenKeysSet);

  try {
    localStorage.setItem(
      MANUAL_PERSONEL_STORAGE_KEY,
      JSON.stringify(manualHistory)
    );
    localStorage.setItem(SHEETS_PERSONEL_CACHE_KEY, JSON.stringify(sheetsCache));
    localStorage.setItem(
      PERSONEL_HIDDEN_STORAGE_KEY,
      JSON.stringify(hiddenKeys)
    );
  } catch {
    // ignore
  }

  return { manualHistory, sheetsCache, hiddenKeys };
}

export function getEffectiveOverrideForPersonel(
  peg: { nama?: string | null; nip?: string | null },
  overrides: Record<string, PersonelKategori> = {}
): PersonelKategori | undefined {
  for (const key of getPersonelOverrideLookupKeys(peg)) {
    if (overrides[key]) return overrides[key];
  }
  return undefined;
}

export function buildUnifiedPersonelDirectory(params: {
  dukDirectory: Pegawai[];
  sheetsCache?: Pegawai[];
  migrasiPegawai?: Pegawai[];
  manualHistory?: Pegawai[];
  categoryOverrides?: Record<string, PersonelKategori>;
  hiddenKeys?: string[];
}): Pegawai[] {
  const {
    dukDirectory = [],
    sheetsCache = [],
    migrasiPegawai = [],
    manualHistory = [],
    categoryOverrides = {},
    hiddenKeys = [],
  } = params;

  const baseDuk =
    dukDirectory.length > 0 ? dukDirectory : (dukPegawaiData as Pegawai[]);
  const officialDukOnly = baseDuk.filter(
    (d) =>
      d.id.startsWith('duk-') ||
      d.kategori === 'ASN_KEMENAG' ||
      (!d.kategori && isValid18DigitNip(d.nip))
  );
  const dukIndex = buildDukLookupIndex(
    officialDukOnly.length > 0 ? officialDukOnly : (dukPegawaiData as Pegawai[])
  );
  const hiddenSet = new Set(hiddenKeys);

  const mergedByKey = new Map<string, Pegawai>();
  const coreKeyToMergedKey = new Map<string, string>();

  const registerPerson = (
    raw: Pegawai,
    source: PersonelSumber,
    respectHidden: boolean
  ) => {
    const nama = (raw.nama || '').trim();
    if (!nama || nama === '-' || nama.toLowerCase() === 'terlampir') return;

    if (respectHidden) {
      const keys = getPersonelOverrideLookupKeys(raw);
      if (keys.some((k) => hiddenSet.has(k))) return;
    }

    const override = getEffectiveOverrideForPersonel(raw, categoryOverrides);
    const enriched = classifyAndEnrichPersonel(
      { ...raw, nama, sumber: raw.sumber || source },
      dukIndex,
      override
    );

    // Determine canonical dedup key
    const nip18 = isValid18DigitNip(enriched.nip)
      ? normalizeCleanNip(enriched.nip)
      : '';
    const fullKey = normalizeFullPersonelName(enriched.nama);
    const coreKey = normalizeCorePersonelName(enriched.nama);

    let dedupKey = nip18 ? `nip:${nip18}` : `name:${fullKey}`;

    if (!mergedByKey.has(dedupKey) && coreKey && coreKeyToMergedKey.has(coreKey)) {
      const mappedKey = coreKeyToMergedKey.get(coreKey)!;
      const existingAtCore = mergedByKey.get(mappedKey);
      // Merge by core name if neither has conflicting 18-digit NIPs
      if (
        existingAtCore &&
        (!nip18 ||
          !isValid18DigitNip(existingAtCore.nip) ||
          normalizeCleanNip(existingAtCore.nip) === nip18)
      ) {
        dedupKey = mappedKey;
      }
    }

    const prev = mergedByKey.get(dedupKey);
    if (!prev) {
      mergedByKey.set(dedupKey, enriched);
      if (coreKey && !coreKeyToMergedKey.has(coreKey)) {
        coreKeyToMergedKey.set(coreKey, dedupKey);
      }
      return;
    }

    // Merge richer info while preserving DUK authority for official DUK entries and manual overrides for non-DUK entries
    const isOfficialDuk = prev.sumber === 'duk' && prev.id.startsWith('duk-');
    const isPrevDuk = prev.sumber === 'duk' || prev.kategori === 'ASN_KEMENAG';
    const hasManualOverride = Boolean(
      override ||
        prev.manualOverride ||
        prev.manualOverrideKategori ||
        enriched.manualOverride ||
        enriched.manualOverrideKategori
    );
    mergedByKey.set(dedupKey, {
      ...prev,
      nama:
        isPrevDuk || prev.sumber === 'manual'
          ? prev.nama
          : enriched.nama.length > prev.nama.length
            ? enriched.nama
            : prev.nama,
      nip: !isBlankField(prev.nip) ? prev.nip : enriched.nip,
      pangkatGolongan: !isBlankOrMalformedPangkat(prev.pangkatGolongan)
        ? prev.pangkatGolongan
        : enriched.pangkatGolongan,
      jabatan:
        isPrevDuk && !isBlankField(prev.jabatan)
          ? prev.jabatan
          : enriched.jabatan.length > (prev.jabatan || '').length
            ? enriched.jabatan
            : prev.jabatan,
      unitKerja: prev.unitKerja || enriched.unitKerja,
      kategori: isOfficialDuk
        ? 'ASN_KEMENAG'
        : override ||
          (enriched.manualOverride || enriched.manualOverrideKategori
            ? enriched.kategori
            : prev.manualOverride || prev.manualOverrideKategori
              ? prev.kategori
              : prev.kategori || enriched.kategori),
      manualOverride: hasManualOverride,
      manualOverrideKategori: hasManualOverride,
    });
  };

  // 1. Official DUK directory first (authoritative ASN Kemenag Jember)
  for (const d of baseDuk) {
    registerPerson(
      {
        ...d,
        kategori: d.kategori || 'ASN_KEMENAG',
        sumber: d.sumber || 'duk',
      },
      'duk',
      false
    );
  }

  // 2. Manual local history (stkemenag_riwayat_personel_v1)
  for (const m of manualHistory) {
    registerPerson(m, 'manual', true);
  }

  // 3. Google Sheets harvested personnel cache (stkemenag_sheets_personel_cache)
  for (const s of sheetsCache) {
    registerPerson(s, 'sheets', true);
  }

  // 4. Initial 2026 Excel migration records (src/data/riwayat_st_2026.json)
  for (const mig of migrasiPegawai) {
    registerPerson(mig, 'migrasi', true);
  }

  // Sort: manual/non-ASN history items or DUK? Keep DUK order, put newly harvested Non-ASN / Non-Kemenag right after or keep DUK first and non-DUK easy to find via filter/search
  return Array.from(mergedByKey.values());
}

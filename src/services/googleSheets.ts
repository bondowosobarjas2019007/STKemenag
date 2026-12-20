import {
  ArsipSurat,
  KriteriaKeberangkatan,
  normalizeNip,
  Pegawai,
  ScheduleConflict,
  SpdFormData,
  SuratTugasData,
} from '../types/surat';
import {
  formatRentangTanggal,
  formatTanggalIndo,
  parseDateRange,
  parseFlexibleDate,
  toIsoDateString,
} from '../utils/dateFormat';
import {
  extractPegawaiFromRingkasText,
  harvestPersonelFromTrackedRows,
} from '../utils/personelHistory';
import { ADMIN_EMAIL, isAdminEmail } from './googleAuth';

export const OWNER_GOOGLE_EMAIL = ADMIN_EMAIL;

export function isOwnerAccount(email?: string | null): boolean {
  return isAdminEmail(email);
}

export const TRACKING_SPREADSHEET_TITLE =
  'Database Tracking Surat Tugas - Kemenag Jember';

export const SHEET_HEADERS = [
  'No',
  'ID Surat',
  'Waktu Input',
  'Nomor Surat',
  'Tanggal Surat',
  'Kriteria',
  'Dasar Asal',
  'Nomor Dasar',
  'Tanggal Dasar',
  'Nama Kegiatan',
  'Lokasi Tujuan',
  'Tanggal Mulai',
  'Tanggal Selesai',
  'Jumlah Pegawai',
  'Daftar Pegawai (Nama & NIP)',
  'Penandatangan',
  'Data JSON',
];

export interface SheetTabInfo {
  sheetId: number;
  title: string;
  index: number;
}

export interface TrackedSuratRow {
  rowNumber: number; // 1-based row index in sheet
  idSurat: string;
  waktuInput: string;
  nomorSurat: string;
  tanggalSurat: string;
  kriteria: string;
  dasarAsal: string;
  dasarNomor: string;
  dasarTanggal: string;
  namaKegiatan: string;
  lokasiTujuan: string;
  tanggalMulai: string;
  tanggalSelesai: string;
  jumlahPegawai: number;
  daftarPegawaiRingkas: string;
  penandatangan: string;
  bukanDataGanda?: boolean;
  rawDraft?: SuratTugasData;
  extractedPegawai?: Pegawai[];
}

export interface SpreadsheetSummary {
  spreadsheetId: string;
  title: string;
  spreadsheetUrl: string;
  sheets: SheetTabInfo[];
}

export class SheetsAuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SheetsAuthError';
  }
}

const KRITERIA_TEXT: Record<KriteriaKeberangkatan, string> = {
  sendiri: 'Sendiri (1 Orang)',
  tiga_orang: '2-3 Orang',
  terlampir: '> 3 Orang (Terlampir)',
};

async function googleFetch(url: string, accessToken: string, init?: RequestInit) {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
  });

  if (res.status === 401) {
    throw new SheetsAuthError(
      'Sesi akses Google berakhir. Silakan masuk ulang dengan akun Google.'
    );
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg =
      data?.error?.message || `Permintaan Google API gagal (${res.status})`;
    throw new Error(msg);
  }
  return data;
}

export function extractSpreadsheetId(input: string): string {
  const trimmed = input.trim();
  const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (match?.[1]) return match[1];
  return trimmed;
}

export function getTargetYearForSurat(surat: SuratTugasData): string {
  const candidate = surat.tanggalMulai || surat.tanggalNaskah || '';
  const match = candidate.match(/^(\d{4})/);
  if (match?.[1]) return match[1];
  return String(new Date().getFullYear());
}

export function getValidSheetLocale(): string {
  const lang =
    typeof navigator !== 'undefined'
      ? (navigator.language || 'id').toLowerCase()
      : 'id';

  if (lang.startsWith('id')) {
    return 'id';
  }
  if (lang.startsWith('en')) {
    return 'en';
  }
  return 'id';
}

function normalizeFingerprintPart(val?: string | null): string {
  return (val || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

export function generateSuratFingerprint(surat: SuratTugasData): string {
  const dasar = [
    normalizeFingerprintPart(surat.dasarAsal),
    normalizeFingerprintPart(surat.dasarNomor),
    normalizeFingerprintPart(surat.dasarTanggal),
  ].join('|');

  const kegiatan = normalizeFingerprintPart(surat.namaKegiatan);

  const nipList = surat.pegawaiList
    .map(
      (p) =>
        normalizeFingerprintPart(p.nip) || normalizeFingerprintPart(p.nama)
    )
    .filter(Boolean)
    .sort();

  const tanggalPelaksanaan = [
    normalizeFingerprintPart(surat.tanggalMulai),
    normalizeFingerprintPart(surat.tanggalSelesai),
  ].join('|');

  return `${dasar}||${kegiatan}||${nipList.join(',')}||${tanggalPelaksanaan}`;
}

export function getTrackedRowFingerprint(row: TrackedSuratRow): string {
  if (row.rawDraft) {
    return generateSuratFingerprint(row.rawDraft);
  }
  const dasar = [
    normalizeFingerprintPart(row.dasarAsal),
    normalizeFingerprintPart(row.dasarNomor),
    normalizeFingerprintPart(row.dasarTanggal),
  ].join('|');
  const kegiatan = normalizeFingerprintPart(row.namaKegiatan);
  const nipMatches = Array.from(
    (row.daftarPegawaiRingkas || '').matchAll(/\(([^)]+)\)/g)
  )
    .map((m) => normalizeFingerprintPart(m[1]))
    .filter(Boolean)
    .sort();
  const tanggalPelaksanaan = [
    normalizeFingerprintPart(row.tanggalMulai),
    normalizeFingerprintPart(row.tanggalSelesai),
  ].join('|');
  return `${dasar}||${kegiatan}||${nipMatches.join(',')}||${tanggalPelaksanaan}`;
}

export interface DuplicateSuratMatch {
  row: TrackedSuratRow;
  matchedBy: 'id' | 'fingerprint' | 'both' | 'core_content';
  source?: 'sheets' | 'local_tercatat';
}

function isSameCoreNomorDasarKegiatanTanggal(
  surat: SuratTugasData,
  row: {
    dasarNomor?: string;
    namaKegiatan?: string;
    tanggalMulai?: string;
    tanggalSelesai?: string;
    rawDraft?: SuratTugasData;
  }
): boolean {
  const dasarA = normDupDasarNomor(surat.dasarNomor);
  const dasarB = normDupDasarNomor(row.dasarNomor || row.rawDraft?.dasarNomor);
  if (dasarA.length < 2 || dasarB.length < 2 || dasarA !== dasarB) {
    return false;
  }

  const kegA = normDupText(surat.namaKegiatan);
  const kegB = normDupText(row.namaKegiatan || row.rawDraft?.namaKegiatan);
  if (!kegA || !kegB || kegA !== kegB) {
    return false;
  }

  const mulaiA = normDupDate(surat.tanggalMulai);
  const mulaiB = normDupDate(row.tanggalMulai || row.rawDraft?.tanggalMulai);
  if (!mulaiA || !mulaiB || mulaiA !== mulaiB) {
    return false;
  }

  const selesaiA = normDupDate(surat.tanggalSelesai) || mulaiA;
  const selesaiB =
    normDupDate(row.tanggalSelesai || row.rawDraft?.tanggalSelesai) || mulaiB;
  return selesaiA === selesaiB;
}

export function findDuplicateTrackedRow(
  surat: SuratTugasData,
  rows: TrackedSuratRow[]
): DuplicateSuratMatch | null {
  const targetId = (surat.id || '').trim();
  const targetFp = generateSuratFingerprint(surat);

  // 1. Prioritaskan kecocokan ID Surat yang sama persis
  for (const row of rows) {
    const idMatch = Boolean(targetId && row.idSurat.trim() === targetId);
    if (idMatch) {
      const fpMatch = getTrackedRowFingerprint(row) === targetFp;
      return {
        row,
        matchedBy: fpMatch ? 'both' : 'id',
        source: 'sheets',
      };
    }
  }

  // 2. Periksa kecocokan isi identik atau Nomor Dasar + Nama Kegiatan + Tanggal yang sama (ID berbeda)
  for (const row of rows) {
    const fpMatch = getTrackedRowFingerprint(row) === targetFp;
    const coreMatch = isSameCoreNomorDasarKegiatanTanggal(surat, row);
    if (fpMatch || coreMatch) {
      return {
        row,
        matchedBy: fpMatch ? 'fingerprint' : 'core_content',
        source: 'sheets',
      };
    }
  }
  return null;
}

export function findDuplicateSuratAcrossSources(
  surat: SuratTugasData,
  sheetRows: TrackedSuratRow[],
  localArchive: ArsipSurat[],
  extraMigrasiItems: SuratTugasData[] = []
): DuplicateSuratMatch | null {
  const liveMatch = findDuplicateTrackedRow(surat, sheetRows);
  if (liveMatch) return liveMatch;

  const targetId = (surat.id || '').trim();
  const targetFp = generateSuratFingerprint(surat);

  const toLocalTrackedRow = (draft: SuratTugasData): TrackedSuratRow => {
    const validPegawai = draft.pegawaiList.filter(
      (p) => p.nama.trim() || p.nip.trim()
    );
    const pegawaiSummary = validPegawai
      .map((p, i) => `${i + 1}. ${p.nama || '-'}${p.nip ? ` (${p.nip})` : ''}`)
      .join('\n');
    const waktuLabel = draft.statusSurat?.toLowerCase().includes('migrasi')
      ? `${formatTanggalIndo(draft.tanggalNaskah)} (${draft.statusSurat})`
      : `${formatTanggalIndo(draft.tanggalNaskah)} (Arsip Tercatat Lokal)`;

    return {
      rowNumber: 0,
      idSurat: draft.id,
      waktuInput: waktuLabel,
      nomorSurat: draft.modeSrikandi
        ? '${nomor_naskah} (Srikandi)'
        : draft.nomorSurat || '-',
      tanggalSurat: draft.tanggalNaskah || '-',
      kriteria: KRITERIA_TEXT[draft.kriteria],
      dasarAsal: draft.dasarAsal || '-',
      dasarNomor: draft.dasarNomor || '-',
      dasarTanggal: draft.dasarTanggal || '-',
      namaKegiatan: draft.namaKegiatan || '-',
      lokasiTujuan: draft.lokasiTujuan || '-',
      tanggalMulai: draft.tanggalMulai || '-',
      tanggalSelesai: draft.tanggalSelesai || '-',
      jumlahPegawai: validPegawai.length,
      daftarPegawaiRingkas:
        pegawaiSummary || (draft.kriteria === 'terlampir' ? 'Terlampir' : '-'),
      penandatangan: draft.namaPenandatangan || 'Kepala Kantor',
      rawDraft: draft,
    };
  };

  for (const item of localArchive) {
    if (item.status !== 'Tercatat') continue;
    const idMatch = Boolean(targetId && (item.data.id || '').trim() === targetId);
    const fpMatch = generateSuratFingerprint(item.data) === targetFp;
    const coreMatch = isSameCoreNomorDasarKegiatanTanggal(surat, item.data);
    if (idMatch || fpMatch || coreMatch) {
      return {
        row: toLocalTrackedRow(item.data),
        matchedBy:
          idMatch && fpMatch
            ? 'both'
            : idMatch
            ? 'id'
            : fpMatch
            ? 'fingerprint'
            : 'core_content',
        source: 'local_tercatat',
      };
    }
  }

  for (const seed of extraMigrasiItems) {
    const idMatch = Boolean(targetId && (seed.id || '').trim() === targetId);
    const fpMatch = generateSuratFingerprint(seed) === targetFp;
    const coreMatch = isSameCoreNomorDasarKegiatanTanggal(surat, seed);
    if (idMatch || fpMatch || coreMatch) {
      return {
        row: toLocalTrackedRow(seed),
        matchedBy:
          idMatch && fpMatch
            ? 'both'
            : idMatch
            ? 'id'
            : fpMatch
            ? 'fingerprint'
            : 'core_content',
        source: 'local_tercatat',
      };
    }
  }

  return null;
}

export interface CheckScheduleConflictsOptions {
  excludeIds?: string[];
  isSpdFlow?: boolean;
  skipSameActivityAndDates?: boolean;
}

function normalizeActivityKey(val?: string | null): string {
  return (val || '')
    .toLowerCase()
    .replace(/^kegiatan\s+/i, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function checkScheduleConflicts(
  targetSurat: SuratTugasData,
  sheetRows: TrackedSuratRow[],
  localArchive: ArsipSurat[] = [],
  extraMigrasiItems: SuratTugasData[] = [],
  options?: CheckScheduleConflictsOptions
): ScheduleConflict[] {
  const conflicts: ScheduleConflict[] = [];
  const targetId = (targetSurat.id || '').trim();
  const excludeSet = new Set<string>(
    [targetId, ...(options?.excludeIds || [])]
      .map((s) => (s || '').trim())
      .filter(Boolean)
  );
  const skipSameActivity = Boolean(
    options?.isSpdFlow || options?.skipSameActivityAndDates
  );
  const targetActivityKey = normalizeActivityKey(targetSurat.namaKegiatan);
  const targetNomorKey = (targetSurat.nomorSurat || '').trim().toLowerCase();

  const targetRange = parseDateRange(
    targetSurat.tanggalMulai,
    targetSurat.tanggalSelesai
  );
  if (!targetRange) return [];

  const targetStartIso = toIsoDateString(targetRange.start);
  const targetEndIso = toIsoDateString(targetRange.end);

  const targetPegawaiNips = new Map<string, string>();
  const targetPegawaiNames = new Map<string, string>();

  for (const peg of targetSurat.pegawaiList) {
    const cleanNip = normalizeNip(peg.nip);
    const cleanName = peg.nama.trim().toLowerCase();
    if (cleanNip) {
      targetPegawaiNips.set(cleanNip, peg.nama || peg.nip);
    }
    if (cleanName) {
      targetPegawaiNames.set(cleanName, peg.nama);
    }
  }

  if (targetPegawaiNips.size === 0 && targetPegawaiNames.size === 0) return [];

  const checkRecord = (
    recId: string,
    recNomor: string,
    recKegiatan: string,
    recMulai: string,
    recSelesai: string,
    pegawaiList: Array<{ nama: string; nip: string }>,
    source: 'sheets' | 'local_tercatat',
    recParentId?: string
  ) => {
    const cleanRecId = (recId || '').trim();
    const cleanParentId = (recParentId || '').trim();
    if (cleanRecId && excludeSet.has(cleanRecId)) return;
    if (cleanParentId && excludeSet.has(cleanParentId)) return;

    const existRange = parseDateRange(recMulai, recSelesai);
    if (!existRange) return;

    const existMulaiIso = toIsoDateString(existRange.start);
    const existSelesaiIso = toIsoDateString(existRange.end);

    // Abaikan baris yang berasal dari ST induk yang sama (kegiatan & rentang tanggal identik,
    // atau nomor surat & rentang tanggal identik) saat dipanggil dari alur Buat SPD / buka ulang surat
    if (
      skipSameActivity &&
      existMulaiIso === targetStartIso &&
      existSelesaiIso === targetEndIso
    ) {
      const recActivityKey = normalizeActivityKey(recKegiatan);
      const recNomorKey = (recNomor || '').trim().toLowerCase();
      const sameActivity =
        Boolean(targetActivityKey) &&
        Boolean(recActivityKey) &&
        targetActivityKey === recActivityKey;
      const sameNomor =
        Boolean(targetNomorKey) &&
        targetNomorKey !== '-' &&
        Boolean(recNomorKey) &&
        recNomorKey !== '-' &&
        targetNomorKey === recNomorKey;
      if (sameActivity || sameNomor) {
        return;
      }
    }

    // Deteksi irisan (overlap) rentang tanggal berbasis objek Date: startA <= endB && endA >= startB
    const overlaps =
      targetRange.start.getTime() <= existRange.end.getTime() &&
      targetRange.end.getTime() >= existRange.start.getTime();
    if (!overlaps) return;

    const overlapDatesDisplay = formatRentangTanggal(
      existMulaiIso,
      existSelesaiIso
    );

    for (const p of pegawaiList) {
      const cleanNip = normalizeNip(p.nip);
      const cleanName = p.nama.trim().toLowerCase();
      let matchedPegName: string | null = null;
      const matchedNip = p.nip;

      if (cleanNip && targetPegawaiNips.has(cleanNip)) {
        matchedPegName = targetPegawaiNips.get(cleanNip)!;
      } else if (!cleanNip && cleanName && targetPegawaiNames.has(cleanName)) {
        matchedPegName = targetPegawaiNames.get(cleanName)!;
      }

      if (matchedPegName) {
        const alreadyReported = conflicts.some(
          (c) =>
            c.existingIdSurat === recId &&
            ((cleanNip && normalizeNip(c.pegawaiNip) === cleanNip) ||
              c.pegawaiNama.toLowerCase() === matchedPegName!.toLowerCase())
        );
        if (!alreadyReported) {
          conflicts.push({
            pegawaiNama: matchedPegName,
            pegawaiNip: matchedNip || cleanNip,
            existingIdSurat: recId,
            existingNomorSurat: recNomor || '-',
            existingKegiatan: recKegiatan || '-',
            existingTanggalMulai: existMulaiIso,
            existingTanggalSelesai: existSelesaiIso,
            overlapDatesDisplay,
            source,
          });
        }
      }
    }
  };

  for (const row of sheetRows) {
    let pegList: Array<{ nama: string; nip: string }> = [];
    if (row.rawDraft && Array.isArray(row.rawDraft.pegawaiList)) {
      pegList = row.rawDraft.pegawaiList;
    } else if (row.daftarPegawaiRingkas) {
      const lines = row.daftarPegawaiRingkas.split('\n');
      for (const line of lines) {
        const parenMatch = line.match(/^\d*\.?\s*(.*?)(?:\s*\(([^)]+)\))?$/);
        if (parenMatch) {
          let namaPart = parenMatch[1]?.trim() || '';
          let nipPart = parenMatch[2]?.trim() || '';
          if (!nipPart) {
            const trailingNipMatch = namaPart.match(/^(.*?)\s*[-–/]\s*(\d[\d\s-]{8,})$/);
            if (trailingNipMatch) {
              namaPart = trailingNipMatch[1].trim();
              nipPart = trailingNipMatch[2].trim();
            }
          }
          if (namaPart || nipPart) {
            pegList.push({
              nama: namaPart,
              nip: nipPart,
            });
          }
        }
      }
    }
    const rawParentId = (
      row.rawDraft as (SuratTugasData & { suratTugasId?: string }) | undefined
    )?.suratTugasId;
    checkRecord(
      row.idSurat || `sheet-row-${row.rowNumber}`,
      row.nomorSurat,
      row.namaKegiatan,
      row.tanggalMulai,
      row.tanggalSelesai,
      pegList,
      'sheets',
      rawParentId
    );
  }

  for (const item of localArchive) {
    if (item.status !== 'Tercatat') continue;
    const rawParentId = (
      item.data as SuratTugasData & { suratTugasId?: string }
    )?.suratTugasId;
    checkRecord(
      item.data.id,
      item.data.nomorSurat,
      item.data.namaKegiatan,
      item.data.tanggalMulai,
      item.data.tanggalSelesai,
      item.data.pegawaiList || [],
      'local_tercatat',
      rawParentId
    );
  }

  for (const seed of extraMigrasiItems) {
    checkRecord(
      seed.id,
      seed.nomorSurat,
      seed.namaKegiatan,
      seed.tanggalMulai,
      seed.tanggalSelesai,
      seed.pegawaiList || [],
      'local_tercatat'
    );
  }

  return conflicts;
}

export const findScheduleConflictsAcrossSources = checkScheduleConflicts;

export async function findOrCreateTrackingSpreadsheet(
  accessToken: string,
  initialYear: string
): Promise<SpreadsheetSummary> {
  // Search Drive for existing app-created spreadsheet first
  const query = encodeURIComponent(
    `name='${TRACKING_SPREADSHEET_TITLE}' and mimeType='application/vnd.google-apps.spreadsheet' and trashed=false`
  );
  const searchRes = await googleFetch(
    `https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name,webViewLink)&orderBy=modifiedTime desc&pageSize=5`,
    accessToken
  );

  const existing = searchRes?.files?.[0];
  if (existing?.id) {
    return getSpreadsheetMetadata(existing.id, accessToken);
  }

  // Create new spreadsheet with the initial year sheet tab
  const created = await googleFetch(
    'https://sheets.googleapis.com/v4/spreadsheets',
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        properties: {
          title: TRACKING_SPREADSHEET_TITLE,
          locale: getValidSheetLocale(),
        },
        sheets: [
          {
            properties: {
              title: initialYear,
              gridProperties: { frozenRowCount: 1 },
            },
          },
        ],
      }),
    }
  );

  const spreadsheetId = created.spreadsheetId as string;
  const sheetId = created.sheets?.[0]?.properties?.sheetId ?? 0;

  await writeHeaderAndStyle(spreadsheetId, initialYear, sheetId, accessToken);

  return {
    spreadsheetId,
    title: created.properties?.title || TRACKING_SPREADSHEET_TITLE,
    spreadsheetUrl:
      created.spreadsheetUrl ||
      `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`,
    sheets: [
      {
        sheetId,
        title: initialYear,
        index: 0,
      },
    ],
  };
}

export async function getSpreadsheetMetadata(
  spreadsheetId: string,
  accessToken: string
): Promise<SpreadsheetSummary> {
  const data = await googleFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}?fields=spreadsheetId,spreadsheetUrl,properties.title,sheets.properties(sheetId,title,index)`,
    accessToken
  );

  const sheets: SheetTabInfo[] = (data.sheets || []).map((s: any) => ({
    sheetId: s.properties?.sheetId ?? 0,
    title: s.properties?.title || 'Sheet1',
    index: s.properties?.index ?? 0,
  }));

  return {
    spreadsheetId: data.spreadsheetId,
    title: data.properties?.title || TRACKING_SPREADSHEET_TITLE,
    spreadsheetUrl:
      data.spreadsheetUrl ||
      `https://docs.google.com/spreadsheets/d/${data.spreadsheetId}/edit`,
    sheets,
  };
}

async function writeHeaderAndStyle(
  spreadsheetId: string,
  sheetTitle: string,
  sheetId: number,
  accessToken: string
) {
  const escapedTitle = `'${sheetTitle.replace(/'/g, "''")}'`;
  await googleFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values/${encodeURIComponent(`${escapedTitle}!A1:Q1`)}?valueInputOption=USER_ENTERED`,
    accessToken,
    {
      method: 'PUT',
      body: JSON.stringify({
        values: [SHEET_HEADERS],
      }),
    }
  );

  await googleFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}:batchUpdate`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        requests: [
          {
            repeatCell: {
              range: {
                sheetId,
                startRowIndex: 0,
                endRowIndex: 1,
                startColumnIndex: 0,
                endColumnIndex: SHEET_HEADERS.length,
              },
              cell: {
                userEnteredFormat: {
                  backgroundColor: { red: 0.043, green: 0.365, blue: 0.231 },
                  textFormat: {
                    foregroundColor: { red: 1, green: 1, blue: 1 },
                    bold: true,
                  },
                },
              },
              fields: 'userEnteredFormat(backgroundColor,textFormat)',
            },
          },
          {
            updateSheetProperties: {
              properties: {
                sheetId,
                gridProperties: { frozenRowCount: 1 },
              },
              fields: 'gridProperties.frozenRowCount',
            },
          },
        ],
      }),
    }
  );
}

export async function ensureYearSheet(
  spreadsheetId: string,
  year: string,
  accessToken: string
): Promise<{ createdNew: boolean; summary: SpreadsheetSummary }> {
  const summary = await getSpreadsheetMetadata(spreadsheetId, accessToken);
  const existingTab = summary.sheets.find((s) => s.title === year);

  if (existingTab) {
    // Verify header exists in row 1 if sheet was empty
    const escaped = `'${year.replace(/'/g, "''")}'`;
    const headRes = await googleFetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
        spreadsheetId
      )}/values/${encodeURIComponent(`${escaped}!A1:B1`)}`,
      accessToken
    );
    if (!headRes.values || headRes.values.length === 0) {
      await writeHeaderAndStyle(spreadsheetId, year, existingTab.sheetId, accessToken);
    }
    return { createdNew: false, summary };
  }

  // Create new tab for the requested year (e.g. 2026, 2027)
  const batchRes = await googleFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}:batchUpdate`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        requests: [
          {
            addSheet: {
              properties: {
                title: year,
                gridProperties: { frozenRowCount: 1 },
              },
            },
          },
        ],
      }),
    }
  );

  const newSheetId =
    batchRes?.replies?.[0]?.addSheet?.properties?.sheetId ?? 0;

  await writeHeaderAndStyle(spreadsheetId, year, newSheetId, accessToken);
  const updatedSummary = await getSpreadsheetMetadata(spreadsheetId, accessToken);
  return { createdNew: true, summary: updatedSummary };
}

function parseTrackedSheetRow(
  row: string[],
  rowNumber: number
): TrackedSuratRow {
  let rawDraft: SuratTugasData | undefined;
  let extractedPegawai: Pegawai[] | undefined;
  let bukanDataGanda = false;

  if (row[16]) {
    try {
      const parsed = JSON.parse(row[16]) as Partial<SuratTugasData> & {
        pegawai?: Array<Partial<Pegawai>>;
        namaTampilan?: string;
        nipTampilan?: string;
      };
      bukanDataGanda = Boolean(parsed?.bukanDataGanda);
      if (parsed && Array.isArray(parsed.pegawaiList)) {
        rawDraft = parsed as SuratTugasData;
      } else if (parsed && Array.isArray(parsed.pegawai) && parsed.pegawai.length > 0) {
        extractedPegawai = parsed.pegawai
          .filter((p) => (p?.nama || '').trim())
          .map((p, idx) => ({
            id: p.id || `sheets-q-${rowNumber}-${idx}`,
            nama: (p.nama || '').trim(),
            nip: (p.nip || '').trim() || '-',
            pangkatGolongan: (p.pangkatGolongan || '').trim() || '-',
            jabatan: (p.jabatan || '').trim(),
            unitKerja: p.unitKerja,
            kategori: p.kategori,
            sumber: 'sheets' as const,
          }));
      } else if (
        parsed?.namaTampilan &&
        parsed.namaTampilan.trim() &&
        parsed.namaTampilan.trim() !== '-' &&
        parsed.namaTampilan.trim().toLowerCase() !== 'terlampir'
      ) {
        const nipTamp =
          parsed.nipTampilan &&
          parsed.nipTampilan.trim().toLowerCase() !== 'terlampir'
            ? parsed.nipTampilan.trim()
            : '-';
        extractedPegawai = [
          {
            id: `sheets-qt-${rowNumber}`,
            nama: parsed.namaTampilan.trim(),
            nip: nipTamp,
            pangkatGolongan: '-',
            jabatan: '',
            sumber: 'sheets',
          },
        ];
      }
    } catch {
      rawDraft = undefined;
    }
  }

  // Kolom O (index 14) adalah Daftar Pegawai; fallback ke Kolom K (index 10) jika tab lama memakai kolom K sebagai Daftar Pegawai
  const colO = row[14] || '';
  const colK = row[10] || '';
  const daftarPegawaiRingkas =
    colO ||
    (/\d{18}/.test(colK) || /^\s*1\.\s+/.test(colK) ? colK : '');

  return {
    rowNumber,
    idSurat: row[1] || '',
    waktuInput: row[2] || '',
    nomorSurat: row[3] || '',
    tanggalSurat: row[4] || '',
    kriteria: row[5] || '',
    dasarAsal: row[6] || '',
    dasarNomor: row[7] || '',
    dasarTanggal: row[8] || '',
    namaKegiatan: row[9] || '',
    lokasiTujuan: row[10] || '',
    tanggalMulai: row[11] || '',
    tanggalSelesai: row[12] || '',
    jumlahPegawai: Number(row[13]) || 0,
    daftarPegawaiRingkas,
    penandatangan: row[15] || '',
    bukanDataGanda,
    rawDraft,
    extractedPegawai,
  };
}

export async function fetchRowsForSheet(
  spreadsheetId: string,
  sheetTitle: string,
  accessToken: string
): Promise<TrackedSuratRow[]> {
  const escaped = `'${sheetTitle.replace(/'/g, "''")}'`;
  const data = await googleFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values/${encodeURIComponent(`${escaped}!A2:Q`)}`,
    accessToken
  );

  const values: string[][] = Array.isArray(data.values) ? data.values : [];
  const mappedRows = values
    .map((row, idx) => parseTrackedSheetRow(row, idx + 2))
    .filter((r) => r.idSurat || r.namaKegiatan || r.daftarPegawaiRingkas)
    .reverse();

  try {
    harvestPersonelFromTrackedRows(mappedRows);
  } catch {
    // ignore storage errors
  }

  return mappedRows;
}

function buildRowValues(
  rowNumberDisplay: number,
  surat: SuratTugasData,
  waktuInputOverride?: string
): (string | number)[] {
  const isMigrasi = Boolean(
    surat.statusSurat && surat.statusSurat.toLowerCase().includes('migrasi')
  );
  const defaultWaktu = isMigrasi
    ? `${formatTanggalIndo(surat.tanggalNaskah)} (${surat.statusSurat})`
    : new Date().toLocaleString('id-ID', {
        dateStyle: 'short',
        timeStyle: 'short',
      });
  const waktuInput = waktuInputOverride || defaultWaktu;

  const validPegawai = surat.pegawaiList.filter(
    (p) => p.nama.trim() || p.nip.trim()
  );
  const pegawaiSummary = validPegawai
    .map((p, i) => `${i + 1}. ${p.nama || '-'}${p.nip ? ` (${p.nip})` : ''}`)
    .join('\n');

  const nomorTampil = surat.modeSrikandi
    ? '${nomor_naskah} (Srikandi)'
    : surat.nomorSurat || '-';

  const payloadDraft: SuratTugasData = {
    ...surat,
    statusSurat: surat.statusSurat || 'Tercatat / Final',
  };

  return [
    rowNumberDisplay,
    surat.id,
    waktuInput,
    nomorTampil,
    surat.tanggalNaskah || '-',
    KRITERIA_TEXT[surat.kriteria],
    surat.dasarAsal || '-',
    surat.dasarNomor || '-',
    surat.dasarTanggal || '-',
    surat.namaKegiatan || '-',
    surat.lokasiTujuan || '-',
    surat.tanggalMulai || '-',
    surat.tanggalSelesai || '-',
    validPegawai.length,
    pegawaiSummary || (surat.kriteria === 'terlampir' ? 'Terlampir' : '-'),
    surat.namaPenandatangan || 'Kepala Kantor',
    JSON.stringify(payloadDraft),
  ];
}

export async function checkExistingRecordRow(
  spreadsheetId: string,
  year: string,
  suratId: string,
  accessToken: string
): Promise<{ existingRowNumber: number | null; nextRowNumberDisplay: number }> {
  const escaped = `'${year.replace(/'/g, "''")}'`;
  const data = await googleFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values/${encodeURIComponent(`${escaped}!A2:B`)}`,
    accessToken
  );

  const values: string[][] = Array.isArray(data.values) ? data.values : [];
  const foundIdx = values.findIndex((r) => r[1] === suratId);
  return {
    existingRowNumber: foundIdx !== -1 ? foundIdx + 2 : null,
    nextRowNumberDisplay: values.length + 1,
  };
}

export async function appendSuratToYearSheet(
  spreadsheetId: string,
  year: string,
  nextRowNumberDisplay: number,
  surat: SuratTugasData,
  accessToken: string
): Promise<void> {
  const escaped = `'${year.replace(/'/g, "''")}'`;
  const rowValues = buildRowValues(nextRowNumberDisplay, surat);

  await googleFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values/${encodeURIComponent(`${escaped}!A:Q`)}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        values: [rowValues],
      }),
    }
  );
}

export async function updateExistingSuratRow(
  spreadsheetId: string,
  year: string,
  rowNumber: number,
  surat: SuratTugasData,
  accessToken: string
): Promise<void> {
  const escaped = `'${year.replace(/'/g, "''")}'`;
  const rowValues = buildRowValues(rowNumber - 1, surat);

  await googleFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values/${encodeURIComponent(`${escaped}!A${rowNumber}:Q${rowNumber}`)}?valueInputOption=USER_ENTERED`,
    accessToken,
    {
      method: 'PUT',
      body: JSON.stringify({
        values: [rowValues],
      }),
    }
  );
}

export async function deleteSuratRowDirect(
  spreadsheetId: string,
  year: string,
  idSurat: string,
  rowNumberHint: number | undefined,
  accessToken: string
): Promise<{ deletedRowNumber: number }> {
  const cleanId = idSurat.trim();
  if (!cleanId) {
    throw new Error('ID Surat tidak valid untuk dihapus.');
  }
  const summary = await getSpreadsheetMetadata(spreadsheetId, accessToken);
  const sheetTab = summary.sheets.find((s) => s.title === year);
  if (!sheetTab) {
    throw new Error(`Sheet tahun "${year}" tidak ditemukan di Google Spreadsheet.`);
  }

  const escaped = `'${year.replace(/'/g, "''")}'`;
  const data = await googleFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values/${encodeURIComponent(`${escaped}!A2:B`)}`,
    accessToken
  );

  const values: string[][] = Array.isArray(data.values) ? data.values : [];
  let targetRowNumber: number | null = null;

  if (
    typeof rowNumberHint === 'number' &&
    rowNumberHint >= 2 &&
    values[rowNumberHint - 2] &&
    String(values[rowNumberHint - 2][1] || '').trim() === cleanId
  ) {
    targetRowNumber = rowNumberHint;
  } else {
    const foundIdx = values.findIndex(
      (r) => String(r[1] || '').trim() === cleanId
    );
    if (foundIdx !== -1) {
      targetRowNumber = foundIdx + 2;
    }
  }

  if (targetRowNumber === null) {
    throw new Error(
      `Data dengan ID Surat "${cleanId}" tidak ditemukan di sheet ${year}.`
    );
  }

  await googleFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}:batchUpdate`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        requests: [
          {
            deleteDimension: {
              range: {
                sheetId: sheetTab.sheetId,
                dimension: 'ROWS',
                startIndex: targetRowNumber - 1,
                endIndex: targetRowNumber,
              },
            },
          },
        ],
      }),
    }
  );

  return { deletedRowNumber: targetRowNumber };
}

export async function markNotDuplicateDirect(
  spreadsheetId: string,
  year: string,
  idSurat: string,
  rowNumberHint: number | undefined,
  accessToken: string
): Promise<{ updatedRows: number[] }> {
  const cleanId = idSurat.trim();
  if (!cleanId) {
    throw new Error('ID Surat tidak valid untuk disetujui.');
  }
  const escaped = `'${year.replace(/'/g, "''")}'`;
  const data = await googleFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values/${encodeURIComponent(`${escaped}!A2:Q`)}`,
    accessToken
  );

  const values: string[][] = Array.isArray(data.values) ? data.values : [];
  const targetRowNumbers: number[] = [];

  values.forEach((r, idx) => {
    if (String(r[1] || '').trim() === cleanId) {
      targetRowNumbers.push(idx + 2);
    }
  });

  if (
    targetRowNumbers.length === 0 &&
    typeof rowNumberHint === 'number' &&
    rowNumberHint >= 2 &&
    values[rowNumberHint - 2] &&
    String(values[rowNumberHint - 2][1] || '').trim() === cleanId
  ) {
    targetRowNumbers.push(rowNumberHint);
  }

  if (targetRowNumbers.length === 0) {
    throw new Error(
      `Data dengan ID Surat "${cleanId}" tidak ditemukan di sheet ${year}.`
    );
  }

  for (const rowNum of targetRowNumbers) {
    const existingRaw = values[rowNum - 2]?.[16] || '';
    let dataObj: Record<string, unknown> = { id: cleanId };
    if (existingRaw) {
      try {
        const parsed = JSON.parse(existingRaw);
        if (parsed && typeof parsed === 'object') {
          dataObj = parsed as Record<string, unknown>;
        }
      } catch {
        dataObj = { id: cleanId };
      }
    }
    dataObj.bukanDataGanda = true;

    await googleFetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
        spreadsheetId
      )}/values/${encodeURIComponent(`${escaped}!Q${rowNum}`)}?valueInputOption=USER_ENTERED`,
      accessToken,
      {
        method: 'PUT',
        body: JSON.stringify({
          values: [[JSON.stringify(dataObj)]],
        }),
      }
    );
  }

  return { updatedRows: targetRowNumbers };
}

export async function appendBatchSuratToYearSheet(
  spreadsheetId: string,
  year: string,
  startRowNumberDisplay: number,
  suratList: SuratTugasData[],
  accessToken: string
): Promise<void> {
  if (suratList.length === 0) return;
  const escaped = `'${year.replace(/'/g, "''")}'`;
  const values = suratList.map((item, idx) =>
    buildRowValues(startRowNumberDisplay + idx, item)
  );

  await googleFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values/${encodeURIComponent(`${escaped}!A:Q`)}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({ values }),
    }
  );
}

export interface MigrasiBatchSyncProgress {
  phase: 'preparing' | 'checking' | 'syncing' | 'done' | 'error';
  currentBatch: number;
  totalBatches: number;
  processed: number;
  totalPending: number;
  inserted: number;
  skipped: number;
  totalSource: number;
  message: string;
}

export async function syncMigrasiDatasetToSheets(params: {
  spreadsheetId: string;
  year: string;
  items: SuratTugasData[];
  accessToken: string;
  batchSize?: number;
  onProgress?: (progress: MigrasiBatchSyncProgress) => void;
}): Promise<{
  summary: SpreadsheetSummary;
  inserted: number;
  skipped: number;
  totalSource: number;
}> {
  const {
    spreadsheetId,
    year,
    items,
    accessToken,
    batchSize = 25,
    onProgress,
  } = params;

  onProgress?.({
    phase: 'preparing',
    currentBatch: 0,
    totalBatches: 0,
    processed: 0,
    totalPending: 0,
    inserted: 0,
    skipped: 0,
    totalSource: items.length,
    message: `Memastikan sheet tahun ${year} siap...`,
  });

  const { summary } = await ensureYearSheet(spreadsheetId, year, accessToken);

  onProgress?.({
    phase: 'checking',
    currentBatch: 0,
    totalBatches: 0,
    processed: 0,
    totalPending: 0,
    inserted: 0,
    skipped: 0,
    totalSource: items.length,
    message: `Memeriksa data yang sudah tercatat di Sheet ${year}...`,
  });

  const existingRows = await fetchRowsForSheet(
    summary.spreadsheetId,
    year,
    accessToken
  );

  const existingIds = new Set(
    existingRows.map((r) => r.idSurat.trim()).filter(Boolean)
  );
  const existingFingerprints = new Set(
    existingRows.map((r) => getTrackedRowFingerprint(r)).filter(Boolean)
  );

  const pendingItems: SuratTugasData[] = [];
  let skipped = 0;

  for (const item of items) {
    const id = (item.id || '').trim();
    const fp = generateSuratFingerprint(item);
    if ((id && existingIds.has(id)) || (fp && existingFingerprints.has(fp))) {
      skipped += 1;
      continue;
    }
    if (id) existingIds.add(id);
    pendingItems.push(item);
  }

  if (pendingItems.length === 0) {
    onProgress?.({
      phase: 'done',
      currentBatch: 0,
      totalBatches: 0,
      processed: 0,
      totalPending: 0,
      inserted: 0,
      skipped,
      totalSource: items.length,
      message: `Seluruh ${items.length} data awal sudah tercatat di Sheet ${year} (${skipped} dilewati karena sudah ada).`,
    });
    return {
      summary,
      inserted: 0,
      skipped,
      totalSource: items.length,
    };
  }

  const totalBatches = Math.ceil(pendingItems.length / batchSize);
  let nextRowNumberDisplay = existingRows.length + 1;
  let inserted = 0;

  for (let batchIdx = 0; batchIdx < totalBatches; batchIdx++) {
    const start = batchIdx * batchSize;
    const batch = pendingItems.slice(start, start + batchSize);

    onProgress?.({
      phase: 'syncing',
      currentBatch: batchIdx + 1,
      totalBatches,
      processed: start,
      totalPending: pendingItems.length,
      inserted,
      skipped,
      totalSource: items.length,
      message: `Mengirim batch ${batchIdx + 1}/${totalBatches} (${batch.length} baris ke Sheet ${year})...`,
    });

    await appendBatchSuratToYearSheet(
      summary.spreadsheetId,
      year,
      nextRowNumberDisplay,
      batch,
      accessToken
    );

    nextRowNumberDisplay += batch.length;
    inserted += batch.length;

    onProgress?.({
      phase: 'syncing',
      currentBatch: batchIdx + 1,
      totalBatches,
      processed: inserted,
      totalPending: pendingItems.length,
      inserted,
      skipped,
      totalSource: items.length,
      message: `Batch ${batchIdx + 1}/${totalBatches} tersimpan (${inserted}/${pendingItems.length} data baru).`,
    });

    if (batchIdx < totalBatches - 1) {
      await new Promise((resolve) => window.setTimeout(resolve, 350));
    }
  }

  onProgress?.({
    phase: 'done',
    currentBatch: totalBatches,
    totalBatches,
    processed: inserted,
    totalPending: pendingItems.length,
    inserted,
    skipped,
    totalSource: items.length,
    message: `Sinkronisasi selesai: ${inserted} data baru ditambahkan ke Sheet ${year}, ${skipped} data duplikat dilewati.`,
  });

  return {
    summary,
    inserted,
    skipped,
    totalSource: items.length,
  };
}

/**
 * Mengunci Google Spreadsheet agar:
 * 1. Link dapat diakses orang lain sebagai VIEWER (Hanya Lihat), tidak dapat mengedit.
 * 2. Setiap tab sheet diproteksi (addProtectedRange) agar hanya akun pemilik
 *    (bondowosobarjas2019.007@gmail.com) dan skrip resmi aplikasi yang bisa mengubah isi sel.
 */
export async function setSpreadsheetViewOnlyAndProtected(
  spreadsheetId: string,
  accessToken: string
): Promise<{
  protectedTabsCount: number;
  anyoneViewerSet: boolean;
}> {
  // 1. Check existing Drive permissions
  const permsRes = await googleFetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
      spreadsheetId
    )}/permissions?fields=permissions(id,type,role,emailAddress)`,
    accessToken
  );

  const permissions: Array<{
    id: string;
    type: string;
    role: string;
    emailAddress?: string;
  }> = Array.isArray(permsRes?.permissions) ? permsRes.permissions : [];

  let anyoneViewerSet = false;
  const anyonePerm = permissions.find((p) => p.type === 'anyone');

  if (anyonePerm) {
    if (anyonePerm.role !== 'reader') {
      await googleFetch(
        `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
          spreadsheetId
        )}/permissions/${encodeURIComponent(anyonePerm.id)}`,
        accessToken,
        {
          method: 'PATCH',
          body: JSON.stringify({ role: 'reader' }),
        }
      );
    }
    anyoneViewerSet = true;
  } else {
    await googleFetch(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
        spreadsheetId
      )}/permissions`,
      accessToken,
      {
        method: 'POST',
        body: JSON.stringify({
          role: 'reader',
          type: 'anyone',
        }),
      }
    );
    anyoneViewerSet = true;
  }

  // Downgrade any non-owner writer permissions to reader
  for (const perm of permissions) {
    if (
      perm.type === 'user' &&
      perm.role !== 'owner' &&
      perm.role !== 'reader' &&
      perm.emailAddress?.toLowerCase() !== OWNER_GOOGLE_EMAIL.toLowerCase()
    ) {
      await googleFetch(
        `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
          spreadsheetId
        )}/permissions/${encodeURIComponent(perm.id)}`,
        accessToken,
        {
          method: 'PATCH',
          body: JSON.stringify({ role: 'reader' }),
        }
      );
    }
  }

  // 2. Protect sheet tabs inside Google Sheets against manual edits by non-owners
  const meta = await googleFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}?fields=sheets(properties(sheetId,title),protectedRanges(protectedRangeId,range))`,
    accessToken
  );

  const requests: Record<string, unknown>[] = [];
  for (const sheet of meta?.sheets || []) {
    const sheetId = sheet?.properties?.sheetId;
    if (typeof sheetId !== 'number') continue;
    const alreadyProtected = Array.isArray(sheet.protectedRanges)
      ? sheet.protectedRanges.some(
          (pr: any) =>
            pr?.range?.sheetId === sheetId &&
            pr?.range?.startRowIndex === undefined &&
            pr?.range?.startColumnIndex === undefined
        )
      : false;
    if (!alreadyProtected) {
      requests.push({
        addProtectedRange: {
          protectedRange: {
            range: { sheetId },
            description:
              'Terkunci: hanya dapat diubah melalui aplikasi SiTugas Kemenag Jember',
            warningOnly: false,
            editors: {
              users: [OWNER_GOOGLE_EMAIL],
            },
          },
        },
      });
    }
  }

  if (requests.length > 0) {
    await googleFetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
        spreadsheetId
      )}:batchUpdate`,
      accessToken,
      {
        method: 'POST',
        body: JSON.stringify({ requests }),
      }
    );
  }

  return {
    protectedTabsCount: requests.length,
    anyoneViewerSet,
  };
}

// =========================================================================
// APPS SCRIPT SERVER RELAY CLIENT (for centralized owner spreadsheet access)
// =========================================================================

export interface BridgeStatusResponse {
  ok: boolean;
  bridgeConfigured: boolean;
  serverConfigured: boolean;
  ownerEmail: string;
  spreadsheetUrl?: string;
}

export interface BridgeUpsertResponse {
  ok: boolean;
  needsOverwriteConfirm?: boolean;
  existingRowNumber?: number;
  savedRowNumber?: number;
  createdNew?: boolean;
  updatedExisting?: boolean;
  spreadsheetId?: string;
  title?: string;
  spreadsheetUrl?: string;
  sheets?: SheetTabInfo[];
  error?: string;
}

function buildBridgeHeaders(customWebhookUrl?: string): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (customWebhookUrl && customWebhookUrl.trim()) {
    headers['x-apps-script-url'] = customWebhookUrl.trim();
  }
  return headers;
}

export async function fetchSheetsBridgeStatus(
  customWebhookUrl?: string
): Promise<BridgeStatusResponse> {
  const res = await fetch('/api/sheets-tracking?action=status', {
    headers: buildBridgeHeaders(customWebhookUrl),
  });
  const data = await res.json().catch(() => ({}));
  return {
    ok: Boolean(data?.ok),
    bridgeConfigured: Boolean(data?.bridgeConfigured),
    serverConfigured: Boolean(data?.serverConfigured),
    ownerEmail: data?.ownerEmail || OWNER_GOOGLE_EMAIL,
    spreadsheetUrl: data?.spreadsheetUrl,
  };
}

export async function fetchBridgeMetadata(
  customWebhookUrl?: string
): Promise<SpreadsheetSummary> {
  const res = await fetch('/api/sheets-tracking?action=meta', {
    headers: buildBridgeHeaders(customWebhookUrl),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.ok) {
    throw new Error(
      data?.error || 'Gagal membaca metadata spreadsheet pemilik.'
    );
  }
  return {
    spreadsheetId: data.spreadsheetId,
    title: data.title || TRACKING_SPREADSHEET_TITLE,
    spreadsheetUrl:
      data.spreadsheetUrl ||
      `https://docs.google.com/spreadsheets/d/${data.spreadsheetId}/edit`,
    sheets: Array.isArray(data.sheets) ? data.sheets : [],
  };
}

export async function fetchBridgeYearRows(
  year: string,
  customWebhookUrl?: string
): Promise<{ summary: SpreadsheetSummary; rows: TrackedSuratRow[] }> {
  const res = await fetch(
    `/api/sheets-tracking?action=list&year=${encodeURIComponent(year)}`,
    {
      headers: buildBridgeHeaders(customWebhookUrl),
    }
  );
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.ok) {
    throw new Error(
      data?.error || `Gagal memuat data sheet ${year} dari spreadsheet pemilik.`
    );
  }

  const rawRows: Array<{ rowNumber: number; values: string[] }> = Array.isArray(
    data.rows
  )
    ? data.rows
    : [];

  const rows: TrackedSuratRow[] = rawRows
    .map((entry) => parseTrackedSheetRow(entry.values || [], entry.rowNumber))
    .filter((r) => r.idSurat || r.namaKegiatan || r.daftarPegawaiRingkas)
    .reverse();

  try {
    harvestPersonelFromTrackedRows(rows);
  } catch {
    // ignore storage errors
  }

  return {
    summary: {
      spreadsheetId: data.spreadsheetId,
      title: data.title || TRACKING_SPREADSHEET_TITLE,
      spreadsheetUrl:
        data.spreadsheetUrl ||
        `https://docs.google.com/spreadsheets/d/${data.spreadsheetId}/edit`,
      sheets: Array.isArray(data.sheets) ? data.sheets : [],
    },
    rows,
  };
}

export async function ensureBridgeYearSheet(
  year: string,
  customWebhookUrl?: string
): Promise<{ createdNew: boolean; summary: SpreadsheetSummary }> {
  const res = await fetch('/api/sheets-tracking', {
    method: 'POST',
    headers: buildBridgeHeaders(customWebhookUrl),
    body: JSON.stringify({
      action: 'ensureYear',
      year,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.ok) {
    throw new Error(
      data?.error || `Gagal membuat sheet tahun ${year} di spreadsheet pemilik.`
    );
  }
  return {
    createdNew: Boolean(data.createdNew),
    summary: {
      spreadsheetId: data.spreadsheetId,
      title: data.title || TRACKING_SPREADSHEET_TITLE,
      spreadsheetUrl:
        data.spreadsheetUrl ||
        `https://docs.google.com/spreadsheets/d/${data.spreadsheetId}/edit`,
      sheets: Array.isArray(data.sheets) ? data.sheets : [],
    },
  };
}

export async function upsertSuratViaBridge(
  year: string,
  surat: SuratTugasData,
  overwriteConfirmed = true,
  customWebhookUrl?: string
): Promise<BridgeUpsertResponse> {
  const normalizedSurat: SuratTugasData = {
    ...surat,
    statusSurat: surat.statusSurat || 'Tercatat / Final',
  };
  const rowValues = buildRowValues(1, normalizedSurat);
  let res: Response;
  try {
    res = await fetch('/api/sheets-tracking', {
      method: 'POST',
      headers: buildBridgeHeaders(customWebhookUrl),
      body: JSON.stringify({
        action: 'upsert',
        year,
        suratId: normalizedSurat.id,
        status: normalizedSurat.statusSurat,
        rowValues,
        overwriteConfirmed: overwriteConfirmed !== false,
      }),
    });
  } catch (err) {
    throw new Error(
      err instanceof Error
        ? `Koneksi ke server Google Sheets terputus (${err.message}).`
        : 'Tidak dapat terhubung ke jaringan atau jembatan Google Sheets.'
    );
  }
  const data = (await res.json().catch(() => ({}))) as BridgeUpsertResponse;
  if (!res.ok || data.ok === false) {
    throw new Error(
      data?.error ||
        `Gagal menyimpan Surat Tugas ke Google Sheets (HTTP ${res.status}).`
    );
  }
  return data;
}

export function buildSpdRowValues(
  spd: SpdFormData,
  rowNumberDisplay = 1
): (string | number)[] {
  const waktuInput = new Date().toLocaleString('id-ID', {
    dateStyle: 'short',
    timeStyle: 'short',
  });
  const pemimpin = spd.pegawaiList[0] || {
    nama: '-',
    nip: '',
    pangkatGolongan: '',
    jabatan: '',
  };
  const pengikutSummary =
    spd.pegawaiList
      .slice(1)
      .map(
        (p, i) => `${i + 1}. ${p.nama || '-'}${p.nip ? ` (${p.nip})` : ''}`
      )
      .join('\n') || '-';

  return [
    rowNumberDisplay,
    spd.nomorSpd || `SPD-${Date.now()}`,
    waktuInput,
    spd.nomorSpd || '-',
    spd.tanggalSpd || '-',
    spd.ppkNama || '-',
    pemimpin.nama || '-',
    pemimpin.nip || '-',
    pemimpin.pangkatGolongan || '-',
    pemimpin.jabatan || '-',
    spd.tingkatBiaya || 'Tingkat C',
    spd.maksudPerjalanan || '-',
    spd.alatAngkutan || 'Kendaraan Umum / Darat',
    `${spd.tempatBerangkat} -> ${spd.kotaTujuan} (${spd.tujuanLengkap})`,
    `${spd.tanggalBerangkat} s.d. ${spd.tanggalKembali}`,
    `${spd.lamaHari} Hari`,
    JSON.stringify(spd),
  ];
}

export async function upsertSpdViaBridge(
  year: string,
  spd: SpdFormData,
  customWebhookUrl?: string
): Promise<BridgeUpsertResponse> {
  const rowValues = buildSpdRowValues(spd, 1);
  let res: Response;
  try {
    res = await fetch('/api/sheets-tracking', {
      method: 'POST',
      headers: buildBridgeHeaders(customWebhookUrl),
      body: JSON.stringify({
        action: 'upsert',
        year,
        recordType: 'SPD',
        spdId: spd.nomorSpd || `SPD-${Date.now()}`,
        rowValues,
        overwriteConfirmed: true,
      }),
    });
  } catch (err) {
    throw new Error(
      err instanceof Error
        ? `Koneksi ke server Google Sheets terputus (${err.message}).`
        : 'Tidak dapat terhubung ke jaringan atau jembatan Google Sheets.'
    );
  }
  const data = (await res.json().catch(() => ({}))) as BridgeUpsertResponse;
  if (!res.ok || data.ok === false) {
    throw new Error(
      data?.error ||
        `Gagal menyimpan data SPD ke Google Sheets (HTTP ${res.status}).`
    );
  }
  return data;
}

export interface BridgeDeleteResponse {
  ok: boolean;
  deletedRowNumber?: number;
  idSurat?: string;
  tahun?: string;
  spreadsheetId?: string;
  title?: string;
  spreadsheetUrl?: string;
  sheets?: SheetTabInfo[];
  error?: string;
}

export async function deleteSuratViaBridge(
  tahun: string,
  idSurat: string,
  customWebhookUrl?: string
): Promise<BridgeDeleteResponse> {
  let res: Response;
  try {
    res = await fetch('/api/sheets-tracking', {
      method: 'POST',
      headers: buildBridgeHeaders(customWebhookUrl),
      body: JSON.stringify({
        action: 'delete',
        tahun,
        idSurat,
      }),
    });
  } catch (err) {
    throw new Error(
      err instanceof Error
        ? `Koneksi ke server Google Sheets terputus (${err.message}).`
        : 'Tidak dapat terhubung ke jaringan atau jembatan Google Sheets.'
    );
  }

  const data = (await res.json().catch(() => ({}))) as BridgeDeleteResponse;
  if (!res.ok || data.ok === false) {
    throw new Error(
      data?.error ||
        `Gagal menghapus data dari Google Sheets (HTTP ${res.status}).`
    );
  }
  return data;
}

export interface BridgeMarkNotDuplicateResponse {
  ok: boolean;
  idSurat?: string;
  tahun?: string;
  bukanDataGanda?: boolean;
  updatedRows?: number[];
  error?: string;
}

export async function markNotDuplicateViaBridge(
  tahun: string,
  idSurat: string,
  customWebhookUrl?: string
): Promise<BridgeMarkNotDuplicateResponse> {
  let res: Response;
  try {
    res = await fetch('/api/sheets-tracking', {
      method: 'POST',
      headers: buildBridgeHeaders(customWebhookUrl),
      body: JSON.stringify({
        action: 'mark_not_duplicate',
        tahun,
        idSurat,
      }),
    });
  } catch (err) {
    throw new Error(
      err instanceof Error
        ? `Koneksi ke server Google Sheets terputus (${err.message}).`
        : 'Tidak dapat terhubung ke jaringan atau jembatan Google Sheets.'
    );
  }

  const data = (await res
    .json()
    .catch(() => ({}))) as BridgeMarkNotDuplicateResponse;
  if (!res.ok || data.ok === false) {
    throw new Error(
      data?.error ||
        `Gagal menyimpan status bukan data ganda ke Google Sheets (HTTP ${res.status}).`
    );
  }
  return data;
}

const BUKAN_DATA_GANDA_STORAGE_KEY = 'situgas_kemenag_jember_bukan_ganda_v1';

export function makeBukanDataGandaKey(tahun: string, idSurat: string): string {
  return `${tahun.trim()}::${idSurat.trim()}`;
}

export function loadLocalBukanDataGandaKeys(): string[] {
  try {
    const raw = localStorage.getItem(BUKAN_DATA_GANDA_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
      : [];
  } catch {
    return [];
  }
}

export function saveLocalBukanDataGandaKey(
  tahun: string,
  idSurat: string
): string[] {
  const key = makeBukanDataGandaKey(tahun, idSurat);
  const existing = loadLocalBukanDataGandaKeys();
  if (!existing.includes(key)) {
    const updated = [...existing, key];
    try {
      localStorage.setItem(BUKAN_DATA_GANDA_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // ignore storage quota errors
    }
    return updated;
  }
  return existing;
}

function normDupText(val?: string | null): string {
  const cleaned = (val || '')
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (
    !cleaned ||
    cleaned === '-' ||
    cleaned === 'nihil' ||
    cleaned === 'tidak ada' ||
    cleaned === 'n a'
  ) {
    return '';
  }
  return cleaned;
}

function normDupDate(val?: string | null): string {
  const raw = (val || '').trim();
  if (!raw || raw === '-') return '';
  const parsed = parseFlexibleDate(raw);
  if (parsed) return toIsoDateString(parsed);
  return normDupText(raw);
}

function normDupDasarNomor(val?: string | null): string {
  const cleaned = (val || '').trim().toLowerCase().replace(/\s+/g, '');
  if (
    !cleaned ||
    cleaned === '-' ||
    cleaned === 'nihil' ||
    cleaned === 'tidakada' ||
    cleaned === 'n/a' ||
    cleaned === 'na' ||
    cleaned === 'lisan'
  ) {
    return '';
  }
  return cleaned;
}

function extractDupPegawaiTokens(row: TrackedSuratRow): {
  nips: Set<string>;
  names: Set<string>;
} {
  const nips = new Set<string>();
  const names = new Set<string>();

  if (row.rawDraft && Array.isArray(row.rawDraft.pegawaiList)) {
    for (const p of row.rawDraft.pegawaiList) {
      const nip = normalizeNip(p.nip || '');
      if (nip.length >= 5) nips.add(nip);
      const nama = normDupText(p.nama);
      if (nama && nama !== 'terlampir') names.add(nama);
    }
  }

  const lines = (row.daftarPegawaiRingkas || '').split(/\n|;/);
  for (const line of lines) {
    const parenMatches = line.matchAll(/\(([^)]+)\)/g);
    for (const m of parenMatches) {
      const nip = normalizeNip(m[1] || '');
      if (nip.length >= 5) nips.add(nip);
    }
    const cleanName = normDupText(
      line.replace(/^\d+\.\s*/, '').replace(/\([^)]*\)/g, '')
    );
    if (cleanName && cleanName !== 'terlampir') {
      names.add(cleanName);
    }
  }

  return { nips, names };
}

function hasPegawaiTokenOverlap(
  a: { nips: Set<string>; names: Set<string> },
  b: { nips: Set<string>; names: Set<string> }
): boolean {
  for (const nip of a.nips) {
    if (b.nips.has(nip)) return true;
  }
  for (const name of a.names) {
    if (b.names.has(name)) return true;
  }
  return false;
}

export function detectPotentialDuplicateRows<T extends TrackedSuratRow>(
  rows: T[],
  selectedYear: string,
  localApprovedKeys: Set<string>
): Map<T, string[]> {
  const result = new Map<T, Set<string>>();

  const addMatch = (rowA: T, rowB: T) => {
    const idA = (rowA.idSurat || '').trim() || `Baris #${rowA.rowNumber || '-'}`;
    const idB = (rowB.idSurat || '').trim() || `Baris #${rowB.rowNumber || '-'}`;
    if (!result.has(rowA)) result.set(rowA, new Set());
    if (!result.has(rowB)) result.set(rowB, new Set());
    result.get(rowA)!.add(idB);
    result.get(rowB)!.add(idA);
  };

  interface RowMeta {
    row: T;
    id: string;
    kegiatan: string;
    tglMulai: string;
    tglSelesai: string;
    dasarNomor: string;
    pegawai: { nips: Set<string>; names: Set<string> };
  }

  const eligible: RowMeta[] = [];
  for (const row of rows) {
    const id = (row.idSurat || '').trim();
    const approved = Boolean(
      row.bukanDataGanda ||
        row.rawDraft?.bukanDataGanda ||
        (id &&
          (localApprovedKeys.has(makeBukanDataGandaKey(selectedYear, id)) ||
            localApprovedKeys.has(id)))
    );
    if (approved) continue;

    const kegiatan = normDupText(row.namaKegiatan || row.rawDraft?.namaKegiatan);
    const tglMulai = normDupDate(row.tanggalMulai || row.rawDraft?.tanggalMulai);
    const tglSelesai =
      normDupDate(row.tanggalSelesai || row.rawDraft?.tanggalSelesai) || tglMulai;
    const dasarNomor = normDupDasarNomor(
      row.dasarNomor || row.rawDraft?.dasarNomor
    );
    const pegawai = extractDupPegawaiTokens(row);

    eligible.push({
      row,
      id,
      kegiatan,
      tglMulai,
      tglSelesai,
      dasarNomor,
      pegawai,
    });
  }

  // 1. Exact same non-empty ID Surat
  const byId = new Map<string, RowMeta[]>();
  for (const item of eligible) {
    if (!item.id) continue;
    const list = byId.get(item.id) || [];
    list.push(item);
    byId.set(item.id, list);
  }
  for (const group of byId.values()) {
    if (group.length < 2) continue;
    for (let i = 0; i < group.length; i++) {
      for (let j = i + 1; j < group.length; j++) {
        addMatch(group[i].row, group[j].row);
      }
    }
  }

  // 2. Same normalized Nama Kegiatan + Tanggal Mulai/Selesai + (Pegawai overlap OR Nomor Dasar)
  const byKegiatanDates = new Map<string, RowMeta[]>();
  for (const item of eligible) {
    if (!item.kegiatan || !item.tglMulai) continue;
    const key = `${item.kegiatan}||${item.tglMulai}||${item.tglSelesai}`;
    const list = byKegiatanDates.get(key) || [];
    list.push(item);
    byKegiatanDates.set(key, list);
  }
  for (const group of byKegiatanDates.values()) {
    if (group.length < 2) continue;
    for (let i = 0; i < group.length; i++) {
      for (let j = i + 1; j < group.length; j++) {
        const a = group[i];
        const b = group[j];
        const sameDasar = Boolean(a.dasarNomor && a.dasarNomor === b.dasarNomor);
        const pegawaiOverlap = hasPegawaiTokenOverlap(a.pegawai, b.pegawai);
        if (pegawaiOverlap || sameDasar) {
          addMatch(a.row, b.row);
        }
      }
    }
  }

  // 3. Same specific Nomor Dasar + Tanggal Mulai + Pegawai overlap (catches slight title variations)
  const byDasarDate = new Map<string, RowMeta[]>();
  for (const item of eligible) {
    if (item.dasarNomor.length < 4 || !item.tglMulai) continue;
    const key = `${item.dasarNomor}||${item.tglMulai}`;
    const list = byDasarDate.get(key) || [];
    list.push(item);
    byDasarDate.set(key, list);
  }
  for (const group of byDasarDate.values()) {
    if (group.length < 2) continue;
    for (let i = 0; i < group.length; i++) {
      for (let j = i + 1; j < group.length; j++) {
        const a = group[i];
        const b = group[j];
        if (hasPegawaiTokenOverlap(a.pegawai, b.pegawai)) {
          addMatch(a.row, b.row);
        }
      }
    }
  }

  const out = new Map<T, string[]>();
  for (const [row, ids] of result.entries()) {
    out.set(row, Array.from(ids));
  }
  return out;
}

function cleanSheetCellText(val?: string | null): string {
  const s = (val || '').trim();
  if (!s || s === '-') return '';
  return s;
}

function toIsoDateOrFallback(
  raw: string | undefined | null,
  fallback: string
): string {
  const s = cleanSheetCellText(raw);
  if (!s) return fallback;
  const parsed = parseFlexibleDate(s);
  return parsed ? toIsoDateString(parsed) : fallback;
}

function inferKriteriaFromTrackedRow(
  rawKriteria: string | undefined,
  pegawaiCount: number
): KriteriaKeberangkatan {
  const lower = (rawKriteria || '').toLowerCase();
  if (lower.includes('terlampir') || lower.includes('> 3')) return 'terlampir';
  if (lower.includes('2-3') || lower.includes('tiga')) return 'tiga_orang';
  if (lower.includes('sendiri') || lower.includes('1 orang')) return 'sendiri';
  if (pegawaiCount > 3) return 'terlampir';
  if (pegawaiCount >= 2) return 'tiga_orang';
  return 'sendiri';
}

export function resolveSuratTugasFromTrackedRow(
  row: TrackedSuratRow
): SuratTugasData {
  const today = new Date().toISOString().slice(0, 10);

  if (row.rawDraft) {
    const raw = row.rawDraft;
    const rawPegawai = Array.isArray(raw.pegawaiList) ? raw.pegawaiList : [];
    const hasValidRawPegawai = rawPegawai.some(
      (p) => (p.nama || '').trim() && (p.nama || '').trim() !== '-'
    );
    const fallbackPegawai =
      !hasValidRawPegawai &&
      row.extractedPegawai &&
      row.extractedPegawai.length > 0
        ? row.extractedPegawai
        : !hasValidRawPegawai
        ? extractPegawaiFromRingkasText(row.daftarPegawaiRingkas)
        : [];
    const pegawaiList = (hasValidRawPegawai ? rawPegawai : fallbackPegawai).map(
      (p, idx) => ({
        ...p,
        id: p.id || `tracked-peg-${row.rowNumber || 0}-${idx}`,
        nama: (p.nama || '').trim(),
        nip: (p.nip || '').trim(),
        pangkatGolongan: (p.pangkatGolongan || '').trim(),
        jabatan: (p.jabatan || '').trim(),
      })
    );

    const tanggalMulai = toIsoDateOrFallback(
      raw.tanggalMulai || row.tanggalMulai,
      toIsoDateOrFallback(raw.tanggalNaskah || row.tanggalSurat, today)
    );
    const tanggalSelesai = toIsoDateOrFallback(
      raw.tanggalSelesai || row.tanggalSelesai,
      tanggalMulai
    );
    const tanggalNaskah = toIsoDateOrFallback(
      raw.tanggalNaskah || row.tanggalSurat,
      tanggalMulai
    );
    const dasarTanggal = toIsoDateOrFallback(
      raw.dasarTanggal || row.dasarTanggal,
      tanggalNaskah
    );

    return {
      ...raw,
      id:
        cleanSheetCellText(raw.id) ||
        cleanSheetCellText(row.idSurat) ||
        `sheet-row-${row.rowNumber || Date.now()}`,
      kriteria:
        raw.kriteria ||
        inferKriteriaFromTrackedRow(row.kriteria, pegawaiList.length),
      modeSrikandi: Boolean(raw.modeSrikandi),
      nomorSurat: cleanSheetCellText(raw.nomorSurat),
      tanggalNaskah,
      kopVarian: raw.kopVarian || 'whatsapp',
      dasarAsal:
        cleanSheetCellText(raw.dasarAsal) || cleanSheetCellText(row.dasarAsal),
      dasarNomor:
        cleanSheetCellText(raw.dasarNomor) || cleanSheetCellText(row.dasarNomor),
      dasarTanggal,
      namaKegiatan:
        cleanSheetCellText(raw.namaKegiatan) ||
        cleanSheetCellText(row.namaKegiatan),
      menimbangCustom: (raw.menimbangCustom || '').trim(),
      gunakanMenimbangCustom: Boolean(raw.gunakanMenimbangCustom),
      lokasiTujuan:
        cleanSheetCellText(raw.lokasiTujuan) ||
        cleanSheetCellText(row.lokasiTujuan) ||
        'Jember',
      tanggalMulai,
      tanggalSelesai,
      pegawaiList,
      jabatanPenandatangan:
        cleanSheetCellText(raw.jabatanPenandatangan) || 'Kepala Kantor',
      namaPenandatangan:
        cleanSheetCellText(raw.namaPenandatangan) ||
        cleanSheetCellText(row.penandatangan) ||
        'Dr. SANTOSO, S.Ag, M.Pd.',
    };
  }

  const pegawaiList: Pegawai[] =
    row.extractedPegawai && row.extractedPegawai.length > 0
      ? row.extractedPegawai.map((p, idx) => ({
          ...p,
          id: p.id || `tracked-ext-${row.rowNumber || 0}-${idx}`,
        }))
      : extractPegawaiFromRingkasText(row.daftarPegawaiRingkas);

  const rawNomor = cleanSheetCellText(row.nomorSurat);
  const modeSrikandi =
    !rawNomor ||
    rawNomor.includes('${nomor_naskah}') ||
    rawNomor.toLowerCase().includes('srikandi');

  const tanggalMulai = toIsoDateOrFallback(
    row.tanggalMulai,
    toIsoDateOrFallback(row.tanggalSurat, today)
  );
  const tanggalSelesai = toIsoDateOrFallback(row.tanggalSelesai, tanggalMulai);
  const tanggalNaskah = toIsoDateOrFallback(row.tanggalSurat, tanggalMulai);
  const dasarTanggal = toIsoDateOrFallback(row.dasarTanggal, tanggalNaskah);

  return {
    id:
      cleanSheetCellText(row.idSurat) ||
      `sheet-row-${row.rowNumber || Date.now()}`,
    kriteria: inferKriteriaFromTrackedRow(row.kriteria, pegawaiList.length),
    modeSrikandi,
    nomorSurat: modeSrikandi ? '' : rawNomor,
    tanggalNaskah,
    kopVarian: 'whatsapp',
    dasarAsal: cleanSheetCellText(row.dasarAsal),
    dasarNomor: cleanSheetCellText(row.dasarNomor),
    dasarTanggal,
    namaKegiatan: cleanSheetCellText(row.namaKegiatan),
    menimbangCustom: '',
    gunakanMenimbangCustom: false,
    lokasiTujuan: cleanSheetCellText(row.lokasiTujuan) || 'Jember',
    tanggalMulai,
    tanggalSelesai,
    pegawaiList,
    jabatanPenandatangan: 'Kepala Kantor',
    namaPenandatangan:
      cleanSheetCellText(row.penandatangan) || 'Dr. SANTOSO, S.Ag, M.Pd.',
    bukanDataGanda: row.bukanDataGanda,
  };
}

export function validateTrackedRowForDirectDownload(row: TrackedSuratRow): {
  ok: boolean;
  draft: SuratTugasData;
  reason?: string;
} {
  const draft = resolveSuratTugasFromTrackedRow(row);
  const hasKegiatan = Boolean(
    draft.namaKegiatan &&
      draft.namaKegiatan.trim() !== '' &&
      draft.namaKegiatan.trim() !== '-'
  );
  const hasPegawai = draft.pegawaiList.some((p) => {
    const nama = (p.nama || '').trim();
    return Boolean(nama && nama !== '-' && nama.toLowerCase() !== 'terlampir');
  });

  if (!row.rawDraft && (!hasKegiatan || !hasPegawai)) {
    return {
      ok: false,
      draft,
      reason:
        "Data rincian surat pada baris lama ini belum memiliki Data JSON lengkap untuk dicetak langsung. Silakan klik tombol 'Salin ke Editor' untuk melengkapi terlebih dahulu.",
    };
  }

  if (!hasKegiatan || !hasPegawai) {
    return {
      ok: false,
      draft,
      reason:
        "Data rincian kegiatan atau pegawai pada baris ini belum lengkap untuk diunduh. Silakan klik tombol 'Salin ke Editor' untuk melengkapi terlebih dahulu.",
    };
  }

  return { ok: true, draft };
}



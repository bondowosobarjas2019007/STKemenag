/**
 * Data Hari Libur Nasional & Cuti Bersama ASN Indonesia Tahun 2026 & 2027.
 *
 * CATATAN PENTING (perkiraan/cek SKB 3 Menteri terbaru):
 * Tanggal hari libur keagamaan (Isra Mikraj, Tahun Baru Imlek, Nyepi,
 * Idul Fitri, Waisak, Idul Adha, Tahun Baru Islam, Maulid Nabi) dan daftar
 * Cuti Bersama ASN dapat berubah mengikuti revisi SKB 3 Menteri terbaru
 * (Menteri Agama, Menteri Ketenagakerjaan, dan Menteri PANRB) serta
 * hasil Sidang Isbat Kementerian Agama RI.
 *
 * Perbarui array `LIBUR_ASN_DATA` di bawah ini jika terbit perubahan resmi.
 */

export type JenisLiburAsn = 'libur_nasional' | 'cuti_bersama';

export interface LiburAsnEntry {
  tanggal: string; // Format ISO YYYY-MM-DD
  nama: string;
  jenis: JenisLiburAsn;
  keterangan?: string;
}

export const LIBUR_ASN_DATA: LiburAsnEntry[] = [
  // =========================================================================
  // TAHUN 2026 (perkiraan/cek SKB 3 Menteri terbaru)
  // =========================================================================
  // --- Hari Libur Nasional 2026 ---
  {
    tanggal: '2026-01-01',
    nama: 'Tahun Baru 2026 Masehi',
    jenis: 'libur_nasional',
  },
  {
    tanggal: '2026-01-16',
    nama: 'Isra Mikraj Nabi Muhammad SAW',
    jenis: 'libur_nasional',
    keterangan: 'perkiraan/cek SKB 3 Menteri terbaru',
  },
  {
    tanggal: '2026-02-17',
    nama: 'Tahun Baru Imlek 2577 Kongzili',
    jenis: 'libur_nasional',
    keterangan: 'perkiraan/cek SKB 3 Menteri terbaru',
  },
  {
    tanggal: '2026-03-19',
    nama: 'Hari Suci Nyepi (Tahun Baru Saka 1948)',
    jenis: 'libur_nasional',
    keterangan: 'perkiraan/cek SKB 3 Menteri terbaru',
  },
  {
    tanggal: '2026-03-21',
    nama: 'Idul Fitri 1447 Hijriah (Hari Pertama)',
    jenis: 'libur_nasional',
    keterangan: 'perkiraan/cek SKB 3 Menteri terbaru & Sidang Isbat Kemenag',
  },
  {
    tanggal: '2026-03-22',
    nama: 'Idul Fitri 1447 Hijriah (Hari Kedua)',
    jenis: 'libur_nasional',
    keterangan: 'perkiraan/cek SKB 3 Menteri terbaru & Sidang Isbat Kemenag',
  },
  {
    tanggal: '2026-04-03',
    nama: 'Wafat Yesus Kristus',
    jenis: 'libur_nasional',
  },
  {
    tanggal: '2026-04-05',
    nama: 'Kebangkitan Yesus Kristus (Paskah)',
    jenis: 'libur_nasional',
  },
  {
    tanggal: '2026-05-01',
    nama: 'Hari Buruh Internasional',
    jenis: 'libur_nasional',
  },
  {
    tanggal: '2026-05-14',
    nama: 'Kenaikan Yesus Kristus',
    jenis: 'libur_nasional',
  },
  {
    tanggal: '2026-05-27',
    nama: 'Idul Adha 1447 Hijriah',
    jenis: 'libur_nasional',
    keterangan: 'perkiraan/cek SKB 3 Menteri terbaru & Sidang Isbat Kemenag',
  },
  {
    tanggal: '2026-05-31',
    nama: 'Hari Raya Waisak 2570 BE',
    jenis: 'libur_nasional',
    keterangan: 'perkiraan/cek SKB 3 Menteri terbaru',
  },
  {
    tanggal: '2026-06-01',
    nama: 'Hari Lahir Pancasila',
    jenis: 'libur_nasional',
  },
  {
    tanggal: '2026-06-16',
    nama: '1 Muharam Tahun Baru Islam 1448 Hijriah',
    jenis: 'libur_nasional',
    keterangan: 'perkiraan/cek SKB 3 Menteri terbaru',
  },
  {
    tanggal: '2026-08-17',
    nama: 'Proklamasi Kemerdekaan RI',
    jenis: 'libur_nasional',
  },
  {
    tanggal: '2026-08-25',
    nama: 'Maulid Nabi Muhammad SAW',
    jenis: 'libur_nasional',
    keterangan: 'perkiraan/cek SKB 3 Menteri terbaru',
  },
  {
    tanggal: '2026-12-25',
    nama: 'Kelahiran Yesus Kristus (Natal)',
    jenis: 'libur_nasional',
  },

  // --- Cuti Bersama ASN 2026 (perkiraan/cek SKB 3 Menteri terbaru) ---
  {
    tanggal: '2026-02-16',
    nama: 'Cuti Bersama Tahun Baru Imlek 2577 Kongzili',
    jenis: 'cuti_bersama',
    keterangan: 'perkiraan/cek SKB 3 Menteri terbaru',
  },
  {
    tanggal: '2026-03-18',
    nama: 'Cuti Bersama Hari Suci Nyepi (Saka 1948)',
    jenis: 'cuti_bersama',
    keterangan: 'perkiraan/cek SKB 3 Menteri terbaru',
  },
  {
    tanggal: '2026-03-20',
    nama: 'Cuti Bersama Idul Fitri 1447 Hijriah',
    jenis: 'cuti_bersama',
    keterangan: 'perkiraan/cek SKB 3 Menteri terbaru',
  },
  {
    tanggal: '2026-03-23',
    nama: 'Cuti Bersama Idul Fitri 1447 Hijriah',
    jenis: 'cuti_bersama',
    keterangan: 'perkiraan/cek SKB 3 Menteri terbaru',
  },
  {
    tanggal: '2026-03-24',
    nama: 'Cuti Bersama Idul Fitri 1447 Hijriah',
    jenis: 'cuti_bersama',
    keterangan: 'perkiraan/cek SKB 3 Menteri terbaru',
  },
  {
    tanggal: '2026-05-15',
    nama: 'Cuti Bersama Kenaikan Yesus Kristus',
    jenis: 'cuti_bersama',
    keterangan: 'perkiraan/cek SKB 3 Menteri terbaru',
  },
  {
    tanggal: '2026-05-28',
    nama: 'Cuti Bersama Idul Adha 1447 Hijriah',
    jenis: 'cuti_bersama',
    keterangan: 'perkiraan/cek SKB 3 Menteri terbaru',
  },
  {
    tanggal: '2026-12-24',
    nama: 'Cuti Bersama Kelahiran Yesus Kristus (Natal)',
    jenis: 'cuti_bersama',
    keterangan: 'perkiraan/cek SKB 3 Menteri terbaru',
  },

  // =========================================================================
  // TAHUN 2027 (perkiraan/cek SKB 3 Menteri terbaru)
  // =========================================================================
  // --- Hari Libur Nasional 2027 ---
  {
    tanggal: '2027-01-01',
    nama: 'Tahun Baru 2027 Masehi',
    jenis: 'libur_nasional',
  },
  {
    tanggal: '2027-01-05',
    nama: 'Isra Mikraj Nabi Muhammad SAW',
    jenis: 'libur_nasional',
    keterangan: 'perkiraan/cek SKB 3 Menteri terbaru',
  },
  {
    tanggal: '2027-02-06',
    nama: 'Tahun Baru Imlek 2578 Kongzili',
    jenis: 'libur_nasional',
    keterangan: 'perkiraan/cek SKB 3 Menteri terbaru',
  },
  {
    tanggal: '2027-03-09',
    nama: 'Hari Suci Nyepi (Tahun Baru Saka 1949)',
    jenis: 'libur_nasional',
    keterangan: 'perkiraan/cek SKB 3 Menteri terbaru',
  },
  {
    tanggal: '2027-03-10',
    nama: 'Idul Fitri 1448 Hijriah (Hari Pertama)',
    jenis: 'libur_nasional',
    keterangan: 'perkiraan/cek SKB 3 Menteri terbaru & Sidang Isbat Kemenag',
  },
  {
    tanggal: '2027-03-11',
    nama: 'Idul Fitri 1448 Hijriah (Hari Kedua)',
    jenis: 'libur_nasional',
    keterangan: 'perkiraan/cek SKB 3 Menteri terbaru & Sidang Isbat Kemenag',
  },
  {
    tanggal: '2027-03-26',
    nama: 'Wafat Yesus Kristus',
    jenis: 'libur_nasional',
  },
  {
    tanggal: '2027-03-28',
    nama: 'Kebangkitan Yesus Kristus (Paskah)',
    jenis: 'libur_nasional',
  },
  {
    tanggal: '2027-05-01',
    nama: 'Hari Buruh Internasional',
    jenis: 'libur_nasional',
  },
  {
    tanggal: '2027-05-06',
    nama: 'Kenaikan Yesus Kristus',
    jenis: 'libur_nasional',
  },
  {
    tanggal: '2027-05-17',
    nama: 'Idul Adha 1448 Hijriah',
    jenis: 'libur_nasional',
    keterangan: 'perkiraan/cek SKB 3 Menteri terbaru & Sidang Isbat Kemenag',
  },
  {
    tanggal: '2027-05-20',
    nama: 'Hari Raya Waisak 2571 BE',
    jenis: 'libur_nasional',
    keterangan: 'perkiraan/cek SKB 3 Menteri terbaru',
  },
  {
    tanggal: '2027-06-01',
    nama: 'Hari Lahir Pancasila',
    jenis: 'libur_nasional',
  },
  {
    tanggal: '2027-06-06',
    nama: '1 Muharam Tahun Baru Islam 1449 Hijriah',
    jenis: 'libur_nasional',
    keterangan: 'perkiraan/cek SKB 3 Menteri terbaru',
  },
  {
    tanggal: '2027-08-15',
    nama: 'Maulid Nabi Muhammad SAW',
    jenis: 'libur_nasional',
    keterangan: 'perkiraan/cek SKB 3 Menteri terbaru',
  },
  {
    tanggal: '2027-08-17',
    nama: 'Proklamasi Kemerdekaan RI',
    jenis: 'libur_nasional',
  },
  {
    tanggal: '2027-12-25',
    nama: 'Kelahiran Yesus Kristus (Natal)',
    jenis: 'libur_nasional',
  },
  {
    tanggal: '2027-12-26',
    nama: 'Isra Mikraj Nabi Muhammad SAW (1449 H)',
    jenis: 'libur_nasional',
    keterangan: 'perkiraan/cek SKB 3 Menteri terbaru',
  },

  // --- Cuti Bersama ASN 2027 (perkiraan/cek SKB 3 Menteri terbaru) ---
  {
    tanggal: '2027-02-05',
    nama: 'Cuti Bersama Tahun Baru Imlek 2578 Kongzili',
    jenis: 'cuti_bersama',
    keterangan: 'perkiraan/cek SKB 3 Menteri terbaru',
  },
  {
    tanggal: '2027-03-08',
    nama: 'Cuti Bersama Hari Suci Nyepi (Saka 1949)',
    jenis: 'cuti_bersama',
    keterangan: 'perkiraan/cek SKB 3 Menteri terbaru',
  },
  {
    tanggal: '2027-03-12',
    nama: 'Cuti Bersama Idul Fitri 1448 Hijriah',
    jenis: 'cuti_bersama',
    keterangan: 'perkiraan/cek SKB 3 Menteri terbaru',
  },
  {
    tanggal: '2027-05-07',
    nama: 'Cuti Bersama Kenaikan Yesus Kristus',
    jenis: 'cuti_bersama',
    keterangan: 'perkiraan/cek SKB 3 Menteri terbaru',
  },
  {
    tanggal: '2027-05-18',
    nama: 'Cuti Bersama Idul Adha 1448 Hijriah',
    jenis: 'cuti_bersama',
    keterangan: 'perkiraan/cek SKB 3 Menteri terbaru',
  },
  {
    tanggal: '2027-12-24',
    nama: 'Cuti Bersama Kelahiran Yesus Kristus (Natal)',
    jenis: 'cuti_bersama',
    keterangan: 'perkiraan/cek SKB 3 Menteri terbaru',
  },
];

export function buildLiburAsnMap(
  entries: LiburAsnEntry[] = LIBUR_ASN_DATA
): Map<string, LiburAsnEntry[]> {
  const map = new Map<string, LiburAsnEntry[]>();
  for (const item of entries) {
    const existing = map.get(item.tanggal);
    if (existing) {
      existing.push(item);
    } else {
      map.set(item.tanggal, [item]);
    }
  }
  return map;
}

const DEFAULT_LIBUR_MAP = buildLiburAsnMap(LIBUR_ASN_DATA);

export function getLiburAsnByDate(isoDate: string): LiburAsnEntry[] {
  return DEFAULT_LIBUR_MAP.get(isoDate) || [];
}

export function getAvailableLiburYears(): number[] {
  const years = new Set<number>();
  for (const item of LIBUR_ASN_DATA) {
    const y = Number(item.tanggal.slice(0, 4));
    if (Number.isFinite(y)) years.add(y);
  }
  return Array.from(years).sort((a, b) => a - b);
}

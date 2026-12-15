import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  ImageRun,
  Packer,
  PageBreak,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  VerticalAlign,
  WidthType,
} from 'docx';
import {
  KOP_VARIAN_OPTIONS,
  Pegawai,
  resolveKopSurat,
  SuratTugasData,
} from '../types/surat';
import {
  formatRentangHariTanggal,
  formatRentangTanggal,
  formatTanggalIndo,
  splitPangkatGolongan,
} from './dateFormat';

const NO_BORDER = {
  top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
};

const TABLE_NO_BORDER = {
  ...NO_BORDER,
  insideHorizontal: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  insideVertical: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
};

const KOP_SINGLE_BOTTOM_BORDER = {
  top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  bottom: { style: BorderStyle.SINGLE, size: 14, color: '000000' },
};

const SOLID_BORDER = {
  top: { style: BorderStyle.SINGLE, size: 6, color: '000000' },
  bottom: { style: BorderStyle.SINGLE, size: 6, color: '000000' },
  left: { style: BorderStyle.SINGLE, size: 6, color: '000000' },
  right: { style: BorderStyle.SINGLE, size: 6, color: '000000' },
};

const FONT = 'Arial';
const SIZE_BODY = 21; // 10.5pt
const SIZE_TABLE = 20; // 10pt
const SIZE_FOOTER = 19; // 9.5pt

function run(text: string, opts: { bold?: boolean; italics?: boolean; size?: number } = {}) {
  return new TextRun({
    text,
    font: FONT,
    size: opts.size ?? SIZE_BODY,
    bold: opts.bold,
    italics: opts.italics,
    color: '000000',
  });
}

function buildPegawaiRowsDocx(pegawai: Pegawai, numPrefix?: number): TableRow[] {
  const rows: Array<[string, string, string]> = [
    [numPrefix !== undefined ? `${numPrefix}.` : '', 'Nama', pegawai.nama || '-'],
    ['', 'NIP', pegawai.nip || '-'],
    ['', 'Pangkat/Gol', pegawai.pangkatGolongan || '-'],
    ['', 'Jabatan', pegawai.jabatan || '-'],
  ];

  return rows.map(
    ([num, label, val], idx) =>
      new TableRow({
        children: [
          new TableCell({
            width: { size: 420, type: WidthType.DXA },
            borders: NO_BORDER,
            children: [new Paragraph({ children: [run(num)] })],
          }),
          new TableCell({
            width: { size: 1700, type: WidthType.DXA },
            borders: NO_BORDER,
            children: [new Paragraph({ children: [run(label)] })],
          }),
          new TableCell({
            width: { size: 280, type: WidthType.DXA },
            borders: NO_BORDER,
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [run(':')],
              }),
            ],
          }),
          new TableCell({
            width: { size: 5900, type: WidthType.DXA },
            borders: NO_BORDER,
            children: [
              new Paragraph({
                spacing: { after: idx === 3 ? 120 : 0 },
                children: [run(val)],
              }),
            ],
          }),
        ],
      })
  );
}

const ZERO_CELL_MARGINS = {
  top: 0,
  bottom: 0,
  left: 0,
  right: 0,
};

function normalizeSingleLineSpaces(text: string): string {
  return text.replace(/[ \t]{2,}/g, ' ').trim();
}

function buildTwoColumnListTable(
  items: Array<{ marker: string; text: string; afterSpacing?: number }>,
  markerWidthDxa: number,
  totalWidthDxa = 8300
): Table {
  const textWidthDxa = Math.max(1000, totalWidthDxa - markerWidthDxa);
  return new Table({
    width: { size: totalWidthDxa, type: WidthType.DXA },
    borders: TABLE_NO_BORDER,
    rows: items.map(
      (item) =>
        new TableRow({
          children: [
            new TableCell({
              width: { size: markerWidthDxa, type: WidthType.DXA },
              borders: NO_BORDER,
              margins: ZERO_CELL_MARGINS,
              verticalAlign: VerticalAlign.TOP,
              children: [
                new Paragraph({
                  alignment: AlignmentType.LEFT,
                  spacing: {
                    before: 0,
                    after: item.afterSpacing ?? 0,
                  },
                  children: [run(item.marker)],
                }),
              ],
            }),
            new TableCell({
              width: { size: textWidthDxa, type: WidthType.DXA },
              borders: NO_BORDER,
              margins: ZERO_CELL_MARGINS,
              verticalAlign: VerticalAlign.TOP,
              children: [
                new Paragraph({
                  alignment: AlignmentType.JUSTIFIED,
                  spacing: {
                    before: 0,
                    after: item.afterSpacing ?? 0,
                  },
                  children: [run(normalizeSingleLineSpaces(item.text))],
                }),
              ],
            }),
          ],
        })
    ),
  });
}

function parseDasarListItems(
  rawDasar: string
): Array<{ marker: string; text: string; afterSpacing?: number }> | null {
  const lines = rawDasar
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (lines.length === 0) return null;

  const listPattern = /^(\d+\.|[a-zA-Z]\.)\s+(.*)$/;
  const hasListMarkers = lines.some((line) => listPattern.test(line));
  if (!hasListMarkers) return null;

  return lines.map((line, idx) => {
    const match = line.match(listPattern);
    const afterSpacing = idx < lines.length - 1 ? 60 : 40;
    if (match) {
      return {
        marker: match[1],
        text: match[2],
        afterSpacing,
      };
    }
    return {
      marker: '',
      text: line,
      afterSpacing,
    };
  });
}

function buildSignatureParagraphs(
  tanggalDisplay: string,
  jabatanPenandatangan: string,
  modeSrikandi: boolean,
  namaPenandatangan: string
): Paragraph[] {
  const indentLeft = 5200;
  return [
    new Paragraph({
      alignment: AlignmentType.LEFT,
      indent: { left: indentLeft },
      spacing: { before: 280, after: 0 },
      children: [run(`Jember, ${tanggalDisplay}`)],
    }),
    new Paragraph({
      alignment: AlignmentType.LEFT,
      indent: { left: indentLeft },
      spacing: { after: 540 },
      children: [run(jabatanPenandatangan || 'Kepala Kantor')],
    }),
    new Paragraph({
      alignment: AlignmentType.LEFT,
      indent: { left: indentLeft },
      spacing: { after: 540 },
      children: [run(modeSrikandi ? '${ttd_pengirim}' : '')],
    }),
    new Paragraph({
      alignment: AlignmentType.LEFT,
      indent: { left: indentLeft },
      spacing: { after: 360 },
      children: [
        run(modeSrikandi ? '${nama_pengirim}' : namaPenandatangan || 'Kepala Kantor'),
      ],
    }),
  ];
}

function buildAntiGratifikasiParagraphs(): Paragraph[] {
  return [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 0, after: 0 },
      children: [
        run('SELURUH ASN DAN PETUGAS DI KANTOR KEMENTERIAN AGAMA KABUPATEN JEMBER', {
          bold: true,
          size: SIZE_FOOTER,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 0, after: 0 },
      children: [
        run('TIDAK MENERIMA GRATIFIKASI DALAM BENTUK APAPUN', {
          bold: true,
          size: SIZE_FOOTER,
        }),
      ],
    }),
  ];
}

export function createKopSuratTable(
  data: SuratTugasData,
  logoBytes: Uint8Array | null
): Table {
  const { kontakBaris, websiteEmailBaris } = resolveKopSurat(data);
  return new Table({
    width: { size: 10000, type: WidthType.DXA },
    borders: {
      top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      insideHorizontal: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      insideVertical: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      bottom: { style: BorderStyle.SINGLE, size: 14, color: '000000' },
    },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: 1500, type: WidthType.DXA },
            borders: KOP_SINGLE_BOTTOM_BORDER,
            verticalAlign: VerticalAlign.CENTER,
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: logoBytes
                  ? [
                      new ImageRun({
                        data: logoBytes,
                        transformation: { width: 68, height: 62 },
                        type: 'png',
                      }),
                    ]
                  : [run('')],
              }),
            ],
          }),
          new TableCell({
            width: { size: 8500, type: WidthType.DXA },
            borders: KOP_SINGLE_BOTTOM_BORDER,
            verticalAlign: VerticalAlign.CENTER,
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  run('KEMENTERIAN AGAMA REPUBLIK INDONESIA', { bold: true, size: 25 }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  run('KANTOR KEMENTERIAN AGAMA KABUPATEN JEMBER', {
                    bold: true,
                    size: 22,
                  }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  run('Jalan KH. Wahid Hasyim Nomor.01 Jember, 68137', { size: 18 }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [run(kontakBaris, { size: 18 })],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 100 },
                children: [
                  run(websiteEmailBaris, {
                    size: 18,
                    italics: true,
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });
}

export const createKopSurat = createKopSuratTable;

export function normalizeSuratTugasForExport(data: SuratTugasData): SuratTugasData {
  const today = new Date().toISOString().slice(0, 10);
  const rawPegawaiList = Array.isArray(data.pegawaiList) ? data.pegawaiList : [];
  const pegawaiList: Pegawai[] = rawPegawaiList.map((p, idx) => ({
    ...p,
    id: p.id || `peg-export-${idx}`,
    nama: (p.nama || '').trim(),
    nip: (p.nip || '').trim(),
    pangkatGolongan: (p.pangkatGolongan || '').trim(),
    jabatan: (p.jabatan || '').trim(),
  }));

  const tanggalMulai = (data.tanggalMulai || '').trim() || (data.tanggalNaskah || '').trim() || today;
  const tanggalSelesai = (data.tanggalSelesai || '').trim() || tanggalMulai;
  const tanggalNaskah = (data.tanggalNaskah || '').trim() || tanggalMulai;
  const dasarTanggal = (data.dasarTanggal || '').trim() || tanggalNaskah;

  return {
    ...data,
    id: (data.id || '').trim() || `st-export-${Date.now()}`,
    kriteria: data.kriteria || (pegawaiList.length > 3 ? 'terlampir' : pegawaiList.length >= 2 ? 'tiga_orang' : 'sendiri'),
    modeSrikandi: Boolean(data.modeSrikandi),
    nomorSurat: (data.nomorSurat || '').trim(),
    tanggalNaskah,
    kopVarian: data.kopVarian || 'whatsapp',
    dasarAsal: (data.dasarAsal || '').trim(),
    dasarNomor: (data.dasarNomor || '').trim(),
    dasarTanggal,
    namaKegiatan: (data.namaKegiatan || '').trim(),
    menimbangCustom: (data.menimbangCustom || '').trim(),
    gunakanMenimbangCustom: Boolean(data.gunakanMenimbangCustom),
    lokasiTujuan: (data.lokasiTujuan || '').trim(),
    tanggalMulai,
    tanggalSelesai,
    pegawaiList,
    jabatanPenandatangan: (data.jabatanPenandatangan || '').trim() || 'Kepala Kantor',
    namaPenandatangan: (data.namaPenandatangan || '').trim() || 'Dr. SANTOSO, S.Ag, M.Pd.',
  };
}

export async function exportSuratTugasDocx(rawData: SuratTugasData): Promise<void> {
  const data = normalizeSuratTugasForExport(rawData);
  const nomorDisplay = data.modeSrikandi
    ? '${nomor_naskah}'
    : data.nomorSurat.trim() || '-';
  const tanggalDisplay = data.modeSrikandi
    ? '${tanggal_naskah}'
    : formatTanggalIndo(data.tanggalNaskah);

  const kegiatanPhrase = normalizeSingleLineSpaces(data.namaKegiatan) || 'kegiatan ...';
  const rawMenimbangA =
    data.gunakanMenimbangCustom && data.menimbangCustom.trim()
      ? data.menimbangCustom.trim()
      : `Bahwa dalam rangka menghadiri ${kegiatanPhrase}, maka Aparatur Sipil Negara dibawah ini dipandang mampu melaksanakan tugas pada kegiatan tersebut.`;
  const menimbangAText = normalizeSingleLineSpaces(
    rawMenimbangA.replace(/^[a-zA-Z]\.\s*/, '')
  );

  const rentangTanggal = formatRentangTanggal(data.tanggalMulai, data.tanggalSelesai);
  const rentangHariTanggal = formatRentangHariTanggal(
    data.tanggalMulai,
    data.tanggalSelesai
  );

  // Fetch official Kemenag logo as ArrayBuffer
  let logoBytes: Uint8Array | null = null;
  try {
    const res = await fetch('/assets/kemenag-logo.png');
    if (res.ok) {
      logoBytes = new Uint8Array(await res.arrayBuffer());
    }
  } catch {
    logoBytes = null;
  }

  const kopTable = createKopSuratTable(data, logoBytes);

  // Kepada sub-table
  const isTerlampir = data.kriteria === 'terlampir';
  const displayedPegawai =
    data.kriteria === 'sendiri'
      ? data.pegawaiList.slice(0, 1)
      : data.kriteria === 'tiga_orang'
      ? data.pegawaiList.slice(0, 3)
      : data.pegawaiList;

  const kepadaInnerRows: TableRow[] = [];
  if (isTerlampir) {
    kepadaInnerRows.push(
      ...buildPegawaiRowsDocx({
        id: 'lamp',
        nama: 'Terlampir',
        nip: 'Terlampir',
        pangkatGolongan: 'Terlampir',
        jabatan: 'Terlampir',
      })
    );
  } else if (data.kriteria === 'sendiri') {
    kepadaInnerRows.push(
      ...buildPegawaiRowsDocx(
        displayedPegawai[0] || {
          id: 'empty',
          nama: '-',
          nip: '-',
          pangkatGolongan: '-',
          jabatan: '-',
        }
      )
    );
  } else {
    displayedPegawai.forEach((p, idx) => {
      kepadaInnerRows.push(...buildPegawaiRowsDocx(p, idx + 1));
    });
  }

  const kepadaSubTable = new Table({
    width: { size: 8300, type: WidthType.DXA },
    borders: TABLE_NO_BORDER,
    rows: kepadaInnerRows,
  });

  const menimbangTable = buildTwoColumnListTable(
    [
      {
        marker: 'a.',
        text: menimbangAText,
        afterSpacing: 80,
      },
      {
        marker: 'b.',
        text: 'Bahwa berdasarkan pertimbangan sebagaimana pada huruf a dipandang perlu untuk memberi tugas Aparatur Sipil Negara dimaksud.',
        afterSpacing: 140,
      },
    ],
    360,
    8300
  );

  const dasarParsedItems = parseDasarListItems(data.dasarAsal || '');

  // Main body table (Menimbang, Dasar)
  const bodyTopTable = new Table({
    width: { size: 10000, type: WidthType.DXA },
    borders: TABLE_NO_BORDER,
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: 1400, type: WidthType.DXA },
            borders: NO_BORDER,
            children: [new Paragraph({ children: [run('Menimbang')] })],
          }),
          new TableCell({
            width: { size: 300, type: WidthType.DXA },
            borders: NO_BORDER,
            children: [
              new Paragraph({ alignment: AlignmentType.CENTER, children: [run(':')] }),
            ],
          }),
          new TableCell({
            width: { size: 8300, type: WidthType.DXA },
            borders: NO_BORDER,
            children: [menimbangTable],
          }),
        ],
      }),
      new TableRow({
        children: [
          new TableCell({
            width: { size: 1400, type: WidthType.DXA },
            borders: NO_BORDER,
            children: [new Paragraph({ children: [run('Dasar')] })],
          }),
          new TableCell({
            width: { size: 300, type: WidthType.DXA },
            borders: NO_BORDER,
            children: [
              new Paragraph({ alignment: AlignmentType.CENTER, children: [run(':')] }),
            ],
          }),
          new TableCell({
            width: { size: 8300, type: WidthType.DXA },
            borders: NO_BORDER,
            children: dasarParsedItems
              ? [buildTwoColumnListTable(dasarParsedItems, 380, 8300)]
              : [
                  new Paragraph({
                    alignment: AlignmentType.JUSTIFIED,
                    children: [
                      run(normalizeSingleLineSpaces(data.dasarAsal || '') || '-'),
                    ],
                  }),
                ],
          }),
        ],
      }),
      new TableRow({
        children: [
          new TableCell({
            width: { size: 1400, type: WidthType.DXA },
            borders: NO_BORDER,
            children: [new Paragraph({ children: [run('Nomor')] })],
          }),
          new TableCell({
            width: { size: 300, type: WidthType.DXA },
            borders: NO_BORDER,
            children: [
              new Paragraph({ alignment: AlignmentType.CENTER, children: [run(':')] }),
            ],
          }),
          new TableCell({
            width: { size: 8300, type: WidthType.DXA },
            borders: NO_BORDER,
            children: [
              new Paragraph({
                children: [
                  run(
                    `${data.dasarNomor || '-'}          Tanggal ${formatTanggalIndo(
                      data.dasarTanggal
                    )}`
                  ),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });

  // Kepada & Untuk table
  const bodyBottomTable = new Table({
    width: { size: 10000, type: WidthType.DXA },
    borders: TABLE_NO_BORDER,
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: 1400, type: WidthType.DXA },
            borders: NO_BORDER,
            children: [new Paragraph({ children: [run('Kepada')] })],
          }),
          new TableCell({
            width: { size: 300, type: WidthType.DXA },
            borders: NO_BORDER,
            children: [
              new Paragraph({ alignment: AlignmentType.CENTER, children: [run(':')] }),
            ],
          }),
          new TableCell({
            width: { size: 8300, type: WidthType.DXA },
            borders: NO_BORDER,
            children: [kepadaSubTable, new Paragraph({ spacing: { after: 100 }, children: [] })],
          }),
        ],
      }),
      new TableRow({
        children: [
          new TableCell({
            width: { size: 1400, type: WidthType.DXA },
            borders: NO_BORDER,
            children: [new Paragraph({ children: [run('Untuk')] })],
          }),
          new TableCell({
            width: { size: 300, type: WidthType.DXA },
            borders: NO_BORDER,
            children: [
              new Paragraph({ alignment: AlignmentType.CENTER, children: [run(':')] }),
            ],
          }),
          new TableCell({
            width: { size: 8300, type: WidthType.DXA },
            borders: NO_BORDER,
            children: [
              buildTwoColumnListTable(
                [
                  {
                    marker: '1.',
                    text: `Menghadiri ${kegiatanPhrase}, yang dilaksanakan pada ${rentangTanggal} di ${
                      normalizeSingleLineSpaces(data.lokasiTujuan || '') || '-'
                    }.`,
                    afterSpacing: 60,
                  },
                  {
                    marker: '2.',
                    text: 'Setelah melaksanakan tugas, melaporkan pada Pimpinan;',
                    afterSpacing: 60,
                  },
                  {
                    marker: '3.',
                    text: 'Surat tugas ini untuk dilaksanakan sebagaimana mestinya.',
                    afterSpacing: 60,
                  },
                  {
                    marker: '4.',
                    text: 'Dalam pelaksanaan layanan ini ASN/Non ASN Kemenag Jember tidak menerima gratifikasi dalam bentuk apapun dan jika penerima layanan tetap memberikan imbalan maka Petugas yang hadir wajib membuat laporan kepada Unit Pengendalian Gratifikasi Kantor Kemenag Kabupaten Jember.',
                    afterSpacing: 0,
                  },
                ],
                380,
                8300
              ),
            ],
          }),
        ],
      }),
    ],
  });

  const page1Children: (Paragraph | Table)[] = [
    kopTable,
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 200, after: 40 },
      children: [run('SURAT TUGAS', { bold: true, size: 24 })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 200 },
      children: [run(`Nomor : ${nomorDisplay}`)],
    }),
    bodyTopTable,
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 180, after: 180 },
      children: [run('Memberi Tugas', { bold: true })],
    }),
    bodyBottomTable,
    ...buildSignatureParagraphs(
      tanggalDisplay,
      data.jabatanPenandatangan,
      data.modeSrikandi,
      data.namaPenandatangan
    ),
  ];

  // Page 2 Lampiran if terlampir
  if (isTerlampir) {
    const lampiranRows: TableRow[] = [
      new TableRow({
        tableHeader: true,
        children: [
          new TableCell({
            width: { size: 650, type: WidthType.DXA },
            borders: SOLID_BORDER,
            verticalAlign: VerticalAlign.CENTER,
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [run('NO', { bold: true, size: SIZE_TABLE })],
              }),
            ],
          }),
          new TableCell({
            width: { size: 2450, type: WidthType.DXA },
            borders: SOLID_BORDER,
            verticalAlign: VerticalAlign.CENTER,
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [run('NAMA', { bold: true, size: SIZE_TABLE })],
              }),
            ],
          }),
          new TableCell({
            width: { size: 2100, type: WidthType.DXA },
            borders: SOLID_BORDER,
            verticalAlign: VerticalAlign.CENTER,
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [run('NIP', { bold: true, size: SIZE_TABLE })],
              }),
            ],
          }),
          new TableCell({
            width: { size: 1550, type: WidthType.DXA },
            borders: SOLID_BORDER,
            verticalAlign: VerticalAlign.CENTER,
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [run('Pangkat/', { bold: true, size: SIZE_TABLE })],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [run('Golongan', { bold: true, size: SIZE_TABLE })],
              }),
            ],
          }),
          new TableCell({
            width: { size: 3250, type: WidthType.DXA },
            borders: SOLID_BORDER,
            verticalAlign: VerticalAlign.CENTER,
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [run('JABATAN', { bold: true, size: SIZE_TABLE })],
              }),
            ],
          }),
        ],
      }),
      ...displayedPegawai.map((peg, idx) => {
        const { pangkat, golongan } = splitPangkatGolongan(peg.pangkatGolongan);
        const pgParagraphs: Paragraph[] = [];
        if (pangkat) {
          pgParagraphs.push(
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [run(pangkat, { size: SIZE_TABLE })],
            })
          );
        }
        if (golongan) {
          pgParagraphs.push(
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [run(golongan, { size: SIZE_TABLE })],
            })
          );
        }
        if (pgParagraphs.length === 0) {
          pgParagraphs.push(
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [run('-', { size: SIZE_TABLE })],
            })
          );
        }

        return new TableRow({
          children: [
            new TableCell({
              borders: SOLID_BORDER,
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [run(String(idx + 1), { size: SIZE_TABLE })],
                }),
              ],
            }),
            new TableCell({
              borders: SOLID_BORDER,
              children: [
                new Paragraph({
                  children: [run(peg.nama || '-', { size: SIZE_TABLE })],
                }),
              ],
            }),
            new TableCell({
              borders: SOLID_BORDER,
              children: [
                new Paragraph({
                  children: [run(peg.nip || '-', { size: SIZE_TABLE })],
                }),
              ],
            }),
            new TableCell({
              borders: SOLID_BORDER,
              children: pgParagraphs,
            }),
            new TableCell({
              borders: SOLID_BORDER,
              children: [
                new Paragraph({
                  children: [run(peg.jabatan || '-', { size: SIZE_TABLE })],
                }),
              ],
            }),
          ],
        });
      }),
    ];

    page1Children.push(
      new Paragraph({ children: [new PageBreak()] }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [
          run(`Lampiran Surat Tugas Nomor : ${nomorDisplay} Tanggal : ${tanggalDisplay}`),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 200 },
        children: [
          run(
            `Tentang ${kegiatanPhrase}, yang dilaksanakan pada ${rentangHariTanggal} di ${
              data.lokasiTujuan || '-'
            }`
          ),
        ],
      }),
      new Table({
        width: { size: 10000, type: WidthType.DXA },
        rows: lampiranRows,
      }),
      ...buildSignatureParagraphs(
        tanggalDisplay,
        data.jabatanPenandatangan,
        data.modeSrikandi,
        data.namaPenandatangan
      )
    );
  }

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: 720,
              bottom: 1020,
              left: 960,
              right: 960,
              footer: 480,
            },
          },
        },
        footers: {
          default: new Footer({
            children: buildAntiGratifikasiParagraphs(),
          }),
        },
        children: page1Children,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const fileName = `${buildSuratFileBaseName(data)}.docx`;

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function buildSuratFileBaseName(data: SuratTugasData): string {
  const pegawaiList = Array.isArray(data.pegawaiList) ? data.pegawaiList : [];
  const firstPerson = (pegawaiList[0]?.nama || 'Surat_Tugas')
    .replace(/[^a-zA-Z0-9._\s-]/g, '')
    .trim()
    .replace(/\s+/g, '_');
  const safePerson = firstPerson || 'Surat_Tugas';
  const suffix = data.kriteria === 'sendiri' ? '' : '_DKK';
  return `ST_${safePerson}${suffix}`;
}


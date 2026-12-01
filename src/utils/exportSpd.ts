import {
  AlignmentType,
  BorderStyle,
  Document,
  Packer,
  PageBreak,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  VerticalMergeType,
  WidthType,
} from 'docx';
import { formatPpkNameOnly, Pegawai, SpdFormData } from '../types/surat';
import { computeDaysDifference, formatTanggalSpdIndo } from './dateFormat';
import { exportA4ElementsToPdf } from './exportPdf';

const FONT = 'Times New Roman';
const SIZE_TITLE = 23; // 11.5pt
const SIZE_REGULAR = 20; // 10pt
const SIZE_COMPACT = 19; // 9.5pt
const SIZE_SMALL = 18; // 9pt

const BORDER_BOX = {
  top: { style: BorderStyle.SINGLE, size: 6, color: '000000' },
  bottom: { style: BorderStyle.SINGLE, size: 6, color: '000000' },
  left: { style: BorderStyle.SINGLE, size: 6, color: '000000' },
  right: { style: BorderStyle.SINGLE, size: 6, color: '000000' },
};

const BORDER_NONE = {
  top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
};

const CELL_MARGINS_PAGE1 = {
  top: 40,
  bottom: 40,
  left: 90,
  right: 90,
};

const CELL_MARGINS_PAGE2 = {
  top: 36,
  bottom: 36,
  left: 90,
  right: 90,
};

const CELL_MARGINS_NONE = {
  top: 15,
  bottom: 15,
  left: 0,
  right: 0,
};

function run(
  text: string,
  opts: { bold?: boolean; italics?: boolean; size?: number } = {}
) {
  return new TextRun({
    text,
    font: FONT,
    size: opts.size ?? SIZE_REGULAR,
    bold: opts.bold,
    italics: opts.italics,
    color: '000000',
  });
}

function p(
  text = '',
  opts: {
    bold?: boolean;
    italics?: boolean;
    size?: number;
    align?: (typeof AlignmentType)[keyof typeof AlignmentType];
    before?: number;
    after?: number;
    line?: number;
  } = {}
) {
  return new Paragraph({
    alignment: opts.align ?? AlignmentType.LEFT,
    spacing: {
      before: opts.before ?? 0,
      after: opts.after ?? 0,
      line: opts.line ?? 230,
    },
    children: [run(text, opts)],
  });
}

function sanitizeFileName(str: string): string {
  return (str || 'Pegawai')
    .replace(/[^a-zA-Z0-9_\s-]/g, '')
    .trim()
    .replace(/\s+/g, '_');
}

export function formatPembebananAkun(rawAkun?: string | null): string {
  const clean = (rawAkun || '').trim();
  if (!clean || clean === 'b.' || clean === 'b' || clean === '-') {
    return 'b. ';
  }
  if (/^b\./i.test(clean)) {
    return clean;
  }
  return `b. ${clean}`;
}

export function formatKeteranganLain(raw?: string | null): string {
  const clean = (raw || '').trim();
  if (!clean || clean === '-') return '';
  return clean;
}

/**
 * Builds the official 2-page SPD docx Document structure for a given primary Pegawai (and optional pengikut).
 */
export function buildSingleSpdDocument(
  spd: SpdFormData,
  primaryPegawai: Pegawai,
  pengikutList: Pegawai[] = []
): Document {
  const ppkName = formatPpkNameOnly(spd.ppkNama) || '-';
  const tglBerangkatIndo = formatTanggalSpdIndo(spd.tanggalBerangkat);
  const tglKembaliIndo = formatTanggalSpdIndo(spd.tanggalKembali);
  const tglSpdIndo = formatTanggalSpdIndo(spd.tanggalSpd);
  const jumlahHari = computeDaysDifference(
    spd.tanggalBerangkat,
    spd.tanggalKembali
  );
  const lamaPerjalanan = `${jumlahHari} Hari`;
  const formattedAkun = formatPembebananAkun(spd.pembebananAnggaranAkun);
  const cleanKeterangan = formatKeteranganLain(spd.keteranganLain);

  // Total Page Content Width: 10,400 DXA (fits A4 11,906 DXA minus 2x720 DXA margins)
  const colNumW = 460;
  const colLabelW = 4240;
  const colValLeftW = 2850;
  const colValRightW = 2850;
  const colValCombinedW = colValLeftW + colValRightW; // 5700

  // Header 2 columns (Top-Left Instansi, Top-Right Lembar/Kode/Nomor) — NO BORDERS
  const headerTable = new Table({
    width: { size: 10400, type: WidthType.DXA },
    borders: {
      top: BORDER_NONE.top,
      bottom: BORDER_NONE.bottom,
      left: BORDER_NONE.left,
      right: BORDER_NONE.right,
      insideHorizontal: BORDER_NONE.top,
      insideVertical: BORDER_NONE.left,
    },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: 5800, type: WidthType.DXA },
            borders: BORDER_NONE,
            margins: CELL_MARGINS_NONE,
            children: [
              p('KEMENTERIAN NEGARA / LEMBAGA :', {
                size: SIZE_COMPACT,
                bold: true,
              }),
              p('KANTOR KEMENTERIAN AGAMA KABUPATEN JEMBER', {
                size: SIZE_COMPACT,
                bold: true,
              }),
            ],
          }),
          new TableCell({
            width: { size: 4600, type: WidthType.DXA },
            borders: BORDER_NONE,
            margins: CELL_MARGINS_NONE,
            children: [
              new Table({
                width: { size: 4600, type: WidthType.DXA },
                borders: {
                  top: BORDER_NONE.top,
                  bottom: BORDER_NONE.bottom,
                  left: BORDER_NONE.left,
                  right: BORDER_NONE.right,
                  insideHorizontal: BORDER_NONE.top,
                  insideVertical: BORDER_NONE.left,
                },
                rows: [
                  new TableRow({
                    children: [
                      new TableCell({
                        width: { size: 1200, type: WidthType.DXA },
                        borders: BORDER_NONE,
                        margins: CELL_MARGINS_NONE,
                        children: [p('Lembar Ke', { size: SIZE_COMPACT })],
                      }),
                      new TableCell({
                        width: { size: 220, type: WidthType.DXA },
                        borders: BORDER_NONE,
                        margins: CELL_MARGINS_NONE,
                        children: [p(':', { size: SIZE_COMPACT })],
                      }),
                      new TableCell({
                        width: { size: 3180, type: WidthType.DXA },
                        borders: BORDER_NONE,
                        margins: CELL_MARGINS_NONE,
                        children: [p('', { size: SIZE_COMPACT })],
                      }),
                    ],
                  }),
                  new TableRow({
                    children: [
                      new TableCell({
                        width: { size: 1200, type: WidthType.DXA },
                        borders: BORDER_NONE,
                        margins: CELL_MARGINS_NONE,
                        children: [p('Kode No', { size: SIZE_COMPACT })],
                      }),
                      new TableCell({
                        width: { size: 220, type: WidthType.DXA },
                        borders: BORDER_NONE,
                        margins: CELL_MARGINS_NONE,
                        children: [p(':', { size: SIZE_COMPACT })],
                      }),
                      new TableCell({
                        width: { size: 3180, type: WidthType.DXA },
                        borders: BORDER_NONE,
                        margins: CELL_MARGINS_NONE,
                        children: [p('', { size: SIZE_COMPACT })],
                      }),
                    ],
                  }),
                  new TableRow({
                    children: [
                      new TableCell({
                        width: { size: 1200, type: WidthType.DXA },
                        borders: BORDER_NONE,
                        margins: CELL_MARGINS_NONE,
                        children: [p('Nomor', { size: SIZE_COMPACT })],
                      }),
                      new TableCell({
                        width: { size: 220, type: WidthType.DXA },
                        borders: BORDER_NONE,
                        margins: CELL_MARGINS_NONE,
                        children: [p(':', { size: SIZE_COMPACT })],
                      }),
                      new TableCell({
                        width: { size: 3180, type: WidthType.DXA },
                        borders: BORDER_NONE,
                        margins: CELL_MARGINS_NONE,
                        children: [
                          p(spd.nomorSpd || '', {
                            size: SIZE_COMPACT,
                            bold: true,
                          }),
                        ],
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });

  // Pengikut paragraphs for Row 8
  const pengikutParagraphs: Paragraph[] =
    pengikutList.length > 0
      ? pengikutList.map((f) =>
          p(`${f.nama || '-'}  /${f.nip || '-'}`, { size: SIZE_COMPACT })
        )
      : [p('', { size: SIZE_COMPACT }), p('', { size: SIZE_COMPACT })];

  // Main 10 Points Table Page 1 (4-column grid: No | Label/Pengikut:Nama | ValLeft/TglLahir | ValRight/Ket)
  const spdTable = new Table({
    width: { size: 10400, type: WidthType.DXA },
    borders: BORDER_BOX,
    rows: [
      // 1. Pejabat Pembuat Komitmen
      new TableRow({
        children: [
          new TableCell({
            width: { size: colNumW, type: WidthType.DXA },
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [p('1', { align: AlignmentType.CENTER })],
          }),
          new TableCell({
            width: { size: colLabelW, type: WidthType.DXA },
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [p('Pejabat Pembuat Komitmen')],
          }),
          new TableCell({
            width: { size: colValCombinedW, type: WidthType.DXA },
            columnSpan: 2,
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [p(ppkName)],
          }),
        ],
      }),
      // 2. Nama/NIP Pegawai yang melaksanakan perjalanan dinas
      new TableRow({
        children: [
          new TableCell({
            width: { size: colNumW, type: WidthType.DXA },
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [p('2', { align: AlignmentType.CENTER })],
          }),
          new TableCell({
            width: { size: colLabelW, type: WidthType.DXA },
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [p('Nama/NIP Pegawai yang melaksanakan perjalanan dinas')],
          }),
          new TableCell({
            width: { size: colValCombinedW, type: WidthType.DXA },
            columnSpan: 2,
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [
              p(primaryPegawai.nama || '-', { bold: true }),
              p(`/ ${primaryPegawai.nip || '-'}`),
            ],
          }),
        ],
      }),
      // 3a. Jabatan/Instansi
      new TableRow({
        children: [
          new TableCell({
            width: { size: colNumW, type: WidthType.DXA },
            verticalMerge: VerticalMergeType.RESTART,
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [p('3', { align: AlignmentType.CENTER })],
          }),
          new TableCell({
            width: { size: colLabelW, type: WidthType.DXA },
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [p('a. Jabatan/Instansi')],
          }),
          new TableCell({
            width: { size: colValCombinedW, type: WidthType.DXA },
            columnSpan: 2,
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [p(primaryPegawai.jabatan || '-')],
          }),
        ],
      }),
      // 3b. Tingkat Biaya Perjalanan Dinas
      new TableRow({
        children: [
          new TableCell({
            width: { size: colNumW, type: WidthType.DXA },
            verticalMerge: VerticalMergeType.CONTINUE,
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [p('')],
          }),
          new TableCell({
            width: { size: colLabelW, type: WidthType.DXA },
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [p('b. Tingkat Biaya Perjalanan Dinas')],
          }),
          new TableCell({
            width: { size: colValCombinedW, type: WidthType.DXA },
            columnSpan: 2,
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [p(spd.tingkatBiaya || 'Tingkat C')],
          }),
        ],
      }),
      // 4. Maksud Perjalanan Dinas
      new TableRow({
        children: [
          new TableCell({
            width: { size: colNumW, type: WidthType.DXA },
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [p('4', { align: AlignmentType.CENTER })],
          }),
          new TableCell({
            width: { size: colLabelW, type: WidthType.DXA },
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [p('Maksud Perjalanan Dinas')],
          }),
          new TableCell({
            width: { size: colValCombinedW, type: WidthType.DXA },
            columnSpan: 2,
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [
              p(spd.maksudPerjalanan || '-', {
                align: AlignmentType.JUSTIFIED,
              }),
            ],
          }),
        ],
      }),
      // 5. Alat angkutan yang dipergunakan
      new TableRow({
        children: [
          new TableCell({
            width: { size: colNumW, type: WidthType.DXA },
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [p('5', { align: AlignmentType.CENTER })],
          }),
          new TableCell({
            width: { size: colLabelW, type: WidthType.DXA },
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [p('Alat angkutan yang dipergunakan')],
          }),
          new TableCell({
            width: { size: colValCombinedW, type: WidthType.DXA },
            columnSpan: 2,
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [p(spd.alatAngkutan || 'Kendaraan Umum /Darat')],
          }),
        ],
      }),
      // 6a. Tempat berangkat
      new TableRow({
        children: [
          new TableCell({
            width: { size: colNumW, type: WidthType.DXA },
            verticalMerge: VerticalMergeType.RESTART,
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [p('6', { align: AlignmentType.CENTER })],
          }),
          new TableCell({
            width: { size: colLabelW, type: WidthType.DXA },
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [p('a. Tempat berangkat')],
          }),
          new TableCell({
            width: { size: colValCombinedW, type: WidthType.DXA },
            columnSpan: 2,
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [p(spd.tempatBerangkat || 'Jember')],
          }),
        ],
      }),
      // 6b. Tempat tujuan
      new TableRow({
        children: [
          new TableCell({
            width: { size: colNumW, type: WidthType.DXA },
            verticalMerge: VerticalMergeType.CONTINUE,
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [p('')],
          }),
          new TableCell({
            width: { size: colLabelW, type: WidthType.DXA },
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [p('b. Tempat tujuan')],
          }),
          new TableCell({
            width: { size: colValCombinedW, type: WidthType.DXA },
            columnSpan: 2,
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [p(spd.kotaTujuan || '-')],
          }),
        ],
      }),
      // 7a. Lamanya Perjalanan Dinas
      new TableRow({
        children: [
          new TableCell({
            width: { size: colNumW, type: WidthType.DXA },
            verticalMerge: VerticalMergeType.RESTART,
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [p('7', { align: AlignmentType.CENTER })],
          }),
          new TableCell({
            width: { size: colLabelW, type: WidthType.DXA },
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [p('a. Lamanya Perjalanan Dinas')],
          }),
          new TableCell({
            width: { size: colValCombinedW, type: WidthType.DXA },
            columnSpan: 2,
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [p(lamaPerjalanan)],
          }),
        ],
      }),
      // 7b. Tanggal berangkat
      new TableRow({
        children: [
          new TableCell({
            width: { size: colNumW, type: WidthType.DXA },
            verticalMerge: VerticalMergeType.CONTINUE,
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [p('')],
          }),
          new TableCell({
            width: { size: colLabelW, type: WidthType.DXA },
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [p('b. Tanggal berangkat')],
          }),
          new TableCell({
            width: { size: colValCombinedW, type: WidthType.DXA },
            columnSpan: 2,
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [p(tglBerangkatIndo)],
          }),
        ],
      }),
      // 7c. Tanggal harus kembali/tiba di tempat baru*)
      new TableRow({
        children: [
          new TableCell({
            width: { size: colNumW, type: WidthType.DXA },
            verticalMerge: VerticalMergeType.CONTINUE,
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [p('')],
          }),
          new TableCell({
            width: { size: colLabelW, type: WidthType.DXA },
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [p('c. Tanggal harus kembali/tiba di tempat baru*)')],
          }),
          new TableCell({
            width: { size: colValCombinedW, type: WidthType.DXA },
            columnSpan: 2,
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [p(tglKembaliIndo)],
          }),
        ],
      }),
      // 8. Pengikut Header (3 Kolom: Pengikut : Nama | Tanggal Lahir | Keterangan)
      new TableRow({
        children: [
          new TableCell({
            width: { size: colNumW, type: WidthType.DXA },
            verticalMerge: VerticalMergeType.RESTART,
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [p('8', { align: AlignmentType.CENTER })],
          }),
          new TableCell({
            width: { size: colLabelW, type: WidthType.DXA },
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [p('Pengikut : Nama')],
          }),
          new TableCell({
            width: { size: colValLeftW, type: WidthType.DXA },
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [p('Tanggal Lahir', { align: AlignmentType.CENTER })],
          }),
          new TableCell({
            width: { size: colValRightW, type: WidthType.DXA },
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [p('Keterangan', { align: AlignmentType.CENTER })],
          }),
        ],
      }),
      // 8. Pengikut Body
      new TableRow({
        children: [
          new TableCell({
            width: { size: colNumW, type: WidthType.DXA },
            verticalMerge: VerticalMergeType.CONTINUE,
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [p('')],
          }),
          new TableCell({
            width: { size: colLabelW, type: WidthType.DXA },
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: pengikutParagraphs,
          }),
          new TableCell({
            width: { size: colValLeftW, type: WidthType.DXA },
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [p('')],
          }),
          new TableCell({
            width: { size: colValRightW, type: WidthType.DXA },
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [p('')],
          }),
        ],
      }),
      // 9. Pembebanan Anggaran (Header)
      new TableRow({
        children: [
          new TableCell({
            width: { size: colNumW, type: WidthType.DXA },
            verticalMerge: VerticalMergeType.RESTART,
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [p('9', { align: AlignmentType.CENTER })],
          }),
          new TableCell({
            width: { size: colLabelW, type: WidthType.DXA },
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [p('Pembebanan Anggaran')],
          }),
          new TableCell({
            width: { size: colValCombinedW, type: WidthType.DXA },
            columnSpan: 2,
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [p('')],
          }),
        ],
      }),
      // 9a. Instansi
      new TableRow({
        children: [
          new TableCell({
            width: { size: colNumW, type: WidthType.DXA },
            verticalMerge: VerticalMergeType.CONTINUE,
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [p('')],
          }),
          new TableCell({
            width: { size: colLabelW, type: WidthType.DXA },
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [p('a. Instansi')],
          }),
          new TableCell({
            width: { size: colValCombinedW, type: WidthType.DXA },
            columnSpan: 2,
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [
              p(
                spd.pembebananAnggaranInstansi ||
                  'a. Kantor Kementerian Agama Kab. Jember'
              ),
            ],
          }),
        ],
      }),
      // 9b. Akun
      new TableRow({
        children: [
          new TableCell({
            width: { size: colNumW, type: WidthType.DXA },
            verticalMerge: VerticalMergeType.CONTINUE,
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [p('')],
          }),
          new TableCell({
            width: { size: colLabelW, type: WidthType.DXA },
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [p('b. Akun')],
          }),
          new TableCell({
            width: { size: colValCombinedW, type: WidthType.DXA },
            columnSpan: 2,
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [p(formattedAkun)],
          }),
        ],
      }),
      // 10. Keterangan lain-lain
      new TableRow({
        children: [
          new TableCell({
            width: { size: colNumW, type: WidthType.DXA },
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [p('10', { align: AlignmentType.CENTER })],
          }),
          new TableCell({
            width: { size: colLabelW, type: WidthType.DXA },
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [p('Keterangan lain-lain')],
          }),
          new TableCell({
            width: { size: colValCombinedW, type: WidthType.DXA },
            columnSpan: 2,
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [p(cleanKeterangan)],
          }),
        ],
      }),
    ],
  });

  // Page 1 Footer Signature (Left: Coret yang tidak perlu | Right: PPK Signature without NIP)
  const signatureTablePage1 = new Table({
    width: { size: 10400, type: WidthType.DXA },
    borders: {
      top: BORDER_NONE.top,
      bottom: BORDER_NONE.bottom,
      left: BORDER_NONE.left,
      right: BORDER_NONE.right,
      insideHorizontal: BORDER_NONE.top,
      insideVertical: BORDER_NONE.left,
    },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: 5400, type: WidthType.DXA },
            borders: BORDER_NONE,
            margins: { top: 140, bottom: 0, left: 0, right: 0 },
            children: [p('Coret yang tidak perlu', { size: SIZE_COMPACT })],
          }),
          new TableCell({
            width: { size: 5000, type: WidthType.DXA },
            borders: BORDER_NONE,
            margins: { top: 140, bottom: 0, left: 0, right: 0 },
            children: [
              p(`Dikeluarkan di ${spd.tempatDikeluarkan || 'Jember'}`, {
                size: SIZE_COMPACT,
              }),
              p(`Tanggal, ${tglSpdIndo}`, { size: SIZE_COMPACT }),
              p('Pejabat Pembuat Komitmen', { size: SIZE_COMPACT }),
              p(ppkName, { bold: true, size: SIZE_COMPACT, before: 520 }),
            ],
          }),
        ],
      }),
    ],
  });

  // ==========================================
  // PAGE 2: TABEL PENGESAHAN BELAKANG (NO "VISUM" TITLE!)
  // ==========================================
  const p2ColW = 5200;

  const makeBlankDestinationRow = (romanNumeral: string) =>
    new TableRow({
      children: [
        new TableCell({
          width: { size: p2ColW, type: WidthType.DXA },
          borders: BORDER_BOX,
          margins: CELL_MARGINS_PAGE2,
          children: [
            p(`${romanNumeral}. Tiba di :`, { size: SIZE_COMPACT }),
            p('    Pada Tanggal :', { size: SIZE_COMPACT }),
            p('    Kepala', { size: SIZE_COMPACT }),
            p(
              '    (........................................................................)',
              { size: SIZE_COMPACT, before: 340 }
            ),
          ],
        }),
        new TableCell({
          width: { size: p2ColW, type: WidthType.DXA },
          borders: BORDER_BOX,
          margins: CELL_MARGINS_PAGE2,
          children: [
            p('Berangkat dari :', { size: SIZE_COMPACT }),
            p('Ke :', { size: SIZE_COMPACT }),
            p('Pada Tanggal :', { size: SIZE_COMPACT }),
            p('Kepala', { size: SIZE_COMPACT }),
            p(
              '(........................................................................)',
              { size: SIZE_COMPACT, before: 340 }
            ),
          ],
        }),
      ],
    });

  const page2Table = new Table({
    width: { size: 10400, type: WidthType.DXA },
    borders: BORDER_BOX,
    rows: [
      // BLOK I
      new TableRow({
        children: [
          new TableCell({
            width: { size: p2ColW, type: WidthType.DXA },
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE2,
            children: [p('', { size: SIZE_COMPACT })],
          }),
          new TableCell({
            width: { size: p2ColW, type: WidthType.DXA },
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE2,
            children: [
              p(`I. Berangkat dari : ${spd.tempatBerangkat || 'Jember'}`, {
                size: SIZE_COMPACT,
              }),
              p('   (Tempat Kedudukan)', { size: SIZE_SMALL }),
              p(`   Ke : ${spd.tujuanLengkap || spd.kotaTujuan || ''}`, {
                size: SIZE_COMPACT,
              }),
              p(`   Pada Tanggal : ${tglBerangkatIndo}`, { size: SIZE_COMPACT }),
              p('   Kepala Kantor Kementerian Agama', { size: SIZE_COMPACT }),
              p('   Kabupaten Jember', { size: SIZE_COMPACT }),
              p(
                `   ${spd.namaKepalaKantor || 'Dr. SANTOSO, S.Ag, M.Pd.'}`,
                { bold: true, size: SIZE_COMPACT, before: 400 }
              ),
            ],
          }),
        ],
      }),
      // BLOK II, III, IV, V (Kosong untuk stempel instansi tujuan)
      makeBlankDestinationRow('II'),
      makeBlankDestinationRow('III'),
      makeBlankDestinationRow('IV'),
      makeBlankDestinationRow('V'),
      // BLOK VI (TTD PPK KIRI & KANAN - HANYA NAMA TANPA NIP)
      new TableRow({
        children: [
          new TableCell({
            width: { size: p2ColW, type: WidthType.DXA },
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE2,
            children: [
              p('VI. Tiba di :', { size: SIZE_COMPACT }),
              p('    (Tempat Kedudukan)', { size: SIZE_SMALL }),
              p('    Pada Tanggal :', { size: SIZE_COMPACT }),
              p('    Pejabat Pembuat Komitmen', { size: SIZE_COMPACT }),
              p(`    ${ppkName}`, {
                bold: true,
                size: SIZE_COMPACT,
                before: 420,
              }),
            ],
          }),
          new TableCell({
            width: { size: p2ColW, type: WidthType.DXA },
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE2,
            children: [
              p(
                'Telah diperiksa dengan keterangan bahwa perjalanan tersebut atas perintahnya dan semata-mata untuk kepentingan jabatan dalam waktu yang sesingkat-singkatnya.',
                { size: SIZE_SMALL, align: AlignmentType.JUSTIFIED }
              ),
              p('Pejabat Pembuat Komitmen', { size: SIZE_COMPACT, before: 60 }),
              p(ppkName, { bold: true, size: SIZE_COMPACT, before: 380 }),
            ],
          }),
        ],
      }),
      // BLOK VII
      new TableRow({
        children: [
          new TableCell({
            width: { size: 10400, type: WidthType.DXA },
            columnSpan: 2,
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE2,
            children: [p('VII. Catatan Lain-lain', { size: SIZE_COMPACT })],
          }),
        ],
      }),
      // BLOK VIII
      new TableRow({
        children: [
          new TableCell({
            width: { size: 10400, type: WidthType.DXA },
            columnSpan: 2,
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE2,
            children: [
              p('VIII. PERHATIAN', { bold: true, size: SIZE_COMPACT }),
              p(
                'PPK yang menerbitkan SPD, pegawai yang melakukan perjalanan dinas, para pejabat yang mengesahkan tanggal berangkat/tiba, serta bendahara pengeluaran bertanggungjawab berdasarkan peraturan-peraturan Keuangan Negara apabila Negara menderita rugi akibat kesalahan, kelalaian, dan kealpaannya.',
                { size: SIZE_SMALL, align: AlignmentType.JUSTIFIED }
              ),
            ],
          }),
        ],
      }),
    ],
  });

  return new Document({
    sections: [
      {
        properties: {
          page: {
            size: {
              width: 11906,
              height: 16838,
            },
            margin: {
              top: 520,
              bottom: 480,
              left: 720,
              right: 720,
            },
          },
        },
        children: [
          // ========================
          // HALAMAN 1 (MUKA SPD)
          // ========================
          headerTable,
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 120, after: 120 },
            children: [
              run('SURAT PERJALANAN DINAS (SPD)', {
                bold: true,
                size: SIZE_TITLE,
              }),
            ],
          }),
          spdTable,
          signatureTablePage1,

          // ========================
          // HALAMAN 2 (PENGESAHAN BELAKANG - TANPA JUDUL VISUM)
          // ========================
          new Paragraph({
            spacing: { before: 0, after: 0 },
            children: [new PageBreak()],
          }),
          page2Table,
        ],
      },
    ],
  });
}

/**
 * Generates single SPD docx blob.
 */
export async function generateSpdDocxBlob(
  spd: SpdFormData,
  primaryPegawai: Pegawai,
  pengikutList: Pegawai[] = []
): Promise<Blob> {
  const doc = buildSingleSpdDocument(spd, primaryPegawai, pengikutList);
  return await Packer.toBlob(doc);
}

/**
 * Exports SPD in docx format based on formatMode:
 * 1. 'gabung': Single file SPD_<PEMIMPIN>_DKK_(<TANGGAL>).docx
 * 2. 'per_file':
 *    - 1 person: SPD_<NAMA>_(<TANGGAL>).docx
 *    - >1 person: Packages all individual docx into one zip file using JSZip!
 */
export async function exportSpdDocx(spd: SpdFormData): Promise<void> {
  const tglBerangkat =
    spd.tanggalBerangkat || new Date().toISOString().slice(0, 10);
  const pegawaiList =
    spd.pegawaiList.length > 0
      ? spd.pegawaiList
      : [
          {
            id: '1',
            nama: 'Pegawai',
            nip: '-',
            pangkatGolongan: '-',
            jabatan: '-',
          },
        ];

  if (spd.formatMode === 'gabung') {
    const leader = pegawaiList[0];
    const followers = pegawaiList.slice(1);
    const blob = await generateSpdDocxBlob(spd, leader, followers);
    const suffix = followers.length > 0 ? '_DKK' : '';
    const fileName = `SPD_${sanitizeFileName(leader.nama)}${suffix}_(${tglBerangkat}).docx`;
    downloadBlob(blob, fileName);
    return;
  }

  // Mode per_file (1 Nama = 1 SPD)
  if (pegawaiList.length === 1) {
    const p1 = pegawaiList[0];
    const blob = await generateSpdDocxBlob(spd, p1, []);
    const fileName = `SPD_${sanitizeFileName(p1.nama)}_(${tglBerangkat}).docx`;
    downloadBlob(blob, fileName);
    return;
  }

  // Multiple files -> Pack into ZIP
  const JSZip = (await import('jszip')).default;
  const zip = new JSZip();

  for (let i = 0; i < pegawaiList.length; i++) {
    const peg = pegawaiList[i];
    const blob = await generateSpdDocxBlob(spd, peg, []);
    const individualName = `SPD_${String(i + 1).padStart(2, '0')}_${sanitizeFileName(peg.nama)}_(${tglBerangkat}).docx`;
    zip.file(individualName, blob);
  }

  const zipBlob = await zip.generateAsync({ type: 'blob' });
  const zipFileName = `SPD_${pegawaiList.length}_Pegawai_(${tglBerangkat}).zip`;
  downloadBlob(zipBlob, zipFileName);
}

/**
 * Exports all rendered `.spd-page-a4` elements inside containerEl into a combined multi-page A4 PDF
 * using the isolated pure-white light-mode renderer.
 */
export async function exportSpdPdf(
  containerEl: HTMLElement,
  fileName: string
): Promise<void> {
  const pages = Array.from(
    containerEl.querySelectorAll<HTMLElement>('.spd-page-a4')
  );
  await exportA4ElementsToPdf(pages, fileName, {
    fitEachElementToSinglePage: true,
  });
}

function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

import {
  AlignmentType,
  BorderStyle,
  Document,
  HeightRule,
  Packer,
  PageBreak,
  Paragraph,
  Table,
  TableCell,
  TableLayoutType,
  TableRow,
  TextRun,
  VerticalMergeType,
  WidthType,
} from 'docx';
import { formatPpkNameOnly, Pegawai, SpdFormData } from '../types/surat';
import { computeDaysDifference, formatTanggalSpdIndo } from './dateFormat';
import { exportA4ElementsToPdf } from './exportPdf';

const FONT = 'Times New Roman';
const SIZE_TITLE = 22; // 11pt
const SIZE_REGULAR = 19; // 9.5pt
const SIZE_COMPACT = 18; // 9pt
const SIZE_SMALL = 17; // 8.5pt

const BORDER_LINE = { style: BorderStyle.SINGLE, size: 6, color: '000000' };
const BORDER_NIL = { style: BorderStyle.NONE, size: 0, color: 'auto' };

const BORDER_BOX = {
  top: BORDER_LINE,
  bottom: BORDER_LINE,
  left: BORDER_LINE,
  right: BORDER_LINE,
};

const BORDER_NONE = {
  top: BORDER_NIL,
  bottom: BORDER_NIL,
  left: BORDER_NIL,
  right: BORDER_NIL,
};

const BORDER_GROUP_TOP = {
  top: BORDER_LINE,
  bottom: BORDER_NIL,
  left: BORDER_LINE,
  right: BORDER_LINE,
};

const BORDER_GROUP_MID = {
  top: BORDER_NIL,
  bottom: BORDER_NIL,
  left: BORDER_LINE,
  right: BORDER_LINE,
};

const BORDER_GROUP_BOTTOM = {
  top: BORDER_NIL,
  bottom: BORDER_LINE,
  left: BORDER_LINE,
  right: BORDER_LINE,
};

const CELL_MARGINS_PAGE1 = {
  top: 48,
  bottom: 48,
  left: 95,
  right: 95,
};

const CELL_MARGINS_PAGE1_GROUP_TOP = {
  top: 48,
  bottom: 24,
  left: 95,
  right: 95,
};

const CELL_MARGINS_PAGE1_GROUP_MID = {
  top: 22,
  bottom: 22,
  left: 95,
  right: 95,
};

const CELL_MARGINS_PAGE1_GROUP_BOTTOM = {
  top: 24,
  bottom: 48,
  left: 95,
  right: 95,
};

const CELL_MARGINS_PAGE2 = {
  top: 60,
  bottom: 50,
  left: 110,
  right: 110,
};

const CELL_MARGINS_NONE = {
  top: 10,
  bottom: 10,
  left: 0,
  right: 0,
};

const CELL_MARGINS_ZERO = {
  top: 0,
  bottom: 0,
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
    indentLeft?: number;
  } = {}
) {
  return new Paragraph({
    alignment: opts.align ?? AlignmentType.LEFT,
    indent: opts.indentLeft ? { left: opts.indentLeft } : undefined,
    spacing: {
      before: opts.before ?? 0,
      after: opts.after ?? 0,
      line: opts.line ?? 225,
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

export function formatSpdNomorDisplay(rawNomor?: string | null): string {
  const clean = (rawNomor || '').trim();
  if (!clean) return '';
  if (clean.startsWith('/')) {
    return `\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0${clean}`;
  }
  return clean;
}

export function formatPrefixLetter(letter: 'a' | 'b' | 'c', value?: string | null): string {
  const clean = (value || '').trim();
  if (!clean) return `${letter}. `;
  if (new RegExp(`^${letter}\\.\\s*`, 'i').test(clean)) {
    return clean;
  }
  return `${letter}. ${clean}`;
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

function makeColonMetaTable(
  rows: Array<{ prefix?: string; label: string; value?: string; showColon?: boolean }>,
  colWidths: [number, number, number, number],
  fontSize = SIZE_COMPACT
): Table {
  const totalWidth = colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3];
  return new Table({
    width: { size: totalWidth, type: WidthType.DXA },
    layout: TableLayoutType.FIXED,
    borders: {
      top: BORDER_NIL,
      bottom: BORDER_NIL,
      left: BORDER_NIL,
      right: BORDER_NIL,
      insideHorizontal: BORDER_NIL,
      insideVertical: BORDER_NIL,
    },
    rows: rows.map(
      (r) =>
        new TableRow({
          children: [
            new TableCell({
              width: { size: colWidths[0], type: WidthType.DXA },
              borders: BORDER_NONE,
              margins: CELL_MARGINS_ZERO,
              children: [p(r.prefix || '', { size: fontSize, line: 215 })],
            }),
            new TableCell({
              width: { size: colWidths[1], type: WidthType.DXA },
              borders: BORDER_NONE,
              margins: CELL_MARGINS_ZERO,
              children: [p(r.label, { size: fontSize, line: 215 })],
            }),
            new TableCell({
              width: { size: colWidths[2], type: WidthType.DXA },
              borders: BORDER_NONE,
              margins: CELL_MARGINS_ZERO,
              children: [
                p(r.showColon === false ? '' : ':', {
                  size: fontSize,
                  line: 215,
                  align: AlignmentType.CENTER,
                }),
              ],
            }),
            new TableCell({
              width: { size: colWidths[3], type: WidthType.DXA },
              borders: BORDER_NONE,
              margins: CELL_MARGINS_ZERO,
              children: [p(r.value || '', { size: fontSize, line: 215 })],
            }),
          ],
        })
    ),
  });
}

/**
 * Builds the official 2-page A4 SPD docx Document structure for a given primary Pegawai (and optional pengikut).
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
  const formattedNomorSpd = formatSpdNomorDisplay(spd.nomorSpd);
  const formattedAkun = formatPembebananAkun(spd.pembebananAnggaranAkun);
  const cleanKeterangan = formatKeteranganLain(spd.keteranganLain);
  const tempatBerangkat = (spd.tempatBerangkat || 'Jember').trim();
  const tempatTujuan = (spd.kotaTujuan || '-').trim();
  const tujuanVisum = (spd.tujuanLengkap || spd.kotaTujuan || '').trim();
  const pembebananInstansi = formatPrefixLetter(
    'a',
    spd.pembebananAnggaranInstansi || 'Kantor Kementerian Agama Kab. Jember'
  );

  // Page dimensions: A4 (210mm x 297mm = 11906 x 16838 twips)
  // Margins: top/bottom 720 (~1.27cm), left/right 850 (~1.5cm)
  // Content width: 11906 - 1700 = 10206 DXA
  const contentW = 10206;
  const colNumW = 460;
  const colLabelW = 4146;
  const colValLeftW = 2800;
  const colValRightW = 2800;
  const colValCombinedW = colValLeftW + colValRightW; // 5600

  // Adaptive sizing so Page 1 fits 1 full A4 page cleanly whether empty or with multiple followers
  const followerCount = pengikutList.length;
  const isDenseFollowers = followerCount >= 4;
  const page1FontSize = isDenseFollowers ? SIZE_COMPACT : SIZE_REGULAR;
  const row8BodyMinHeight =
    followerCount === 0
      ? 2950
      : followerCount === 1
        ? 2800
        : followerCount === 2
          ? 2400
          : followerCount === 3
            ? 2000
            : 1400;
  const page1TtdSpaceBefore = isDenseFollowers ? 760 : 960;

  // Header 2 columns (Top-Left Instansi, Top-Right Lembar/Kode/Nomor) — NO BORDERS
  const headerTable = new Table({
    width: { size: contentW, type: WidthType.DXA },
    layout: TableLayoutType.FIXED,
    borders: {
      top: BORDER_NIL,
      bottom: BORDER_NIL,
      left: BORDER_NIL,
      right: BORDER_NIL,
      insideHorizontal: BORDER_NIL,
      insideVertical: BORDER_NIL,
    },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: 5400, type: WidthType.DXA },
            borders: BORDER_NONE,
            margins: CELL_MARGINS_NONE,
            children: [
              p('KEMENTERIAN NEGARA / LEMBAGA :', {
                size: SIZE_COMPACT,
                line: 220,
              }),
              p('KANTOR KEMENTERIAN AGAMA KABUPATEN JEMBER', {
                size: SIZE_COMPACT,
                line: 220,
              }),
            ],
          }),
          new TableCell({
            width: { size: 4806, type: WidthType.DXA },
            borders: BORDER_NONE,
            margins: CELL_MARGINS_NONE,
            children: [
              new Table({
                width: { size: 4806, type: WidthType.DXA },
                layout: TableLayoutType.FIXED,
                borders: {
                  top: BORDER_NIL,
                  bottom: BORDER_NIL,
                  left: BORDER_NIL,
                  right: BORDER_NIL,
                  insideHorizontal: BORDER_NIL,
                  insideVertical: BORDER_NIL,
                },
                rows: [
                  new TableRow({
                    children: [
                      new TableCell({
                        width: { size: 1300, type: WidthType.DXA },
                        borders: BORDER_NONE,
                        margins: CELL_MARGINS_NONE,
                        children: [p('Lembar Ke', { size: SIZE_COMPACT, line: 215 })],
                      }),
                      new TableCell({
                        width: { size: 220, type: WidthType.DXA },
                        borders: BORDER_NONE,
                        margins: CELL_MARGINS_NONE,
                        children: [p(':', { size: SIZE_COMPACT, line: 215 })],
                      }),
                      new TableCell({
                        width: { size: 3286, type: WidthType.DXA },
                        borders: BORDER_NONE,
                        margins: CELL_MARGINS_NONE,
                        children: [p('', { size: SIZE_COMPACT, line: 215 })],
                      }),
                    ],
                  }),
                  new TableRow({
                    children: [
                      new TableCell({
                        width: { size: 1300, type: WidthType.DXA },
                        borders: BORDER_NONE,
                        margins: CELL_MARGINS_NONE,
                        children: [p('Kode No', { size: SIZE_COMPACT, line: 215 })],
                      }),
                      new TableCell({
                        width: { size: 220, type: WidthType.DXA },
                        borders: BORDER_NONE,
                        margins: CELL_MARGINS_NONE,
                        children: [p(':', { size: SIZE_COMPACT, line: 215 })],
                      }),
                      new TableCell({
                        width: { size: 3286, type: WidthType.DXA },
                        borders: BORDER_NONE,
                        margins: CELL_MARGINS_NONE,
                        children: [p('', { size: SIZE_COMPACT, line: 215 })],
                      }),
                    ],
                  }),
                  new TableRow({
                    children: [
                      new TableCell({
                        width: { size: 1300, type: WidthType.DXA },
                        borders: BORDER_NONE,
                        margins: CELL_MARGINS_NONE,
                        children: [p('Nomor', { size: SIZE_COMPACT, line: 215 })],
                      }),
                      new TableCell({
                        width: { size: 220, type: WidthType.DXA },
                        borders: BORDER_NONE,
                        margins: CELL_MARGINS_NONE,
                        children: [p(':', { size: SIZE_COMPACT, line: 215 })],
                      }),
                      new TableCell({
                        width: { size: 3286, type: WidthType.DXA },
                        borders: BORDER_NONE,
                        margins: CELL_MARGINS_NONE,
                        children: [
                          p(formattedNomorSpd, {
                            size: SIZE_COMPACT,
                            line: 215,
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

  // Pengikut paragraphs for Row 8: each follower on 2 lines (Nama + newline "/ NIP"), NO numbering prefix
  const pengikutParagraphs: Paragraph[] =
    pengikutList.length > 0
      ? pengikutList.flatMap((f, idx) => [
          p(f.nama || '-', {
            size: page1FontSize,
            before: idx === 0 ? 0 : 70,
            line: 215,
          }),
          p(`/ ${f.nip || '-'}`, {
            size: page1FontSize,
            after: idx === pengikutList.length - 1 ? 0 : 20,
            line: 215,
          }),
        ])
      : [p('', { size: page1FontSize })];

  // Main 10 Points Table Page 1 (4-column grid: No | Label/Pengikut:Nama | ValLeft/TglLahir | ValRight/Ket)
  const spdTable = new Table({
    width: { size: contentW, type: WidthType.DXA },
    layout: TableLayoutType.FIXED,
    borders: {
      top: BORDER_LINE,
      bottom: BORDER_LINE,
      left: BORDER_LINE,
      right: BORDER_LINE,
      insideHorizontal: BORDER_LINE,
      insideVertical: BORDER_LINE,
    },
    rows: [
      // 1. Pejabat Pembuat Komitmen
      new TableRow({
        height: { value: 440, rule: HeightRule.ATLEAST },
        children: [
          new TableCell({
            width: { size: colNumW, type: WidthType.DXA },
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [
              p('1', { align: AlignmentType.CENTER, size: page1FontSize }),
            ],
          }),
          new TableCell({
            width: { size: colLabelW, type: WidthType.DXA },
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [
              p('Pejabat Pembuat Komitmen', { size: page1FontSize }),
            ],
          }),
          new TableCell({
            width: { size: colValCombinedW, type: WidthType.DXA },
            columnSpan: 2,
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [p(ppkName, { size: page1FontSize })],
          }),
        ],
      }),
      // 2. Nama/NIP Pegawai yang melaksanakan perjalanan dinas
      new TableRow({
        height: { value: 640, rule: HeightRule.ATLEAST },
        children: [
          new TableCell({
            width: { size: colNumW, type: WidthType.DXA },
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [
              p('2', { align: AlignmentType.CENTER, size: page1FontSize }),
            ],
          }),
          new TableCell({
            width: { size: colLabelW, type: WidthType.DXA },
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [
              p('Nama/NIP Pegawai yang melaksanakan perjalanan dinas', {
                size: page1FontSize,
              }),
            ],
          }),
          new TableCell({
            width: { size: colValCombinedW, type: WidthType.DXA },
            columnSpan: 2,
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [
              p(primaryPegawai.nama || '-', { size: page1FontSize }),
              p(`/ ${primaryPegawai.nip || '-'}`, { size: page1FontSize }),
            ],
          }),
        ],
      }),
      // 3a. Jabatan/Instansi
      new TableRow({
        height: { value: 680, rule: HeightRule.ATLEAST },
        children: [
          new TableCell({
            width: { size: colNumW, type: WidthType.DXA },
            verticalMerge: VerticalMergeType.RESTART,
            borders: BORDER_GROUP_TOP,
            margins: CELL_MARGINS_PAGE1_GROUP_TOP,
            children: [
              p('3', { align: AlignmentType.CENTER, size: page1FontSize }),
            ],
          }),
          new TableCell({
            width: { size: colLabelW, type: WidthType.DXA },
            borders: BORDER_GROUP_TOP,
            margins: CELL_MARGINS_PAGE1_GROUP_TOP,
            children: [p('a. Jabatan/Instansi', { size: page1FontSize })],
          }),
          new TableCell({
            width: { size: colValCombinedW, type: WidthType.DXA },
            columnSpan: 2,
            borders: BORDER_GROUP_TOP,
            margins: CELL_MARGINS_PAGE1_GROUP_TOP,
            children: [p(primaryPegawai.jabatan || '-', { size: page1FontSize })],
          }),
        ],
      }),
      // 3b. Tingkat Biaya Perjalanan Dinas
      new TableRow({
        height: { value: 420, rule: HeightRule.ATLEAST },
        children: [
          new TableCell({
            width: { size: colNumW, type: WidthType.DXA },
            verticalMerge: VerticalMergeType.CONTINUE,
            borders: BORDER_GROUP_BOTTOM,
            margins: CELL_MARGINS_PAGE1_GROUP_BOTTOM,
            children: [p('', { size: page1FontSize })],
          }),
          new TableCell({
            width: { size: colLabelW, type: WidthType.DXA },
            borders: BORDER_GROUP_BOTTOM,
            margins: CELL_MARGINS_PAGE1_GROUP_BOTTOM,
            children: [
              p('b. Tingkat Biaya Perjalanan Dinas', { size: page1FontSize }),
            ],
          }),
          new TableCell({
            width: { size: colValCombinedW, type: WidthType.DXA },
            columnSpan: 2,
            borders: BORDER_GROUP_BOTTOM,
            margins: CELL_MARGINS_PAGE1_GROUP_BOTTOM,
            children: [
              p(spd.tingkatBiaya || 'Tingkat C', { size: page1FontSize }),
            ],
          }),
        ],
      }),
      // 4. Maksud Perjalanan Dinas
      new TableRow({
        height: { value: 600, rule: HeightRule.ATLEAST },
        children: [
          new TableCell({
            width: { size: colNumW, type: WidthType.DXA },
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [
              p('4', { align: AlignmentType.CENTER, size: page1FontSize }),
            ],
          }),
          new TableCell({
            width: { size: colLabelW, type: WidthType.DXA },
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [
              p('Maksud Perjalanan Dinas', { size: page1FontSize }),
            ],
          }),
          new TableCell({
            width: { size: colValCombinedW, type: WidthType.DXA },
            columnSpan: 2,
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [
              p(spd.maksudPerjalanan || '-', {
                size: page1FontSize,
                align: AlignmentType.JUSTIFIED,
              }),
            ],
          }),
        ],
      }),
      // 5. Alat angkutan yang dipergunakan
      new TableRow({
        height: { value: 440, rule: HeightRule.ATLEAST },
        children: [
          new TableCell({
            width: { size: colNumW, type: WidthType.DXA },
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [
              p('5', { align: AlignmentType.CENTER, size: page1FontSize }),
            ],
          }),
          new TableCell({
            width: { size: colLabelW, type: WidthType.DXA },
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [
              p('Alat angkutan yang dipergunakan', { size: page1FontSize }),
            ],
          }),
          new TableCell({
            width: { size: colValCombinedW, type: WidthType.DXA },
            columnSpan: 2,
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [
              p(spd.alatAngkutan || 'Kendaraan Umum /Darat', {
                size: page1FontSize,
              }),
            ],
          }),
        ],
      }),
      // 6a. Tempat berangkat
      new TableRow({
        height: { value: 380, rule: HeightRule.ATLEAST },
        children: [
          new TableCell({
            width: { size: colNumW, type: WidthType.DXA },
            verticalMerge: VerticalMergeType.RESTART,
            borders: BORDER_GROUP_TOP,
            margins: CELL_MARGINS_PAGE1_GROUP_TOP,
            children: [
              p('6', { align: AlignmentType.CENTER, size: page1FontSize }),
            ],
          }),
          new TableCell({
            width: { size: colLabelW, type: WidthType.DXA },
            borders: BORDER_GROUP_TOP,
            margins: CELL_MARGINS_PAGE1_GROUP_TOP,
            children: [p('a. Tempat berangkat', { size: page1FontSize })],
          }),
          new TableCell({
            width: { size: colValCombinedW, type: WidthType.DXA },
            columnSpan: 2,
            borders: BORDER_GROUP_TOP,
            margins: CELL_MARGINS_PAGE1_GROUP_TOP,
            children: [
              p(formatPrefixLetter('a', tempatBerangkat), {
                size: page1FontSize,
              }),
            ],
          }),
        ],
      }),
      // 6b. Tempat tujuan
      new TableRow({
        height: { value: 380, rule: HeightRule.ATLEAST },
        children: [
          new TableCell({
            width: { size: colNumW, type: WidthType.DXA },
            verticalMerge: VerticalMergeType.CONTINUE,
            borders: BORDER_GROUP_BOTTOM,
            margins: CELL_MARGINS_PAGE1_GROUP_BOTTOM,
            children: [p('', { size: page1FontSize })],
          }),
          new TableCell({
            width: { size: colLabelW, type: WidthType.DXA },
            borders: BORDER_GROUP_BOTTOM,
            margins: CELL_MARGINS_PAGE1_GROUP_BOTTOM,
            children: [p('b. Tempat tujuan', { size: page1FontSize })],
          }),
          new TableCell({
            width: { size: colValCombinedW, type: WidthType.DXA },
            columnSpan: 2,
            borders: BORDER_GROUP_BOTTOM,
            margins: CELL_MARGINS_PAGE1_GROUP_BOTTOM,
            children: [
              p(formatPrefixLetter('b', tempatTujuan), {
                size: page1FontSize,
              }),
            ],
          }),
        ],
      }),
      // 7a. Lamanya Perjalanan Dinas
      new TableRow({
        height: { value: 360, rule: HeightRule.ATLEAST },
        children: [
          new TableCell({
            width: { size: colNumW, type: WidthType.DXA },
            verticalMerge: VerticalMergeType.RESTART,
            borders: BORDER_GROUP_TOP,
            margins: CELL_MARGINS_PAGE1_GROUP_TOP,
            children: [
              p('7', { align: AlignmentType.CENTER, size: page1FontSize }),
            ],
          }),
          new TableCell({
            width: { size: colLabelW, type: WidthType.DXA },
            borders: BORDER_GROUP_TOP,
            margins: CELL_MARGINS_PAGE1_GROUP_TOP,
            children: [
              p('a. Lamanya Perjalanan Dinas', { size: page1FontSize }),
            ],
          }),
          new TableCell({
            width: { size: colValCombinedW, type: WidthType.DXA },
            columnSpan: 2,
            borders: BORDER_GROUP_TOP,
            margins: CELL_MARGINS_PAGE1_GROUP_TOP,
            children: [
              p(formatPrefixLetter('a', lamaPerjalanan), {
                size: page1FontSize,
              }),
            ],
          }),
        ],
      }),
      // 7b. Tanggal berangkat
      new TableRow({
        height: { value: 340, rule: HeightRule.ATLEAST },
        children: [
          new TableCell({
            width: { size: colNumW, type: WidthType.DXA },
            verticalMerge: VerticalMergeType.CONTINUE,
            borders: BORDER_GROUP_MID,
            margins: CELL_MARGINS_PAGE1_GROUP_MID,
            children: [p('', { size: page1FontSize })],
          }),
          new TableCell({
            width: { size: colLabelW, type: WidthType.DXA },
            borders: BORDER_GROUP_MID,
            margins: CELL_MARGINS_PAGE1_GROUP_MID,
            children: [p('b. Tanggal berangkat', { size: page1FontSize })],
          }),
          new TableCell({
            width: { size: colValCombinedW, type: WidthType.DXA },
            columnSpan: 2,
            borders: BORDER_GROUP_MID,
            margins: CELL_MARGINS_PAGE1_GROUP_MID,
            children: [
              p(formatPrefixLetter('b', tglBerangkatIndo), {
                size: page1FontSize,
              }),
            ],
          }),
        ],
      }),
      // 7c. Tanggal harus kembali/tiba di tempat baru*)
      new TableRow({
        height: { value: 380, rule: HeightRule.ATLEAST },
        children: [
          new TableCell({
            width: { size: colNumW, type: WidthType.DXA },
            verticalMerge: VerticalMergeType.CONTINUE,
            borders: BORDER_GROUP_BOTTOM,
            margins: CELL_MARGINS_PAGE1_GROUP_BOTTOM,
            children: [p('', { size: page1FontSize })],
          }),
          new TableCell({
            width: { size: colLabelW, type: WidthType.DXA },
            borders: BORDER_GROUP_BOTTOM,
            margins: CELL_MARGINS_PAGE1_GROUP_BOTTOM,
            children: [
              p('c. Tanggal harus kembali/tiba di tempat baru*)', {
                size: page1FontSize,
              }),
            ],
          }),
          new TableCell({
            width: { size: colValCombinedW, type: WidthType.DXA },
            columnSpan: 2,
            borders: BORDER_GROUP_BOTTOM,
            margins: CELL_MARGINS_PAGE1_GROUP_BOTTOM,
            children: [
              p(formatPrefixLetter('c', tglKembaliIndo), {
                size: page1FontSize,
              }),
            ],
          }),
        ],
      }),
      // 8. Pengikut Header (3 Kolom: Pengikut : Nama | Tanggal Lahir | Keterangan)
      new TableRow({
        height: { value: 440, rule: HeightRule.ATLEAST },
        children: [
          new TableCell({
            width: { size: colNumW, type: WidthType.DXA },
            verticalMerge: VerticalMergeType.RESTART,
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [
              p('8', { align: AlignmentType.CENTER, size: page1FontSize }),
            ],
          }),
          new TableCell({
            width: { size: colLabelW, type: WidthType.DXA },
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [p('Pengikut : Nama', { size: page1FontSize })],
          }),
          new TableCell({
            width: { size: colValLeftW, type: WidthType.DXA },
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [
              p('Tanggal Lahir', {
                align: AlignmentType.CENTER,
                size: page1FontSize,
              }),
            ],
          }),
          new TableCell({
            width: { size: colValRightW, type: WidthType.DXA },
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [
              p('Keterangan', {
                align: AlignmentType.CENTER,
                size: page1FontSize,
              }),
            ],
          }),
        ],
      }),
      // 8. Pengikut Body (fixed ATLEAST height so Page 1 stays full A4 even when empty)
      new TableRow({
        height: { value: row8BodyMinHeight, rule: HeightRule.ATLEAST },
        children: [
          new TableCell({
            width: { size: colNumW, type: WidthType.DXA },
            verticalMerge: VerticalMergeType.CONTINUE,
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [p('', { size: page1FontSize })],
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
            children: [p('', { size: page1FontSize })],
          }),
          new TableCell({
            width: { size: colValRightW, type: WidthType.DXA },
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [p('', { size: page1FontSize })],
          }),
        ],
      }),
      // 9. Pembebanan Anggaran (Header)
      new TableRow({
        height: { value: 360, rule: HeightRule.ATLEAST },
        children: [
          new TableCell({
            width: { size: colNumW, type: WidthType.DXA },
            verticalMerge: VerticalMergeType.RESTART,
            borders: BORDER_GROUP_TOP,
            margins: CELL_MARGINS_PAGE1_GROUP_TOP,
            children: [
              p('9', { align: AlignmentType.CENTER, size: page1FontSize }),
            ],
          }),
          new TableCell({
            width: { size: colLabelW, type: WidthType.DXA },
            borders: BORDER_GROUP_TOP,
            margins: CELL_MARGINS_PAGE1_GROUP_TOP,
            children: [p('Pembebanan Anggaran', { size: page1FontSize })],
          }),
          new TableCell({
            width: { size: colValCombinedW, type: WidthType.DXA },
            columnSpan: 2,
            borders: BORDER_GROUP_TOP,
            margins: CELL_MARGINS_PAGE1_GROUP_TOP,
            children: [p('', { size: page1FontSize })],
          }),
        ],
      }),
      // 9a. Instansi
      new TableRow({
        height: { value: 340, rule: HeightRule.ATLEAST },
        children: [
          new TableCell({
            width: { size: colNumW, type: WidthType.DXA },
            verticalMerge: VerticalMergeType.CONTINUE,
            borders: BORDER_GROUP_MID,
            margins: CELL_MARGINS_PAGE1_GROUP_MID,
            children: [p('', { size: page1FontSize })],
          }),
          new TableCell({
            width: { size: colLabelW, type: WidthType.DXA },
            borders: BORDER_GROUP_MID,
            margins: CELL_MARGINS_PAGE1_GROUP_MID,
            children: [p('a. Instansi', { size: page1FontSize })],
          }),
          new TableCell({
            width: { size: colValCombinedW, type: WidthType.DXA },
            columnSpan: 2,
            borders: BORDER_GROUP_MID,
            margins: CELL_MARGINS_PAGE1_GROUP_MID,
            children: [p(pembebananInstansi, { size: page1FontSize })],
          }),
        ],
      }),
      // 9b. Akun
      new TableRow({
        height: { value: 380, rule: HeightRule.ATLEAST },
        children: [
          new TableCell({
            width: { size: colNumW, type: WidthType.DXA },
            verticalMerge: VerticalMergeType.CONTINUE,
            borders: BORDER_GROUP_BOTTOM,
            margins: CELL_MARGINS_PAGE1_GROUP_BOTTOM,
            children: [p('', { size: page1FontSize })],
          }),
          new TableCell({
            width: { size: colLabelW, type: WidthType.DXA },
            borders: BORDER_GROUP_BOTTOM,
            margins: CELL_MARGINS_PAGE1_GROUP_BOTTOM,
            children: [p('b. Akun', { size: page1FontSize })],
          }),
          new TableCell({
            width: { size: colValCombinedW, type: WidthType.DXA },
            columnSpan: 2,
            borders: BORDER_GROUP_BOTTOM,
            margins: CELL_MARGINS_PAGE1_GROUP_BOTTOM,
            children: [p(formattedAkun, { size: page1FontSize })],
          }),
        ],
      }),
      // 10. Keterangan lain-lain
      new TableRow({
        height: { value: 440, rule: HeightRule.ATLEAST },
        children: [
          new TableCell({
            width: { size: colNumW, type: WidthType.DXA },
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [
              p('10', { align: AlignmentType.CENTER, size: page1FontSize }),
            ],
          }),
          new TableCell({
            width: { size: colLabelW, type: WidthType.DXA },
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [p('Keterangan lain-lain', { size: page1FontSize })],
          }),
          new TableCell({
            width: { size: colValCombinedW, type: WidthType.DXA },
            columnSpan: 2,
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE1,
            children: [p(cleanKeterangan, { size: page1FontSize })],
          }),
        ],
      }),
    ],
  });

  // Page 1 Footer Signature (Left: Coret yang tidak perlu | Right: PPK Signature without NIP/gelar)
  const signatureTablePage1 = new Table({
    width: { size: contentW, type: WidthType.DXA },
    layout: TableLayoutType.FIXED,
    borders: {
      top: BORDER_NIL,
      bottom: BORDER_NIL,
      left: BORDER_NIL,
      right: BORDER_NIL,
      insideHorizontal: BORDER_NIL,
      insideVertical: BORDER_NIL,
    },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: 5500, type: WidthType.DXA },
            borders: BORDER_NONE,
            margins: { top: 220, bottom: 0, left: 480, right: 0 },
            children: [p('Coret yang tidak perlu', { size: SIZE_COMPACT })],
          }),
          new TableCell({
            width: { size: 4706, type: WidthType.DXA },
            borders: BORDER_NONE,
            margins: { top: 220, bottom: 0, left: 0, right: 0 },
            children: [
              p(`Dikeluarkan di ${spd.tempatDikeluarkan || 'Jember'}`, {
                size: SIZE_COMPACT,
              }),
              p(`Tanggal, ${tglSpdIndo}`, { size: SIZE_COMPACT }),
              p('Pejabat Pembuat Komitmen', { size: SIZE_COMPACT }),
              p(ppkName, {
                size: SIZE_COMPACT,
                before: page1TtdSpaceBefore,
              }),
            ],
          }),
        ],
      }),
    ],
  });

  // ==========================================
  // PAGE 2: TABEL VISUM BELAKANG (FULL 1 PAGE A4, BLOK I - VIII)
  // ==========================================
  const p2ColW = 5103;
  const p2InnerCellW = p2ColW - 220; // 4883 DXA inside cell margins (110+110)

  const makeBlankDestinationRow = (romanNumeral: string) =>
    new TableRow({
      height: { value: 2150, rule: HeightRule.ATLEAST },
      children: [
        new TableCell({
          width: { size: p2ColW, type: WidthType.DXA },
          borders: BORDER_BOX,
          margins: CELL_MARGINS_PAGE2,
          children: [
            makeColonMetaTable(
              [
                { prefix: `${romanNumeral}.`, label: 'Tiba di', value: '' },
                { prefix: '', label: 'Pada Tanggal', value: '' },
                { prefix: '', label: 'Kepala', showColon: false },
              ],
              [340, 1280, 180, p2InnerCellW - 1800],
              SIZE_COMPACT
            ),
            p(
              '(...............................................................................)',
              {
                size: SIZE_COMPACT,
                indentLeft: 340,
                before: 800,
              }
            ),
          ],
        }),
        new TableCell({
          width: { size: p2ColW, type: WidthType.DXA },
          borders: BORDER_BOX,
          margins: CELL_MARGINS_PAGE2,
          children: [
            makeColonMetaTable(
              [
                { prefix: '', label: 'Berangkat dari', value: '' },
                { prefix: '', label: 'Ke', value: '' },
                { prefix: '', label: 'Pada Tanggal', value: '' },
                { prefix: '', label: 'Kepala', showColon: false },
              ],
              [120, 1460, 180, p2InnerCellW - 1760],
              SIZE_COMPACT
            ),
            p(
              '(..............................................................................)',
              {
                size: SIZE_COMPACT,
                indentLeft: 120,
                before: 620,
              }
            ),
          ],
        }),
      ],
    });

  const page2Table = new Table({
    width: { size: contentW, type: WidthType.DXA },
    layout: TableLayoutType.FIXED,
    borders: {
      top: BORDER_LINE,
      bottom: BORDER_LINE,
      left: BORDER_LINE,
      right: BORDER_LINE,
      insideHorizontal: BORDER_LINE,
      insideVertical: BORDER_LINE,
    },
    rows: [
      // BLOK I (Height ~2350 DXA)
      new TableRow({
        height: { value: 2350, rule: HeightRule.ATLEAST },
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
              makeColonMetaTable(
                [
                  {
                    prefix: 'I.',
                    label: 'Berangkat dari',
                    value: tempatBerangkat,
                  },
                  {
                    prefix: '',
                    label: '(Tempat Kedudukan)',
                    showColon: false,
                  },
                  { prefix: '', label: 'Ke', value: tujuanVisum },
                  {
                    prefix: '',
                    label: 'Pada Tanggal',
                    value: tglBerangkatIndo,
                  },
                ],
                [260, 1680, 180, p2InnerCellW - 2120],
                SIZE_COMPACT
              ),
              p('Kepala Kantor Kementerian Agama', {
                size: SIZE_COMPACT,
                indentLeft: 260,
                before: 80,
                line: 215,
              }),
              p('Kabupaten Jember', {
                size: SIZE_COMPACT,
                indentLeft: 260,
                line: 215,
              }),
              p(spd.namaKepalaKantor || 'Dr. SANTOSO, S.Ag, M.Pd.', {
                size: SIZE_COMPACT,
                indentLeft: 260,
                before: 920,
              }),
            ],
          }),
        ],
      }),
      // BLOK II, III, IV, V (Kosong untuk stempel instansi tujuan)
      makeBlankDestinationRow('II'),
      makeBlankDestinationRow('III'),
      makeBlankDestinationRow('IV'),
      makeBlankDestinationRow('V'),
      // BLOK VI (TTD PPK KIRI & KANAN - HANYA NAMA TANPA NIP & GELAR)
      new TableRow({
        height: { value: 2220, rule: HeightRule.ATLEAST },
        children: [
          new TableCell({
            width: { size: p2ColW, type: WidthType.DXA },
            borders: BORDER_BOX,
            margins: CELL_MARGINS_PAGE2,
            children: [
              makeColonMetaTable(
                [
                  { prefix: 'VI.', label: 'Tiba di', value: '' },
                  {
                    prefix: '',
                    label: '(Tempat Kedudukan)',
                    showColon: false,
                  },
                  { prefix: '', label: 'Pada Tanggal', value: '' },
                ],
                [360, 1620, 180, p2InnerCellW - 2160],
                SIZE_COMPACT
              ),
              p('Pejabat Pembuat Komitmen', {
                size: SIZE_COMPACT,
                indentLeft: 360,
                before: 80,
              }),
              p(ppkName, {
                size: SIZE_COMPACT,
                indentLeft: 360,
                before: 860,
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
                { size: SIZE_COMPACT, align: AlignmentType.JUSTIFIED, line: 215 }
              ),
              p('Pejabat Pembuat Komitmen', {
                size: SIZE_COMPACT,
                before: 80,
              }),
              p(ppkName, {
                size: SIZE_COMPACT,
                before: 860,
              }),
            ],
          }),
        ],
      }),
      // BLOK VII
      new TableRow({
        height: { value: 420, rule: HeightRule.ATLEAST },
        children: [
          new TableCell({
            width: { size: contentW, type: WidthType.DXA },
            columnSpan: 2,
            borders: BORDER_BOX,
            margins: { top: 45, bottom: 45, left: 110, right: 110 },
            children: [p('VII. Catatan Lain-lain', { size: SIZE_COMPACT })],
          }),
        ],
      }),
      // BLOK VIII
      new TableRow({
        height: { value: 1100, rule: HeightRule.ATLEAST },
        children: [
          new TableCell({
            width: { size: contentW, type: WidthType.DXA },
            columnSpan: 2,
            borders: BORDER_BOX,
            margins: { top: 55, bottom: 65, left: 110, right: 110 },
            children: [
              p('VIII. PERHATIAN', { bold: true, size: SIZE_COMPACT }),
              p(
                'PPK yang menerbitkan SPD, pegawai yang melakukan perjalanan dinas, para pejabat yang mengesahkan tanggal berangkat/tiba, serta bendahara pengeluaran bertanggungjawab berdasarkan peraturan-peraturan Keuangan Negara apabila Negara menderita rugi akibat kesalahan, kelalaian, dan kealpaannya.',
                {
                  size: SIZE_SMALL,
                  align: AlignmentType.JUSTIFIED,
                  indentLeft: 320,
                  before: 35,
                  line: 215,
                }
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
              width: 11906, // A4 210mm
              height: 16838, // A4 297mm
            },
            margin: {
              top: 720, // ~1.27cm
              bottom: 720, // ~1.27cm
              left: 850, // ~1.5cm
              right: 850, // ~1.5cm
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
            spacing: { before: 140, after: 120 },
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
          // HALAMAN 2 (PENGESAHAN BELAKANG)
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

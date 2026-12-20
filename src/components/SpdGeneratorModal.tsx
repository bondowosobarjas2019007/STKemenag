import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Briefcase,
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  Eye,
  FileText,
  Loader2,
  Printer,
  Sparkles,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useViewport } from '../contexts/ViewportContext';
import {
  createInitialSpdData,
  formatPpkNameOnly,
  Pegawai,
  ScheduleConflict,
  SPD_PPK_PRESETS,
  SpdFormData,
  SuratTugasData,
} from '../types/surat';
import { formatConflictNomorDisplay } from './ConflictWarningModal';
import {
  computeDaysDifference,
  formatTanggalSpdIndo,
} from '../utils/dateFormat';
import {
  exportSpdDocx,
  exportSpdPdf,
  formatKeteranganLain,
  formatPembebananAkun,
  formatPrefixLetter,
  formatSpdNomorDisplay,
} from '../utils/exportSpd';

interface SpdGeneratorModalProps {
  isOpen: boolean;
  surat: SuratTugasData;
  initialSpdData?: SpdFormData | null;
  overlapInfos?: ScheduleConflict[];
  onClose: () => void;
  onAutoSyncSpd?: (spd: SpdFormData) => Promise<void>;
  onSpdExported?: (spd: SpdFormData, format: 'docx' | 'pdf') => void;
  showToast: (msg: string) => void;
}

export interface SpdPagePairProps {
  formData: SpdFormData;
  pegawaiTarget: Pegawai;
  followers: Pegawai[];
  isExportHost?: boolean;
}

export const SpdPagePair: React.FC<SpdPagePairProps> = ({
  formData,
  pegawaiTarget,
  followers,
  isExportHost = false,
}) => {
  const ppkName = formatPpkNameOnly(formData.ppkNama) || '-';
  const jumlahHari = computeDaysDifference(
    formData.tanggalBerangkat,
    formData.tanggalKembali
  );
  const tglBerangkatIndo = formatTanggalSpdIndo(formData.tanggalBerangkat);
  const tglKembaliIndo = formatTanggalSpdIndo(formData.tanggalKembali);
  const tglSpdIndo = formatTanggalSpdIndo(formData.tanggalSpd);
  const formattedNomorSpd = formatSpdNomorDisplay(formData.nomorSpd);
  const formattedAkun = formatPembebananAkun(formData.pembebananAnggaranAkun);
  const cleanKeterangan = formatKeteranganLain(formData.keteranganLain);
  const tempatBerangkat = (formData.tempatBerangkat || 'Jember').trim();
  const tempatTujuan = (formData.kotaTujuan || '-').trim();
  const tujuanVisum = (formData.tujuanLengkap || formData.kotaTujuan || '').trim();
  const pembebananInstansi = formatPrefixLetter(
    'a',
    formData.pembebananAnggaranInstansi || 'Kantor Kementerian Agama Kab. Jember'
  );

  const isDenseFollowers = followers.length >= 4;
  const page1Class = isExportHost
    ? 'spd-page-a4 bg-white text-black px-[12.7mm] py-[10mm] w-[210mm] h-[297mm] flex flex-col text-[9.5pt] leading-[1.24] box-border'
    : 'spd-page-a4 bg-white text-black w-full max-w-[210mm] min-w-[210mm] min-h-[297mm] box-border p-8 shadow-lg mx-auto overflow-visible border border-slate-300 text-[9.4pt] leading-[1.24] flex flex-col';

  const page2Class = isExportHost
    ? 'spd-page-a4 bg-white text-black px-[12.7mm] py-[10mm] w-[210mm] h-[297mm] flex flex-col text-[9.2pt] leading-[1.2] box-border'
    : 'spd-page-a4 bg-white text-black w-full max-w-[210mm] min-w-[210mm] min-h-[297mm] box-border p-8 shadow-lg mx-auto overflow-visible border border-slate-300 text-[9.2pt] leading-[1.2] flex flex-col';

  const serifStyle: React.CSSProperties = {
    fontFamily: '"Times New Roman", Times, serif',
  };

  const followerEmptyMinH =
    followers.length === 0 ? 'min-h-[130px]' : isDenseFollowers ? '' : 'min-h-[115px]';

  return (
    <>
      {/* ========================================================= */}
      {/* HALAMAN 1 (MUKA): SURAT PERJALANAN DINAS (SPD)            */}
      {/* ========================================================= */}
      <div className={page1Class} style={serifStyle}>
        {/* TOP HEADER (2 KOLOM TANPA GARIS) */}
        <div className="grid grid-cols-[1.15fr_1fr] gap-4 pb-1.5 w-full min-w-0">
          <div className="text-[9pt] leading-[1.28] min-w-0 break-words">
            <div>KEMENTERIAN NEGARA / LEMBAGA :</div>
            <div>KANTOR KEMENTERIAN AGAMA KABUPATEN JEMBER</div>
          </div>
          <table className="w-full table-fixed text-[9pt] leading-[1.28] border-collapse">
            <colgroup>
              <col style={{ width: '74px' }} />
              <col style={{ width: '12px' }} />
              <col />
            </colgroup>
            <tbody>
              <tr>
                <td className="align-top">Lembar Ke</td>
                <td className="text-center align-top">:</td>
                <td className="align-top break-words" />
              </tr>
              <tr>
                <td className="align-top">Kode No</td>
                <td className="text-center align-top">:</td>
                <td className="align-top break-words" />
              </tr>
              <tr>
                <td className="align-top">Nomor</td>
                <td className="text-center align-top">:</td>
                <td className="align-top whitespace-pre-wrap break-words">
                  {formattedNomorSpd}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* JUDUL TENGAH */}
        <div className="text-center font-bold text-[11pt] mt-2 mb-2.5 tracking-wide">
          SURAT PERJALANAN DINAS (SPD)
        </div>

        {/* TABEL UTAMA BERBINGKAI RESMI (10 POIN) */}
        <table
          className={`w-full table-fixed border-collapse border border-black break-words ${
            isDenseFollowers ? 'text-[9pt] leading-[1.2]' : 'text-[9.5pt] leading-[1.24]'
          }`}
        >
          <colgroup>
            <col style={{ width: '5%' }} />
            <col style={{ width: '41%' }} />
            <col style={{ width: '27%' }} />
            <col style={{ width: '27%' }} />
          </colgroup>
          <tbody>
            {/* 1 */}
            <tr>
              <td className="border border-black px-1.5 py-1.5 text-center align-top">
                1
              </td>
              <td className="border border-black px-2 py-1.5 align-top">
                Pejabat Pembuat Komitmen
              </td>
              <td colSpan={2} className="border border-black px-2 py-1.5 align-top">
                {ppkName}
              </td>
            </tr>

            {/* 2 */}
            <tr>
              <td className="border border-black px-1.5 py-1.5 text-center align-top">
                2
              </td>
              <td className="border border-black px-2 py-1.5 align-top">
                Nama/NIP Pegawai yang melaksanakan perjalanan dinas
              </td>
              <td colSpan={2} className="border border-black px-2 py-1.5 align-top">
                <div>{pegawaiTarget.nama || '-'}</div>
                <div>/ {pegawaiTarget.nip || '-'}</div>
              </td>
            </tr>

            {/* 3a & 3b (tanpa garis horizontal pemisah di antara 3a dan 3b) */}
            <tr>
              <td
                rowSpan={2}
                className="border border-black px-1.5 py-1.5 text-center align-top"
              >
                3
              </td>
              <td className="border border-black border-b-0 px-2 pt-1.5 pb-1 align-top">
                a. Jabatan/Instansi
              </td>
              <td
                colSpan={2}
                className="border border-black border-b-0 px-2 pt-1.5 pb-1 align-top"
              >
                {pegawaiTarget.jabatan || '-'}
              </td>
            </tr>
            <tr>
              <td className="border border-black border-t-0 px-2 pt-1 pb-1.5 align-top">
                b. Tingkat Biaya Perjalanan Dinas
              </td>
              <td
                colSpan={2}
                className="border border-black border-t-0 px-2 pt-1 pb-1.5 align-top"
              >
                {formData.tingkatBiaya || 'Tingkat C'}
              </td>
            </tr>

            {/* 4 */}
            <tr>
              <td className="border border-black px-1.5 py-1.5 text-center align-top">
                4
              </td>
              <td className="border border-black px-2 py-1.5 align-top">
                Maksud Perjalanan Dinas
              </td>
              <td
                colSpan={2}
                className="border border-black px-2 py-1.5 align-top text-justify"
              >
                {formData.maksudPerjalanan || '-'}
              </td>
            </tr>

            {/* 5 */}
            <tr>
              <td className="border border-black px-1.5 py-1.5 text-center align-top">
                5
              </td>
              <td className="border border-black px-2 py-1.5 align-top">
                Alat angkutan yang dipergunakan
              </td>
              <td colSpan={2} className="border border-black px-2 py-1.5 align-top">
                {formData.alatAngkutan || 'Kendaraan Umum /Darat'}
              </td>
            </tr>

            {/* 6a & 6b (tanpa garis horizontal pemisah di antara 6a dan 6b) */}
            <tr>
              <td
                rowSpan={2}
                className="border border-black px-1.5 py-1.5 text-center align-top"
              >
                6
              </td>
              <td className="border border-black border-b-0 px-2 pt-1.5 pb-0.5 align-top">
                a. Tempat berangkat
              </td>
              <td
                colSpan={2}
                className="border border-black border-b-0 px-2 pt-1.5 pb-0.5 align-top"
              >
                {formatPrefixLetter('a', tempatBerangkat)}
              </td>
            </tr>
            <tr>
              <td className="border border-black border-t-0 px-2 pt-0.5 pb-1.5 align-top">
                b. Tempat tujuan
              </td>
              <td
                colSpan={2}
                className="border border-black border-t-0 px-2 pt-0.5 pb-1.5 align-top"
              >
                {formatPrefixLetter('b', tempatTujuan)}
              </td>
            </tr>

            {/* 7a, 7b, 7c (tanpa garis horizontal pemisah di antara 7a, 7b, 7c) */}
            <tr>
              <td
                rowSpan={3}
                className="border border-black px-1.5 py-1.5 text-center align-top"
              >
                7
              </td>
              <td className="border border-black border-b-0 px-2 pt-1.5 pb-0.5 align-top">
                a. Lamanya Perjalanan Dinas
              </td>
              <td
                colSpan={2}
                className="border border-black border-b-0 px-2 pt-1.5 pb-0.5 align-top"
              >
                {formatPrefixLetter('a', `${jumlahHari} Hari`)}
              </td>
            </tr>
            <tr>
              <td className="border border-black border-t-0 border-b-0 px-2 py-0.5 align-top">
                b. Tanggal berangkat
              </td>
              <td
                colSpan={2}
                className="border border-black border-t-0 border-b-0 px-2 py-0.5 align-top"
              >
                {formatPrefixLetter('b', tglBerangkatIndo)}
              </td>
            </tr>
            <tr>
              <td className="border border-black border-t-0 px-2 pt-0.5 pb-1.5 align-top">
                c. Tanggal harus kembali/tiba di tempat baru*)
              </td>
              <td
                colSpan={2}
                className="border border-black border-t-0 px-2 pt-0.5 pb-1.5 align-top"
              >
                {formatPrefixLetter('c', tglKembaliIndo)}
              </td>
            </tr>

            {/* 8. Pengikut (3 Kolom: Pengikut : Nama | Tanggal Lahir | Keterangan) */}
            <tr>
              <td
                rowSpan={2}
                className="border border-black px-1.5 py-1.5 text-center align-top"
              >
                8
              </td>
              <td className="border border-black px-2 py-1.5 align-top">
                Pengikut : Nama
              </td>
              <td className="border border-black px-2 py-1.5 text-center align-top">
                Tanggal Lahir
              </td>
              <td className="border border-black px-2 py-1.5 text-center align-top">
                Keterangan
              </td>
            </tr>
            <tr>
              <td className="border border-black px-2 py-1.5 align-top">
                <div className={followerEmptyMinH}>
                  {followers.length > 0 && (
                    <div className="space-y-1">
                      {followers.map((f, idx) => (
                        <div key={f.id || idx}>
                          <div>{f.nama || '-'}</div>
                          <div>/ {f.nip || '-'}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </td>
              <td className="border border-black px-2 py-1.5 align-top" />
              <td className="border border-black px-2 py-1.5 align-top" />
            </tr>

            {/* 9. Pembebanan Anggaran (tanpa garis horizontal di dalam poin 9) */}
            <tr>
              <td
                rowSpan={3}
                className="border border-black px-1.5 py-1.5 text-center align-top"
              >
                9
              </td>
              <td className="border border-black border-b-0 px-2 pt-1.5 pb-0.5 align-top">
                Pembebanan Anggaran
              </td>
              <td
                colSpan={2}
                className="border border-black border-b-0 px-2 pt-1.5 pb-0.5 align-top"
              />
            </tr>
            <tr>
              <td className="border border-black border-t-0 border-b-0 px-2 py-0.5 align-top">
                a. Instansi
              </td>
              <td
                colSpan={2}
                className="border border-black border-t-0 border-b-0 px-2 py-0.5 align-top"
              >
                {pembebananInstansi}
              </td>
            </tr>
            <tr>
              <td className="border border-black border-t-0 px-2 pt-0.5 pb-1.5 align-top">
                b. Akun
              </td>
              <td
                colSpan={2}
                className="border border-black border-t-0 px-2 pt-0.5 pb-1.5 align-top"
              >
                {formattedAkun}
              </td>
            </tr>

            {/* 10. Keterangan lain-lain */}
            <tr>
              <td className="border border-black px-1.5 py-1.5 text-center align-top">
                10
              </td>
              <td className="border border-black px-2 py-1.5 align-top">
                Keterangan lain-lain
              </td>
              <td colSpan={2} className="border border-black px-2 py-1.5 align-top">
                {cleanKeterangan}
              </td>
            </tr>
          </tbody>
        </table>

        {/* BLOK TTD HALAMAN 1 */}
        <div className="grid grid-cols-[1.08fr_1fr] gap-4 mt-5 text-[9pt] leading-[1.3]">
          <div className="pl-7">Coret yang tidak perlu</div>
          <div>
            <div>Dikeluarkan di {formData.tempatDikeluarkan || 'Jember'}</div>
            <div>Tanggal, {tglSpdIndo}</div>
            <div>Pejabat Pembuat Komitmen</div>
            <div className={isDenseFollowers ? 'h-[38pt]' : 'h-[48pt]'} />
            <div>{ppkName}</div>
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* HALAMAN 2 (BELAKANG - LEMBAR VISUM PENUH 1 HALAMAN A4)    */}
      {/* ========================================================= */}
      <div
        className={page2Class}
        style={{ ...serifStyle, pageBreakBefore: 'always' }}
      >
        <table className="w-full table-fixed flex-1 h-full border-collapse border border-black text-[9.2pt] leading-[1.2] break-words">
          <colgroup>
            <col style={{ width: '50%' }} />
            <col style={{ width: '50%' }} />
          </colgroup>
          <tbody>
            {/* BLOK I */}
            <tr>
              <td className="border border-black px-2 py-1.5 align-top" />
              <td className="border border-black px-2 py-1.5 align-top overflow-hidden">
                <div className="flex flex-col justify-between h-full min-w-0">
                  <div className="min-w-0">
                    <div className="grid grid-cols-[18px_98px_10px_minmax(0,1fr)] items-start">
                      <span>I.</span>
                      <span>Berangkat dari</span>
                      <span className="text-center">:</span>
                      <span className="min-w-0 break-words">{tempatBerangkat}</span>
                    </div>
                    <div className="pl-[18px] text-[8.8pt]">
                      (Tempat Kedudukan)
                    </div>
                    <div className="grid grid-cols-[18px_98px_10px_minmax(0,1fr)] items-start">
                      <span />
                      <span>Ke</span>
                      <span className="text-center">:</span>
                      <span className="min-w-0 break-words">{tujuanVisum}</span>
                    </div>
                    <div className="grid grid-cols-[18px_98px_10px_minmax(0,1fr)] items-start">
                      <span />
                      <span>Pada Tanggal</span>
                      <span className="text-center">:</span>
                      <span className="min-w-0 break-words">{tglBerangkatIndo}</span>
                    </div>
                    <div className="pl-[18px] mt-1 break-words">
                      <div>Kepala Kantor Kementerian Agama</div>
                      <div>Kabupaten Jember</div>
                    </div>
                  </div>
                  <div className="pl-[18px] pt-[36pt] break-words">
                    {formData.namaKepalaKantor || 'Dr. SANTOSO, S.Ag, M.Pd.'}
                  </div>
                </div>
              </td>
            </tr>

            {/* BLOK II, III, IV, V (KOSONG UNTUK STEMPEL INSTANSI TUJUAN) */}
            {(['II', 'III', 'IV', 'V'] as const).map((roman) => (
              <tr key={roman}>
                <td className="border border-black px-2 py-1.5 align-top overflow-hidden">
                  <div className="flex flex-col justify-between h-full min-w-0">
                    <div className="min-w-0">
                      <div className="grid grid-cols-[22px_88px_10px_minmax(0,1fr)] items-start">
                        <span>{roman}.</span>
                        <span>Tiba di</span>
                        <span className="text-center">:</span>
                        <span />
                      </div>
                      <div className="grid grid-cols-[22px_88px_10px_minmax(0,1fr)] items-start">
                        <span />
                        <span>Pada Tanggal</span>
                        <span className="text-center">:</span>
                        <span />
                      </div>
                      <div className="pl-[22px]">Kepala</div>
                    </div>
                    <div className="pl-[22px] pt-[34pt] pr-1">
                      <div className="flex items-end w-full">
                        <span>(</span>
                        <span className="flex-1 border-b border-dotted border-black mx-0.5 mb-[2px]" />
                        <span>)</span>
                      </div>
                    </div>
                  </div>
                </td>
                <td className="border border-black px-2 py-1.5 align-top overflow-hidden">
                  <div className="flex flex-col justify-between h-full min-w-0">
                    <div className="min-w-0">
                      <div className="grid grid-cols-[96px_10px_minmax(0,1fr)] items-start">
                        <span>Berangkat dari</span>
                        <span className="text-center">:</span>
                        <span />
                      </div>
                      <div className="grid grid-cols-[96px_10px_minmax(0,1fr)] items-start">
                        <span>Ke</span>
                        <span className="text-center">:</span>
                        <span />
                      </div>
                      <div className="grid grid-cols-[96px_10px_minmax(0,1fr)] items-start">
                        <span>Pada Tanggal</span>
                        <span className="text-center">:</span>
                        <span />
                      </div>
                      <div>Kepala</div>
                    </div>
                    <div className="pt-[30pt] pr-1">
                      <div className="flex items-end w-full">
                        <span>(</span>
                        <span className="flex-1 border-b border-dotted border-black mx-0.5 mb-[2px]" />
                        <span>)</span>
                      </div>
                    </div>
                  </div>
                </td>
              </tr>
            ))}

            {/* BLOK VI (PENGESAHAN KEMBALI OLEH PPK - HANYA NAMA TANPA NIP & GELAR) */}
            <tr>
              <td className="border border-black px-2 py-1.5 align-top overflow-hidden">
                <div className="flex flex-col justify-between h-full min-w-0">
                  <div className="min-w-0">
                    <div className="grid grid-cols-[22px_96px_10px_minmax(0,1fr)] items-start">
                      <span>VI.</span>
                      <span>Tiba di</span>
                      <span className="text-center">:</span>
                      <span />
                    </div>
                    <div className="pl-[22px] text-[8.8pt]">
                      (Tempat Kedudukan)
                    </div>
                    <div className="grid grid-cols-[22px_96px_10px_minmax(0,1fr)] items-start">
                      <span />
                      <span>Pada Tanggal</span>
                      <span className="text-center">:</span>
                      <span />
                    </div>
                    <div className="pl-[22px] mt-1">
                      Pejabat Pembuat Komitmen
                    </div>
                  </div>
                  <div className="pl-[22px] pt-[36pt] break-words">{ppkName}</div>
                </div>
              </td>
              <td className="border border-black px-2 py-1.5 align-top overflow-hidden">
                <div className="flex flex-col justify-between h-full min-w-0">
                  <div>
                    <div className="text-justify leading-[1.2] break-words">
                      Telah diperiksa dengan keterangan bahwa perjalanan
                      tersebut atas perintahnya dan semata-mata untuk kepentingan
                      jabatan dalam waktu yang sesingkat-singkatnya.
                    </div>
                    <div className="mt-1">Pejabat Pembuat Komitmen</div>
                  </div>
                  <div className="pt-[36pt] break-words">{ppkName}</div>
                </div>
              </td>
            </tr>

            {/* BLOK VII */}
            <tr>
              <td
                colSpan={2}
                className="border border-black px-2 py-1 align-top h-[22px]"
              >
                <div>VII. Catatan Lain-lain</div>
              </td>
            </tr>

            {/* BLOK VIII */}
            <tr>
              <td
                colSpan={2}
                className="border border-black px-2 py-1.5 align-top"
              >
                <div className="font-bold">VIII. PERHATIAN</div>
                <div className="pl-6 text-[8.5pt] text-justify leading-[1.2] mt-0.5">
                  PPK yang menerbitkan SPD, pegawai yang melakukan perjalanan
                  dinas, para pejabat yang mengesahkan tanggal berangkat/tiba,
                  serta bendahara pengeluaran bertanggungjawab berdasarkan
                  peraturan-peraturan Keuangan Negara apabila Negara menderita
                  rugi akibat kesalahan, kelalaian, dan kealpaannya.
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </>
  );
};

export const SpdGeneratorModal: React.FC<SpdGeneratorModalProps> = ({
  isOpen,
  surat,
  initialSpdData = null,
  overlapInfos = [],
  onClose,
  onAutoSyncSpd,
  onSpdExported,
  showToast,
}) => {
  const { isMobileLayout, isForcedMobile } = useViewport();
  const [activeTab, setActiveTab] = useState<'form' | 'preview'>('form');
  const [showOverlapDetails, setShowOverlapDetails] = useState<boolean>(false);
  const buildInitialForm = (
    targetSurat: SuratTugasData,
    override?: SpdFormData | null
  ): SpdFormData => {
    if (override) {
      return {
        ...override,
        pegawaiList: (override.pegawaiList?.length
          ? override.pegawaiList
          : targetSurat.pegawaiList
        ).map((p) => ({ ...p })),
      };
    }
    return createInitialSpdData(targetSurat);
  };

  const [formData, setFormData] = useState<SpdFormData>(() =>
    buildInitialForm(surat, initialSpdData)
  );
  const [previewPegawaiIndex, setPreviewPegawaiIndex] = useState<number>(0);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [exportType, setExportType] = useState<'docx' | 'pdf' | null>(null);

  const printContainerRef = useRef<HTMLDivElement | null>(null);
  const previewViewportRef = useRef<HTMLDivElement | null>(null);
  const pdfExportHostRef = useRef<HTMLDivElement | null>(null);

  const [zoomMode, setZoomMode] = useState<'fit' | 'manual'>('fit');
  const [manualScale, setManualScale] = useState<number>(0.7);
  const [fitScale, setFitScale] = useState<number>(0.7);
  const [unscaledSize, setUnscaledSize] = useState<{ w: number; h: number }>({
    w: 794,
    h: 2260,
  });

  // Lock background page scroll while modal is open
  useEffect(() => {
    if (!isOpen || typeof document === 'undefined') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  // Measure preview viewport & paper stack for tight Fit-to-Width auto-scaling
  useEffect(() => {
    if (!isOpen || typeof ResizeObserver === 'undefined') return;

    const A4_WIDTH_PX = 794; // 210mm @ 96dpi
    const measureViewport = () => {
      const vp = previewViewportRef.current;
      if (!vp) return;
      const available = vp.clientWidth - 40; // leave breathing room on both sides
      if (available > 0) {
        const computed = Math.max(0.42, Math.min(1, available / A4_WIDTH_PX));
        setFitScale(Number(computed.toFixed(3)));
      }
    };

    const measureContent = () => {
      const el = printContainerRef.current;
      if (!el) return;
      const nextW = Math.max(A4_WIDTH_PX, el.scrollWidth);
      const nextH = Math.max(1123, el.scrollHeight);
      setUnscaledSize((prev) =>
        prev.w === nextW && prev.h === nextH ? prev : { w: nextW, h: nextH }
      );
    };

    measureViewport();
    measureContent();

    const roViewport = new ResizeObserver(measureViewport);
    const roContent = new ResizeObserver(measureContent);
    if (previewViewportRef.current) {
      roViewport.observe(previewViewportRef.current);
    }
    if (printContainerRef.current) {
      roContent.observe(printContainerRef.current);
    }

    return () => {
      roViewport.disconnect();
      roContent.disconnect();
    };
  }, [isOpen, activeTab, isMobileLayout, formData.formatMode, previewPegawaiIndex, formData.pegawaiList.length]);

  // Reset form when opening for a different Surat Tugas or prefill override
  const suratId = surat.id;
  const initialData = useMemo(
    () => buildInitialForm(surat, initialSpdData),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [suratId, initialSpdData]
  );
  useEffect(() => {
    setFormData(initialData);
    setPreviewPegawaiIndex(0);
    setZoomMode('fit');
  }, [initialData]);

  if (!isOpen) return null;

  const activeScale = zoomMode === 'fit' ? fitScale : manualScale;
  const scalePercent = Math.round(activeScale * 100);
  const handleZoomStep = (delta: number) => {
    setZoomMode('manual');
    setManualScale((prev) => {
      const base = zoomMode === 'fit' ? fitScale : prev;
      return Math.max(0.4, Math.min(1.25, Number((base + delta).toFixed(2))));
    });
  };

  const handlePpkPresetChange = (presetId: 'triastono' | 'pitono' | 'manual') => {
    if (presetId === 'manual') {
      setFormData((prev) => ({
        ...prev,
        ppkMode: 'manual',
        ppkNama: prev.ppkMode === 'manual' ? prev.ppkNama : '',
        ppkNip: '',
      }));
    } else {
      const preset = SPD_PPK_PRESETS.find((p) => p.id === presetId);
      if (preset) {
        setFormData((prev) => ({
          ...prev,
          ppkMode: preset.id,
          ppkNama: preset.nama,
          ppkNip: '',
        }));
      }
    }
  };

  const handleDateChange = (
    field: 'tanggalBerangkat' | 'tanggalKembali',
    val: string
  ) => {
    setFormData((prev) => {
      const tBerangkat =
        field === 'tanggalBerangkat' ? val : prev.tanggalBerangkat;
      const tKembali =
        field === 'tanggalKembali'
          ? val < tBerangkat
            ? tBerangkat
            : val
          : prev.tanggalKembali < tBerangkat
            ? tBerangkat
            : prev.tanggalKembali;
      const diffDays = computeDaysDifference(tBerangkat, tKembali);
      return {
        ...prev,
        tanggalBerangkat: tBerangkat,
        tanggalKembali: tKembali,
        lamaHari: diffDays,
      };
    });
  };

  const handleDownloadDocx = async () => {
    if (isExporting) return;
    setIsExporting(true);
    setExportType('docx');
    try {
      await exportSpdDocx(formData);
      onSpdExported?.(formData, 'docx');

      // Background auto-sync to Sheets
      if (onAutoSyncSpd) {
        void onAutoSyncSpd(formData).catch(() => {});
      }

      const totalPegawai = formData.pegawaiList.length;
      if (formData.formatMode === 'per_file' && totalPegawai > 1) {
        showToast(
          `Arsip ZIP berisi ${totalPegawai} file SPD Word (.docx) berhasil diunduh & dicatat ke Spreadsheet`
        );
      } else {
        showToast('File SPD (.docx) berhasil diunduh & dicatat ke Spreadsheet');
      }
    } catch (err) {
      console.error(err);
      showToast(
        err instanceof Error ? err.message : 'Gagal mengekspor file SPD (.docx)'
      );
    } finally {
      setIsExporting(false);
      setExportType(null);
    }
  };

  const handleDownloadPdf = async () => {
    const targetContainer = pdfExportHostRef.current || printContainerRef.current;
    if (isExporting || !targetContainer) return;
    setIsExporting(true);
    setExportType('pdf');
    try {
      const leaderName = formData.pegawaiList[0]?.nama || 'Pegawai';
      const cleanLeader = leaderName
        .replace(/[^a-zA-Z0-9_\s-]/g, '')
        .trim()
        .replace(/\s+/g, '_');
      const suffix =
        formData.formatMode === 'gabung' && formData.pegawaiList.length > 1
          ? '_DKK'
          : formData.formatMode === 'per_file' && formData.pegawaiList.length > 1
            ? `_${formData.pegawaiList.length}_Pegawai`
            : '';
      const pdfFileName = `SPD_${cleanLeader}${suffix}_(${formData.tanggalBerangkat}).pdf`;

      await exportSpdPdf(targetContainer, pdfFileName);
      onSpdExported?.(formData, 'pdf');

      // Background auto-sync to Sheets
      if (onAutoSyncSpd) {
        void onAutoSyncSpd(formData).catch(() => {});
      }

      showToast('File SPD (.pdf) berhasil diunduh & dicatat ke Spreadsheet');
    } catch (err) {
      console.error(err);
      showToast(
        err instanceof Error ? err.message : 'Gagal mengekspor file SPD (.pdf)'
      );
    } finally {
      setIsExporting(false);
      setExportType(null);
    }
  };

  const effectivePegawaiList =
    formData.pegawaiList.length > 0
      ? formData.pegawaiList
      : [{ id: '1', nama: '-', nip: '-', pangkatGolongan: '-', jabatan: '-' }];

  const previewCurrentPegawai =
    formData.formatMode === 'gabung'
      ? effectivePegawaiList[0]
      : effectivePegawaiList[previewPegawaiIndex] || effectivePegawaiList[0];

  const previewFollowers =
    formData.formatMode === 'gabung' ? effectivePegawaiList.slice(1) : [];

  const exportTargets =
    formData.formatMode === 'per_file'
      ? effectivePegawaiList
      : [effectivePegawaiList[0]];

  const jumlahHariDisplay = computeDaysDifference(
    formData.tanggalBerangkat,
    formData.tanggalKembali
  );

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm no-print ${
        isMobileLayout ? 'p-0' : 'p-3 sm:p-4'
      } ${isForcedMobile ? 'max-w-[430px] mx-auto' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="Generator Surat Perjalanan Dinas (SPD)"
    >
      <div
        className={`w-full overflow-hidden flex flex-col shadow-2xl bg-white night:bg-[#1f140d] dark:bg-slate-900 ${
          isMobileLayout
            ? 'h-full rounded-none border-0'
            : 'w-[96vw] max-w-[1280px] h-[90vh] border border-slate-200 night:border-[#4b3120] dark:border-slate-700 rounded-2xl'
        }`}
      >
        {/* MODAL HEADER (STICKY SOLID) */}
        <div className="sticky top-0 z-10 flex items-center justify-between px-4 sm:px-6 py-3.5 border-b border-slate-200 night:border-[#4b3120] dark:border-slate-700 bg-slate-50 night:bg-[#2a1b11] dark:bg-slate-900 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <Briefcase className="w-5 h-5 text-[#0B5D3B] night:text-amber-300 dark:text-emerald-400 shrink-0" />
            <div>
              <h2 className="text-sm sm:text-base font-bold text-slate-900 night:text-amber-50 dark:text-slate-100 truncate">
                Generator Surat Perjalanan Dinas (SPD)
              </h2>
              <p className="text-[11px] text-slate-600 night:text-amber-200/80 dark:text-slate-400 truncate">
                Terintegrasi otomatis dari Surat Tugas · Format 2 Halaman Resmi
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={isExporting}
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center text-slate-500 night:text-amber-200/80 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 night:hover:bg-white/10 dark:hover:bg-slate-800 rounded-lg shrink-0 disabled:opacity-50 transition-colors"
            aria-label="Tutup dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* MOBILE VIEW SWITCHER TABS (FORM vs PRATINJAU) */}
        <div className="flex lg:hidden border-b border-slate-200 night:border-[#4b3120] dark:border-slate-700 bg-slate-100 night:bg-[#26180f] dark:bg-slate-800 p-1 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('form')}
            className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-1.5 ${
              activeTab === 'form'
                ? 'bg-white night:bg-[#3a2518] dark:bg-slate-900 text-[#0B5D3B] night:text-amber-300 dark:text-emerald-400 shadow-xs'
                : 'text-slate-600 night:text-amber-200/75 dark:text-slate-400'
            }`}
          >
            <FileText className="w-4 h-4" />
            1. Atur Data SPD
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('preview')}
            className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-1.5 ${
              activeTab === 'preview'
                ? 'bg-white night:bg-[#3a2518] dark:bg-slate-900 text-[#0B5D3B] night:text-amber-300 dark:text-emerald-400 shadow-xs'
                : 'text-slate-600 night:text-amber-200/75 dark:text-slate-400'
            }`}
          >
            <Eye className="w-4 h-4" />
            2. Pratinjau Kertas A4
          </button>
        </div>

        {/* MODAL MAIN BODY (SPLIT 2 COLUMNS ON DESKTOP) */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[430px_1fr] overflow-hidden bg-white night:bg-[#1f140d] dark:bg-slate-900">
          {/* LEFT COLUMN: FORM CONTROLS (SOLID + CLEAN DIVIDER) */}
          <div
            className={`overflow-y-auto px-5 py-4 sm:px-6 sm:py-5 space-y-4 bg-white night:bg-[#1f140d] dark:bg-slate-900 lg:border-r border-slate-200 night:border-[#4b3120] dark:border-slate-700 ${
              activeTab === 'form' || !isMobileLayout ? 'block' : 'hidden'
            }`}
          >
            {/* NON-BLOCKING INFO BANNER: IRISAN JADWAL DENGAN ST LAIN */}
            {overlapInfos.length > 0 && (
              <div className="rounded-xl border border-amber-300 night:border-amber-600/50 dark:border-amber-500/40 bg-amber-50 night:bg-[#2b1a0e] dark:bg-amber-950/35 px-3 py-2.5 text-[11px] text-amber-950 night:text-amber-100 dark:text-amber-100">
                <button
                  type="button"
                  onClick={() => setShowOverlapDetails((prev) => !prev)}
                  className="w-full flex items-start justify-between gap-2 text-left"
                >
                  <span className="flex items-start gap-2 min-w-0">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <span className="leading-snug">
                      <strong className="font-semibold">Info Jadwal (Tidak Memblokir):</strong>{' '}
                      {overlapInfos.length} pegawai beririsan tanggal dengan ST lain. Unduh SPD tetap berjalan normal.
                    </span>
                  </span>
                  {showOverlapDetails ? (
                    <ChevronUp className="w-3.5 h-3.5 text-amber-700 dark:text-amber-300 shrink-0 mt-0.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5 text-amber-700 dark:text-amber-300 shrink-0 mt-0.5" />
                  )}
                </button>
                {showOverlapDetails && (
                  <ul className="mt-2 pt-2 border-t border-amber-200/80 dark:border-amber-500/25 space-y-1.5 pl-5 list-disc">
                    {overlapInfos.map((info, idx) => (
                      <li
                        key={`${info.pegawaiNip}-${info.existingIdSurat}-${idx}`}
                        className="leading-snug break-words"
                      >
                        <strong>{info.pegawaiNama}</strong> —{' '}
                        <span className="italic">{info.existingKegiatan}</span>{' '}
                        ({formatConflictNomorDisplay(info.existingNomorSurat)}) ·{' '}
                        <span className="font-mono-tabular">
                          {info.overlapDatesDisplay}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {/* 1. PILIHAN MODE FORMAT SPD */}
            <div className="p-3.5 bg-slate-50 night:bg-[#2a1b11] dark:bg-slate-800 border border-slate-200 night:border-[#4b3120] dark:border-slate-700 rounded-xl space-y-2">
              <label className="block text-xs font-bold text-slate-900 night:text-amber-50 dark:text-slate-100">
                1. Mode Format Dokumen SPD
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setFormData((prev) => ({ ...prev, formatMode: 'per_file' }))
                  }
                  className={`p-2.5 text-left border rounded-lg transition-colors text-xs flex flex-col justify-between ${
                    formData.formatMode === 'per_file'
                      ? 'border-[#0B5D3B] bg-[#0B5D3B]/10 text-[#0B5D3B] night:text-emerald-300 dark:text-emerald-300 font-semibold shadow-xs'
                      : 'st-surface st-text-secondary border-slate-200 dark:border-slate-700 hover:opacity-90'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span>SPD Per File</span>
                    {formData.formatMode === 'per_file' && (
                      <Check className="w-3.5 h-3.5" />
                    )}
                  </div>
                  <span className="text-[10.5px] font-normal opacity-85 mt-1 leading-snug">
                    1 Nama Pegawai = 1 Dokumen SPD (dikemas .zip jika &gt; 1 orang)
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setFormData((prev) => ({ ...prev, formatMode: 'gabung' }))
                  }
                  className={`p-2.5 text-left border rounded-lg transition-colors text-xs flex flex-col justify-between ${
                    formData.formatMode === 'gabung'
                      ? 'border-[#0B5D3B] bg-[#0B5D3B]/10 text-[#0B5D3B] night:text-emerald-300 dark:text-emerald-300 font-semibold shadow-xs'
                      : 'st-surface st-text-secondary border-slate-200 dark:border-slate-700 hover:opacity-90'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span>SPD Gabung (DKK)</span>
                    {formData.formatMode === 'gabung' && (
                      <Check className="w-3.5 h-3.5" />
                    )}
                  </div>
                  <span className="text-[10.5px] font-normal opacity-85 mt-1 leading-snug">
                    Pemimpin di Poin 2 + Pegawai berikutnya di Poin 8 (Pengikut)
                  </span>
                </button>
              </div>
            </div>

            {/* 2. PILIHAN PEJABAT PEMBUAT KOMITMEN (PPK) - HANYA NAMA SAJA */}
            <div className="p-3.5 st-surface-muted border st-border rounded-xl space-y-2.5">
              <div>
                <label className="block text-xs font-bold st-text-primary">
                  2. Pejabat Pembuat Komitmen (PPK)
                </label>
                <p className="text-[10.5px] st-text-muted mt-0.5">
                  Dicetak hanya nama saja tanpa NIP dan tanpa gelar.
                </p>
              </div>
              <div className="space-y-1.5">
                {SPD_PPK_PRESETS.map((preset) => (
                  <label
                    key={preset.id}
                    className={`flex items-start gap-2.5 p-2 rounded-lg border cursor-pointer text-xs transition-colors ${
                      formData.ppkMode === preset.id
                        ? 'border-[#0B5D3B] bg-[#0B5D3B]/5 dark:bg-emerald-950/40 text-[#0B5D3B] night:text-emerald-300 dark:text-emerald-300 font-semibold'
                        : 'st-surface st-text-secondary border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <input
                      type="radio"
                      name="ppk-mode"
                      checked={formData.ppkMode === preset.id}
                      onChange={() => handlePpkPresetChange(preset.id)}
                      className="mt-0.5 text-[#0B5D3B] focus:ring-[#0B5D3B]"
                    />
                    <div className="min-w-0">
                      <div>{preset.nama}</div>
                      <div className="text-[10.5px] font-normal opacity-80">
                        {preset.keterangan}
                      </div>
                    </div>
                  </label>
                ))}

                <label
                  className={`flex items-start gap-2.5 p-2 rounded-lg border cursor-pointer text-xs transition-colors ${
                    formData.ppkMode === 'manual'
                      ? 'border-[#0B5D3B] bg-[#0B5D3B]/5 dark:bg-emerald-950/40 text-[#0B5D3B] night:text-emerald-300 dark:text-emerald-300 font-semibold'
                      : 'st-surface st-text-secondary border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <input
                    type="radio"
                    name="ppk-mode"
                    checked={formData.ppkMode === 'manual'}
                    onChange={() => handlePpkPresetChange('manual')}
                    className="mt-0.5 text-[#0B5D3B] focus:ring-[#0B5D3B]"
                  />
                  <span>Diinput sendiri</span>
                </label>
              </div>

              {formData.ppkMode === 'manual' && (
                <div className="pt-1 border-t st-border">
                  <label className="block text-[11px] font-medium st-text-secondary mb-1">
                    Nama PPK (Hanya Nama, Tanpa NIP &amp; Tanpa Gelar)
                  </label>
                  <input
                    type="text"
                    value={formData.ppkNama}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        ppkNama: e.target.value,
                        ppkNip: '',
                      }))
                    }
                    placeholder="Ketik Nama PPK tanpa NIP & gelar..."
                    className="w-full px-2.5 py-1.5 text-xs st-input border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B5D3B]/20 focus:border-[#0B5D3B]"
                  />
                </div>
              )}
            </div>

            {/* 3. RINCIAN NOMOR, TUJUAN & KELENGKAPAN SPD */}
            <div className="space-y-3 pt-1">
              <h3 className="text-xs font-bold st-text-primary">
                3. Rincian Isian Surat Perjalanan Dinas
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-medium st-text-secondary mb-1">
                    Nomor SPD
                  </label>
                  <input
                    type="text"
                    value={formData.nomorSpd}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        nomorSpd: e.target.value,
                      }))
                    }
                    placeholder="/Kk.13.32.04/SPD/02/2026"
                    className="w-full px-2.5 py-1.5 text-xs font-mono-tabular st-input border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B5D3B]/20 focus:border-[#0B5D3B]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium st-text-secondary mb-1">
                    Tingkat Biaya (Poin 3b)
                  </label>
                  <input
                    type="text"
                    value={formData.tingkatBiaya}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        tingkatBiaya: e.target.value,
                      }))
                    }
                    placeholder="Tingkat C"
                    className="w-full px-2.5 py-1.5 text-xs st-input border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B5D3B]/20 focus:border-[#0B5D3B]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium st-text-secondary mb-1">
                  Maksud Perjalanan Dinas (Poin 4)
                </label>
                <textarea
                  rows={2}
                  value={formData.maksudPerjalanan}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      maksudPerjalanan: e.target.value,
                    }))
                  }
                  className="w-full px-2.5 py-1.5 text-xs st-input border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B5D3B]/20 focus:border-[#0B5D3B]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-medium st-text-secondary mb-1">
                    Tempat Berangkat (Poin 6a)
                  </label>
                  <input
                    type="text"
                    value={formData.tempatBerangkat}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        tempatBerangkat: e.target.value,
                      }))
                    }
                    className="w-full px-2.5 py-1.5 text-xs st-input border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B5D3B]/20 focus:border-[#0B5D3B]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium st-text-secondary mb-1">
                    Alat Angkutan (Poin 5)
                  </label>
                  <input
                    type="text"
                    value={formData.alatAngkutan}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        alatAngkutan: e.target.value,
                      }))
                    }
                    className="w-full px-2.5 py-1.5 text-xs st-input border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B5D3B]/20 focus:border-[#0B5D3B]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-medium st-text-secondary mb-1">
                    Tempat Tujuan (Poin 6b Muka)
                  </label>
                  <input
                    type="text"
                    value={formData.kotaTujuan}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        kotaTujuan: e.target.value,
                      }))
                    }
                    placeholder="Contoh: PrimeBiz Hotel Surabaya"
                    className="w-full px-2.5 py-1.5 text-xs st-input border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B5D3B]/20 focus:border-[#0B5D3B]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium st-text-secondary mb-1">
                    Tujuan Lengkap (Blok I Halaman 2)
                  </label>
                  <input
                    type="text"
                    value={formData.tujuanLengkap}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        tujuanLengkap: e.target.value,
                      }))
                    }
                    placeholder="Contoh: PrimeBiz Hotel Surabaya"
                    className="w-full px-2.5 py-1.5 text-xs st-input border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B5D3B]/20 focus:border-[#0B5D3B]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] font-medium st-text-secondary mb-1">
                    Tanggal Berangkat
                  </label>
                  <input
                    type="date"
                    value={formData.tanggalBerangkat}
                    onChange={(e) =>
                      handleDateChange('tanggalBerangkat', e.target.value)
                    }
                    className="w-full px-2 py-1.5 text-xs font-mono-tabular st-input border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B5D3B]/20 focus:border-[#0B5D3B]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium st-text-secondary mb-1">
                    Tanggal Kembali
                  </label>
                  <input
                    type="date"
                    min={formData.tanggalBerangkat}
                    value={formData.tanggalKembali}
                    onChange={(e) =>
                      handleDateChange('tanggalKembali', e.target.value)
                    }
                    className="w-full px-2 py-1.5 text-xs font-mono-tabular st-input border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B5D3B]/20 focus:border-[#0B5D3B]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium st-text-secondary mb-1">
                    Lama Hari (Poin 7a)
                  </label>
                  <div className="px-2.5 py-1.5 text-xs font-medium st-surface-muted border st-border rounded-lg">
                    {jumlahHariDisplay} Hari
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-medium st-text-secondary mb-1">
                    Pembebanan Instansi (Poin 9a)
                  </label>
                  <input
                    type="text"
                    value={formData.pembebananAnggaranInstansi}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        pembebananAnggaranInstansi: e.target.value,
                      }))
                    }
                    className="w-full px-2.5 py-1.5 text-xs st-input border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B5D3B]/20 focus:border-[#0B5D3B]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium st-text-secondary mb-1">
                    Pembebanan Akun / MAK (Poin 9b)
                  </label>
                  <input
                    type="text"
                    value={formData.pembebananAnggaranAkun}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        pembebananAnggaranAkun: e.target.value,
                      }))
                    }
                    placeholder="Kosongkan atau isi kode MAK"
                    className="w-full px-2.5 py-1.5 text-xs st-input border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B5D3B]/20 focus:border-[#0B5D3B]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium st-text-secondary mb-1">
                  Keterangan Lain-lain (Poin 10, Opsional)
                </label>
                <input
                  type="text"
                  value={formData.keteranganLain}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      keteranganLain: e.target.value,
                    }))
                  }
                  placeholder="Biarkan kosong jika tidak ada"
                  className="w-full px-2.5 py-1.5 text-xs st-input border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B5D3B]/20 focus:border-[#0B5D3B]"
                />
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: LIVE INTERACTIVE PREVIEW */}
          <div
            className={`flex-1 flex flex-col min-h-0 min-w-0 bg-slate-200 night:bg-[#140d08] dark:bg-slate-800/60 overflow-hidden ${
              activeTab === 'preview' || !isMobileLayout ? 'flex' : 'hidden'
            }`}
          >
            {/* PREVIEW TOOLBAR (SOLID + ZOOM CONTROLS - / Fit / +) */}
            <div className="px-4 sm:px-5 py-2.5 border-b border-slate-300 night:border-[#4b3120] dark:border-slate-700 bg-slate-50 night:bg-[#2a1b11] dark:bg-slate-900 flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <span className="text-xs font-semibold text-slate-900 night:text-amber-50 dark:text-slate-100 whitespace-nowrap">
                  Pratinjau SPD 2 Halaman
                </span>
                {formData.formatMode === 'per_file' &&
                  effectivePegawaiList.length > 1 && (
                    <div className="flex items-center gap-1 text-xs min-w-0">
                      <span className="text-slate-500 night:text-amber-200/70 dark:text-slate-400">·</span>
                      <select
                        value={previewPegawaiIndex}
                        onChange={(e) =>
                          setPreviewPegawaiIndex(Number(e.target.value))
                        }
                        className="px-2 py-0.5 text-xs bg-white night:bg-[#1f140d] dark:bg-slate-800 text-slate-900 night:text-amber-50 dark:text-slate-100 border border-slate-300 night:border-[#5a3b26] dark:border-slate-600 rounded max-w-[200px]"
                      >
                        {effectivePegawaiList.map((p, idx) => (
                          <option key={p.id || idx} value={idx}>
                            {idx + 1}. {p.nama}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="hidden xl:inline text-[11px] text-slate-500 night:text-amber-200/75 dark:text-slate-400 font-mono-tabular whitespace-nowrap">
                  {formData.formatMode === 'gabung'
                    ? `Gabung: 1 + ${previewFollowers.length}`
                    : `Per File: ${effectivePegawaiList.length}`}
                </span>
                {/* Zoom Controls: − / Fit / + */}
                <div
                  role="group"
                  aria-label="Skala pratinjau kertas A4"
                  className="inline-flex items-center rounded-lg border border-slate-300 night:border-[#5a3b26] dark:border-slate-600 bg-white night:bg-[#1f140d] dark:bg-slate-800 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => handleZoomStep(-0.1)}
                    title="Perkecil pratinjau"
                    aria-label="Perkecil pratinjau"
                    className="px-2 py-1 text-slate-700 night:text-amber-100 dark:text-slate-200 hover:bg-slate-100 night:hover:bg-white/10 dark:hover:bg-slate-700 transition-colors"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoomMode('fit')}
                    title="Sesuaikan otomatis ke lebar panel (Fit)"
                    className={`px-2.5 py-1 text-[11px] font-mono-tabular font-semibold border-x border-slate-300 night:border-[#5a3b26] dark:border-slate-600 transition-colors whitespace-nowrap ${
                      zoomMode === 'fit'
                        ? 'bg-[#0B5D3B]/10 night:bg-amber-500/20 dark:bg-emerald-500/20 text-[#0B5D3B] night:text-amber-200 dark:text-emerald-300'
                        : 'text-slate-700 night:text-amber-100 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
                    }`}
                  >
                    Fit · {scalePercent}%
                  </button>
                  <button
                    type="button"
                    onClick={() => handleZoomStep(0.1)}
                    title="Perbesar pratinjau"
                    aria-label="Perbesar pratinjau"
                    className="px-2 py-1 text-slate-700 night:text-amber-100 dark:text-slate-200 hover:bg-slate-100 night:hover:bg-white/10 dark:hover:bg-slate-700 transition-colors"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* PREVIEW CANVAS (TIGHT AUTO-SCALE + CLEAN SCROLLBARS) */}
            <div
              ref={previewViewportRef}
              className="flex-1 min-h-0 overflow-y-auto overflow-x-auto bg-slate-200/90 night:bg-[#140d08] dark:bg-slate-800/60 p-4 sm:p-5 pl-6"
            >
              <div
                className="mx-auto relative"
                style={{
                  width: `${Math.ceil(unscaledSize.w * activeScale)}px`,
                  height: `${Math.ceil(unscaledSize.h * activeScale)}px`,
                }}
              >
                <div
                  ref={printContainerRef}
                  id="spd-print-container"
                  className="w-[210mm] min-w-[210mm] space-y-6 origin-top-left"
                  style={{
                    transform: `scale(${activeScale})`,
                    transformOrigin: 'top left',
                  }}
                >
                  <SpdPagePair
                    formData={formData}
                    pegawaiTarget={previewCurrentPegawai}
                    followers={previewFollowers}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* DEDICATED OFFSCREEN A4 HOST FOR CONSISTENT PDF EXPORT ACROSS ALL PAGES & VIEWPORTS */}
        <div
          ref={pdfExportHostRef}
          aria-hidden="true"
          className="fixed -left-[100000px] top-0 pointer-events-none opacity-0"
        >
          {exportTargets.map((pegTarget, idx) => (
            <SpdPagePair
              key={`pdf-${pegTarget.id || idx}-${idx}`}
              formData={formData}
              pegawaiTarget={pegTarget}
              followers={
                formData.formatMode === 'gabung' ? previewFollowers : []
              }
              isExportHost
            />
          ))}
        </div>

        {/* MODAL FOOTER ACTION BAR (SOLID) */}
        <div className="px-4 sm:px-6 py-3.5 border-t border-slate-200 night:border-[#4b3120] dark:border-slate-700 bg-slate-50 night:bg-[#2a1b11] dark:bg-slate-900 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
          <div className="flex items-center gap-2 text-xs text-slate-600 night:text-amber-200/80 dark:text-slate-300">
            <Sparkles className="w-4 h-4 text-emerald-600 night:text-amber-400 dark:text-emerald-400 shrink-0" />
            <span>
              {formData.formatMode === 'gabung'
                ? `1 Dokumen Gabung · ${effectivePegawaiList.length} Pegawai`
                : `${effectivePegawaiList.length} Dokumen Terpisah (.zip / PDF gabungan)`}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isExporting}
              onClick={onClose}
              className="min-h-[42px] px-4 py-2 text-xs font-medium text-slate-700 night:text-amber-100 dark:text-slate-200 bg-white night:bg-[#1f140d] dark:bg-slate-800 border border-slate-300 night:border-[#5a3b26] dark:border-slate-600 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-50 transition-colors"
            >
              Tutup
            </button>

            <button
              type="button"
              disabled={isExporting}
              onClick={handleDownloadDocx}
              className="min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg disabled:opacity-60 transition-colors shadow-xs"
            >
              {isExporting && exportType === 'docx' ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Membuat Word...</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  <span>Unduh SPD (.docx)</span>
                </>
              )}
            </button>

            <button
              type="button"
              disabled={isExporting}
              onClick={handleDownloadPdf}
              className="min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0B5D3B] hover:bg-[#09492E] rounded-lg disabled:opacity-60 transition-colors shadow-xs"
            >
              {isExporting && exportType === 'pdf' ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Menyiapkan PDF...</span>
                </>
              ) : (
                <>
                  <Printer className="w-4 h-4" />
                  <span>Unduh SPD (.pdf)</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

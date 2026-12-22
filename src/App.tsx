import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import {
  Briefcase,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronUp,
  Crown,
  Database,
  Eye,
  FilePenLine,
  FileSpreadsheet,
  FolderArchive,
  LogOut,
  Menu,
  Monitor,
  MousePointer2,
  Pin,
  PinOff,
  Plus,
  Power,
  RotateCcw,
  Save,
  Search,
  ShieldCheck,
  Smartphone,
  Trash2,
  User as UserIcon,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { ArsipManager } from './components/ArsipManager';
import { ConfirmAsnCategoryModal } from './components/ConfirmAsnCategoryModal';
import {
  ConfirmDownloadSheetsModal,
  DuplicateSuratWarningModal,
} from './components/ConfirmSheetsActionModal';
import { ConflictWarningModal } from './components/ConflictWarningModal';
import {
  DasarPdfUploader,
  ParsedDasarPdfResult,
} from './components/DasarPdfUploader';
import {
  DownloadSplitButton,
  ExportFormat,
} from './components/DownloadSplitButton';
import { GoogleSignInButton } from './components/GoogleSignInButton';
import { KalenderStSpd } from './components/KalenderStSpd';
import { LiveWibClock } from './components/LiveWibClock';
import { LogoStKemenagSvg, SafeLogoImage } from './components/OfficialLogos';
import { PegawaiDirectoryModal } from './components/PegawaiDirectoryModal';
import { DukImportMode, PegawaiManager } from './components/PegawaiManager';
import { PowerOffConfirmModal } from './components/PowerOffConfirmModal';
import {
  PersonelCategoryMenu,
  PersonelCategoryTrigger,
} from './components/PersonelCategorySwitcher';
import {
  SavedSpdHistoryRecord,
  SpdAlreadyExistsModal,
} from './components/SpdAlreadyExistsModal';
import { SpdGeneratorModal, SpdPagePair } from './components/SpdGeneratorModal';
import { SplashScreen } from './components/SplashScreen';
import { SuratPreview } from './components/SuratPreview';
import {
  applyThemeModeToDom,
  readInitialThemeMode,
  ThemeMode,
  ThemeSwitcher,
} from './components/ThemeSwitcher';
import {
  isFinePointerDevice,
  readInitialCustomCursorEnabled,
  ThemeCursor,
  writeCustomCursorEnabled,
} from './components/ThemeCursor';
import { TrackingSheetsManager } from './components/TrackingSheetsManager';
import { useViewport, ViewportMode } from './contexts/ViewportContext';
import {
  clearAccessToken,
  getAccessToken,
  googleSignIn,
  initAuth,
  isAdminEmail,
  logoutGoogle,
} from './services/googleAuth';
import {
  appendSuratToYearSheet,
  checkExistingRecordRow,
  CheckScheduleConflictsOptions,
  deleteSuratRowDirect,
  deleteSuratViaBridge,
  DuplicateSuratMatch,
  ensureBridgeYearSheet,
  ensureYearSheet,
  extractSpreadsheetId,
  fetchBridgeYearRows,
  fetchRowsForSheet,
  fetchSheetsBridgeStatus,
  findDuplicateSuratAcrossSources,
  findOrCreateTrackingSpreadsheet,
  findScheduleConflictsAcrossSources,
  generateSuratFingerprint,
  getSpreadsheetMetadata,
  getTargetYearForSurat,
  isOwnerAccount,
  loadLocalBukanDataGandaKeys,
  markNotDuplicateDirect,
  markNotDuplicateViaBridge,
  MigrasiBatchSyncProgress,
  OWNER_GOOGLE_EMAIL,
  saveLocalBukanDataGandaKey,
  setSpreadsheetViewOnlyAndProtected,
  SheetsAuthError,
  SpreadsheetSummary,
  syncMigrasiDatasetToSheets,
  TrackedSuratRow,
  updateExistingSuratRow,
  upsertSpdViaBridge,
  upsertSuratViaBridge,
} from './services/googleSheets';
import {
  ArsipSurat,
  createEmptyDraft,
  DASAR_ASAL_PRESETS,
  INITIAL_PEGAWAI_DIRECTORY,
  KOP_VARIAN_OPTIONS,
  KopVarianId,
  KriteriaKeberangkatan,
  PANGKAT_GOLONGAN_PRESETS,
  Pegawai,
  PersonelKategori,
  SAMPLE_TEMPLATES,
  ScheduleConflict,
  SpdFormData,
  SuratTugasData,
} from './types/surat';
import { formatTanggalIndo } from './utils/dateFormat';
import { exportSuratTugasDocx } from './utils/exportDocx';
import { exportSuratTugasPdf } from './utils/exportPdf';
import { exportSpdDocx, exportSpdPdf } from './utils/exportSpd';
import {
  buildMigrasiArsipEntries,
  getMigrasiSuratDataset,
  mergeMigrasiSeedsWithLocalArsip,
  MIGRASI_STORAGE_FLAGS,
} from './utils/migrasiSurat';
import {
  buildDukLookupIndex,
  buildUnifiedPersonelDirectory,
  classifyAndEnrichPersonel,
  deletePersonelFromLocalHistory,
  extractPersonelFromMigrasi2026,
  harvestPersonelFromTrackedRows,
  loadHiddenPersonelKeys,
  loadManualPersonelHistory,
  loadPersonelCategoryOverrides,
  loadSheetsPersonelCache,
  normalizeCleanNip,
  normalizeFullPersonelName,
  PERSONEL_KATEGORI_META,
  PersonelFilterTab,
  saveManualPersonelToHistory,
  saveMultipleManualPersonelToHistory,
  savePersonelCategoryOverride,
} from './utils/personelHistory';

type AppTab = 'editor' | 'pegawai' | 'sheets' | 'kalender' | 'arsip';

const STORAGE_KEYS = {
  DRAFT: 'situgas_kemenag_jember_draft_v2',
  PEGAWAI: 'situgas_kemenag_jember_pegawai_v2',
  PEGAWAI_LEGACY: 'situgas_kemenag_jember_pegawai_v1',
  ARSIP: 'situgas_kemenag_jember_arsip_v1',
  SHEETS_ID: 'situgas_kemenag_jember_sheets_id_v1',
  BRIDGE_URL: 'situgas_kemenag_jember_bridge_url_v1',
  SPD_HISTORY: 'stkemenag_spd_history_v1',
};

function loadSpdHistoryRecords(): SavedSpdHistoryRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SPD_HISTORY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveSpdHistoryRecords(records: SavedSpdHistoryRecord[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.SPD_HISTORY, JSON.stringify(records));
  } catch {
    // ignore storage quota errors
  }
}

function findSavedSpdForSurat(
  targetSurat: SuratTugasData,
  records: SavedSpdHistoryRecord[]
): SavedSpdHistoryRecord | null {
  const targetId = (targetSurat.id || '').trim();
  if (targetId) {
    const byId = records.find((r) => r.parentIdSurat === targetId);
    if (byId) return byId;
  }
  const targetNomor = (targetSurat.nomorSurat || '').trim().toLowerCase();
  const targetKeg = (targetSurat.namaKegiatan || '').trim().toLowerCase();
  const targetMulai = (targetSurat.tanggalMulai || '').trim();
  if (targetNomor && targetNomor !== '-' && targetMulai) {
    const byNomor = records.find(
      (r) =>
        (r.nomorSuratInduk || '').trim().toLowerCase() === targetNomor &&
        (r.tanggalMulai || '').trim() === targetMulai
    );
    if (byNomor) return byNomor;
  }
  if (targetKeg && targetMulai) {
    const byKeg = records.find(
      (r) =>
        (r.namaKegiatan || '').trim().toLowerCase() === targetKeg &&
        (r.tanggalMulai || '').trim() === targetMulai &&
        (r.tanggalSelesai || '').trim() === (targetSurat.tanggalSelesai || '').trim()
    );
    if (byKeg) return byKeg;
  }
  return null;
}

function buildSpdPdfFileName(spd: SpdFormData): string {
  const leaderName = spd.pegawaiList[0]?.nama || 'Pegawai';
  const cleanLeader = leaderName
    .replace(/[^a-zA-Z0-9_\s-]/g, '')
    .trim()
    .replace(/\s+/g, '_');
  const suffix =
    spd.formatMode === 'gabung' && spd.pegawaiList.length > 1
      ? '_DKK'
      : spd.formatMode === 'per_file' && spd.pegawaiList.length > 1
        ? `_${spd.pegawaiList.length}_Pegawai`
        : '';
  return `SPD_${cleanLeader}${suffix}_(${spd.tanggalBerangkat}).pdf`;
}

function isSuratReadyForTracking(data: SuratTugasData): boolean {
  const hasKegiatan = Boolean(
    data.namaKegiatan.trim() || data.dasarNomor.trim() || data.dasarAsal.trim()
  );
  const hasPegawai = data.pegawaiList.some(
    (p) => Boolean(p.nama.trim()) || Boolean(p.nip.trim())
  );
  return hasKegiatan && hasPegawai;
}

function createEmptyPegawai(suffix = ''): Pegawai {
  return {
    id: `peg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}${suffix}`,
    nama: '',
    nip: '',
    pangkatGolongan: '',
    jabatan: '',
  };
}

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function loadPegawaiDirectory(): Pegawai[] {
  try {
    const rawV2 = localStorage.getItem(STORAGE_KEYS.PEGAWAI);
    if (rawV2) {
      const parsed = JSON.parse(rawV2) as Pegawai[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
    const rawV1 = localStorage.getItem(STORAGE_KEYS.PEGAWAI_LEGACY);
    if (rawV1) {
      const legacy = JSON.parse(rawV1) as Pegawai[];
      if (Array.isArray(legacy)) {
        const dukNips = new Set(INITIAL_PEGAWAI_DIRECTORY.map((d) => d.nip.trim()));
        const customEntries = legacy.filter(
          (item) => item.nip && !dukNips.has(item.nip.trim())
        );
        return [...customEntries, ...INITIAL_PEGAWAI_DIRECTORY];
      }
    }
  } catch {
    // ignore storage errors
  }
  return INITIAL_PEGAWAI_DIRECTORY;
}

function clearActiveDraftStorage(): void {
  const draftKeys = [
    STORAGE_KEYS.DRAFT,
    'situgas_kemenag_jember_draft_v1',
    'stkemenag_current_draft',
  ];
  for (const key of draftKeys) {
    try {
      localStorage.removeItem(key);
    } catch {
      // ignore storage errors
    }
    try {
      sessionStorage.removeItem(key);
    } catch {
      // ignore storage errors
    }
  }
}

export default function App() {
  const [showSplash, setShowSplash] = useState<boolean>(true);
  const handleFinishSplash = useCallback(() => {
    setShowSplash(false);
  }, []);
  const [activeTab, setActiveTab] = useState<AppTab>('editor');
  const [mobilePane, setMobilePane] = useState<'form' | 'preview'>('form');
  const [zoom, setZoom] = useState<number>(0.85);
  const [showAdvanced, setShowAdvanced] = useState<boolean>(false);
  const [exportingFormat, setExportingFormat] = useState<ExportFormat | null>(
    null
  );
  const [directPdfTarget, setDirectPdfTarget] = useState<SuratTugasData | null>(
    null
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [pdfUploaderKey, setPdfUploaderKey] = useState<number>(0);

  const [surat, setSurat] = useState<SuratTugasData>(() => {
    clearActiveDraftStorage();
    return createEmptyDraft('sendiri', { emptyPegawai: true });
  });
  const [directory, setDirectory] = useState<Pegawai[]>(loadPegawaiDirectory);
  const [arsipList, setArsipList] = useState<ArsipSurat[]>(() =>
    loadFromStorage<ArsipSurat[]>(STORAGE_KEYS.ARSIP, [])
  );

  // Directory modal & unified personnel memory state
  const [dirModalOpen, setDirModalOpen] = useState(false);
  const [dirTargetIndex, setDirTargetIndex] = useState<number | null>(null);
  const [dirForceMulti, setDirForceMulti] = useState(false);
  const [sheetsPersonelCache, setSheetsPersonelCache] = useState<Pegawai[]>(
    loadSheetsPersonelCache
  );
  const [manualPersonelHistory, setManualPersonelHistory] = useState<Pegawai[]>(
    loadManualPersonelHistory
  );
  const [personelOverrides, setPersonelOverrides] = useState<
    Record<string, PersonelKategori>
  >(loadPersonelCategoryOverrides);
  const [hiddenPersonelKeys, setHiddenPersonelKeys] = useState<string[]>(
    loadHiddenPersonelKeys
  );
  const [quickPersonelQuery, setQuickPersonelQuery] = useState('');
  const [quickPersonelFilter, setQuickPersonelFilter] =
    useState<PersonelFilterTab>('ALL');
  const [quickSearchFocused, setQuickSearchFocused] = useState(false);
  const [activeNamaSuggestIndex, setActiveNamaSuggestIndex] = useState<
    number | null
  >(null);
  const [openQuickCategoryMenuId, setOpenQuickCategoryMenuId] = useState<
    string | null
  >(null);
  const [pendingAsnConfirm, setPendingAsnConfirm] = useState<{
    pegawai: Pegawai;
    cardIndex?: number;
  } | null>(null);

  // Google Sheets tracking state
  const [googleUser, setGoogleUser] = useState<User | null>(null);
  const [needsAuth, setNeedsAuth] = useState<boolean>(true);
  const [isGoogleConnecting, setIsGoogleConnecting] = useState<boolean>(false);
  const [isSyncingSheets, setIsSyncingSheets] = useState<boolean>(false);
  const [isProtectingSheets, setIsProtectingSheets] = useState<boolean>(false);
  const [sheetsError, setSheetsError] = useState<string | null>(null);
  const [savedSpreadsheetId, setSavedSpreadsheetId] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.SHEETS_ID) || '';
    } catch {
      return '';
    }
  });
  const [localBridgeUrl, setLocalBridgeUrl] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.BRIDGE_URL) || '';
    } catch {
      return '';
    }
  });
  const [serverBridgeConfigured, setServerBridgeConfigured] =
    useState<boolean>(false);
  const [spreadsheet, setSpreadsheet] = useState<SpreadsheetSummary | null>(null);
  const [selectedYear, setSelectedYear] = useState<string>(() =>
    String(new Date().getFullYear())
  );
  const [sheetRows, setSheetRows] = useState<TrackedSuratRow[]>([]);
  const [notDuplicateKeys, setNotDuplicateKeys] = useState<string[]>(() =>
    loadLocalBukanDataGandaKeys()
  );
  const [downloadConfirmModal, setDownloadConfirmModal] = useState<{
    format: ExportFormat;
    errorMessage: string | null;
    isBusy: boolean;
  } | null>(null);
  const [duplicateWarning, setDuplicateWarning] = useState<{
    format: ExportFormat;
    draft: SuratTugasData;
    targetYear: string;
    match: DuplicateSuratMatch;
    spreadsheetId: string;
    viaBridge: boolean;
  } | null>(null);
  const [duplicateBusyAction, setDuplicateBusyAction] = useState<
    'download_only' | 'overwrite' | 'save_new' | null
  >(null);
  const [duplicateError, setDuplicateError] = useState<string | null>(null);
  const [spdModalSurat, setSpdModalSurat] = useState<SuratTugasData | null>(null);
  const [spdEditInitialData, setSpdEditInitialData] = useState<SpdFormData | null>(
    null
  );
  const [spdHistory, setSpdHistory] = useState<SavedSpdHistoryRecord[]>(() =>
    loadSpdHistoryRecords()
  );
  const [spdExistsModal, setSpdExistsModal] = useState<{
    surat: SuratTugasData;
    record: SavedSpdHistoryRecord;
  } | null>(null);
  const [spdRedownloadBusy, setSpdRedownloadBusy] = useState<'docx' | 'pdf' | null>(
    null
  );
  const [directSpdPdfTarget, setDirectSpdPdfTarget] = useState<SpdFormData | null>(
    null
  );
  const [scheduleConflicts, setScheduleConflicts] = useState<ScheduleConflict[]>([]);
  const [pendingProceedAction, setPendingProceedAction] = useState<(() => void) | null>(null);
  const latestSuratRef = useRef<SuratTugasData>(surat);
  latestSuratRef.current = surat;
  const [migrasiSyncProgress, setMigrasiSyncProgress] =
    useState<MigrasiBatchSyncProgress | null>(null);
  const [isSyncingMigrasi, setIsSyncingMigrasi] = useState<boolean>(false);

  const migrasiSt2026Items = useMemo(() => getMigrasiSuratDataset('ST_2026'), []);
  const migrasiPersonelItems = useMemo(
    () => extractPersonelFromMigrasi2026(),
    []
  );
  const dukIndex = useMemo(() => buildDukLookupIndex(directory), [directory]);
  const unifiedPersonelList = useMemo(
    () =>
      buildUnifiedPersonelDirectory({
        dukDirectory: directory,
        sheetsCache: sheetsPersonelCache,
        migrasiPegawai: migrasiPersonelItems,
        manualHistory: manualPersonelHistory,
        categoryOverrides: personelOverrides,
        hiddenKeys: hiddenPersonelKeys,
      }),
    [
      directory,
      sheetsPersonelCache,
      migrasiPersonelItems,
      manualPersonelHistory,
      personelOverrides,
      hiddenPersonelKeys,
    ]
  );

  const personelCategoryCounts = useMemo(() => {
    const counts: Record<PersonelFilterTab, number> = {
      ALL: unifiedPersonelList.length,
      ASN_KEMENAG: 0,
      NON_ASN_KEMENAG: 0,
      NON_KEMENAG: 0,
    };
    for (const p of unifiedPersonelList) {
      const kat: PersonelKategori = p.kategori || 'ASN_KEMENAG';
      counts[kat] = (counts[kat] || 0) + 1;
    }
    return counts;
  }, [unifiedPersonelList]);

  const quickPersonelSuggestions = useMemo(() => {
    const q = quickPersonelQuery.trim().toLowerCase();
    if (!q && quickPersonelFilter === 'ALL') return [];
    const matches = unifiedPersonelList.filter((p) => {
      const kat: PersonelKategori = p.kategori || 'ASN_KEMENAG';
      if (quickPersonelFilter !== 'ALL' && kat !== quickPersonelFilter) {
        return false;
      }
      if (!q) return true;
      return (
        p.nama.toLowerCase().includes(q) ||
        p.nip.toLowerCase().includes(q) ||
        p.jabatan.toLowerCase().includes(q) ||
        (p.unitKerja || '').toLowerCase().includes(q)
      );
    });
    return matches.slice(0, 12);
  }, [quickPersonelFilter, quickPersonelQuery, unifiedPersonelList]);

  const {
    viewportMode,
    setViewportMode,
    toggleMobileDesktop,
    isForcedMobile,
    isMobileLayout,
  } = useViewport();

  const [themeMode, setThemeMode] = useState<ThemeMode>(readInitialThemeMode);
  const [customCursorEnabled, setCustomCursorEnabled] = useState<boolean>(() =>
    readInitialCustomCursorEnabled()
  );
  const [hasFinePointer, setHasFinePointer] = useState<boolean>(() =>
    isFinePointerDevice()
  );
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(pointer: fine)');
    const handlePointerChange = (e: MediaQueryListEvent) =>
      setHasFinePointer(e.matches);
    setHasFinePointer(mq.matches);
    if (mq.addEventListener) {
      mq.addEventListener('change', handlePointerChange);
      return () => mq.removeEventListener('change', handlePointerChange);
    }
    mq.addListener(handlePointerChange);
    return () => mq.removeListener(handlePointerChange);
  }, []);
  const [roleMenuOpen, setRoleMenuOpen] = useState<boolean>(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [sidebarHovered, setSidebarHovered] = useState<boolean>(false);
  const [sidebarPinned, setSidebarPinned] = useState<boolean>(() => {
    try {
      return localStorage.getItem('stkemenag_sidebar_pinned') === 'true';
    } catch {
      return false;
    }
  });
  const [powerModalOpen, setPowerModalOpen] = useState<boolean>(false);
  const sidebarExpanded = sidebarPinned || sidebarHovered;
  const roleMenuRef = useRef<HTMLDivElement | null>(null);
  const appShellRef = useRef<HTMLDivElement | null>(null);
  const adminWelcomedEmailRef = useRef<string | null>(null);
  const navContainerRef = useRef<HTMLElement | null>(null);
  const navItemRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [navPillStyle, setNavPillStyle] = useState<{
    top: number;
    height: number;
    ready: boolean;
  }>({ top: 0, height: 44, ready: false });

  const updateNavPill = useCallback(() => {
    const activeEl = navItemRefs.current[activeTab];
    if (!activeEl) return;
    const nextTop = activeEl.offsetTop;
    const nextHeight = activeEl.offsetHeight;
    setNavPillStyle((prev) => {
      if (prev.ready && prev.top === nextTop && prev.height === nextHeight) {
        return prev;
      }
      return { top: nextTop, height: nextHeight, ready: true };
    });
  }, [activeTab]);

  useLayoutEffect(() => {
    if (isMobileLayout) return;
    updateNavPill();

    const navEl = navContainerRef.current;
    if (!navEl) return;

    const handleResize = () => updateNavPill();
    window.addEventListener('resize', handleResize);

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => {
        updateNavPill();
      });
      observer.observe(navEl);
      Object.values(navItemRefs.current).forEach((el) => {
        if (el) observer?.observe(el);
      });
    }

    return () => {
      window.removeEventListener('resize', handleResize);
      observer?.disconnect();
    };
  }, [activeTab, sidebarExpanded, isMobileLayout, directory.length, arsipList.length, updateNavPill]);

  const handleToggleSidebarPin = () => {
    setSidebarPinned((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('stkemenag_sidebar_pinned', String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const handleConfirmPowerOff = async () => {
    setPowerModalOpen(false);
    setRoleMenuOpen(false);
    setMobileMenuOpen(false);
    if (isAdminMode) {
      await handleGoogleLogout();
    }
    setShowSplash(true);
  };

  const isOwner = isOwnerAccount(googleUser?.email) || isAdminEmail(googleUser?.email);
  const isAdminMode = isOwner && !needsAuth;
  const bridgeConnected = serverBridgeConfigured || Boolean(localBridgeUrl.trim());
  const bridgeSource: 'server' | 'local' | 'none' = serverBridgeConfigured
    ? 'server'
    : localBridgeUrl.trim()
      ? 'local'
      : 'none';
  const customBridgeHeader = serverBridgeConfigured
    ? undefined
    : localBridgeUrl.trim() || undefined;

  useEffect(() => {
    applyThemeModeToDom(themeMode);
  }, [themeMode]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [activeTab, isMobileLayout]);

  const isMountedDraftSaveRef = useRef(false);
  useEffect(() => {
    if (!isMountedDraftSaveRef.current) {
      isMountedDraftSaveRef.current = true;
      return;
    }
    try {
      localStorage.setItem(STORAGE_KEYS.DRAFT, JSON.stringify(surat));
    } catch {
      // ignore storage quota errors
    }
  }, [surat]);

  useEffect(() => {
    if (!roleMenuOpen && !mobileMenuOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (
        roleMenuOpen &&
        roleMenuRef.current &&
        !roleMenuRef.current.contains(event.target as Node)
      ) {
        setRoleMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setRoleMenuOpen(false);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [roleMenuOpen, mobileMenuOpen]);

  // Keep editor blank on fresh page load / refresh; preserve Daftar Draft & Pegawai
  useEffect(() => {
    clearActiveDraftStorage();
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.PEGAWAI, JSON.stringify(directory));
    } catch {
      // ignore storage quota errors
    }
  }, [directory]);

  useEffect(() => {
    if (sheetRows.length === 0) return;
    const updatedCache = harvestPersonelFromTrackedRows(sheetRows);
    setSheetsPersonelCache(updatedCache);
  }, [sheetRows]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.ARSIP, JSON.stringify(arsipList));
    } catch {
      // ignore storage quota errors
    }
  }, [arsipList]);

  // One-time auto-seed ST 2026 Excel migration history without overwriting existing manual drafts
  useEffect(() => {
    try {
      const alreadyMigrated = localStorage.getItem(MIGRASI_STORAGE_FLAGS.ST_2026);
      if (alreadyMigrated === 'true') return;

      const seeds = buildMigrasiArsipEntries('ST_2026');
      setArsipList((prev) => {
        const { merged } = mergeMigrasiSeedsWithLocalArsip(
          prev,
          seeds,
          generateSuratFingerprint
        );
        return merged;
      });
      localStorage.setItem(MIGRASI_STORAGE_FLAGS.ST_2026, 'true');
    } catch {
      // ignore storage quota errors
    }
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 4500);
  }, []);

  const persistSpreadsheetId = useCallback((id: string) => {
    setSavedSpreadsheetId(id);
    try {
      if (id) {
        localStorage.setItem(STORAGE_KEYS.SHEETS_ID, id);
      } else {
        localStorage.removeItem(STORAGE_KEYS.SHEETS_ID);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const loadBridgeYearData = useCallback(
    async (yearTitle: string, webhookHeader?: string) => {
      setIsSyncingSheets(true);
      setSheetsError(null);
      try {
        const res = await fetchBridgeYearRows(yearTitle, webhookHeader);
        setSpreadsheet(res.summary);
        setSheetRows(res.rows);
      } catch (err) {
        setSheetsError(
          err instanceof Error
            ? err.message
            : 'Gagal memuat data dari Jembatan Google Sheets.'
        );
      } finally {
        setIsSyncingSheets(false);
      }
    },
    []
  );

  // Check if central Apps Script Bridge is configured on server (or local browser)
  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const status = await fetchSheetsBridgeStatus(localBridgeUrl || undefined);
        if (!active) return;
        setServerBridgeConfigured(status.serverConfigured);
        if (status.bridgeConfigured) {
          const headerOverride = localBridgeUrl.trim() || undefined;
          const res = await fetchBridgeYearRows(selectedYear, headerOverride);
          if (!active) return;
          setSpreadsheet(res.summary);
          setSheetRows(res.rows);
        }
      } catch {
        // Bridge optional until owner sets APPS_SCRIPT_WEBHOOK_URL
      }
    })();
    return () => {
      active = false;
    };
  }, [localBridgeUrl]);

  const loadYearRows = useCallback(
    async (ssId: string, yearTitle: string, token: string) => {
      setIsSyncingSheets(true);
      setSheetsError(null);
      try {
        const fetched = await fetchRowsForSheet(ssId, yearTitle, token);
        setSheetRows(fetched);
      } catch (err) {
        if (err instanceof SheetsAuthError) {
          clearAccessToken();
          setNeedsAuth(true);
        }
        setSheetsError(
          err instanceof Error ? err.message : 'Gagal memuat data Google Sheets.'
        );
      } finally {
        setIsSyncingSheets(false);
      }
    },
    []
  );

  const ensureConnectedSpreadsheet = useCallback(
    async (token: string, preferredYear: string): Promise<SpreadsheetSummary> => {
      let summary: SpreadsheetSummary;
      if (savedSpreadsheetId) {
        try {
          summary = await getSpreadsheetMetadata(savedSpreadsheetId, token);
        } catch (err) {
          if (err instanceof SheetsAuthError) throw err;
          summary = await findOrCreateTrackingSpreadsheet(token, preferredYear);
        }
      } else {
        summary = await findOrCreateTrackingSpreadsheet(token, preferredYear);
      }
      persistSpreadsheetId(summary.spreadsheetId);
      setSpreadsheet(summary);
      return summary;
    },
    [persistSpreadsheetId, savedSpreadsheetId]
  );

  const upsertLocalDraftEntry = useCallback(
    (targetSurat: SuratTugasData, status: 'Draft' | 'Tercatat') => {
      const cloned: SuratTugasData = {
        ...targetSurat,
        statusSurat: status === 'Tercatat' ? 'Tercatat / Final' : 'Draft',
        pegawaiList: targetSurat.pegawaiList.map((p) => ({ ...p })),
      };
      const nowIso = new Date().toISOString();
      setArsipList((prev) => {
        const existingIdx = prev.findIndex((item) => item.data.id === cloned.id);
        if (existingIdx !== -1) {
          const existing = prev[existingIdx];
          const updated: ArsipSurat = {
            ...existing,
            savedAt: nowIso,
            status,
            data: cloned,
          };
          return [updated, ...prev.filter((_, i) => i !== existingIdx)];
        }
        return [
          {
            id: `arsip-${Date.now()}`,
            savedAt: nowIso,
            status,
            data: cloned,
          },
          ...prev,
        ];
      });
    },
    []
  );

  // Keep Tracking Sheets table fresh via doGet when operator switches to Tracking Sheets tab
  useEffect(() => {
    if (activeTab !== 'sheets') return;
    const token = getAccessToken();
    if (isOwner && token && spreadsheet) {
      void loadYearRows(spreadsheet.spreadsheetId, selectedYear, token);
    } else if (bridgeConnected) {
      void loadBridgeYearData(selectedYear, customBridgeHeader);
    }
  }, [
    activeTab,
    bridgeConnected,
    customBridgeHeader,
    isOwner,
    loadBridgeYearData,
    loadYearRows,
    selectedYear,
    spreadsheet?.spreadsheetId,
  ]);

  useEffect(() => {
    const unsubscribe = initAuth(
      (user, token) => {
        setGoogleUser(user);
        if (!isOwnerAccount(user.email)) {
          setNeedsAuth(true);
          adminWelcomedEmailRef.current = null;
          setSheetsError(
            `Akun ${user.email} bukan pemilik database (${OWNER_GOOGLE_EMAIL}). Penyimpanan database hanya terpusat ke spreadsheet akun pemilik.`
          );
          return;
        }
        setNeedsAuth(false);
        setSheetsError(null);
        if (user.email && adminWelcomedEmailRef.current !== user.email) {
          adminWelcomedEmailRef.current = user.email;
          showToast(`Selamat datang, Admin (${user.email}). Akses penuh aktif.`);
        }
        if (savedSpreadsheetId) {
          void (async () => {
            try {
              const meta = await getSpreadsheetMetadata(savedSpreadsheetId, token);
              setSpreadsheet(meta);
              const yearToUse =
                meta.sheets.find((s) => s.title === selectedYear)?.title ||
                meta.sheets[0]?.title ||
                selectedYear;
              setSelectedYear(yearToUse);
              await loadYearRows(meta.spreadsheetId, yearToUse, token);
            } catch {
              // Wait for user interaction in Tracking Sheets tab
            }
          })();
        }
      },
      (user) => {
        setGoogleUser(user);
        setNeedsAuth(true);
        adminWelcomedEmailRef.current = null;
      }
    );
    return unsubscribe;
  }, [loadYearRows, savedSpreadsheetId, selectedYear, showToast]);

  const handleGoogleLogin = async () => {
    setIsGoogleConnecting(true);
    setSheetsError(null);
    try {
      const res = await googleSignIn();
      if (res) {
        if (!isOwnerAccount(res.user.email)) {
          await logoutGoogle();
          setGoogleUser(null);
          setNeedsAuth(true);
          adminWelcomedEmailRef.current = null;
          const msg = `Akses ditolak: akun ${res.user.email} bukan pemilik database (${OWNER_GOOGLE_EMAIL}). Hanya akun pemilik yang dapat menghubungkan spreadsheet utama.`;
          setSheetsError(msg);
          showToast(msg);
          return;
        }

        const adminEmail = res.user.email || OWNER_GOOGLE_EMAIL;
        adminWelcomedEmailRef.current = adminEmail;
        setGoogleUser(res.user);
        setNeedsAuth(false);
        setRoleMenuOpen(false);
        showToast(`Selamat datang, Admin (${adminEmail}). Akses penuh aktif.`);

        const currentYear = String(new Date().getFullYear());
        const summary = await ensureConnectedSpreadsheet(
          res.accessToken,
          currentYear
        );
        const tabToLoad =
          summary.sheets.find((s) => s.title === selectedYear)?.title ||
          summary.sheets[0]?.title ||
          currentYear;
        setSelectedYear(tabToLoad);
        await loadYearRows(summary.spreadsheetId, tabToLoad, res.accessToken);
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Gagal masuk dengan Google.';
      setSheetsError(msg);
      showToast(msg);
    } finally {
      setIsGoogleConnecting(false);
    }
  };

  const handleGoogleLogout = async () => {
    await logoutGoogle();
    adminWelcomedEmailRef.current = null;
    setRoleMenuOpen(false);
    setGoogleUser(null);
    setNeedsAuth(true);
    if (!bridgeConnected) {
      setSpreadsheet(null);
      setSheetRows([]);
    }
    showToast('Sesi Admin diputuskan (Kembali ke Mode: Operator)');
  };

  const handleAutoSetupSpreadsheet = async () => {
    const token = getAccessToken();
    if (!token || !isOwner) {
      setNeedsAuth(true);
      return;
    }
    setIsSyncingSheets(true);
    setSheetsError(null);
    try {
      const currentYear = String(new Date().getFullYear());
      const summary = await findOrCreateTrackingSpreadsheet(token, currentYear);
      persistSpreadsheetId(summary.spreadsheetId);
      setSpreadsheet(summary);
      const tabToLoad =
        summary.sheets.find((s) => s.title === currentYear)?.title ||
        summary.sheets[0]?.title ||
        currentYear;
      setSelectedYear(tabToLoad);
      await loadYearRows(summary.spreadsheetId, tabToLoad, token);
      showToast(`Terhubung ke "${summary.title}"`);
    } catch (err) {
      if (err instanceof SheetsAuthError) {
        clearAccessToken();
        setNeedsAuth(true);
      }
      setSheetsError(
        err instanceof Error ? err.message : 'Gagal menyiapkan spreadsheet.'
      );
    } finally {
      setIsSyncingSheets(false);
    }
  };

  const handleConnectSpreadsheetId = async (rawIdOrUrl: string) => {
    const token = getAccessToken();
    if (!token || !isOwner) {
      setNeedsAuth(true);
      return;
    }
    const id = extractSpreadsheetId(rawIdOrUrl);
    if (!id) return;
    setIsSyncingSheets(true);
    setSheetsError(null);
    try {
      const summary = await getSpreadsheetMetadata(id, token);
      persistSpreadsheetId(summary.spreadsheetId);
      setSpreadsheet(summary);
      const currentYear = String(new Date().getFullYear());
      const tabToLoad =
        summary.sheets.find((s) => s.title === currentYear)?.title ||
        summary.sheets[0]?.title ||
        currentYear;
      setSelectedYear(tabToLoad);
      await loadYearRows(summary.spreadsheetId, tabToLoad, token);
      showToast(`Terhubung ke "${summary.title}"`);
    } catch (err) {
      if (err instanceof SheetsAuthError) {
        clearAccessToken();
        setNeedsAuth(true);
      }
      setSheetsError(
        err instanceof Error
          ? err.message
          : 'Gagal membaca Google Spreadsheet tersebut. Pastikan URL/ID benar dan dimiliki akun Anda.'
      );
    } finally {
      setIsSyncingSheets(false);
    }
  };

  const handleProtectSpreadsheet = async () => {
    const token = getAccessToken();
    if (!token || !isOwner || !spreadsheet) {
      showToast('Masuk sebagai pemilik terlebih dahulu.');
      return;
    }
    setIsProtectingSheets(true);
    setSheetsError(null);
    try {
      const res = await setSpreadsheetViewOnlyAndProtected(
        spreadsheet.spreadsheetId,
        token
      );
      showToast(
        res.protectedTabsCount > 0
          ? `Spreadsheet dikunci View-Only & ${res.protectedTabsCount} sheet diproteksi dari edit langsung`
          : 'Spreadsheet dikunci View-Only (hanya dapat diedit oleh pemilik / via aplikasi)'
      );
    } catch (err) {
      setSheetsError(
        err instanceof Error
          ? err.message
          : 'Gagal mengunci proteksi Google Spreadsheet.'
      );
    } finally {
      setIsProtectingSheets(false);
    }
  };

  const handleSaveBridgeUrl = async (rawUrl: string) => {
    const trimmed = rawUrl.trim();
    setIsSyncingSheets(true);
    setSheetsError(null);
    try {
      const status = await fetchSheetsBridgeStatus(trimmed);
      if (!status.bridgeConfigured) {
        throw new Error(
          'URL Apps Script tidak valid. Harus berbentuk https://script.google.com/macros/s/.../exec'
        );
      }
      const res = await fetchBridgeYearRows(selectedYear, trimmed);
      try {
        localStorage.setItem(STORAGE_KEYS.BRIDGE_URL, trimmed);
      } catch {
        // ignore storage quota errors
      }
      setLocalBridgeUrl(trimmed);
      setSpreadsheet(res.summary);
      setSheetRows(res.rows);
      showToast('Jembatan Apps Script terhubung & siap digunakan');
    } catch (err) {
      setSheetsError(
        err instanceof Error
          ? err.message
          : 'Gagal menguji URL Web App Apps Script.'
      );
    } finally {
      setIsSyncingSheets(false);
    }
  };

  const handleClearLocalBridgeUrl = () => {
    try {
      localStorage.removeItem(STORAGE_KEYS.BRIDGE_URL);
    } catch {
      // ignore storage errors
    }
    setLocalBridgeUrl('');
    showToast('URL Bridge lokal dihapus');
  };

  const handleBatchSyncMigrasiSt2026 = async () => {
    if (isSyncingMigrasi) return;
    const token = getAccessToken();
    if (!token || !isOwner) {
      setNeedsAuth(true);
      setMigrasiSyncProgress({
        phase: 'error',
        currentBatch: 0,
        totalBatches: 0,
        processed: 0,
        totalPending: 0,
        inserted: 0,
        skipped: 0,
        totalSource: migrasiSt2026Items.length,
        message: 'Masuk sebagai Admin Google terlebih dahulu untuk menyinkronkan data awal ST 2026.',
      });
      return;
    }

    setIsSyncingMigrasi(true);
    setSheetsError(null);
    try {
      const summary = await ensureConnectedSpreadsheet(token, '2026');
      const result = await syncMigrasiDatasetToSheets({
        spreadsheetId: summary.spreadsheetId,
        year: '2026',
        items: migrasiSt2026Items,
        accessToken: token,
        batchSize: 25,
        onProgress: setMigrasiSyncProgress,
      });

      setSpreadsheet(result.summary);
      setSelectedYear('2026');
      await loadYearRows(result.summary.spreadsheetId, '2026', token);
      showToast(
        `${result.inserted} data awal ST 2026 disinkronkan ke Sheet 2026 (${result.skipped} dilewati)`
      );
    } catch (err) {
      if (err instanceof SheetsAuthError) {
        clearAccessToken();
        setNeedsAuth(true);
      }
      const msg =
        err instanceof Error
          ? err.message
          : 'Gagal menyinkronkan data awal ST 2026 ke Google Sheets.';
      setMigrasiSyncProgress({
        phase: 'error',
        currentBatch: 0,
        totalBatches: 0,
        processed: 0,
        totalPending: 0,
        inserted: 0,
        skipped: 0,
        totalSource: migrasiSt2026Items.length,
        message: msg,
      });
      setSheetsError(msg);
      showToast(msg);
    } finally {
      setIsSyncingMigrasi(false);
    }
  };

  const handleCreateYearSheetManual = async (year: string) => {
    const token = getAccessToken();
    if (isOwner && token && spreadsheet) {
      setIsSyncingSheets(true);
      setSheetsError(null);
      try {
        const { createdNew, summary } = await ensureYearSheet(
          spreadsheet.spreadsheetId,
          year,
          token
        );
        setSpreadsheet(summary);
        setSelectedYear(year);
        await loadYearRows(summary.spreadsheetId, year, token);
        showToast(
          createdNew
            ? `Sheet baru "${year}" berhasil dibuat`
            : `Sheet "${year}" sudah tersedia`
        );
      } catch (err) {
        if (err instanceof SheetsAuthError) {
          clearAccessToken();
          setNeedsAuth(true);
        }
        setSheetsError(
          err instanceof Error ? err.message : 'Gagal membuat sheet tahun baru.'
        );
      } finally {
        setIsSyncingSheets(false);
      }
      return;
    }

    if (bridgeConnected) {
      setIsSyncingSheets(true);
      setSheetsError(null);
      try {
        const { createdNew, summary } = await ensureBridgeYearSheet(
          year,
          customBridgeHeader
        );
        setSpreadsheet(summary);
        setSelectedYear(year);
        await loadBridgeYearData(year, customBridgeHeader);
        showToast(
          createdNew
            ? `Sheet baru "${year}" berhasil dibuat di Spreadsheet Pemilik`
            : `Sheet "${year}" sudah tersedia`
        );
      } catch (err) {
        setSheetsError(
          err instanceof Error ? err.message : 'Gagal membuat sheet tahun baru.'
        );
      } finally {
        setIsSyncingSheets(false);
      }
      return;
    }

    setNeedsAuth(true);
  };

  const handleDeleteTrackedRow = async (row: TrackedSuratRow) => {
    const tahunSurat = selectedYear || String(new Date().getFullYear());
    const idSurat = (row.idSurat || '').trim();
    if (!idSurat) {
      throw new Error('Baris ini tidak memiliki ID Surat yang valid untuk dihapus.');
    }

    const token = getAccessToken();
    if (bridgeConnected) {
      await deleteSuratViaBridge(tahunSurat, idSurat, customBridgeHeader);
    } else if (isOwner && token && spreadsheet) {
      await deleteSuratRowDirect(
        spreadsheet.spreadsheetId,
        tahunSurat,
        idSurat,
        row.rowNumber,
        token
      );
    } else {
      throw new Error(
        'Koneksi ke Google Apps Script atau Google Spreadsheet belum aktif. Silakan hubungkan terlebih dahulu.'
      );
    }

    setSheetRows((prev) =>
      prev.filter(
        (r) => !(r.idSurat === row.idSurat && r.rowNumber === row.rowNumber)
      )
    );
    showToast('Data berhasil dihapus');
  };

  const handleMarkNotDuplicate = async (
    row: TrackedSuratRow & { isLocalMigrasiOnly?: boolean }
  ) => {
    const tahunSurat = selectedYear || String(new Date().getFullYear());
    const idSurat = (row.idSurat || '').trim();
    if (!idSurat) {
      throw new Error('Baris ini tidak memiliki ID Surat yang valid untuk disetujui.');
    }

    if (!row.isLocalMigrasiOnly) {
      const token = getAccessToken();
      if (bridgeConnected) {
        await markNotDuplicateViaBridge(tahunSurat, idSurat, customBridgeHeader);
      } else if (isOwner && token && spreadsheet) {
        await markNotDuplicateDirect(
          spreadsheet.spreadsheetId,
          tahunSurat,
          idSurat,
          row.rowNumber,
          token
        );
      } else {
        throw new Error(
          'Koneksi ke Google Apps Script atau Google Spreadsheet belum aktif. Silakan hubungkan terlebih dahulu.'
        );
      }
    }

    const updatedKeys = saveLocalBukanDataGandaKey(tahunSurat, idSurat);
    setNotDuplicateKeys(updatedKeys);
    setSheetRows((prev) =>
      prev.map((r) =>
        r.idSurat === row.idSurat && r.rowNumber === row.rowNumber
          ? {
              ...r,
              bukanDataGanda: true,
              rawDraft: r.rawDraft
                ? { ...r.rawDraft, bukanDataGanda: true }
                : r.rawDraft,
            }
          : r
      )
    );
    showToast('Data berhasil disetujui sebagai bukan data ganda.');
  };

  const handleKriteriaChange = (nextKriteria: KriteriaKeberangkatan) => {
    setSurat((prev) => {
      let nextList = [...prev.pegawaiList];
      if (nextList.length > 0) {
        if (nextKriteria === 'sendiri') {
          nextList = [nextList[0]];
        } else if (nextKriteria === 'tiga_orang') {
          while (nextList.length < 2) {
            nextList.push(createEmptyPegawai(`-${nextList.length + 1}`));
          }
          if (nextList.length > 3) {
            nextList = nextList.slice(0, 3);
          }
        } else if (nextKriteria === 'terlampir') {
          while (nextList.length < 4) {
            nextList.push(createEmptyPegawai(`-${nextList.length + 1}`));
          }
        }
      }
      return {
        ...prev,
        kriteria: nextKriteria,
        pegawaiList: nextList,
      };
    });
  };

  const handleLoadSample = (kriteria: KriteriaKeberangkatan) => {
    const sample = SAMPLE_TEMPLATES[kriteria];
    setSurat({
      ...sample,
      id: `draft-${Date.now()}`,
      pegawaiList: sample.pegawaiList.map((p) => ({ ...p })),
    });
    showToast(
      kriteria === 'sendiri'
        ? 'Contoh Surat Tugas Berangkat Sendiri dimuat'
        : kriteria === 'tiga_orang'
        ? 'Contoh Surat Tugas 2-3 Orang dimuat'
        : 'Contoh Surat Tugas > 3 Orang (Terlampir) dimuat'
    );
  };

  const resetFormAfterDownload = useCallback(() => {
    clearActiveDraftStorage();

    const current = latestSuratRef.current;
    const baseBlank = createEmptyDraft('sendiri', { emptyPegawai: true });
    const freshDraft: SuratTugasData = {
      ...baseBlank,
      jabatanPenandatangan:
        current.jabatanPenandatangan || baseBlank.jabatanPenandatangan,
      namaPenandatangan:
        current.namaPenandatangan || baseBlank.namaPenandatangan,
      kopVarian: current.kopVarian || baseBlank.kopVarian,
      kopCustomKontak: current.kopCustomKontak ?? baseBlank.kopCustomKontak,
      kopCustomEmail: current.kopCustomEmail ?? baseBlank.kopCustomEmail,
      kopCustomText: current.kopCustomText ?? baseBlank.kopCustomText,
      modeSrikandi: current.modeSrikandi,
    };

    setSurat(freshDraft);
    setPdfUploaderKey((prev) => prev + 1);
    if (isMobileLayout) {
      setMobilePane('form');
    }
  }, [isMobileLayout]);

  const handleResetBlank = () => {
    resetFormAfterDownload();
    showToast('Formulir dikosongkan untuk membuat Surat Tugas baru');
  };

  const updatePegawaiField = (
    index: number,
    field: keyof Omit<Pegawai, 'id' | 'manualOverride' | 'manualOverrideKategori'>,
    value: string
  ) => {
    setSurat((prev) => {
      const next = [...prev.pegawaiList];
      next[index] = { ...next[index], [field]: value };
      return { ...prev, pegawaiList: next };
    });
  };

  const applyPersonelCategoryChange = useCallback(
    (
      peg: Pegawai,
      nextKategori: PersonelKategori,
      options?: { cardIndex?: number; toastText?: string }
    ) => {
      const updatedOverrides = savePersonelCategoryOverride(peg, nextKategori);
      setPersonelOverrides({ ...updatedOverrides });
      setManualPersonelHistory(loadManualPersonelHistory());
      setSheetsPersonelCache(loadSheetsPersonelCache());
      setHiddenPersonelKeys(loadHiddenPersonelKeys());

      const targetNip = normalizeCleanNip(peg.nip);
      const targetName = normalizeFullPersonelName(peg.nama);
      const isOptional = nextKategori !== 'ASN_KEMENAG';

      setSurat((prev) => ({
        ...prev,
        pegawaiList: prev.pegawaiList.map((item, idx) => {
          const sameIndex =
            options?.cardIndex !== undefined && idx === options.cardIndex;
          const sameNip =
            targetNip && normalizeCleanNip(item.nip) === targetNip;
          const sameName =
            targetName && normalizeFullPersonelName(item.nama) === targetName;
          if (!sameIndex && !sameNip && !sameName) return item;
          return {
            ...item,
            kategori: nextKategori,
            manualOverride: true,
            manualOverrideKategori: true,
            nip: isOptional
              ? item.nip.trim() || '-'
              : item.nip.trim() === '-'
                ? ''
                : item.nip,
            pangkatGolongan: isOptional
              ? item.pangkatGolongan.trim() || '-'
              : item.pangkatGolongan.trim() === '-'
                ? ''
                : item.pangkatGolongan,
          };
        }),
      }));

      showToast(
        options?.toastText ||
          `Status ${peg.nama} diubah ke ${PERSONEL_KATEGORI_META[nextKategori].label}`
      );
    },
    [showToast]
  );

  const handleChangeCardKategori = (
    index: number,
    nextKat: PersonelKategori
  ) => {
    const current = surat.pegawaiList[index];
    if (!current) return;

    if (
      nextKat === 'ASN_KEMENAG' &&
      current.nama.trim().length > 0 &&
      current.kategori !== 'ASN_KEMENAG'
    ) {
      setPendingAsnConfirm({ pegawai: current, cardIndex: index });
      return;
    }

    setSurat((prev) => {
      const next = [...prev.pegawaiList];
      const target = next[index];
      if (!target) return prev;
      const isOptional = nextKat !== 'ASN_KEMENAG';
      next[index] = {
        ...target,
        kategori: nextKat,
        manualOverride: true,
        manualOverrideKategori: true,
        nip: isOptional
          ? target.nip.trim() || '-'
          : target.nip.trim() === '-'
            ? ''
            : target.nip,
        pangkatGolongan: isOptional
          ? target.pangkatGolongan.trim() || '-'
          : target.pangkatGolongan.trim() === '-'
            ? ''
            : target.pangkatGolongan,
      };
      return { ...prev, pegawaiList: next };
    });
  };

  const handleAddPegawaiSlot = () => {
    setSurat((prev) => ({
      ...prev,
      pegawaiList: [...prev.pegawaiList, createEmptyPegawai()],
    }));
  };

  const handleAddManualPegawaiSlot = useCallback(
    (prefill?: { nama?: string; kategori?: PersonelKategori }) => {
      const kat = prefill?.kategori || 'NON_ASN_KEMENAG';
      const isOptional = kat !== 'ASN_KEMENAG';
      const newPeg: Pegawai = {
        id: `peg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        nama: prefill?.nama || '',
        nip: isOptional ? '-' : '',
        pangkatGolongan: isOptional ? '-' : '',
        jabatan: '',
        kategori: kat,
        sumber: 'manual',
        manualOverride: true,
        manualOverrideKategori: true,
      };
      setSurat((prev) => {
        const next = [...prev.pegawaiList, newPeg];
        let nextKriteria = prev.kriteria;
        if (next.length === 1) nextKriteria = 'sendiri';
        else if (next.length <= 3) nextKriteria = 'tiga_orang';
        else nextKriteria = 'terlampir';
        return {
          ...prev,
          kriteria: nextKriteria,
          pegawaiList: next,
        };
      });
    },
    []
  );

  const handleRemovePegawaiSlot = (index: number) => {
    setSurat((prev) => {
      const next = prev.pegawaiList.filter((_, i) => i !== index);
      return { ...prev, pegawaiList: next };
    });
  };

  const handleChangePersonelCategory = useCallback(
    (peg: Pegawai, nextKategori: PersonelKategori) => {
      if (nextKategori === 'ASN_KEMENAG') {
        setPendingAsnConfirm({ pegawai: peg });
        return;
      }
      applyPersonelCategoryChange(peg, nextKategori);
    },
    [applyPersonelCategoryChange]
  );

  const handleDeleteLocalPersonelHistory = useCallback(
    (peg: Pegawai) => {
      const res = deletePersonelFromLocalHistory(peg);
      setManualPersonelHistory(res.manualHistory);
      setSheetsPersonelCache(res.sheetsCache);
      setHiddenPersonelKeys(res.hiddenKeys);
      showToast(`${peg.nama} dihapus dari riwayat personel lokal`);
    },
    [showToast]
  );

  const handleSavePegawaiToDirectory = (peg: Pegawai) => {
    if (!peg.nama.trim()) {
      showToast('Isi Nama Lengkap terlebih dahulu untuk menyimpan ke memori personel');
      return;
    }
    const resolved = classifyAndEnrichPersonel(
      peg,
      dukIndex,
      peg.manualOverrideKategori ? peg.kategori : undefined
    );
    const kat: PersonelKategori = peg.kategori || resolved.kategori || 'NON_KEMENAG';
    if (kat === 'ASN_KEMENAG' && !peg.nip.trim()) {
      showToast('Isi NIP untuk ASN Kemenag atau ubah status menjadi Non-ASN / Non-Kemenag');
      return;
    }

    const updatedManual = saveManualPersonelToHistory({
      ...peg,
      kategori: kat,
      nip: peg.nip.trim() || '-',
      pangkatGolongan: peg.pangkatGolongan.trim() || '-',
      sumber: 'manual',
    });
    setManualPersonelHistory(updatedManual);
    setPersonelOverrides(loadPersonelCategoryOverrides());
    setHiddenPersonelKeys(loadHiddenPersonelKeys());

    if (kat === 'ASN_KEMENAG' && normalizeCleanNip(peg.nip).length >= 8) {
      const exists = directory.some((d) => d.nip.trim() === peg.nip.trim());
      if (exists) {
        setDirectory((prev) =>
          prev.map((d) =>
            d.nip.trim() === peg.nip.trim()
              ? {
                  ...d,
                  nama: peg.nama,
                  pangkatGolongan: peg.pangkatGolongan,
                  jabatan: peg.jabatan,
                  kategori: 'ASN_KEMENAG',
                }
              : d
          )
        );
      } else {
        setDirectory((prev) => [
          { ...peg, id: `dir-${Date.now()}`, kategori: 'ASN_KEMENAG' },
          ...prev,
        ]);
      }
    }

    showToast(
      `${peg.nama} disimpan ke memori personel (${PERSONEL_KATEGORI_META[kat].label})`
    );
  };

  const handleSelectSingleFromDir = (peg: Pegawai) => {
    if (dirTargetIndex === null) return;
    setSurat((prev) => {
      const next = [...prev.pegawaiList];
      next[dirTargetIndex] = {
        ...peg,
        id: next[dirTargetIndex]?.id || `peg-${Date.now()}`,
      };
      return { ...prev, pegawaiList: next };
    });
    setDirTargetIndex(null);
  };

  const handlePickPersonelFromQuickSearch = (peg: Pegawai) => {
    setSurat((prev) => {
      const cleanSelNip = normalizeCleanNip(peg.nip);
      const cleanSelName = normalizeFullPersonelName(peg.nama);
      const alreadyExists = prev.pegawaiList.some((m) => {
        const mNip = normalizeCleanNip(m.nip);
        const mName = normalizeFullPersonelName(m.nama);
        return (
          (cleanSelNip && mNip === cleanSelNip) ||
          (cleanSelName && mName === cleanSelName)
        );
      });
      if (alreadyExists) {
        return prev;
      }

      const emptyIdx = prev.pegawaiList.findIndex(
        (p) =>
          !p.nama.trim() &&
          (!p.nip.trim() || p.nip.trim() === '-') &&
          !p.jabatan.trim()
      );
      if (emptyIdx !== -1) {
        const next = [...prev.pegawaiList];
        next[emptyIdx] = {
          ...peg,
          id: next[emptyIdx].id || `peg-${Date.now()}`,
        };
        return { ...prev, pegawaiList: next };
      }

      const next = [
        ...prev.pegawaiList,
        { ...peg, id: `peg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}` },
      ];
      let nextKriteria = prev.kriteria;
      if (next.length === 1) nextKriteria = 'sendiri';
      else if (next.length <= 3) nextKriteria = 'tiga_orang';
      else nextKriteria = 'terlampir';

      return {
        ...prev,
        kriteria: nextKriteria,
        pegawaiList: next,
      };
    });
    setQuickPersonelQuery('');
    setQuickSearchFocused(false);
  };

  const handleSelectMultipleFromDir = (selectedList: Pegawai[]) => {
    setSurat((prev) => {
      const baseList = dirForceMulti
        ? []
        : prev.pegawaiList.filter(
            (p) =>
              p.nama.trim() ||
              (p.nip.trim() && p.nip.trim() !== '-') ||
              p.jabatan.trim()
          );
      const merged = [...baseList];
      selectedList.forEach((sel) => {
        const selNip = normalizeCleanNip(sel.nip);
        const selName = normalizeFullPersonelName(sel.nama);
        const dup = merged.some((m) => {
          const mNip = normalizeCleanNip(m.nip);
          const mName = normalizeFullPersonelName(m.nama);
          return (
            (selNip && mNip === selNip) || (selName && mName === selName)
          );
        });
        if (!dup) {
          merged.push({ ...sel, id: `peg-${Date.now()}-${Math.random()}` });
        }
      });

      let nextKriteria = prev.kriteria;
      if (merged.length === 1) {
        nextKriteria = 'sendiri';
      } else if (merged.length <= 3) {
        nextKriteria = 'tiga_orang';
      } else {
        nextKriteria = 'terlampir';
      }

      return {
        ...prev,
        kriteria: nextKriteria,
        pegawaiList: merged,
      };
    });
    setDirForceMulti(false);
    showToast(`${selectedList.length} personel ditambahkan ke Surat Tugas`);
  };

  // Check schedule conflicts across sheet rows, local archive, and 2026 migration (Anti SPJ Ganda)
  const checkConflictsAndProceed = useCallback(
    (
      targetSurat: SuratTugasData,
      onProceed: () => void,
      options?: CheckScheduleConflictsOptions
    ) => {
      const targetYear = getTargetYearForSurat(targetSurat);
      const extraMigrasi = targetYear === '2026' ? migrasiSt2026Items : [];
      const conflicts = findScheduleConflictsAcrossSources(
        targetSurat,
        sheetRows,
        arsipList,
        extraMigrasi,
        options
      );
      if (conflicts.length > 0) {
        setScheduleConflicts(conflicts);
        setPendingProceedAction(() => onProceed);
        return;
      }
      onProceed();
    },
    [sheetRows, arsipList, migrasiSt2026Items]
  );

  const handleSaveToDraft = () => {
    checkConflictsAndProceed(surat, () => {
      upsertLocalDraftEntry(surat, 'Draft');
      setManualPersonelHistory(
        saveMultipleManualPersonelToHistory(surat.pegawaiList, directory)
      );
      showToast('Surat berhasil disimpan ke Draft');
    });
  };

  const handleSpdExported = useCallback(
    (parentSurat: SuratTugasData, spd: SpdFormData, format: 'docx' | 'pdf') => {
      const entry: SavedSpdHistoryRecord = {
        parentIdSurat: parentSurat.id,
        nomorSuratInduk: parentSurat.nomorSurat || '',
        namaKegiatan: parentSurat.namaKegiatan || spd.maksudPerjalanan || '',
        tanggalMulai: parentSurat.tanggalMulai || spd.tanggalBerangkat || '',
        tanggalSelesai: parentSurat.tanggalSelesai || spd.tanggalKembali || '',
        savedAt: new Date().toISOString(),
        lastFormat: format,
        spd: {
          ...spd,
          pegawaiList: (spd.pegawaiList || []).map((p) => ({ ...p })),
        },
      };
      setSpdHistory((prev) => {
        const filtered = prev.filter((r) => r.parentIdSurat !== entry.parentIdSurat);
        const next = [entry, ...filtered].slice(0, 150);
        saveSpdHistoryRecords(next);
        return next;
      });
    },
    []
  );

  const handleOpenSpd = useCallback(
    (targetSurat: SuratTugasData) => {
      if (targetSurat.pegawaiList.length === 0) {
        showToast(
          'Tambahkan minimal 1 orang pegawai ke dalam Surat Tugas terlebih dahulu untuk membuat SPD'
        );
        return;
      }

      // Jika SPD untuk surat induk ini sudah pernah dibuat, langsung tampilkan dialog pilihan
      // tanpa memunculkan peringatan bentrok jadwal
      const existingSpd = findSavedSpdForSurat(targetSurat, spdHistory);
      if (existingSpd) {
        setSpdExistsModal({ surat: targetSurat, record: existingSpd });
        return;
      }

      // Langsung buka generator SPD tanpa memblokir dengan modal ConflictWarningModal.
      // Cek bentrok keras tetap aktif khusus saat membuat/menyimpan/mengunduh ST baru dari Editor.
      setSpdEditInitialData(null);
      setSpdModalSurat(targetSurat);
    },
    [showToast, spdHistory]
  );

  // Info ringan non-blocking untuk banner di dalam SpdGeneratorModal (selalu kecualikan idSurat aktif)
  const spdModalOverlapInfos = useMemo<ScheduleConflict[]>(() => {
    if (!spdModalSurat) return [];
    const targetYear = getTargetYearForSurat(spdModalSurat);
    const extraMigrasi = targetYear === '2026' ? migrasiSt2026Items : [];
    return findScheduleConflictsAcrossSources(
      spdModalSurat,
      sheetRows,
      arsipList,
      extraMigrasi,
      {
        isSpdFlow: true,
        excludeIds: [spdModalSurat.id],
        skipSameActivityAndDates: true,
      }
    );
  }, [spdModalSurat, sheetRows, arsipList, migrasiSt2026Items]);

  const handleRedownloadSpdDocx = useCallback(
    async (record: SavedSpdHistoryRecord) => {
      if (spdRedownloadBusy) return;
      setSpdRedownloadBusy('docx');
      try {
        await exportSpdDocx(record.spd);
        setSpdExistsModal(null);
        showToast(
          'SPD (.docx) berhasil diunduh ulang tanpa menambahkan baris baru ke Google Sheets.'
        );
      } catch (err) {
        showToast(
          err instanceof Error
            ? err.message
            : 'Gagal mengunduh ulang SPD (.docx)'
        );
      } finally {
        setSpdRedownloadBusy(null);
      }
    },
    [spdRedownloadBusy, showToast]
  );

  const handleRedownloadSpdPdf = useCallback(
    async (record: SavedSpdHistoryRecord) => {
      if (spdRedownloadBusy) return;
      setSpdRedownloadBusy('pdf');
      setDirectSpdPdfTarget({
        ...record.spd,
        pegawaiList: (record.spd.pegawaiList || []).map((p) => ({ ...p })),
      });
      try {
        for (let attempt = 0; attempt < 30; attempt++) {
          await new Promise<void>((resolve) => {
            window.requestAnimationFrame(() => resolve());
          });
          const hostEl = document.getElementById('spd-redownload-pdf-host');
          if (hostEl && hostEl.querySelectorAll('.spd-page-a4').length > 0) {
            break;
          }
        }
        await new Promise<void>((resolve) => window.setTimeout(resolve, 60));
        const hostEl = document.getElementById('spd-redownload-pdf-host');
        if (!hostEl) {
          throw new Error('Wadah pratinjau PDF SPD belum siap.');
        }
        await exportSpdPdf(hostEl, buildSpdPdfFileName(record.spd));
        setSpdExistsModal(null);
        showToast(
          'SPD (.pdf) berhasil diunduh ulang tanpa menambahkan baris baru ke Google Sheets.'
        );
      } catch (err) {
        showToast(
          err instanceof Error
            ? err.message
            : 'Gagal mengunduh ulang SPD (.pdf)'
        );
      } finally {
        setDirectSpdPdfTarget(null);
        setSpdRedownloadBusy(null);
      }
    },
    [spdRedownloadBusy, showToast]
  );

  const handleAutoSyncSpd = useCallback(
    async (spd: SpdFormData) => {
      const targetYear = spd.tanggalSpd
        ? spd.tanggalSpd.slice(0, 4)
        : String(new Date().getFullYear());
      await upsertSpdViaBridge(targetYear, spd, customBridgeHeader);
    },
    [customBridgeHeader]
  );

  const runFileExport = useCallback(
    async (format: ExportFormat, targetSurat: SuratTugasData) => {
      if (format === 'docx') {
        await exportSuratTugasDocx(targetSurat);
      } else {
        await exportSuratTugasPdf(targetSurat);
      }
    },
    []
  );

  // Direct re-download from Tracking Sheets: strictly NO Google Sheets save/upsert and NO localStorage archive write
  const handleDirectDownloadTrackedRow = useCallback(
    async (draft: SuratTugasData, format: 'docx' | 'pdf') => {
      const targetDraft: SuratTugasData = {
        ...draft,
        pegawaiList: (draft.pegawaiList || []).map((p) => ({ ...p })),
      };

      if (format === 'docx') {
        await exportSuratTugasDocx(targetDraft);
      } else {
        setDirectPdfTarget(targetDraft);
        try {
          for (let attempt = 0; attempt < 30; attempt++) {
            await new Promise<void>((resolve) => {
              window.requestAnimationFrame(() => resolve());
            });
            const hostEl = document.getElementById('tracking-surat-preview-paper');
            if (hostEl && hostEl.querySelectorAll('.surat-a4').length > 0) {
              break;
            }
          }
          await new Promise<void>((resolve) => window.setTimeout(resolve, 40));
          await exportSuratTugasPdf(targetDraft, 'tracking-surat-preview-paper');
        } finally {
          setDirectPdfTarget(null);
        }
      }

      showToast(
        'File surat berhasil diunduh ulang dari Tracking Sheets (tanpa mencatat ulang).'
      );
    },
    [showToast]
  );

  // Trigger 1: Halt immediate export and ask operator to confirm auto-record to Google Spreadsheet
  const handleExportSurat = (format: ExportFormat) => {
    if (
      exportingFormat !== null ||
      downloadConfirmModal?.isBusy ||
      duplicateBusyAction !== null
    ) {
      return;
    }
    if (!isSuratReadyForTracking(surat)) {
      showToast(
        'Lengkapi isi Surat Tugas (kegiatan/dasar & pegawai) terlebih dahulu sebelum mengunduh'
      );
      return;
    }

    checkConflictsAndProceed(surat, () => {
      setDownloadConfirmModal({
        format,
        errorMessage: null,
        isBusy: false,
      });
    });
  };

  const handleConfirmSaveAndDownload = async () => {
    if (!downloadConfirmModal || downloadConfirmModal.isBusy) return;
    const { format } = downloadConfirmModal;

    setDownloadConfirmModal({ format, errorMessage: null, isBusy: true });

    const finalSurat: SuratTugasData = {
      ...surat,
      statusSurat: 'Tercatat / Final',
      pegawaiList: surat.pegawaiList.map((p) => ({ ...p })),
    };
    const targetYear = getTargetYearForSurat(finalSurat);
    const token = getAccessToken();
    const canUseOwnerDirect = Boolean(token) && isOwnerAccount(googleUser?.email);

    try {
      if (!canUseOwnerDirect && !bridgeConnected) {
        throw new Error(
          'Jembatan Google Sheets belum terhubung. Masuk sebagai Admin atau aktifkan Apps Script Bridge di menu Tracking Sheets.'
        );
      }

      let spreadsheetId = '';
      let viaBridge = false;
      let liveRows: TrackedSuratRow[] = [];

      if (canUseOwnerDirect && token) {
        try {
          const summary = await ensureConnectedSpreadsheet(token, targetYear);
          const { summary: ensuredSummary } = await ensureYearSheet(
            summary.spreadsheetId,
            targetYear,
            token
          );
          setSpreadsheet(ensuredSummary);
          spreadsheetId = ensuredSummary.spreadsheetId;
          liveRows = await fetchRowsForSheet(spreadsheetId, targetYear, token);
        } catch (ownerErr) {
          if (ownerErr instanceof SheetsAuthError) {
            clearAccessToken();
            setNeedsAuth(true);
            if (!bridgeConnected) throw ownerErr;
          } else if (!bridgeConnected) {
            throw ownerErr;
          }
          viaBridge = true;
        }
      } else {
        viaBridge = true;
      }

      if (viaBridge) {
        const bridgeRowsRes = await fetchBridgeYearRows(
          targetYear,
          customBridgeHeader
        );
        setSpreadsheet(bridgeRowsRes.summary);
        spreadsheetId = bridgeRowsRes.summary.spreadsheetId || '';
        liveRows = bridgeRowsRes.rows;
      }

      const rowsForDuplicateCheck =
        liveRows.length > 0
          ? liveRows
          : targetYear === selectedYear
          ? sheetRows
          : [];

      const duplicateMatch = findDuplicateSuratAcrossSources(
        finalSurat,
        rowsForDuplicateCheck,
        arsipList,
        targetYear === '2026' ? migrasiSt2026Items : []
      );

      if (duplicateMatch) {
        setDownloadConfirmModal(null);
        setDuplicateError(null);
        setDuplicateBusyAction(null);
        setDuplicateWarning({
          format,
          draft: finalSurat,
          targetYear,
          match: duplicateMatch,
          spreadsheetId,
          viaBridge,
        });
        return;
      }

      if (!viaBridge && token) {
        const { existingRowNumber, nextRowNumberDisplay } =
          await checkExistingRecordRow(
            spreadsheetId,
            targetYear,
            finalSurat.id,
            token
          );
        if (existingRowNumber !== null) {
          await updateExistingSuratRow(
            spreadsheetId,
            targetYear,
            existingRowNumber,
            finalSurat,
            token
          );
        } else {
          await appendSuratToYearSheet(
            spreadsheetId,
            targetYear,
            nextRowNumberDisplay,
            finalSurat,
            token
          );
        }
        if (targetYear === selectedYear) {
          void fetchRowsForSheet(spreadsheetId, targetYear, token)
            .then(setSheetRows)
            .catch(() => {});
        }
      } else {
        const bridgeRes = await upsertSuratViaBridge(
          targetYear,
          finalSurat,
          true,
          customBridgeHeader
        );
        if (!bridgeRes.ok && bridgeRes.error) {
          throw new Error(bridgeRes.error);
        }
        if (targetYear === selectedYear) {
          void fetchBridgeYearRows(targetYear, customBridgeHeader)
            .then((res) => {
              setSpreadsheet(res.summary);
              setSheetRows(res.rows);
            })
            .catch(() => {});
        }
      }

      upsertLocalDraftEntry(finalSurat, 'Tercatat');
      setManualPersonelHistory(
        saveMultipleManualPersonelToHistory(finalSurat.pegawaiList, directory)
      );

      // Export file BEFORE clearing/resetting form state so #surat-preview-paper stays intact for PDF capture
      setExportingFormat(format);
      await runFileExport(format, finalSurat);

      setDownloadConfirmModal(null);
      resetFormAfterDownload();
      showToast(
        'File berhasil diunduh, dicatat ke Spreadsheet, dan formulir telah dikosongkan.'
      );
    } catch (err) {
      if (err instanceof SheetsAuthError) {
        clearAccessToken();
        setNeedsAuth(true);
      }
      const msg =
        err instanceof Error
          ? err.message
          : 'Gagal menyimpan atau mengunduh Surat Tugas.';
      setDownloadConfirmModal({
        format,
        isBusy: false,
        errorMessage: msg,
      });
    } finally {
      setExportingFormat(null);
    }
  };

  const handleForceDownloadOnly = async () => {
    if (!downloadConfirmModal || downloadConfirmModal.isBusy) return;
    const { format } = downloadConfirmModal;

    setDownloadConfirmModal({ format, errorMessage: null, isBusy: true });
    setExportingFormat(format);
    try {
      const exportDraft: SuratTugasData = {
        ...surat,
        pegawaiList: surat.pegawaiList.map((p) => ({ ...p })),
      };
      await runFileExport(format, exportDraft);
      setManualPersonelHistory(
        saveMultipleManualPersonelToHistory(exportDraft.pegawaiList, directory)
      );
      setDownloadConfirmModal(null);
      resetFormAfterDownload();
      showToast(
        'File berhasil diunduh (tanpa mencatat ke Spreadsheet) dan formulir telah dikosongkan untuk surat berikutnya.'
      );
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : format === 'docx'
            ? 'Gagal mengekspor file Word (.docx)'
            : 'Gagal mengekspor file PDF (.pdf)';
      setDownloadConfirmModal({
        format,
        isBusy: false,
        errorMessage: msg,
      });
    } finally {
      setExportingFormat(null);
    }
  };

  const handleDuplicateDownloadOnly = async () => {
    if (!duplicateWarning || duplicateBusyAction !== null) return;
    const { format, draft } = duplicateWarning;
    setDuplicateBusyAction('download_only');
    setDuplicateError(null);
    setExportingFormat(format);
    try {
      await runFileExport(format, draft);
      setDuplicateWarning(null);
      resetFormAfterDownload();
      showToast(
        'File berhasil diunduh (tanpa mencatat ulang ke Spreadsheet) dan formulir telah dikosongkan untuk surat berikutnya.'
      );
    } catch (err) {
      setDuplicateError(
        err instanceof Error ? err.message : 'Gagal mengekspor file surat.'
      );
    } finally {
      setDuplicateBusyAction(null);
      setExportingFormat(null);
    }
  };

  const handleDuplicateOverwriteOld = async () => {
    if (!duplicateWarning || duplicateBusyAction !== null) return;
    const { format, draft, targetYear, match, spreadsheetId, viaBridge } =
      duplicateWarning;

    setDuplicateBusyAction('overwrite');
    setDuplicateError(null);
    setExportingFormat(format);
    try {
      const overwriteDraft: SuratTugasData = {
        ...draft,
        id: match.row.idSurat || draft.id,
        statusSurat: 'Tercatat / Final',
      };
      const token = getAccessToken();

      if (!viaBridge && token && spreadsheetId) {
        if (match.source === 'sheets' && match.row.rowNumber >= 2) {
          await updateExistingSuratRow(
            spreadsheetId,
            targetYear,
            match.row.rowNumber,
            overwriteDraft,
            token
          );
        } else {
          const { existingRowNumber, nextRowNumberDisplay } =
            await checkExistingRecordRow(
              spreadsheetId,
              targetYear,
              overwriteDraft.id,
              token
            );
          if (existingRowNumber !== null) {
            await updateExistingSuratRow(
              spreadsheetId,
              targetYear,
              existingRowNumber,
              overwriteDraft,
              token
            );
          } else {
            await appendSuratToYearSheet(
              spreadsheetId,
              targetYear,
              nextRowNumberDisplay,
              overwriteDraft,
              token
            );
          }
        }
        if (targetYear === selectedYear) {
          void fetchRowsForSheet(spreadsheetId, targetYear, token)
            .then(setSheetRows)
            .catch(() => {});
        }
      } else {
        const bridgeRes = await upsertSuratViaBridge(
          targetYear,
          overwriteDraft,
          true,
          customBridgeHeader
        );
        if (!bridgeRes.ok && bridgeRes.error) {
          throw new Error(bridgeRes.error);
        }
        if (targetYear === selectedYear) {
          void fetchBridgeYearRows(targetYear, customBridgeHeader)
            .then((res) => {
              setSpreadsheet(res.summary);
              setSheetRows(res.rows);
            })
            .catch(() => {});
        }
      }

      upsertLocalDraftEntry(overwriteDraft, 'Tercatat');
      setManualPersonelHistory(
        saveMultipleManualPersonelToHistory(overwriteDraft.pegawaiList, directory)
      );
      await runFileExport(format, overwriteDraft);
      setDuplicateWarning(null);
      resetFormAfterDownload();
      showToast(
        'File berhasil diunduh, data lama di Spreadsheet diperbarui, dan formulir telah dikosongkan untuk surat berikutnya.'
      );
    } catch (err) {
      setDuplicateError(
        err instanceof Error
          ? err.message
          : 'Gagal memperbarui data lama di Spreadsheet.'
      );
    } finally {
      setDuplicateBusyAction(null);
      setExportingFormat(null);
    }
  };

  const handleDuplicateSaveAsNew = async () => {
    if (!duplicateWarning || duplicateBusyAction !== null) return;
    const { format, draft, targetYear, spreadsheetId, viaBridge } =
      duplicateWarning;

    setDuplicateBusyAction('save_new');
    setDuplicateError(null);
    setExportingFormat(format);
    try {
      const newDraft: SuratTugasData = {
        ...draft,
        id: `st-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        statusSurat: 'Tercatat / Final',
      };
      const token = getAccessToken();

      if (!viaBridge && token && spreadsheetId) {
        const { nextRowNumberDisplay } = await checkExistingRecordRow(
          spreadsheetId,
          targetYear,
          newDraft.id,
          token
        );
        await appendSuratToYearSheet(
          spreadsheetId,
          targetYear,
          nextRowNumberDisplay,
          newDraft,
          token
        );
        if (targetYear === selectedYear) {
          void fetchRowsForSheet(spreadsheetId, targetYear, token)
            .then(setSheetRows)
            .catch(() => {});
        }
      } else {
        const bridgeRes = await upsertSuratViaBridge(
          targetYear,
          newDraft,
          true,
          customBridgeHeader
        );
        if (!bridgeRes.ok && bridgeRes.error) {
          throw new Error(bridgeRes.error);
        }
        if (targetYear === selectedYear) {
          void fetchBridgeYearRows(targetYear, customBridgeHeader)
            .then((res) => {
              setSpreadsheet(res.summary);
              setSheetRows(res.rows);
            })
            .catch(() => {});
        }
      }

      upsertLocalDraftEntry(newDraft, 'Tercatat');
      setManualPersonelHistory(
        saveMultipleManualPersonelToHistory(newDraft.pegawaiList, directory)
      );
      await runFileExport(format, newDraft);
      setDuplicateWarning(null);
      resetFormAfterDownload();
      showToast(
        'File berhasil diunduh, dicatat sebagai baris baru di Spreadsheet, dan formulir telah dikosongkan untuk surat berikutnya.'
      );
    } catch (err) {
      setDuplicateError(
        err instanceof Error
          ? err.message
          : 'Gagal menyimpan baris baru ke Spreadsheet.'
      );
    } finally {
      setDuplicateBusyAction(null);
      setExportingFormat(null);
    }
  };

  const handleUsePegawaiFromManager = (peg: Pegawai) => {
    setSurat((prev) => {
      const emptyIdx = prev.pegawaiList.findIndex(
        (p) => !p.nama.trim() && !p.nip.trim()
      );
      if (emptyIdx !== -1) {
        const next = [...prev.pegawaiList];
        next[emptyIdx] = { ...peg, id: next[emptyIdx].id };
        return { ...prev, pegawaiList: next };
      }
      if (prev.kriteria === 'sendiri') {
        return { ...prev, pegawaiList: [{ ...peg, id: prev.pegawaiList[0]?.id || peg.id }] };
      }
      const appended = [...prev.pegawaiList, { ...peg, id: `peg-${Date.now()}` }];
      return {
        ...prev,
        kriteria: appended.length > 3 ? 'terlampir' : prev.kriteria,
        pegawaiList: appended,
      };
    });
    setActiveTab('editor');
    showToast(`${peg.nama} dimasukkan ke Surat Tugas`);
  };

  const handleApplyParsedPdf = (
    parsed: ParsedDasarPdfResult,
    fileName: string
  ) => {
    const detected = Array.isArray(parsed.pegawaiTerdeteksi)
      ? parsed.pegawaiTerdeteksi
      : [];

    let resolvedKriteria: KriteriaKeberangkatan = surat.kriteria;
    if (detected.length === 1) {
      resolvedKriteria = 'sendiri';
    } else if (detected.length >= 2 && detected.length <= 3) {
      resolvedKriteria = 'tiga_orang';
    } else if (detected.length >= 4) {
      resolvedKriteria = 'terlampir';
    } else if (
      parsed.kriteriaDisarankan === 'sendiri' ||
      parsed.kriteriaDisarankan === 'tiga_orang' ||
      parsed.kriteriaDisarankan === 'terlampir'
    ) {
      resolvedKriteria = parsed.kriteriaDisarankan;
    }

    setSurat((prev) => {
      let nextPegawaiList: Pegawai[];
      if (detected.length > 0) {
        nextPegawaiList = detected.map((d, i) => ({
          id: `pdf-peg-${Date.now()}-${i}`,
          nama: d.nama,
          nip: d.nip,
          pangkatGolongan: d.pangkatGolongan,
          jabatan: d.jabatan,
        }));
      } else {
        const minCount =
          resolvedKriteria === 'sendiri'
            ? 1
            : resolvedKriteria === 'tiga_orang'
              ? 2
              : 4;
        nextPegawaiList = Array.from({ length: minCount }, (_, i) => ({
          id: `pdf-empty-${Date.now()}-${i}`,
          nama: '',
          nip: '',
          pangkatGolongan: '',
          jabatan: '',
        }));
      }

      const startDate = parsed.tanggalMulai || prev.tanggalMulai;
      const endDate =
        parsed.tanggalSelesai && parsed.tanggalSelesai >= startDate
          ? parsed.tanggalSelesai
          : startDate;

      return {
        ...prev,
        kriteria: resolvedKriteria,
        dasarAsal: parsed.dasarAsal || prev.dasarAsal,
        dasarNomor: parsed.dasarNomor || prev.dasarNomor,
        dasarTanggal: parsed.dasarTanggal || prev.dasarTanggal,
        namaKegiatan: parsed.namaKegiatan || prev.namaKegiatan,
        gunakanMenimbangCustom: false,
        lokasiTujuan: parsed.lokasiTujuan || prev.lokasiTujuan,
        tanggalMulai: startDate,
        tanggalSelesai: endDate,
        pegawaiList: nextPegawaiList,
      };
    });

    const kriteriaLabel =
      resolvedKriteria === 'sendiri'
        ? 'Sendiri (1)'
        : resolvedKriteria === 'tiga_orang'
          ? '2-3 Orang'
          : '> 3 Terlampir';
    const count = detected.length;
    showToast(
      count > 0
        ? `${fileName}: ${count} pegawai terdeteksi · Kriteria ${kriteriaLabel}`
        : `${fileName} terbaca (${kriteriaLabel}), silakan pilih tim dari direktori`
    );
  };

  const canAddMorePegawai =
    (surat.kriteria === 'sendiri' && surat.pegawaiList.length < 1) ||
    (surat.kriteria === 'tiga_orang' && surat.pegawaiList.length < 3) ||
    surat.kriteria === 'terlampir';

  const minPegawaiAllowed = 0;

  const renderSyncStatusPill = () => {
    const token = getAccessToken();
    const canUseOwnerDirect = Boolean(token) && isOwnerAccount(googleUser?.email);
    const hasSheetsTransport = bridgeConnected || canUseOwnerDirect;

    if (!hasSheetsTransport) {
      return (
        <button
          type="button"
          onClick={() => setActiveTab('sheets')}
          title="Pengeditan disimpan sebagai Draft lokal. Hubungkan Jembatan Apps Script atau login Admin untuk mencatat ke Google Sheets saat unduh."
          className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium rounded-full border st-surface-muted st-text-secondary hover:opacity-90 transition-colors whitespace-nowrap shrink-0"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-slate-400 night:bg-amber-400/70 shrink-0" />
          Mode Draft Lokal
        </button>
      );
    }

    return (
      <span
        role="status"
        title={`Perubahan disimpan ke Draft lokal. Data dikirim ke Google Sheets (Sheet ${getTargetYearForSurat(
          surat
        )}) hanya saat Unduh dikonfirmasi.`}
        className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium rounded-full border bg-emerald-50/90 night:bg-emerald-950/60 dark:bg-emerald-950/60 text-[#0B5D3B] night:text-emerald-300 dark:text-emerald-300 border-emerald-200 night:border-emerald-500/35 dark:border-emerald-500/35 whitespace-nowrap shrink-0"
      >
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
        Draft Lokal · Simpan saat Unduh
      </span>
    );
  };

  const navItems: Array<{
    id: AppTab;
    label: string;
    shortLabel: string;
    meta?: string;
    Icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      id: 'editor',
      label: 'Editor Surat',
      shortLabel: 'Editor',
      Icon: FilePenLine,
    },
    {
      id: 'pegawai',
      label: 'Data Pegawai',
      shortLabel: 'Pegawai',
      meta: directory.length.toLocaleString('id-ID'),
      Icon: Database,
    },
    {
      id: 'sheets',
      label: 'Tracking Sheets',
      shortLabel: 'Sheets',
      Icon: FileSpreadsheet,
    },
    {
      id: 'kalender',
      label: 'Kalender ST&SPD',
      shortLabel: 'Kalender',
      Icon: CalendarDays,
    },
    {
      id: 'arsip',
      label: 'Daftar Draft',
      shortLabel: 'Draft',
      meta: String(arsipList.length),
      Icon: FolderArchive,
    },
  ];

  const activeNavMeta: Record<AppTab, { title: string; subtitle: string }> = {
    editor: {
      title: 'Editor Surat Tugas',
      subtitle: 'Kantor Kementerian Agama Kabupaten Jember',
    },
    pegawai: {
      title: 'Database Pegawai & DUK',
      subtitle: `${directory.length.toLocaleString('id-ID')} personel tersimpan · Pencarian & impor DUK`,
    },
    sheets: {
      title: 'Tracking Google Sheets',
      subtitle: `Integrasi & riwayat penerbitan Surat Tugas · Sheet ${selectedYear}`,
    },
    kalender: {
      title: 'Kalender ST&SPD',
      subtitle: 'Hari libur nasional, cuti bersama ASN, riwayat ST/SPD & simulator hari kerja',
    },
    arsip: {
      title: 'Daftar Draft & Arsip Lokal',
      subtitle: `${arsipList.length.toLocaleString('id-ID')} draft tersimpan di perangkat ini`,
    },
  };

  const renderRolePopover = (placement: 'mobile' | 'sidebar') => (
    <div
      role="dialog"
      aria-label="Status peran pengguna"
      className={`${
        placement === 'sidebar'
          ? 'absolute left-full bottom-0 ml-3 w-72'
          : 'absolute right-0 mt-2 w-72 max-w-[calc(100vw-1.5rem)]'
      } lg-glass-modal rounded-2xl p-3.5 z-[60] space-y-3`}
    >
      <div className="flex items-start gap-2.5">
        <div
          className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
            isAdminMode
              ? 'bg-amber-100 night:bg-amber-500/20 dark:bg-amber-500/20 text-amber-700 night:text-amber-300 dark:text-amber-300 border border-amber-300/60'
              : 'bg-emerald-100 night:bg-emerald-500/20 dark:bg-sky-500/20 text-emerald-700 night:text-emerald-300 dark:text-sky-300 border border-emerald-300/50 dark:border-sky-400/40'
          }`}
        >
          {isAdminMode ? (
            <Crown className="w-4 h-4" />
          ) : (
            <UserIcon className="w-4 h-4" />
          )}
        </div>
        <div className="min-w-0">
          <div className="text-xs font-semibold st-text-primary flex items-center gap-1.5">
            <span>{isAdminMode ? 'Mode: Admin' : 'Mode: Operator'}</span>
            {isAdminMode && (
              <ShieldCheck className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            )}
          </div>
          <p className="text-[11px] st-text-muted mt-0.5 leading-relaxed">
            {isAdminMode
              ? `${googleUser?.email || OWNER_GOOGLE_EMAIL} — Akses penuh aktif (Proteksi & Jembatan Pemilik, Spreadsheet, dan Buka Kunci Sistem).`
              : 'Akses Operator — Siap membuat & mencatat Surat Tugas ke Worksheet.'}
          </p>
        </div>
      </div>

      <div className="pt-2 border-t st-border space-y-2">
        {isAdminMode ? (
          <button
            type="button"
            onClick={() => void handleGoogleLogout()}
            className="w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-red-700 night:text-red-200 dark:text-red-200 bg-red-500/12 border border-red-400/45 rounded-xl hover:bg-red-500/20 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            Keluar Mode Admin
          </button>
        ) : (
          <div className="flex flex-col gap-2">
            <GoogleSignInButton
              onClick={() => void handleGoogleLogin()}
              disabled={isGoogleConnecting}
              label={
                isGoogleConnecting
                  ? 'Menghubungkan...'
                  : 'Masuk Admin (Google)'
              }
            />
          </div>
        )}

        <button
          type="button"
          onClick={() => {
            setRoleMenuOpen(false);
            setActiveTab('sheets');
          }}
          className="w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium st-text-secondary st-surface-muted border st-border rounded-xl hover:opacity-90 transition-colors"
        >
          <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600 night:text-amber-400 dark:text-emerald-400" />
          Buka Tracking Sheets
        </button>
      </div>
    </div>
  );

  return (
    <div
      className={
        isForcedMobile
          ? 'min-h-screen lg-canvas flex justify-center overflow-x-hidden print:block print:bg-white'
          : 'min-h-screen flex flex-col lg-canvas overflow-x-hidden print:block print:bg-white'
      }
    >
      {/* Subtle pure-SVG geometric Kemenag ambient ornament (no CSS data URI) */}
      <div
        aria-hidden="true"
        className="no-print pointer-events-none fixed inset-0 overflow-hidden z-0"
      >
        <div className="lg-ambient-orb absolute -top-24 -left-24 w-[420px] h-[420px] rounded-full bg-emerald-400/18 night:bg-amber-500/16 dark:bg-blue-500/18 blur-[90px]" />
        <div
          className="lg-ambient-orb absolute -bottom-28 right-[-60px] w-[480px] h-[480px] rounded-full bg-amber-300/16 night:bg-emerald-500/12 dark:bg-emerald-500/14 blur-[100px]"
          style={{ animationDelay: '-7s' }}
        />
        <svg
          viewBox="0 0 260 260"
          className="absolute -right-12 -top-12 w-72 h-72 opacity-[0.06] night:opacity-[0.08] dark:opacity-[0.07] text-emerald-700 night:text-amber-400 dark:text-sky-300"
          fill="none"
          stroke="currentColor"
          strokeWidth="1"
        >
          <rect x="46" y="46" width="168" height="168" />
          <rect
            x="46"
            y="46"
            width="168"
            height="168"
            transform="rotate(45 130 130)"
          />
          <circle cx="130" cy="130" r="64" />
          <circle cx="130" cy="130" r="108" strokeDasharray="4 6" />
        </svg>
        <svg
          viewBox="0 0 220 220"
          className="absolute left-6 bottom-6 w-56 h-56 opacity-[0.05] night:opacity-[0.06] dark:opacity-[0.06] text-amber-600 night:text-emerald-400 dark:text-emerald-400"
          fill="none"
          stroke="currentColor"
          strokeWidth="1"
        >
          <rect x="38" y="38" width="144" height="144" />
          <rect
            x="38"
            y="38"
            width="144"
            height="144"
            transform="rotate(45 110 110)"
          />
          <circle cx="110" cy="110" r="52" strokeDasharray="3 5" />
        </svg>
      </div>

      {showSplash && (
        <SplashScreen
          durationMs={5000}
          appContainerRef={appShellRef}
          onFinish={handleFinishSplash}
        />
      )}

      <PowerOffConfirmModal
        isOpen={powerModalOpen}
        isAdminMode={isAdminMode}
        adminEmail={googleUser?.email || OWNER_GOOGLE_EMAIL}
        onConfirm={() => void handleConfirmPowerOff()}
        onCancel={() => setPowerModalOpen(false)}
      />

      <div
        ref={appShellRef}
        className={
          isForcedMobile
            ? 'relative z-10 w-full max-w-[430px] min-h-screen flex flex-col lg-canvas border-x st-border shadow-2xl print:max-w-none print:border-0 print:shadow-none'
            : `relative z-10 flex-1 flex min-h-screen ${
                !isMobileLayout
                  ? 'flex-row gap-3.5 p-3 xl:p-3.5 items-stretch print:block print:p-0'
                  : 'flex-col'
              }`
        }
      >
        {/* ================= DESKTOP FLOATING GLASS SIDEBAR ================= */}
        {!isMobileLayout && (
          <aside
            aria-label="Navigasi samping utama"
            onMouseEnter={() => setSidebarHovered(true)}
            onMouseLeave={() => setSidebarHovered(false)}
            className={`no-print lg-glass-sidebar lg-sidebar-expand sticky top-3 xl:top-3.5 h-[calc(100vh-1.5rem)] xl:h-[calc(100vh-1.75rem)] rounded-3xl flex flex-col justify-between z-40 shrink-0 ${
              sidebarExpanded
                ? 'w-[250px] px-3 items-stretch'
                : 'w-[76px] px-0 items-center'
            }`}
          >
            {/* Top Brand Area */}
            <div
              className={`flex flex-col min-h-0 w-full ${
                sidebarExpanded ? 'items-stretch' : 'items-center'
              }`}
            >
              <div
                className={`w-full pt-4 pb-3 flex items-center ${
                  sidebarExpanded ? 'justify-between gap-2' : 'justify-center'
                }`}
              >
                <a
                  href="#editor"
                  onClick={(e) => {
                    e.preventDefault();
                    setActiveTab('editor');
                  }}
                  className={
                    sidebarExpanded
                      ? 'flex items-center gap-3 flex-1 min-w-0 rounded-xl'
                      : 'w-11 h-11 mx-auto p-0 flex items-center justify-center rounded-xl shrink-0'
                  }
                  title="STKEMENAG — Kemenag Kab. Jember"
                >
                  <div
                    className={`w-11 h-11 rounded-xl bg-white p-1.5 flex items-center justify-center shrink-0 shadow-sm border border-slate-200/70 dark:border-white/20 ${
                      sidebarExpanded ? '' : 'mx-auto'
                    }`}
                  >
                    <SafeLogoImage
                      src="/assets/aistudio/Gemini_Generated_Image_qqg62dqqg62dqqg6_d775907c.jpeg"
                      alt="Logo STKEMENAG"
                      className="w-full h-full object-contain"
                      fallback={<LogoStKemenagSvg className="w-full h-full" />}
                    />
                  </div>
                  {sidebarExpanded && (
                    <span className="flex flex-col leading-tight min-w-0 overflow-hidden">
                      <span className="font-display text-sm font-extrabold tracking-tight st-text-primary truncate">
                        STKEMENAG
                      </span>
                      <span className="text-[10.5px] font-medium st-text-muted truncate">
                        Kemenag Kab. Jember
                      </span>
                    </span>
                  )}
                </a>

                {sidebarExpanded && (
                  <button
                    type="button"
                    onClick={handleToggleSidebarPin}
                    title={sidebarPinned ? 'Lepas kunci sidebar (hover untuk buka)' : 'Kunci sidebar tetap lebar'}
                    aria-label={sidebarPinned ? 'Lepas kunci sidebar' : 'Kunci sidebar'}
                    className={`w-8 h-8 rounded-xl inline-flex items-center justify-center border transition-colors shrink-0 ${
                      sidebarPinned
                        ? 'border-emerald-400/50 night:border-amber-400/50 dark:border-sky-400/50 bg-emerald-500/15 night:bg-amber-500/20 dark:bg-sky-500/20 text-emerald-700 night:text-amber-300 dark:text-sky-300'
                        : 'st-border st-text-muted hover:st-text-primary hover:bg-black/5 dark:hover:bg-white/10'
                    }`}
                  >
                    {sidebarPinned ? (
                      <PinOff className="w-4 h-4 shrink-0" />
                    ) : (
                      <Pin className="w-4 h-4 shrink-0" />
                    )}
                  </button>
                )}
              </div>

              <div
                className={`lg-kemenag-trim ${
                  sidebarExpanded ? 'w-full' : 'w-10 mx-auto'
                }`}
                aria-hidden="true"
              />

              {/* Primary Navigation */}
              <nav
                ref={navContainerRef}
                aria-label="Menu utama"
                className={`relative mt-4 w-full flex flex-col gap-2 ${
                  sidebarExpanded ? 'items-stretch' : 'items-center'
                }`}
              >
                {/* Sliding Active Pill Indicator (measured dynamically via offsetTop & offsetHeight) */}
                <span
                  aria-hidden="true"
                  className={`lg-sidebar-sliding-pill ${
                    sidebarExpanded
                      ? 'left-0 w-full ml-0'
                      : 'left-1/2 w-11 -ml-[1.375rem]'
                  }`}
                  style={{
                    height: `${navPillStyle.height}px`,
                    transform: `translate3d(0, ${navPillStyle.top}px, 0)`,
                    opacity: navPillStyle.ready ? 1 : 0,
                  }}
                />
                {navItems.map(({ id, label, meta, Icon }) => {
                  const isActive = activeTab === id;
                  return (
                    <button
                      key={id}
                      ref={(el) => {
                        navItemRefs.current[id] = el;
                      }}
                      type="button"
                      data-splash-target={id === 'editor' ? 'editor-surat' : undefined}
                      onClick={() => setActiveTab(id)}
                      title={meta ? `${label} (${meta})` : label}
                      aria-current={isActive ? 'page' : undefined}
                      className={`group relative z-10 rounded-xl text-xs font-semibold flex items-center ${
                        sidebarExpanded
                          ? 'w-full px-3 h-11 justify-start gap-3 whitespace-nowrap overflow-hidden'
                          : 'w-11 h-11 mx-auto p-0 justify-center'
                      } ${isActive ? 'lg-nav-item-active' : 'lg-nav-item-idle'}`}
                    >
                      <span
                        className={
                          sidebarExpanded
                            ? 'w-6 h-6 shrink-0 flex items-center justify-center'
                            : 'flex items-center justify-center'
                        }
                      >
                        <Icon className="w-5 h-5 shrink-0" />
                      </span>
                      {sidebarExpanded && (
                        <span className="flex-1 flex items-center justify-between gap-2 min-w-0 leading-none">
                          <span className="truncate leading-normal">{label}</span>
                          {meta && (
                            <span
                              className={`text-[10.5px] font-mono-tabular font-semibold leading-none shrink-0 ${
                                isActive ? 'text-white/95' : 'st-text-muted'
                              }`}
                            >
                              {meta}
                            </span>
                          )}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* Bottom Utility Stack */}
            <div
              className={`w-full flex flex-col gap-2 pb-4 pt-2 ${
                sidebarExpanded ? 'items-stretch' : 'items-center'
              }`}
            >
              <div
                className={`lg-kemenag-trim mb-1 ${
                  sidebarExpanded ? 'w-full' : 'w-10 mx-auto'
                }`}
                aria-hidden="true"
              />

              {/* TOGGLE KURSOR KUSTOM LAPTOP */}
              {hasFinePointer && (
                <button
                  type="button"
                  onClick={() => {
                    const next = !customCursorEnabled;
                    setCustomCursorEnabled(next);
                    writeCustomCursorEnabled(next);
                    showToast(
                      next
                        ? 'Kursor kustom diaktifkan'
                        : 'Kursor kustom dinonaktifkan (kursor bawaan aktif)'
                    );
                  }}
                  aria-pressed={customCursorEnabled}
                  aria-label={`Kursor Kustom: ${customCursorEnabled ? 'Aktif' : 'Nonaktif'}`}
                  title={`Kursor Kustom: ${customCursorEnabled ? 'Aktif' : 'Nonaktif'}`}
                  className={`rounded-xl text-xs font-medium border transition-all ${
                    sidebarExpanded
                      ? 'w-full px-3 h-11 flex items-center justify-start gap-3 whitespace-nowrap overflow-hidden'
                      : 'w-11 h-11 mx-auto p-0 flex items-center justify-center'
                  } ${
                    customCursorEnabled
                      ? 'bg-emerald-500/12 night:bg-amber-500/18 dark:bg-emerald-500/18 text-emerald-800 night:text-amber-200 dark:text-emerald-200 border-emerald-400/45 night:border-amber-400/45 dark:border-emerald-400/45'
                      : 'st-border st-surface-muted st-text-muted lg-nav-idle'
                  }`}
                >
                  <span
                    className={
                      sidebarExpanded
                        ? 'w-6 h-6 shrink-0 flex items-center justify-center'
                        : 'flex items-center justify-center'
                    }
                  >
                    <MousePointer2
                      className={`w-5 h-5 shrink-0 ${
                        customCursorEnabled
                          ? 'text-emerald-600 night:text-amber-300 dark:text-emerald-300'
                          : 'opacity-70'
                      }`}
                    />
                  </span>
                  {sidebarExpanded && (
                    <span className="flex-1 flex items-center justify-between gap-2 min-w-0">
                      <span className="truncate">Kursor Kustom</span>
                      <span
                        className={`text-[10px] font-bold tracking-wide px-1.5 py-0.5 rounded-md shrink-0 ${
                          customCursorEnabled
                            ? 'bg-emerald-500/20 text-emerald-700 night:bg-amber-400/20 night:text-amber-200 dark:bg-emerald-400/20 dark:text-emerald-200'
                            : 'bg-slate-400/20 st-text-muted'
                        }`}
                      >
                        {customCursorEnabled ? 'AKTIF' : 'NONAKTIF'}
                      </span>
                    </span>
                  )}
                </button>
              )}

              <ThemeSwitcher
                themeMode={themeMode}
                onChange={setThemeMode}
                sidebarMode
                expanded={sidebarExpanded}
              />

              <button
                type="button"
                onClick={toggleMobileDesktop}
                title={`Mode Layar: ${
                  viewportMode === 'desktop' ? 'Desktop' : 'Otomatis'
                } — Klik untuk pratinjau Mobile View`}
                className={`rounded-xl text-xs font-medium border st-border st-surface-muted st-text-primary lg-nav-idle transition-all ${
                  sidebarExpanded
                    ? 'w-full px-3 h-11 flex items-center justify-start gap-3 whitespace-nowrap overflow-hidden'
                    : 'w-11 h-11 mx-auto p-0 flex items-center justify-center'
                }`}
              >
                <span
                  className={
                    sidebarExpanded
                      ? 'w-6 h-6 shrink-0 flex items-center justify-center'
                      : 'flex items-center justify-center'
                  }
                >
                  <Smartphone className="w-5 h-5 text-emerald-600 night:text-amber-400 dark:text-sky-300 shrink-0" />
                </span>
                {sidebarExpanded && (
                  <span className="truncate">Mobile View</span>
                )}
              </button>

              {/* ROLE INDICATOR (OPERATOR VS ADMIN) */}
              <div
                className={`relative w-full ${
                  sidebarExpanded ? '' : 'flex justify-center'
                }`}
                ref={roleMenuRef}
              >
                <button
                  type="button"
                  onClick={() => setRoleMenuOpen((open) => !open)}
                  aria-expanded={roleMenuOpen}
                  aria-haspopup="dialog"
                  title={
                    isAdminMode
                      ? `Mode: Admin (${googleUser?.email || OWNER_GOOGLE_EMAIL}) — Akses penuh aktif`
                      : 'Akses Operator — Siap membuat & mencatat Surat Tugas'
                  }
                  className={`rounded-xl text-xs border transition-all ${
                    sidebarExpanded
                      ? 'w-full px-3 h-11 flex items-center justify-start gap-3 whitespace-nowrap overflow-hidden'
                      : 'w-11 h-11 mx-auto p-0 flex items-center justify-center'
                  } ${
                    isAdminMode
                      ? 'bg-amber-50/90 night:bg-amber-500/20 dark:bg-amber-500/20 text-amber-900 night:text-amber-200 dark:text-amber-200 border-amber-300/80 night:border-amber-400/50 dark:border-amber-400/45 font-semibold shadow-[0_4px_14px_-6px_rgba(245,158,11,0.45)]'
                      : 'bg-sky-50/85 night:bg-emerald-500/15 dark:bg-sky-500/15 text-sky-900 night:text-emerald-200 dark:text-sky-200 border-sky-200 night:border-emerald-400/35 dark:border-sky-400/35 font-medium'
                  }`}
                >
                  <span
                    className={
                      sidebarExpanded
                        ? 'w-6 h-6 shrink-0 flex items-center justify-center'
                        : 'flex items-center justify-center'
                    }
                  >
                    {isAdminMode ? (
                      <Crown className="w-5 h-5 text-amber-600 night:text-amber-300 dark:text-amber-300 shrink-0" />
                    ) : (
                      <UserIcon className="w-5 h-5 shrink-0" />
                    )}
                  </span>
                  {sidebarExpanded && (
                    <span className="truncate">
                      {isAdminMode ? 'Mode: Admin' : 'Mode: Operator'}
                    </span>
                  )}
                </button>

                {roleMenuOpen && renderRolePopover('sidebar')}
              </div>

              <button
                type="button"
                onClick={() => setPowerModalOpen(true)}
                title={isAdminMode ? 'Keluar & Tutup Sesi Admin' : 'Kembali ke Layar Siaga'}
                aria-label="Power Off / Keluar"
                className={`lg-power-btn rounded-xl text-xs font-semibold transition-all ${
                  sidebarExpanded
                    ? 'w-full px-3 h-11 flex items-center justify-start gap-3 whitespace-nowrap overflow-hidden'
                    : 'w-11 h-11 mx-auto p-0 flex items-center justify-center'
                }`}
              >
                <span
                  className={
                    sidebarExpanded
                      ? 'w-6 h-6 shrink-0 flex items-center justify-center'
                      : 'flex items-center justify-center'
                  }
                >
                  <Power className="w-5 h-5 shrink-0" />
                </span>
                {sidebarExpanded && (
                  <span className="truncate">Power Off</span>
                )}
              </button>
            </div>
          </aside>
        )}

        {/* ================= RIGHT MAIN WORKSPACE COLUMN ================= */}
        <div className="flex-1 flex flex-col min-w-0 gap-3 print:block print:gap-0">
          {isMobileLayout ? (
            <>
              <header className="no-print sticky top-0 z-30 lg-glass-header mx-2 mt-2 rounded-2xl overflow-visible">
                <div className="px-2 py-1.5 flex items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <button
                      type="button"
                      onClick={() => setMobileMenuOpen((open) => !open)}
                      aria-label={mobileMenuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
                      aria-expanded={mobileMenuOpen}
                      className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-xl border st-border st-surface-muted st-text-primary hover:opacity-90 shrink-0"
                    >
                      {mobileMenuOpen ? (
                        <X className="w-4 h-4" />
                      ) : (
                        <Menu className="w-4 h-4" />
                      )}
                    </button>
                    <a
                      href="#editor"
                      data-splash-target="editor-surat-mobile"
                      onClick={(e) => {
                        e.preventDefault();
                        setActiveTab('editor');
                        setMobileMenuOpen(false);
                      }}
                      className="inline-flex items-center gap-1.5 min-w-0"
                    >
                      <div className="lg-logo-frame w-8 h-8 rounded-xl p-0.5 flex items-center justify-center shrink-0">
                        <SafeLogoImage
                          src="/assets/aistudio/Gemini_Generated_Image_qqg62dqqg62dqqg6_d775907c.jpeg"
                          alt="Logo STKEMENAG"
                          className="w-full h-full object-contain rounded-md"
                          fallback={<LogoStKemenagSvg className="w-full h-full" />}
                        />
                      </div>
                      <span className="font-display text-[12.5px] font-extrabold tracking-tight st-text-primary whitespace-nowrap truncate">
                        STKEMENAG
                      </span>
                    </a>
                  </div>

                  <div className="flex items-center justify-end gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={toggleMobileDesktop}
                      title="Beralih ke Desktop View"
                      aria-label="Beralih ke Desktop View"
                      className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center px-1.5 text-[11px] font-semibold rounded-xl border st-border st-surface-muted st-text-primary hover:opacity-90 shrink-0"
                    >
                      <Monitor className="w-3.5 h-3.5 text-emerald-600 night:text-amber-400 dark:text-sky-300 shrink-0" />
                    </button>

                    <div className="relative" ref={roleMenuRef}>
                      <button
                        type="button"
                        onClick={() => setRoleMenuOpen((open) => !open)}
                        aria-expanded={roleMenuOpen}
                        aria-haspopup="dialog"
                        aria-label={isAdminMode ? 'Mode: Admin' : 'Mode: Operator'}
                        className={`min-w-[36px] min-h-[36px] inline-flex items-center justify-center px-1.5 text-[11px] rounded-xl border transition-colors shrink-0 ${
                          isAdminMode
                            ? 'bg-amber-50/90 night:bg-amber-500/20 dark:bg-amber-500/20 text-amber-900 night:text-amber-200 dark:text-amber-200 border-amber-300/80 dark:border-amber-400/50 font-semibold'
                            : 'bg-sky-50/85 night:bg-emerald-500/15 dark:bg-sky-500/15 text-sky-900 night:text-emerald-200 dark:text-sky-200 border-sky-200 night:border-emerald-400/35 dark:border-sky-400/35 font-medium'
                        }`}
                      >
                        {isAdminMode ? (
                          <Crown className="w-3.5 h-3.5 text-amber-600 night:text-amber-300 dark:text-amber-300 shrink-0" />
                        ) : (
                          <UserIcon className="w-3.5 h-3.5 shrink-0" />
                        )}
                      </button>

                      {roleMenuOpen && renderRolePopover('mobile')}
                    </div>

                    <button
                      type="button"
                      onClick={() => setPowerModalOpen(true)}
                      title="Power Off / Keluar"
                      aria-label="Power Off / Keluar"
                      className="lg-power-btn min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-xl shrink-0"
                    >
                      <Power className="w-3.5 h-3.5 shrink-0" />
                    </button>
                  </div>
                </div>

                <div className="lg-kemenag-trim mx-2" aria-hidden="true" />

                <div className="px-2.5 py-1.5 flex items-center justify-between gap-2 text-[10.5px]">
                  <ThemeSwitcher themeMode={themeMode} onChange={setThemeMode} />
                  <div className="flex items-center gap-1.5 min-w-0 justify-end">
                    <LiveWibClock compact />
                  </div>
                </div>
              </header>

              {mobileMenuOpen && (
                <div className="no-print lg-glass-modal mx-2 mt-2 rounded-3xl z-30 px-3.5 py-3.5 space-y-3.5 max-h-[calc(100vh-7rem)] overflow-y-auto">
                  <div className="flex items-center justify-between gap-2 pb-2 border-b st-border">
                    {renderSyncStatusPill()}
                    <span className="font-mono-tabular text-[10.5px] st-text-muted shrink-0">
                      Sheet {getTargetYearForSurat(surat)}
                    </span>
                  </div>
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wide st-text-muted mb-1.5">
                      Menu Utama
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {navItems.map(({ id, label, meta, Icon }) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => {
                            setActiveTab(id);
                            setMobileMenuOpen(false);
                          }}
                          className={`min-h-[44px] px-3 py-2 text-xs font-semibold rounded-2xl border text-left inline-flex items-center gap-2 transition-all ${
                            activeTab === id
                              ? 'lg-nav-active border-transparent'
                              : 'st-surface-muted st-text-primary st-border hover:opacity-90'
                          }`}
                        >
                          <Icon className="w-4 h-4 shrink-0" />
                          <span className="truncate">
                            {meta ? `${label} (${meta})` : label}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wide st-text-muted mb-1.5">
                      Mode Layar
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 p-1 st-surface-muted border st-border rounded-2xl">
                      {(
                        [
                          ['auto', 'Otomatis'],
                          ['mobile', 'Mobile'],
                          ['desktop', 'Desktop'],
                        ] as Array<[ViewportMode, string]>
                      ).map(([mode, label]) => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => {
                            setViewportMode(mode);
                            setMobileMenuOpen(false);
                          }}
                          className={`min-h-[40px] px-2 py-1.5 text-xs font-semibold rounded-xl transition-all ${
                            viewportMode === mode
                              ? 'lg-nav-active'
                              : 'st-text-secondary hover:opacity-90'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="pt-2 border-t st-border flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2 text-xs st-text-secondary">
                      <span className="font-semibold st-text-primary">
                        {isAdminMode ? 'Mode: Admin' : 'Mode: Operator'}
                      </span>
                      <span className="text-[11px] st-text-muted truncate">
                        {isAdminMode
                          ? googleUser?.email || OWNER_GOOGLE_EMAIL
                          : 'Operator Surat Tugas'}
                      </span>
                    </div>
                    {isAdminMode ? (
                      <button
                        type="button"
                        onClick={() => {
                          setMobileMenuOpen(false);
                          void handleGoogleLogout();
                        }}
                        className="w-full min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-red-700 night:text-red-200 dark:text-red-200 bg-red-500/12 border border-red-400/45 rounded-2xl"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        Keluar Mode Admin
                      </button>
                    ) : (
                      <GoogleSignInButton
                        onClick={() => {
                          setMobileMenuOpen(false);
                          void handleGoogleLogin();
                        }}
                        disabled={isGoogleConnecting}
                        label={
                          isGoogleConnecting
                            ? 'Menghubungkan...'
                            : 'Masuk Admin (Google)'
                        }
                      />
                    )}
                  </div>
                </div>
              )}
            </>
          ) : (
            /* DESKTOP FLOATING GLASS HEADER */
            <header className="no-print sticky top-3 xl:top-3.5 z-30 lg-glass-header rounded-2xl px-4 sm:px-5 py-2.5 flex items-center justify-between gap-4 overflow-visible">
              <div className="flex items-center gap-3 min-w-0">
                <div className="min-w-0">
                  <div className="font-display text-sm sm:text-[15px] font-bold tracking-tight st-text-primary truncate leading-tight">
                    {activeNavMeta[activeTab].title}
                  </div>
                  <div className="text-[11px] st-text-muted truncate leading-tight mt-0.5">
                    {activeNavMeta[activeTab].subtitle}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 shrink-0">
                {renderSyncStatusPill()}
                <LiveWibClock />
                <button
                  type="button"
                  onClick={() => setPowerModalOpen(true)}
                  title={isAdminMode ? 'Keluar & Tutup Sesi Admin' : 'Power Off / Layar Siaga'}
                  aria-label="Power Off / Keluar"
                  className="lg-power-btn w-9 h-9 rounded-full inline-flex items-center justify-center shrink-0"
                >
                  <Power className="w-4 h-4 shrink-0" />
                </button>
              </div>
            </header>
          )}

          {/* TOAST FEEDBACK */}
          {toastMessage && (
            <div
              className={`no-print fixed z-[65] flex items-center gap-2 px-4 py-2.5 lg-glass-modal text-xs font-medium st-text-primary rounded-2xl ${
                isMobileLayout && activeTab === 'editor'
                  ? 'bottom-[4.75rem] left-3 right-3 max-w-[400px] mx-auto'
                  : 'bottom-5 right-5 max-w-md'
              }`}
            >
              <Check className="w-4 h-4 text-emerald-500 night:text-amber-400 dark:text-sky-400 shrink-0" />
              <span>{toastMessage}</span>
            </div>
          )}

      {/* MAIN CONTENT */}
      {activeTab === 'kalender' && (
        <main className={`flex-1 no-print st-tab-enter min-w-0 ${!isMobileLayout ? 'lg-glass-card rounded-3xl overflow-hidden' : 'mx-2 mt-2 mb-4 lg-glass-card rounded-3xl overflow-hidden'}`}>
          <KalenderStSpd
            arsipList={arsipList}
            sheetRows={sheetRows}
            spdHistory={spdHistory}
            initialYear={Number(selectedYear) || new Date().getFullYear()}
            isMobileLayout={isMobileLayout}
            onOpenInEditor={(draft) => {
              const loadedDraft: SuratTugasData = {
                ...draft,
                pegawaiList: draft.pegawaiList.map((p) => ({ ...p })),
              };
              setSurat(loadedDraft);
              setActiveTab('editor');
              showToast('Data surat dibuka di Editor Surat Tugas');
            }}
            onCreateSuratOnDate={(isoDate) => {
              setSurat((prev) => ({
                ...prev,
                tanggalMulai: isoDate,
                tanggalSelesai: isoDate,
              }));
              setActiveTab('editor');
              showToast(
                `Tanggal pelaksanaan diatur ke ${formatTanggalIndo(isoDate)} — silakan lengkapi di Editor`
              );
            }}
          />
        </main>
      )}

      {activeTab === 'pegawai' && (
        <main className={`flex-1 no-print st-tab-enter ${!isMobileLayout ? 'lg-glass-card rounded-3xl overflow-hidden' : 'mx-2 mt-2 mb-4 lg-glass-card rounded-3xl overflow-hidden'}`}>
          <PegawaiManager
            directory={directory}
            onAddPegawai={(peg) => {
              setDirectory((prev) => [{ ...peg, id: `dir-${Date.now()}` }, ...prev]);
              showToast(`Pegawai ${peg.nama} ditambahkan`);
            }}
            onUpdatePegawai={(updated) => {
              setDirectory((prev) =>
                prev.map((p) => (p.id === updated.id ? updated : p))
              );
              showToast(`Data ${updated.nama} diperbarui`);
            }}
            onDeletePegawai={(id) => {
              setDirectory((prev) => prev.filter((p) => p.id !== id));
              showToast('Pegawai dihapus dari direktori');
            }}
            onBulkUpdateDirectory={(newList: Pegawai[], mode: DukImportMode, fileName: string) => {
              setDirectory((prev) => {
                if (mode === 'replace_duk') {
                  const newNips = new Set(newList.map((n) => n.nip.trim()).filter(Boolean));
                  // Preserve custom non-DUK manually added entries whose NIP isn't in the new DUK
                  const customEntries = prev.filter(
                    (item) => !item.id.startsWith('duk-') && (!item.nip.trim() || !newNips.has(item.nip.trim()))
                  );
                  return [...customEntries, ...newList];
                }
                // Merge by NIP: update existing matching NIPs, keep old non-matching ones, append new ones
                const incomingByNip = new Map<string, Pegawai>();
                const incomingWithoutNip: Pegawai[] = [];
                for (const item of newList) {
                  const key = item.nip.trim();
                  if (key) {
                    incomingByNip.set(key, item);
                  } else {
                    incomingWithoutNip.push(item);
                  }
                }
                const updatedExisting = prev.map((item) => {
                  const key = item.nip.trim();
                  if (key && incomingByNip.has(key)) {
                    const matched = incomingByNip.get(key)!;
                    incomingByNip.delete(key);
                    return {
                      ...item,
                      nama: matched.nama,
                      pangkatGolongan: matched.pangkatGolongan || item.pangkatGolongan,
                      jabatan: matched.jabatan || item.jabatan,
                    };
                  }
                  return item;
                });
                return [
                  ...updatedExisting,
                  ...Array.from(incomingByNip.values()),
                  ...incomingWithoutNip,
                ];
              });
              showToast(
                mode === 'replace_duk'
                  ? `Database DUK diperbarui dari ${fileName} (${newList.length.toLocaleString('id-ID')} pegawai)`
                  : `Data DUK digabung dari ${fileName} (${newList.length.toLocaleString('id-ID')} pegawai)`
              );
            }}
            onUsePegawaiInSurat={handleUsePegawaiFromManager}
          />
        </main>
      )}

      {activeTab === 'sheets' && (
        <main className={`flex-1 no-print st-tab-enter ${!isMobileLayout ? 'lg-glass-card rounded-3xl overflow-hidden' : 'mx-2 mt-2 mb-4 lg-glass-card rounded-3xl overflow-hidden'}`}>
          <TrackingSheetsManager
            googleUser={googleUser}
            needsAuth={needsAuth}
            isOwner={isOwner}
            bridgeConnected={bridgeConnected}
            bridgeSource={bridgeSource}
            localBridgeUrl={localBridgeUrl}
            isConnecting={isGoogleConnecting}
            isSyncing={isSyncingSheets}
            isProtecting={isProtectingSheets}
            spreadsheet={spreadsheet}
            selectedYear={selectedYear}
            rows={sheetRows}
            errorMessage={sheetsError}
            migrasiSt2026Items={migrasiSt2026Items}
            migrasiSyncProgress={migrasiSyncProgress}
            isSyncingMigrasi={isSyncingMigrasi}
            onBatchSyncMigrasiSt2026={() => void handleBatchSyncMigrasiSt2026()}
            onGoogleLogin={() => void handleGoogleLogin()}
            onGoogleLogout={() => void handleGoogleLogout()}
            onAutoSetupSpreadsheet={() => void handleAutoSetupSpreadsheet()}
            onConnectSpreadsheetId={(raw) => void handleConnectSpreadsheetId(raw)}
            onProtectSpreadsheet={() => void handleProtectSpreadsheet()}
            onSaveBridgeUrl={(url) => void handleSaveBridgeUrl(url)}
            onClearLocalBridgeUrl={handleClearLocalBridgeUrl}
            onSelectYear={(year) => {
              setSelectedYear(year);
              const token = getAccessToken();
              if (isOwner && token && spreadsheet) {
                void loadYearRows(spreadsheet.spreadsheetId, year, token);
              } else if (bridgeConnected) {
                void loadBridgeYearData(year, customBridgeHeader);
              }
            }}
            onCreateYearSheet={(year) => void handleCreateYearSheetManual(year)}
            onRefreshRows={() => {
              const token = getAccessToken();
              if (isOwner && token && spreadsheet) {
                void loadYearRows(spreadsheet.spreadsheetId, selectedYear, token);
              } else if (bridgeConnected) {
                void loadBridgeYearData(selectedYear, customBridgeHeader);
              }
            }}
            onLoadTrackedDraft={(draft, asTemplateCopy) => {
              const loadedDraft: SuratTugasData = {
                ...draft,
                pegawaiList: draft.pegawaiList.map((p) => ({ ...p })),
              };
              setSurat(loadedDraft);
              setActiveTab('editor');
              showToast(
                asTemplateCopy
                  ? 'Surat Tugas disalin ke editor (ID Surat asli dipertahankan untuk revisi)'
                  : 'Data Surat Tugas dari Google Sheets dimuat ke editor (ID Surat dipertahankan)'
              );
            }}
            onOpenSpd={handleOpenSpd}
            onDirectDownloadTrackedRow={handleDirectDownloadTrackedRow}
            showToast={showToast}
            onDeleteTrackedRow={handleDeleteTrackedRow}
            localNotDuplicateKeys={notDuplicateKeys}
            onMarkNotDuplicate={handleMarkNotDuplicate}
            harvestedPersonelCount={unifiedPersonelList.length}
          />
        </main>
      )}

      {activeTab === 'arsip' && (
        <main className={`flex-1 no-print st-tab-enter ${!isMobileLayout ? 'lg-glass-card rounded-3xl overflow-hidden' : 'mx-2 mt-2 mb-4 lg-glass-card rounded-3xl overflow-hidden'}`}>
          <ArsipManager
            arsipList={arsipList}
            onLoadArsip={(item) => {
              const loadedDraft: SuratTugasData = {
                ...item.data,
                pegawaiList: item.data.pegawaiList.map((p) => ({ ...p })),
              };
              setSurat(loadedDraft);
              setActiveTab('editor');
              showToast('Draft dimuat ke editor (ID Surat dipertahankan)');
            }}
            onDeleteArsip={(id) => {
              setArsipList((prev) => prev.filter((a) => a.id !== id));
              showToast('Draft dihapus');
            }}
            onGoToEditor={() => setActiveTab('editor')}
            onOpenSpd={handleOpenSpd}
          />
        </main>
      )}

      {/* EDITOR VIEW (stays mounted during print if active, exclusively hidden on other tabs) */}
      <main
        className={
          activeTab !== 'editor'
            ? 'hidden print:block'
            : `flex-1 flex flex-col st-tab-enter ${
                !isMobileLayout
                  ? 'lg:grid lg:grid-cols-[460px_1fr] xl:grid-cols-[495px_1fr] gap-3.5 print:block print:gap-0'
                  : 'mt-2'
              }`
        }
      >
        {/* LEFT PANE: FORM STUDIO (Floating Glass Card) */}
        <section
          className={`no-print ${
            !isMobileLayout
              ? 'lg-glass-card rounded-3xl lg:h-[calc(100vh-5.75rem)] lg:overflow-y-auto block'
              : mobilePane === 'form'
                ? 'block flex-1 mx-2 mb-2 lg-glass-card rounded-3xl'
                : 'hidden'
          }`}
        >
          <div className={isMobileLayout ? 'p-3.5 space-y-5' : 'p-5 space-y-6'}>
            {/* 0. DETEKSI OTOMATIS DARI FILE PDF DASAR */}
            <DasarPdfUploader
              key={pdfUploaderKey}
              directory={directory}
              isAdminMode={isAdminMode}
              onRequestAdminSignIn={() => void handleGoogleLogin()}
              onApplyParsedResult={handleApplyParsedPdf}
              onOpenDirectoryMulti={() => {
                setDirTargetIndex(null);
                setDirForceMulti(true);
                setDirModalOpen(true);
              }}
            />

            <hr className="st-border" />

            {/* 1. KRITERIA KEBERANGKATAN & TOMBOL SURAT BARU */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div>
                  <label className="text-xs font-semibold st-text-primary block">
                    1. Kriteria Keberangkatan
                  </label>
                  <span
                    className="text-[10.5px] font-mono-tabular st-text-muted"
                    title="ID Surat tetap dikunci selama Anda merevisi surat ini"
                  >
                    ID Surat Aktif: {surat.id}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleResetBlank}
                  className="min-h-[34px] inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-700 night:text-amber-50 dark:text-slate-200 st-surface-muted border st-border rounded-lg hover:opacity-90 transition-colors whitespace-nowrap shrink-0"
                  title="Kosongkan seluruh formulir untuk membuat Surat Tugas kegiatan baru dengan ID baru"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Buat Surat Baru (Kosongkan Form)
                </button>
              </div>
              {(() => {
                const kriteriaOptions = [
                  ['sendiri', 'Sendiri (1)'],
                  ['tiga_orang', '2-3 Orang'],
                  ['terlampir', '> 3 Terlampir'],
                ] as const;
                const activeKriteriaIdx = Math.max(
                  0,
                  kriteriaOptions.findIndex(([k]) => k === surat.kriteria)
                );
                return (
                  <div className="st-kriteria-group relative grid grid-cols-3 p-1 rounded-xl">
                    <div className="pointer-events-none absolute inset-1" aria-hidden="true">
                      <span
                        className="st-kriteria-pill block h-full w-1/3 rounded-lg"
                        style={{
                          transform: `translate3d(${activeKriteriaIdx * 100}%, 0, 0)`,
                        }}
                      />
                    </div>
                    {kriteriaOptions.map(([key, label]) => {
                      const isActive = surat.kriteria === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          aria-pressed={isActive}
                          onClick={() => handleKriteriaChange(key)}
                          className={`relative z-10 min-h-[40px] py-2 px-2 text-xs rounded-lg transition-colors duration-200 whitespace-nowrap shrink-0 ${
                            isActive
                              ? 'text-white font-semibold'
                              : 'font-medium text-slate-600 hover:text-emerald-800 night:text-amber-100/80 night:hover:text-amber-50 dark:text-emerald-100/80 dark:hover:text-white'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                );
              })()}
              <p className="text-xs st-text-muted mt-2">
                {surat.kriteria === 'sendiri' &&
                  'Format 1 pegawai langsung di halaman utama tanpa nomor urut.'}
                {surat.kriteria === 'tiga_orang' &&
                  'Format 2–3 pegawai bernomor (1, 2, 3) langsung di halaman utama.'}
                {surat.kriteria === 'terlampir' &&
                  'Untuk 4 orang atau lebih: halaman utama menampilkan "Terlampir" dan tabel Lampiran pada halaman ke-2.'}
              </p>
            </div>

            <hr className="st-border" />

            {/* 2. DASAR SURAT TUGAS */}
            <div className="space-y-3">
              <h2 className="text-xs font-semibold st-text-primary">
                2. Dasar Surat Tugas
              </h2>
              <div>
                <label className="block text-xs font-medium st-text-secondary mb-1">
                  Asal / Sumber Dasar Surat
                </label>
                <input
                  type="text"
                  list="dasar-asal-presets"
                  value={surat.dasarAsal}
                  onChange={(e) =>
                    setSurat((prev) => ({ ...prev, dasarAsal: e.target.value }))
                  }
                  placeholder="Contoh: Surat dari Kepala Kanwil Kemenag Prov. Jawa Timur"
                  className="w-full px-3 py-2 text-sm st-input border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B5D3B]/20 focus:border-[#0B5D3B]"
                />
                <datalist id="dasar-asal-presets">
                  {DASAR_ASAL_PRESETS.map((preset) => (
                    <option key={preset} value={preset} />
                  ))}
                </datalist>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium st-text-secondary mb-1">
                    Nomor Surat Dasar
                  </label>
                  <input
                    type="text"
                    value={surat.dasarNomor}
                    onChange={(e) =>
                      setSurat((prev) => ({ ...prev, dasarNomor: e.target.value }))
                    }
                    placeholder="Contoh: 1134/Kw.13.02/PP.02.3/11/2026"
                    className="w-full px-3 py-2 text-sm font-mono-tabular st-input border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B5D3B]/20 focus:border-[#0B5D3B]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium st-text-secondary mb-1">
                    Tanggal Surat Dasar
                  </label>
                  <input
                    type="date"
                    value={surat.dasarTanggal}
                    onChange={(e) =>
                      setSurat((prev) => ({ ...prev, dasarTanggal: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-sm font-mono-tabular st-input border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B5D3B]/20 focus:border-[#0B5D3B]"
                  />
                </div>
              </div>
            </div>

            <hr className="st-border" />

            {/* 3. KEGIATAN, TUJUAN & WAKTU */}
            <div className="space-y-3">
              <h2 className="text-xs font-semibold st-text-primary">
                3. Kegiatan, Lokasi Tujuan & Tanggal Pelaksanaan
              </h2>

              <div>
                <label className="block text-xs font-medium st-text-secondary mb-1">
                  Nama / Perihal Kegiatan (untuk Menimbang & Untuk)
                </label>
                <textarea
                  rows={2}
                  value={surat.namaKegiatan}
                  onChange={(e) =>
                    setSurat((prev) => ({ ...prev, namaKegiatan: e.target.value }))
                  }
                  placeholder="Contoh: kegiatan Koordinasi dan Sharing Program Bimbingan Masyarakat Islam"
                  className="w-full px-3 py-2 text-sm st-input border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B5D3B]/20 focus:border-[#0B5D3B]"
                />
                <label className="inline-flex items-center gap-2 mt-1.5 text-xs st-text-secondary cursor-pointer">
                  <input
                    type="checkbox"
                    checked={surat.gunakanMenimbangCustom}
                    onChange={(e) =>
                      setSurat((prev) => ({
                        ...prev,
                        gunakanMenimbangCustom: e.target.checked,
                      }))
                    }
                    className="rounded border-slate-300 night:border-amber-500/30 dark:border-slate-600 text-[#0B5D3B] focus:ring-[#0B5D3B]"
                  />
                  Ubah redaksi lengkap Menimbang huruf a secara manual
                </label>
                {surat.gunakanMenimbangCustom && (
                  <textarea
                    rows={3}
                    value={surat.menimbangCustom}
                    onChange={(e) =>
                      setSurat((prev) => ({
                        ...prev,
                        menimbangCustom: e.target.value,
                      }))
                    }
                    placeholder="Contoh: Bahwa dalam rangka menghadiri ..., maka Aparatur Sipil Negara dibawah ini dipandang mampu..."
                    className="w-full mt-2 px-3 py-2 text-xs st-input border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B5D3B]/20 focus:border-[#0B5D3B]"
                  />
                )}
              </div>

              <div>
                <label className="block text-xs font-medium st-text-secondary mb-1">
                  Lokasi Tujuan
                </label>
                <input
                  type="text"
                  value={surat.lokasiTujuan}
                  onChange={(e) =>
                    setSurat((prev) => ({ ...prev, lokasiTujuan: e.target.value }))
                  }
                  placeholder="Contoh: Kantor Kementerian Agama Kabupaten Lumajang"
                  className="w-full px-3 py-2 text-sm st-input border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B5D3B]/20 focus:border-[#0B5D3B]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium st-text-secondary mb-1">
                    Tanggal Mulai Pelaksanaan
                  </label>
                  <input
                    type="date"
                    value={surat.tanggalMulai}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSurat((prev) => ({
                        ...prev,
                        tanggalMulai: val,
                        tanggalSelesai:
                          prev.tanggalSelesai < val ? val : prev.tanggalSelesai,
                      }));
                    }}
                    className="w-full px-3 py-2 text-sm font-mono-tabular st-input border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B5D3B]/20 focus:border-[#0B5D3B]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium st-text-secondary mb-1">
                    Tanggal Selesai Pelaksanaan
                  </label>
                  <input
                    type="date"
                    value={surat.tanggalSelesai}
                    min={surat.tanggalMulai}
                    onChange={(e) =>
                      setSurat((prev) => ({
                        ...prev,
                        tanggalSelesai: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 text-sm font-mono-tabular st-input border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B5D3B]/20 focus:border-[#0B5D3B]"
                  />
                </div>
              </div>
            </div>

            <hr className="st-border" />

            {/* 4. DAFTAR PEGAWAI YANG DITUGASKAN */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-xs font-semibold st-text-primary">
                    4. Data Pegawai &amp; Personel ({surat.pegawaiList.length} Orang)
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setDirTargetIndex(surat.kriteria === 'sendiri' ? 0 : null);
                      setDirModalOpen(true);
                    }}
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#0B5D3B] night:text-emerald-300 dark:text-emerald-300 bg-emerald-50 night:bg-emerald-500/16 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-950/80 rounded-md transition-colors whitespace-nowrap shrink-0"
                  >
                    <Users className="w-3.5 h-3.5" />
                    Buka Direktori ({unifiedPersonelList.length.toLocaleString('id-ID')})
                  </button>
                  {canAddMorePegawai && (
                    <button
                      type="button"
                      onClick={() => handleAddManualPegawaiSlot()}
                      className="min-h-[40px] inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium st-text-secondary st-surface-muted hover:opacity-90 rounded-md transition-colors whitespace-nowrap shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Input Manual
                    </button>
                  )}
                </div>
              </div>

              {/* KOTAK PENCARIAN CEPAT + FILTER TAB KATEGORI + SARAN PENCARIAN */}
              <div className="p-3 rounded-lg border st-border st-surface-muted space-y-2.5">
                <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Filter kategori pencarian personel">
                  {(
                    [
                      ['ALL', 'Semua'],
                      ['ASN_KEMENAG', 'ASN Kemenag'],
                      ['NON_ASN_KEMENAG', 'Non-ASN Kemenag'],
                      ['NON_KEMENAG', 'Non-Kemenag'],
                    ] as Array<[PersonelFilterTab, string]>
                  ).map(([tabId, label]) => {
                    const isActive = quickPersonelFilter === tabId;
                    return (
                      <button
                        key={tabId}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => {
                          setQuickPersonelFilter(tabId);
                          setQuickSearchFocused(true);
                        }}
                        className={`px-2 py-1 text-[11px] font-semibold rounded-full border transition-colors whitespace-nowrap ${
                          isActive
                            ? 'bg-[#0B5D3B] text-white border-[#0B5D3B]'
                            : 'st-surface st-text-secondary st-border hover:opacity-90'
                        }`}
                      >
                        {label} ({personelCategoryCounts[tabId].toLocaleString('id-ID')})
                      </button>
                    );
                  })}
                </div>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 st-text-muted absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={quickPersonelQuery}
                    onFocus={() => setQuickSearchFocused(true)}
                    onBlur={() => {
                      window.setTimeout(() => setQuickSearchFocused(false), 180);
                    }}
                    onChange={(e) => {
                      setQuickPersonelQuery(e.target.value);
                      setQuickSearchFocused(true);
                    }}
                    placeholder="Cari cepat nama, NIP, jabatan, atau instansi (DUK, Riwayat Sheets & Lokal)..."
                    className="w-full min-h-[38px] pl-8 pr-8 py-1.5 text-xs st-input border rounded-md focus:outline-none focus:ring-2 focus:ring-[#0B5D3B]/20 focus:border-[#0B5D3B]"
                  />
                  {quickPersonelQuery && (
                    <button
                      type="button"
                      onClick={() => setQuickPersonelQuery('')}
                      aria-label="Bersihkan pencarian"
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1 st-text-muted hover:st-text-primary"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {(quickSearchFocused || quickPersonelQuery.trim().length > 0) &&
                  (quickPersonelQuery.trim().length > 0 ||
                    quickPersonelFilter !== 'ALL') && (
                    <div className="st-surface border st-border rounded-lg divide-y divide-slate-100 night:divide-amber-500/15 dark:divide-slate-700/70 max-h-64 overflow-y-auto shadow-sm">
                      {quickPersonelSuggestions.length === 0 ? (
                        <div className="p-3 text-center space-y-2">
                          <p className="text-xs st-text-muted">
                            Tidak ditemukan personel yang cocok dengan &ldquo;
                            {quickPersonelQuery}&rdquo;.
                          </p>
                          <button
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => {
                              const kat: PersonelKategori =
                                quickPersonelFilter === 'ALL'
                                  ? 'NON_KEMENAG'
                                  : quickPersonelFilter;
                              handleAddManualPegawaiSlot({
                                nama: quickPersonelQuery.trim(),
                                kategori: kat,
                              });
                              setQuickPersonelQuery('');
                              setQuickSearchFocused(false);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-[#0B5D3B] rounded-md hover:bg-[#09492E]"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            Tambah Manual &ldquo;{quickPersonelQuery.trim() || 'Personel Baru'}&rdquo;
                          </button>
                        </div>
                      ) : (
                        quickPersonelSuggestions.map((sug) => {
                          const kat: PersonelKategori =
                            sug.kategori || 'ASN_KEMENAG';
                          const katMeta = PERSONEL_KATEGORI_META[kat];
                          const isNonDukHistory =
                            sug.sumber !== 'duk' ||
                            Boolean(
                              sug.manualOverride || sug.manualOverrideKategori
                            ) ||
                            kat !== 'ASN_KEMENAG';
                          const isMenuOpen = openQuickCategoryMenuId === sug.id;
                          return (
                            <div
                              key={`qs-${sug.id}-${sug.nama}`}
                              className="px-3 py-2 hover:bg-slate-50 night:hover:bg-amber-500/15 dark:hover:bg-slate-800/60 transition-colors"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <button
                                  type="button"
                                  onMouseDown={(e) => e.preventDefault()}
                                  onClick={() => {
                                    setOpenQuickCategoryMenuId(null);
                                    handlePickPersonelFromQuickSearch(sug);
                                  }}
                                  className="min-w-0 flex-1 text-left focus:outline-none"
                                >
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="text-xs font-semibold st-text-primary">
                                      {sug.nama}
                                    </span>
                                    <span
                                      className={`inline-flex items-center px-1.5 py-0.5 text-[10px] font-semibold rounded border whitespace-nowrap ${katMeta.badgeClass}`}
                                    >
                                      {katMeta.label}
                                    </span>
                                  </div>
                                  <div className="text-[11px] st-text-secondary mt-0.5 line-clamp-1">
                                    {sug.jabatan && sug.jabatan !== '-'
                                      ? sug.jabatan
                                      : sug.unitKerja ||
                                        'Jabatan / instansi belum diisi'}
                                    {sug.unitKerja &&
                                      sug.jabatan &&
                                      !sug.jabatan
                                        .toLowerCase()
                                        .includes(sug.unitKerja.toLowerCase()) && (
                                        <span className="st-text-muted">
                                          {' '}
                                          · {sug.unitKerja}
                                        </span>
                                      )}
                                  </div>
                                  {sug.nip && sug.nip !== '-' && (
                                    <div className="text-[10.5px] font-mono-tabular st-text-muted">
                                      NIP: {sug.nip}
                                    </div>
                                  )}
                                </button>

                                {isNonDukHistory && (
                                  <div className="flex items-center gap-1 shrink-0">
                                    <PersonelCategoryTrigger
                                      compact
                                      preventBlurOnMouseDown
                                      isOpen={isMenuOpen}
                                      onToggle={() =>
                                        setOpenQuickCategoryMenuId((cur) =>
                                          cur === sug.id ? null : sug.id
                                        )
                                      }
                                    />
                                    <button
                                      type="button"
                                      onMouseDown={(e) => e.preventDefault()}
                                      onClick={() =>
                                        handleDeleteLocalPersonelHistory(sug)
                                      }
                                      title="Hapus dari riwayat lokal"
                                      aria-label={`Hapus ${sug.nama} dari riwayat lokal`}
                                      className="p-1 st-text-muted hover:text-red-600 dark:hover:text-red-400 rounded"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  </div>
                                )}
                              </div>

                              {isNonDukHistory && isMenuOpen && (
                                <PersonelCategoryMenu
                                  preventBlurOnMouseDown
                                  pegawai={sug}
                                  currentKategori={kat}
                                  onSelectCategory={(nextKat) =>
                                    handleChangePersonelCategory(sug, nextKat)
                                  }
                                  onClose={() =>
                                    setOpenQuickCategoryMenuId(null)
                                  }
                                />
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  )}
              </div>

              <div className="space-y-3">
                {surat.pegawaiList.length === 0 && (
                  <div className="border border-dashed st-border rounded-lg p-4 st-surface-muted text-center space-y-2.5">
                    <p className="text-xs st-text-secondary">
                      Belum ada pegawai dipilih. Cari lewat kolom di atas, buka direktori lengkap, unggah PDF surat dasar, atau isi manual.
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setDirTargetIndex(
                            surat.kriteria === 'sendiri' ? 0 : null
                          );
                          setDirModalOpen(true);
                        }}
                        className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0B5D3B] hover:bg-[#09492E] rounded-md transition-colors"
                      >
                        <Users className="w-3.5 h-3.5" />
                        Pilih dari Direktori
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAddManualPegawaiSlot()}
                        className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium st-text-primary st-surface border st-border rounded-md hover:opacity-90 transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Isi Manual
                      </button>
                    </div>
                  </div>
                )}
                {surat.pegawaiList.map((peg, idx) => {
                  const exampleSamples = [
                    {
                      nama: 'Contoh: PETRUS AMAT SUTADI, S.Pd., MM.',
                      nip: 'Contoh: 197307292000031001',
                      pangkat: 'Contoh: Pembina ( IV/a )',
                      jabatan:
                        'Contoh: Penyelenggara Katolik Kantor Kemenag Kab. Jember',
                    },
                    {
                      nama: 'Contoh: Saiful Ulum, SE',
                      nip: 'Contoh: 197006172005011004',
                      pangkat: 'Contoh: Penata Tk.I (III/d)',
                      jabatan:
                        'Contoh: Pembimbing Teknis Urusan Agama Kantor Kemenag Kab. Jember',
                    },
                    {
                      nama: 'Contoh: Linda Novalianasari, SE',
                      nip: 'Contoh: 198111252006042002',
                      pangkat: 'Contoh: Penata Tk.I (III/d)',
                      jabatan:
                        'Contoh: Pembimbing Teknis Urusan Agama Kantor Kemenag Kab. Jember',
                    },
                    {
                      nama: 'Contoh: Ahmad Hariyadi',
                      nip: 'Contoh: 198909132025211010',
                      pangkat: 'Contoh: V',
                      jabatan:
                        'Contoh: Pengadministrasi Perkantoran Kantor Kemenag Kab. Jember',
                    },
                  ];
                  const ph = exampleSamples[idx % exampleSamples.length];
                  const classifiedCard = classifyAndEnrichPersonel(
                    peg,
                    dukIndex,
                    peg.manualOverrideKategori ? peg.kategori : undefined
                  );
                  const cardKategori: PersonelKategori =
                    peg.kategori || classifiedCard.kategori || 'NON_KEMENAG';
                  const cardKatMeta = PERSONEL_KATEGORI_META[cardKategori];
                  const isOptionalNipPangkat = cardKategori !== 'ASN_KEMENAG';
                  const cardUnitInfo =
                    peg.unitKerja || classifiedCard.unitKerja || '';

                  const namaQuery = peg.nama.trim().toLowerCase();
                  const inlineSuggestions =
                    activeNamaSuggestIndex === idx && namaQuery.length >= 2
                      ? unifiedPersonelList
                          .filter(
                            (p) =>
                              p.nama.toLowerCase().includes(namaQuery) ||
                              p.nip.toLowerCase().includes(namaQuery) ||
                              (p.unitKerja || '')
                                .toLowerCase()
                                .includes(namaQuery)
                          )
                          .slice(0, 6)
                      : [];

                  return (
                    <div
                      key={peg.id}
                      className="border rounded-lg p-3.5 st-surface-muted space-y-2.5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-xs font-semibold st-text-secondary font-mono-tabular">
                              Pegawai {idx + 1}
                            </span>
                            <span
                              className={`inline-flex items-center px-1.5 py-0.5 text-[10px] font-semibold rounded border whitespace-nowrap ${cardKatMeta.badgeClass}`}
                            >
                              {cardKatMeta.label}
                            </span>
                          </div>
                          {(peg.jabatan || cardUnitInfo) && (
                            <div className="text-[11px] st-text-muted line-clamp-1">
                              {peg.jabatan && peg.jabatan !== '-'
                                ? peg.jabatan
                                : cardUnitInfo}
                              {cardUnitInfo &&
                                peg.jabatan &&
                                !peg.jabatan
                                  .toLowerCase()
                                  .includes(cardUnitInfo.toLowerCase()) &&
                                ` · ${cardUnitInfo}`}
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setDirTargetIndex(idx);
                              setDirModalOpen(true);
                            }}
                            className="text-xs font-medium text-[#0B5D3B] night:text-emerald-300 dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0"
                          >
                            Isi dari Direktori
                          </button>
                          <span className="st-text-muted" aria-hidden="true">
                            ·
                          </span>
                          <button
                            type="button"
                            onClick={() => handleSavePegawaiToDirectory(peg)}
                            title="Simpan personel ini ke memori personel lokal"
                            className="inline-flex items-center gap-1 text-xs font-medium st-text-secondary hover:text-slate-900 night:hover:text-amber-50 dark:hover:text-slate-100 whitespace-nowrap shrink-0"
                          >
                            <UserCheck className="w-3 h-3" />
                            Simpan
                          </button>
                          {surat.pegawaiList.length > minPegawaiAllowed && (
                            <button
                              type="button"
                              onClick={() => handleRemovePegawaiSlot(idx)}
                              className="p-1 st-text-muted hover:text-red-600 dark:hover:text-red-400 rounded transition-colors"
                              aria-label={`Hapus pegawai ${idx + 1}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Pilihan 3 Status Personel */}
                      <div>
                        <span className="block text-[10.5px] font-medium st-text-muted mb-1">
                          Status Kepegawaian / Instansi
                        </span>
                        <div className="grid grid-cols-3 gap-1">
                          {(
                            [
                              'ASN_KEMENAG',
                              'NON_ASN_KEMENAG',
                              'NON_KEMENAG',
                            ] as PersonelKategori[]
                          ).map((katOption) => {
                            const meta = PERSONEL_KATEGORI_META[katOption];
                            const selected = cardKategori === katOption;
                            return (
                              <button
                                key={katOption}
                                type="button"
                                onClick={() =>
                                  handleChangeCardKategori(idx, katOption)
                                }
                                className={`px-2 py-1 text-[10.5px] font-semibold rounded border text-center transition-colors truncate ${
                                  selected
                                    ? `${meta.badgeClass} ring-1 ring-current`
                                    : 'st-surface st-text-muted st-border hover:opacity-90'
                                }`}
                                title={meta.formLabel}
                              >
                                {meta.formLabel}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div className="sm:col-span-2 relative">
                          <label className="block text-[11px] font-medium st-text-secondary mb-0.5">
                            Nama Lengkap &amp; Gelar
                          </label>
                          <input
                            type="text"
                            value={peg.nama}
                            onFocus={() => setActiveNamaSuggestIndex(idx)}
                            onBlur={() => {
                              window.setTimeout(
                                () =>
                                  setActiveNamaSuggestIndex((cur) =>
                                    cur === idx ? null : cur
                                  ),
                                180
                              );
                            }}
                            onChange={(e) => {
                              updatePegawaiField(idx, 'nama', e.target.value);
                              setActiveNamaSuggestIndex(idx);
                            }}
                            placeholder={ph.nama}
                            className="w-full px-2.5 py-1.5 text-sm st-input border rounded-md focus:outline-none focus:ring-2 focus:ring-[#0B5D3B]/20 focus:border-[#0B5D3B]"
                          />
                          {inlineSuggestions.length > 0 && (
                            <div className="absolute left-0 right-0 z-20 mt-1 st-surface border st-border rounded-lg shadow-lg divide-y divide-slate-100 night:divide-amber-500/15 dark:divide-slate-700/70 max-h-52 overflow-y-auto">
                              {inlineSuggestions.map((sug) => {
                                const kat: PersonelKategori =
                                  sug.kategori || 'ASN_KEMENAG';
                                const katMeta = PERSONEL_KATEGORI_META[kat];
                                return (
                                  <button
                                    key={`isug-${sug.id}-${sug.nama}`}
                                    type="button"
                                    onMouseDown={(e) => e.preventDefault()}
                                    onClick={() => {
                                      setSurat((prev) => {
                                        const next = [...prev.pegawaiList];
                                        next[idx] = {
                                          ...sug,
                                          id: next[idx]?.id || sug.id,
                                        };
                                        return { ...prev, pegawaiList: next };
                                      });
                                      setActiveNamaSuggestIndex(null);
                                    }}
                                    className="w-full text-left px-3 py-2 hover:bg-slate-50 night:hover:bg-amber-500/15 dark:hover:bg-slate-800/60 transition-colors"
                                  >
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <span className="text-xs font-semibold st-text-primary">
                                        {sug.nama}
                                      </span>
                                      <span
                                        className={`inline-flex items-center px-1.5 py-0.5 text-[10px] font-semibold rounded border ${katMeta.badgeClass}`}
                                      >
                                        {katMeta.label}
                                      </span>
                                    </div>
                                    <div className="text-[11px] st-text-secondary mt-0.5 line-clamp-1">
                                      {sug.jabatan && sug.jabatan !== '-'
                                        ? sug.jabatan
                                        : sug.unitKerja || '-'}
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                        <div>
                          <label className="block text-[11px] font-medium st-text-secondary mb-0.5">
                            NIP / NI PPPK
                            {isOptionalNipPangkat && (
                              <span className="st-text-muted font-normal">
                                {' '}
                                (Opsional, default &quot;-&quot;)
                              </span>
                            )}
                          </label>
                          <input
                            type="text"
                            value={peg.nip}
                            onChange={(e) =>
                              updatePegawaiField(idx, 'nip', e.target.value)
                            }
                            onBlur={(e) => {
                              if (isOptionalNipPangkat && !e.target.value.trim()) {
                                updatePegawaiField(idx, 'nip', '-');
                              }
                            }}
                            placeholder={isOptionalNipPangkat ? '-' : ph.nip}
                            className="w-full px-2.5 py-1.5 text-sm font-mono-tabular st-input border rounded-md focus:outline-none focus:ring-2 focus:ring-[#0B5D3B]/20 focus:border-[#0B5D3B]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-medium st-text-secondary mb-0.5">
                            Pangkat / Golongan
                            {isOptionalNipPangkat && (
                              <span className="st-text-muted font-normal">
                                {' '}
                                (Opsional, default &quot;-&quot;)
                              </span>
                            )}
                          </label>
                          <input
                            type="text"
                            list="pangkat-presets-editor"
                            value={peg.pangkatGolongan}
                            onChange={(e) =>
                              updatePegawaiField(
                                idx,
                                'pangkatGolongan',
                                e.target.value
                              )
                            }
                            onBlur={(e) => {
                              if (isOptionalNipPangkat && !e.target.value.trim()) {
                                updatePegawaiField(idx, 'pangkatGolongan', '-');
                              }
                            }}
                            placeholder={
                              isOptionalNipPangkat ? '-' : ph.pangkat
                            }
                            className="w-full px-2.5 py-1.5 text-sm st-input border rounded-md focus:outline-none focus:ring-2 focus:ring-[#0B5D3B]/20 focus:border-[#0B5D3B]"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block text-[11px] font-medium st-text-secondary mb-0.5">
                            Jabatan / Asal Instansi
                          </label>
                          <input
                            type="text"
                            value={peg.jabatan}
                            onChange={(e) =>
                              updatePegawaiField(idx, 'jabatan', e.target.value)
                            }
                            placeholder={
                              isOptionalNipPangkat
                                ? 'Contoh: Guru MTs Swasta / Pramubakti / Pengurus BWI Kab. Jember'
                                : ph.jabatan
                            }
                            className="w-full px-2.5 py-1.5 text-sm st-input border rounded-md focus:outline-none focus:ring-2 focus:ring-[#0B5D3B]/20 focus:border-[#0B5D3B]"
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {canAddMorePegawai && (
                <button
                  type="button"
                  onClick={handleAddPegawaiSlot}
                  className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 text-xs font-semibold text-[#0B5D3B] night:text-emerald-300 dark:text-emerald-300 bg-emerald-50/80 night:bg-emerald-500/16 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-950/70 border border-dashed border-emerald-300 dark:border-emerald-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  Tambah Pegawai yang Berangkat
                  {surat.kriteria === 'tiga_orang' ? ' (Maks. 3 Orang)' : ''}
                </button>
              )}

              <datalist id="pangkat-presets-editor">
                {PANGKAT_GOLONGAN_PRESETS.map((pg) => (
                  <option key={pg} value={pg} />
                ))}
              </datalist>
            </div>

            <hr className="st-border" />

            {/* 5. PENGATURAN PENOMORAN SRIKANDI, KOP & PENANDATANGAN */}
            <div>
              <button
                type="button"
                onClick={() => setShowAdvanced((v) => !v)}
                className="w-full flex items-center justify-between py-1 text-xs font-semibold st-text-primary"
              >
                <span>5. Pengaturan Srikandi, Kop Surat & Penandatangan</span>
                {showAdvanced ? (
                  <ChevronUp className="w-4 h-4 st-text-muted" />
                ) : (
                  <ChevronDown className="w-4 h-4 st-text-muted" />
                )}
              </button>

              {showAdvanced && (
                <div className="mt-3 space-y-3 pt-2">
                  <div className="p-3 st-surface-muted border rounded-lg">
                    <label className="flex items-start gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={surat.modeSrikandi}
                        onChange={(e) =>
                          setSurat((prev) => ({
                            ...prev,
                            modeSrikandi: e.target.checked,
                          }))
                        }
                        className="mt-0.5 rounded border-slate-300 night:border-amber-500/30 dark:border-slate-600 text-[#0B5D3B] focus:ring-[#0B5D3B]"
                      />
                      <div>
                        <div className="text-xs font-semibold st-text-primary">
                          Gunakan Variabel Template Srikandi
                        </div>
                        <div className="text-[11px] st-text-secondary mt-0.5">
                          Menampilkan{' '}
                          <span className="font-mono-tabular">${'{nomor_naskah}'}</span>,{' '}
                          <span className="font-mono-tabular">${'{tanggal_naskah}'}</span>,{' '}
                          <span className="font-mono-tabular">${'{ttd_pengirim}'}</span>, dan{' '}
                          <span className="font-mono-tabular">${'{nama_pengirim}'}</span>{' '}
                          sesuai contoh PDF Srikandi.
                        </div>
                      </div>
                    </label>
                  </div>

                  {!surat.modeSrikandi && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium st-text-secondary mb-1">
                          Nomor Surat Tugas
                        </label>
                        <input
                          type="text"
                          value={surat.nomorSurat}
                          onChange={(e) =>
                            setSurat((prev) => ({
                              ...prev,
                              nomorSurat: e.target.value,
                            }))
                          }
                          placeholder="B-1024/Kk.13.32.01/KP.01/11/2026"
                          className="w-full px-3 py-2 text-xs font-mono-tabular st-input border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B5D3B]/20 focus:border-[#0B5D3B]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium st-text-secondary mb-1">
                          Tanggal Surat Tugas
                        </label>
                        <input
                          type="date"
                          value={surat.tanggalNaskah}
                          onChange={(e) =>
                            setSurat((prev) => ({
                              ...prev,
                              tanggalNaskah: e.target.value,
                            }))
                          }
                          className="w-full px-3 py-2 text-xs font-mono-tabular st-input border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B5D3B]/20 focus:border-[#0B5D3B]"
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-medium st-text-secondary mb-1">
                      Varian Kontak Kop Surat
                    </label>
                    <select
                      value={surat.kopVarian === 'manual' ? 'manual' : 'whatsapp'}
                      onChange={(e) => {
                        const nextVarian = e.target.value as KopVarianId;
                        setSurat((prev) => ({
                          ...prev,
                          kopVarian: nextVarian,
                          kopCustomKontak: prev.kopCustomKontak || 'WhatsApp Center: 0811 365 6262',
                          kopCustomEmail: prev.kopCustomEmail || 'Website: jember.kemenag.go.id; E-mail: kemenagjember@gmail.com',
                        }));
                      }}
                      className="w-full px-3 py-2 text-xs st-input border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B5D3B]/20 focus:border-[#0B5D3B]"
                    >
                      {Object.values(KOP_VARIAN_OPTIONS).map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label}
                        </option>
                      ))}
                    </select>

                    {surat.kopVarian === 'manual' && (
                      <div className="mt-2.5 p-3 rounded-lg border border-emerald-200/80 dark:border-emerald-800/40 bg-emerald-50/40 night:bg-emerald-950/20 dark:bg-emerald-950/30 space-y-2.5">
                        <div className="flex items-center justify-between text-[11px] font-semibold text-[#0B5D3B] night:text-emerald-300 dark:text-emerald-300">
                          <span>Pengaturan Kontak Manual Kop Surat:</span>
                          <button
                            type="button"
                            onClick={() =>
                              setSurat((prev) => ({
                                ...prev,
                                kopCustomKontak: 'WhatsApp Center: 0811 365 6262',
                                kopCustomEmail: 'Website: jember.kemenag.go.id; E-mail: kemenagjember@gmail.com',
                                kopCustomText: 'WhatsApp Center: 0811 365 6262\nWebsite: jember.kemenag.go.id; E-mail: kemenagjember@gmail.com',
                              }))
                            }
                            className="text-[10px] text-slate-500 hover:text-emerald-700 dark:hover:text-emerald-300 underline font-normal"
                          >
                            Reset Default
                          </button>
                        </div>
                        <div>
                          <label className="block text-[11px] font-medium st-text-secondary mb-1">
                            Baris Kontak 1 (WhatsApp / Telepon)
                          </label>
                          <input
                            type="text"
                            value={surat.kopCustomKontak ?? 'WhatsApp Center: 0811 365 6262'}
                            onChange={(e) => {
                              const val = e.target.value;
                              setSurat((prev) => ({
                                ...prev,
                                kopCustomKontak: val,
                                kopCustomText: `${val}\n${prev.kopCustomEmail ?? 'Website: jember.kemenag.go.id; E-mail: kemenagjember@gmail.com'}`,
                              }));
                            }}
                            placeholder="WhatsApp Center: 0811 365 6262"
                            className="w-full px-3 py-1.5 text-xs st-input border rounded-md focus:outline-none focus:ring-2 focus:ring-[#0B5D3B]/20 focus:border-[#0B5D3B]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-medium st-text-secondary mb-1">
                            Baris Website / E-mail
                          </label>
                          <input
                            type="text"
                            value={surat.kopCustomEmail ?? 'Website: jember.kemenag.go.id; E-mail: kemenagjember@gmail.com'}
                            onChange={(e) => {
                              const val = e.target.value;
                              setSurat((prev) => ({
                                ...prev,
                                kopCustomEmail: val,
                                kopCustomText: `${prev.kopCustomKontak ?? 'WhatsApp Center: 0811 365 6262'}\n${val}`,
                              }));
                            }}
                            placeholder="Website: jember.kemenag.go.id; E-mail: kemenagjember@gmail.com"
                            className="w-full px-3 py-1.5 text-xs st-input border rounded-md focus:outline-none focus:ring-2 focus:ring-[#0B5D3B]/20 focus:border-[#0B5D3B]"
                          />
                        </div>
                        <p className="text-[10.5px] st-text-muted italic leading-tight">
                          Perubahan teks di atas langsung diterapkan pada kop surat di pratinjau dan hasil unduh (.docx / .pdf).
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium st-text-secondary mb-1">
                        Jabatan Penandatangan
                      </label>
                      <input
                        type="text"
                        value={surat.jabatanPenandatangan}
                        onChange={(e) =>
                          setSurat((prev) => ({
                            ...prev,
                            jabatanPenandatangan: e.target.value,
                          }))
                        }
                        placeholder="Kepala Kantor"
                        className="w-full px-3 py-2 text-sm st-input border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B5D3B]/20 focus:border-[#0B5D3B]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium st-text-secondary mb-1">
                        Nama Penandatangan (Non-Srikandi)
                      </label>
                      <input
                        type="text"
                        value={surat.namaPenandatangan}
                        onChange={(e) =>
                          setSurat((prev) => ({
                            ...prev,
                            namaPenandatangan: e.target.value,
                          }))
                        }
                        placeholder="Dr. SANTOSO, S.Ag, M.Pd."
                        className="w-full px-3 py-2 text-sm st-input border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B5D3B]/20 focus:border-[#0B5D3B]"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* EDITOR ACTION FOOTER */}
            <div
              className={`relative z-20 overflow-visible pt-3 border-t st-border ${
                isMobileLayout
                  ? 'flex flex-col sm:grid sm:grid-cols-3 gap-2'
                  : 'flex flex-wrap items-center justify-between gap-2.5'
              }`}
            >
              <button
                type="button"
                onClick={handleSaveToDraft}
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold st-text-primary st-surface border rounded-lg hover:bg-slate-50 night:hover:bg-amber-500/18 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
              >
                <Save className="w-3.5 h-3.5 text-[#0B5D3B] night:text-emerald-300 dark:text-emerald-400" />
                Simpan ke Draft
              </button>
              <button
                type="button"
                onClick={() => handleOpenSpd(surat)}
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-amber-900 night:text-amber-200 dark:text-amber-200 bg-amber-50 night:bg-amber-500/18 dark:bg-amber-950/60 border border-amber-300/80 dark:border-amber-700/60 rounded-lg hover:bg-amber-100 dark:hover:bg-amber-900/40 transition-colors whitespace-nowrap shrink-0"
                title="Buat SPD (Surat Perjalanan Dinas) dari Surat Tugas ini"
              >
                <Briefcase className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
                Buat SPD
              </button>
              <DownloadSplitButton
                exportingFormat={exportingFormat}
                modeSrikandi={surat.modeSrikandi}
                menuPlacement="top"
                fullWidth={isMobileLayout}
                onExport={(format) => void handleExportSurat(format)}
              />
            </div>
          </div>
        </section>

        {/* RIGHT PANE: LIVE A4 PREVIEW CANVAS */}
        <section
          className={`flex flex-col print-only-container ${
            !isMobileLayout
              ? 'lg-glass-card rounded-3xl overflow-hidden lg:h-[calc(100vh-5.75rem)] flex'
              : mobilePane === 'preview'
                ? 'flex flex-1 min-w-0 mx-2 mb-2 lg-glass-card rounded-3xl overflow-hidden'
                : 'hidden'
          }`}
        >
          {/* WORKSPACE TOOLBAR */}
          <div
            className={`no-print relative z-30 overflow-visible border-b st-border bg-white/40 night:bg-[#2a1a0e]/45 dark:bg-slate-900/40 backdrop-blur-md ${
              isMobileLayout
                ? 'px-3 py-2.5 flex flex-col gap-2 w-full'
                : 'px-5 py-2.5 flex flex-wrap items-center justify-between gap-2.5'
            }`}
          >
            <div
              className={
                isMobileLayout
                  ? 'w-full space-y-1'
                  : 'flex flex-wrap items-center gap-1.5 max-w-full'
              }
            >
              <span className="block text-[11px] sm:text-xs font-medium st-text-muted whitespace-nowrap shrink-0">
                Muat Contoh:
              </span>
              <div
                className={
                  isMobileLayout
                    ? 'grid grid-cols-3 gap-1.5 w-full'
                    : 'flex flex-wrap items-center gap-1.5'
                }
              >
                <button
                  type="button"
                  onClick={() => handleLoadSample('sendiri')}
                  className="min-h-[38px] px-2 sm:px-2.5 py-1.5 text-xs font-medium st-text-secondary st-surface-muted hover:opacity-90 rounded-md transition-colors whitespace-nowrap text-center"
                >
                  1 Orang
                </button>
                <button
                  type="button"
                  onClick={() => handleLoadSample('tiga_orang')}
                  className="min-h-[38px] px-2 sm:px-2.5 py-1.5 text-xs font-medium st-text-secondary st-surface-muted hover:opacity-90 rounded-md transition-colors whitespace-nowrap text-center"
                >
                  2-3 Orang
                </button>
                <button
                  type="button"
                  onClick={() => handleLoadSample('terlampir')}
                  className="min-h-[38px] px-2 sm:px-2.5 py-1.5 text-xs font-medium st-text-secondary st-surface-muted hover:opacity-90 rounded-md transition-colors whitespace-nowrap text-center"
                >
                  &gt; 3 Terlampir
                </button>
              </div>
            </div>

            <div
              className={
                isMobileLayout
                  ? 'flex flex-col gap-2 w-full overflow-visible'
                  : 'flex flex-wrap items-center gap-2 overflow-visible'
              }
            >
              <div
                className={
                  isMobileLayout
                    ? 'grid grid-cols-3 gap-1 w-full p-0.5 st-surface-muted rounded-lg border'
                    : 'flex items-center gap-1 p-0.5 st-surface-muted rounded-md border'
                }
              >
                {[0.7, 0.85, 1].map((z) => (
                  <button
                    key={z}
                    type="button"
                    onClick={() => setZoom(z)}
                    className={`min-h-[34px] sm:min-h-0 px-2 py-1 text-xs font-mono-tabular rounded transition-colors text-center ${
                      zoom === z
                        ? 'st-surface st-text-primary shadow-xs font-medium'
                        : 'st-text-muted hover:text-slate-900 night:hover:text-amber-50 dark:hover:text-slate-100'
                    }`}
                  >
                    {Math.round(z * 100)}%
                  </button>
                ))}
              </div>

              <div
                className={
                  isMobileLayout
                    ? 'flex flex-col sm:grid sm:grid-cols-3 gap-2 w-full overflow-visible'
                    : 'flex flex-wrap items-center gap-2 overflow-visible'
                }
              >
                <button
                  type="button"
                  onClick={handleSaveToDraft}
                  className="min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-medium st-text-primary st-surface border rounded-lg hover:bg-slate-50 night:hover:bg-amber-500/18 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                >
                  <Save className="w-3.5 h-3.5 text-[#0B5D3B] night:text-emerald-300 dark:text-emerald-400 shrink-0" />
                  <span className="truncate">Simpan ke Draft</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleOpenSpd(surat)}
                  className="min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-medium text-amber-900 night:text-amber-200 dark:text-amber-200 bg-amber-50 night:bg-amber-500/18 dark:bg-amber-950/60 border border-amber-300/80 dark:border-amber-700/60 rounded-lg hover:bg-amber-100 dark:hover:bg-amber-900/40 transition-colors whitespace-nowrap shrink-0"
                  title="Buat SPD (Surat Perjalanan Dinas) dari Surat Tugas ini"
                >
                  <Briefcase className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400 shrink-0" />
                  <span className="truncate">Buat SPD</span>
                </button>

                <DownloadSplitButton
                  exportingFormat={exportingFormat}
                  modeSrikandi={surat.modeSrikandi}
                  menuPlacement="bottom"
                  fullWidth={isMobileLayout}
                  onExport={(format) => void handleExportSurat(format)}
                />
              </div>
            </div>
          </div>

          {/* A4 DOCUMENT VIEWPORT */}
          <div
            className={`relative z-0 flex-1 overflow-auto ${
              isMobileLayout ? 'p-2.5 sm:p-3' : 'p-6 sm:p-8'
            } flex justify-center items-start print-only-container`}
          >
            <SuratPreview
              data={surat}
              zoom={zoom}
              fitToContainer
            />
          </div>
        </section>

        {/* MOBILE BOTTOM STICKY BAR */}
        {isMobileLayout && (
          <nav
            aria-label="Navigasi editor surat"
            className="no-print sticky bottom-2 z-30 mt-auto mx-2 mb-2 lg-glass-header rounded-2xl px-2 py-1.5 grid grid-cols-2 gap-2"
          >
            <button
              type="button"
              onClick={() => setMobilePane('form')}
              className={`min-h-[42px] inline-flex items-center justify-center gap-1.5 px-2 py-2 text-xs font-semibold rounded-xl transition-all whitespace-nowrap ${
                mobilePane === 'form'
                  ? 'lg-nav-active'
                  : 'st-surface-muted st-text-secondary border st-border'
              }`}
            >
              <FilePenLine className="w-4 h-4 shrink-0" />
              <span>1. Isi Data Surat</span>
            </button>
            <button
              type="button"
              onClick={() => setMobilePane('preview')}
              className={`min-h-[42px] inline-flex items-center justify-center gap-1.5 px-2 py-2 text-xs font-semibold rounded-xl transition-all whitespace-nowrap ${
                mobilePane === 'preview'
                  ? 'lg-nav-active'
                  : 'st-surface-muted st-text-secondary border st-border'
              }`}
            >
              <Eye className="w-4 h-4 shrink-0" />
              <span>2. Pratinjau &amp; Unduh</span>
            </button>
          </nav>
        )}
      </main>
      </div>

      {/* DIRECTORY PICKER MODAL */}
      <PegawaiDirectoryModal
        isOpen={dirModalOpen}
        directory={unifiedPersonelList}
        multiSelect={
          dirForceMulti ||
          (dirTargetIndex === null && surat.kriteria !== 'sendiri')
        }
        alreadySelectedNips={surat.pegawaiList.map((p) => p.nip)}
        alreadySelectedNames={surat.pegawaiList.map((p) => p.nama)}
        onClose={() => {
          setDirModalOpen(false);
          setDirTargetIndex(null);
          setDirForceMulti(false);
        }}
        onSelectSingle={(peg) => {
          if (dirTargetIndex !== null) {
            handleSelectSingleFromDir(peg);
          } else {
            // Single mode directly from top button
            setSurat((prev) => ({
              ...prev,
              pegawaiList: [{ ...peg, id: prev.pegawaiList[0]?.id || peg.id }],
            }));
          }
        }}
        onSelectMultiple={handleSelectMultipleFromDir}
        onChangeCategory={handleChangePersonelCategory}
        onDeleteLocalHistory={handleDeleteLocalPersonelHistory}
        onRequestManualAdd={(prefillNama, defaultKategori) => {
          handleAddManualPegawaiSlot({
            nama: prefillNama,
            kategori: defaultKategori,
          });
        }}
      />

      {/* 2-STEP CONFIRMATION MODAL FOR PROMOTING PERSONEL TO ASN KEMENAG */}
      <ConfirmAsnCategoryModal
        pegawai={pendingAsnConfirm?.pegawai || null}
        onConfirmAsn={(peg) => {
          const cardIdx = pendingAsnConfirm?.cardIndex;
          applyPersonelCategoryChange(peg, 'ASN_KEMENAG', {
            cardIndex: cardIdx,
            toastText: 'Status berhasil diubah menjadi ASN Kemenag.',
          });
          setPendingAsnConfirm(null);
        }}
        onCancel={() => setPendingAsnConfirm(null)}
      />

      {/* PRE-DOWNLOAD CONFIRMATION & AUTO-SAVE TO GOOGLE SPREADSHEET MODAL */}
      <ConfirmDownloadSheetsModal
        isOpen={downloadConfirmModal !== null}
        format={downloadConfirmModal?.format || 'docx'}
        namaKegiatan={surat.namaKegiatan}
        targetYear={getTargetYearForSurat(surat)}
        isBusy={Boolean(downloadConfirmModal?.isBusy)}
        errorMessage={downloadConfirmModal?.errorMessage || null}
        onConfirmSaveAndDownload={() => void handleConfirmSaveAndDownload()}
        onForceDownloadOnly={() => void handleForceDownloadOnly()}
        onCancel={() => {
          if (!downloadConfirmModal?.isBusy) {
            setDownloadConfirmModal(null);
          }
        }}
      />

      {/* DUPLICATE SURAT WARNING MODAL */}
      <DuplicateSuratWarningModal
        isOpen={duplicateWarning !== null}
        format={duplicateWarning?.format || 'docx'}
        waktuInputSebelumnya={
          duplicateWarning?.match.row.waktuInput || ''
        }
        rowNumber={duplicateWarning?.match.row.rowNumber || 0}
        targetYear={
          duplicateWarning?.targetYear || String(new Date().getFullYear())
        }
        namaKegiatan={duplicateWarning?.draft.namaKegiatan || ''}
        existingIdSurat={duplicateWarning?.match.row.idSurat || ''}
        existingPegawai={
          duplicateWarning?.match.row.daftarPegawaiRingkas || ''
        }
        matchedBy={duplicateWarning?.match.matchedBy || 'fingerprint'}
        source={duplicateWarning?.match.source || 'sheets'}
        busyAction={duplicateBusyAction}
        errorMessage={duplicateError}
        onDownloadOnly={() => void handleDuplicateDownloadOnly()}
        onOverwriteOld={() => void handleDuplicateOverwriteOld()}
        onSaveAsNew={() => void handleDuplicateSaveAsNew()}
        onCancel={() => {
          if (duplicateBusyAction === null) {
            setDuplicateWarning(null);
            setDuplicateError(null);
          }
        }}
      />

      {/* CONFLICT SCHEDULE WARNING MODAL (ANTI SPJ GANDA) */}
      <ConflictWarningModal
        isOpen={scheduleConflicts.length > 0}
        conflicts={scheduleConflicts}
        onProceed={() => {
          const act = pendingProceedAction;
          setScheduleConflicts([]);
          setPendingProceedAction(null);
          act?.();
        }}
        onCancel={() => {
          setScheduleConflicts([]);
          setPendingProceedAction(null);
        }}
      />

      {/* SPD ALREADY EXISTS CHOICE MODAL */}
      <SpdAlreadyExistsModal
        isOpen={spdExistsModal !== null}
        surat={spdExistsModal?.surat || null}
        record={spdExistsModal?.record || null}
        busyFormat={spdRedownloadBusy}
        onRedownloadDocx={(rec) => void handleRedownloadSpdDocx(rec)}
        onRedownloadPdf={(rec) => void handleRedownloadSpdPdf(rec)}
        onEditRegenerate={(rec) => {
          const target = spdExistsModal?.surat || null;
          setSpdExistsModal(null);
          if (target) {
            setSpdEditInitialData(rec.spd);
            setSpdModalSurat(target);
          }
        }}
        onCancel={() => setSpdExistsModal(null)}
      />

      {/* SPD GENERATOR MODAL */}
      {spdModalSurat && (
        <SpdGeneratorModal
          isOpen={spdModalSurat !== null}
          surat={spdModalSurat}
          initialSpdData={spdEditInitialData}
          overlapInfos={spdModalOverlapInfos}
          onClose={() => {
            setSpdModalSurat(null);
            setSpdEditInitialData(null);
          }}
          onAutoSyncSpd={handleAutoSyncSpd}
          onSpdExported={(exportedSpd, format) =>
            handleSpdExported(spdModalSurat, exportedSpd, format)
          }
          showToast={showToast}
        />
      )}

      {/* OFFSCREEN SPD HOST FOR DIRECT PDF RE-DOWNLOAD WITHOUT GOOGLE SHEETS WRITE */}
      {directSpdPdfTarget && (
        <div
          id="spd-redownload-pdf-host"
          aria-hidden="true"
          className="fixed -left-[100000px] top-0 pointer-events-none opacity-0 no-print"
        >
          {(directSpdPdfTarget.formatMode === 'per_file'
            ? directSpdPdfTarget.pegawaiList.length > 0
              ? directSpdPdfTarget.pegawaiList
              : [{ id: '1', nama: '-', nip: '-', pangkatGolongan: '-', jabatan: '-' }]
            : [
                directSpdPdfTarget.pegawaiList[0] || {
                  id: '1',
                  nama: '-',
                  nip: '-',
                  pangkatGolongan: '-',
                  jabatan: '-',
                },
              ]
          ).map((pegTarget, idx) => (
            <SpdPagePair
              key={`spd-redl-${pegTarget.id || idx}-${idx}`}
              formData={directSpdPdfTarget}
              pegawaiTarget={pegTarget}
              followers={
                directSpdPdfTarget.formatMode === 'gabung'
                  ? directSpdPdfTarget.pegawaiList.slice(1)
                  : []
              }
              isExportHost
            />
          ))}
        </div>
      )}

      {/* OFFSCREEN SURAT PREVIEW HOST FOR DIRECT PDF DOWNLOAD FROM TRACKING SHEETS */}
      {directPdfTarget && (
        <div
          aria-hidden="true"
          className="fixed -left-[100000px] top-0 pointer-events-none opacity-0 no-print"
          style={{ width: '210mm' }}
        >
          <SuratPreview
            data={directPdfTarget}
            zoom={1}
            fitToContainer={false}
            paperId="tracking-surat-preview-paper"
          />
        </div>
      )}
      </div>
      <ThemeCursor themeMode={themeMode} enabled={customCursorEnabled} />
    </div>
  );
}

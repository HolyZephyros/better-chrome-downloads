// İndirilenler / Downloads - Chrome GM3 Popup & Full-Tab UI

(() => {
  const params = new URLSearchParams(window.location.search);
  const isTabMode = params.get('mode') === 'tab';
  const modeClass = isTabMode ? 'mode-tab' : 'mode-popup';
  document.documentElement.classList.add(modeClass);
  document.body.classList.add(modeClass);

  const PROJECTION_KEY = 'downloads_projection';
  const POPUP_LIMIT = 80;
  const TAB_PAGE_SIZE = 100;

  const DEFAULT_SETTINGS = {
    hideNativeBubble: true,
    openPopupOnComplete: true,
    showBadge: true,
    notifyOnComplete: false,
    notifyOnError: true,
    redirectDownloadsPage: false,
    theme: 'system',
    resolvedLight: false
  };

  const SAFE_DANGER_TYPES = new Set([
    'safe',
    'accepted',
    'allowlistedByPolicy',
    'deepScannedSafe'
  ]);

  const WAITING_DANGER_TYPES = new Set([
    'asyncScanning',
    'asyncLocalPasswordScanning'
  ]);

  const BLOCKED_DANGER_TYPES = new Set([
    'blockedTooLarge',
    'sensitiveContentBlock',
    'blockedScanFailed',
    'forceSaveToGdrive',
    'forceSaveToGDrive',
    'forceSaveToOnedrive',
    'forceSaveToOneDrive'
  ]);

  const BLOCKED_DANGER_ERRORS = new Set([
    'FILE_BLOCKED',
    'FILE_SECURITY_CHECK_FAILED',
    'FILE_VIRUS_INFECTED'
  ]);

  const CATEGORY_EXTS = {
    archive: new Set(['zip', 'rar', '7z', 'tar', 'gz', 'bz2', 'xz', 'iso', 'cab', 'tgz', 'zst']),
    app: new Set(['exe', 'msi', 'msix', 'appx', 'bat', 'cmd', 'ps1', 'sh', 'apk', 'dmg', 'deb', 'rpm', 'appimage', 'jar']),
    media: new Set(['mp4', 'mkv', 'webm', 'avi', 'mov', 'wmv', 'flv', 'm4v', 'ts', 'mp3', 'flac', 'wav', 'ogg', 'm4a', 'aac', 'opus']),
    image: new Set(['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'ico', 'bmp', 'avif', 'tiff', 'heic', 'psd']),
    doc: new Set(['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt', 'rtf', 'csv', 'md', 'json', 'xml', 'html', 'htm', 'epub', 'sql', 'log'])
  };

  const MIME_ARCHIVE = new Set([
    'application/zip',
    'application/x-zip-compressed',
    'application/x-rar-compressed',
    'application/vnd.rar',
    'application/x-7z-compressed',
    'application/gzip',
    'application/x-gzip',
    'application/x-tar',
    'application/x-bzip2',
    'application/x-xz',
    'application/x-iso9660-image'
  ]);

  const MIME_APP = new Set([
    'application/x-msdownload',
    'application/x-msi',
    'application/x-msdos-program',
    'application/vnd.microsoft.portable-executable',
    'application/vnd.android.package-archive',
    'application/x-apple-diskimage',
    'application/vnd.debian.binary-package',
    'application/x-rpm',
    'application/java-archive',
    'application/x-executable',
    'application/x-sh'
  ]);

  const MIME_DOC = new Set([
    'application/pdf',
    'application/json',
    'application/xml',
    'application/rtf',
    'application/msword',
    'application/epub+zip',
    'application/vnd.ms-excel',
    'application/vnd.ms-powerpoint'
  ]);

  const ICONS = {
    link: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.9 12c0-1.71 1.39-3.1 3.1-3.1h4V7H7c-2.76 0-5 2.24-5 5s2.24 5 5 5h4v-1.9H7c-1.71 0-3.1-1.39-3.1-3.1zM8 13h8v-2H8v2zm9-6h-4v1.9h4c1.71 0 3.1 1.39 3.1 3.1s-1.39 3.1-3.1 3.1h-4V17h4c2.76 0 5-2.24 5-5s-2.24-5-5-5z"/></svg>`,
    check: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>`,
    folder: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6h-8l-2-2H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2zm0 12H4V8h16v10z"/></svg>`,
    pause: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>`,
    play: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>`,
    retry: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.65 6.35A7.958 7.958 0 0 0 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08A5.99 5.99 0 0 1 12 18c-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z"/></svg>`,
    close: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>`,
    more: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z"/></svg>`,
    warning: `<svg class="dl-subline-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z"/></svg>`,
    error: `<svg class="dl-subline-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/></svg>`,
    file: `<svg class="dl-fallback-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"/></svg>`
  };

  const ERROR_I18N_KEYS = {
    USER_CANCELED: 'errUserCanceled',
    USER_SHUTDOWN: 'errUserShutdown',
    NETWORK_FAILED: 'errNetworkFailed',
    NETWORK_TIMEOUT: 'errNetworkTimeout',
    NETWORK_DISCONNECTED: 'errNetworkDisconnected',
    NETWORK_SERVER_DOWN: 'errNetworkServerDown',
    SERVER_FAILED: 'errServerFailed',
    SERVER_NO_RANGE: 'errServerNoRange',
    SERVER_BAD_CONTENT: 'errServerBadContent',
    SERVER_UNAUTHORIZED: 'errServerUnauthorized',
    SERVER_FORBIDDEN: 'errServerForbidden',
    FILE_NO_SPACE: 'errFileNoSpace',
    FILE_ACCESS_DENIED: 'errFileAccessDenied',
    FILE_BLOCKED: 'errFileBlocked',
    FILE_SECURITY_CHECK_FAILED: 'errFileSecurityCheckFailed',
    FILE_VIRUS_INFECTED: 'errFileVirusInfected'
  };

  function getUiLocale() {
    try {
      return chrome.i18n.getUILanguage() || 'tr-TR';
    } catch {
      return 'tr-TR';
    }
  }

  const UI_LOCALE = getUiLocale();
  const DECIMAL_FMT = (() => {
    try {
      return new Intl.NumberFormat(UI_LOCALE, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    } catch {
      return null;
    }
  })();

  function t(key, subs) {
    try {
      const normalizedSubs = Array.isArray(subs)
        ? subs.map((s) => String(s))
        : (subs !== undefined ? String(subs) : undefined);
      const msg = chrome.i18n.getMessage(key, normalizedSubs);
      return msg || key;
    } catch {
      return key;
    }
  }

  function applyStaticI18n() {
    document.documentElement.lang = UI_LOCALE.split('-')[0] || 'en';
    const bidiDir = (chrome.i18n && chrome.i18n.getMessage('@@bidi_dir')) || (/^(ar|he|fa|ur)\b/i.test(UI_LOCALE) ? 'rtl' : 'ltr');
    document.documentElement.dir = bidiDir;
    document.title = t('tabTitle');

    for (const node of document.querySelectorAll('[data-i18n]')) {
      const key = node.dataset.i18n;
      if (key) node.textContent = t(key);
    }
    for (const node of document.querySelectorAll('[data-i18n-title]')) {
      const key = node.dataset.i18nTitle;
      if (key) {
        const val = t(key);
        node.title = val;
        node.setAttribute('aria-label', val);
      }
    }
    for (const node of document.querySelectorAll('[data-i18n-placeholder]')) {
      const key = node.dataset.i18nPlaceholder;
      if (key) node.placeholder = t(key);
    }
  }

  const el = {
    popupHeader: document.getElementById('popupHeader'),
    bubbleLiveSub: document.getElementById('bubbleLiveSub'),
    btnTogglePopupSearch: document.getElementById('btnTogglePopupSearch'),
    btnPopupNewDl: document.getElementById('btnPopupNewDl'),
    btnPopupMore: document.getElementById('btnPopupMore'),
    btnPopupClose: document.getElementById('btnPopupClose'),

    tabHeader: document.getElementById('tabHeader'),
    tabSearchInput: document.getElementById('tabSearchInput'),
    btnClearTabSearch: document.getElementById('btnClearTabSearch'),
    btnTabNewDl: document.getElementById('btnTabNewDl'),
    btnTabSelect: document.getElementById('btnTabSelect'),
    btnTabFolder: document.getElementById('btnTabFolder'),
    btnTabMore: document.getElementById('btnTabMore'),

    activeBulkBar: document.getElementById('activeBulkBar'),
    activeBulkLabel: document.getElementById('activeBulkLabel'),
    btnPauseAll: document.getElementById('btnPauseAll'),
    btnResumeAll: document.getElementById('btnResumeAll'),
    btnCancelAll: document.getElementById('btnCancelAll'),

    selectBar: document.getElementById('selectBar'),
    selectCountLabel: document.getElementById('selectCountLabel'),
    btnSelectAll: document.getElementById('btnSelectAll'),
    btnCopySelected: document.getElementById('btnCopySelected'),
    btnExportSelected: document.getElementById('btnExportSelected'),
    btnRemoveSelected: document.getElementById('btnRemoveSelected'),
    btnExitSelect: document.getElementById('btnExitSelect'),

    filterSection: document.getElementById('filterSection'),
    popupSearchInput: document.getElementById('popupSearchInput'),
    btnClearPopupSearch: document.getElementById('btnClearPopupSearch'),
    categoryBar: document.getElementById('categoryBar'),
    statsLabel: document.getElementById('statsLabel'),
    sortSelect: document.getElementById('sortSelect'),

    newDownloadDrawer: document.getElementById('newDownloadDrawer'),
    btnCloseNewDl: document.getElementById('btnCloseNewDl'),
    newDlUrls: document.getElementById('newDlUrls'),
    newDlFilename: document.getElementById('newDlFilename'),
    btnStartNewDl: document.getElementById('btnStartNewDl'),

    mainViewport: document.getElementById('mainViewport'),
    downloadsList: document.getElementById('downloadsList'),
    loadMoreWrap: document.getElementById('loadMoreWrap'),
    btnLoadMore: document.getElementById('btnLoadMore'),
    btnPopupMoreHint: document.getElementById('btnPopupMoreHint'),
    emptyState: document.getElementById('emptyState'),
    emptyTitle: document.getElementById('emptyTitle'),
    popupFooter: document.getElementById('popupFooter'),
    btnShowAllHistory: document.getElementById('btnShowAllHistory'),

    globalMenu: document.getElementById('globalMenu'),
    menuItemToggleSelect: document.getElementById('menuItemToggleSelect'),
    itemMenu: document.getElementById('itemMenu'),
    itemMenuActiveHr: document.getElementById('itemMenuActiveHr'),
    itemMenuDirectUrl: document.getElementById('itemMenuDirectUrl'),

    confirmDialog: document.getElementById('confirmDialog'),
    confirmDialogTitle: document.getElementById('confirmDialogTitle'),
    confirmDialogDesc: document.getElementById('confirmDialogDesc'),
    btnCancelConfirm: document.getElementById('btnCancelConfirm'),
    btnSubmitConfirm: document.getElementById('btnSubmitConfirm'),

    settingsModal: document.getElementById('settingsModal'),
    btnCloseSettings: document.getElementById('btnCloseSettings'),
    chkHideNative: document.getElementById('chkHideNative'),
    chkOpenPopupOnComplete: document.getElementById('chkOpenPopupOnComplete'),
    chkShowBadge: document.getElementById('chkShowBadge'),
    chkNotify: document.getElementById('chkNotify'),
    chkNotifyError: document.getElementById('chkNotifyError'),
    chkRedirectDownloads: document.getElementById('chkRedirectDownloads'),
    selTheme: document.getElementById('selTheme'),
    btnOpenShortcuts: document.getElementById('btnOpenShortcuts'),

    toast: document.getElementById('toast')
  };

  if (isTabMode) {
    el.popupHeader.classList.add('hidden');
    el.popupFooter.classList.add('hidden');
    el.tabHeader.classList.remove('hidden');
    el.filterSection.classList.remove('hidden');
  }

  // Runtime State
  let settings = { ...DEFAULT_SETTINGS };
  let allItems = [];
  let itemsById = new Map();
  let lastMatchedItems = [];
  let currentCategory = 'all';
  let currentSort = 'date-desc';
  let searchQuery = '';
  let tabVisibleLimit = TAB_PAGE_SIZE;
  let selectMode = false;
  const selectedIds = new Set();
  let lastSelectedId = null;

  let menuTargetId = null;
  let activeMenuEl = null;
  let activeMenuTriggerEl = null;
  let pendingConfirmAction = null;
  let lastFocusedBeforeDialog = null;

  let refreshSeq = 0;
  let refreshDebounceTimer = null;
  let erasedFlushTimer = null;
  const pendingErasedIds = new Set();
  let lastRenderedOrderKey = '';
  let fallbackPollTimer = null;
  let lastProjectionAt = 0;
  let toastTimer = null;
  let loadMoreObserver = null;

  // Caches
  const cardDomMap = new Map();             // id -> HTMLElement
  const cardSigMap = new Map();             // id -> signature
  const dateHeaderMap = new Map();          // `${idx}:${label}` -> HTMLElement
  const iconCache = new Map();              // id -> dataUrl
  const lastIconFilenameMap = new Map();    // id -> filename
  const completedIconRefreshed = new Set(); // Set<id>
  const localSpeedSamples = new Map();      // id -> Array<{ t, b }>
  const currentSpeeds = new Map();          // id -> bytes/sec

  // Helpers
  function getDangerStatus(item) {
    if (!item) return 'safe';
    if (item.dangerStatus) return item.dangerStatus;
    const isBlockedErr = item.state === 'interrupted' && item.error && BLOCKED_DANGER_ERRORS.has(item.error);
    const isInProgressDanger = item.state === 'in_progress' && item.danger && !SAFE_DANGER_TYPES.has(item.danger);
    if (!isInProgressDanger && !isBlockedErr) return 'safe';
    if (WAITING_DANGER_TYPES.has(item.danger)) return 'scanning';
    if (BLOCKED_DANGER_TYPES.has(item.danger) || isBlockedErr) return 'blocked';
    return 'action_required';
  }

  function getPrimaryUrl(item) {
    if (!item) return '';
    return item.url || item.finalUrl || '';
  }

  function hasDistinctFinalUrl(item) {
    return Boolean(item && item.url && item.finalUrl && item.url !== item.finalUrl);
  }

  function getEffectiveSize(item) {
    if (!item) return 0;
    if (item.fileSize > 0) return item.fileSize;
    if (item.totalBytes > 0) return item.totalBytes;
    return item.bytesReceived > 0 ? item.bytesReceived : 0;
  }

  function formatBytes(bytes) {
    if (!Number.isFinite(bytes) || bytes < 0) return '';
    if (bytes < 1) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    const idx = Math.max(0, Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024))));
    const val = bytes / Math.pow(1024, idx);
    const numStr = val >= 100 || idx === 0
      ? String(Math.round(val))
      : (DECIMAL_FMT ? DECIMAL_FMT.format(val) : val.toFixed(1));
    return `${numStr} ${units[idx]}`;
  }

  function canRetryItem(item) {
    if (!item) return false;
    if (item.state === 'in_progress') return false;
    if (getDangerStatus(item) === 'blocked') return false;
    if (item.canResume) return true;
    const u = getPrimaryUrl(item);
    return /^https?:|^ftp:/i.test(u);
  }

  function formatSpeed(bytesPerSec) {
    if (!bytesPerSec || bytesPerSec < 1) return '';
    return t('speedPerSec', [formatBytes(bytesPerSec)]);
  }

  function formatChromeEta(seconds) {
    if (!Number.isFinite(seconds) || seconds <= 0 || seconds > 86400 * 7) return '';
    const s = Math.ceil(seconds);
    if (s < 60) return t('etaSeconds', [s]);
    const m = Math.round(s / 60);
    if (m < 60) return t('etaMinutes', [m]);
    const h = Math.floor(m / 60);
    const remM = m % 60;
    return remM > 0 ? t('etaHoursMinutes', [h, remM]) : t('etaHours', [h]);
  }

  function getDateGroupLabel(isoStr) {
    if (!isoStr) return t('groupOlder');
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return t('groupOlder');
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const itemStart = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    const diffDays = Math.round((todayStart - itemStart) / 86400000);

    if (diffDays === 0) return t('groupToday');
    if (diffDays === 1) return t('groupYesterday');
    return d.toLocaleDateString(UI_LOCALE, { day: 'numeric', month: 'long', year: 'numeric' });
  }

  function formatItemTimestamp(isoStr, includeDateIfNotToday = true) {
    if (!isoStr) return { short: '', full: '' };
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return { short: '', full: '' };
    const now = new Date();
    const isToday = d.getFullYear() === now.getFullYear()
      && d.getMonth() === now.getMonth()
      && d.getDate() === now.getDate();

    const timeStr = d.toLocaleTimeString(UI_LOCALE, { hour: '2-digit', minute: '2-digit' });
    const full = d.toLocaleString(UI_LOCALE, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    if (isToday || !includeDateIfNotToday) {
      return { short: timeStr, full };
    }
    const shortDate = d.toLocaleDateString(UI_LOCALE, { day: 'numeric', month: 'short' });
    return { short: isTabMode ? `${shortDate} ${timeStr}` : shortDate, full };
  }

  function getFileName(item) {
    if (item.filename) {
      const parts = item.filename.replace(/\\/g, '/').split('/');
      return parts[parts.length - 1] || t('defaultFileName');
    }
    if (item.basename) return item.basename;
    const rawUrl = getPrimaryUrl(item);
    const clean = rawUrl.split('?')[0].split('#')[0];
    const segs = clean.split('/');
    const candidate = segs[segs.length - 1];
    if (candidate) {
      try {
        return decodeURIComponent(candidate);
      } catch {
        return candidate;
      }
    }
    return t('statusDownloading');
  }

  function getExtension(item) {
    const name = getFileName(item);
    const dot = name.lastIndexOf('.');
    if (dot <= 0 || dot === name.length - 1) return '';
    const ext = name.slice(dot + 1).toLowerCase();
    if (ext === 'crdownload' || ext === 'part' || ext === 'tmp') {
      const base = name.slice(0, dot);
      const prevDot = base.lastIndexOf('.');
      if (prevDot > 0) return base.slice(prevDot + 1).toLowerCase();
    }
    return ext.slice(0, 5);
  }

  function getCategoryFromMime(mimeStr) {
    if (!mimeStr) return null;
    const mime = mimeStr.split(';')[0].trim().toLowerCase();
    if (!mime) return null;
    if (mime.startsWith('image/')) return 'image';
    if (mime.startsWith('video/') || mime.startsWith('audio/')) return 'media';
    if (MIME_ARCHIVE.has(mime)) return 'archive';
    if (MIME_APP.has(mime)) return 'app';
    if (mime.startsWith('text/') || MIME_DOC.has(mime) || mime.startsWith('application/vnd.openxmlformats-')) {
      return 'doc';
    }
    return null;
  }

  function getCategory(item) {
    const ext = getExtension(item);
    if (ext) {
      for (const [cat, set] of Object.entries(CATEGORY_EXTS)) {
        if (set.has(ext)) return cat;
      }
    }
    const mimeCat = getCategoryFromMime(item.mime);
    if (mimeCat) return mimeCat;
    return 'other';
  }

  function getHostOnly(urlStr) {
    if (!urlStr) return '';
    if (urlStr.startsWith('blob:')) return t('hostBlob');
    if (urlStr.startsWith('data:')) return t('hostData');
    try {
      return new URL(urlStr).hostname.replace(/^www\./, '');
    } catch {
      return '';
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function isFileMissingError(msg) {
    return /does(?:\s+not|n't)\s+exist|not\s+found|no\s+such\s+file|file\s+missing|already\s+(?:deleted|removed)|has\s+been\s+(?:deleted|removed)/i.test(msg || '');
  }

  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.remove('hidden');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.toast.classList.add('hidden');
    }, 2400);
  }

  async function copyToClipboard(text, msg, flashBtn = null) {
    if (!text) {
      showToast(t('toastNoLink'));
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    showToast(msg);

    if (flashBtn && flashBtn.classList.contains('cr-icon-btn')) {
      const orig = flashBtn.dataset.origHtml || flashBtn.innerHTML;
      flashBtn.dataset.origHtml = orig;
      flashBtn.classList.add('copied-flash');
      flashBtn.innerHTML = ICONS.check;
      setTimeout(() => {
        flashBtn.classList.remove('copied-flash');
        flashBtn.innerHTML = orig;
      }, 1200);
    }
  }

  function scrollToListTop() {
    if (isTabMode) {
      window.scrollTo({ top: 0, behavior: 'instant' });
    } else if (el.mainViewport) {
      el.mainViewport.scrollTop = 0;
    }
  }

  // Theme & Settings
  function applyTheme(themePref) {
    const sysLight = window.matchMedia('(prefers-color-scheme: light)').matches;
    const resolved = themePref === 'system' ? (sysLight ? 'light' : 'dark') : themePref;
    document.documentElement.dataset.theme = resolved;
    return resolved === 'light';
  }

  function syncSettingsControls() {
    el.chkHideNative.checked = Boolean(settings.hideNativeBubble);
    el.chkOpenPopupOnComplete.checked = Boolean(settings.openPopupOnComplete);
    el.chkShowBadge.checked = Boolean(settings.showBadge);
    el.chkNotify.checked = Boolean(settings.notifyOnComplete);
    el.chkNotifyError.checked = Boolean(settings.notifyOnError);
    el.chkRedirectDownloads.checked = Boolean(settings.redirectDownloadsPage);
    el.selTheme.value = settings.theme || 'system';
  }

  async function loadSettings() {
    try {
      const res = await chrome.storage.local.get('settings');
      settings = { ...DEFAULT_SETTINGS, ...(res.settings || {}) };
    } catch {
      settings = { ...DEFAULT_SETTINGS };
    }

    if (settings.redirectDownloadsPage && chrome.permissions && chrome.permissions.contains) {
      try {
        const hasTabs = await chrome.permissions.contains({ permissions: ['tabs'] });
        if (!hasTabs) {
          settings.redirectDownloadsPage = false;
        }
      } catch {
        // Ignore permission check failure
      }
    }

    syncSettingsControls();
    const isLight = applyTheme(settings.theme);
    if (settings.resolvedLight !== isLight) {
      settings.resolvedLight = isLight;
      chrome.storage.local.set({ settings }).catch(() => {});
    }
  }

  async function saveSettings(partial) {
    settings = { ...settings, ...partial };
    settings.resolvedLight = applyTheme(settings.theme);
    syncSettingsControls();
    await chrome.storage.local.set({ settings });
  }

  // Speed Handling (prefer backend speed; local fallback only when backend speed is unavailable)
  function updateItemSpeed(item, fromBackendProjection = false) {
    if (item.state !== 'in_progress' || item.paused) {
      localSpeedSamples.delete(item.id);
      currentSpeeds.set(item.id, 0);
      return;
    }

    if (fromBackendProjection && typeof item.speed === 'number' && item.speed >= 0) {
      localSpeedSamples.delete(item.id);
      currentSpeeds.set(item.id, item.speed);
      return;
    }

    if (typeof item.speed === 'number' && item.speed > 0) {
      currentSpeeds.set(item.id, item.speed);
      return;
    }

    const now = Date.now();
    let samples = localSpeedSamples.get(item.id);
    if (!samples) {
      samples = [];
      localSpeedSamples.set(item.id, samples);
    }
    samples.push({ t: now, b: item.bytesReceived || 0 });
    const cutoff = now - 3200;
    while (samples.length > 2 && samples[0].t < cutoff) {
      samples.shift();
    }
    if (samples.length >= 2) {
      const dt = (samples[samples.length - 1].t - samples[0].t) / 1000;
      if (dt > 0.12) {
        const deltaB = samples[samples.length - 1].b - samples[0].b;
        if (deltaB >= 0) {
          currentSpeeds.set(item.id, deltaB / dt);
        }
      }
    }
  }

  function sortItemsList(list, sortMode = currentSort) {
    list.sort((a, b) => {
      if (sortMode === 'size-desc' || sortMode === 'size-asc') {
        const diff = getEffectiveSize(b) - getEffectiveSize(a);
        if (diff !== 0) return sortMode === 'size-desc' ? diff : -diff;
      } else if (sortMode === 'name-asc') {
        const cmp = getFileName(a).localeCompare(getFileName(b), UI_LOCALE, {
          sensitivity: 'base',
          numeric: true
        });
        if (cmp !== 0) return cmp;
      } else {
        const aAct = a.state === 'in_progress' ? 1 : 0;
        const bAct = b.state === 'in_progress' ? 1 : 0;
        if (aAct !== bAct) return bAct - aAct;
        const tDiff = (Date.parse(b.startTime) || 0) - (Date.parse(a.startTime) || 0);
        if (tDiff !== 0) return sortMode === 'date-asc' ? -tDiff : tDiff;
      }
      return (b.id || 0) - (a.id || 0);
    });
  }

  function prepareItem(raw) {
    const item = { ...raw };
    item.mime = item.mime || '';
    item.exists = typeof item.exists === 'boolean' ? item.exists : true;
    item.paused = Boolean(item.paused);
    item.canResume = Boolean(item.canResume);
    item.error = item.error || null;
    item.dangerStatus = getDangerStatus(item);
    return item;
  }

  // Filtering
  function matchesFilter(item) {
    if (!item) return false;

    if (currentCategory === 'active') {
      if (item.state !== 'in_progress') return false;
    } else if (currentCategory === 'failed') {
      if (item.state !== 'interrupted' && getDangerStatus(item) !== 'blocked') return false;
    } else if (currentCategory === 'missing') {
      if (!(item.state === 'complete' && item.exists === false)) return false;
    } else if (currentCategory && currentCategory !== 'all') {
      if (getCategory(item) !== currentCategory) return false;
    }

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const name = getFileName(item).toLowerCase();
      const url = (item.url || '').toLowerCase();
      const finalUrl = (item.finalUrl || '').toLowerCase();
      const ref = (item.referrer || '').toLowerCase();
      if (!name.includes(q) && !url.includes(q) && !finalUrl.includes(q) && !ref.includes(q)) {
        return false;
      }
    }

    return true;
  }

  // File Icon Loader & Completion Refresh
  function ensureCardIcon(item, iconColEl) {
    const prevFilename = lastIconFilenameMap.get(item.id) || '';
    const curFilename = item.filename || '';
    const filenameChanged = Boolean(curFilename && curFilename !== prevFilename);
    if (curFilename) {
      lastIconFilenameMap.set(item.id, curFilename);
    }

    let forceRefresh = filenameChanged;
    if (item.state === 'complete' && !completedIconRefreshed.has(item.id)) {
      completedIconRefreshed.add(item.id);
      forceRefresh = true;
    }

    if (!forceRefresh && iconCache.has(item.id)) {
      const cached = iconCache.get(item.id);
      const existingImg = iconColEl.querySelector('img');
      if (!existingImg || existingImg.src !== cached) {
        iconColEl.innerHTML = `<img src="${cached}" alt="" draggable="false" />`;
      }
      return;
    }

    if (!iconColEl.querySelector('img')) {
      const ext = getExtension(item);
      iconColEl.innerHTML = ext
        ? `<span class="dl-ext-badge">${escapeHtml(ext.slice(0, 4))}</span>`
        : ICONS.file;
    }

    if (!curFilename || !chrome.downloads || typeof chrome.downloads.getFileIcon !== 'function') {
      return;
    }

    chrome.downloads.getFileIcon(item.id, { size: 32 }, (iconUrl) => {
      if (chrome.runtime.lastError || !iconUrl) return;
      iconCache.set(item.id, iconUrl);
      if (iconColEl.isConnected) {
        iconColEl.innerHTML = `<img src="${iconUrl}" alt="" draggable="false" />`;
      }
    });
  }

  // Card Rendering
  function getCardSignature(item) {
    return [
      item.state,
      Boolean(item.paused),
      Boolean(item.canResume),
      getDangerStatus(item),
      item.exists !== false ? '1' : '0',
      item.referrer ? 'ref' : 'noref'
    ].join('|');
  }

  function buildQuickButtonsHtml(item) {
    const dangerStatus = getDangerStatus(item);
    const isInProgress = item.state === 'in_progress';
    const isComplete = item.state === 'complete';
    const exists = item.exists !== false;

    const btns = [];

    // 1-click Copy Download Link (tooltip shows the full URL on hover)
    const primaryUrl = getPrimaryUrl(item);
    if (primaryUrl) {
      const copyAria = escapeHtml(t('itemCopyUrl'));
      const copyTitle = escapeHtml(t('tooltipCopyUrl', [primaryUrl]));
      btns.push(
        `<button type="button" class="cr-icon-btn" data-act="copy-url" title="${copyTitle}" aria-label="${copyAria}">${ICONS.link}</button>`
      );
    }

    if (dangerStatus === 'action_required') {
      if (!isTabMode) {
        const keepTitle = escapeHtml(t('itemKeepDanger'));
        const discardTitle = escapeHtml(t('itemDiscardShort'));
        btns.push(
          `<button type="button" class="cr-tonal-btn compact" data-act="accept-danger" title="${keepTitle}">${escapeHtml(t('itemKeepShort'))}</button>`,
          `<button type="button" class="cr-icon-btn" data-act="cancel" title="${discardTitle}" aria-label="${discardTitle}">${ICONS.close}</button>`
        );
      } else {
        const moreTitle = escapeHtml(t('btnMoreActionsTitle'));
        btns.push(
          `<button type="button" class="cr-icon-btn" data-act="item-menu" title="${moreTitle}" aria-label="${moreTitle}">${ICONS.more}</button>`
        );
      }
      return btns.join('');
    }

    if (isInProgress) {
      if (!isTabMode) {
        if (item.paused) {
          const resumeTitle = escapeHtml(t('itemResume'));
          btns.push(`<button type="button" class="cr-icon-btn" data-act="resume" title="${resumeTitle}" aria-label="${resumeTitle}">${ICONS.play}</button>`);
        } else {
          const pauseTitle = escapeHtml(t('itemPause'));
          btns.push(`<button type="button" class="cr-icon-btn" data-act="pause" title="${pauseTitle}" aria-label="${pauseTitle}">${ICONS.pause}</button>`);
        }
        const cancelTitle = escapeHtml(t('itemCancel'));
        btns.push(`<button type="button" class="cr-icon-btn" data-act="cancel" title="${cancelTitle}" aria-label="${cancelTitle}">${ICONS.close}</button>`);
      } else {
        const moreTitle = escapeHtml(t('btnMoreActionsTitle'));
        btns.push(`<button type="button" class="cr-icon-btn" data-act="item-menu" title="${moreTitle}" aria-label="${moreTitle}">${ICONS.more}</button>`);
      }
      return btns.join('');
    }

    if (isComplete && exists) {
      const folderTitle = escapeHtml(t('itemShowFolder'));
      btns.push(
        `<button type="button" class="cr-icon-btn" data-act="show-folder" title="${folderTitle}" aria-label="${folderTitle}">${ICONS.folder}</button>`
      );
    } else if (canRetryItem(item)) {
      const retryTitle = escapeHtml(t('itemRetry'));
      btns.push(
        `<button type="button" class="cr-icon-btn" data-act="retry" title="${retryTitle}" aria-label="${retryTitle}">${ICONS.retry}</button>`
      );
    }

    const moreTitle = escapeHtml(t('btnMoreActionsTitle'));
    btns.push(
      `<button type="button" class="cr-icon-btn" data-act="item-menu" title="${moreTitle}" aria-label="${moreTitle}">${ICONS.more}</button>`
    );

    if (isTabMode) {
      const eraseTitle = escapeHtml(t('itemErase'));
      btns.push(
        `<button type="button" class="cr-icon-btn" data-act="erase" title="${eraseTitle}" aria-label="${eraseTitle}">${ICONS.close}</button>`
      );
    }

    return btns.join('');
  }

  function buildTabPillsHtml(item) {
    if (!isTabMode) return '';
    const dangerStatus = getDangerStatus(item);
    if (dangerStatus === 'action_required') {
      return `
        <button type="button" class="cr-tonal-btn compact" data-act="accept-danger">${escapeHtml(t('itemKeepDanger'))}</button>
        <button type="button" class="cr-outline-btn compact" data-act="cancel">${escapeHtml(t('itemDiscardShort'))}</button>
      `;
    }
    if (item.state === 'in_progress') {
      const pauseResumeBtn = item.paused
        ? `<button type="button" class="cr-tonal-btn compact" data-act="resume">${escapeHtml(t('itemResume'))}</button>`
        : `<button type="button" class="cr-outline-btn compact" data-act="pause">${escapeHtml(t('itemPause'))}</button>`;
      return `${pauseResumeBtn}<button type="button" class="cr-outline-btn compact" data-act="cancel">${escapeHtml(t('itemCancel'))}</button>`;
    }
    if (item.state === 'interrupted' && canRetryItem(item)) {
      return `<button type="button" class="cr-tonal-btn compact" data-act="retry">${escapeHtml(t('itemRetry'))}</button>`;
    }
    return '';
  }

  function buildStatusSubline(item) {
    const dangerStatus = getDangerStatus(item);
    const isInProgress = item.state === 'in_progress';
    const isComplete = item.state === 'complete';
    const isInterrupted = item.state === 'interrupted';
    const isUserCanceled = isInterrupted && (item.error === 'USER_CANCELED' || item.error === 'USER_SHUTDOWN');
    const exists = item.exists !== false;

    const showDateInTab = isTabMode && currentSort !== 'date-desc' && currentSort !== 'date-asc';
    const ts = formatItemTimestamp(item.endTime || item.startTime, !isTabMode || showDateInTab);
    const timeSpan = ts.short
      ? `<span class="dl-time-badge" title="${escapeHtml(ts.full)}">${escapeHtml(ts.short)}</span>`
      : '';

    if (dangerStatus === 'scanning') {
      return `${ICONS.warning}<span>${escapeHtml(t('statusScanning'))}</span>`;
    }
    if (dangerStatus === 'action_required') {
      return `${ICONS.warning}<span>${escapeHtml(t('statusActionRequired'))}</span>`;
    }
    if (dangerStatus === 'blocked') {
      return `${ICONS.error}<span>${escapeHtml(t('statusBlocked'))}</span>`;
    }

    if (isInProgress) {
      const spd = currentSpeeds.get(item.id) || item.speed || 0;
      const spdStr = !item.paused && spd > 0 ? `${formatSpeed(spd)} - ` : '';
      const recStr = formatBytes(item.bytesReceived || 0);

      if (item.totalBytes > 0) {
        const totStr = formatBytes(item.totalBytes);
        if (item.paused) {
          return escapeHtml(`${recStr} / ${totStr}, ${t('statusPaused')}`);
        }
        if (item.bytesReceived >= item.totalBytes) {
          return escapeHtml(`${totStr} • ${t('statusVerifying')}`);
        }
        let etaSec = 0;
        if (spd > 0) {
          etaSec = (item.totalBytes - item.bytesReceived) / spd;
        } else if (item.estimatedEndTime) {
          etaSec = (Date.parse(item.estimatedEndTime) - Date.now()) / 1000;
        }
        const etaStr = formatChromeEta(etaSec);
        return escapeHtml(etaStr ? `${spdStr}${recStr} / ${totStr}, ${etaStr}` : `${spdStr}${recStr} / ${totStr}`);
      }
      return escapeHtml(item.paused ? `${recStr}, ${t('statusPaused')}` : `${spdStr}${recStr}`);
    }

    if (isComplete) {
      const sz = getEffectiveSize(item);
      const sizeStr = sz > 0 ? escapeHtml(formatBytes(sz)) : '';
      const parts = [];
      if (!exists) {
        parts.push(escapeHtml(t('statusDeleted')));
      } else if (sizeStr) {
        parts.push(sizeStr);
      } else if (!isTabMode) {
        parts.push(escapeHtml(t('statusCompleted')));
      }
      if (timeSpan) parts.push(timeSpan);
      return parts.join(' • ');
    }

    if (isInterrupted) {
      const errKey = ERROR_I18N_KEYS[item.error];
      const errText = errKey ? t(errKey) : t('statusFailed');
      const statusPart = isUserCanceled
        ? `<span>${escapeHtml(errText)}</span>`
        : `${ICONS.error}<span>${escapeHtml(errText)}</span>`;
      const parts = [statusPart];
      if (timeSpan) parts.push(timeSpan);
      return parts.join(' • ');
    }

    return '';
  }

  function updateCardDynamicContent(card, item) {
    const sig = getCardSignature(item);
    const prevSig = cardSigMap.get(item.id);

    const dangerStatus = getDangerStatus(item);
    const isInProgress = item.state === 'in_progress';
    const isComplete = item.state === 'complete';
    const isInterrupted = item.state === 'interrupted';
    const isUserCanceled = isInterrupted && (item.error === 'USER_CANCELED' || item.error === 'USER_SHUTDOWN');
    const exists = item.exists !== false;

    card.classList.toggle('is-danger-action', dangerStatus === 'action_required' || dangerStatus === 'scanning');
    card.classList.toggle('is-danger-blocked', dangerStatus === 'blocked');
    card.classList.toggle('is-failed', isInterrupted && dangerStatus !== 'blocked' && !isUserCanceled);
    syncCardSelectionVisual(card, selectedIds.has(item.id));
    card.classList.toggle('can-open-row', !isTabMode && isComplete && exists);

    const fileName = getFileName(item);
    const nameEl = card.querySelector('.dl-name');
    if (nameEl.textContent !== fileName) {
      nameEl.textContent = fileName;
    }
    nameEl.classList.toggle('can-open', isComplete && exists);
    nameEl.classList.toggle('is-deleted', isComplete && !exists);
    nameEl.title = item.filename || fileName;

    if (isTabMode) {
      const primaryUrl = getPrimaryUrl(item);
      const rawUrlEl = card.querySelector('.dl-raw-url');
      if (rawUrlEl.textContent !== primaryUrl) {
        rawUrlEl.textContent = primaryUrl;
      }
      rawUrlEl.title = t('tooltipCopyUrl', [primaryUrl]);

      const refEl = card.querySelector('.dl-ref-tag');
      if (item.referrer) {
        const refHost = getHostOnly(item.referrer) || t('sourceFallback');
        const txt = `← ${refHost}`;
        if (refEl.textContent !== txt) refEl.textContent = txt;
        refEl.title = t('tooltipReferrer', [item.referrer]);
        refEl.classList.remove('hidden');
      } else {
        refEl.classList.add('hidden');
      }
    }

    const sublineEl = card.querySelector('.dl-subline');
    const subHtml = buildStatusSubline(item);
    if (sublineEl.innerHTML !== subHtml) {
      sublineEl.innerHTML = subHtml;
    }

    const progWrap = card.querySelector('.cr-progress');
    const progBar = card.querySelector('.cr-progress-bar');
    if (isInProgress) {
      progWrap.classList.remove('hidden');
      if (item.totalBytes > 0) {
        const pct = Math.min(100, Math.max(0, (item.bytesReceived / item.totalBytes) * 100));
        progBar.classList.remove('indeterminate');
        progBar.style.width = `${pct.toFixed(1)}%`;
      } else {
        progBar.classList.add('indeterminate');
      }
      progBar.classList.toggle('paused', Boolean(item.paused));
      progBar.classList.toggle('warning', dangerStatus === 'action_required' || dangerStatus === 'scanning');
    } else {
      progWrap.classList.add('hidden');
    }

    ensureCardIcon(item, card.querySelector('.dl-icon-col'));

    if (sig !== prevSig) {
      cardSigMap.set(item.id, sig);
      card.querySelector('.dl-quick-btns').innerHTML = buildQuickButtonsHtml(item);
      card.querySelector('.dl-tab-pills').innerHTML = buildTabPillsHtml(item);
    }
  }

  function createCardElement(item) {
    const card = document.createElement('div');
    card.className = 'dl-item';
    card.setAttribute('role', 'listitem');
    card.tabIndex = 0;
    card.dataset.id = String(item.id);
    const selectLabel = escapeHtml(t('toastSelectItemLabel'));
    card.innerHTML = `
      <button type="button" class="dl-select-wrap" role="checkbox" aria-checked="false" aria-label="${selectLabel}" data-act="toggle-select-item">
        <span class="dl-select-box">${ICONS.check}</span>
      </button>
      <div class="dl-icon-col"></div>
      <div class="dl-content-col">
        <div class="dl-name" data-act="open-file"></div>
        <div class="dl-url-row-tab">
          <span class="dl-raw-url" data-act="copy-url"></span>
          <span class="dl-ref-tag hidden" data-act="ref-click"></span>
        </div>
        <div class="dl-subline"></div>
        <div class="cr-progress hidden">
          <div class="cr-progress-bar"></div>
        </div>
        <div class="dl-tab-pills"></div>
      </div>
      <div class="dl-quick-btns"></div>
    `;
    updateCardDynamicContent(card, item);
    return card;
  }

  function updateHeaderAndBulkControls() {
    let activeCount = 0;
    let pausedCount = 0;
    let unpausedCount = 0;
    let totalSpeed = 0;

    for (const item of allItems) {
      if (item.state === 'in_progress') {
        activeCount++;
        if (item.paused) {
          pausedCount++;
        } else {
          unpausedCount++;
          totalSpeed += currentSpeeds.get(item.id) || item.speed || 0;
        }
      }
    }

    if (!isTabMode) {
      if (activeCount > 0) {
        const countLabel = activeCount === 1
          ? t('activeCountSingle')
          : t('activeCountMulti', [activeCount]);
        const spdStr = totalSpeed > 0 ? ` • ${formatSpeed(totalSpeed)}` : '';
        el.bubbleLiveSub.textContent = `${countLabel}${spdStr}`;
        el.bubbleLiveSub.classList.remove('hidden');
      } else {
        el.bubbleLiveSub.classList.add('hidden');
      }
    }

    if (activeCount >= 2) {
      const spdStr = totalSpeed > 0 ? ` • ${formatSpeed(totalSpeed)}` : '';
      el.activeBulkLabel.textContent = `${t('activeCountMulti', [activeCount])}${spdStr}`;
      el.btnPauseAll.classList.toggle('hidden', unpausedCount === 0);
      el.btnResumeAll.classList.toggle('hidden', pausedCount === 0);
      el.activeBulkBar.classList.remove('hidden');
    } else {
      el.activeBulkBar.classList.add('hidden');
    }
  }

  function updateSelectBar() {
    // Prune any selected IDs that no longer exist
    for (const id of Array.from(selectedIds)) {
      if (!itemsById.has(id)) selectedIds.delete(id);
    }

    document.body.classList.toggle('select-mode', selectMode);
    if (el.btnTabSelect) {
      el.btnTabSelect.classList.toggle('active-toggle', selectMode);
    }
    el.menuItemToggleSelect.textContent = selectMode ? t('menuExitSelect') : t('menuToggleSelect');
    el.selectBar.classList.toggle('hidden', !selectMode);

    if (!selectMode) return;

    const count = selectedIds.size;
    el.selectCountLabel.textContent = t('selectedCount', [count]);

    const allMatchedSelected = lastMatchedItems.length > 0
      && lastMatchedItems.every((i) => selectedIds.has(i.id));
    el.btnSelectAll.textContent = allMatchedSelected ? t('btnClearSelection') : t('btnSelectAll');

    el.btnCopySelected.disabled = count === 0;
    el.btnExportSelected.disabled = count === 0;
    el.btnRemoveSelected.disabled = count === 0;
  }

  function updateFilterStats(matched) {
    let totalBytes = 0;
    for (const item of matched) {
      if (item.state === 'complete' && item.exists !== false) {
        totalBytes += getEffectiveSize(item);
      }
    }
    if (totalBytes > 0) {
      el.statsLabel.textContent = t('summaryStatsWithSize', [matched.length, formatBytes(totalBytes)]);
    } else {
      el.statsLabel.textContent = t('summaryStats', [matched.length]);
    }
  }

  function updatePaginationControls(totalMatched, shownCount) {
    const remaining = totalMatched - shownCount;
    if (remaining <= 0) {
      el.loadMoreWrap.classList.add('hidden');
      el.btnLoadMore.classList.add('hidden');
      el.btnPopupMoreHint.classList.add('hidden');
      return;
    }

    el.loadMoreWrap.classList.remove('hidden');
    if (isTabMode) {
      el.btnLoadMore.textContent = t('loadMoreBtn', [remaining]);
      el.btnLoadMore.classList.remove('hidden');
      el.btnPopupMoreHint.classList.add('hidden');
    } else {
      el.btnPopupMoreHint.textContent = t('popupMoreHint', [remaining]);
      el.btnPopupMoreHint.classList.remove('hidden');
      el.btnLoadMore.classList.add('hidden');
    }
  }

  function renderList(forceReplace = false) {
    updateHeaderAndBulkControls();

    const matched = allItems.filter(matchesFilter);
    sortItemsList(matched, currentSort);
    lastMatchedItems = matched;
    updateFilterStats(matched);
    updateSelectBar();

    const limit = isTabMode ? tabVisibleLimit : POPUP_LIMIT;
    const visibleItems = matched.slice(0, limit);

    if (visibleItems.length === 0) {
      lastRenderedOrderKey = 'EMPTY';
      el.downloadsList.replaceChildren();
      el.downloadsList.classList.add('hidden');
      el.loadMoreWrap.classList.add('hidden');
      el.emptyState.classList.remove('hidden');
      el.emptyTitle.textContent = (searchQuery || currentCategory !== 'all')
        ? t('emptyFiltered')
        : t('emptyDefault');
      return;
    }

    el.emptyState.classList.add('hidden');
    el.downloadsList.classList.remove('hidden');

    const desiredNodes = [];
    const orderTokens = [];
    const showDateHeaders = isTabMode && (currentSort === 'date-desc' || currentSort === 'date-asc');
    let lastDateLabel = null;
    let groupIndex = 0;

    for (const item of visibleItems) {
      try {
        if (showDateHeaders) {
          const groupLabel = item.state === 'in_progress'
            ? t('groupInProgress')
            : getDateGroupLabel(item.startTime);
          if (groupLabel !== lastDateLabel) {
            lastDateLabel = groupLabel;
            groupIndex++;
            const hdrKey = `${groupIndex}:${groupLabel}`;
            let hdr = dateHeaderMap.get(hdrKey);
            if (!hdr) {
              hdr = document.createElement('div');
              hdr.className = 'cr-date-header';
              hdr.textContent = groupLabel;
              dateHeaderMap.set(hdrKey, hdr);
            }
            desiredNodes.push(hdr);
            orderTokens.push(`H:${hdrKey}`);
          }
        }

        let card = cardDomMap.get(item.id);
        if (!card) {
          card = createCardElement(item);
          cardDomMap.set(item.id, card);
        } else {
          updateCardDynamicContent(card, item);
        }
        desiredNodes.push(card);
        orderTokens.push(String(item.id));
      } catch (err) {
        console.error('Could not render download card:', item && item.id, err);
      }
    }

    const nextOrderKey = `${currentCategory}|${currentSort}|${orderTokens.join(',')}`;
    if (forceReplace || nextOrderKey !== lastRenderedOrderKey || el.downloadsList.childElementCount !== desiredNodes.length) {
      lastRenderedOrderKey = nextOrderKey;
      el.downloadsList.replaceChildren(...desiredNodes);
    }

    updatePaginationControls(matched.length, visibleItems.length);
  }

  // Snapshot Fetching (Backend RPC + Direct API fallback)
  async function requestSnapshotFromBackend(query = null) {
    try {
      const response = await chrome.runtime.sendMessage({ type: 'GET_SNAPSHOT', query });
      if (response && response.ok && Array.isArray(response.items)) {
        return { items: response.items, fromBackend: true };
      }
    } catch {
      // Fallback to direct chrome.downloads.search below
    }
    const searchQueryObj = query && typeof query === 'object' ? { ...query } : { orderBy: ['-startTime'] };
    if (!searchQueryObj.orderBy) searchQueryObj.orderBy = ['-startTime'];
    const direct = await chrome.downloads.search(searchQueryObj);
    return { items: direct || [], fromBackend: false };
  }

  async function refreshDownloads(forceReplace = false) {
    const reqId = ++refreshSeq;
    const { items: rawList, fromBackend } = await requestSnapshotFromBackend();
    if (reqId !== refreshSeq) return;

    const prepared = rawList.filter(Boolean).map(prepareItem);
    sortItemsList(prepared, 'date-desc');

    allItems = prepared;
    itemsById = new Map(prepared.map((i) => [i.id, i]));

    let hasActive = false;
    for (const item of prepared) {
      if (item.state === 'in_progress') {
        hasActive = true;
        updateItemSpeed(item, fromBackend);
      }
    }

    renderList(forceReplace);
    syncFallbackPolling(hasActive);
  }

  function scheduleFullRefresh(delayMs = 80) {
    if (refreshDebounceTimer) return;
    refreshDebounceTimer = setTimeout(() => {
      refreshDebounceTimer = null;
      refreshDownloads(false).catch(() => {});
    }, delayMs);
  }

  // Lightweight active-only fallback poll (only runs if background session projection is stale)
  async function refreshActiveOnlyFallback() {
    if (Date.now() - lastProjectionAt < 1100) return;
    const { items: activeRaw, fromBackend } = await requestSnapshotFromBackend({ state: 'in_progress' });
    let listMutated = false;

    for (const raw of activeRaw) {
      if (!raw || typeof raw.id !== 'number') continue;
      const item = prepareItem(raw);
      updateItemSpeed(item, fromBackend);
      const existing = itemsById.get(item.id);
      if (existing) {
        if (existing.state === 'in_progress') {
          Object.assign(existing, item);
        }
      } else {
        allItems.unshift(item);
        itemsById.set(item.id, item);
        listMutated = true;
      }
    }

    const anyStillActive = activeRaw.length > 0 || allItems.some((i) => i.state === 'in_progress');
    syncFallbackPolling(anyStillActive);
    renderList(listMutated);
  }

  function applySessionProjection(projection) {
    if (!projection || typeof projection !== 'object') return;
    lastProjectionAt = Date.now();

    let mutatedList = false;
    const removedIds = Array.isArray(projection.removedIds) ? projection.removedIds : [];
    if (removedIds.length > 0) {
      const remSet = new Set(removedIds);
      const prevLen = allItems.length;
      allItems = allItems.filter((i) => !remSet.has(i.id));
      for (const id of removedIds) {
        itemsById.delete(id);
        selectedIds.delete(id);
        cleanupCardCache(id);
      }
      if (allItems.length !== prevLen) mutatedList = true;
    }

    const activeById = projection.activeById || {};
    for (const rawActive of Object.values(activeById)) {
      if (!rawActive || typeof rawActive.id !== 'number') continue;
      const item = prepareItem(rawActive);
      updateItemSpeed(item, true);

      const existing = itemsById.get(item.id);
      if (existing) {
        if (existing.state === 'complete' || existing.state === 'interrupted') {
          continue;
        }
        Object.assign(existing, item);
      } else {
        allItems.unshift(item);
        itemsById.set(item.id, item);
        mutatedList = true;
      }
    }

    const anyStillActive = allItems.some((i) => i.state === 'in_progress');
    syncFallbackPolling(anyStillActive);
    renderList(mutatedList);
  }

  function syncFallbackPolling(hasActive) {
    if (hasActive && !fallbackPollTimer) {
      fallbackPollTimer = setInterval(() => {
        refreshActiveOnlyFallback().catch(() => {});
      }, 1200);
    } else if (!hasActive && fallbackPollTimer) {
      clearInterval(fallbackPollTimer);
      fallbackPollTimer = null;
    }
  }

  function cleanupCardCache(id) {
    const node = cardDomMap.get(id);
    if (node) node.remove();
    cardDomMap.delete(id);
    cardSigMap.delete(id);
    iconCache.delete(id);
    lastIconFilenameMap.delete(id);
    completedIconRefreshed.delete(id);
    localSpeedSamples.delete(id);
    currentSpeeds.delete(id);
  }

  // Reusable Accessible Dialog & Focus Trap Helpers
  function getFocusableElements(container) {
    return Array.from(
      container.querySelectorAll('button:not([disabled]):not(.hidden), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')
    ).filter((node) => node.offsetParent !== null);
  }

  function openConfirmDialog({ title, body, confirmText, danger = true, onConfirm }) {
    lastFocusedBeforeDialog = document.activeElement;
    pendingConfirmAction = onConfirm;
    el.confirmDialogTitle.textContent = title;
    el.confirmDialogDesc.textContent = body;
    el.btnSubmitConfirm.textContent = confirmText;
    el.btnSubmitConfirm.classList.toggle('danger', danger);
    el.confirmDialog.classList.remove('hidden');
    el.btnCancelConfirm.focus();
  }

  function closeConfirmDialog() {
    pendingConfirmAction = null;
    el.confirmDialog.classList.add('hidden');
    if (lastFocusedBeforeDialog && typeof lastFocusedBeforeDialog.focus === 'function') {
      lastFocusedBeforeDialog.focus();
      lastFocusedBeforeDialog = null;
    }
  }

  function openSettingsModal() {
    lastFocusedBeforeDialog = document.activeElement;
    el.settingsModal.classList.remove('hidden');
    el.btnCloseSettings.focus();
  }

  function closeSettingsModal() {
    el.settingsModal.classList.add('hidden');
    if (lastFocusedBeforeDialog && typeof lastFocusedBeforeDialog.focus === 'function') {
      lastFocusedBeforeDialog.focus();
      lastFocusedBeforeDialog = null;
    }
  }

  // Smart Chrome Action Menu Positioning + Keyboard Navigation
  function closeAllMenus(restoreFocus = false) {
    el.globalMenu.classList.add('hidden');
    el.itemMenu.classList.add('hidden');
    el.btnPopupMore.setAttribute('aria-expanded', 'false');
    el.btnTabMore.setAttribute('aria-expanded', 'false');
    const prevTrigger = activeMenuTriggerEl;
    activeMenuEl = null;
    activeMenuTriggerEl = null;
    if (restoreFocus && prevTrigger && typeof prevTrigger.focus === 'function') {
      prevTrigger.focus();
    }
  }

  function focusFirstMenuItem(menuEl) {
    const items = getEnabledMenuItems(menuEl);
    if (items.length > 0) items[0].focus();
  }

  function getEnabledMenuItems(menuEl) {
    return Array.from(menuEl.querySelectorAll('.cr-menu-item:not(.hidden):not(:disabled)'));
  }

  function openMenuAt(menuEl, x, y, triggerEl = null) {
    closeAllMenus();
    menuEl.style.left = '0px';
    menuEl.style.top = '0px';
    menuEl.classList.remove('hidden');

    const rect = menuEl.getBoundingClientRect();
    const maxX = Math.max(8, window.innerWidth - rect.width - 8);
    const maxY = Math.max(8, window.innerHeight - rect.height - 8);

    const finalX = Math.max(8, Math.min(x, maxX));
    const finalY = y + rect.height > window.innerHeight - 8
      ? Math.max(8, y - rect.height)
      : Math.max(8, Math.min(y, maxY));

    menuEl.style.left = `${finalX}px`;
    menuEl.style.top = `${finalY}px`;
    activeMenuEl = menuEl;
    activeMenuTriggerEl = triggerEl;
    focusFirstMenuItem(menuEl);
  }

  function openMenuAnchoredTo(menuEl, anchorBtn) {
    if (activeMenuEl === menuEl && activeMenuTriggerEl === anchorBtn) {
      closeAllMenus();
      return;
    }
    closeAllMenus();
    menuEl.style.left = '0px';
    menuEl.style.top = '0px';
    menuEl.classList.remove('hidden');

    const btnRect = anchorBtn.getBoundingClientRect();
    const menuRect = menuEl.getBoundingClientRect();

    const preferredX = btnRect.right - menuRect.width;
    const maxX = Math.max(8, window.innerWidth - menuRect.width - 8);
    const finalX = Math.max(8, Math.min(preferredX, maxX));

    const belowY = btnRect.bottom + 4;
    const aboveY = btnRect.top - menuRect.height - 4;
    const finalY = (belowY + menuRect.height <= window.innerHeight - 8 || aboveY < 8)
      ? Math.min(belowY, Math.max(8, window.innerHeight - menuRect.height - 8))
      : aboveY;

    menuEl.style.left = `${finalX}px`;
    menuEl.style.top = `${finalY}px`;
    activeMenuEl = menuEl;
    activeMenuTriggerEl = anchorBtn;
    if (anchorBtn === el.btnPopupMore || anchorBtn === el.btnTabMore) {
      anchorBtn.setAttribute('aria-expanded', 'true');
    }
    focusFirstMenuItem(menuEl);
  }

  function configureAndShowItemMenu(id, x, y, anchorEl = null) {
    const item = itemsById.get(id);
    if (!item) return;
    menuTargetId = id;

    const dangerStatus = getDangerStatus(item);
    const isInProgress = item.state === 'in_progress';
    const isCompleteExists = item.state === 'complete' && item.exists !== false;
    const canFolder = (item.state === 'complete' || isInProgress) && item.exists !== false;

    const pauseBtn = el.itemMenu.querySelector('[data-iact="pause"]');
    const resumeBtn = el.itemMenu.querySelector('[data-iact="resume"]');
    const acceptBtn = el.itemMenu.querySelector('[data-iact="accept-danger"]');
    const cancelBtn = el.itemMenu.querySelector('[data-iact="cancel"]');

    const showPause = isInProgress && !item.paused && dangerStatus !== 'action_required';
    const showResume = isInProgress && item.paused && dangerStatus !== 'action_required';
    const showAccept = dangerStatus === 'action_required';
    const showCancel = isInProgress;

    pauseBtn.classList.toggle('hidden', !showPause);
    resumeBtn.classList.toggle('hidden', !showResume);
    acceptBtn.classList.toggle('hidden', !showAccept);
    cancelBtn.classList.toggle('hidden', !showCancel);
    el.itemMenuActiveHr.classList.toggle('hidden', !(showPause || showResume || showAccept || showCancel));

    el.itemMenuDirectUrl.classList.toggle('hidden', !hasDistinctFinalUrl(item));

    el.itemMenu.querySelector('[data-iact="open-file"]').disabled = !isCompleteExists;
    el.itemMenu.querySelector('[data-iact="show-folder"]').disabled = !canFolder;
    el.itemMenu.querySelector('[data-iact="copy-referrer"]').disabled = !item.referrer;
    el.itemMenu.querySelector('[data-iact="open-referrer"]').disabled = !item.referrer;
    el.itemMenu.querySelector('[data-iact="copy-path"]').disabled = !item.filename;
    el.itemMenu.querySelector('[data-iact="retry"]').disabled = !canRetryItem(item);
    el.itemMenu.querySelector('[data-iact="erase"]').disabled = isInProgress;
    el.itemMenu.querySelector('[data-iact="delete-disk"]').disabled = !isCompleteExists;

    if (anchorEl) {
      openMenuAnchoredTo(el.itemMenu, anchorEl);
    } else {
      openMenuAt(el.itemMenu, x, y);
    }
  }

  // Export Utilities (TXT / CSV with UTF-8 BOM)
  function triggerFileExport(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  function csvCell(val) {
    const str = String(val ?? '');
    return /[",\r\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
  }

  function getExportTargets() {
    if (selectMode && selectedIds.size > 0) {
      return lastMatchedItems.filter((i) => selectedIds.has(i.id));
    }
    return lastMatchedItems;
  }

  function exportUrlsTxt(items) {
    const urls = Array.from(new Set(items.map(getPrimaryUrl).filter(Boolean)));
    if (urls.length === 0) {
      showToast(t('toastNothingToExport'));
      return;
    }
    const stamp = new Date().toISOString().slice(0, 10);
    triggerFileExport(`downloads-links-${stamp}.txt`, urls.join('\r\n') + '\r\n', 'text/plain;charset=utf-8');
    showToast(t('toastExported', [urls.length]));
  }

  function exportHistoryCsv(items) {
    if (items.length === 0) {
      showToast(t('toastNothingToExport'));
      return;
    }
    const headers = ['Filename', 'URL', 'FinalURL', 'Referrer', 'State', 'SizeBytes', 'StartTime', 'EndTime', 'MIME', 'FilePath'];
    const rows = [headers.join(',')];
    for (const item of items) {
      rows.push([
        csvCell(getFileName(item)),
        csvCell(item.url || ''),
        csvCell(item.finalUrl || ''),
        csvCell(item.referrer || ''),
        csvCell(item.state || ''),
        csvCell(getEffectiveSize(item)),
        csvCell(item.startTime || ''),
        csvCell(item.endTime || ''),
        csvCell(item.mime || ''),
        csvCell(item.filename || '')
      ].join(','));
    }
    const stamp = new Date().toISOString().slice(0, 10);
    triggerFileExport(`downloads-history-${stamp}.csv`, '\uFEFF' + rows.join('\r\n') + '\r\n', 'text/csv;charset=utf-8');
    showToast(t('toastExported', [items.length]));
  }

  // Selection Helpers
  function syncCardSelectionVisual(card, isSelected) {
    card.classList.toggle('is-selected', isSelected);
    const chkBtn = card.querySelector('.dl-select-wrap');
    if (chkBtn) chkBtn.setAttribute('aria-checked', isSelected ? 'true' : 'false');
  }

  function setSelectMode(enabled) {
    selectMode = Boolean(enabled);
    if (!selectMode) {
      selectedIds.clear();
      lastSelectedId = null;
    }
    updateSelectBar();
    for (const [id, card] of cardDomMap.entries()) {
      syncCardSelectionVisual(card, selectedIds.has(id));
    }
  }

  function toggleItemSelection(id, shiftKey = false) {
    if (shiftKey && lastSelectedId !== null) {
      const idxA = lastMatchedItems.findIndex((i) => i.id === lastSelectedId);
      const idxB = lastMatchedItems.findIndex((i) => i.id === id);
      if (idxA !== -1 && idxB !== -1) {
        const [start, end] = idxA < idxB ? [idxA, idxB] : [idxB, idxA];
        const shouldSelect = !selectedIds.has(id);
        for (let i = start; i <= end; i++) {
          const itemId = lastMatchedItems[i].id;
          if (shouldSelect) selectedIds.add(itemId);
          else selectedIds.delete(itemId);
        }
        lastSelectedId = id;
        updateSelectBar();
        for (const [cardId, card] of cardDomMap.entries()) {
          syncCardSelectionVisual(card, selectedIds.has(cardId));
        }
        return;
      }
    }

    if (selectedIds.has(id)) selectedIds.delete(id);
    else selectedIds.add(id);
    lastSelectedId = id;

    const card = cardDomMap.get(id);
    if (card) {
      syncCardSelectionVisual(card, selectedIds.has(id));
    }
    updateSelectBar();
  }

  // Erase Helpers (safe error checking + native bulk erase)
  function eraseByQuery(query) {
    return new Promise((resolve) => {
      chrome.downloads.erase(query, (erasedIds) => {
        if (chrome.runtime.lastError) {
          resolve({ ok: false, ids: [], error: chrome.runtime.lastError.message || '' });
          return;
        }
        resolve({ ok: true, ids: Array.isArray(erasedIds) ? erasedIds : [] });
      });
    });
  }

  async function eraseDownloadById(id, triggerRefresh = true) {
    const item = itemsById.get(id);
    if (item && item.state === 'in_progress') {
      showToast(t('toastEraseFailed'));
      return false;
    }
    const res = await eraseByQuery({ id });
    if (!res.ok) {
      showToast(t('toastEraseFailed'));
      scheduleFullRefresh(50);
      return false;
    }
    cleanupCardCache(id);
    allItems = allItems.filter((i) => i.id !== id);
    itemsById.delete(id);
    selectedIds.delete(id);
    if (triggerRefresh) renderList(true);
    return true;
  }

  // Smart disk removal
  async function confirmDiskDelete(id) {
    const item = itemsById.get(id);
    if (!item) return;

    if (item.exists === false) {
      await eraseDownloadById(id);
      return;
    }

    const removeResult = await new Promise((resolve) => {
      chrome.downloads.removeFile(id, () => {
        if (chrome.runtime.lastError) {
          resolve({ ok: false, msg: chrome.runtime.lastError.message || '' });
          return;
        }
        resolve({ ok: true, msg: '' });
      });
    });

    if (!removeResult.ok && !isFileMissingError(removeResult.msg)) {
      const check = await chrome.downloads.search({ id }).catch(() => []);
      if (check && check[0] && check[0].exists !== false) {
        showToast(t('toastFileDeleteFailed'));
        await refreshDownloads();
        return;
      }
    }

    await eraseDownloadById(id);
    showToast(t('toastFileDeleted'));
  }

  // Item Actions
  async function executeItemAction(action, id, event = null, triggerEl = null) {
    const item = itemsById.get(id);
    if (!item) return;

    switch (action) {
      case 'toggle-select-item': {
        toggleItemSelection(id, Boolean(event && event.shiftKey));
        break;
      }
      case 'open-file': {
        if (item.state === 'complete' && item.exists !== false) {
          try {
            const p = chrome.downloads.open(id);
            if (p && typeof p.catch === 'function') {
              p.catch(() => {
                showToast(t('toastOpenFileFailed'));
                scheduleFullRefresh(50);
              });
            }
          } catch {
            showToast(t('toastOpenFileFailed'));
            scheduleFullRefresh(50);
          }
        }
        break;
      }
      case 'show-folder': {
        if ((item.state === 'complete' || item.state === 'in_progress') && item.exists !== false) {
          try {
            const p = chrome.downloads.show(id);
            if (p && typeof p.catch === 'function') p.catch(() => scheduleFullRefresh(50));
          } catch {
            scheduleFullRefresh(50);
          }
        }
        break;
      }
      case 'copy-url': {
        await copyToClipboard(getPrimaryUrl(item), t('toastUrlCopied'), triggerEl);
        break;
      }
      case 'copy-direct-url': {
        await copyToClipboard(item.finalUrl || item.url, t('toastDirectUrlCopied'), triggerEl);
        break;
      }
      case 'ref-click': {
        if (!item.referrer) break;
        if (event && (event.shiftKey || event.ctrlKey || event.metaKey)) {
          chrome.tabs.create({ url: item.referrer });
        } else {
          await copyToClipboard(item.referrer, t('toastReferrerCopied'));
        }
        break;
      }
      case 'copy-referrer': {
        await copyToClipboard(item.referrer, t('toastReferrerCopied'));
        break;
      }
      case 'open-referrer': {
        if (item.referrer) chrome.tabs.create({ url: item.referrer });
        break;
      }
      case 'copy-path': {
        await copyToClipboard(item.filename || getFileName(item), t('toastPathCopied'));
        break;
      }
      case 'pause': {
        chrome.downloads.pause(id, () => {
          void chrome.runtime.lastError;
          scheduleFullRefresh(60);
        });
        break;
      }
      case 'resume': {
        chrome.downloads.resume(id, () => {
          void chrome.runtime.lastError;
          scheduleFullRefresh(60);
        });
        break;
      }
      case 'cancel': {
        if (item.state === 'in_progress') {
          chrome.downloads.cancel(id, () => {
            void chrome.runtime.lastError;
            scheduleFullRefresh(60);
          });
        } else {
          await eraseDownloadById(id);
        }
        break;
      }
      case 'accept-danger': {
        if (getDangerStatus(item) !== 'action_required') break;
        try {
          await chrome.downloads.acceptDanger(id);
          await refreshDownloads();
        } catch {
          await refreshDownloads();
        }
        break;
      }
      case 'retry': {
        if (!canRetryItem(item)) break;
        if (item.canResume) {
          chrome.downloads.resume(id, () => {
            void chrome.runtime.lastError;
            scheduleFullRefresh(60);
          });
          break;
        }
        const retryUrl = getPrimaryUrl(item);
        if (!retryUrl || retryUrl.startsWith('blob:')) {
          showToast(t('toastTempLinkRetry'));
          break;
        }
        try {
          await chrome.downloads.download({ url: retryUrl });
          if (item.state === 'interrupted' || item.exists === false) {
            await eraseDownloadById(id, false);
          }
          showToast(t('toastDownloadRestarted'));
          await refreshDownloads();
          setTimeout(() => refreshDownloads(), 450);
        } catch {
          showToast(t('toastDownloadFailed'));
        }
        break;
      }
      case 'erase': {
        await eraseDownloadById(id);
        break;
      }
      case 'delete-disk': {
        if (event && event.shiftKey) {
          await confirmDiskDelete(id);
        } else {
          openConfirmDialog({
            title: t('dialogDeleteTitle'),
            body: t('dialogDeleteBody', [getFileName(item)]),
            confirmText: t('dialogDeleteConfirm'),
            danger: true,
            onConfirm: () => confirmDiskDelete(id)
          });
        }
        break;
      }
      case 'item-menu': {
        if (triggerEl) configureAndShowItemMenu(id, 0, 0, triggerEl);
        break;
      }
    }
  }

  // Event Listeners
  el.downloadsList.addEventListener('click', (e) => {
    const card = e.target.closest('.dl-item');
    if (!card) return;
    const id = Number(card.dataset.id);

    if (selectMode && !e.target.closest('.dl-quick-btns, .dl-tab-pills')) {
      e.stopPropagation();
      toggleItemSelection(id, e.shiftKey);
      return;
    }

    const actNode = e.target.closest('[data-act]');
    if (actNode) {
      e.stopPropagation();
      if (actNode.dataset.act === 'toggle-select-item') {
        toggleItemSelection(id, e.shiftKey);
        return;
      }
      executeItemAction(actNode.dataset.act, id, e, actNode);
      return;
    }

    if (!isTabMode && !e.target.closest('button, a, input, select, .dl-quick-btns')) {
      executeItemAction('open-file', id, e);
    }
  });

  el.downloadsList.addEventListener('contextmenu', (e) => {
    const card = e.target.closest('.dl-item');
    if (!card) return;
    e.preventDefault();
    configureAndShowItemMenu(Number(card.dataset.id), e.clientX, e.clientY);
  });

  // Keyboard navigation on download cards
  el.downloadsList.addEventListener('keydown', (e) => {
    const card = e.target.closest('.dl-item');
    if (!card || e.target !== card) return;
    const id = Number(card.dataset.id);
    const cards = Array.from(el.downloadsList.querySelectorAll('.dl-item'));
    const idx = cards.indexOf(card);

    if (e.key === 'ArrowDown' && idx < cards.length - 1) {
      e.preventDefault();
      cards[idx + 1].focus();
    } else if (e.key === 'ArrowUp' && idx > 0) {
      e.preventDefault();
      cards[idx - 1].focus();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      executeItemAction('open-file', id, e);
    } else if (e.key === ' ' && selectMode) {
      e.preventDefault();
      toggleItemSelection(id, e.shiftKey);
    } else if (e.key.toLowerCase() === 'c' && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      executeItemAction('copy-url', id, e);
    } else if (e.key === 'Delete') {
      e.preventDefault();
      executeItemAction('erase', id, e);
    }
  });

  // Menu Click & Keyboard Navigation
  function handleMenuKeydown(e, menuEl) {
    const items = getEnabledMenuItems(menuEl);
    if (items.length === 0) return;
    const idx = items.indexOf(document.activeElement);

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      items[(idx + 1) % items.length].focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      items[(idx - 1 + items.length) % items.length].focus();
    } else if (e.key === 'Home') {
      e.preventDefault();
      items[0].focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      items[items.length - 1].focus();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      closeAllMenus(true);
    }
  }

  el.globalMenu.addEventListener('keydown', (e) => handleMenuKeydown(e, el.globalMenu));
  el.itemMenu.addEventListener('keydown', (e) => handleMenuKeydown(e, el.itemMenu));

  el.itemMenu.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-iact]');
    if (!btn || btn.disabled || menuTargetId === null) return;
    const act = btn.dataset.iact;
    const id = menuTargetId;
    closeAllMenus();
    executeItemAction(act, id, e);
  });

  // Active Bulk Actions
  el.btnPauseAll.addEventListener('click', async () => {
    const targets = allItems.filter((i) => i.state === 'in_progress' && !i.paused);
    await Promise.all(targets.map((i) => new Promise((r) => chrome.downloads.pause(i.id, () => { void chrome.runtime.lastError; r(); }))));
    showToast(t('toastPausedAll'));
    scheduleFullRefresh(60);
  });

  el.btnResumeAll.addEventListener('click', async () => {
    const targets = allItems.filter((i) => i.state === 'in_progress' && i.paused);
    await Promise.all(targets.map((i) => new Promise((r) => chrome.downloads.resume(i.id, () => { void chrome.runtime.lastError; r(); }))));
    showToast(t('toastResumedAll'));
    scheduleFullRefresh(60);
  });

  el.btnCancelAll.addEventListener('click', () => {
    const targets = allItems.filter((i) => i.state === 'in_progress');
    if (targets.length === 0) return;
    openConfirmDialog({
      title: t('dialogCancelAllTitle'),
      body: t('dialogCancelAllBody', [targets.length]),
      confirmText: t('dialogCancelAllConfirm'),
      danger: true,
      onConfirm: async () => {
        await Promise.all(targets.map((i) => new Promise((r) => chrome.downloads.cancel(i.id, () => { void chrome.runtime.lastError; r(); }))));
        showToast(t('toastCanceledAll'));
        scheduleFullRefresh(60);
      }
    });
  });

  // Multi-Select Controls
  el.btnTabSelect.addEventListener('click', () => setSelectMode(!selectMode));
  el.btnExitSelect.addEventListener('click', () => setSelectMode(false));

  el.btnSelectAll.addEventListener('click', () => {
    const allSelected = lastMatchedItems.length > 0 && lastMatchedItems.every((i) => selectedIds.has(i.id));
    if (allSelected) {
      selectedIds.clear();
    } else {
      for (const item of lastMatchedItems) {
        selectedIds.add(item.id);
      }
    }
    updateSelectBar();
    for (const [cardId, card] of cardDomMap.entries()) {
      syncCardSelectionVisual(card, selectedIds.has(cardId));
    }
  });

  el.btnCopySelected.addEventListener('click', async () => {
    const items = getExportTargets();
    const urls = Array.from(new Set(items.map(getPrimaryUrl).filter(Boolean)));
    if (urls.length === 0) {
      showToast(t('toastNoLink'));
      return;
    }
    await copyToClipboard(urls.join('\n'), t('toastUrlsCopiedCount', [urls.length]));
  });

  el.btnExportSelected.addEventListener('click', () => {
    exportHistoryCsv(getExportTargets());
  });

  el.btnRemoveSelected.addEventListener('click', async () => {
    const targets = Array.from(selectedIds)
      .map((id) => itemsById.get(id))
      .filter((item) => item && item.state !== 'in_progress');
    if (targets.length === 0) {
      showToast(t('toastNothingToClean'));
      return;
    }
    await Promise.all(targets.map((item) => eraseByQuery({ id: item.id })));
    for (const item of targets) {
      cleanupCardCache(item.id);
      itemsById.delete(item.id);
      selectedIds.delete(item.id);
    }
    const removedSet = new Set(targets.map((item) => item.id));
    allItems = allItems.filter((item) => !removedSet.has(item.id));
    renderList(true);
    showToast(t('toastCleanedCount', [targets.length]));
  });

  // Search, New Download Drawer & Header Buttons
  el.btnTogglePopupSearch.addEventListener('click', () => {
    const hiddenNow = el.filterSection.classList.toggle('hidden');
    el.btnTogglePopupSearch.classList.toggle('active-toggle', !hiddenNow);
    if (!hiddenNow) {
      syncChipsScrollableState();
      el.popupSearchInput.focus();
    }
  });

  function updateNewDlFilenameState() {
    const lines = el.newDlUrls.value
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    const isMulti = lines.length > 1;
    el.newDlFilename.disabled = isMulti;
    el.newDlFilename.placeholder = isMulti
      ? t('newDlFilenameDisabledMulti')
      : t('newDlFilenamePlaceholder');
  }

  function toggleNewDlDrawer() {
    const hiddenNow = el.newDownloadDrawer.classList.toggle('hidden');
    if (!hiddenNow) {
      updateNewDlFilenameState();
      el.newDlUrls.focus();
    }
  }

  el.btnPopupNewDl.addEventListener('click', toggleNewDlDrawer);
  el.btnTabNewDl.addEventListener('click', toggleNewDlDrawer);
  el.btnCloseNewDl.addEventListener('click', () => {
    el.newDownloadDrawer.classList.add('hidden');
  });
  el.newDlUrls.addEventListener('input', updateNewDlFilenameState);

  function isSafeCustomFilename(name) {
    if (!name) return true;
    if (name.includes('..')) return false;
    if (/[<>:"|?*\x00-\x1f]/.test(name)) return false;
    return true;
  }

  async function startManualDownloads() {
    const lines = el.newDlUrls.value
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (lines.length === 0) return;

    const customName = el.newDlFilename.value.trim().replace(/^[/\\]+/, '');
    if (lines.length === 1 && customName && !isSafeCustomFilename(customName)) {
      showToast(t('toastInvalidFilename'));
      el.newDlFilename.focus();
      return;
    }

    let started = 0;
    let failed = 0;

    for (const raw of lines) {
      const candidate = /^https?:|^ftp:/i.test(raw) ? raw : `https://${raw}`;
      let parsedUrl;
      try {
        parsedUrl = new URL(candidate);
        if (!/^https?:$|^ftp:$/i.test(parsedUrl.protocol)) {
          failed++;
          continue;
        }
      } catch {
        failed++;
        continue;
      }

      const opts = { url: parsedUrl.href };
      if (customName && lines.length === 1) opts.filename = customName;
      try {
        await chrome.downloads.download(opts);
        started++;
      } catch {
        failed++;
      }
    }

    if (started > 0) {
      el.newDlUrls.value = '';
      el.newDlFilename.value = '';
      updateNewDlFilenameState();
      el.newDownloadDrawer.classList.add('hidden');
      showToast(failed > 0 ? t('toastDownloadsPartial', [started, failed]) : t('toastDownloadsStarted', [started]));
      await refreshDownloads();
      setTimeout(() => refreshDownloads(), 450);
    } else {
      showToast(t('toastInvalidUrl'));
    }
  }

  el.btnStartNewDl.addEventListener('click', startManualDownloads);
  el.newDlUrls.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') startManualDownloads();
  });

  el.btnPopupMore.addEventListener('click', (e) => {
    e.stopPropagation();
    openMenuAnchoredTo(el.globalMenu, el.btnPopupMore);
  });

  el.btnTabMore.addEventListener('click', (e) => {
    e.stopPropagation();
    openMenuAnchoredTo(el.globalMenu, el.btnTabMore);
  });

  el.btnTabFolder.addEventListener('click', () => {
    chrome.downloads.showDefaultFolder();
  });

  el.btnPopupClose.addEventListener('click', () => {
    window.close();
  });

  async function openFullHistoryTab() {
    try {
      const targetUrl = chrome.runtime.getURL('manager.html?mode=tab');
      const tabs = await chrome.tabs.query({ url: chrome.runtime.getURL('manager.html*') });
      if (tabs && tabs.length > 0) {
        const tab = tabs[0];
        await chrome.tabs.update(tab.id, { active: true });
        if (tab.windowId) {
          await chrome.windows.update(tab.windowId, { focused: true });
        }
      } else {
        await chrome.tabs.create({ url: targetUrl });
      }
      if (!isTabMode) window.close();
    } catch {
      chrome.runtime.sendMessage({ type: 'OPEN_FULL_TAB' }, () => {
        void chrome.runtime.lastError;
        if (!isTabMode) window.close();
      });
    }
  }

  el.btnShowAllHistory.addEventListener('click', openFullHistoryTab);
  el.btnPopupMoreHint.addEventListener('click', openFullHistoryTab);

  // Pagination load more button + IntersectionObserver in Tab Mode
  function loadMoreItems() {
    tabVisibleLimit += TAB_PAGE_SIZE;
    renderList(true);
  }

  el.btnLoadMore.addEventListener('click', loadMoreItems);

  if (isTabMode && 'IntersectionObserver' in window) {
    loadMoreObserver = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting && !el.btnLoadMore.classList.contains('hidden')) {
          loadMoreItems();
        }
      }
    }, { rootMargin: '240px' });
    loadMoreObserver.observe(el.btnLoadMore);
  }

  // Global Menu Actions (using native bulk chrome.downloads.erase + confirmation for clean-all)
  async function performBulkErase(queries) {
    let totalErased = 0;
    const removedSet = new Set();

    for (const q of queries) {
      const res = await eraseByQuery(q);
      if (res.ok && res.ids.length > 0) {
        totalErased += res.ids.length;
        for (const id of res.ids) {
          removedSet.add(id);
          cleanupCardCache(id);
          itemsById.delete(id);
          selectedIds.delete(id);
        }
      }
    }

    if (removedSet.size > 0) {
      allItems = allItems.filter((item) => !removedSet.has(item.id));
      renderList(true);
      showToast(t('toastCleanedCount', [totalErased]));
    } else {
      showToast(t('toastNothingToClean'));
    }
  }

  el.globalMenu.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-gact]');
    if (!btn) return;
    const cmd = btn.dataset.gact;
    closeAllMenus();

    if (cmd === 'open-folder') {
      chrome.downloads.showDefaultFolder();
      return;
    }
    if (cmd === 'toggle-select') {
      setSelectMode(!selectMode);
      return;
    }
    if (cmd === 'export-urls') {
      exportUrlsTxt(getExportTargets());
      return;
    }
    if (cmd === 'export-csv') {
      exportHistoryCsv(getExportTargets());
      return;
    }
    if (cmd === 'open-settings') {
      openSettingsModal();
      return;
    }

    if (cmd === 'clean-completed') {
      await performBulkErase([{ state: 'complete' }]);
    } else if (cmd === 'clean-missing') {
      await performBulkErase([{ state: 'complete', exists: false }]);
    } else if (cmd === 'clean-failed') {
      await performBulkErase([{ state: 'interrupted' }]);
    } else if (cmd === 'clean-all') {
      const nonActiveCount = allItems.filter((i) => i.state !== 'in_progress').length;
      if (nonActiveCount === 0) {
        showToast(t('toastNothingToClean'));
        return;
      }
      openConfirmDialog({
        title: t('dialogCleanAllTitle'),
        body: t('dialogCleanAllBody', [nonActiveCount]),
        confirmText: t('dialogCleanAllConfirm'),
        danger: true,
        onConfirm: () => performBulkErase([{ state: 'complete' }, { state: 'interrupted' }])
      });
    }
  });

  // Search, Category Chips & Sorting
  function handleSearchChange(val) {
    searchQuery = val.trim();
    tabVisibleLimit = TAB_PAGE_SIZE;
    el.btnClearPopupSearch.classList.toggle('hidden', searchQuery.length === 0);
    el.btnClearTabSearch.classList.toggle('hidden', searchQuery.length === 0);
    renderList(true);
  }

  el.popupSearchInput.addEventListener('input', () => {
    handleSearchChange(el.popupSearchInput.value);
  });

  el.tabSearchInput.addEventListener('input', () => {
    handleSearchChange(el.tabSearchInput.value);
  });

  el.btnClearPopupSearch.addEventListener('click', () => {
    el.popupSearchInput.value = '';
    handleSearchChange('');
    el.popupSearchInput.focus();
  });

  el.btnClearTabSearch.addEventListener('click', () => {
    el.tabSearchInput.value = '';
    handleSearchChange('');
    el.tabSearchInput.focus();
  });

  // Category bar mouse wheel + click-and-drag horizontal scrolling (both Popup & Tab)
  let chipDragActive = false;
  let chipDragMoved = false;
  let chipDragStartX = 0;
  let chipDragStartScroll = 0;
  let suppressNextChipClick = false;

  function syncChipsScrollableState() {
    const canScroll = el.categoryBar.scrollWidth > el.categoryBar.clientWidth + 1;
    el.categoryBar.classList.toggle('is-scrollable', canScroll);
  }

  el.categoryBar.addEventListener('wheel', (e) => {
    if (el.categoryBar.scrollWidth <= el.categoryBar.clientWidth) return;
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      e.preventDefault();
      el.categoryBar.scrollLeft += e.deltaY;
    }
  }, { passive: false });

  el.categoryBar.addEventListener('mousedown', (e) => {
    if (e.button !== 0) return;
    if (el.categoryBar.scrollWidth <= el.categoryBar.clientWidth) return;
    // Ignore clicks on the native horizontal scrollbar itself
    const rect = el.categoryBar.getBoundingClientRect();
    if (e.clientY > rect.top + el.categoryBar.clientHeight) return;
    chipDragActive = true;
    chipDragMoved = false;
    chipDragStartX = e.clientX;
    chipDragStartScroll = el.categoryBar.scrollLeft;
  });

  window.addEventListener('mousemove', (e) => {
    if (!chipDragActive) return;
    const dx = e.clientX - chipDragStartX;
    if (!chipDragMoved && Math.abs(dx) >= 5) {
      chipDragMoved = true;
      el.categoryBar.classList.add('is-dragging');
    }
    if (chipDragMoved) {
      e.preventDefault();
      el.categoryBar.scrollLeft = chipDragStartScroll - dx;
    }
  });

  function endChipDrag() {
    if (!chipDragActive) return;
    chipDragActive = false;
    el.categoryBar.classList.remove('is-dragging');
    if (chipDragMoved) {
      chipDragMoved = false;
      suppressNextChipClick = true;
      setTimeout(() => {
        suppressNextChipClick = false;
      }, 0);
    }
  }

  window.addEventListener('mouseup', endChipDrag);
  window.addEventListener('blur', endChipDrag);
  window.addEventListener('resize', syncChipsScrollableState);
  if ('ResizeObserver' in window) {
    new ResizeObserver(syncChipsScrollableState).observe(el.categoryBar);
  }

  el.categoryBar.addEventListener('click', (e) => {
    if (suppressNextChipClick) {
      e.preventDefault();
      e.stopPropagation();
      suppressNextChipClick = false;
      return;
    }
    const chip = e.target.closest('.cr-chip');
    if (!chip) return;
    currentCategory = chip.dataset.cat || 'all';
    tabVisibleLimit = TAB_PAGE_SIZE;
    for (const c of el.categoryBar.querySelectorAll('.cr-chip')) {
      const isActive = c === chip;
      c.classList.toggle('active', isActive);
      c.setAttribute('aria-selected', isActive ? 'true' : 'false');
    }
    scrollToListTop();
    renderList(true);
  });

  el.sortSelect.addEventListener('change', () => {
    currentSort = el.sortSelect.value || 'date-desc';
    tabVisibleLimit = TAB_PAGE_SIZE;
    scrollToListTop();
    renderList(true);
  });

  // Reusable Confirm Dialog & Settings Modal
  el.btnCancelConfirm.addEventListener('click', closeConfirmDialog);

  el.btnSubmitConfirm.addEventListener('click', async () => {
    const action = pendingConfirmAction;
    closeConfirmDialog();
    if (typeof action === 'function') {
      await action();
    }
  });

  el.confirmDialog.addEventListener('click', (e) => {
    if (e.target === el.confirmDialog) closeConfirmDialog();
  });

  el.btnCloseSettings.addEventListener('click', closeSettingsModal);
  el.settingsModal.addEventListener('click', (e) => {
    if (e.target === el.settingsModal) closeSettingsModal();
  });

  // Focus trap inside dialogs
  function trapDialogFocus(e, backdropEl) {
    if (e.key !== 'Tab' || backdropEl.classList.contains('hidden')) return;
    const focusables = getFocusableElements(backdropEl);
    if (focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  el.confirmDialog.addEventListener('keydown', (e) => trapDialogFocus(e, el.confirmDialog));
  el.settingsModal.addEventListener('keydown', (e) => trapDialogFocus(e, el.settingsModal));

  // Settings Handlers
  el.chkHideNative.addEventListener('change', () => {
    saveSettings({ hideNativeBubble: el.chkHideNative.checked });
  });

  el.chkOpenPopupOnComplete.addEventListener('change', () => {
    saveSettings({ openPopupOnComplete: el.chkOpenPopupOnComplete.checked });
  });

  el.chkShowBadge.addEventListener('change', () => {
    saveSettings({ showBadge: el.chkShowBadge.checked });
  });

  el.chkNotify.addEventListener('change', () => {
    saveSettings({ notifyOnComplete: el.chkNotify.checked });
  });

  el.chkNotifyError.addEventListener('change', () => {
    saveSettings({ notifyOnError: el.chkNotifyError.checked });
  });

  el.chkRedirectDownloads.addEventListener('change', async () => {
    const wantEnable = el.chkRedirectDownloads.checked;
    if (wantEnable) {
      let granted = false;
      if (chrome.permissions && chrome.permissions.request) {
        try {
          granted = await chrome.permissions.request({ permissions: ['tabs'] });
        } catch {
          granted = false;
        }
      }
      if (!granted) {
        el.chkRedirectDownloads.checked = false;
        showToast(t('toastTabsPermissionDenied'));
        return;
      }
      await saveSettings({ redirectDownloadsPage: true });
    } else {
      await saveSettings({ redirectDownloadsPage: false });
      if (chrome.permissions && chrome.permissions.remove) {
        chrome.permissions.remove({ permissions: ['tabs'] }).catch(() => {});
      }
    }
  });

  el.selTheme.addEventListener('change', () => {
    saveSettings({ theme: el.selTheme.value });
  });

  el.btnOpenShortcuts.addEventListener('click', () => {
    chrome.tabs.create({ url: 'chrome://extensions/shortcuts' });
  });

  window.matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => {
    if (settings.theme === 'system') {
      saveSettings({ theme: 'system' });
    }
  });

  // Global Dismiss & Keyboard Shortcuts
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.cr-menu')) {
      closeAllMenus();
    }
  });

  document.addEventListener('keydown', (e) => {
    if ((e.key === '/' || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f')) &&
        !['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) {
      e.preventDefault();
      if (isTabMode) {
        el.tabSearchInput.focus();
      } else {
        el.filterSection.classList.remove('hidden');
        el.btnTogglePopupSearch.classList.add('active-toggle');
        el.popupSearchInput.focus();
      }
    } else if (e.key === 'Escape') {
      if (activeMenuEl) {
        closeAllMenus(true);
      } else if (!el.confirmDialog.classList.contains('hidden')) {
        closeConfirmDialog();
      } else if (!el.settingsModal.classList.contains('hidden')) {
        closeSettingsModal();
      } else if (!el.newDownloadDrawer.classList.contains('hidden')) {
        el.newDownloadDrawer.classList.add('hidden');
      } else if (document.activeElement === el.tabSearchInput || document.activeElement === el.popupSearchInput) {
        if (searchQuery) {
          el.tabSearchInput.value = '';
          el.popupSearchInput.value = '';
          handleSearchChange('');
        } else {
          document.activeElement.blur();
        }
      } else if (selectMode) {
        setSelectMode(false);
      }
    }
  });

  // Live Listeners (Session Projection + Local Settings Sync + Native Download Events)
  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === 'session' && changes[PROJECTION_KEY] && changes[PROJECTION_KEY].newValue) {
      applySessionProjection(changes[PROJECTION_KEY].newValue);
    } else if (areaName === 'local' && changes.settings && changes.settings.newValue) {
      settings = { ...DEFAULT_SETTINGS, ...changes.settings.newValue };
      syncSettingsControls();
      applyTheme(settings.theme);
    }
  });

  chrome.downloads.onCreated.addListener(() => scheduleFullRefresh(60));
  chrome.downloads.onChanged.addListener((delta) => {
    if (delta.state || delta.filename || delta.exists || delta.danger || delta.paused || delta.canResume || delta.error) {
      scheduleFullRefresh(80);
    }
  });
  chrome.downloads.onErased.addListener((id) => {
    pendingErasedIds.add(id);
    if (erasedFlushTimer) return;
    erasedFlushTimer = setTimeout(() => {
      erasedFlushTimer = null;
      const batch = new Set(pendingErasedIds);
      pendingErasedIds.clear();
      for (const remId of batch) {
        cleanupCardCache(remId);
        itemsById.delete(remId);
        selectedIds.delete(remId);
      }
      allItems = allItems.filter((item) => !batch.has(item.id));
      renderList(true);
    }, 60);
  });

  // Boot
  (async function init() {
    applyStaticI18n();
    syncChipsScrollableState();
    await loadSettings();
    if (chrome.storage.session) {
      try {
        const sess = await chrome.storage.session.get(PROJECTION_KEY);
        if (sess && sess[PROJECTION_KEY]) {
          applySessionProjection(sess[PROJECTION_KEY]);
        }
      } catch {
        // Ignore
      }
    }
    await refreshDownloads(true);
  })();
})();

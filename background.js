// İndirilenler / Downloads - Backend Service Worker (projection & reconcile architecture)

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

const PROJECTION_KEY = 'downloads_projection';
const ACTIVE_RECONCILE_ALARM = 'active-downloads-reconcile';
const ACTIVE_POLL_MS = 500;
const UI_DISABLE_THROTTLE_MS = 5000;
const OFFSCREEN_URL = 'offscreen.html';

// Chrome Safe Browsing / Enterprise danger states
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

function t(key, subs) {
  try {
    const msg = chrome.i18n.getMessage(key, subs);
    return msg || key;
  } catch {
    return key;
  }
}

// Runtime state
const speedSamples = new Map();     // id -> Array<{ t: number, b: number }>
const computedSpeeds = new Map();   // id -> bytesPerSec
const pendingRefreshIds = new Set();
const pendingRemovedIds = new Set();
const notifiedDangerIds = new Set();
const redirectingTabIds = new Set();

let refreshQueueTimer = null;
let activePollTimer = null;
let activePollInFlight = false;
let clearCheckTimer = null;
let offscreenCloseTimer = null;
let offscreenInFlight = false;
let lastUiApplyAt = 0;
let lastAutoPopupAt = 0;
let lastIconKey = '';
let projectionSeq = 0;
let initPromise = null;
let contextMenuChain = Promise.resolve();

function getDangerStatus(item) {
  if (!item) return 'safe';
  const isBlockedErr = item.state === 'interrupted' && item.error && BLOCKED_DANGER_ERRORS.has(item.error);
  const isInProgressDanger = item.state === 'in_progress' && item.danger && !SAFE_DANGER_TYPES.has(item.danger);
  if (!isInProgressDanger && !isBlockedErr) return 'safe';
  if (WAITING_DANGER_TYPES.has(item.danger)) return 'scanning';
  if (BLOCKED_DANGER_TYPES.has(item.danger) || isBlockedErr) return 'blocked';
  return 'action_required';
}

function extractBaseName(pathOrUrl) {
  const fallback = t('defaultFileName');
  if (!pathOrUrl) return fallback;
  const cleaned = String(pathOrUrl).split('?')[0].split('#')[0];
  const parts = cleaned.replace(/\\/g, '/').split('/');
  const last = parts[parts.length - 1] || fallback;
  try {
    return decodeURIComponent(last);
  } catch {
    return last;
  }
}

function normalizeDownloadItem(item) {
  if (!item) return null;
  const dangerStatus = getDangerStatus(item);
  return {
    id: item.id,
    state: item.state || 'in_progress',
    filename: item.filename || '',
    basename: extractBaseName(item.filename || item.finalUrl || item.url),
    mime: item.mime || '',
    url: item.url || '',
    finalUrl: item.finalUrl || item.url || '',
    referrer: item.referrer || '',
    bytesReceived: typeof item.bytesReceived === 'number' ? item.bytesReceived : 0,
    totalBytes: typeof item.totalBytes === 'number' ? item.totalBytes : 0,
    fileSize: typeof item.fileSize === 'number' ? item.fileSize : -1,
    estimatedEndTime: item.estimatedEndTime || null,
    startTime: item.startTime || '',
    endTime: item.endTime || null,
    paused: Boolean(item.paused),
    canResume: Boolean(item.canResume),
    exists: typeof item.exists === 'boolean' ? item.exists : true,
    error: item.error || null,
    danger: item.danger || 'safe',
    dangerStatus,
    speed: computedSpeeds.get(item.id) || 0
  };
}

async function getSettings() {
  try {
    const stored = await chrome.storage.local.get('settings');
    return { ...DEFAULT_SETTINGS, ...(stored.settings || {}) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

async function ensureNativeUiState(force = false) {
  const now = Date.now();
  if (!force && now - lastUiApplyAt < UI_DISABLE_THROTTLE_MS) return;
  lastUiApplyAt = now;

  const settings = await getSettings();
  const shouldEnableNative = !settings.hideNativeBubble;

  if (chrome.downloads && typeof chrome.downloads.setUiOptions === 'function') {
    try {
      await chrome.downloads.setUiOptions({ enabled: shouldEnableNative });
      return;
    } catch (err) {
      console.warn('setUiOptions error:', err);
    }
  }
}

async function setToolbarIconState(stateKey, isLight) {
  const key = `${stateKey}:${isLight ? 'light' : 'dark'}`;
  if (key === lastIconKey) return;
  lastIconKey = key;

  let path;
  if (stateKey === 'active') {
    path = {
      16: 'icons/toolbar_active16.png',
      24: 'icons/toolbar_active24.png',
      32: 'icons/toolbar_active32.png',
      48: 'icons/toolbar_active48.png'
    };
  } else if (isLight) {
    path = {
      16: 'icons/toolbar_light16.png',
      24: 'icons/toolbar_light24.png',
      32: 'icons/toolbar_light32.png',
      48: 'icons/toolbar_light48.png'
    };
  } else {
    path = {
      16: 'icons/toolbar_dark16.png',
      24: 'icons/toolbar_dark24.png',
      32: 'icons/toolbar_dark32.png',
      48: 'icons/toolbar_dark48.png'
    };
  }

  try {
    await chrome.action.setIcon({ path });
  } catch {
    // Ignore transient icon error
  }
}

async function hasOffscreenDocument() {
  if (chrome.runtime && typeof chrome.runtime.getContexts === 'function') {
    try {
      const contexts = await chrome.runtime.getContexts({
        contextTypes: ['OFFSCREEN_DOCUMENT'],
        documentUrls: [chrome.runtime.getURL(OFFSCREEN_URL)]
      });
      return contexts.length > 0;
    } catch {
      // Fallback below
    }
  }
  if (chrome.offscreen && typeof chrome.offscreen.hasDocument === 'function') {
    try {
      return await chrome.offscreen.hasDocument();
    } catch {
      return false;
    }
  }
  return false;
}

async function closeOffscreenDocumentSafe() {
  if (offscreenCloseTimer) {
    clearTimeout(offscreenCloseTimer);
    offscreenCloseTimer = null;
  }
  offscreenInFlight = false;
  if (!chrome.offscreen || typeof chrome.offscreen.closeDocument !== 'function') return;
  try {
    if (await hasOffscreenDocument()) {
      await chrome.offscreen.closeDocument();
    }
  } catch {
    // Already closed
  }
}

async function detectSystemThemeViaOffscreen() {
  if (!chrome.offscreen || typeof chrome.offscreen.createDocument !== 'function') return;
  if (offscreenInFlight) return;

  const settings = await getSettings();
  if (settings.theme !== 'system') return;

  offscreenInFlight = true;
  try {
    if (await hasOffscreenDocument()) {
      await closeOffscreenDocumentSafe();
      offscreenInFlight = true;
    }
    await chrome.offscreen.createDocument({
      url: OFFSCREEN_URL,
      reasons: ['MATCH_MEDIA'],
      justification: 'Detect Chrome/OS light or dark color scheme to set matching toolbar icon.'
    });
    offscreenCloseTimer = setTimeout(() => {
      closeOffscreenDocumentSafe().catch(() => {});
    }, 3000);
  } catch {
    offscreenInFlight = false;
  }
}

function createContextMenuItem(props) {
  return new Promise((resolve) => {
    chrome.contextMenus.create(props, () => {
      void chrome.runtime.lastError;
      resolve();
    });
  });
}

function setupContextMenus() {
  contextMenuChain = contextMenuChain
    .then(() => new Promise((resolve) => {
      chrome.contextMenus.removeAll(() => {
        void chrome.runtime.lastError;
        resolve();
      });
    }))
    .then(async () => {
      await createContextMenuItem({
        id: 'quick-download-media',
        title: t('ctxDownloadLink'),
        contexts: ['link', 'image', 'video', 'audio']
      });
      await createContextMenuItem({
        id: 'open-full-manager',
        title: t('ctxOpenFullManager'),
        contexts: ['action']
      });
      await createContextMenuItem({
        id: 'open-default-folder',
        title: t('ctxOpenDefaultFolder'),
        contexts: ['action']
      });
    })
    .catch(() => {});
  return contextMenuChain;
}

async function openOrFocusFullManager() {
  const targetUrl = chrome.runtime.getURL('manager.html?mode=tab');
  const tabs = await chrome.tabs.query({ url: chrome.runtime.getURL('manager.html*') });
  if (tabs.length > 0) {
    const tab = tabs[0];
    await chrome.tabs.update(tab.id, { active: true });
    if (tab.windowId) {
      await chrome.windows.update(tab.windowId, { focused: true });
    }
  } else {
    await chrome.tabs.create({ url: targetUrl });
  }
}

async function tryAutoOpenPopupOnComplete(item) {
  if (!chrome.action || typeof chrome.action.openPopup !== 'function') return;

  // Skip our own extension blob exports (e.g. .txt / .csv export)
  const extBlobPrefix = `blob:${chrome.runtime.getURL('')}`;
  if (item && typeof item.url === 'string' && item.url.startsWith(extBlobPrefix)) return;

  const now = Date.now();
  if (now - lastAutoPopupAt < 1500) return;

  try {
    // Skip if popup is already open
    if (chrome.runtime && typeof chrome.runtime.getContexts === 'function') {
      const popups = await chrome.runtime.getContexts({ contextTypes: ['POPUP'] });
      if (popups.length > 0) return;
    }

    const win = await chrome.windows.getLastFocused({ windowTypes: ['normal'] });
    if (!win || !win.focused) return;

    // Skip if user is already actively viewing our full manager tab in that window
    const ownTabs = await chrome.tabs.query({
      windowId: win.id,
      active: true,
      url: chrome.runtime.getURL('manager.html*')
    });
    if (ownTabs && ownTabs.length > 0) return;

    lastAutoPopupAt = now;
    try {
      await chrome.action.openPopup({ windowId: win.id });
    } catch {
      await chrome.action.openPopup();
    }
  } catch {
    // Window unfocused, another popup open, or unsupported Chrome version (<127)
  }
}

function recordSpeedSample(item) {
  const now = Date.now();
  if (!item || item.state !== 'in_progress' || item.paused) {
    computedSpeeds.set(item.id, 0);
    speedSamples.delete(item.id);
    return;
  }

  let arr = speedSamples.get(item.id);
  if (!arr) {
    arr = [];
    speedSamples.set(item.id, arr);
  }
  arr.push({ t: now, b: item.bytesReceived || 0 });

  const cutoff = now - 3500;
  while (arr.length > 2 && arr[0].t < cutoff) {
    arr.shift();
  }

  if (arr.length >= 2) {
    const first = arr[0];
    const last = arr[arr.length - 1];
    const dt = (last.t - first.t) / 1000;
    if (dt > 0.12) {
      const delta = last.b - first.b;
      computedSpeeds.set(item.id, delta > 0 ? delta / dt : 0);
    }
  }
}

async function getDownloadSnapshot(query = null) {
  const searchQuery = query && typeof query === 'object' ? { ...query } : { orderBy: ['-startTime'] };
  if (Array.isArray(searchQuery.ids)) {
    const fetched = await Promise.all(
      searchQuery.ids
        .filter((id) => typeof id === 'number')
        .map(async (id) => {
          const res = await chrome.downloads.search({ id });
          return res && res[0] ? normalizeDownloadItem(res[0]) : null;
        })
    );
    return fetched.filter(Boolean);
  }

  if (!searchQuery.orderBy) {
    searchQuery.orderBy = ['-startTime'];
  }
  const items = await chrome.downloads.search(searchQuery);
  return (items || []).filter(Boolean).map(normalizeDownloadItem);
}

async function syncActiveAlarm(hasActive) {
  try {
    const existing = await chrome.alarms.get(ACTIVE_RECONCILE_ALARM);
    if (hasActive && !existing) {
      try {
        await chrome.alarms.create(ACTIVE_RECONCILE_ALARM, { periodInMinutes: 0.5 });
      } catch {
        await chrome.alarms.create(ACTIVE_RECONCILE_ALARM, { periodInMinutes: 1 });
      }
    } else if (!hasActive && existing) {
      await chrome.alarms.clear(ACTIVE_RECONCILE_ALARM);
    }
  } catch {
    // Ignore alarm errors
  }
}

function syncActivePolling(hasActive) {
  if (hasActive) {
    if (!activePollTimer) {
      activePollTimer = setInterval(() => {
        if (!activePollInFlight) {
          activePollInFlight = true;
          reconcileActiveDownloads(false).finally(() => {
            activePollInFlight = false;
          });
        }
      }, ACTIVE_POLL_MS);
    }
  } else if (activePollTimer) {
    clearInterval(activePollTimer);
    activePollTimer = null;
    activePollInFlight = false;
  }
}

async function writeSessionProjection(activeNormalized, removedIds = []) {
  if (!chrome.storage.session) return;
  const activeById = {};
  for (const item of activeNormalized) {
    activeById[item.id] = item;
  }
  try {
    await chrome.storage.session.set({
      [PROJECTION_KEY]: {
        seq: ++projectionSeq,
        updatedAt: Date.now(),
        activeById,
        removedIds
      }
    });
  } catch {
    // Ignore session quota/unavailable
  }
}

async function reconcileActiveDownloads(justCompleted = false, removedIds = []) {
  const settings = await getSettings();
  const isLight = settings.theme === 'light' || (settings.theme === 'system' && settings.resolvedLight);

  const rawActive = await chrome.downloads.search({ state: 'in_progress', orderBy: ['-startTime'] });
  const activeIds = new Set(rawActive.map((i) => i.id));

  for (const id of Array.from(speedSamples.keys())) {
    if (!activeIds.has(id)) {
      speedSamples.delete(id);
      computedSpeeds.delete(id);
    }
  }
  for (const id of Array.from(notifiedDangerIds)) {
    if (!activeIds.has(id)) {
      notifiedDangerIds.delete(id);
    }
  }

  for (const item of rawActive) {
    recordSpeedSample(item);
  }

  const normalizedActive = rawActive.map(normalizeDownloadItem).filter(Boolean);
  await writeSessionProjection(normalizedActive, removedIds);

  const hasActive = normalizedActive.length > 0;
  await setToolbarIconState(hasActive ? 'active' : 'idle', isLight);
  syncActivePolling(hasActive);
  await syncActiveAlarm(hasActive);

  if (!settings.showBadge) {
    await chrome.action.setBadgeText({ text: '' });
    return;
  }

  if (hasActive) {
    if (clearCheckTimer) {
      clearTimeout(clearCheckTimer);
      clearCheckTimer = null;
    }

    const hasActionRequiredDanger = normalizedActive.some((i) => i.dangerStatus === 'action_required');
    if (hasActionRequiredDanger) {
      await chrome.action.setBadgeBackgroundColor({ color: '#e37400' });
      await chrome.action.setBadgeText({ text: '!' });
    } else if (normalizedActive.every((i) => i.paused)) {
      await chrome.action.setBadgeBackgroundColor({ color: '#5f6368' });
      await chrome.action.setBadgeText({ text: String(normalizedActive.length) });
    } else if (normalizedActive.length === 1 && normalizedActive[0].totalBytes > 0) {
      const pct = Math.min(
        99,
        Math.max(0, Math.floor((normalizedActive[0].bytesReceived / normalizedActive[0].totalBytes) * 100))
      );
      await chrome.action.setBadgeBackgroundColor({ color: '#1a73e8' });
      await chrome.action.setBadgeText({ text: `${pct}%` });
    } else {
      await chrome.action.setBadgeBackgroundColor({ color: '#1a73e8' });
      await chrome.action.setBadgeText({ text: String(normalizedActive.length) });
    }
  } else {
    if (justCompleted) {
      await chrome.action.setBadgeBackgroundColor({ color: '#188038' });
      await chrome.action.setBadgeText({ text: '✓' });
      if (clearCheckTimer) clearTimeout(clearCheckTimer);
      clearCheckTimer = setTimeout(() => {
        chrome.action.setBadgeText({ text: '' }).catch(() => {});
        clearCheckTimer = null;
      }, 3500);
    } else if (!clearCheckTimer) {
      await chrome.action.setBadgeText({ text: '' });
    }
  }
}

function queueDownloadRefresh(id, completedNow = false) {
  if (typeof id === 'number') pendingRefreshIds.add(id);
  if (completedNow) {
    const removedBatch = Array.from(pendingRemovedIds);
    pendingRemovedIds.clear();
    reconcileActiveDownloads(true, removedBatch).catch(() => {});
    return;
  }
  if (refreshQueueTimer) return;
  refreshQueueTimer = setTimeout(() => {
    refreshQueueTimer = null;
    pendingRefreshIds.clear();
    const removedBatch = Array.from(pendingRemovedIds);
    pendingRemovedIds.clear();
    reconcileActiveDownloads(false, removedBatch).catch(() => {});
  }, 80);
}

function initializeServiceWorker() {
  if (initPromise) return initPromise;
  initPromise = (async () => {
    try {
      const stored = await chrome.storage.local.get('settings');
      if (!stored.settings) {
        await chrome.storage.local.set({ settings: DEFAULT_SETTINGS });
      }
      await ensureNativeUiState(true);
      await setupContextMenus();
      await reconcileActiveDownloads(false);
    } catch (err) {
      console.warn('initializeServiceWorker error:', err);
    }
    detectSystemThemeViaOffscreen().catch(() => {});
  })().finally(() => {
    initPromise = null;
  });
  return initPromise;
}

// Service Worker Lifecycle
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    Promise.all([
      self.clients ? self.clients.claim() : Promise.resolve(),
      initializeServiceWorker()
    ])
  );
});

chrome.runtime.onInstalled.addListener(() => {
  initializeServiceWorker().catch(() => {});
});

chrome.runtime.onStartup.addListener(() => {
  ensureNativeUiState(true).catch(() => {});
  reconcileActiveDownloads(false).catch(() => {});
  detectSystemThemeViaOffscreen().catch(() => {});
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.settings) {
    ensureNativeUiState(true).catch(() => {});
    reconcileActiveDownloads(false).catch(() => {});
  }
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm && alarm.name === ACTIVE_RECONCILE_ALARM) {
    reconcileActiveDownloads(false).catch(() => {});
  }
});

// Sync setting if optional 'tabs' permission is revoked externally
if (chrome.permissions && chrome.permissions.onRemoved) {
  chrome.permissions.onRemoved.addListener(async (perms) => {
    if (perms && Array.isArray(perms.permissions) && perms.permissions.includes('tabs')) {
      const settings = await getSettings();
      if (settings.redirectDownloadsPage) {
        await chrome.storage.local.set({
          settings: { ...settings, redirectDownloadsPage: false }
        });
      }
    }
  });
}

// Optional Ctrl+J / chrome://downloads redirect (only active when user opts in & grants tabs permission)
if (chrome.tabs && chrome.tabs.onUpdated) {
  chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
    const url = changeInfo.url || (tab && tab.url) || '';
    if (!url || !/^chrome:\/\/downloads(?:\/|\?|#|$)/i.test(url)) return;
    if (redirectingTabIds.has(tabId)) return;

    redirectingTabIds.add(tabId);
    (async () => {
      try {
        const settings = await getSettings();
        if (!settings.redirectDownloadsPage) return;

        const targetUrl = chrome.runtime.getURL('manager.html?mode=tab');
        const existing = await chrome.tabs.query({ url: chrome.runtime.getURL('manager.html*') });
        const otherTab = existing.find((item) => item.id !== tabId);

        if (otherTab) {
          await chrome.tabs.update(otherTab.id, { active: true });
          if (otherTab.windowId) {
            await chrome.windows.update(otherTab.windowId, { focused: true });
          }
          await chrome.tabs.remove(tabId).catch(() => {});
        } else {
          await chrome.tabs.update(tabId, { url: targetUrl });
        }
      } catch {
        // Tab may already be closed or permission revoked
      } finally {
        setTimeout(() => redirectingTabIds.delete(tabId), 500);
      }
    })();
  });
}

// Download Listeners
chrome.downloads.onCreated.addListener((item) => {
  ensureNativeUiState(false).catch(() => {});
  queueDownloadRefresh(item.id, false);
});

chrome.downloads.onErased.addListener((downloadId) => {
  speedSamples.delete(downloadId);
  computedSpeeds.delete(downloadId);
  notifiedDangerIds.delete(downloadId);
  pendingRemovedIds.add(downloadId);
  queueDownloadRefresh(null, false);
});

chrome.downloads.onChanged.addListener(async (delta) => {
  const completedNow = Boolean(delta.state && delta.state.current === 'complete');
  const interruptedNow = Boolean(delta.state && delta.state.current === 'interrupted');
  const dangerChanged = Boolean(delta.danger && delta.danger.current);

  queueDownloadRefresh(delta.id, completedNow);

  if (!completedNow && !interruptedNow && !dangerChanged) return;

  const settings = await getSettings();

  if (completedNow && (settings.notifyOnComplete || settings.openPopupOnComplete)) {
    const items = await chrome.downloads.search({ id: delta.id });
    const item = items && items[0];
    if (item) {
      if (settings.notifyOnComplete) {
        const name = extractBaseName(item.filename || item.finalUrl || item.url);
        chrome.notifications.create(`dl-done-${delta.id}`, {
          type: 'basic',
          iconUrl: 'icons/icon128.png',
          title: t('notifCompleteTitle'),
          message: name
        });
      }
      if (settings.openPopupOnComplete) {
        tryAutoOpenPopupOnComplete(item).catch(() => {});
      }
    }
  }

  if (interruptedNow && settings.notifyOnError) {
    const items = await chrome.downloads.search({ id: delta.id });
    const item = items && items[0];
    if (item && item.error !== 'USER_CANCELED' && item.error !== 'USER_SHUTDOWN') {
      const name = extractBaseName(item.filename || item.finalUrl || item.url);
      const errKey = ERROR_I18N_KEYS[item.error];
      const errLabel = errKey ? t(errKey) : t('statusFailed');
      chrome.notifications.create(`dl-err-${delta.id}`, {
        type: 'basic',
        iconUrl: 'icons/icon128.png',
        title: t('notifFailedTitle'),
        message: `${name} — ${errLabel}`
      });
    }
  }

  if (dangerChanged && settings.notifyOnError && !notifiedDangerIds.has(delta.id)) {
    const items = await chrome.downloads.search({ id: delta.id });
    const item = items && items[0];
    if (item && getDangerStatus(item) === 'action_required') {
      notifiedDangerIds.add(delta.id);
      const name = extractBaseName(item.filename || item.finalUrl || item.url);
      chrome.notifications.create(`dl-danger-${delta.id}`, {
        type: 'basic',
        iconUrl: 'icons/icon128.png',
        title: t('notifDangerTitle'),
        message: t('notifDangerBody', [name])
      });
    }
  }
});

chrome.contextMenus.onClicked.addListener((info) => {
  if (info.menuItemId === 'quick-download-media') {
    const targetUrl = info.linkUrl || info.srcUrl;
    if (targetUrl && /^https?:|^ftp:|^data:|^blob:/i.test(targetUrl)) {
      chrome.downloads.download({ url: targetUrl }).catch(() => {});
    }
  } else if (info.menuItemId === 'open-full-manager') {
    openOrFocusFullManager();
  } else if (info.menuItemId === 'open-default-folder') {
    chrome.downloads.showDefaultFolder();
  }
});

chrome.commands.onCommand.addListener((command) => {
  if (command === 'open-full-manager') {
    openOrFocusFullManager();
  }
});

chrome.notifications.onClicked.addListener((notifId) => {
  if (notifId.startsWith('dl-done-')) {
    const id = Number(notifId.replace('dl-done-', ''));
    if (!Number.isNaN(id)) {
      chrome.downloads.show(id);
    }
  } else if (notifId.startsWith('dl-err-') || notifId.startsWith('dl-danger-')) {
    openOrFocusFullManager();
  }
  chrome.notifications.clear(notifId);
});

// RPC Message Handler for Popup, Tab & Offscreen
chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (!msg || typeof msg !== 'object') return false;

  if (msg.type === 'OFFSCREEN_THEME_RESULT') {
    (async () => {
      const settings = await getSettings();
      const isLight = Boolean(msg.isLight);
      if (settings.resolvedLight !== isLight) {
        await chrome.storage.local.set({
          settings: { ...settings, resolvedLight: isLight }
        });
      } else {
        await reconcileActiveDownloads(false);
      }
      await closeOffscreenDocumentSafe();
      sendResponse({ ok: true });
    })().catch(() => {
      closeOffscreenDocumentSafe().catch(() => {});
      sendResponse({ ok: false });
    });
    return true;
  }

  if (msg.type === 'GET_SNAPSHOT') {
    getDownloadSnapshot(msg.query || null)
      .then((items) => sendResponse({ ok: true, items }))
      .catch((err) => sendResponse({ ok: false, error: String(err), items: [] }));
    return true;
  }

  if (msg.type === 'OPEN_FULL_TAB') {
    openOrFocusFullManager()
      .then(() => sendResponse({ ok: true }))
      .catch(() => sendResponse({ ok: false }));
    return true;
  }

  return false;
});

/**
 * Background Service Worker for TapeStream Modern Stock Ticker
 * Supports multi-window stacked tickers & Document PiP management
 */

importScripts('shared.js');

// Track all active ticker windows in stacking order [bottom/0, stacked/1, stacked/2, ...]
let activeTickerWindowIds = [];

// Clean up tracked window ID when any window is closed and restack remaining
chrome.windows.onRemoved.addListener(async (windowId) => {
  const idx = activeTickerWindowIds.indexOf(windowId);
  if (idx !== -1) {
    activeTickerWindowIds.splice(idx, 1);
    await chrome.storage.local.set({ 'tapestream_active_windows': activeTickerWindowIds });
    // Re-stack remaining open ticker windows so there are no empty gaps
    repositionAllStackedWindows();
  }
});

/**
 * Determine display workArea and calculate window bounds for a specific stack index
 */
async function getDisplayBoundsForStack(stackIndex = 0, position = 'bottom', barHeight = 56, screenInfo = null) {
  const bHeight = Math.round(barHeight || 56);

  // 1. If caller provided exact screen dimensions
  if (screenInfo && screenInfo.availWidth && screenInfo.availHeight) {
    const availLeft = Math.round(screenInfo.availLeft || 0);
    const availTop = Math.round(screenInfo.availTop || 0);
    const availWidth = Math.round(screenInfo.availWidth);
    const availHeight = Math.round(screenInfo.availHeight);

    const calculatedTop = position === 'top'
      ? availTop + (stackIndex * bHeight)
      : Math.max(availTop, availTop + availHeight - ((stackIndex + 1) * bHeight));

    return {
      left: availLeft,
      top: calculatedTop,
      width: availWidth,
      height: bHeight
    };
  }

  // 2. Query system.display API
  try {
    const displays = await chrome.system.display.getInfo();
    const primary = displays.find(d => d.isPrimary) || displays[0];
    if (primary && primary.workArea) {
      const { left, top, width, height } = primary.workArea;
      const calculatedTop = position === 'top'
        ? top + (stackIndex * bHeight)
        : Math.max(top, top + height - ((stackIndex + 1) * bHeight));

      return {
        left: Math.round(left),
        top: Math.round(calculatedTop),
        width: Math.round(width),
        height: bHeight
      };
    }
  } catch (err) {
    console.warn('system.display query failed, using fallback:', err);
  }

  // Fallback defaults (1080p)
  return {
    left: 0,
    top: position === 'top' ? stackIndex * bHeight : Math.max(0, 1080 - ((stackIndex + 1) * bHeight)),
    width: 1920,
    height: bHeight
  };
}

/**
 * Clean invalid/closed window IDs from array
 */
async function pruneDeadWindows() {
  const alive = [];
  for (const winId of activeTickerWindowIds) {
    try {
      const win = await chrome.windows.get(winId);
      if (win) alive.push(winId);
    } catch (e) {
      // Window is closed
    }
  }
  activeTickerWindowIds = alive;
  await chrome.storage.local.set({ 'tapestream_active_windows': activeTickerWindowIds });
  return alive;
}

/**
 * Re-stack all active ticker windows to eliminate gaps
 */
async function repositionAllStackedWindows(screenInfo = null) {
  await pruneDeadWindows();
  const settings = await getSettings();

  for (let i = 0; i < activeTickerWindowIds.length; i++) {
    const winId = activeTickerWindowIds[i];
    const bounds = await getDisplayBoundsForStack(i, settings.position, settings.barHeight || 56, screenInfo);
    try {
      await chrome.windows.update(winId, {
        left: bounds.left,
        top: bounds.top,
        width: bounds.width,
        height: bounds.height
      });
    } catch (e) {
      // Ignore errors for closing windows
    }
  }
}

/**
 * Launch primary or additional stacked ticker bar
 */
async function launchTickerWindow(screenInfo = null, isNewStack = false, mode = 'standard') {
  await pruneDeadWindows();
  const settings = await getSettings();

  // If standard launch and an active bar already exists, focus existing bars unless new stack requested
  if (!isNewStack && mode === 'standard' && activeTickerWindowIds.length > 0) {
    for (const winId of activeTickerWindowIds) {
      try {
        await chrome.windows.update(winId, { focused: true });
      } catch (e) {}
    }
    return activeTickerWindowIds[0];
  }

  const stackIndex = isNewStack ? activeTickerWindowIds.length : 0;
  const bounds = await getDisplayBoundsForStack(stackIndex, settings.position, settings.barHeight || 56, screenInfo);

  // Determine URL parameters
  const params = new URLSearchParams();
  params.set('stackIndex', String(stackIndex));
  if (mode === 'pip') {
    params.set('mode', 'pip');
  }

  const isPipLaunch = mode === 'pip';
  const targetWidth = isPipLaunch ? 560 : bounds.width;
  const targetHeight = isPipLaunch ? 50 : bounds.height;
  const targetLeft = isPipLaunch ? Math.max(0, bounds.left + bounds.width - 580) : bounds.left;
  const targetTop = bounds.top;

  const newWin = await chrome.windows.create({
    url: chrome.runtime.getURL(`ticker.html?${params.toString()}`),
    type: 'popup',
    focused: true,
    left: targetLeft,
    top: targetTop,
    width: targetWidth,
    height: targetHeight
  });

  activeTickerWindowIds.push(newWin.id);
  await chrome.storage.local.set({ 'tapestream_active_windows': activeTickerWindowIds });

  // Enforce coordinates post-mount against OS window manager clamp
  setTimeout(() => {
    chrome.windows.update(newWin.id, {
      left: targetLeft,
      top: targetTop,
      width: targetWidth,
      height: targetHeight
    }).catch(() => {});
  }, 120);

  return newWin.id;
}

/**
 * Close all active ticker bars
 */
async function closeAllTickers() {
  await pruneDeadWindows();
  for (const winId of activeTickerWindowIds) {
    try {
      await chrome.windows.remove(winId);
    } catch (e) {}
  }
  activeTickerWindowIds = [];
  await chrome.storage.local.remove(['tapestream_active_windows', STORAGE_KEYS.TICKER_WINDOW_ID]);
}

// Handle shortcut command
chrome.commands.onCommand.addListener((command) => {
  if (command === 'toggle-ticker') {
    launchTickerWindow();
  }
});

// Handle internal messages
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'LAUNCH_TICKER') {
    launchTickerWindow(message.screenInfo, false, 'standard').then(winId => sendResponse({ success: true, windowId: winId }));
    return true;
  } else if (message.action === 'STACK_TICKER') {
    launchTickerWindow(message.screenInfo, true, 'standard').then(winId => sendResponse({ success: true, windowId: winId }));
    return true;
  } else if (message.action === 'LAUNCH_PIP_TICKER') {
    launchTickerWindow(message.screenInfo, false, 'pip').then(winId => sendResponse({ success: true, windowId: winId }));
    return true;
  } else if (message.action === 'REPOSITION_TICKER') {
    repositionAllStackedWindows(message.screenInfo).then(() => sendResponse({ success: true }));
    return true;
  } else if (message.action === 'MINIMIZE_WINDOW') {
    const targetId = message.windowId || sender.tab?.windowId;
    if (targetId) {
      chrome.windows.update(targetId, { state: 'minimized' }).catch(() => {});
    }
    sendResponse({ success: true });
  } else if (message.action === 'RESTORE_WINDOW') {
    const targetId = message.windowId || sender.tab?.windowId;
    if (targetId) {
      chrome.windows.update(targetId, { state: 'normal', focused: true }).catch(() => {});
    }
    sendResponse({ success: true });
  } else if (message.action === 'CLOSE_TICKER') {
    const targetId = message.windowId || (activeTickerWindowIds.length > 0 ? activeTickerWindowIds[activeTickerWindowIds.length - 1] : null);
    if (targetId) {
      chrome.windows.remove(targetId).catch(() => {});
    }
    sendResponse({ success: true });
  } else if (message.action === 'CLOSE_ALL_TICKERS') {
    closeAllTickers().then(() => sendResponse({ success: true }));
    return true;
  } else if (message.action === 'CHECK_STATUS') {
    pruneDeadWindows().then(list => {
      sendResponse({
        activeCount: list.length,
        activeWindowIds: list,
        activeWindowId: list[0] || null
      });
    });
    return true;
  }
});

// On install, populate default symbols and initial fetch
chrome.runtime.onInstalled.addListener(async (details) => {
  const current = await getSettings();
  await saveSettings(current);
  try {
    await fetchAllQuotes(current.symbols);
  } catch (e) {
    console.log('Initial warm-up fetch delayed:', e);
  }
});

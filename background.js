/**
 * Background Service Worker for C-SPAN Modern Stock Ticker
 */

importScripts('shared.js');

let activeTickerWindowId = null;

// Clean up tracked window ID when window is closed
chrome.windows.onRemoved.addListener((windowId) => {
  if (windowId === activeTickerWindowId) {
    activeTickerWindowId = null;
    chrome.storage.local.remove([STORAGE_KEYS.TICKER_WINDOW_ID]);
  }
});

/**
 * Determine primary display workArea and calculate window bounds
 */
async function getDisplayBounds(position = 'bottom', barHeight = 52) {
  try {
    const displays = await chrome.system.display.getInfo();
    const primary = displays.find(d => d.isPrimary) || displays[0];
    if (primary && primary.workArea) {
      const { left, top, width, height } = primary.workArea;
      const calculatedTop = position === 'top' 
        ? top 
        : Math.max(top, top + height - barHeight);

      return {
        left: Math.round(left),
        top: Math.round(calculatedTop),
        width: Math.round(width),
        height: Math.round(barHeight)
      };
    }
  } catch (err) {
    console.warn('system.display query failed, using screen fallback:', err);
  }

  // Fallback defaults
  return {
    left: 0,
    top: position === 'top' ? 0 : 800,
    width: 1920,
    height: barHeight
  };
}

/**
 * Launch or focus the panoramic ticker window
 */
async function launchTickerWindow() {
  const settings = await getSettings();
  const bounds = await getDisplayBounds(settings.position, settings.barHeight || 52);

  // Check if existing window is still alive
  if (activeTickerWindowId !== null) {
    try {
      const win = await chrome.windows.get(activeTickerWindowId);
      if (win) {
        await chrome.windows.update(activeTickerWindowId, {
          focused: true,
          left: bounds.left,
          top: bounds.top,
          width: bounds.width,
          height: bounds.height
        });
        return activeTickerWindowId;
      }
    } catch (e) {
      // Window was closed externally
      activeTickerWindowId = null;
    }
  }

  // Check stored ID in case service worker restarted
  const stored = await new Promise(r => chrome.storage.local.get([STORAGE_KEYS.TICKER_WINDOW_ID], r));
  if (stored && stored[STORAGE_KEYS.TICKER_WINDOW_ID]) {
    try {
      const win = await chrome.windows.get(stored[STORAGE_KEYS.TICKER_WINDOW_ID]);
      if (win) {
        activeTickerWindowId = win.id;
        await chrome.windows.update(activeTickerWindowId, {
          focused: true,
          left: bounds.left,
          top: bounds.top,
          width: bounds.width,
          height: bounds.height
        });
        return activeTickerWindowId;
      }
    } catch (e) {
      // Stored window doesn't exist
    }
  }

  // Create new popup window
  const newWin = await chrome.windows.create({
    url: chrome.runtime.getURL('ticker.html'),
    type: 'popup',
    focused: true,
    left: bounds.left,
    top: bounds.top,
    width: bounds.width,
    height: bounds.height
  });

  activeTickerWindowId = newWin.id;
  await chrome.storage.local.set({ [STORAGE_KEYS.TICKER_WINDOW_ID]: newWin.id });
  return newWin.id;
}

/**
 * Reposition existing ticker window
 */
async function repositionTickerWindow() {
  if (!activeTickerWindowId) return;
  const settings = await getSettings();
  const bounds = await getDisplayBounds(settings.position, settings.barHeight || 52);
  try {
    await chrome.windows.update(activeTickerWindowId, {
      left: bounds.left,
      top: bounds.top,
      width: bounds.width,
      height: bounds.height
    });
  } catch (err) {
    activeTickerWindowId = null;
  }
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
    launchTickerWindow().then(winId => sendResponse({ success: true, windowId: winId }));
    return true; // async reply
  } else if (message.action === 'REPOSITION_TICKER') {
    repositionTickerWindow().then(() => sendResponse({ success: true }));
    return true;
  } else if (message.action === 'CLOSE_TICKER') {
    if (activeTickerWindowId) {
      chrome.windows.remove(activeTickerWindowId).catch(() => {});
      activeTickerWindowId = null;
      chrome.storage.local.remove([STORAGE_KEYS.TICKER_WINDOW_ID]);
    }
    sendResponse({ success: true });
  } else if (message.action === 'CHECK_STATUS') {
    sendResponse({ activeWindowId: activeTickerWindowId });
  }
});

// On install, populate default symbols and initial fetch
chrome.runtime.onInstalled.addListener(async (details) => {
  const current = await getSettings();
  await saveSettings(current);
  // Initial quotes warm-up
  try {
    await fetchAllQuotes(current.symbols);
  } catch (e) {
    console.log('Initial warm-up fetch delayed:', e);
  }
});

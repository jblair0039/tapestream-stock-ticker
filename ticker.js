/**
 * TapeStream Panoramic Stock Ticker Runtime Script
 */

let currentSettings = { ...DEFAULT_SETTINGS };
let currentQuotes = {};
let isPaused = false;
let refreshTimer = null;
let clockTimer = null;
let currentSpeedMultiplier = 1;
let pipWindow = null;

// DOM Elements
const tickerTrack = document.getElementById('tickerTrack');
const groupA = document.getElementById('groupA');
const groupB = document.getElementById('groupB');
const marketClock = document.getElementById('marketClock');
const marketPulse = document.getElementById('marketPulse');
const pauseIcon = document.getElementById('pauseIcon');
const dirIcon = document.getElementById('dirIcon');
const speedLabel = document.getElementById('speedLabel');
const refreshIcon = document.getElementById('refreshIcon');
const btnPiP = document.getElementById('btnPiP');
const btnPosition = document.getElementById('btnPosition');

// Drawer Elements
const drawerOverlay = document.getElementById('drawerOverlay');
const inputSymbol = document.getElementById('inputSymbol');
const btnAddSymbol = document.getElementById('btnAddSymbol');
const addError = document.getElementById('addError');
const symbolsList = document.getElementById('symbolsList');
const symbolCount = document.getElementById('symbolCount');
const selectDirection = document.getElementById('selectDirection');
const rangeSpeed = document.getElementById('rangeSpeed');
const speedValue = document.getElementById('speedValue');
const selectRefresh = document.getElementById('selectRefresh');
const selectPosition = document.getElementById('selectPosition');
const selectKeepInFront = document.getElementById('selectKeepInFront');

/**
 * Initialize Ticker
 */
async function init() {
  currentSettings = await getSettings();
  currentQuotes = await getCachedQuotes();

  setupEventListeners();
  applySettingsToUI();
  startClock();

  // Enforce bottom docking immediately and on settle
  snapToScreenPosition();
  setTimeout(snapToScreenPosition, 80);
  setTimeout(snapToScreenPosition, 300);

  // Render cached quotes immediately so screen isn't blank
  renderTickerItems();

  // Fetch fresh quotes
  await refreshAllData();

  // Start polling timer
  startRefreshTimer();
}

/**
 * Enforce exact screen bottom (or top) docking
 */
function snapToScreenPosition() {
  try {
    const isTop = currentSettings.position === 'top';
    const availLeft = window.screen.availLeft || 0;
    const availTop = window.screen.availTop || 0;
    const availWidth = window.screen.availWidth;
    const availHeight = window.screen.availHeight;

    const barHeight = Math.max(window.outerHeight || 0, currentSettings.barHeight || 60);

    if (isTop) {
      window.moveTo(availLeft, availTop);
      window.resizeTo(availWidth, barHeight);
    } else {
      // Dock strictly to bottom edge above taskbar
      const targetTop = Math.max(availTop, availTop + availHeight - barHeight);
      window.resizeTo(availWidth, barHeight);
      window.moveTo(availLeft, targetTop);
    }
  } catch (err) {
    console.warn('Auto-snap failed:', err);
  }
}

/**
 * Update real-time clock and market status
 */
function startClock() {
  function update() {
    const now = new Date();
    const options = {
      timeZone: 'America/New_York',
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    };
    try {
      marketClock.textContent = `${now.toLocaleTimeString('en-US', options)} ET`;
    } catch (e) {
      marketClock.textContent = now.toTimeString().split(' ')[0];
    }

    // Check market hours: Monday-Friday 09:30 - 16:00 ET
    const day = now.getDay();
    const hours = now.getHours();
    const mins = now.getMinutes();
    const isWeekday = day >= 1 && day <= 5;
    const isMarketOpen = isWeekday && ((hours === 9 && mins >= 30) || (hours >= 10 && hours < 16));

    if (isMarketOpen) {
      marketPulse.className = 'pulse-indicator';
      marketPulse.title = 'US Markets Open';
    } else {
      marketPulse.className = 'pulse-indicator closed';
      marketPulse.title = 'Markets Closed / After Hours';
    }
  }

  update();
  clockTimer = setInterval(update, 1000);
}

/**
 * Refresh quotes from APIs
 */
async function refreshAllData() {
  refreshIcon.classList.add('spinning');
  try {
    const updated = await fetchAllQuotes(currentSettings.symbols);
    currentQuotes = updated;
    renderTickerItems();
  } catch (err) {
    console.error('Failed to refresh quotes:', err);
  } finally {
    setTimeout(() => {
      refreshIcon.classList.remove('spinning');
    }, 600);
  }
}

/**
 * Schedule periodic refresh
 */
function startRefreshTimer() {
  if (refreshTimer) clearInterval(refreshTimer);
  const intervalMs = Math.max(5, currentSettings.refreshInterval || 15) * 1000;
  refreshTimer = setInterval(refreshAllData, intervalMs);
}

/**
 * Apply visual settings to track and animation
 */
function applySettingsToUI() {
  // Apply direction class (left-to-right default as specified by Master)
  if (currentSettings.scrollDirection === 'right-to-left') {
    tickerTrack.classList.remove('dir-l2r');
    tickerTrack.classList.add('dir-r2l');
    dirIcon.textContent = '⇄';
    btnDirection.title = 'Scroll Direction: Right to Left (Click to switch to Left-to-Right)';
  } else {
    tickerTrack.classList.remove('dir-r2l');
    tickerTrack.classList.add('dir-l2r');
    dirIcon.textContent = '⇄';
    btnDirection.title = 'Scroll Direction: Left to Right (Click to switch to Right-to-Left)';
  }

  // Calculate animation duration based on symbol count and speed setting
  const count = Math.max(currentSettings.symbols.length, 6);
  const baseSeconds = Number(currentSettings.scrollSpeed) || 35;
  const scaledDuration = Math.round((baseSeconds * (count / 8)) / currentSpeedMultiplier);
  tickerTrack.style.setProperty('--anim-duration', `${Math.max(12, scaledDuration)}s`);

  // Update Drawer Fields
  selectDirection.value = currentSettings.scrollDirection;
  rangeSpeed.value = currentSettings.scrollSpeed;
  speedValue.textContent = `${currentSettings.scrollSpeed}s`;
  selectRefresh.value = currentSettings.refreshInterval;
  selectPosition.value = currentSettings.position;
  if (selectKeepInFront) {
    selectKeepInFront.value = String(currentSettings.keepInFront ?? false);
  }
}

/**
 * Render ticker items into DOM
 */
function renderTickerItems() {
  const symbols = currentSettings.symbols || DEFAULT_SYMBOLS;

  if (symbols.length === 0) {
    groupA.innerHTML = '<div class="ticker-placeholder">No symbols in watchlist. Click "+ SYM" to add stocks!</div>';
    groupB.innerHTML = '';
    return;
  }

  const itemsHtml = symbols.map(sym => {
    const q = currentQuotes[sym] || {
      symbol: sym,
      price: 0,
      change: 0,
      changePercent: 0
    };

    const isUp = q.change > 0;
    const isDown = q.change < 0;
    const stateClass = isUp ? 'up' : isDown ? 'down' : 'neutral';
    const arrow = isUp ? '▲' : isDown ? '▼' : '●';

    const priceStr = formatPrice(q.price, q.currency);
    const changeStr = formatChange(q.change);
    const pctStr = `${q.changePercent > 0 ? '+' : ''}${q.changePercent.toFixed(2)}%`;

    return `
      <div class="ticker-item ${stateClass}" data-symbol="${sym}">
        <span class="ticker-sep">◆</span>
        <span class="ticker-sym">${sym}</span>
        <span class="ticker-price">${priceStr}</span>
        <span class="ticker-change">
          <span>${arrow}</span>
          <span>${changeStr}</span>
          <span>(${pctStr})</span>
        </span>
      </div>
    `;
  }).join('');

  groupA.innerHTML = itemsHtml;
  // Clone identical content into groupB for infinite seamless loop
  groupB.innerHTML = itemsHtml;

  // Re-sync animation duration
  applySettingsToUI();
}

/**
 * Render symbol tags in the slide-out drawer
 */
function renderDrawerSymbols() {
  const symbols = currentSettings.symbols || [];
  symbolCount.textContent = symbols.length;

  if (symbols.length === 0) {
    symbolsList.innerHTML = '<span style="color: #64748b; font-size: 11px; padding: 8px;">No active symbols</span>';
    return;
  }

  symbolsList.innerHTML = symbols.map(sym => `
    <div class="sym-badge">
      <span>${sym}</span>
      <button class="sym-remove" data-remove="${sym}" title="Remove ${sym}">✕</button>
    </div>
  `).join('');
}

/**
 * Add a new symbol to watchlist
 */
async function handleAddSymbol(rawSymbol) {
  addError.classList.add('hidden');
  const sym = normalizeSymbol(rawSymbol);

  if (!sym) {
    showAddError('Please enter a valid ticker symbol.');
    return;
  }

  if (currentSettings.symbols.includes(sym)) {
    showAddError(`${sym} is already in your watchlist.`);
    return;
  }

  btnAddSymbol.textContent = 'Verifying...';
  btnAddSymbol.disabled = true;

  try {
    const quote = await fetchQuote(sym);
    currentQuotes[sym] = quote;

    currentSettings.symbols.push(sym);
    await saveSettings(currentSettings);
    await saveCachedQuotes(currentQuotes);

    inputSymbol.value = '';
    renderDrawerSymbols();
    renderTickerItems();
  } catch (err) {
    showAddError(`Could not find symbol "${sym}". Check spelling or market.`);
  } finally {
    btnAddSymbol.textContent = 'Add Symbol';
    btnAddSymbol.disabled = false;
  }
}

function showAddError(msg) {
  addError.textContent = msg;
  addError.classList.remove('hidden');
}

/**
 * Remove symbol from watchlist
 */
async function handleRemoveSymbol(sym) {
  currentSettings.symbols = currentSettings.symbols.filter(s => s !== sym);
  await saveSettings(currentSettings);
  renderDrawerSymbols();
  renderTickerItems();
}

/**
 * Toggle Document Picture-in-Picture (OS-level Always-on-Top)
 */
async function togglePiPMode() {
  if (pipWindow) {
    pipWindow.close();
    pipWindow = null;
    btnPiP.classList.remove('active');
    return;
  }

  if (!('documentPictureInPicture' in window)) {
    alert('Document Picture-in-Picture is supported in Chrome 116+.\\nFor Windows system-wide Always on Top, press Win + Ctrl + T (PowerToys).');
    return;
  }

  try {
    const pip = await window.documentPictureInPicture.requestWindow({
      width: 520,
      height: 64
    });
    pipWindow = pip;
    btnPiP.classList.add('active');

    // Copy stylesheet rules to PiP document
    [...document.styleSheets].forEach((sheet) => {
      try {
        const rules = [...sheet.cssRules].map(r => r.cssText).join('');
        const style = document.createElement('style');
        style.textContent = rules;
        pip.document.head.appendChild(style);
      } catch (e) {
        if (sheet.href) {
          const link = document.createElement('link');
          link.rel = 'stylesheet';
          link.href = sheet.href;
          pip.document.head.appendChild(link);
        }
      }
    });

    // Clone ticker wrapper into PiP window
    const pipWrapper = document.getElementById('ticker-wrapper').cloneNode(true);
    pip.document.body.className = document.body.className;
    pip.document.body.appendChild(pipWrapper);

    // Sync loop for PiP track and clock
    const pipTimer = setInterval(() => {
      if (!pipWindow || pipWindow.closed) {
        clearInterval(pipTimer);
        btnPiP.classList.remove('active');
        pipWindow = null;
        return;
      }
      const pipA = pip.document.getElementById('groupA');
      const pipB = pip.document.getElementById('groupB');
      const pipClock = pip.document.getElementById('marketClock');
      if (pipA && groupA) pipA.innerHTML = groupA.innerHTML;
      if (pipB && groupB) pipB.innerHTML = groupB.innerHTML;
      if (pipClock && marketClock) pipClock.textContent = marketClock.textContent;
    }, 400);

    pip.addEventListener('pagehide', () => {
      clearInterval(pipTimer);
      btnPiP.classList.remove('active');
      pipWindow = null;
    });
  } catch (err) {
    console.warn('PiP request error:', err);
  }
}

/**
 * Setup Event Listeners
 */
function setupEventListeners() {
  // Pause / Resume Toggle
  const btnPause = document.getElementById('btnPause');
  btnPause.addEventListener('click', () => {
    isPaused = !isPaused;
    if (isPaused) {
      tickerTrack.classList.add('paused');
      pauseIcon.textContent = '▶';
      btnPause.title = 'Resume Ticker';
    } else {
      tickerTrack.classList.remove('paused');
      pauseIcon.textContent = '⏸';
      btnPause.title = 'Pause Ticker';
    }
  });

  // Direction Toggle (Left-to-Right <-> Right-to-Left)
  const btnDirection = document.getElementById('btnDirection');
  btnDirection.addEventListener('click', async () => {
    currentSettings.scrollDirection = 
      currentSettings.scrollDirection === 'left-to-right' ? 'right-to-left' : 'left-to-right';
    await saveSettings(currentSettings);
    applySettingsToUI();
  });

  // Speed Cycle Toggle (1x -> 1.5x -> 2x -> 0.75x)
  const btnSpeed = document.getElementById('btnSpeed');
  const speeds = [
    { label: '1x', val: 1.0 },
    { label: '1.5x', val: 1.5 },
    { label: '2x', val: 2.0 },
    { label: '0.75x', val: 0.75 }
  ];
  let speedIdx = 0;
  btnSpeed.addEventListener('click', () => {
    speedIdx = (speedIdx + 1) % speeds.length;
    currentSpeedMultiplier = speeds[speedIdx].val;
    speedLabel.textContent = speeds[speedIdx].label;
    applySettingsToUI();
  });

  // Refresh Button
  const btnRefresh = document.getElementById('btnRefresh');
  btnRefresh.addEventListener('click', refreshAllData);

  // Manage / Settings Drawer Toggle
  const btnManage = document.getElementById('btnManage');
  btnManage.addEventListener('click', () => {
    renderDrawerSymbols();
    drawerOverlay.classList.remove('hidden');
    inputSymbol.focus();
  });

  // Document PiP (Always-On-Top) Toggle
  if (btnPiP) {
    btnPiP.addEventListener('click', togglePiPMode);
  }

  // Close Drawer
  const btnDrawerClose = document.getElementById('btnDrawerClose');
  const btnSaveDrawer = document.getElementById('btnSaveDrawer');
  const closeDrawer = () => drawerOverlay.classList.add('hidden');
  btnDrawerClose.addEventListener('click', closeDrawer);
  btnSaveDrawer.addEventListener('click', closeDrawer);

  // Position Toggle (Bottom / Top)
  btnPosition.addEventListener('click', async () => {
    currentSettings.position = currentSettings.position === 'bottom' ? 'top' : 'bottom';
    await saveSettings(currentSettings);
    snapToScreenPosition();
    chrome.runtime.sendMessage({
      action: 'REPOSITION_TICKER',
      screenInfo: {
        availLeft: window.screen.availLeft || 0,
        availTop: window.screen.availTop || 0,
        availWidth: window.screen.availWidth,
        availHeight: window.screen.availHeight
      }
    });
  });

  // Close Window Button
  const btnClose = document.getElementById('btnClose');
  btnClose.addEventListener('click', () => {
    if (pipWindow) pipWindow.close();
    chrome.runtime.sendMessage({ action: 'CLOSE_TICKER' });
    window.close();
  });

  // Add Symbol in Drawer
  btnAddSymbol.addEventListener('click', () => {
    handleAddSymbol(inputSymbol.value);
  });
  inputSymbol.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') handleAddSymbol(inputSymbol.value);
  });

  // Quick chips click
  document.querySelectorAll('.chip').forEach(chip => {
    chip.addEventListener('click', () => {
      const sym = chip.getAttribute('data-sym');
      handleAddSymbol(sym);
    });
  });

  // Remove symbol delegated click
  symbolsList.addEventListener('click', (e) => {
    const removeBtn = e.target.closest('.sym-remove');
    if (removeBtn) {
      const sym = removeBtn.getAttribute('data-remove');
      handleRemoveSymbol(sym);
    }
  });

  // Reset default symbols
  document.getElementById('btnResetDefaults').addEventListener('click', async () => {
    currentSettings.symbols = [...DEFAULT_SYMBOLS];
    await saveSettings(currentSettings);
    renderDrawerSymbols();
    renderTickerItems();
    refreshAllData();
  });

  // Direction select
  selectDirection.addEventListener('change', async () => {
    currentSettings.scrollDirection = selectDirection.value;
    await saveSettings(currentSettings);
    applySettingsToUI();
  });

  // Speed slider
  rangeSpeed.addEventListener('input', () => {
    speedValue.textContent = `${rangeSpeed.value}s`;
  });
  rangeSpeed.addEventListener('change', async () => {
    currentSettings.scrollSpeed = Number(rangeSpeed.value);
    await saveSettings(currentSettings);
    applySettingsToUI();
  });

  // Refresh select
  selectRefresh.addEventListener('change', async () => {
    currentSettings.refreshInterval = Number(selectRefresh.value);
    await saveSettings(currentSettings);
    startRefreshTimer();
  });

  // Position select
  selectPosition.addEventListener('change', async () => {
    currentSettings.position = selectPosition.value;
    await saveSettings(currentSettings);
    snapToScreenPosition();
    chrome.runtime.sendMessage({
      action: 'REPOSITION_TICKER',
      screenInfo: {
        availLeft: window.screen.availLeft || 0,
        availTop: window.screen.availTop || 0,
        availWidth: window.screen.availWidth,
        availHeight: window.screen.availHeight
      }
    });
  });

  // Always on top / focus guard select
  if (selectKeepInFront) {
    selectKeepInFront.addEventListener('change', async () => {
      currentSettings.keepInFront = selectKeepInFront.value === 'true';
      await saveSettings(currentSettings);
    });
  }

  // Focus guard: auto-refocus if user turns on keepInFront
  window.addEventListener('blur', () => {
    if (currentSettings.keepInFront && !document.hidden) {
      setTimeout(() => {
        chrome.runtime.sendMessage({ action: 'FOCUS_TICKER' });
      }, 150);
    }
  });

  // Window resize observer to maintain bottom snap
  window.addEventListener('resize', () => {
    snapToScreenPosition();
  });

  // Keyboard shortcuts inside window
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space' && document.activeElement !== inputSymbol) {
      e.preventDefault();
      btnPause.click();
    } else if (e.key === 'Escape') {
      if (!drawerOverlay.classList.contains('hidden')) {
        closeDrawer();
      }
    }
  });

  // Listen for storage changes from popup
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes[STORAGE_KEYS.SETTINGS]) {
      currentSettings = { ...currentSettings, ...changes[STORAGE_KEYS.SETTINGS].newValue };
      applySettingsToUI();
      renderTickerItems();
      snapToScreenPosition();
    }
  });
}

// Start on DOM ready
document.addEventListener('DOMContentLoaded', init);

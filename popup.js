/**
 * Popup Control Center Script
 */

let settings = { ...DEFAULT_SETTINGS };
let activeWindowId = null;

// DOM
const btnLaunch = document.getElementById('btnLaunch');
const btnCloseBar = document.getElementById('btnCloseBar');
const launchText = document.getElementById('launchText');
const statusPill = document.getElementById('statusPill');

const popupCount = document.getElementById('popupCount');
const popupInputSymbol = document.getElementById('popupInputSymbol');
const popupBtnAdd = document.getElementById('popupBtnAdd');
const popupAddError = document.getElementById('popupAddError');
const popupSymbolsList = document.getElementById('popupSymbolsList');

const popupSelectDirection = document.getElementById('popupSelectDirection');
const popupSelectPosition = document.getElementById('popupSelectPosition');
const popupSelectKeepInFront = document.getElementById('popupSelectKeepInFront');
const popupRangeSpeed = document.getElementById('popupRangeSpeed');
const popupSpeedVal = document.getElementById('popupSpeedVal');
const popupSelectRefresh = document.getElementById('popupSelectRefresh');
const btnResetAll = document.getElementById('btnResetAll');

async function init() {
  settings = await getSettings();
  setupUI();
  checkTickerStatus();
  setupEvents();
}

function setupUI() {
  popupSelectDirection.value = settings.scrollDirection || 'left-to-right';
  popupSelectPosition.value = settings.position || 'bottom';
  if (popupSelectKeepInFront) {
    popupSelectKeepInFront.value = String(settings.keepInFront ?? false);
  }
  popupRangeSpeed.value = settings.scrollSpeed || 35;
  popupSpeedVal.textContent = `${settings.scrollSpeed || 35}s`;
  popupSelectRefresh.value = settings.refreshInterval || 15;
  renderSymbols();
}

function checkTickerStatus() {
  chrome.runtime.sendMessage({ action: 'CHECK_STATUS' }, (res) => {
    if (chrome.runtime.lastError || !res) return;
    activeWindowId = res.activeWindowId;
    updateStatusUI();
  });
}

function updateStatusUI() {
  if (activeWindowId) {
    statusPill.textContent = 'STREAMING';
    statusPill.className = 'status-pill active';
    launchText.textContent = 'FOCUS TICKER BAR';
    btnCloseBar.classList.remove('hidden');
  } else {
    statusPill.textContent = 'IDLE';
    statusPill.className = 'status-pill idle';
    launchText.textContent = 'LAUNCH TICKER BAR';
    btnCloseBar.classList.add('hidden');
  }
}

function renderSymbols() {
  const list = settings.symbols || [];
  popupCount.textContent = list.length;

  if (list.length === 0) {
    popupSymbolsList.innerHTML = '<span style="color:#64748b; font-size:11px;">No active symbols</span>';
    return;
  }

  popupSymbolsList.innerHTML = list.map(sym => `
    <div class="sym-tag">
      <span>${sym}</span>
      <button class="sym-tag-del" data-sym="${sym}">✕</button>
    </div>
  `).join('');
}

async function handleAdd(rawSym) {
  popupAddError.classList.add('hidden');
  const sym = normalizeSymbol(rawSym);

  if (!sym) {
    showError('Enter a valid symbol');
    return;
  }

  if (settings.symbols.includes(sym)) {
    showError('Already in watchlist');
    return;
  }

  popupBtnAdd.textContent = '...';
  popupBtnAdd.disabled = true;

  try {
    const q = await fetchQuote(sym);
    const cached = await getCachedQuotes();
    cached[sym] = q;
    await saveCachedQuotes(cached);

    settings.symbols.push(sym);
    await saveSettings(settings);

    popupInputSymbol.value = '';
    renderSymbols();
  } catch (e) {
    showError(`Could not find "${sym}"`);
  } finally {
    popupBtnAdd.textContent = 'Add';
    popupBtnAdd.disabled = false;
  }
}

function showError(msg) {
  popupAddError.textContent = msg;
  popupAddError.classList.remove('hidden');
}

function setupEvents() {
  // Launch / Focus with exact screen metrics
  btnLaunch.addEventListener('click', () => {
    const screenInfo = {
      availLeft: window.screen.availLeft || 0,
      availTop: window.screen.availTop || 0,
      availWidth: window.screen.availWidth,
      availHeight: window.screen.availHeight
    };

    chrome.runtime.sendMessage({ action: 'LAUNCH_TICKER', screenInfo }, (res) => {
      if (res && res.windowId) {
        activeWindowId = res.windowId;
        updateStatusUI();
        window.close(); // Close popup once launched
      }
    });
  });

  // Close Bar
  btnCloseBar.addEventListener('click', () => {
    chrome.runtime.sendMessage({ action: 'CLOSE_TICKER' }, () => {
      activeWindowId = null;
      updateStatusUI();
    });
  });

  // Add symbol button and enter key
  popupBtnAdd.addEventListener('click', () => handleAdd(popupInputSymbol.value));
  popupInputSymbol.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') handleAdd(popupInputSymbol.value);
  });

  // Quick Chips
  document.querySelectorAll('.chip').forEach(ch => {
    ch.addEventListener('click', () => handleAdd(ch.getAttribute('data-sym')));
  });

  // Remove symbol
  popupSymbolsList.addEventListener('click', async (e) => {
    const delBtn = e.target.closest('.sym-tag-del');
    if (delBtn) {
      const sym = delBtn.getAttribute('data-sym');
      settings.symbols = settings.symbols.filter(s => s !== sym);
      await saveSettings(settings);
      renderSymbols();
    }
  });

  // Settings
  popupSelectDirection.addEventListener('change', async () => {
    settings.scrollDirection = popupSelectDirection.value;
    await saveSettings(settings);
  });

  popupSelectPosition.addEventListener('change', async () => {
    settings.position = popupSelectPosition.value;
    await saveSettings(settings);
    const screenInfo = {
      availLeft: window.screen.availLeft || 0,
      availTop: window.screen.availTop || 0,
      availWidth: window.screen.availWidth,
      availHeight: window.screen.availHeight
    };
    chrome.runtime.sendMessage({ action: 'REPOSITION_TICKER', screenInfo });
  });

  if (popupSelectKeepInFront) {
    popupSelectKeepInFront.addEventListener('change', async () => {
      settings.keepInFront = popupSelectKeepInFront.value === 'true';
      await saveSettings(settings);
    });
  }

  popupRangeSpeed.addEventListener('input', () => {
    popupSpeedVal.textContent = `${popupRangeSpeed.value}s`;
  });
  popupRangeSpeed.addEventListener('change', async () => {
    settings.scrollSpeed = Number(popupRangeSpeed.value);
    await saveSettings(settings);
  });

  popupSelectRefresh.addEventListener('change', async () => {
    settings.refreshInterval = Number(popupSelectRefresh.value);
    await saveSettings(settings);
  });

  // Reset
  btnResetAll.addEventListener('click', async () => {
    settings = { ...DEFAULT_SETTINGS };
    await saveSettings(settings);
    setupUI();
  });
}

document.addEventListener('DOMContentLoaded', init);

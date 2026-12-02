/**
 * Popup Control Center Script
 * Controls Panoramic Tickers, Multi-Tape Stacking, and PiP Launch
 */

let settings = { ...DEFAULT_SETTINGS };
let activeCount = 0;
let activeWindowIds = [];
let selectedTapeIndex = 0;

// DOM Elements
const btnLaunch = document.getElementById('btnLaunch');
const btnLaunchPiP = document.getElementById('btnLaunchPiP');
const btnStackBar = document.getElementById('btnStackBar');
const btnCloseAll = document.getElementById('btnCloseAll');
const launchText = document.getElementById('launchText');
const statusPill = document.getElementById('statusPill');

const popupCount = document.getElementById('popupCount');
const popupInputSymbol = document.getElementById('popupInputSymbol');
const popupBtnAdd = document.getElementById('popupBtnAdd');
const popupAddError = document.getElementById('popupAddError');
const popupSymbolsList = document.getElementById('popupSymbolsList');

const popupSelectDirection = document.getElementById('popupSelectDirection');
const popupSelectPosition = document.getElementById('popupSelectPosition');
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
  popupRangeSpeed.value = settings.scrollSpeed || 35;
  popupSpeedVal.textContent = `${settings.scrollSpeed || 35}s`;
  popupSelectRefresh.value = settings.refreshInterval || 15;
  renderSymbols();
}

function checkTickerStatus() {
  chrome.runtime.sendMessage({ action: 'CHECK_STATUS' }, (res) => {
    if (chrome.runtime.lastError || !res) return;
    activeCount = res.activeCount || 0;
    activeWindowIds = res.activeWindowIds || [];
    updateStatusUI();
  });
}

function updateStatusUI() {
  if (activeCount > 0) {
    statusPill.textContent = activeCount === 1 ? 'STREAMING (1 BAR)' : `STREAMING (${activeCount} BARS)`;
    statusPill.className = 'status-pill active';
    launchText.textContent = 'FOCUS TICKER';
    if (btnCloseAll) btnCloseAll.classList.remove('hidden');
    if (btnStackBar) btnStackBar.classList.remove('hidden');
  } else {
    statusPill.textContent = 'IDLE';
    statusPill.className = 'status-pill idle';
    launchText.textContent = 'LAUNCH TICKER';
    if (btnCloseAll) btnCloseAll.classList.add('hidden');
  }
}

function renderSymbols() {
  const list = getSymbolsForStack(settings, selectedTapeIndex);
  popupCount.textContent = list.length;

  if (list.length === 0) {
    popupSymbolsList.innerHTML = `<span style="color:#64748b; font-size:11px;">No active symbols on Tape ${selectedTapeIndex + 1}</span>`;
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

  const mySymbols = [...getSymbolsForStack(settings, selectedTapeIndex)];

  if (mySymbols.includes(sym)) {
    showError(`Already on Tape ${selectedTapeIndex + 1}`);
    return;
  }

  popupBtnAdd.textContent = '...';
  popupBtnAdd.disabled = true;

  try {
    const q = await fetchQuote(sym);
    const cached = await getCachedQuotes();
    cached[sym] = q;
    await saveCachedQuotes(cached);

    mySymbols.push(sym);
    setSymbolsForStack(settings, selectedTapeIndex, mySymbols);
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

function getCallerScreenInfo() {
  return {
    availLeft: window.screen.availLeft || 0,
    availTop: window.screen.availTop || 0,
    availWidth: window.screen.availWidth,
    availHeight: window.screen.availHeight
  };
}

function setupEvents() {
  // Tape Selector Tabs (Tape 1, Tape 2, Tape 3)
  document.querySelectorAll('.tape-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.tape-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      selectedTapeIndex = parseInt(tab.getAttribute('data-tape') || '0', 10);
      renderSymbols();
    });
  });

  // 1. Launch standard / Focus existing
  btnLaunch.addEventListener('click', () => {
    const screenInfo = getCallerScreenInfo();
    chrome.runtime.sendMessage({ action: 'LAUNCH_TICKER', screenInfo }, (res) => {
      if (res && res.windowId) {
        window.close();
      }
    });
  });

  // 2. Launch Document PiP Ticker (Always-on-Top compact mode)
  if (btnLaunchPiP) {
    btnLaunchPiP.addEventListener('click', () => {
      const screenInfo = getCallerScreenInfo();
      chrome.runtime.sendMessage({ action: 'LAUNCH_PIP_TICKER', screenInfo }, (res) => {
        window.close();
      });
    });
  }

  // 3. Stack another ticker bar
  if (btnStackBar) {
    btnStackBar.addEventListener('click', () => {
      const screenInfo = getCallerScreenInfo();
      chrome.runtime.sendMessage({ action: 'STACK_TICKER', screenInfo }, (res) => {
        setTimeout(checkTickerStatus, 300);
      });
    });
  }

  // 4. Close All Ticker Bars
  if (btnCloseAll) {
    btnCloseAll.addEventListener('click', () => {
      chrome.runtime.sendMessage({ action: 'CLOSE_ALL_TICKERS' }, () => {
        activeCount = 0;
        activeWindowIds = [];
        updateStatusUI();
      });
    });
  }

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
      const mySymbols = getSymbolsForStack(settings, selectedTapeIndex).filter(s => s !== sym);
      setSymbolsForStack(settings, selectedTapeIndex, mySymbols);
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
    const screenInfo = getCallerScreenInfo();
    chrome.runtime.sendMessage({ action: 'REPOSITION_TICKER', screenInfo });
  });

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

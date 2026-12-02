/**
 * Shared utilities for TapeStream Modern Stock Ticker
 */

const DEFAULT_SYMBOLS = [
  'SPY', 'QQQ', 'DIA', 'AAPL', 'MSFT', 'NVDA', 'TSLA', 'AMZN', 'GOOGL', 'BTC-USD'
];

const DEFAULT_STACK_SYMBOLS = {
  0: ['SPY', 'QQQ', 'DIA', 'AAPL', 'MSFT'],
  1: ['NVDA', 'TSLA', 'AMZN', 'GOOGL', 'BTC-USD'],
  2: ['PLTR', 'AMD', 'META', 'ETH-USD', 'COIN']
};

const DEFAULT_SETTINGS = {
  symbols: DEFAULT_SYMBOLS,
  stackSymbols: DEFAULT_STACK_SYMBOLS,
  scrollDirection: 'left-to-right', // Defaults to left-to-right per Master's specification
  scrollSpeed: 35,                  // lower = faster, higher = slower (seconds per cycle)
  refreshInterval: 15,             // seconds between quote refreshes
  position: 'bottom',              // 'bottom' or 'top' (autolaunch to bottom)
  barHeight: 56,                   // standard height accommodating OS window frames
  keepInFront: false,              // Keep in front focus guard
  showChangePercent: true,
  showChangeAmount: true,
  showHighLow: false,
  pauseOnHover: true,
  theme: 'cyber-dark'
};

const STORAGE_KEYS = {
  SETTINGS: 'cspan_ticker_settings',
  QUOTES: 'cspan_ticker_quotes',
  TICKER_WINDOW_ID: 'cspan_ticker_window_id'
};

/**
 * Normalize symbol string (e.g., lowercase to UPPERCASE, auto-fix crypto if plain BTC/ETH)
 */
function normalizeSymbol(sym) {
  if (!sym) return '';
  let s = sym.trim().toUpperCase();
  // If user enters common crypto without -USD, offer helper
  if (['BTC', 'ETH', 'SOL', 'XRP', 'DOGE', 'ADA'].includes(s)) {
    return `${s}-USD`;
  }
  return s;
}

/**
 * Get current settings from chrome storage or return defaults
 */
async function getSettings() {
  return new Promise((resolve) => {
    chrome.storage.local.get([STORAGE_KEYS.SETTINGS], (result) => {
      if (result && result[STORAGE_KEYS.SETTINGS]) {
        resolve({ ...DEFAULT_SETTINGS, ...result[STORAGE_KEYS.SETTINGS] });
      } else {
        resolve({ ...DEFAULT_SETTINGS });
      }
    });
  });
}

/**
 * Save settings to chrome storage
 */
async function saveSettings(settings) {
  return new Promise((resolve) => {
    chrome.storage.local.set({ [STORAGE_KEYS.SETTINGS]: settings }, () => {
      resolve(settings);
    });
  });
}

/**
 * Get cached quotes from chrome storage
 */
async function getCachedQuotes() {
  return new Promise((resolve) => {
    chrome.storage.local.get([STORAGE_KEYS.QUOTES], (result) => {
      resolve(result[STORAGE_KEYS.QUOTES] || {});
    });
  });
}

/**
 * Save quotes cache to chrome storage
 */
async function saveCachedQuotes(quotes) {
  return new Promise((resolve) => {
    chrome.storage.local.set({ [STORAGE_KEYS.QUOTES]: quotes }, () => {
      resolve(quotes);
    });
  });
}

/**
 * Fetch quote from Yahoo Finance API with fallback endpoints
 */
async function fetchQuote(symbol) {
  const cleanSymbol = normalizeSymbol(symbol);
  const endpoints = [
    `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(cleanSymbol)}?interval=1d`,
    `https://query2.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(cleanSymbol)}?interval=1d`
  ];

  for (const url of endpoints) {
    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Accept': 'application/json'
        }
      });

      if (!response.ok) {
        continue;
      }

      const data = await response.json();
      const result = data?.chart?.result?.[0];
      if (!result) continue;

      const meta = result.meta || {};
      const price = meta.regularMarketPrice ?? 0;
      const prevClose = meta.chartPreviousClose ?? meta.previousClose ?? price;
      const change = price - prevClose;
      const changePercent = prevClose ? (change / prevClose) * 100 : 0;

      return {
        symbol: meta.symbol || cleanSymbol,
        name: meta.shortName || meta.symbol || cleanSymbol,
        currency: meta.currency || 'USD',
        exchange: meta.exchangeName || '',
        price: Number(price.toFixed(price < 1 ? 4 : 2)),
        prevClose: Number(prevClose.toFixed(prevClose < 1 ? 4 : 2)),
        change: Number(change.toFixed(price < 1 ? 4 : 2)),
        changePercent: Number(changePercent.toFixed(2)),
        high: meta.regularMarketDayHigh ? Number(meta.regularMarketDayHigh.toFixed(2)) : null,
        low: meta.regularMarketDayLow ? Number(meta.regularMarketDayLow.toFixed(2)) : null,
        marketState: meta.marketState || 'REGULAR',
        lastUpdated: Date.now()
      };
    } catch (err) {
      // Try next endpoint
    }
  }

  throw new Error(`Unable to fetch quote for ${cleanSymbol}`);
}

/**
 * Batch fetch multiple symbols concurrently
 */
async function fetchAllQuotes(symbols) {
  const cached = await getCachedQuotes();
  const updatedQuotes = { ...cached };

  const results = await Promise.allSettled(
    symbols.map(s => fetchQuote(s))
  );

  results.forEach((res, index) => {
    const symbol = symbols[index];
    if (res.status === 'fulfilled' && res.value) {
      updatedQuotes[symbol] = res.value;
    } else if (!updatedQuotes[symbol]) {
      // Mock minimal placeholder if never fetched
      updatedQuotes[symbol] = {
        symbol,
        price: 0,
        change: 0,
        changePercent: 0,
        lastUpdated: Date.now(),
        error: true
      };
    }
  });

  await saveCachedQuotes(updatedQuotes);
  return updatedQuotes;
}

/**
 * Format currency price
 */
function formatPrice(val, currency = 'USD') {
  if (val === undefined || val === null || isNaN(val)) return '0.00';
  if (val < 1) return val.toFixed(4);
  return Number(val).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

/**
 * Format price change with +/-
 */
function formatChange(val) {
  if (val === undefined || val === null || isNaN(val)) return '+0.00';
  const prefix = val > 0 ? '+' : '';
  if (Math.abs(val) < 1) return `${prefix}${val.toFixed(4)}`;
  return `${prefix}${val.toFixed(2)}`;
}

/**
 * Get symbols array for a specific stack index
 */
function getSymbolsForStack(settings, stackIndex = 0) {
  if (!settings) return DEFAULT_SYMBOLS;
  if (settings.stackSymbols && settings.stackSymbols[stackIndex] && settings.stackSymbols[stackIndex].length > 0) {
    return settings.stackSymbols[stackIndex];
  }
  if (stackIndex === 0 && settings.symbols && settings.symbols.length > 0) {
    return settings.symbols;
  }
  return DEFAULT_STACK_SYMBOLS[stackIndex] || ['SPY', 'QQQ', 'NVDA', 'TSLA'];
}

/**
 * Set symbols array for a specific stack index
 */
function setSymbolsForStack(settings, stackIndex, symbolsList) {
  if (!settings.stackSymbols) {
    settings.stackSymbols = { ...DEFAULT_STACK_SYMBOLS };
  }
  settings.stackSymbols[stackIndex] = symbolsList;
  if (stackIndex === 0) {
    settings.symbols = symbolsList;
  }
  return settings;
}

// Export for ES or global window attachment
if (typeof window !== 'undefined') {
  window.StockTicker = {
    DEFAULT_SYMBOLS,
    DEFAULT_STACK_SYMBOLS,
    DEFAULT_SETTINGS,
    STORAGE_KEYS,
    normalizeSymbol,
    getSettings,
    saveSettings,
    getCachedQuotes,
    saveCachedQuotes,
    getSymbolsForStack,
    setSymbolsForStack,
    fetchQuote,
    fetchAllQuotes,
    formatPrice,
    formatChange
  };
}

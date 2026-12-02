# C-SPAN Modern Stock Ticker 📈

> *An ultra-wide panoramic live market ticker inspired by classic C-SPAN financial broadcast tape, forged with modern cyberpunk glassmorphism, continuous left-to-right scrolling, and dynamic stock symbol management.*

![Manifest V3](https://img.shields.io/badge/Chrome-Manifest_V3-blue.svg)
![License](https://img.shields.io/badge/License-MIT-green.svg)
![Build](https://img.shields.io/badge/Build-Passing-brightgreen.svg)

---

## ⚡ The Vision

Remember the legendary, mesmerizing broadcast ticker tape scrolling at the bottom of C-SPAN, CNBC, and news networks? 

**C-SPAN Modern Stock Ticker** reincarnates that classic broadcast feel for the modern desktop:
- Launches a dedicated, full-screen-width frameless bar positioned at the bottom (or top) of your screen.
- **Left-to-Right Scrolling:** As requested, ticker items enter from the left and glide smoothly toward the right in an infinite, seamless loop.
- **Electric Green & Crimson Indicators:** Luminous neon green for gains (`▲ +$X.XX (+X.XX%)`) and vivid crimson for losses (`▼ -$X.XX (-X.XX%)`) with subtle typography glow.
- **Live Watchlist Manager:** Add any US stock (NYSE, NASDAQ), ETF (SPY, QQQ), index, or crypto pair (`BTC-USD`, `ETH-USD`) with instantaneous validation.
- **In-Bar Slide-out Drawer:** Add and remove symbols or adjust speeds directly on the ticker bar without closing the stream.
- **100% Manifest V3 Compliant:** Built to Google's strict modern standards, fully ready for Chrome Web Store distribution and monetization.

---

## 🖥️ Architecture & Visual Layout

```
+------------------------------------------------------------------------------------------------------------------------+
| [● LIVE ET 14:32:10]   ◆ SPY 589.40 ▲ +3.20 (+0.55%)   ◆ NVDA 142.80 ▲ +4.10 (+2.96%)   ◆ TSLA 340.10 ▼ -5.40 (-1.56%) | [⏸ ⇄ 1x ↻ +SYM ⇕ ✕] |
+------------------------------------------------------------------------------------------------------------------------+
```

1. **Broadcast Badge (Left):** Real-time Wall Street clock (Eastern Time), live trading pulse (green pulsing during trading hours, amber/slate after hours).
2. **Infinite Tape (Center):** Smooth, hardware-accelerated continuous loop scrolling left-to-right with pause-on-hover.
3. **HUD Controls (Right):** Pause/Play, Direction toggle (`⇄`), Speed cycle (`1x`, `1.5x`, `2x`), Manual refresh, Symbol Manager drawer (`+ SYM`), Position pin (`Top` / `Bottom`), and Close.

---

## 🚀 Quick Start (Testing Locally)

Follow these steps to load the extension into Chrome right now:

1. **Clone or Download the Repository:**
   ```bash
   git clone https://github.com/jblair0039/cspan-stock-ticker.git
   ```

2. **Open Chrome Extensions:**
   - In Google Chrome, navigate to `chrome://extensions/`
   - In the top-right corner, toggle **Developer mode** to **ON**.

3. **Load the Extension:**
   - Click **Load unpacked** (top-left).
   - Select the `cspan-stock-ticker` directory.

4. **Launch Your Ticker:**
   - Click the extension icon in Chrome's toolbar or press the hotkey:
     - **Windows/Linux/Mac:** `Alt + Shift + T`
   - Click **LAUNCH TICKER BAR**!
   - A full-screen-width bar will snap to the bottom of your screen, streaming live quotes.

---

## ⚙️ Customization & Controls

- **Adding Stocks:** Open the popup or click **`+ SYM`** on the bar. Enter any symbol (e.g. `AAPL`, `PLTR`, `AMZN`, `COIN`, `ETH-USD`) and press Enter. The extension verifies the quote live before adding it.
- **Removing Stocks:** Click the `✕` on any symbol pill in the manager.
- **Adjusting Speed:** Use the speed slider in settings or cycle presets (`1x`, `1.5x`, `2x`, `0.75x`) via the HUD button.
- **Scroll Direction:** Defaults to **Left-to-Right**. Can be toggled to Right-to-Left anytime.
- **Screen Pinning:** Toggle between pinning to the **Bottom** or **Top** of your desktop work area.
- **Refresh Frequency:** Choose between 10s, 15s, 30s, or 60s auto-refresh intervals.

---

## 📦 Packaging for Chrome Web Store

When you are ready to publish or sell on the Chrome Web Store:

1. Run the automated packager:
   ```bash
   npm run package
   # or
   python3 scripts/package.py
   ```
2. This creates a clean, store-compliant zip archive in `dist/`:
   ```
   dist/cspan-stock-ticker-v1.0.0.zip
   ```

### Monetization Options for Chrome Web Store:
- **Option A (ExtensionPay / Stripe):** The industry standard for monetizing Chrome extensions. Integrate [ExtensionPay](https://extensionpay.com/) (open-source, 0% commission on top of Stripe) for one-time purchases or monthly subscriptions.
- **Option B (Lemon Squeezy / Gumroad License Keys):** Add a license key verification check in `shared.js` to unlock premium features (e.g., unlimited watchlists, custom themes, sub-second polling).
- **Option C (Freemium Model):** Free tier allows up to 5 symbols; Pro tier unlocks unlimited symbols and real-time alerts.

### Submitting to Chrome Web Store:
1. Go to the [Chrome Developer Dashboard](https://chrome.google.com/webstore/devcenter).
2. Pay the one-time $5 Google developer registration fee (if new).
3. Click **New Item** and upload `dist/cspan-stock-ticker-v1.0.0.zip`.
4. Upload promotional screenshots (1280x800) and small tile icon (440x280).
5. Link the provided `PRIVACY.md` policy.
6. Submit for review!

---

## 🔒 Privacy & Permissions

- `storage`: Preserves your custom watchlist and speed/theme preferences locally.
- `system.display`: Automatically queries primary screen workArea dimensions to pin the ticker across the exact full width of your display.
- `host_permissions`: Queries public market feeds directly without proxy servers or intermediate logging.
- **Zero tracking, zero analytics, zero data collection.** Full policy in [PRIVACY.md](PRIVACY.md).

---

## 📄 License

MIT © [Jordan Blair](https://github.com/jblair0039)

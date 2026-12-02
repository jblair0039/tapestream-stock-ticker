# TapeStream — Modern Panoramic Stock Ticker 📈

> *An ultra-wide panoramic live market ticker bar for your desktop, forged with modern cyberpunk glassmorphism, continuous left-to-right scrolling, bottom-docking auto-snap, and dynamic stock symbol management.*

![Manifest V3](https://img.shields.io/badge/Chrome-Manifest_V3-blue.svg)
![License](https://img.shields.io/badge/License-MIT-green.svg)
![Build](https://img.shields.io/badge/Build-Passing-brightgreen.svg)

---

## ⚡ The Vision

Remember the legendary, mesmerizing broadcast ticker tape scrolling at the bottom of financial news networks? 

**TapeStream** reincarnates that classic broadcast feel for the modern desktop:
- **Bottom-Docking Auto-Snap:** Launches a dedicated, full-screen-width frameless ribbon anchored strictly to the bottom of your desktop (right above your taskbar), with active self-correcting alignment.
- **Left-to-Right Scrolling:** Ticker items enter from the left and glide smoothly toward the right in an infinite, seamless loop.
- **Electric Green & Crimson Indicators:** Luminous neon green for gains (`▲ +$X.XX (+X.XX%)`) and vivid crimson for losses (`▼ -$X.XX (-X.XX%)`) with subtle typography glow.
- **Always-on-Top & PiP Floating:** Includes a one-click **`📌 PiP`** (Document Picture-in-Picture) button to pop out a true OS-level floating ticker that stays in front of all desktop applications, plus Focus Guard mode.
- **Live Watchlist Manager:** Add any US stock (NYSE, NASDAQ), ETF (SPY, QQQ), index, or crypto pair (`BTC-USD`, `ETH-USD`) with instantaneous validation.
- **In-Bar Slide-out Drawer:** Add and remove symbols or adjust speeds directly on the ticker bar without closing the stream.
- **100% Manifest V3 Compliant:** Built to Google's strict modern standards, fully ready for Chrome Web Store distribution and monetization.

---

## 🖥️ Architecture & Visual Layout

```
+-----------------------------------------------------------------------------------------------------------------------------------+
| [● TAPE 2  14:32:10]   ◆ BTC-USD 95,420 ▲ +2,150 (+2.31%)   ◆ ETH-USD 3,640 ▲ +110 (+3.12%)   ◆ SOL-USD 215.40 ▼ -2.10 (-0.96%)  | [⏸ ⇄ 1x ↻ +SYM ➕STACK 📌PiP ⇕ ✕] |
| [● TAPE 1  14:32:10]   ◆ SPY 589.40 ▲ +3.20 (+0.55%)        ◆ NVDA 142.80 ▲ +4.10 (+2.96%)    ◆ TSLA 340.10 ▼ -5.40 (-1.56%)     | [⏸ ⇄ 1x ↻ +SYM ➕STACK 📌PiP ⇕ ✕] |
+-----------------------------------------------------------------------------------------------------------------------------------+
```

1. **Broadcast Badge (Left):** Real-time Wall Street clock (Eastern Time), live trading pulse, and active Tape stack indicator (`TAPE 1`, `TAPE 2`).
2. **Infinite Tape (Center):** Smooth, hardware-accelerated continuous loop scrolling left-to-right with pause-on-hover.
3. **HUD Controls (Right):** Pause/Play, Direction toggle (`⇄`), Speed cycle (`1x`, `1.5x`, `2x`), Manual refresh, Symbol Manager drawer (`+ SYM`), **Stacking Bar (`➕ STACK`)**, **Always-on-Top PiP Float (`📌 PiP`)**, Position toggle (`⇕`), and Close.

---

## 🥞 Multi-Stack Tickers (Stacked Wall)

You can run multiple independent ticker streams stacked on top of each other:
- Click **`➕ STACK ANOTHER BAR`** from the popup or **`+ STACK`** directly on any open ticker bar.
- Tape 2 docks automatically above Tape 1. Tape 3 docks above Tape 2.
- Closing any bar automatically re-aligns the remaining stack so there are no empty gaps.

---

## 📌 Always-on-Top & Document PiP Options

1. **Direct Launch from Extension Popup:**
   - Open the popup and click **`📌 LAUNCH PiP`**.
   - An Always-on-Top floating mini-tape opens immediately.
2. **Auto-Hiding the Original Window:**
   - Launching PiP automatically minimizes the underlying ribbon so your desktop remains clean and clutter-free.
3. **Compact Streamlining:**
   - In PiP mode, oversized labels and secondary buttons are stripped out, dedicating maximum screen width to high-visibility ticker prices.

---

## 🚀 Quick Start (Testing Locally)

Follow these steps to load the extension into Chrome right now:

1. **Clone or Download the Repository:**
   ```bash
   git clone https://github.com/jblair0039/tapestream-stock-ticker.git
   ```

2. **Open Chrome Extensions:**
   - In Google Chrome, navigate to `chrome://extensions/`
   - In the top-right corner, toggle **Developer mode** to **ON**.

3. **Load the Extension:**
   - Click **Load unpacked** (top-left).
   - Select the `cspan-stock-ticker` (or `tapestream-stock-ticker`) directory.

4. **Launch Your Ticker:**
   - Click the extension icon in Chrome's toolbar or press the hotkey:
     - **Windows/Linux/Mac:** `Alt + Shift + T`
   - Click **LAUNCH TICKER BAR**!
   - A full-screen-width bar will snap to the bottom of your screen, streaming live quotes.

---

## 📌 Keeping the Ticker in Front of Other Apps

1. **Method 1: Native Document PiP Mode (`📌 PiP`)**
   - Click the **`📌 PiP`** button on the right end of the ticker bar.
   - Chrome spawns a floating, OS-level window that is natively locked **Always on Top** above all desktop apps.
2. **Method 2: OS-Level Window Pin (Ultra-wide Bar)**
   - To keep the full-width panoramic bar on top across Windows while coding or gaming, use Windows PowerToys' standard pin shortcut: `<kbd>Win</kbd> + <kbd>Ctrl</kbd> + <kbd>T</kbd>`.
3. **Method 3: Aggressive Focus Guard**
   - In settings, enable **Keep in Front** to automatically re-elevate the ticker bar on blur.

---

## ⚙️ Customization & Controls

- **Adding Stocks:** Open the popup or click **`+ SYM`** on the bar. Enter any symbol (e.g. `AAPL`, `PLTR`, `AMZN`, `COIN`, `ETH-USD`) and press Enter. The extension verifies the quote live before adding it.
- **Removing Stocks:** Click the `✕` on any symbol pill in the manager.
- **Adjusting Speed:** Use the speed slider in settings or cycle presets (`1x`, `1.5x`, `2x`, `0.75x`) via the HUD button.
- **Scroll Direction:** Defaults to **Left-to-Right**. Can be toggled to Right-to-Left anytime.
- **Screen Pinning:** Automatically snaps to the **Bottom** of your desktop work area. Can also toggle to the top.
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
   dist/tapestream-stock-ticker-v1.0.0.zip
   ```

### Monetization Options for Chrome Web Store:
- **Option A (ExtensionPay / Stripe):** The industry standard for monetizing Chrome extensions. Integrate [ExtensionPay](https://extensionpay.com/) (open-source, 0% commission on top of Stripe) for one-time purchases or monthly subscriptions.
- **Option B (Lemon Squeezy / Gumroad License Keys):** Add a license key verification check in `shared.js` to unlock premium features (e.g., unlimited watchlists, custom themes, sub-second polling).
- **Option C (Freemium Model):** Free tier allows up to 5 symbols; Pro tier unlocks unlimited symbols and real-time alerts.

### Submitting to Chrome Web Store:
1. Go to the [Chrome Developer Dashboard](https://chrome.google.com/webstore/devcenter).
2. Pay the one-time $5 Google developer registration fee (if new).
3. Click **New Item** and upload `dist/tapestream-stock-ticker-v1.0.0.zip`.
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

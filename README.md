# Earnify Opt-in

Consent-first JavaScript widget that asks visitors to support your website through browser-based web computing. Powered by [Earnify](https://earnify.cc) — no ads, no tracking, no data collection.

- **~4 KB gzipped**, zero dependencies
- Shows an opt-in popup once; choice persisted in `localStorage`
- Mines via Web Workers + WebAssembly (MinotaurX algorithm)
- Pays out in Ravencoin (RVN) via zpool

---

## Quick Start

1. **Get a Ravencoin wallet** — any address starting with `R` (34 chars). See [Getting a Wallet](#getting-a-ravencoin-wallet).

2. **Upload `earnify-optin.js`** to your site (anywhere — `/js/`, root, CDN, whatever).

3. **Add these two tags** before `</body>` on every page you want to monetize:

```html
<script>
window.EarnifyOptin = {
  wallet: "RYourRavencoinWalletAddressHere",
  cpuPercent: 0.2,
};
</script>
<script src="/path/to/earnify-optin.js"></script>
```

That's it. When a visitor lands on your page, a popup appears after a few seconds asking if they want to support your site. If they click "Yes", mining starts in the background. Their choice is remembered — they will never be asked again.

---

## Live Demo

Open [`index.html`](index.html) in your browser. The popup appears after 3 seconds. Click "Yes, support this site" to see mining start. A small "Computing…" badge appears in the bottom-right corner. Click "Reset preference & show popup again" to re-test.

---

## Configuration

All options go on `window.EarnifyOptin` before loading the script. Only `wallet` is required.

### wallet — `string` — **required**

Your Ravencoin wallet address. Must start with `R` and be 34 characters.

```js
wallet: "RWmCvzsoC7CfM5Fh6moR3g2Xk3J566nD3m",
```

### cpuPercent — `number` — default: `0.2`

Fraction of available CPU threads to use for mining. One thread is always reserved for the developer (the Earnify dev fee), so the effective load is slightly lower.

| Value | CPU Load | 4-core CPU | 8-core CPU |
|-------|----------|------------|------------|
| `0.1` | 10% → 1 thread | 1 user thread | 1 user thread |
| `0.25` | 25% | 1 user thread | 2 user threads |
| `0.5` | 50% | 2 user threads | 4 user threads |
| `0.75` | 75% | 3 user threads | 6 user threads |
| `1` | 100% | 4 user threads | 8 user threads |

Values > 1 are treated as exact thread counts (capped at hardware maximum).

```js
cpuPercent: 0.2,   // 20% of CPU — safe default
```

### delay — `number` — default: `3000`

Milliseconds to wait after page load before showing the popup. Set higher for content-heavy pages where you want visitors to start reading first.

```js
delay: 5000,   // Show after 5 seconds
```

### persist — `boolean` — default: `true`

Whether to remember the visitor's choice in `localStorage`. When `true`, returning visitors are never asked again. When `false`, the popup appears on every page load.

```js
persist: true,
```

### storageKey — `string` — default: `"earnify_optin"`

The `localStorage` key used to store the visitor's preference. Change this if the default collides with something else.
Stored values: `"1"` = accepted, `"0"` = declined.

```js
storageKey: "my_site_mining_consent",
```

### zIndex — `number` — default: `999999`

CSS `z-index` for the overlay and status badge. Increase if your site uses very high z-index values for other elements.

```js
zIndex: 999999,
```

### headingText — `string` — default: `"Support this site"`

The popup heading/title.

```js
headingText: "Keep us ad-free",
```

### bodyText — `string` — default: see below

The popup body text. Use `\n` for line breaks.

```js
bodyText: "Enjoying this article?\nHelp us keep it free by sharing a small amount of idle CPU power while you read.",
```

### acceptText — `string` — default: `"Yes, support this site"`

Label for the accept/consent button.

```js
acceptText: "Sure, help out",
```

### declineText — `string` — default: `"No thanks"`

Label for the decline/dismiss button.

```js
declineText: "Not now",
```

### Callbacks

All callbacks are optional. They run synchronously — keep them fast.

#### onAccept — `function` — default: `null`

Called immediately after the visitor clicks "Accept" and before mining starts.

```js
onAccept: function () {
  console.log("Visitor accepted web compute");
  gtag("event", "mining_opt_in");
},
```

#### onDecline — `function` — default: `null`

Called immediately after the visitor clicks "Decline".

```js
onDecline: function () {
  console.log("Visitor declined web compute");
},
```

#### onStart — `function(threads)` — default: `null`

Called after mining successfully starts. Receives the number of allocated user threads.

```js
onStart: function (threads) {
  console.log("Mining on " + threads + " threads");
},
```

#### onError — `function(error)` — default: `null`

Called if mining fails to start. Receives an `Error` object.

```js
onError: function (err) {
  console.error("Mining failed:", err.message);
},
```

---

## Full Example

```html
<!DOCTYPE html>
<html>
<head>
  <title>My Site</title>
</head>
<body>
  <h1>Welcome</h1>
  <p>Your content here…</p>

  <script>
  window.EarnifyOptin = {
    wallet: "RWmCvzsoC7CfM5Fh6moR3g2Xk3J566nD3m",
    cpuPercent: 0.2,
    delay: 4000,
    persist: true,
    headingText: "Support this site",
    bodyText: "Would you like to support this website using web computing?\nYour device contributes a small share of idle CPU while you browse. No data is collected, no ads, no tracking.",
    acceptText: "Yes, support this site",
    declineText: "No thanks",
    onAccept: function () { console.log("Opted in"); },
    onDecline: function () { console.log("Opted out"); },
    onStart: function (threads) { console.log("Mining on", threads, "threads"); },
    onError: function (err) { console.error(err); },
  };
  </script>
  <script src="earnify-optin.js"></script>
</body>
</html>
```

---

## Framework Examples

### React

```jsx
// public/index.html — add before </body>
<script>
window.EarnifyOptin = { wallet: "R...", cpuPercent: 0.2 };
</script>
<script src="%PUBLIC_URL%/earnify-optin.js"></script>
```

Or load it in a `useEffect` if you need dynamic config:

```jsx
import { useEffect } from "react";

function App() {
  useEffect(() => {
    window.EarnifyOptin = {
      wallet: "R...",
      cpuPercent: 0.2,
    };
    const script = document.createElement("script");
    script.src = "/earnify-optin.js";
    document.body.appendChild(script);
    return () => { script.remove(); };
  }, []);

  return <div>Your app</div>;
}
```

### Vue / Nuxt

```html
<!-- app.vue or layout -->
<script setup>
useHead({
  script: [
    { innerHTML: "window.EarnifyOptin={wallet:'R...',cpuPercent:0.2}" },
    { src: "/earnify-optin.js" },
  ],
});
</script>
```

### Next.js

```tsx
// app/layout.tsx
import Script from "next/script";

export default function RootLayout({ children }) {
  return (
    <html>
      <body>
        {children}
        <Script id="earnify-config" strategy="afterInteractive">
          {`window.EarnifyOptin={wallet:"R...",cpuPercent:0.2}`}
        </Script>
        <Script src="/earnify-optin.js" strategy="afterInteractive" />
      </body>
    </html>
  );
}
```

### WordPress

Use the [Earnify WordPress plugin](../earnify-wp/) instead — it adds an admin settings page with wallet, CPU slider, and audience targeting (all visitors, logged-in only, or logged-out only). The opt-in widget here is for static sites or non-WordPress projects.

---

## How It Works

```
┌─────────────┐     ┌─────────────────────────┐     ┌─────────────────┐
│  Visitor     │     │  earnify-optin.js        │     │  Earnify Miner   │
│  Browser     │     │  (this widget)           │     │  miner.js        │
└──────┬───────┘     └───────────┬─────────────┘     └────────┬────────┘
       │                         │                            │
       │  Page loads             │                            │
       ├────────────────────────>│                            │
       │                         │  Check localStorage        │
       │                         │  Already answered? → skip  │
       │                         │  No? → wait N ms           │
       │                         │                            │
       │  Popup appears          │                            │
       │<────────────────────────┤                            │
       │                         │                            │
       │  Clicks "Yes"           │                            │
       ├────────────────────────>│                            │
       │                         │  Save "1" to localStorage  │
       │                         │  Dynamic import miner.js   │
       │                         ├───────────────────────────>│
       │                         │  autoMine(wallet, 0.2)     │
       │                         │<───────────────────────────┤
       │                         │  Returns thread count      │
       │                         │                            │
       │  Status badge appears   │                            │
       │  Mining via Web Workers │                            │
       │<════════════════════════════════════════════════════>│
       │  (subtle, in background)│                            │
```

1. **Page loads** — widget checks `localStorage` for prior consent. Skipped if already answered.
2. **Popup shown** — after the configured `delay`, a modal overlay appears.
3. **Visitor accepts** — choice saved, miner module is dynamically loaded from `https://earnify.cc/miner.js`.
4. **Mining starts** — `autoMine(wallet, cpuPercent)` spawns Web Workers running MinotaurX WASM hashing. A small "Computing…" badge appears in the bottom-right corner.
5. **Shares submitted** — valid hashes are submitted to the zpool mining pool via Stratum-over-WebSocket. Payouts auto-exchange to Ravencoin.
6. **Dev fee** — exactly 1 thread always mines for the Earnify developer wallet. The user's thread allocation is preserved on top.

### Return visitors

- **Previously accepted** (`localStorage` = `"1"`) → mining auto-resumes on page load, no popup.
- **Previously declined** (`localStorage` = `"0"`) → nothing happens, no popup.
- **First visit** (no `localStorage` key) → popup shown after delay.
- **Cleared browser data** → treated as a new visitor.

---

## Getting a Ravencoin Wallet

You need a Ravencoin (RVN) wallet to receive payouts. Wallets are free.

| Platform | Recommended | Notes |
|----------|-------------|-------|
| Desktop | [Raven Core](https://ravencoin.org/download/), [Exodus](https://exodus.com/ravencoin-wallet) | Full node, most secure |
| Mobile | [Trust Wallet](https://trustwallet.com/), [Exodus](https://exodus.com/), [Guarda](https://guarda.com/) | Quick setup |
| Web | [Exodus Web3 Wallet](https://exodus.com/) | Browser extension |

**Important:** Use a wallet you control. Exchange deposit addresses (Binance, Coinbase, etc.) may not work for mining pool payouts.

Your wallet address will look like: `RWmCvzsoC7CfM5Fh6moR3g2Xk3J566nD3m` — starts with `R`, 34 characters.

### Checking your payouts

Visit [zpool.ca/wallet/YOUR_ADDRESS](https://zpool.ca/wallet/RWmCvzsoC7CfM5Fh6moR3g2Xk3J566nD3m) to see your mining stats, balance, and payout history.

---

## Troubleshooting

### The popup doesn't appear

- Check the browser console (F12) — look for `[Earnify Opt-in]` messages.
- If you see `"No wallet configured"`, your `window.EarnifyOptin` config isn't being set before the script loads. Move the config `<script>` tag **above** the `<script src="earnify-optin.js">` tag.
- If you've tested before, the preference may be stored in `localStorage` under `earnify_optin`. Clear it: in the console, run `localStorage.removeItem("earnify_optin")` and reload.
- The `delay` option may be set too high. Try setting it to `0` for immediate popup during testing.

### Mining doesn't start after clicking "Accept"

- Check the console for errors.
- Some ad blockers or privacy extensions may block connections to mining pools. Try disabling them temporarily.
- The `import()` of `https://earnify.cc/miner.js` may fail if the CDN is unreachable. Check your network.
- The browser must support Web Workers, WebAssembly, and ES modules (Chrome 80+, Firefox 78+, Safari 14+).

### High CPU usage / fans spinning

- Reduce `cpuPercent`. Try `0.1` (10%) or even `0.05` (5%). Even 1 thread generates meaningful hashrate.
- The widget allocates `Math.round(hardwareConcurrency * cpuPercent)` threads. On a 16-core CPU, `0.5` = 8 threads.

### Visitors complaining

- Add an explanation above the `<script>` tags in your HTML, e.g.:
  > "This site uses optional web computing to stay ad-free. You'll be asked once — you can say no."
- Link to Earnify's privacy page.
- Make sure your `bodyText` clearly explains that no data is collected.

---

## Browser Support

| Browser | Minimum Version |
|---------|----------------|
| Chrome | 80+ |
| Firefox | 78+ |
| Safari | 14+ |
| Edge | 80+ |
| Brave | Any (may block by default — users need to allow) |
| Opera | 67+ |

Requirements: `Web Workers`, `WebAssembly`, ES modules, dynamic `import()`, `localStorage`.

---

## Privacy

- **No cookies** — choice stored in `localStorage` only
- **No tracking** — no analytics, no fingerprinting, no third-party requests before consent
- **No data collection** — the widget itself sends nothing anywhere; only the Earnify miner opens a WebSocket to the mining pool after consent
- **GDPR-friendly** — explicit opt-in before any compute or network activity

---

## Files

| File | Purpose |
|------|---------|
| `earnify-optin.js` | The widget — drop into any website |
| `index.html` | Landing page with live demo + documentation |
| `README.md` | This file |

---

## License

MIT

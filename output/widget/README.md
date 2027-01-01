# LiveStocks for Scriptable · v9.1

[Widget script](Stocks%20Status.js) · [Light preview](preview-light.png) · [Dark preview](preview-dark.png)

![LiveStocks in all four Scriptable widget sizes with synthetic holdings](preview-dark.png)

These previews run the distributed script with sample data in an offline browser simulation. Native fonts, icons, layout and refresh timing may differ on iOS. Sync and rendering on a physical device require separate verification.

## Reading the widget

Hebrew rows use explicit spacing and read from the right edge. In the large layout, the total and daily change share a navy panel, with the largest holding on the left. Each daily row starts with a ticker on the right, followed by its bar, signed amount and percentage. The count tells you how many positions are shown.

All four sizes display portfolio value, daily movement, net profit or loss and the gap to your personal target (פער מהיעד). The first two figures describe current holdings. The target compares cumulative net profit to your compounded growth goal through today. The header reports the age of the last usable response.

| Size | Layout |
| --- | --- |
| Small | Value above the daily amount and percentage, followed by net profit and the target gap. |
| Medium | Value and daily movement next to a panel containing both cumulative metrics. |
| Large | The largest holding’s weight, up to four leading daily contributors, and a USD/ILS rate. Tap a ticker to open the stock. |
| Extra large | Up to six contributors beside the three largest holdings, with their values and weights. |

The bars compare the absolute daily impact of each holding with the largest shown. Signs and colors indicate direction. When daily changes are missing for every holding, the list switches to holding values and labels the change. With partial coverage, the aggregate daily movement is unavailable and the list shows its coverage. The ring measures the largest holding’s share of total value and only appears when the required data is available.

Use `currency=ILS` (default) or `currency=USD`. In the two larger sizes, `mode=pnl` promotes net profit to the headline and keeps portfolio value in the summary. Smaller sizes keep value at the top. Large numbers may use K, M or B. Sub-unit amounts retain cents. The script marks missing figures as **לא זמין** and explains incomplete history or commissions when reported.

## Connect your account

**Quick setup.** In Settings → Personal widget tokens, create a token and choose **Copy widget code with token** while it is visible. Paste into a new Scriptable script, run it, and select it in your Home Screen widget. This copy is pinned to the issuing site and imports the token into Keychain on first run. The secret remains in the script and may sync via iCloud. Keep the script private. Disconnecting on one device does not protect other copies. Revoke the token in Settings if the code is exposed.

**Keychain-only setup**

1. Sign in to LiveStocks and open **Settings → Personal widget tokens**. Create a named token and copy it while it is displayed.
2. Install `Stocks Status.js` in Scriptable and run it inside the app. Paste the token into the secure prompt. It is stored in Scriptable's native Keychain under the exact HTTPS site origin.
3. Add a Scriptable widget and select this script. Optional parameters: `currency=ILS;mode=value`. To use another deployment, use `baseurl=https://your-host` and run the script with that same host to set up its separate credential.
4. Run the script again and choose **הצגת הווידג׳ט** to preview the large layout. The same menu lets you replace the token or disconnect this device. Revoke a token from the website to invalidate server access. Tokens expire after 90 days.

Use **Copy token only** for this setup. Keep the token out of widget parameters, URLs and text files. A changed host does not receive credentials saved for another host; HTTP redirects are disabled. Website sign-out and ChatGPT disconnection do not revoke a separately issued widget token.

The widget keeps its last usable portfolio locally until token expiry. If a refresh fails or temporarily drops a previously available portfolio metric, the widget shows the saved snapshot and its age. A successful response with an explicit history or commission limitation takes precedence for profit and forecast figures. Cache names and records are scoped to the HTTPS origin and a non-secret token fingerprint. Missing credentials, known expiry, and HTTP 401/403 clear the cache and show a reconnect prompt; denied requests never fall back to a saved portfolio. The upgrade removes only this widget's legacy `stocks-glance-v3-<hex>.json` cache files. Keychain behavior and prompts are tested with mocked Scriptable APIs; no physical-device claim is made.

## Data and verification

The API field `totalForecastGapIls` or `totalForecastGapUsd` takes priority. The fallback subtracts `totalProjectedPnL` from `totalNetPnL` only when both are available in the selected currency. Daily movement uses the price change on current holdings. In ILS the conversion uses the current FX rate and excludes changes in FX itself.

Broker-balance reconciliation keeps current holdings and available open profit while incomplete lifetime results remain unavailable. Missing ILS profit cannot be recovered from USD profit at today’s rate when the original purchase date is unknown. The widget reads the existing `POST /api/widget/summary` response. [Earlier backend verification](../../docs/verification/widget-production-api-2026-11-15.json) covers the API separately from these offline display checks.

Run from this directory.

```sh
node widget-v7-test.cjs
node widget-auth-test.cjs
node widget-v7-preview.cjs
```

Open the generated `preview.html` locally. Select a size, appearance and scenario. Run `window.check()` in its browser console to scan for clipped labels and misplaced columns. The simulator keeps native stack insertion order independent of the Hebrew text direction. The large gallery example uses a 390 × 390 frame. An empty array means all checks passed in that browser. For optional comparisons, set `WIDGET_PREVIEW_BASELINE` to a trusted earlier version of the script and `WIDGET_PREVIEW_OUTPUT` to a separate local HTML path.

| File | Responsibility |
| --- | --- |
| [Stocks Status.js](Stocks%20Status.js) | Self-contained Scriptable entry point, account handling and four native layouts. |
| [widget-v7-test.cjs](widget-v7-test.cjs) · [widget-auth-test.cjs](widget-auth-test.cjs) | Local Scriptable mocks, metric formatting, authentication and cache regressions. The historical v7 filenames still run the current source. |
| [widget-preview-data.cjs](widget-preview-data.cjs) · [widget-preview-render.cjs](widget-preview-render.cjs) | Synthetic responses, drawing commands and browser rendering. |
| [widget-v7-preview.cjs](widget-v7-preview.cjs) · [widget-preview.template.html](widget-preview.template.html) | Self-contained preview gallery with dark and light themes and eight scenarios. |
| [widget-display.test.mjs](../../__tests__/widget-display.test.mjs) | Runs the widget tests and validates the generated preview as part of `npm test`. |

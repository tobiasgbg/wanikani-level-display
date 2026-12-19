# WaniKani Dashboard Level Display

A WaniKani userscript that displays your current level in the top-right corner (directly to the left of your avatar) on the dashboard using **WaniKani Open Framework (WKOF)**.

## Prerequisites

1. A browser userscript manager such as **Tampermonkey** or **Violentmonkey**.
2. **[WaniKani Open Framework (WKOF)](https://community.wanikani.com/t/installing-wanikani-open-framework/28549)** installed and placed **first** in your script execution order (position #1) so it loads before this script.

## Installation

### From Greasy Fork (Recommended)

Install directly from **[Greasy Fork](https://greasyfork.org/en/scripts/611798-wanikani-dashboard-level-display)** and reload [WaniKani](https://www.wanikani.com/dashboard).

### Manual Installation

1. Open Tampermonkey / Violentmonkey and create a new script.
2. Copy the contents of `wanikani-level-display.user.js` and paste them into the editor.
3. Save the script and reload [WaniKani](https://www.wanikani.com/dashboard).

## How It Works

- Loads the WKOF `Apiv2` module to read your current level (`wkof.user.level`, with a fallback to `wkof.Apiv2.get_endpoint('user')`).
- Uses `wkof.on_pageload(['/', '/dashboard'], ...)` (with a fallback to `turbo:load`) so the badge appears reliably both on initial load and when navigating back to the dashboard via Turbo.
- Injects a compact, clickable level badge directly to the left of the avatar in the top navigation bar (`.sitemap__section-header--account` / `.sitemap__avatar`) that links to `/level/<current-level>` and uses WaniKani CSS custom properties to adapt to your theme.

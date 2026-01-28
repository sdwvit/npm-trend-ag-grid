# npm-trend-ag-grid

Playwright kiosk that cycles npmtrends ranges for AG Grid vs AG Charts.

## Setup

```bash
pnpm install
pnpm run install-browsers
```

## Run

```bash
pnpm run start
```

Fullscreen kiosk:

```bash
pnpm run start:kiosk
```

Headless one-shot verification:

```bash
pnpm run verify
```

## Notes

- The script switches between preset ranges every 10 seconds.
- The page refreshes roughly once per day to keep it from going stale.

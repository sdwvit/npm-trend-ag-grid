# npm-trend-ag-grid

Playwright kiosk that cycles npmtrends ranges for AG Grid vs AG Charts.

## Setup

```bash
npm install
npm run install-browsers
```

## Run

```bash
npm run start
```

Fullscreen kiosk:

```bash
npm run start:kiosk
```

## Notes

- The script switches between preset ranges every 10 seconds.
- The page refreshes roughly once per day to keep it from going stale.

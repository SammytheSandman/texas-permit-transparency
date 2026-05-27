# Texas Permit Transparency Prototype

Local Vite/React prototype built from the Texas Permit Transparency design doc.

## Hosted Demo

- Vercel: https://texas-permit-transparency.vercel.app
- GitHub Pages: https://sammythesandman.github.io/texas-permit-transparency/

## Run

```bash
npm install
npm run dev -- --port 5173
```

Open `http://127.0.0.1:5173/`.

## Structure

- `src/data/contracts.js` defines the static data contract: agency list, party metadata, milestone catalog, and defaults.
- `src/data/mockData.js` holds illustrative mock `Permit Header` and `Milestone Detail` records using the two-table model from the design doc.
- `src/services/permitRepository.js` is the data access boundary. A future ETL/export can replace the static arrays behind this layer.
- `src/utils/metrics.js` computes cycle-time, SLA, bottleneck, and processing-days metrics from the same tables.
- `src/App.jsx` renders the click-through dashboard screens.

## Screens

- Search and filter landing page.
- Permit timeline with target and actual milestone bars.
- Agency KPI and bottleneck view.
- Meeting leave-behind with print styling.

All records, dates, and applicant names are illustrative mock data.

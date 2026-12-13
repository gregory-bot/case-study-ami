# Frontend: React website

React 18, Vite 5, TypeScript, React Router, Recharts and react-markdown. See the [root README](../README.md) for the full picture.

```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # type-check + production build to dist/
npm run screenshots  # after a build: regenerate ../docs/images/*.png (needs Chrome)
```

## Data

The site reads static files that the backend pipeline writes into `public/`:

| Folder | Contents |
|---|---|
| `public/data/*.json` | The dbt marts plus `meta.json` (as-of date, test counts) |
| `public/content/*.md` | Deliverables 1, 2, 3 and 5, rendered on `/docs` |
| `public/files/` | Funder summary PDF, deck and offline dashboard |

Don't edit these by hand. Re-run `backend/scripts/run_pipeline.py` instead.

## Code layout

| Path | What it holds |
|---|---|
| `src/data/` | Types, the data loader (`DataContext`), `metrics.ts` (mirrors the marts' aggregation), half-up number formatting, chart colours |
| `src/pages/` | `Home`, `Dashboard` (4 tabs, URL filters), `Findings`, `Docs` |
| `src/components/` | Header, footer, AMI-style pill buttons, comparison bar chart |
| `src/styles.css` | Design tokens and responsive layout (mobile-first) |

## Hero photo

To use a photo, place one you have the rights to at `public/images/hero.jpg`. Without it, the hero circle shows a live chart instead.

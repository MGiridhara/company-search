# CompanyRegistry

A responsive, typo-tolerant company search created for the FileSure company-search take-home project.

Search the supplied **600 fictional Indian company records** by registered name, former name, or company number (CIN). The page supports state and status filters, clear empty/error states, pagination and sorting. This is a demonstration, not official MCA data.

## Quick start (Windows, macOS or Linux)

1. Extract the ZIP. Open the extracted `company-search` folder in VS Code.
2. Make sure Node.js 18 or newer is installed. In the VS Code terminal, run:

   ```bash
   node --version
   npm start
   ```

3. Open **http://localhost:8000** in your browser. Stop the server with Ctrl+C.

No npm packages, external APIs, database, API key, environment file, or account are required. If port 8000 is already occupied, set `PORT` to another port (PowerShell: `$env:PORT=8001; npm start`).

Do not open the HTML by double-clicking it: the site loads its data through HTTP using ES modules. Alternatively, serve this folder with `python -m http.server 8000`.

## Features to try

| Search / action | Expected outcome |
|---|---|
| Empty input | Browse all 600 companies |
| `Bluepek Chemicals` | Find Bluepeak Chemicals despite a missing letter |
| `Chandkia Textles` | Find Chandika Textiles despite transposition and deletion |
| `Chandika Textiles Pvt Ltd` | Find exact/near-twin companies and preserve distinct CINs |
| `Everline Foods Pvt Ltd` | Find Quillon Agro India Private Limited via its former name (other matches may appear too) |
| `U63241UP2023PTC100000` | Exact registration number ranks first |
| `U63241 UP-2023 PTC 100000` | Formatted registration number still works |
| `U63241UP2023PTC100001` | One-character mistake can still find the intended number |
| `100000` | Search partial company number |
| `Chandika Textiles` + Karnataka + Active | Results satisfy both filters |
| `zzzxxyy` | Helpful no-match state |
| More than 160 characters | Shorten-search state |
| Next / Previous | Browse paginated results |
| Copy number icon | Copy CIN on a supported browser over HTTPS or localhost |

## Architecture

```text
Original CSV (600 records)
          |
          | npm run data:build  [one-time conversion; output is included]
          v
data/companies.json
          |
          | fetch once at startup
          v
src/app.js (UI state, filters, pagination, rendering)
          |
          | buildIndex + searchCompanies
          v
src/search.js (normalization, matching, ranking, filtering, sorting)
          |
          v
Result rows (name, former name, CIN, state, date, paid-up capital, status)
```

- **Presentation:** `index.html` and `styles.css` implement the responsive directory with semantic controls, keyboard focus, status labels and useful feedback.
- **Search:** `src/search.js` is a pure JavaScript module, independent of the DOM. It builds normalized current/old name and company-number fields once, then scores each record per query.
- **Application:** `src/app.js` fetches the same-origin data, tracks input/filters/sort/page, runs the search and renders the currently visible records using a template and `textContent`.
- **Data:** `data/companies.csv` is the unchanged assignment download. `data/companies.json` is a lossless conversion of the source (capital is stored as a number). Rebuild using `npm run data:build`.
- **Tests:** `tests/search.test.js` uses the built-in Node test runner.

### Search and ranking decisions

1. Normalize case, punctuation, spacing and common legal abbreviations (`Pvt`, `Ltd`). Permit small typos in trailing legal suffixes.
2. Prefer exact registered-name and exact company-number matches; then exact former-name/core-name matches, prefixes and substring matches.
3. For less exact name matches, compare meaningful words using optimal string alignment distance, including adjacent transposition. Short words are conservative; longer words tolerate one or two edits. Require every meaningful query token to match, so legal suffixes alone do not cause irrelevant results.
4. Company numbers are normalized to letters/digits. Exact ID ranks first; partial number matches are supported and long near-matches tolerate a small edit distance.
5. Former name matches are labelled clearly. Keep separate rows for identical registered names; never de-duplicate by name.
6. Apply state and status filters with AND semantics. Sort score descending, then by name and CIN for stable ordering. Alternative sorts are explicit.

### Why this implementation

The assignment has only 600 records. A client-side index and dependency-free JavaScript are sufficient, quick to understand, cheap to host and easy to modify live. A backend search service, database or external AI API would add unnecessary complexity for this dataset. For a much larger or live registry, use a backend search index and server-side paging; don't ship the entire registry to every browser.

Tradeoffs: fuzzy matching is heuristic rather than a guarantee. Very short terms are conservative, and unrelated strings may occasionally be close enough to match. An ambiguous search must be verified against CIN/state/date/status. The demo contains only the supplied sample data; no live MCA requests. Long queries are capped at 160 characters to bound work.

## Testing

Run:

```bash
npm test
```

The automated suite uses the actual dataset, checks exact IDs for all 600 records, verifies former names, spelling errors, abbreviations, near-twins, filters, sort, no matches and long input. The original CSV and JSON are checked for equality.

Manual browser checklist (before submitting):
- [ ] Open the local site; confirm the count is 600.
- [ ] Try the examples above, including a former name and exact CIN.
- [ ] Search, set both filters, then remove a filter and verify the count.
- [ ] Confirm no matches and the long-input state give clear next steps.
- [ ] Use Tab and Enter to operate search, filters, sort and pagination.
- [ ] At widths 390px and 1440px, check for clipping, horizontal scrolling and readable company fields.
- [ ] Open the deployed URL in an incognito browser and repeat a few searches.

A Chromium executable was unavailable in the build environment and its download was blocked. Node tests and local HTTP serving were verified; the real browser/device checklist still needs to be completed before submission.

## Deploy on GitHub Pages (free)

1. Create a **public** GitHub repository called `company-search` (avoid initializing it with a README if using the commands below).
2. In the extracted project folder, add the **unedited exported AI chat Markdown files** to `ai-chats/`. Keep the original exports, not AI-written transcripts.
3. Open a terminal in this folder, then:

   ```bash
   git init
   git add .
   git commit -m "Build typo-tolerant company directory"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/company-search.git
   git push -u origin main
   ```

   Replace YOUR_USERNAME with your GitHub username; authenticate when GitHub asks.

4. On the GitHub repository: **Settings → Pages → Build and deployment → Deploy from a branch**. Select `main`, `/(root)`, then Save.
5. Wait until Pages publishes. Its public URL should be `https://YOUR_USERNAME.github.io/company-search/`. Open that URL in an incognito window and confirm search works.

GitHub Pages hosts the static files. There is no server to deploy and no build command. The included Node server is only for local development. Relative module/data URLs work under a GitHub Pages repository subpath.

## Submission

The assignment requires all four items, not just this code:
1. Public live website URL.
2. Public GitHub repository URL.
3. AI share links (each chat, up to 10) and the complete Markdown exports in `ai-chats/`.
4. Publicly watchable 5-minute video (maximum 10 minutes) with screen, camera and voice.

See `SUBMISSION.md` for a detailed checklist. **Do not submit until you have checked every link.** The form permits only one submission. Deadline stated in the brief: **Thursday, 31 December 2026, 11:59 pm IST**.

Data source: https://careers.filesure.in/public/data/companies.csv (the assignment's fictional company list).

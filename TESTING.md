# Verification notes

## Verified in the development environment

- Original CSV downloaded from the supplied FileSure assignment URL; 600 records, 600 distinct registration numbers, 90 records with a former name.
- `npm run data:build` converts all CSV rows to JSON.
- `npm test`: 15/15 passing with Node.js 24.24.0 (the code requires Node.js 18+).
- All 600 exact CIN queries returned the correct record at rank one.
- Additional dataset audit: a generated adjacent transposition in the first word of each of the 600 registered names returned that record within the top ten. All 90 exact former-name queries returned their corresponding records within the top ten. These are targeted checks, not a guarantee for every typo.
- Local HTTP server returned index.html and the JSON dataset (600 records).

## One ranking correction

During development, the initial prefix scoring condition came before the exact core-name condition. This could tie names such as "Kaveriya Trading Private Limited" and "Kaveriya Trading India Private Limited" for a query of "Kaveriya Trading". Code inspection revealed the ordering issue. The exact core-name condition was moved ahead of the prefix condition, and the test "near twins prioritize exact core over extra words" now verifies the intended outcome.

To verify it yourself, run `npm test` and try "Kaveriya Trading" in the page. The exact core match should appear before variants with extra company-name words. The CIN and state fields still distinguish the records.

## Remaining verification

A Chromium binary was not available in the development environment; an attempt to download one returned HTTP 403. Therefore, interactive browser rendering and device-size validation were not completed here. Run the manual browser checks in README.md on your laptop and phone before deployment and submission. The live URL and public repository must also be checked after you publish them.

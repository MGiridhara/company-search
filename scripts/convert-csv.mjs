import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

// RFC-style CSV parsing, including escaped quotes and quoted commas/newlines.
export function parseCsv(text) {
  const rows = [];
  let row = [], field = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      if (quoted && text[i + 1] === '"') { field += '"'; i++; }
      else if (quoted || !field) quoted = !quoted;
      else field += c;
    } else if (!quoted && c === ',') { row.push(field); field = ''; }
    else if (!quoted && (c === '\r' || c === '\n')) {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field);
      if (row.some(Boolean)) rows.push(row);
      row = []; field = '';
    } else field += c;
  }
  if (quoted) throw new Error('Unterminated CSV quote');
  row.push(field);
  if (row.some(Boolean)) rows.push(row);
  const [headers, ...records] = rows;
  if (!headers) throw new Error('Empty CSV');
  return records.map((values, i) => {
    if (values.length !== headers.length) throw new Error('Malformed CSV row ' + (i + 2));
    const record = Object.fromEntries(headers.map((h, j) => [h.replace(/^\uFEFF/, ''), values[j]]));
    record.paid_up_capital_inr = Number(record.paid_up_capital_inr);
    if (!record.company_number || !record.name || !Number.isFinite(record.paid_up_capital_inr)) {
      throw new Error('Invalid company record ' + (i + 2));
    }
    return record;
  });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const raw = await readFile(new URL('../data/companies.csv', import.meta.url), 'utf8');
  const records = parseCsv(raw);
  if (new Set(records.map(r => r.company_number)).size !== records.length) throw new Error('Duplicate company number');
  await writeFile(new URL('../data/companies.json', import.meta.url), JSON.stringify(records) + '\n');
  console.log('Converted ' + records.length + ' company records.');
}

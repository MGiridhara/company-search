// Search is intentionally independent of the browser UI and easy to test.
const LEGAL_WORDS = new Set(['private','limited','llp','ltd','pvt','company','co','corporation','corp']);
const collator = new Intl.Collator('en-IN', { sensitivity: 'base', numeric: true });
export const MAX_QUERY_LENGTH = 160;

export function normalize(value = '') {
  return String(value).normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim()
    .replace(/\bpvt\b/g, 'private').replace(/\bltd\b/g, 'limited')
    .replace(/\bco\b/g, 'company').replace(/\s+/g, ' ');
}
const compact = value => String(value).toLowerCase().replace(/[^a-z0-9]/g, '');
const words = value => value.split(' ').filter(Boolean);
const coreWords = value => words(value).filter(w => !LEGAL_WORDS.has(w));

export function editDistance(a, b) {
  // Optimal string alignment: insertion, deletion, substitution and adjacent transposition.
  const d = Array.from({length: a.length + 1}, (_, i) => [i]);
  for (let j = 0; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i-1][j]+1, d[i][j-1]+1, d[i-1][j-1]+(a[i-1] === b[j-1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i-1] === b[j-2] && a[i-2] === b[j-1]) {
        d[i][j] = Math.min(d[i][j], d[i-2][j-2] + 1);
      }
    }
  }
  return d[a.length][b.length];
}

function buildField(value) {
  const norm = normalize(value);
  const tokens = words(norm);
  const core = coreWords(norm);
  return {norm, tokens, core, joined: tokens.join(''), coreJoined: core.join('')};
}

export function buildIndex(records) {
  return records.map(company => ({
    company, current: buildField(company.name), former: buildField(company.old_name),
    number: compact(company.company_number)
  }));
}

// Short tokens require exact or prefix matches; long ones can tolerate more edits.
// Distinct, non-legal query words must all match instead of letting "limited"
// dominate a search for an unrelated company.
function tokenQuality(query, target) {
  if (query === target) return 1;
  if (query.length >= 2 && target.startsWith(query)) return 0.87;
  if (query.length >= 4 && target.includes(query)) return 0.79;
  const maxEdits = query.length >= 8 ? 2 : query.length >= 4 ? 1 : 0;
  if (!maxEdits || Math.abs(query.length - target.length) > maxEdits) return 0;
  const distance = editDistance(query, target);
  return distance <= maxEdits ? 0.77 - 0.14 * (distance - 1) : 0;
}

function scoreField(query, field, cache) {
  if (!field.norm) return 0;
  if (query.norm === field.norm || query.joined === field.joined) return 1000;
  if (query.coreJoined && query.coreJoined === field.coreJoined) return 955;
  if (field.norm.startsWith(query.norm + ' ')) return 920;
  if ((' ' + field.norm + ' ').includes(' ' + query.norm + ' ')) return 880;
  if (query.coreJoined.length >= 3 && field.coreJoined.startsWith(query.coreJoined)) return 855;
  const meaningful = query.core.length ? query.core : query.tokens;
  const candidates = query.core.length ? field.core : field.tokens;
  if (!meaningful.length || !candidates.length || meaningful.length > candidates.length) return 0;
  // Use different target tokens for each query token where possible. Match the
  // hardest token first; do not let one field word satisfy two query words.
  const options = meaningful.map(q => candidates.map((t,i) => {
    const key = q + '|' + t;
    if (!cache.has(key)) cache.set(key, tokenQuality(q,t));
    return {i, quality:cache.get(key)};
  }).filter(x => x.quality > 0).sort((a,b) => b.quality-a.quality))
    .sort((a,b) => a.length-b.length);
  const used = new Set();
  let sum = 0;
  for (const opts of options) {
    const best = opts.find(x => !used.has(x.i));
    if (!best) return 0;
    used.add(best.i); sum += best.quality;
  }
  const avg = sum / meaningful.length;
  const complete = candidates.length === meaningful.length ? 22 : 0;
  const legalMatch = query.tokens.filter(w => LEGAL_WORDS.has(w) && field.tokens.includes(w)).length;
  return 350 + avg * 340 + complete + Math.min(legalMatch, 2) * 5;
}

function scoreNumber(q, item) {
  if (q === item.number) return 1500;
  // Don't let tiny fragments or arbitrary name queries masquerade as IDs.
  if (q.length < 4 || !/\d/.test(q)) return 0;
  if (item.number.includes(q)) return 1100 + q.length;
  if (q.length >= 16 && Math.abs(q.length - item.number.length) <= 2) {
    const distance = editDistance(q, item.number);
    if (distance <= (q.length >= 20 ? 2 : 1)) return 980 - distance * 30;
  }
  return 0;
}

export function searchCompanies(index, raw = '', { state = '', status = '', sort = 'relevance' } = {}) {
  const cleaned = String(raw).trim();
  if (cleaned.length > MAX_QUERY_LENGTH) return [];
  const q = buildField(cleaned);
  // Legal suffixes often arrive misspelled too (e.g. "privte limted").
  // Only repair trailing tokens, never a possible brand in the middle.
  const repaired = [...q.tokens];
  for (let i = repaired.length - 1; i >= Math.max(0, repaired.length - 2); i--) {
    const word = repaired[i];
    if (LEGAL_WORDS.has(word)) continue;
    const legal = ['private', 'limited'].find(t => word.length >= 5 && editDistance(word, t) <= 1);
    if (legal) repaired[i] = legal;
    else break;
  }
  const nameQuery = buildField(repaired.join(' '));
  const id = compact(cleaned);
  // Punctuation-only input should not fall back to a full directory.
  if (cleaned && !q.norm) return [];
  const numberLike = /\d/.test(id);
  const cache = new Map();
  const results = [];
  for (const item of index) {
    const company = item.company;
    if (state && company.state !== state || status && company.status !== status) continue;
    if (!cleaned) { results.push({company, score:0, matched:'browse'}); continue; }
    const number = numberLike ? scoreNumber(id, item) : 0;
    const current = numberLike ? 0 : scoreField(nameQuery, item.current, cache);
    // Exact former names outrank weak current-name matches, but exact current names
    // win if the same name is registered today as well.
    const formerRaw = numberLike ? 0 : scoreField(nameQuery, item.former, cache);
    const former = formerRaw ? formerRaw - 8 : 0;
    const score = Math.max(current, former, number);
    if (score) results.push({company, score, matched: score === number ? 'number' : score === current ? 'name' : 'former'});
  }
  const alphabetical = (a,b) => collator.compare(a.company.name,b.company.name)
    || collator.compare(a.company.company_number,b.company.company_number);
  results.sort((a,b) => {
    if (sort === 'name') return alphabetical(a,b);
    if (sort === 'newest') return b.company.incorporated.localeCompare(a.company.incorporated) || alphabetical(a,b);
    if (sort === 'oldest') return a.company.incorporated.localeCompare(b.company.incorporated) || alphabetical(a,b);
    return b.score - a.score || alphabetical(a,b);
  });
  return results;
}

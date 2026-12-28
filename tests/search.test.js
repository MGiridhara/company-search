import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { buildIndex, searchCompanies, normalize, editDistance, MAX_QUERY_LENGTH } from '../src/search.js';
import { parseCsv } from '../scripts/convert-csv.mjs';

const records = JSON.parse(await readFile(new URL('../data/companies.json', import.meta.url),'utf8'));
const csv = await readFile(new URL('../data/companies.csv', import.meta.url),'utf8');
const index = buildIndex(records);
const search = (q, options) => searchCompanies(index,q,options);
const first = records[0];

test('all 600 original records retained without duplicate numbers', () => {
  assert.equal(records.length,600);
  assert.equal(new Set(records.map(x=>x.company_number)).size,600);
  assert.deepEqual(records,parseCsv(csv));
});
test('CSV handles quoted commas and escaped quotes', () => {
  const rows = parseCsv('company_number,name,paid_up_capital_inr\r\nA,"X, ""Y""",200');
  assert.equal(rows[0].name,'X, "Y"');
});
test('empty and whitespace searches browse all records', () => {
  assert.equal(search('').length,600);
  assert.equal(search('   ').length,600);
});
test('company number exact, lowercase, and punctuation-normalized', () => {
  for (const q of [first.company_number,first.company_number.toLowerCase(), 'U63241 UP-2023 PTC 100000']) {
    assert.equal(search(q)[0].company.company_number,first.company_number);
    assert.equal(search(q)[0].matched,'number');
  }
});
test('partial and misspelled company number work', () => {
  assert.ok(search('100000').some(x=>x.company.company_number===first.company_number));
  assert.equal(search('U63241UP2023PTC100001')[0].company.company_number,first.company_number);
});
test('registered name: identical names are kept as separate companies', () => {
  const expected = records.filter(r=>r.name===first.name).map(x=>x.company_number).sort();
  assert.ok(expected.length>1);
  const actual = search(first.name).filter(x=>x.score===1000).map(x=>x.company.company_number).sort();
  assert.deepEqual(actual,expected);
});
test('legal suffix abbreviations and case normalize', () => {
  assert.equal(normalize('  CHANDIKA, Textiles PVT. LTD. '),'chandika textiles private limited');
  assert.equal(search('CHANDIKA Textiles Pvt. Ltd.')[0].company.name,first.name);
});
test('misspelling and transposition rank relevant matches', () => {
  assert.equal(editDistance('bluepeak','bluepaek'),1);
  assert.equal(search('Chandkia Textles')[0].company.name.includes('Chandika Textiles'),true);
  assert.match(search('Bluepek Chemicals')[0].company.name,/Bluepeak Chemicals/);
});
test('near twins prioritize exact core over extra words', () => {
  assert.equal(search('Kaveriya Trading')[0].company.name,'Kaveriya Trading Private Limited');
});
test('word reordering, merged/split terms, and suffix typo work', () => {
  assert.match(search('Chemicals Bluepeak')[0].company.name,/Bluepeak Chemicals/);
  assert.match(search('Blue Peak Chemicals')[0].company.name,/Bluepeak Chemicals/);
  assert.match(search('Bluepeakchemicals')[0].company.name,/Bluepeak Chemicals/);
  assert.match(search('Chandika Textiles Privte Limted')[0].company.name,/Chandika Textiles/);
});
test('former name exact and misspelled are found with explanation', () => {
  const record = records.find(x=>x.old_name==='Everline Foods Pvt Ltd');
  for (const q of ['Everline Foods Pvt Ltd','Everlne Foods']) {
    const hit=search(q).find(x=>x.company.company_number===record.company_number);
    assert.ok(hit);assert.equal(hit.matched,'former');
  }
});
test('state and status work independently and together, including with query', () => {
  for (const options of [{state:'Karnataka'},{status:'Active'},{state:'Karnataka',status:'Active'}]) {
    const expected=records.filter(r=>Object.entries(options).every(([k,v])=>r[k]===v));
    const hits=search('',options);
    assert.equal(hits.length,expected.length);
    assert.ok(hits.every(x=>expected.includes(x.company)));
  }
  const hits=search('Chandika Textiles',{state:'Karnataka',status:'Active'});
  assert.ok(hits.length);
  assert.ok(hits.every(x=>x.company.state==='Karnataka' && x.company.status==='Active'));
});
test('noisy, wrong and overlong inputs do not return unrelated matches', () => {
  for (const q of ['zzzxxyy', 'not a real company private limited','!!!','x'.repeat(MAX_QUERY_LENGTH+1)]) assert.equal(search(q).length,0,q);
});
test('sorting works by newest and oldest', () => {
  for (const kind of ['newest','oldest']) {
    const hits=search('',{sort:kind});
    for(let i=1;i<hits.length;i++) assert.ok(kind==='newest'?hits[i-1].company.incorporated>=hits[i].company.incorporated:hits[i-1].company.incorporated<=hits[i].company.incorporated);
  }
});
test('every exact company ID ranks first', () => {
  for (const r of records) assert.equal(search(r.company_number)[0].company.company_number,r.company_number);
});

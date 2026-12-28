import { buildIndex, searchCompanies, MAX_QUERY_LENGTH } from './search.js';

const PAGE_SIZE = 12;
const $ = id => document.getElementById(id);
const query = $('query'), state = $('state'), status = $('status'), sort = $('sort');
const resultsEl = $('results'), template = $('result-template');
let index = [], page = 1, debounce, toastTimer, ready = false;
const money = new Intl.NumberFormat('en-IN', {style:'currency', currency:'INR', maximumFractionDigits:0});
const date = new Intl.DateTimeFormat('en-IN',{day:'2-digit',month:'short',year:'numeric',timeZone:'UTC'});
const number = new Intl.NumberFormat('en-IN');
const statusClass = value => 'status-' + value.toLowerCase().replaceAll(' ', '-');

function addOptions(select, values) {
  for (const value of [...new Set(values)].sort((a,b)=>a.localeCompare(b))) {
    const opt = document.createElement('option'); opt.value = value; opt.textContent = value; select.append(opt);
  }
}
function makeButton(text, action, className = '') {
  const button = document.createElement('button');
  button.type = 'button'; button.textContent = text;
  if (className) button.className = className;
  button.addEventListener('click', action);
  return button;
}
function setQuery(value) {
  query.value = value; page = 1; render(); query.focus();
}
function clearFilters() { state.value = ''; status.value = ''; page = 1; render(); }
function clearAll() { query.value = ''; state.value = ''; status.value = ''; sort.value = 'relevance'; page = 1; render(); query.focus(); }
function showToast(message) {
  const toast = $('toast'); toast.textContent = message; toast.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { toast.hidden = true; }, 2500);
}
function showEmpty(title, description, actions) {
  $('result-table').hidden = true; $('pagination').hidden = true;
  $('empty-state').hidden = false; $('empty-title').textContent = title; $('empty-text').textContent = description;
  $('empty-actions').replaceChildren(...actions);
}
function renderFilters() {
  const chips = [];
  for (const [select, label] of [[state, 'State'], [status, 'Status']]) {
    if (select.value) chips.push(makeButton(label + ': ' + select.value + '  ×', () => {
      select.value = ''; page = 1; render();
    }, 'filter-chip'));
  }
  $('active-filters').replaceChildren(...chips);
  $('active-filters').hidden = chips.length === 0;
  $('reset').disabled = chips.length === 0;
}
function renderRow({company, matched}) {
  const node = template.content.cloneNode(true);
  const find = selector => node.querySelector(selector);
  find('h3').textContent = company.name;
  find('.company-number').textContent = company.company_number;
  find('.company-state').textContent = company.state;
  find('.company-date').textContent = date.format(new Date(company.incorporated + 'T00:00:00Z'));
  find('.company-capital').textContent = money.format(company.paid_up_capital_inr);
  find('.status-pill').classList.add(statusClass(company.status));
  find('.status-text').textContent = company.status;
  if (company.old_name) {
    const former = find('.former-name');
    former.textContent = 'Formerly: ' + company.old_name; former.hidden = false;
  }
  if (matched === 'former' || matched === 'number') {
    const badge = find('.match-label');
    badge.textContent = matched === 'former' ? 'Matched former name' : 'Matched company number';
    badge.hidden = false;
  }
  const copy = find('.copy-button');
  copy.setAttribute('aria-label', 'Copy company number ' + company.company_number);
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(company.company_number); showToast('Company number copied'); }
    catch { showToast('Copy unavailable. Select the company number to copy it.'); }
  });
  return node;
}
function renderPagination(total) {
  const pages = Math.ceil(total / PAGE_SIZE);
  const el = $('pagination');
  el.hidden = pages <= 1;
  if (pages <= 1) return;
  const info = document.createElement('span');
  info.textContent = 'Page ' + page + ' of ' + pages;
  const buttons = document.createElement('div'); buttons.className = 'pagination-buttons';
  const go = p => {
    page = p; render(); $('result-heading').scrollIntoView({behavior:'auto',block:'start'});
  };
  const previous = makeButton('‹ Previous', () => go(page - 1)); previous.disabled = page <= 1;
  const next = makeButton('Next ›', () => go(page + 1)); next.disabled = page >= pages;
  buttons.append(previous,next);
  el.replaceChildren(info, buttons);
}
function render() {
  if (!ready) return;
  renderFilters();
  const raw = query.value.trim();
  $('clear-query').hidden = query.value.length === 0;
  $('result-heading').textContent = raw ? 'Search results' : 'Companies';
  if (raw.length > MAX_QUERY_LENGTH) {
    $('result-summary').textContent = 'Your search is too long.';
    showEmpty('Try a shorter search', 'Enter up to ' + MAX_QUERY_LENGTH + ' characters. A distinctive name or company number works best.', [makeButton('Clear search', ()=>setQuery(''))]);
    return;
  }
  const hits = searchCompanies(index, raw, {state:state.value,status:status.value,sort:sort.value});
  if (!hits.length) {
    $('result-summary').textContent = '0 companies found';
    const filtered = !!(state.value || status.value);
    const actions = [];
    if (filtered) actions.push(makeButton('Clear filters', clearFilters));
    if (raw) actions.push(makeButton('Clear search', ()=>setQuery('')));
    actions.push(makeButton('Browse all companies', clearAll));
    showEmpty('No companies found', filtered ? 'No records match this combination. Remove a filter or try a shorter company name.' : 'Check the spelling, try a shorter name, a former name, or the full company number.', actions);
    return;
  }
  const total = hits.length;
  page = Math.max(1, Math.min(page, Math.ceil(total / PAGE_SIZE)));
  const start = (page - 1) * PAGE_SIZE, end = Math.min(total, start + PAGE_SIZE);
  const noun = total === 1 ? 'company' : 'companies';
  $('result-summary').textContent = number.format(total) + ' ' + noun + (raw || state.value || status.value ? ' found' : ' in the directory') + ' · Showing ' + (start+1) + '–' + end;
  $('empty-state').hidden = true; $('result-table').hidden = false;
  const fragment = document.createDocumentFragment();
  for (const result of hits.slice(start, end)) fragment.append(renderRow(result));
  resultsEl.replaceChildren(fragment);
  renderPagination(total);
}
function changed() { clearTimeout(debounce); page = 1; debounce = setTimeout(render, 100); }
query.addEventListener('input', changed);
$('search-form').addEventListener('submit', e => {e.preventDefault(); clearTimeout(debounce); page = 1; render();});
$('clear-query').addEventListener('click', () => setQuery(''));
for (const el of [state, status, sort]) el.addEventListener('change', () => {page = 1; render();});
$('reset').addEventListener('click',clearFilters);
$('examples').addEventListener('click', e => {
  const button=e.target.closest('button[data-example]'); if(button) {state.value='';status.value='';sort.value='relevance';setQuery(button.dataset.example);}
});
query.addEventListener('keydown', e => {if (e.key === 'Escape') setQuery('');});

async function load() {
  try {
    const response = await fetch('./data/companies.json');
    if (!response.ok) throw new Error('Data request failed');
    const data = await response.json();
    if (!Array.isArray(data) || !data.length) throw new Error('Empty data');
    index = buildIndex(data);
    addOptions(state, data.map(x=>x.state));
    addOptions(status, data.map(x=>x.status));
    ready = true; render();
  } catch (error) {
    $('result-summary').textContent = 'Could not load the company directory.';
    showEmpty('Unable to load records', 'Please refresh the page. If running locally, start the included server instead of opening the HTML file directly.', [makeButton('Try again', ()=>location.reload())]);
    console.error(error);
  }
}
load();

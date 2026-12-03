import { normalizeDoi } from './check.js';

const S = {
  en: { sub: 'Checks a DOI against Crossref’s notice records.', ph: 'DOI, e.g. 10.1000/xyz123', btn: 'Check',
    auto: 'Check pages automatically', bad: 'Invalid DOI. It should look like 10.1234/abc.', net: 'Could not check (network or Crossref problem). This is NOT a result.',
    flagged: 'A notice is on record:', none: 'No retraction-type notice was found in Crossref’s records. This does not prove the paper is unaffected: the database is not complete and new notices can lag.',
    selfIs: 'This DOI is itself a notice of', open: 'Open notice', source: 'source', types: { retraction: 'Retraction', withdrawal: 'Withdrawal', removal: 'Removal', expression_of_concern: 'Expression of concern' },
    note: 'Data: Crossref (includes Retraction Watch). Only the DOI is sent.' },
  fa: { sub: 'DOI را با پایگاه اعلامیه‌های Crossref بررسی می‌کند.', ph: 'DOI، مثل 10.1000/xyz123', btn: 'بررسی',
    auto: 'بررسی خودکار صفحه‌ها', bad: 'DOI معتبر نیست. شکلش باید مثل 10.1234/abc باشد.', net: 'بررسی انجام نشد (مشکل شبکه یا Crossref). این یک نتیجه نیست.',
    flagged: 'اعلامیه ثبت شده است:', none: 'در رکوردهای Crossref اعلامیه‌ی پس‌گرفتن پیدا نشد. این ثابت نمی‌کند مقاله مشکلی ندارد؛ پایگاه کامل نیست و موارد تازه ممکن است دیر ثبت شوند.',
    selfIs: 'این DOI خودش اعلامیه‌ی', open: 'باز کردن اعلامیه', source: 'منبع', types: { retraction: 'پس‌گرفتن', withdrawal: 'کنار گذاشتن', removal: 'حذف', expression_of_concern: 'ابراز نگرانی' },
    note: 'داده: Crossref (شامل Retraction Watch). فقط DOI ارسال می‌شود.' }
};
const lang = (navigator.language || 'en').toLowerCase().startsWith('fa') ? 'fa' : 'en';
const T = S[lang];
document.documentElement.dir = lang === 'fa' ? 'rtl' : 'ltr';

function h(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (v !== false && v != null) e.setAttribute(k, v);
  }
  for (const kid of kids.flat()) if (kid != null) e.append(kid.nodeType ? kid : document.createTextNode(kid));
  return e;
}

const out = h('div', { 'aria-live': 'polite' });
const input = h('input', { type: 'text', placeholder: T.ph, 'aria-label': 'DOI', dir: 'ltr' });

function show(r) {
  out.replaceChildren();
  if (r.status === 'error') { out.append(h('div', { class: 'res' }, r.error === 'bad_doi' ? T.bad : T.net)); return; }
  if (r.status === 'none') { out.append(h('div', { class: 'res' }, T.none)); return; }
  const box = h('div', { class: 'res bad' });
  for (const n of r.self) box.append(h('b', {}, T.selfIs + ' ' + (T.types[n.type] || n.type)));
  if (r.notices.length) {
    box.append(h('b', {}, T.flagged));
    const ul = h('ul');
    for (const n of r.notices) {
      const d = /^10\.\d{4,9}\/\S+$/.test(n.noticeDoi || '') ? n.noticeDoi : null;
      ul.append(h('li', {}, (T.types[n.type] || n.type) + (n.date ? ' · ' + n.date : '') + ' · ' + T.source + ': ' + (n.source === 'retraction-watch' ? 'Retraction Watch' : n.source) + ' ',
        d ? h('a', { href: 'https://doi.org/' + d, target: '_blank', rel: 'noopener noreferrer' }, T.open) : null));
    }
    box.append(ul);
  }
  out.append(box);
}

async function run() {
  const doi = normalizeDoi(input.value);
  if (!doi) return show({ status: 'error', error: 'bad_doi' });
  out.replaceChildren(h('div', { class: 'res' }, '…'));
  show(await chrome.runtime.sendMessage({ type: 'lookup', doi }));
}

const toggle = h('input', { type: 'checkbox', id: 'auto' });
toggle.addEventListener('change', () => chrome.storage.local.set({ auto: toggle.checked }));
document.getElementById('app').append(
  h('h1', {}, 'Retraction Check'), h('div', { class: 'sub' }, T.sub), input,
  h('button', { type: 'button', onclick: run }, T.btn), out,
  h('label', { class: 't' }, toggle, T.auto), h('p', { class: 'sub' }, T.note));
input.addEventListener('keydown', (e) => { if (e.key === 'Enter') run(); });

(async () => {
  const { auto } = await chrome.storage.local.get('auto');
  toggle.checked = auto !== false;
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab && tab.id != null) {
      const r = await chrome.runtime.sendMessage({ type: 'tab-doi', tabId: tab.id });
      if (r && r.doi) { input.value = r.doi; run(); }
    }
  } catch (e) { /* optional */ }
})();

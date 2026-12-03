// Reads only the DOI declared in the page's metadata (citation_doi, dc.identifier, ...). Nothing else is read or sent.
(() => {
  if (window.__rcLoaded) return;
  window.__rcLoaded = true;

  const DOI_RE = /^10\.\d{4,9}\/\S+$/;
  function cleanDoi(v) {
    if (!v) return null;
    let s = String(v).trim().replace(/^(https?:\/\/)?(dx\.)?doi\.org\//i, '').replace(/^doi:\s*/i, '').trim();
    return DOI_RE.test(s) ? s : null;
  }

  function findDoi() {
    const names = ['citation_doi', 'dc.identifier', 'dc.identifier.doi', 'prism.doi', 'bepress_citation_doi', 'doi', 'dcterms.identifier'];
    for (const m of document.querySelectorAll('meta[name], meta[property]')) {
      const n = (m.getAttribute('name') || m.getAttribute('property') || '').toLowerCase();
      if (names.includes(n)) {
        const d = cleanDoi(m.getAttribute('content'));
        if (d) return d;
      }
    }
    return null;
  }

  const STR = {
    fa: {
      title: 'هشدار: برای این مقاله یادداشت پس‌گرفتن ثبت شده است',
      eoc: 'برای این مقاله «ابراز نگرانی» ثبت شده است',
      types: { retraction: 'پس‌گرفته‌شده (Retraction)', withdrawal: 'کنار گذاشته‌شده (Withdrawal)', removal: 'حذف‌شده (Removal)', expression_of_concern: 'ابراز نگرانی' },
      from: 'منبع', note: 'پیش از ارجاع، خود اعلامیه را بخوان.', open: 'باز کردن اعلامیه', close: 'بستن',
      selfTitle: 'این صفحه خودش اعلامیه‌ی ' 
    },
    en: {
      title: 'Warning: a retraction-type notice is on record for this paper',
      eoc: 'An expression of concern is on record for this paper',
      types: { retraction: 'Retraction', withdrawal: 'Withdrawal', removal: 'Removal', expression_of_concern: 'Expression of concern' },
      from: 'Source', note: 'Read the notice itself before citing this paper.', open: 'Open notice', close: 'Close',
      selfTitle: 'This record is itself a notice of '
    }
  };

  const CSS = `
    :host { all: initial; }
    .bar { position: fixed; top: 0; left: 0; right: 0; z-index: 2147483647; box-sizing: border-box;
      display: flex; align-items: flex-start; gap: 12px; padding: 12px 16px; background: #FDECEA; color: #5F1410;
      border-bottom: 2px solid #B3261E; font: 14px/1.6 system-ui, -apple-system, 'Segoe UI', Roboto, Tahoma, sans-serif; }
    @media (prefers-color-scheme: dark) { .bar { background: #3A1512; color: #FFD9D5; border-color: #E5534B; } }
    .txt { flex: 1; } b { display: block; font-size: 15px; }
    ul { margin: 4px 0; padding-inline-start: 18px; }
    a { color: inherit; font-weight: 600; }
    button { cursor: pointer; border: 1px solid currentColor; background: transparent; color: inherit; border-radius: 8px; height: 30px; padding: 0 10px; font: inherit; }
  `;

  function el(tag, text, cls) { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; }

  function banner(r) {
    const old = document.getElementById('rc-root');
    if (old) old.remove();
    const lang = (navigator.language || 'en').toLowerCase().startsWith('fa') ? 'fa' : 'en';
    const S = STR[lang];
    const host = document.createElement('div');
    host.id = 'rc-root';
    const shadow = host.attachShadow({ mode: 'closed' });
    const style = document.createElement('style');
    style.textContent = CSS;
    const bar = el('div', null, 'bar');
    bar.setAttribute('role', 'alert');
    bar.setAttribute('dir', lang === 'fa' ? 'rtl' : 'ltr');
    const txt = el('div', null, 'txt');
    const onlyEoc = r.notices.length && r.notices.every((n) => n.type === 'expression_of_concern');
    txt.append(el('b', r.self.length ? S.selfTitle + (S.types[r.self[0].type] || r.self[0].type) : onlyEoc ? S.eoc : S.title));
    const ul = el('ul');
    for (const n of r.notices) {
      const li = el('li');
      li.append((S.types[n.type] || n.type) + (n.date ? ' · ' + n.date : '') + ' · ' + S.from + ': ' + (n.source === 'retraction-watch' ? 'Retraction Watch' : n.source) + ' ');
      const d = n.noticeDoi && /^10\.\d{4,9}\/\S+$/.test(n.noticeDoi) ? n.noticeDoi : null;
      if (d) {
        const a = el('a', S.open);
        a.href = 'https://doi.org/' + d;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        li.append(a);
      }
      ul.append(li);
    }
    if (r.notices.length) txt.append(ul);
    txt.append(el('div', S.note));
    const close = el('button', S.close);
    close.type = 'button';
    close.addEventListener('click', () => host.remove());
    bar.append(txt, close);
    shadow.append(style, bar);
    (document.body || document.documentElement).appendChild(host);
  }

  const doi = findDoi();
  if (!doi) return;
  try {
    chrome.runtime.sendMessage({ type: 'page-doi', doi }, (r) => {
      if (chrome.runtime.lastError || !r) return;
      if (r.status === 'flagged') banner(r);
    });
  } catch (e) { /* extension reloaded */ }
})();

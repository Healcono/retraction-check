// DOI normalisation and the Crossref lookup. Pure functions, easy to test.
export const API = 'https://api.crossref.org';
// Notice types we warn about. Corrections are deliberately not flagged.
export const FLAG_TYPES = ['retraction', 'withdrawal', 'removal', 'expression_of_concern'];

export function normalizeDoi(input) {
  if (!input) return null;
  let s = String(input).trim();
  s = s.replace(/^(https?:\/\/)?(dx\.)?doi\.org\//i, '').replace(/^doi:\s*/i, '').trim();
  try { s = decodeURIComponent(s); } catch (e) { /* keep as is */ }
  s = s.replace(/[.,;)\]]+$/, '');
  return /^10\.\d{4,9}\/\S+$/.test(s) ? s.toLowerCase() : null;
}

function filterSafe(doi) {
  return doi.replace(/[,:\s#?&%]/g, (c) => encodeURIComponent(c));
}

function entriesFrom(list, doi) {
  const out = [];
  for (const u of Array.isArray(list) ? list : []) {
    if (!u || !u.type) continue;
    out.push({ ...u, _doi: String(u.DOI || '').toLowerCase() });
  }
  return doi ? out.filter((u) => u._doi === doi) : out;
}

function describe(u, noticeDoi) {
  const d = u.updated && (u.updated['date-time'] || (u.updated['date-parts'] && u.updated['date-parts'][0].join('-')));
  return {
    type: u.type,
    label: u.label || u.type,
    source: u.source || 'publisher',
    date: d ? String(d).slice(0, 10) : '',
    noticeDoi: noticeDoi || ''
  };
}

// Returns { status: 'flagged' | 'none' | 'error', notices: [...], self: [...] }.
// 'none' means: no notice found in Crossref's records. It never means "the paper is fine".
export async function checkDoi(rawDoi, fetchFn = fetch) {
  const doi = normalizeDoi(rawDoi);
  if (!doi) return { status: 'error', error: 'bad_doi', doi: null, notices: [], self: [] };
  const notices = [];
  const self = [];
  try {
    // 1) Notices in Crossref that point at this DOI.
    const r1 = await fetchFn(`${API}/works?filter=updates:${filterSafe(doi)}&rows=20`);
    if (!r1.ok) throw new Error('http ' + r1.status);
    const j1 = await r1.json();
    for (const item of (j1.message && j1.message.items) || []) {
      for (const u of entriesFrom(item['update-to'], doi)) notices.push(describe(u, item.DOI));
    }
    // 2) The record itself: it may list updates ("updated-by") or itself be a notice ("update-to").
    const r2 = await fetchFn(`${API}/works/${encodeURI(doi).replace(/[#?]/g, encodeURIComponent)}`);
    if (r2.ok) {
      const j2 = await r2.json();
      const m = j2.message || {};
      for (const u of entriesFrom(m['updated-by'])) notices.push(describe(u, u.DOI));
      for (const u of entriesFrom(m['update-to'])) self.push({ ...describe(u, m.DOI), target: u.DOI });
    } else if (r2.status !== 404) {
      throw new Error('http ' + r2.status);
    }
  } catch (e) {
    return { status: 'error', error: 'network', doi, notices: [], self: [] };
  }
  const seen = new Set();
  const flagged = notices.filter((n) => FLAG_TYPES.includes(n.type)).filter((n) => {
    const k = n.type + '|' + n.noticeDoi.toLowerCase();
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  const selfFlag = self.filter((n) => FLAG_TYPES.includes(n.type));
  return {
    status: flagged.length || selfFlag.length ? 'flagged' : 'none',
    doi, notices: flagged, self: selfFlag
  };
}

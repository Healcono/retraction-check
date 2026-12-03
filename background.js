import { checkDoi, normalizeDoi } from './check.js';

const TTL = 12 * 3600 * 1000;

async function cached(doi) {
  const key = 'c:' + doi;
  const got = (await chrome.storage.local.get(key))[key];
  if (got && Date.now() - got.t < TTL) return got.r;
  const r = await checkDoi(doi);
  if (r.status !== 'error') {
    await chrome.storage.local.set({ [key]: { t: Date.now(), r } });
    // keep the cache small
    const all = await chrome.storage.local.get(null);
    const keys = Object.keys(all).filter((k) => k.startsWith('c:')).sort((a, b) => all[a].t - all[b].t);
    if (keys.length > 300) await chrome.storage.local.remove(keys.slice(0, keys.length - 300));
  }
  return r;
}

async function enabled() {
  const { auto } = await chrome.storage.local.get('auto');
  return auto !== false;
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  (async () => {
    if (msg.type === 'page-doi') {
      const doi = normalizeDoi(msg.doi);
      if (!doi || !(await enabled())) { sendResponse({ status: 'skip' }); return; }
      const r = await cached(doi);
      if (sender.tab && sender.tab.id != null) {
        try {
          await chrome.action.setBadgeText({ tabId: sender.tab.id, text: r.status === 'flagged' ? '!' : '' });
          await chrome.action.setBadgeBackgroundColor({ tabId: sender.tab.id, color: '#B3261E' });
          await chrome.storage.session?.set({ ['tab:' + sender.tab.id]: doi });
        } catch (e) { /* badge is optional */ }
      }
      sendResponse(r);
    } else if (msg.type === 'lookup') {
      const doi = normalizeDoi(msg.doi);
      sendResponse(doi ? await cached(doi) : { status: 'error', error: 'bad_doi', notices: [], self: [] });
    } else if (msg.type === 'tab-doi') {
      const k = 'tab:' + msg.tabId;
      const v = chrome.storage.session ? (await chrome.storage.session.get(k))[k] : null;
      sendResponse({ doi: v || null });
    } else sendResponse({ ok: true });
  })();
  return true;
});

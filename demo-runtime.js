/*
 * demo-runtime.js
 * ---------------------------------------------------------------
 * In production this app ran inside a hosted runtime that exposed
 * `window.claude.use(capability)` (shared database, signed-in user,
 * LLM sampling, MCP tool calls to the ERP / BI layer, downloads...).
 *
 * This shim re-implements that surface in the browser so the app
 * runs standalone (GitHub Pages / any static host) on demo data:
 *   - db      : Firestore-like API backed by memory + localStorage
 *   - user    : a single demo user with full permissions
 *   - sample  : canned LLM response (no API key needed)
 *   - mcp     : returns fixtures from window.DEMO_MCP (if provided)
 *   - downloads: triggers a normal browser download
 * Seed data: window.DEMO_SEED = { docs: {"col/id": {...}}, collections: {col: [{id, ...}]} }
 */
(function () {
  const LS = 'demo-runtime:' + location.pathname;
  let store = {};
  try { store = JSON.parse(localStorage.getItem(LS) || '{}'); } catch (e) { store = {}; }
  const seed = window.DEMO_SEED || {};
  function seedOnce() {
    if (store.__seeded) return;
    for (const [p, v] of Object.entries(seed.docs || {})) store[p] = v;
    for (const [c, arr] of Object.entries(seed.collections || {})) arr.forEach((d, i) => { store[c + '/' + (d.id || ('seed' + i))] = d; });
    store.__seeded = true; persist();
  }
  function persist() { try { localStorage.setItem(LS, JSON.stringify(store)); } catch (e) {} }
  const listeners = new Set();
  function emit() { listeners.forEach(fn => { try { fn(); } catch (e) { console.warn(e); } }); }
  const uid = () => Math.random().toString(36).slice(2, 12);
  const clone = v => v == null ? v : JSON.parse(JSON.stringify(v));

  function docSnap(path) {
    const v = store[path];
    return { id: path.split('/').pop(), exists: v !== undefined, data: () => clone(v), ref: docRef(path) };
  }
  function docRef(path) {
    return {
      id: path.split('/').pop(), path,
      toString: () => path,
      get: async () => docSnap(path),
      set: async (v, opt) => { store[path] = opt && opt.merge ? Object.assign({}, store[path] || {}, clone(v)) : clone(v); persist(); emit(); },
      update: async v => { store[path] = Object.assign({}, store[path] || {}, clone(v)); persist(); emit(); },
      delete: async () => { delete store[path]; persist(); emit(); },
      onSnapshot: (fn) => { const h = () => fn(docSnap(path)); listeners.add(h); setTimeout(h, 0); return () => listeners.delete(h); },
      collection: (c) => colRef(path + '/' + c)
    };
  }
  function colRef(name, q) {
    q = q || {};
    const query = () => {
      let docs = Object.keys(store).filter(k => k.startsWith(name + '/') && k.slice(name.length + 1).indexOf('/') < 0).map(docSnap);
      if (q.where) docs = docs.filter(d => { const v = (d.data() || {})[q.where[0]]; const t = q.where[2]; return q.where[1] === '==' ? v === t : q.where[1] === '>=' ? v >= t : q.where[1] === '<=' ? v <= t : true; });
      if (q.order) { const [f, dir] = q.order; docs.sort((a, b) => { const x = (a.data() || {})[f], y = (b.data() || {})[f]; return (x > y ? 1 : x < y ? -1 : 0) * (dir === 'desc' ? -1 : 1); }); }
      if (q.limit) docs = docs.slice(0, q.limit);
      return { docs, size: docs.length, empty: !docs.length, forEach: f => docs.forEach(f) };
    };
    return {
      id: name,
      doc: (id) => docRef(name + '/' + (id || uid())),
      add: async (v) => { const id = uid(); store[name + '/' + id] = clone(v); persist(); emit(); return docRef(name + '/' + id); },
      get: async () => query(),
      where: (f, op, v) => colRef(name, Object.assign({}, q, { where: [f, op, v] })),
      orderBy: (f, dir) => colRef(name, Object.assign({}, q, { order: [f, dir || 'asc'] })),
      limit: (n) => colRef(name, Object.assign({}, q, { limit: n })),
      onSnapshot: (fn) => { const h = () => fn(query()); listeners.add(h); setTimeout(h, 0); return () => listeners.delete(h); }
    };
  }
  const db = {
    doc: (p) => docRef(p),
    collection: (c) => colRef(c),
    reset: () => { store = {}; persist(); seedOnce(); emit(); }
  };
  const demoUser = { id: 'demo-user', name: 'Demo User', email: 'demo@example.com' };
  const user = {
    id: async () => demoUser.id, me: async () => demoUser, name: async () => demoUser.name,
    can: async () => true, isOwner: async () => true,
    profiles: async (ids) => Object.fromEntries((ids || [demoUser.id]).map(i => [i, { name: i === demoUser.id ? demoUser.name : 'Team member' }])),
    search: async () => [demoUser]
  };
  const sample = {
    create: async () => ({ content: [{ type: 'text', text: window.DEMO_LLM_REPLY || 'Demo mode: in production this answer came from the LLM over live ERP data. Clone the repo and wire your own model key to enable it.' }] }),
    text: async () => window.DEMO_LLM_REPLY || 'Demo mode: LLM answers are disabled in the public demo.'
  };
  sample.complete = sample.text;
  const mcp = {
    call: async (server, tool, args) => { const f = (window.DEMO_MCP || {})[tool]; if (typeof f === 'function') return f(args); if (f) return clone(f); throw Object.assign(new Error('Demo mode: MCP tool ' + tool + ' not available'), { code: 'demo' }); },
    list: async () => Object.keys(window.DEMO_MCP || {})
  };
  const downloads = {
    save: async (name, data, type) => { if (name && typeof name === 'object') { data = name.data; type = name.type || name.mimeType; name = name.filename || name.name || 'download'; } const b = data instanceof Blob ? data : new Blob([data], { type: type || 'application/octet-stream' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; a.click(); },
  };
  downloads.download = downloads.save;
  const caps = { db, user, sample, mcp, downloads, artifact: { reload: async () => location.reload(), publish: async (html) => { console.info('[demo] publish skipped (' + html.length + ' bytes)'); } } };
  seedOnce();
  window.claude = window.claude || {};
  window.claude.demo = true;
  window.claude.use = async (name) => { if (caps[name]) return caps[name]; throw Object.assign(new Error('not available in demo: ' + name), { code: 'not_granted' }); };
})();

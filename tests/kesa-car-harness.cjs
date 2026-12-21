const fs = require('fs'), vm = require('vm'), path = require('path');
const ROOT = process.argv[2];
const plan = JSON.parse(fs.readFileSync(path.join(ROOT, 'kesa-plan.json'), 'utf8'));
function make(search, store) {
  const handlers = {};
  const root = { innerHTML: '', className: '', addEventListener: (t, f) => { (handlers[t] ||= []).push(f); }, querySelector: () => null };
  const loc = { search, pathname: '/kesa.html', hash: '' };
  const ctx = {
    console, Date, Math, JSON, Promise, URLSearchParams, Set, Map, Object, Array, Number, String,
    localStorage: { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)) },
    location: loc, history: { replaceState: (a, b, url) => { const u = new URL(url, 'http://x'); loc.search = u.search; } },
    navigator: {}, setInterval: () => 0, setTimeout: () => 0, clearTimeout: () => 0,
    fetch: () => Promise.resolve({ ok: true, json: () => Promise.resolve(JSON.parse(JSON.stringify(plan))) }),
    document: { getElementById: id => id === 'kesa' ? root : null, addEventListener: () => {}, hidden: false },
    addEventListener: () => {}, scrollTo: () => {},
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'journey.js'), 'utf8'), ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'kesa.js'), 'utf8'), ctx);
  const click = (attr, val) => {
    const re = new RegExp(`data-${attr}="${val ?? '[^"]*'}"`);
    if (!re.test(root.innerHTML)) throw new Error('no button ' + attr + '=' + val + '\n' + root.innerHTML.slice(0, 600));
    const ds = {}; const camel = attr.replace(/-(\w)/g, (_, c) => c.toUpperCase());
    ds[camel] = val ?? root.innerHTML.match(re)[0].split('"')[1];
    const btn = { dataset: ds, classList: { contains: () => false } };
    handlers.click.forEach(f => f({ target: { closest: () => btn } }));
  };
  return { root, click, ctx, loc };
}
const tick = () => new Promise(r => setTimeout(r, 20));
module.exports = { make, plan, tick };

// パーティーモード：連続正解（コンボ）で演出と音が少しずつ大きくなる。「しずか」では何も出さない。
// 保存するのは st.settings.mode（'party' | 'quiet'）だけ。問題・進度のロジックには触れない。
(() => {
  let api = null, combo = 0, best = 0;
  const reduced = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const isParty = () => !!api && api.st().settings.mode !== 'quiet';
  const level = (c) => (c >= 20 ? 4 : c >= 10 ? 3 : c >= 5 ? 2 : c >= 2 ? 1 : 0);
  const SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.7, 1318.5, 1568];
  const MILESTONES = [5, 10, 20, 30, 50];

  // ---- 音（既存の AudioContext に合成音を足す。音声ファイルなし） ----
  const tone = (c, f, t, d, type, vol) => api.note(c, f, t, d, type, vol);
  const sfxOn = () => isParty() && api.st().settings.sound;
  function sfxCombo() {
    const c = api.ctx(); if (!c) return;
    const t = c.currentTime + 0.12, i = Math.min(combo - 1, SCALE.length - 1), lv = level(combo);
    tone(c, SCALE[i], t, 0.18, 'triangle', 0.1);
    if (lv >= 2) tone(c, SCALE[i] * 2, t + 0.07, 0.16, 'sine', 0.06);
    if (lv >= 3) { tone(c, SCALE[Math.min(i + 2, SCALE.length - 1)], t + 0.14, 0.2, 'triangle', 0.07); }
  }
  function sfxFanfare(big) {
    const c = api.ctx(); if (!c) return;
    const t = c.currentTime + 0.1, seq = big ? [523, 659, 784, 1047, 1319, 1568] : [523, 659, 784, 1047];
    seq.forEach((f, k) => { tone(c, f, t + k * 0.09, 0.28, 'triangle', 0.1); tone(c, f / 2, t + k * 0.09, 0.28, 'sine', 0.05); });
  }
  function sfxPop() {
    const c = api.ctx(); if (!c) return;
    const t = c.currentTime, o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(900, t); o.frequency.exponentialRampToValueAtTime(220, t + 0.12);
    g.gain.setValueAtTime(0.14, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + 0.16);
    [1046, 1318, 1568].forEach((f, k) => tone(c, f, t + 0.1 + k * 0.06, 0.18, 'triangle', 0.07));
  }

  // ---- 紙吹雪・星・コイン・花火（canvas。タップは通す） ----
  let cv = null, g2 = null, parts = [], raf = 0;
  const COLORS = ['#ff6b6b', '#ffd23f', '#4ecdc4', '#6c8cff', '#ff9ff3', '#7bd88f'];
  const ensureCanvas = () => {
    if (cv) return;
    cv = document.createElement('canvas'); cv.className = 'pty-fx'; cv.setAttribute('aria-hidden', 'true');
    document.body.appendChild(cv); g2 = cv.getContext('2d');
    const fit = () => { const r = window.devicePixelRatio || 1; cv.width = innerWidth * r; cv.height = innerHeight * r; g2.setTransform(r, 0, 0, r, 0, 0); };
    fit(); addEventListener('resize', fit);
  };
  const rnd = (a, b) => a + Math.random() * (b - a);
  const add = (p) => { parts.push({ life: 0, max: 1.6, g: 520, drag: 0.6, rot: 0, vr: 0, ...p }); };
  function confetti(n, ox, oy) {
    for (let k = 0; k < n; k++) add({ kind: 'rect', x: ox ?? rnd(0, innerWidth), y: oy ?? -10, vx: rnd(-90, 90), vy: rnd(60, 260), c: COLORS[k % COLORS.length], s: rnd(6, 11), rot: rnd(0, 6), vr: rnd(-8, 8), max: rnd(1.6, 2.6) });
  }
  function glyphs(list, n, ox, oy, spread) {
    for (let k = 0; k < n; k++) add({ kind: 'text', t: list[k % list.length], x: ox ?? rnd(0, innerWidth), y: oy ?? rnd(innerHeight * 0.55, innerHeight * 0.9), vx: rnd(-spread, spread), vy: rnd(-420, -200), s: rnd(18, 30), g: 600, max: rnd(1.0, 1.7) });
  }
  function firework(x, y) {
    const col = COLORS[Math.floor(Math.random() * COLORS.length)], n = 34;
    for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2, sp = rnd(120, 260); add({ kind: 'dot', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, c: col, s: 3.2, g: 220, drag: 1.6, max: rnd(0.8, 1.3) }); }
  }
  function loop(ts) {
    raf = 0; if (!g2) return;
    const dt = Math.min(0.05, ((ts - (loop.t || ts)) / 1000) || 0.016); loop.t = ts;
    g2.clearRect(0, 0, innerWidth, innerHeight);
    parts = parts.filter((p) => (p.life += dt) < p.max && p.y < innerHeight + 40);
    parts.forEach((p) => {
      p.vy += p.g * dt; p.vx *= 1 - p.drag * dt * 0.5; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      g2.globalAlpha = Math.max(0, Math.min(1, (p.max - p.life) / 0.5));
      if (p.kind === 'rect') { g2.save(); g2.translate(p.x, p.y); g2.rotate(p.rot); g2.fillStyle = p.c; g2.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * 0.6); g2.restore(); }
      else if (p.kind === 'dot') { g2.fillStyle = p.c; g2.beginPath(); g2.arc(p.x, p.y, p.s, 0, 6.3); g2.fill(); }
      else { g2.font = `${p.s}px sans-serif`; g2.textAlign = 'center'; g2.fillText(p.t, p.x, p.y); }
    });
    g2.globalAlpha = 1;
    if (parts.length) raf = requestAnimationFrame(loop); else { loop.t = 0; g2.clearRect(0, 0, innerWidth, innerHeight); }
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };

  function show(lv, big) {
    if (reduced()) return;
    ensureCanvas();
    const w = innerWidth, h = innerHeight;
    if (lv >= 1) glyphs(['⭐', '✨', '🌟'], 6 + lv * 2, w / 2, h * 0.62, 160);
    if (lv >= 2) confetti(30 + lv * 10);
    if (lv >= 3) { glyphs(['🪙'], 8, undefined, undefined, 120); for (let k = 0; k < 2; k++) setTimeout(() => { firework(rnd(w * 0.2, w * 0.8), rnd(h * 0.15, h * 0.45)); kick(); }, k * 220); }
    if (big) { confetti(120); for (let k = 0; k < 5; k++) setTimeout(() => { firework(rnd(w * 0.15, w * 0.85), rnd(h * 0.12, h * 0.5)); kick(); }, k * 260); }
    kick();
  }

  // ---- コンボ表示・光・ゆれ ----
  let badge = null, badgeTimer = 0;
  function showBadge(text, lv) {
    if (!badge) { badge = document.createElement('div'); badge.className = 'pty-combo'; badge.setAttribute('aria-hidden', 'true'); document.body.appendChild(badge); }
    badge.textContent = text; badge.dataset.lv = lv; badge.classList.remove('on'); void badge.offsetWidth; badge.classList.add('on');
    clearTimeout(badgeTimer); badgeTimer = setTimeout(() => badge && badge.classList.remove('on'), 1500);
  }
  const flash = (cls, ms) => { if (reduced()) return; document.body.classList.add(cls); setTimeout(() => document.body.classList.remove(cls), ms); };

  // ---- 外から呼ぶもの ----
  const Party = {
    init(a) { api = a; this.apply(); this.chip(); },
    reset() { combo = 0; },
    isParty,
    // 正解・不正解のたびに呼ぶ。やり直し（retry）では数えない。
    answer(ok, retry) {
      if (!api || retry || !isParty()) { return; }
      if (!ok) {
        if (combo >= 5) showBadge(`おしい！ ${combo}コンボ`, 0);
        combo = 0; return;
      }
      combo++; best = Math.max(best, combo);
      const lv = level(combo), ms = MILESTONES.includes(combo) || (combo > 50 && combo % 50 === 0);
      if (combo >= 2) showBadge(`${combo} コンボ！`, lv);
      if (sfxOn()) { sfxCombo(); if (ms) sfxFanfare(combo >= 20); }
      show(lv, ms && combo >= 10);
      if (lv >= 2) flash('pty-glow', 700);
      if (ms && lv >= 3) flash('pty-shake', 450);
    },
    // せっとが終わったとき。全問正解ならお祝い。
    finale(perfect) {
      if (!api || !isParty()) return;
      if (perfect) { if (sfxOn()) sfxFanfare(true); show(3, true); showBadge('パーフェクト！', 4); }
    },
    // モード切り替え
    toggle() {
      const s = api.st().settings;
      s.mode = isParty() ? 'quiet' : 'party';
      api.save(); this.apply(); this.chip();
      api.onMode(s.mode);
      if (s.mode === 'party') { if (sfxOn()) sfxPop(); show(2, false); }
      const msg = s.mode === 'party' ? '🎉 パーティーモード' : '🌙 しずかモード';
      this.toast(msg);
    },
    apply() { document.body.classList.toggle('pty-quiet', !!api && !isParty()); },
    tag() { return `<button class="pty-tag" data-pty-toggle aria-label="パーティーとしずかを切りかえる">${isParty() ? '🎉 パーティー' : '🌙 しずか'}</button>`; },
    chip() {
      let c = document.querySelector('.pty-chip');
      if (!c) { c = document.createElement('button'); c.className = 'pty-chip'; c.dataset.ptyToggle = ''; c.type = 'button'; document.body.appendChild(c); }
      c.textContent = isParty() ? '🎉' : '🌙';
      c.setAttribute('aria-label', isParty() ? 'パーティーモード。しずかにする' : 'しずかモード。パーティーにする');
      document.querySelectorAll('.pty-tag').forEach((t) => { t.textContent = isParty() ? '🎉 パーティー' : '🌙 しずか'; });
      document.querySelectorAll('[data-party-mode]').forEach((i) => { i.checked = isParty(); });
    },
    toast(text) {
      let t = document.querySelector('.pty-toast');
      if (!t) { t = document.createElement('div'); t.className = 'pty-toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
      t.textContent = text; t.classList.remove('on'); void t.offsetWidth; t.classList.add('on');
      clearTimeout(Party._tt); Party._tt = setTimeout(() => t.classList.remove('on'), 1600);
    }
  };

  // 埴輪（表紙の絵）・ラベル・すみの丸いボタンをタップで切り替え
  document.addEventListener('click', (e) => {
    if (!api) return;
    const el = e.target.closest('[data-pty-toggle], .hero > .hero-art');
    if (!el) return;
    e.stopPropagation(); e.preventDefault();
    Party.toggle();
  }, true);
  document.addEventListener('change', (e) => {
    if (api && e.target.matches && e.target.matches('[data-party-mode]')) { e.stopPropagation(); Party.toggle(); }
  }, true);

  window.PD_PARTY = Party;
})();

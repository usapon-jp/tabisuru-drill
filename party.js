// パーティーモード：連続正解（コンボ）で演出と音が少しずつ大きくなる。「しずか」では何も出さない。
// 保存するのは st.settings.mode（'party' | 'quiet'）だけ。問題・進度のロジックには触れない。
(() => {
  let api = null, combo = 0, best = 0;
  const reduced = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const isParty = () => !!api && api.st().settings.mode !== 'quiet';
  const fxMul = () => ({ lo: 0.35, hi: 1.5 }[api.st().settings.fx] || 1);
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
    document.body.appendChild(cv); g2 = cv.getContext('2d'); cv.style.display = 'none'; fit();
    addEventListener('resize', () => fit());
  };
  // 画面の大きさ（iPhoneではバーの出入りで変わる）に、毎回あわせる。描いたものが画面の下に残らないよう、消すときは絵の全体を消す。
  const fit = () => {
    if (!cv) return;
    const r = window.devicePixelRatio || 1, w = Math.round(innerWidth * r), h = Math.round(innerHeight * r);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    g2.setTransform(r, 0, 0, r, 0, 0);
  };
  const wipe = () => { g2.save(); g2.setTransform(1, 0, 0, 1, 0, 0); g2.clearRect(0, 0, cv.width, cv.height); g2.restore(); };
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
    fit(); wipe();
    parts = parts.filter((p) => (p.life += dt) < p.max && p.y < innerHeight - 4);
    parts.forEach((p) => {
      p.vy += p.g * dt; p.vx *= 1 - p.drag * dt * 0.5; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      g2.globalAlpha = Math.max(0, Math.min(1, (p.max - p.life) / 0.5));
      if (p.kind === 'rect') { g2.save(); g2.translate(p.x, p.y); g2.rotate(p.rot); g2.fillStyle = p.c; g2.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * 0.6); g2.restore(); }
      else if (p.kind === 'dot') { g2.fillStyle = p.c; g2.beginPath(); g2.arc(p.x, p.y, p.s, 0, 6.3); g2.fill(); }
      else { g2.font = `${p.s}px sans-serif`; g2.textAlign = 'center'; g2.fillText(p.t, p.x, p.y); }
    });
    g2.globalAlpha = 1;
    if (parts.length) raf = requestAnimationFrame(loop); else { loop.t = 0; wipe(); cv.style.display = 'none'; }
  }
  const kick = () => { if (cv) cv.style.display = 'block'; if (!raf) raf = requestAnimationFrame(loop); };

  function show(lv, big) {
    if (reduced()) return;
    ensureCanvas();
    const m = fxMul();
    const w = innerWidth, h = innerHeight;
    if (lv >= 1) glyphs(['⭐', '✨', '🌟'], Math.round((6 + lv * 2) * m), w / 2, h * 0.62, 160);
    if (lv >= 2) confetti(Math.round((30 + lv * 10) * m));
    if (lv >= 3) { glyphs(['🪙'], Math.round(8 * m), undefined, undefined, 120); for (let k = 0; k < 2; k++) setTimeout(() => { firework(rnd(w * 0.2, w * 0.8), rnd(h * 0.15, h * 0.45)); kick(); }, k * 220); }
    if (big) { confetti(Math.round(120 * m)); for (let k = 0; k < 5; k++) setTimeout(() => { firework(rnd(w * 0.15, w * 0.85), rnd(h * 0.12, h * 0.5)); kick(); }, k * 260); }
    kick();
  }

  // ---- コンボ表示・光・ゆれ ----
  let badge = null, badgeTimer = 0;
  function showBadge(text, lv) {
    if (!badge) { badge = document.createElement('div'); badge.className = 'pty-combo'; badge.setAttribute('aria-hidden', 'true'); document.body.appendChild(badge); }
    badge.textContent = text; badge.dataset.lv = lv; badge.classList.remove('on'); void badge.offsetWidth; badge.classList.add('on');
    clearTimeout(badgeTimer); badgeTimer = setTimeout(() => badge && badge.classList.remove('on'), 1500);
  }
  const flash = (cls, ms) => { if (reduced() || (api.st().settings.fx === 'lo' && cls === 'pty-shake')) return; document.body.classList.add(cls); setTimeout(() => document.body.classList.remove(cls), ms); };

  // ---- 外から呼ぶもの ----
  const Party = {
    init(a) { api = a; this.apply(); this.chip(); },
    reset() { combo = 0; },
    isParty,
    combo: () => combo,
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
      if (!api) return;
      this.streakMilestone();
      if (!isParty()) return;
      if (perfect) { if (sfxOn()) sfxFanfare(true); show(3, true); showBadge('パーフェクト！', 4); }
    },
    // れんぞく記録の節目（3・7・14・30・50・100日）。コインのごほうびは、おまもりと同じコインで学習の成果。
    streakMilestone() {
      const p = api.party(), n = api.streak();
      const COIN = { 3: 1, 7: 2, 14: 2, 30: 3, 50: 3, 100: 5 };
      if (!COIN[n] || p.streakSeen >= n) return;
      p.streakSeen = n; api.addCoins(COIN[n]); api.save();
      if (isParty()) { if (sfxOn()) sfxFanfare(true); show(3, true); showBadge(`🔥 ${n}日 れんぞく！`, 4); }
      this.toast(`🔥 ${n}日れんぞく！ コイン +${COIN[n]}枚`);
    },
    // ---- ボーナスタイム ----
    bonusLeft() { const p = api.party(), d = api.today(); return p.bonusDay === d ? Math.max(0, 3 - p.bonusN) : 3; },
    bonusBtn(perfect) {
      if (!api || !this.bonusLeft() || api.pool().length < 8) return '';
      const p = api.party(), first = p.bonusDay !== api.today();
      return perfect || first ? '<button class="go y" data-pty-bonus>⚡ ボーナスタイム</button>' : '';
    },
    bonus() {
      const p = api.party(), d = api.today(), quietMode = !isParty();
      if (p.bonusDay !== d) { p.bonusDay = d; p.bonusN = 0; }
      p.bonusN++; api.save();
      const LIMIT = 90, QUIET_N = 5, pool = api.shuffle(api.pool());
      let i = 0, ok = 0, stars = 0, t0 = Date.now(), timer = 0, locked = false, done = false;
      combo = 0;
      const ov = document.createElement('div'); ov.className = 'pty-bonus'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'ボーナスタイム');
      document.body.appendChild(ov);
      const end = () => {
        if (done) return; done = true; clearInterval(timer); api.save();
        ov.innerHTML = `<div class="pb-card"><h2>${quietMode ? 'ボーナスおしまい' : '⚡ ボーナスタイム しゅうりょう！'}</h2>
          <p class="pb-big">${ok}問 せいかい</p><p>★ +${stars}（星2倍）</p>
          <div class="acts">${this.bonusLeft() ? '<button class="go" data-pb-again>もう1回</button>' : ''}<button class="go y" data-pb-close>おしまい</button></div>
          ${this.bonusLeft() ? '' : '<p class="pb-note">今日はここまで！ またあしたね。</p>'}</div>`;
        if (isParty() && ok >= 5) { if (sfxOn()) sfxFanfare(true); show(3, true); }
      };
      const left = () => Math.max(0, LIMIT - (Date.now() - t0) / 1000);
      const render = () => {
        if (done) return;
        if (quietMode ? i >= QUIET_N : left() <= 0) return end();
        const q = pool[i % pool.length], order = api.shuffle(q.c.map((_, k) => k));
        locked = false;
        ov.innerHTML = `<div class="pb-card">
          <div class="pb-top"><b>${quietMode ? `${i + 1} / ${QUIET_N}` : '⚡ ボーナスタイム'}</b><span>★2倍　${ok}問せいかい</span></div>
          ${quietMode ? '' : '<div class="pb-bar"><i></i></div>'}
          <p class="pb-q">${api.esc(q.q)}</p>
          <div class="pb-opts">${order.map((k) => `<button class="go y" data-pb-pick="${k}">${api.esc(q.c[k])}</button>`).join('')}</div>
          <div class="pb-fb" aria-live="polite"></div>
          <button class="link" data-pb-close>ここでおしまい</button></div>`;
        ov._q = q;
        tick();
      };
      const tick = () => { const b = ov.querySelector('.pb-bar i'); if (b) b.style.width = (left() / LIMIT * 100) + '%'; };
      const pickAns = (k) => {
        if (locked || done) return; locked = true;
        const q = ov._q, good = k === q.a;
        api.beep(good); api.buzz(good);
        this.answer(good, false);
        if (good) { ok++; stars += 2; api.addStars(2); }
        const fb = ov.querySelector('.pb-fb');
        if (fb) fb.textContent = good ? 'せいかい！ ★★' : `正解は「${q.c[q.a]}」`;
        i++;
        setTimeout(render, good ? 450 : 1300);
      };
      ov.onclick = (e) => {
        const b = e.target.closest('button'); if (!b) return;
        e.stopPropagation();
        if (b.dataset.pbPick !== undefined) pickAns(Number(b.dataset.pbPick));
        else if ('pbClose' in b.dataset) { done = true; clearInterval(timer); api.save(); ov.remove(); }
        else if ('pbAgain' in b.dataset) { done = true; ov.remove(); this.bonus(); }
      };
      if (!quietMode) timer = setInterval(() => { tick(); if (left() <= 0 && !locked) end(); }, 200);
      render();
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
  document.addEventListener('click', (e) => {
    if (!api) return;
    const b = e.target.closest('[data-pty-bonus]');
    if (b) { e.stopPropagation(); e.preventDefault(); Party.bonus(); }
  }, true);
  document.addEventListener('change', (e) => {
    if (api && e.target.matches && e.target.matches('[data-pty-sel]')) { e.stopPropagation(); api.st().settings[e.target.dataset.ptySel] = e.target.value; api.save(); if (e.target.dataset.ptySel === 'vol') api.beep('ok'); else if (isParty()) show(3, false); return; }
    if (api && e.target.matches && e.target.matches('[data-party-mode]')) { e.stopPropagation(); Party.toggle(); }
  }, true);

  window.PD_PARTY = Party;
})();

(() => {
  'use strict';
    const SET_SIZE = 5, PASS = 4, UNIT_MAX = 6;
  const Q = window.PD_QUESTIONS, LV = window.PD_LEVELS, SUB = window.PD_SUBJECTS, A = window.PD_ART;
  const J = window.PD_JOURNEY;
  const Avatar = window.PD_AVATAR;
  const byId = Object.fromEntries(Q.map((q) => [q.id, q]));
  const $ = (s) => document.querySelector(s);
  const main = $('#main'), dialog = $('#dialog');
  const img = (n, cls = '', alt = '') => `<img src="img/${n}.png" class="${cls}" alt="${alt}" decoding="async">`;

  // ---- 保存（プロフィール方式。1台で最大3人）----
  const KEY2 = 'tabisuru-drill-v2', MAXP = 3;
  // 以前のプロフィールに保存された色の値を選択肢のキーとして使う。
  const PROFILE_PALETTE = {
    '#e8a24a': { name: 'ラムネ', color: '#bde2ee' },
    '#e58b8b': { name: 'さくら', color: '#f3ccd8' },
    '#7fb0d6': { name: 'あじさい', color: '#cad1f5' },
    '#8fbf86': { name: 'ミント', color: '#c4e3d5' },
    '#b79bd6': { name: 'すみれ', color: '#dfcdef' },
    beige: { name: 'きなり', color: '#f1e2ce' }
  };
  const PCOLORS = Object.keys(PROFILE_PALETTE);
  const pid = () => 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const pdef = (name, grade, color) => ({ id: pid(), name: name || '', color: color || PCOLORS[0], grade: grade === 'j' ? 'j' : 'e', lv: { sci: 0, soc: 0 }, unit: {}, stars: 0, review: [], seen: {}, journey: {}, avatar: Avatar.clean(), last: null, lastUnit: null, settings: { vibe: true, sound: true, bgm: false, speak: false, v: 2 } });
  const clean = (p, base) => { const o = { ...(base || pdef()), ...p }; o.lv = { sci: 0, soc: 0, ...(p.lv || {}) }; o.unit = { ...(p.unit || {}) }; o.review = Array.isArray(p.review) ? p.review : []; o.seen = { ...(p.seen || {}) }; o.settings = { vibe: true, sound: true, bgm: false, speak: false, ...(p.settings || {}), v: 2 }; o.journey = J.clean(p.journey); o.avatar = Avatar.clean(p.avatar, o.unit); o.grade = o.grade === 'j' ? 'j' : 'e'; o.name = String(o.name || '').slice(0, 8); return o; };
  let root = { v: 2, active: null, profiles: {} }, st = null, isNew = false;
  try { const r = JSON.parse(localStorage.getItem(KEY2)); if (r && r.profiles && Object.keys(r.profiles).length) { root = r; for (const k of Object.keys(root.profiles)) root.profiles[k] = clean(root.profiles[k]); } } catch (e) {}
  if (!Object.keys(root.profiles).length) {
    // 旧版（v1）のデータがあれば、1人めのプロフィールとして引きつぐ
    try {
      const r = JSON.parse(localStorage.getItem('tabisuru-drill-v1'));
      if (r) {
        const g = r.grade === 'j' ? 'j' : 'e', p = clean({ ...r, name: 'わたし', grade: g, settings: { ...(r.settings || {}), sound: !(r.settings && r.settings.v) ? true : (r.settings || {}).sound } });
        root.profiles[p.id] = p; root.active = p.id;
        const o = g === 'j' ? 'e' : 'j', b = (r.bank || {})[o];
        if (b && (b.stars > 0 || Object.keys(b.unit || {}).length)) { const q = clean({ ...b, name: o === 'j' ? '中学生' : '小学生', grade: o, color: PCOLORS[2], settings: p.settings }); root.profiles[q.id] = q; }
      }
    } catch (e) {}
  }
  if (Object.keys(root.profiles).length) st = root.profiles[root.active] || root.profiles[Object.keys(root.profiles)[0]];
  else { st = pdef('', 'e'); isNew = true; }
  const save = () => { if (isNew) return; root.profiles[st.id] = st; root.active = st.id; try { localStorage.setItem(KEY2, JSON.stringify(root)); } catch (e) {} };
  const G = () => (st.grade === 'j' ? window.PD_GROUPS_J : window.PD_GROUPS);
  const inGrade = (q) => (q.g || 'e') === st.grade;
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---- 効果音・振動・読み上げ ----
  let actx;
  // iPhoneのマナー（消音）スイッチでも鳴らすため、最初のタップで「再生用」の音声セッションにする
  let unlocked = false, keep = null;
  const unlock = () => {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    if (!keep) {
      try {
        // 0.1秒の無音（中身のあるWAV）をループ再生して、iPhoneの消音スイッチ中も音を出せる状態にする
        const n = 800, b = new Uint8Array(44 + n), v = new DataView(b.buffer), w = (o, t) => { for (let k = 0; k < t.length; k++) b[o + k] = t.charCodeAt(k); };
        w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, 'data'); v.setUint32(40, n, true);
        for (let k = 0; k < n; k++) b[44 + k] = 128;
        const au = document.createElement('audio'); au.src = URL.createObjectURL(new Blob([b], { type: 'audio/wav' })); au.loop = true; au.volume = 0.01; au.setAttribute('playsinline', ''); keep = au;
      } catch (e) {}
    }
    try { if (keep && keep.paused) keep.play().catch(() => {}); } catch (e) {}
    const c = ctx(); if (c && c.state === 'running' && keep && !keep.paused) { unlocked = true; }
  };
  // 成功するまで、タップのたびに準備をやり直す（iPhoneは最初のタップだけでは許可されないことがある）
  ['pointerdown', 'touchend', 'click'].forEach((ev) => document.addEventListener(ev, () => { if (!unlocked) unlock(); else ctx(); }, { passive: true }));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { unlocked = false; try { keep && keep.paused && keep.play().catch(() => {}); } catch (e) {} ctx(); } });
  const ctx = () => { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state !== 'running') actx.resume(); } catch (e) { actx = null; } return actx; };
  const note = (c, f, t, d, type, vol) => { const o = c.createOscillator(), g = c.createGain(); o.type = type || 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.16, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(c.destination); o.start(t); o.stop(t + d + 0.05); };
  const SFX = {
    ok: [[784, 0, .16], [988, .09, .16], [1319, .18, .3]],
    ng: [[330, 0, .22], [262, .16, .34]],
    clear: [[523, 0, .18], [659, .12, .18], [784, .24, .18], [1047, .36, .5], [784, .36, .5]],
    tick: [[880, 0, .06]]
  };
  const beep = (kind) => {
    if (!st.settings.sound) return;
    const c = ctx(); if (!c) return;
    const k = kind === true ? 'ok' : kind === false ? 'ng' : kind, t = c.currentTime;
    (SFX[k] || []).forEach(([f, d, len]) => note(c, f, t + d, len, k === 'ng' ? 'triangle' : k === 'tick' ? 'sine' : 'triangle', k === 'tick' ? 0.07 : 0.17));
  };
  // かんたんなBGM（オルゴール風。設定でオン）
  let bgmTimer = null, bgmStep = 0;
  const SCALE = [523, 587, 659, 784, 880, 1047, 880, 784, 659, 587];
  const bgmStart = () => {
    if (bgmTimer || !st.settings.bgm) return;
    const c = ctx(); if (!c) return;
    bgmTimer = setInterval(() => { const cc = actx; if (!cc || document.hidden) return; const t = cc.currentTime; const f = SCALE[(bgmStep * 3 + (bgmStep >> 2)) % SCALE.length]; note(cc, f, t, 0.9, 'sine', 0.035); if (bgmStep % 4 === 0) note(cc, f / 2, t, 1.4, 'sine', 0.03); bgmStep++; }, 520);
  };
  const bgmStop = () => { clearInterval(bgmTimer); bgmTimer = null; };
  const buzz = (ok) => { if (st.settings.vibe && navigator.vibrate) navigator.vibrate(ok ? 120 : [120, 80, 120]); };
  const tts = 'speechSynthesis' in window;
  const stopSpeak = () => { try { tts && speechSynthesis.cancel(); } catch (e) {} };
  const speak = (text) => { if (!tts) return; stopSpeak(); const u = new SpeechSynthesisUtterance(text); u.lang = 'ja-JP'; u.rate = 0.95; speechSynthesis.speak(u); };
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null;
  const stopListen = () => { try { if (rec) { rec.onresult = rec.onerror = rec.onend = null; rec.abort(); } } catch (e) {} rec = null; };

  // ---- 単元 ----
  const unitQs = (u) => u.ids.map((id) => byId[id]).filter(Boolean);
  const unitRight = (u) => new Set((st.unit[u.id] || {}).right || []);
  const unitRatio = (u) => { const n = u.ids.length; return n ? unitRight(u).size / n : 0; };
  const starsOf = (u) => { const r = unitRatio(u); return r >= 1 ? 3 : r >= 2 / 3 ? 2 : r > 0 ? 1 : 0; };
  const starHtml = (n) => `<span class="stars" role="img" aria-label="星${n}つ">${'★'.repeat(n)}<i>${'★'.repeat(3 - n)}</i></span>`;
  const groupStars = (g) => Math.round(g.units.reduce((a, u) => a + starsOf(u), 0) / g.units.length);
  const findUnit = (id) => { for (const g of G()) for (const u of g.units) if (u.id === id) return { g, u }; return null; };
  const unitSet = (u) => {
    const done = unitRight(u);
    const rank = (q) => (done.has(q.id) ? 2 : 1) - (q.weak ? 0.5 : 0);
    return shuffle(unitQs(u)).sort((x, y) => rank(x) - rank(y)).slice(0, UNIT_MAX);
  };
  const stageLabel = (s) => LV[Math.min(st.lv[s], LV.length - 1)];

  // ---- 画面の遷移 ----
  let run = null, view = 'home', viewArg = null;
  const today = () => J.dayKey(new Date());
  function syncVisit() {
    const key = today();
    const visited = J.visit(st, key);
    const souvenirs = Avatar.sync(st);
    if (visited || souvenirs.length) save();
    return key;
  }
  let coverDay = '';
  let journeyPage = 'calendar', journeyMonth = '', journeyDay = '';
  function flushStudy() {
    if (!run || run.studyStarted === null) return;
    if (J.study(st, run.studyStarted, Date.now())) {
      run.outfitsEarned.push(...Avatar.sync(st));
      save();
    }
    run.studyStarted = null;
  }
  function trackStudy() {
    if (run && ['quiz', 'feedback'].includes(view) && !document.hidden) run.studyStarted = Date.now();
  }
  // 問題・解説・結果は同じ履歴にまとめ、戻る操作で結果を再計算しない。
  const playViews = new Set(['quiz', 'feedback', 'result']);
  const navigationId = Math.random().toString(36).slice(2);
  let trail = [], requestedRoute = null;
  const currentRoute = () => trail[trail.length - 1];
  const sameRoute = (a, b) => a?.name === b.name && a.arg === b.arg;
  function storeTrail(routes, replace) {
    trail = routes;
    const state = { tabisuru: { id: navigationId, trail } };
    if (replace) history.replaceState(state, '');
    else history.pushState(state, '');
  }
  function render(name, arg) {
    flushStudy();
    if (!playViews.has(name)) run = null;
    if (name === 'journey' && view !== 'journey') journeyDay = '';
    stopSpeak(); stopListen(); view = name; viewArg = arg; window.scrollTo(0, 0);
    ({ home, soc, units, quiz, feedback, result, records, setup, journey })[name](arg);
    trackStudy();
    if (name === 'home' && st.tourPending) openTutorial();
  }
  function go(name, arg) {
    const route = playViews.has(name) ? { name: 'learning' } : { name, arg };
    const current = currentRoute();
    if (!current || (name === 'home' && trail[0].name === 'setup')) {
      storeTrail([route], true);
    } else if (!sameRoute(current, route)) {
      // 設定画面から別の画面を開いたときは、閉じたダイアログを履歴に残さない。
      // 手帳内のタブは、ひとつずつ戻れるよう履歴に残す。
      const match = name === 'journey' ? -1 : trail.findLastIndex((entry) => sameRoute(entry, route));
      if (match >= 0) {
        requestedRoute = route;
        history.go(match - trail.length + 1);
        return;
      }
      const replace = current.name === 'dialog';
      storeTrail([...(replace ? trail.slice(0, -1) : trail), route], replace);
    }
    if (name === view && viewArg === arg && name === 'journey') return;
    render(name, arg);
  }
  function back(fallback, arg) {
    if (trail.length > 1) history.back();
    else go(fallback, arg);
  }
  function showDialog(kind, arg) {
    const current = currentRoute();
    if (current.name !== 'dialog' || current.kind !== kind || current.arg !== arg) {
      const replace = current.name === 'dialog';
      storeTrail([...(replace ? trail.slice(0, -1) : trail), { name: 'dialog', kind, arg }], replace);
    }
    if (!dialog.open) {
      if (dialog.showModal) dialog.showModal();
      else dialog.setAttribute('open', '');
    }
  }
  window.addEventListener('popstate', (event) => {
    const requested = requestedRoute;
    requestedRoute = null;
    const previous = currentRoute();
    const previousScreen = previous?.name === 'dialog' ? trail[trail.length - 2] : previous;
    const entry = event.state?.tabisuru;
    if (entry?.id !== navigationId) {
      closeDlg();
      const rootScreen = isNew ? 'setup' : 'home';
      storeTrail([{ name: rootScreen }], true);
      return render(rootScreen);
    }
    trail = entry.trail;
    const route = currentRoute();
    const screen = route.name === 'dialog' ? trail[trail.length - 2] : route;
    if (dialog.open) closeDlg();
    if (!sameRoute(previousScreen, screen) || sameRoute(requested, screen)) {
      if (screen.name === 'learning') {
        // ブラウザの「進む」で以前の結果に戻っても、学習記録は二度付けない。
        if (!playViews.has(view)) {
          const source = trail[trail.indexOf(screen) - 1];
          render(source.name, source.arg);
        }
      } else {
        draft = null;
        render(screen.name, screen.arg);
      }
    }
    if (route.name === 'dialog') {
      ({ profile: profileDialog, outfits: openOutfits, transfer: transferDialog, settings })[route.kind](route.arg);
    }
  });

  const header = (cls, title, back, chip, deco, showBack = false) => `<div class="hd ${cls}">${deco || ''}<button class="back${showBack ? ' back-text' : ''}" data-go="${back}" data-history-back aria-label="もどる">${showBack ? '<span aria-hidden="true">‹</span> もどる' : '‹'}</button><span class="ttl">${title}</span>${chip ? `<span class="chip">${esc(chip)}</span>` : ''}</div>`;

  const profilePortrait = (profile, size = '') => {
    const color = PCOLORS.includes(profile.color) ? profile.color : PCOLORS[0];
    return Avatar.portrait(profile.avatar, PROFILE_PALETTE[color].color, size);
  };
  function home() {
    run = null;
    coverDay = syncVisit();
    const resumeLabel = contLabel();
    const revN = st.review.filter((id) => byId[id]).length;
    main.innerHTML = `
      <div class="hero">
        <div class="hero-art">
          ${img('home_hero_background', 'hero-backdrop', 'たびするドリル')}
          ${Avatar.portrait({ outfit: 'plain', scarf: 'red' }, '', 'portrait-cover')}
        </div>
        <span class="cover-spark spark-left" aria-hidden="true">✦</span>
        <span class="cover-spark spark-right" aria-hidden="true">✧</span>
        <button class="who" data-nav="profile" aria-label="プロフィール">${profilePortrait(st)}${esc(st.name || 'なまえ')}<b>▾</b></button>
        <button class="gear" data-nav="settings" aria-label="設定">⚙</button>
      </div>
      <div class="stack">
        <button class="pill sci" data-start="sci"><span class="ic">${img('ic_sci')}</span><span class="tx">理科<small>いまの段階：${stageLabel('sci')}</small></span><span class="chev">›</span></button>
        <div class="home-subject">
          <button class="pill soc" data-go="soc"><span class="ic">${img('ic_soc')}</span><span class="tx">社会<small>歴史・地理・公民</small></span><span class="chev" aria-hidden="true">›</span></button>
          ${resumeLabel ? `<button class="resume-soc" data-cont><span aria-hidden="true">▶</span><strong>つづきから</strong><small>${esc(resumeLabel)}</small></button>` : ''}
        </div>
      </div>
      <div class="mini">
        <button class="pill k" data-go="records"><span class="ic">${img('ic_kiroku')}</span><span class="tx">きろく</span></button>
        <button class="pill f" data-review ${revN ? '' : 'disabled style="opacity:.6"'}><span class="ic">${img('ic_fuku')}</span><span class="tx">復習${revN ? '' : ''}</span></button>
      </div>
      ${J.home(st, coverDay, Avatar.collection(st.avatar))}
      <div class="foot"><span>集めた星 ★ ${st.stars}</span>${revN ? `<span>復習 ${revN}問</span>` : ''}<button class="link" data-tour-open>はじめてガイド</button><a href="guide.html">遊び方</a><a href="credits.html">画像の出典</a></div>`;
  }

  function applyAvatar(outfit, scarf) {
    Object.assign(st.avatar, { outfit, scarf });
    save();
    const badge = $('.who .haniwa-portrait');
    if (badge) badge.outerHTML = profilePortrait(st);
  }

  function openTutorial() {
    const scarf = Avatar.registrationScarf;
    window.PD_TUTORIAL.open({
      gift: st.tourPending ? {
        worn: st.avatar.scarf === scarf,
        preview: () => Avatar.portrait(st.avatar, '', 'portrait-gift'),
        onWear: () => applyAvatar(st.avatar.outfit, scarf)
      } : null,
      onClose: () => {
        if (st.tourPending) {
          delete st.tourPending;
          save();
        }
        if (coverDay !== today()) home();
      }
    });
  }

  function journey(page) {
    if (page) {
      journeyPage = page;
      const key = syncVisit();
      if (!journeyDay) {
        journeyDay = key;
        journeyMonth = key.slice(0, 7);
      }
    }
    main.innerHTML = `${header('soc', '🍃 たびの手帳', 'home', '', '', true)}
      <div class="tabs" aria-label="たびの手帳">
        <button data-journey="calendar" class="${journeyPage === 'calendar' ? 'on' : ''}" aria-pressed="${journeyPage === 'calendar'}">カレンダー</button>
        <button data-journey="trophies" class="${journeyPage === 'trophies' ? 'on' : ''}" aria-pressed="${journeyPage === 'trophies'}">トロフィー</button>
      </div>
      ${journeyPage === 'calendar' ? J.calendar(st, today(), journeyMonth, journeyDay) : J.trophies(st, Avatar.trophyLinks(st.avatar))}`;
  }

  // ---- 社会の「つづき」・おまかせ ----
  const flatUnits = () => G().flatMap((g) => g.units.map((u) => ({ g, u })));
  const nextUnit = () => {
    const f = flatUnits(), pass = (u) => (st.unit[u.id] || {}).pass, li = f.findIndex((x) => x.u.id === st.lastUnit);
    if (li >= 0 && !pass(f[li].u)) return f[li];
    for (let k = 1; k <= f.length; k++) { const x = f[(li < 0 ? k - 1 : li + k) % f.length]; if (!pass(x.u)) return x; }
    return f.slice().sort((a, b) => starsOf(a.u) - starsOf(b.u))[0];
  };
  const contLabel = () => {
    const t = st.last && st.last.t; if (!t) return '';
    if (t === 'seq') { const n = nextUnit(); return n ? `歴史・${n.u.name}` : '歴史'; }
    return { hmix: '歴史おまかせ', geo: `地理・公民 ${stageLabel('soc')}`, gmix: '地理・公民 おまかせ' }[t] || '';
  };
  let socTab = null;
  function soc() {
    run = null;
    if (!socTab) socTab = st.last && (st.last.t === 'geo' || st.last.t === 'gmix') ? 'geo' : 'his';
    const tabs = `<div class="tabs" role="tablist"><button data-tab="his" class="${socTab === 'his' ? 'on' : ''}">歴史</button><button data-tab="geo" class="${socTab === 'geo' ? 'on' : ''}">地理・公民</button></div>`;
    let body;
    if (socTab === 'his') {
      const n = nextUnit(), weakN = Q.filter((q) => inGrade(q) && q.era && q.weak).length;
      const rows = G().map((g) => {
        const ic = g.icon ? `<span class="ic">${img(g.icon)}</span>` : `<span class="ic">${A.sceneOf(g.scene)}</span>`;
        return `<button class="row" style="background:${g.color}" data-group="${g.key}">${ic}<span class="nm ${g.name.length > 6 ? 'sm' : ''}">${g.name}</span>${starHtml(groupStars(g))}<span class="chev">›</span></button>`;
      }).join('');
      body = `<button class="row hi" data-seq><span class="ic" style="width:60px;font-size:30px">▶</span><span class="nm">順番に進む<small>${st.lastUnit ? `つぎ：${esc(n.u.name)}` : '古代からはじめる'}</small></span><span class="chev">›</span></button>
        <button class="row hi" data-hmix><span class="ic" style="width:60px;font-size:30px">🎲</span><span class="nm">おまかせ<small>いろいろな時代から${UNIT_MAX}問</small></span><span class="chev">›</span></button>
        <div class="sec">時代をえらぶ</div>${rows}
        ${weakN ? `<button class="row" style="background:#fffaf0" data-weak><span class="ic" style="width:60px"></span><span class="nm">にがて印の問題<small>${weakN}問</small></span><span class="chev">›</span></button>` : ''}`;
    } else {
      body = `<button class="row hi" data-start="soc"><span class="ic" style="width:60px;font-size:30px">▶</span><span class="nm">ステップ学習<small>${stageLabel('soc')}の段階</small></span><span class="chev">›</span></button>
        <button class="row hi" data-gmix><span class="ic" style="width:60px;font-size:30px">🎲</span><span class="nm">おまかせ<small>いまの段階までの問題から${UNIT_MAX}問</small></span><span class="chev">›</span></button>`;
    }
    main.innerHTML = `${header('soc', '📖 社会', 'home', '', st.grade === 'j' && socTab === 'his' ? '' : img('hd2', 'deco'))}${tabs}<div class="list">${body}</div>`;
  }

  function units(key) {
    run = null;
    const g = G().find((x) => x.key === key) || G()[0];
    const deco = g.key === 'edo' ? img('hd3', 'deco') : '';
    const us = g.units.map((u) => {
      const ic = u.icon ? img(u.icon) : A.sceneOf(u.scene);
      const n = unitQs(u).length, ok = unitRight(u).size;
      return `<button class="unit" data-unit="${u.id}"><span class="ic">${ic}</span><span class="nm">${u.name}<small>${ok} / ${n}問せいかい</small></span>${starHtml(starsOf(u))}</button>`;
    }).join('');
    const bottom = g.key === 'edo' ? `<div class="btm">${img('edo_bottom')}</div>` : `<div class="btm" aria-hidden="true"><div class="scene">${A.sceneOf(g.scene || g.units[0].scene)}</div></div>`;
    main.innerHTML = `<div class="hd" style="background:${g.color}">${deco}<button class="back" data-go="soc" data-history-back aria-label="もどる">‹</button><span class="ttl">${g.name}</span></div>
      <div class="list" style="gap:10px">${us}</div>${bottom}`;
  }

  // ---- 出題 ----
  function start(s, mode, items, unitId) {
    if (!items.length) return go('home');
    const key = today();
    run = { s, mode, items, i: 0, ok: 0, starsGot: 0, wrong: [], locked: false, order: [], unitId: unitId || null, retry: false, last: null,
      studyStarted: null, outfitsEarned: [], trophiesBefore: J.earned(st), questBefore: { key, earned: J.hasSeal(st.journey[key]) } };
    go('quiz');
  }
  // 同じ段階でも毎回ちがう問題が出るように、前回まちがえた問題（最大2問）と、しばらく出ていない問題を混ぜる
  const bySeen = (a) => shuffle(a).sort((x, y) => (st.seen[x.id] || 0) - (st.seen[y.id] || 0));
  const mark = (items) => { const now = Date.now(); items.forEach((q) => { st.seen[q.id] = now; }); };
  const startStage = (s) => {
    const pool = Q.filter((q) => inGrade(q) && q.s === s && q.lv === st.lv[s] && !(s === 'soc' && q.f === 'his'));
    const wrong = shuffle(pool.filter((q) => st.review.includes(q.id))).slice(0, 2);
    const items = shuffle(wrong.concat(bySeen(pool.filter((q) => !wrong.includes(q))).slice(0, SET_SIZE - wrong.length)));
    mark(items); if (s === 'soc') st.last = { t: 'geo' }; save();
    start(s, 'stage', items);
  };
  const startGmix = () => {
    const items = bySeen(Q.filter((q) => inGrade(q) && q.s === 'soc' && !q.era && q.f !== 'his' && q.lv <= st.lv.soc)).slice(0, UNIT_MAX);
    mark(items); st.last = { t: 'gmix' }; save(); start('soc', 'gmix', shuffle(items));
  };
  const startHmix = () => {
    const pool = bySeen(Q.filter((q) => inGrade(q) && (q.era || q.f === 'his'))), items = [], eras = new Set();
    for (const q of pool) { if (items.length >= UNIT_MAX) break; const e = q.era || 'x'; if (!eras.has(e)) { eras.add(e); items.push(q); } }
    for (const q of pool) { if (items.length >= UNIT_MAX) break; if (!items.includes(q)) items.push(q); }
    mark(items); st.last = { t: 'hmix' }; save(); start('soc', 'hmix', shuffle(items));
  };
  const startSeq = () => { const n = nextUnit(); if (n) startUnit(n.u.id); };
  const startCont = () => { const t = st.last && st.last.t; if (t === 'hmix') return startHmix(); if (t === 'geo') return startStage('soc'); if (t === 'gmix') return startGmix(); return startSeq(); };
  const startReview = () => start(null, 'review', shuffle(st.review.filter((id) => byId[id]).map((id) => byId[id])).sort((x, y) => (y.weak || 0) - (x.weak || 0)).slice(0, SET_SIZE));
  const startWeak = () => start('soc', 'weak', shuffle(Q.filter((q) => inGrade(q) && q.era && q.weak)).slice(0, SET_SIZE));
  const startUnit = (id) => { const f = findUnit(id); if (!f) return; st.lastUnit = id; st.last = { t: 'seq' }; save(); start('soc', 'unit', unitSet(f.u), id); };

  function quiz() {
    const q = run.items[run.i];
    run.locked = false; run.order = shuffle([0, 1, 2]);
    const chip = run.mode === 'unit' ? findUnit(run.unitId).g.name : run.mode === 'review' ? '復習' : run.mode === 'weak' ? 'にがて' : q.era ? '歴史' : LV[q.lv];
    const n = run.items.length;
    const dots = Array.from({ length: n }, (_, k) => `<span class="dot ${k < run.i ? 'on' : ''}"><i></i></span>`).join('');
    const back = run.mode === 'unit' ? 'unit' : (run.mode === 'stage' && q.s === 'soc') || run.mode === 'hmix' || run.mode === 'gmix' ? 'soc' : 'home';
    main.innerHTML = `${header(q.s, `${q.s === 'soc' ? '📖' : '🔎'} ${SUB[q.s].name}`, back, chip)}
      <div class="route"><span class="fl">🚩</span><div class="dots">${dots}</div><span class="cnt">${run.i + 1}/${n}</span></div>
      <div class="bubble">${q.img ? `<img class="qimg" src="${esc(q.img)}" alt="${esc(q.imgAlt || '')}">` : ''}<h2 id="qtext" class="${q.q.length > 48 ? 'long' : q.q.length > 26 ? 'mid' : ''}">${esc(q.q)}</h2></div>
      ${q.img ? '' : `<div class="scene" aria-hidden="true">${A.scene(q)}</div>`}
      <div class="choices" id="choices">${run.order.map((o, k) => `<button class="ch c${k}" data-pick="${k}"><b>${k + 1}</b><span>${esc(q.c[o])}</span></button>`).join('')}</div>
      <div id="fb" aria-live="polite"></div>
      <div class="tools">${st.settings.speak && tts ? '<button class="tool" data-reread>🔊 もう一度きく</button>' : ''}${SR ? '<button class="tool" data-voice>🎤 声で答える</button>' : ''}</div>
      <div class="corner">${img(q.s === 'sci' ? 'h_read' : 'h_think')}<button class="quit" data-quit>やめて表紙へ</button></div>`;
    if (st.settings.speak) readQuestion();
  }

  function readQuestion() {
    if (!run || run.locked) return;
    const q = run.items[run.i];
    speak(q.q + '。' + run.order.map((o, k) => `${k + 1}番、${q.c[o]}。`).join(''));
  }

  function pick(k) {
    if (!run || run.locked || view !== 'quiz') return;
    run.locked = true; stopListen(); stopSpeak();
    const q = run.items[run.i], chosen = run.order[k], ok = chosen === q.a;
    buzz(ok); beep(ok);
    const outfit = ok ? Avatar.correct(st.avatar, q.id) : '';
    if (outfit) run.outfitsEarned.push(outfit);
    if (!run.retry) {
      J.answer(st, today(), ok);
      if (ok) {
        run.ok++; run.starsGot++; st.stars++; st.review = st.review.filter((id) => id !== q.id);
        if (q.era) { const f = G().flatMap((g) => g.units).filter((u) => u.ids.includes(q.id)); f.forEach((u) => { const e = st.unit[u.id] = st.unit[u.id] || { right: [], pass: false }; if (!e.right.includes(q.id)) e.right.push(q.id); }); }
      } else { run.wrong.push(q.id); if (!st.review.includes(q.id)) st.review.push(q.id); }
    }
    if (!run.retry || outfit) save();
    run.last = { q, ok, retried: run.retry };
    go('feedback');
  }

  function feedback() {
    const { q, ok, retried } = run.last;
    const last = run.i + 1 >= run.items.length;
    const ans = q.c[q.a];
    const pieces = ok ? ['p1', 'p2', 'p3'].map((p, k) => `<img class="p" src="img/${p}.png" alt="" style="--dx:${(k - 1) * 70}px;--dy:${-50 - (k % 2) * 28}px;--rot:${(k - 1) * 40}deg;left:${20 + k * 36}%;top:${10 + (k % 2) * 8}%;animation-delay:${k * 0.06}s">`).join('') : '';
    main.innerHTML = `<div class="fb" style="padding-top:18px">
      ${img(ok ? 'ok_ribbon' : 'ng_ribbon', 'rib', ok ? 'せいかい' : 'ざんねん')}
      <div class="ch-img ${ok ? 'hop' : 'lie'}">${ok ? img('h_happy') + pieces : img('h_lie')}</div>
      <div class="say">${ok ? '' : `<b>正解は ${esc(ans)} だよ。</b><br>`}${esc(q.e)}</div>
      <div class="acts">${ok || retried ? '' : '<button class="go y" data-retry>↻ もう一度とく</button>'}<button class="go" data-next>${last ? '結果を見る' : 'つぎの問題へ'} ›</button></div>
      <div class="btm" aria-hidden="true"><div class="scene">${A.scene(q)}</div></div></div>`;
    if (st.settings.speak) speak((ok ? '正解。' : `不正解。正解は${ans}。`) + q.e);
    $('[data-next]').focus();
  }

  function retry() { if (!run) return; run.retry = true; go('quiz'); }
  function next() {
    if (!run) return;
    run.retry = false;
    if (++run.i >= run.items.length) return go('result');
    go('quiz');
  }

  function result() {
    const r = run, n = r.items.length, perfect = r.ok === n && n > 0;
    let msg = '', again = '';
    if (r.mode === 'stage') {
      if (r.ok >= PASS && st.lv[r.s] < LV.length - 1) { st.lv[r.s]++; msg = `🎉 進級！ 「${stageLabel(r.s)}」に進みます。`; }
      else if (r.ok >= PASS) msg = '🏆 最高の段階をクリア！ このまま挑戦をくり返せます。';
      else msg = `あと${PASS - r.ok}問で進級です。解説を読んで、もう一度挑戦しよう。`;
      again = `<button class="go" data-start="${r.s}">もう一度 ›</button>`;
    } else if (r.mode === 'unit') {
      const f = findUnit(r.unitId), need = Math.ceil(n * 0.75), e = st.unit[r.unitId] = st.unit[r.unitId] || { right: [], pass: false };
      if (r.ok >= need) { const first = !e.pass; e.pass = true; msg = first ? `🎉 「${f.u.name}」クリア！ ★` : `「${f.u.name}」をまた突破！`; }
      else msg = `あと${need - r.ok}問で「${f.u.name}」クリアです。解説を読んで、もう一度挑戦しよう。`;
      if (e.pass) {
        const outfit = Avatar.passed(st.avatar, r.unitId);
        if (outfit) r.outfitsEarned.push(outfit);
      }
      const nu = r.ok >= need ? nextUnit() : null; again = nu && nu.u.id !== r.unitId ? `<button class="go" data-seq>つぎの単元へ ›</button><button class="go y" data-unit="${r.unitId}">もう一度</button>` : `<button class="go" data-unit="${r.unitId}">もう一度 ›</button>`;
    } else if (r.mode === 'weak') { msg = r.wrong.length ? 'にがて問題は、くり返すと身につくよ。まちがえた問題は復習にたまりました。' : 'にがて問題をぜんぶ正解！すごい！'; again = '<button class="go" data-weak>もう一度 ›</button>'; }
    else if (r.mode === 'hmix' || r.mode === 'gmix') { msg = r.wrong.length ? 'まちがえた問題は復習にたまりました。' : 'おまかせ、ぜんぶ正解！すごい！'; again = `<button class="go" data-${r.mode}>もう一度おまかせ ›</button>`; }
    else msg = r.wrong.length ? 'まだ復習が必要な問題が残っています。' : '復習した問題はぜんぶ正解！';
    const key = today();
    J.record(st, key, r);
    r.outfitsEarned.push(...Avatar.sync(st));
    save();
    const newTrophies = J.earned(st).filter((name) => !r.trophiesBefore.includes(name));
    const questReward = J.hasSeal(st.journey[key]) && (r.questBefore.key !== key || !r.questBefore.earned);
    const rewards = `${questReward ? '<li>★ クエストシールをゲット！</li>' : ''}${newTrophies.map((name) => `<li>🏆 ${name} をゲット！</li>`).join('')}${r.outfitsEarned.map((key) => `<li>🎁 ${Avatar.looks[key].place}のおみやげ　<button class="link" data-outfit-open="${key}">${Avatar.looks[key].name}を着てみる</button></li>`).join('')}`;
    const revN = st.review.filter((id) => byId[id]).length;
    const toList = r.mode === 'unit' ? `<button class="go y" data-group="${findUnit(r.unitId).g.key}">単元いちらん</button>` : r.mode === 'weak' || r.mode === 'hmix' || r.mode === 'gmix' || (r.mode === 'stage' && r.s === 'soc') ? '<button class="go y" data-go="soc">社会へ</button>' : '';
    main.innerHTML = `<div class="res">
      <div class="big-img">${perfect ? img('h_burst') : img(r.ok >= n / 2 ? 'h_happy' : 'h_wave', '', '')}</div>
      <h2>${perfect ? '✨ ぜんぶ せいかい！ ✨' : '結果'}</h2>
      <div class="paper"><div class="metrics"><div><b>${r.ok} / ${n}</b><small>正解</small></div><div><b>★ ${r.starsGot}</b><small>今回の星</small></div><div><b>★ ${st.stars}</b><small>ぜんぶの星</small></div></div></div>
      <div class="note">${msg}</div>
      ${rewards ? `<ul class="result-rewards" aria-label="今回のごほうび">${rewards}</ul>` : ''}
      <div class="acts">${again}${revN ? `<button class="go y" data-review>復習 ${revN}問</button>` : ''}${toList}<button class="go y" data-go="home">表紙へ</button></div></div>`;
    beep(r.ok >= Math.ceil(n * 0.75) ? 'clear' : 'ng');
  }

  function records() {
    run = null;
    const rows = G().map((g) => `<div class="unit" style="min-height:48px"><span class="nm">${g.name}<small>${g.units.map((u) => `${u.name} ${starsOf(u)}★`).join('・')}</small></span>${starHtml(groupStars(g))}</div>`).join('');
    main.innerHTML = `${header('soc', '📊 きろく', 'home')}
      <div class="paper" style="margin:16px 18px"><div class="metrics"><div><b>★ ${st.stars}</b><small>集めた星</small></div><div><b>${stageLabel('sci')}</b><small>理科</small></div><div><b>${stageLabel('soc')}</b><small>社会ステップ</small></div></div></div>
      <div class="sec">社会 時代べつ</div><div class="list" style="gap:8px">${rows}</div>
      <div class="acts"><button class="link" data-reset>進度をリセット</button></div>`;
  }

  // ---- プロフィール ----
  let draft = null;
  const gname = (g) => (g === 'j' ? '中学生' : '小学生');
  function setup(arg) {
    run = null;
    draft = draft && arg === undefined ? draft : { mode: (arg && arg.mode) || 'new', name: (arg && arg.name) || '', color: (arg && arg.color) || PCOLORS[0], grade: (arg && arg.grade) || 'e' };
    const d = draft, first = d.mode === 'new';
    main.innerHTML = `<div class="setup">
      ${first ? '' : '<button class="back" data-pcancel aria-label="もどる">‹</button>'}
      ${profilePortrait({ avatar: d.mode === 'edit' ? st.avatar : Avatar.clean(), color: d.color }, 'portrait-setup')}
      <h1>${first ? 'はじめまして！' : d.mode === 'add' ? 'あたらしい人' : 'へんしゅう'}</h1>
      <label class="fld">なまえ<input id="pname" maxlength="8" autocomplete="off" value="${esc(d.name)}" placeholder="ひらがなでOK"></label>
      <div class="fld"><span id="profile-color-label">アイコンの背景色</span><div class="colors" role="group" aria-labelledby="profile-color-label">${Object.entries(PROFILE_PALETTE).map(([key, swatch]) => `<button data-pcolor="${key}" style="background:${swatch.color}" class="${d.color === key ? 'on' : ''}" title="${swatch.name}" aria-label="${swatch.name}" aria-pressed="${d.color === key}"></button>`).join('')}</div></div>
      <div class="fld">学年<div class="gbtns"><button data-pgrade="e" class="${d.grade === 'e' ? 'on' : ''}">小学生</button><button data-pgrade="j" class="${d.grade === 'j' ? 'on' : ''}">中学生</button></div></div>
      <div id="suerr" class="suerr" aria-live="polite"></div>
      <button class="go" data-psave>${first ? 'はじめる' : 'きめた'} ›</button>
      ${d.mode === 'edit' && Object.keys(root.profiles).length > 1 ? '<button class="link" data-pdel>このプロフィールを消す</button>' : ''}</div>`;
  }
  function profileDialog() {
    const ps = Object.values(root.profiles);
    dialog.innerHTML = `<h2>だれが遊ぶ？</h2>
      <div class="plist">${ps.map((p) => `<button class="prof ${p.id === st.id ? 'on' : ''}" data-prof="${p.id}">${profilePortrait(p)}<span>${esc(p.name || 'なまえ')}<small>${gname(p.grade)} ★${p.stars}</small></span>${p.id === st.id ? '<b>✓</b>' : ''}</button>`).join('')}</div>
      <div class="acts" style="flex-direction:column">
        ${ps.length < MAXP ? '<button class="go y" data-pnew>＋ あたらしい人</button>' : ''}
        <button class="go y" data-outfit-open="">埴輪をきせかえる</button>
        <button class="go y" data-pedit>✎ いまの人をへんしゅう</button>
        <button class="go y" data-ptrans>きろくのコピー・よみこみ</button>
        <button class="go" data-close>とじる</button></div>`;
    showDialog('profile');
  }
  let outfitDraft = null;
  function renderOutfits() {
    dialog.innerHTML = Avatar.picker(st, outfitDraft);
  }
  function openOutfits(key) {
    outfitDraft = { ...st.avatar, outfit: Avatar.knownLook(key) ? key : st.avatar.outfit };
    renderOutfits();
    dialog.setAttribute('aria-labelledby', 'outfit-title');
    showDialog('outfits', key);
    dialog.querySelector('[data-try-outfit][aria-pressed="true"]').focus();
  }
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    outfitDraft = null;
    dialog.removeAttribute('aria-labelledby');
  });
  const encode = () => { const { id, ...p } = st; return 'TD1.' + btoa(unescape(encodeURIComponent(JSON.stringify(p)))); };
  function transferDialog(msg) {
    dialog.innerHTML = `<h2>きろくのコピー・よみこみ</h2>
      <p style="font-size:13px;color:var(--ink2);margin:0 0 6px">「${esc(st.name)}」のきろくを、ほかの端末に引きつぎます。</p>
      <div class="sec" style="margin:6px 0">① この端末のきろくをコピー</div>
      <textarea id="tcode" readonly rows="3" style="width:100%;font-size:11px">${encode()}</textarea>
      <div class="acts"><button class="go y" data-pcopy>コピーする</button></div>
      <div class="sec" style="margin:10px 0 6px">② ほかの端末のきろくをよみこむ</div>
      <textarea id="tin" rows="3" placeholder="ここに貼りつけ" style="width:100%;font-size:11px"></textarea>
      <div class="acts"><button class="go y" data-pimport>よみこむ</button></div>
      <div id="tmsg" class="suerr" aria-live="polite">${msg || ''}</div>
      <div class="acts"><button class="go" data-close>とじる</button></div>`;
    showDialog('transfer');
  }
  function closeDlg(returnToScreen = false) {
    if (returnToScreen && currentRoute()?.name === 'dialog') return history.back();
    if (dialog.open) {
      if (dialog.close) dialog.close();
      else dialog.removeAttribute('open');
    }
  }
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    closeDlg(true);
  });
  const switchTo = (id) => { if (!root.profiles[id]) return; st = root.profiles[id]; root.active = id; save(); bgmStop(); if (st.settings.bgm) bgmStart(); closeDlg(); draft = null; socTab = null; go('home'); };
  document.addEventListener('input', (e) => { if (e.target.id === 'pname' && draft) draft.name = e.target.value; });
  document.addEventListener('click', (e) => {
    const t = e.target.closest('button'); if (!t) return;
    const d = t.dataset;
    if ('outfitOpen' in d || 'collectionOpen' in d) return openOutfits(d.outfitOpen);
    if (outfitDraft && (Avatar.knownLook(d.tryOutfit) || Avatar.knownScarf(d.tryScarf))) {
      if (d.tryOutfit) outfitDraft.outfit = d.tryOutfit;
      else outfitDraft.scarf = d.tryScarf;
      renderOutfits();
      dialog.querySelector(d.tryOutfit ? '[data-try-outfit][aria-pressed="true"]' : '[data-try-scarf][aria-pressed="true"]').focus();
      return;
    }
    if ('applyOutfit' in d && outfitDraft && Avatar.owns(st.avatar, outfitDraft.outfit)) {
      applyAvatar(outfitDraft.outfit, outfitDraft.scarf);
      closeDlg(true);
      return;
    }
    if (d.prof) return switchTo(d.prof);
    if ('pnew' in d) { closeDlg(); draft = null; return go('setup', { mode: 'add', color: PCOLORS[Object.keys(root.profiles).length % PCOLORS.length] }); }
    if ('pedit' in d) { closeDlg(); draft = null; return go('setup', { mode: 'edit', name: st.name, color: st.color, grade: st.grade }); }
    if ('ptrans' in d) return transferDialog();
    if ('pcancel' in d) { draft = null; return back('home'); }
    if (d.pcolor) {
      draft.color = d.pcolor;
      draft.name = $('#pname').value;
      setup();
      $('[data-pcolor][aria-pressed="true"]').focus({ preventScroll: true });
      return;
    }
    if (d.pgrade) { draft.grade = d.pgrade; draft.name = ($('#pname') || {}).value || draft.name; return setup(); }
    if ('psave' in d) {
      const name = (($('#pname') || {}).value || '').trim().slice(0, 8);
      if (!name) { $('#suerr').textContent = 'なまえを入れてね'; return; }
      const dr = draft; draft = null;
      if (dr.mode === 'new') { Object.assign(st, { name, color: dr.color, grade: dr.grade }); isNew = false; }
      else if (dr.mode === 'add') { const p = pdef(name, dr.grade, dr.color); p.settings = { ...st.settings }; root.profiles[p.id] = p; st = p; }
      else { const ch = st.grade !== dr.grade; if (ch && !confirm('学年をかえると、理科・社会のステップが はじめからになります。よろしいですか？')) { draft = dr; return; } Object.assign(st, { name, color: dr.color, grade: dr.grade }); if (ch) { st.lv = { sci: 0, soc: 0 }; st.lastUnit = null; st.last = null; } }
      if (dr.mode !== 'edit') st.tourPending = true;
      socTab = null; save(); return go('home');
    }
    if ('pdel' in d) { if (confirm(`「${st.name}」のプロフィールときろくを消します。よろしいですか？`)) { delete root.profiles[st.id]; draft = null; return switchTo(Object.keys(root.profiles)[0]); } return; }
    if ('pcopy' in d) { const ta = $('#tcode'); ta.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (er) {} try { navigator.clipboard && navigator.clipboard.writeText(ta.value); ok = true; } catch (er) {} $('#tmsg').textContent = ok ? 'コピーしました。ほかの端末の「よみこむ」に貼りつけてね。' : '文字を長押しして、コピーしてね。'; return; }
    if ('pimport' in d) {
      const code = (($('#tin') || {}).value || '').trim();
      try {
        if (!code.startsWith('TD1.')) throw 0;
        const p = JSON.parse(decodeURIComponent(escape(atob(code.slice(4)))));
        if (!p || typeof p !== 'object' || typeof p.unit !== 'object') throw 0;
        const room = Object.keys(root.profiles).length < MAXP;
        if (!room && !confirm(`いまの人（${st.name}）のきろくを、よみこんだ内容でおきかえます。よろしいですか？`)) return;
        const n = clean(p, pdef());
        if (room) { n.id = pid(); root.profiles[n.id] = n; st = n; } else { n.id = st.id; st = n; root.profiles[n.id] = n; }
        root.active = st.id; save(); closeDlg(); socTab = null; return go('home');
      } catch (er) { const m = $('#tmsg'); if (m) m.textContent = 'よみこめませんでした。コードを、ぜんぶ貼りつけたか確かめてね。'; return; }
    }
  });

  // ---- 設定 ----
  function settings() {
    const row = (k, t, extra) => `<label><span>${t}${extra || ''}</span><input type="checkbox" data-set="${k}" ${st.settings[k] ? 'checked' : ''}></label>`;
    dialog.innerHTML = `<h2>設定</h2>
      ${row('vibe', '振動で知らせる', navigator.vibrate ? '' : '<br><small>この端末では使えません</small>')}
      ${row('sound', '効果音')}
      ${row('bgm', 'BGM（やさしい音楽）')}
      ${row('speak', '問題を読み上げる', tts ? '' : '<br><small>この端末では使えません</small>')}
      <p style="font-size:13px;color:var(--ink2)">声で答えるときは、問題画面の「🎤 声で答える」を押したときだけマイクを使います。</p>
      <div class="acts"><button class="go" data-close>とじる</button></div>`;
    showDialog('settings');
  }

  // ---- 声で答える ----
  const KAN = { 'いち': 1, '一': 1, '1': 1, 'に': 2, '二': 2, '2': 2, 'さん': 3, '三': 3, '3': 3 };
  function parseVoice(text, q) {
    const t = text.replace(/\s/g, '').replace(/[１２３]/g, (c) => '１２３'.indexOf(c) + 1).replace(/[。、！？]/g, '');
    const hits = new Set();
    for (const [w, n] of Object.entries(KAN)) if (new RegExp(`^(${w})(ばん|番)?$`).test(t) || new RegExp(`(${w})(ばん|番)`).test(t)) hits.add(n - 1);
    run.order.forEach((o, k) => { const names = [q.c[o]].concat(o === q.a ? (q.alt || []) : []); if (names.some((n) => { const c = n.replace(/\s/g, ''); return t === c || (c.length >= 2 && t.includes(c)) || (t.length >= 2 && c.includes(t) && t.length >= c.length * 0.75); })) hits.add(k); });
    return hits.size === 1 ? [...hits][0] : -1;
  }
  function voice() {
    if (!run || run.locked) return;
    if (!SR) return say('この端末では声の回答が使えません。タップで答えてね。');
    stopSpeak(); stopListen();
    const q = run.items[run.i];
    rec = new SR(); rec.lang = 'ja-JP'; rec.interimResults = false; rec.maxAlternatives = 3;
    const my = rec; let got = false;
    say('🎤 聞いています… 「2番」や答えの言葉を話してね');
    rec.onresult = (e) => {
      got = true;
      const alt = [...e.results[0]], best = alt[0];
      if (best.confidence && best.confidence < 0.5) return say('よく聞き取れませんでした。もう一度「🎤 声で答える」を押してね。');
      let k = -1; for (const a of alt) { k = parseVoice(a.transcript, q); if (k >= 0) break; }
      if (k < 0) return say(`「${esc(best.transcript)}」…どれか決められませんでした。もう一度どうぞ。`);
      pick(k);
    };
    rec.onerror = (e) => { got = true; say(e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'マイクが使えません。タップで答えてね。' : e.error === 'no-speech' ? '声が聞こえませんでした。もう一度どうぞ。タップでも答えられます。' : '声の認識がうまくいきませんでした。タップで続けられます。'); };
    rec.onend = () => { if (rec === my) rec = null; if (!got && run && !run.locked) say('声が聞こえませんでした。もう一度どうぞ。タップでも答えられます。'); };
    try { rec.start(); } catch (e) { say('声の認識を始められませんでした。タップで続けてね。'); }
  }
  function say(html) { const f = $('#fb'); if (f && run && !run.locked) f.innerHTML = `<div class="msg">${html}</div>`; }

  // ---- イベント ----
  document.addEventListener('click', (e) => {
    const t = e.target.closest('button'); if (!t) return;
    const d = t.dataset;
    if (st.settings.bgm) bgmStart();
    if (d.pick === undefined && !t.hasAttribute('data-set')) beep('tick');
    if ('quit' in d) { let ok = true; try { ok = confirm('ここまでの問題をやめて、表紙にもどりますか？'); } catch (e) {} if (ok) { stopSpeak(); stopListen(); go('home'); } return; }
    if ('tourOpen' in d) return openTutorial();
    if (d.journey) {
      go('journey', d.journey);
      main.querySelector('.tabs [aria-pressed="true"]').focus({ preventScroll: true });
      return;
    }
    if (d.journeyMonth) {
      const [year, month] = journeyMonth.split('-').map(Number);
      journeyMonth = J.monthKey(new Date(year, month - 1 + Number(d.journeyMonth), 1));
      journeyDay = journeyMonth === today().slice(0, 7) ? today() : journeyMonth + '-01';
      journey();
      (main.querySelector(`[data-journey-month="${d.journeyMonth}"]:not(:disabled)`) || main.querySelector('[data-journey-month="-1"]')).focus();
      return;
    }
    if (d.journeyDay) {
      journeyDay = d.journeyDay;
      journey();
      main.querySelector('[data-journey-day][aria-pressed="true"]').focus({ preventScroll: true });
      return;
    }
    if (d.go) {
      const name = d.go === 'unit' ? 'units' : d.go;
      const arg = d.go === 'unit' && run && run.unitId ? findUnit(run.unitId).g.key : undefined;
      return t.hasAttribute('data-history-back') ? back(name, arg) : go(name, arg);
    }
    if (d.nav === 'settings') return settings();
    if (d.nav === 'profile') return profileDialog();
    if (d.start) return startStage(d.start);
    if (d.tab) { socTab = d.tab; return soc(); }
    if (t.hasAttribute('data-seq')) return startSeq();
    if (t.hasAttribute('data-cont')) return startCont();
    if (t.hasAttribute('data-hmix')) return startHmix();
    if (t.hasAttribute('data-gmix')) return startGmix();
    if (d.group) return go('units', d.group);
    if (d.unit) return startUnit(d.unit);
    if (t.hasAttribute('data-weak')) return startWeak();
    if (t.hasAttribute('data-review')) return t.disabled ? undefined : startReview();
    if (d.pick !== undefined) return pick(+d.pick);
    if (t.hasAttribute('data-next')) return next();
    if (t.hasAttribute('data-retry')) return retry();
    if (t.hasAttribute('data-reread')) return readQuestion();
    if (t.hasAttribute('data-voice')) return voice();
    if (t.hasAttribute('data-close')) return closeDlg(true);
    if (t.hasAttribute('data-reset') && confirm('集めた星・進度・復習・たびの手帳をリセットします。よろしいですか？')) { Object.assign(st, { lv: { sci: 0, soc: 0 }, unit: {}, stars: 0, review: [], seen: {}, journey: {}, last: null, lastUnit: null }); save(); go('home'); }
  });
  dialog.addEventListener('change', (e) => { const k = e.target.dataset.set; if (!k) return; st.settings[k] = e.target.checked; save(); if (!e.target.checked && k === 'speak') stopSpeak(); if (e.target.checked && k === 'sound') beep('ok'); if (k === 'bgm') { e.target.checked ? bgmStart() : bgmStop(); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { stopSpeak(); stopListen(); bgmStop(); } else if (st.settings.bgm) bgmStart(); });
  window.addEventListener('pagehide', () => { stopSpeak(); stopListen(); });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) flushStudy();
    else {
      trackStudy();
      if (view === 'home' && coverDay !== today() && !document.querySelector('.cover-tour[open]')) home();
      if (view === 'journey') { syncVisit(); journey(); }
    }
  });
  window.addEventListener('pagehide', flushStudy);
  go(isNew ? 'setup' : 'home');
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();

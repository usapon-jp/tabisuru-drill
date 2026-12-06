(() => {
  'use strict';
    const SET_SIZE = 5, PASS = 4, UNIT_MAX = 6;
  const Q = window.PD_QUESTIONS, LV = window.PD_LEVELS, SUB = window.PD_SUBJECTS, A = window.PD_ART;
  const J = window.PD_JOURNEY;
  const Avatar = window.PD_AVATAR;
  const Backgrounds = window.PD_COVER_BACKGROUNDS;
  const Party = window.PD_PARTY;
  const C = window.PD_CURRICULUM, D = window.PD_DIAGRAMS;
  const byId = C.bank;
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
  const pdef = (name, grade, color) => ({ id: pid(), name: name || '', color: color || PCOLORS[0], grade: grade === 'j' ? 'j' : 'e', lv: { sci: 0, soc: 0 }, unit: {}, stars: 0, review: [], seen: {}, journey: {}, course: C.clean(), avatar: Avatar.clean(), cover: Backgrounds.clean(), last: null, lastUnit: null, settings: { vibe: true, sound: true, bgm: false, speak: false, motion: true, colAuto: true, mode: 'party', vol: 'm', fx: 'mid', v: 2 }, party: { streakSeen: 0, bonusDay: '', bonusN: 0 } });
  const clean = (p, base) => { const o = { ...(base || pdef()), ...p }; o.lv = { sci: 0, soc: 0, ...(p.lv || {}) }; o.unit = { ...(p.unit || {}) }; o.review = Array.isArray(p.review) ? p.review : []; o.seen = { ...(p.seen || {}) }; o.settings = { vibe: true, sound: true, bgm: false, speak: false, motion: true, colAuto: true, mode: 'party', vol: 'm', fx: 'mid', ...(p.settings || {}), v: 2 }; o.journey = J.clean(p.journey); o.course = C.clean(p.course); o.avatar = Avatar.clean(p.avatar, o.unit); o.cover = Backgrounds.clean(p.cover); o.party = { streakSeen: Number(p.party?.streakSeen) || 0, bonusDay: String(p.party?.bonusDay || ''), bonusN: Number(p.party?.bonusN) || 0 }; Backgrounds.sync(o); o.grade = o.grade === 'j' ? 'j' : 'e'; o.name = String(o.name || '').slice(0, 8); return o; };
  const STORAGE_LOCK = KEY2 + ':save';
  const loadedProfiles = new Map();
  const readRoot = () => {
    const value = JSON.parse(localStorage.getItem(KEY2));
    return value?.profiles ? value : { v: 2, active: null, profiles: {} };
  };
  let root = { v: 2, active: null, profiles: {} }, st = null, isNew = false, migratingLegacy = false;
  try {
    root = readRoot();
    for (const [id, profile] of Object.entries(root.profiles)) {
      loadedProfiles.set(id, JSON.stringify(profile));
      root.profiles[id] = clean(profile);
    }
  } catch (e) {}
  if (!Object.keys(root.profiles).length) {
    // 旧版（v1）のデータがあれば、1人めのプロフィールとして引きつぐ
    try {
      const r = JSON.parse(localStorage.getItem('tabisuru-drill-v1'));
      if (r) {
        migratingLegacy = true;
        const g = r.grade === 'j' ? 'j' : 'e', p = clean({ ...r, name: 'わたし', grade: g, settings: { ...(r.settings || {}), sound: !(r.settings && r.settings.v) ? true : (r.settings || {}).sound } });
        root.profiles[p.id] = p; root.active = p.id;
        const o = g === 'j' ? 'e' : 'j', b = (r.bank || {})[o];
        if (b && (b.stars > 0 || Object.keys(b.unit || {}).length)) { const q = clean({ ...b, name: o === 'j' ? '中学生' : '小学生', grade: o, color: PCOLORS[2], settings: p.settings }); root.profiles[q.id] = q; }
      }
    } catch (e) {}
  }
  if (Object.keys(root.profiles).length) st = root.profiles[root.active] || root.profiles[Object.keys(root.profiles)[0]];
  else { st = pdef('', 'e'); isNew = true; }
  let reloadForConflict = false;
  function stopConflictingSave() {
    if (reloadForConflict) return;
    reloadForConflict = true;
    window.alert('ほかの画面できろくが変わりました。新しいきろくを開きます。いまの操作は、開き直してからもう一度やってね。');
    location.reload();
  }
  function writeProfile(profile, removedId) {
    if (reloadForConflict) return;
    const latest = readRoot();
    if (migratingLegacy && Object.keys(latest.profiles).length) return stopConflictingSave();
    const changedElsewhere = (id) => JSON.stringify(latest.profiles[id]) !== loadedProfiles.get(id);
    if (changedElsewhere(profile.id) || (removedId && changedElsewhere(removedId))) return stopConflictingSave();
    if (removedId) delete latest.profiles[removedId];
    if (!Object.hasOwn(latest.profiles, profile.id) && Object.keys(latest.profiles).length >= MAXP) return stopConflictingSave();
    // v1からの初回保存では、学年別に分かれていた2人目も引き継ぐ。
    if (!Object.keys(latest.profiles).length) Object.assign(latest.profiles, root.profiles);
    latest.profiles[profile.id] = profile;
    latest.active = profile.id;
    localStorage.setItem(KEY2, JSON.stringify(latest));
    migratingLegacy = false;
    if (removedId) loadedProfiles.delete(removedId);
    loadedProfiles.set(profile.id, JSON.stringify(profile));
    for (const [id, saved] of Object.entries(latest.profiles)) {
      if (loadedProfiles.has(id) || id === st.id) continue;
      loadedProfiles.set(id, JSON.stringify(saved));
      root.profiles[id] = clean(saved);
    }
  }
  function save(removedId) {
    if (isNew || reloadForConflict) return;
    Backgrounds.sync(st);
    root.profiles[st.id] = st;
    root.active = st.id;
    const profile = JSON.parse(JSON.stringify(st));
    const saveNow = () => {
      try { writeProfile(profile, removedId); }
      catch {
        if (!reloadForConflict) {
          reloadForConflict = true;
          window.alert('きろくを保存できませんでした。保存場所を確認するまで、この画面では新しいきろくを残せません。');
        }
      }
    };
    // 同じアドレスの画面どうしで、読み直しと書き込みを一つずつ行う。
    return navigator.locks ? navigator.locks.request(STORAGE_LOCK, saveNow).catch(saveNow) : saveNow();
  }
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
  const note = (c, f, t, d, type, vol) => { const o = c.createOscillator(), g = c.createGain(); o.type = type || 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime((vol || 0.16) * ({ s: 0.5, l: 1.5 }[st.settings.vol] || 1), t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(c.destination); o.start(t); o.stop(t + d + 0.05); };
  const SFX = {
    ok: [[784, 0, .16], [988, .09, .16], [1319, .18, .3]],
    ng: [[330, 0, .22], [262, .16, .34]],
    clear: [[523, 0, .18], [659, .12, .18], [784, .24, .18], [1047, .36, .5], [784, .36, .5]],
    tick: [[880, 0, .06]]
  };
  const quiet = () => st.settings.mode === 'quiet';   // しずかモード：音・振動・BGMを出さない
  const beep = (kind) => {
    if (!st.settings.sound || quiet()) return;
    const c = ctx(); if (!c) return;
    const k = kind === true ? 'ok' : kind === false ? 'ng' : kind, t = c.currentTime;
    (SFX[k] || []).forEach(([f, d, len]) => note(c, f, t + d, len, k === 'ng' ? 'triangle' : k === 'tick' ? 'sine' : 'triangle', k === 'tick' ? 0.07 : 0.17));
  };
  // BGM：テンポ約120の軽いリズム（キック・ハイハット・ベース・メロディ）。設定でオン
  let bgmTimer = null, bgmNext = 0, bgmStep = 0, noiseBuf = null;
  const BGM_STEP = 0.25;
  const CHORDS = [[261.6, 329.6, 392], [220, 261.6, 329.6], [174.6, 220, 261.6], [196, 246.9, 293.7]];
  const BASS = [130.8, 110, 87.3, 98];
  const MEL_GATE = [1, 0, 1, 1, 0, 1, 1, 0], MEL_PICK = [2, 0, 1, 2, 0, 1, 2, 1];
  const bgmKick = (c, t) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12); g.gain.setValueAtTime(0.1, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16); o.connect(g).connect(c.destination); o.start(t); o.stop(t + 0.2); };
  const bgmHat = (c, t, vol) => {
    noiseBuf = noiseBuf || (() => { const b = c.createBuffer(1, Math.floor(c.sampleRate * 0.05), c.sampleRate), d = b.getChannelData(0); for (let k = 0; k < d.length; k++) d[k] = Math.random() * 2 - 1; return b; })();
    const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    src.buffer = noiseBuf; f.type = 'highpass'; f.frequency.value = 6500; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
    src.connect(f).connect(g).connect(c.destination); src.start(t);
  };
  const bgmSchedule = (c, t, n) => {
    const bar = Math.floor(n / 8) % 4, beat = n % 8, chord = CHORDS[bar];
    if (beat === 0 || beat === 4) bgmKick(c, t);
    bgmHat(c, t, beat % 2 ? 0.03 : 0.015);
    if (beat === 0 || beat === 3 || beat === 4 || beat === 6) note(c, BASS[bar], t, 0.22, 'triangle', 0.07);
    if (MEL_GATE[beat]) note(c, chord[MEL_PICK[beat]] * 2, t, 0.2, 'triangle', 0.04);
    if (beat === 0) note(c, chord[0], t, 0.9, 'sine', 0.025);
    if (Party.isParty()) { if (beat === 2 || beat === 6) bgmHat(c, t, 0.05); note(c, chord[beat % 3] * 4, t, 0.1, 'triangle', 0.02); }   // パーティー：スネアとアルペジオを足す
  };
  const bgmStart = () => {
    if (bgmTimer || !st.settings.bgm || quiet()) return;
    const c = ctx(); if (!c) return;
    bgmNext = c.currentTime + 0.08; bgmStep = 0;
    bgmTimer = setInterval(() => {
      const cc = actx; if (!cc || document.hidden) return;
      if (bgmNext < cc.currentTime) bgmNext = cc.currentTime + 0.05;
      while (bgmNext < cc.currentTime + 0.4) { bgmSchedule(cc, bgmNext, bgmStep); bgmNext += Party.isParty() ? BGM_STEP * (1 - Math.min(Party.combo(), 20) * 0.012) : BGM_STEP; bgmStep++; }
    }, 120);
  };
  const bgmStop = () => { clearInterval(bgmTimer); bgmTimer = null; };
  const buzz = (ok) => { if (st.settings.vibe && !quiet() && navigator.vibrate) navigator.vibrate(ok ? 120 : [120, 80, 120]); };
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
  const coinLine = (r) => { const n = J.coinsEarned(st) - r.coinsBefore; return n > 0 ? `<li>🪙 コイン +${n}枚</li>` : ''; };
  function syncVisit() {
    const key = today();
    const previousDay = J.lastVisitBefore(st, key);
    const visited = J.visit(st, key);
    const welcomed = Backgrounds.welcomeBack(st, key, previousDay);
    if (welcomed) welcomeNote = true;
    const missed = J.missedDays(st, key);
    const bridged = Backgrounds.useTickets(st.cover, missed);
    if (bridged) ticketNote = missed.length;
    const souvenirs = Avatar.sync(st);
    if (visited || souvenirs.length || bridged || welcomed) save();
    return key;
  }
  let coverDay = '', ticketNote = 0, welcomeNote = false;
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
    if (run && ['quiz', 'feedback', 'course-quiz'].includes(view) && !document.hidden) run.studyStarted = Date.now();
  }
  // 問題・解説・結果は同じ履歴にまとめ、戻る操作で結果を再計算しない。
  const playViews = new Set(['quiz', 'feedback', 'result', 'course-quiz', 'course-result']);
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
    D.cancelDrag(); stopSpeak(); stopListen(); view = name; viewArg = arg; main.classList.toggle('course-playing', name === 'course-quiz'); window.scrollTo(0, 0);
    ({ home, soc, units, quiz, feedback, result, records, setup, journey, course, exam: examHome, 'soc-old': socLegacy, 'course-reviews': courseReviews, 'course-quiz': courseQuiz, 'course-result': courseResult })[name](arg);
    trackStudy();
    if (name === 'home' && st.tourPending) openTutorial();
  }
  let updatePending = false;
  function go(name, arg) {
    if (name === 'home' && updatePending && !document.querySelector('dialog[open]')) { location.reload(); return; }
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
      ({ profile: profileDialog, outfits: openOutfits, backgrounds: openBackgrounds, transfer: transferDialog, settings })[route.kind](route.arg);
    }
  });

  const header = (cls, title, back, chip, deco, showBack = false) => `<div class="hd ${cls}">${deco || ''}<button class="back${showBack ? ' back-text' : ''}" data-go="${back}" data-history-back aria-label="もどる">${showBack ? '<span aria-hidden="true">‹</span> もどる' : '‹'}</button><span class="ttl">${title}</span>${chip ? `<span class="chip">${esc(chip)}</span>` : ''}</div>`;

  const profilePortrait = (profile, size = '') => {
    const color = PCOLORS.includes(profile.color) ? profile.color : PCOLORS[0];
    return Avatar.portrait(profile.avatar, PROFILE_PALETTE[color].color, size);
  };
  function home() {
    run = null; Party.reset();
    coverDay = syncVisit();
    const activeRoutes = C.routeKeys(st.grade);
    const revN = activeRoutes.reduce((sum, route) => sum + C.reviewItems(st.course, route, today(), st.review).length, 0);
    const reviewInProgress = activeRoutes.some((route) => st.course.active['review-' + route]);
    main.innerHTML = `
      <div class="hero">
        ${Backgrounds.art(st.cover.selected, st.avatar)}
        <span class="cover-spark spark-left" aria-hidden="true">✦</span>
        <span class="cover-spark spark-right" aria-hidden="true">✧</span>
        <button class="who" data-nav="profile" aria-label="プロフィール">${profilePortrait(st)}${esc(st.name || 'なまえ')}<b>▾</b></button>
        <button class="gear" data-nav="settings" aria-label="設定">⚙</button>
        ${Party.tag()}
      </div>
      <div class="stack">
        <button class="pill sci" ${st.grade === 'j' ? 'data-course="j-sci"' : 'data-course="sci"'}><span class="ic">${img('ic_sci')}</span><span class="tx">理科</span><span class="chev">›</span></button>
        <div class="home-subject">
          <button class="pill soc" data-go="soc"><span class="ic">${img('ic_soc')}</span><span class="tx">社会<small>歴史・地理・公民</small></span><span class="chev" aria-hidden="true">›</span></button>
        </div>
        ${st.grade === 'e' ? `<button class="pill math" data-course="math"><span class="ic course-cover-icon" aria-hidden="true">📐</span><span class="tx">算数</span><span class="chev">›</span></button>
        <button class="pill lang" data-course="lang"><span class="ic course-cover-icon" aria-hidden="true">✏️</span><span class="tx">国語</span><span class="chev">›</span></button>
        <button class="pill exam" data-go="exam"><span class="ic course-cover-icon" aria-hidden="true">🎯</span><span class="tx">受験対策<small>算数・社会</small></span><span class="chev">›</span></button>` : `<button class="pill math" disabled style="opacity:.6"><span class="ic course-cover-icon" aria-hidden="true">📐</span><span class="tx">数学<small>じゅんび中</small></span></button>
        <button class="pill lang" disabled style="opacity:.6"><span class="ic course-cover-icon" aria-hidden="true">✏️</span><span class="tx">国語<small>じゅんび中</small></span></button>
        <button class="pill exam" data-go="exam"><span class="ic course-cover-icon" aria-hidden="true">🎯</span><span class="tx">受験対策<small>算数・社会</small></span><span class="chev">›</span></button>`}
      </div>
      <div class="mini">
        <button class="pill k" data-go="records"><span class="ic">${img('ic_kiroku')}</span><span class="tx">きろく</span></button>
        <button class="pill f" data-review ${revN || reviewInProgress ? '' : 'disabled style="opacity:.6"'}><span class="ic">${img('ic_fuku')}</span><span class="tx">復習${revN ? '' : ''}</span></button>
      </div>
      ${J.home(st, coverDay, Avatar.collection(st.avatar), Backgrounds.balance(st.cover), homeStreak())}
      <div class="foot"><span>集めた星 ★ ${st.stars}</span>${revN ? `<span>復習 ${revN}問</span>` : ''}<button class="link" data-tour-open>はじめてガイド</button><a href="guide.html">遊び方</a><a href="credits.html">画像の出典</a></div>`;
  }

  function homeStreak() {
    const note = ticketNote ? `<p class="streak-note streak-used"><img class="omamori-icon" src="img/omamori_ticket.png" alt="" width="64" height="64"> おまもりを${ticketNote}まい使って、連続記録をつないだよ！</p>` : '';
    const welcome = welcomeNote ? '<p class="streak-note streak-used">🍃 おかえり！ また会えてうれしいな。コインを1枚プレゼント。</p>' : '';
    return welcome + Backgrounds.streakRow(st, coverDay) + note;
  }
  function applyAvatar(outfit, scarf) {
    Object.assign(st.avatar, { outfit, scarf });
    save();
    const badge = $('.who .haniwa-portrait');
    if (badge) badge.outerHTML = profilePortrait(st);
    const cover = $('.hero-art .portrait-cover');
    if (cover) cover.outerHTML = Avatar.portrait(st.avatar, '', 'portrait-cover');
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
    const areas = st.grade === 'j'
      ? [['j-his', '年表から時代をたどる'], ['j-geo', '地図と世界・日本のくらし'], ['j-civ', '政治・経済とわたしたち']]
      : [['his', '年表から時代をたどる'], ['geo', '地図とくらし・政治']];
    main.innerHTML = `${header('soc', '📖 社会', 'home', '', img('hd2', 'deco'), true)}
      <div class="list course-social">${areas.map(([route, subtitle]) => {
        const subject = courseOf(route);
        return `<button class="row hi" data-course="${route}"><span class="ic" aria-hidden="true">${subject.icon}</span><span class="nm">${subject.name}<small>${subtitle}</small></span><span class="chev">›</span></button>`;
      }).join('')}${st.grade === 'j' ? '<button class="tool course-legacy" data-go="soc-old">これまでの社会ドリル</button>' : ''}</div>`;
  }
  function socLegacy() {
    run = null;
    const resumeLabel = st.grade === 'j' ? contLabel() : '';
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
    main.innerHTML = `${header('soc', '📖 社会', 'home', '', st.grade === 'j' && socTab === 'his' ? '' : img('hd2', 'deco'))}${tabs}<div class="list">${resumeLabel ? `<button class="tool" data-cont>つづきから　${esc(resumeLabel)}</button>` : ''}${body}</div>`;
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
    Party.reset();
    run = { s, mode, items, i: 0, ok: 0, starsGot: 0, wrong: [], missed: [], locked: false, order: [], unitId: unitId || null, retry: false, last: null,
      studyStarted: null, outfitsEarned: [], trophiesBefore: J.earned(st), coinsBefore: J.coinsEarned(st), questBefore: { key, earned: J.hasSeal(st.journey[key]) } };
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
    const options = q.diagram
      ? D.diagrams[q.diagram].label + '。札は、' + D.diagrams[q.diagram].tiles.map(([, label]) => label).join('、') + '。'
      : q.num ? '' : run.order.map((o, k) => `${k + 1}番、${q.c[o]}。`).join('');
    speak(q.q + '。' + options);
  }

  function pick(k) {
    if (view === 'course-quiz' && run && !run.locked && Number.isInteger(run.order[k])) {
      const chosenButton = $('[data-pick="' + k + '"]');
      chosenButton.classList.add('is-chosen');
      run.chosenText = run.items[run.i].c[run.order[k]];
      if (run.order[k] !== run.items[run.i].a) chosenButton.classList.add('is-wrong');
      return courseAnswer(run.order[k] === run.items[run.i].a);
    }
    if (!run || run.locked || view !== 'quiz') return;
    run.locked = true; stopListen(); stopSpeak();
    const q = run.items[run.i], chosen = run.order[k], ok = chosen === q.a;
    buzz(ok); beep(ok); Party.answer(ok, run.retry);
    const outfit = ok ? Avatar.correct(st.avatar, q.id) : '';
    if (outfit) run.outfitsEarned.push(outfit);
    if (!run.retry) {
      J.answer(st, today(), ok, run.s);
      if (ok) {
        run.ok++; run.starsGot++; st.stars++; st.review = st.review.filter((id) => id !== q.id);
        if (q.era) { const f = G().flatMap((g) => g.units).filter((u) => u.ids.includes(q.id)); f.forEach((u) => { const e = st.unit[u.id] = st.unit[u.id] || { right: [], pass: false }; if (!e.right.includes(q.id)) e.right.push(q.id); }); }
      } else { run.wrong.push(q.id); run.missed.push({ num: run.i + 1, q, yours: q.c[chosen], correct: q.c[q.a] }); if (!st.review.includes(q.id)) st.review.push(q.id); }
    }
    if (!run.retry || outfit) save();
    run.last = { q, ok, retried: run.retry, chosen: q.c[chosen] };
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
      <div class="say">${ok ? '' : `<b>まちがい。あなたの答えは「${esc(run.last.chosen)}」。<br>正解は ${esc(ans)} だよ。</b><br>`}${esc(q.e)}</div>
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
    const rewards = `${questReward ? '<li>★ クエストシールをゲット！</li>' : ''}${coinLine(r)}${newTrophies.map((name) => `<li>🏆 ${name} をゲット！</li>`).join('')}${r.outfitsEarned.map((key) => `<li>🎁 ${Avatar.looks[key].place}のおみやげ　<button class="link" data-outfit-open="${key}">${Avatar.looks[key].name}を着てみる</button></li>`).join('')}`;
    const revN = st.review.filter((id) => byId[id] && inGrade(byId[id])).length;
    const toList = r.mode === 'unit' ? `<button class="go y" data-group="${findUnit(r.unitId).g.key}">単元いちらん</button>` : r.mode === 'weak' || r.mode === 'hmix' || r.mode === 'gmix' || (r.mode === 'stage' && r.s === 'soc') ? '<button class="go y" data-go="soc">社会へ</button>' : '';
    main.innerHTML = `<div class="res">
      <div class="big-img">${perfect ? img('h_burst') : img(r.ok >= n / 2 ? 'h_happy' : 'h_wave', '', '')}</div>
      <h2>${perfect ? '✨ ぜんぶ せいかい！ ✨' : '結果'}</h2>
      <div class="paper"><div class="metrics"><div><b>${r.ok} / ${n}</b><small>正解</small></div><div><b>★ ${r.starsGot}</b><small>今回の星</small></div><div><b>★ ${st.stars}</b><small>ぜんぶの星</small></div></div></div>
      <div class="note">${msg}</div>
      ${rewards ? `<ul class="result-rewards" aria-label="今回のごほうび">${rewards}</ul>` : ''}
      <div class="acts">${again}${revN ? `<button class="go y" data-review>復習 ${revN}問</button>` : ''}${toList}<button class="go y" data-go="home">表紙へ</button>${Party.bonusBtn(perfect)}</div>
      ${missedReviewHtml(r.missed)}</div>`;
    beep(r.ok >= Math.ceil(n * 0.75) ? 'clear' : 'ng');
    Party.finale(perfect);
  }

  // ---- 単元と駅 ----
  const courseOf = (route) => C.subjects[route];
  const routeBack = (route) => courseOf(route).exam ? 'exam' : courseOf(route).s === 'soc' ? 'soc' : 'home';
  const timelineHtml = (junior) => `<ol class="history-timeline">${(junior ? C.juniorTimeline : C.timeline).map(([era, line]) => `<li><b>${era}</b><span>${line}</span></li>`).join('')}</ol>`;
  const stationButton = (station, next) => {
    const state = st.course.active[station.id] && !st.course.active[station.id].finalized ? 'とちゅう'
      : station.route.startsWith('exam-') ? (st.course.passed[station.id] ? '到着' : st.course.completed[station.id] ? 'もう一度' : station === next ? 'つぎの駅' : '')
      : st.course.completed[station.id] ? '到着' : station === next ? 'つぎの駅' : '';
    return `<li><button class="station-stop" data-station="${station.id}" ${station === next ? 'aria-current="step"' : ''}><span class="station-dot" aria-hidden="true">${state === '到着' ? '✓' : '●'}</span><span>${esc(station.title)}</span>${state ? `<small>${state}</small>` : ''}</button></li>`;
  };
  function courseReviews() {
    main.innerHTML = `${header('soc', '復習', 'home', '', '', true)}
      <div class="list course-social">${C.routeKeys(st.grade).map((route) => {
        const subject = courseOf(route);
        const n = C.reviewItems(st.course, route, today(), st.review).length;
        const pending = st.course.active['review-' + route];
        return `<button class="row hi" data-course="${route}" ${n || pending ? '' : 'disabled'}><span class="ic" aria-hidden="true">${subject.icon}</span><span class="nm">${subject.name}<small>${pending ? 'とちゅうの復習' : `${n}問`}</small></span><span class="chev">›</span></button>`;
      }).join('')}</div>`;
  }
  function examHome() {
    main.innerHTML = `${header('math', '🎯 受験対策', 'home', '', '', true)}
      <div class="list course-social"><p class="exam-note">せまい「駅」に分けて、まちがえたところは新しい数字で何度でも練習できます。合格（4問中3問）で次へ進みます。</p>${['exam-math', 'exam-soc'].map((route) => {
        const subject = courseOf(route), list = C.routes[route];
        const passed = list.filter((station) => st.course.passed[station.id]).length;
        return `<button class="row hi" data-course="${route}"><span class="ic" aria-hidden="true">${subject.icon}</span><span class="nm">${subject.name}<small>${passed} / ${list.length}駅 できた</small></span><span class="chev">›</span></button>`;
      }).join('')}</div>`;
  }
  function course(route) {
    const subject = courseOf(route);
    const junior = subject.grade === 'j';
    const historyRoute = route === 'his' || route === 'j-his';
    const sawTimeline = junior ? st.course.juniorTimeline : st.course.timeline;
    const next = C.nextStation(st.course, route);
    const reviewIds = C.reviewItems(st.course, route, today(), st.review);
    const due = reviewIds.length;
    const activeReview = st.course.active['review-' + route];
    const groups = C.units[route].map((unit, i, all) => {
      const count = unit.stations.filter((station) => (subject.exam ? st.course.passed : st.course.completed)[station.id]).length;
      const label = unit.unitNames.length > 1 ? unit.unitNames.join('・') : '';
      const yearHeading = unit.year && all[i - 1]?.year !== unit.year
        ? `<h2 id="course-year-${unit.year}" class="course-year" tabindex="-1">中学${unit.year}年</h2>` : '';
      return `${yearHeading}<details class="course-unit" ${unit === (next?.unit || C.units[route][0]) ? 'open' : ''}>
        <summary><span>${esc(unit.title)}${label ? `<small>${esc(label)}</small>` : ''}</span><b>${count}/${unit.stations.length}駅</b></summary>
        <ol>${unit.stations.map((station) => stationButton(station, next)).join('')}</ol></details>`;
    }).join('');
    main.innerHTML = `${header(subject.s, `${subject.icon} ${subject.name}`, routeBack(route), '', '', true)}
      <div class="course-page">
        ${historyRoute && !sawTimeline ? `<section class="course-intro"><h2>歴史の流れを見よう</h2>${timelineHtml(junior)}</section>` : ''}
        <button class="course-resume go" data-course-resume="${route}"><span>${next ? 'つづきから' : 'はじめから'}</span><small>${esc(junior ? (next || C.routes[route][0]).unit.title : next?.title || C.routes[route][0].title)}</small></button>
        <div class="course-links"><a href="#course-units">単元をえらぶ</a>
          <button class="link" data-course-review="${route}" ${due || activeReview ? '' : 'disabled'}>${activeReview ? '復習のつづき' : `復習${due ? ` ${due}問` : ''}`}</button></div>
        ${due > 1 && !activeReview ? `<details class="course-intro course-review-list"><summary>復習する問題をえらぶ</summary><ul>${reviewIds.map((id) => `<li><button data-course-review="${route}" data-review-item="${id}">${esc(C.bank[id].q)}</button></li>`).join('')}</ul></details>` : ''}
        ${historyRoute && sawTimeline ? `<details class="course-intro"><summary>歴史の年表</summary>${timelineHtml(junior)}</details>` : ''}
        ${route === 'j-sci' ? `<nav class="course-years" aria-label="学年をえらぶ">${[1, 2, 3].map((year) => `<a class="tool" href="#course-year-${year}">中${year}</a>`).join('')}</nav>` : ''}
        <section id="course-units" aria-label="単元と駅">${groups}</section>
        ${C.sourceUnits[route].length ? `<details class="course-intro course-review-list"><summary>教材の単元名で探す</summary><ul>${C.sourceUnits[route].map((unit) => {
          const station = unit.stations.find((entry) => !st.course.completed[entry.id]) || unit.stations[0];
          return `<li><button data-source-station="${station.id}">${esc(unit.name)}<small> › ${esc(station.title)}</small></button></li>`;
        }).join('')}</ul></details>` : ''}
        ${historyRoute || route === 'j-geo' || route === 'j-civ' ? '<button class="tool course-legacy" data-go="soc-old">これまでの社会ドリル</button>' : subject.s === 'sci' || route === 'geo'
          ? `<button class="tool course-legacy" data-start="${subject.s}">これまでのステップ学習</button>${route === 'geo' ? '<button class="tool course-legacy" data-gmix>おまかせ</button>' : ''}` : ''}
      </div>`;
    // URLのフラグメントをアプリ内の履歴に追加しない。
    for (const link of main.querySelectorAll('a[href^="#course-"]')) {
      link.onclick = (event) => {
        event.preventDefault();
        const target = $(link.hash);
        const focusable = target.querySelector('summary') || target;
        focusable.focus({ preventScroll: true });
        target.scrollIntoView({ block: 'start' });
      };
    }
  }

  async function startCourse(route, station, review = false, reviewItem) {
    if (!C.routeKeys(st.grade).includes(route)) return;
    const progress = st.course;
    const key = review ? 'review-' + route : station.id;
    const day = today();
    const available = review && !progress.active[key] ? C.reviewItems(progress, route, day, st.review) : null;
    const items = available?.includes(reviewItem) ? [reviewItem] : available?.slice(0, 3);
    if (items && !items.length) return;
    flushStudy();
    const session = review
      ? (progress.active[key] ||= { items, answers: [], finalized: false })
      : C.prepare(progress, station, day);
    for (let i = session.answers.length; i < session.items.length; i++) {
      const id = session.items[i];
      if (!station?.items.includes(id)) session.items[i] = C.reviewQuestion(progress, C.bank[id].concept || id, day);
    }
    if (station) progress.last[route] = station.id;
    if (route === 'his') progress.timeline = true;
    if (route === 'j-his') progress.juniorTimeline = true;
    const subject = courseOf(route);
    Party.reset();
    run = {
      course: { route, station, session, key, review }, s: subject.s,
      items: session.items.map((id) => C.bank[id]), i: session.answers.length,
      ok: session.answers.filter((a) => a.ok).length,
      studyStarted: null, outfitsEarned: [], trophiesBefore: J.earned(st),
      coinsBefore: J.coinsEarned(st), questBefore: { key: day, earned: J.hasSeal(st.journey[day]) }
    };
    const started = run;
    await save();
    if (run === started && !reloadForConflict) go(run.i === run.items.length ? 'course-result' : 'course-quiz');
  }

  const courseHint = (q) => C.questionHint(q) || {
    soc: q.era || (q.unit >= 8 && q.unit <= 20) ? '答えの候補を、できごとの時代や当時のくらしに結びつけてみよう。'
      : '問題に出てくる場所や、何のためのしくみかに注目しよう。',
    sci: '何が変わって、何が変わらないか、問題の場面を思いうかべよう。',
    math: 'わかっている数と、答えの単位をいっしょに見直そう。',
    lang: '答えの前後にある言葉を、もう一度つないで読もう。'
  }[q.s];
  const courseChoices = (q) => run.order.map((o, k) => `<button class="ch c${k}" data-pick="${k}"><b>${k + 1}</b><span>${esc(q.c[o])}</span></button>`).join('');
  const colBoard = () => `<div class="col-play${st.settings.memoSide === 'left' ? ' memo-left' : ''}">
      <div class="col-chips" data-col-chips></div>
      <div class="col-board" data-col-board></div>
      <button class="col-check" data-colcheck hidden>答え合わせ</button>
      <p class="col-hint" data-col-hint aria-live="polite"></p>
      <div class="col-pad">${[1, 2, 3, 4, 5, '⌫', 6, 7, 8, 9, 0].map((k) => `<button class="num-key${k === '⌫' ? ' bs' : ''}" data-colkey="${k}" aria-label="${k === '⌫' ? '1つ消す' : k}">${k}</button>`).join('')}</div>
      <div class="col-memo"><span class="col-memo-label">✏️ メモ（指でかけるよ）</span><span class="col-memo-btns"><button class="col-memo-side" data-memoside>⇆ 左右</button><button class="col-memo-clear" data-memoclear>消す</button></span><canvas data-memo aria-label="計算メモ"></canvas></div></div>`;
  function memoInit(keep) {
    const cv = $('[data-memo]');
    if (!cv) return;
    const dpr = window.devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
    if (cv.dataset.w && (Math.abs(w - Number(cv.dataset.w)) < 2 && Math.abs(h - Number(cv.dataset.h)) < 2)) return;
    let snap = null;
    if (keep && cv.width) { snap = document.createElement('canvas'); snap.width = cv.width; snap.height = cv.height; snap.getContext('2d').drawImage(cv, 0, 0); }
    const oldW = Number(cv.dataset.w) || w, oldH = Number(cv.dataset.h) || h;
    cv.dataset.w = w; cv.dataset.h = h;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    const g = cv.getContext('2d');
    if (snap) g.drawImage(snap, 0, 0, snap.width, snap.height, 0, 0, Math.min(oldW, cv.width / dpr), Math.min(oldH, cv.height / dpr));
    g.scale(dpr, dpr); g.lineWidth = 3; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = '#5b4333';
    if (cv.dataset.bound) return;
    cv.dataset.bound = '1';
    let drawing = false, last = null;
    const pos = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    cv.addEventListener('pointerdown', (e) => { drawing = true; last = pos(e); cv.setPointerCapture(e.pointerId); g.beginPath(); g.moveTo(...last); g.lineTo(last[0] + .1, last[1]); g.stroke(); e.preventDefault(); });
    cv.addEventListener('pointermove', (e) => { if (!drawing) return; const p = pos(e); g.beginPath(); g.moveTo(...last); g.lineTo(...p); g.stroke(); last = p; e.preventDefault(); });
    const end = () => { drawing = false; };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    $('[data-memoclear]').addEventListener('click', () => g.clearRect(0, 0, cv.width, cv.height));
    }
  window.addEventListener('resize', () => { if (document.querySelector('[data-memo]')) setTimeout(() => memoInit(true), 150); });
  const clock = (ms) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;
  setInterval(() => { const el = document.querySelector('[data-col-time]'); if (el && run?.t0 && view === 'course-quiz') el.textContent = clock(Date.now() - run.t0); }, 1000);
  const colAuto = () => st.settings.colAuto !== false;
  const colEmpty = (c) => c.q.steps.map((_, k) => k).filter((k) => c.vals[k] === undefined || c.vals[k] === '');
  const colComplete = (c) => !colEmpty(c).length && (!c.q.point || c.gap !== null);
  function colPos(g) {
    const pos = [];
    g.rows.forEach((row, r) => row.forEach((cell, c) => { if (cell.k !== undefined) pos[cell.k] = { r, c }; }));
    return pos;
  }
  function colIsRtlFin(g, fk) {
    if (fk.length <= 1) return false;
    const pos = colPos(g), r0 = pos[fk[0]]?.r;
    return fk.every((k, i) => pos[k]?.r === r0 && (i === 0 || pos[fk[i - 1]].c > pos[k].c));
  }
  function colUserAnswer(c) {
    const g = c.q, pos = colPos(g), fin = g.fin || g.steps.map((_, k) => k);
    const cells = fin.map((k) => ({ k, ...pos[k] })).filter((x) => x.r !== undefined);
    const rows = [...new Set(cells.map((x) => x.r))].sort((a, b) => a - b);
    if (rows.length === 2) {
      const top = cells.filter((x) => x.r === rows[0]).sort((a, b) => a.c - b.c).map((x) => c.vals[x.k] ?? '□').join('');
      const bot = cells.filter((x) => x.r === rows[1]).sort((a, b) => a.c - b.c).map((x) => c.vals[x.k] ?? '□').join('');
      return `${top}/${bot}`;
    }
    cells.sort((a, b) => a.r - b.r || a.c - b.c);
    const digits = cells.map((x) => c.vals[x.k] ?? '□').join('');
    if (g.point && c.gap !== null) return digits.slice(0, c.gap) + '.' + digits.slice(c.gap);
    return digits;
  }
  function colStart(q) { memoInit(); run.col = { q: q.col, sel: 0, dir: 1, hint: false, vals: [], status: [], miss: 0, done: false, gap: null, dp: null, dpWrong: false }; colDraw(); }
  function colPointInfo(c) {
    const P = c.q.point;
    if (!P) return;
    c.pointCols = []; c.q.rows[P.row].forEach((cell, ci) => { if (cell.k !== undefined) c.pointCols.push(ci); });
    c.gapAns = c.pointCols.length - P.dec;
    c.dp = c.gap !== null && c.gap < c.pointCols.length ? { r: P.row, c: c.pointCols[c.gap] } : null;
  }
  function colDraw(msg) {
    colPointInfo(run.col);
    const c = run.col, step = c.q.steps[c.sel], empty = colEmpty(c), complete = colComplete(c);
    const board = $('[data-col-board]');
    board.querySelector('.cg')?.remove();
    board.querySelectorAll('.cg-gap').forEach((g) => g.remove());
    board.insertAdjacentHTML('afterbegin', window.PD_COL.render(c.q, c));
    const left = empty.length + (c.q.point && c.gap === null ? 1 : 0);
    const pointNeeded = c.q.point && c.gap === null && !c.done;
    const text = c.done ? '' : pointNeeded && !empty.length ? c.q.point.hint : complete && !colAuto() ? '全部入ったよ。「答え合わせ」を押そう！' : step ? step.hint : '';
    const showText = c.hint || (complete && !colAuto());
    $('[data-col-hint]').innerHTML = c.done ? '' : `${showText ? `<b>${esc(text)}</b>` : text ? '<button class="col-hintbtn" data-colhint>💡 ヒント</button>' : '<b></b>'}${pointNeeded ? '<span class="dp-chip" data-dpchip aria-label="小数点">．</span>' : left ? `<span class="col-left">あと${left}けた</span>` : ''}`;
    if (c.q.point && !c.done) colGaps();
    const btn = $('[data-colcheck]');
    btn.hidden = colAuto() || c.done;
    btn.disabled = !complete;
    btn.classList.toggle('ready', complete);
    $('[data-col-chips]').innerHTML = `<span class="col-mascot${msg === 'ok' ? ' hop' : ''}">${img('avatar_plain')}</span>${c.q.point ? `<span class="col-expr">${esc(run.items[run.i].q)}</span>` : ''}<span>正解 <b>${run.ok}</b>/${run.items.length}</span><span>おしい <b>${run.stat.miss}</b></span><span>コンボ <b>${run.stat.combo}</b></span><span>★ <b>${run.stat.pts}</b></span><span class="col-timer">⏱ <b data-col-time>${clock(Date.now() - (run.t0 || Date.now()))}</b></span>`;
    board.querySelector('.col-mode')?.remove();
    board.insertAdjacentHTML('beforeend', `<button class="col-mode" data-colmode>判定：${colAuto() ? '自動' : 'ボタン'} ⇄</button>`);
  }
  function colGaps() {
    const c = run.col, board = $('[data-col-board]'), cg = board.querySelector('.cg'), P = c.q.point;
    const cols = c.pointCols, idle = colEmpty(c).length > 0;
    const cells = [...cg.children], br = board.getBoundingClientRect();
    const start = c.gapAns === 0 ? 0 : 1;
    for (let i = start; i < cols.length; i++) {
      const cell = cells[P.row * c.q.cols + cols[i]], r = cell.getBoundingClientRect();
      const el = document.createElement('button');
      el.className = 'cg-gap' + (idle ? ' cg-gap-idle' : ''); el.dataset.gap = i; el.setAttribute('aria-label', `${i}番目のすき間`);
      el.style.cssText = `left:${r.left - br.left - 11}px;top:${r.top - br.top}px;height:${r.height}px`;
      board.appendChild(el);
    }
  }
  function colPlace(i) {
    if (view !== 'course-quiz' || !run?.col || run.locked || run.col.done || i === undefined) return;
    const c = run.col;
    c.gap = i; c.hint = false; beep('tick');
    colDraw();
    if (colAuto() && colComplete(c)) colJudge();
  }
  function colSelect(k) {
    if (view !== 'course-quiz' || !run?.col || run.locked || run.col.done) return;
    const c = run.col, pos = colPos(c.q);
    // 右→左の行で左側のマスを選んだときは、右どなりが空なら左→右へ順に進める
    const rtlLeft = k > 0 && pos[k] && pos[k - 1] && pos[k].r === pos[k - 1].r && pos[k - 1].c > pos[k].c && (c.vals[k - 1] === undefined || c.vals[k - 1] === '');
    c.sel = k; c.dir = rtlLeft ? -1 : 1; c.hint = false; colDraw();
  }
  function colSet(k, ch) {
    if (view !== 'course-quiz' || !run?.col || run.locked || run.col.done || k === undefined) return;
    const c = run.col;
    c.vals[k] = ch; c.sel = k; c.hint = false;
    const empty = colEmpty(c);
    let after;
    if (c.dir === -1) {
      const pos = colPos(c.q), row = pos[k]?.r;
      const rightEmpty = empty.filter((x) => x < k && pos[x]?.r === row);
      if (rightEmpty.length) after = rightEmpty[rightEmpty.length - 1];
      else { c.dir = 1; after = empty.find((x) => x > k) ?? empty[0]; }
    } else {
      after = empty.find((x) => x > k) ?? empty[0];
    }
    if (after !== undefined) c.sel = after;
    beep('tick'); buzz(true);
    colDraw();
    if (colAuto() && colComplete(c)) colJudge();
  }
  function colInput(ch) {
    if (view !== 'course-quiz' || !run?.col || run.locked || run.col.done) return;
    const c = run.col;
    if (ch === '⌫') { c.vals[c.sel] = undefined; colDraw(); return; }
    colSet(c.sel, String(ch));
  }
  // 答え合わせ：最終の答え（答えの行・商・小数点）が合っていれば ○。途中のマスのまちがいは赤く見せるだけ。
  function colJudge() {
    const c = run.col;
    if (!c || c.done || run.locked || !colComplete(c)) return;
    c.done = true;
    const fin = new Set(c.q.fin || c.q.steps.map((_, k) => k));
    // 右→左の答え行を、読む順（左から）に入れてしまった場合も正解にする
    const fk = [...fin].sort((x, y) => x - y);
    if (colIsRtlFin(c.q, fk) && fk.some((k) => c.vals[k] !== c.q.steps[k].ans) && fk.every((k, i) => c.vals[k] === c.q.steps[fk[fk.length - 1 - i]].ans)) fk.forEach((k) => { c.vals[k] = c.q.steps[k].ans; });
    run.chosenText = colUserAnswer(c);
    let finalOk = true, wrong = 0;
    c.q.steps.forEach((s, k) => {
      if (c.vals[k] === s.ans) { c.status[k] = 'ok'; run.stat.combo++; run.stat.pts += 10 * Math.min(run.stat.combo, 10); }
      else { c.status[k] = 'miss'; wrong++; run.stat.combo = 0; if (fin.has(k)) finalOk = false; }
    });
    if (c.q.point && c.gap !== c.gapAns) { finalOk = false; wrong++; c.dpWrong = true; run.stat.combo = 0; }
    run.stat.miss += wrong ? 1 : 0;
    c.sel = -1;
    c.miss = finalOk ? 0 : 1;
    beep(finalOk ? 'ok' : false);
    colDraw(finalOk ? 'ok' : '');
    colMark(finalOk);
    if (finalOk) colPop('', true);
    courseAnswer(finalOk);
  }
  // 数字キーをマスにドラッグして入れる
  function colKeyDrag(ev) {
    const key = ev.target.closest('[data-colkey]');
    if (!key || !run?.col || run.col.done || key.dataset.colkey === '⌫') return;
    const x0 = ev.clientX, y0 = ev.clientY, ch = key.dataset.colkey;
    let fl = null;
    const cellAt = (x, y) => document.elementsFromPoint(x, y).map((e) => e.closest?.('[data-cell]')).find(Boolean) || null;
    const mv = (e) => {
      if (!fl && Math.hypot(e.clientX - x0, e.clientY - y0) > 10) { fl = document.createElement('div'); fl.className = 'dp-float'; fl.textContent = ch; document.body.appendChild(fl); }
      if (!fl) return;
      fl.style.left = e.clientX + 'px'; fl.style.top = e.clientY + 'px';
      const t = cellAt(e.clientX, e.clientY);
      document.querySelectorAll('.cg-c.hot').forEach((n) => n.classList.remove('hot'));
      t?.classList.add('hot');
    };
    const up = (e) => {
      window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
      document.querySelectorAll('.cg-c.hot').forEach((n) => n.classList.remove('hot'));
      if (!fl) return;
      fl.remove(); window.__keyDragAt = Date.now(); window.__keyDragKey = ch;
      const t = e.type === 'pointerup' ? cellAt(e.clientX, e.clientY) : null;
      if (t) colSet(Number(t.dataset.cell), ch);
    };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  }
  function colDrag(ev) {
    const chip = ev.target.closest('[data-dpchip]');
    if (!chip || !run?.col) return;
    ev.preventDefault();
    const board = $('[data-col-board]');
    board?.classList.add('dragging-dp');
    const fl = document.createElement('div');
    fl.className = 'dp-float'; fl.textContent = '．';
    document.body.appendChild(fl);
    const nearest = (x, y) => {
      let best = null, bd = 1e9;
      document.querySelectorAll('.cg-gap').forEach((g) => { const r = g.getBoundingClientRect(), dx = x - (r.left + r.width / 2), dy = y - (r.top + r.height / 2), d = Math.hypot(dx, dy * 0.6); if (d < bd) { bd = d; best = g; } });
      return bd < 44 ? best : null;
    };
    const mv = (e) => {
      fl.style.left = e.clientX + 'px'; fl.style.top = e.clientY + 'px';
      const n = nearest(e.clientX, e.clientY);
      document.querySelectorAll('.cg-gap').forEach((g) => g.classList.toggle('hot', g === n));
    };
    const up = (e) => {
      window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
      board?.classList.remove('dragging-dp');
      const n = nearest(e.clientX, e.clientY); fl.remove();
      window.__dpAt = Date.now();
      if (n && e.type === 'pointerup') colPlace(Number(n.dataset.gap));
      else document.querySelectorAll('.cg-gap').forEach((g) => g.classList.remove('hot'));
    };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    mv(ev);
  }
  function colMark(ok) {
    const board = $('[data-col-board]');
    if (!board) return;
    const el = document.createElement('span');
    el.className = `cg-mark ${ok ? 'ok' : 'ng'}`;
    el.textContent = ok ? '○' : '×';
    board.appendChild(el);
  }
  function colPop(text, big) {
    if (!st.settings.motion) return;
    const board = $('[data-col-board]');
    if (!board) return;
    const items = big ? ['✨', '🌟', '⭐', '✨', '🌟', '💫'] : [text];
    items.forEach((t, k) => {
      const el = document.createElement('span');
      el.className = big ? 'cg-burst' : 'cg-pop';
      el.textContent = t;
      if (big) el.style.cssText = `--dx:${(k - 2.5) * 46}px;--dy:${-30 - (k % 3) * 28}px;animation-delay:${k * 0.04}s`;
      board.appendChild(el);
      setTimeout(() => el.remove(), 1000);
    });
  }
  const numText = (q, value) => value ? `${value}${q.u || ''}` : '□';
  const numPad = (q) => `<div class="num-entry" data-num-entry>
      <div class="num-display" id="numval" aria-live="polite"><span>□</span></div>
      <div class="num-pad" role="group" aria-label="数字キー">${['7', '8', '9', '4', '5', '6', '1', '2', '3', q.frac ? '/' : '.', '0', '⌫'].map((k) => `<button class="num-key" data-num="${k}" aria-label="${k === '⌫' ? '1つ消す' : k === '/' ? '分数の線' : k === '.' ? '小数点' : k}">${k}</button>`).join('')}</div></div>`;
  function numInput(key) {
    if (view !== 'course-quiz' || run.locked || !run.items[run.i].num) return;
    if (key === '⌫') run.num = run.num.slice(0, -1);
    else if (run.num.length < 9 && !(key === '.' && run.num.includes('.')) && !(key === '/' && (run.num.includes('/') || !run.num))) run.num += key;
    $('#numval').innerHTML = `<span>${esc(run.num || '□')}</span>`;
    $('[data-course-submit]').disabled = !run.num || run.num.endsWith('/') || run.num.endsWith('.');
  }
  const numValue = (text) => {
    if (text.includes('/')) { const [a, b] = text.split('/').map(Number); return b ? { v: a / b, a, b } : null; }
    const v = Number(text);
    return Number.isFinite(v) ? { v } : null;
  };
  function numCorrect(q, text) {
    const got = numValue(text), want = numValue(q.ans);
    const tol = got?.b && want?.b ? 1e-9 : 0.001;
    if (!got || !want || Math.abs(got.v - want.v) >= tol) return false;
    if (got.b) { const g = (x, y) => (y ? g(y, x % y) : x); if (g(got.a, got.b) !== 1) return false; }
    return true;
  }
  function submitNum() {
    if (view !== 'course-quiz' || run.locked) return;
    const q = run.items[run.i];
    if (!q.num || !run.num) return;
    run.chosenText = run.num;
    $('#numval').classList.add(numCorrect(q, run.num) ? 'is-right' : 'is-wrong');
    return courseAnswer(numCorrect(q, run.num));
  }
  function courseQuiz() {
    const q = run.items[run.i];
    const { route, station, review } = run.course;
    const subject = courseOf(route);
    run.locked = false;
    run.t0 ||= Date.now();
    run.retry = false;
    run.revealPending = false;
    run.order = q.diagram || q.num || q.col ? [] : shuffle([0, 1, 2]);
    run.stat ||= { combo: 0, pts: 0, miss: 0 };
    run.num = '';
    run.chosenText = '';
    run.position = q.diagram ? { order: shuffle(D.diagrams[q.diagram].tiles.map(([id]) => id)), placed: {}, fixed: [], wrong: [], selected: '' } : null;
    const count = run.items.length;
    const intro = !review && run.i === 0 ? station.intro : '';
    const illustration = q.svg ? `<div class="course-q-figure" role="img" aria-label="${esc(q.alt || '図')}">${q.svg}</div>` : q.img ? `<img class="course-q-image" src="${esc(q.img)}" alt="${esc(q.imgAlt || '')}">` : (D.hints[q.figure] || '');
    const tip = !q.exam && (q.concept || (!review && !station.items.includes(q.id))) ? '<span class="recall-chip">思い出そう</span>' : '';
    main.innerHTML = `${header(subject.s, `${subject.icon} ${subject.name}`, 'home', '', '', true)}
      <div class="course-quiz">
        <div class="course-progress">
          <div><strong>${esc(review ? '復習' : courseOf(route).grade === 'j' ? station.unit.title : station.title)}</strong><span>${run.i + 1} / ${count}</span></div>
          <div class="footpath" aria-hidden="true" style="--spots:${count + 1}">
            ${Array.from({ length: count + 1 }, (_, k) => `<i class="${k <= run.i ? 'on' : ''}" style="--spot:${k + 1}"></i>`).join('')}
            <div class="walker" style="--spot:${run.i + 1}">${img('avatar_plain')}</div>
          </div>
        </div>
        ${intro ? `<details class="course-intro-tip" ${(route === 'his' || route === 'j-his') ? 'open' : ''}><summary>駅の案内</summary><p>${esc(intro)}</p></details>` : ''}
        <div class="course-question${q.col ? ' col-q' : ''}">${tip}${illustration}<h2 id="qtext" tabindex="-1" class="${q.col ? 'sr-only' : q.drill ? 'drill-q' : ''}">${q.drill && !q.col ? esc(q.q).replace(/(\d+)\/(\d+)/g, '<span class="frac"><span>$1</span><span>$2</span></span>') : esc(q.q)}</h2>${q.note ? `<p class="drill-note">${esc(q.note)}</p>` : ''}</div>
        ${q.diagram ? D.markup(q.diagram, run.position, esc) : q.col ? colBoard() : q.num ? numPad(q) : `<div class="choices course-choices" id="choices">${courseChoices(q)}</div>`}
        <div id="fb" class="course-feedback" aria-live="polite"></div>
        <div class="course-tools">${st.settings.speak && tts ? '<button class="tool" data-reread>🔊 もう一度きく</button>' : ''}${!q.diagram && !q.num && !q.col && SR ? '<button class="tool" data-voice>🎤 声で答える</button>' : ''}<button class="link" data-course-exit>ここで中断</button></div>
      </div>
      <div class="course-actions"><button class="tool course-retry" data-course-retry hidden>もう一度</button>
        <button class="go" data-course-submit ${q.diagram || q.num ? 'disabled' : 'hidden'}>答え合わせ</button>
        <button class="go" data-course-next ${q.diagram || q.num ? 'hidden' : 'disabled'}>次へ</button></div>`;
    if (q.diagram) updatePlacement();
    if (q.col) colStart(q);
    $('#qtext').focus({ preventScroll: true });
    if (st.settings.speak) readQuestion();
  }

  function updatePlacement(message) {
    const q = run.items[run.i], p = run.position, board = $('[data-placement]');
    for (const button of board.querySelectorAll('[data-slot]')) {
      const id = button.dataset.slot, tile = p.placed[id];
      const [, name, art] = tile ? D.contents(q.diagram, tile) : [];
      button.innerHTML = (art || name || '＋') + (p.fixed.includes(id) ? '<i aria-hidden="true">✓</i>' : p.wrong.includes(id) ? '<i aria-hidden="true">↺</i>' : '');
      button.classList.toggle('is-filled', !!tile);
      button.classList.toggle('is-fixed', p.fixed.includes(id));
      button.classList.toggle('is-wrong', p.wrong.includes(id));
      button.classList.toggle('is-ready', !!p.selected && !p.fixed.includes(id));
      button.disabled = run.locked || p.fixed.includes(id);
      if (tile) button.dataset.move = tile;
      else delete button.dataset.move;
      button.setAttribute('aria-label', [button.dataset.label, name || '空欄', p.fixed.includes(id) ? '正解' : p.wrong.includes(id) ? '置き直す' : ''].filter(Boolean).join('。'));
    }
    for (const button of board.querySelectorAll('[data-tile]')) {
      const id = button.dataset.tile;
      button.disabled = run.locked || p.fixed.some((slot) => p.placed[slot] === id);
      button.classList.toggle('is-used', Object.values(p.placed).includes(id));
      button.setAttribute('aria-pressed', p.selected === id);
    }
    $('[data-course-submit]').disabled = run.locked || Object.keys(p.placed).length < D.diagrams[q.diagram].slots.length;
    if (message) $('[data-place-message]').textContent = message;
  }

  function putTile(tile, slot) {
    if (view !== 'course-quiz' || run.locked || !run.position) return;
    const p = run.position;
    if (p.fixed.includes(slot) || p.fixed.some((id) => p.placed[id] === tile)) return;
    for (const [id, value] of Object.entries(p.placed)) {
      if (value === tile) delete p.placed[id];
    }
    p.placed[slot] = tile;
    p.wrong = p.wrong.filter((id) => id !== slot);
    p.selected = '';
    updatePlacement(`${D.contents(run.items[run.i].diagram, tile)[1]}を置きました`);
  }

  function submitPlacement() {
    if (view !== 'course-quiz' || run.locked || !run.position) return;
    const p = run.position, q = run.items[run.i];
    const slots = D.diagrams[q.diagram].slots.map(([id]) => id);
    if (!slots.every((id) => p.placed[id])) return;
    run.chosenText = D.diagrams[q.diagram].slots.map(([id, , , label]) => `${label.split('。')[0]}：${D.contents(q.diagram, p.placed[id])[1]}`).join(' ／ ');
    p.fixed = slots.filter((id) => p.placed[id] === id);
    p.wrong = slots.filter((id) => p.placed[id] !== id);
    p.selected = '';
    courseAnswer(p.wrong.length === 0);
    updatePlacement();
  }

  async function courseAnswer(ok) {
    if (run.items[run.i].drill) run.retry = true;
    const q = run.items[run.i], { session } = run.course;
    run.locked = true;
    stopListen();
    stopSpeak();
    buzz(ok);
    beep(ok);
    Party.answer(ok, run.retry);
    let mastered = false;
    if (session.answers.length === run.i) {
      const day = today(), id = q.concept || q.id;
      mastered = C.learn(st.course, q, ok, day, !run.course.station?.items.includes(q.id));
      session.answers.push({ ok, mastered, ...(ok ? {} : { yours: run.chosenText || '' }) });
      J.answer(st, day, ok, run.s);
      if (ok) {
        run.ok++;
        st.stars++;
        if (!st.course.knowledge[id].retry) st.review = st.review.filter((entry) => entry !== id);
        if (q.era) G().flatMap((g) => g.units).filter((u) => u.ids.includes(q.id)).forEach((u) => {
          const entry = st.unit[u.id] ||= { right: [], pass: false };
          if (!entry.right.includes(q.id)) entry.right.push(q.id);
        });
      } else {
        if (!st.review.includes(id)) st.review.push(id);
      }
    }
    if (ok) {
      const outfit = Avatar.correct(st.avatar, q.concept || q.id);
      if (outfit) run.outfitsEarned.push(outfit);
      const walker = $('.walker');
      if (!walker.classList.contains('arrived')) {
        walker.classList.toggle('moving', st.settings.motion);
        walker.style.setProperty('--spot', run.i + 2);
        walker.classList.add('arrived');
      }
    }
    const answeredRun = run;
    await save();
    if (view !== 'course-quiz' || run !== answeredRun || reloadForConflict) return;
    const result = mastered ? '身についた！' : ok ? 'せいかい！' : run.retry ? 'まちがい。こたえを見てみよう。' : 'まちがい。ヒントを見て、もう一度！';
    const hint = !ok && !run.retry ? `<p>${esc(courseHint(q))}</p>` : '';
    const explain = ok ? `<details><summary>解説</summary><p>${esc(q.e)}</p></details>` : '';
    run.revealPending = !ok && !run.retry;
    const fbActs = run.revealPending ? '<div class="fb-acts"><button class="fb-retry" data-fb="retry">もう一度やる</button><button class="fb-reveal" data-fb="next">こたえを見る</button></div>' : '';
    $('#fb').innerHTML = `<div class="course-reaction ${ok ? 'correct' : 'incorrect'}"><strong>${result}</strong>${hint}${explain}${fbActs}</div>`;
    $('.course-actions')?.classList.toggle('rv', run.revealPending);
    $('.course-retry').hidden = !run.revealPending;
    $('[data-course-submit]').hidden = true;
    const next = $('[data-course-next]');
    next.textContent = run.revealPending ? 'こたえを見る' : '次へ';
    next.hidden = false;
    next.disabled = false;
    for (const button of main.querySelectorAll('[data-pick], [data-num], [data-colkey]')) button.disabled = true;
    if (!ok && run.retry) return showCourseSolution();
    if (ok && run.items[run.i].drill) { const answered = run; setTimeout(() => { if (run === answered && view === 'course-quiz' && run.locked && !next.hidden && !next.disabled) next.click(); }, run.items[run.i].col ? 1100 : 450); }
    if (st.settings.speak) speak(result + '。' + (!ok ? courseHint(q) : ''));
    focusCourseNext();
  }

  function focusCourseNext() {
    const next = $('[data-course-next]'), reaction = $('.course-reaction');
    next.focus({ preventScroll: true });
    if (reaction.getBoundingClientRect().bottom > next.getBoundingClientRect().top - 8) reaction.scrollIntoView({ block: 'center' });
  }

  function showCourseSolution() {
    run.revealPending = false;
    const q = run.items[run.i];
    let answer;
    if (run.position) {
      const correct = D.diagrams[q.diagram].slots.map(([id]) => id);
      run.position.placed = Object.fromEntries(correct.map((id) => [id, id]));
      run.position.fixed = correct;
      run.position.wrong = [];
      updatePlacement();
      answer = '図に正しい配置を出したよ。';
    } else if (q.col) {
      answer = `${run.chosenText ? `あなたの答え「${run.chosenText}」はまちがい。` : ''}正解は「${q.ans}」です。`;
    } else if (q.num) {
      $('#numval').innerHTML = `<span>${esc(q.ans)}${esc(q.u || '')}</span>`;
      $('#numval').classList.remove('is-wrong');
      $('#numval').classList.add('is-right');
      answer = `${run.chosenText ? `あなたの答え「${run.chosenText}」はまちがい。` : ''}正解は「${q.ans}」です。`;
    } else {
      const correct = main.querySelectorAll('[data-pick]')[run.order.indexOf(q.a)];
      correct.classList.add('is-solution');
      answer = `${run.chosenText ? `あなたの答え「${run.chosenText}」はまちがい。` : ''}正解は「${q.c[q.a]}」です。`;
    }
    $('#fb').innerHTML = `<div class="course-reaction solution"><strong>こたえ</strong><p>${esc(answer)}</p><div class="course-explanation">${esc(q.e)}</div></div>`;
    $('.course-retry').hidden = true;
    $('.course-actions')?.classList.remove('rv');
    $('[data-course-next]').textContent = '次へ';
    if (st.settings.speak) speak(answer + q.e);
    focusCourseNext();
  }

  function retryCourse() {
    run.retry = true;
    run.revealPending = false;
    run.locked = false;
    $('.course-actions')?.classList.remove('rv');
    $('#fb').textContent = '';
    $('.course-retry').hidden = true;
    const next = $('[data-course-next]');
    next.disabled = true;
    next.textContent = '次へ';
    if (run.position) {
      next.hidden = true;
      $('[data-course-submit]').hidden = false;
      run.position.wrong.forEach((slot) => delete run.position.placed[slot]);
      updatePlacement('正解の札はそのままです。まちがえた枠に置き直そう。');
      $('[data-tile]:not(:disabled)').focus({ preventScroll: true });
    } else if (run.items[run.i].num) {
      run.num = '';
      next.hidden = true;
      $('[data-course-submit]').hidden = false;
      $('[data-course-submit]').disabled = true;
      $('#numval').className = 'num-display';
      $('#numval').innerHTML = '<span>□</span>';
      for (const button of main.querySelectorAll('[data-num]')) button.disabled = false;
    } else {
      for (const button of main.querySelectorAll('[data-pick]')) {
        button.disabled = false;
        button.classList.remove('is-chosen', 'is-wrong');
      }
      $('[data-pick]').focus({ preventScroll: true });
    }
    if (st.settings.speak) readQuestion();
  }

  const courseCorrectText = (q) => q.diagram
    ? D.diagrams[q.diagram].slots.map(([id, , , label]) => `${label.split('。')[0]}：${D.contents(q.diagram, id)[1]}`).join(' ／ ')
    : q.num || q.col ? `${q.ans}${q.u || ''}` : q.c[q.a];
  function missedReviewHtml(list) {
    if (!list || !list.length) return '';
    return `<details class="missed-review" open>
      <summary>📝 まちがえた問題を見返す（${list.length}問）</summary>
      <ol class="missed-list">${list.map(({ num, q, yours, correct }) => `<li class="missed-card">
        <div class="missed-head"><span class="missed-no">第${num}問</span><p class="missed-q">${q.drill && !q.col ? esc(q.q).replace(/(\d+)\/(\d+)/g, '<span class="frac"><span>$1</span><span>$2</span></span>') : esc(q.q)}</p></div>
        ${q.svg ? `<div class="missed-fig" role="img" aria-label="${esc(q.alt || '図')}">${q.svg}</div>` : ''}
        <dl class="missed-ans">
          <div class="missed-yours"><dt>あなたの答え</dt><dd>${esc(yours || '（きろくなし）')}</dd></div>
          <div class="missed-right"><dt>せいかい</dt><dd>${esc(correct)}</dd></div>
        </dl>
        ${q.e ? `<p class="missed-exp"><b>解説：</b>${esc(q.e)}</p>` : ''}
      </li>`).join('')}</ol>
    </details>`;
  }

  async function courseResult() {
    const r = run, { route, station, session, review, key } = r.course;
    const day = today();
    if (!session.finalized) {
      session.finalized = true;
      delete st.course.active[key];
      if (station) {
        st.course.completed[station.id] ||= day;
        if (C.subjects[route].exam) st.course.tries[station.id] = (st.course.tries[station.id] || 0) + 1;
        r.elapsed = Math.min(Date.now() - (r.t0 || Date.now()), 3599000);
        r.goal = r.items.reduce((sum, q) => sum + (q.col ? q.col.steps.length * 5000 + (q.col.point ? 5000 : 0) : 15000), 10000);
        if (r.items.some((q) => q.col) && r.ok >= Math.ceil(r.items.length * .75)) {
          const prev = st.course.best[station.id];
          r.newBest = !!prev && r.elapsed < prev;
          r.goalHit = r.elapsed <= r.goal;
          if (!prev || r.elapsed < prev) st.course.best[station.id] = r.elapsed;
          r.bestMs = st.course.best[station.id];
        }
        if (r.ok >= Math.ceil(r.items.length * .75)) {
          st.course.passed[station.id] = true;
          const heianUnit = station.id === 'heian-kamakura-2' ? 'heian2'
            : station.unit.id === 'junior-court-culture' && station.unit.stations.every((entry) => st.course.passed[entry.id]) ? 'j-kodai2' : '';
          if (heianUnit) {
            const outfit = Avatar.passed(st.avatar, heianUnit);
            if (outfit) r.outfitsEarned.push(outfit);
          }
        }
      }
      J.record(st, day, r);
      r.outfitsEarned.push(...Avatar.sync(st));
      await save();
      if (view !== 'course-result' || run !== r || reloadForConflict) return;
      beep('clear');
    }
    const next = !review && C.nextStation(st.course, route, station.id);
    const mastered = session.answers.filter((answer) => answer.mastered).length;
    const missed = r.items.map((q, idx) => ({ num: idx + 1, q, ans: session.answers[idx] }))
      .filter((x) => x.ans && !x.ans.ok)
      .map(({ num, q, ans }) => ({ num, q, yours: ans.yours || '', correct: courseCorrectText(q) }));
    const trophies = J.earned(st).filter((name) => !r.trophiesBefore.includes(name));
    const gotSeal = J.hasSeal(st.journey[day]) && (r.questBefore.key !== day || !r.questBefore.earned);
    const rewards = `${gotSeal ? '<li>★ クエストシールをゲット！</li>' : ''}${coinLine(r)}${trophies.map((name) => `<li>🏆 ${name} をゲット！</li>`).join('')}${r.outfitsEarned.map((key) => `<li>🎁 ${Avatar.looks[key].place}のおみやげ　<button class="link" data-outfit-open="${key}">${Avatar.looks[key].name}を着てみる</button></li>`).join('')}`;
    main.innerHTML = `<div class="res course-result">
      <div class="big-img">${img('h_wave', '', '')}</div><h2>${review ? '復習できたよ' : '駅にとうちゃく！'}</h2>
      <p>${esc(station?.title || courseOf(route).name)}</p>
      <div class="paper"><div class="metrics"><div><b>${r.ok} / ${r.items.length}</b><small>初回せいかい</small></div><div><b>★ ${r.ok}</b><small>今回の星</small></div>
        ${mastered ? `<div><b>${mastered}問</b><small>身についた</small></div>` : ''}</div>
        ${r.goal && r.elapsed ? `<p class="time-line">⏱ タイム <b>${clock(r.elapsed)}</b>　もくひょう ${clock(r.goal)}　${r.goalHit ? '<b class="goal-ok">もくひょう たっせい！</b>' : ''}${r.bestMs ? `<br>ベスト ${clock(r.bestMs)}${r.newBest ? '　<b class="goal-ok">ベスト こうしん！</b>' : ''}` : ''}</p>` : ''}</div>
      ${rewards ? `<ul class="result-rewards" aria-label="今回のごほうび">${rewards}</ul>` : ''}
      <div class="acts">${next ? `<button class="go" data-course-more="${next.id}">もう一駅</button>` : ''}
        <button class="go y" data-course-exit>ここまで</button>${Party.bonusBtn(r.items.length > 0 && r.ok === r.items.length)}</div>
      ${missedReviewHtml(missed)}</div>`;
    $('.course-result .go').focus({ preventScroll: true });
    Party.finale(r.items.length > 0 && r.ok === r.items.length);
  }

  function leaveCourse(next) {
    const current = run.course;
    if (next) return startCourse(current.route, C.stations[next]);
    go('course', current.route);
  }

  main.addEventListener('pointerdown', (event) => { if (event.target.closest('[data-dpchip]')) colDrag(event); else if (event.target.closest('[data-colkey]')) colKeyDrag(event); });
  main.addEventListener('click', (event) => { const cell = event.target.closest('.cg-c.in'); if (cell) colSelect(Number(cell.dataset.cell)); else if (event.target.closest('[data-fb]')) { const w = event.target.closest('[data-fb]').dataset.fb; (w === 'retry' ? $('.course-retry') : $('[data-course-next]'))?.click(); } else if (event.target.closest('[data-memoside]')) { st.settings.memoSide = st.settings.memoSide === 'left' ? 'right' : 'left'; save(); $('.col-play').classList.toggle('memo-left', st.settings.memoSide === 'left'); setTimeout(() => memoInit(true), 50); } else if (event.target.closest('[data-colcheck]')) colJudge(); else if (event.target.closest('[data-colhint]')) { run.col.hint = true; colDraw(); } else if (event.target.closest('[data-colmode]')) { st.settings.colAuto = !colAuto(); save(); colDraw(); if (colAuto() && run.col && colComplete(run.col)) colJudge(); } });
  main.addEventListener('click', (event) => { const g = event.target.closest('.cg-gap'); if (g && Date.now() - (window.__dpAt || 0) > 400) colPlace(Number(g.dataset.gap)); });
  main.addEventListener('click', D.cancelDragClick, true);
  main.addEventListener('pointerdown', (event) => {
    D.startDrag(event, main, view === 'course-quiz' && !!run.position && !run.locked);
  });
  document.addEventListener('pointermove', D.moveDrag);
  document.addEventListener('pointerup', (event) => D.endDrag(event, putTile));
  document.addEventListener('pointercancel', (event) => D.endDrag(event, putTile));

  function records() {
    run = null;
    const rows = G().map((g) => `<div class="unit" style="min-height:48px"><span class="nm">${g.name}<small>${g.units.map((u) => `${u.name} ${starsOf(u)}★`).join('・')}</small></span>${starHtml(groupStars(g))}</div>`).join('');
    main.innerHTML = `${header('soc', '📊 きろく', 'home')}
      <div class="paper" style="margin:16px 18px"><div class="metrics"><div><b>★ ${st.stars}</b><small>集めた星</small></div><div><b>${stageLabel('sci')}</b><small>理科</small></div><div><b>${stageLabel('soc')}</b><small>社会ステップ</small></div></div></div>
      <div class="sec">単元のたび</div><div class="course-records">${C.routeKeys(st.grade).map((key) => {
        const subject = courseOf(key);
        const count = C.routes[key].filter((station) => st.course.completed[station.id]).length;
        const mastered = Object.entries(st.course.knowledge).filter(([id, item]) => item.mastered && C.belongs(id, key)).length;
        return `<button class="unit" data-course="${key}"><span class="nm">${subject.name}<small>${count} / ${C.routes[key].length}駅 到着　・　身についた ${mastered}問</small></span><span>›</span></button>`;
      }).join('')}</div>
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
  let backgroundDraft = null, savingBackground = false;
  function renderBackgrounds() {
    dialog.innerHTML = Backgrounds.picker(st, backgroundDraft);
    dialog.querySelector('[data-background-option][aria-pressed="true"]').focus();
  }
  function openBackgrounds() {
    backgroundDraft = st.cover.selected;
    dialog.setAttribute('aria-labelledby', 'background-title');
    renderBackgrounds();
    showDialog('backgrounds');
  }
  async function applyBackground(button) {
    if (savingBackground || reloadForConflict) return;
    const profile = st;
    const previous = profile.cover;
    const selected = Backgrounds.clean(previous);
    if (!Backgrounds.select(selected, backgroundDraft)) return;
    profile.cover = selected;
    button.disabled = savingBackground = true;
    try { await save(); }
    finally { savingBackground = false; }
    if (reloadForConflict) {
      profile.cover = previous;
      return;
    }
    if (profile !== st) return;
    const cover = $('.hero .hero-art');
    if (cover) cover.outerHTML = Backgrounds.art(st.cover.selected, st.avatar);
    const coins = $('[data-background-balance]');
    if (coins) coins.textContent = Backgrounds.balance(st.cover);
    if (currentRoute()?.kind === 'backgrounds') closeDlg(true);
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
    backgroundDraft = null;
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
  const switchTo = (id, removedId) => { if (!root.profiles[id]) return; st = root.profiles[id]; root.active = id; save(removedId); bgmStop(); if (st.settings.bgm) bgmStart(); closeDlg(); draft = null; socTab = null; go('home'); };
  document.addEventListener('input', (e) => { if (e.target.id === 'pname' && draft) draft.name = e.target.value; });
  document.addEventListener('keydown', (e) => {
    if (view !== 'course-quiz' || !run || e.ctrlKey || e.metaKey || e.altKey) return;
    const q = run.items[run.i];
    if (q?.col && !document.querySelector('dialog[open]')) {
      if (e.key === 'Enter' && run.locked) { const next = $('[data-course-next]'); if (next && !next.hidden && !next.disabled) { e.preventDefault(); next.click(); } return; }
      if (/^[0-9]$/.test(e.key) || e.key === 'Backspace' || (e.key === 'Enter' && !colAuto())) { e.preventDefault(); return e.key === 'Enter' ? colJudge() : colInput(e.key === 'Backspace' ? '⌫' : e.key); }
    }
    if (!q?.num || document.querySelector('dialog[open]')) return;
    if (/^[0-9./]$/.test(e.key) && !run.locked) { e.preventDefault(); return numInput(e.key === '/' && !q.frac ? '' : e.key === '.' && q.frac ? '' : e.key); }
    if (e.key === 'Backspace' && !run.locked) { e.preventDefault(); return numInput('⌫'); }
    if (e.key === 'Enter') {
      const submit = $('[data-course-submit]'), next = $('[data-course-next]');
      if (submit && !submit.hidden && !submit.disabled) { e.preventDefault(); submit.click(); }
      else if (next && !next.hidden && !next.disabled) { e.preventDefault(); next.click(); }
    }
  });
  document.addEventListener('click', (e) => {
    const t = e.target.closest('button'); if (!t) return;
    const d = t.dataset;
    if ('ticketBuy' in d) { if (Backgrounds.buyTicket(st.cover)) { save(); go('home'); } return; }
    if ('backgroundOpen' in d) return openBackgrounds();
    if (backgroundDraft && Backgrounds.known(d.backgroundOption)) {
      backgroundDraft = d.backgroundOption;
      return renderBackgrounds();
    }
    if (backgroundDraft && 'backgroundApply' in d) return applyBackground(t);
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
    if ('pdel' in d) { if (confirm(`「${st.name}」のプロフィールときろくを消します。よろしいですか？`)) { const removedId = st.id; delete root.profiles[removedId]; draft = null; return switchTo(Object.keys(root.profiles)[0], removedId); } return; }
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
      <label><span>🎉 パーティーモード<br><small>連続正解で演出と音が大きくなります。オフ（しずか）なら音・振動・演出が止まります。</small></span><input type="checkbox" data-party-mode ${Party.isParty() ? 'checked' : ''}></label>
      ${row('sound', '効果音')}
      <label><span>音の大きさ</span><select data-pty-sel="vol">${[['s', '小'], ['m', 'ふつう'], ['l', '大']].map(([v, t]) => `<option value="${v}" ${st.settings.vol === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      <label><span>パーティーの派手さ</span><select data-pty-sel="fx">${[['lo', '控えめ'], ['mid', 'ふつう'], ['hi', '大きく']].map(([v, t]) => `<option value="${v}" ${st.settings.fx === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      ${row('motion', '埴輪が一歩進む演出')}
      ${row('bgm', 'BGM（リズムのある音楽）')}
      ${row('colAuto', '筆算：全部入れたら自動で答え合わせ')}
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

  const bonusPool = () => {
    const base = Object.values(byId).filter((q) => q && Array.isArray(q.c) && q.c.length >= 2 && Number.isInteger(q.a) && q.q && !q.diagram && !q.num && !q.col && !q.drill && !q.img && !q.figure && !q.svg);
    const subj = run?.s;
    if (subj) {
      const sameGradeSubj = base.filter((q) => q.s === subj && inGrade(q));
      if (sameGradeSubj.length >= 8) return sameGradeSubj;
      const anyGradeSubj = base.filter((q) => q.s === subj);
      if (anyGradeSubj.length >= 8) return anyGradeSubj;
    }
    return base.filter((q) => inGrade(q));
  };
  Party.init({ st: () => st, save, ctx: () => ctx(), note, party: () => st.party, today, streak: () => J.streak(st, today()), addCoins: (n) => { st.cover.bonus += n; }, addStars: (n) => { st.stars += n; }, pool: bonusPool, shuffle, esc, beep, buzz, onMode: (m) => { if (m === 'quiet') { bgmStop(); stopSpeak(); } else if (st.settings.bgm) bgmStart(); } });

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
    if (d.course) return go('course', d.course);
    if (d.courseResume) return startCourse(d.courseResume, C.nextStation(st.course, d.courseResume) || C.routes[d.courseResume][0]);
    if (d.station || d.sourceStation) {
      const station = C.stations[d.station || d.sourceStation];
      return startCourse(station.route, station);
    }
    if (d.courseReview) return startCourse(d.courseReview, null, true, d.reviewItem);
    if ('courseNext' in d && run?.course && run.locked && !t.disabled) {
      if (run.revealPending) return showCourseSolution();
      t.disabled = true;
      run.i++;
      return go(run.i >= run.items.length ? 'course-result' : 'course-quiz');
    }
    if ('courseRetry' in d && run?.course && run.locked) return retryCourse();
    if ('colkey' in d) { if (Date.now() - (window.__keyDragAt || 0) < 120 && window.__keyDragKey === d.colkey) return; return colInput(d.colkey); }
    if ('num' in d) return numInput(d.num);
    if ('courseSubmit' in d) return run?.items?.[run.i]?.num ? submitNum() : submitPlacement();
    if (d.courseMore || 'courseExit' in d) return leaveCourse(d.courseMore);
    if (d.tile && run?.position && !run.locked) {
      run.position.selected = run.position.selected === d.tile ? '' : d.tile;
      return updatePlacement(run.position.selected ? t.getAttribute('aria-label') + 'をえらびました' : '選択を取り消しました');
    }
    if (d.slot && run?.position && !run.locked) {
      if (run.position.selected) return putTile(run.position.selected, d.slot);
      run.position.selected = run.position.placed[d.slot] || '';
      return updatePlacement(run.position.selected ? '置き直す枠をえらんでね' : '先に札をえらんでね');
    }
    if (d.start) return startStage(d.start);
    if (d.tab) { socTab = d.tab; return socLegacy(); }
    if (t.hasAttribute('data-seq')) return startSeq();
    if (t.hasAttribute('data-cont')) return startCont();
    if (t.hasAttribute('data-hmix')) return startHmix();
    if (t.hasAttribute('data-gmix')) return startGmix();
    if (d.group) return go('units', d.group);
    if (d.unit) return startUnit(d.unit);
    if (t.hasAttribute('data-weak')) return startWeak();
    if (t.hasAttribute('data-review')) return t.disabled ? undefined : go('course-reviews');
    if (d.pick !== undefined) return pick(+d.pick);
    if (t.hasAttribute('data-next')) return next();
    if (t.hasAttribute('data-retry')) return retry();
    if (t.hasAttribute('data-reread')) return readQuestion();
    if (t.hasAttribute('data-voice')) return voice();
    if (t.hasAttribute('data-close')) return closeDlg(true);
    if (t.hasAttribute('data-reset') && confirm('集めた星・進度・復習・たびの手帳をリセットします。よろしいですか？')) { Object.assign(st, { lv: { sci: 0, soc: 0 }, unit: {}, stars: 0, review: [], seen: {}, journey: {}, course: C.clean(), last: null, lastUnit: null }); save(); go('home'); }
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
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    const hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (!hadController) return; if (view === 'home' && !document.querySelector('dialog[open]')) location.reload(); else updatePending = true; });
    navigator.serviceWorker.register('sw.js').then((reg) => {
      const mine = Number(([...document.scripts].map((s) => s.src.match(/app\.js\?v=(\d+)/)).find(Boolean) || [])[1]) || 0;
      // バックグラウンドから戻ったときや、しばらくたったときに、公開されている最新版を確かめる
      const check = async () => {
        if (document.hidden || !mine) return;
        try {
          reg.update().catch(() => {});
          const text = await (await fetch('sw.js?chk=' + Date.now(), { cache: 'no-store' })).text();
          const live = Number((text.match(/tabisuru-drill-v(\d+)/) || [])[1]) || 0;
          if (live > mine) { updatePending = true; if (view === 'home' && !document.querySelector('dialog[open]')) location.reload(); }
        } catch { /* オフラインなど */ }
      };
      document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
      setInterval(check, 5 * 60 * 1000);
      check();
    }).catch(() => {});
  }
})();

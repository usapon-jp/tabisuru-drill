// けさの40分：漢字→計算→社会→理科を10分ずつ。おわったら、その日のワークを目標時間のタイマーで。
// 車モード（?go=car）：社会・理科・漢字の読みと選ぶ問題だけを、問題の数で区切って続きから。計算と書く漢字は朝に残す。
// 問題とワークの予定は kesa-plan.json（宿題範囲の写真から作る）。写真がまだの日は練習問題で進める。
// ご褒美は、たびするドリルのいつものプロフィール（たびの手帳・コイン・クエストシール）に入る。
// ミッケのおへや（同じ usapon-jp.github.io）の受験生モードは、kesa-log-v1 を読んで、できた日に印をつける。
(() => {
  'use strict';
  const J = window.PD_JOURNEY;
  const KEY2 = 'tabisuru-drill-v2', LOCK = KEY2 + ':save', RUN = 'kesa-run-v1', LOG = 'kesa-log-v1', POOL = 'kesa-pool-v1';
  const SEC_MS = 10 * 60000;
  const SECS = [
    { k: 'kanji', name: '漢字', subj: 'lang', cls: 'c-kanji' },
    { k: 'keisan', name: '計算', subj: 'math', cls: 'c-keisan' },
    { k: 'shakai', name: '社会', subj: 'soc', cls: 'c-shakai' },
    { k: 'rika', name: '理科', subj: 'sci', cls: 'c-rika' }
  ];
  // 1問のめやす（秒）は、問題の中身から決める。問題ごとの t や、kesa-plan.json の日ごとの target があればそちらを使う。
  const FRAC = /\d+\/\d+/;
  function autoTarget(q, k) {
    const text = String(q.q || ''), len = text.length;
    if (k === 'kanji') return /読み/.test(text) ? 20 : 30;              // 読みは20秒、書きは30秒
    if (k === 'keisan') {
      if (FRAC.test(text)) return 60;                                    // 分数は通分があるので1分
      const ops = (text.match(/[＋+−\-×÷]/g) || []).length;
      const base = ops >= 3 ? 60 : ops === 2 ? 45 : 30;                  // 式が長いほど長め
      return /\d\.\d/.test(text) ? Math.max(base, 45) : base;             // 小数は筆算があるので45秒から
    }
    return len > 50 ? 40 : len > 28 ? 30 : 20;                           // 社会・理科は問題文の長さで
  }
  const root = document.getElementById('kesa');
  const testing = location.hash === '#test';
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = (n) => String(n).padStart(2, '0');
  // 分数は縦に（分子・横線・分母）。「1と2/3」は帯分数。
  const fr = (n, d) => `<span class="frac" role="math" aria-label="${d}分の${n}"><span>${n}</span><span>${d}</span></span>`;
  const fmt = (s) => esc(s).replace(/(\d+)と(\d+)\/(\d+)/g, (_, w, n, d) => `<span class="mixed">${w}${fr(n, d)}</span>`).replace(/(\d+)\/(\d+)/g, (_, n, d) => fr(n, d));
  const today = () => J.dayKey(new Date());
  const dayLabel = (key) => { const d = J.dateOf(key); return `${d.getMonth() + 1}月${d.getDate()}日（${'日月火水木金土'[d.getDay()]}）`; };
  const clock = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${pad(s % 60)}`; };
  const read = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  // ---- 予定 ----
  let plan = { days: {} };
  const dayPlan = (key) => plan.days?.[key] || null;

  // ---- 写真がまだの日の練習問題 ----
  const KANJI = [
    ['「縦断」の読みは？', 'じゅうだん'], ['「推測」の読みは？', 'すいそく'], ['「穀物」の読みは？', 'こくもつ'], ['「沿岸」の読みは？', 'えんがん'],
    ['「批評」の読みは？', 'ひひょう'], ['「預金」の読みは？', 'よきん'], ['「セン門家」のセンを漢字で', '専'], ['「タン生日」のタンを漢字で', '誕'],
    ['「ゲキ場」のゲキを漢字で', '劇'], ['「ジュウ断歩道」のジュウを漢字で', '縦'], ['「意見をノべる」のノべるを漢字で', '述べる'], ['「ワスれ物」のワスを漢字で', '忘'],
    ['「ハイ見する」のハイを漢字で', '拝'], ['「ケイ察」のケイを漢字で', '警'], ['「シ定席」のシを漢字で', '指'], ['「温ダン化」のダンを漢字で', '暖']
  ].map(([q, a]) => ({ q, a }));
  const R = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  function calc(includeFractions = true) {
    const t = R(0, includeFractions ? 4 : 3);
    if (t === 0) { const a = R(12, 48), b = R(2, 9), c = R(3, 9), d = R(2, 6); return { q: `${a * d} ÷ ${d} − ${b} × ${c} ＋ ${c} ＝ ？`, n: String(a - b * c + c) }; }
    if (t === 1) { const a = R(11, 49) / 10, b = R(2, 9) / 10; return { q: `${a} × ${b} ＝ ？`, n: String(Math.round(a * b * 1000) / 1000) }; }
    if (t === 2) { const b = R(2, 8) / 100, ans = R(3, 40); return { q: `${Math.round(b * ans * 1000) / 1000} ÷ ${b} ＝ ？`, n: String(ans) }; }
    if (t === 3) { const x = R(2, 9), y = R(2, 9); return { q: `(${x * 3} ＋ ${y * 3}) ÷ 3 × ${x} ＝ ？`, n: String((x + y) * x) }; }
    const p = R(2, 6), q = R(p + 1, 9), r = R(2, 6), s = R(r + 1, 9);
    let num = p * s + r * q, den = q * s; const g = gcd(num, den); num /= g; den /= g;
    const whole = Math.floor(num / den), rest = num % den;
    return { q: `${p}/${q} ＋ ${r}/${s} ＝ ？`, a: rest === 0 ? String(whole) : whole ? `${whole}と${rest}/${den}` : `${rest}/${den}`, e: '分母をそろえてからたして、約分しよう。' };
  }

  // 12/14〜12/27（日本時間）の新しい回は、小さい分数で四則の手順を思い出す問題を各2問ずつ。
  // 各教科の問題の並びと同じように、新しい回を作るときに決めて保存する。
  const BASIC_FRACTIONS = [
    ['＋', '分母がちがったら、まず通分しよう。分母をそろえたら、分子どうしをたすよ。',
      [
        [1,9,2,9], [1,2,3,8], [1,10,2,5], [1,2,1,10],
        [1,10,3,5], [1,8,3,4], [1,4,1,8], [1,3,4,9],
        [4,9,4,9], [2,5,3,5], [1,8,3,8], [1,2,3,10],
        [1,3,5,9], [1,5,1,10], [1,10,4,5], [1,9,4,9],
        [1,4,5,8], [3,8,5,8], [1,6,5,6], [1,6,1,6],
        [2,3,2,9], [2,5,2,5], [3,10,3,10], [1,2,1,6],
        [4,9,5,9], [2,5,3,10], [1,2,2,5], [2,9,4,9]
      ]],
    ['−', '分母がちがったら、まず通分しよう。分母をそろえたら、前の分子から後ろの分子をひくよ。',
      [
        [1,2,1,6], [1,2,1,3], [4,5,1,2], [5,6,1,2],
        [5,6,1,3], [2,9,1,9], [3,4,1,8], [5,8,3,8],
        [1,2,2,5], [5,6,1,6], [1,2,1,5], [2,3,1,6],
        [2,3,1,9], [3,5,3,10], [1,2,3,10], [1,2,3,8],
        [2,5,1,5], [1,3,1,9], [3,5,1,10], [1,2,1,10],
        [3,4,3,8], [4,9,2,9], [4,5,1,10], [3,4,1,4],
        [4,5,1,5], [1,5,1,10], [1,2,1,8], [2,3,1,3]
      ]],
    ['×', '分子どうし、分母どうしをかけよう。かける前に、分子と分母を約分してもいいよ。',
      [
        [2,9,3,4], [3,4,4,9], [1,3,3,4], [1,4,4,5],
        [1,4,4,9], [2,3,3,5], [3,10,5,6], [3,8,4,9],
        [4,5,5,8], [3,5,5,9], [1,3,3,8], [1,6,3,5],
        [1,6,2,3], [1,2,2,3], [2,3,5,6], [3,8,4,5],
        [2,3,3,4], [2,3,3,8], [3,4,4,5], [2,3,3,10],
        [3,5,5,6], [2,5,5,9], [1,2,4,9], [1,5,5,8],
        [2,5,5,6], [1,5,5,9], [4,5,5,9], [1,5,5,6]
      ]],
    ['÷', 'わる数だけ、分子と分母をひっくり返そう。それから、かけ算に変えるよ。',
      [
        [1,9,4,9], [1,4,1,2], [1,10,4,5], [1,6,4,9],
        [3,8,5,8], [5,9,2,3], [1,8,5,8], [1,4,5,8],
        [1,4,3,4], [4,9,5,9], [1,10,3,10], [2,5,3,5],
        [5,9,5,8], [1,6,1,2], [1,10,1,4], [3,8,3,5],
        [1,3,1,6], [1,5,4,5], [1,3,5,9], [1,9,2,9],
        [4,9,2,3], [3,4,3,8], [4,9,2,9], [2,9,5,9],
        [2,9,2,5], [2,5,1,5], [1,2,3,4], [1,10,1,5]
      ]]
  ];
  const FRACTION_START_JST = Date.UTC(2026, 11, 13, 15); // 2026-12-14 00:00 JST
  const FRACTION_DAYS = 14;
  function dailyFractions() {
    const day = Math.floor((now() - FRACTION_START_JST) / 86400000), count = BASIC_FRACTIONS.length;
    if (day < 0 || day >= FRACTION_DAYS) return [];
    return Array.from({ length: 2 * count }, (_, slot) => {
      const [op, hint, examples] = BASIC_FRACTIONS[(day + slot) % count];
      const [a, b, c, d] = examples[2 * day + Math.floor(slot / count)];
      const num = op === '×' ? a * c : op === '÷' ? a * d : a * d + (op === '＋' ? 1 : -1) * c * b;
      const den = op === '÷' ? b * c : b * d;
      const g = gcd(num, den);
      return { q: `${a}/${b} ${op} ${c}/${d} ＝ ？`, a: den === g ? String(num / g) : `${num / g}/${den / g}`, t: 30, hint };
    });
  }
  function mixFractions(list, fractions) {
    if (!fractions.length) return list;
    const mixed = list.slice();
    fractions.forEach((q, i) => mixed.splice(Math.min(mixed.length, i * 2 + 1), 0, q));
    return mixed;
  }
  function bank(s) {
    return shuffle((window.PD_QUESTIONS || []).filter((q) => q.s === s && q.lv >= 1 && Array.isArray(q.c) && !q.img && !q.svg && typeof q.a === 'number')).slice(0, 30)
      .map((q) => ({ q: q.q, c: q.c, k: q.a, e: q.e }));
  }
  // 日付のない宿題範囲の問題（pool）。前回の続きから、めやすの合計が10分になるまで出す。同じ日は同じ問題。
  function fromPool(key, sec, budget) {
    const pool = plan.pool?.[sec.k];
    if (!Array.isArray(pool) || !pool.length) return null;
    const st = read(POOL) || {};
    let at = st[sec.k] || { at: 0 };
    if (at.date !== key) at = { at: at.date ? (at.at + (at.n || 0)) % pool.length : 0, date: key, n: 0 };
    // 車モードで解いた問題は、朝にもう一度出さない（とばした分も n に入れて、翌日はその先から）。
    const pick = (skip) => {
      const list = []; let sum = 0, span = 0;
      for (let i = 0; i < pool.length; i++) {
        const q = pool[(at.at + i) % pool.length];
        if (skip.has(q.q)) continue;
        const t = Number(q.t) || autoTarget(q, sec.k);
        if (list.length && sum + t > budget) break;
        list.push(q); sum += t; span = i + 1;
      }
      return { list, span };
    };
    let got = pick(carDone(sec.k));
    if (!got.list.length) got = pick(new Set()); // ぜんぶ車で済んでいたら、続きの位置からふり返り
    at.n = got.span; st[sec.k] = at; write(POOL, st);
    return got.list;
  }
  function questionsFor(key, sec) {
    const fractions = sec.k === 'keisan' ? dailyFractions() : [];
    const prepare = (list, own) => ({ list: mixFractions(list, fractions), own });
    const own = dayPlan(key)?.sets?.[sec.k];
    if (Array.isArray(own) && own.length) return prepare(own, true);
    // 追加の分数問題は10分の中に入れ、宿題プールの残りは翌日に続ける。
    const budget = SEC_MS / 1000 - fractions.reduce((sum, q) => sum + q.t, 0);
    const pooled = fromPool(key, sec, budget);
    if (pooled) return prepare(pooled, true);
    // 練習問題は、めやすどおりなら10分で終わる数だけ
    const fit = (list) => { let sum = 0; return list.filter((q) => (sum += autoTarget(q, sec.k)) <= budget); };
    if (sec.k === 'kanji') return prepare(fit(shuffle(KANJI)), false);
    if (sec.k === 'keisan') return prepare(fit(Array.from({ length: 30 }, () => calc(!fractions.length))), false);
    return prepare(fit(bank(sec.k === 'rika' ? 'sci' : 'soc')), false);
  }

  // 社会・理科だけ、作成済みのまちがいの選択肢が3つある一問一答を4択にする。
  // 新しい回の問題をそろえる時だけ実行。途中の回や、やり直しでは保存した並びをそのまま使う。
  function prepareQuestion(q, key) {
    if (!['shakai', 'rika'].includes(key) || q.written === true || q.c != null || q.n != null || typeof q.a !== 'string' || !q.a.trim()) return q;
    const { distractors, choiceAnswer, ...base } = q;
    if (!Array.isArray(distractors) || distractors.length !== 3) return q;
    const right = choiceAnswer ?? q.a;
    const options = [right, ...distractors];
    if (options.some(choice => typeof choice !== 'string' || !choice.trim()) ||
        new Set(options.map(norm)).size !== 4) return q;
    const c = shuffle(options.map(choice => choice.trim()));
    return { ...base, c, k: c.indexOf(right.trim()) };
  }

  // ---- 車モード ----
  // 書かずに答えられる社会・理科・漢字（読みと選ぶ問題）だけを、問題の数で区切って出す。計算は出さない。
  // 朝の40分と同じ続きの位置（POOL）の先から出し、解いた問題は kesa-car-v1 に印をつける。朝はその問題をとばす。
  // 正解数は kesa-car-v1 の log に入れ、朝の「40分✓」（kesa-log-v1）とは混ぜない。
  const CAR = 'kesa-car-v1';
  const CAR_SECS = [
    { k: 'shakai', name: '社会', subj: 'soc', cls: 'c-shakai', size: 20 },
    { k: 'rika', name: '理科', subj: 'sci', cls: 'c-rika', size: 10 },
    { k: 'kanji', name: '漢字', subj: 'lang', cls: 'c-kanji', size: 15, sub: '読み・選ぶ問題だけ' }
  ];
  const WORK_SUBJ = { shakai: '社会', rika: '理科', kanji: '国語' };
  let carOn = false;
  const carState = () => { const v = read(CAR); return v && typeof v === 'object' ? v : {}; };
  function carDone(k) { const list = carState().done?.[k]; return new Set(Array.isArray(list) ? list : []); }
  const carOk = (q, k) => k !== 'kanji' || Array.isArray(q.c) || /読み/.test(String(q.q || ''));
  const pageNo = (p) => { const m = String(p || '').match(/(\d+)\D*$/); return m ? Number(m[1]) : NaN; };
  const carSec = (k) => CAR_SECS.find((c) => c.k === k);
  // 朝の40分が次に出すはずの位置。車はここから先を出す。
  function nextStart(k) {
    const pool = plan.pool?.[k] || [], st = read(POOL)?.[k];
    if (!pool.length || !st) return 0;
    return Math.min(pool.length, (Number(st.at) || 0) + (Number(st.n) || 0));
  }
  // 予定：その教科のワークのページを、きょうまでの日でいちばん先まで。漢字は国語のワークのページ。
  function plannedPage(k) {
    const key = today();
    let max = NaN;
    for (const [d, day] of Object.entries(plan.days || {})) {
      if (d > key) continue;
      for (const w of day.work || []) if (w.subject === WORK_SUBJ[k]) { const n = pageNo(w.pages); if (n > max || !(max >= 0)) max = n; }
    }
    return max;
  }
  function carStatus(k) {
    const pool = plan.pool?.[k] || [], start = nextStart(k), done = carDone(k), planned = plannedPage(k);
    let left = 0, due = 0;
    pool.forEach((q, i) => {
      if (!carOk(q, k) || i < start || done.has(q.q)) return;
      left++; if (pageNo(q.p) <= planned) due++;
    });
    return { left, due, planned };
  }
  const carCandidates = (k) => { const done = carDone(k); return (plan.pool?.[k] || []).slice(nextStart(k)).filter((q) => carOk(q, k) && !done.has(q.q)); };
  const carCurrent = (set) => set ? (set.retry ? set.list[set.retry.queue[set.retry.pos]] : set.list[set.pos]) || null : null;
  function carSave(fn) { const v = carState(); fn(v); write(CAR, v); render(); }
  function carStart(k) {
    const cs = carSec(k); if (!cs) return;
    const list = carCandidates(k).slice(0, cs.size).map((q) => prepareQuestion(q, k));
    carSave((v) => { v.set = list.length ? { k, list, pos: 0, ans: null, shown: false, tally: { a: 0, c: 0 }, wrong: [], retry: null } : null; });
  }
  function carAnswer(correct, pick) {
    const v = carState(), set = v.set, q = carCurrent(set);
    if (!q || set.ans) return;
    set.ans = { correct, pick }; set.shown = false;
    set.tally.a++; if (correct) set.tally.c++;
    if (!set.retry) {
      v.done ||= {};
      const done = new Set(Array.isArray(v.done[set.k]) ? v.done[set.k] : []); done.add(q.q); v.done[set.k] = [...done];
      if (!correct) set.wrong.push(set.pos);
    }
    v.log ||= {};
    const day = (v.log[today()] ||= { a: 0, c: 0 }); day.a++; if (correct) day.c++;
    const by = (day[set.k] ||= { a: 0, c: 0 }); by.a++; if (correct) by.c++;
    write(CAR, v);
    const subj = carSec(set.k).subj, key = today();
    withProfile(defaultPid(), (p) => J.answer(p, key, correct, subj));
    render();
  }
  function carNext() {
    carSave((v) => {
      const set = v.set; if (!set?.ans) return;
      if (set.retry) set.retry.pos++; else set.pos++;
      set.ans = null; set.shown = false;
    });
  }
  function enterCar() {
    carOn = true;
    history.replaceState(null, '', location.pathname + '?go=car' + location.hash);
    window.scrollTo?.(0, 0); render();
  }
  function exitCar() {
    carOn = false;
    history.replaceState(null, '', location.pathname + location.hash);
    window.scrollTo?.(0, 0); render();
  }
  function carClick(b) {
    const d = b.dataset, go = d.carGo, v = carState(), set = v.set;
    if (d.carStart) return carStart(d.carStart);
    if (d.carPick != null && set && Array.isArray(carCurrent(set)?.c)) { const i = Number(d.carPick); return carAnswer(i === carCurrent(set).k, i); }
    if (d.carSelf != null) return carAnswer(d.carSelf === '1');
    if (go === 'show') return carSave((s) => { if (s.set) s.set.shown = true; });
    if (go === 'next') return carNext();
    if (go === 'retry') return carSave((s) => { if (s.set?.wrong.length) { s.set.retry = { queue: s.set.wrong.slice(), pos: 0 }; s.set.wrong = []; s.set.ans = null; } });
    if (go === 'pause') return carSave((s) => {
      const set = s.set; if (!set) return;
      if (set.ans) { if (set.retry) set.retry.pos++; else set.pos++; set.ans = null; } // 答えた問題は済みにしてから止める
      set.shown = false; set.paused = true;
    });
    if (go === 'resume') return carSave((s) => { if (s.set) s.set.paused = false; });
    if (go === 'home') return carSave((s) => { s.set = null; });
    if (go === 'exit') return exitCar();
  }

  // ---- プロフィール（たびするドリルの保存場所に、手帳の数だけ書き足す）----
  const profiles = () => { const r = read(KEY2); return r?.profiles ? r : { active: null, profiles: {} }; };
  let saving = Promise.resolve();
  function withProfile(pid, fn) {
    if (!pid) return saving;
    const go = () => {
      const r = profiles(), p = r.profiles[pid];
      if (!p) return;
      p.journey = J.clean(p.journey);
      fn(p);
      try { localStorage.setItem(KEY2, JSON.stringify(r)); } catch {}
    };
    saving = saving.then(() => (navigator.locks ? navigator.locks.request(LOCK, go) : go())).catch(() => {});
    return saving;
  }
  const dayOf = (pid, key) => { const p = profiles().profiles[pid]; return p ? J.clean(p.journey)[key] : undefined; };

  // ---- 実行中のようす（画面を閉じても続きから）----
  let run = read(RUN);
  const save = () => write(RUN, run);
  function logDay(change) {
    const log = read(LOG) || {};
    log[run.date] = { ...(log[run.date] || {}), ...change };
    write(LOG, log);
  }
  function fresh(pid) {
    const key = today();
    const day = dayOf(pid, key);
    run = {
      v: 1, date: key, pid, len: SEC_MS, phase: 'ready', sec: 0, start: 0, paused: null,
      lists: {}, own: {}, pos: {}, wrong: {}, ans: null,
      tally: SECS.map(() => ({ a: 0, c: 0 })),
      coinsBefore: day ? J.dayCoins(key, day) : 0, sealBefore: day ? J.hasSeal(day) : false,
      studyAt: 0, work: { i: null, start: 0, paused: null, done: [] }
    };
    for (const sec of SECS) {
      const { list, own } = questionsFor(key, sec);
      run.lists[sec.k] = list.map(q => prepareQuestion(q, sec.k));
      run.own[sec.k] = own; run.pos[sec.k] = 0; run.wrong[sec.k] = [];
    }
    save();
  }

  const kesaDoneToday = () => Boolean(read(LOG)?.[today()]?.kesa);
  function defaultPid() {
    const r = profiles(), ids = Object.keys(r.profiles);
    return (run?.pid && r.profiles[run.pid] ? run.pid : (r.active && r.profiles[r.active] ? r.active : ids[0])) || null;
  }
  // 40分をはじめる。きょう先に終わらせたワークは、そのまま残す。
  function startKesa(pid, fast) {
    const saved = read(LOG)?.[today()]?.work;
    const keep = Array.isArray(saved) ? saved.slice() : run && run.date === today() ? run.work.done : [];
    fresh(pid); run.work.done = keep;
    if (fast) { run.test = true; run.len = 60000; }
    logDay({ started: true });
    startSection(0);
  }
  // ミッケの受験モードから ?go=kesa（けさの40分）や ?go=work&i=0（ワーク）で来たら、すぐ始める
  function jumpIn() {
    const q = new URLSearchParams(location.search), go = q.get('go');
    if (!go) return;
    if (go === 'car') { carOn = true; return; } // 車モードは ?go=car のまま（読みこみ直しても車モード）
    history.replaceState(null, '', location.pathname + location.hash);
    const live = run && run.date === today();
    if (live && ['run', 'gap', 'review'].includes(run.phase)) return; // とちゅうなら続きから
    if (go === 'kesa') {
      if (live && kesaDoneToday()) return; // きょうはもう終わっている
      startKesa(defaultPid(), testing);
    } else if (go === 'work') {
      const i = Number(q.get('i') ?? 0);
      if (!live) { fresh(defaultPid()); if (testing) run.test = true; }
      if (!openWork(i, true) && (run.phase === 'ready' || run.phase === 'work')) finishWork('cancel');
    }
  }

  // ---- 音・画面ロック ----
  let actx = null;
  const unlockAudio = () => { try { actx ||= new (window.AudioContext || window.webkitAudioContext)(); actx.resume(); } catch {} };
  function chime(times = 2) {
    try { navigator.vibrate?.([200, 120, 200]); } catch {}
    if (!actx) return;
    const notes = [784, 988, 1175];
    for (let r = 0; r < times; r++) notes.forEach((f, i) => {
      const t = actx.currentTime + r * 0.75 + i * 0.16, o = actx.createOscillator(), g = actx.createGain();
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
      o.connect(g).connect(actx.destination); o.start(t); o.stop(t + 0.65);
    });
  }
  // The browser can revoke a screen lock when the app leaves the foreground.
  // Keep at most one request in flight, and release late results after pause or exit.
  function makeScreenAwake(api, clock, onChange) {
    let wanted = false, lock = null, pending = false, retryAfter = 0, state = 'off';
    const show = next => { if (state !== next) { state = next; onChange(); } };
    async function sync(on, force = false) {
      const starting = on && !wanted;
      wanted = on;
      if (!wanted) {
        const previous = lock; lock = null; retryAfter = 0; show('off');
        try { await previous?.release(); } catch {}
        return;
      }
      if (!api?.request) { show('blocked'); return; }
      if (lock && !lock.released) { show('on'); return; }
      if (pending || (!force && !starting && clock() < retryAfter)) return;
      pending = true;
      show('waiting');
      try {
        const next = await api.request('screen');
        if (!wanted) { await next.release(); return; }
        if (next.released) { retryAfter = clock() + 30000; show('blocked'); return; }
        lock = next;
        next.addEventListener('release', () => {
          if (lock !== next) return;
          lock = null;
          retryAfter = clock() + 30000;
          show(wanted ? 'blocked' : 'off');
        }, { once: true });
        show('on');
      } catch {
        if (wanted) { retryAfter = clock() + 30000; show('blocked'); }
      } finally { pending = false; }
    }
    return { sync, state: () => state };
  }
  let pageActive = true;
  const screenAwake = makeScreenAwake(navigator.wakeLock, () => Date.now(), paintScreenStatus);
  function timerRunning() {
    return carOn || run?.phase === 'gap' || run?.phase === 'run' && !run.paused ||
      run?.phase === 'work' && !run.work.paused && Number.isSafeInteger(run.work.i) && !!workItems()[run.work.i];
  }
  function paintScreenStatus() {
    const el = document.getElementById('screen-status');
    if (!el) return;
    const state = screenAwake.state(), button = el.firstElementChild, tip = button.querySelector('.screen-tip');
    const text = { off: '', waiting: '画面をオンに保つ設定中…', on: 'タイマー中は画面オンのまま', blocked: 'この環境では画面が消えることがあります' }[state];
    if (el.dataset.state !== state) {
      el.dataset.state = state;
      button.setAttribute('aria-label', text || '画面の状態');
      tip.textContent = text;
    }
    if (el.hidden !== !text) el.hidden = !text;
  }
  function syncScreen(force = false) {
    screenAwake.sync(Boolean(pageActive && !document.hidden && timerRunning()), force);
    paintScreenStatus();
  }
  document.addEventListener('visibilitychange', () => syncScreen(!document.hidden));
  window.addEventListener('pagehide', () => { pageActive = false; syncScreen(); });
  window.addEventListener('pageshow', () => { pageActive = true; syncScreen(true); });
  const screenStatus = `<span class="screen-status" id="screen-status" data-state="off" hidden>
      <button type="button" class="screen-icon" aria-label="画面の状態">
        <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
          <circle cx="12" cy="12" r="4" fill="currentColor"></circle>
          <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19m0-14-1.4 1.4M6.4 17.6 5 19"></path>
          <path class="screen-slash" d="M5 19 19 5" stroke-width="2.6"></path>
        </svg><span class="screen-tip" aria-hidden="true"></span>
      </button>
    </span>`;
  let screenPress = null;
  function endScreenPress() {
    if (!screenPress) return;
    clearTimeout(screenPress.delay);
    screenPress.button.classList.remove('is-held');
    screenPress = null;
  }
  root.addEventListener('pointerdown', event => {
    const button = event.target.closest?.('.screen-icon');
    if (!button || !event.isPrimary || event.button !== 0) return;
    endScreenPress();
    const press = { button, id: event.pointerId, x: event.clientX, y: event.clientY };
    screenPress = press;
    button.setPointerCapture?.(event.pointerId);
    press.delay = setTimeout(() => {
      if (screenPress === press && button.isConnected) button.classList.add('is-held');
    }, 350);
  });
  root.addEventListener('pointermove', event => {
    if (screenPress?.id === event.pointerId && Math.hypot(event.clientX - screenPress.x, event.clientY - screenPress.y) > 12) endScreenPress();
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) root.addEventListener(type, event => {
    if (screenPress?.id === event.pointerId) endScreenPress();
  });
  root.addEventListener('contextmenu', event => { if (event.target.closest?.('.screen-icon')) event.preventDefault(); });
  window.addEventListener('blur', endScreenPress);
  window.addEventListener('pagehide', endScreenPress);

  // ---- 時間 ----
  const now = () => Date.now();
  const left = () => run.len - ((run.paused ?? now()) - run.start);
  const workItems = () => dayPlan(run.date)?.work || [];
  const requiredWorkDone = () => workItems().every((item, i) => item.optional || !!run.work.done[i]);
  function syncWorkMarks() {
    const recorded = read(LOG)?.[run.date]?.work;
    if (Array.isArray(recorded)) run.work.done = recorded.slice();
  }
  function openWork(i, backToRoom = false) {
    if (!Number.isSafeInteger(i) || i < 0 || !workItems()[i]) return false;
    syncWorkMarks();
    run.phase = 'work';
    run.work = { ...run.work, i, start: now(), paused: null, rang: false, backToRoom };
    save();
    return true;
  }
  function finishWork(action) {
    const i = run.work.i;
    syncWorkMarks();
    // Opening, timing out, pausing or leaving never writes an achievement.
    if ((action === 'complete' || action === 'undo') && workItems()[i]) {
      run.work.done[i] = action === 'complete';
      logDay({ work: run.work.done.map(Boolean) });
    }
    const room = run.work.backToRoom;
    run.work = { ...run.work, i: null, start: 0, paused: null, rang: false, backToRoom: false };
    run.phase = kesaDoneToday() && requiredWorkDone() ? 'finished' : 'done';
    save(); syncScreen();
    if (room) location.assign('../mikke-room/index.html?page=sleep');
    else render();
  }
  const workLen = (item) => (testing && run.test ? 0.5 : item.minutes || 20) * 60000;
  const workLeft = () => workLen(workItems()[run.work.i]) - ((run.work.paused ?? now()) - run.work.start);
  function addStudy() {
    if (run.phase !== 'run' || run.paused) return;
    const t = now(), from = Math.max(run.studyAt || run.start, run.start);
    if (t - from < 30000) return;
    const to = Math.min(t, from + 60000);
    run.studyAt = to; save();
    withProfile(run.pid, (p) => J.study(p, from, to));
  }

  // ---- 進める ----
  function startSection(i) {
    run.sec = i; run.extra = null; run.phase = 'run'; run.start = now(); run.studyAt = run.start; run.paused = null; run.ans = null; run.shown = false; run.qStart = run.start; run.rang = false; save();
    render();
  }
  function endSection() {
    chime(2);
    if (run.sec < SECS.length - 1) { run.phase = 'gap'; run.gapAt = now(); save(); render(); return; }
    finishKesa();
  }
  async function finishKesa() {
    const items = run.tally.reduce((s, t) => s + t.a, 0), ok = run.tally.reduce((s, t) => s + t.c, 0);
    run.phase = 'done'; save();
    syncScreen();
    logDay({ kesa: true, answered: items, correct: ok });
    await withProfile(run.pid, (p) => J.record(p, run.date, { s: 'kesa', items: Array(items), ok }));
    render();
  }
  function pause() {
    if (run.phase === 'run') { if (run.paused) { const d = now() - run.paused; run.start += d; if (run.qStart) run.qStart += d; run.studyAt = Math.max(run.studyAt, now()); run.paused = null; } else { addStudy(); run.paused = now(); } }
    if (run.phase === 'work') { const w = run.work; if (w.paused) { w.start += now() - w.paused; w.paused = null; } else w.paused = now(); }
    save(); render();
  }

  // ---- 問題 ----
  const sec = () => SECS[run.sec];
  const retry = () => run.extra?.kind === 'wrong' ? run.extra : null;
  const currentIndex = () => retry() ? retry().queue[retry().pos] : run.pos[sec().k];
  const current = () => run.lists[sec().k][currentIndex()] || null;
  const wrongIndices = k => [...new Set(run.wrong[k])].filter(i => !!run.lists[k][i]);
  const unopened = k => Math.max(0, run.lists[k].length - run.pos[k]);
  const norm = (v) => String(v ?? '').normalize('NFKC').replace(/\s+/g, '').replace(/，/g, ',');
  function answer(correct, extra = {}) {
    if (run.phase !== 'run' || run.paused || run.ans || !current()) return;
    const subject = sec(), k = subject.k, i = currentIndex(), date = run.date;
    run.ans = { correct, ...extra, took: qElapsed() };
    run.tally[run.sec].a++; if (correct) run.tally[run.sec].c++;
    if (!retry() && !correct && !run.wrong[k].includes(i)) run.wrong[k].push(i);
    save();
    withProfile(run.pid, (p) => J.answer(p, date, correct, subject.subj));
    render(true);
  }
  function advanceAnswered() {
    if (!run.ans) return;
    const k = sec().k, again = retry();
    if (again) {
      run.wrong[k] = run.wrong[k].filter(i => i !== again.queue[again.pos]);
      again.pos++;
    } else {
      run.pos[k]++;
      // A legacy saved retry stores the retry list itself. Keep unanswered items, and don't queue
      // the answer again if this retry got it wrong.
      if (run.lap === k) run.wrong[k] = run.wrong[k].filter(i => i !== run.pos[k] - 1);
    }
    run.ans = null;
  }

  let restoreMemo = null;
  function leaveSubject() {
    const back = run.extra?.back || 'main';
    run.extra = null; run.ans = null; run.shown = false; run.paused = null;
    if (back === 'main') return endSection();
    if (back === 'live' && run.resumeMain) {
      const { awayAt, ...saved } = run.resumeMain;
      const away = now() - awayAt;
      for (const key of ['start', 'studyAt', 'qStart', 'paused', 'gapAt']) if (saved[key]) saved[key] += away;
      Object.assign(run, saved); delete run.resumeMain;
      save(); render();
      restoreMemo?.(); restoreMemo = null;
      return;
    }
    run.phase = back; save(); syncScreen();
    const answered = run.tally.reduce((sum, t) => sum + t.a, 0);
    const correct = run.tally.reduce((sum, t) => sum + t.c, 0);
    logDay({ answered, correct });
    render();
  }

  function finishSubject() {
    addStudy();
    if (!run.extra) rememberSectionTime(true);
    if (retry() || run.lap === sec().k || !wrongIndices(sec().k).length) return leaveSubject();
    run.phase = 'review'; run.shown = false; save(); syncScreen(); render();
  }

  function rememberSectionTime(finished = false) {
    if (finished || (run.start > 0 && left() <= 0)) (run.completed ||= {})[sec().k] = true;
  }

  function pendingKind(i) {
    const k = SECS[i].k;
    return unopened(k) ? 'rest' : wrongIndices(k).length ? 'wrong' : '';
  }

  function openPending(i) {
    if (!SECS[i] || run.extra || !pendingKind(i)) return;
    if (['done', 'finished'].includes(run.phase) && kesaDoneToday())
      return startExtra(i, pendingKind(i), run.phase);
    if (!(run.phase === 'run' && i < run.sec || run.phase === 'gap' && i <= run.sec)) return;
    addStudy();
    const fields = ['phase','sec','start','studyAt','qStart','paused','gapAt','ans','shown','rang'];
    run.resumeMain = Object.fromEntries(fields.map(key => [key, run[key]]));
    run.resumeMain.awayAt = now();
    restoreMemo = window.KesaMemo?.stash();
    startExtra(i, pendingKind(i), 'live');
  }

  function startExtra(i, kind, back) {
    const k = SECS[i]?.k;
    if (!k) return;
    const queue = kind === 'wrong' ? wrongIndices(k) : null;
    if (queue ? !queue.length : !unopened(k)) return;
    run.sec = i;
    run.extra = { kind, back, queue, pos: 0 };
    run.phase = 'run'; run.start = now(); run.studyAt = run.start; run.paused = null;
    run.ans = null; run.shown = false; run.qStart = run.start; run.rang = false;
    save(); render();
  }

  function next() {
    if (!run.ans) return;
    advanceAnswered(); run.shown = false; run.qStart = now();
    if (!current()) return finishSubject();
    save(); render();
  }

  // ---- 画面 ----
  const haniwa = (n, cls = '') => `<img class="haniwa ${cls}" src="img/${n}.png" alt="" decoding="async">`;
  function dots() {
    const phase = run.phase, open = ['run', 'gap', 'review'].includes(phase);
    const all = kesaDoneToday() && phase !== 'ready';
    const mainSec = run.resumeMain?.sec ?? run.sec;
    const tabs = SECS.map((s, i) => {
      const done = !!run.completed?.[s.k] || ((i < mainSec || all) && !unopened(s.k));
      const visited = i < mainSec || (phase === 'gap' && i === mainSec) || all || done;
      const here = open && i === run.sec;
      const count = visited ? Math.max(0, unopened(s.k) - (here && !retry() && run.ans ? 1 : 0)) + wrongIndices(s.k).length : 0;
      const canOpen = count && !run.extra && (['done', 'finished'].includes(phase) && all || phase === 'run' && i < run.sec || phase === 'gap' && i <= run.sec);
      const label = s.name + (done ? '、区切りまでできた' : '') + (count ? '、あと ' + count + ' 問' : '');
      const inside = `<span>${done ? '<i aria-hidden="true">✓</i> ' : ''}${s.name}</span>${count ? `<b aria-hidden="true" class="subject-badge">${count}</b>` : ''}`;
      return `<li class="${s.cls}${done ? ' done' : ''}${here ? ' now' : ''}">
        ${canOpen ? `<button type="button" data-pending="${i}" aria-label="${label}、開く">${inside}</button>` : `<div aria-label="${label}" ${here ? 'aria-current="step"' : ''}>${inside}</div>`}
      </li>`;
    }).join('');
    return `<ol class="dots subject-tabs" aria-label="40分の進みぐあい">${tabs}<li class="c-work${phase === 'work' ? ' now' : ''}${phase === 'finished' ? ' done' : ''}"><div>${phase === 'finished' ? '✓ ' : ''}ワーク</div></li></ol>`;
  }

  const backLink = '<a class="home-link" href="../mikke-room/index.html">ミッケのおへやへ</a>';

  function viewReady() {
    const key = today(), dp = dayPlan(key), r = profiles(), ids = Object.keys(r.profiles);
    const pid = run?.pid && r.profiles[run.pid] ? run.pid : (r.active && r.profiles[r.active] ? r.active : ids[0]);
    const has = (k) => dp?.sets?.[k]?.length || plan.pool?.[k]?.length;
    const own = SECS.filter((s) => has(s.k)).length;
    const work = (dp?.work || []).filter(w => !w.optional);
    return `<header class="top">${backLink}<p class="date">${dayLabel(key)}</p></header>
      <section class="hero">
        ${haniwa('h_travel', 'hero-img')}
        <div><h1>けさの40分</h1><p class="lead">漢字・計算・社会・理科を10分ずつ。時間がすぎても、最後までやってOK。おわったら、ワークへ。</p></div>
      </section>
      <p class="cheer">きょうやるのは、これだけ。まずは漢字の10分から始めよう。</p>
      <ol class="plan-list">${SECS.map((s) => `<li class="${s.cls}"><strong>${s.name}</strong><span>10分</span><small>${dp?.sets?.[s.k]?.length ? `宿題から${dp.sets[s.k].length}問` : plan.pool?.[s.k]?.length ? `宿題の範囲から（${esc(plan.pool[s.k][0].p || '')}〜${esc(plan.pool[s.k].at(-1).p || '')}）` : '練習問題'}・1問ずつめやす時間つき</small></li>`).join('')}
        <li class="c-work"><strong>ワーク</strong><span>${work.length ? `${work.reduce((s, w) => s + (w.minutes || 20), 0)}分` : '—'}</span><small>${work.length ? work.map((w) => esc(`${w.subject} ${w.pages}`)).join('・') : 'まだ予定なし'}</small></li></ol>
      ${own ? '' : '<p class="note">📷 きょうの宿題の問題はまだ届いていないよ。練習問題で進めよう。</p>'}
      ${ids.length > 1 ? `<label class="who">きろくする人<select id="who">${ids.map((id) => `<option value="${esc(id)}" ${id === pid ? 'selected' : ''}>${esc(r.profiles[id].name || 'なまえなし')}</option>`).join('')}</select></label>`
        : ids.length ? '' : '<p class="note">たびするドリルでプロフィールを作ると、コインやシールももらえるよ。</p>'}
      ${testing ? `<label class="test"><input type="checkbox" id="fast" ${run?.test ? 'checked' : ''}> おためし（1つ1分、ワーク30秒）</label>` : ''}
      <button class="big go" data-go="start" data-pid="${esc(pid || '')}">はじめる</button>
      ${carEntry()}`;
  }

  const qTarget = (q) => Number(q?.t) || Number(dayPlan(run.date)?.target?.[sec().k]) || autoTarget(q || {}, sec().k);
  const qElapsed = () => Math.max(0, (run.paused ?? now()) - (run.qStart || run.start));
  function questionClock(total, elapsed) {
    const ms = Math.max(0, total * 1000 - elapsed);
    return { value: clock(ms), pct: Math.min(100, 100 * ms / (total * 1000)), passed: elapsed > total * 1000 };
  }
  const remaining = () => {
    const again = retry(), k = sec().k;
    return again ? again.queue.length - again.pos : unopened(k);
  };

  function viewQuestion(animate) {
    const s = sec(), q = current(), a = run.ans;
    if (!q) return '<p class="note">この教科の問題がまだないよ。「つぎの教科へ」で進もう。</p>';
    const k = s.k, again = retry();
    const n = (again ? again.pos : run.pos[k]) + 1, count = again ? again.queue.length : run.lists[k].length;
    let body = '';
    if (Array.isArray(q.c)) {
      body = `<div class="choices">${q.c.map((c, i) => {
        const mark = a ? (i === q.k ? ' right' : i === a.pick ? ' wrong' : '') : '';
        return `<button class="choice${mark}" data-pick="${i}" ${a ? 'disabled' : ''}>${fmt(c)}</button>`;
      }).join('')}</div>`;
    } else if (q.n != null) {
      body = a ? `<p class="answer">こたえ <strong>${fmt(q.n)}</strong>${a.typed != null ? `<small>（${esc(a.typed)} と書いたよ）</small>` : ''}</p>`
        : `<form class="num" data-form="num"><input id="typed" inputmode="decimal" autocomplete="off" aria-label="こたえ" placeholder="こたえ"><button class="big">こたえあわせ</button></form>`;
    } else {
      body = a || run.shown ? `<p class="answer">こたえ <strong>${fmt(q.a)}</strong></p>${a ? '' : '<div class="self"><button class="big ok" data-self="1">○ できた</button><button class="big ng" data-self="0">× まだ</button></div>'}`
        : '<button class="big" data-go="show">こたえを見る</button>';
    }
    const hint = q.hint && !a && !run.shown
      ? `<details class="note question-hint"><summary>ヒント</summary><p>${fmt(q.hint)}</p></details>` : '';
    const goal = qTarget(q), t = questionClock(goal, a ? a.took : qElapsed());
    const quick = a?.correct && !t.passed;
    const result = a ? (quick ? '✦ 時間内にクリア！' : t.passed ? '目安をすぎて回答' : '目安の時間内に回答') : '';
    const verdict = a ? `<p class="verdict ${a.correct ? 'is-ok' : 'is-ng'}">${a.correct ? '○ せいかい！' : '× おしい！'}</p>${q.e ? `<p class="explain">${fmt(q.e)}</p>` : ''}<button class="big go" data-go="next">つぎの問題</button>` : '';
    return `<article class="card q ${s.cls}">
      <div class="q-heading">
        <p class="qno">${again || run.lap === k ? 'もう一回 ' : ''}${n} / ${count}${run.own[k] ? '' : '<span class="tag">練習</span>'}</p>
        <div class="qtime${quick ? ' quick' : ''}${quick && animate ? ' sparkle' : ''}" id="qtime">
          <div class="q-ring" aria-hidden="true" style="--q-left:${t.pct}%"><span>${a ? clock(a.took) : t.value}</span></div>
          <div class="q-timecopy">
            ${a ? `<strong>${result}</strong><small>めやす ${goal}秒・${clock(a.took)}で回答</small>` :
              `<strong role="timer" aria-live="off">${t.passed ? '目安をすぎたよ' : 'あと ' + t.value}</strong><small>1問のめやす ${goal}秒</small>`}
          </div>
        </div>
      </div>
      <h2 class="qtext">${fmt(q.q)}</h2>${hint}${body}${verdict}</article>`;
  }

  function viewRun(animate) {
    const s = sec(), t = run.tally[run.sec];
    if (run.extra) return `<header class="bar ${s.cls}">${dots()}
      <div class="timer-row"><div><p class="now-name">${s.name}・${retry() ? 'まちがい直し' : '残りの問題'}</p><p class="score">のこり${remaining()}問</p></div></div>
      <div class="tools">${screenStatus}<button type="button" class="tool" data-go="extra-later">あとで</button></div></header>${viewQuestion(animate)}`;
    return `<header class="bar ${s.cls}">${dots()}
      <div class="timer-row"><div><p class="now-name">${s.name}</p><p class="score">${t.c}問せいかい・のこり${remaining()}問</p></div>
      <p class="time ${left() < 0 ? 'over' : ''}" id="time" role="timer">${left() < 0 ? '+' + clock(-left()) : clock(left())}</p></div>
      <div class="track"><i id="fill" style="width:${Math.min(100, 100 * (1 - left() / run.len))}%"></i></div>
      <div class="tools">${screenStatus}<button class="tool" data-go="pause">${run.paused ? '▶ つづける' : 'Ⅱ 一時停止'}</button><button class="tool" data-go="skip">つぎの教科へ ›</button></div></header>
      ${left() < 0 && !run.paused ? `<p class="note over-note">${run.test ? '1' : '10'}分たったよ。このまま最後までやってもいいし、「つぎの教科へ」で進んでもいいよ。</p>` : ''}
      ${run.paused ? '<p class="note center">一時停止中</p>' : viewQuestion(animate)}`;
  }

  function viewReview() {
    const s = sec(), count = wrongIndices(s.k).length;
    return `${dots()}<section class="card review-choice ${s.cls}">
      <h2>${s.name}おつかれさま！</h2>
      <p>まちがえた問題が ${count} 問あるよ。</p>
      <button type="button" class="big go" data-go="review-now">間違えた問題、もう一回！</button>
      <button type="button" class="tool review-later" data-go="review-later">あとで</button>
    </section>`;
  }

  function viewLater() {
    if (!kesaDoneToday()) return '';
    const rows = SECS.map((s, i) => {
      const rest = unopened(s.k), wrong = wrongIndices(s.k).length;
      if (!rest && !wrong) return '';
      return `<li class="${s.cls}"><div><strong>${s.name}</strong><span>${[rest ? '残り ' + rest + ' 問' : '', wrong ? 'まちがい直し ' + wrong + ' 問' : ''].filter(Boolean).join('・')}</span></div>
        <button type="button" class="go small" data-pending="${i}">${rest ? '残りを解く' : 'もう一回'}</button></li>`;
    }).join('');
    return rows ? `<section class="card work-next"><h2>あとでやる問題</h2><ul class="work-list">${rows}</ul></section>` : '';
  }

  function viewGap() {
    const nx = SECS[run.sec + 1];
    return `<section class="gap ${nx.cls}">${dots()}${haniwa('h_happy', 'wide')}
      <p class="big-msg">${unopened(sec().k) ? SECS[run.sec].name + 'の残りは「あとでやる問題」に残したよ。' : SECS[run.sec].name + 'おわり！ ' + ['いいペース！', 'その調子！', 'ちゃんと進んでるよ。'][run.sec % 3]}<br>次は<strong>${nx.name}</strong>だよ</p>
      <div class="gap-screen"><p class="auto" id="auto">5びょうで始まるよ</p>${screenStatus}</div>
      <button class="big go" data-go="nextsec">${nx.name}をはじめる</button></section>`;
  }

  function viewDone() {
    const day = dayOf(run.pid, run.date);
    const coins = day ? Math.max(0, J.dayCoins(run.date, day) - run.coinsBefore) : 0;
    const seal = day && J.hasSeal(day) && !run.sealBefore;
    const ok = run.tally.reduce((s, t) => s + t.c, 0), all = run.tally.reduce((s, t) => s + t.a, 0);
    const work = workItems().filter(w => !w.optional);
    if (!kesaDoneToday()) {
      return `${dots()}<section class="done">${haniwa('h_happy', 'wide')}<h1>ワークおつかれさま！</h1><p class="sum">けさの40分も、やってみよう。</p>
        <button class="big go" data-go="start" data-pid="${esc(run.pid || '')}">けさの40分をはじめる</button></section>
        ${work.length ? `<section class="card work-next"><h2>きょうのワーク</h2>${viewWorkList()}</section>` : ''}
        ${viewOptionalWork()}
        ${carEntry('car-end')}<div class="end">${backLink}</div>`;
    }
    return `${dots()}<section class="done">${haniwa('h_happy', 'wide')}
      <h1>40分おつかれさま！</h1>
      <p class="sum">${all}問とけて、${ok}問せいかい</p>
      <ul class="sum-rows">${SECS.map((s, i) => `<li class="${s.cls}"><span>${s.name}</span><strong>${run.tally[i].c}/${run.tally[i].a}</strong></li>`).join('')}</ul>
      ${run.pid ? `<ul class="rewards">${seal ? '<li>★ クエストシールをゲット！</li>' : ''}${coins ? `<li>🪙 コイン +${coins}枚</li>` : ''}${!seal && !coins ? '<li>たびの手帳に記録したよ</li>' : ''}</ul>` : ''}
      </section>
      ${viewLater()}
      <section class="card work-next"><h2>きょうのワーク</h2>${work.length ? viewWorkList() : '<p class="note">きょうのワークの予定はまだ入っていないよ。</p>'}</section>
      ${viewOptionalWork()}
      ${carEntry('car-end')}<div class="end">${backLink}</div>`;
  }
  const viewWorkList = (optional = false) => `<ul class="work-list">${workItems().map((w, i) => ({ w, i })).filter(({ w }) => !!w.optional === optional).map(({ w, i }) => `<li class="${run.work.done[i] ? 'is-done' : ''}">
      <div><strong>${esc(w.subject)} ${esc(w.name || '')}</strong><span>${esc(w.pages || '')}・目標 ${esc(w.minutes || 20)}分</span></div>
      <button type="button" class="go small" data-work="${i}">${run.work.done[i] ? 'できた ✓・見直す' : 'タイマー'}</button></li>`).join('')}</ul>`;

  function viewOptionalWork() {
    const n = workItems().filter(w => w.optional).length;
    return n ? `<details class="card work-next optional-work"><summary>余裕があれば（${n}つ）</summary>${viewWorkList(true)}</details>` : '';
  }

  function viewWork() {
    const w = workItems()[run.work.i];
    if (!w) return `<section class="card work-now"><p>このワークは見つからなかったよ。</p><button type="button" class="tool" data-go="workcancel">戻る</button></section>`;
    const over = workLeft() < 0, done = !!run.work.done[run.work.i];
    return `<header class="bar c-work">${dots()}
      <div class="timer-row"><div><p class="now-name">${esc(w.subject)} ${esc(w.name || '')}</p><p class="score">${esc(w.pages || '')}</p></div>
      <p class="time ${over ? 'over' : ''}" id="time" role="timer">${over ? '+' + clock(-workLeft()) : clock(workLeft())}</p></div>
      <div class="track"><i id="fill" style="width:${Math.min(100, 100 * (1 - workLeft() / workLen(w)))}%"></i></div>
      <div class="tools">${screenStatus}<button class="tool" data-go="pause">${run.work.paused ? '▶ つづける' : 'Ⅱ 一時停止'}</button></div></header>
      <section class="card work-now">${haniwa('h_travel', 'side')}<p>目標は <strong>${esc(w.minutes || 20)}分</strong>。<br>ワークをひらいて、${esc(w.pages || '')}をとこう。</p>
      ${done ? '<p class="note">このワークは「できた」が記録されているよ。</p><button type="button" class="tool" data-go="workundo">「できた」を取り消す</button>'
        : '<button type="button" class="big ok" data-go="workdone">ワークができたので記録する</button>'}
      <button type="button" class="tool" data-go="workcancel">記録を変えずに戻る</button></section>`;
  }

  function viewFinished() {
    return `${dots()}<section class="done">${haniwa('h_happy', 'wide')}<h1>きょうの目標、ぜんぶおわり！</h1><p class="sum">また明日の朝ね。</p></section>${viewLater()}
      ${workItems().some(w => !w.optional) ? `<details class="card work-next optional-work"><summary>できたワークを見直す</summary>${viewWorkList()}</details>` : ''}
      ${viewOptionalWork()}${carEntry('car-end')}<div class="end">${backLink}</div>`;
  }

  // ---- 車モードの画面 ----
  const carEntry = (cls = '') => `<button type="button" class="big car-go ${cls}" data-go="car">🚗 車モード（書かずに解く）</button>`;
  function viewCarHome(v) {
    const set = v.set && carCurrent(v.set) ? v.set : null, day = v.log?.[today()];
    const rows = CAR_SECS.map((cs) => {
      const st = carStatus(cs.k), plannedText = st.planned >= 0 ? `p.${st.planned}` : '';
      const lineA = !st.left ? 'ぜんぶできた！' : plannedText ? (st.due ? `予定（${plannedText}まで）に追いつくまで あと<b>${st.due}</b>問` : '予定に追いついた！') : '';
      return `<li class="${cs.cls}">
        <div class="car-sub"><strong>${cs.name}</strong>${cs.sub ? `<small>${cs.sub}</small>` : ''}</div>
        <p class="car-left">${lineA ? `<span>${lineA}</span>` : ''}<small>のこり ${st.left}問</small></p>
        ${st.left ? `<button type="button" class="big go car-start" data-car-start="${cs.k}">${Math.min(cs.size, st.left)}問やる</button>` : ''}
      </li>`;
    }).join('');
    return `<header class="top"><button type="button" class="home-link" data-car-go="exit">けさの40分へ</button><p class="date">${dayLabel(today())}</p></header>
      <section class="hero car-hero">
        ${haniwa('h_travel', 'hero-img')}
        <div><h1>車モード</h1><p class="lead">書かずに答えられる問題だけ。タップで答えよう。解いた問題は、朝の40分にはもう出ないよ。</p></div>
      </section>
      ${set ? `<button type="button" class="big go" data-car-go="resume">つづきから（${carSec(set.k).name} ${(set.retry ? set.retry.pos : set.pos) + 1}問目）</button>` : ''}
      <ul class="car-list">${rows}</ul>
      ${day?.a ? `<p class="note center">きょう車で ${day.a}問とけて、${day.c}問せいかい</p>` : ''}
      <p class="note">計算と、書く漢字は、朝の40分に残してあるよ。</p>`;
  }
  function viewCarQuestion(set) {
    const cs = carSec(set.k), q = carCurrent(set), a = set.ans;
    const n = (set.retry ? set.retry.pos : set.pos) + 1, count = set.retry ? set.retry.queue.length : set.list.length;
    let body;
    if (Array.isArray(q.c)) {
      body = `<div class="choices">${q.c.map((c, i) => {
        const mark = a ? (i === q.k ? ' right' : i === a.pick ? ' wrong' : '') : '';
        return `<button type="button" class="choice${mark}" data-car-pick="${i}" ${a ? 'disabled' : ''}>${fmt(c)}</button>`;
      }).join('')}</div>`;
    } else {
      body = a || set.shown ? `<p class="answer">こたえ <strong>${fmt(q.a ?? q.n)}</strong></p>${a ? '' : '<div class="self"><button type="button" class="big ok" data-car-self="1">○ 言えた</button><button type="button" class="big ng" data-car-self="0">× まだ</button></div>'}`
        : `<p class="note center">声に出して答えてから、こたえを見よう。</p><button type="button" class="big" data-car-go="show">こたえを見る</button>`;
    }
    const verdict = a ? `<p class="verdict ${a.correct ? 'is-ok' : 'is-ng'}">${a.correct ? '○ せいかい！' : '× おしい！'}</p>${q.e ? `<p class="explain">${fmt(q.e)}</p>` : ''}<button type="button" class="big go" data-car-go="next">つぎへ</button>` : '';
    return `<header class="bar ${cs.cls}">
      <div class="timer-row"><div><p class="now-name">🚗 ${cs.name}${set.retry ? '・もう一回' : ''}</p><p class="score">${set.tally.c}問せいかい</p></div><p class="time car-count">${n}<small> / ${count}</small></p></div>
      <div class="tools">${screenStatus}<button type="button" class="tool" data-car-go="pause">やめる（続きはあとで）</button></div></header>
      <article class="card q ${cs.cls}">${q.p ? `<p class="qno"><span class="tag">${esc(q.p)}</span></p>` : ''}<h2 class="qtext">${fmt(q.q)}</h2>${body}${verdict}</article>`;
  }
  function viewCarEnd(set) {
    const cs = carSec(set.k), more = carCandidates(set.k).length;
    const others = CAR_SECS.filter((c) => c.k !== set.k && carCandidates(c.k).length);
    return `<section class="done">${haniwa('h_happy', 'wide')}
      <h1>${cs.name}${set.retry ? 'のもう一回' : ` ${set.list.length}問`}おわり！</h1>
      <p class="sum">${set.tally.a}問とけて、${set.tally.c}問せいかい</p>
      ${!set.retry && set.wrong.length ? `<button type="button" class="big" data-car-go="retry">まちがえた${set.wrong.length}問をもう一回</button>` : ''}
      ${more ? `<button type="button" class="big go" data-car-start="${cs.k}">もう1セット（${cs.name} ${Math.min(cs.size, more)}問）</button>` : `<p class="note center">${cs.name}は、いまある問題ぜんぶできた！</p>`}
      ${others.map((c) => `<button type="button" class="big car-other ${c.cls}" data-car-start="${c.k}">${c.name}を ${Math.min(c.size, carCandidates(c.k).length)}問</button>`).join('')}
      <button type="button" class="tool" data-car-go="home">車モードのはじめへ</button></section>`;
  }
  function viewCar() {
    const v = carState(), set = v.set;
    if (set && !set.paused && set.list?.length) return carCurrent(set) ? viewCarQuestion(set) : viewCarEnd(set);
    return viewCarHome(v);
  }

  function render(animate = false) {
    if (run && run.date !== today() && !['run', 'work'].includes(run.phase)) run = null;
    endScreenPress();
    if (carOn) {
      root.className = 'phase-car';
      root.innerHTML = viewCar();
      window.KesaMemo?.hide();
      syncScreen();
      return;
    }
    const phase = run?.phase || 'ready';
    root.className = `phase-${phase}`;
    root.innerHTML = phase === 'run' ? viewRun(animate) : phase === 'gap' ? viewGap() : phase === 'review' ? viewReview() : phase === 'done' ? viewDone()
      : phase === 'work' ? viewWork() : phase === 'finished' ? viewFinished() : viewReady();
    root.querySelector('#typed')?.focus({ preventScroll: true });
    // 問題を出しているあいだだけ、下に指でメモ。問題が変わったら白紙に戻る。
    if (phase === 'run' && !run.paused && current()) window.KesaMemo?.show(`${run.date}:${run.sec}:${currentIndex()}:${retry() ? 'retry' : run.lap ?? ''}`);
    else window.KesaMemo?.hide();
    syncScreen();
  }

  function tick() {
    if (!document.hidden) syncScreen();
    if (!run || carOn) return;
    if (run.phase === 'run' && !run.paused) {
      const l = left();
      if (!run.extra && l <= 0 && (!run.rang || !run.completed?.[sec().k])) {
        const ring = !run.rang;
        run.rang = true; rememberSectionTime(); save();
        if (ring) chime(1);
        render();
      }
      const el = document.getElementById('time'); if (el) { el.textContent = l < 0 ? '+' + clock(-l) : clock(l); el.classList.toggle('over', l < 0); }
      const f = document.getElementById('fill'); if (f) f.style.width = `${Math.min(100, 100 * (1 - l / run.len))}%`;
      const qt = document.getElementById('qtime');
      if (qt && !run.ans && current()) {
        const t = questionClock(qTarget(current()), qElapsed()), ring = qt.querySelector('.q-ring');
        ring.style.setProperty('--q-left', `${t.pct}%`);
        if (ring.firstElementChild.textContent !== t.value) ring.firstElementChild.textContent = t.value;
        const line = qt.querySelector('strong'), label = t.passed ? '目安をすぎたよ' : 'あと ' + t.value;
        if (line.textContent !== label) line.textContent = label;
      }
      addStudy();
    } else if (run.phase === 'gap') {
      const s = 5 - Math.floor((now() - run.gapAt) / 1000);
      if (s <= 0) return startSection(run.sec + 1);
      const el = document.getElementById('auto'); if (el) el.textContent = `${s}びょうで始まるよ`;
    } else if (run.phase === 'work' && !run.work.paused && workItems()[run.work.i]) {
      const l = workLeft();
      if (l <= 0 && !run.work.rang) { run.work.rang = true; save(); chime(3); render(); return; }
      const el = document.getElementById('time'); if (el) { el.textContent = l < 0 ? '+' + clock(-l) : clock(l); el.classList.toggle('over', l < 0); }
      const f = document.getElementById('fill'); if (f) f.style.width = `${Math.min(100, 100 * (1 - l / workLen(workItems()[run.work.i])))}%`;
    }
  }

  root.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || b.classList.contains('screen-icon')) return;
    unlockAudio();
    if (carOn) return carClick(b);
    const go = b.dataset.go;
    if (go === 'car') return enterCar();
    if (go === 'start') {
      const pid = document.getElementById('who')?.value || b.dataset.pid || null;
      return startKesa(pid, testing && (document.getElementById('fast')?.checked ?? run?.test));
    }
    if (go === 'show') { run.shown = true; save(); return render(); }
    if (b.dataset.self != null) { run.shown = false; return answer(b.dataset.self === '1'); }
    if (b.dataset.pick != null) { const i = Number(b.dataset.pick); return answer(i === current().k, { pick: i }); }
    if (go === 'next') { run.shown = false; return next(); }
    if (go === 'pause') return pause();
    if (go === 'skip' && run.phase === 'run' && !run.extra) {
      addStudy(); rememberSectionTime(); advanceAnswered(); run.paused = null; run.shown = false;
      return !current() ? finishSubject() : leaveSubject();
    }
    if (go === 'review-now' && run.phase === 'review') return startExtra(run.sec, 'wrong', run.extra?.back || 'main');
    if (go === 'review-later' && run.phase === 'review') return leaveSubject();
    if (go === 'extra-later' && run.phase === 'run' && run.extra) { addStudy(); advanceAnswered(); return leaveSubject(); }
    if (b.dataset.pending != null) return openPending(Number(b.dataset.pending));
    if (go === 'nextsec') return startSection(run.sec + 1);
    if (b.dataset.work != null && ['done', 'finished'].includes(run.phase)) {
      if (openWork(Number(b.dataset.work))) render();
      return;
    }
    if (run?.phase === 'work') {
      if (go === 'workcancel') return finishWork('cancel');
      if (go === 'workdone') return finishWork('complete');
      if (go === 'workundo') return finishWork('undo');
    }
  });
  root.addEventListener('submit', (e) => {
    e.preventDefault();
    const typed = document.getElementById('typed')?.value || '';
    if (!typed.trim()) return;
    answer(norm(typed) === norm(current().n), { typed });
  });

  fetch('kesa-plan.json', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).catch(() => null).then((p) => {
    if (p?.days) plan = p;
    if (run?.date === today()) syncWorkMarks();
    jumpIn();
    render();
    setInterval(tick, 250);
  });
})();

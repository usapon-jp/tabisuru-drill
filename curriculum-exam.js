// 中学受験対策。過去問の転載ではなく、同じ傾向の類題を「細かい駅」に分けて出す。
// 算数は問題の数字を毎回変えて作る（同じ駅を何度でも新しい数字で練習できる）。
(() => {
  const VARIANTS = 4;
  const rng = (seed) => {
    let h = 2166136261;
    for (const ch of seed) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
    return () => {
      h += 0x6D2B79F5;
      let t = Math.imul(h ^ (h >>> 15), 1 | h);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  const R = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
  const pick = (r, list) => list[Math.floor(r() * list.length)];
  const shuf = (r, list) => list.map((v) => [r(), v]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const fmt = (n) => String(Math.round(n * 1e6) / 1e6);
  const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
  const lcm = (a, b) => a / gcd(a, b) * b;
  const frac = (n, d) => { const g = gcd(n, d); n /= g; d /= g; return d === 1 ? String(n) : `${n}/${d}`; };
  const N = (q, n, h, e, extra = {}) => ({ q, n: String(n), h, e, ...extra });
  const M = (q, right, w1, w2, h, e, extra = {}) => ({ q, c: [right, w1, w2], h, e, ...extra });
  const uniq = (right, ...wrongs) => {
    const out = [String(right)];
    for (const w of wrongs) if (!out.includes(String(w))) out.push(String(w));
    let k = 1;
    while (out.length < 3) { const v = String(Number(right) + k * 10); if (!out.includes(v)) out.push(v); k++; }
    return out.slice(0, 3);
  };
  const MC = (q, right, wrongs, h, e, extra) => { const [a, b, c] = uniq(right, ...wrongs); return M(q, a, b, c, h, e, extra); };


  // ---- 図（SVG） ----
  const INK = '#5b4333', FILL = '#fbe4a9', WALL = '#b9a58a', GRID = '#e6d3b6';
  const svg = (w, h, inner) => `<svg viewBox="0 0 ${w} ${h}" width="100%" style="max-width:${w}px" xmlns="http://www.w3.org/2000/svg" font-family="sans-serif" font-size="13" fill="${INK}" aria-hidden="true">${inner}</svg>`;
  const txt = (x, y, t, anchor = 'middle', extra = '') => `<text x="${x}" y="${y}" text-anchor="${anchor}" ${extra}>${t}</text>`;
  const pt = (cx, cy, r, deg) => [cx + r * Math.cos(deg * Math.PI / 180), cy - r * Math.sin(deg * Math.PI / 180)];
  const sector = (cx, cy, r, a0, span, fill = FILL) => {
    if (span >= 360) return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="${INK}" stroke-width="1.5"/>`;
    const [x0, y0] = pt(cx, cy, r, a0), [x1, y1] = pt(cx, cy, r, a0 + span);
    return `<path d="M${cx} ${cy} L${x0.toFixed(1)} ${y0.toFixed(1)} A${r} ${r} 0 ${span > 180 ? 1 : 0} 0 ${x1.toFixed(1)} ${y1.toFixed(1)} Z" fill="${fill}" stroke="${INK}" stroke-width="1.5"/>`;
  };
  const rectFig = (a, b) => {
    const k = Math.min(180 / b, 100 / a), w = b * k, h = a * k, x = 66, y = 14;
    return svg(260, h + 44, `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${FILL}" stroke="${INK}" stroke-width="1.5"/>${txt(x + w / 2, y + h + 20, `よこ ${b}m`)}${txt(x - 6, y + h / 2 + 4, `たて ${a}m`, 'end')}`);
  };
  const lFig = (W, H, w, h) => {
    const k = Math.min(190 / W, 110 / H), X = 40, Y = 14, pw = W * k, ph = H * k, nw = w * k, nh = h * k;
    return svg(280, ph + 46, `<path d="M${X} ${Y} H${X + pw - nw} V${Y + nh} H${X + pw} V${Y + ph} H${X} Z" fill="${FILL}" stroke="${INK}" stroke-width="1.5"/>
      ${txt(X + pw / 2, Y + ph + 20, `${W}m`)}${txt(X - 6, Y + ph / 2 + 4, `${H}m`, 'end')}
      ${txt(X + pw - nw / 2, Y - 3, `${w}m`)}${txt(X + pw + 6, Y + nh / 2 + 4, `${h}m`, 'start')}
      <path d="M${X + pw - nw} ${Y} H${X + pw} V${Y + nh}" fill="none" stroke="${INK}" stroke-dasharray="4 3"/>`);
  };
  const circleFig = (r, kind) => {
    const R = 60, cx = 130, cy = 80;
    const body = kind === 'half' ? sector(cx, cy, R, 0, 180) : kind === 'quarter' ? sector(cx - 30, cy + 25, R, 0, 90) : sector(cx, cy, R, 0, 360);
    const ox = kind === 'quarter' ? cx - 30 : cx, oy = kind === 'quarter' ? cy + 25 : cy;
    return svg(260, 170, `${body}<line x1="${ox}" y1="${oy}" x2="${ox + R}" y2="${oy}" stroke="${INK}" stroke-width="1.5"/><circle cx="${ox}" cy="${oy}" r="2.5"/>${txt(ox + R / 2, oy + 16, `半径 ${r}cm`)}`);
  };
  const sectorFig = (r, deg) => {
    const R = 66, cx = 100, cy = 90;
    const [x1, y1] = pt(cx, cy, R, deg);
    return svg(260, 170, `${sector(cx, cy, R, 0, deg)}<circle cx="${cx}" cy="${cy}" r="2.5"/>${txt(cx + R / 2, cy + 16, `半径 ${r}cm`)}${txt(cx + 30, cy - 12, `${deg}°`, 'start')}<line x1="${cx}" y1="${cy}" x2="${x1.toFixed(1)}" y2="${y1.toFixed(1)}" stroke="${INK}" stroke-width="1.5"/>`);
  };
  const dogFig = (R, ww, wrap) => {
    const k = 78 / R, ow = ww * k, oh = Math.min(R, 6) * k * 0.55, Rk = R * k, cx = 130, cy = 95;
    const X1 = cx + ow / 2, Y1 = cy + oh / 2, X0 = cx - ow / 2, Y0 = cy - oh / 2;
    let body = sector(X1, Y1, Rk, 180, 270, '#d9ecc8');
    if (wrap) body += sector(X0, Y1, (R - ww) * k, 90, 90, '#cfe0f2');
    return svg(260, 200, `${body}<rect x="${X0}" y="${Y0}" width="${ow}" height="${oh}" fill="${WALL}" stroke="${INK}" stroke-width="1.5"/>${txt(cx, cy + 4, 'かべ')}
      <circle cx="${X1}" cy="${Y1}" r="3.5" fill="#b3563f"/>${txt(X1 + 8, Y1 + 15, '犬', 'start')}
      ${txt(cx, Y1 + 28, `かべ ${ww}m`, 'middle', 'font-size="11"')}${txt(X1 + Rk * 0.35, Y1 + Rk * 0.55, `ひも ${R}m`, 'middle', 'font-size="11"')}`);
  };
  const histFig = (counts, labels, unitName = '人') => {
    const W = 300, H = 190, L = 34, B = 150, top = 24, n = counts.length, bw = (W - L - 10) / n, maxC = Math.max(...counts) + 1, yk = (B - top) / maxC;
    let g = '';
    for (let v = 0; v <= maxC; v++) g += `<line x1="${L}" x2="${W - 6}" y1="${B - v * yk}" y2="${B - v * yk}" stroke="${GRID}"/>${txt(L - 6, B - v * yk + 4, v, 'end', 'font-size="11"')}`;
    counts.forEach((c, i) => { g += `<rect x="${L + i * bw}" y="${B - c * yk}" width="${bw}" height="${c * yk}" fill="${FILL}" stroke="${INK}" stroke-width="1.3"/>`; });
    labels.forEach((l, i) => { g += txt(L + i * bw + bw / 2, B + 16, l, 'middle', 'font-size="10"'); });
    return svg(W, H + 10, `${g}${txt(L + 4, top - 12, `(${unitName})`, 'start', 'font-size="10"')}${txt(W - 4, B + 32, '(回)', 'end', 'font-size="10"')}<line x1="${L}" y1="${top}" x2="${L}" y2="${B}" stroke="${INK}"/><line x1="${L}" y1="${B}" x2="${W - 6}" y2="${B}" stroke="${INK}"/>`);
  };
  const plot = (ox, oy, kind, label) => {
    const w = 70, h = 70;
    const ys = { line: [[0, 0], [1, 0.9]], curve: null, jump: [[0, 0.35], [1, 1]], flat: [[0, 0], [0.4, 0.6], [1, 0.6]] }[kind];
    let path;
    if (kind === 'curve') path = `M${ox} ${oy + h} Q${ox + w * 0.25} ${oy + h * 0.2} ${ox + w} ${oy + h * 0.1}`;
    else path = 'M' + ys.map(([x, y]) => `${ox + x * w} ${oy + h - y * h}`).join(' L');
    return `<line x1="${ox}" y1="${oy}" x2="${ox}" y2="${oy + h}" stroke="${INK}"/><line x1="${ox}" y1="${oy + h}" x2="${ox + w + 6}" y2="${oy + h}" stroke="${INK}"/><path d="${path}" fill="none" stroke="#b3563f" stroke-width="2.5"/>${txt(ox + w / 2, oy + h + 18, label, 'middle', 'font-weight="bold"')}${txt(ox + 4, oy - 4, '深さ', 'start', 'font-size="10"')}${txt(ox + w + 6, oy + h + 12, '時間', 'end', 'font-size="10"')}`;
  };
  const lineFig = (k, maxX, unit) => {
    const L = 40, B = 140, top = 14, W = 280, xk = (W - L - 14) / maxX, maxY = k * maxX, yk = (B - top) / (maxY * 1.05);
    let g = '';
    for (let i = 0; i <= 5; i++) { const v = maxY * i / 5; g += `<line x1="${L}" x2="${W - 10}" y1="${B - v * yk}" y2="${B - v * yk}" stroke="${GRID}"/>${txt(L - 5, B - v * yk + 4, fmt(v), 'end', 'font-size="10"')}`; }
    for (let i = 0; i <= 5; i++) g += txt(L + (maxX * i / 5) * xk, B + 15, fmt(maxX * i / 5), 'middle', 'font-size="10"');
    return svg(W, 170, `${g}<line x1="${L}" y1="${top}" x2="${L}" y2="${B}" stroke="${INK}"/><line x1="${L}" y1="${B}" x2="${W - 10}" y2="${B}" stroke="${INK}"/><path d="M${L} ${B} L${L + maxX * xk} ${B - maxY * yk}" stroke="#b3563f" stroke-width="2.5" fill="none"/>${txt(L - 5, top - 3, `(${unit})`, 'end', 'font-size="10"')}${txt(W - 8, B + 30, '(分)', 'end', 'font-size="10"')}`);
  };

  // ---------- 算数 ----------
  const math = [];
  const unit = (slug, title, intro, stations) => math.push({ slug, title, intro, stations });


  // ---- 計算ドリル（式だけを見て、答えの数字を1つ入力。易しい段階から順に） ----
  const D = (q, n, e, note) => N(q, n, '', e, { drill: true, ...(note ? { note } : {}) });
  const rows = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const addG = (lo, hi, lo2, hi2, carry) => (r) => rows(10, () => { let a, b; do { a = R(r, lo, hi); b = R(r, lo2, hi2); } while (carry && a % 10 + b % 10 < 10); return D(`${a} ＋ ${b} ＝`, a + b, `${a}＋${b}＝${a + b}`); });
  const subG = (lo, hi, lo2, hi2, borrow) => (r) => rows(10, () => { let a, b; do { a = R(r, lo, hi); b = R(r, lo2, hi2); } while (b >= a || (borrow && a % 10 >= b % 10)); return D(`${a} － ${b} ＝`, a - b, `${a}－${b}＝${a - b}`); });
  const mulG = (lo, hi, lo2, hi2) => (r) => rows(10, () => { const a = R(r, lo, hi), b = R(r, lo2, hi2); return D(`${a} × ${b} ＝`, a * b, `${a}×${b}＝${a * b}`); });
  const divG = (dlo, dhi, qlo, qhi) => (r) => rows(10, () => { const d = R(r, dlo, dhi), q = R(r, qlo, qhi); return D(`${d * q} ÷ ${d} ＝`, q, `${d * q}÷${d}＝${q}`); });
  const decAdd = (r) => rows(10, (i) => { const a = R(r, 12, 99), b = R(r, 12, 99); return i % 2 ? D(`${fmt(a / 10 + b / 10)} － ${fmt(b / 10)} ＝`, fmt(a / 10), `${fmt(a / 10 + b / 10)}－${fmt(b / 10)}＝${fmt(a / 10)}`) : D(`${fmt(a / 10)} ＋ ${fmt(b / 100)} ＝`, fmt(a / 10 + b / 100), `${fmt(a / 10)}＋${fmt(b / 100)}＝${fmt(a / 10 + b / 100)}`); });
  const decMul = (r) => rows(10, (i) => { const a = R(r, 12, 99), b = R(r, 2, 9); return i % 2 ? D(`${fmt(a / 10)} × ${fmt(b / 10)} ＝`, fmt(a * b / 100), `${fmt(a / 10)}×${fmt(b / 10)}＝${fmt(a * b / 100)}`) : D(`${fmt(a / 10)} × ${b} ＝`, fmt(a * b / 10), `${fmt(a / 10)}×${b}＝${fmt(a * b / 10)}`); });
  const decDiv = (r) => rows(10, (i) => { const d = pick(r, [2, 4, 5, 8]), m = R(r, 3, 19); return i % 2 ? D(`${fmt(d * m / 10)} ÷ ${fmt(d / 10)} ＝`, m, `${fmt(d * m / 10)}÷${fmt(d / 10)}＝${m}`) : D(`${fmt(d * m / 10)} ÷ ${d} ＝`, fmt(m / 10), `${fmt(d * m / 10)}÷${d}＝${fmt(m / 10)}`); });
  // 筆算ドリル（マスを1けたずつ埋める）。1駅6問
  const colItem = (kind, a, b, ans, text) => ({ q: text, n: String(ans), drill: true, col: window.PD_COL[kind](a, b), e: `${text} ＝ ${ans}` });
  const decC = (kind, a, b, ans, text, ...rest) => ({ q: text, n: ans, drill: true, col: window.PD_COL[kind](a, b, ...rest), e: `${text} ＝ ${ans}` });
  const decMulC = (r) => rows(6, () => { let a, b; do { a = R(r, 11, 99); b = R(r, 11, 99); } while (a % 10 === 0 || b % 10 === 0 || (a % 10) * (b % 10) % 10 === 0); return decC('decMul', a, b, fmt(a * b / 100), `${fmt(a / 10)} × ${fmt(b / 10)}`, 1, 1); });
  const decDivC = (r) => rows(6, () => { let d, q; do { d = R(r, 2, 9); q = R(r, 12, 99); } while (q % 10 === 0 || (d * q) % 10 === 0); return decC('decDiv', d * q, d, fmt(q / 10), `${fmt(d * q / 10)} ÷ ${d}`, 1); });
  const decASC = (r) => rows(6, (i) => {
    const sub = i % 2, da = R(r, 1, 2), db = 3 - da === 2 && R(r, 0, 1) ? 2 : 1, dec = Math.max(da, db), pa = dec - da, pb = dec - db;
    let a, b, A, B;
    do { a = R(r, 12, da === 1 ? 99 : 489); b = R(r, 12, db === 1 ? 99 : 489); A = a * 10 ** pa; B = b * 10 ** pb; } while (a % 10 === 0 || b % 10 === 0 || (sub ? A <= B + 10 ** dec : String(A + B).length <= dec));
    const x = fmt(a / 10 ** da), y = fmt(b / 10 ** db), ans = fmt((sub ? A - B : A + B) / 10 ** dec);
    return { q: `${x} ${sub ? '－' : '＋'} ${y}`, n: ans, drill: true, col: window.PD_COL.decAS(sub ? 'sub' : 'add', A, B, dec, pa, pb), e: `${x} ${sub ? '－' : '＋'} ${y} ＝ ${ans}` };
  });
  const fo = (ex) => ({ drill: true, ...ex });
  const fracC = (kind) => (r) => rows(6, () => {
    const B = window.PD_COL.frBoard, S = String;
    const red = (n, d, pre) => { const g = gcd(n, d); return g > 1 ? [{ o: '＝' }, { f: [n / g, d / g], i: [`${n} と ${d} を ${g} でわる`, `${n} と ${d} を ${g} でわる`] }] : []; };
    if (kind === 'reduce') {
      const [p, q] = pick(r, [[1, 2], [2, 3], [3, 4], [3, 5], [5, 6], [2, 5], [4, 7], [5, 8]]), m = R(r, 2, 6);
      return fo({ q: `${p * m}/${q * m} ＝`, n: frac(p, q), col: B([[{ f: [p * m, q * m] }, { o: '＝' }, { f: [p, q], i: [`分子と分母を ${m} でわる： ${p * m}÷${m}`, `分子と分母を ${m} でわる： ${q * m}÷${m}`] }]]), e: `${m}でわって${frac(p, q)}` });
    }
    let [a, b] = fr(r), [c, d] = fr(r);
    if (kind === 'add' || kind === 'sub') {
      if (kind === 'add') {
        while (lcm(b, d) / gcd(a * lcm(b, d) / b + c * lcm(b, d) / d, lcm(b, d)) === 1) { [a, b] = fr(r); [c, d] = fr(r); }
      }
      if (kind === 'sub') { if (a * d < c * b) [a, b, c, d] = [c, d, a, b]; if (a * d === c * b) { a = 1; b = 2; c = 1; d = 3; } }
      const L = lcm(b, d), na = a * L / b, nc = c * L / d, T = kind === 'add' ? na + nc : na - nc, op = kind === 'add' ? '＋' : '－';
      const h = (k) => `${k === 0 ? a : c} × ${L / (k === 0 ? b : d)}（分母を ${L} にそろえる）`;
      return fo({ q: `${a}/${b} ${op} ${c}/${d} ＝`, n: frac(T, L), col: B([
        [{ f: [a, b] }, { o: op }, { f: [c, d] }, { o: '＝' }, { f: [na, L], i: [h(0), `${b} と ${d} の最小公倍数`], df: true }, { o: op }, { f: [nc, L], i: [h(1), `${b} と ${d} の最小公倍数`], df: true }],
        [{ o: '＝' }, { f: [T, L], i: [`${na} ${op} ${nc}`, '分母はそのまま'], df: true }, ...red(T, L)]]), e: `通分して${kind === 'add' ? '足して' : '引いて'}約分。${frac(T, L)}` });
    }
    if (kind === 'mul') {
      const rd = red(a * c, b * d), ls = [[{ f: [a, b] }, { o: '×' }, { f: [c, d] }, { o: '＝' }, { f: [a * c, b * d], i: [`分子どうし： ${a} × ${c}`, `分母どうし： ${b} × ${d}`] }]];
      if (rd.length) ls.push(rd);
      return fo({ q: `${a}/${b} × ${c}/${d} ＝`, n: frac(a * c, b * d), col: B(ls), e: `分子どうし・分母どうしをかけて約分。${frac(a * c, b * d)}` });
    }
    while ((b * c) / gcd(a * d, b * c) === 1) { [a, b] = fr(r); [c, d] = fr(r); }
    return fo({ q: `${a}/${b} ÷ ${c}/${d} ＝`, n: frac(a * d, b * c), col: B([
      [{ f: [a, b] }, { o: '÷' }, { f: [c, d] }, { o: '＝' }, { f: [a, b] }, { o: '×' }, { f: [d, c], i: ['わる数の 分子と分母を入れかえる', 'わる数の 分子と分母を入れかえる'] }],
      [{ o: '＝' }, { f: [a * d, b * c], i: [`分子どうし： ${a} × ${d}`, `分母どうし： ${b} × ${c}`] }, ...red(a * d, b * c)]]), e: `わる数をひっくり返してかける。${frac(a * d, b * c)}` });
  });
  const orderC = (kind) => (r) => rows(6, () => {
    const E = window.PD_COL.eqBoard, b = R(r, 2, 9), c = R(r, 2, 9), mk = (q, n, board, e) => fo({ q, n, col: board, e });
    if (kind === 'first') {
      const t = R(r, 0, 2), a = R(r, b * c + 3, b * c + 50), p = b * c;
      if (t === 0) return mk(`${a} ＋ ${b} × ${c}`, a + p, E([[`${a}＋${b}×${c}`], ['＝', `${a}＋`, { i: p, h: `かけ算が先！ ${b} × ${c}` }], ['＝', { i: a + p, h: `${a} ＋ ${p}` }]]), `${b}×${c}＝${p}を先に。${a}＋${p}＝${a + p}`);
      if (t === 1) return mk(`${a} － ${b} × ${c}`, a - p, E([[`${a}－${b}×${c}`], ['＝', `${a}－`, { i: p, h: `かけ算が先！ ${b} × ${c}` }], ['＝', { i: a - p, h: `${a} － ${p}` }]]), `${b}×${c}＝${p}を先に。${a}－${p}＝${a - p}`);
      return mk(`${p} ÷ ${c} ＋ ${a}`, b + a, E([[`${p}÷${c}＋${a}`], ['＝', { i: b, h: `わり算が先！ ${p} ÷ ${c}` }, `＋${a}`], ['＝', { i: b + a, h: `${b} ＋ ${a}` }]]), `${p}÷${c}＝${b}を先に。${b}＋${a}＝${b + a}`);
    }
    const a = R(r, 3, 30), e = R(r, 3, 12), f = R(r, 5, 30);
    if (R(r, 0, 1)) return mk(`( ${a} ＋ ${f} ) × ${c}`, (a + f) * c, E([[`（${a}＋${f}）×${c}`], ['＝', { i: a + f, h: `かっこの中が先！ ${a} ＋ ${f}` }, `×${c}`], ['＝', { i: (a + f) * c, h: `${a + f} × ${c}` }]]), `かっこの中が先。${a}＋${f}＝${a + f}、×${c}＝${(a + f) * c}`);
    return mk(`( ${f + c * e} － ${f} ) ÷ ${c}`, e, E([[`（${f + c * e}－${f}）÷${c}`], ['＝', { i: c * e, h: `かっこの中が先！ ${f + c * e} － ${f}` }, `÷${c}`], ['＝', { i: e, h: `${c * e} ÷ ${c}` }]]), `かっこの中が先。${f + c * e}－${f}＝${c * e}、÷${c}＝${e}`);
  });
  const addC = (lo, hi, lo2, hi2, carry) => (r) => rows(6, () => { let a, b; do { a = R(r, lo, hi); b = R(r, lo2, hi2); } while (carry && a % 10 + b % 10 < 10); return colItem('add', a, b, a + b, `${a} ＋ ${b}`); });
  const subC = (lo, hi, lo2, hi2, borrow) => (r) => rows(6, () => { let a, b; do { a = R(r, lo, hi); b = R(r, lo2, hi2); } while (b >= a || (borrow && a % 10 >= b % 10)); return colItem('sub', a, b, a - b, `${a} － ${b}`); });
  const mulC = (lo, hi, lo2, hi2) => (r) => rows(6, () => { let b; const a = R(r, lo, hi); do { b = R(r, lo2, hi2); } while (String(b).includes('0')); return colItem('mul', a, b, a * b, `${a} × ${b}`); });
  const divC = (dlo, dhi, qlo, qhi) => (r) => rows(6, () => { let d, q, a; do { d = R(r, dlo, dhi); q = R(r, qlo, qhi); a = d * q; } while (String(q).includes('0') || a > 999); return colItem('div', a, d, q, `${a} ÷ ${d}`); });
  const dens = [2, 3, 4, 5, 6, 8, 9, 10, 12];
  const fr = (r) => { const b = pick(r, dens), a = R(r, 1, b - 1); return [a, b]; };
  const fracG = (kind) => (r) => rows(10, () => {
    if (kind === 'reduce') { const [p, q] = pick(r, [[1, 2], [2, 3], [3, 4], [3, 5], [5, 6], [2, 5], [4, 7], [5, 8]]), m = R(r, 2, 6); return D(`${p * m}/${q * m} ＝`, frac(p, q), `${m}でわって${frac(p, q)}`, '約分した形で入力'); }
    let [a, b] = fr(r), [c, d] = fr(r);
    if (kind === 'add') return D(`${a}/${b} ＋ ${c}/${d} ＝`, frac(a * d + c * b, b * d), `通分して足して、約分。${frac(a * d + c * b, b * d)}`, '約分した形で入力');
    if (kind === 'sub') { if (a * d < c * b) [a, b, c, d] = [c, d, a, b]; if (a * d === c * b) { a = 1; b = 2; c = 1; d = 3; } return D(`${a}/${b} － ${c}/${d} ＝`, frac(a * d - c * b, b * d), `通分して引いて、約分。${frac(a * d - c * b, b * d)}`, '約分した形で入力'); }
    if (kind === 'mul') return D(`${a}/${b} × ${c}/${d} ＝`, frac(a * c, b * d), `分子どうし・分母どうしをかけて約分。${frac(a * c, b * d)}`, '約分した形で入力');
    return D(`${a}/${b} ÷ ${c}/${d} ＝`, frac(a * d, b * c), `わる数をひっくり返してかける。${frac(a * d, b * c)}`, '約分した形で入力');
  }).map((it) => ({ ...it, frac: true }));
  const orderG = (kind) => (r) => rows(10, () => {
    const b = R(r, 2, 9), c = R(r, 2, 9);
    if (kind === 'first') { const t = R(r, 0, 2), a = R(r, b * c + 3, b * c + 50); return t === 0 ? D(`${a} ＋ ${b} × ${c} ＝`, a + b * c, `${b}×${c}＝${b * c}を先に。${a}＋${b * c}＝${a + b * c}`) : t === 1 ? D(`${a} － ${b} × ${c} ＝`, a - b * c, `${b}×${c}＝${b * c}を先に。${a}－${b * c}＝${a - b * c}`) : D(`${b * c} ÷ ${c} ＋ ${a} ＝`, b + a, `${b * c}÷${c}＝${b}を先に。${b}＋${a}＝${b + a}`); }
    const a = R(r, 3, 30), e = R(r, 3, 12), f = R(r, 5, 30);
    return R(r, 0, 1) ? D(`( ${a} ＋ ${f} ) × ${c} ＝`, (a + f) * c, `かっこの中が先。${a}＋${f}＝${a + f}、×${c}＝${(a + f) * c}`) : D(`( ${f + c * e} － ${f} ) ÷ ${c} ＝`, e, `かっこの中が先。${f + c * e}－${f}＝${c * e}、÷${c}＝${e}`);
  });
  const mixG = (r) => [...addG(100, 9999, 100, 4999)(r).slice(0, 2), ...subG(1200, 9800, 130, 899)(r).slice(0, 1), ...mulG(12, 98, 12, 89)(r).slice(0, 2), ...divG(12, 39, 12, 39)(r).slice(0, 1), ...decMul(r).slice(0, 1), ...fracG('mul')(r).slice(0, 1), ...fracG('add')(r).slice(0, 1), ...orderG('paren')(r).slice(0, 1)];
  unit('drill-add', '計算ドリル① たし算・ひき算', '筆算の形が出ます。光っているマスに、1けたずつ数字を入れよう。', [
    ['① 2けた＋2けた', addC(12, 89, 12, 89, true)], ['② 3けた＋3けた（くり上がり）', addC(120, 899, 120, 899, true)], ['③ 4けた＋3けた', addC(1200, 9899, 120, 899)],
    ['④ 2けた－2けた', subC(30, 99, 12, 89, true)], ['⑤ 3けた－3けた（くり下がり）', subC(300, 999, 120, 899, true)], ['⑥ 4けた－3けた', subC(1200, 9800, 130, 899)]
  ]);
  unit('drill-mul', '計算ドリル② かけ算', '易しいかけ算から、だんだん大きい数へ。', [
    ['① 2けた×1けた', mulC(12, 99, 3, 9)], ['② 3けた×1けた', mulC(120, 987, 3, 9)], ['③ 2けた×2けた', mulC(12, 98, 12, 89)], ['④ 3けた×2けた', mulC(120, 987, 12, 89)]
  ]);
  unit('drill-div', '計算ドリル③ わり算', 'わり切れるわり算を、小さい数から順に。', [
    ['① 2けた÷1けた', divC(3, 9, 12, 19)], ['② 3けた÷1けた', divC(3, 9, 112, 299)], ['③ 2けた÷2けた', divC(12, 39, 2, 9)], ['④ 3けた÷2けた', divC(12, 39, 12, 39)]
  ]);
  unit('drill-dec', '計算ドリル④ 小数', '小数点の位置に気をつけて。', [['① 小数のたし算・ひき算（小数点をそろえる）', decASC], ['② 小数のかけ算（小数点をドラッグ）', decMulC], ['③ 小数のわり算（小数点をドラッグ）', decDivC]]);
  unit('drill-frac', '計算ドリル⑤ 分数', '答えは約分した形で入力します。「/」キーで分数の線を入れます。', [
    ['① 約分', fracC('reduce')], ['② 分数のたし算', fracC('add')], ['③ 分数のひき算', fracC('sub')], ['④ 分数のかけ算', fracC('mul')], ['⑤ 分数のわり算', fracC('div')]
  ]);
  unit('drill-order', '計算ドリル⑥ 計算の順番', 'かけ算・わり算を先に、かっこの中も先に。', [['① かけ算・わり算が先', orderC('first')], ['② かっこの計算', orderC('paren')]]);
  unit('drill-mix', '計算ドリル⑦ ぜんぶまぜて', 'いろいろな計算がまざります。', [['まぜまぜテスト', mixG]]);

  // 筆算ステップ① たし算・ひき算
  unit('hissan-add', '筆算ステップ① たし算・ひき算', '筆算のやり方を、1段ずつ確かめるコースです。やり方が分からないときに使ってね。', [
    ['くり上がりのたし算', (r) => {
      let a, b, c, d;
      do { a = R(r, 200, 899); b = R(r, 200, 899); } while (a % 10 + b % 10 < 10 || a % 100 + b % 100 < 100);
      do { c = R(r, 300, 799); d = R(r, 200, 799); } while (c % 10 + d % 10 < 10);
      const t = (n) => Math.floor(n / 10) % 10;
      return [
        N(`${a}＋${b} の筆算。一の位 ${a % 10}＋${b % 10} は？`, a % 10 + b % 10, '一の位どうしをたそう。10以上なら、1を十の位にくり上げるよ。', `${a % 10}＋${b % 10}＝${a % 10 + b % 10}。一の位は${(a % 10 + b % 10) % 10}、1を十の位へくり上げます。`),
        N(`つづき。十の位は、くり上がりの1も入れて ${t(a)}＋${t(b)}＋1 は？`, t(a) + t(b) + 1, 'くり上がった1をわすれずに足そう。', `${t(a)}＋${t(b)}＋1＝${t(a) + t(b) + 1}です。`),
        N(`${a}＋${b} ＝`, a + b, '一の位から順に、くり上がりに気をつけて。', `${a}＋${b}＝${a + b}です。`),
        N(`${c}＋${d} ＝`, c + d, '一の位から順に足していこう。', `${c}＋${d}＝${c + d}です。`)
      ];
    }],
    ['くり下がりのひき算', (r) => {
      let a, b, c, d;
      do { a = R(r, 1200, 4900); b = R(r, 210, 899); } while (a % 10 >= b % 10);
      do { c = R(r, 1000, 3900); d = R(r, 300, 899); } while (c % 10 >= d % 10);
      return [
        N(`${a}－${b} の一の位。${a % 10}は${b % 10}より小さいので十の位から1かりて ${10 + a % 10}－${b % 10} は？`, 10 + a % 10 - b % 10, '1かりると、一の位は10大きくなるよ。', `${10 + a % 10}－${b % 10}＝${10 + a % 10 - b % 10}です。`),
        N(`${a}－${b} ＝`, a - b, 'かりたぶん、十の位は1へらして計算しよう。', `${a}－${b}＝${a - b}です。`),
        N(`${c}－${d} ＝`, c - d, '一の位から、くり下がりに気をつけて。', `${c}－${d}＝${c - d}です。`),
        N(`${a}－${b}＝${a - b}。たしかめ算で ${a - b}＋${b} は？`, a, 'ひき算の答えにひいた数をもどして足すと、元の数になるよ。', `${a - b}＋${b}＝${a}。元の数にもどるので、計算が合っています。`)
      ];
    }]
  ]);

  // 筆算ドリル② かけ算
  unit('hissan-mul', '筆算ステップ② かけ算', 'かけ算の筆算を、部分ごとに分けて練習します。', [
    ['3けた×1けた', (r) => {
      const a = R(r, 120, 499), b = R(r, 3, 9), c = R(r, 150, 699), d = R(r, 3, 9);
      const carry = Math.floor((a % 10) * b / 10), t = Math.floor(a / 10) % 10;
      return [
        N(`${a}×${b} の一の位のかけ算 ${a % 10}×${b} は？`, (a % 10) * b, '一の位の数にかけるよ。2けたなら、十の位にくり上がる。', `${a % 10}×${b}＝${(a % 10) * b}です。`),
        N(`つぎに十の位。${t}×${b}＋くり上がりの${carry} は？`, t * b + carry, 'くり上がりを足すのをわすれずに。', `${t}×${b}＝${t * b}、これに${carry}を足して${t * b + carry}です。`),
        N(`${a}×${b} ＝`, a * b, '一の位、十の位、百の位の順にかけよう。', `${a}×${b}＝${a * b}です。`),
        N(`${c}×${d} ＝`, c * d, '右の位から順に、くり上がりに気をつけて。', `${c}×${d}＝${c * d}です。`)
      ];
    }],
    ['2けた×2けた', (r) => {
      const a = R(r, 12, 49), b = R(r, 12, 39), c = R(r, 13, 48), d = R(r, 14, 38);
      const b1 = b % 10, b2 = b - b1;
      return [
        N(`${a}×${b} の筆算。まず ${a}×${b1} は？`, a * b1, '一の位の数 ' + b1 + ' だけをかけるよ。', `${a}×${b1}＝${a * b1}。これが1段目です。`),
        N(`つぎに ${a}×${b2}（十の位の${b2 / 10}は、10倍の位）は？`, a * b2, `${a}×${b2 / 10}をして、0を1つつけるよ。`, `${a}×${b2 / 10}＝${a * b2 / 10}、0をつけて${a * b2}です。`),
        N(`1段目と2段目を足す。${a * b1}＋${a * b2} は？`, a * b, '2つの部分をたすと答えになるよ。', `${a * b1}＋${a * b2}＝${a * b}です。`),
        N(`${c}×${d} ＝`, c * d, '2つの部分に分けて、あとで足そう。', `${c}×${d}＝${c * d}です。`)
      ];
    }],
    ['3けた×2けた', (r) => {
      const a = R(r, 120, 399), b = R(r, 12, 29), c = R(r, 150, 499), d = R(r, 13, 29);
      return [
        N(`${a}×${b % 10} は？`, a * (b % 10), '一の位の数だけをかけよう。', `${a}×${b % 10}＝${a * (b % 10)}です。`),
        N(`${a}×${b - b % 10} は？`, a * (b - b % 10), `${a}×${(b - b % 10) / 10}の答えに0を1つつけるよ。`, `${a}×${(b - b % 10) / 10}＝${a * (b - b % 10) / 10}、0をつけて${a * (b - b % 10)}です。`),
        N(`${a}×${b} ＝`, a * b, '2つの部分を足そう。', `${a}×${b}＝${a * b}です。`),
        N(`${c}×${d} ＝`, c * d, '部分に分けて、ミスのないように。', `${c}×${d}＝${c * d}です。`)
      ];
    }]
  ]);

  // 筆算ドリル③ わり算
  unit('hissan-div', '筆算ステップ③ わり算', 'わり算の筆算は「立てる・かける・ひく・おろす」。見当のつけ方から練習しよう。', [
    ['2けた÷1けた', (r) => {
      const d = R(r, 3, 8), q = R(r, 11, Math.floor(99 / d)), a = d * q;
      const d2 = R(r, 4, 9), q2 = R(r, 12, 99 / d2 | 0), rem = R(r, 1, d2 - 1), a2 = d2 * q2 + rem;
      return [
        N(`${a}÷${d} で、商の十の位に立つ数は？（${a}の十の位 ${Math.floor(a / 10)} を ${d} でわる）`, Math.floor(q / 10), '十の位の数を わる数でわって、整数の部分を見るよ。', `${q}の十の位は${Math.floor(q / 10)}です。`),
        N(`${a}÷${d} ＝`, q, '立てる・かける・ひく・おろすをくり返そう。', `${a}÷${d}＝${q}です。`),
        N(`${a2}÷${d2} の商は？（あまりが出るよ）`, q2, 'わり切れなくても、商は整数でそのまま出す。', `${d2}×${q2}＝${d2 * q2}、${a2}－${d2 * q2}＝${rem}で、商は${q2}です。`),
        N(`${a2}÷${d2} の あまりは？`, rem, 'あまりは、わる数より小さいよ。', `${a2}÷${d2}＝${q2}あまり${rem}です。`)
      ];
    }],
    ['3けた÷2けた', (r) => {
      const b = R(r, 12, 35), qq = R(r, 12, Math.floor(950 / b)), a = b * qq;
      const b2 = R(r, 13, 39), q2 = R(r, 12, Math.floor(980 / b2)), a2 = b2 * q2;
      const tens = Math.floor(qq / 10);
      return [
        N(`${a}÷${b}。商の十の位に ${tens} が立つ。${b}×${tens * 10} をひいた あまりは？`, a - b * tens * 10, `${b}×${tens}に0をつけたものを ${a} からひくよ。`, `${b}×${tens * 10}＝${b * tens * 10}、${a}－${b * tens * 10}＝${a - b * tens * 10}です。`),
        N(`${a}÷${b} ＝`, qq, 'わる数に何をかけると近くなるか、見当をつけよう。', `${b}×${qq}＝${a}なので、答えは${qq}です。`),
        N(`${a2}÷${b2} ＝`, q2, 'わる数を10倍、20倍…して見当をつけよう。', `${b2}×${q2}＝${a2}なので、答えは${q2}です。`),
        N(`たしかめ算。${b}×${qq} ＝`, a, 'わり算の答えとわる数をかけると、元の数になるよ。', `${b}×${qq}＝${a}です。`)
      ];
    }]
  ]);

  // 筆算ドリル④ 小数・分数
  unit('hissan-dec', '筆算ステップ④ 小数と分数', '小数点の位置と、約分・通分を、一つずつたしかめよう。', [
    ['小数のかけ算', (r) => {
      const x = R(r, 2, 9), y = R(r, 2, 9), a = R(r, 12, 48), b = R(r, 3, 9), x2 = R(r, 12, 39), y2 = R(r, 3, 9);
      return [
        N(`0.${x}×0.${y}。まず小数点をわすれて ${x}×${y} は？`, x * y, '小数点は気にせず、整数のかけ算をするよ。', `${x}×${y}＝${x * y}です。`),
        N(`0.${x}×0.${y}。0.${x}は小数点以下1けた、0.${y}も1けた。答えの小数点以下は何けた？`, 2, 'かけられる数とかける数の、小数点以下のけた数を足すよ。', '1けた＋1けたで、答えは小数点以下2けたです。'),
        N(`0.${x}×0.${y} ＝`, fmt(x * y / 100), '整数の答えに、小数点を2けた分うつそう。', `${x}×${y}＝${x * y}、小数点以下2けたで${fmt(x * y / 100)}です。`),
        N(`${fmt(a / 10)}×${b} ＝`, fmt(a * b / 10), `${a}×${b}を計算してから、小数点を1けたもどそう。`, `${a}×${b}＝${a * b}、小数点以下1けたで${fmt(a * b / 10)}です。`),
        N(`${fmt(x2 / 10)}×${y2} ＝`, fmt(x2 * y2 / 10), '整数でかけてから、小数点をもどそう。', `${x2}×${y2}＝${x2 * y2}、小数点以下1けたで${fmt(x2 * y2 / 10)}です。`)
      ].slice(0, 4);
    }],
    ['小数のわり算', (r) => {
      const ds = [2, 4, 5], d = pick(r, ds), m = R(r, 3, 15), d2 = pick(r, ds), m2 = R(r, 4, 16), p = R(r, 3, 9);
      return [
        N(`${p}÷0.5。わる数を10倍して0.5→5にするので、わられる数も10倍して ${p * 10}÷5 は？`, p * 2, '両方に同じ数をかけても、答えは変わらないよ。', `${p}÷0.5＝${p * 10}÷5＝${p * 2}です。`),
        N(`${fmt(d * m / 10)}÷0.${d} ＝`, m, '両方を10倍して、整数のわり算にしよう。', `${d * m}÷${d}＝${m}です。`),
        N(`${fmt(d2 * m2 / 10)}÷0.${d2} ＝`, m2, '両方を10倍すると計算しやすいよ。', `${d2 * m2}÷${d2}＝${m2}です。`),
        N(`${fmt(m * 0.5)}÷0.5 ＝`, m, '0.5でわるのは、2倍するのと同じだよ。', `0.5でわると2倍になります。${m * 0.5}×2＝${m}です。`)
      ];
    }],
    ['約分と通分', (r) => {
      const pairs = [[1, 2], [2, 3], [3, 4], [3, 5], [5, 6], [2, 5], [4, 7], [5, 8]];
      const [p, q] = pick(r, pairs), m = R(r, 2, 6), [p2, q2] = pick(r, pairs), m2 = R(r, 3, 7);
      const d1 = R(r, 2, 6), d2 = pick(r, [3, 4, 5, 6, 8].filter((x) => x !== d1));
      return [
        N(`${p * m}/${q * m} を約分する。分子と分母の最大公約数は？`, m, '分子と分母の両方をわり切れる、いちばん大きい数を探そう。', `${p * m}と${q * m}の最大公約数は${m}です。`),
        N(`${p * m}/${q * m} を約分すると？`, frac(p, q), '最大公約数でわる。', `${m}でわって、${p}/${q}です。`, { frac: true }),
        N(`${p2 * m2}/${q2 * m2} を約分すると？`, frac(p2, q2), '分子と分母を同じ数でわる。', `${m2}でわって、${p2}/${q2}です。`, { frac: true }),
        N(`1/${d1} と 1/${d2} を通分するとき、分母は最小でいくつ？`, lcm(d1, d2), '2つの分母の最小公倍数だよ。', `${d1}と${d2}の最小公倍数は${lcm(d1, d2)}です。`)
      ];
    }],
    ['分数のかけ算・わり算', (r) => {
      const a = R(r, 1, 5), b = R(r, a + 1, 8), c = R(r, 1, 5), d = R(r, 2, 8), e = pick(r, [[0.5, '1/2'], [0.25, '1/4'], [0.2, '1/5'], [0.4, '2/5'], [0.6, '3/5'], [0.75, '3/4'], [0.8, '4/5']]);
      const [fn, fd] = e[1].split('/').map(Number);
      return [
        N(`${fmt(e[0])}を分数にすると？`, e[1], '小数を10や100の分母の分数にして、約分しよう。', `${fmt(e[0])}＝${e[1]}です。`, { frac: true }),
        N(`(${a}/${b})×(${c}/${d}) ＝（約分した形で）`, frac(a * c, b * d), '分子どうし、分母どうしをかけて、約分する。', `${a * c}/${b * d}を約分して${frac(a * c, b * d)}です。`, { frac: true }),
        N(`(${a}/${b})÷(${c}/${d}) ＝（約分した形で）`, frac(a * d, b * c), 'わる数の分母と分子を入れかえて、かけ算にしよう。', `(${a}/${b})×(${d}/${c})＝${a * d}/${b * c}。約分して${frac(a * d, b * c)}です。`, { frac: true }),
        N(`(${a}/${b})×${fmt(e[0])} ＝（分数で）`, frac(a * fn, b * fd), `${fmt(e[0])}を${e[1]}にして、かけ算しよう。`, `(${a}/${b})×(${e[1]})＝${frac(a * fn, b * fd)}です。`, { frac: true })
      ];
    }],
    ['計算の順番', (r) => {
      const c = R(r, 2, 6), q = R(r, 2, 9), b = c * q, k = R(r, 3, 12), a = b + c * k, e = R(r, 2, 5), f = R(r, 2, 6), g = R(r, 2, 9);
      const a2 = R(r, 30, 90);
      return [
        MC(`${a2}－${b}÷${c} は、どこから先に計算する？`, `${b}÷${c}`, [`${a2}－${b}`, '左から順に'], 'かけ算・わり算は、たし算・ひき算より先だよ。', `わり算が先なので、${b}÷${c}から計算します。`),
        N(`${a2}－${b}÷${c} ＝`, a2 - q, 'わり算を先に。そのあとでひく。', `${b}÷${c}＝${q}、${a2}－${q}＝${a2 - q}です。`),
        N(`(${a}－${b})÷${c} ＝`, k, 'かっこの中を先に。', `かっこの中は${a - b}、${a - b}÷${c}＝${k}です。`),
        N(`(${e}＋${f})×${g}－${e} ＝`, (e + f) * g - e, 'かっこの中、かけ算、ひき算の順。', `${e}＋${f}＝${e + f}、×${g}＝${(e + f) * g}、－${e}＝${(e + f) * g - e}です。`)
      ];
    }]
  ]);

  // 考え方の練習（数字をかんたんに）
  unit('think', '式の立て方（かんたんな数字で）', '答えより「どんな式にするか」が大事。数字を小さくして、考え方だけ確かめよう。', [
    ['面積と周りの長さ', (r) => {
      const a = R(r, 2, 9), b = R(r, 2, 9) === a ? a + 1 : R(r, 2, 9), A = a * b;
      return [
        MC(`たて${a}m、よこ${b}mの長方形。面積を出す式は？`, `${a}×${b}`, [`${a}＋${b}`, `(${a}＋${b})×2`], '面積は「たて×よこ」。', `面積は たて×よこ で、${a}×${b}＝${A}㎡です。`),
        MC(`たて${a}m、よこ${b}mの長方形。周りの長さを出す式は？`, `(${a}＋${b})×2`, [`${a}×${b}`, `${a}＋${b}`], '周りは「たて＋よこ」を2倍。', `(${a}＋${b})×2＝${(a + b) * 2}mです。`),
        MC(`面積が${A}㎡で、たてが${a}mの長方形。よこを出す式は？`, `${A}÷${a}`, [`${A}×${a}`, `${A}－${a}`], '面積＝たて×よこ。よこ＝面積÷たて。', `よこは ${A}÷${a}＝${b}mです。`),
        N(`たて${a}m、よこ${b}mの長方形の面積は？（㎡）`, A, 'たて×よこ。', `${a}×${b}＝${A}です。`)
      ];
    }],
    ['速さの式', (r) => {
      const v = pick(r, [20, 30, 40, 50, 60, 80]), h = R(r, 2, 5), d = v * h;
      return [
        MC(`時速${v}kmで${h}時間進む。道のりを出す式は？`, `${v}×${h}`, [`${v}÷${h}`, `${v}＋${h}`], '道のり＝速さ×時間。', `${v}×${h}＝${d}kmです。`),
        MC(`${d}kmを${h}時間で進む。速さを出す式は？`, `${d}÷${h}`, [`${d}×${h}`, `${h}÷${d}`], '速さ＝道のり÷時間。', `${d}÷${h}＝${v}。時速${v}kmです。`),
        MC(`${d}kmの道のりを時速${v}kmで進む。時間を出す式は？`, `${d}÷${v}`, [`${v}÷${d}`, `${d}×${v}`], '時間＝道のり÷速さ。', `${d}÷${v}＝${h}時間です。`),
        N(`時速${v}kmで${h}時間進むと、道のりは何km？`, d, '速さ×時間。', `${v}×${h}＝${d}です。`)
      ];
    }],
    ['割合の式', (r) => {
      const base = pick(r, [100, 200, 400, 500]), p = pick(r, [10, 20, 25, 50]);
      return [
        MC(`${base}円の${p}%は何円？ 式は？`, `${base}×${p / 100}`, [`${base}÷${p / 100}`, `${base}＋${p}`], '割合のとき、もとにする量にかける。', `${base}×${p / 100}＝${base * p / 100}円です。`),
        MC(`${base}円の${p}%引きのねだんを出す式は？`, `${base}×${(100 - p) / 100}`, [`${base}×${p / 100}`, `${base}×${(100 + p) / 100}`], '「引き」なら、1－割合をかける。', `${base}×${(100 - p) / 100}＝${base * (100 - p) / 100}円です。`),
        MC(`${base * p / 100}円は${base}円の何％？ 式は？`, `${base * p / 100}÷${base}×100`, [`${base}÷${base * p / 100}×100`, `${base * p / 100}×${base}÷100`], '何％か＝くらべる量÷もとにする量。', `${base * p / 100}÷${base}×100＝${p}％です。`),
        MC(`ある数の${p}%が${base * p / 100}。ある数を出す式は？`, `${base * p / 100}÷${p / 100}`, [`${base * p / 100}×${p / 100}`, `${base * p / 100}－${p}`], '「もとにする量」＝くらべる量÷割合。', `${base * p / 100}÷${p / 100}＝${base}です。`)
      ];
    }]
  ]);

  // 単位かんさん（細かい段階）
  unit('units', '単位かんさん（ステップ式）', '「1kg＝何g」から順番に。どの段階でつまずくか、たしかめながら進もう。', [
    ['長さ・重さ・かさの関係', (r) => {
      const all = [['1kgは何g？', 1000], ['1tは何kg？', 1000], ['1Lは何mL？', 1000], ['1mは何cm？', 100], ['1kmは何m？', 1000], ['1cmは何mm？', 10], ['1Lは何dL？', 10], ['1時間は何分？', 60], ['1分は何秒？', 60], ['1億は1万の何こ分？', 10000], ['1mLは何cm³？', 1]];
      return shuf(r, all).slice(0, 4).map(([q, n]) => N(q, n, 'まず、この関係をおぼえよう。', `答えは${n}です。`));
    }],
    ['g と kg', (r) => {
      const g = R(r, 11, 99) * 100, kg = fmt(R(r, 12, 98) / 10), g2 = R(r, 2, 19) * 50;
      return [
        N('1kgは何g？', 1000, 'kは「千」の意味だよ。', '1kg＝1000gです。'),
        N(`${g}g は何kg？（1000gが1kg）`, fmt(g / 1000), 'gからkgへは、1000でわる（小数点を左に3けた）。', `${g}÷1000＝${fmt(g / 1000)}kgです。`),
        N(`${kg}kg は何g？`, fmt(kg * 1000), 'kgからgへは、1000をかける（小数点を右に3けた）。', `${kg}×1000＝${fmt(kg * 1000)}gです。`),
        N(`${g2}g は何kg？`, fmt(g2 / 1000), '1000でわって小数にしよう。', `${g2}÷1000＝${fmt(g2 / 1000)}kgです。`)
      ];
    }],
    ['L と mL・cm³', (r) => {
      const ml = R(r, 3, 29) * 100, L = fmt(R(r, 11, 59) / 10), ml2 = R(r, 2, 19) * 50;
      return [
        N('1Lは何mL？', 1000, 'ミリは千分の1。', '1L＝1000mLです。'),
        N(`${ml}mL は何L？`, fmt(ml / 1000), 'mLからLへは、1000でわる。', `${ml}÷1000＝${fmt(ml / 1000)}Lです。`),
        N(`${L}L は何mL？`, fmt(L * 1000), 'Lからmlへは、1000をかける。', `${L}×1000＝${fmt(L * 1000)}mLです。`),
        N(`${ml2}cm³ は何L？（1cm³＝1mL）`, fmt(ml2 / 1000), '1cm³は1mL。それを1000でわってLにする。', `${ml2}cm³＝${ml2}mL＝${fmt(ml2 / 1000)}Lです。`)
      ];
    }],
    ['長さと時間', (r) => {
      const cm = R(r, 12, 98) * 10, m = fmt(R(r, 11, 99) / 10), km = fmt(R(r, 12, 99) / 10), h = pick(r, [1.5, 2.5, 0.5, 3.5]), min = pick(r, [30, 45, 75, 90, 150]);
      return [
        N(`${cm}cm は何m？`, fmt(cm / 100), '1m＝100cm。100でわる。', `${cm}÷100＝${fmt(cm / 100)}mです。`),
        N(`${m}m は何cm？`, fmt(m * 100), '100をかける。', `${m}×100＝${fmt(m * 100)}cmです。`),
        N(`${km}km は何m？`, fmt(km * 1000), '1km＝1000m。', `${km}×1000＝${fmt(km * 1000)}mです。`),
        N(`${h}時間は何分？`, h * 60, '1時間＝60分。60をかける。', `${h}×60＝${h * 60}分です。`),
        N(`${min}分は何時間？（小数で）`, fmt(min / 60), '60でわる。', `${min}÷60＝${fmt(min / 60)}時間です。`)
      ].slice(0, 4);
    }],
    ['まぜた単位の計算', (r) => {
      const t = pick(r, [0.2, 0.3, 0.4, 0.5, 0.6]), kg = R(r, 5, 18) * 10, g = R(r, 2, 19) * 1000;
      const w = fmt(t * 1000 - kg + g / 1000), t2 = pick(r, [0.2, 0.4, 0.5, 0.6, 0.7]), kg2 = R(r, 4, 15) * 10, g2 = R(r, 3, 15) * 1000;
      return [
        N(`${t}t は何kg？`, fmt(t * 1000), '1t＝1000kg。', `${t}×1000＝${fmt(t * 1000)}kgです。`),
        N(`${g}g は何kg？`, fmt(g / 1000), '1000でわる。', `${g}÷1000＝${fmt(g / 1000)}kgです。`),
        N(`${t}t－${kg}kg＋${g}g ＝ □kg`, w, '全部kgにそろえてから計算しよう。', `${fmt(t * 1000)}－${kg}＋${fmt(g / 1000)}＝${w}kgです。`),
        N(`${t2}t－${kg2}kg＋${g2}g ＝ □kg`, fmt(t2 * 1000 - kg2 + g2 / 1000), 'まず全部kgに。', `${fmt(t2 * 1000)}－${kg2}＋${fmt(g2 / 1000)}＝${fmt(t2 * 1000 - kg2 + g2 / 1000)}kgです。`)
      ];
    }],
    ['億・万の単位', (r) => {
      const a = R(r, 2, 9), b = pick(r, [2, 4, 5, 8]) * 1000, k = R(r, 2, 9);
      return [
        N('1億は1万の何こ分？', 10000, '1億＝10000万。', '1億＝10000万です。'),
        N(`${a}億 は何万？`, a * 10000, '1億は10000万。', `${a}×10000＝${a * 10000}万です。`),
        N(`${a}億÷${b}万 は、${a * 10000}万÷${b}万。${a * 10000}÷${b} ＝`, fmt(a * 10000 / b), '同じ「万」どうしでわると、単位が消えるよ。', `${a * 10000}÷${b}＝${fmt(a * 10000 / b)}です。`),
        N(`${k}億÷${b}万 ＝`, fmt(k * 10000 / b), '万にそろえてわり算。', `${k * 10000}÷${b}＝${fmt(k * 10000 / b)}です。`)
      ];
    }]
  ]);

  // 受験ふう応用

  unit('shape', '図形と面積（図を見て）', '図を見て、面積を段階ごとに求めます。長方形→円→おうぎ形→ひもで動ける範囲へ。', [
    ['長方形とL字の面積', (r) => {
      const a = R(r, 3, 8), b = R(r, a + 1, 12), W = R(r, 6, 12), H = R(r, 5, 9), w = R(r, 2, W - 3), h = R(r, 2, H - 2);
      return [
        N(`この長方形の面積は？（㎡）`, a * b, 'たて×よこ。', `${a}×${b}＝${a * b}㎡です。`, { svg: rectFig(a, b), alt: `たて${a}m、よこ${b}mの長方形` }),
        N(`この長方形の周りの長さは？（m）`, (a + b) * 2, '(たて＋よこ)×2。', `(${a}＋${b})×2＝${(a + b) * 2}mです。`, { svg: rectFig(a, b), alt: `たて${a}m、よこ${b}mの長方形` }),
        N(`大きな長方形（${W}m×${H}m）から、かどの${w}m×${h}mを取った形。取った部分の面積は？（㎡）`, w * h, '取った部分もたて×よこ。', `${w}×${h}＝${w * h}㎡です。`, { svg: lFig(W, H, w, h), alt: `L字の図形` }),
        N(`上の図形の面積は？（㎡）`, W * H - w * h, '大きい長方形の面積から、取った部分をひく。', `${W}×${H}－${w}×${h}＝${W * H - w * h}㎡です。`, { svg: lFig(W, H, w, h), alt: `L字の図形` })
      ];
    }],
    ['円と半円（円周率3.14）', (r) => {
      const rr = pick(r, [2, 4, 5, 10]), r2 = pick(r, [2, 4, 6, 10]);
      return [
        N(`半径${rr}cmの円の面積は？（cm²、円周率3.14）`, fmt(3.14 * rr * rr), '半径×半径×3.14。', `${rr}×${rr}×3.14＝${fmt(3.14 * rr * rr)}cm²です。`, { svg: circleFig(rr, 'full'), alt: '円' }),
        N(`半径${rr}cmの円の円周は？（cm、円周率3.14）`, fmt(3.14 * rr * 2), '直径×3.14。直径は半径の2倍。', `${rr * 2}×3.14＝${fmt(3.14 * rr * 2)}cmです。`, { svg: circleFig(rr, 'full'), alt: '円' }),
        N(`半径${r2}cmの半円の面積は？（cm²）`, fmt(3.14 * r2 * r2 / 2), '円の面積を2でわる。', `${r2}×${r2}×3.14÷2＝${fmt(3.14 * r2 * r2 / 2)}cm²です。`, { svg: circleFig(r2, 'half'), alt: '半円' }),
        N(`半径${r2}cmの4分の1の円の面積は？（cm²）`, fmt(3.14 * r2 * r2 / 4), '円の面積を4でわる。', `${r2}×${r2}×3.14÷4＝${fmt(3.14 * r2 * r2 / 4)}cm²です。`, { svg: circleFig(r2, 'quarter'), alt: '4分の1の円' })
      ];
    }],
    ['おうぎ形', (r) => {
      const cleanSector = (rad, angle) => (314 * rad * rad * angle) % 360 === 0;
      const pickRadius = (angle) => {
        const cands = [2, 4, 6, 10].filter((rad) => cleanSector(rad, angle));
        return pick(r, cands.length ? cands : [6]);
      };
      const [deg, fr] = pick(r, [[90, '1/4'], [180, '1/2'], [270, '3/4'], [60, '1/6'], [120, '1/3']]);
      const rr = pickRadius(deg);
      const [d2, f2] = pick(r, [[90, 4], [180, 2], [60, 6], [120, 3]].filter(([a]) => a !== deg));
      const r2 = pickRadius(d2);
      return [
        N(`中心角${deg}°は、円全体（360°）の何分の何？（分数で）`, fr, `${deg}÷360 を約分しよう。`, `${deg}÷360＝${fr}です。`, { frac: true, svg: sectorFig(rr, deg), alt: `中心角${deg}度のおうぎ形` }),
        N(`この円全体の面積は？（半径${rr}cm、円周率3.14）`, fmt(3.14 * rr * rr), '半径×半径×3.14。', `${rr}×${rr}×3.14＝${fmt(3.14 * rr * rr)}です。`, { svg: sectorFig(rr, deg), alt: `中心角${deg}度のおうぎ形` }),
        N(`このおうぎ形の面積は？（cm²）`, fmt(3.14 * rr * rr * deg / 360), '円の面積×(中心角÷360)。', `${fmt(3.14 * rr * rr)}×${fr}＝${fmt(3.14 * rr * rr * deg / 360)}cm²です。`, { svg: sectorFig(rr, deg), alt: `中心角${deg}度のおうぎ形` }),
        N(`半径${r2}cm、中心角${d2}°のおうぎ形の面積は？（cm²）`, fmt(3.14 * r2 * r2 / f2), `円の面積を${f2}でわる。`, `${r2}×${r2}×3.14÷${f2}＝${fmt(3.14 * r2 * r2 / f2)}cm²です。`, { svg: sectorFig(r2, d2), alt: `中心角${d2}度のおうぎ形` })
      ];
    }],
    ['犬のひも①（3/4円）', (r) => {
      const R_ = pick(r, [4, 6, 8, 10]), ww = R(r, 2, R_ - 1);
      return [
        N(`長さ${R_}mのひもで犬をかべの角につなぐ。かべの中には入れないので、動ける円は何分の何？（分数で）`, '3/4', 'かべの角は90°。のこりは270°。', '360°－90°＝270°で、円の3/4です。', { frac: true, svg: dogFig(R_, ww, false), alt: 'かべの角につながれた犬' }),
        N(`半径${R_}mの円の面積は？（㎡、円周率3.14）`, fmt(3.14 * R_ * R_), '半径×半径×3.14。', `${R_}×${R_}×3.14＝${fmt(3.14 * R_ * R_)}㎡です。`, { svg: dogFig(R_, ww, false), alt: 'かべの角につながれた犬' }),
        N(`その3/4、つまり犬が動ける範囲の面積は？（㎡）`, fmt(3.14 * R_ * R_ * 3 / 4), '円の面積×3/4。', `${fmt(3.14 * R_ * R_)}×3/4＝${fmt(3.14 * R_ * R_ * 3 / 4)}㎡です。`, { svg: dogFig(R_, ww, false), alt: 'かべの角につながれた犬' })
      ];
    }],
    ['犬のひも②（まわりこむ）', (r) => {
      const R_ = pick(r, [6, 8, 10]), extra = pick(r, [2, 4]), ww = R_ - extra;
      return [
        N(`ひも${R_}mで、かべ（${ww}m）にそって進むとかべのはしにつく。そこからのこりのひもは何m？`, extra, 'ひもの長さ－かべの長さ。', `${R_}－${ww}＝${extra}mです。`, { svg: dogFig(R_, ww, true), alt: 'かべをまわりこむ犬' }),
        N(`はしでのこり${extra}mのひもが、4分の1の円を回る。その面積は？（㎡、円周率3.14）`, fmt(3.14 * extra * extra / 4), '半径×半径×3.14÷4。', `${extra}×${extra}×3.14÷4＝${fmt(3.14 * extra * extra / 4)}㎡です。`, { svg: dogFig(R_, ww, true), alt: 'かべをまわりこむ犬' }),
        N(`もとの3/4円（半径${R_}m）の面積は？（㎡）`, fmt(3.14 * R_ * R_ * 3 / 4), '半径×半径×3.14×3/4。', `${R_}×${R_}×3.14×3/4＝${fmt(3.14 * R_ * R_ * 3 / 4)}㎡です。`, { svg: dogFig(R_, ww, true), alt: 'かべをまわりこむ犬' }),
        N(`犬が動ける範囲のぜんぶの面積は？（㎡）`, fmt(3.14 * R_ * R_ * 3 / 4 + 3.14 * extra * extra / 4), '3/4円の面積と、4分の1円の面積を足す。', `${fmt(3.14 * R_ * R_ * 3 / 4)}＋${fmt(3.14 * extra * extra / 4)}＝${fmt(3.14 * R_ * R_ * 3 / 4 + 3.14 * extra * extra / 4)}㎡です。`, { svg: dogFig(R_, ww, true), alt: 'かべをまわりこむ犬' })
      ];
    }]
  ]);

  unit('graph', 'グラフを読む・選ぶ', '棒グラフ（柱状グラフ）を読んで、人数や割合を出します。グラフの形を選ぶ問題もあります。', [
    ['柱状グラフの読みとり', (r) => {
      const counts = [R(r, 1, 3), R(r, 3, 5), R(r, 5, 8), R(r, 3, 6), R(r, 1, 3)], labels = ['5', '10', '15', '20', '25'];
      const total = counts.reduce((a, b) => a + b, 0), mx = Math.max(...counts), figure = histFig(counts, ['5〜', '10〜', '15〜', '20〜', '25〜'], '人');
      const over = counts[3] + counts[4];
      return [
        N('グラフの「15〜」（15回以上20回未満）の人数は？', counts[2], '棒の高さを、左のめもりで読もう。', `${counts[2]}人です。`, { svg: figure, alt: '回数の柱状グラフ' }),
        N('全員で何人？', total, '5本の棒の高さを全部足す。', `${counts.join('＋')}＝${total}人です。`, { svg: figure, alt: '回数の柱状グラフ' }),
        N('20回以上（20〜と25〜）の人は何人？', over, '右の2本を足す。', `${counts[3]}＋${counts[4]}＝${over}人です。`, { svg: figure, alt: '回数の柱状グラフ' }),
        N(`20回以上の人は全体の何％？（四捨五入して整数で）`, Math.round(over / total * 100), '人数÷全体×100。', `${over}÷${total}×100＝${fmt(over / total * 100)}で、約${Math.round(over / total * 100)}％です。`, { svg: figure, alt: '回数の柱状グラフ' })
      ];
    }],
    ['中央値と最大・最小', (r) => {
      const counts = [R(r, 1, 3), R(r, 2, 5), R(r, 4, 8), R(r, 3, 6), R(r, 1, 3)], labels = ['5〜10回', '10〜15回', '15〜20回', '20〜25回', '25〜30回'];
      const total = counts.reduce((a, b) => a + b, 0), figure = histFig(counts, ['5〜', '10〜', '15〜', '20〜', '25〜'], '人');
      let acc = 0, mid = 0;
      const target = Math.ceil(total / 2);
      counts.forEach((c, i) => { if (acc < target && acc + c >= target) mid = i; acc += c; });
      const top = counts.indexOf(Math.max(...counts));
      return [
        N('全員で何人？', total, '棒の高さを全部足す。', `${counts.join('＋')}＝${total}人です。`, { svg: figure, alt: '回数の柱状グラフ' }),
        N(`少ない方から数えて、まん中の人は何番目？（人数が${total}人）`, target, `${total}÷2を切り上げ、または(${total}＋1)÷2。`, `まん中は${target}番目です。`, { svg: figure, alt: '回数の柱状グラフ' }),
        MC('そのまん中の人（中央値の人）がいる階級は？', labels[mid], [labels[(mid + 1) % 5], labels[(mid + 4) % 5]], '少ない階級から人数を足していこう。', `${target}番目の人は${labels[mid]}の階級です。`, { svg: figure, alt: '回数の柱状グラフ' }),
        MC('いちばん人数が多い階級は？', labels[top], [labels[(top + 2) % 5], labels[(top + 3) % 5]], '棒がいちばん高いところ。', `${labels[top]}の階級が${counts[top]}人でいちばん多いです。`, { svg: figure, alt: '回数の柱状グラフ' })
      ];
    }],
    ['グラフの形を選ぶ（水そう）', (r) => {
      const order = shuf(r, ['line', 'curve', 'jump']), names = ['ア', 'イ', 'ウ'];
      const figure = svg(300, 130, order.map((kind, i) => plot(20 + i * 98, 14, kind, names[i])).join(''));
      const right = names[order.indexOf('line')], jump = names[order.indexOf('jump')], curve = names[order.indexOf('curve')];
      return [
        MC('水そうに、一定の速さで水を入れる。時間(x)と水の深さ(y)のグラフはどれ？', right, [curve, jump], '時間が2倍になると、深さも2倍になるよ。0からはじまる直線。', '一定の速さで入れると、深さは時間に比例します。原点を通る右上がりの直線です。', { svg: figure, alt: 'ア、イ、ウの3つのグラフ' }),
        MC('「水を入れはじめたとき、すでに水が少し入っている」ときのグラフは？', jump, [right, curve], 'はじめの深さが0ではないグラフを探そう。', 'はじめから水が入っていると、グラフは0より上から始まります。', { svg: figure, alt: 'ア、イ、ウの3つのグラフ' }),
        MC('時間がたつほど、深さが増えにくくなるグラフは？', curve, [right, jump], '右にいくほど、ゆるやかになる曲線。', '曲線で、だんだんゆるやかになるグラフです。', { svg: figure, alt: 'ア、イ、ウの3つのグラフ' })
      ];
    }],
    ['グラフから時間を出す', (r) => {
      const combos = [];
      for (const k of [0.2, 0.25, 0.3, 0.4, 0.5]) for (const depth of [40, 50, 60, 80, 100]) for (const p of [0.5, 0.6, 0.7, 0.8]) {
        const target = depth * p, time = target / k;
        if (Math.abs(time - Math.round(time)) < 1e-9 && time > 20 && time < 300) combos.push([k, depth, p, target, Math.round(time)]);
      }
      const [k, depth, p, target, time] = pick(r, combos);
      const figure = lineFig(k, 50, 'cm');
      return [
        N(`毎分${fmt(k)}cmの深さで水がたまる（グラフ）。10分では何cm？`, fmt(k * 10), '1分の深さ×10分。', `${fmt(k)}×10＝${fmt(k * 10)}cmです。`, { svg: figure, alt: '水の深さのグラフ' }),
        N(`深さ${depth}cmのプールの${Math.round(p * 10)}割まで入れたい。何cm？`, fmt(target), '深さ×割合。', `${depth}×${p}＝${fmt(target)}cmです。`),
        N(`毎分${fmt(k)}cmで${fmt(target)}cmたまるのに何分かかる？`, time, '深さ÷1分の深さ。', `${fmt(target)}÷${fmt(k)}＝${time}分です。`),
        N(`${time}分は、何時間何分？「時間」の数だけ答えよう。`, Math.floor(time / 60), '60分で1時間。', `${time}÷60＝${Math.floor(time / 60)}あまり${time % 60}。${Math.floor(time / 60)}時間${time % 60}分です。`)
      ];
    }]
  ]);

  unit('apply1', '応用① がい数・平均', '過去問に出る形を、手順ごとに分けて練習します。', [
    ['がい数', (r) => {
      const n = R(r, 2000, 9800), n5 = R(r, 12000, 98000) + R(r, 1, 99), h = R(r, 21, 79), t = R(r, 120, 820);
      return [
        N(`${n}を四捨五入して、百の位までのがい数にすると？`, Math.round(n / 100) * 100, '百の位の1つ下（十の位）を見て、5以上なら切り上げ。', `十の位の数を見て、${Math.round(n / 100) * 100}です。`),
        N(`${n5}を四捨五入して、上から2けたのがい数にすると？`, Math.round(n5 / 1000) * 1000, '上から3けた目（百の位）を見て四捨五入。', `百の位を見て、${Math.round(n5 / 1000) * 1000}です。`),
        N(`四捨五入して百の位までのがい数にすると ${h}00 になる整数のうち、いちばん小さい数は？`, h * 100 - 50, `十の位が5以上のときに${h}00になる、いちばん小さい数は？`, `${h * 100 - 50}以上${h * 100 + 50}未満なので、いちばん小さいのは${h * 100 - 50}です。`),
        N(`四捨五入して十の位までのがい数にすると ${t}0 になる整数のうち、いちばん大きい数は？`, t * 10 + 4, '一の位が4までなら切り捨て。', `${t * 10 - 5}以上${t * 10 + 5}未満なので、いちばん大きいのは${t * 10 + 4}です。`)
      ];
    }],
    ['平均', (r) => {
      const m = R(r, 60, 90), offs = shuf(r, [-6, -2, 3, 5]).concat([0]);
      const vals = offs.map((o) => m + o), n = R(r, 4, 7), m2 = R(r, 62, 88);
      return [
        N(`${vals.join('、')}の合計は？`, vals.reduce((a, b) => a + b, 0), 'まず全部を足そう。', `合計は${vals.reduce((a, b) => a + b, 0)}です。`),
        N(`${vals.join('、')}の平均は？`, m, '合計÷個数。', `${vals.reduce((a, b) => a + b, 0)}÷5＝${m}です。`),
        N(`平均が${m2}点のテストを${n}回受けた。合計点は？`, m2 * n, '平均×回数＝合計。', `${m2}×${n}＝${m2 * n}です。`),
        N(`${n}回の平均が${m2}点。次の1回で ${(n + 1) * (m2 + 2) - n * m2} 点とると、${n + 1}回の平均は何点？`, m2 + 2, '合計を回数でわる。', `(${n * m2}＋${(n + 1) * (m2 + 2) - n * m2})÷${n + 1}＝${m2 + 2}です。`)
      ];
    }]
  ]);

  unit('apply2', '応用② 比・割合', '比と割合は、ひとつずつ「1にあたる量」を見つけよう。', [
    ['比', (r) => {
      const [a, b] = pick(r, [[2, 3], [3, 4], [3, 5], [4, 5], [5, 6], [2, 5]]), k = R(r, 2, 9), m = R(r, 3, 12), x = R(r, 2, 6);
      return [
        N(`${a * k}:${b * k} を簡単にする。最大公約数は？`, k, '2つの数をわり切れる、いちばん大きい数。', `${a * k}と${b * k}の最大公約数は${k}です。`),
        N(`${a * k}:${b * k} をもっとも簡単な整数の比にしたとき、左の数は？`, a, '最大公約数でわる。', `${k}でわって${a}:${b}です。`),
        N(`${a}:${b} ＝ ${a * x}:□ の□は？`, b * x, '左が何倍になったかを見て、右も同じ倍にする。', `${a}が${x}倍で${a * x}、${b}も${x}倍で${b * x}です。`),
        N(`食塩と水の比が ${a}:${b}。水が ${b * m}g のとき、食塩は何g？`, a * m, `水の${b}にあたる量が${b * m}g。1にあたる量は？`, `1にあたる量は${b * m}÷${b}＝${m}g。食塩は${m}×${a}＝${a * m}gです。`)
      ];
    }],
    ['比で分ける', (r) => {
      const [a, b] = pick(r, [[2, 3], [3, 4], [1, 4], [3, 5], [2, 5]]), m = R(r, 3, 12), T = (a + b) * m;
      return [
        N(`全部で${T}こを ${a}:${b} に分ける。比の数の合計は？`, a + b, '比の数を足すよ。', `${a}＋${b}＝${a + b}です。`),
        N(`${T}こを ${a}:${b} に分ける。1にあたる量は？`, m, '全部÷比の合計。', `${T}÷${a + b}＝${m}です。`),
        N(`${T}こを ${a}:${b} に分けたとき、${a}の方は何こ？`, a * m, '1にあたる量×比の数。', `${m}×${a}＝${a * m}こです。`),
        N(`${T}こを ${a}:${b} に分けたとき、${b}の方は何こ？`, b * m, '1にあたる量×比の数。', `${m}×${b}＝${b * m}こです。`)
      ];
    }],
    ['割合の基本', (r) => {
      const p = pick(r, [10, 20, 25, 40, 60, 75]), w = R(r, 2, 9), base = pick(r, [200, 400, 500, 800, 1000]);
      return [
        N(`${p}%を小数で表すと？`, fmt(p / 100), '100でわる（小数点を左に2けた）。', `${p}%＝${fmt(p / 100)}です。`),
        N(`${w}割は何％？`, w * 10, '1割＝10％。', `${w}割＝${w * 10}％です。`),
        N(`${base}円の${p}%は何円？`, base * p / 100, 'もとにする量×割合。', `${base}×${fmt(p / 100)}＝${base * p / 100}円です。`),
        N(`${base * p / 100}円は、${base}円の何％？`, p, 'くらべる量÷もとにする量×100。', `${base * p / 100}÷${base}×100＝${p}％です。`)
      ];
    }],
    ['増えた・減った割合', (r) => {
      const [l, t] = pick(r, [[10, 10], [20, 10], [20, 25], [10, 20], [30, 20], [20, 20], [25, 20], [50, 10]]);
      const y = 100 - (100 - l) * (100 - t) / 100;
      const p = pick(r, [10, 20, 30, 40]);
      return [
        N(`${p}％へったとき、もとの何倍になった？`, fmt((100 - p) / 100), '1－割合 をかけるよ。', `1－${fmt(p / 100)}＝${fmt((100 - p) / 100)}倍です。`),
        N(`おととしを100とする。今年はおととしより${y}％へった。今年は？`, 100 - y, '100から減った分をひく。', `100－${y}＝${100 - y}です。`),
        N(`今年は去年より${t}％へった。去年を100とすると今年は？`, 100 - t, '100から減った分をひく。', `100－${t}＝${100 - t}です。`),
        N(`去年を□とすると、今年は□×${fmt((100 - t) / 100)}。今年は${100 - y}なので、去年は？（おととし=100）`, 100 - l, '今年÷(1－減った割合)で、去年がわかる。', `${100 - y}÷${fmt((100 - t) / 100)}＝${100 - l}です。去年はおととしより${l}％へりました。`)
      ];
    }]
  ]);

  unit('apply3', '応用③ 速さ・規則性・グラフ', '速さの単位変換、規則を見つける、表を読む力を練習します。', [
    ['速さの単位', (r) => {
      const v = pick(r, [6, 12, 18, 24, 30, 36, 48, 60]), vs = pick(r, [18, 36, 54, 72]), m = pick(r, [60, 120, 180, 300]);
      return [
        N('1kmは何m？', 1000, 'km→mは1000倍。', '1km＝1000mです。'),
        N(`時速${v}km は 分速何m？（1時間は60分）`, v * 1000 / 60, `1時間で${v}000m進むよ。60分でわろう。`, `${v * 1000}÷60＝${v * 1000 / 60}mです。`),
        N(`時速${vs}km は 秒速何m？（1時間は3600秒）`, vs * 1000 / 3600, `${vs}000mを3600秒でわる。`, `${vs * 1000}÷3600＝${vs * 1000 / 3600}mです。`),
        N(`分速${m}m は 時速何km？`, m * 60 / 1000, '1時間は60分。60倍してmをkmにする。', `${m}×60÷1000＝${m * 60 / 1000}kmです。`)
      ];
    }],
    ['往復・追いつき', (r) => {
      const [a, b] = pick(r, [[6, 4], [60, 40], [30, 20], [10, 15]]), k = R(r, 1, 3), d = lcm(a, b) * k;
      const s1 = pick(r, [90, 80, 70]), s2 = pick(r, [60, 50, 40]), diff = (s1 - s2) * R(r, 5, 12);
      return [
        N(`片道${d}km。行きは時速${a}km。行きにかかる時間は？（時間）`, fmt(d / a), '道のり÷速さ。', `${d}÷${a}＝${fmt(d / a)}時間です。`),
        N(`同じ道を帰りは時速${b}km。帰りにかかる時間は？（時間）`, fmt(d / b), '道のり÷速さ。', `${d}÷${b}＝${fmt(d / b)}時間です。`),
        N(`往復の道のり${d * 2}kmを、かかった時間で割る。平均の速さは時速何km？`, fmt(d * 2 / (d / a + d / b)), '平均の速さ＝全部の道のり÷全部の時間。', `${d * 2}÷${fmt(d / a + d / b)}＝${fmt(d * 2 / (d / a + d / b))}。時速${fmt(d * 2 / (d / a + d / b))}kmです。`),
        N(`兄が分速${s1}m、弟が分速${s2}mで同じ方向に歩く。弟が${diff}m先にいる。兄が追いつくのは何分後？`, diff / (s1 - s2), '1分で縮まる差は 速さのちがい。', `1分に${s1 - s2}mずつ縮まるので、${diff}÷${s1 - s2}＝${diff / (s1 - s2)}分です。`)
      ];
    }],
    ['規則性と立体', (r) => {
      const a = R(r, 2, 6), d = R(r, 2, 5), n = R(r, 8, 15), s = R(r, 4, 6), cube = R(r, 4, 6);
      return [
        N(`${a}、${a + d}、${a + 2 * d}、${a + 3 * d}…と続く。となり同士の差は？`, d, 'となりの数から、前の数をひく。', `差は${d}です。`),
        N(`${a}、${a + d}、${a + 2 * d}…の${n}番目は？`, a + (n - 1) * d, '最初の数に、差を(n－1)回足す。', `${a}＋${d}×${n - 1}＝${a + (n - 1) * d}です。`),
        N(`立方体を、1だん目に1こ、2だん目に2×2＝4こ、3だん目に3×3＝9こ…と積む。${s}だん目の1だんだけの数は？`, s * s, 'だんの数×だんの数。', `${s}×${s}＝${s * s}こです。`),
        N(`1こ（1段）、4こ、9こ…と積む。${s}だんまで積んだ合計は？`, Array.from({ length: s }, (_, i) => (i + 1) ** 2).reduce((x, y) => x + y, 0), '1段ずつの数を全部足そう。', `${Array.from({ length: s }, (_, i) => (i + 1) ** 2).join('＋')}＝${Array.from({ length: s }, (_, i) => (i + 1) ** 2).reduce((x, y) => x + y, 0)}です。`),
        N(`${cube}×${cube}×${cube}の立方体を積み、表面を全部ぬる。3面だけぬられる小さな立方体は何こ？`, 8, '3面ぬられるのは、立方体の角の部分。', '角は8つなので、8こです。'),
        N(`${cube}×${cube}×${cube}の立方体を積み、表面を全部ぬる。ちょうど1面だけぬられるのは何こ？`, 6 * (cube - 2) ** 2, '1つの面の中心部分は (n－2)×(n－2)こ。面は6つ。', `(${cube}－2)×(${cube}－2)×6＝${6 * (cube - 2) ** 2}こです。`)
      ].slice(0, 4);
    }],
    ['表とグラフの読みとり', (r) => {
      const counts = [R(r, 1, 3), R(r, 3, 6), R(r, 6, 9), R(r, 3, 7), R(r, 1, 3)];
      const total = counts.reduce((a, b) => a + b, 0), labels = ['5〜10回', '10〜15回', '15〜20回', '20〜25回', '25〜30回'];
      const table = labels.map((l, i) => `${l} ${counts[i]}人`).join('、');
      let acc = 0, mid = 0;
      const target = (total + 1) / 2;
      counts.forEach((c, i) => { if (acc < target && acc + c >= target) mid = i; acc += c; });
      const midLabel = labels[mid], wrong1 = labels[(mid + 1) % 5], wrong2 = labels[(mid + 4) % 5];
      const over = counts[3] + counts[4];
      return [
        N(`上体起こしの回数の表。${table}。全員で何人？`, total, '人数をぜんぶ足す。', `${counts.join('＋')}＝${total}人です。`),
        MC(`表（${table}）。回数の中央値がふくまれる階級は？（${total}人）`, midLabel, [wrong1, wrong2], '少ない方から数えて、まん中の人を探そう。', `${Math.ceil(total / 2)}番目の人は${midLabel}の階級です。`),
        N(`表（${table}）。20回以上の人は何人？`, over, '20〜25回と25〜30回を足す。', `${counts[3]}＋${counts[4]}＝${over}人です。`),
        N(`表（${table}）。20回以上の人は全体の何％？（小数第1位を四捨五入）`, Math.round(over / total * 100), '人数÷全体×100。', `${over}÷${total}×100＝${fmt(over / total * 100)}％で、およそ${Math.round(over / total * 100)}％です。`)
      ];
    }]
  ]);

  // 道のり・速さ・時間（受験の定番を、駅ごとに。数字は毎回変わる）
  unit('speed', '応用④ 道のり・速さ・時間', '「は・じ・き」の基本から、旅人算・通過算・流水算まで。数字は毎回変わります。', [
    ['道のり・速さ・時間の基本', (r) => {
      const v = pick(r, [40, 50, 60, 70, 80]), h = R(r, 2, 6), d = v * h;
      const m = pick(r, [60, 70, 80, 90, 100]), mn = R(r, 5, 20);
      return [
        N(`時速${v}kmの車が${h}時間走る。道のりは何km？`, d, '道のり＝速さ×時間。', `${v}×${h}＝${d}kmです。`),
        N(`${d}kmを${h}時間で走る車の時速は何km？`, v, '速さ＝道のり÷時間。', `${d}÷${h}＝${v}。時速${v}kmです。`),
        N(`${d}kmの道のりを時速${v}kmで進むと何時間？`, h, '時間＝道のり÷速さ。', `${d}÷${v}＝${h}時間です。`),
        N(`分速${m}mで${mn}分歩く。道のりは何m？`, m * mn, '分速のときは、時間も「分」のまま。', `${m}×${mn}＝${m * mn}mです。`)
      ];
    }],
    ['単位をそろえる', (r) => {
      const v = pick(r, [12, 24, 36, 48, 60, 72]), mn = pick(r, [10, 20, 25, 30, 40, 45]);
      const m = pick(r, [50, 60, 75, 80, 100, 120]), s = pick(r, [5, 10, 15, 20, 25]);
      const t = pick(r, [10, 15, 20, 25, 30, 40]), m2 = pick(r, [60, 80, 100, 120, 150]);
      return [
        N(`時速${v}kmで${mn}分進む。道のりは何km？`, fmt(v * mn / 60), '分を時間になおす（60でわる）か、まず分速にしよう。', `${mn}分＝${fmt(mn / 60)}時間なので、${v}×${fmt(mn / 60)}＝${fmt(v * mn / 60)}kmです。`),
        N(`分速${m}mは、時速何km？`, fmt(m * 60 / 1000), '1時間＝60分でm→km。60倍して1000でわる。', `${m}×60＝${m * 60}m、${m * 60}÷1000＝${fmt(m * 60 / 1000)}。時速${fmt(m * 60 / 1000)}kmです。`),
        N(`秒速${s}mは、時速何km？`, fmt(s * 3.6), '1時間＝3600秒。3600倍して1000でわる（3.6倍）。', `${s}×3600÷1000＝${fmt(s * 3.6)}。時速${fmt(s * 3.6)}kmです。`),
        N(`家から駅まで${fmt(t * m2 / 1000)}km。分速${m2}mで歩くと何分？`, t, 'kmをmになおしてから、道のり÷速さ。', `${fmt(t * m2 / 1000)}km＝${t * m2}m。${t * m2}÷${m2}＝${t}分です。`)
      ];
    }],
    ['旅人算① 出会い', (r) => {
      const a = pick(r, [60, 70, 80, 90]), b = pick(r, [50, 60, 70, 80, 100]), k = R(r, 4, 12), d = (a + b) * k;
      const [x, y] = pick(r, [[60, 40], [70, 50], [80, 40], [90, 60]]), j = R(r, 5, 12), L = (x + y) * j;
      const k2 = R(r, 5, 12), a2 = pick(r, [60, 70, 80]), b2 = pick(r, [50, 60, 90]), d2 = (a2 + b2) * k2;
      return [
        N(`${d}mはなれた家と駅から、AとBが向かい合って同時に出発。Aは分速${a}m、Bは分速${b}m。出会うのは何分後？`, k, '1分で、2人の間は「2人の速さの和」だけ縮まる。', `1分に${a + b}m縮まるので、${d}÷${a + b}＝${k}分後です。`),
        N(`${d}mはなれた家と駅から、AとBが向かい合って同時に出発。Aは分速${a}m、Bは分速${b}m。出会うのは、Aの家から何mの所？`, a * k, 'まず出会うまでの時間を出して、Aの速さをかける。', `出会うのは${k}分後。${a}×${k}＝${a * k}mです。`),
        N(`周り${L}mの池を、同じ所から反対向きに分速${x}mと分速${y}mで歩き出す。はじめて出会うのは何分後？`, j, '反対向きなら、1分に「速さの和」ずつ、池の周りを分け合う。', `${L}÷(${x}＋${y})＝${j}分後です。`),
        N(`${d2}mはなれた2人が向かい合って同時に出発し、${k2}分後に出会った。Aは分速${a2}m。Bの分速は？`, b2, '速さの和＝道のり÷時間。そこからAをひく。', `${d2}÷${k2}＝${a2 + b2}。${a2 + b2}－${a2}＝${b2}。分速${b2}mです。`)
      ];
    }],
    ['旅人算② 追いかけ', (r) => {
      const slow = pick(r, [50, 60, 70, 80]), diff = pick(r, [10, 20, 30]), fast = slow + diff, c = R(r, 4, 12), gap = diff * c;
      const [x, y] = pick(r, [[90, 60], [100, 70], [80, 50], [120, 90]]), j = R(r, 5, 12), L = (x - y) * j;
      return [
        N(`弟が${gap}m先を分速${slow}mで歩いている。兄が分速${fast}mで追いかけると、何分後に追いつく？`, c, '1分で縮まるのは「速さの差」。', `1分に${diff}m縮まるので、${gap}÷${diff}＝${c}分後です。`),
        N(`弟が${gap}m先を分速${slow}mで歩いている。兄が分速${fast}mで追いかけると、追いつくのは兄が出発した所から何m？`, fast * c, '追いつくまでの時間に、兄の速さをかける。', `追いつくのは${c}分後。${fast}×${c}＝${fast * c}mです。`),
        N(`周り${L}mの池を、同じ所から同じ向きに分速${x}mと分速${y}mで歩き出す。速い人がはじめて遅い人に追いつくのは何分後？`, j, '同じ向きなら、速い人が池を1周ぶん（周りの長さ）多く進んだとき追いつく。', `${L}÷(${x}－${y})＝${j}分後です。`),
        N(`兄が分速${fast}m、弟が分速${slow}mで同じ向きに進み、兄が出発して${c}分後に追いついた。兄が出発するとき、弟は何m先にいた？`, gap, '差が1分に何m縮まるかを考え、時間をかける。', `(${fast}－${slow})×${c}＝${gap}mです。`)
      ];
    }],
    ['通過算（電車と橋）', (r) => {
      const v = pick(r, [10, 15, 20, 25]), L = pick(r, [100, 120, 150, 200]);
      let t = R(r, 20, 50); while (v * t - L < 100) t++;
      let t2 = R(r, 20, 50); while (v * t2 - L < 100 || t2 === t) t2++;
      const s = R(r, 5, 12), v1 = pick(r, [15, 20, 25]), v2 = pick(r, [10, 15, 20]), L1 = pick(r, [80, 100, 120]);
      let tt = R(r, 6, 12); while ((v1 + v2) * tt - L1 < 40) tt++;
      const L2 = (v1 + v2) * tt - L1;
      return [
        N(`長さ${L}mの電車が、秒速${v}mで橋をわたりはじめてから、わたり終わるまで${t}秒かかった。橋の長さは何m？`, v * t - L, '進んだ道のり＝橋の長さ＋電車の長さ。', `${v}×${t}＝${v * t}m。${v * t}－${L}＝${v * t - L}mです。`),
        N(`長さ${L}mの電車が、秒速${v}mで長さ${v * t2 - L}mの橋をわたる。先頭が橋に入ってから、最後が出るまで何秒？`, t2, '進む道のり＝橋の長さ＋電車の長さ。', `(${v * t2 - L}＋${L})÷${v}＝${t2}秒です。`),
        N(`長さ${v * s}mの電車が、電柱の前を通りすぎるのに${s}秒かかった。電車の秒速は何m？`, v, '電柱は長さがないので、進んだ道のり＝電車の長さ。', `${v * s}÷${s}＝${v}。秒速${v}mです。`),
        N(`長さ${L1}m・秒速${v1}mの電車と、長さ${L2}m・秒速${v2}mの電車が反対向きに走る。先頭どうしが出会ってから、最後がはなれるまで何秒？`, tt, 'すれちがうとき、2つの電車の長さの和を、速さの和で進む。', `(${L1}＋${L2})÷(${v1}＋${v2})＝${tt}秒です。`)
      ];
    }],
    ['流水算（川の船）', (r) => {
      const b = pick(r, [12, 15, 18, 20]), c = pick(r, [2, 3, 4, 5]), h = R(r, 2, 6);
      return [
        N(`静水での速さが時速${b}kmの船が、流れの速さ時速${c}kmの川を下る。下りの速さは時速何km？`, b + c, '下りは、川の流れに乗るので「船＋流れ」。', `${b}＋${c}＝${b + c}。時速${b + c}kmです。`),
        N(`静水での速さが時速${b}kmの船が、流れの速さ時速${c}kmの川を上る。${(b - c) * h}km上るのに何時間かかる？`, h, '上りは流れにさからうので「船－流れ」の速さで進む。', `${b}－${c}＝${b - c}。${(b - c) * h}÷${b - c}＝${h}時間です。`),
        N(`ある川で、船の下りは時速${b + c}km、上りは時速${b - c}km。この船の静水での速さは時速何km？`, b, '下りと上りの速さの平均が、静水での速さ。', `(${b + c}＋${b - c})÷2＝${b}。時速${b}kmです。`),
        N(`ある川で、船の下りは時速${b + c}km、上りは時速${b - c}km。川の流れの速さは時速何km？`, c, '下りと上りの速さの差の半分が、流れの速さ。', `(${b + c}－${b - c})÷2＝${c}。時速${c}kmです。`)
      ];
    }],
    ['平均の速さ・速さの比', (r) => {
      const [a, b] = pick(r, [[60, 40], [30, 20], [6, 3], [12, 6], [40, 24], [20, 30]]);
      let x, y, t1, t2;
      do { x = pick(r, [40, 50, 60, 70, 80]); y = pick(r, [30, 40, 50, 60]); t1 = R(r, 1, 4); t2 = R(r, 1, 4); } while ((t1 * x + t2 * y) % (t1 + t2) !== 0 || x === y);
      const [p, q] = pick(r, [[3, 2], [4, 3], [5, 3], [5, 2]]);
      const [u, w] = pick(r, [[20, 30], [30, 45], [40, 60], [30, 60], [45, 60]]), D = lcm(u, w), mins = (D / u - D / w) * 60;
      return [
        N(`同じ道を、行きは時速${a}km、帰りは時速${b}kmで往復した。往復の平均の速さは時速何km？`, fmt(2 * a * b / (a + b)), '平均の速さ＝全体の道のり÷全体の時間。片道を決めて考えよう。', `片道を${a * b}kmとすると、時間は${b}＋${a}＝${a + b}時間。${a * b * 2}÷${a + b}＝${fmt(2 * a * b / (a + b))}。時速${fmt(2 * a * b / (a + b))}kmです。`),
        N(`時速${x}kmで${t1}時間、つづけて時速${y}kmで${t2}時間走った。全体の平均の速さは時速何km？`, (t1 * x + t2 * y) / (t1 + t2), '全体の道のり÷全体の時間。', `(${x}×${t1}＋${y}×${t2})÷(${t1}＋${t2})＝${(t1 * x + t2 * y) / (t1 + t2)}。時速${(t1 * x + t2 * y) / (t1 + t2)}kmです。`),
        MC(`AとBの速さの比が ${p}：${q} のとき、同じ道のりを進む時間の比 A：B は？`, `${q}：${p}`, [`${p}：${q}`, `${p}：${p + q}`], '道のりが同じなら、速さの比と時間の比は逆になる。', `速い方が時間は短いので、時間の比は ${q}：${p} です。`),
        N(`${D}kmの道のりを、時速${w}kmで行くと、時速${u}kmで行くより何分早く着く？`, mins, 'それぞれの時間を出して、差を分になおす（1時間＝60分）。', `${D}÷${u}＝${fmt(D / u)}時間、${D}÷${w}＝${fmt(D / w)}時間。差は${fmt(D / u - D / w)}時間＝${mins}分です。`)
      ];
    }]
  ]);

  // ---------- 社会 ----------
  const soc = [];
  const su = (slug, title, intro, stations) => soc.push({ slug, title, intro, stations });
  const Q = (q, a, w1, w2, e, h, alt) => ({ q, c: [a, w1, w2], e, h: h || '', alt });

  su('soc-history', '歴史の用語（古代〜中世）', '記述でよく問われる用語を、正しい言葉で言えるようにしよう。', [
    ['卑弥呼と邪馬台国', [
      Q('3世紀ごろ、邪馬台国の女王として30ほどの国をまとめた人物は？', '卑弥呼', '推古天皇', '持統天皇', '卑弥呼は、魏の皇帝から「親魏倭王」の称号と金印・銅鏡を授かったと伝えられます。', '弥生時代の女王。', ['魏志倭人伝に女王として書かれ、まじないで国を治めた人物は？', '卑弥呼', '聖徳太子', '光明皇后', '中国の歴史書「魏志倭人伝」に、邪馬台国の女王卑弥呼のことが書かれています。']),
      Q('卑弥呼が使いを送った、当時の中国の国は？', '魏', '漢', '唐', '卑弥呼は魏に使いを送り、皇帝から称号や銅鏡を授かりました。', '三国時代。', ['卑弥呼の使いを受けて、「親魏倭王」の称号を授けた中国の国は？', '魏', '宋', '明', '三国時代の魏が、卑弥呼に称号を授けたと伝わります。']),
      Q('卑弥呼が活やくしたのは、何時代？', '弥生時代', '縄文時代', '古墳時代', '卑弥呼の時代は3世紀で、弥生時代の終わりごろです。', '稲作が広まった時代。', ['稲作が広まり、むらの間で争いが起こった卑弥呼のころの時代は？', '弥生時代', '飛鳥時代', '縄文時代', '弥生時代は稲作が広まり、むらがくにへ発展しました。']),
      Q('卑弥呼が治めた国の名前は？', '邪馬台国', '大和政権', '百済', '邪馬台国の場所は、近畿説と九州説があります。', '', ['魏志倭人伝に書かれた、卑弥呼の国の名前は？', '邪馬台国', '出雲国', '新羅', '卑弥呼は邪馬台国の女王でした。'])
    ]],
    ['平清盛と平氏', [
      Q('武士として初めて太政大臣になり、政治の実権をにぎった人物は？', '平清盛', '源頼朝', '足利尊氏', '平清盛は1167年に太政大臣になり、平氏が政治の中心になりました。', '平氏の中心人物。', ['保元・平治の乱に勝って力をのばし、武士として初めて太政大臣となったのは？', '平清盛', '源義経', '北条時宗', '平清盛は戦いに勝って力をのばし、太政大臣になりました。']),
      Q('平清盛が、航路の安全を祈って信仰した、海の上にある神社は？', '厳島神社', '伊勢神宮', '出雲大社', '平清盛は広島の厳島神社を大切にしました。', '広島県。', ['平清盛が整備した、広島県にある世界遺産の神社は？', '厳島神社', '東大寺', '法隆寺', '厳島神社は、平氏が信仰して社殿を整えました。']),
      Q('平清盛が、貿易のために港を整えた中国の王朝は？', '宋', '元', '清', '平清盛は兵庫の港（大輪田泊）を整え、宋と貿易しました（日宋貿易）。', '', ['平清盛が大輪田泊を整えて貿易を進めた、中国の王朝は？', '宋', '明', '隋', '日宋貿易は、平氏の大きな富になりました。']),
      Q('平氏がほろんだ、1185年の戦いは？', '壇ノ浦の戦い', '桶狭間の戦い', '関ヶ原の戦い', '源義経らが壇ノ浦（山口県）で平氏をほろぼしました。', '', ['源氏が平氏をほろぼした、関門海峡での戦いは？', '壇ノ浦の戦い', '長篠の戦い', '承久の乱', '壇ノ浦の戦いで平氏はほろびました。'])
    ]],
    ['鎌倉幕府', [
      Q('鎌倉幕府で、将軍と武士の主従関係をつなぐ、土地をあたえる「恩」をまとめた言葉は？', '御恩と奉公', '参勤交代', '楽市楽座', '将軍は土地をあたえ（御恩）、武士は戦いで働く（奉公）という関係でした。', '', ['鎌倉時代、将軍が武士に土地をあたえ、武士が戦いで働いた関係は？', '御恩と奉公', '士農工商', '五人組', '土地をあたえる「御恩」と、軍役などで働く「奉公」が基本でした。']),
      Q('源頼朝が、国ごとに置いて警察や軍事をうけもたせた役職は？', '守護', '地頭', '老中', '守護は国ごと、地頭は荘園や公領ごとに置かれました。', '', ['源頼朝が、荘園や公領に置き、年貢の取り立てなどをさせた役職は？', '地頭', '守護', '管領', '地頭は荘園や公領に置かれ、年貢の取り立てなどを行いました。']),
      Q('鎌倉時代、元が2度攻めてきた事件を何という？', '元寇', '応仁の乱', '島原の乱', '1274年と1281年に元（モンゴル）が攻め、鎌倉幕府の執権北条時宗が防ぎました。', '', ['鎌倉時代、北条時宗が執権のときに起こった、元との戦いは？', '元寇', '承久の乱', '壬申の乱', '元寇のあと、幕府は御家人に十分な恩賞をあたえられませんでした。'])
    ]]
  ]);

  su('soc-history2', '歴史の用語（近世・近代）', '江戸時代の教育や制度、明治以降の改革の言葉を確かめよう。', [
    ['江戸時代のくらし', [
      Q('江戸時代、町人や百姓の子どもが読み書き・そろばんを習った学びの場は？', '寺子屋', '藩校', '大学寮', '寺子屋は、庶民の子が読み書き・そろばんを学ぶ場でした。', '', ['江戸時代、庶民の子が「読み・書き・そろばん」を学んだところは？', '寺子屋', '藩校', '足利学校', '寺子屋は、江戸時代に全国に広まりました。']),
      Q('江戸時代、武士の子どもが学ぶために、藩が作った学校は？', '藩校', '寺子屋', '私塾', '藩校は、藩が武士の子のために作った学校です。', '', ['藩が藩士の教育のために設けた学校は？', '藩校', '寺子屋', '大学', '会津の日新館などが有名です。']),
      Q('徳川家光が定め、大名が江戸と領地を行き来する制度は？', '参勤交代', '兵農分離', '地租改正', '大名は1年おきに江戸と領地を行き来し、費用が大きな負担になりました。', '', ['大名に、1年おきに江戸と領地を往復させた制度は？', '参勤交代', '楽市楽座', '刀狩', '参勤交代は、1635年に武家諸法度で定められました。']),
      Q('江戸時代、長崎の出島で貿易が許された国は？', 'オランダ', 'イギリス', 'スペイン', '鎖国中も、オランダと中国とは長崎で貿易をしました。', '', ['鎖国中、長崎の出島で貿易を続けたヨーロッパの国は？', 'オランダ', 'ポルトガル', 'フランス', '出島でのオランダ貿易で、蘭学が学ばれました。'])
    ]],
    ['明治の改革', [
      Q('明治政府が、藩をやめて県を置いた改革は？', '廃藩置県', '地租改正', '徴兵令', '1871年の廃藩置県で、政府が全国を支配するようになりました。', '', ['1871年に、藩を廃止して県を置いた政策は？', '廃藩置県', '版籍奉還', '学制', '府知事・県令が中央から派遣されました。']),
      Q('明治政府が、土地の値段にもとづいて現金で税を納めさせた改革は？', '地租改正', '廃藩置県', '殖産興業', '土地の持ち主に地券を出し、地価の3％を現金で納めさせました。', '', ['明治政府が、地価の3％を現金で納めさせる税の改革をしたのは？', '地租改正', '徴兵令', '学制', '地租改正で、政府の収入が安定しました。']),
      Q('「富国強兵」をめざして、官営工場などで産業をおこした政策は？', '殖産興業', '廃仏毀釈', '鎖国', '富岡製糸場などの官営工場が作られました。', '', ['明治政府が、富岡製糸場などの官営工場をつくって進めた政策は？', '殖産興業', '参勤交代', '楽市楽座', '殖産興業は、国を豊かにする政策でした。']),
      Q('1889年に発布された、アジアで初めての近代的な憲法は？', '大日本帝国憲法', '日本国憲法', '十七条の憲法', '大日本帝国憲法は、伊藤博文らが中心になって作りました。', '', ['伊藤博文らが中心となって作り、1889年に発布された憲法は？', '大日本帝国憲法', '日本国憲法', '武家諸法度', '大日本帝国憲法では、主権は天皇にありました。'])
    ]]
  ]);

  su('soc-civics', '公民（国のしくみ）', '「立法・行政・司法」と国会・内閣・裁判所を、言葉でつなげよう。', [
    ['三権分立', [
      Q('法律をつくる仕事を何という？', '立法', '行政', '司法', '立法は国会の仕事で、国会は国の唯一の立法機関です。', '', ['国会がもっている、法律をつくる権力を何という？', '立法権', '行政権', '司法権', '国会は立法権をもっています。']),
      Q('法律にもとづいて政治を行う仕事を何という？', '行政', '立法', '司法', '行政は内閣の仕事です。', '', ['内閣がもっている、実際の政治を進める権力を何という？', '行政権', '立法権', '司法権', '内閣は行政権をもっています。']),
      Q('裁判を行って、争いを解決する仕事を何という？', '司法', '立法', '行政', '司法は裁判所の仕事です。', '', ['裁判所がもっている権力を何という？', '司法権', '立法権', '行政権', '裁判所は司法権をもっています。']),
      Q('国の権力を3つに分け、おたがいにはたらきをおさえ合うしくみは？', '三権分立', '地方自治', '国民主権', '権力をひとつにまとめず、国民の自由を守るしくみです。', '', ['立法・行政・司法を分けて、たがいにおさえ合うしくみは？', '三権分立', '二院制', '多数決', '三権分立で、権力が集中するのを防いでいます。'])
    ]],
    ['内閣と国務大臣', [
      Q('内閣のトップで、国会の指名で決まる人は？', '内閣総理大臣', '衆議院議長', '最高裁判所長官', '内閣総理大臣は、国会議員の中から国会が指名します。', '', ['国会議員の中から国会が指名して、内閣を組織する人は？', '内閣総理大臣', '天皇', '衆議院議長', '内閣総理大臣は、天皇が任命します。']),
      Q('内閣総理大臣が任命し、各省などの仕事を受けもつ大臣を何という？', '国務大臣', '副大臣', '都道府県知事', '国務大臣の過半数は国会議員でなければなりません。', '', ['内閣総理大臣が任命する、内閣をつくる大臣たちを何という？', '国務大臣', '参議院議員', '裁判官', '国務大臣の過半数は国会議員であることが定められています。']),
      Q('内閣の仕事として正しいものは？', '予算案をつくって国会に出す', '法律を制定する', '裁判を行う', '予算案をつくるのは内閣、審議して決めるのは国会です。', '', ['内閣の仕事として、まちがっているものは？', '裁判を行う', '外国と条約を結ぶ', '政令を出す', '裁判は裁判所の仕事で、内閣の仕事ではありません。']),
      Q('国の政治について最終的に決める国民の権利（主権）は、日本国憲法で何と定められている？', '国民主権', '天皇主権', '軍の主権', '国民主権は、日本国憲法の三つの基本原則のひとつです。', '', ['日本国憲法の三つの基本原則は、国民主権・基本的人権の尊重と、あとひとつは？', '平和主義', '三権分立', '地方自治', '平和主義は、第9条にあらわれています。'])
    ]]
  ]);

  su('soc-disaster', '地理・防災の用語', '気候と防災の言葉を、意味で説明できるようにしよう。', [
    ['フェーン現象とハザードマップ', [
      Q('山をこえた風が、風下側でかわいたあたたかい風となり、気温が上がる現象は？', 'フェーン現象', 'ヒートアイランド現象', 'エルニーニョ現象', '湿った空気が山で雨を降らせ、かわいて山をおりる間に気温が上がります。', '', ['日本海側などで夏、山をこえてふきおりるかわいたあつい風によって気温が上がる現象は？', 'フェーン現象', '高潮', '土石流', 'フェーン現象は、山の風下側で起こります。']),
      Q('災害が起きたときの被害の予測や、避難場所・避難の道すじなどをのせた地図は？', 'ハザードマップ', '地形図', '天気図', '自治体がつくる地図で、洪水や津波、土砂災害の範囲などが示されています。', '', ['洪水や津波などの被害が予想される地域や、避難場所を示した、自治体が作る地図は？', 'ハザードマップ', '白地図', '統計地図', 'ハザードマップを見ておくと、避難の準備に役立ちます。']),
      Q('都市の気温が、まわりより高くなる現象は？', 'ヒートアイランド現象', 'フェーン現象', '黒潮', 'コンクリートやエアコンの排熱などで、都市部の気温が高くなります。', '', ['建物や舗装の熱で、都市部の気温が周りより高くなる現象は？', 'ヒートアイランド現象', 'フェーン現象', '液状化現象', '都市部が「熱の島」のようになる現象です。']),
      Q('地震のとき、地面が水をふくんだ砂のようにやわらかくなる現象は？', '液状化現象', 'フェーン現象', '津波', '埋め立て地などで起こりやすい現象です。', '', ['地震のゆれで、地面が液体のようになる現象は？', '液状化現象', '高潮', '噴火', '埋め立て地や川ぞいなどで起こりやすくなります。'])
    ]],
    ['減災と自助・共助・公助', [
      Q('災害が起きることを前提に、被害をできるだけ小さくしようとする考え方は？', '減災', '防災', '復興', '「減災」は、被害をゼロにはできなくても、できるだけ少なくする取り組みです。', '', ['災害の被害を、できるだけ小さくおさえようとする取り組みは？', '減災', '救助', '仮設', '備蓄や避難の準備は、減災の取り組みです。']),
      Q('自分や家族の命を、自分たちで守ることを何という？', '自助', '共助', '公助', '自助は、備蓄や家具の固定、避難の準備などです。', '', ['非常用の食料を用意したり、家具を固定したりするのは、どれにあたる？', '自助', '共助', '公助', '個人や家族でできる備えは自助です。']),
      Q('近所の人どうしが声をかけ合い、助け合うことを何という？', '共助', '自助', '公助', '共助は、地域での助け合いです。', '', ['避難のとき、近所のお年寄りに声をかけて助けるのは、どれにあたる？', '共助', '自助', '公助', '地域で助け合うことを共助といいます。']),
      Q('国や都道府県、市区町村が行う、救助や支援を何という？', '公助', '自助', '共助', '公助は、行政が行う支援です。', '', ['消防や自衛隊による救助、避難所の運営は、どれにあたる？', '公助', '自助', '共助', '行政による支援を公助といいます。'])
    ]]
  ]);

  window.PD_EXAM = { variants: VARIANTS, routes: { 'exam-math': { name: '受験 算数', icon: '🎯', s: 'math', units: math, generated: true }, 'exam-soc': { name: '受験 社会', icon: '🎯', s: 'soc', units: soc } }, rng };
})();

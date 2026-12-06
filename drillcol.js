// 筆算ドリル用の「マスを1けたずつ埋める」盤面。たし算・ひき算・かけ算・わり算。
// 盤面は { cols, rows, lines, steps } の形。入力するマスは { k: 手順の番号 }、すでに書いてある数字は { v: '7' }。
(() => {
  const digits = (n) => String(n).split('').map(Number);
  const places = ['一', '十', '百', '千', '万'];
  const pl = (i) => `${places[i] || ''}の位`;
  const make = (cols, rowCount) => ({ cols, rows: Array.from({ length: rowCount }, () => Array.from({ length: cols }, () => ({}))), lines: [], steps: [] });
  const put = (g, r, c, v, extra = {}) => { g.rows[r][c] = { v: String(v), ...extra }; };
  const input = (g, r, c, ans, hint, extra = {}) => { g.rows[r][c] = { k: g.steps.length, ...extra }; g.steps.push({ ans: String(ans), hint }); };

  function add(a, b) {
    const sa = digits(a), sb = digits(b), sum = String(a + b), n = sum.length + 1, base = Math.max(sa.length, sb.length);
    const g = make(n, 3);
    sa.forEach((d, i) => put(g, 0, n - sa.length + i, d));
    put(g, 1, 0, '＋');
    sb.forEach((d, i) => put(g, 1, n - sb.length + i, d));
    g.lines.push(2);
    let carry = 0;
    for (let i = 0; i < sum.length; i++) {
      const ad = i < sa.length ? sa[sa.length - 1 - i] : 0, bd = i < sb.length ? sb[sb.length - 1 - i] : 0;
      let hint, ans;
      if (i < base) {
        const total = ad + bd + carry;
        hint = `${pl(i)}： ${ad} ＋ ${bd}${carry ? ` ＋ ${carry}（くり上がり）` : ''}`;
        ans = total % 10;
        carry = Math.floor(total / 10);
      } else { hint = `${pl(i)}： くり上がりの ${carry} をおろす`; ans = carry; carry = 0; }
      input(g, 2, n - 1 - i, ans, hint);
    }
    g.fin = g.steps.map((_, k) => k);
    return g;
  }

  function sub(a, b) {
    const sa = digits(a), sb = digits(b), res = String(a - b), n = sa.length + 1;
    const g = make(n, 3);
    sa.forEach((d, i) => put(g, 0, n - sa.length + i, d));
    put(g, 1, 0, '－');
    sb.forEach((d, i) => put(g, 1, n - sb.length + i, d));
    g.lines.push(2);
    let borrow = 0;
    for (let i = 0; i < res.length; i++) {
      const ad = sa[sa.length - 1 - i], bd = i < sb.length ? sb[sb.length - 1 - i] : 0, top = ad - borrow;
      let hint, ans;
      if (top < bd) { hint = `${pl(i)}： ${borrow ? `${ad}から1かしたので ${top}。` : ''}ひけないので ${top + 10} － ${bd}（となりから1かりる）`; ans = top + 10 - bd; borrow = 1; }
      else { hint = `${pl(i)}： ${borrow ? `${ad}から1かしたので ${top} － ${bd}` : `${ad} － ${bd}`}`; ans = top - bd; borrow = 0; }
      input(g, 2, n - 1 - i, ans, hint);
    }
    g.fin = g.steps.map((_, k) => k);
    return g;
  }

  function mul(a, b) {
    const sa = digits(a), sb = digits(b), prod = String(a * b), n = prod.length + 1, m = sb.length;
    const rowCount = m === 1 ? 3 : 3 + m;
    const g = make(n, rowCount);
    sa.forEach((d, i) => put(g, 0, n - sa.length + i, d));
    put(g, 1, 0, '×');
    sb.forEach((d, i) => put(g, 1, n - sb.length + i, d));
    g.lines.push(2);
    const partials = [];
    for (let k = 0; k < m; k++) {
      const bk = sb[m - 1 - k], row = 2 + k, ds = [];
      let carry = 0;
      for (let i = 0; i < sa.length; i++) {
        const ad = sa[sa.length - 1 - i], total = ad * bk + carry;
        ds.push({ ans: total % 10, hint: `${k ? `${pl(k)}の ${bk} をかける（1つ左から書く）： ` : ''}${pl(i)}： ${ad} × ${bk}${carry ? ` ＋ ${carry}（くり上がり）` : ''}` });
        carry = Math.floor(total / 10);
      }
      if (carry) ds.push({ ans: carry, hint: `${pl(sa.length)}： くり上がりの ${carry} をおろす` });
      if (m === 1) ds.forEach((x, i) => input(g, row, n - 1 - i, x.ans, x.hint));
      else ds.forEach((x, i) => input(g, row, n - 1 - k - i, x.ans, x.hint));
      partials.push(ds.map((x) => x.ans));
    }
    let s0 = 0;
    if (m > 1) {
      s0 = g.steps.length;
      const sumRow = 2 + m;
      g.lines.push(sumRow);
      let carry = 0;
      for (let j = 0; j < prod.length; j++) {
        const list = [];
        partials.forEach((ds, k) => { const i = j - k; if (i >= 0 && i < ds.length) list.push(ds[i]); });
        const total = list.reduce((x, y) => x + y, 0) + carry;
        const hint = list.length ? `${pl(j)}： ${list.join(' ＋ ')}${carry ? ` ＋ ${carry}（くり上がり）` : ''}` : `${pl(j)}： くり上がりの ${carry} をおろす`;
        input(g, sumRow, n - 1 - j, total % 10, hint);
        carry = Math.floor(total / 10);
      }
    }
    g.fin = g.steps.map((_, k) => k).filter((k) => k >= s0);
    return g;
  }

  function div(a, d) {
    const sa = digits(a), L = sa.length, dl = String(d).length, cols = dl + 1 + L;
    let j0 = 0;
    while (parseInt(sa.slice(0, j0 + 1).join(''), 10) < d) j0++;
    const stepsCount = L - j0, g = make(cols, 2 + 2 * stepsCount);
    digits(d).forEach((x, i) => put(g, 1, i, x));
    put(g, 1, dl, '）');
    sa.forEach((x, j) => put(g, 1, dl + 1 + j, x, { ln: true }));
    let rem = 0;
    g.fin = [];
    for (let j = j0; j < L; j++) {
      const cur = j === j0 ? parseInt(sa.slice(0, j0 + 1).join(''), 10) : rem * 10 + sa[j];
      const q = Math.floor(cur / d), prod = q * d;
      rem = cur - prod;
      const col = dl + 1 + j, s = j - j0, pr = 2 + 2 * s, rr = pr + 1;
      g.fin.push(g.steps.length);
      input(g, 0, col, q, `商の${pl(L - 1 - j)}： ${cur} の中に ${d} はいくつ`);
      const ps = String(prod), rs = String(rem);
      ps.split('').forEach((x, t) => input(g, pr, col - ps.length + 1 + t, x, `${d} × ${q}`));
      rs.split('').forEach((x, t) => input(g, rr, col - rs.length + 1 + t, x, `ひいた のこり： ${cur} － ${prod}`, { ln: true }));
      if (j + 1 < L) put(g, rr, col + 1, sa[j + 1], { dim: true });
    }
    return g;
  }

  // 小数：整数の筆算をしたあと、小数点を指でドラッグして置く。dec = 答えの小数の けた数
  function decMul(a, b, da, db) {
    const g = mul(a, b), d = da + db, row = g.rows.length - 1;
    g.point = { row, dec: d, hint: `小数点の数をかぞえよう： ${da}けた ＋ ${db}けた ＝ ${d}けた。右から${d}けた目に、小数点をドラッグ！` };
    g.steps[0].hint = `小数点をないものと考えて ${a} × ${b}。` + g.steps[0].hint;
    return g;
  }
  function decDiv(a, d, dec) {
    const g = div(a, d);
    g.point = { row: 0, dec, hint: `わられる数の小数点の 右が${dec}けた。答えも 右から${dec}けた目に、小数点をドラッグ！` };
    g.steps[0].hint = `小数点をないものと考えて ${a} ÷ ${d}。` + g.steps[0].hint;
    return g;
  }

  // 小数のたし算・ひき算：小数点をそろえて整数のように筆算、最後に小数点をドラッグ。dec=答えの小数のけた数, padA/padB=ならべるために足す0の数
  function decAS(kind, A, B, dec, padA, padB) {
    const g = kind === 'add' ? add(A, B) : sub(A, B), n = g.cols, last = g.rows.length - 1;
    [[0, padA], [1, padB]].forEach(([r, pad]) => {
      for (let i = 0; i < pad; i++) g.rows[r][n - 1 - i] = { ...g.rows[r][n - 1 - i], dim: true };
      for (let c = n - dec - 1; c < n; c++) if (!g.rows[r][c].v) put(g, r, c, '0');
      g.rows[r][n - dec].dot = true;
    });
    g.point = { row: last, dec, hint: `小数点をそろえて計算できたね。答えの小数点も、そろえた位置の真下に、ドラッグ！` };
    g.steps[0].hint = '小数点をそろえて、整数のように筆算。' + g.steps[0].hint;
    return g;
  }

  // 式を1行ずつ書き進める盤面（計算の順番）。トークン: 文字列(与え) / {i:'12', h:'ヒント'}(入力)
  function eqBoard(lines) {
    const width = (l) => l.reduce((x, t) => x + (typeof t === 'string' ? t.length : String(t.i).length), 0);
    const g = make(Math.max(...lines.map(width)), lines.length);
    g.fin = [];
    lines.forEach((l, r) => {
      let c = 0;
      l.forEach((t) => {
        if (typeof t === 'string') [...t].forEach((ch) => { put(g, r, c++, ch); });
        else [...String(t.i)].forEach((ch) => { if (r === lines.length - 1) g.fin.push(g.steps.length); input(g, r, c++, ch, t.h); });
      });
    });
    return g;
  }

  // 分数の盤面。トークン: {o:'＋'} / {f:[n,d], i:[hn,hd] | null, df:分母を先に}
  function frBoard(lines) {
    const w = (t) => (t.o ? 1 : Math.max(String(t.f[0]).length, String(t.f[1]).length));
    const g = make(Math.max(...lines.map((l) => l.reduce((x, t) => x + w(t), 0))), lines.length * 3);
    g.fin = [];
    lines.forEach((l, li) => {
      let c = 0;
      const rn = li * 3, rd = li * 3 + 1, lastTok = l.length - 1;
      l.forEach((t, ti) => {
        const mark = li === lines.length - 1 && ti === lastTok ? () => g.fin.push(g.steps.length) : () => {};
        if (t.o) { put(g, rn, c, t.o, { mid: true }); c++; return; }
        const wd = w(t), [n, d] = t.f.map(String);
        for (let k = 0; k < wd; k++) put(g, rd, c + k, '', { ln: true });
        const putPart = (str, row, hint, ex) => [...str].forEach((ch, k) => {
          const col = c + wd - str.length + k;
          if (hint) { mark(); input(g, row, col, ch, hint, ex); } else put(g, row, col, ch, ex);
        });
        const hn = t.i ? t.i[0] : '', hd = t.i ? t.i[1] : '';
        if (t.df) { putPart(d, rd, hd, { ln: true }); putPart(n, rn, hn); } else { putPart(n, rn, hn); putPart(d, rd, hd, { ln: true }); }
        c += wd;
      });
    });
    return g;
  }

  // 盤面をHTMLにする。state: { idx, vals, status }
  function render(g, state) {
    const cells = [];
    g.rows.forEach((row, r) => row.forEach((cell, c) => {
      const hasDp = state.dp && state.dp.r === r && state.dp.c === c;
      const line = (g.lines.includes(r) || cell.ln ? ' ln' : '') + (hasDp || cell.dot ? ' dpl' : '') + (hasDp && state.dpWrong ? ' dpw' : '') + (cell.mid ? ' mid' : '');
      if (cell.k !== undefined) {
        const k = cell.k, val = state.vals[k];
        const filled = val !== undefined && val !== '';
        const cls = (filled ? (state.status[k] === 'miss' ? ' miss' : state.status[k] === 'ok' ? ' done' : ' fill') : ' wait') + (k === state.sel ? ' active' : '');
        cells.push(`<span class="cg-c in${cls}${line}" data-cell="${k}">${filled ? val : k === state.sel ? '？' : ''}</span>`);
      } else cells.push(`<span class="cg-c${cell.dim ? ' dim' : ''}${cell.v === '＋' || cell.v === '－' || cell.v === '×' ? ' op' : ''}${line}">${cell.v || ''}</span>`);
    }));
    return `<div class="cg" style="--cols:${g.cols}" role="img" aria-label="筆算の図">${cells.join('')}</div>`;
  }

  window.PD_COL = { add, sub, mul, div, decMul, decDiv, decAS, eqBoard, frBoard, render };
})();

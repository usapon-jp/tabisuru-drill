// けさの40分：問題の下の「指でメモ」。漢字の書き練習や筆算に使う。
// 問題が変わると白紙に戻る。こたえを見ても、書いたものは残る。
(() => {
  'use strict';
  const box = document.getElementById('memo');
  if (!box) return;
  box.innerHTML = `<div class="memo-head"><p class="memo-title">✏️ ゆびでメモ</p>
    <div class="memo-tools"><button type="button" class="tool" data-memo="undo">1つもどす</button><button type="button" class="tool" data-memo="clear">ぜんぶ消す</button></div></div>
    <canvas class="memo-pad" aria-label="指で書けるメモ欄"></canvas>`;
  const pad = box.querySelector('canvas');
  const ctx = pad.getContext('2d');
  let strokes = [], drawing = null, key = null, w = 0, h = 0;

  function size() {
    const top = pad.getBoundingClientRect().top;
    const room = Math.round(window.innerHeight - top - 20);
    h = Math.max(240, Math.min(room, 640));
    w = pad.clientWidth;
    const r = window.devicePixelRatio || 1;
    pad.style.height = h + 'px';
    pad.width = Math.round(w * r); pad.height = Math.round(h * r);
    ctx.setTransform(r, 0, 0, r, 0, 0);
    draw();
  }
  function line(s) {
    if (!s.length) return;
    ctx.beginPath();
    ctx.moveTo(s[0][0], s[0][1]);
    if (s.length === 1) ctx.lineTo(s[0][0] + 0.1, s[0][1]);
    for (let i = 1; i < s.length; i++) ctx.lineTo(s[i][0], s[i][1]);
    ctx.stroke();
  }
  function draw() {
    ctx.clearRect(0, 0, w, h);
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.lineWidth = 4; ctx.strokeStyle = '#5b4333';
    strokes.forEach(line);
  }
  function at(e) {
    const b = pad.getBoundingClientRect();
    return [e.clientX - b.left, e.clientY - b.top];
  }
  // Long-press is part of handwriting here; don't open a native callout or text selection.
  box.addEventListener('contextmenu', (e) => e.preventDefault());
  document.addEventListener('selectstart', (e) => {
    if (!box.hidden && (drawing || box.contains(e.target))) e.preventDefault();
  }, true);
  pad.addEventListener('pointerdown', (e) => {
    if (drawing || (e.pointerType === 'mouse' && e.button !== 0)) return;
    e.preventDefault();
    pad.setPointerCapture(e.pointerId);
    drawing = { id: e.pointerId, pts: [at(e)] };
    strokes.push(drawing.pts); draw();
  });
  pad.addEventListener('pointermove', (e) => {
    if (!drawing || e.pointerId !== drawing.id) return;
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    evs.forEach((v) => drawing.pts.push(at(v)));
    draw();
  });
  const end = (e) => { if (drawing && e.pointerId === drawing.id) drawing = null; };
  pad.addEventListener('pointerup', end);
  pad.addEventListener('pointercancel', end);
  pad.addEventListener('lostpointercapture', end);
  box.addEventListener('click', (e) => {
    const b = e.target.closest('[data-memo]'); if (!b) return;
    if (b.dataset.memo === 'undo') strokes.pop(); else strokes = [];
    draw();
  });
  window.addEventListener('resize', () => { if (!box.hidden) size(); });

  window.KesaMemo = {
    // 問題を出しているあいだだけ見せる。nextKey が変わったら白紙に戻す。
    show(nextKey) {
      if (nextKey !== key) { strokes = []; key = nextKey; }
      box.hidden = false;
      requestAnimationFrame(size);
    },
    stash() {
      const oldKey = key, oldStrokes = strokes;
      return () => { if (key === oldKey) { strokes = oldStrokes; draw(); } };
    },
    hide() { box.hidden = true; drawing = null; },
  };
})();

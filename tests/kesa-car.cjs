// 車モードの確認：node tests/kesa-car.cjs .（ブラウザなしで、画面の文字と保存内容を確かめる）
const assert = require('assert');
const { make, plan, tick } = require('./kesa-car-harness.cjs');
const J = (s, k) => JSON.parse(s.get(k));
(async () => {
  const store = new Map();
  // 朝の40分は前の日に社会を16番目から15問出していた、という状態
  const yesterday = '2000-01-01'; // きょうより前の日
  store.set('kesa-pool-v1', JSON.stringify({ shakai: { at: 16, date: yesterday, n: 15 }, rika: { at: 0, date: yesterday, n: 12 }, kanji: { at: 0, date: yesterday, n: 20 }, keisan: { at: 0, date: yesterday, n: 10 } }));
  let a = make('?go=car', store); await tick();
  assert.match(a.root.innerHTML, /車モード/);
  assert.doesNotMatch(a.root.innerHTML, /計算を|data-car-start="keisan"/);
  console.log((a.root.innerHTML.match(/<li class="c-[^"]*">[\s\S]*?<\/li>/g) || []).map(s => s.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()));
  // 社会1セット
  a.click('car-start', 'shakai'); 
  let car = J(store, 'kesa-car-v1');
  assert.equal(car.set.list.length, 20);
  assert.equal(car.set.list[0].q, plan.pool.shakai[31].q);
  assert.ok(car.set.list.every(q => Array.isArray(q.c) && q.c.length === 4));
  for (let i = 0; i < 20; i++) { const q = J(store, 'kesa-car-v1').set.list[i]; a.click('car-pick', String(i % 5 === 0 ? (q.k + 1) % 4 : q.k)); a.click('car-go', 'next'); }
  assert.match(a.root.innerHTML, /まちがえた4問をもう一回/);
  car = J(store, 'kesa-car-v1');
  assert.equal(car.done.shakai.length, 20);
  a.click('car-go', 'retry');
  for (let i = 0; i < 4; i++) { const v = J(store, 'kesa-car-v1'); const q = v.set.list[v.set.retry.queue[i]]; a.click('car-pick', String(q.k)); a.click('car-go', 'next'); }
  assert.match(a.root.innerHTML, /もう1セット/);
  // 漢字1セット：読みと選ぶ問題だけ
  a.click('car-start', 'kanji');
  car = J(store, 'kesa-car-v1');
  assert.equal(car.set.list.length, 15);
  assert.ok(car.set.list.every(q => Array.isArray(q.c) || /読み/.test(q.q)));
  for (let i = 0; i < 7; i++) {
    const q = J(store, 'kesa-car-v1').set.list[i];
    if (Array.isArray(q.c)) a.click('car-pick', String(q.k)); else { a.click('car-go', 'show'); a.click('car-self', '1'); }
    a.click('car-go', 'next');
  }
  a.click('car-go', 'pause');
  assert.match(a.root.innerHTML, /つづきから（漢字 8問目）/);
  const kanjiDone = J(store, 'kesa-car-v1').done.kanji;
  assert.equal(kanjiDone.length, 7);
  car = J(store, 'kesa-car-v1');
  console.log('log', JSON.stringify(car.log));
  assert.equal(store.get('kesa-log-v1'), undefined);
  // 朝の40分（同じ日に始めた場合）：社会は車でやった31〜50をとばして51から。漢字は書く問題が残る。
  a.click('car-go', 'exit');
  assert.match(a.root.innerHTML, /data-go="car"/);
  a.click('go', 'start');
  const run = J(store, 'kesa-run-v1');
  assert.equal(run.lists.shakai[0].q, plan.pool.shakai[51].q);
  assert.ok(run.lists.kanji.every(q => !kanjiDone.includes(q.q)));
  const firstWrite = plan.pool.kanji.find(q => !Array.isArray(q.c) && !/読み/.test(q.q));
  console.log('morning kanji first', run.lists.kanji[0].q, '| keisan', run.lists.keisan.length, '| shakai', run.lists.shakai.length);
  const pool = J(store, 'kesa-pool-v1');
  console.log('pool', JSON.stringify(pool));
  // 次の朝の位置：社会は 51 + n
  assert.ok(pool.shakai.at === 31 && pool.shakai.n > 20);
  // 再読みこみ：?go=car のまま
  const b = make('?go=car', store); await tick();
  assert.match(b.root.innerHTML, /車モード/);
  console.log('ALL OK');
})().catch(e => { console.error(e); process.exit(1); });

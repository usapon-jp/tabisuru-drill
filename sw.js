// たびするドリル専用（まなびタウンの sw.js とはキャッシュ名・範囲を分けている）
const V = 'tabisuru-drill-v66';
const FILES = ['./', 'index.html', 'style.css?v=65', 'party.js?v=65', 'app.js?v=65', 'curriculum-data.js?v=65', 'curriculum.js?v=65', 'curriculum-exam.js?v=65', 'drillcol.js?v=65', 'curriculum-junior.js?v=65', 'curriculum-diagrams.js?v=65', 'questions.js?v=65', 'questions-history.js?v=65', 'questions-junior.js?v=65', 'art.js?v=65', 'journey.js?v=65', 'tutorial.js?v=65', 'avatar.js?v=65', 'cover-backgrounds.js?v=65', 'img/home_hero_garden.jpg', 'img/home_hero_moon.jpg', 'img/avatar_plain.png', 'img/avatar_scarf.png', 'img/avatar_sprout.png', 'img/avatar_heian.png', 'img/avatar_star.png', 'img/avatar_traveler.png', 'img/home_hero_observatory.jpg', 'img/home_hero_castle_town.jpg', 'img/home_hero_autumn_trail.jpg', 'img/home_hero_cherry_walk.jpg', 'img/home_hero_summer_festival.jpg', 'img/home_hero_undersea.jpg', 'img/home_hero_rice_terraces.jpg', 'img/home_hero_rainbow_path.jpg', 'img/avatar_lab_coat.png', 'img/avatar_abacus_hat.png', 'img/avatar_brush_scroll.png', 'img/avatar_festival_happi.png', 'img/avatar_archaeologist.png', 'img/avatar_raincoat.png', 'img/omamori_ticket.png', 'guide.html', 'credits.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'img/edo_bottom.png', 'img/h_burst.png', 'img/h_dolmen.png', 'img/h_happy.png', 'img/h_kofun.png', 'img/h_lie.png', 'img/h_read.png', 'img/h_samurai.png', 'img/h_sleep.png', 'img/h_think.png', 'img/h_travel.png', 'img/h_wave.png', 'img/hd2.png', 'img/hd3.png', 'img/home_hero_background.png', 'img/ic_fuku.png', 'img/ic_kiroku.png', 'img/ic_sci.png', 'img/ic_soc.png', 'img/ng_bottom.png', 'img/ng_ribbon.png', 'img/ok_bottom.png', 'img/ok_ribbon.png', 'img/p1.png', 'img/p2.png', 'img/p3.png', 'img/q_scene.png', 'img/qs_landscape.png', 'img/qs_meiji.png', 'img/qs_taisho.png', 'img/qs_showa.png', 'img/qs_heisei.png', 'img/r1.png', 'img/r2.png', 'img/r3.png', 'img/r4.png', 'img/r5.png', 'img/r6.png', 'img/r7.png', 'img/u1.png', 'img/u2.png', 'img/u3.png', 'img/u4.png', 'img/q/dogu.jpg', 'img/q/dotaku.jpg', 'img/q/fukuzawa-yukichi.jpg', 'img/q/haniwa.jpg', 'img/q/himejijo.jpg', 'img/q/horyuji.jpg', 'img/q/itsukushima.jpg', 'img/q/jomon-kaen-doki.jpg', 'img/q/kanagawa-oki-namiura.jpg', 'img/q/meiji-tenno.jpg', 'img/q/minamoto-yoritomo.jpg', 'img/q/murasaki-shikibu.jpg', 'img/q/oda-nobunaga.jpg', 'img/q/saigo-takamori.jpg', 'img/q/sakamoto-ryoma.jpg', 'img/q/shotoku-taishi.jpg', 'img/q/todaiji-daibutsu.jpg', 'img/q/tokaido-gojusantsugi.jpg', 'img/q/tokugawa-ieyasu.jpg', 'img/q/toyotomi-hideyoshi.jpg'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(V).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('tabisuru-') && k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
// 画面はオンライン時に最新を確認し、オフライン時はインストール済みの版をまとめて使う。
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  // けさの40分の予定は毎日書き足すので、いつもネットから読む（オフライン時は kesa.js が練習問題で進める）。
  if (new URL(e.request.url).pathname.endsWith('/kesa-plan.json')) return;
  e.respondWith(caches.open(V).then(async (cache) => {
    const request = e.request;
    if (request.mode === 'navigate') {
      const live = await fetch(request, { cache: 'no-store' }).catch(() => null);
      if (live?.ok) return live;
      // 将来の版のHTMLを、この版のオフライン用キャッシュには上書きしない。
      return await cache.match(request, { ignoreSearch: true }) || await cache.match('index.html') || live || Response.error();
    }
    const url = new URL(request.url);
    const versioned = url.origin === self.location.origin && url.searchParams.has('v');
    const refresh = async () => {
      const response = await fetch(e.request);
      if (response.ok || response.type === 'opaque') {
        await cache.put(e.request, response.clone()).catch(() => {});
      }
      return response;
    };
    const hit = await cache.match(e.request);
    if (hit) {
      if (!versioned) e.waitUntil(refresh().catch(() => {}));
      return hit;
    }
    return refresh().catch(async () => {
      return (!versioned && await cache.match(e.request, { ignoreSearch: true })) || Response.error();
    });
  }));
});

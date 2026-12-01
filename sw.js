// たびするドリル専用（まなびタウンの sw.js とはキャッシュ名・範囲を分けている）
const V = 'tabisuru-drill-v39-backgrounds';
const FILES = ['./', 'index.html', 'style.css?v=39-backgrounds', 'app.js?v=39-backgrounds', 'curriculum-data.js?v=39-backgrounds', 'curriculum.js?v=39-backgrounds', 'curriculum-diagrams.js?v=39-backgrounds', 'questions.js?v=39-backgrounds', 'questions-history.js?v=39-backgrounds', 'questions-junior.js?v=39-backgrounds', 'art.js?v=39-backgrounds', 'journey.js?v=39-backgrounds', 'tutorial.js?v=39-backgrounds', 'avatar.js?v=39-backgrounds', 'cover-backgrounds.js?v=39-backgrounds', 'img/home_hero_garden.jpg', 'img/home_hero_moon.jpg', 'img/avatar_plain.png', 'img/avatar_scarf.png', 'img/avatar_sprout.png', 'img/avatar_heian.png', 'img/avatar_star.png', 'img/avatar_traveler.png', 'guide.html', 'credits.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'img/edo_bottom.png', 'img/h_burst.png', 'img/h_dolmen.png', 'img/h_happy.png', 'img/h_kofun.png', 'img/h_lie.png', 'img/h_read.png', 'img/h_samurai.png', 'img/h_sleep.png', 'img/h_think.png', 'img/h_travel.png', 'img/h_wave.png', 'img/hd2.png', 'img/hd3.png', 'img/home_hero_background.png', 'img/ic_fuku.png', 'img/ic_kiroku.png', 'img/ic_sci.png', 'img/ic_soc.png', 'img/ng_bottom.png', 'img/ng_ribbon.png', 'img/ok_bottom.png', 'img/ok_ribbon.png', 'img/p1.png', 'img/p2.png', 'img/p3.png', 'img/q_scene.png', 'img/qs_landscape.png', 'img/qs_meiji.png', 'img/qs_taisho.png', 'img/qs_showa.png', 'img/qs_heisei.png', 'img/r1.png', 'img/r2.png', 'img/r3.png', 'img/r4.png', 'img/r5.png', 'img/r6.png', 'img/r7.png', 'img/u1.png', 'img/u2.png', 'img/u3.png', 'img/u4.png', 'img/q/dogu.jpg', 'img/q/dotaku.jpg', 'img/q/fukuzawa-yukichi.jpg', 'img/q/haniwa.jpg', 'img/q/himejijo.jpg', 'img/q/horyuji.jpg', 'img/q/itsukushima.jpg', 'img/q/jomon-kaen-doki.jpg', 'img/q/kanagawa-oki-namiura.jpg', 'img/q/meiji-tenno.jpg', 'img/q/minamoto-yoritomo.jpg', 'img/q/murasaki-shikibu.jpg', 'img/q/oda-nobunaga.jpg', 'img/q/saigo-takamori.jpg', 'img/q/sakamoto-ryoma.jpg', 'img/q/shotoku-taishi.jpg', 'img/q/todaiji-daibutsu.jpg', 'img/q/tokaido-gojusantsugi.jpg', 'img/q/tokugawa-ieyasu.jpg', 'img/q/toyotomi-hideyoshi.jpg'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(V).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('tabisuru-') && k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
// 自分のファイルは「キャッシュを先に返して、裏で最新を取りにいく」（電波が弱くても止まらない）。
// フォントなど外部のファイルも、一度取れたらキャッシュから返す。
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.open(V).then(async (cache) => {
    const refresh = async () => {
      const response = await fetch(e.request);
      if (response.ok || response.type === 'opaque') {
        await cache.put(e.request, response.clone()).catch(() => {});
      }
      return response;
    };
    const hit = await cache.match(e.request);
    if (hit) {
      e.waitUntil(refresh().catch(() => {}));
      return hit;
    }
    return refresh().catch(async () => {
      return await cache.match(e.request, { ignoreSearch: true }) ||
        (e.request.mode === 'navigate' && await cache.match('index.html')) || Response.error();
    });
  }));
});

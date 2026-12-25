/* Service worker SIMONIKA — aset statis saja (cache-dulu + segarkan di latar).
 * Panggilan API Apps Script TIDAK PERNAH di-cache. VERSI diganti otomatis oleh tools/build.js. */
var VERSI = '802622e21a';
var CACHE = 'simonika-' + VERSI;
self.addEventListener('install', function (e) {
  e.waitUntil(fetch('./aset.json?v=' + VERSI).then(function (r) { return r.json(); }).then(function (a) {
    return caches.open(CACHE).then(function (c) { return c.addAll(a.aset); });
  }).catch(function () { }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k.indexOf('simonika-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method === 'GET' && /^https:\/\/(equran\.id\/api\/v2\/|cdn\.jsdelivr\.net\/gh\/spa5k\/tafsir_api@)/.test(req.url)) {
    e.respondWith(caches.open('mushaf-v1').then(function (c) {              // teks/terjemah/tafsir mushaf (JSON, bukan audio): simpan sekali,
      return c.match(req).then(function (hit) {                              // surah yang pernah dibuka tetap terbaca saat sinyal lemah
        return hit || fetch(req).then(function (r) { if (r.ok) c.put(req, r.clone()); return r; });
      });
    }));
    return;
  }
  if (req.method !== 'GET' || url.origin !== location.origin) return;          // script.google.com, Drive, YouTube: langsung ke jaringan
  if (/\/img\/ikon-(192|512|maskable-512)\.png$/.test(url.pathname)) {     // logo sekolah dari Super Admin menggantikan ikon bawaan
    e.respondWith(caches.match(url.origin + url.pathname, { cacheName: 'ikon-kustom' }).then(function (hit) {
      return hit || caches.match(req, { ignoreSearch: true }).then(function (h2) { return h2 || fetch(req); });
    }));
    return;
  }
  if (/\/js\/config\.js$/.test(url.pathname)) {                               // alamat server: SELALU jaringan dulu, agar perubahan
    e.respondWith(fetch(req, { cache: 'no-store' }).then(function (r) {         // config.js langsung berlaku
      if (r.ok) { var k = r.clone(); caches.open(CACHE).then(function (c) { c.put('./js/config.js', k); }); }
      return r;
    }).catch(function () { return caches.match('./js/config.js', { ignoreSearch: true }); }));
    return;
  }
  if (req.mode === 'navigate') {                                                // halaman: jaringan dulu, cadangan offline
    e.respondWith(fetch(req).then(function (r) { var k = r.clone(); caches.open(CACHE).then(function (c) { c.put('./index.html', k); }); return r; }).catch(function () { return caches.match('./index.html'); }));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(function (hit) {
    var jar = fetch(req).then(function (r) { if (r.ok) { var k = r.clone(); caches.open(CACHE).then(function (c) { c.put(req, k); }); } return r; }).catch(function () { return hit; });
    return hit || jar;
  }));
});

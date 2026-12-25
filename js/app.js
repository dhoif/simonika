/* =====================================================================
 * SIMONIKA Terpadu — kerangka aplikasi: layar masuk, shell, boot, publik
 * ===================================================================== */
var BISMILLAH = 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ';
/* nav bawah HP: [Beranda, item 2, (tombol tengah = Semua Menu), item 3, Akun] */
var NAV_BAWAH = {
  SW: [['dashboard', 'Beranda', 'home'], ['scan', 'Scan QR', 'qr'], ['kelas-belajar', 'Belajar', 'play']],
  OT: [['dashboard', 'Beranda', 'home'], ['infak', 'Infak', 'wallet'], ['presensi-siswa', 'Presensi', 'calendar']],
  GR: [['dashboard', 'Beranda', 'home'], ['ekinerja', 'Kinerja', 'clipboard'], ['jurnal', 'KBM', 'book']],
  TU: [['dashboard', 'Beranda', 'home'], ['ekinerja', 'Kinerja', 'clipboard'], ['scan', 'Scan', 'qr']],
  X: [['dashboard', 'Beranda', 'home'], ['ekinerja', 'Kinerja', 'clipboard'], ['absen', 'Absen', 'pin']]
};
var NAV_CADANGAN = [['absen', 'Absen', 'pin'], ['jurnal', 'KBM', 'book'], ['scan', 'Scan', 'qr'], ['presensi-siswa', 'Presensi', 'calendar'], ['asesmen', 'Asesmen', 'award'], ['pengumuman', 'Info', 'megaphone']];
function appUrl() { var u = Sesi.setting ? Sesi.setting('APP_URL', '') : ''; return (u || (location.origin + location.pathname)).replace(/#.*$/, ''); }

var Shell = {
  pasang: function () {
    var b = Sesi.boot, me = b.me, sk = b.sekolah || {};
    $('#app').innerHTML =
      '<header class="atas"><b>' + ik('graduation', 'k') + ' ' + esc(MEREK.induk) + '</b><span class="arab">' + BISMILLAH + '</span></header>' +
      '<aside class="samping" aria-label="Menu utama"><div class="merek"><span class="lambang' + (Logo.ada() ? ' kustom' : '') + '" data-logo>' + Logo.html() + '</span><div><b>SIMONIKA <i>ISLAMI</i></b><small>' + esc(sk.nama || MEREK.sekolah) + '</small></div></div>' +
      '<nav class="nav" id="nav"></nav><div class="versi-nav"><span>' + 'v' + esc(API.versiServer || HalamanMasuk.versi()) + '</span><span>TA ' + esc(sk.ta || '') + '</span></div></aside>' +
      '<div class="tirai" onclick="document.body.classList.remove(\'laci-buka\')"></div>' +
      '<div class="utama">' + (me.imp ? '<div class="pita-imp">' + ik('alert', 'k') + '<span>Mode impersonate: Anda melihat sebagai <b>' + esc(me.nama) + '</b> (' + esc(me.peranLabel) + '). Semua tindakan tercatat atas nama Super Admin ' + esc(me.imp.n || '') + '.</span><button onclick="Shell.akhiriImp()">Kembali ke Admin</button></div>' : '') +
      '<div class="kepala"><button class="tbl-ikon hp-saja" onclick="document.body.classList.add(\'laci-buka\')" aria-label="Buka menu">' + ik('menu') + '</button>' +
      '<div class="judul"><div class="sub" id="sub-judul"></div><h1 id="judul">Memuat…</h1></div>' +
      '<span class="lencana-peran" title="' + esc(me.peranLabel) + '">' + esc(me.badge || me.peranLabel) + '</span>' +
      '<button class="btn kecil sembunyi-hp" onclick="Shell.aksesAkun()">' + ik('swap', 'k') + ' Akses Akun</button>' +
      '<button class="tbl-ikon" onclick="Shell.sinkron(this)" title="Sinkron Spreadsheet" aria-label="Sinkron Spreadsheet">' + ik('sync') + '</button>' +
      '<button class="tbl-ikon sembunyi-hp" onclick="Shell.tema()" title="Mode terang/gelap" aria-label="Ganti tema">' + ik(document.documentElement.dataset.tema === 'gelap' ? 'sun' : 'moon') + '</button>' +
      '<button class="tbl-ikon sembunyi-hp" onclick="Shell.keluar()" title="Keluar" aria-label="Keluar" style="color:var(--merah)">' + ik('logout') + '</button></div>' +
      '<div class="pita-luring tersembunyi" id="luring">' + ik('alert', 'k') + ' Koneksi ke server terputus. Data yang tampil mungkin belum terbaru.</div>' +
      '<main class="konten" id="konten"></main></div>' +
      '<nav class="bawah" id="bawah" aria-label="Navigasi bawah"></nav>';
    this.gambarMenu();
  },
  gambarMenu: function () {
    var b = Sesi.boot, badge = b.badge || {}, grup = { utama: [], akun: [] };
    (b.menu || []).forEach(function (m) { (grup[m.grup] || grup.utama).push(m); });
    var item = function (m) {
      var v = m.badge ? badge[m.badge] : null, pil = '';
      if (m.badge === 'quran' && badge.quranTag) pil = '<span class="pil merah">' + esc(badge.quranTag) + '</span>';
      else if (v != null && v !== '' && v !== 0) pil = '<span class="pil' + (m.badge === 'ultah' || m.badge === 'sp' ? ' merah' : '') + '">' + esc(v) + '</span>';
      else if (m.tag) pil = '<span class="pil tag">' + esc(m.tag) + '</span>';
      return '<a href="#/' + m.id + '" data-menu="' + m.id + '">' + ik(m.ikon) + '<span class="lbl">' + esc(m.label) + '</span>' + pil + '</a>';
    };
    $('#nav').innerHTML = '<h6>Menu Utama</h6>' + grup.utama.map(item).join('') + (grup.akun.length ? '<h6>Akun & Sistem</h6>' + grup.akun.map(item).join('') : '');
    var nb = this.navBawah(), a = function (x) { return '<a href="#/' + x[0] + '" data-menu="' + x[0] + '">' + ik(x[2]) + '<span>' + x[1] + '</span></a>'; };
    $('#bawah').innerHTML = a(nb[0]) + (nb[1] ? a(nb[1]) : '') + '<a href="#/menu" data-menu="menu" class="fab" aria-label="Semua menu" title="Semua menu"><span class="fab-bulat">' + ik('grid') + '</span><span class="sr">Menu</span></a>' + (nb[2] ? a(nb[2]) : '') + a(['profil-saya', 'Akun', 'user']);
    this.aktifkan(Router.saatIni);
  },
  navBawah: function () {
    var r = Sesi.me.role, nb = (NAV_BAWAH[r] || NAV_BAWAH.X).filter(function (x) { return Router.boleh(x[0]); }), ada = nb.map(function (x) { return x[0]; });
    NAV_CADANGAN.forEach(function (x) { if (nb.length < 3 && ada.indexOf(x[0]) < 0 && Router.boleh(x[0])) { nb.push(x); ada.push(x[0]); } });
    return nb;
  },
  navBawahIds: function () { return Sesi.me ? this.navBawah().map(function (x) { return x[0]; }) : []; },
  aktifkan: function (id) { document.body.classList.toggle('hal-beranda', id === 'dashboard'); $$('[data-menu]').forEach(function (a) { a.classList.toggle('aktif', a.dataset.menu === id); }); var a = $('#nav [data-menu="' + id + '"]'); if (a && a.scrollIntoViewIfNeeded) a.scrollIntoViewIfNeeded(); },
  judul: function (j, s) { var h = $('#judul'); if (h) h.textContent = j; var sb = $('#sub-judul'); if (sb) sb.textContent = s || ((Sesi.boot.sekolah || {}).nama || '') + ' • TA ' + ((Sesi.boot.sekolah || {}).ta || ''); document.title = j + ' · SIMONIKA'; },
  luring: function (ya) { var l = $('#luring'); if (l) l.classList.toggle('tersembunyi', !ya); },
  tema: function () { var g = document.documentElement.dataset.tema !== 'gelap'; document.documentElement.dataset.tema = g ? 'gelap' : ''; try { localStorage.setItem('simonika_tema', g ? 'gelap' : 'terang'); } catch (e) { } var m = $('meta[name=theme-color]'); if (m) m.content = g ? '#0d1814' : '#0A2E22'; Shell.pasang(); Router.render(Router.saatIni, Router.q, { diam: true }); },
  keluar: function () { UI.konfirmasi('Keluar dari SIMONIKA?', { ok: 'Keluar' }).then(function (y) { if (y) Sesi.keluar(); }); },
  sinkron: function (btn) {
    var bisa = Sesi.punya('SA KS WK TU');
    btn.disabled = true; btn.innerHTML = '<span class="putar" style="width:18px;height:18px"></span>';
    var pulih = function () { btn.disabled = false; btn.innerHTML = ik('sync'); };
    (bisa ? T('sistem.sinkron', {}) : Promise.resolve()).then(function () { Data.hapusSemua(); return Sesi.muatBoot(); }).then(function () { Shell.gambarMenu(); Router.muatUlang(); UI.toast('Data tersinkron dengan spreadsheet.', 'sukses'); }, UI.galat).then(pulih);
  },
  akhiriImp: function () { T('auth.akhiriImpersonate', {}).then(function (r) { return Sesi.gantiToken(r.token, 'Kembali ke akun Super Admin.'); }, UI.galat); },
  aksesAkun: function () {
    var b = Sesi.boot, me = b.me, peran = b.peranTersedia || [];
    var m = UI.modal({ judul: 'Akses Akun', isi:
      '<div class="baris" style="margin-bottom:14px">' + avatar(me.nama, me.foto, 'sedang') + '<div><b>' + esc(me.nama) + '</b><div class="kecil redup">' + esc(me.peranLabel) + (me.sub && me.sub.length ? ' · ' + esc(me.sub.join(', ')) : '') + '</div></div></div>' +
      (peran.length > 1 ? '<div class="lbl-bidang">Ganti peran aktif</div><div class="baris" style="margin-bottom:14px">' + peran.map(function (p) { return '<button class="chip' + (p === me.role ? ' on' : '') + '" data-peran="' + p + '">' + esc((CC_PERAN[p] || {}).label || p) + '</button>'; }).join('') + '</div>' : '') +
      (me.role === 'SA' && !me.imp ? '<div class="lbl-bidang">Impersonate (masuk sebagai pengguna lain — tercatat di audit)</div><div class="cari" style="max-width:none">' + ik('search', 'k') + '<input class="masukan" id="cari-imp" placeholder="Ketik nama / username…"></div><div id="hasil-imp" style="max-height:260px;overflow:auto;margin-top:8px"></div><hr class="pemisah">' : '') +
      (me.imp ? '<button class="btn merah blok" onclick="Shell.akhiriImp()">' + ik('arrowL') + ' Kembali ke akun Super Admin</button><hr class="pemisah">' : '') +
      '<div class="baris"><a class="btn" href="#/profil-saya" data-tutup>' + ik('user', 'k') + ' Profil & Kartu ID</a><button class="btn" id="btn-sandi">' + ik('lock', 'k') + ' Ganti Sandi</button></div>' });
    $$('[data-peran]', m.el).forEach(function (bt) { bt.onclick = function () { if (bt.dataset.peran === me.role) return; UI.sibuk(bt, T('auth.gantiPeran', { role: bt.dataset.peran })).then(function (r) { m.tutup(); return Sesi.gantiToken(r.token, 'Peran aktif: ' + bt.textContent); }, UI.galat); }; });
    $('#btn-sandi', m.el).onclick = function () { m.tutup(); Shell.gantiSandi(); };
    var ci = $('#cari-imp', m.el);
    if (ci) Q('akun.daftarImpersonate', {}).then(function (daftar) {
      var gambar = function () { var q = ci.value.toLowerCase(); $('#hasil-imp', m.el).innerHTML = daftar.filter(function (u) { return !q || (u.nama + ' ' + u.username).toLowerCase().indexOf(q) >= 0; }).slice(0, 40).map(function (u) { return '<div class="item-daftar">' + avatar(u.nama) + '<div class="isi-lebar"><b>' + esc(u.nama) + '</b><div class="mini redup">' + esc(u.username) + ' · ' + esc(u.role) + '</div></div><button class="btn kecil" data-imp="' + esc(u.id) + '" data-r="' + esc(u.role) + '">Masuk</button></div>'; }).join('') || kosong('Tidak ditemukan', 'search'); };
      ci.oninput = debounce(gambar, 120); gambar();
      $('#hasil-imp', m.el).onclick = function (e) { var t = e.target.closest('[data-imp]'); if (!t) return; UI.sibuk(t, T('auth.impersonate', { userId: t.dataset.imp, role: t.dataset.r })).then(function (r) { m.tutup(); return Sesi.gantiToken(r.token, 'Impersonate aktif.'); }, UI.galat); };
    });
  },
  gantiSandi: function (wajib) {
    UI.formModal({ judul: wajib ? 'Ganti Sandi (wajib)' : 'Ganti Sandi', lebar: 'sempit', tombol: 'Simpan Sandi', sukses: 'Sandi diperbarui.',
      atas: wajib ? '<div class="info emas" style="margin-bottom:14px">' + ik('lock') + '<span>Demi keamanan, ganti sandi awal sebelum melanjutkan.</span></div>' : '',
      bidang: [{ k: 'lama', label: 'Sandi saat ini', tipe: 'sandi', wajib: true, penuh: true }, { k: 'baru', label: 'Sandi baru (min. 8 karakter, huruf & angka)', tipe: 'sandi', wajib: true, penuh: true }, { k: 'ulang', label: 'Ulangi sandi baru', tipe: 'sandi', wajib: true, penuh: true }],
      simpan: function (d) { if (d.baru !== d.ulang) throw new ApiError('VALIDATION', 'Ulangan sandi tidak sama.', { ulang: 'Tidak sama' }); return T('auth.gantiSandi', { lama: d.lama, baru: d.baru }).then(function (r) { if (r && r.token) Sesi.simpan(r.token, null); return Sesi.muatBoot(); }); },
      setelah: function () { } });
  }
};
var CC_PERAN = { SA: { label: 'Super Admin' }, KS: { label: 'Kepala Sekolah' }, WK: { label: 'Wakil Kepala Sekolah' }, KY: { label: 'Ketua Yayasan' }, PP: { label: 'Pengawas Sekolah' }, GR: { label: 'Guru' }, TU: { label: 'Tata Usaha' }, SW: { label: 'Siswa' }, OT: { label: 'Orang Tua / Wali' } };

/* ---------- aplikasi: boot & layar masuk ---------- */
var Aplikasi = {
  siap: false,
  mulai: function () {
    try { if ((localStorage.getItem('simonika_tema') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'gelap' : '')) === 'gelap') document.documentElement.dataset.tema = 'gelap'; } catch (e) { }
    if (!SERVER_SIAP) { Aplikasi.tutupAwal(); Aplikasi.belumSiap(); return Promise.resolve(); }   // js/config.js belum berisi alamat /exec
    var siap = Promise.resolve();
    window.addEventListener('hashchange', function () { Router.tampilkan(); });
    return siap.then(function () {
      var r = Router.urai();
      if (Publik[r.id]) { Aplikasi.tutupAwal(); return Publik[r.id](r.q); }
      if (r.id === 'scan' && r.q.s && r.q.t) Aplikasi.tundaScan = r.q;
      var punyaSesi = Sesi.muat(), bootLama = punyaSesi && Sesi.bootTersimpan();
      if (punyaSesi && bootLama) {                         // F5: 0 menunggu — gambar dari boot tersimpan, segarkan diam-diam
        Sesi.terapkanBoot(bootLama); Data.pulihkanSesi(); Aplikasi.masukShell();
        /* v1.7: boot disegarkan dalam batch yang sama dengan data halaman pertama (1 panggilan, bukan 2) */
        Data._jaringan('auth.boot', {}, Data.kunci('auth.boot', {}), true).then(function (b) {
          if (!b) return;
          if (hashData(b) !== hashData(bootLama)) { Sesi.terapkanBoot(b); Shell.gambarMenu(); }
        }, function () { });
        return;
      }
      if (punyaSesi) return Sesi.muatBoot().then(function () { Aplikasi.masukShell(); }, function (er) { if (er.code !== 'AUTH_REQUIRED') { Aplikasi.layarMasuk(er.message); } });
      Aplikasi.layarMasuk();
    }).catch(function (er) { Aplikasi.tutupAwal(); $('#app').innerHTML = '<div class="kartu" style="max-width:520px;margin:15vh auto">' + kosong('Gagal memulai aplikasi: ' + er.message, 'alert') + '</div>'; });
  },
  /* config.js masih kosong (paket baru belum dipasang): tampilkan petunjuk, bukan data contoh */
  belumSiap: function () {
    $('#app').innerHTML = '<div class="kartu" style="max-width:560px;margin:12vh auto;padding:28px">' +
      '<h2 style="margin:0 0 8px">' + ik('alert', 'k') + ' Aplikasi belum terhubung ke server</h2>' +
      '<p class="redup" style="margin:0 0 12px">Alamat server (URL Aplikasi Web Apps Script berakhiran <code>/exec</code>) belum diisi di berkas <code>js/config.js</code>.</p>' +
      '<p class="kecil" style="margin:0">Petugas: buka <code>js/config.js</code>, isi <code>GAS_API_URL</code>, simpan, lalu kirim ulang ke GitHub. Lihat <b>PANDUAN-INSTALASI.md</b> bagian B.</p></div>';
  },
  tutupAwal: function () { var a = $('#awal'); if (a) { a.style.opacity = '0'; setTimeout(function () { a.remove(); }, 300); } },
  masukShell: function () {
    if (window.LatarMasuk) LatarMasuk.henti();
    this.tutupAwal(); Shell.pasang(); this.siap = true;
    var r = Router.urai();
    if (!r.id || r.id === 'login' || Publik[r.id] || (r.id === 'scan' && r.q.s)) location.replace(r.id === 'scan' ? '#/scan' : '#/dashboard');
    Router.saatIni = null; Router.tampilkan(true);
    if (Sesi.boot.wajibGanti) setTimeout(function () { Shell.gantiSandi(true); }, 400);
    Polling.mulai();
    setTimeout(function () { Prefetch.peran(); }, 900);
    var tunda = Aplikasi.tundaScan; if (tunda) { Aplikasi.tundaScan = null; setTimeout(function () { ScanTautan(tunda); }, 300); }
  },
  prefetchPeran: function () { Prefetch.peran(); },
  layarMasuk: function (pesan) {
    this.tutupAwal(); Polling.henti(); document.title = 'Masuk · SIMONIKA Terpadu';
    API.hangatkan('masuk'); Logo.cekAwal();
    HalamanMasuk.tampil(pesan);                                  // v1.7: js/masuk.js (foto sekolah hidup + kartu masuk)
  }
};

/* ---------- polling adaptif: hanya saat tab terlihat (badge & pengumuman) ---------- */
var Polling = {
  t: null, aktifTerakhir: Date.now(),
  mulai: function () {
    var self = this; this.henti();
    ['pointerdown', 'keydown'].forEach(function (ev) { document.addEventListener(ev, function () { self.aktifTerakhir = Date.now(); }, { passive: true }); });
    var putar = function () {
      var jeda = Date.now() - self.aktifTerakhir > 120000 ? 180000 : 60000;
      self.t = setTimeout(function () {
        if (document.visibilityState === 'visible' && Sesi.boot) API.panggil('auth.boot', {}, { diam: true }).then(function (b) { if (hashData(b.badge) !== hashData(Sesi.boot.badge) || hashData(b.menu) !== hashData(Sesi.boot.menu)) { Sesi.terapkanBoot(b); Shell.gambarMenu(); } else Sesi.terapkanBoot(b); }, function () { });
        putar();
      }, jeda);
    };
    putar();
  },
  henti: function () { clearTimeout(this.t); }
};

/* ---------- v1.7 PREFETCH MENYELURUH: "tanpa loading" saat aplikasi dipakai ----------
 * 1) setelah masuk: data SEMUA menu milik peran diambil di latar, bergelombang ≤ 10 aksi baca per gelombang
 *    (= 1 eksekusi GAS), gelombang berikutnya menunggu yang sebelumnya selesai & peramban senggang;
 * 2) setiap halaman tampil: data tab-tabnya dan tautan menu di dalam halaman ikut diambil lebih dulu;
 * 3) kembali ke aplikasi setelah > 1 menit di latar: halaman aktif disegarkan diam-diam (tanpa layar memuat).
 * Hemat data (Data Saver / 2G) → hanya prefetch niat. Data yang sudah ada di cache tidak diambil ulang. */
function senggang(fn) { if (window.requestIdleCallback) requestIdleCallback(fn, { timeout: 2500 }); else setTimeout(fn, 400); }
var Prefetch = {
  MAKS_GELOMBANG: 10, _milik: {},
  hemat: function () { var c = navigator.connection; return !!(c && (c.saveData || /(^|slow-)2g$/.test(c.effectiveType || ''))); },
  _kumpul: function (pasangan) {
    var daftar = [], lihat = {};
    pasangan.forEach(function (x) {
      var d = Halaman[x[0]]; if (!d || !d.muat || !Router.boleh(x[0])) return;
      var m; try { m = d.muat(x[1] || {}, true) || []; } catch (e) { return; }
      m.forEach(function (c) { var k = Data.kunci(c[0], c[1] || {}); if (lihat[k] || (Data.c[k] && !Data.c[k].tulis) || Data.inflight[k]) return; lihat[k] = 1; daftar.push(c); });
    });
    return daftar;
  },
  gelombang: function (daftar) {
    var uid = Sesi.uid, self = this;
    var jalan = function () {
      if (uid !== Sesi.uid || !daftar.length || !Sesi.boot) return;
      if (document.hidden) return setTimeout(jalan, 4000);
      if (Object.keys(Data.inflight).some(function (k) { return !self._milik[k]; })) return setTimeout(jalan, 250);   /* data halaman yang sedang dibuka didahulukan */
      var paket = [];
      while (daftar.length && paket.length < self.MAKS_GELOMBANG) { var c = daftar.shift(), k = Data.kunci(c[0], c[1] || {}); if ((Data.c[k] && !Data.c[k].tulis) || Data.inflight[k]) continue; paket.push([c, k]); }
      if (!paket.length) return;
      paket.forEach(function (x) { self._milik[x[1]] = 1; });
      Promise.all(paket.map(function (x) { return Data._jaringan(x[0][0], x[0][1] || {}, x[1], true); })).then(function () { paket.forEach(function (x) { delete self._milik[x[1]]; }); senggang(jalan); }, function () { senggang(jalan); });
    };
    senggang(jalan);
  },
  peran: function () {
    if (!Sesi.boot || this.hemat()) return;
    this.gelombang(this._kumpul((Sesi.boot.menu || []).map(function (m) { return [m.id, {}]; })));
  },
  halaman: function (id, el) {
    if (!Sesi.boot || this.hemat() || !el) return;
    var pas = [], q = Router.q || {};
    Array.prototype.forEach.call(el.querySelectorAll('[data-aksi="tab"][data-v]'), function (b) { var v = b.getAttribute('data-v'); if (v !== q.tab) pas.push([id, { tab: v }]); });
    Array.prototype.slice.call(el.querySelectorAll('a[href^="#/"]'), 0, 16).forEach(function (a) { var r = Router.urai(a.getAttribute('href')); if (r.id) pas.push([r.id, r.q]); });
    var daftar = this._kumpul(pas).slice(0, 20);
    if (daftar.length) setTimeout(function () { Prefetch.gelombang(daftar); }, 350);
  }
};
(function () {
  var sembunyi = 0;
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { sembunyi = Date.now(); return; }
    if (sembunyi && Date.now() - sembunyi > 60000 && Sesi.boot && Router.saatIni && !document.querySelector('.lapis')) Router.render(Router.saatIni, Router.q, { diam: true });
  });
})();

/* ---------- prefetch niat: kursor/jari mendekati tautan menu ---------- */
(function () {
  var niat = {};
  ['mouseover', 'touchstart', 'focusin'].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#/"]'); if (!a || !Sesi.boot) return;
      var id = a.getAttribute('href').slice(2).split(/[?\/]/)[0], d = Halaman[id];
      if (!d || !d.muat || !Router.boleh(id) || Date.now() - (niat[id] || 0) < 30000) return;
      niat[id] = Date.now(); Data.prefetch(d.muat({}, true), true);
    }, { passive: true });
  });
})();

/* ---------- halaman publik (tanpa login): cek keaslian SP, kwitansi, piagam & kartu ID ----------
   v1.7: untuk orang tua, siswa, dan pihak berkepentingan. Bisa dibuka dari tautan WA / QR, tombol di halaman masuk,
   atau langsung: <alamat-aplikasi>/#/verifikasi. Kode boleh ditempel utuh (tautan lengkap juga diterima). */
var VERIF_JENIS = {
  sp: { label: 'Surat Perjanjian (SP)', pendek: 'SP', aksi: 'sp.verifikasi', ikon: 'file', contoh: 'SPX-261105ABCDE.k3J9xQ2mLp7Z',
    petunjuk: 'Pindai QR di bagian bawah Surat Perjanjian, atau tempel tautan dari pesan WhatsApp sekolah.' },
  kw: { label: 'Kwitansi Infak / Pembayaran', pendek: 'Kwitansi', aksi: 'kwitansi.verifikasi', ikon: 'receipt', contoh: 'KW-2026-000123.Ab3dE5fG7h',
    petunjuk: 'Pindai QR pada kwitansi, atau ketik kode yang tertulis di bawah QR (nomor kwitansi + titik + 10 karakter).' },
  pah: { label: 'Piagam Anak Hebat', pendek: 'Piagam', aksi: 'piagam.verifikasi', ikon: 'award', contoh: 'PAH-2026-000001.Ab3dE5fG7h',
    petunjuk: 'Pindai QR di kiri bawah piagam, atau ketik kode yang tertulis di sampingnya (nomor seri + titik + 10 karakter).' },
  kid: { label: 'Kartu Identitas', pendek: 'Kartu ID', aksi: 'kartu.verifikasi', ikon: 'idcard', contoh: 'KID.P.198703….Ab3dE5fG7h',
    petunjuk: 'Pindai QR di kartu identitas guru, pegawai, atau orang tua.' }
};
var Verifikasi = {
  /* teks bebas (kode, "Kode: …", tautan lengkap) → { jenis, kode, kurang } */
  urai: function (t, jenis) {
    t = String(t || '').trim();
    var m = t.match(/[?&#](sp|kw|kid|pah|k)=([^&#\s]+)/i);
    if (m) { if (m[1].toLowerCase() !== 'k') jenis = m[1].toLowerCase(); try { t = decodeURIComponent(m[2]); } catch (e) { t = m[2]; } }
    t = t.replace(/^kode\s*(verifikasi)?\s*:\s*/i, '').replace(/\s+/g, '');
    var b = t.split('.');
    if (/^KW-\d{4}-\d{6}$/i.test(b[0])) { jenis = 'kw'; b[0] = b[0].toUpperCase(); }
    else if (/^SPX?-[A-Z0-9]+$/i.test(b[0])) { jenis = 'sp'; b[0] = b[0].toUpperCase(); }
    else if (/^PAH-\d{4}-\d{6}$/i.test(b[0])) { jenis = 'pah'; b[0] = b[0].toUpperCase(); }
    else if (/^KID$/i.test(b[0])) { jenis = 'kid'; b[0] = 'KID'; }
    t = b.join('.');
    var kurang = (jenis === 'kw' && /^KW-\d{4}-\d{6}$/.test(t)) || (jenis === 'sp' && /^SPX?-[A-Z0-9]+$/.test(t)) || (jenis === 'pah' && /^PAH-\d{4}-\d{6}$/.test(t));
    return { jenis: VERIF_JENIS[jenis] ? jenis : 'kw', kode: t, kurang: kurang };
  },
  baris: function (j, r) {
    if (j === 'kid') return [['Jenis kartu', r.jenis], ['Nama', r.nama], ['Peran / jabatan', r.peran || '–'], ['Status', r.aktif ? 'Aktif' : 'Tidak aktif'], ['Sekolah', r.sekolah]];
    if (j === 'sp') return [['Nomor surat', r.nomor], ['Tingkat', 'SP-' + r.tingkat], ['Tanggal', r.tanggal], ['Siswa', r.siswa], ['Disetujui oleh', r.penyetuju], ['Sekolah', r.sekolah]];
    if (j === 'pah') return [['Nomor seri', r.seri], ['Nomor piagam', r.nomor], ['Siswa', r.siswa + ' · Kelas ' + r.kelas], ['Penghargaan', 'Anak Hebat · ' + r.triwulan], ['Nilai / predikat', String(r.nilai).replace('.', ',') + ' · ' + r.predikat], ['Peringkat', r.peringkat + ' tingkat sekolah · ' + r.peringkat_kelas + ' di kelas'], ['Ditetapkan', r.tanggal], ['Sekolah', r.sekolah]];
    return [['No. kwitansi', r.no_kwitansi], ['Tanggal', r.tanggal], ['Siswa', r.siswa], ['Jumlah', typeof r.total === 'number' ? F.rp(r.total) : r.total], ['Sekolah', r.sekolah]];
  }
};
Publik.verifikasi = function (q) {
  var awal = Verifikasi.urai(q.sp ? '?sp=' + q.sp : q.kw ? '?kw=' + q.kw : q.kid ? '?kid=' + q.kid : q.pah ? '?pah=' + q.pah : (q.k || ''), q.jenis), jenis = awal.jenis;
  var masuk = !!Sesi.boot;
  document.title = 'Cek Keaslian Dokumen · SIMONIKA';
  if (window.LatarMasuk) LatarMasuk.henti();
  if (window.Aplikasi && Aplikasi.tutupAwal) Aplikasi.tutupAwal();
  $('#app').innerHTML = '<div class="vf" data-publik>' +
    '<header class="vf-merek"><span class="lm-logo lambang' + (Logo.ada() ? ' kustom' : '') + '" data-logo>' + Logo.html() + '</span><span><b>' + esc(MEREK.aplikasi) + '</b><small>' + esc(MEREK.sekolah) + '</small></span></header>' +
    '<main class="vf-kartu">' +
      '<div class="vf-kepala"><span class="vf-perisai">' + ik('shieldCheck') + '</span><div><h1>Cek Keaslian Dokumen</h1><p>Untuk orang tua, siswa, dan pihak yang berkepentingan. <b>Tanpa perlu masuk/login.</b></p></div></div>' +
      '<div class="vf-jenis" role="tablist" aria-label="Jenis dokumen">' + Object.keys(VERIF_JENIS).map(function (k) { var j = VERIF_JENIS[k]; return '<button type="button" role="tab" data-j="' + k + '" aria-selected="' + (k === jenis) + '">' + ik(j.ikon) + '<span>' + j.pendek + '</span></button>'; }).join('') + '</div>' +
      '<form id="fv" novalidate><label class="lm-sr" for="vf-kode">Kode verifikasi</label>' +
        '<div class="vf-isian"><input id="vf-kode" name="kode" class="mono" autocomplete="off" autocapitalize="off" spellcheck="false" value="' + esc(awal.kode) + '"><button type="button" class="vf-pindai" id="vf-pindai" title="Pindai QR dengan kamera">' + ik('qr') + '<span>Pindai QR</span></button></div>' +
        '<p class="vf-petunjuk" id="vf-petunjuk"></p>' +
        '<button class="lm-tombol" type="submit">' + ik('search') + ' Periksa Keaslian</button></form>' +
      '<div id="hv" aria-live="polite"></div>' +
      '<div class="vf-kaki">' + (masuk ? '<a href="#/dashboard">← Kembali ke aplikasi</a>' : '<a href="#/">← Kembali ke halaman masuk</a>') + '<span>Data siswa disamarkan untuk menjaga privasi.</span></div>' +
    '</main>' +
    '<div class="vf-hak">© ' + new Date().getFullYear() + ' SIMONIKA Terpadu</div></div>';
  var inp = $('#vf-kode'), hv = $('#hv');
  var pilih = function (j) {
    jenis = j; var d = VERIF_JENIS[j];
    $$('.vf-jenis button').forEach(function (b) { b.setAttribute('aria-selected', String(b.getAttribute('data-j') === j)); });
    inp.placeholder = 'Contoh: ' + d.contoh;
    $('#vf-petunjuk').textContent = d.petunjuk;
  };
  var tampilHasil = function (j, r) {
    var d = VERIF_JENIS[j], kid = j === 'kid', redup = (kid && !r.aktif) || (j === 'pah' && !r.berlaku), judul = j === 'pah' ? (r.berlaku ? 'PIAGAM ASLI' : 'PIAGAM TIDAK BERLAKU LAGI') : kid ? (r.aktif ? 'KARTU ASLI & AKTIF' : 'KARTU ASLI — TIDAK AKTIF') : (j === 'sp' ? 'SURAT ASLI' : 'KWITANSI ASLI');
    var jam = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    hv.innerHTML = '<div class="vf-hasil ok' + (redup ? ' redup' : '') + '"><div class="vf-hasil-k">' + ik('checkCircle') + '<div><b>' + judul + '</b><small>' + esc(d.label) + ' tercatat resmi di SIMONIKA · diperiksa pukul ' + esc(jam) + '</small></div></div>' +
      '<dl>' + Verifikasi.baris(j, r).map(function (b) { return '<div><dt>' + esc(b[0]) + '</dt><dd>' + esc(b[1] == null || b[1] === '' ? '–' : b[1]) + '</dd></div>'; }).join('') + '</dl></div>' +
      (j === 'pah' ? '<div class="info' + (r.berlaku ? '' : ' emas') + '" style="margin-top:12px">' + ik('info') + '<span>' + (r.berlaku ? 'Cocokkan nama, kelas, dan nilai di atas dengan yang tertulis di piagam. Bila berbeda, piagam telah diubah.' : 'Penilaian triwulan ini telah diperbarui sekolah dan siswa tersebut tidak lagi memenuhi syarat piagam. Hubungi sekolah untuk penjelasan.') + '</span></div>' : '');
  };
  var gagal = function (judul, isi) { hv.innerHTML = '<div class="vf-hasil gagal"><div class="vf-hasil-k">' + ik('xCircle') + '<div><b>' + esc(judul) + '</b><small>' + isi + '</small></div></div></div>'; };
  var periksa = function (teks) {
    var u = Verifikasi.urai(teks == null ? inp.value : teks, jenis);
    if (!u.kode) { inp.focus(); hv.innerHTML = '<div class="info emas">' + ik('info') + '<span>Ketik atau pindai kode verifikasi terlebih dahulu.</span></div>'; return Promise.resolve(null); }
    if (u.jenis !== jenis) pilih(u.jenis);
    inp.value = u.kode;
    if (u.kurang) {
      gagal('KODE BELUM LENGKAP', u.jenis === 'kw' || u.jenis === 'pah' ? (u.jenis === 'kw' ? 'Nomor kwitansi' : 'Nomor seri') + ' saja belum cukup. Ketik kode lengkap yang tertulis di ' + (u.jenis === 'kw' ? 'bawah' : 'samping') + ' QR (<span class="mono">' + esc(u.kode) + '.xxxxxxxxxx</span>), atau tekan <b>Pindai QR</b>.' : 'Kode SP harus lengkap sampai bagian setelah titik. Pindai QR pada surat atau buka tautan dari WhatsApp sekolah.');
      return Promise.resolve({ ok: false, pesan: 'Kode belum lengkap' });
    }
    hv.innerHTML = '<div class="vf-memuat"><span class="putar"></span> Memeriksa ke server sekolah…</div>';
    try { history.replaceState(null, '', '#/verifikasi?' + u.jenis + '=' + encodeURIComponent(u.kode)); } catch (e) { }
    return API.panggil(VERIF_JENIS[u.jenis].aksi, { kode: u.kode }, { diam: true }).then(function (r) {
      if (!r || !r.valid) { gagal('TIDAK VALID', 'Kode tidak dikenali, dokumen belum diterbitkan, atau isinya telah diubah. Pastikan jenis dokumen benar, lalu hubungi Tata Usaha sekolah.'); return { ok: false, pesan: 'Tidak valid' }; }
      tampilHasil(u.jenis, r); return { ok: true, pesan: 'Dokumen asli', tutup: true };
    }, function (er) { hv.innerHTML = '<div class="info merah">' + ik('wifiOff') + '<span>' + esc(er.message || 'Tidak dapat terhubung ke server.') + ' Coba lagi beberapa saat.</span></div>'; throw er; });
  };
  $$('.vf-jenis button').forEach(function (b) { b.onclick = function () { pilih(b.getAttribute('data-j')); hv.innerHTML = ''; inp.focus(); }; });
  $('#fv').onsubmit = function (e) { e.preventDefault(); periksa().catch(function () { }); };
  $('#vf-pindai').onclick = function () {
    Pemindai.buka({ judul: 'Pindai QR Dokumen', petunjuk: 'Arahkan kamera ke QR pada ' + VERIF_JENIS[jenis].label.toLowerCase() + '.', contoh: VERIF_JENIS[jenis].contoh,
      saatKode: function (kode) { return periksa(kode); } });
  };
  pilih(jenis);
  if (awal.kode) periksa().catch(function () { }); else if (window.matchMedia && matchMedia('(pointer:fine)').matches) inp.focus();
};
/* QR sesi KBM dipindai kamera bawaan HP → membuka tautan #/scan?s=..&t=.. */
function ScanTautan(q) {
  if (!Sesi.boot) { Aplikasi.tundaScan = q; return; }
  location.replace('#/scan');
  var tampil = function (ok, pesan) { UI.modal({ judul: 'Presensi KBM', lebar: 'sempit', isi: '<div class="hasil-scan ' + (ok ? 'ok' : 'gagal') + '">' + ik(ok ? 'checkCircle' : 'xCircle') + '<div class="tebal">' + esc(pesan) + '</div></div>' }); };
  if (!Sesi.punya('SW')) return tampil(false, 'Tautan ini untuk presensi siswa. Masuk dengan akun siswa.');
  Presensi.kirimScanSesi(q.s, q.t).then(function (r) { Suara.scanSesi(r); tampil(true, r.pesan); }, function (er) { Suara.absenGagal(er.message, 'Presensi gagal. '); tampil(false, er.message); });
}

/* ---------- PWA: service worker & pasang aplikasi ---------- */
var Pasang = { e: null };
window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); Pasang.e = e; });
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost') && !CFG.TANPA_SW) {
  window.addEventListener('load', function () { navigator.serviceWorker.register('./sw.js').catch(function () { }); });
}
document.addEventListener('DOMContentLoaded', function () { Aplikasi.mulai(); });

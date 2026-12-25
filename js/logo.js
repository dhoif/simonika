/* =====================================================================
 * LOGO & IKON APLIKASI (sisi peramban)
 * Logo diunggah Super Admin, lalu SETIAP perangkat membuat sendiri ikon-ikonnya:
 *   • localStorage 'simonika_logo'  : versi + ikon kecil (menu, layar masuk, favicon, apple-touch-icon)
 *   • Cache Storage 'ikon-kustom'   : img/ikon-192.png, ikon-512.png, ikon-maskable-512.png
 *     → service worker menyajikannya menggantikan berkas bawaan, sehingga ikon pintasan
 *       (Tambahkan ke layar utama / Instal aplikasi) memakai logo sekolah.
 * Versi logo ikut di auth.boot (sekolah.logo_v); data diambil hanya bila versinya berubah.
 * ===================================================================== */
var Logo = {
  K: 'simonika_logo', CACHE: 'ikon-kustom', LATAR: '#0F3D2E',
  BERKAS: { i192: './img/ikon-192.png', i512: './img/ikon-512.png', m512: './img/ikon-maskable-512.png' },
  data: null, _jalan: null,
  muat: function () { try { this.data = JSON.parse(localStorage.getItem(this.K) || 'null'); } catch (e) { this.data = null; } return this.data; },
  ada: function () { return !!(this.data && this.data.i192); },
  /* HTML lambang untuk menu/kop: logo kustom atau ikon masjid bawaan */
  html: function (cadangan) { return this.ada() ? '<img src="' + this.data.i192 + '" alt="Logo">' : (cadangan || ik('masjid')); },
  url: function (rel) { return new URL(rel, location.href).href; },

  /* Terapkan ke elemen yang sudah ada di layar */
  terapkan: function () {
    var d = this.ada() ? this.data : null;
    var pasangLink = function (rel, href, sizes) {
      var l = document.querySelector('link[rel="' + rel + '"]'); if (!l) { l = document.createElement('link'); l.rel = rel; document.head.appendChild(l); }
      if (!l.dataset.asli) l.dataset.asli = l.getAttribute('href') || './img/ikon-192.png';
      l.setAttribute('href', href || l.dataset.asli); if (sizes) l.setAttribute('sizes', sizes);
    };
    pasangLink('icon', d ? d.fav : null); pasangLink('apple-touch-icon', d ? d.apple : null);
    $$('.lambang[data-logo], #awal .logo').forEach(function (el) { el.innerHTML = Logo.html(el.id === 'awal' ? null : undefined); el.classList.toggle('kustom', !!d); if (el.getAttribute('data-logo') === 'besar') Logo.perbesar(el); });
  },

  /* Dipanggil setelah boot: ambil logo baru hanya bila versinya berbeda */
  sinkron: function (sk) {
    sk = sk || {};
    var vServer = sk.logo_v || '', vLokal = (this.data || {}).v || '';
    if (vServer === vLokal) return Promise.resolve(false);
    if (!sk.logo) return this.reset(vServer).then(function () { return true; });
    return this.ambil(vLokal);
  },
  /* Perangkat baru (belum login): cek sekali per sesi tab agar layar masuk ikut memakai logo */
  cekAwal: function () {
    try { if (sessionStorage.getItem('logo_cek')) return; sessionStorage.setItem('logo_cek', '1'); } catch (e) { }
    this.ambil((this.data || {}).v || '').catch(function () { });
  },
  ambil: function (vLokal) {
    if (this._jalan) return this._jalan;
    var self = this;
    this._jalan = API.panggil('logo.ambil', { v: vLokal || '' }, { diam: true }).then(function (r) {
      self._jalan = null;
      if (!r || r.sama) return false;
      if (!r.ada || !r.data) return self.reset(r.v).then(function () { return true; });
      return self.pasang({ v: r.v, latar: r.latar, penuh: r.penuh, data: r.data }).then(function () { return true; });
    }, function (er) { self._jalan = null; throw er; });
    return this._jalan;
  },

  /* ---------- pembuatan ikon di kanvas ---------- */
  gambar: function (src) {
    return new Promise(function (ok, gagal) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = function () { gagal(new Error('Gambar logo tidak dapat dibaca.')); }; im.src = src; });
  },
  kanvas: function (im, uk, latar, skala, sudut) {
    var c = document.createElement('canvas'); c.width = c.height = uk; var g = c.getContext('2d');
    if (latar) {
      g.fillStyle = latar;
      if (sudut) { var r = uk * sudut; g.beginPath(); g.moveTo(r, 0); g.arcTo(uk, 0, uk, uk, r); g.arcTo(uk, uk, 0, uk, r); g.arcTo(0, uk, 0, 0, r); g.arcTo(0, 0, uk, 0, r); g.closePath(); g.fill(); }
      else g.fillRect(0, 0, uk, uk);
    }
    var s = uk * skala, k = Math.min(s / im.width, s / im.height), w = im.width * k, h = im.height * k;
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(im, (uk - w) / 2, (uk - h) / 2, w, h);
    return c;
  },
  /* o = { data (data URL logo), latar '#RRGGBB', penuh 'Y'|'N' } → { i192, i512, m512, apple, fav } (data URL PNG) */
  buat: function (o) {
    var self = this, latar = o.latar || this.LATAR, penuh = o.penuh !== 'N';
    return this.gambar(o.data).then(function (im) {
      var png = function (c) { return c.toDataURL('image/png'); };
      return {
        i192: png(self.kanvas(im, 192, penuh ? latar : '', penuh ? 0.78 : 1, penuh ? 0.22 : 0)),
        i512: png(self.kanvas(im, 512, penuh ? latar : '', penuh ? 0.78 : 1, penuh ? 0.22 : 0)),
        m512: png(self.kanvas(im, 512, latar, 0.56, 0)),            // zona aman ikon adaptif Android (lingkaran 80%)
        apple: png(self.kanvas(im, 180, latar, 0.78, 0)),           // iPhone tidak mendukung transparansi
        fav: png(self.kanvas(im, 64, penuh ? latar : '', penuh ? 0.84 : 1, penuh ? 0.22 : 0))
      };
    });
  },
  /* Normalisasi berkas unggahan admin → PNG persegi 512 px (transparan dipertahankan) */
  normalisasi: function (file) {
    var self = this;
    return new Promise(function (ok, gagal) {
      if (!file || !/^image\//.test(file.type)) return gagal(new Error('Pilih berkas gambar (PNG, JPG, WebP, atau SVG).'));
      if (file.size > 10 * 1024 * 1024) return gagal(new Error('Gambar terlalu besar (maks. 10 MB).'));
      var fr = new FileReader(); fr.onload = function () { ok(fr.result); }; fr.onerror = function () { gagal(new Error('Berkas tidak dapat dibaca.')); }; fr.readAsDataURL(file);
    }).then(function (url) { return self.gambar(url); }).then(function (im) {
      var kecil = Math.max(im.width, im.height) < 192;
      return { data: self.kanvas(im, 512, '', 1, 0).toDataURL('image/png'), kecil: kecil, lebar: im.width, tinggi: im.height };
    });
  },
  /* Logo berbentuk ikon penuh (persegi/rounded, latar sendiri)? → tidak perlu diberi latar warna lagi.
     Lingkaran / emblem transparan menutup < 88% bidang → tetap diberi latar. */
  penuhSendiri: function (src) {
    return this.gambar(src).then(function (im) {
      var n = 48, c = document.createElement('canvas'); c.width = c.height = n; var g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, n, n);
      var d = g.getImageData(0, 0, n, n).data, isi = 0; for (var i = 3; i < d.length; i += 4) if (d[i] > 200) isi++;
      return isi / (n * n) >= 0.88;
    }).catch(function () { return false; });
  },
  /* Versi 512 px dari Cache Storage untuk lambang besar (halaman masuk); i192 dipakai dulu sebagai cadangan */
  perbesar: function (el) {
    if (!el || !this.ada() || !window.caches) return;
    var self = this, v = (this.data || {}).v;
    caches.open(this.CACHE).then(function (c) { return c.match(self.url(self.BERKAS.i512)); }).then(function (r) { return r ? r.blob() : null; }).then(function (b) {
      var img = el.querySelector('img'); if (!b || !img || (self.data || {}).v !== v) return;
      if (self._u512) URL.revokeObjectURL(self._u512); self._u512 = URL.createObjectURL(b); img.src = self._u512;
    }).catch(function () { });
  },
  dataKeBlob: function (u) { var p = u.split(','), b = atob(p[1]), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return new Blob([a], { type: 'image/png' }); },

  /* Simpan ikon hasil olahan di perangkat ini */
  pasang: function (o) {
    var self = this;
    return this.buat(o).then(function (ik_) {
      self.data = { v: o.v, latar: o.latar, penuh: o.penuh, i192: ik_.i192, apple: ik_.apple, fav: ik_.fav };
      try { localStorage.setItem(self.K, JSON.stringify(self.data)); } catch (e) { }
      self.terapkan();
      if (!window.caches) return;
      return caches.open(self.CACHE).then(function (c) {
        return Promise.all(Object.keys(self.BERKAS).map(function (k) {
          return c.put(self.url(self.BERKAS[k]), new Response(self.dataKeBlob(ik_[k]), { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'no-cache' } }));
        }));
      }).catch(function () { });
    });
  },
  reset: function (v) {
    this.data = { v: v || '' };
    try { localStorage.setItem(this.K, JSON.stringify(this.data)); } catch (e) { }
    this.terapkan();
    return window.caches ? caches.delete(this.CACHE).catch(function () { }) : Promise.resolve();
  },
  /* Unduh ikon yang sedang berlaku (kustom bila ada, bawaan bila tidak) */
  unduh: function (k, nama) {
    var url = this.url(this.BERKAS[k]);
    return (window.caches ? caches.open(this.CACHE).then(function (c) { return c.match(url); }) : Promise.resolve(null))
      .then(function (r) { return r || fetch(url); }).then(function (r) { return r.blob(); }).then(function (b) {
        var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = nama; document.body.appendChild(a); a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
      });
  }
};
Logo.muat();

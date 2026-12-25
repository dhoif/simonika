/* =====================================================================
 * SIMONIKA Terpadu — Halaman Masuk v1.7
 * Foto depan sekolah yang "hidup" + kartu masuk modern (sesuai desain unggahan).
 *
 * Lapisan latar (semua transform/opacity → dikerjakan GPU, tanpa pustaka):
 *  1. foto (img/masuk-sekolah.jpg) + pratinjau buram 11 KB selagi foto dimuat
 *  2. zoom lambat (Ken Burns) + paralaks kursor / kemiringan HP
 *  3. awan berarak — hanya di area langit (masker img/masuk-langit.png)
 *  4. burung melintas, kilau cahaya matahari
 *  5. orang & motor yang lewat dekat kamera (buram seperti di luar fokus)
 * Opsional: letakkan video nyata di frontend/img/masuk-latar.mp4 → build.js memasangnya otomatis.
 * Hormati "kurangi gerakan" & Hemat Data: animasi berhenti, foto tetap tampil.
 * ===================================================================== */
var LatarMasuk = {
  W: 1376, H: 734,
  KARTU: [904, 109, 438, 445],          // area kartu pada foto desain (piksel foto) — kartu asli selalu menutupinya; di bawahnya foto asli dari desain unggahan
  akar: null, aktif: false, t: [], s: 1, ox: 0, oy: 0,
  px: 0, py: 0, tx: 0, ty: 0, _anim: 0,

  gerak: function () {
    var kurang = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    return !kurang && !(window.Prefetch && Prefetch.hemat());
  },
  mode: function () { var w = innerWidth, h = innerHeight; return w >= 900 && h >= 540 && w / h >= 1.25 ? 'lebar' : 'hp'; },
  hidup: function () { return this.aktif && this.akar && document.body.contains(this.akar); },
  nanti: function (fn, ms) {
    var self = this, id = setTimeout(function () { self.t = self.t.filter(function (x) { return x !== id; }); if (!self.hidup()) return self.henti(); fn(); }, ms);
    this.t.push(id); return id;
  },
  acak: function (a, b) { return a + Math.random() * (b - a); },

  pasang: function (akar) {
    var self = this; this.henti(); this.akar = akar; this.aktif = true;
    this.tata();
    this._rs = function () { cancelAnimationFrame(self._rr); self._rr = requestAnimationFrame(function () { if (self.hidup()) self.tata(); else self.henti(); }); };
    window.addEventListener('resize', this._rs);
    var foto = $('.lm-foto', akar);
    if (foto) { var tandai = function () { akar.classList.add('foto-siap'); }; if (foto.complete && foto.naturalWidth) tandai(); else foto.addEventListener('load', tandai); }
    this.jam();
    this.video();
    if (!this.gerak()) { akar.classList.add('diam'); return; }
    this._pm = function (e) { if (!self.hidup()) return self.henti(); if (e.pointerType === 'touch') return; self.tx = (e.clientX / innerWidth - .5) * 2; self.ty = (e.clientY / innerHeight - .5) * 2; self.jalankan(); };
    window.addEventListener('pointermove', this._pm, { passive: true });
    if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission !== 'function') {
      this._do = function (e) { if (!self.hidup()) return self.henti(); if (e.gamma == null) return; self.tx = Math.max(-1, Math.min(1, e.gamma / 25)); self.ty = Math.max(-1, Math.min(1, ((e.beta || 45) - 45) / 25)); self.jalankan(); };
      window.addEventListener('deviceorientation', this._do, { passive: true });
    }
    this.nanti(function () { self.lewatDekat(); }, 2600);
    this.nanti(function () { self.burung(); }, 4200);
  },
  henti: function () {
    this.aktif = false; this.t.forEach(clearTimeout); this.t = [];
    cancelAnimationFrame(this._anim); this._anim = 0;
    if (this._rs) window.removeEventListener('resize', this._rs);
    if (this._pm) window.removeEventListener('pointermove', this._pm);
    if (this._do) window.removeEventListener('deviceorientation', this._do);
    this._rs = this._pm = this._do = null;
  },

  /* posisikan panggung foto seperti object-fit: cover, lalu letakkan kartu tepat di atas area kartu pada foto */
  tata: function () {
    var akar = this.akar, m = this.mode(), latar = $('.lm-latar', akar), pg = $('.lm-panggung', akar);
    akar.classList.toggle('lebar', m === 'lebar'); akar.classList.toggle('hp', m !== 'lebar');
    if (m === 'hp') { var hh = Math.round(Math.min(560, Math.max(innerHeight * .42, innerWidth * .83), Math.max(200, innerHeight * .6))); latar.style.height = hh + 'px'; akar.style.setProperty('--lm-hh', hh + 'px'); }
    else latar.style.height = '';
    var bw = latar.clientWidth || innerWidth, bh = latar.clientHeight || innerHeight;
    /* HP/tablet: tampilkan paling lebar foto x 0–890 (gedung, papan nama, siswa) agar area kartu di kanan foto tidak pernah terlihat */
    var s = Math.max(bw / (m === 'lebar' ? this.W : 890), bh / this.H), w = this.W * s, h = this.H * s;
    var ox = (bw - w) * (m === 'lebar' ? 1 : .02), oy = (bh - h) * (m === 'lebar' ? .6 : .62);
    pg.style.width = w + 'px'; pg.style.height = h + 'px'; pg.style.left = ox + 'px'; pg.style.top = oy + 'px';
    this.s = s; this.ox = ox; this.oy = oy;
    if (m === 'lebar') {
      var k = this.KARTU;
      akar.style.setProperty('--kx', Math.round(ox + k[0] * s) + 'px'); akar.style.setProperty('--ky', Math.round(Math.max(14, oy + k[1] * s)) + 'px');
      akar.style.setProperty('--kw', Math.round(k[2] * s) + 'px'); akar.style.setProperty('--kh', Math.round(k[3] * s) + 'px');
      var kartu = $('.lm-kartu', akar);              // kartu lebih tinggi dari layar (layar pendek) → halaman boleh digulir
      if (kartu) akar.style.setProperty('--lm-bawah', Math.max(innerHeight, Math.round(kartu.offsetTop + kartu.offsetHeight + 24)) + 'px');
    }
  },
  /* paralaks halus: diperbarui hanya selama bergerak */
  jalankan: function () {
    var self = this; if (this._anim) return;
    var langkah = function () {
      self.px += (self.tx - self.px) * .06; self.py += (self.ty - self.py) * .06;
      var pg = self.hidup() && $('.lm-panggung', self.akar); if (!pg) { self._anim = 0; return; }
      pg.style.transform = 'translate3d(' + (-self.px * 9).toFixed(2) + 'px,' + (-self.py * 6).toFixed(2) + 'px,0)';
      var dekat = $('.lm-dekat', self.akar); if (dekat) dekat.style.transform = 'translate3d(' + (-self.px * 26).toFixed(2) + 'px,0,0)';
      if (Math.abs(self.tx - self.px) + Math.abs(self.ty - self.py) < .002) { self._anim = 0; return; }
      self._anim = requestAnimationFrame(langkah);
    };
    this._anim = requestAnimationFrame(langkah);
  },
  jam: function () {
    var self = this, el = $('.lm-jam', this.akar); if (!el) return;
    var tulis = function () {
      var d = new Date();
      el.textContent = d.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + ' · ' + String(d.getHours()).padStart(2, '0') + '.' + String(d.getMinutes()).padStart(2, '0');
      self.nanti(tulis, 60000 - d.getSeconds() * 1000 + 50);
    };
    tulis();
  },
  /* video nyata (bila admin menaruh img/masuk-latar.mp4): build.js menulis <meta name="simonika-video-masuk"> */
  video: function () {
    var meta = document.querySelector('meta[name="simonika-video-masuk"]'), akar = this.akar;
    if (!meta || !meta.content || !this.gerak()) return;
    var v = document.createElement('video');
    v.className = 'lm-video'; v.muted = true; v.loop = true; v.autoplay = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('muted', '');
    v.preload = 'auto'; v.src = meta.content;
    v.addEventListener('playing', function () { akar.classList.add('ber-video'); });
    $('.lm-kb', akar).insertBefore(v, $('.lm-awan', akar));
    var p = v.play(); if (p && p.catch) p.catch(function () { });
  },
  buang: function (e) { if (e && e.parentNode) e.parentNode.removeChild(e); },

  /* ---- orang / motor lewat sangat dekat kamera ---- */
  lewatDekat: function () {
    var self = this, lapis = $('.lm-dekat', this.akar);
    if (lapis && !lapis.children.length && !this.akar.classList.contains('ber-video')) {
      var motor = Math.random() < .55, ke = Math.random() < .5 ? 'ka' : 'ki', e = document.createElement('div');
      e.className = 'lm-lewat ' + (motor ? 'motor ' : 'orang ') + ke;
      e.style.animationDuration = (motor ? this.acak(1.15, 1.6) : this.acak(3.4, 4.4)).toFixed(2) + 's';
      e.innerHTML = motor ? this.svgMotor() : this.svgOrang(Math.random() < .5 ? 'putri' : 'putra', 1);
      e.addEventListener('animationend', function (ev) { if (ev.target === e) self.buang(e); });
      lapis.appendChild(e);
    }
    this.nanti(function () { self.lewatDekat(); }, this.acak(8500, 15000));
  },
  burung: function () {
    var self = this, lapis = $('.lm-langit-hidup', this.akar);
    if (lapis && !this.akar.classList.contains('ber-video')) {
      var n = 2 + Math.floor(Math.random() * 3), y = this.acak(5, 20), ke = Math.random() < .7 ? 'ka' : 'ki', dur = this.acak(17, 25);
      for (var i = 0; i < n; i++) (function (i) {
        var e = document.createElement('div');
        e.className = 'lm-burung ' + ke;
        e.style.cssText = '--y:' + (y + self.acak(-2.5, 2.5)).toFixed(2) + '%;--b:' + self.acak(.75, 1.15).toFixed(2) + ';animation-duration:' + (dur + self.acak(-1, 1)).toFixed(1) + 's;animation-delay:' + (i * self.acak(.25, .6)).toFixed(2) + 's';
        e.innerHTML = '<i style="animation-duration:' + self.acak(.32, .46).toFixed(2) + 's"><svg viewBox="0 0 40 16"><path d="M1 9 Q10 0 20 8 Q30 0 39 9 Q30 4 20 12 Q10 4 1 9Z"/></svg></i>';
        e.addEventListener('animationend', function (ev) { if (ev.target === e) self.buang(e); });
        lapis.appendChild(e);
      })(i);
    }
    this.nanti(function () { self.burung(); }, this.acak(15000, 26000));
  },

  /* siluet berseragam SMA (kemeja putih, celana/rok abu-abu); digambar menghadap ke kanan */
  svgOrang: function (jenis, skala) {
    var kulit = ['#c69472', '#b98463', '#d2a17f'][Math.floor(Math.random() * 3)], tas = ['#27303b', '#3b2f2a', '#1f3554', '#5b2a2a'][Math.floor(Math.random() * 4)];
    var kaki = function (k, x, warna, sepatu) { return '<g class="' + k + '"><path d="M' + x + ' 168 L' + x + ' 292" stroke="' + warna + '" stroke-width="19" stroke-linecap="round"/><path d="M' + (x - 8) + ' 300 h24 a6 6 0 0 0 0 -10 h-22 z" fill="' + sepatu + '"/></g>'; };
    var bawah = jenis === 'putri'
      ? kaki('kaki-b', 56, '#5d6572', '#191b1f') + '<path class="rok" d="M34 160 L86 160 L96 290 L24 290 Z" fill="#6c7482"/>' + kaki('kaki-d', 64, '#6c7482', '#22252a').replace('stroke-width="19"', 'stroke-width="0"')
      : kaki('kaki-b', 56, '#5d6572', '#191b1f') + kaki('kaki-d', 64, '#6f7785', '#22252a');
    var kepala = jenis === 'putri'
      ? '<path d="M38 40 Q38 8 62 8 Q86 8 86 40 L92 84 Q62 96 32 84 Z" fill="#f4f4f1"/><ellipse cx="68" cy="38" rx="11" ry="14" fill="' + kulit + '"/>'
      : '<circle cx="62" cy="34" r="19" fill="' + kulit + '"/><path d="M43 32 Q44 10 64 11 Q83 12 81 30 Q70 22 54 26 Q47 27 43 32Z" fill="#1b1b1d"/>';
    return '<svg class="lm-org" viewBox="0 0 120 310" style="--sk:' + skala + '" aria-hidden="true">' +
      '<g class="badan">' + bawah +
      '<g class="lengan-b"><path d="M57 72 L55 146" stroke="#d9dde2" stroke-width="12" stroke-linecap="round"/></g>' +
      (jenis === 'putra' ? '<rect x="20" y="66" width="22" height="78" rx="8" fill="' + tas + '"/>' : '') +
      '<path d="M34 64 Q60 52 86 64 L88 170 L32 170 Z" fill="#eef1f4"/>' +
      (jenis === 'putri' ? '<path d="M34 64 Q60 52 86 64 L88 170 L32 170 Z" fill="#f6f6f3" opacity=".6"/><rect x="22" y="70" width="18" height="64" rx="7" fill="' + tas + '"/>' : '') +
      '<g class="lengan-d"><path d="M63 72 L67 146" stroke="#f2f4f6" stroke-width="12" stroke-linecap="round"/><circle cx="67" cy="150" r="6.5" fill="' + kulit + '"/></g>' +
      kepala + '</g></svg>';
  },
  svgMotor: function () {
    var cat = ['#1f2329', '#7d1717', '#e8e8ea', '#14306b'][Math.floor(Math.random() * 4)], helm = ['#e9eaec', '#17191c', '#8c1d1d', '#2b4c8c'][Math.floor(Math.random() * 4)];
    var roda = function (x) { return '<g class="roda"><circle cx="' + x + '" cy="176" r="36" fill="#121417"/><circle cx="' + x + '" cy="176" r="17" fill="#3c4148"/><path d="M' + (x - 17) + ' 176 h34 M' + x + ' 159 v34" stroke="#121417" stroke-width="5"/></g>'; };
    return '<svg class="lm-motor" viewBox="0 0 320 220" aria-hidden="true"><g filter="url(#lm-kabur-gerak)">' +
      roda(70) + roda(252) +
      '<path d="M58 152 Q88 112 150 118 L206 112 Q240 108 264 150 L242 162 Q202 142 152 154 L100 164 Z" fill="' + cat + '"/>' +
      '<path d="M100 162 L150 150 L156 168 L104 176 Z" fill="#2a2e35"/>' +
      '<path d="M196 112 L234 70 L249 75 L213 119 Z" fill="#2b3038"/>' +
      '<path d="M120 122 Q116 70 150 52 L178 60 Q188 94 177 120 Z" fill="#1d2838"/>' +
      '<path d="M170 68 L224 80" stroke="#1d2838" stroke-width="16" stroke-linecap="round"/>' +
      '<path d="M142 120 L190 140 L182 174" stroke="#2b2f36" stroke-width="18" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<circle cx="160" cy="34" r="24" fill="' + helm + '"/><path d="M162 25 Q182 25 186 40 L163 42 Z" fill="#23272e" opacity=".9"/>' +
      '</g></svg>';
  }
};

/* ---------- halaman masuk ---------- */
var HalamanMasuk = {
  /* versi ditulis tools/build.js dari APP_VERSION backend ke <meta name="simonika-versi"> */
  versi: function () { var m = document.querySelector('meta[name="simonika-versi"]'); return (m && m.content) || '1.7.1'; },
  tampil: function (pesan) {
    var ingat = Sesi.ingatDipilih(), uLama = Sesi.usernameDiingat();
    var html = '<div class="lm" id="lm">' +
      '<div class="lm-latar" aria-hidden="true">' +
        '<div class="lm-panggung"><div class="lm-kb">' +
          '<img class="lm-foto" src="./img/masuk-sekolah.jpg" alt="" decoding="async" fetchpriority="high">' +
          '<div class="lm-awan"><i style="--y:2%;--l:-10%;--d:95s;--t:-40s"></i><i style="--y:9%;--l:-10%;--d:120s;--t:-85s;--w:58%"></i><i style="--y:-4%;--l:-10%;--d:80s;--t:-12s;--w:38%"></i><i class="tipis" style="--y:15%;--l:-10%;--d:140s;--t:-60s;--w:70%"></i></div>' +
          '<div class="lm-langit-hidup"></div>' +
          '<div class="lm-sinar"></div>' +
        '</div></div>' +
        '<div class="lm-dekat"></div>' +
        '<div class="lm-gelap"></div>' +
        '<svg width="0" height="0" style="position:absolute"><filter id="lm-kabur-gerak" x="-40%" y="-10%" width="180%" height="120%"><feGaussianBlur stdDeviation="11 1.4"/></filter></svg>' +
      '</div>' +
      '<header class="lm-merek"><span class="lm-logo lambang' + (Logo.ada() ? ' kustom' : '') + '" data-logo="besar">' + Logo.html() + '</span>' +
        '<span class="lm-merek-t"><b class="lm-nama">' + esc(MEREK.aplikasi) + '</b><span class="lm-sekolah">' + esc(MEREK.sekolah) + '</span><span class="lm-tagline">Sistem Monitoring Kinerja, Akademik,<br>Administrasi &amp; Kesiswaan Islami</span></span></header>' +
      '<div class="lm-info"><span class="lm-jam"></span><span class="lm-hak">© ' + new Date().getFullYear() + ' SIMONIKA Terpadu</span></div>' +
      '<main class="lm-kartu"><div class="lm-isi">' +
        '<h1 class="lm-judul">Masuk</h1>' +
        '<p class="lm-sub">Assalamu\'alaikum! Masuk dengan akun yang diberikan sekolah.</p>' +
        (pesan ? '<div class="info emas lm-pesan">' + ik('info') + '<span>' + esc(pesan) + '</span></div>' : '') +
        '<form id="form-masuk" novalidate>' +
          '<div class="bidang lm-bidang" data-k="username"><label for="u" class="lm-sr">Nama pengguna</label><div class="lm-masukan">' + ik('user') + '<input id="u" name="username" placeholder="Nama pengguna" autocomplete="username" autocapitalize="off" spellcheck="false" required value="' + esc(uLama) + '"></div><div class="galat"></div></div>' +
          '<div class="bidang lm-bidang" data-k="sandi"><label for="p" class="lm-sr">Kata sandi</label><div class="lm-masukan">' + ik('lock') + '<input id="p" name="sandi" type="password" placeholder="Kata sandi" autocomplete="current-password" required><button type="button" class="lm-lihat" id="lihat-sandi" aria-pressed="false" aria-label="Tampilkan kata sandi">TAMPILKAN</button></div><div class="galat"></div></div>' +
          '<div class="lm-baris"><label class="lm-ingat"><input type="checkbox" id="ingat"' + (ingat ? ' checked' : '') + '> Ingat saya</label><a href="#" id="lupa-sandi">Lupa kata sandi?</a></div>' +
          '<button class="lm-tombol" type="submit">Masuk</button>' +
        '</form>' +
        '<nav class="lm-tautan-bawah" aria-label="Bantuan"><a href="#/verifikasi" id="lm-verifikasi">Verifikasi dokumen (SP/Kwitansi/Piagam)</a><a href="#" id="lm-hubungi-tu">Lupa sandi? Hubungi admin TU.</a></nav>' +
        '<div class="lm-versi">Versi Aplikasi V.' + esc(HalamanMasuk.versi()) + ' · Design, @Mudhoif Eli Sugendi</div>' +
        '<div class="lm-kaki">© ' + new Date().getFullYear() + ' SIMONIKA Terpadu</div>' +
      '</div></main></div>';
    $('#app').innerHTML = html;
    var akar = $('#lm'), f = $('#form-masuk');
    LatarMasuk.pasang(akar);
    var lihat = $('#lihat-sandi');
    lihat.onclick = function () {
      var p = $('#p'), buka = p.type === 'password'; p.type = buka ? 'text' : 'password';
      lihat.textContent = buka ? 'SEMBUNYIKAN' : 'TAMPILKAN'; lihat.setAttribute('aria-pressed', buka ? 'true' : 'false'); lihat.setAttribute('aria-label', buka ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi');
      p.focus();
    };
    f.onsubmit = function (e) {
      e.preventDefault(); if (!UI.cekWajib(f)) return;
      var d = UI.bacaForm(f), ingatIni = $('#ingat').checked;
      Sesi.aturIngat(ingatIni, d.username);
      UI.sibuk($('button[type=submit]', f), Sesi.masuk(d.username, d.sandi)).then(function () { LatarMasuk.henti(); Aplikasi.masukShell(); },
        function (er) { UI.tampilGalat(f, er.code === 'AUTH_FAILED' ? { message: er.message, fields: { sandi: er.message } } : er); });
    };
    $('#lupa-sandi').onclick = function (e) { e.preventDefault(); HalamanMasuk.lupa(); };
    $('#lm-hubungi-tu').onclick = function (e) { e.preventDefault(); HalamanMasuk.lupa(); };
    Logo.perbesar($('.lm-logo', akar));
    if (!uLama && matchMedia('(pointer: fine)').matches) setTimeout(function () { var u = $('#u'); if (u && document.activeElement === document.body) u.focus({ preventScroll: true }); }, 450);
  },
  lupa: function () {
    UI.modal({ judul: 'Lupa Kata Sandi', lebar: 'sempit',
      isi: '<p style="margin-top:0">Demi keamanan, kata sandi tidak dapat dipulihkan sendiri. Mintalah <b>reset sandi</b> kepada petugas berikut:</p>' +
        '<div class="lm-bantu">' +
          '<div>' + ik('graduation') + '<span><b>Siswa & orang tua</b>Hubungi wali kelas atau Tata Usaha (TU) sekolah.</span></div>' +
          '<div>' + ik('users') + '<span><b>Guru & pegawai</b>Hubungi Super Admin / operator. Reset dilakukan di menu <i>Manajemen Akun &amp; Audit Log</i> → Reset Sandi.</span></div>' +
          '<div>' + ik('key') + '<span><b>Super Admin</b>Buka editor Apps Script, jalankan fungsi <code>resetSandiAdmin</code>, lalu baca sandi baru di Log eksekusi (lihat Panduan Instalasi).</span></div>' +
        '</div><p class="redup kecil" style="margin-bottom:0">Setelah 5 kali salah sandi, akun dikunci 15 menit.</p>',
      kaki: '<button class="btn emas" data-tutup type="button">Mengerti</button>' });
  }
};

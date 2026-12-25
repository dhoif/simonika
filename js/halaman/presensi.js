/* =====================================================================
 * SIMONIKA — Presensi: absen pegawai (GPS + QR lokasi), scan QR (siswa:
 * QR sesi KBM · guru/TU: kartu siswa di gerbang), presensi siswa KBM
 * ===================================================================== */
var Presensi = {
  /* posisi perangkat (GPS asli, beberapa sampel untuk deteksi fake GPS) */
  posisi: function () { return GPS.ambil(); },
  /* mulai mengukur GPS di latar hanya bila izin lokasi sudah diberikan (tanpa memunculkan pertanyaan izin) */
  siapkan: function () {
    if (!navigator.geolocation) return;
    try { if (navigator.permissions) navigator.permissions.query({ name: 'geolocation' }).then(function (p) { if (p.state === 'granted') GPS.pantau(); }, function () { }); } catch (e) { }
  },
  /* tautan QR sesi: …#/scan?s=<id_sesi>&t=<token> */
  uraiQrSesi: function (kode) {
    var m = String(kode || '').match(/[?&]s=([^&#]+)&t=([^&#]+)/); if (m) return { s: decodeURIComponent(m[1]), t: decodeURIComponent(m[2]) };
    m = String(kode || '').match(/^SMKS\.([^.]+)\.([A-Za-z0-9_-]+)$/); return m ? { s: m[1], t: m[2] } : null;
  },
  kirimScanSesi: function (s, t) {
    return Presensi.posisi().then(function (pos) {
      return T('kbm.scanSesi', { s: s, t: t, dev: sidikPerangkat(), lat: pos.lat, lng: pos.lng, akurasi: pos.akurasi });
    });
  },
  /* v1.6 PETA SATELIT: ubin citra Esri World Imagery + label jalan & tempat (mode Satelit) atau peta jalan (mode Peta).
   * Dirakit sendiri tanpa pustaka (Web Mercator): titik sekolah selalu di tengah, zoom otomatis agar radius & posisi Anda muat.
   * Bila ubin tidak termuat (offline), latar skematis tetap menampilkan radius, pin, dan jarak. */
  peta: function (lok, pos, jarak) {
    if (!lok) return '<div class="peta-lok">' + kosong('Lokasi sekolah belum diatur admin.', 'map') + '</div>';
    var P = PetaSat, mode = P.mode(), H = 280, lat = +lok.lat, lng = +lok.lng, rad = +lok.radius || 100;
    var j = pos ? (jarak != null && jarak !== '' ? +jarak : GPS.jarak(pos.lat, pos.lng, lat, lng)) : 0;
    var luas = Math.max(rad * 1.3, pos ? j * 1.18 + 18 : 0, 60), mpp0 = 156543.03392 * Math.cos(lat * Math.PI / 180);
    var zAuto = Math.max(13, Math.min(18, Math.floor(Math.log(mpp0 * (H / 2 - 30) / luas) / Math.LN2)));
    var z = Math.max(3, Math.min(19, zAuto + P.dz)), mpp = mpp0 / Math.pow(2, z), c = P.px(lat, lng, z), n = Math.pow(2, z);
    var setengah = Math.min(window.innerWidth || 900, 1300) / 2 + 40, ubin = '';
    var lapis = P.LAPIS[mode];
    for (var ty = Math.floor((c.y - H / 2) / 256); ty <= Math.floor((c.y + H / 2) / 256); ty++) {
      if (ty < 0 || ty >= n) continue;
      for (var tx = Math.floor((c.x - setengah) / 256); tx <= Math.floor((c.x + setengah) / 256); tx++) {
        var x = ((tx % n) + n) % n, gaya = 'left:calc(50% + ' + Math.round(tx * 256 - c.x) + 'px);top:calc(50% + ' + Math.round(ty * 256 - c.y) + 'px)';
        lapis.forEach(function (l, k) { ubin += '<img class="peta-u' + (k ? ' lbl' : ' dasar') + '" alt="" draggable="false" decoding="async" src="' + P.ESRI + l + '/MapServer/tile/' + z + '/' + ty + '/' + x + '" style="' + gaya + '">'; });
      }
    }
    var rpx = Math.max(6, rad / mpp), s = '<div class="peta-lok peta-sat ' + mode + '" style="height:' + H + 'px" role="img" aria-label="Peta ' + (mode === 'satelit' ? 'satelit' : 'jalan') + ' posisi terhadap area absen ' + esc(lok.nama || 'sekolah') + '"' +
      ' data-peta="' + esc(JSON.stringify({ l: { nama: lok.nama, lat: lat, lng: lng, radius: rad }, p: pos ? { lat: +pos.lat, lng: +pos.lng, akurasi: pos.akurasi ? +pos.akurasi : 0 } : null, j: j })) + '">' +
      '<div class="peta-ubin" aria-hidden="true">' + ubin + '</div><div class="peta-redup" aria-hidden="true"></div>' +
      '<div class="radius" style="left:50%;top:50%;width:' + Math.round(rpx * 2) + 'px;height:' + Math.round(rpx * 2) + 'px"></div>';
    if (pos) {
      var u = P.px(+pos.lat, +pos.lng, z), dx = Math.round(u.x - c.x), dy = Math.round(u.y - c.y), pj = Math.sqrt(dx * dx + dy * dy), sudut = Math.atan2(dy, dx) * 180 / Math.PI;
      var di = j <= rad, akr = pos.akurasi ? Math.max(10, +pos.akurasi / mpp) : 0;
      if (pj > 14) s += '<div class="peta-garis' + (di ? '' : ' luar') + '" style="left:50%;top:50%;width:' + Math.round(pj) + 'px;transform:rotate(' + sudut.toFixed(1) + 'deg)"></div>';
      if (akr && akr < 400) s += '<div class="peta-akurasi" style="left:calc(50% + ' + dx + 'px);top:calc(50% + ' + dy + 'px);width:' + Math.round(akr * 2) + 'px;height:' + Math.round(akr * 2) + 'px"></div>';
      s += '<span class="peta-saya" style="left:calc(50% + ' + dx + 'px);top:calc(50% + ' + dy + 'px)" title="Posisi Anda"><i></i></span>' +
        '<div class="peta-status ' + (di ? 'ps-di' : 'ps-luar') + '">' + ik(di ? 'checkCircle' : 'alert', 'k') + (di ? ' Di dalam area absen · ' : ' Di luar area · ') + F.angka(Math.round(j)) + ' m</div>';
    }
    s += '<span class="peta-sekolah" style="left:50%;top:50%" title="' + esc(lok.nama || 'Sekolah') + '">' + ik('masjid') + '</span>' +
      '<div class="peta-mode" role="group" aria-label="Jenis peta"><button type="button" data-peta-mode="satelit" aria-pressed="' + (mode === 'satelit') + '"' + (mode === 'satelit' ? ' class="on"' : '') + '>Satelit</button><button type="button" data-peta-mode="peta" aria-pressed="' + (mode === 'peta') + '"' + (mode === 'peta' ? ' class="on"' : '') + '>Peta</button></div>' +
      '<div class="peta-zoom"><button type="button" data-peta-zoom="1" aria-label="Perbesar"' + (z >= 19 ? ' disabled' : '') + '>' + ik('plus') + '</button><button type="button" data-peta-zoom="-1" aria-label="Perkecil"' + (z <= 3 ? ' disabled' : '') + '>' + ik('minus') + '</button>' + (P.dz ? '<button type="button" data-peta-zoom="0" aria-label="Zoom otomatis" title="Zoom otomatis">' + ik('target') + '</button>' : '') + '</div>' +
      '<div class="peta-ket"><b>' + esc(lok.nama || 'Lokasi absen') + '</b><span>Radius ' + F.angka(rad) + ' m · ' + lat.toFixed(5) + ', ' + lng.toFixed(5) + '</span></div>' +
      '<a class="peta-gmaps" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&amp;query=' + lat.toFixed(6) + ',' + lng.toFixed(6) + '">' + ik('link', 'k') + ' Google Maps</a>' +
      '<div class="peta-atrib">' + (mode === 'satelit' ? 'Citra © Esri, Maxar, Earthstar Geographics' : 'Peta © Esri, HERE, Garmin, OSM') + '</div>' +
      '<div class="peta-offline">' + ik('wifiOff', 'k') + ' Citra peta tidak termuat · tampilan skematis</div></div>';
    return s;
  }
};

/* Mesin ubin peta (dipakai Presensi.peta) — tanpa pustaka luar; mode & zoom diingat di perangkat */
var PetaSat = {
  ESRI: 'https://server.arcgisonline.com/ArcGIS/rest/services/',
  LAPIS: { satelit: ['World_Imagery', 'Reference/World_Transportation', 'Reference/World_Boundaries_and_Places'], peta: ['World_Street_Map'] },
  dz: 0,
  mode: function () { try { return localStorage.getItem('simonika_peta') === 'peta' ? 'peta' : 'satelit'; } catch (e) { return 'satelit'; } },
  px: function (lat, lng, z) {
    var n = 256 * Math.pow(2, z), r = Math.max(-85.05, Math.min(85.05, lat)) * Math.PI / 180;
    return { x: (lng + 180) / 360 * n, y: (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n };
  },
  gambarUlang: function (el) {
    var d; try { d = JSON.parse(el.getAttribute('data-peta')); } catch (e) { return; }
    var t = document.createElement('div'); t.innerHTML = Presensi.peta(d.l, d.p, d.j);
    el.parentNode.replaceChild(t.firstChild, el);
  },
  pasang: function () {
    if (PetaSat._pasang) return; PetaSat._pasang = true;
    document.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-peta-mode],[data-peta-zoom]'), el = b && b.closest('.peta-sat'); if (!el) return;
      e.preventDefault();
      if (b.dataset.petaMode) { try { localStorage.setItem('simonika_peta', b.dataset.petaMode); } catch (x) { } }
      else { var v = +b.dataset.petaZoom; PetaSat.dz = v ? Math.max(-8, Math.min(6, PetaSat.dz + v)) : 0; }
      [].slice.call(document.querySelectorAll('.peta-sat')).forEach(PetaSat.gambarUlang);   // semua peta di layar ikut berganti
    });
    document.addEventListener('error', function (e) {                                       // ubin gagal (offline/diblokir) → latar skematis
      var t = e.target; if (!t || !t.classList || !t.classList.contains('peta-u')) return;
      t.classList.add('gagal'); var el = t.closest('.peta-sat');
      if (el && !el.querySelector('.peta-u.dasar:not(.gagal)')) el.classList.add('ubin-gagal');
    }, true);
  }
};
PetaSat.pasang();

/* ---------- ABSEN & SETTING LOKASI — 6 submenu (gambar 1, v1.3) ---------- */
var ABSEN_TAB = [
  ['saya', 'Rekam Kehadiran Mandiri', 'finger', ''],
  ['izin', 'Izin / Sakit / Dinas Luar & Tugas Kelas', 'file', ''],
  ['monitor', 'Monitoring Harian', 'monitor', 'SA KS WK KY PP TU'],
  ['rekap', 'Rekap % Kehadiran (Gaji)', 'chart', 'SA KS WK KY PP TU'],
  ['libur', 'Hari Libur & Tanggal Merah', 'calendar', 'SA'],
  ['lokasi', 'Lokasi & Jam Kerja', 'map', 'SA'],   /* v1.6: pengaturan absensi hanya Admin Utama (Super Admin) */
  ['gps', 'Deteksi Fake GPS', 'shield', 'SA']      /* v1.7: deteksi & proteksi lokasi palsu */
];
/* tab dijaga per peran: URL dari sesi lain tidak memicu FORBIDDEN */
function tabAbsen(q) { var t = q.tab || 'saya', d = ABSEN_TAB.filter(function (x) { return x[0] === t; })[0]; return d && (!d[3] || Sesi.punya(d[3])) ? t : 'saya'; }
Router.daftar('absen', {
  judul: 'Absen & Setting Lokasi', kerangka: 'dashboard',
  sub: function () { return 'Presensi GPS · izin & tugas kelas · monitoring keterlambatan · rekap kehadiran untuk gaji'; },
  muat: function (q) {
    var t = tabAbsen(q);
    if (t === 'rekap') return [['absen.rekapPersen', Absen.periode(q)]];
    if (t === 'monitor') return [['absen.monitor', q.tgl ? { tanggal: q.tgl } : {}]];
    if (t === 'libur') return [['libur.data', q.bln ? { bulan: q.bln } : {}]];
    if (t === 'lokasi') return [['res.list', { r: 'lokasi' }], ['lokasi.qr', {}], ['absen.status', {}]];
    if (t === 'gps') return [['gps.list', { hari: +q.hari || 90 }]];
    return [['absen.status', {}]];
  },
  render: function (ctx) {
    var t = tabAbsen(ctx.q), daftar = ABSEN_TAB.filter(function (x) { return !x[3] || Sesi.punya(x[3]); });
    var nGps = (Sesi.boot && Sesi.boot.badge && Sesi.boot.badge.gps) || 0;
    var tab = '<div class="ab-tab">' + UI.tab(daftar.map(function (x) { return [x[0], x[1] + (x[0] === 'gps' && nGps ? ' (' + nGps + ')' : ''), x[2]]; }), t) + '</div>';
    ctx.aksi('tab', function (d) { Router.ke('absen', { tab: d.v === 'saya' ? '' : d.v }); });
    return muatData(ctx).then(function (h) {
      if (ctx.basi()) return;
      if (t === 'rekap') return Absen.rekap(ctx, tab, h[0]);
      if (t === 'monitor') return Absen.monitor(ctx, tab, h[0]);
      if (t === 'libur') return Absen.libur(ctx, tab, h[0]);
      if (t === 'lokasi') return Absen.lokasi(ctx, tab, h[0], h[1], h[2]);
      if (t === 'gps') return Absen.gps(ctx, tab, h[0]);
      if (t === 'izin') return Absen.izin(ctx, tab, h[0]);
      Absen.saya(ctx, tab, h[0]);
    });
  }
});
var Absen = {
  periode: function (q) { return q.dari ? { dari: q.dari, sampai: q.sampai || q.dari } : { bulan: q.bln || F.hariIni().slice(0, 7) }; },
  kepala: function (eyebrow, judul, kanan, sub) {
    return '<div class="ab-kepala"><div><div class="ab-eyebrow">' + esc(eyebrow) + '</div><h3>' + esc(judul) + '</h3>' + (sub ? '<p>' + sub + '</p>' : '') + '</div>' + (kanan ? '<div class="ab-kanan">' + kanan + '</div>' : '') + '</div>';
  },
  jamLive: function (ctx, sel) {
    var tik = function () {
      var e = $(sel, ctx.el); if (!e || ctx.basi()) return false;
      var d = new Date(Date.now() + API.selisih + 7 * 3600e3); e.textContent = d.toISOString().slice(11, 19) + ' WIB'; return true;
    };
    tik(); var t = setInterval(function () { if (!tik()) clearInterval(t); }, 1000);
  },
  orang: function (nama, foto, sub) { return '<div class="sel-orang">' + avatar(nama, foto) + '<div><b>' + esc(nama) + '</b><small>' + esc(sub || '') + '</small></div></div>'; },
  lencanaStatus: function (s, telat) {
    if (s === 'Tepat') return '<span class="ab-st hijau">' + ik('checkCircle', 'k') + ' Tepat Waktu</span>';
    if (s === 'Terlambat') return '<span class="ab-st merah">' + ik('clock', 'k') + ' Terlambat ' + (telat ? telat + ' mnt' : '') + '</span>';
    if (/izin|sakit/i.test(s)) return '<span class="ab-st emas">' + ik('file', 'k') + ' ' + esc(s) + '</span>';
    if (/dinas/i.test(s)) return '<span class="ab-st biru">' + ik('send', 'k') + ' Dinas Luar</span>';
    if (s === 'Alpa') return '<span class="ab-st merah">' + ik('xCircle', 'k') + ' Alpa</span>';
    if (s === 'Libur') return '<span class="ab-st abu">' + ik('calendar', 'k') + ' Libur</span>';
    return '<span class="ab-st ungu">' + ik('alert', 'k') + ' ' + esc(s || 'Belum Absen') + '</span>';
  },

  /* jam WIB sekarang (HH:MM) memakai selisih jam server */
  jamKini: function () { return new Date(Date.now() + (API.selisih || 0) + 7 * 3600e3).toISOString().slice(11, 16); },
  /* rekam absen masuk/pulang — dipakai halaman Absen & beranda HP. o: { saatPosisi(pos), saatGagal(er), saatSukses(res) } */
  rekam: function (ctx, st, aksi, btn, o) {
    o = o || {}; Suara.buka();
    var jalan = function (qr) {
      return UI.sibuk(btn, Presensi.posisi().then(function (pos) {
        if (o.saatPosisi) o.saatPosisi(pos);
        if (pos.akurasi > st.toleransi * 3) throw new ApiError('LOKASI', 'Akurasi GPS terlalu rendah (' + pos.akurasi + ' m). Pindah ke area terbuka lalu coba lagi.');
        return TS(aksi, { lat: pos.lat, lng: pos.lng, akurasi: pos.akurasi, qr: qr || '', sampel: pos.sampel || [], perangkat: pos.perangkat || null }, ctx);
      })).then(function (res) {
        if (res && res.ditolak) { Absen.ditolak(res); if (o.saatGagal) o.saatGagal({ message: res.pesan }); Router.muatUlang(); return res; }
        Suara.absen(aksi, res); UI.toast(res.pesan, 'sukses'); if (o.saatSukses) o.saatSukses(res); Router.muatUlang(); return res;
      },
        function (er) { Suara.absenGagal(er.message); if (o.saatGagal) o.saatGagal(er); UI.galat(er); });
    };
    if (st.wajibQr && aksi === 'absen.masuk') {
      Pemindai.buka({ judul: 'Pindai QR Lokasi', petunjuk: 'Pindai QR Lokasi yang terpasang di sekolah.', contoh: 'SMNL.…', saatKode: function (kode) { if (!/^SMNL\./.test(kode)) { Suara.gagal(); return { ok: false, pesan: 'Bukan QR Lokasi SIMONIKA.' }; } setTimeout(function () { jalan(kode); }, 50); return { ok: true, pesan: 'QR Lokasi terbaca. Memeriksa GPS…', tutup: true }; } });
    } else jalan('');
  },
  /* v1.7: absen ditolak karena indikasi fake GPS */
  ditolak: function (res) {
    Suara.absenGagal(res.pesan);
    UI.modal({ judul: 'Absen Ditolak: Indikasi Lokasi Palsu', lebar: 'sempit',
      isi: '<div class="gps-tolak">' + ik('shield') + '<div><b>Sistem mendeteksi lokasi palsu (fake GPS / mock location).</b><p>' + esc(res.pesan) + '</p></div></div>' +
        '<ol class="mini" style="margin:10px 0 0;padding-left:18px;display:grid;gap:4px"><li>Tutup / hapus aplikasi lokasi palsu (Fake GPS, GPS Joystick, dsb.).</li><li>Buka <b>Setelan › Opsi pengembang</b> lalu set <b>Pilih aplikasi lokasi tiruan</b> ke <i>Tidak ada</i>.</li><li>Aktifkan GPS (mode akurasi tinggi), keluar ke area terbuka di sekolah, lalu coba lagi.</li></ol>',
      kaki: '<button class="btn hijau" data-tutup>Mengerti</button>' });
  },
  /* absen pulang: konfirmasi bila belum jam pulang minimal */
  pulang: function (ctx, st, btn, o) {
    var j = Absen.jamKini();
    if (j < st.jamPulangMin) UI.konfirmasi('Sekarang ' + j + ', sebelum jam pulang minimal (' + st.jamPulangMin + '). Absen pulang baru terbuka mulai ' + st.jamPulangMin + ' WIB. Tetap coba?', { ok: 'Coba' }).then(function (y) { if (y) Absen.rekam(ctx, st, 'absen.pulang', btn, o); });
    else Absen.rekam(ctx, st, 'absen.pulang', btn, o);
  },

  /* ===== 1. Rekam Kehadiran Mandiri ===== */
  saya: function (ctx, tab, st) {
    var r = st.rekaman, lok = st.lokasi[0], masuk = r && r.jam_masuk, pulang = r && r.jam_pulang, izin = r && /izin|sakit|dinas/i.test(r.status);
    var tahap = izin ? 'izin' : !masuk ? 'masuk' : !pulang ? 'pulang' : 'selesai', admin = Sesi.punya('SA'), b = st.bulanIni;
    var statusTeks = izin ? Absen.lencanaStatus(r.status) : masuk ? Absen.lencanaStatus(r.status, r.status === 'Terlambat' ? Math.max(0, (F.menit(r.jam_masuk) || 0) - (F.menit(st.jamMasuk) || 0)) : 0) : '<span class="ab-st ungu">' + ik('alert', 'k') + ' Belum Absen</span>';
    ctx.el.innerHTML = tab + (st.punyaNIP ? '' : '<div class="info merah" style="margin-bottom:14px">' + ik('alert') + '<span>Akun Anda belum terhubung ke data pegawai (NIP). Hubungi TU / Super Admin.</span></div>') +
      '<div class="ab-grid">' +
      '<section class="kartu ab-kartu">' + Absen.kepala('Presensi Biometrik & GPS', 'Rekam Kehadiran Mandiri', '<span class="ab-jam">' + ik('clock', 'k') + ' <b id="ab-jam">' + esc(String(st.jam).slice(0, 5)) + '</b></span>') +
      (st.libur && !st.libur.kerja ? '<div class="info emas" style="margin-bottom:12px">' + ik('calendar') + '<span>Hari ini <b>' + esc(st.libur.nama) + '</b>. Presensi tetap bisa direkam bila Anda bertugas.</span></div>' : '') +
      '<div class="ab-lok"><div class="ab-lok-judul">' + ik('pin', 'k') + ' Titik Lokasi & Jam Kerja Sekolah Aktif</div>' +
      (lok ? '<div class="ab-lok-nama">' + esc(lok.nama) + '</div><div class="mini redup mono">' + Number(lok.lat).toFixed(5) + ', ' + Number(lok.lng).toFixed(5) + ' · Radius ' + esc(lok.radius) + ' m</div>' : '<div class="mini redup">Lokasi sekolah belum diatur admin.</div>') +
      '<div class="baris" style="margin-top:10px;gap:8px"><button class="btn kecil" data-aksi="uji-gps">' + ik('target', 'k') + ' Uji Ukur Jarak GPS Saya</button><span class="ab-chip hijau">' + ik('clock', 'k') + ' Batas Jam Masuk: ' + esc(st.jamMasuk) + ' WIB</span><span class="ab-chip emas">' + ik('logout', 'k') + ' Minimal Absen Pulang: ' + esc(st.jamPulangMin) + ' WIB</span></div><div id="ab-uji" style="margin-top:8px"></div></div>' +
      (admin ? '<div class="ab-simulasi"><div class="ab-lok-judul">' + ik('timer', 'k') + ' Simulasi Jam Presensi (Khusus Admin)</div><div class="baris" style="gap:10px;flex-wrap:wrap"><label class="mini">Jam Masuk <input type="time" class="masukan" id="sim-masuk" value="07:10"></label><label class="mini">Jam Pulang <input type="time" class="masukan" id="sim-pulang" value="15:05"></label></div><div id="sim-hasil" class="mini" style="margin-top:8px"></div><div class="mini redup">Hanya menghitung status — tidak menulis data presensi.</div></div>' : '') +
      '<div class="ab-tombol"><button class="ab-btn ab-masuk" data-aksi="masuk"' + (tahap === 'masuk' ? '' : ' disabled') + '>' + ik('finger') + '<span>Absen Masuk</span></button><button class="ab-btn ab-pulang" data-aksi="pulang"' + (tahap === 'pulang' ? '' : ' disabled') + '>' + ik('logout') + '<span>Absen Pulang</span></button></div>' +
      '<div class="ab-status"><div class="ab-status-kepala"><span>Status Presensi Saya (' + F.tgl(st.tgl) + ')</span>' + statusTeks + '</div>' +
      '<div class="ab-status-isi"><div><small>Masuk</small><b>' + (masuk ? F.jam(r.jam_masuk) : '–') + '</b></div><div><small>Pulang</small><b>' + (pulang ? F.jam(r.jam_pulang) : '–') + '</b></div><div><small>Jarak</small><b>' + (r && r.jarak_m !== '' && r.jarak_m != null ? esc(r.jarak_m) + ' m' : '–') + '</b></div><div><small>Metode</small><b>' + esc((r && r.metode) || '–') + '</b></div></div>' +
      (izin ? '<div class="mini redup" style="margin-top:6px">' + esc(r.jenis_izin || r.status) + ' · ' + esc(r.keterangan || '') + '</div>' : '') + '</div>' +
      '<div id="hasil-absen" style="margin-top:12px"></div>' +
      '<div class="mini redup" style="margin-top:10px">' + (st.wajibQr ? ik('qr', 'k') + ' Wajib memindai <b>QR Lokasi</b> + GPS. ' : ik('pin', 'k') + ' Validasi GPS radius sekolah. ') + 'Akurasi GPS maks. ' + st.toleransi + ' m.</div>' +
      (tahap === 'masuk' ? '<a class="btn hantu kecil" style="margin-top:10px" href="#/absen?tab=izin">' + ik('file', 'k') + ' Tidak hadir? Ajukan izin / sakit / dinas luar</a>' : '') + '</section>' +
      '<div class="kolom" style="gap:18px">' +
      (b ? kartu('Kehadiran Saya Bulan Ini', '<div class="baris" style="gap:18px;flex-wrap:nowrap">' + Grafik.cincin(b.persen, { ukuran: 108, warna: b.persen < b.standar ? '#C5221F' : '#1B5E3F' }) +
        '<div class="ab-ringkas"><div><small>Hari efektif</small><b>' + b.efektif + '</b></div><div><small>Hadir</small><b>' + b.hadir + '</b></div><div><small>Terlambat</small><b class="' + (b.telat ? 'teks-merah' : '') + '">' + b.telat + '</b></div><div><small>Izin/Sakit</small><b>' + (b.izin + b.sakit) + '</b></div><div><small>Alpa</small><b class="' + (b.alpa ? 'teks-merah' : '') + '">' + b.alpa + '</b></div></div></div>' +
        '<div class="mini redup" style="margin-top:8px">Standar minimal ' + b.standar + '% · ' + (b.persen < b.standar ? '<b class="teks-merah">di bawah standar</b>' : '<b style="color:var(--hijau-teks)">memenuhi standar</b>') + '</div>', { ikon: 'chart' }) : '') +
      kartu('Peta Posisi', '<div id="peta">' + Presensi.peta(lok, r && r.lat_masuk ? { lat: r.lat_masuk, lng: r.lng_masuk } : null, r && r.jarak_m) + '</div>', { ikon: 'map' }) +
      Hikmah.html(Sesi.boot.hikmah, Sesi.me.nama) + '</div></div>' +
      '<div class="kartu" style="margin-top:18px"><div class="kartu-kepala"><h3>' + ik('calendar') + 'Riwayat 10 Hari Terakhir</h3>' + (Sesi.punya('SA KS WK KY PP TU') ? '<a class="kecil" href="#/absen?tab=rekap">Rekap semua pegawai</a>' : '') + '</div>' + Dasbor.riwayat(st.riwayat || []) + '</div>';
    ctx.nanti(function () { Hikmah.pasang(ctx.el, Sesi.boot.hikmah, ctx); });
    Absen.jamLive(ctx, '#ab-jam');
    if (tahap === 'masuk' || tahap === 'pulang') Presensi.siapkan();   /* v1.7: GPS mulai diukur di latar → tombol absen tanpa menunggu */
    var hasil = function (ok, pesan) { var e = $('#hasil-absen', ctx.el); if (e) e.innerHTML = '<div class="info ' + (ok ? 'hijau' : 'merah') + '">' + ik(ok ? 'checkCircle' : 'alert') + '<span>' + esc(pesan) + '</span></div>'; };
    var opsi = { saatPosisi: function (pos) { var e = $('#peta', ctx.el); if (e) e.innerHTML = Presensi.peta(lok, pos, lok ? GPS.jarak(pos.lat, pos.lng, lok.lat, lok.lng) : 0); }, saatGagal: function (er) { hasil(false, er.message); } };
    ctx.aksi('masuk', function (d, b) { Absen.rekam(ctx, st, 'absen.masuk', b, opsi); });
    ctx.aksi('pulang', function (d, b) { Absen.pulang(ctx, st, b, opsi); });
    ctx.aksi('uji-gps', function (d, b) {
      UI.sibuk(b, Presensi.posisi()).then(function (pos) {
        var e = $('#ab-uji', ctx.el); if (!e) return;
        if (!lok) { e.innerHTML = '<div class="info merah">' + ik('alert') + '<span>Lokasi sekolah belum diatur.</span></div>'; return; }
        var j = GPS.jarak(pos.lat, pos.lng, lok.lat, lok.lng), dalam = j <= lok.radius;
        e.innerHTML = '<div class="info ' + (dalam ? 'hijau' : 'merah') + '">' + ik(dalam ? 'checkCircle' : 'alert') + '<span>Jarak Anda <b>' + j + ' m</b> dari ' + esc(lok.nama) + ' (radius ' + lok.radius + ' m) · akurasi ±' + pos.akurasi + ' m → ' + (dalam ? '<b>di dalam area, boleh absen</b>' : '<b>di luar area</b>') + '</span></div>';
        var p = $('#peta', ctx.el); if (p) p.innerHTML = Presensi.peta(lok, pos, j);
      }, UI.galat);
    });
    var sim = function () {
      var e = $('#sim-hasil', ctx.el); if (!e) return;
      var m = F.menit($('#sim-masuk', ctx.el).value), p = F.menit($('#sim-pulang', ctx.el).value), bm = F.menit(st.jamMasuk), bp = F.menit(st.jamPulangMin), out = [];
      if (m != null) out.push('Masuk <b>' + $('#sim-masuk', ctx.el).value + '</b> → ' + (m > bm ? '<b class="teks-merah">Terlambat ' + (m - bm) + ' menit</b>' : '<b style="color:var(--hijau-teks)">Tepat Waktu</b>'));
      if (p != null) out.push('Pulang <b>' + $('#sim-pulang', ctx.el).value + '</b> → ' + (p < bp ? '<b class="teks-merah">Ditolak (sebelum ' + st.jamPulangMin + ')</b>' : '<b style="color:var(--hijau-teks)">Diterima</b>'));
      e.innerHTML = out.join(' · ');
    };
    ctx.on('input', '#sim-masuk, #sim-pulang', sim); sim();
  },

  /* pilihan kelas yang dititipi tugas: tugas otomatis tampil di Kelas Belajar siswa & bisa dinilai */
  titipKB: function (ajar) {
    return '<div class="titip-kb"><div class="baris" style="gap:8px;align-items:flex-start"><span class="ik-kotak emas">' + ik('clipboard') + '</span><div class="isi-lebar"><b>Titip tugas ke Kelas Belajar</b><div class="mini redup">Centang kelas yang ditinggalkan. Siswa langsung melihat tugasnya di menu Kelas Belajar, mengumpulkan sebelum batas waktu, lalu Anda menilai. Nilainya masuk ke Asesmen, sub menu Penilaian.</div></div></div>' +
      '<div class="baris" style="gap:6px;margin-top:10px">' + ajar.map(function (a) { return '<label class="chip-cek"><input type="checkbox" data-tkb value="' + esc(a.id_kelas + '|' + a.id_mapel) + '"><span>' + esc(a.kelas + ' · ' + a.mapel) + '</span></label>'; }).join('') + '</div></div>';
  },
  /* ===== 2. Form Izin / Sakit / Dinas Luar & Tugas Kelas ===== */
  izin: function (ctx, tab, st) {
    var riw = (st.riwayat || []).filter(function (r) { return /izin|sakit|dinas/i.test(r.status); });
    var bidang = [
      { k: 'jenis_izin', label: 'Status ketidakhadiran', tipe: 'pilih', kosong: false, opsi: st.jenisIzin || ['Izin', 'Sakit', 'Dinas Luar'], wajib: true, penuh: true },
      { k: 'mulai', label: 'Mulai tanggal', tipe: 'tanggal', wajib: true }, { k: 'selesai', label: 'Sampai tanggal', tipe: 'tanggal', bantu: 'Kosongkan bila hanya 1 hari. Hari libur dilewati otomatis.' },
      { k: 'kelas_ditinggal', label: 'Kelas & jam yang ditinggalkan', ph: 'mis. X-1 & XI-2 (Jam 1-4)', daftar: st.kelasSaya || [], penuh: true },
      { k: 'keterangan', label: 'Keterangan', tipe: 'area', baris: 3, wajib: true, ph: 'Alasan ketidakhadiran / tujuan dinas' },
      (st.ajar || []).length ? { tipe: 'html', html: Absen.titipKB(st.ajar) } : null,
      (st.ajar || []).length ? { k: 'tugas_judul', label: 'Judul tugas di Kelas Belajar', ph: 'mis. Latihan soal Bab 3 halaman 45', penuh: true } : null,
      (st.ajar || []).length ? { k: 'tugas_instruksi', label: 'Perintah / instruksi untuk siswa', tipe: 'area', baris: 3, ph: 'Tulis langkah pengerjaan, cara mengumpulkan, dan kriteria penilaian.' } : null,
      (st.ajar || []).length ? { k: 'tugas_tenggat', label: 'Batas waktu pengumpulan', tipe: 'waktu', bantu: 'Kosongkan = akhir hari terakhir izin, pukul 23:59 WIB.' } : null,
      { k: 'tugas_link', label: 'Link tugas kelas yang ditinggalkan', tipe: 'url', ph: 'https://drive.google.com/…', penuh: true, bantu: 'Google Drive / Classroom / Kelas Belajar — agar guru piket dapat membagikan ke siswa.' },
      { k: 'tugas_pdf', label: 'Unggah PDF tugas / LKPD kelas', tipe: 'berkas', terima: 'application/pdf', ph: 'Klik atau seret PDF tugas (maks. 8 MB)' },
      { k: 'lampiran', label: 'Surat dokter / surat tugas (opsional)', tipe: 'berkas', terima: 'image/*,application/pdf' }
    ].filter(Boolean);
    ctx.el.innerHTML = tab + '<div class="ab-grid">' +
      '<section class="kartu ab-kartu">' + Absen.kepala('Form Izin / Sakit / Dinas Luar & Tugas Kelas', 'Ajukan Ketidakhadiran & Titip Tugas Kelas', '', 'Pengajuan tercatat di presensi hari tersebut (tidak dihitung alpa). Tugas kelas tampil di <b>Monitoring Harian</b> untuk guru piket.') +
      '<form id="f-izin" novalidate>' + UI.form(bidang, { jenis_izin: (st.jenisIzin || [])[0], mulai: st.tgl }) +
      '<button class="btn emas blok" style="min-height:48px;margin-top:6px">' + ik('send') + ' Kirim Pengajuan Izin & Tugas Kelas</button></form></section>' +
      '<div class="kolom" style="gap:18px">' + kartu('Alur Pengajuan', '<ol class="ab-alur"><li><b>Isi status & tanggal.</b> Hari Minggu/tanggal merah dilewati otomatis.</li><li><b>Titipkan tugas kelas</b> lewat tautan atau PDF agar siswa tetap belajar.</li><li><b>TU & Kepala Sekolah</b> melihat pengajuan di Monitoring Harian, beserta bukti tugas.</li><li>Rekap gaji menghitung Izin/Sakit terpisah dari Alpa; <b>Dinas Luar dihitung hadir</b>.</li></ol>', { ikon: 'info' }) +
      kartu('Riwayat Pengajuan Saya', riw.length ? riw.map(function (x) { return '<div class="item-daftar"><span class="ik-kotak emas">' + ik('file') + '</span><div class="isi-lebar"><b>' + F.hari(x.tanggal) + ', ' + F.tgl(x.tanggal) + '</b><div class="mini redup">' + esc(x.jenis_izin || x.status) + (x.kelas_ditinggal ? ' · ' + esc(x.kelas_ditinggal) : '') + '</div></div>' + Absen.lencanaStatus(x.status) + '</div>'; }).join('') : kosong('Belum ada pengajuan.', 'file'), { ikon: 'clock' }) + '</div></div>';
    var f = $('#f-izin', ctx.el); UI.pasangBerkas(f);
    var aturTitip = function () { var ada = $$('[data-tkb]:checked', f).length; ['tugas_judul', 'tugas_instruksi', 'tugas_tenggat'].forEach(function (k) { var b = $('.bidang[data-k=' + k + ']', f); if (b) b.hidden = !ada; }); };
    f.addEventListener('change', function (e) { if (e.target.matches('[data-tkb]')) aturTitip(); }); aturTitip();
    f.onsubmit = function (e) {
      e.preventDefault(); if (!UI.cekWajib(f)) return;
      var d = UI.bacaForm(f); d.tugas_kb = $$('[data-tkb]:checked', f).map(function (c) { return c.value; });
      if (d.tugas_kb.length && !d.tugas_judul) return UI.tampilGalat(f, { message: 'Isi judul tugas untuk Kelas Belajar.', fields: { tugas_judul: 'Wajib bila memilih kelas' } });
      UI.sibuk($('button.emas', f), TS('absen.izin', d, ctx)).then(function (r) { UI.toast(r.pesan, 'sukses'); Router.ke('absen', {}); }, function (er) { UI.tampilGalat(f, er); });
    };
  },

  /* ===== 3. Monitoring jam masuk/pulang harian ===== */
  monitor: function (ctx, tab, d) {
    var s = d.stat, koreksi = Sesi.punya('SA'), sekolah = Sesi.setting('NAMA_SEKOLAH', '');
    ctx.el.innerHTML = tab + '<section class="kartu ab-kartu">' + Absen.kepala('Baris 1 • Presensi Real-Time ' + (d.tanggal === F.hariIni() ? 'Hari Ini' : F.tgl(d.tanggal)), 'Monitoring Jam Masuk, Jam Pulang & Deteksi Keterlambatan Harian',
      '<form class="baris" id="f-mon" style="gap:6px"><input type="date" class="masukan" name="tgl" value="' + esc(d.tanggal) + '" style="width:auto"><button class="btn kecil">' + ik('filter', 'k') + ' Tampilkan</button><button type="button" class="btn kecil hantu" data-aksi="hari-ini">Hari ini</button></form>',
      'Pegawai yang hadir melewati <b>' + esc(d.jamMasuk) + ' WIB</b> otomatis ditandai <b class="teks-merah">Terlambat (merah)</b>. ' + esc(d.hari) + ', ' + F.tgl(d.tanggal, true) + '.') +
      (d.info && !d.info.kerja ? '<div class="info emas" style="margin-bottom:12px">' + ik('calendar') + '<span><b>' + esc(d.info.nama) + '</b> — bukan hari kerja efektif, tidak dihitung alpa.</span></div>' : '') +
      '<div class="ab-tile4"><div class="ab-tile hijau"><small>Total Hadir</small><b>' + s.hadir + '<i>/' + s.total + '</i></b></div><div class="ab-tile"><small>Tepat Waktu</small><b>' + s.tepat + '</b></div><div class="ab-tile merah"><small>Terlambat</small><b>' + s.terlambat + '</b></div><div class="ab-tile emas"><small>Izin / Sakit / Dinas</small><b>' + s.izin + '</b></div></div>' +
      '<div class="mini redup" style="margin:8px 0 2px">' + (s.belum ? '<b>' + s.belum + '</b> pegawai belum absen / alpa' : 'Semua pegawai sudah terkonfirmasi') + (s.tanpaPulang ? ' · <b>' + s.tanpaPulang + '</b> belum absen pulang' : '') + '</div><div id="t-mon"></div></section>';
    $('#f-mon', ctx.el).onsubmit = function (e) { e.preventDefault(); Router.ke('absen', { tab: 'monitor', tgl: UI.bacaForm(this).tgl }); };
    ctx.aksi('hari-ini', function () { Router.ke('absen', { tab: 'monitor' }); });
    Tabel.buat($('#t-mon', ctx.el), {
      data: d.rows, st: ctx.st.mon = ctx.st.mon || {}, kunci: 'NIP', cari: 'Cari nama / NIP…', cariJuga: ['NIP', 'jabatan'], perHalaman: 25,
      ekspor: { nama: 'Monitoring Presensi ' + d.tanggal, sub: d.hari + ', ' + F.tgl(d.tanggal, true) },
      kolom: [{ k: 'nama', label: 'Foto & Nama Pegawai', fmt: function (v, r) { return Absen.orang(v, r.foto_id, r.NIP); }, ekspor: function (r) { return r.nama + ' (' + r.NIP + ')'; } },
        { k: 'peran', label: 'Peran', fmt: function (v, r) { return '<span class="lencana ' + (v === 'Admin Utama' ? 'ungu' : 'biru') + '">' + esc(v) + '</span><div class="mini redup">' + esc(r.jabatan || r.kategori || '') + '</div>'; } },
        { k: 'jam_masuk', label: 'Jam Masuk', fmt: function (v, r) { return v ? '<b class="' + (r.telat ? 'teks-merah' : '') + '">' + F.jam(v) + '</b>' + (r.telat ? '<div class="mini teks-merah">+' + r.telat + ' menit</div>' : '') : '–'; } },
        { k: 'jam_pulang', label: 'Jam Pulang', fmt: function (v, r) { return v ? '<b>' + F.jam(v) + '</b>' : r.jam_masuk ? '<span class="mini redup">belum</span>' : '–'; } },
        { k: 'status', label: 'Status & Ketepatan Waktu', fmt: function (v, r) { return Absen.lencanaStatus(v, r.telat) + (r.anomali ? ' <span title="' + esc(r.anomali) + '" class="teks-merah">' + ik('alert', 'k') + '</span>' : ''); }, ekspor: function (r) { return r.status + (r.telat ? ' ' + r.telat + ' mnt' : ''); } },
        { k: 'keterangan', label: 'Keterangan & Bukti Tugas (Link/PDF)', fmt: function (v, r) {
          var a = [];
          if (r.jenis_izin) a.push('<b>' + esc(r.jenis_izin) + '</b>');
          if (v) a.push(esc(v)); if (r.kelas_ditinggal) a.push(ik('users', 'k') + ' ' + esc(r.kelas_ditinggal));
          var bt = (r.tugas_link ? '<a class="btn kecil" target="_blank" rel="noopener" href="' + esc(r.tugas_link) + '">' + ik('link', 'k') + ' Link tugas</a>' : '') + (r.tugas_file_id ? '<button class="btn kecil" data-berkas-id="' + esc(r.tugas_file_id) + '" data-judul="Tugas kelas ' + esc(r.nama) + '">' + ik('pdf', 'k') + ' PDF tugas</button>' : '') + (r.lampiran_id ? '<button class="btn kecil hantu" data-berkas-id="' + esc(r.lampiran_id) + '" data-judul="Lampiran ' + esc(r.nama) + '">' + ik('file', 'k') + ' Surat</button>' : '') + (r.tugas_kb || []).map(function (t) { return '<a class="btn kecil emas" href="#/kelas-belajar?tab=tugas&t=' + encodeURIComponent(t.id) + '" title="' + esc(t.judul) + '">' + ik('clipboard', 'k') + ' Tugas ' + esc(t.kelas) + '</a>'; }).join('');
          return (a.length ? '<div class="mini">' + a.join('<br>') + '</div>' : '<span class="mini redup">–</span>') + (bt ? '<div class="baris" style="gap:4px;margin-top:4px">' + bt + '</div>' : '');
        }, ekspor: function (r) { return [r.jenis_izin, r.keterangan, r.kelas_ditinggal, r.tugas_link].filter(Boolean).join(' · '); } }],
      filter: [{ k: 'status', label: 'Status' }, { k: 'peran', label: 'Peran' }],
      aksi: function (r) {
        var b = '';
        if (r.no_wa && r.jam_masuk && !r.jam_pulang) b += '<a class="btn kecil" target="_blank" rel="noopener" title="Ingatkan absen pulang" href="' + esc(waLink(r.no_wa, Absen.pesanWA('pulang', { nama: r.nama, n: 1, periode: F.tgl(d.tanggal), jam: d.jamPulangMin, sekolah: sekolah }))) + '">' + ik('whatsapp', 'k') + '</a>';
        if (koreksi) b += '<button class="btn kecil" data-koreksi="' + esc(r.NIP) + '">' + ik('edit', 'k') + ' Koreksi</button>';
        return b;
      }
    });
    ctx.on('click', '[data-berkas-id]', function (e, b) { Berkas.lihat(b.dataset.berkasId, b.dataset.judul); });
    ctx.on('click', '[data-koreksi]', function (e, b) {
      var r = d.rows.find(function (x) { return x.NIP === b.dataset.koreksi; }) || {};
      UI.formModal({ judul: 'Koreksi Presensi · ' + (r.nama || ''), sukses: 'Koreksi tersimpan & tercatat di audit.', nilai: { status: /Belum|Libur/.test(r.status) ? 'Tepat' : r.status === 'Dinas Luar' ? 'Dinas' : r.status, jam_masuk: r.jam_masuk, jam_pulang: r.jam_pulang },
        atas: '<div class="info" style="margin-bottom:12px">' + ik('info') + '<span>' + esc(d.hari) + ', ' + F.tgl(d.tanggal, true) + '</span></div>',
        bidang: [{ k: 'status', label: 'Status', tipe: 'pilih', kosong: false, opsi: ['Tepat', 'Terlambat', 'Izin', 'Sakit', 'Dinas', 'Alpa'] }, { k: 'jam_masuk', label: 'Jam masuk', tipe: 'jam' }, { k: 'jam_pulang', label: 'Jam pulang', tipe: 'jam' }, { k: 'alasan', label: 'Alasan koreksi', tipe: 'area', baris: 2, wajib: true }],
        simpan: function (x) { return TS('absen.koreksi', Object.assign({ NIP: r.NIP, tanggal: d.tanggal }, x), ctx); } });
    });
  },

  /* ===== 4. Rekap persentase kehadiran (gaji) ===== */
  pesanWA: function (jenis, v) {
    var salam = "Assalamu'alaikum warahmatullahi wabarakatuh.\nYth. Bapak/Ibu " + v.nama + ',\n\n', tutup = '\n\nJazakumullah khairan katsiran.\n— ' + (v.sekolah || 'Kepala Sekolah');
    if (jenis === 'pembinaan') return salam + 'Berdasarkan rekap presensi periode ' + v.periode + ', persentase kehadiran Bapak/Ibu tercatat *' + v.persen + '%* (hadir ' + v.hadir + ' dari ' + v.efektif + ' hari kerja efektif, terlambat ' + v.telat + ' kali, alpa ' + v.alpa + ' hari), di bawah standar minimal ' + v.standar + '%.\n\nMohon berkenan hadir untuk *pembinaan kedisiplinan* bersama Kepala Sekolah. Semoga Allah memudahkan setiap urusan Bapak/Ibu.' + tutup;
    if (jenis === 'apresiasi') return salam + 'Alhamdulillah, rekap presensi periode ' + v.periode + ' menunjukkan kehadiran Bapak/Ibu *' + v.persen + '%* (hadir ' + v.hadir + ' dari ' + v.efektif + ' hari kerja efektif). Terima kasih atas kedisiplinan dan keteladanan yang luar biasa. Semoga menjadi amal jariyah dan Allah membalas dengan keberkahan.' + tutup;
    return salam + 'Kami ingatkan bahwa pada ' + v.periode + ' tercatat *' + v.n + ' hari* Bapak/Ibu belum melakukan *absen pulang*. Mohon lengkapi presensi pulang melalui SIMONIKA (mulai pukul ' + v.jam + ' WIB) agar rekap kehadiran dan perhitungan gaji akurat.' + tutup;
  },
  labelPeriode: function (d) { return d.dari.slice(0, 7) === d.sampai.slice(0, 7) && d.dari.slice(8) === '01' && d.sampai === Absen.akhirBulan(d.dari.slice(0, 7)) ? F.bulan(d.dari) : F.tgl(d.dari) + ' s.d. ' + F.tgl(d.sampai); },
  akhirBulan: function (b) { var y = +b.slice(0, 4), m = +b.slice(5, 7); return b + '-' + ('0' + new Date(Date.UTC(y, m, 0)).getUTCDate()).slice(-2); },
  rekap: function (ctx, tab, d) {
    var q = ctx.q, mode = q.dari ? 'rentang' : 'bulan', bln = q.bln || F.hariIni().slice(0, 7), per = Absen.labelPeriode(d), s = d.stat, sekolah = Sesi.setting('NAMA_SEKOLAH', '');
    var bLalu = (function () { var y = +bln.slice(0, 4), m = +bln.slice(5, 7) - 1; if (m < 1) { m = 12; y--; } return y + '-' + ('0' + m).slice(-2); })();
    ctx.el.innerHTML = tab + '<section class="kartu ab-kartu">' + Absen.kepala('Baris 2 • Evaluasi Disiplin & Tindak Lanjut WA', 'Rekapitulasi Persentase Kehadiran & Keterlambatan Guru/TU (Standar Minimal ' + d.standar + '%)', '',
      'Kehadiran &lt; ' + d.standar + '% otomatis <b class="teks-merah">merah (Panggil Pembinaan WA)</b>, dan ≥ ' + d.apresiasi + '% mendapat <b style="color:var(--hijau-teks)">Apresiasi WA</b>. Dapat dicetak kapan saja: beberapa hari tertentu atau satu bulan penuh untuk perhitungan gaji.') +
      '<form class="ab-periode" id="f-per"><label class="bidang"><span class="mini redup">Periode</span><select class="masukan" name="mode"><option value="bulan"' + (mode === 'bulan' ? ' selected' : '') + '>Satu Bulan Penuh</option><option value="rentang"' + (mode === 'rentang' ? ' selected' : '') + '>Rentang Tanggal</option></select></label>' +
      '<label class="bidang ab-p-bulan"' + (mode === 'bulan' ? '' : ' hidden') + '><span class="mini redup">Bulan</span><input type="month" class="masukan" name="bln" value="' + esc(bln) + '"></label>' +
      '<label class="bidang ab-p-rentang"' + (mode === 'rentang' ? '' : ' hidden') + '><span class="mini redup">Dari</span><input type="date" class="masukan" name="dari" value="' + esc(d.dari) + '"></label>' +
      '<label class="bidang ab-p-rentang"' + (mode === 'rentang' ? '' : ' hidden') + '><span class="mini redup">Sampai</span><input type="date" class="masukan" name="sampai" value="' + esc(d.sampai) + '"></label>' +
      '<div class="baris" style="gap:6px;align-self:flex-end"><button class="btn kecil">' + ik('filter', 'k') + ' Terapkan</button><button type="button" class="btn kecil hantu" data-aksi="bln" data-v="' + F.hariIni().slice(0, 7) + '">Bulan ini</button><button type="button" class="btn kecil hantu" data-aksi="bln" data-v="' + bLalu + '">Bulan sebelumnya</button><button type="button" class="btn kecil emas" data-aksi="cetak-kolektif">' + ik('print', 'k') + ' Cetak Rekap Kolektif</button></div></form>' +
      '<div class="info" style="margin:10px 0 14px">' + ik('calendar') + '<span>Periode <b>' + esc(per) + '</b> · ' + d.kalender + ' hari kalender · <b>' + d.efektif + ' hari kerja efektif</b> (libur rutin: ' + esc(d.liburRutin.join(', ') || 'tidak ada') + '; tanggal merah dikecualikan)' + (d.hitungSampai < d.sampai ? ' · dihitung s.d. ' + F.tgl(d.hitungSampai) : '') + '.</span></div>' +
      '<div class="ab-tile4"><div class="ab-tile hijau"><small>Rata-rata Kehadiran</small><b>' + F.persen(s.rata) + '</b></div><div class="ab-tile merah"><small>Perlu Pembinaan (&lt;' + d.standar + '%)</small><b>' + s.pembinaan + '</b></div><div class="ab-tile emas"><small>Apresiasi (≥' + d.apresiasi + '%)</small><b>' + s.apresiasi + '</b></div><div class="ab-tile"><small>Total Keterlambatan</small><b>' + s.telat + '<i> kali</i></b></div></div><div class="ab-rapat" style="margin-top:12px"><div id="t-persen"></div></div></section>';
    var f = $('#f-per', ctx.el), atur = function () { var m = f.mode.value; $$('.ab-p-bulan', f).forEach(function (e) { e.hidden = m !== 'bulan'; }); $$('.ab-p-rentang', f).forEach(function (e) { e.hidden = m !== 'rentang'; }); };
    f.mode.onchange = atur;
    f.onsubmit = function (e) { e.preventDefault(); var x = UI.bacaForm(f); Router.ke('absen', x.mode === 'bulan' ? { tab: 'rekap', bln: x.bln } : { tab: 'rekap', dari: x.dari, sampai: x.sampai || x.dari }); };
    ctx.aksi('bln', function (x) { Router.ke('absen', { tab: 'rekap', bln: x.v }); });
    var vWA = function (r) { return { nama: r.nama, periode: per, persen: r.persen, hadir: r.hadir, efektif: r.efektif, telat: r.telat, alpa: r.alpa, standar: d.standar, n: r.tanpaPulang, jam: Sesi.setting('JAM_PULANG_MIN', '15:00'), sekolah: sekolah }; };
    Tabel.buat($('#t-persen', ctx.el), {
      data: d.rows, st: ctx.st.persen = ctx.st.persen || {}, kunci: 'NIP', nomor: true, cari: 'Cari nama / NIP…', cariJuga: ['NIP', 'jabatan'], perHalaman: 25, urutAwal: ['persen', 1],
      ekspor: { nama: 'Rekap Kehadiran Pegawai ' + per, sub: 'Periode ' + per + ' · ' + d.efektif + ' hari kerja efektif' },
      kolom: [{ k: 'nama', label: 'Foto, Nama & NIP', fmt: function (v, r) { return Absen.orang(v, r.foto_id, r.NIP); } },
        { k: 'jabatan', label: 'Jabatan (+WA)', fmt: function (v, r) { return '<span class="lencana ' + (r.peran === 'Tata Usaha' ? 'biru' : r.peran === 'Guru' ? 'hijau' : 'emas') + '">' + esc(r.peran || '') + '</span><div class="mini redup" style="margin-top:3px">' + esc(v || r.kategori || '') + '</div>' + (r.no_wa ? '<a class="mini" target="_blank" rel="noopener" href="' + esc(waLink(r.no_wa, '')) + '">' + ik('whatsapp', 'k') + ' ' + esc(r.no_wa) + '</a>' : '<span class="mini redup">WA belum diisi</span>'); }, ekspor: function (r) { return (r.jabatan || r.kategori || '') + (r.no_wa ? ' · ' + r.no_wa : ''); } },
        { k: 'hadir', label: 'Hadir / Efektif', angka: true, fmt: function (v, r) { return '<b>' + v + '</b><span class="redup"> / ' + r.efektif + '</span>' + (r.dinas ? '<div class="mini redup">' + r.dinas + ' dinas</div>' : ''); }, ekspor: function (r) { return r.hadir + ' / ' + r.efektif; } },
        { k: 'telat', label: 'Telat', angka: true, fmt: function (v, r) { return v ? '<b class="teks-merah">' + v + '×</b><div class="mini redup">' + r.telatMenit + ' mnt</div>' : '0'; } },
        { k: 'izin', label: 'Izin / Sakit', angka: true, fmt: function (v, r) { return (r.izin + r.sakit) + (r.sakit ? '<div class="mini redup">' + r.sakit + ' sakit</div>' : ''); }, ekspor: function (r) { return r.izin + r.sakit; } },
        { k: 'alpa', label: 'Alpa', angka: true, fmt: function (v) { return v ? '<b class="teks-merah">' + v + '</b>' : '0'; } },
        { k: 'persen', label: '% Kehadiran', angka: true, fmt: function (v, r) {
          var kls = r.predikat === 'Perlu Pembinaan' ? 'merah' : r.predikat === 'Apresiasi' ? 'hijau' : 'emas';
          return '<div class="ab-persen ' + kls + '"><div class="ab-bar"><i style="width:' + Math.min(100, v) + '%"></i></div><b>' + F.persen(v) + '</b></div><span class="lencana ' + kls + '">' + (r.predikat === 'Perlu Pembinaan' ? '&lt;' + d.standar + '% (Perlu Pembinaan)' : r.predikat === 'Apresiasi' ? '≥' + d.apresiasi + '% (Apresiasi)' : esc(r.predikat)) + '</span>';
        }, ekspor: function (r) { return r.persen + '% ' + r.predikat; } }],
      filter: [{ k: 'predikat', label: 'Predikat' }, { k: 'peran', label: 'Peran' }],
      labelAksi: 'Tindak Lanjut',
      aksi: function (r) {
        var wa = function (j, lbl, kls, judul) { return r.no_wa ? '<a class="btn kecil ' + kls + '" target="_blank" rel="noopener" title="' + esc(judul) + '" href="' + esc(waLink(r.no_wa, Absen.pesanWA(j, vWA(r)))) + '">' + ik('whatsapp', 'k') + ' ' + lbl + '</a>' : ''; };
        return '<div class="ab-aksi">' + (r.predikat === 'Perlu Pembinaan' ? wa('pembinaan', 'Pembinaan', 'merah', 'Panggil pembinaan via WA (kehadiran < ' + d.standar + '%)') : '') + (r.predikat === 'Apresiasi' ? wa('apresiasi', 'Apresiasi', 'hijau', 'Kirim apresiasi via WA (kehadiran ≥ ' + d.apresiasi + '%)') : '') +
          (r.tanpaPulang ? wa('pulang', 'Tagih Pulang', 'emas', 'Ingatkan ' + r.tanpaPulang + ' absen pulang yang belum terisi') : '') + '<button class="btn kecil" data-rinci="' + esc(r.NIP) + '" title="Cetak rincian harian pegawai ini">' + ik('print', 'k') + ' Rincian</button></div>';
      }
    });
    ctx.aksi('cetak-kolektif', function () { Absen.cetakKolektif(d, per); });
    ctx.on('click', '[data-rinci]', function (e, b) { UI.sibuk(b, Q('absen.rincian', { NIP: b.dataset.rinci, dari: d.dari, sampai: d.sampai }, { paksa: true })).then(function (x) { Absen.cetakRincian(x, per); }, UI.galat); });
  },
  ttdRekap: function () {
    var s = Cetak.sekolah();
    return Cetak.ttd({ baris: [{ blok: [{ atas: 'Dibuat oleh,', jabatan: 'Kepala Tata Usaha', nama: '', nip: '' }, { atas: 'Mengetahui,', jabatan: 'Kepala ' + s.nama, nama: s.kepala_sekolah, nip: s.nip_kepala, titimangsa: true }] }] });
  },
  cetakKolektif: function (d, per) {
    var rows = d.rows.slice().sort(function (a, b) { return a.nama < b.nama ? -1 : 1; });
    var isi = Cetak.kop() + Cetak.judul('REKAPITULASI KEHADIRAN GURU & TENAGA KEPENDIDIKAN', '', 'Periode ' + per + ' · ' + d.efektif + ' hari kerja efektif · standar minimal ' + d.standar + '%') +
      '<table class="ab-cetak"><thead><tr><th>No</th><th>Nama / NIP</th><th>Jabatan</th><th>Hari Efektif</th><th>Hadir</th><th>Dinas</th><th>Telat (kali/mnt)</th><th>Izin</th><th>Sakit</th><th>Alpa</th><th>% Hadir</th><th>Keterangan</th></tr></thead><tbody>' +
      rows.map(function (r, i) { var m = r.predikat === 'Perlu Pembinaan'; return '<tr' + (m ? ' style="background:#fde8e6"' : '') + '><td class="tengah">' + (i + 1) + '</td><td><b>' + esc(r.nama) + '</b><div class="mini">' + esc(Cetak.nip(r.NIP)) + '</div></td><td>' + esc(r.jabatan || r.kategori || '') + '</td><td class="tengah">' + r.efektif + '</td><td class="tengah">' + r.hadir + '</td><td class="tengah">' + r.dinas + '</td><td class="tengah">' + r.telat + ' / ' + r.telatMenit + '</td><td class="tengah">' + r.izin + '</td><td class="tengah">' + r.sakit + '</td><td class="tengah">' + r.alpa + '</td><td class="tengah"><b' + (m ? ' style="color:#b3261e"' : '') + '>' + F.persen(r.persen) + '</b></td><td>' + esc(r.predikat) + '</td></tr>'; }).join('') +
      '</tbody></table><p class="mini" style="margin-top:6px">Keterangan: % hadir = (hadir + dinas luar) ÷ hari kerja efektif. Hari kerja efektif tidak menghitung libur rutin (' + esc(d.liburRutin.join(', ') || '-') + ') dan tanggal merah. Rata-rata kehadiran: ' + F.persen(d.stat.rata) + '.</p>' + Absen.ttdRekap() + Cetak.kaki();
    Cetak.buka('Rekap Kehadiran Pegawai ' + per, isi, { lanskap: true });
  },
  cetakRincian: function (x, per) {
    var p = x.pegawai, r = x.ringkas, s = Cetak.sekolah();
    var isi = Cetak.kop() + Cetak.judul('RINCIAN KEHADIRAN PEGAWAI', '', 'Periode ' + per) +
      '<table style="width:auto;margin-bottom:8px;border:0" class="ab-id"><tr><td style="border:0">Nama</td><td style="border:0">: <b>' + esc(p.nama) + '</b></td><td style="border:0;padding-left:24px">Hari kerja efektif</td><td style="border:0">: ' + r.efektif + '</td></tr><tr><td style="border:0">NIP</td><td style="border:0">: ' + esc(p.NIP) + '</td><td style="border:0;padding-left:24px">Hadir / Dinas</td><td style="border:0">: ' + r.hadir + ' / ' + r.dinas + '</td></tr><tr><td style="border:0">Jabatan</td><td style="border:0">: ' + esc(p.jabatan || p.kategori || '') + '</td><td style="border:0;padding-left:24px">Terlambat</td><td style="border:0">: ' + r.telat + ' kali (' + r.telatMenit + ' menit)</td></tr><tr><td style="border:0">Persentase</td><td style="border:0">: <b>' + F.persen(r.persen) + '</b> (standar ' + x.standar + '%)</td><td style="border:0;padding-left:24px">Izin / Sakit / Alpa</td><td style="border:0">: ' + r.izin + ' / ' + r.sakit + ' / ' + r.alpa + '</td></tr></table>' +
      '<table><thead><tr><th>No</th><th>Hari, Tanggal</th><th>Masuk</th><th>Pulang</th><th>Status</th><th>Telat</th><th>Keterangan</th></tr></thead><tbody>' +
      x.harian.map(function (h, i) { return '<tr' + (!h.kerja ? ' style="background:#f3f4f1;color:#6b7280"' : h.status === 'Alpa' || h.status === 'Terlambat' ? ' style="color:#b3261e"' : '') + '><td class="tengah">' + (i + 1) + '</td><td>' + esc(h.hari) + ', ' + F.tgl(h.tanggal) + '</td><td class="tengah">' + (h.jam_masuk ? F.jam(h.jam_masuk) : '–') + '</td><td class="tengah">' + (h.jam_pulang ? F.jam(h.jam_pulang) : '–') + '</td><td>' + esc(h.status) + '</td><td class="tengah">' + (h.telat ? h.telat + ' mnt' : '') + '</td><td>' + esc(h.libur || h.keterangan || '') + '</td></tr>'; }).join('') +
      '</tbody></table>' + Cetak.ttd({ baris: [{ blok: [{ atas: 'Pegawai yang bersangkutan,', jabatan: p.jabatan || '', nama: p.nama, nip: p.NIP }, { atas: 'Mengetahui,', jabatan: 'Kepala ' + s.nama, nama: s.kepala_sekolah, nip: s.nip_kepala, titimangsa: true }] }] }) + Cetak.kaki();
    Cetak.buka('Rincian Kehadiran ' + p.nama, isi);
  },

  /* ===== 5. Kalender kerja: libur rutin & tanggal merah ===== */
  kalender: function (bulan, rutin, merah) {
    var y = +bulan.slice(0, 4), m = +bulan.slice(5, 7), n = new Date(Date.UTC(y, m, 0)).getUTCDate(), awal = new Date(Date.UTC(y, m - 1, 1)).getUTCDay(), hari = F.hariIni();
    var nm = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'], NH = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'], sel = '';
    for (var i = 0; i < awal; i++) sel += '<span class="ab-kal-x"></span>';
    for (var t = 1; t <= n; t++) {
      var tg = bulan + '-' + ('0' + t).slice(-2), dw = (awal + t - 1) % 7, mr = merah[tg], off = mr || rutin.indexOf(NH[dw]) >= 0;
      sel += '<span class="ab-kal-h' + (mr ? ' merah' : off ? ' libur' : '') + (tg === hari ? ' kini' : '') + '" title="' + esc(mr ? mr.nama + ' (' + mr.jenis + ')' : off ? 'Libur rutin ' + NH[dw] : 'Hari kerja efektif') + '">' + t + '</span>';
    }
    return '<div class="ab-kal">' + nm.map(function (x) { return '<b>' + x + '</b>'; }).join('') + sel + '</div><div class="ab-kal-leg"><span><i class="e"></i>Hari kerja</span><span><i class="l"></i>Libur rutin</span><span><i class="m"></i>Tanggal merah</span></div>';
  },
  libur: function (ctx, tab, d) {
    var bln = ctx.q.bln || F.hariIni().slice(0, 7), rutin = d.rutinPegawai, NH = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'], kini = F.hariIni();
    var merah = {}; d.daftar.forEach(function (r) { if ((r.berlaku || 'Semua') !== 'KBM') merah[String(r.tanggal).slice(0, 10)] = r; });
    var geser = function (b, n) { var y = +b.slice(0, 4), m = +b.slice(5, 7) - 1 + n; y += Math.floor(m / 12); m = ((m % 12) + 12) % 12; return y + '-' + ('0' + (m + 1)).slice(-2); };
    var label = function (h) { return h.length ? h.join(', ') + ' (' + h.length + ' Hari/Minggu)' : 'Tidak ada (7 hari kerja)'; };
    ctx.el.innerHTML = tab + '<div class="ab-grid">' +
      '<section class="kartu ab-kartu">' + Absen.kepala('Kalender Kerja Efektif', 'Pengaturan Hari Libur Rutin & Tanggal Merah', '<span class="lencana hijau">Total: ' + d.pegawai.kalender + ' Hari Kalender • ' + d.pegawai.efektif + ' Hari Kerja Efektif</span>') +
      '<div class="ab-lok-judul">' + ik('calendar', 'k') + ' Libur mingguan pegawai (Guru & TU)</div><div class="ab-hari" id="ab-hari">' + NH.map(function (h) { return '<label class="ab-cek"><input type="checkbox" value="' + h + '"' + (rutin.indexOf(h) >= 0 ? ' checked' : '') + '><span>' + h + '</span></label>'; }).join('') + '</div>' +
      '<div class="baris" style="gap:6px;margin:10px 0"><button class="ab-chip" data-aksi="preset" data-v="Minggu">Libur Minggu</button><button class="ab-chip" data-aksi="preset" data-v="Sabtu,Minggu">Sabtu & Minggu</button><button class="ab-chip" data-aksi="preset" data-v="Jumat,Sabtu,Minggu">Jumat, Sabtu & Minggu (3 Hari)</button></div>' +
      '<div class="mini">Libur Mingguan Aktif: <b id="ab-hari-lbl">' + esc(label(rutin)) + '</b></div>' +
      '<button class="btn hijau blok" style="margin-top:10px" data-aksi="simpan-rutin">' + ik('check', 'k') + ' Terapkan Pengaturan Libur Mingguan</button>' +
      '<div class="mini redup" style="margin-top:6px">Libur rutin KBM siswa: <b>' + esc(d.rutinKbm.join(', ') || 'tidak ada') + '</b> — diatur di menu Jurnal KBM › Presensi Siswa Manual.</div>' +
      '<hr class="ab-garis"><div class="ab-lok-judul">' + ik('plus', 'k') + ' Tambah tanggal merah</div>' +
      '<form id="f-merah" class="ab-merah"><input type="date" class="masukan" name="tanggal" required title="Tanggal mulai"><input type="date" class="masukan" name="sampai" title="Sampai (opsional, untuk libur beberapa hari)"><input class="masukan" name="nama" placeholder="Nama libur, mis. Milad Sekolah" required><select class="masukan" name="jenis">' + d.jenis.map(function (j) { return '<option>' + esc(j) + '</option>'; }).join('') + '</select><select class="masukan" name="berlaku"><option value="Semua">Pegawai & KBM</option><option value="Pegawai">Pegawai saja</option><option value="KBM">KBM siswa saja</option></select><button class="btn emas">' + ik('plus', 'k') + ' Libur</button></form>' +
      '<div class="ab-daftar-libur">' + (d.daftar.length ? d.daftar.map(function (r) { return '<div class="ab-libur' + (r.tanggal < kini ? ' lewat' : '') + '"><span class="ab-libur-tgl"><b>' + esc(String(r.tanggal).slice(8, 10)) + '</b><small>' + esc(F.bulan(r.tanggal)) + '</small></span><div class="isi-lebar"><b>' + esc(r.nama) + '</b><div class="mini redup">' + esc(F.hari(r.tanggal)) + ' · ' + esc(r.tanggal) + ' · ' + esc(r.berlaku === 'KBM' ? 'KBM siswa' : r.berlaku === 'Pegawai' ? 'Pegawai' : 'Pegawai & KBM') + '</div></div><span class="lencana ' + (r.jenis === 'Libur Nasional' ? 'merah' : r.jenis === 'Libur Persyarikatan' ? 'hijau' : 'biru') + '">' + esc(r.jenis) + '</span><button class="tbl-ikon" title="Hapus" data-hapus-libur="' + esc(r.id) + '">' + ik('trash') + '</button></div>'; }).join('') : kosong('Belum ada tanggal merah.', 'calendar')) + '</div></section>' +
      '<div class="kolom" style="gap:18px">' + kartu('Kalender ' + F.bulan(bln + '-01'), Absen.kalender(bln, rutin, merah) + '<div class="mini redup" style="margin-top:8px">' + d.pegawai.efektif + ' hari kerja efektif dari ' + d.pegawai.kalender + ' hari kalender.</div>', { ikon: 'calendar', kanan: '<div class="baris" style="gap:4px"><button class="btn kecil hantu" data-aksi="geser" data-v="' + geser(bln, -1) + '">‹</button><button class="btn kecil hantu" data-aksi="geser" data-v="' + geser(bln, 1) + '">›</button></div>' }) +
      kartu('Dampak ke Rekap', '<ul class="ab-alur"><li>Hari libur rutin & tanggal merah <b>tidak dihitung</b> sebagai hari kerja efektif, sehingga tidak menjadi alpa.</li><li>Pegawai yang tetap bertugas di hari libur tetap bisa absen (tercatat terpisah).</li><li>Perubahan berlaku langsung untuk Monitoring Harian & Rekap % Kehadiran.</li></ul>', { ikon: 'info' }) + '</div></div>';
    var cek = function () { return $$('#ab-hari input:checked', ctx.el).map(function (i) { return i.value; }); };
    ctx.on('change', '#ab-hari input', function () { $('#ab-hari-lbl', ctx.el).textContent = label(cek()); });
    ctx.aksi('preset', function (x) { var h = x.v.split(','); $$('#ab-hari input', ctx.el).forEach(function (i) { i.checked = h.indexOf(i.value) >= 0; }); $('#ab-hari-lbl', ctx.el).textContent = label(cek()); });
    ctx.aksi('simpan-rutin', function (x, b) { UI.sibuk(b, TS('libur.rutin', { untuk: 'pegawai', hari: cek() }, ctx)).then(function (r) { if (Sesi.boot && Sesi.boot.setting) Sesi.boot.setting.LIBUR_RUTIN_PEGAWAI = r.hari.join(',') || '-'; UI.toast(r.pesan, 'sukses'); Router.muatUlang(); }, UI.galat); });
    ctx.aksi('geser', function (x) { Router.ke('absen', { tab: 'libur', bln: x.v }); });
    var f = $('#f-merah', ctx.el);
    f.onsubmit = function (e) { e.preventDefault(); if (!UI.cekWajib(f)) return; UI.sibuk($('button', f), TS('libur.tambah', UI.bacaForm(f), ctx)).then(function (r) { UI.toast(r.pesan, 'sukses'); Router.muatUlang(); }, UI.galat); };
    ctx.on('click', '[data-hapus-libur]', function (e, b) { UI.konfirmasi('Hapus tanggal merah ini? Tanggal tersebut kembali dihitung hari kerja.', { bahaya: true, ok: 'Hapus' }).then(function (y) { if (y) UI.sibuk(b, TS('libur.hapus', { id: b.dataset.hapusLibur }, ctx)).then(function (r) { UI.toast(r.pesan, 'sukses'); Router.muatUlang(); }, UI.galat); }); });
  },

  /* ===== 7. v1.7 Deteksi & proteksi fake GPS (Super Admin) ===== */
  gps: function (ctx, tab, d) {
    var s = d.stat, tW = { Diperingatkan: 'emas', Aman: 'hijau', Diabaikan: 'abu' };
    if (Sesi.boot && Sesi.boot.badge) Sesi.boot.badge.gps = s.menunggu;
    var modeInfo = { Tolak: 'Absen yang terindikasi lokasi palsu <b>ditolak otomatis</b>, dicatat, dan dilaporkan.', Catat: 'Absen tetap <b>diterima</b>, tetapi indikasinya dicatat & dilaporkan.', Nonaktif: '<b>Deteksi dimatikan.</b> Absen hanya divalidasi radius & akurasi.' };
    ctx.el.innerHTML = tab + '<section class="kartu ab-kartu">' + Absen.kepala('Proteksi Presensi • Khusus Super Admin', 'Deteksi & Proteksi Fake GPS',
      '<span class="lencana ' + (d.mode === 'Tolak' ? 'hijau' : d.mode === 'Catat' ? 'emas' : 'abu') + '">' + ik('shield', 'k') + ' Mode: ' + esc(d.mode) + '</span>',
      'Setiap absen masuk/pulang pegawai dinilai dari 3–5 sampel GPS perangkat. ' + modeInfo[d.mode] + ' Kirim peringatan ke pegawai langsung lewat WhatsApp dari tabel di bawah.') +
      (s.menunggu ? '<div class="info merah" style="margin-bottom:12px">' + ik('alert') + '<span><b>' + s.menunggu + ' kejadian</b> menunggu tindak lanjut Anda. Kirim peringatan WA, atau tandai <i>Aman</i> bila salah deteksi.</span></div>' : '<div class="info hijau" style="margin-bottom:12px">' + ik('shieldCheck') + '<span>Tidak ada kejadian yang menunggu tindak lanjut.</span></div>') +
      '<div class="ab-tile4"><div class="ab-tile merah"><small>Menunggu tindak lanjut</small><b>' + s.menunggu + '</b></div><div class="ab-tile"><small>Hari ini</small><b>' + s.hariIni + '</b></div><div class="ab-tile emas"><small>7 hari terakhir</small><b>' + s.tujuhHari + '</b></div><div class="ab-tile"><small>Pegawai terlibat (' + d.hari + ' hari)</small><b>' + s.pegawai + '</b></div></div>' +
      '<div id="t-gps" style="margin-top:14px"></div></section>' +
      '<div class="ab-grid" style="margin-top:18px">' +
      kartu('Pengaturan Deteksi', '<form id="f-gps" novalidate>' + UI.form([
        { k: 'mode', label: 'Tindakan saat terdeteksi', tipe: 'pilih', kosong: false, opsi: [['Tolak', 'Tolak absen + laporkan (disarankan)'], ['Catat', 'Terima absen, tetap laporkan'], ['Nonaktif', 'Nonaktifkan deteksi']], penuh: true },
        { k: 'wa_admin', label: 'Nomor WA Super Admin penerima laporan', ph: '081234567890', penuh: true, bantu: d.gateway ? 'Laporan otomatis dikirim lewat WA gateway (Fonnte). Kosong = nomor WA pegawai pada akun Super Admin.' : 'WA gateway belum aktif (menu Notifikasi WA): laporan tampil di menu ini & lencana menu Absen.' }
      ], { mode: d.mode, wa_admin: d.wa_admin }) + '<button class="btn hijau blok" style="margin-top:6px">' + ik('check') + ' Simpan Pengaturan</button></form>', { ikon: 'gear' }) +
      '<div class="kolom" style="gap:18px">' +
      kartu('Pegawai Berulang', d.berulang.length ? '<div class="gps-ulang">' + d.berulang.slice(0, 8).map(function (b) { return '<div><span>' + esc(b.nama) + '<small class="mono">' + esc(b.NIP) + '</small></span><b>' + b.kali + '×</b></div>'; }).join('') + '</div>' : '<div class="mini redup">Belum ada pegawai yang terdeteksi lebih dari sekali.</div>', { ikon: 'users' }) +
      kartu('Cara Kerja & Batasan', '<ul class="mini gps-cara"><li><b>Indikator kuat</b> (satu saja → ditolak): akurasi 0 m, koordinat persis sama dengan titik sekolah, koordinat identik ±1 cm dengan absen lain, lompatan lokasi mustahil (mis. 15 km dalam 2 menit).</li>' +
        '<li><b>Indikator lemah</b> (dijumlah, skor ≥ 3 → ditolak): sampel GPS identik tanpa getaran, koordinat terlalu bulat, akurasi bulat sangat kecil, tanpa data ketinggian.</li>' +
        '<li>Peramban tidak memberi tahu langsung apakah HP memakai aplikasi lokasi palsu, jadi deteksi bersifat <b>heuristik</b>: sangat efektif untuk aplikasi Fake GPS umum, tetapi tidak 100%. Tandai <i>Aman</i> bila salah deteksi.</li></ul>', { ikon: 'info' }) +
      '</div></div>';
    var f = $('#f-gps', ctx.el);
    f.onsubmit = function (e) { e.preventDefault(); UI.sibuk($('button.hijau', f), TS('gps.atur', UI.bacaForm(f), ctx)).then(function (r) { UI.toast(r.pesan, 'sukses'); Router.muatUlang(); }, function (er) { UI.tampilGalat(f, er); }); };
    Tabel.buat($('#t-gps', ctx.el), {
      data: d.rows, st: ctx.st.gps = ctx.st.gps || {}, judul: 'Riwayat Deteksi (' + d.hari + ' hari terakhir)', ikon: 'shield', cari: 'Cari nama / NIP…', cariJuga: ['NIP', 'indikator'], perHalaman: 15,
      ekspor: { nama: 'Deteksi Fake GPS', sub: d.hari + ' hari terakhir' },
      alat: '<select class="masukan" id="gps-hari" style="width:auto">' + [[7, '7 hari'], [30, '30 hari'], [90, '90 hari'], [366, '1 tahun']].map(function (o) { return '<option value="' + o[0] + '"' + (+o[0] === d.hari ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>',
      kolom: [
        { k: 'waktu', label: 'Waktu', fmt: function (v, r) { return '<b>' + F.tgl(r.tanggal) + '</b><div class="mini redup">' + esc(String(v).slice(11, 16)) + ' WIB · ' + esc(r.aksi) + '</div>'; }, ekspor: function (r) { return String(r.waktu).replace('T', ' ').slice(0, 16) + ' ' + r.aksi; } },
        { k: 'nama', label: 'Pegawai', fmt: function (v, r) { return '<b>' + esc(v) + '</b><div class="mini redup mono">' + esc(r.NIP) + (r.jabatan ? ' · ' + esc(r.jabatan) : '') + '</div>'; } },
        { k: 'status', label: 'Hasil', fmt: function (v, r) { return '<span class="lencana ' + (v === 'Ditolak' ? 'merah' : 'emas') + '">' + esc(v === 'Ditolak' ? 'Absen ditolak' : 'Dicatat') + '</span><div class="mini redup">skor ' + esc(r.skor) + '</div>'; } },
        { k: 'indikator', label: 'Indikator Terdeteksi', fmt: function (v) { return '<ul class="gps-ind">' + String(v || '').split('; ').filter(Boolean).slice(0, 4).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>'; } },
        { k: 'lat', label: 'Posisi Dilaporkan', fmt: function (v, r) { return '<a class="mono mini" target="_blank" rel="noopener" href="https://www.google.com/maps?q=' + encodeURIComponent(r.lat + ',' + r.lng) + '">' + Number(r.lat).toFixed(6) + ', ' + Number(r.lng).toFixed(6) + '</a><div class="mini redup">±' + esc(r.akurasi) + ' m' + (r.jarak !== '' ? ' · ' + esc(r.jarak) + ' m dari ' + esc(r.lokasi_terdekat) : '') + '</div>'; }, ekspor: function (r) { return r.lat + ', ' + r.lng + ' (±' + r.akurasi + ' m)'; } },
        { k: 'tindak', label: 'Tindak Lanjut', cari: false, fmt: function (v, r) {
          if (v) return '<span class="lencana ' + (tW[v] || '') + '">' + esc(v) + '</span><div class="mini redup">' + esc(r.tindak_oleh) + ' · ' + esc(String(r.tindak_pada).slice(0, 10)) + '</div>' + (r.catatan ? '<div class="mini">' + esc(r.catatan) + '</div>' : '') +
            (v === 'Diperingatkan' && r.no_wa ? '<a class="btn kecil hantu" style="margin-top:4px" target="_blank" rel="noopener" href="' + esc(waLink(r.no_wa, r.pesan_wa)) + '">' + ik('whatsapp', 'k') + ' Kirim ulang</a>' : '');
          return '<div class="baris" style="gap:4px;flex-wrap:wrap">' + (r.no_wa ? '<a class="btn kecil hijau" target="_blank" rel="noopener" data-gps-wa="' + esc(r.id) + '" href="' + esc(waLink(r.no_wa, r.pesan_wa)) + '">' + ik('whatsapp', 'k') + ' Peringatkan via WA</a>' : '<button class="btn kecil" data-gps="Diperingatkan" data-id="' + esc(r.id) + '" title="Pegawai belum punya nomor WA di Data Guru">' + ik('check', 'k') + ' Sudah ditegur</button>') +
            '<button class="btn kecil hantu" data-gps="Aman" data-id="' + esc(r.id) + '">Aman</button><button class="btn kecil hantu" data-gps="Diabaikan" data-id="' + esc(r.id) + '">Abaikan</button></div>';
        }, ekspor: function (r) { return r.tindak || 'Menunggu'; } }],
      filter: [{ k: 'status', label: 'Hasil' }, { k: 'aksi', label: 'Aksi' }],
      kosong: 'Belum ada indikasi fake GPS pada periode ini.'
    });
    ctx.on('change', '#gps-hari', function (e, el) { Router.ke('absen', { tab: 'gps', hari: el.value === '90' ? '' : el.value }); });
    var tindak = function (id, t, catatan, btn) { return UI.sibuk(btn, TS('gps.tindak', { id: id, tindak: t, catatan: catatan || '' }, ctx)).then(function () { UI.toast('Tindak lanjut tercatat: ' + t + '.', 'sukses'); Router.muatUlang(); }, UI.galat); };
    ctx.on('click', '[data-gps-wa]', function (e, b) { setTimeout(function () { tindak(b.dataset.gpsWa, 'Diperingatkan', 'Peringatan dikirim via WhatsApp', null); }, 300); });
    ctx.on('click', '[data-gps]', function (e, b) {
      var t = b.dataset.gps, id = b.dataset.id;
      if (t === 'Aman') UI.konfirmasi('Tandai kejadian ini <b>aman</b> (salah deteksi)? Tulis alasannya, mis. "dicek langsung, pegawai memang di sekolah".', { judul: 'Tandai Aman', ok: 'Tandai Aman', input: { label: 'Alasan', area: true } }).then(function (v) { if (v) tindak(id, 'Aman', typeof v === 'string' ? v : '', b); });
      else tindak(id, t, t === 'Diabaikan' ? 'Diabaikan Super Admin' : 'Sudah ditegur langsung', b);
    });
  },

  /* ===== 6. Geotagging & jam kerja sekolah ===== */
  lokasi: function (ctx, tab, rows, qr, st) {
    var sa = Sesi.punya('SA'), utama = rows.filter(function (l) { return (l.aktif || 'YA') === 'YA'; })[0] || rows[0] || {};
    ctx.el.innerHTML = tab + '<div class="ab-grid">' +
      '<section class="kartu ab-kartu">' + Absen.kepala('Geotagging & Jam Kerja Sekolah', 'Pengaturan Koordinat Lokasi & Batas Jam Masuk/Pulang') +
      '<form id="f-lokjam" novalidate>' + UI.form([
        { k: 'nama', label: 'Nama lokasi', wajib: true, penuh: true, ph: 'Gedung Utama Sekolah' },
        { k: 'lat', label: 'Latitude', wajib: true, ph: '-6.1754' }, { k: 'lng', label: 'Longitude', wajib: true, ph: '106.8272' },
        { k: 'radius_m', label: 'Radius (meter)', tipe: 'angka', min: 20, max: 2000, wajib: true },
        { tipe: 'html', html: '<button type="button" class="btn blok" id="pakai-gps">' + ik('pin', 'k') + ' Ambil Titik GPS Sekolah Saat Ini</button>', penuh: false },
        { k: 'JAM_MASUK', label: 'Batas jam masuk (deteksi telat)', tipe: 'jam', wajib: true }, { k: 'JAM_PULANG_MIN', label: 'Batas minimal absen pulang', tipe: 'jam', wajib: true }
      ], { nama: utama.nama || '', lat: utama.lat || '', lng: utama.lng || '', radius_m: utama.radius_m || Sesi.setting('RADIUS_DEFAULT', 150), JAM_MASUK: st.jamMasuk, JAM_PULANG_MIN: st.jamPulangMin }) +
      '<button class="btn hijau blok" style="min-height:46px;margin-top:6px">' + ik('check') + ' Simpan Lokasi & Jam</button></form>' +
      '<div class="mini redup" style="margin-top:8px">Simpan dari HP admin saat berada di tengah halaman sekolah agar titik GPS akurat. Radius 100–200 m disarankan.</div></section>' +
      '<div class="kolom" style="gap:18px">' + kartu('Pratinjau Area Absen', Presensi.peta(utama.lat ? { nama: utama.nama, lat: +utama.lat, lng: +utama.lng, radius: +utama.radius_m || 100 } : null, null, 0), { ikon: 'map' }) +
      '<div class="info">' + ik('info') + '<span>Cetak <b>QR Lokasi</b> dan tempel di sekolah bila pengaturan <i>WAJIB_QR_LOKASI</i> aktif. Rotasi QR membuat cetakan lama tidak berlaku.</span></div></div></div>' +
      '<div id="t-lok" style="margin-top:18px"></div><div class="grid g3" style="margin-top:16px">' +
      qr.map(function (l) { return '<div class="kartu tengah"><b>' + esc(l.nama) + '</b><div class="mini redup">versi QR ' + esc(l.versi) + '</div><div class="qr-besar" style="width:200px;margin:12px auto">' + QR.svg(l.kode) + '</div><div class="baris" style="justify-content:center"><button class="btn kecil" data-cetak-lok="' + esc(l.id) + '">' + ik('print', 'k') + ' Cetak</button>' + (sa ? '<button class="btn kecil merah" data-rotasi="' + esc(l.id) + '">' + ik('refresh', 'k') + ' Rotasi</button>' : '') + '</div></div>'; }).join('') + '</div>';
    var f = $('#f-lokjam', ctx.el);
    f.onsubmit = function (e) {
      e.preventDefault(); if (!UI.cekWajib(f)) return; var x = UI.bacaForm(f); x.id_lokasi = utama.id || '';
      UI.sibuk($('button.hijau', f), TS('absen.aturJam', x, ctx)).then(function (r) {
        if (Sesi.boot && Sesi.boot.setting) { Sesi.boot.setting.JAM_MASUK = x.JAM_MASUK; Sesi.boot.setting.JAM_PULANG_MIN = x.JAM_PULANG_MIN; }
        UI.toast(r.pesan, 'sukses'); Router.muatUlang();
      }, function (er) { UI.tampilGalat(f, er); });
    };
    Sumber.tabel($('#t-lok', ctx.el), ctx, rows, {
      r: 'lokasi', judul: 'Semua Titik Lokasi Absen', ikon: 'map', tulis: sa, satuan: 'Lokasi', labelHapus: 'nama',
      kolom: [{ k: 'nama', label: 'Nama lokasi', fmt: function (v) { return '<b>' + esc(v) + '</b>'; } }, { k: 'lat', label: 'Latitude', kelas: 'mono' }, { k: 'lng', label: 'Longitude', kelas: 'mono' }, { k: 'radius_m', label: 'Radius (m)', angka: true }, { k: 'aktif', label: 'Aktif', fmt: function (v) { return lencana(v || 'YA'); } }],
      nilaiBaru: { radius_m: Sesi.setting('RADIUS_DEFAULT', 100), aktif: 'YA' },
      bidang: [{ k: 'nama', label: 'Nama lokasi', wajib: true, penuh: true }, { k: 'lat', label: 'Latitude', wajib: true, ph: '-6.1754' }, { k: 'lng', label: 'Longitude', wajib: true, ph: '106.8272' }, { k: 'radius_m', label: 'Radius (meter)', tipe: 'angka', min: 20, max: 2000 },
        { k: 'aktif', label: 'Aktif', tipe: 'pilih', kosong: false, opsi: ['YA', 'TIDAK'] }, { tipe: 'html', html: '<button type="button" class="btn kecil" id="pakai-gps">' + ik('pin', 'k') + ' Isi dari GPS perangkat ini</button>' }]
    });
    ctx.on('click', '[data-cetak-lok]', function (e, b) { var l = qr.find(function (x) { return x.id === b.dataset.cetakLok; }); Cetak.buka('QR Lokasi ' + l.nama, Cetak.kop() + '<div class="tengah" style="margin-top:8mm"><div style="display:inline-block;background:#092c22;color:#f4c135;font:700 10pt Arial,sans-serif;letter-spacing:.12em;padding:2mm 6mm;border-radius:99px">QR PRESENSI PEGAWAI</div><h1 style="font:700 24pt Arial,sans-serif;margin:5mm 0 6mm;color:#092c22">' + esc(l.nama) + '</h1><div style="width:115mm;margin:auto;padding:5mm;border:2px solid #154d3b;border-radius:6mm">' + QR.svg(l.kode, { warna: '#092c22' }) + '</div><p style="font-size:13pt;margin-top:6mm">Pindai melalui menu <b>Absen</b> di aplikasi SIMONIKA Terpadu.</p><p class="mini">Versi QR ' + esc(l.versi) + ' · cetak ulang bila QR dirotasi</p></div>'); });
    ctx.on('click', '[data-rotasi]', function (e, b) { UI.konfirmasi('Rotasi QR lokasi ini? QR yang sudah dicetak <b>tidak berlaku lagi</b>.', { bahaya: true, ok: 'Rotasi' }).then(function (y) { if (y) UI.sibuk(b, TS('lokasi.rotasiQr', { id: b.dataset.rotasi }, ctx)).then(function () { UI.toast('QR lokasi dirotasi. Cetak ulang.', 'sukses'); Router.muatUlang(); }, UI.galat); }); });
  }
};

/* tombol "Isi dari GPS" di formulir lokasi (satu pendengar global) */
document.addEventListener('click', function (e) {
  var b = e.target.closest && e.target.closest('#pakai-gps'); if (!b) return; var f = b.closest('form');
  UI.sibuk(b, Presensi.posisi()).then(function (p) { $('[name=lat]', f).value = p.lat.toFixed(7); $('[name=lng]', f).value = p.lng.toFixed(7); UI.toast('Koordinat terisi (akurasi ' + p.akurasi + ' m).'); }, UI.galat);
});

/* ---------- SCAN QR ---------- */
Router.daftar('scan', {
  judul: 'Scan QR',
  sub: function () { return Sesi.punya('SW') ? 'Presensi KBM dengan QR dinamis di layar guru · absen harian 5 sesi' : 'Absen harian siswa 5 sesi · Datang · Sholat Dhuha · Dhuhur · Ashar · Pulang'; },
  muat: function (q) {
    if (!Sesi.me) return [];
    if (Sesi.me.role === 'SW') return [['hadir.siswa', {}], ['harian.saya', {}]];
    var t = Scan.tabAktif(q);
    if (t === 'rekap') return q.mode === 'bulan' ? [['harian.rekapBulan', { bulan: q.bln || F.hariIni().slice(0, 7) }]] : [['harian.rekap5', { tanggal: q.tgl || F.hariIni() }]];
    var p = {}; if (q.kelas) p.kelas = q.kelas; if (t !== 'Datang') p.sesi = t;
    return [['harian.list', p]];
  },
  render: function (ctx) {
    return muatData(ctx).then(function (h) {
      if (ctx.basi()) return;
      if (Sesi.punya('SW')) return Scan.siswa(ctx, h[0], h[1]);
      var t = Scan.tabAktif(ctx.q);
      if (t === 'rekap') return Scan.rekap(ctx, h[0]);
      Scan.gerbang(ctx, h[0], t);
    });
  }
});
var Scan = {
  /* v1.8 absen harian 5 sesi: daftar sesi & jendela jam dibaca dari Konfigurasi (SESI_ABSEN_SISWA, JAM_*_SISWA) */
  SESI: [['Datang', 'Datang', 'masuk'], ['Dhuha', 'Sholat Dhuha', 'sun'], ['Dhuhur', 'Sholat Dhuhur', 'masjid'], ['Ashar', 'Sholat Ashar', 'masjid'], ['Pulang', 'Pulang', 'logout']],
  BAWAAN: { Dhuha: '06:30-09:30', Dhuhur: '11:45-13:15', Ashar: '15:00-16:15', Pulang: '14:00-18:00' },
  sesiAktif: function () {
    var a = String(Sesi.setting('SESI_ABSEN_SISWA', 'Datang,Dhuha,Dhuhur,Ashar,Pulang')).toLowerCase();
    return Scan.SESI.filter(function (s) { return s[0] === 'Datang' || a.indexOf(s[0].toLowerCase()) >= 0; });
  },
  menit: function (j) { var m = String(j || '').match(/(\d{1,2})[:.](\d{2})/); return m ? (+m[1]) * 60 + (+m[2]) : null; },
  jendela: function (s) {
    if (s === 'Datang') { var jm = Sesi.setting('JAM_MASUK_SISWA', '07:00'); return { mulai: 0, akhir: Scan.menit(jm), teks: 's.d. ' + jm }; }
    var v = String(Sesi.setting('JAM_' + s.toUpperCase() + '_SISWA', Scan.BAWAAN[s])), m = v.match(/(\d{1,2}[:.]\d{2})\s*[-–s.d]+\s*(\d{1,2}[:.]\d{2})/) || Scan.BAWAAN[s].match(/(\d{1,2}:\d{2})-(\d{1,2}:\d{2})/);
    return { mulai: Scan.menit(m[1]), akhir: Scan.menit(m[2]), teks: m[1].replace('.', ':') + '–' + m[2].replace('.', ':') };
  },
  /* sesi yang paling cocok dengan jam sekarang (sama dengan aturan server CC.sesiSekarang) */
  sesiOtomatis: function () {
    var j = Absen.jamKini(), m = Scan.menit(j), aktif = Scan.sesiAktif().map(function (s) { return s[0]; }), pilih = 'Datang';
    aktif.forEach(function (s) { if (s !== 'Datang' && m >= Scan.jendela(s).mulai) pilih = s; });
    if (pilih === 'Pulang' && aktif.indexOf('Ashar') >= 0) { var a = Scan.jendela('Ashar'); if (m >= a.mulai && m <= a.akhir) pilih = 'Ashar'; }
    return pilih;
  },
  tabAktif: function (q) { var t = q.sesi || ''; if (t === 'rekap') return t; return Scan.sesiAktif().some(function (s) { return s[0] === t; }) ? t : Scan.sesiOtomatis(); },
  label: function (s) { var x = Scan.SESI.filter(function (z) { return z[0] === s; })[0]; return x ? x[1] : s; },
  tabBar: function (ctx, aktif) {
    ctx.aksi('tab', function (d) { Router.ke('scan', { sesi: d.v }); });
    var oto = Scan.sesiOtomatis();
    return '<div class="ab-tab" style="margin-bottom:16px">' + UI.tab(Scan.sesiAktif().map(function (s) { return [s[0], s[1], s[2], s[0] === oto ? 'sekarang' : null, 'hijau']; }).concat([['rekap', 'Rekap 5 Sesi', 'chart']]), aktif, 'sesi') + '</div>';
  },
  /* status 5 sesi hari ini untuk siswa / orang tua */
  chip5: function (d) {
    if (!d || !d.sesi) return '';
    return '<div class="kartu"><div class="kartu-kepala"><h3>' + ik('clock') + 'Absen Harian Hari Ini</h3><span class="lencana biru">' + F.tgl(d.tgl, true) + '</span></div><div class="sesi5">' + d.sesi.map(function (s) {
      var st = s.status, w = st === 'Hadir' ? 'hijau' : st === 'Terlambat' ? 'merah' : /izin|sakit|berhalangan/i.test(st) ? 'emas' : 'abu';
      return '<div class="sesi5-i ' + w + '"><b>' + esc(s.label) + '</b><span>' + (s.jam && !/izin|sakit|berhalangan/i.test(st) ? esc(s.jam) : '—') + '</span><small>' + esc(st === 'Belum' ? 'Belum absen' : st) + '</small><em>' + esc(s.jendela) + ' · ' + s.bulan + '× bln ini</em></div>';
    }).join('') + '</div><p class="mini redup" style="margin:10px 0 0">Tunjukkan Kartu QR Pelajar ke petugas pada setiap sesi: datang, sholat dhuha, dhuhur, ashar, dan pulang.</p></div>';
  },
  /* siswa memindai QR sesi KBM di layar guru (dipakai halaman Scan & beranda HP) — dengan notifikasi suara */
  pindaiSesi: function (saatHasil) {
    Suara.buka();
    Pemindai.buka({ judul: 'Pindai QR Sesi KBM', petunjuk: 'Arahkan kamera ke QR di layar guru.', contoh: 'Tempel tautan QR sesi',
      saatKode: function (kode) {
        var x = Presensi.uraiQrSesi(kode); if (!x) { Suara.gagal(); return { ok: false, pesan: 'Bukan QR sesi KBM SIMONIKA.' }; }
        return Presensi.kirimScanSesi(x.s, x.t).then(function (r) { Suara.scanSesi(r); if (saatHasil) saatHasil(r); return { ok: true, pesan: r.pesan, tutup: true }; },
          function (er) { Suara.absenGagal(er.message, 'Presensi gagal. '); throw er; });
      } });
  },
  siswa: function (ctx, d, h5) {
    var t = d.total || {};
    ctx.el.innerHTML = '<div class="grid g84"><div class="kartu tengah" style="padding:28px"><span class="ik-kotak emas" style="width:72px;height:72px;margin:0 auto">' + ik('qr') + '</span><h2 style="margin:14px 0 6px">Presensi Sesi KBM</h2><p class="redup" style="max-width:460px;margin:0 auto 18px">Pindai QR dinamis yang ditampilkan guru di kelas. QR berganti tiap ' + esc(Sesi.setting('QR_SESI_DETIK', 60)) + ' detik, jadi foto QR dari teman tidak berlaku. Pastikan GPS aktif & berada di sekolah.</p>' +
      '<button class="btn emas" style="min-height:54px;font-size:17px;padding:0 28px" data-aksi="pindai">' + ik('camera') + ' Buka Kamera & Pindai</button><div id="hasil-sesi" style="margin-top:16px"></div>' +
      '<div class="mini redup" style="margin-top:14px">Bisa juga memindai langsung dengan kamera bawaan HP — tautan akan membuka aplikasi ini.</div></div>' +
      '<div class="kartu"><div class="kartu-kepala"><h3>' + ik('calendar') + 'Kehadiran KBM Saya</h3></div><div class="baris" style="gap:18px">' + Grafik.cincin(t.persen, { ukuran: 96 }) + '<div class="kolom" style="gap:4px"><span>Hadir <b>' + (t.H || 0) + '</b> · Izin <b>' + (t.I || 0) + '</b> · Sakit <b>' + (t.S || 0) + '</b></span><span>Alpa <b style="color:var(--merah)">' + (t.A || 0) + '</b> dari ' + (t.sesi || 0) + ' sesi</span><span class="kecil redup">Datang sekolah ' + (t.datang || 0) + '× · terlambat ' + (t.terlambat || 0) + '×</span></div></div>' +
      '<hr class="pemisah"><a class="btn blok" href="#/profil-saya">' + ik('idcard', 'k') + ' Tampilkan Kartu QR Saya</a></div></div>' + (h5 ? '<div style="margin-top:18px">' + Scan.chip5(h5) + '</div>' : '');
    ctx.aksi('pindai', function () {
      Scan.pindaiSesi(function (r) { var e = $('#hasil-sesi', ctx.el); if (e) e.innerHTML = '<div class="hasil-scan ok">' + ik('checkCircle') + '<div class="tebal">' + esc(r.pesan) + '</div></div>'; });
    });
  },
  gerbang: function (ctx, rows, sesi) {
    var n = { datang: 0, telat: 0, belum: 0, udzur: 0 }, lbl = Scan.label(sesi), j = Scan.jendela(sesi), datang = sesi === 'Datang';
    rows.forEach(function (r) { if (/belum/i.test(r.status)) n.belum++; else if (/izin|sakit|berhalangan/i.test(r.status)) n.udzur++; else { n.datang++; if (/terlambat/i.test(r.status)) n.telat++; } });
    var manual = Sesi.punya('SA TU'), izin = Sesi.punya('SA TU GR'), kini = Scan.menit(Absen.jamKini()), belumBuka = !datang && kini < j.mulai;
    ctx.el.innerHTML = Scan.tabBar(ctx, sesi) + '<div class="grid g84"><div class="kartu"><div class="kartu-kepala"><h3>' + ik(datang ? 'qr' : (Scan.SESI.filter(function (s) { return s[0] === sesi; })[0] || [])[2] || 'qr') + 'Absen ' + esc(lbl) + '</h3><span class="lencana biru"><span class="titik-live"></span> ' + F.tgl(F.hariIni(), true) + '</span></div>' +
      '<p class="redup" style="margin-top:0">Pindai <b>Kartu QR Pelajar</b> di gerbang / masjid / kelas. ' + (datang ? 'Jam masuk siswa: <b>' + esc(Sesi.setting('JAM_MASUK_SISWA', '07:00')) + '</b>. Siswa yang tidak datang dapat dikirimi notifikasi WA ke orang tua.' : 'Jendela absen <b>' + esc(j.teks) + ' WIB</b>; setelah batas tercatat <b>Terlambat</b>.') + ' Siswa absen 5 kali sehari: datang, dhuha, dhuhur, ashar, pulang.</p>' +
      (belumBuka ? '<div class="info" style="margin-bottom:12px">' + ik('clock') + '<span>Absen ' + esc(lbl) + ' baru dibuka pukul <b>' + esc(j.teks.split('–')[0]) + '</b>. Scan sebelum jam itu akan ditolak server.</span></div>' : '') +
      '<div class="baris"><button class="btn emas" style="min-height:50px" data-aksi="pindai">' + ik('camera') + ' Mulai Scan Kartu · ' + esc(lbl) + '</button>' + (manual ? '<button class="btn" data-aksi="manual">' + ik('edit', 'k') + ' Catat manual (NIS)</button>' : '') + (izin ? '<button class="btn" data-aksi="udzur">' + ik('file', 'k') + ' Izin / Sakit' + (datang || sesi === 'Pulang' ? '' : ' / Berhalangan') + '</button>' : '') + (Router.boleh('absen') ? '<a class="btn hantu" href="#/absen">' + ik('pin', 'k') + ' Absen saya</a>' : '') + '</div><div id="hasil-gerbang" style="margin-top:14px"></div></div>' +
      '<div class="grid g2" style="align-content:start">' + kpi({ t: 'Sudah Absen', n: n.datang, ikon: 'checkCircle' }) + kpi({ t: 'Terlambat', n: n.telat, ikon: 'clock', warna: 'merah' }) + kpi({ t: 'Belum Absen', n: n.belum, k: n.udzur ? 'izin/sakit/berhalangan ' + n.udzur : '', ikon: 'alert', warna: 'emas' }) + kpi({ t: 'Persentase', n: F.persen(rows.length - n.udzur > 0 ? n.datang / (rows.length - n.udzur) * 100 : 0), ikon: 'chart', warna: 'biru' }) + '</div></div><div id="t-harian" style="margin-top:18px"></div>';
    Tabel.buat($('#t-harian', ctx.el), {
      judul: 'Daftar Absen ' + lbl + ' Hari Ini', ikon: 'users', data: rows, st: ctx.st['harian' + sesi] = ctx.st['harian' + sesi] || {}, kunci: 'NIS', ekspor: { nama: 'Absen ' + lbl + ' Siswa ' + F.hariIni() }, urutAwal: ['jam', -1],
      kolom: [{ k: 'nama', label: 'Siswa', fmt: function (v, r) { return '<div class="sel-orang">' + avatar(v) + '<div><b>' + esc(v) + '</b><small>NIS ' + esc(r.NIS) + '</small></div></div>'; } }, { k: 'kelas', label: 'Kelas' }, { k: 'jam', label: datang ? 'Jam datang' : 'Jam absen', fmt: F.jam }, { k: 'status', label: 'Status', fmt: function (v) { return lencana(v, /belum/i.test(v) ? 'emas' : /izin|sakit|berhalangan/i.test(v) ? 'biru' : ''); } }],
      filter: [{ k: 'kelas', label: 'Kelas' }, { k: 'status', label: 'Status' }]
    });
    var tampil = function (r, gagal) { var e = $('#hasil-gerbang', ctx.el); if (e) e.innerHTML = '<div class="hasil-scan ' + (gagal ? 'gagal' : 'ok') + '">' + ik(gagal ? 'xCircle' : r.duplikat ? 'info' : 'checkCircle') + '<div class="tebal">' + esc(gagal ? r : r.pesan) + '</div></div>'; };
    var berubah = false, isi = function (x) { if (!datang) x.sesi = sesi; return x; };
    ctx.aksi('pindai', function () {
      Suara.buka();
      Pemindai.buka({ judul: 'Scan Kartu QR · ' + lbl, petunjuk: 'Pindai kartu satu per satu. Jeda otomatis 3 detik untuk kartu yang sama.', contoh: 'SMNS.… atau NIS',
        saatKode: function (kode) { return T('harian.scan', isi(/^SMNS\./.test(kode) ? { kode: kode } : { NIS: kode })).then(function (r) { berubah = true; tampil(r); Suara.scanGerbang(r); return { ok: !r.duplikat, pesan: r.pesan, sub: r.siswa ? r.siswa.kelas : '' }; }, function (er) { Suara.gagal(); throw er; }); },
        saatTutup: function () { if (berubah) Router.muatUlang(); } });
    });
    ctx.aksi('manual', function () {
      UI.konfirmasi('Catat absen <b>' + esc(lbl) + '</b> siswa secara manual.', { judul: 'Catat Manual', ok: 'Catat', input: { label: 'NIS siswa', wajib: true } }).then(function (nis) {
        if (nis) TS('harian.scan', isi({ NIS: nis }), ctx).then(function (r) { tampil(r); Suara.scanGerbang(r); UI.toast(r.pesan, 'sukses'); Router.muatUlang(); }, function (er) { Suara.gagal(); tampil(er.message, true); });
      });
    });
    ctx.aksi('udzur', function () {
      var belum = rows.filter(function (r) { return /belum/i.test(r.status); });
      UI.formModal({ judul: 'Izin / Sakit · ' + lbl, tombol: 'Catat', bidang: [
        { k: 'NIS', label: 'Siswa (belum absen)', tipe: 'pilih', wajib: true, penuh: true, opsi: belum.map(function (r) { return [r.NIS, r.nama + ' · ' + r.kelas]; }) },
        { k: 'status', label: 'Keterangan', tipe: 'pilih', wajib: true, kosong: false, opsi: ['Izin', 'Sakit'].concat(datang || sesi === 'Pulang' ? [] : ['Berhalangan']) },
        { k: 'keterangan', label: 'Catatan', ph: 'mis. surat dari orang tua / sedang haid' }],
        simpan: function (d) { d.sesi = sesi; return T('harian.tandai', d); }, sukses: 'Tercatat.' });
    });
  },
  /* Rekap 5 sesi: harian (matriks siswa × sesi) atau bulanan (% per sesi) — ekspor Excel lewat tabel */
  rekap: function (ctx, d) {
    var q = ctx.q, bulanan = q.mode === 'bulan', sesi = d.sesi || [];
    var warna = { Datang: '#1B5E3F', Dhuha: '#F2A81D', Dhuhur: '#2563EB', Ashar: '#7C3AED', Pulang: '#0F766E' };
    var form = '<div class="kartu rapat" style="padding:14px 18px;margin-bottom:16px"><form class="baris" id="f-rk5"><div class="tab" style="margin:0"><button type="button" data-aksi="mode" data-v="hari" class="' + (bulanan ? '' : 'on') + '">' + ik('calendar', 'k') + 'Harian</button><button type="button" data-aksi="mode" data-v="bulan" class="' + (bulanan ? 'on' : '') + '">' + ik('chart', 'k') + 'Bulanan</button></div>' +
      (bulanan ? '<input type="month" class="masukan" name="bln" value="' + esc(d.bulan) + '" style="width:auto">' : '<input type="date" class="masukan" name="tgl" value="' + esc(d.tanggal) + '" max="' + F.hariIni() + '" style="width:auto">') + '<button class="btn kecil">' + ik('filter', 'k') + ' Tampilkan</button></form></div>';
    ctx.aksi('mode', function (x) { Router.ke('scan', { sesi: 'rekap', mode: x.v === 'bulan' ? 'bulan' : '' }); });
    var chip = function (v, st) {
      if (!st || st === 'Belum') return '<span class="redup">—</span>';
      if (/izin|sakit|berhalangan/i.test(st)) return lencana(st, 'biru');
      return '<b style="color:' + (st === 'Terlambat' ? 'var(--merah)' : 'var(--hijau-teks)') + '">' + esc(v) + '</b>';
    };
    if (!bulanan) {
      var rg = d.ringkas || {};
      ctx.el.innerHTML = Scan.tabBar(ctx, 'rekap') + form + '<div class="grid g5" style="margin-bottom:16px">' + sesi.map(function (s) { var r = rg[s.id] || {}, dasar = d.total - (r.udzur || 0); return kpi({ t: s.label, n: F.persen(dasar > 0 ? (r.hadir || 0) / dasar * 100 : 0), k: (r.hadir || 0) + ' hadir · ' + (r.terlambat || 0) + ' telat · ' + (r.belum || 0) + ' belum', ikon: (Scan.SESI.filter(function (z) { return z[0] === s.id; })[0] || [])[2] || 'clock', warna: s.id === 'Datang' ? '' : s.id === 'Pulang' ? 'biru' : 'emas' }); }).join('') + '</div><div id="t-rk5"></div>';
      Tabel.buat($('#t-rk5', ctx.el), {
        judul: 'Rekap Absen 5 Sesi · ' + d.label, ikon: 'clipboard', data: d.baris, kunci: 'NIS', st: ctx.st.rk5 = ctx.st.rk5 || {}, ekspor: { nama: 'Rekap Absen 5 Sesi ' + d.tanggal },
        kolom: [{ k: 'nama', label: 'Siswa', fmt: function (v, r) { return '<div class="sel-orang">' + avatar(v) + '<div><b>' + esc(v) + '</b><small>NIS ' + esc(r.NIS) + '</small></div></div>'; } }, { k: 'kelas', label: 'Kelas' }]
          .concat(sesi.map(function (s) { return { k: s.id, label: s.label.replace('Sholat ', ''), fmt: function (v, r) { return chip(v, r[s.id + '_st']); }, ekspor: function (r) { return r[s.id] || (r[s.id + '_st'] === 'Belum' ? '-' : r[s.id + '_st']); } }; }))
          .concat([{ k: 'lengkap', label: 'Lengkap', angka: true, fmt: function (v) { return '<b style="color:' + (v >= sesi.length ? 'var(--hijau-teks)' : v ? 'var(--emas-teks, #8a5a00)' : 'var(--merah)') + '">' + v + '/' + sesi.length + '</b>'; } }]),
        filter: [{ k: 'kelas', label: 'Kelas' }]
      });
    } else {
      var p = function (v) { return v == null ? '<span class="redup">—</span>' : '<b style="color:' + (v < 75 ? 'var(--merah)' : v < 90 ? '#b7791f' : 'var(--hijau-teks)') + '">' + v + '%</b>'; };
      var rata = sesi.map(function (s) { var a = d.kelas.filter(function (k) { return k[s.id] != null; }); return { l: s.label, v: a.length ? Math.round(a.reduce(function (t, k) { return t + k[s.id]; }, 0) / a.length) : 0, w: warna[s.id] }; });
      ctx.el.innerHTML = Scan.tabBar(ctx, 'rekap') + form + '<div class="grid g84"><div id="t-rk5k"></div>' + kartu('Rata-rata Kehadiran per Sesi · ' + d.label, Grafik.horizontal(rata, { maks: 100, fmt: function (v) { return v + '%'; } }) + '<p class="mini redup" style="margin:10px 0 0">Dasar hitung: ' + d.efektif + ' hari efektif KBM dikurangi izin/sakit/berhalangan.</p>', { ikon: 'chart' }) + '</div><div id="t-rk5s" style="margin-top:18px"></div>';
      Tabel.buat($('#t-rk5k', ctx.el), {
        judul: 'Per Kelas · ' + d.label, ikon: 'building', data: d.kelas, kunci: 'id_kelas', st: ctx.st.rk5k = ctx.st.rk5k || {}, cari: false, ekspor: { nama: 'Rekap 5 Sesi per Kelas ' + d.bulan },
        kolom: [{ k: 'kelas', label: 'Kelas', fmt: function (v) { return '<b>' + esc(v) + '</b>'; } }, { k: 'siswa', label: 'Siswa', angka: true }].concat(sesi.map(function (s) { return { k: s.id, label: s.label.replace('Sholat ', ''), angka: true, fmt: p }; }))
      });
      Tabel.buat($('#t-rk5s', ctx.el), {
        judul: 'Per Siswa · ' + d.label, ikon: 'users', data: d.baris, kunci: 'NIS', st: ctx.st.rk5s = ctx.st.rk5s || {}, ekspor: { nama: 'Rekap 5 Sesi per Siswa ' + d.bulan },
        kolom: [{ k: 'nama', label: 'Siswa', fmt: function (v, r) { return '<b>' + esc(v) + '</b><div class="mini redup">NIS ' + esc(r.NIS) + '</div>'; } }, { k: 'kelas', label: 'Kelas' }]
          .concat(sesi.map(function (s) { return { k: s.id + '_p', label: s.label.replace('Sholat ', ''), angka: true, fmt: function (v, r) { return p(v) + '<div class="mini redup">' + r[s.id] + '×' + (r[s.id + '_t'] ? ' · telat ' + r[s.id + '_t'] : '') + (r[s.id + '_u'] ? ' · udzur ' + r[s.id + '_u'] : '') + '</div>'; }, ekspor: function (r) { return r[s.id + '_p'] == null ? '' : r[s.id + '_p']; } }; }))
          .concat([{ k: 'rata', label: 'Rata-rata', angka: true, fmt: p }]),
        filter: [{ k: 'kelas', label: 'Kelas' }]
      });
    }
    $('#f-rk5', ctx.el).onsubmit = function (e) { e.preventDefault(); var v = UI.bacaForm(this); Router.ke('scan', bulanan ? { sesi: 'rekap', mode: 'bulan', bln: v.bln } : { sesi: 'rekap', tgl: v.tgl }); };
  }
};

/* ---------- PRESENSI SISWA KBM ---------- */
Router.daftar('presensi-siswa', {
  judul: 'Presensi Siswa KBM', kerangka: 'tabel',
  sub: function (q) { return q.tab === 'dispensasi' ? 'Dispensasi: izin sakit & izin lain yang diketahui orang tua/wali' : ''; },
  muat: function (q) {
    var r = Sesi.me ? Sesi.me.role : '';
    if (q.tab === 'dispensasi') return Dispensasi.muat(q);                                            // v1.9
    if (r === 'SW' || r === 'OT') return [['hadir.siswa', q.NIS ? { NIS: q.NIS } : {}], ['harian.saya', q.NIS ? { NIS: q.NIS } : {}]];
    var a = [['hadir.kelas', q.bulan ? { bulan: q.bulan } : {}]];
    if (q.kelas) a.push(['res.list', { r: 'siswa', f: { kelas: q.kelas } }]);
    return a;
  },
  render: function (ctx) {
    return muatData(ctx).then(function (h) {
      if (ctx.basi()) return;
      if (ctx.q.tab === 'dispensasi') return Dispensasi.render(ctx, h[0]);
      ctx.nanti(function () { ctx.el.insertAdjacentHTML('afterbegin', Dispensasi.tabs('')); }); Dispensasi.pasangTab(ctx);
      if (Sesi.punya('SW OT')) { PresensiSiswa.pribadi(ctx, h[0]); if (h[1]) ctx.el.insertAdjacentHTML('beforeend', '<div style="margin-top:18px">' + Scan.chip5(h[1]) + '</div>'); return; }
      PresensiSiswa.kelas(ctx, h[0], h[1]);
    });
  }
});
var PresensiSiswa = {
  pribadi: function (ctx, d, dalamModal) {
    var t = d.total, anak = Sesi.me.role === 'OT' ? (Sesi.me.anak || []) : [];
    var s = (anak.length > 1 && !dalamModal ? '<div class="baris" style="margin-bottom:14px">' + anak.map(function (a) { return '<button class="chip' + (a.nis === d.siswa.NIS ? ' on' : '') + '" onclick="Router.ke(\'presensi-siswa\',{NIS:\'' + esc(a.nis) + '\'})">' + esc(a.nama) + '</button>'; }).join('') + '</div>' : '') +
      '<div class="grid g4">' + kpi({ t: 'Persentase Hadir', n: F.persen(t.persen), k: d.siswa.nama + ' · ' + d.siswa.kelas, ikon: 'checkCircle', warna: t.persen < 80 ? 'merah' : '' }) + kpi({ t: 'Hadir', n: t.H, k: 'dari ' + t.sesi + ' sesi KBM', ikon: 'calendar', warna: 'biru' }) + kpi({ t: 'Izin / Sakit', n: (t.I + t.S), k: 'I ' + t.I + ' · S ' + t.S, ikon: 'file', warna: 'emas' }) + kpi({ t: 'Alpa', n: t.A, k: 'datang ' + t.datang + '× · terlambat ' + t.terlambat + '×', ikon: 'xCircle', warna: t.A ? 'merah' : 'ungu' }) + '</div>' +
      '<div class="grid g2" style="margin-top:18px">' + kartu('Kehadiran per Mapel', Grafik.horizontal(d.mapel.map(function (m) { return { l: m.mapel, v: m.persen, w: m.persen < 75 ? '#c5221f' : m.persen < 90 ? '#F2A81D' : '#1B5E3F' }; }), { maks: 100, fmt: function (v) { return v + '%'; } }), { ikon: 'book' }) +
      kartu('Rekap per Bulan', '<table class="t"><thead><tr><th>Bulan</th><th class="angka">H</th><th class="angka">I</th><th class="angka">S</th><th class="angka">A</th><th class="angka">Sesi</th></tr></thead><tbody>' + d.bulan.map(function (b) { return '<tr><td>' + esc(b.label) + '</td><td class="angka">' + b.H + '</td><td class="angka">' + b.I + '</td><td class="angka">' + b.S + '</td><td class="angka" style="color:var(--merah)">' + b.A + '</td><td class="angka">' + b.sesi + '</td></tr>'; }).join('') + '</tbody></table>', { ikon: 'calendar' }) + '</div>';
    if (dalamModal) return s; ctx.el.innerHTML = s;
  },
  kelas: function (ctx, kelas, siswa) {
    var q = ctx.q, bulan = q.bulan || F.hariIni().slice(0, 7);
    ctx.el.innerHTML = '<div class="kartu rapat" style="padding:14px 18px;margin-bottom:16px"><form class="baris" id="f-bln"><label class="kecil redup">Bulan</label><input type="month" class="masukan" name="bulan" value="' + esc(bulan) + '" style="width:auto"><button class="btn kecil">' + ik('filter', 'k') + ' Tampilkan</button>' + (q.kelas ? '<a class="btn kecil hantu" href="#/presensi-siswa' + (q.bulan ? '?bulan=' + q.bulan : '') + '">' + ik('arrowL', 'k') + ' Semua kelas</a>' : '') + '</form></div>' +
      '<div class="grid g84"><div id="t-kelas"></div>' + kartu('Persentase Hadir per Kelas', Grafik.batang(kelas.map(function (k) { return { l: k.kelas, v: k.persen, w: k.persen < 80 ? '#c5221f' : k.persen < 90 ? '#F2A81D' : '#1B5E3F' }; }), { maks: 100, fmt: function (v) { return v + '%'; } }), { ikon: 'chart' }) + '</div><div id="t-siswa" style="margin-top:18px"></div>';
    $('#f-bln', ctx.el).onsubmit = function (e) { e.preventDefault(); Router.ke('presensi-siswa', { bulan: UI.bacaForm(this).bulan, kelas: q.kelas }); };
    Tabel.buat($('#t-kelas', ctx.el), {
      judul: 'Rekap Presensi KBM · ' + F.bulan(bulan), ikon: 'calendar', data: kelas, kunci: 'id_kelas', st: ctx.st.kls = ctx.st.kls || {}, cari: false, ekspor: { nama: 'Rekap Presensi Kelas ' + bulan }, perHalaman: 30,
      kolom: [{ k: 'kelas', label: 'Kelas', fmt: function (v) { return '<b>' + esc(v) + '</b>'; } }, { k: 'H', label: 'Hadir', angka: true }, { k: 'I', label: 'Izin', angka: true }, { k: 'S', label: 'Sakit', angka: true }, { k: 'A', label: 'Alpa', angka: true }, { k: 'sesi', label: 'Total', angka: true },
        { k: 'persen', label: '% Hadir', angka: true, fmt: function (v) { return '<b style="color:' + (v < 80 ? 'var(--merah)' : 'var(--hijau-teks)') + '">' + v + '%</b>'; } }],
      klik: function (r) { Router.ke('presensi-siswa', { bulan: q.bulan, kelas: r.id_kelas }); }
    });
    if (siswa) Tabel.buat($('#t-siswa', ctx.el), {
      judul: 'Siswa Kelas ' + ((kelas.find(function (k) { return k.id_kelas === q.kelas; }) || {}).kelas || q.kelas) + ' — klik untuk detail', ikon: 'users', data: siswa, kunci: 'NIS', st: ctx.st['s' + q.kelas] = ctx.st['s' + q.kelas] || {}, ekspor: { nama: 'Siswa ' + q.kelas },
      kolom: [{ k: 'nama', label: 'Nama', fmt: function (v, r) { return '<div class="sel-orang">' + avatar(v, r.foto_id) + '<div><b>' + esc(v) + '</b><small>NIS ' + esc(r.NIS) + '</small></div></div>'; } }, { k: 'jenis_kelamin', label: 'L/P' }, { k: 'nama_ortu', label: 'Orang tua' }],
      klik: function (r) { PresensiSiswa.detail(r.NIS, r.nama); }
    });
    else $('#t-siswa', ctx.el).innerHTML = '<div class="info">' + ik('info') + '<span>Klik baris kelas untuk melihat daftar siswa dan detail kehadiran per mapel.</span></div>';
  },
  detail: function (nis, nama) {
    var m = UI.modal({ judul: 'Kehadiran · ' + nama, lebar: 'lebar', isi: '<div class="tengah" style="padding:30px"><span class="putar"></span></div>' });
    Q('hadir.siswa', { NIS: nis }).then(function (d) { m.isi.innerHTML = PresensiSiswa.pribadi(null, d, true); }, function (er) { m.isi.innerHTML = kosong(er.message, 'alert'); });
  }
};

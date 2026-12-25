/* =====================================================================
 * SIMONIKA — Tampilan HP (lebar ≤ 720 px), v1.4
 * Beranda bergaya aplikasi: kepala profil (avatar, nama, peran, versi,
 * lonceng pengumuman) · kartu presensi dengan tombol bundar "Ketuk untuk
 * presensi" · jam masuk/pulang · ubin menu 4 kolom + "Lainnya".
 * Desain diadaptasi dari referensi pengguna; warna, ikon & menu memakai
 * tema SIMONIKA (hijau #0A2E22/#0F3D2E, emas #F2A81D, krem).
 * Desktop (> 720 px) tetap memakai dashboard biasa.
 * ===================================================================== */
var HP = {
  mq: window.matchMedia ? window.matchMedia('(max-width: 720px)') : null,
  cocok: function () { return !!(this.mq && this.mq.matches); },
  /* label pendek untuk ubin (nama menu lengkap terlalu panjang di HP) */
  LABEL: {
    absen: 'Absen', scan: 'Scan QR', ekinerja: 'E-Kinerja', jurnal: 'Jurnal KBM', 'kelas-belajar': 'Kelas Belajar', 'kendali-mutu': 'Kendali Mutu',
    'data-siswa': 'Data Siswa', 'presensi-siswa': 'Presensi Siswa', asesmen: 'Asesmen & CBT', 'rekap-kbm': 'Rekap KBM', disiplin: 'Disiplin & SP',
    bullying: 'Anti-Bullying', konseling: 'Konseling BK', alquranku: "Al-Qur'an", inovasi: 'Inovasi Guru', berkasku: 'Berkasku', infak: 'Infak',
    'data-pegawai': 'Data Pegawai', 'kelas-mapel': 'Kelas & Mapel', pengumuman: 'Pengumuman', birthday: 'Ulang Tahun', notifikasi: 'Notifikasi WA',
    'profil-lembaga': 'Profil Sekolah', 'profil-saya': 'Kartu ID', akun: 'Akun & Log', pengaturan: 'Pengaturan', reset: 'Reset Data', cs: 'Menyapa'
  },
  PRIORITAS: ['absen', 'jurnal', 'scan', 'presensi-siswa', 'ekinerja', 'asesmen', 'kelas-belajar', 'alquranku', 'data-siswa', 'disiplin', 'infak', 'rekap-kbm',
    'berkasku', 'bullying', 'konseling', 'pengumuman', 'kendali-mutu', 'inovasi', 'data-pegawai', 'birthday', 'notifikasi', 'kelas-mapel', 'profil-lembaga', 'akun', 'pengaturan', 'reset'],
  WARNA: ['hijau', 'emas', 'hijau', 'emas'],

  /* ---------- lonceng: pengumuman yang belum dilihat ---------- */
  pengumumanBaru: function () {
    var p = (Sesi.boot && Sesi.boot.pengumuman) || [], lihat = ''; try { lihat = localStorage.getItem('simonika_peng_lihat_' + Sesi.uid) || ''; } catch (e) { }
    return p.filter(function (x) { return String(x.tanggal || x.dibuat || '') > lihat; }).length;
  },
  tandaiPengumuman: function () {
    var p = (Sesi.boot && Sesi.boot.pengumuman) || [], t = p.reduce(function (a, x) { var v = String(x.tanggal || x.dibuat || ''); return v > a ? v : a; }, '');
    try { if (t) localStorage.setItem('simonika_peng_lihat_' + Sesi.uid, t); } catch (e) { }
  },

  /* ---------- kepala profil ---------- */
  kepala: function (me, o) {
    o = o || {};
    var baru = HP.pengumumanBaru(), versi = 'v' + (API.versiServer || HalamanMasuk.versi());
    return '<header class="hpb-kepala"><span class="hpb-hiasan" aria-hidden="true">' + ik('masjid') + '</span>' +
      '<a class="hpb-profil" href="#/profil-saya" aria-label="Profil saya">' + avatar(o.nama || me.nama, o.foto || me.foto, 'sedang') + '</a>' +
      '<div class="hpb-nama"><small>' + esc(salamWaktu(Absen.jamKini())) + ',</small><b>' + esc(o.nama || me.nama) + '</b><span>' + esc(o.peran || me.badge || me.peranLabel) + '</span></div>' +
      '<div class="hpb-kanan"><span class="hpb-versi">' + esc(versi) + '</span><a class="hpb-lonceng" href="#/pengumuman" aria-label="Pengumuman' + (baru ? ' (' + baru + ' baru)' : '') + '">' + ik('bell') + (baru ? '<i class="titik"></i>' : '') + '</a></div></header>';
  },

  /* ---------- ubin menu: 7 menu sesuai peran + Lainnya ---------- */
  ubin: function (kecuali) {
    var b = Sesi.boot, badge = b.badge || {}, ada = {}; (b.menu || []).forEach(function (m) { ada[m.id] = m; });
    var pilih = HP.PRIORITAS.filter(function (id) { return ada[id] && kecuali.indexOf(id) < 0; }).slice(0, 7);
    var it = pilih.map(function (id, i) {
      var m = ada[id], v = m.badge ? badge[m.badge] : 0;
      if (m.badge === 'quran' && badge.quranTag) v = '!';
      return '<a class="hpb-ubin-item" href="#/' + id + '"><span class="hpb-ubin-ik ' + HP.WARNA[i % 4] + '">' + ik(m.ikon) + (v ? '<i class="hpb-badge">' + esc(v) + '</i>' : '') + '</span><span class="hpb-ubin-lbl">' + esc(HP.LABEL[id] || m.label) + '</span></a>';
    }).join('');
    return '<nav class="hpb-ubin" aria-label="Menu cepat">' + it + '<a class="hpb-ubin-item" href="#/menu"><span class="hpb-ubin-ik lain">' + ik('more') + '</span><span class="hpb-ubin-lbl">Lainnya</span></a></nav>';
  },

  /* ---------- kartu presensi (pegawai) ---------- */
  kartuPegawai: function (st) {
    var r = st.rekaman, lok = st.lokasi[0], masuk = r && r.jam_masuk, pulang = r && r.jam_pulang, izin = r && /izin|sakit|dinas/i.test(r.status);
    var tahap = !st.punyaNIP ? 'nip' : izin ? 'izin' : !masuk ? 'masuk' : !pulang ? 'pulang' : 'selesai';
    var awalPulang = tahap === 'pulang' && Absen.jamKini() < st.jamPulangMin;
    var tombol = {
      masuk: ['finger', 'Ketuk untuk', 'Absen Masuk'], pulang: ['finger', 'Ketuk untuk', 'Absen Pulang'], selesai: ['checkCircle', 'Presensi', 'Selesai'],
      izin: ['file', 'Hari ini', r ? r.status : 'Izin'], nip: ['alert', 'Akun belum', 'Terhubung NIP']
    }[tahap];
    var detik = function (j) { j = String(j || ''); return j ? (j.length === 5 ? j + ':00' : j.slice(0, 8)) : '--:--:--'; };
    var chip = function (jam, kls) { return '<span class="hpb-chip ' + (jam ? kls : 'merah') + '">' + detik(jam) + '</span>'; };
    return '<section class="hpb-kartu" aria-label="Presensi hari ini">' +
      '<div class="hpb-lok"><div class="isi-lebar"><small>Lokasi presensi</small><b>' + esc(lok ? lok.nama : 'Lokasi sekolah belum diatur') + '</b></div><span class="hpb-jamlive" id="hpb-jam">' + esc(String(st.jam || '').slice(0, 5)) + '</span></div>' +
      '<div class="hpb-meta"><span>' + '<i class="hpb-titik abu" id="hpb-titik"></i>Jarak: <button type="button" class="hpb-jarak" data-aksi="hp-jarak" id="hpb-jarak">' + (lok ? 'ketuk untuk cek' : '–') + '</button></span>' +
      '<span>Skema: <b>' + (st.wajibQr ? 'QR Lokasi + GPS' : 'GPS radius ' + esc(lok ? lok.radius : '–') + ' m') + '</b></span></div>' +
      (st.libur && !st.libur.kerja ? '<div class="hpb-libur">' + ik('calendar', 'k') + ' Hari ini ' + esc(st.libur.nama || 'libur') + ' — presensi tetap bisa direkam bila bertugas.</div>' : '') +
      '<div class="hpb-tombol-bungkus"><button type="button" class="hpb-tombol t-' + tahap + (awalPulang ? ' belum-jam' : '') + '" data-aksi="hp-absen"' + (/selesai|izin|nip/.test(tahap) ? ' disabled' : '') + '>' +
      '<span class="hpb-tombol-ik">' + ik(tombol[0]) + '</span><small>' + esc(tombol[1]) + '</small><b>' + esc(tombol[2]) + '</b></button></div>' +
      (awalPulang ? '<div class="hpb-catatan">Absen pulang terbuka mulai ' + esc(st.jamPulangMin) + ' WIB</div>' : '') +
      '<div class="hpb-jam"><div><b>' + detik(st.jamMasuk) + '</b><small>Masuk sekolah</small>' + chip(masuk, r && r.status === 'Terlambat' ? 'emas' : 'hijau') + '</div>' +
      '<div><b>' + detik(st.jamPulangMin) + '</b><small>Pulang sekolah</small>' + chip(pulang, 'hijau') + '</div></div>' +
      '<a class="hpb-riwayat" href="#/absen">Lihat riwayat presensi ' + ik('arrowR', 'k') + '</a>' +
      (tahap === 'masuk' ? '<a class="hpb-izin" href="#/absen?tab=izin">Tidak hadir? Ajukan izin / sakit / dinas luar</a>' : '') + '</section>';
  },

  /* ---------- kartu ringkas (eksekutif tanpa NIP, siswa, orang tua) ---------- */
  kartuUmum: function (o) {
    return '<section class="hpb-kartu" aria-label="' + esc(o.judul) + '">' +
      '<div class="hpb-lok"><div class="isi-lebar"><small>' + esc(o.judul) + '</small><b>' + esc(o.nama) + '</b></div>' + (o.jam ? '<span class="hpb-jamlive" id="hpb-jam">' + esc(o.jam) + '</span>' : '') + '</div>' +
      '<div class="hpb-meta">' + o.meta.map(function (m) { return '<span>' + (m[2] ? '<i class="hpb-titik ' + m[2] + '"></i>' : '') + esc(m[0]) + ': <b>' + esc(m[1]) + '</b></span>'; }).join('') + '</div>' + (o.atas || '') +
      '<div class="hpb-tombol-bungkus"><button type="button" class="hpb-tombol t-masuk" data-aksi="' + esc(o.aksi) + '"><span class="hpb-tombol-ik">' + ik(o.ikon) + '</span><small>Ketuk untuk</small><b>' + esc(o.tombol) + '</b></button></div>' +
      '<div class="hpb-jam">' + o.kolom.map(function (k) { return '<div><b>' + esc(k[0]) + '</b><small>' + esc(k[1]) + '</small><span class="hpb-chip ' + (k[3] || 'hijau') + '">' + esc(k[2]) + '</span></div>'; }).join('') + '</div>' +
      '<a class="hpb-riwayat" href="' + esc(o.link[0]) + '">' + esc(o.link[1]) + ' ' + ik('arrowR', 'k') + '</a></section>';
  },

  /* ---------- rakit beranda ---------- */
  beranda: function (d, st, me) {
    var sk = (Sesi.boot.sekolah || {}).nama || 'Sekolah', navBawah = Shell.navBawahIds ? Shell.navBawahIds() : [];
    var kepala, kartu;
    if (d.peran === 'SW' || d.peran === 'OT') {
      var a = d.aspek || { kehadiran: {}, disiplin: {}, quran: {} }, sw = d.siswa || {}, ortu = d.peran === 'OT';
      kepala = HP.kepala(me, ortu ? { peran: 'Orang tua · ' + (sw.nama || '') } : { foto: sw.foto || me.foto, peran: 'Siswa · Kelas ' + (sw.kelas || me.kelas || '') });
      var pilihAnak = ortu && (d.anak || []).length > 1 ? '<div class="hpb-anak">' + d.anak.map(function (x) { return '<button type="button" class="chip' + (x.NIS === sw.NIS ? ' on' : '') + '" data-aksi="anak" data-nis="' + esc(x.NIS) + '">' + esc(x.nama) + '</button>'; }).join('') + '</div>' : '';
      var hadir = a.kehadiran || {}, dis = a.disiplin || {};
      kartu = ortu ? HP.kartuUmum({ judul: 'Presensi ananda', nama: (sw.nama || '–') + ' · ' + (sw.kelas || ''), atas: pilihAnak, aksi: 'hp-presensi-anak', ikon: 'calendar', tombol: 'Lihat Presensi',
        meta: [['Kehadiran KBM', F.persen(hadir.persen || 0), (hadir.persen || 0) < 80 ? 'merah' : 'hijau'], ['Alpa', (hadir.A || 0) + ' sesi']],
        kolom: [['Infak', 'Tagihan aktif', d.tagihan ? d.tagihan + ' tagihan' : 'Lunas', d.tagihan ? 'merah' : 'hijau'], ['Disiplin', 'Poin pelanggaran', (dis.poin || 0) + ' / ' + (dis.batas || 0), (dis.poin || 0) >= (dis.batas || 1) ? 'merah' : 'hijau']],
        link: ['#/presensi-siswa?NIS=' + encodeURIComponent(sw.NIS || ''), 'Lihat riwayat presensi'] })
        : HP.kartuUmum({ judul: 'Presensi KBM', nama: sk, jam: Absen.jamKini(), aksi: 'hp-scan', ikon: 'qr', tombol: 'Scan QR',
          meta: [['Kehadiran', F.persen(hadir.persen || 0), (hadir.persen || 0) < 80 ? 'merah' : 'hijau'], ['Skema', 'QR sesi + GPS']],
          kolom: [['Mengaji', "Al-Qur'anku hari ini", (a.quran || {}).hariIni ? 'Sudah ✓' : 'Belum', (a.quran || {}).hariIni ? 'hijau' : 'merah'], ['Disiplin', 'Poin pelanggaran', (dis.poin || 0) + ' / ' + (dis.batas || 0), (dis.poin || 0) >= (dis.batas || 1) ? 'merah' : 'hijau']],
          link: ['#/presensi-siswa', 'Lihat riwayat presensi'] });
    } else {
      kepala = HP.kepala(me);
      if (st && st.punyaNIP) kartu = HP.kartuPegawai(st);
      else if (d.cakupan) {
        var p = (d.kpi || {}).presensi || {}, bt = d.batas || {};
        kartu = HP.kartuUmum({ judul: 'Presensi pegawai hari ini', nama: sk, jam: Absen.jamKini(), aksi: 'hp-monitor', ikon: 'monitor', tombol: 'Monitoring',
          meta: [['Hadir', (p.hadir || 0) + '/' + (p.total || 0), 'hijau'], ['Belum absen', String(p.belum || 0), p.belum ? 'merah' : 'hijau']],
          kolom: [[(bt.masuk || '–') + ':00', 'Batas masuk', (p.tepat || 0) + ' tepat', 'hijau'], [(bt.pulang || '–') + ':00', 'Pulang minimal', (p.terlambat || 0) + ' terlambat', p.terlambat ? 'emas' : 'hijau']],
          link: ['#/absen?tab=rekap', 'Rekap % kehadiran pegawai'] });
      } else if (st) kartu = HP.kartuPegawai(st);
      else kartu = '';
    }
    return '<div class="hpb">' + kepala + kartu + HP.ubin(navBawah.concat(['dashboard', 'profil-saya'])) + '</div>';
  },

  /* ---------- perilaku beranda ---------- */
  pasang: function (ctx, d, st) {
    var lok = st && st.lokasi ? st.lokasi[0] : null;
    var tulisJarak = function (pos) {
      var e = $('#hpb-jarak', ctx.el), t = $('#hpb-titik', ctx.el); if (!e || !lok) return;
      var j = GPS.jarak(pos.lat, pos.lng, lok.lat, lok.lng), dalam = j <= lok.radius;
      e.textContent = j >= 1000 ? (j / 1000).toFixed(2).replace('.', ',') + ' km' : j + ' m'; e.title = 'Akurasi ±' + pos.akurasi + ' m';
      if (t) t.className = 'hpb-titik ' + (dalam ? 'hijau' : 'merah');
      HP._pos = { pos: pos, t: Date.now() };
    };
    var ukur = function (btn) {
      var e = $('#hpb-jarak', ctx.el); if (e) e.textContent = 'mengukur…';
      return Presensi.posisi().then(tulisJarak, function (er) { if (e) e.textContent = 'GPS tidak aktif'; if (btn) UI.galat(er); });
    };
    if ($('#hpb-jam', ctx.el) && Absen.jamLive) {
      var tik = function () { var e = $('#hpb-jam', ctx.el); if (!e || ctx.basi()) return false; e.textContent = new Date(Date.now() + (API.selisih || 0) + 7 * 3600e3).toISOString().slice(11, 19); return true; };
      ctx.nanti(function () { tik(); var t = setInterval(function () { if (!tik()) clearInterval(t); }, 1000); });
    }
    if (lok && $('#hpb-jarak', ctx.el)) ctx.nanti(function () {
      if (HP._pos && Date.now() - HP._pos.t < 60000) return tulisJarak(HP._pos.pos);
      try { if (navigator.permissions) navigator.permissions.query({ name: 'geolocation' }).then(function (p) { if (p.state === 'granted' && !ctx.basi()) { GPS.pantau(); ukur(); } }, function () { }); } catch (e) { }
    });
    ctx.aksi('hp-jarak', function (ds, b) { ukur(b); });
    ctx.aksi('hp-absen', function (ds, b) {
      if (!st) return;
      var opsi = { saatPosisi: tulisJarak };
      if (st.rekaman && st.rekaman.jam_masuk) Absen.pulang(ctx, st, b, opsi); else Absen.rekam(ctx, st, 'absen.masuk', b, opsi);
    });
    ctx.aksi('hp-scan', function () { Scan.pindaiSesi(function () { Router.muatUlang(); }); });
    ctx.aksi('hp-monitor', function () { Router.ke('absen', { tab: 'monitor' }); });
    ctx.aksi('hp-presensi-anak', function () { Router.ke('presensi-siswa', (d.siswa && d.siswa.NIS) ? { NIS: d.siswa.NIS } : {}); });
  }
};
/* pindah lebar (putar layar / ubah ukuran jendela) melewati 720 px → gambar ulang halaman aktif */
if (HP.mq) {
  var hpGanti = function () { if (Sesi.boot && Router.saatIni) { if (window.Shell && Shell.gambarMenu && $('#bawah')) Shell.gambarMenu(); Router.render(Router.saatIni, Router.q, { diam: true }); } };
  if (HP.mq.addEventListener) HP.mq.addEventListener('change', hpGanti); else if (HP.mq.addListener) HP.mq.addListener(hpGanti);
}

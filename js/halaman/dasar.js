/* =====================================================================
 * SIMONIKA — halaman dasar: helper halaman, dashboard per peran, menu,
 * profil & kartu ID, pengumuman, profil lembaga, CRUD sumber data generik
 * ===================================================================== */

/* ---------- helper halaman ---------- */
/* data halaman: semua Q() pada tik yang sama → 1 batch */
function muatData(ctx) { var def = Halaman[ctx.id]; return Promise.all((def.muat ? def.muat(ctx.q) : []).map(function (x) { return Q(x[0], x[1]); })); }
/* tulis + baca ulang data halaman di eksekusi yang sama (_sesudah) → simpan = 1 panggilan */
function TS(aksi, payload, ctx) { var def = ctx && Halaman[ctx.id]; var s = def && def.muat ? def.muat(ctx.q).slice(0, 6) : null; return T(aksi, payload, s && s.length ? { sesudah: s } : {}); }
function kpi(o) { return '<div class="kartu kpi ' + (o.warna || '') + '"' + (o.href ? ' onclick="location.hash=\'' + o.href + '\'" style="cursor:pointer"' : '') + '><div class="isi-lebar"><div class="t">' + esc(o.t) + '</div><div class="n">' + o.n + '</div><div class="k">' + (o.k || '') + '</div></div><span class="ik">' + ik(o.ikon || 'chart') + '</span></div>'; }
function kartu(judul, isi, o) { o = o || {}; return '<div class="kartu' + (o.kelas ? ' ' + o.kelas : '') + '"' + (o.id ? ' id="' + o.id + '"' : '') + '>' + (judul ? '<div class="kartu-kepala"><h3>' + (o.ikon ? ik(o.ikon) : '') + esc(judul) + '</h3>' + (o.kanan || '') + '</div>' : '') + isi + '</div>'; }
function opsiDari(rows, v, l) { return (rows || []).map(function (r) { return [r[v], typeof l === 'function' ? l(r) : r[l]]; }); }
function waLink(hp, teks) { hp = String(hp || '').replace(/\D/g, '').replace(/^0/, '62'); return hp ? 'https://wa.me/' + hp + (teks ? '?text=' + encodeURIComponent(teks) : '') : ''; }
function salamWaktu(jam) { var h = +(String(jam || '').slice(0, 2)) || new Date().getHours(); return h < 11 ? 'Selamat pagi' : h < 15 ? 'Selamat siang' : h < 18 ? 'Selamat sore' : 'Selamat malam'; }
function bolehTulis(roles, sub) { return Sesi.punya(roles) && (!sub || Sesi.me.role !== 'GR' || sub.some(function (s) { return Sesi.sub(s); })); }

/* ---------- CRUD generik di atas res.list / res.save / res.hapus ----------
 * o: { r, judul, ikon, kolom, bidang (array | fn(row)), tulis (bool), hapus (bool|fn(row)), ubah (fn(row)),
 *      berkas:{k,label,terima,kolom}, filter, ekspor, aksiLain(row), klik(row), alat, nilaiBaru, sebelumSimpan(data,row), cari } */
var Sumber = {
  tabel: function (wadah, ctx, rows, o) {
    var tulis = o.tulis !== false && o.tulis, self = this;
    var t = Tabel.buat(wadah, {
      judul: o.judul, ikon: o.ikon, kolom: o.kolom, data: rows, st: ctx.st[o.r] = ctx.st[o.r] || {}, filter: o.filter, ekspor: o.ekspor === false ? null : (o.ekspor || { nama: o.judul }),
      cari: o.cari, perHalaman: o.perHalaman, urutAwal: o.urutAwal, klik: o.klik, kosong: o.kosong, ikonKosong: o.ikon, cariJuga: o.cariJuga,
      alat: (o.alat || '') + (tulis ? '<button class="btn emas kecil" data-t="tambah-' + o.r + '">' + ik('plus', 'k') + ' ' + esc(o.tombolTambah || 'Tambah') + '</button>' : ''),
      aksi: (tulis || o.aksiLain) ? function (r) {
        var bisaUbah = tulis && (!o.ubah || o.ubah(r)), bisaHapus = tulis && o.hapus !== false && (typeof o.hapus !== 'function' || o.hapus(r));
        return (o.aksiLain ? o.aksiLain(r) : '') + (bisaUbah ? '<button class="tbl-ikon" title="Ubah" data-ubah="' + esc(r.id) + '">' + ik('edit') + '</button>' : '') + (bisaHapus ? '<button class="tbl-ikon" title="Hapus" style="color:var(--merah)" data-hapus="' + esc(r.id) + '">' + ik('trash') + '</button>' : '');
      } : null
    });
    wadah.addEventListener('click', function (e) {
      var b = e.target.closest('[data-ubah],[data-hapus],[data-t="tambah-' + o.r + '"]'); if (!b) return;
      if (b.dataset.ubah) self.form(ctx, o, rows.find(function (x) { return String(x.id) === b.dataset.ubah; }));
      else if (b.dataset.hapus) self.hapus(ctx, o, rows.find(function (x) { return String(x.id) === b.dataset.hapus; }));
      else if (o.tambah) o.tambah(ctx); else self.form(ctx, o, null);
    });
    return t;
  },
  form: function (ctx, o, row) {
    var bidang = typeof o.bidang === 'function' ? o.bidang(row || {}) : o.bidang.slice();
    if (o.berkas) bidang.push({ k: '_berkas', label: o.berkas.label || 'Lampiran', tipe: 'berkas', terima: o.berkas.terima, ph: o.berkas.ph || 'Klik atau seret berkas (maks. 8 MB)' });
    UI.formModal({ judul: (row ? 'Ubah ' : 'Tambah ') + (o.satuan || o.judul), lebar: o.lebarForm, bidang: bidang, nilai: row || o.nilaiBaru || {}, berkas: o.berkas && o.berkas.opsi, atas: o.atasForm, sukses: o.sukses, setelah: o.setelahSimpan,
      saatBuka: o.saatBukaForm ? function (m, frm) { o.saatBukaForm(m, frm, row); } : null,
      simpan: function (d) {
        var kirim = Object.assign({}, d); delete kirim._berkas;
        if (row) kirim.id = row.id;
        if (d._berkas) kirim._berkas = Object.assign({ kolom: o.berkas.kolom }, d._berkas);
        if (o.sebelumSimpan) o.sebelumSimpan(kirim, row);
        return TS('res.save', { r: o.r, row: kirim }, ctx);
      } });
  },
  hapus: function (ctx, o, row) {
    UI.konfirmasi('Hapus <b>' + esc(row[o.labelHapus || 'judul'] || row.nama || row.id) + '</b>? Tindakan ini tercatat di audit.', { bahaya: true, ok: 'Hapus' }).then(function (y) {
      if (!y) return; TS('res.hapus', { r: o.r, id: row.id }, ctx).then(function () { UI.toast('Dihapus.', 'sukses'); Router.muatUlang(); }, UI.galat);
    });
  }
};

/* ---------- komponen hikmah (carousel 9 detik) ---------- */
var Hikmah = {
  html: function (daftar, nama) {
    var sv = (Sesi.boot && Sesi.boot.server) || {}, h = daftar && daftar.length ? daftar : [{ kategori: 'Hikmah', sumber: 'QS. Al-Insyirah: 6', arab: 'إِنَّ مَعَ الْعُسْرِ يُسْرًا', terjemah: 'Sesungguhnya bersama kesulitan ada kemudahan.', hikmah: 'Tetap semangat dan ikhtiar.' }];
    return '<div class="hadits" data-hikmah><div class="baris antara"><span class="kecil" style="color:var(--emas-1)">' + ik('calendar', 'k') + ' ' + esc((sv.hari || '') + ', ' + F.tgl(sv.tgl, true)) + '</span><span class="titik-carousel">' + h.map(function (_, i) { return '<i class="' + (i ? '' : 'on') + '"></i>'; }).join('') + '</span></div>' +
      '<div class="salam">Assalamu\'alaikum, ' + salamWaktu(sv.jam) + '<br><u>' + esc(String(nama || '').split(',')[0]) + '</u></div>' +
      '<div class="kotak-hadits"><div><span class="label" data-h="kategori"></span></div><blockquote data-h="terjemah"></blockquote><div class="hikmah" data-h="hikmah"></div><div class="arab" data-h="arab"></div>' +
      '<div class="baris antara" style="margin-top:auto;padding-top:10px"><span class="kecil" style="color:#b9cdc3" data-h="sumber"></span><span class="baris" style="gap:6px"><button class="btn-bulat" data-hk="-1" aria-label="Sebelumnya">' + ik('chevL', 'k') + '</button><button class="btn-bulat" data-hk="1" aria-label="Berikutnya">' + ik('chevR', 'k') + '</button></span></div></div></div>';
  },
  pasang: function (el, daftar, ctx) {
    var w = $('[data-hikmah]', el); if (!w) return;
    var h = daftar && daftar.length ? daftar : null, i = 0, n = h ? h.length : 1;
    var isi = function () {
      if (!h) { var x = { kategori: 'Hikmah', sumber: 'QS. Al-Insyirah: 6', arab: 'إِنَّ مَعَ الْعُسْرِ يُسْرًا', terjemah: '“Sesungguhnya bersama kesulitan ada kemudahan.”', hikmah: 'Tetap semangat dan terus berikhtiar.' }; h = [x]; }
      var d = h[i % n]; ['kategori', 'sumber', 'arab', 'hikmah'].forEach(function (k) { var e = $('[data-h="' + k + '"]', w); if (e) e.textContent = d[k] || ''; });
      $('[data-h="terjemah"]', w).textContent = '“' + String(d.terjemah || '').replace(/^["“]|["”]$/g, '') + '”';
      $$('.titik-carousel i', w).forEach(function (t, j) { t.classList.toggle('on', j === i % n); });
    };
    isi();
    w.addEventListener('click', function (e) { var b = e.target.closest('[data-hk]'); if (!b) return; i = (i + n + +b.dataset.hk) % n; isi(); });
    var t = setInterval(function () { if (ctx.basi() || !document.body.contains(w)) return clearInterval(t); if (!document.hidden) { i = (i + 1) % n; isi(); } }, 9000);
  }
};
function heroProfil(me, o) {
  o = o || {};
  var id = me.role === 'SW' ? 'NIS. ' + (me.nis || me.ref || '') + (me.kelas ? ' · Kelas ' + me.kelas : '') : me.role === 'OT' ? 'Orang Tua / Wali Siswa' : (me.nip ? 'NIP. ' + me.nip : (me.jabatan || ''));
  return '<div class="hero"><span class="hero-hiasan" aria-hidden="true">' + ik('masjid') + '</span><div class="hero-profil">' + avatar(me.nama, me.foto, 'besar') + '<div class="isi-lebar"><span class="lencana-peran">' + esc(me.badge || me.peranLabel) + '</span><div class="nip">' + esc(id) + '</div><div class="nama">' + esc(me.nama) + '</div><div class="kecil" style="color:#c9d8d0">' + esc(me.jabatan || me.peranLabel) + ' · ' + esc((Sesi.boot.sekolah || {}).nama || '') + '</div></div></div>' +
    (o.aksi ? '<div class="hero-aksi">' + o.aksi + '</div>' : '') + (o.bawah ? '<div class="hero-bawah">' + o.bawah + '</div>' : '') + '</div>';
}
function heroStat(daftar) { return '<div class="hero-statistik">' + daftar.map(function (x) { return '<div><small>' + esc(x[0]) + '</small><b>' + esc(x[1]) + '</b>' + (x[2] ? '<span>' + esc(x[2]) + '</span>' : '') + '</div>'; }).join('') + '</div>'; }
function heroBar(judul, seg) {
  var tot = seg.reduce(function (a, x) { return a + (+x.n || 0); }, 0) || 1;
  return '<div class="hero-bar"><div class="hero-bar-kepala"><span>' + esc(judul) + '</span><span class="hero-bar-ket">' + seg.map(function (x) { return '<i style="background:' + x.w + '"></i>' + esc(x.l) + ' ' + (+x.n || 0); }).join(' ') + '</span></div><div class="hero-bar-isi">' + seg.map(function (x) { return x.n ? '<i style="width:' + (x.n / tot * 100).toFixed(1) + '%;background:' + x.w + '"></i>' : ''; }).join('') + '</div></div>';
}
function tblHero(href, ikon, label, emas) { return '<a class="btn ' + (emas ? 'emas' : 'btn-gelap') + '" href="' + href + '">' + ik(ikon, 'k') + ' ' + esc(label) + '</a>'; }

/* ---------- DASHBOARD ---------- */
Router.daftar('dashboard', {
  judul: 'Dashboard', kerangka: 'dashboard',
  sub: function () { var s = Sesi.boot && Sesi.boot.server; return s ? s.hari + ', ' + F.tgl(s.tgl, true) + ' • ' + ((Sesi.boot.sekolah || {}).nama || '') : ''; },
  /* HP: + absen.status (lokasi, jam, rekaman hari ini) untuk kartu presensi — tetap 1 batch */
  muat: function (q) { var a = [['dash.data', q.NIS ? { NIS: q.NIS } : {}]]; if (HP.cocok() && Sesi.me && Router.boleh('absen')) a.push(['absen.status', {}]); return a; },
  render: function (ctx) {
    return muatData(ctx).then(function (h) {
      if (ctx.basi()) return;
      var d = h[0], me = Sesi.me, b = Sesi.boot, hp = HP.cocok();
      Shell.judul(d.peran === 'SW' ? 'Beranda Siswa' : d.peran === 'OT' ? 'Beranda Orang Tua' : CC_PERAN[me.role] && ['SA', 'KS', 'WK', 'KY', 'PP'].indexOf(me.role) >= 0 ? 'Dashboard Eksekutif' : 'Dashboard', Halaman.dashboard.sub());
      var isi = d.peran === 'SW' || d.peran === 'OT' ? Dasbor.siswa(d, me, hp) : d.cakupan ? Dasbor.eksekutif(d, me, hp) : Dasbor.pegawai(d, me, hp);
      ctx.el.innerHTML = (hp ? HP.beranda(d, h[1], me) : '') + isi + '<div class="grid g2" style="margin-top:18px">' + kartu('Pengumuman', daftarPengumuman(b.pengumuman, 4), { ikon: 'megaphone', kanan: Router.boleh('pengumuman') ? '<a class="kecil" href="#/pengumuman">Lihat semua</a>' : '' }) + (d.log ? kartu('Aktivitas Terbaru', Dasbor.log(d.log), { ikon: 'clock' }) : d.riwayat ? kartu('Riwayat Presensi Saya', Dasbor.riwayat(d.riwayat), { ikon: 'calendar', kanan: '<a class="kecil" href="#/absen">Buka absen</a>' }) : d.catatanBK ? kartu('Catatan Guru BK', d.catatanBK.length ? '<div class="garis-waktu">' + d.catatanBK.map(function (c) { return '<div><b>' + esc(c.kategori) + '</b> <span class="mini redup">' + F.tgl(c.tanggal) + '</span><div class="kecil">' + esc(c.catatan) + '</div></div>'; }).join('') + '</div>' : kosong('Belum ada catatan dari BK.', 'heart'), { ikon: 'heart' }) : Dasbor.aksiCepatSiswa()) + '</div>';
      if (hp) { ctx.el.insertAdjacentHTML('beforeend', '<div style="margin-top:18px">' + Hikmah.html(b.hikmah, me.nama) + '</div>'); HP.pasang(ctx, d, h[1]); }
      ctx.nanti(function () { Hikmah.pasang(ctx.el, b.hikmah, ctx); });
      ctx.aksi('anak', function (ds) { Router.ke('dashboard', { NIS: ds.nis }); });
    });
  }
});
var Dasbor = {
  eksekutif: function (d, me, hp) {
    var k = d.kpi, p = k.presensi || {}, g = d.grafik || {};
    var aksi = tblHero('#/rekap-kbm', 'chart', 'Rekap KBM', true) + (Router.boleh('jurnal') ? tblHero('#/jurnal', 'book', 'Validasi Jurnal') : '') + (Router.boleh('disiplin') ? tblHero('#/disiplin', 'alert', 'Kedisiplinan') : '') + (Router.boleh('ekinerja') ? tblHero('#/ekinerja', 'clipboard', 'E-Kinerja') : '');
    var s = hp ? '' : '<div class="grid g84">' + heroProfil(me, { aksi: aksi, bawah: heroBar('Kehadiran pegawai hari ini', [{ l: 'Tepat', n: p.tepat || 0, w: '#5fd39a' }, { l: 'Terlambat', n: p.terlambat || 0, w: '#F2A81D' }, { l: 'Belum', n: p.belum || 0, w: 'rgba(255,255,255,.22)' }]) + heroStat([['Pegawai hadir', (p.hadir || 0) + '/' + (p.total || 0)], ['Jam masuk', d.batas.masuk], ['Pulang min.', d.batas.pulang]]) }) + Hikmah.html(Sesi.boot.hikmah, me.nama) + '</div>';
    s += '<div class="grid g4" style="margin-top:' + (hp ? 4 : 18) + 'px">' +
      kpi({ t: 'Presensi Pegawai', n: F.persen(p.persen || 0), k: (p.tepat || 0) + ' tepat · ' + (p.terlambat || 0) + ' terlambat · ' + (p.belum || 0) + ' belum', ikon: 'finger', href: Router.boleh('absen') ? '#/absen' : '' }) +
      kpi({ t: 'Jurnal Menunggu', n: F.angka(k.jurnalMenunggu), k: F.angka(k.jurnalHariIni) + ' jurnal KBM hari ini', ikon: 'book', warna: 'emas', href: '#/jurnal' }) +
      kpi({ t: 'SKP Diajukan', n: F.angka(k.skp) + '<small> / ' + F.angka(k.skpTotal) + '</small>', k: 'menunggu penilaian kepala sekolah', ikon: 'clipboard', warna: 'biru', href: Router.boleh('ekinerja') ? '#/ekinerja' : '' }) +
      kpi({ t: 'Kesiswaan', n: F.angka(k.siswa) + '<small> siswa</small>', k: F.angka(k.spMenunggu) + ' SP menunggu · ' + F.angka(k.bullyBaru) + ' laporan bullying', ikon: 'users', warna: k.bullyBaru || k.spMenunggu ? 'merah' : 'ungu', href: Router.boleh('disiplin') ? '#/disiplin' : '' }) + '</div>';
    var tren = g.trenPegawai || [];
    s += '<div class="grid g84" style="margin-top:18px">' + kartu('Tren Kehadiran Pegawai (12 hari kerja)', Grafik.garis(tren.map(function (x) { return x.x; }), [{ nama: 'Hadir (%)', data: tren.map(function (x) { return x.hadir; }) }, { nama: 'Terlambat (org)', data: tren.map(function (x) { return x.terlambat; }), warna: '#F2A81D' }], { maks: 100 }), { ikon: 'chart' }) +
      kartu('Status Jurnal KBM', Grafik.donat((g.jurnal || []).map(function (x, i) { return { l: x.x, v: x.n, w: ['#1B5E3F', '#F2A81D', '#c5221f', '#1a5fb4'][i] }; }), { sub: 'jurnal' }), { ikon: 'book' }) + '</div>';
    s += '<div class="grid g3" style="margin-top:18px">' + kartu('Kehadiran Siswa per Kelas (bulan ini)', Grafik.batang((g.hadirKelas || []).map(function (x) { return { l: x.x, v: x.n }; }), { maks: 100, fmt: function (v) { return v + '%'; } }), { ikon: 'calendar' }) +
      kartu('Sebaran Poin Pelanggaran', Grafik.batang((g.poin || []).map(function (x, i) { return { l: x.x, v: x.n, w: i >= 4 ? '#c5221f' : i >= 2 ? '#F2A81D' : '#1B5E3F' }; })), { ikon: 'alert' }) +
      kartu('Konsistensi Mengaji per Kelas (%)', Grafik.batang((g.quran || []).map(function (x) { return { l: x.x, v: x.n, w: '#6b3fa0' }; }), { maks: 100, fmt: function (v) { return v + '%'; } }), { ikon: 'moon' }) + '</div>';
    s += '<div class="grid g2" style="margin-top:18px">' + kartu('Progres Kelas Belajar per Mapel', Grafik.horizontal((g.kelasBelajar || []).map(function (x) { return { l: x.x, v: x.n }; }), { maks: 100, fmt: function (v) { return v + '%'; } }), { ikon: 'play' }) +
      kartu('Status SKP Pegawai', Grafik.donat((g.skp || []).map(function (x, i) { return { l: x.x, v: x.n, w: ['#9aa9a2', '#F2A81D', '#1a5fb4', '#1B5E3F', '#c5221f'][i] }; }), { sub: 'SKP' }), { ikon: 'clipboard' }) + '</div>';
    s += kartu('Cakupan Wewenang Peran', '<div class="grid g3">' + d.cakupan.map(function (c) { return '<div class="kartu rapat" style="padding:14px;' + (c.r === me.role ? 'border-color:var(--emas);background:var(--emas-lembut)' : '') + '"><div class="baris antara"><b>' + esc(c.judul) + '</b>' + lencana(c.tanda, c.r === me.role ? 'padat' : '') + '</div><div class="kecil redup" style="margin-top:6px">' + esc(c.isi) + '</div></div>'; }).join('') + '</div>', { ikon: 'shieldCheck', kelas: 'mt' });
    return s;
  },
  pegawai: function (d, me, hp) {
    var k = d.kpi, sa = d.sesiAktif, tu = d.tu, bk = d.bk, wali = d.wali;
    var aksi = (Router.boleh('absen') ? tblHero('#/absen', 'finger', k.jamMasuk ? (k.jamPulang ? 'Presensi selesai' : 'Absen Pulang') : 'Absen Masuk', !k.jamMasuk || !k.jamPulang) : '') + (Router.boleh('jurnal') && (d.penugasan || []).length ? tblHero('#/jurnal', 'qr', sa ? 'Lanjutkan Sesi KBM' : 'Buka Sesi KBM') : '') + (Router.boleh('scan') ? tblHero('#/scan', 'qr', 'Scan QR') : '') + (Router.boleh('ekinerja') ? tblHero('#/ekinerja', 'clipboard', 'E-Kinerja') : '');
    var b3 = d.batas || {}, kolom3 = tu ? ['Pegawai hadir', tu.presensi.hadir + '/' + tu.presensi.total, tu.presensi.belum + ' belum absen'] : wali && wali.kelas ? ['Siswa datang', wali.datang + '/' + wali.siswa, 'kelas ' + wali.kelas] : ['Kelas diajar', String((d.penugasan || []).length), 'rombel · mapel'];
    var hariIni = heroStat([['Absen masuk', k.jamMasuk || '–', k.jamMasuk ? k.presensi : 'batas ' + (b3.masuk || '–')], ['Absen pulang', k.jamPulang || '–', k.jamPulang ? 'tercatat' : 'mulai ' + (b3.pulang || '–')], kolom3]);
    var s = hp ? '' : '<div class="grid g84">' + heroProfil(me, { aksi: aksi, bawah: hariIni }) + Hikmah.html(Sesi.boot.hikmah, me.nama) + '</div>';
    if (sa) s += '<div class="info hijau" style="margin-top:16px;align-items:center"><span class="titik-live"></span><span class="isi-lebar">Sesi KBM <b>' + esc(sa.mapel || '') + ' · ' + esc(sa.kelas || '') + '</b> sedang berlangsung sejak ' + F.jam(sa.mulai || sa.dibuka) + '.</span><a class="btn kecil hijau" href="#/jurnal?sesi=' + esc(sa.id_sesi || sa.id || '') + '">Buka layar sesi</a></div>';
    s += '<div class="grid g4" style="margin-top:' + (hp ? 4 : 18) + 'px">' +
      kpi({ t: 'Presensi Hari Ini', n: esc(k.presensi || 'Belum Absen'), k: 'Masuk ' + (k.jamMasuk || '–') + ' · Pulang ' + (k.jamPulang || '–'), ikon: 'finger', warna: /belum|terlambat/i.test(k.presensi) ? 'merah' : '', href: '#/absen' });
    if (tu) s += kpi({ t: 'Presensi Pegawai', n: F.persen(tu.presensi.persen), k: tu.presensi.hadir + '/' + tu.presensi.total + ' hadir · ' + tu.presensi.belum + ' belum', ikon: 'users', warna: 'biru' }) +
      kpi({ t: 'Infak Menunggu', n: F.angka(tu.infakMenunggu), k: 'bukti transfer perlu verifikasi', ikon: 'wallet', warna: 'emas', href: Router.boleh('infak') ? '#/infak' : '' }) +
      kpi({ t: 'Ulang Tahun', n: F.angka(tu.ultah), k: F.angka(tu.siswa) + ' siswa aktif · ' + tu.mutasi + ' mutasi', ikon: 'cake', warna: 'ungu', href: Router.boleh('birthday') ? '#/birthday' : '' });
    else s += kpi({ t: 'Jurnal Bulan Ini', n: F.angka(k.jurnalBulan), k: k.jurnalMenunggu + ' menunggu validasi', ikon: 'book', warna: 'emas', href: Router.boleh('jurnal') ? '#/jurnal' : '' }) +
      kpi({ t: 'Jurnal Ditolak', n: F.angka(k.jurnalDitolak), k: k.jurnalDitolak ? 'perlu revisi lampiran' : 'tidak ada revisi', ikon: 'xCircle', warna: k.jurnalDitolak ? 'merah' : 'biru', href: Router.boleh('jurnal') ? '#/jurnal' : '' }) +
      kpi({ t: 'E-Kinerja', n: F.angka(k.skp) + '<small> SKP</small>', k: F.angka(k.berkas) + ' berkas arsip', ikon: 'clipboard', warna: 'ungu', href: Router.boleh('ekinerja') ? '#/ekinerja' : '' });
    s += '</div>';
    var bawah = [];
    if ((d.penugasan || []).length) bawah.push(kartu('Penugasan Mengajar', d.penugasan.map(function (p) { return '<div class="item-daftar"><span class="ik-kotak">' + ik('book') + '</span><div class="isi-lebar"><b>' + esc(p.mapel) + '</b><div class="kecil redup">Kelas ' + esc(p.kelas) + '</div></div>' + (Router.boleh('jurnal') ? '<a class="btn kecil" href="#/jurnal?buka=' + esc(p.id_kelas + '|' + p.id_mapel) + '">' + ik('qr', 'k') + ' Buka KBM</a>' : '') + '</div>'; }).join(''), { ikon: 'layers' }));
    if (wali && wali.kelas) bawah.push(kartu('Wali Kelas ' + wali.kelas, '<div class="baris" style="gap:18px;margin-bottom:10px">' + Grafik.cincin(wali.siswa ? wali.datang / wali.siswa * 100 : 0) + '<div><div class="kecil redup">Siswa datang hari ini</div><b style="font:700 24px var(--f-judul)">' + wali.datang + '/' + wali.siswa + '</b></div></div><div class="lbl-bidang">Poin pelanggaran tertinggi</div>' +
      (wali.poinTinggi.length ? wali.poinTinggi.map(function (x) { return '<div class="item-daftar"><div class="isi-lebar"><b>' + esc(x.nama) + '</b><div class="mini redup">NIS ' + esc(x.NIS) + '</div></div>' + lencana(x.poin + ' poin', x.poin >= +Sesi.setting('BATAS_POIN', 25) ? 'merah' : 'emas') + '</div>'; }).join('') : kosong('Tidak ada pelanggaran.', 'checkCircle')), { ikon: 'users', kanan: '<a class="kecil" href="#/presensi-siswa">Presensi kelas</a>' }));
    if (bk) bawah.push(kartu('Layanan BK', '<div class="grid g2">' + kpi({ t: 'Laporan Bullying Baru', n: bk.laporanBaru, k: 'tangani < 3×24 jam', ikon: 'shield', warna: bk.laporanBaru ? 'merah' : '', href: '#/bullying' }) + kpi({ t: 'Konseling Aktif', n: bk.konselingAktif, k: 'sesi berjalan', ikon: 'heart', warna: 'ungu', href: '#/konseling' }) + '</div>', { ikon: 'heart' }));
    if (bawah.length) s += '<div class="grid ' + (bawah.length > 1 ? 'g2' : '') + '" style="margin-top:18px">' + bawah.join('') + '</div>';
    return s;
  },
  siswa: function (d, me, hp) {
    var a = d.aspek, sw = d.siswa, ortu = d.peran === 'OT';
    var pilihAnak = ortu && d.anak.length > 1 ? '<div class="baris" style="margin-bottom:12px">' + d.anak.map(function (x) { return '<button class="chip' + (x.NIS === sw.NIS ? ' on' : '') + '" data-aksi="anak" data-nis="' + esc(x.NIS) + '">' + esc(x.nama) + ' · ' + esc(x.kelas) + '</button>'; }).join('') + '</div>' : '';
    var meHero = ortu ? Object.assign({}, me, { badge: 'ORANG TUA', jabatan: 'Wali dari ' + sw.nama + ' (' + sw.kelas + ')' }) : Object.assign({}, me, { foto: sw.foto || me.foto });
    var aksi = ortu ? tblHero('#/infak', 'wallet', d.tagihan ? 'Bayar Infak (' + d.tagihan + ')' : 'Riwayat Infak', !!d.tagihan) + tblHero('#/presensi-siswa', 'calendar', 'Presensi Ananda') + (d.kontak && d.kontak.wali.wa ? '<a class="btn btn-gelap" target="_blank" rel="noopener" href="' + waLink(d.kontak.wali.wa, 'Assalamu\'alaikum, saya orang tua ' + sw.nama + ' (' + sw.kelas + ').') + '">' + ik('whatsapp', 'k') + ' Hubungi Wali Kelas</a>' : '')
      : tblHero('#/scan', 'qr', 'Scan QR Presensi', true) + tblHero('#/profil-saya', 'idcard', 'Kartu QR Saya') + tblHero('#/kelas-belajar', 'play', 'Kelas Belajar') + (Router.boleh('bullying') ? tblHero('#/bullying', 'shield', 'Lapor Bullying') : '');
    var s = hp ? '' : '<div class="grid g84">' + heroProfil(meHero, { aksi: aksi, bawah: pilihAnak + heroStat([['Rata-rata nilai', String((a.nilai || {}).rata || '–'), ((a.nilai || {}).jumlah || 0) + ' nilai tercatat'], ['Mengaji hari ini', a.quran.hariIni ? 'Sudah ✓' : 'Belum', "Al-Qur'anku"], ortu ? ['Tagihan infak', d.tagihan ? d.tagihan + ' aktif' : 'Lunas', d.tagihan ? 'perlu dibayar' : 'tidak ada tunggakan'] : ['Surat peringatan', a.disiplin.sp || 'Tidak ada', a.disiplin.sp ? 'temui wali kelas' : 'pertahankan!']]) }) + Hikmah.html(Sesi.boot.hikmah, me.nama) + '</div>';
    s += '<div class="grid g4" style="margin-top:' + (hp ? 4 : 18) + 'px">' +
      kpi({ t: 'Kehadiran KBM', n: F.persen(a.kehadiran.persen), k: a.kehadiran.label + ' · ' + a.kehadiran.A + ' alpa dari ' + a.kehadiran.sesi + ' sesi', ikon: 'calendar', warna: a.kehadiran.persen < 80 ? 'merah' : '', href: '#/presensi-siswa' + (ortu ? '?NIS=' + sw.NIS : '') }) +
      kpi({ t: 'Kedisiplinan', n: F.angka(a.disiplin.poin) + '<small> / ' + a.disiplin.batas + ' poin</small>', k: a.disiplin.label, ikon: 'award', warna: a.disiplin.poin >= a.disiplin.batas || a.disiplin.sp ? 'merah' : 'emas', href: Router.boleh('disiplin') ? '#/disiplin' : '' }) +
      kpi({ t: "Al-Qur'anku", n: F.angka(a.quran.hafalan) + '<small> ayat hafalan</small>', k: F.angka(a.quran.tilawah) + ' halaman tilawah · ' + (a.quran.hariIni ? 'hari ini sudah ✓' : 'hari ini belum'), ikon: 'moon', warna: 'ungu', href: Router.boleh('alquranku') ? '#/alquranku' : '' }) +
      kpi({ t: 'Kelas Belajar', n: F.persen(a.belajar.persen), k: a.belajar.selesai + ' dari ' + a.belajar.total + ' episode selesai', ikon: 'play', warna: 'biru', href: '#/kelas-belajar' }) + '</div>';
    var nilai = a.nilai || {};
    s += '<div class="grid ' + (ortu ? 'g84' : '') + '" style="margin-top:18px">' + kartu('Nilai Terbaru · rata-rata ' + (nilai.rata || 0), (nilai.terbaru || []).length ? '<div class="tabel-bungkus"><table class="t responsif"><thead><tr><th>Tanggal</th><th>Mapel</th><th>Penilaian</th><th class="angka">Nilai</th><th class="angka">KKM</th></tr></thead><tbody>' + nilai.terbaru.map(function (n) { return '<tr><td data-l="Tanggal">' + F.tgl(n.tanggal) + '</td><td data-l="Mapel">' + esc(n._mapel) + '</td><td data-l="Penilaian">' + esc(n.judul) + ' <span class="mini redup">' + esc(n.jenis) + '</span></td><td data-l="Nilai" class="angka"><b style="color:' + (n.nilai < n.kkm ? 'var(--merah)' : 'var(--hijau-teks)') + '">' + n.nilai + '</b></td><td data-l="KKM" class="angka">' + n.kkm + '</td></tr>'; }).join('') + '</tbody></table></div>' : kosong('Belum ada nilai.', 'award'), { ikon: 'award', kanan: Router.boleh('asesmen') ? '<a class="kecil" href="#/asesmen">Semua nilai</a>' : '' }) +
      (ortu && d.kontak ? kartu('Kontak Sekolah', [['Wali Kelas', d.kontak.wali], ['Guru BK', d.kontak.bk]].map(function (x) { return '<div class="item-daftar"><span class="ik-kotak">' + ik('user') + '</span><div class="isi-lebar"><div class="mini redup">' + x[0] + '</div><b>' + esc(x[1].nama) + '</b></div>' + (x[1].wa ? '<a class="btn kecil hijau" target="_blank" rel="noopener" href="' + waLink(x[1].wa) + '">' + ik('whatsapp', 'k') + ' Chat</a>' : '') + '</div>'; }).join(''), { ikon: 'phone' }) : '') + '</div>';
    return s;
  },
  aksiCepatSiswa: function () {
    var m = [['scan', 'qr', 'Scan QR Presensi'], ['kelas-belajar', 'play', 'Kelas Belajar'], ['alquranku', 'moon', "Catat Al-Qur'anku"], ['bullying', 'shield', 'Lapor / Cek Bullying'], ['disiplin', 'alert', 'Poin Kedisiplinan'], ['infak', 'wallet', 'Infak']].filter(function (x) { return Router.boleh(x[0]); });
    return kartu('Akses Cepat', '<div class="menu-grid">' + m.map(function (x) { return '<a class="kartu klik" href="#/' + x[0] + '"><span class="ik-kotak">' + ik(x[1]) + '</span>' + esc(x[2]) + '</a>'; }).join('') + '</div>', { ikon: 'grid' });
  },
  log: function (log) { return log.length ? '<div class="garis-waktu">' + log.map(function (l) { return '<div><b>' + esc(l.aksi) + '</b> · <span class="kecil">' + esc(l.objek || '') + '</span><div class="mini redup">' + esc(l.user) + ' (' + esc(l.peran) + ') · ' + F.relatif(l.waktu) + '</div></div>'; }).join('') + '</div>' : kosong('Belum ada aktivitas.', 'clock'); },
  riwayat: function (r) { return r.length ? r.map(function (x) { return '<div class="item-daftar"><span class="ik-kotak ' + (x.status === 'Terlambat' ? 'merah' : /izin|sakit|dinas/i.test(x.status) ? 'emas' : '') + '">' + ik('finger') + '</span><div class="isi-lebar"><b>' + F.hari(x.tanggal) + ', ' + F.tgl(x.tanggal) + '</b><div class="mini redup">Masuk ' + F.jam(x.jam_masuk) + ' · Pulang ' + F.jam(x.jam_pulang) + (x.jarak_m !== '' && x.jarak_m != null ? ' · ' + x.jarak_m + ' m' : '') + '</div></div>' + lencana(x.status) + '</div>'; }).join('') : kosong('Belum ada riwayat presensi.', 'calendar'); }
};

/* ---------- MENU (HP) ---------- */
Router.daftar('menu', {
  judul: 'Semua Menu',
  render: function (ctx) {
    var b = Sesi.boot, badge = b.badge || {};
    var grup = { utama: [], akun: [] }; (b.menu || []).forEach(function (m) { (grup[m.grup] || grup.utama).push(m); });
    var item = function (m) { var v = m.badge ? badge[m.badge] : 0; return '<a class="kartu klik" href="#/' + m.id + '"><span class="baris antara" style="width:100%"><span class="ik-kotak">' + ik(m.ikon) + '</span>' + (v ? '<span class="lencana merah">' + esc(v) + '</span>' : m.tag ? '<span class="lencana emas">' + esc(m.tag) + '</span>' : '') + '</span>' + esc(m.label) + '</a>'; };
    ctx.el.innerHTML = heroProfil(Sesi.me, { aksi: '<button class="btn btn-gelap" onclick="Shell.aksesAkun()">' + ik('swap', 'k') + ' Akses Akun</button><button class="btn btn-gelap" onclick="Shell.tema()">' + ik('moon', 'k') + ' Tema</button><button class="btn btn-gelap" onclick="Shell.keluar()">' + ik('logout', 'k') + ' Keluar</button>' }) +
      '<h4 style="margin:20px 0 10px">Menu Utama</h4><div class="menu-grid">' + grup.utama.map(item).join('') + '</div>' + (grup.akun.length ? '<h4 style="margin:20px 0 10px">Akun & Sistem</h4><div class="menu-grid">' + grup.akun.map(item).join('') + '</div>' : '') +
      (Pasang.e ? '<div class="tengah" style="margin-top:18px"><button class="btn emas" onclick="Pasang.e.prompt()">' + ik('download', 'k') + ' Pasang Aplikasi di HP</button></div>' : '');
  }
});

/* ---------- PROFIL & KARTU ID ---------- */
Router.daftar('profil-saya', {
  judul: 'Profil & Kartu ID Saya',
  muat: function () { return [['kartu.data', { jenis: 'saya' }]]; },
  render: function (ctx) {
    return muatData(ctx).then(function (h) {
      if (ctx.basi()) return;
      var me = Sesi.me, sw = me.role === 'SW', c = (h[0] || [])[0];
      var catatan = sw ? 'Tunjukkan QR ini ke guru/petugas (scan kartu) bila HP tidak bisa memindai QR sesi. Jangan bagikan foto QR ke orang lain.' : me.role === 'OT' ? 'Kartu orang tua/wali untuk keperluan pengambilan rapor, rapat, dan penjemputan. QR dapat dipindai untuk memeriksa keaslian kartu.' : 'QR pada kartu dapat dipindai siapa pun untuk memeriksa keaslian kartu identitas Anda.';
      ctx.el.innerHTML = '<div class="grid g2">' + kartu('Kartu ' + (sw ? 'Pelajar & QR Presensi' : 'Identitas'), (c ? '<div class="kid-layar">' + KartuID.html(c) + '</div>' : kosong('Kartu belum tersedia.', 'idcard')) +
        '<div class="info emas" style="margin-top:14px">' + ik('info') + '<span>' + catatan + '</span></div>' +
        '<div class="baris" style="margin-top:12px;justify-content:center"><button class="btn emas" data-aksi="cetak"' + (c ? '' : ' disabled') + '>' + ik('print', 'k') + ' Cetak kartu (PDF)</button></div>', { ikon: 'idcard' }) +
        kartu('Data Akun', '<table class="t">' + [['Nama', me.nama], ['Peran aktif', me.peranLabel + (me.sub && me.sub.length ? ' (' + me.sub.join(', ') + ')' : '')], ['Username / ID', me.id], sw ? ['Kelas', me.kelas] : me.nip ? ['NIP', me.nip] : null, me.jabatan ? ['Jabatan', me.jabatan] : null, me.tgl_lahir ? ['Tanggal lahir', F.tgl(me.tgl_lahir, true)] : null, ['Peran tersedia', (Sesi.boot.peranTersedia || []).map(function (p) { return (CC_PERAN[p] || {}).label || p; }).join(', ')]].filter(Boolean).map(function (r) { return '<tr><td class="redup" style="width:40%">' + esc(r[0]) + '</td><td><b>' + esc(r[1]) + '</b></td></tr>'; }).join('') + '</table>' +
          '<div class="baris" style="margin-top:16px"><button class="btn emas" onclick="Shell.gantiSandi()">' + ik('lock', 'k') + ' Ganti Sandi</button><button class="btn" onclick="Shell.aksesAkun()">' + ik('swap', 'k') + ' Akses Akun</button><button class="btn" onclick="Shell.tema()">' + ik('moon', 'k') + ' Mode gelap/terang</button></div>' +
          '<div class="info" style="margin-top:16px">' + ik('info') + '<span>Perubahan data pribadi (nama, NIP, foto, alamat) dilakukan oleh Tata Usaha / Super Admin agar tetap sinkron dengan Dapodik.</span></div>', { ikon: 'user' }) + '</div>' +
        Akun.preferensi();
      ctx.aksi('cetak', function () { if (c) KartuID.cetak([c], 'Kartu ' + me.nama); });
      Akun.pasang(ctx);
    });
  }
});

/* Preferensi aplikasi (menu Akun di HP): suara, tema, sinkron, pasang, keluar */
var Akun = {
  saklar: function (id, label, sub, on, ikon) { return '<label class="pref-baris" for="' + id + '"><span class="ik-kotak">' + ik(ikon) + '</span><span class="isi-lebar"><b>' + esc(label) + '</b><small>' + esc(sub) + '</small></span><input type="checkbox" class="saklar" id="' + id + '"' + (on ? ' checked' : '') + '></label>'; },
  tombol: function (aksi, label, sub, ikon, kls) { return '<button type="button" class="pref-baris' + (kls ? ' ' + kls : '') + '" data-aksi="' + aksi + '"><span class="ik-kotak' + (kls === 'merah' ? ' merah' : '') + '">' + ik(ikon) + '</span><span class="isi-lebar"><b>' + esc(label) + '</b><small>' + esc(sub) + '</small></span>' + ik('arrowR', 'k') + '</button>'; },
  preferensi: function () {
    return '<div class="kartu pref-kartu" style="margin-top:18px"><div class="kartu-kepala"><h3>' + ik('gear') + 'Preferensi Aplikasi</h3></div>' +
      Akun.saklar('pref-suara', 'Notifikasi suara', Suara.didukung() ? 'Nada & ucapan saat absen / scan QR berhasil atau gagal' : 'Peramban ini tidak mendukung audio', Suara.aktif(), 'dengar') +
      Akun.saklar('pref-tema', 'Mode gelap', 'Nyaman di malam hari & hemat baterai layar OLED', document.documentElement.dataset.tema === 'gelap', 'moon') +
      Akun.tombol('pref-uji-suara', 'Uji suara', 'Putar nada & ucapan contoh', 'dengar') +
      Akun.tombol('pref-sinkron', 'Sinkronkan data', 'Muat ulang data terbaru dari spreadsheet', 'sync') +
      (Pasang.e ? Akun.tombol('pref-pasang', 'Pasang aplikasi di HP', 'Tambahkan SIMONIKA ke layar utama', 'download') : '') +
      Akun.tombol('pref-keluar', 'Keluar', 'Akhiri sesi di perangkat ini', 'logout', 'merah') + '</div>';
  },
  pasang: function (ctx) {
    ctx.on('change', '#pref-suara', function (e, el) { Suara.atur(el.checked); UI.toast(el.checked ? 'Notifikasi suara aktif.' : 'Notifikasi suara dimatikan.', 'sukses'); });
    ctx.on('change', '#pref-tema', function () { Shell.tema(); });
    ctx.aksi('pref-uji-suara', function () { Suara.buka(); if (!Suara.aktif()) return UI.toast('Aktifkan dulu saklar Notifikasi suara.', 'peringatan'); var d = Suara.sukses(); Suara.ucap('Absen masuk berhasil. Tepat waktu.', { tunda: d }); });
    ctx.aksi('pref-sinkron', function (ds, b) { Shell.sinkron(b); });
    ctx.aksi('pref-pasang', function () { if (Pasang.e) Pasang.e.prompt(); });
    ctx.aksi('pref-keluar', function () { Shell.keluar(); });
  }
};

/* ---------- PENGUMUMAN ---------- */
/* ---------- PENGUMUMAN (v1.5): sasaran Untuk Semua/Guru/Siswa · jenis Akademik/Non-akademik ·
 *            sifat Biasa (hijau) / Penting (emas) / Sangat Penting (merah marun) ---------- */
var Pgm = {
  SIFAT: { 'Biasa': ['biasa', 'info', 'hijau'], 'Penting': ['penting', 'alert', 'emas'], 'Sangat Penting': ['sangat', 'alert', 'merah'] },
  URUT: ['Biasa', 'Penting', 'Sangat Penting'],
  SASARAN: { SEMUA: ['Untuk Semua', 'users', 'guru, siswa & orang tua'], GURU: ['Untuk Guru', 'idcard', 'guru & tenaga kependidikan'], SISWA: ['Untuk Siswa', 'graduation', 'siswa & orang tua/wali'], ORTU: ['Orang Tua', 'users', 'orang tua/wali'] },
  JENIS: { 'Akademik': ['book', 'biru'], 'Non-akademik': ['star', 'ungu'] },
  sifat: function (p) { return Pgm.SIFAT[p.sifat] ? p.sifat : (p.penting === true || p.penting === 'YA') ? 'Penting' : 'Biasa'; },
  sasaran: function (p) { var s = String(p.sasaran || '').toUpperCase(); return s === 'PEGAWAI' ? 'GURU' : s === 'SISWA_ORTU' ? 'SISWA' : Pgm.SASARAN[s] ? s : 'SEMUA'; },
  jenis: function (p) { return Pgm.JENIS[p.jenis] ? p.jenis : 'Akademik'; },
  kelola: function () { return Sesi.punya('SA KS WK'); },
  urut: function (a, b) { return (Pgm.URUT.indexOf(Pgm.sifat(b)) - Pgm.URUT.indexOf(Pgm.sifat(a))) || (String(a.tanggal) < String(b.tanggal) ? 1 : String(a.tanggal) > String(b.tanggal) ? -1 : 0); },
  lencanaSifat: function (s) { return lencana(s, Pgm.SIFAT[s][2]); },
  lencanaJenis: function (j) { return '<span class="lencana ' + Pgm.JENIS[j][1] + '">' + ik(Pgm.JENIS[j][0], 'k') + ' ' + esc(j) + '</span>'; },
  /* kartu pengumuman; o = { kelola, pratinjau } */
  kartu: function (p, o) {
    o = o || {};
    var sf = Pgm.sifat(p), S = Pgm.SIFAT[sf], sa = Pgm.sasaran(p), jn = Pgm.jenis(p), hari = F.hariIni(), status = '';
    if (o.kelola) {
      if (p.status === 'Draf') status = lencana('Draf', '');
      else if (p.tanggal && String(p.tanggal).slice(0, 10) > hari) status = lencana('Terjadwal ' + F.tgl(p.tanggal), 'biru');
      else if (p.sampai && String(p.sampai).slice(0, 10) < hari) status = lencana('Kedaluwarsa', '');
    }
    var redup = o.kelola && (p.status === 'Draf' || (p.sampai && String(p.sampai).slice(0, 10) < hari)), isi = String(p.isi || ''), panjang = isi.length > 320 && !o.pratinjau;
    return '<article class="pgm-kartu pgm-' + S[0] + (redup ? ' pgm-redup' : '') + '"' + (p.id ? ' data-id="' + esc(p.id) + '"' : '') + '>' +
      '<div class="pgm-pita">' + (sf === 'Sangat Penting' ? '<i class="pgm-denyut" aria-hidden="true"></i>' : ik(S[1], 'k')) + '<span>' + esc(sf === 'Biasa' ? 'Pengumuman' : sf) + '</span><span class="kanan">' + ik(Pgm.SASARAN[sa][1], 'k') + ' ' + esc(Pgm.SASARAN[sa][0]) + '</span></div>' +
      '<div class="pgm-badan"><div class="pgm-atas"><span class="pgm-ik">' + ik(sf === 'Biasa' ? 'megaphone' : 'alert') + '</span><div class="isi-lebar"><h3>' + esc(p.judul || 'Judul pengumuman') + '</h3><div class="pgm-meta">' + Pgm.lencanaJenis(jn) + status +
      '<span>' + ik('calendar', 'k') + ' ' + esc(F.tgl(p.tanggal || hari, true)) + '</span>' + (p.oleh ? '<span>· ' + esc(p.oleh) + '</span>' : '') + '</div></div>' +
      (o.kelola && p.id ? '<div class="pgm-aksi"><button class="tbl-ikon" title="Ubah" data-aksi="pgm-ubah" data-id="' + esc(p.id) + '">' + ik('edit') + '</button><button class="tbl-ikon" title="Hapus" style="color:var(--merah)" data-aksi="pgm-hapus" data-id="' + esc(p.id) + '">' + ik('trash') + '</button></div>' : '') + '</div>' +
      '<div class="pgm-isi' + (panjang ? ' potong5' : '') + '">' + esc(isi || 'Isi pengumuman…') + '</div>' + (panjang ? '<button class="btn-teks" data-aksi="pgm-buka">Baca selengkapnya</button>' : '') +
      (p.sampai ? '<div class="pgm-kaki">' + ik('clock', 'k') + ' Tampil sampai ' + esc(F.tgl(p.sampai, true)) + '</div>' : '') + '</div></article>';
  },
  /* daftar ringkas di dasbor */
  mini: function (x) {
    var sf = Pgm.sifat(x), S = Pgm.SIFAT[sf];
    return '<div class="item-daftar pgm-mini pgm-' + S[0] + '"><span class="ik-kotak ' + (S[2] === 'hijau' ? '' : S[2]) + '">' + ik(sf === 'Biasa' ? 'megaphone' : 'alert') + '</span><div class="isi-lebar"><b>' + esc(x.judul) + '</b>' + (sf !== 'Biasa' ? ' ' + Pgm.lencanaSifat(sf) : '') +
      '<div class="kecil redup potong2">' + esc(x.isi) + '</div><div class="mini redup">' + esc(Pgm.jenis(x)) + ' · ' + esc(Pgm.SASARAN[Pgm.sasaran(x)][0]) + ' · ' + F.tgl(x.tanggal) + (x.oleh ? ' · ' + esc(x.oleh) : '') + '</div></div></div>';
  },
  form: function (ctx, row) {
    var baru = !row, bisaWA = baru || row.status === 'Draf';
    var opsiSasaran = [['SEMUA', 'Untuk Semua — guru, siswa & orang tua'], ['GURU', 'Untuk Guru — guru & tenaga kependidikan'], ['SISWA', 'Untuk Siswa — siswa & orang tua/wali']].concat(row && Pgm.sasaran(row) === 'ORTU' ? [['ORTU', 'Orang tua saja (data lama)']] : []);
    UI.formModal({ judul: baru ? 'Buat Pengumuman' : 'Ubah Pengumuman', lebar: 'lebar', tombol: baru ? 'Terbitkan' : 'Simpan', sukses: baru ? 'Pengumuman tersimpan.' : 'Perubahan tersimpan.',
      nilai: row ? Object.assign({}, row, { sasaran: Pgm.sasaran(row), jenis: Pgm.jenis(row), sifat: Pgm.sifat(row) }) : { sasaran: ctx.q.untuk && Pgm.SASARAN[ctx.q.untuk] ? ctx.q.untuk : 'SEMUA', jenis: 'Akademik', sifat: 'Biasa', status: 'Terbit', tanggal: F.hariIni() },
      bidang: [{ k: 'judul', label: 'Judul', wajib: true, penuh: true, ph: 'mis. Jadwal Penilaian Akhir Semester' }, { k: 'isi', label: 'Isi pengumuman', tipe: 'area', baris: 5, wajib: true },
        { k: 'sasaran', label: 'Ditujukan', tipe: 'pilih', kosong: false, opsi: opsiSasaran }, { k: 'jenis', label: 'Jenis', tipe: 'pilih', kosong: false, opsi: ['Akademik', 'Non-akademik'] },
        { k: 'sifat', label: 'Sifat', tipe: 'pilih', kosong: false, opsi: [['Biasa', 'Biasa — hijau'], ['Penting', 'Penting — emas'], ['Sangat Penting', 'Sangat Penting — merah, tampil paling atas']] },
        { k: 'status', label: 'Status', tipe: 'pilih', kosong: false, opsi: [['Terbit', 'Terbit'], ['Draf', 'Draf (belum tampil)']] },
        { k: 'tanggal', label: 'Tanggal terbit', tipe: 'tanggal', bantu: 'Tanggal di masa depan = terjadwal.' }, { k: 'sampai', label: 'Tampil sampai (opsional)', tipe: 'tanggal' }]
        .concat(bisaWA ? [{ k: 'kirimWA', label: 'WhatsApp', tipe: 'centang', penuh: true, teks: 'Kirim juga lewat WhatsApp (hanya untuk sifat Penting & Sangat Penting)', bantu: 'Perlu saklar WA aktif di Konfigurasi Sistem. Untuk Guru → nomor pegawai · Untuk Siswa → nomor orang tua/wali · Untuk Semua → semua kontak.' }] : []),
      bawah: '<div class="pgm-pratinjau"><div class="mini redup" style="margin:14px 0 8px">' + ik('eye', 'k') + ' Pratinjau tampilan</div><div data-pratinjau></div></div>',
      saatBuka: function (m, frm) {
        var w = $('[data-pratinjau]', m.el), segar = function () { var d = UI.bacaForm(frm); w.innerHTML = Pgm.kartu(Object.assign({}, d, { oleh: row ? row.oleh : Sesi.me.nama }), { pratinjau: true }); };
        frm.addEventListener('input', segar); frm.addEventListener('change', segar); segar();
      },
      simpan: function (d) {
        var kirimWA = d.kirimWA === 'Y'; delete d.kirimWA; if (row) d.id = row.id;
        return TS('res.save', { r: 'pengumuman', row: d, kirimWA: kirimWA && d.sifat !== 'Biasa' }, ctx);
      } });
  }
};
function daftarPengumuman(p, batas) {
  p = (p || []).slice().sort(Pgm.urut).slice(0, batas || 5);
  if (!p.length) return kosong('Belum ada pengumuman.', 'megaphone');
  return p.map(Pgm.mini).join('');
}

Router.daftar('pengumuman', {
  judul: 'Pengumuman', kerangka: 'tabel',
  sub: function () { return 'Untuk semua · untuk guru · untuk siswa — akademik & non-akademik'; },
  muat: function () { return [['res.list', { r: 'pengumuman' }]]; },
  render: function (ctx) {
    return muatData(ctx).then(function (h) {
      if (ctx.basi()) return;
      var rows = h[0].slice().sort(Pgm.urut), kelola = Pgm.kelola(), me = Sesi.me, pegawai = me.role !== 'SW' && me.role !== 'OT';
      var untuk = ctx.q.untuk || '', st = ctx.st, fSifat = st.pgmSifat || '', fJenis = st.pgmJenis || '';
      HP.tandaiPengumuman();
      var grup = function (r) { var s = Pgm.sasaran(r); return s === 'ORTU' ? 'SISWA' : s; };
      var hit = function (k) { return rows.filter(function (r) { return !k || grup(r) === k; }).length; };
      var tabs = [['', 'Semua', 'megaphone', hit('')], ['SEMUA', 'Untuk Semua', 'users', hit('SEMUA')]].concat(pegawai ? [['GURU', 'Untuk Guru', 'idcard', hit('GURU')]] : []).concat([['SISWA', 'Untuk Siswa', 'graduation', hit('SISWA')]]).concat(kelola ? [['kelola', 'Kelola & Arsip', 'list']] : []);
      if (!tabs.some(function (t) { return t[0] === untuk; })) untuk = '';
      var head = UI.tab(tabs, untuk) + (untuk && Pgm.SASARAN[untuk] ? '<div class="mini redup" style="margin:10px 2px 0">' + ik(Pgm.SASARAN[untuk][1], 'k') + ' Ditujukan kepada ' + esc(Pgm.SASARAN[untuk][2]) + '.</div>' : '');
      ctx.aksi('tab', function (d) { Router.ke('pengumuman', d.v ? { untuk: d.v } : {}); });
      ctx.aksi('pgm-tambah', function () { Pgm.form(ctx, null); });
      var cari = function (id) { return rows.filter(function (r) { return String(r.id) === String(id); })[0]; };
      ctx.aksi('pgm-ubah', function (d) { var r = cari(d.id); if (r) Pgm.form(ctx, r); });
      ctx.aksi('pgm-hapus', function (d) { var r = cari(d.id); if (r) Sumber.hapus(ctx, { r: 'pengumuman', labelHapus: 'judul' }, r); });
      if (untuk === 'kelola') {
        ctx.el.innerHTML = head + '<div style="height:16px"></div><div id="t-pgm"></div>';
        Sumber.tabel($('#t-pgm', ctx.el), ctx, rows, {
          r: 'pengumuman', judul: 'Semua Pengumuman', ikon: 'megaphone', tulis: true, satuan: 'Pengumuman', labelHapus: 'judul', tombolTambah: 'Buat Pengumuman', urutAwal: ['tanggal', -1], cariJuga: ['isi', 'oleh'],
          tambah: function () { Pgm.form(ctx, null); }, ubah: function () { return false; },
          aksiLain: function (r) { return '<button class="tbl-ikon" title="Ubah" data-aksi="pgm-ubah" data-id="' + esc(r.id) + '">' + ik('edit') + '</button>'; },
          kolom: [{ k: 'judul', label: 'Judul', fmt: function (v, r) { return '<b>' + esc(v) + '</b><div class="mini redup potong" style="max-width:380px">' + esc(r.isi) + '</div>'; } },
            { k: 'sifat', label: 'Sifat', fmt: function (v, r) { return Pgm.lencanaSifat(Pgm.sifat(r)); } }, { k: 'jenis', label: 'Jenis', fmt: function (v, r) { return Pgm.lencanaJenis(Pgm.jenis(r)); } },
            { k: 'sasaran', label: 'Ditujukan', fmt: function (v, r) { return esc(Pgm.SASARAN[Pgm.sasaran(r)][0]); } }, { k: 'tanggal', label: 'Terbit', fmt: function (v) { return F.tgl(v); } }, { k: 'sampai', label: 'Tampil s.d.', fmt: function (v) { return v ? F.tgl(v) : '–'; } },
            { k: 'status', label: 'Status', fmt: function (v) { return lencana(v || 'Terbit', v === 'Draf' ? '' : 'hijau'); } }, { k: 'oleh', label: 'Oleh' }],
          filter: [{ k: 'sifat', label: 'Sifat' }, { k: 'jenis', label: 'Jenis' }, { k: 'sasaran', label: 'Ditujukan' }, { k: 'status', label: 'Status' }],
          klik: function (r) { UI.modal({ judul: 'Pengumuman', lebar: 'lebar', isi: Pgm.kartu(r, { pratinjau: true }) }); }
        });
        return;
      }
      var tampil = rows.filter(function (r) { return (!untuk || grup(r) === untuk) && (!fSifat || Pgm.sifat(r) === fSifat) && (!fJenis || Pgm.jenis(r) === fJenis); });
      var chip = function (grp, v, label, aktif, warna) { return '<button class="chip' + (aktif === v ? ' on' : '') + '" data-aksi="pgm-f" data-g="' + grp + '" data-v="' + esc(v) + '">' + (warna ? '<i class="pgm-titik pgm-' + warna + '"></i>' : '') + esc(label) + '</button>'; };
      var sangat = tampil.filter(function (r) { return Pgm.sifat(r) === 'Sangat Penting'; }).length;
      ctx.el.innerHTML = head +
        '<div class="pgm-filter"><div class="grup"><span class="lbl">Sifat</span>' + chip('sifat', '', 'Semua', fSifat) + chip('sifat', 'Sangat Penting', 'Sangat Penting', fSifat, 'sangat') + chip('sifat', 'Penting', 'Penting', fSifat, 'penting') + chip('sifat', 'Biasa', 'Biasa', fSifat, 'biasa') + '</div>' +
        '<div class="grup"><span class="lbl">Jenis</span>' + chip('jenis', '', 'Semua', fJenis) + chip('jenis', 'Akademik', 'Akademik', fJenis) + chip('jenis', 'Non-akademik', 'Non-akademik', fJenis) + '</div>' +
        (kelola ? '<button class="btn emas" data-aksi="pgm-tambah" data-t="tambah-pengumuman">' + ik('plus', 'k') + ' Buat Pengumuman</button>' : '') + '</div>' +
        (sangat ? '<div class="info merah" style="margin-bottom:14px">' + ik('alert') + '<span><b>' + sangat + ' pengumuman sangat penting</b> perlu segera dibaca dan ditindaklanjuti.</span></div>' : '') +
        (tampil.length ? '<div class="pgm-grid">' + tampil.map(function (r) { return Pgm.kartu(r, { kelola: kelola }); }).join('') + '</div>' : '<div class="kartu">' + kosong('Belum ada pengumuman pada pilihan ini.', 'megaphone') + '</div>');
      ctx.aksi('pgm-f', function (d) { if (d.g === 'sifat') st.pgmSifat = d.v; else st.pgmJenis = d.v; Router.render('pengumuman', Router.q, { diam: true }); });
      ctx.aksi('pgm-buka', function (d, el) { var isi = el.previousElementSibling; isi.classList.toggle('potong5'); el.textContent = isi.classList.contains('potong5') ? 'Baca selengkapnya' : 'Tutup'; });
    });
  }
});

/* ---------- PROFIL LEMBAGA ---------- */
/* ---------- v1.7: Logo Sekolah (kop surat & kartu) + Logo Aplikasi SIMONIKA, langsung dari Profil Lembaga ---------- */
var LogoProfil = {
  kartu: function (p) {
    var bolehKop = Sesi.punya('SA KS TU'), bolehApp = Sesi.punya('SA'), srcKop = p.logo_kop_id ? Drive.gambar(p.logo_kop_id, 400) : '';
    var unggah = function (jenis, ada) { return '<label class="btn kecil emas lp-unggah">' + ik('upload', 'k') + ' ' + (ada ? 'Ganti logo' : 'Unggah logo') + '<input type="file" accept="image/png,image/jpeg,image/webp" data-lp="' + jenis + '" hidden></label>'; };
    var slot = function (o) {
      return '<div class="lp-slot" data-slot="' + o.k + '"><div class="lp-gbr ' + o.latar + '">' + o.gbr + '</div><div class="lp-isi"><div class="lp-judul">' + o.judul + '</div><div class="mini redup">' + o.ket + '</div>' +
        '<div class="lp-status">' + o.status + '</div><div class="baris lp-aksi">' + o.aksi + '</div></div></div>';
    };
    var kop = slot({ k: 'kop', judul: 'Logo Sekolah', latar: 'putih',
      gbr: srcKop ? '<img src="' + esc(srcKop) + '" alt="Logo sekolah">' : (Logo.ada() ? '<img src="' + Logo.data.i192 + '" alt="" style="opacity:.55">' : Cetak.lambang()),
      ket: 'Dipakai di <b>kop surat</b>, SP, kwitansi, buku induk, laporan, dan <b>kartu ID</b>.',
      status: srcKop ? lencana('Terpasang', 'hijau') : lencana(Logo.ada() ? 'Belum diunggah · kop memakai logo aplikasi' : 'Belum diunggah · kop memakai lambang bawaan', 'emas'),
      aksi: bolehKop ? unggah('kop', !!srcKop) + (srcKop ? '<button type="button" class="btn kecil hantu" data-aksi="lp-hapus-kop">' + ik('trash', 'k') + ' Hapus</button>' : '') : '<span class="mini redup">Diubah oleh Super Admin, Kepala Sekolah, atau TU.</span>' });
    var app = slot({ k: 'app', judul: 'Logo Aplikasi SIMONIKA', latar: 'hijau',
      gbr: Logo.ada() ? '<img src="' + Logo.data.i192 + '" alt="Logo aplikasi">' : '<span class="lp-bawaan">' + ik('masjid') + '</span>',
      ket: 'Dipakai di <b>halaman masuk</b>, menu samping, ikon aplikasi saat dipasang di HP/laptop, dan tab peramban.',
      status: Logo.ada() ? lencana('Terpasang', 'hijau') : lencana('Memakai ikon bawaan SIMONIKA', 'biru'),
      aksi: bolehApp ? unggah('app', Logo.ada()) + '<a class="btn kecil hantu" href="#/pengaturan?tab=logo">' + ik('gear', 'k') + ' Warna & bentuk ikon</a>' + (Logo.ada() ? '<button type="button" class="btn kecil hantu" data-aksi="lp-hapus-app">' + ik('trash', 'k') + ' Hapus</button>' : '') : '<span class="mini redup">Diubah oleh Super Admin.</span>' });
    return kartu('Logo Sekolah & Aplikasi', '<div class="lp-dua">' + kop + app + '</div><p class="mini redup" style="margin:12px 0 0">' + ik('info', 'k') + ' Gunakan PNG transparan atau JPG persegi, minimal 512 × 512 px, agar tajam saat dicetak dan di layar HP.</p>', { ikon: 'image' });
  },
  /* Halaman masuk: foto latar (pengganti gambar bawaan) dan tulisannya */
  foto: function () {
    var boleh = Sesi.punya('SA'), ada = FotoMasuk.ada(), src = FotoMasuk.url || (ada ? '' : './img/masuk-sekolah-kecil.jpg');
    var x = Identitas.isi();
    var tulisan = '<div class="lp-teks"><div class="lp-judul">Tulisan di halaman masuk</div><table class="t">' + [['Judul aplikasi', x.judul], ['Nama sekolah', x.sekolah], ['Keterangan', x.keterangan], ['Sapaan', x.sapaan], ['Baris paling bawah', x.kaki]].map(function (r) { return '<tr><td class="redup">' + r[0] + '</td><td>' + esc(r[1]) + '</td></tr>'; }).join('') + '</table>' +
      (boleh ? '<button type="button" class="btn kecil emas" data-aksi="lp-tulisan">' + ik('edit', 'k') + ' Ubah tulisan</button>' : '') + '</div>';
    return kartu('Halaman Masuk', '<div class="lp-foto"><div class="lp-foto-gbr">' + (src ? '<img src="' + esc(src) + '" alt="Foto halaman masuk">' : '') + '</div><div class="lp-isi">' +
      '<div class="mini redup">Gambar latar di halaman masuk dan halaman Cek Keaslian Dokumen. Pakai foto <b>mendatar</b>; bagian penting sebaiknya di kiri atau tengah karena sisi kanan tertutup kotak Masuk.</div>' +
      '<div class="lp-status">' + (ada ? lencana('Foto sendiri terpasang', 'hijau') : lencana('Memakai gambar bawaan', 'biru')) + '</div><div class="baris lp-aksi">' +
      (boleh ? '<label class="btn kecil emas lp-unggah">' + ik('upload', 'k') + ' ' + (ada ? 'Ganti foto' : 'Unggah foto') + '<input type="file" accept="image/png,image/jpeg,image/webp" data-lp="foto" hidden></label>' +
        (ada ? '<button type="button" class="btn kecil hantu" data-aksi="lp-hapus-foto">' + ik('trash', 'k') + ' Kembali ke bawaan</button>' : '') : '<span class="mini redup">Diubah oleh Super Admin.</span>') +
      '</div></div></div>' + tulisan, { ikon: 'image' });
  },
  pasang: function (ctx, p) {
    var selesai = function (pesan) { UI.toast(pesan, 'sukses'); Sesi.muatBoot().catch(function () { }).then(function () { Router.muatUlang(); }); };
    ctx.on('change', 'input[data-lp]', function (e, inp) {
      var f = inp.files[0], jenis = inp.getAttribute('data-lp'), lbl = inp.parentNode; inp.value = ''; if (!f) return;
      var tombol = lbl; tombol.classList.add('sibuk');
      var kerja = jenis === 'foto' ? FotoMasuk.normalisasi(f).then(function (n) {
        if (n.tegak) UI.toast('Foto tegak dipotong di bagian atas dan bawah. Foto mendatar hasilnya lebih baik.', 'info');
        else if (n.kecil) UI.toast('Resolusi foto kecil; bisa terlihat buram di layar besar.', 'info');
        return TS('latar.simpan', { berkas: { data: n.data, nama: 'foto-masuk.jpg', mime: 'image/jpeg' } }, ctx)
          .then(function (info) { return FotoMasuk.pasang(info.v, n.data); }).then(function () { return 'Foto halaman masuk diganti. Perangkat lain ikut berganti saat membuka aplikasi.'; });
      }) : Logo.normalisasi(f).then(function (n) {
        if (n.kecil) UI.toast('Resolusi gambar kecil (' + n.lebar + ' × ' + n.tinggi + ' px); logo bisa terlihat buram.', 'info');
        var berkas = { data: n.data, nama: jenis === 'kop' ? 'logo-sekolah.png' : 'logo.png', mime: 'image/png' };
        if (jenis === 'kop') return TS('logo.kop.simpan', { berkas: berkas }, ctx).then(function () { return 'Logo sekolah terpasang di kop surat & kartu.'; });
        var lama = Logo.data || {};
        return Logo.penuhSendiri(n.data).then(function (penuh) {
          var kirim = { latar: lama.latar || Logo.LATAR, penuh: penuh ? 'N' : 'Y', berkas: berkas };
          return TS('logo.simpan', kirim, ctx).then(function (info) { return Logo.pasang({ v: info.v, latar: info.latar, penuh: info.penuh, data: n.data }); });
        }).then(function () { return 'Logo aplikasi diterapkan. Perangkat lain memperbarui ikonnya saat membuka aplikasi.'; });
      });
      kerja.then(function (pesan) { tombol.classList.remove('sibuk'); selesai(pesan); }, function (er) { tombol.classList.remove('sibuk'); UI.galat(er); });
    });
    ctx.aksi('lp-hapus-kop', function (x, b) {
      UI.konfirmasi('Hapus logo sekolah? Kop surat dan kartu kembali memakai logo aplikasi.', { bahaya: true, ok: 'Hapus Logo', judul: 'Hapus Logo Sekolah' }).then(function (y) {
        if (y) UI.sibuk(b, TS('logo.kop.hapus', {}, ctx)).then(function () { selesai('Logo sekolah dihapus.'); }, UI.galat);
      });
    });
    ctx.aksi('lp-tulisan', function () {
      var b = Identitas.bawaan();
      UI.formModal({ judul: 'Tulisan Halaman Masuk', nilai: p, sukses: 'Halaman masuk diperbarui. Perangkat lain ikut berganti saat membuka aplikasi.',
        bidang: [{ k: 'masuk_judul', label: 'Judul aplikasi', ph: b.judul, penuh: true }, { k: 'nama', label: 'Nama sekolah (dipakai juga di kartu ID & kop surat)', wajib: true, penuh: true },
          { k: 'masuk_keterangan', label: 'Keterangan di bawah nama sekolah', ph: b.keterangan, penuh: true }, { k: 'masuk_sapaan', label: 'Sapaan di kotak Masuk', ph: b.sapaan, penuh: true },
          { k: 'masuk_kaki', label: 'Baris paling bawah', ph: b.kaki, penuh: true }],
        bawah: '<p class="mini redup" style="margin-top:12px">Kolom yang dikosongkan memakai tulisan bawaan (tampil samar di dalam kolom).</p>',
        simpan: function (d) { return TS('profil.simpan', { data: d }, ctx).then(function (r) { return Sesi.muatBoot().catch(function () { }).then(function () { return r; }); }); } });
    });
    ctx.aksi('lp-hapus-foto', function (x, b) {
      UI.konfirmasi('Kembalikan halaman masuk ke <b>gambar bawaan</b> di semua perangkat?', { bahaya: true, ok: 'Kembali ke Bawaan', judul: 'Hapus Foto Halaman Masuk' }).then(function (y) {
        if (y) UI.sibuk(b, TS('latar.hapus', {}, ctx).then(function (info) { return FotoMasuk.reset(info.v); })).then(function () { selesai('Halaman masuk memakai gambar bawaan.'); }, UI.galat);
      });
    });
    ctx.aksi('lp-hapus-app', function (x, b) {
      UI.konfirmasi('Hapus logo aplikasi dan kembali ke <b>ikon bawaan SIMONIKA</b> di semua perangkat?', { bahaya: true, ok: 'Hapus Logo', judul: 'Hapus Logo Aplikasi' }).then(function (y) {
        if (y) UI.sibuk(b, TS('logo.hapus', {}, ctx).then(function (info) { return Logo.reset(info.v); })).then(function () { selesai('Logo aplikasi dihapus. Aplikasi memakai ikon bawaan.'); }, UI.galat);
      });
    });
  }
};

Router.daftar('profil-lembaga', {
  judul: 'Profil Lembaga',
  muat: function () { return [['profil.get', {}]]; },
  render: function (ctx) {
    return muatData(ctx).then(function (h) {
      if (ctx.basi()) return;
      var p = h[0] || {}, ubah = Sesi.punya('SA KS TU'), srcKop = p.logo_kop_id ? Drive.gambar(p.logo_kop_id, 300) : '';
      var lambangHero = srcKop ? '<img src="' + esc(srcKop) + '" alt="Logo sekolah" style="object-fit:contain">' : Logo.ada() ? '<img src="' + Logo.data.i192 + '" alt="Logo" style="object-fit:contain">' : ik('masjid');
      ctx.el.innerHTML = '<div class="grid g84"><div class="hero"><div class="hero-profil"><span class="avatar besar" style="border-radius:20px' + (srcKop || Logo.ada() ? ';background:' + (srcKop ? '#fff' : 'none') + ';border-color:transparent' : '') + '">' + lambangHero + '</span><div><span class="lencana-peran">NPSN ' + esc(p.npsn || '–') + ' · Akreditasi ' + esc(p.akreditasi || '–') + '</span><div class="nama" style="margin-top:8px">' + esc(p.nama || '') + '</div><div class="kecil" style="color:#c9d8d0">' + esc(p.alamat || '') + '</div><div class="kecil" style="color:var(--emas-1);margin-top:6px">' + esc(p.tagline || '') + '</div></div></div>' +
        (ubah || Sesi.punya('SA') ? '<div class="hero-aksi">' + (ubah ? '<button class="btn emas" data-aksi="ubah">' + ik('edit', 'k') + ' Ubah profil</button>' : '') + (Sesi.punya('SA') ? '<a class="btn btn-gelap" href="#/pengaturan?tab=logo">' + ik('image', 'k') + ' Logo & ikon aplikasi</a>' : '') + '</div>' : '') + '</div>' +
        kartu('Kontak', '<table class="t">' + [['Telepon', p.telepon], ['Email', p.email], ['Website', p.website], ['Kepala Sekolah', p.kepala_sekolah], ['NIP/NBM Kepala', p.nip_kepala], ['Ketua Yayasan / BPH', p.ketua_yayasan]].map(function (r) { return '<tr><td class="redup">' + r[0] + '</td><td><b>' + esc(r[1] || '–') + '</b></td></tr>'; }).join('') + '</table>', { ikon: 'building' }) + '</div>' +
        '<div style="margin-top:18px">' + LogoProfil.kartu(p) + '</div>' +
        '<div style="margin-top:18px">' + LogoProfil.foto() + '</div>' +
        '<div style="margin-top:18px">' + kartu('Kop Surat & Tanda Tangan', '<div class="kop-pratinjau">' + Cetak.kop(p) + '</div><div class="baris antara" style="margin-top:10px;gap:8px;flex-wrap:wrap"><span class="mini redup">Kop ini dipakai di SP, laporan perkembangan, kwitansi, buku induk, dan dokumen cetak lain. Ubah baris kop & kota titimangsa lewat <b>Ubah profil</b>.</span><button class="btn kecil" data-aksi="contoh-kop">' + ik('print', 'k') + ' Cetak contoh surat</button></div>', { ikon: 'file' }) + '</div>' +
        '<div class="grid g2" style="margin-top:18px">' + kartu('Visi', '<p style="font:700 17px/1.6 var(--f-judul)">' + esc(p.visi || '–') + '</p>', { ikon: 'target' }) + kartu('Misi', '<ol style="margin:0;padding-left:20px;line-height:1.8">' + String(p.misi || '').split(/\n|;/).filter(Boolean).map(function (m) { return '<li>' + esc(m.replace(/^\s*\d+[.)]\s*/, '')) + '</li>'; }).join('') + '</ol>', { ikon: 'list' }) + '</div>';
      LogoProfil.pasang(ctx, p);
      ctx.aksi('contoh-kop', function () {
        var sk = Cetak.sekolah(p);
        Cetak.buka('Contoh Kop Surat', Cetak.kop(p) + Cetak.judul('CONTOH SURAT KETERANGAN', '421.3/001/SMAM/' + F.hariIni().slice(0, 4)) +
          '<p>Yang bertanda tangan di bawah ini Kepala ' + esc(sk.nama) + ' menerangkan bahwa dokumen ini adalah <b>contoh tata letak</b> kop surat, titimangsa, dan blok tanda tangan SIMONIKA Terpadu.</p>' +
          Cetak.ttd({ tempat: sk.kota, baris: [[{ atas: 'Mengetahui,', jabatan: 'Ketua BPH / Yayasan', nama: sk.ketua_yayasan }, { jabatan: 'Kepala ' + sk.nama, nama: sk.kepala_sekolah, nip: sk.nip_kepala }]] }) + Cetak.kaki());
      });
      ctx.aksi('ubah', function () {
        UI.formModal({ judul: 'Ubah Profil Lembaga', lebar: 'lebar', nilai: p, sukses: 'Profil lembaga diperbarui.',
          bidang: [{ k: 'nama', label: 'Nama sekolah', wajib: true }, { k: 'npsn', label: 'NPSN' }, { k: 'akreditasi', label: 'Akreditasi' }, { k: 'telepon', label: 'Telepon', tipe: 'hp' }, { k: 'email', label: 'Email', tipe: 'email' }, { k: 'website', label: 'Website' },
            { k: 'kepala_sekolah', label: 'Kepala sekolah' }, { k: 'nip_kepala', label: 'NIP/NBM kepala' }, { k: 'ketua_yayasan', label: 'Ketua yayasan / BPH' }, { k: 'tagline', label: 'Tagline' }, { k: 'alamat', label: 'Alamat', tipe: 'area', baris: 2 },
            { k: 'visi', label: 'Visi', tipe: 'area', baris: 2 }, { k: 'misi', label: 'Misi (satu per baris)', tipe: 'area' },
            { tipe: 'html', html: '<h4 style="margin:6px 0 0">Kop surat & tanda tangan</h4><p class="mini redup" style="margin:2px 0 0">Dipakai di semua dokumen cetak: SP, laporan perkembangan, kwitansi, buku induk, kartu.</p>' },
            { k: 'kop_induk', label: 'Kop baris 1 (induk organisasi)', ph: 'YAYASAN PENDIDIKAN CONTOH', penuh: true },
            { k: 'kop_cabang', label: 'Kop baris 2 (pimpinan daerah)', ph: 'KABUPATEN CONTOH', penuh: true },
            { k: 'kota_ttd', label: 'Kota pada titimangsa', ph: 'Sumedang' }],
          bawah: '<p class="mini redup" style="margin-top:12px">' + ik('image', 'k') + ' Logo sekolah (kop surat) dan logo aplikasi diunggah di kartu <b>Logo Sekolah & Aplikasi</b> pada halaman ini.</p>',
          simpan: function (d) { return TS('profil.simpan', { data: d }, ctx).then(function (r) { return Sesi.muatBoot().catch(function () { }).then(function () { return r; }); }); } });
      });
    });
  }
});

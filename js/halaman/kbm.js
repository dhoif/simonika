/* =====================================================================
 * SIMONIKA — KBM: jurnal mengajar + layar sesi QR dinamis, validasi,
 * Kelas Belajar (video & dokumen), Rekapitulasi KBM, Asesmen Siswa
 * ===================================================================== */
function lampiranHtml(l) { l = l || []; if (!l.length) return '<span class="redup">–</span>'; return l.map(function (x) { var u = typeof x === 'string' ? x : (x.url || ''); var j = typeof x === 'string' ? x.replace(/^https?:\/\//, '').slice(0, 40) : (x.judul || u); return /^https?:\/\//.test(u) ? '<a href="' + esc(u) + '" target="_blank" rel="noopener">' + ik('link', 'k') + ' ' + esc(j) + '</a>' : esc(j); }).join('<br>'); }
function lampiranDariTeks(t) { return String(t || '').split(/\n+/).map(function (s) { return s.trim(); }).filter(Boolean).map(function (s) { return { url: s }; }); }
function lampiranKeTeks(l) { return (l || []).map(function (x) { return typeof x === 'string' ? x : x.url; }).join('\n'); }

/* ---------- JURNAL MENGAJAR (KBM) ---------- */
var JURNAL_TAB = [
  ['jurnal', 'Jurnal & Sesi QR', 'book', ''],
  ['presensi', 'Presensi Siswa Manual', 'clipboard', 'ajar'],
  ['matriks', 'Matriks Rekap', 'grid', '']
];
/* v1.7: tab guru tampil untuk setiap akun yang mengajar (termasuk Wakasek / Kepala Sekolah yang punya Penugasan Mengajar) */
function bolehTabJurnal(d) { return !d[3] || (d[3] === 'ajar' ? Sesi.mengajar() : Sesi.punya(d[3])); }
function tabJurnal(q) { var t = q.tab || 'jurnal', d = JURNAL_TAB.filter(function (x) { return x[0] === t; })[0]; return d && bolehTabJurnal(d) ? t : 'jurnal'; }
/* parameter matriks: bulanan (bln) atau rentang tanggal (dari–sampai) */
function paramMatriks(q) {
  var o = { id_kelas: q.k || '', id_mapel: q.m || '' };
  if (q.mode === 'rentang' && /^\d{4}-\d{2}-\d{2}$/.test(q.dari || '') && /^\d{4}-\d{2}-\d{2}$/.test(q.sampai || '')) { o.dari = q.dari; o.sampai = q.sampai; }
  else o.bulan = q.bln || F.hariIni().slice(0, 7);
  return o;
}
Router.daftar('jurnal', {
  judul: 'Jurnal Mengajar (KBM)', kerangka: 'tabel',
  sub: function (q) { var t = tabJurnal(q); return q.sesi ? 'Sesi KBM berlangsung · QR dinamis' : t === 'presensi' ? 'Presensi manual Hadir/Izin/Sakit/Alpa untuk siswa tanpa HP · data dari menu Data Siswa' : t === 'matriks' ? 'Matriks kehadiran siswa per pertemuan · bulanan atau rentang tanggal' : 'Buka sesi, presensi siswa & validasi jurnal'; },
  muat: function (q) {
    var t = tabJurnal(q);
    if (t === 'presensi') return [['kbm.manual', KbmManual.param(q)], ['libur.data', {}]];
    if (t === 'matriks') return [['kbm.matriks', paramMatriks(q)], ['libur.data', {}]];
    var a = [['kbm.list', {}]]; if (Sesi.me && Sesi.mengajar()) a.push(['kbm.penugasan', {}]); return a;
  },
  render: function (ctx) {
    var t = tabJurnal(ctx.q), daftar = JURNAL_TAB.filter(bolehTabJurnal);
    var tab = '<div class="ab-tab">' + UI.tab(daftar.map(function (x) { return [x[0], x[1], x[2]]; }), t) + '</div>';
    ctx.aksi('tab', function (d) { Router.ke('jurnal', d.v === 'jurnal' ? {} : { tab: d.v }); });
    return muatData(ctx).then(function (h) {
      if (ctx.basi()) return;
      if (t === 'presensi') return KbmManual.form(ctx, tab, h[0], h[1]);
      if (t === 'matriks') return KbmManual.matriks(ctx, tab, h[0], h[1]);
      var list = h[0], pen = h[1] || null, sa = pen && pen.sesiAktif;
      if (ctx.q.sesi && sa && sa.id_sesi === ctx.q.sesi) return Jurnal.layarSesi(ctx, sa);
      if (ctx.q.sesi && !sa) { location.replace('#/jurnal'); return; }
      Jurnal.daftar(ctx, list, pen, tab);
    });
  }
});
var Jurnal = {
  daftar: function (ctx, list, pen, tab) {
    var st = list.stat, validator = Sesi.kurikulum(), guru = !!pen, sa = pen && pen.sesiAktif;
    var s = '';
    if (sa) s += '<div class="info hijau" style="margin-bottom:16px;align-items:center"><span class="titik-live"></span><span class="isi-lebar">Sesi <b>' + esc(sa.mapel) + ' · ' + esc(sa.kelas) + '</b> (jam ke-' + esc(sa.jam_ke) + ') sedang berlangsung sejak ' + F.jam(sa.mulai) + '.</span><a class="btn kecil hijau" href="#/jurnal?sesi=' + esc(sa.id_sesi) + '">' + ik('qr', 'k') + ' Buka layar sesi</a></div>';
    if (guru && !sa) s += '<div class="hero" style="margin-bottom:18px"><div class="baris antara"><div><span class="lencana-peran">SESI KBM BARU</span><h2 style="margin:10px 0 4px">Mulai mengajar dengan QR dinamis</h2><div class="kecil" style="color:#c9d8d0">Siswa memindai QR yang berganti tiap ' + esc(Sesi.setting('QR_SESI_DETIK', 60)) + ' detik · posisi GPS diverifikasi · alpa otomatis saat sesi ditutup.</div></div><button class="btn emas" data-aksi="buka" style="min-height:48px">' + ik('plus') + ' Buka Sesi KBM</button></div>' +
      (pen.penugasan.length ? '<div class="baris" style="margin-top:14px">' + pen.penugasan.map(function (p) { return '<button class="chip" style="background:rgba(255,255,255,.08);color:#fff;border-color:rgba(247,192,74,.35)" data-aksi="buka" data-k="' + esc(p.id_kelas + '|' + p.id_mapel) + '">' + esc(p.mapel) + ' · ' + esc(p.kelas) + '</button>'; }).join('') + '</div>' : '<div class="info emas" style="margin-top:14px">' + ik('info') + '<span>Belum ada penugasan mengajar untuk akun ini. Minta Wakasek Kurikulum mengisi Penugasan Mengajar.</span></div>') + '</div>';
    s += '<div class="grid g4" style="margin-bottom:18px">' + kpi({ t: 'Total Jurnal', n: F.angka(st.total), ikon: 'book' }) + kpi({ t: 'Menunggu Validasi', n: F.angka(st.menunggu), ikon: 'clock', warna: 'emas' }) + kpi({ t: 'Valid', n: F.angka(st.valid), ikon: 'checkCircle', warna: 'biru' }) + kpi({ t: 'Perlu Revisi', n: F.angka(st.revisi), ikon: 'xCircle', warna: st.revisi ? 'merah' : 'ungu' }) + '</div><div id="t-jurnal"></div>';
    ctx.el.innerHTML = (tab || '') + s;
    var t = Tabel.buat($('#t-jurnal', ctx.el), {
      judul: validator ? 'Jurnal KBM · Validasi Wakasek Kurikulum' : 'Riwayat Jurnal KBM', ikon: 'book', data: list.rows, st: ctx.st.j = ctx.st.j || {}, pilih: validator, ekspor: { nama: 'Jurnal KBM' }, cari: 'Cari materi, guru, kelas…',
      kolom: [{ k: 'tanggal', label: 'Tanggal', fmt: function (v, r) { return '<b>' + F.tgl(v) + '</b><div class="mini redup">Jam ke-' + esc(r.jam_ke) + ' · ' + F.jam(r.dibuka) + (r.ditutup ? '–' + F.jam(r.ditutup) : '') + '</div>'; }, nilaiUrut: function (r) { return r.dibuka; } },
        !guru || validator ? { k: '_guru', label: 'Guru' } : null, { k: '_kelas', label: 'Kelas' }, { k: '_mapel', label: 'Mapel' },
        { k: 'materi', label: 'Materi', fmt: function (v) { return '<span class="potong" style="max-width:260px;display:inline-block">' + esc(v) + '</span>'; } },
        { k: 'hadir', label: 'Hadir', fmt: function (v, r) { return r.status === 'Berlangsung' ? '<span class="titik-live"></span> live' : esc(r.ringkasan_hadir || '–'); }, ekspor: function (r) { return r.ringkasan_hadir; } },
        { k: 'status', label: 'Status', fmt: function (v, r) { return lencana(v) + (r.catatan_validasi ? '<div class="mini redup" title="' + esc(r.catatan_validasi) + '">' + esc(String(r.catatan_validasi).slice(0, 30)) + '</div>' : ''); } }],
      filter: [{ k: 'status', label: 'Status' }, { k: '_kelas', label: 'Kelas' }, { k: '_mapel', label: 'Mapel' }].concat(!guru || validator ? [{ k: '_guru', label: 'Guru' }] : []),
      alat: validator ? '<button class="btn hijau kecil" data-aksi="validasi-massal">' + ik('check', 'k') + ' Validasi terpilih</button>' : '',
      aksi: function (r) { return '<button class="btn kecil" data-detail="' + esc(r.id) + '">' + ik('eye', 'k') + (validator && r.status === 'Diajukan' ? ' Validasi' : ' Detail') + '</button>'; },
      klik: function (r) { Jurnal.detail(ctx, r); }
    });
    ctx.on('click', '[data-detail]', function (e, b) { Jurnal.detail(ctx, list.rows.find(function (r) { return r.id === b.dataset.detail; })); });
    ctx.aksi('buka', function (d) { Jurnal.formBuka(ctx, pen, d.k); });
    ctx.aksi('validasi-massal', function (d, b) {
      var ids = t.terpilih().filter(function (id) { var r = list.rows.find(function (x) { return x.id === id; }); return r && r.status === 'Diajukan'; });
      if (!ids.length) return UI.toast('Centang jurnal berstatus Diajukan terlebih dahulu.');
      UI.konfirmasi('Validasi <b>' + ids.length + '</b> jurnal sekaligus sebagai <b>Valid</b>?', { ok: 'Validasi' }).then(function (y) { if (y) UI.sibuk(b, TS('kbm.validasiMassal', { ids: ids }, ctx)).then(function (r) { t.bersihkanPilihan(); UI.toast(r.jumlah + ' jurnal divalidasi.', 'sukses'); Router.muatUlang(); }, UI.galat); });
    });
    if (ctx.q.buka && guru && !sa) setTimeout(function () { if (!ctx.basi()) Jurnal.formBuka(ctx, pen, ctx.q.buka); }, 50);
  },
  formBuka: function (ctx, pen, kunci) {
    if (!pen.penugasan.length) return UI.toast('Belum ada penugasan mengajar.', 'galat');
    UI.formModal({ judul: 'Buka Sesi KBM', tombol: 'Buka Sesi & Tampilkan QR', sukses: false, nilai: { pen: kunci || (pen.penugasan[0].id_kelas + '|' + pen.penugasan[0].id_mapel), mode_qr: 'keduanya' },
      bidang: [{ k: 'pen', label: 'Kelas & mata pelajaran', tipe: 'pilih', kosong: false, wajib: true, penuh: true, opsi: pen.penugasan.map(function (p) { return [p.id_kelas + '|' + p.id_mapel, p.mapel + ' — ' + p.kelas]; }) },
        { k: 'jam_ke', label: 'Jam pelajaran ke-', wajib: true, ph: 'mis. 1-2' }, { k: 'mode_qr', label: 'Metode presensi', tipe: 'pilih', kosong: false, opsi: [['keduanya', 'QR dinamis + scan kartu'], ['dinamis', 'QR dinamis saja'], ['kartu', 'Scan kartu QR siswa saja']] },
        { k: 'materi', label: 'Materi pokok', wajib: true, penuh: true }, { k: 'tujuan', label: 'Tujuan pembelajaran', tipe: 'area', baris: 2 },
        { k: 'lampiran', label: 'Tautan lampiran (RPP/modul/foto kegiatan) — satu per baris', tipe: 'area', baris: 2, ph: 'https://drive.google.com/…' }],
      simpan: function (d) { var k = d.pen.split('|'); return T('kbm.buka', { id_kelas: k[0], id_mapel: k[1], jam_ke: d.jam_ke, materi: d.materi, tujuan: d.tujuan, mode_qr: d.mode_qr, lampiran: lampiranDariTeks(d.lampiran) }, { sesudah: [['kbm.penugasan', {}], ['kbm.list', {}]] }); },
      setelah: function (sa) { UI.toast('Sesi dibuka. Tampilkan QR ke siswa.', 'sukses'); Router.ke('jurnal', { sesi: sa.id_sesi }); }
    });
  },
  /* layar sesi: QR dihitung LOKAL dari kunci sesi (0 panggilan per rotasi), daftar hadir disegarkan tiap 5 dtk */
  layarSesi: function (ctx, sa) {
    var detik = +sa.detik || 60, kartu = sa.mode_qr !== 'dinamis', dinamis = sa.mode_qr !== 'kartu', live = null;
    Shell.judul('Sesi KBM · ' + sa.mapel + ' ' + sa.kelas, 'Jam ke-' + sa.jam_ke + ' · dimulai ' + F.jam(sa.mulai));
    ctx.el.innerHTML = '<div class="layar-sesi"><div class="qr-sesi" id="qr-sesi"><div class="baris antara"><span class="lencana-peran">' + esc(sa.mapel) + ' · ' + esc(sa.kelas) + '</span><span class="kecil" style="color:#c9d8d0"><span class="titik-live"></span> LIVE</span></div>' +
      (dinamis ? '<h3 style="margin:14px 0 4px">Pindai untuk presensi</h3><div class="kecil" style="color:#c9d8d0">Buka SIMONIKA › Scan QR, atau kamera HP</div><div class="qr-besar" style="margin-top:14px" id="qr-gambar"></div><div class="hitung-mundur"><i id="qr-mundur"></i></div><div class="kecil" style="color:#c9d8d0;margin-top:8px">QR berganti dalam <b id="qr-sisa">–</b> dtk · token <span class="mono" id="qr-tok"></span></div>'
        : '<div style="padding:40px 0">' + ik('idcard') + '<h3 style="margin:10px 0">Mode Scan Kartu</h3><div class="kecil" style="color:#c9d8d0">Pindai kartu QR pelajar satu per satu.</div></div>') +
      '<div class="baris" style="justify-content:center;margin-top:16px">' + (dinamis ? '<button class="btn btn-gelap" data-aksi="layar-penuh">' + ik('eye', 'k') + ' Layar penuh</button>' : '') + (kartu ? '<button class="btn emas" data-aksi="scan-kartu">' + ik('camera', 'k') + ' Scan kartu siswa</button>' : '') + '<button class="btn merah" data-aksi="tutup">' + ik('check', 'k') + ' Tutup Sesi</button></div></div>' +
      '<div class="kartu"><div class="kartu-kepala"><h3>' + ik('users') + 'Daftar Hadir</h3><span id="ring-hadir" class="lencana padat">–</span></div><div class="progres" style="margin-bottom:12px"><i id="bar-hadir" style="width:0"></i></div><div class="mini redup" style="margin-bottom:10px">Klik nama untuk koreksi manual (Izin/Sakit/Alpa/Hadir). Yang belum hadir saat sesi ditutup otomatis tercatat <b>Alpa</b>.</div><div class="daftar-hadir" id="daftar-hadir"><div class="tengah" style="grid-column:1/-1;padding:20px"><span class="putar"></span></div></div></div></div>';
    /* QR dinamis */
    var jendelaLalu = -1;
    var tik = function () {
      if (ctx.basi() || !document.body.contains(ctx.el)) return false;
      if (!dinamis) return true;
      var now = (Date.now() + API.selisih) / 1000, w = Math.floor(now / detik), sisa = Math.ceil((w + 1) * detik - now);
      if (w !== jendelaLalu) {
        jendelaLalu = w; var tok = Kripto.hmacB64url(String(w), sa.kunci).slice(0, 12);
        $('#qr-gambar', ctx.el).innerHTML = QR.svg(appUrl() + '#/scan?s=' + encodeURIComponent(sa.id_sesi) + '&t=' + tok, { ec: 'M' });
        $('#qr-tok', ctx.el).textContent = tok.slice(0, 4) + '…';
      }
      $('#qr-sisa', ctx.el).textContent = sisa; $('#qr-mundur', ctx.el).style.width = (sisa / detik * 100) + '%';
      return true;
    };
    var gambarHadir = function (d) {
      /* notifikasi suara: siswa yang baru tercatat hadir sejak penyegaran terakhir */
      if (live) { var lama = {}; (live.daftar || []).forEach(function (s) { lama[s.NIS] = s.status; }); var baru = (d.daftar || []).filter(function (s) { return s.status === 'H' && lama[s.NIS] !== 'H'; }); if (baru.length) { if (baru.length > 3) { Suara.ding(); Suara.ucap(baru.length + ' siswa baru hadir.', { tunda: 400 }); } else baru.forEach(function (s, i) { setTimeout(function () { Suara.siswaMasuk(s.nama); }, i * 1400); }); } }
      live = d; var el = $('#daftar-hadir', ctx.el); if (!el) return;
      el.innerHTML = d.daftar.map(function (s) { return '<button class="s ' + esc(s.status || '') + '" data-nis="' + esc(s.NIS) + '" title="' + esc(s.metode || '') + '">' + avatar(s.nama) + '<span class="isi-lebar potong" style="text-align:left">' + esc(s.nama) + (s.jam ? '<div class="mini">' + F.jam(s.jam) + '</div>' : '') + '</span><span class="st">' + esc(s.status || '·') + '</span></button>'; }).join('') || kosong('Roster kelas kosong.', 'users');
      $('#ring-hadir', ctx.el).textContent = d.hadir + ' / ' + d.total + ' hadir';
      $('#bar-hadir', ctx.el).style.width = (d.total ? d.hadir / d.total * 100 : 0) + '%';
    };
    var segarkan = function () { return API.panggil('kbm.sesiLive', { id_sesi: sa.id_sesi }, { diam: true }).then(gambarHadir, function (er) { if (er.code === 'NOT_FOUND' || /tidak aktif|ditutup/i.test(er.message)) location.replace('#/jurnal'); }); };
    ctx.nanti(function () {
      tik(); segarkan();
      var t1 = setInterval(function () { if (!tik()) clearInterval(t1); }, 1000);
      var t2 = setInterval(function () { if (ctx.basi() || !document.body.contains(ctx.el)) return clearInterval(t2); if (!document.hidden) segarkan(); }, 5000);
    });
    ctx.aksi('layar-penuh', function () { var e = $('#qr-sesi', ctx.el); if (document.fullscreenElement) document.exitFullscreen(); else if (e.requestFullscreen) e.requestFullscreen().catch(function () { }); });
    ctx.aksi('scan-kartu', function () {
      Pemindai.buka({ judul: 'Scan Kartu QR · ' + sa.kelas, petunjuk: 'Pindai kartu pelajar satu per satu.', contoh: 'SMNS.…',
        saatKode: function (kode) { return T('kbm.scanKartu', { id_sesi: sa.id_sesi, kode: kode }, { diam: true }).then(function (r) { segarkan(); return { ok: !r.duplikat, pesan: r.pesan }; }); } });
    });
    ctx.on('click', '#daftar-hadir [data-nis]', function (e, b) {
      var s = (live && live.daftar.find(function (x) { return x.NIS === b.dataset.nis; })) || {};
      var m = UI.modal({ judul: s.nama || b.dataset.nis, lebar: 'sempit', isi: '<div class="lbl-bidang">Ubah status kehadiran</div><div class="baris" style="margin-bottom:12px">' + [['H', 'Hadir'], ['I', 'Izin'], ['S', 'Sakit'], ['A', 'Alpa']].map(function (x) { return '<button class="chip' + (s.status === x[0] ? ' on' : '') + '" data-st="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div><div class="bidang"><label>Alasan / keterangan</label><input id="al-k" class="masukan" placeholder="mis. surat izin orang tua"></div>' });
      $$('[data-st]', m.el).forEach(function (c) { c.onclick = function () { UI.sibuk(c, T('kbm.koreksi', { id_sesi: sa.id_sesi, NIS: b.dataset.nis, status: c.dataset.st, alasan: $('#al-k', m.el).value }, { diam: true })).then(function () { m.tutup(); segarkan(); UI.toast('Status diperbarui.', 'sukses'); }, UI.galat); }; });
    });
    ctx.aksi('tutup', function () {
      var dsp = live ? live.daftar.filter(function (s) { return s.metode === 'Dispensasi'; }).length : 0, belum = live ? live.total - live.hadir - dsp : 0;   // v1.9
      UI.formModal({ judul: 'Tutup Sesi KBM', tombol: 'Tutup & Ajukan Jurnal', sukses: false, nilai: { materi: '' },
        atas: '<div class="info ' + (belum ? 'emas' : 'hijau') + '" style="margin-bottom:12px">' + ik('info') + '<span>' + (live ? live.hadir + ' dari ' + live.total + ' siswa hadir. ' : '') + (dsp ? '<b>' + dsp + ' siswa berdispensasi</b> tercatat Sakit/Izin. ' : '') + (belum ? belum + ' siswa yang belum hadir akan tercatat <b>Alpa</b>' + (Sesi.setting('NOTIF_ALPA_ORTU', 'YA') === 'YA' ? ' dan orang tua menerima notifikasi WA' : '') + '.' : 'Semua siswa tercatat.') + '</span></div>',
        bidang: [{ k: 'materi', label: 'Materi akhir (kosongkan bila sama)', penuh: true }, { k: 'lampiran', label: 'Tautan lampiran / foto kegiatan (satu per baris)', tipe: 'area', baris: 2 }],
        simpan: function (d) { var p = { id_sesi: sa.id_sesi }; if (d.materi) p.materi = d.materi; if (d.lampiran) p.lampiran = lampiranDariTeks(d.lampiran); return T('kbm.tutup', p, { sesudah: [['kbm.list', {}], ['kbm.penugasan', {}]] }); },
        setelah: function (r) { UI.toast(r.pesan, 'sukses'); location.hash = '#/jurnal'; } });
    });
  },
  detail: function (ctx, r) {
    var validator = Sesi.kurikulum(), milik = r.NIP === (Sesi.me.nip || Sesi.me.ref) || Sesi.punya('SA');
    var m = UI.modal({ judul: 'Jurnal · ' + r._mapel + ' ' + r._kelas, lebar: 'lebar', isi: '<div class="tengah" style="padding:30px"><span class="putar"></span></div>' });
    Q('kbm.detail', { id: r.id }).then(function (d) {
      var j = d.jurnal, p = d.presensi || [], n = { H: 0, I: 0, S: 0, A: 0 }; p.forEach(function (x) { n[x.status] = (n[x.status] || 0) + 1; });
      m.isi.innerHTML = '<div class="grid g2"><table class="t">' + [['Guru', j._guru], ['Tanggal', F.hari(j.tanggal) + ', ' + F.tgl(j.tanggal, true)], ['Jam ke', j.jam_ke + ' (' + F.jam(j.dibuka) + (j.ditutup ? '–' + F.jam(j.ditutup) : '') + ')'], ['Materi', j.materi], ['Tujuan', j.tujuan || '–']].map(function (x) { return '<tr><td class="redup" style="width:30%">' + x[0] + '</td><td>' + esc(x[1]) + '</td></tr>'; }).join('') +
        '<tr><td class="redup">Lampiran</td><td>' + lampiranHtml(j.lampiran) + '</td></tr><tr><td class="redup">Status</td><td>' + lencana(j.status) + (j.validator ? ' <span class="mini redup">oleh ' + esc(j.validator) + '</span>' : '') + (j.catatan_validasi ? '<div class="kecil">' + esc(j.catatan_validasi) + '</div>' : '') + '</td></tr></table>' +
        '<div><div class="baris" style="gap:16px;margin-bottom:12px">' + Grafik.cincin(j.total ? (n.H / j.total * 100) : 0, { ukuran: 80 }) + '<div>Hadir <b>' + n.H + '</b> · Izin <b>' + n.I + '</b> · Sakit <b>' + n.S + '</b> · Alpa <b style="color:var(--merah)">' + n.A + '</b><div class="mini redup">' + esc(j.ringkasan_hadir || '') + '</div></div></div>' +
        '<div class="daftar-hadir" style="max-height:300px;overflow:auto">' + p.map(function (x) { return '<div class="s ' + esc(x.status) + '" data-nis="' + esc(x.NIS) + '" title="' + esc((x.metode || '') + (x.alasan ? ' · ' + x.alasan : '')) + '"><span class="isi-lebar potong">' + esc(x.nama) + '</span><span class="st">' + esc(x.status) + '</span></div>'; }).join('') + '</div></div></div>' +
        (validator && j.status === 'Diajukan' ? '<hr class="pemisah"><div class="bidang"><label>Catatan validasi (wajib bila ditolak)</label><textarea id="cat-val" rows="2"></textarea></div><div class="baris" style="margin-top:10px;justify-content:flex-end"><button class="btn merah" data-k="Ditolak">' + ik('xCircle', 'k') + ' Tolak / minta revisi</button><button class="btn hijau" data-k="Valid">' + ik('checkCircle', 'k') + ' Valid</button></div>' : '') +
        (milik && j.status === 'Ditolak' ? '<hr class="pemisah"><div class="bidang"><label>Perbaiki materi</label><input id="rev-materi" class="masukan" value="' + esc(j.materi) + '"></div><div class="bidang" style="margin-top:8px"><label>Tautan lampiran (satu per baris)</label><textarea id="rev-lamp" rows="2">' + esc(lampiranKeTeks(j.lampiran)) + '</textarea></div><div class="baris" style="margin-top:10px;justify-content:flex-end"><button class="btn emas" id="btn-revisi">' + ik('send', 'k') + ' Ajukan ulang</button></div>' : '');
      $$('[data-k]', m.el).forEach(function (b) { b.onclick = function () { var cat = $('#cat-val', m.el).value.trim(); if (b.dataset.k === 'Ditolak' && !cat) { $('#cat-val', m.el).focus(); return UI.toast('Isi catatan penolakan.', 'galat'); } UI.sibuk(b, TS('kbm.validasi', { id: j.id, keputusan: b.dataset.k, catatan: cat }, ctx)).then(function () { m.tutup(); UI.toast('Jurnal ' + (b.dataset.k === 'Valid' ? 'divalidasi.' : 'dikembalikan untuk revisi.'), 'sukses'); Router.muatUlang(); }, UI.galat); }; });
      var br = $('#btn-revisi', m.el); if (br) br.onclick = function () { UI.sibuk(br, TS('kbm.revisi', { id: j.id, materi: $('#rev-materi', m.el).value, lampiran: lampiranDariTeks($('#rev-lamp', m.el).value) }, ctx)).then(function () { m.tutup(); UI.toast('Jurnal diajukan ulang.', 'sukses'); Router.muatUlang(); }, UI.galat); };
      if (milik && d.sesi && j.status !== 'Valid') $$('.daftar-hadir [data-nis]', m.el).forEach(function (el) { el.style.cursor = 'pointer'; el.onclick = function () {
        UI.konfirmasi('Ubah status <b>' + esc(el.textContent) + '</b>', { judul: 'Koreksi Kehadiran', ok: 'Simpan', input: { label: 'Status baru (H/I/S/A) + alasan, mis. "I surat izin"', wajib: true } }).then(function (v) {
          if (!v) return; var st = v.trim().charAt(0).toUpperCase(); if ('HISA'.indexOf(st) < 0) return UI.toast('Awali dengan H, I, S, atau A.', 'galat');
          T('kbm.koreksi', { id_sesi: d.sesi.id, NIS: el.dataset.nis, status: st, alasan: v.slice(1).trim() }).then(function () { m.tutup(); UI.toast('Kehadiran dikoreksi.', 'sukses'); Jurnal.detail(ctx, r); }, UI.galat);
        }); }; });
    }, function (er) { m.isi.innerHTML = kosong(er.message, 'alert'); });
  }
};

/* ---------- KELAS BELAJAR ---------- */
/* v1.7.1: penjelasan bila akun pengajar belum tercatat di Penugasan Mengajar (sebelumnya tombol kelola hilang tanpa alasan) */
function infoPenugasan(pen) {
  if (!pen || (pen.penugasan || []).length || Sesi.punya('SA') || !Sesi.mengajar()) return '';
  var i = pen.info || {}, lain = i.lainTA || [];
  return '<div class="info emas" style="margin-bottom:14px">' + ik('info') + '<span><b>Akun Anda belum tercatat di Penugasan Mengajar</b> tahun ajaran ' + esc(i.ta || '') +
    (i.nip ? ' (NIP ' + esc(i.nip) + ')' : ' — akun ini belum terhubung ke data pegawai') + ', sehingga tombol tambah, ubah, dan hapus belum muncul. ' +
    (lain.length ? 'Penugasan Anda tercatat di tahun ajaran <b>' + esc(lain.join(', ')) + '</b>. ' : '') +
    'Minta Super Admin atau Wakasek Kurikulum mengisi <b>Data Kelas &amp; Mapel → Penugasan Mengajar</b>.</span></div>';
}
Router.daftar('kelas-belajar', {
  judul: 'Kelas Belajar', kerangka: 'tabel',
  sub: function () { return 'Video episode, dokumen materi & tugas per mapel'; },
  muat: function (q) {
    if (q.t) return [['tugas.detail', { id: q.t }]];
    if (q.id) return [['kb.detail', { id: q.id }], ['tugas.list', { id_kelas_belajar: q.id }]].concat(Sesi.me && Sesi.mengajar() ? [['kbm.penugasan', {}]] : []);
    if (q.tab === 'supervisi' && Sesi.punya('SA KS WK KY PP')) return [['kb.supervisi', {}]];
    var a = [[q.tab === 'tugas' ? 'tugas.list' : 'kb.katalog', {}]]; if (Sesi.me && Sesi.mengajar()) a.push(['kbm.penugasan', {}]);
    if (q.tab !== 'tugas') a.push(['tugas.list', {}]);
    return a;
  },
  render: function (ctx) {
    return muatData(ctx).then(function (h) {
      if (ctx.basi()) return;
      if (ctx.q.t) return TugasKB.detail(ctx, h[0]);
      if (ctx.q.id) return KB.detail(ctx, h[0], h[1] || []);
      var sup = Sesi.punya('SA KS WK KY PP'), t = ctx.q.tab === 'supervisi' && sup ? 'supervisi' : ctx.q.tab === 'tugas' ? 'tugas' : 'katalog';
      var tg = t === 'tugas' ? h[0] : h[h.length - 1] || [], sw = Sesi.punya('SW OT');
      var nb = sw ? tg.filter(function (r) { return (r.siswa || []).some(function (s) { return s.status === 'Belum' || s.status === 'Revisi'; }); }).length : tg.reduce(function (a, r) { return a + (r.milik ? Math.max(0, (r.kumpul || 0) - (r.dinilai || 0)) : 0); }, 0);
      var daftar = [['katalog', 'Katalog', 'play'], ['tugas', 'Tugas', 'clipboard', nb || null, 'emas']]; if (sup) daftar.push(['supervisi', 'Supervisi Guru', 'shieldCheck']);
      var tab = UI.tab(daftar, t);
      ctx.aksi('tab', function (d) { Router.ke('kelas-belajar', { tab: d.v === 'katalog' ? '' : d.v }); });
      if (t === 'supervisi') { ctx.el.innerHTML = tab + '<div id="t-sup"></div>'; return KB.supervisi(ctx, h[0]); }
      if (t === 'tugas') { ctx.el.innerHTML = tab + '<div id="t-tgs"></div>'; return TugasKB.daftar(ctx, $('#t-tgs', ctx.el), h[0], Sesi.mengajar() ? h[1] : null); }
      KB.katalog(ctx, tab, h[0], Sesi.mengajar() ? h[1] : null, tg);
    });
  }
});
/* v1.9 KIRIM KE BEBERAPA KELAS SEKALIGUS — pilihan kelas & mapel yang diampu (mapel yang sama lebih dulu).
 * Dipakai form Kelas Belajar, unggah video, tautan YouTube, dokumen materi, dan tugas.
 * o = { pen, asal: 'kelas|mapel', judul, bantu, pilih: [kunci], ada: [kunci], tanda } */
var KelasLain = {
  pasang: function (el, o) {
    if (!el) return null;
    var lihat = {}, semua = ((o.pen && o.pen.penugasan) || []).map(function (p) { return { k: p.id_kelas + '|' + p.id_mapel, kelas: p.kelas, mapel: p.mapel, idm: p.id_mapel }; }).filter(function (x) { if (lihat[x.k]) return false; lihat[x.k] = 1; return true; })
      .sort(function (a, b) { return a.kelas.localeCompare(b.kelas, 'id', { numeric: true }); });
    var st = { asal: o.asal, pilih: {} }; (o.pilih || []).forEach(function (k) { if (lihat[k]) st.pilih[k] = 1; });
    var ada = {}; (o.ada || []).forEach(function (k) { ada[k] = 1; });
    var terpilih = function () { return semua.filter(function (x) { return st.pilih[x.k] && x.k !== st.asal; }); };
    var gambar = function () {
      var idm = String(st.asal || '').split('|')[1], lain = semua.filter(function (x) { return x.k !== st.asal; }), grup = {}, urut = [];
      el.hidden = !lain.length; if (!lain.length) { el.innerHTML = ''; return; }
      lain.forEach(function (x) { if (!grup[x.idm]) { grup[x.idm] = []; urut.push(x.idm); } grup[x.idm].push(x); });
      urut.sort(function (a, b) { return a === idm ? -1 : b === idm ? 1 : grup[a][0].mapel.localeCompare(grup[b][0].mapel, 'id'); });
      var html = function (m) {
        var g = grup[m], penuh = g.every(function (x) { return st.pilih[x.k]; });
        return '<div class="kls-grup"><div class="kls-mapel"><span>' + esc(g[0].mapel) + '</span>' + (g.length > 1 ? '<button type="button" data-kls-semua="' + esc(m) + '">' + (penuh ? 'Kosongkan' : 'Pilih semua') + '</button>' : '') + '</div><div class="kls-chip">' +
          g.map(function (x) { return '<label class="chip-cek"><input type="checkbox" data-kls="' + esc(x.k) + '"' + (st.pilih[x.k] ? ' checked' : '') + '><span>' + esc(x.kelas) + (ada[x.k] ? ' <small>' + esc(o.tanda || 'sudah ada') + '</small>' : '') + '</span></label>'; }).join('') + '</div></div>';
      };
      var utama = urut.filter(function (m) { return m === idm; }), sisa = urut.filter(function (m) { return m !== idm; }), n = terpilih().length;
      if (!utama.length && sisa.length === 1) { utama = sisa; sisa = []; }
      var buka = !utama.length || st.buka || sisa.some(function (m) { return grup[m].some(function (x) { return st.pilih[x.k]; }); });
      el.innerHTML = '<div class="kls-kepala"><div><b>' + ik('users', 'k') + ' ' + esc(o.judul || 'Kirim juga ke kelas lain') + '</b><small>' + (o.bantu || '') + '</small></div><span class="lencana ' + (n ? 'hijau' : '') + '" data-kls-jumlah>' + (n ? '+' + n + ' kelas' : 'opsional') + '</span></div>' +
        utama.map(html).join('') + (sisa.length ? '<details class="kls-lainnya"' + (buka ? ' open' : '') + '><summary>Mapel lain (' + sisa.length + ')</summary>' + sisa.map(html).join('') + '</details>' : '');
      var dt = $('details', el); if (dt) dt.addEventListener('toggle', function () { st.buka = dt.open; });
    };
    el.addEventListener('change', function (e) { var k = e.target.dataset && e.target.dataset.kls; if (!k) return; if (e.target.checked) st.pilih[k] = 1; else delete st.pilih[k]; gambar(); var f = $$('[data-kls]', el).filter(function (x) { return x.dataset.kls === k; })[0]; if (f) f.focus(); });
    el.addEventListener('click', function (e) {
      var b = e.target.closest('[data-kls-semua]'); if (!b) return; e.preventDefault();
      var g = semua.filter(function (x) { return x.idm === b.dataset.klsSemua && x.k !== st.asal; }), penuh = g.every(function (x) { return st.pilih[x.k]; });
      g.forEach(function (x) { if (penuh) delete st.pilih[x.k]; else st.pilih[x.k] = 1; }); gambar();
    });
    gambar();
    return { baca: function () { return terpilih().map(function (x) { return x.k; }); }, asal: function (k) { st.asal = k; gambar(); } };
  },
  wadah: '<div class="kls-lain" data-kls-lain></div>',
  ke: function (r) { return r && r.jumlahKelas > 1 ? ' di ' + r.jumlahKelas + ' kelas (' + r.namaKelas.join(', ') + ')' : ''; }
};
var KB = {
  katalog: function (ctx, tab, rows, pen, tugas) {
    var sw = Sesi.punya('SW'), bisaBuat = pen && pen.penugasan && pen.penugasan.length;
    var aktif = (tugas || []).filter(function (r) { return (r.siswa || []).some(function (s) { return s.status === 'Belum' || s.status === 'Revisi'; }); }).sort(function (a, b) { return a.tenggat < b.tenggat ? -1 : 1; });
    if (aktif.length) tab += '<div class="kartu tgs-strip"><div class="kartu-kepala"><h3>' + ik('clipboard') + 'Tugas yang harus dikerjakan</h3><a class="btn kecil hantu" href="#/kelas-belajar?tab=tugas">Semua tugas ' + ik('arrowR', 'k') + '</a></div>' + aktif.slice(0, 3).map(TugasKB.itemSiswa).join('') + '</div>';
    var st = ctx.st; st.f = st.f || '';
    var nMilik = rows.filter(function (r) { return r.milik; }).length;
    var mapel = Array.from(new Set(rows.map(function (r) { return r.mapel; }))).sort();
    var ajak = bisaBuat && !nMilik ? '<div class="kartu kb-ajak"><span class="ik-kotak emas">' + ik('video') + '</span><div class="isi-lebar"><b>Mulai Kelas Belajar pertama Anda</b><div class="kecil redup">Buat kelas untuk mapel yang Anda ampu, lalu unggah video berepisode dan dokumen materi. Siswa melihatnya setelah status Terbit.</div></div><button class="btn emas" data-aksi="buat">' + ik('plus', 'k') + ' Buat sekarang</button></div>' : '';
    ctx.el.innerHTML = tab + infoPenugasan(pen) + ajak + '<div class="baris antara" style="margin-bottom:16px"><div class="baris"><div class="cari">' + ik('search', 'k') + '<input class="masukan" id="cari-kb" placeholder="Cari kelas belajar…" value="' + esc(st.q || '') + '"></div><select class="masukan" id="f-kb" style="width:auto"><option value="">Semua mapel</option>' + mapel.map(function (m) { return '<option' + (m === st.f ? ' selected' : '') + '>' + esc(m) + '</option>'; }).join('') + '</select>' +
      (nMilik ? '<label class="chip-cek"><input type="checkbox" id="kb-milik"' + (st.milik ? ' checked' : '') + '><span>Milik saya (' + nMilik + ')</span></label>' : '') + '</div>' +
      (bisaBuat ? '<button class="btn emas" data-aksi="buat">' + ik('plus', 'k') + ' Buat Kelas Belajar</button>' : '') + '</div><div class="grid g3" id="grid-kb"></div>';
    var gambar = function () {
      var q = (st.q || '').toLowerCase(), d = rows.filter(function (r) { return (!st.f || r.mapel === st.f) && (!st.milik || r.milik) && (!q || (r.judul + ' ' + r.mapel + ' ' + r.guru + ' ' + r.kelas).toLowerCase().indexOf(q) >= 0); });
      $('#grid-kb', ctx.el).innerHTML = d.length ? d.map(function (r) {
        return '<a class="kartu rapat klik kb-kartu" href="#/kelas-belajar?id=' + esc(r.id) + '"><div class="sampul">' + (r.cover ? '<img loading="lazy" src="' + esc(Drive.gambar(r.cover, 640)) + '" alt="">' : ik('play', 'b')) + '<span class="lencana" style="position:absolute;left:10px;top:10px">' + esc(r.mapel) + '</span>' + (r.status !== 'Terbit' ? '<span class="lencana emas" style="position:absolute;right:10px;top:10px">' + esc(r.status) + '</span>' : '') + '</div>' +
          '<div class="kb-kartu-isi"><b style="font:700 16px var(--f-judul)">' + esc(r.judul) + '</b><div class="kecil redup">' + esc(r.guru) + ' · Kelas ' + esc(r.kelas) + '</div><div class="mini redup">' + ik('video', 'k') + ' ' + r.episode + ' episode · ' + ik('file', 'k') + ' ' + r.dokumen + ' dokumen' + (r.durasi ? ' · ' + Math.round(r.durasi / 60) + ' mnt' : '') + '</div>' +
          (r.progres && r.progres.length ? '<div style="margin-top:auto">' + r.progres.map(function (p) { var n = Math.round(p.persen || 0); return Grafik.progres(n, n >= 100 ? 'hijau' : '') + '<div class="mini redup" style="margin:4px 0 6px">' + (sw ? '' : esc(p.nama.split(' ')[0]) + ' · ') + n + '% selesai</div>'; }).join('') + '</div>' : r.milik ? '<span class="baris" style="margin-top:auto;gap:6px"><span class="lencana hijau">Milik Anda</span><span class="mini redup">' + ik('edit', 'k') + ' Kelola isi</span></span>' : '') + '</div></a>';
      }).join('') : '<div style="grid-column:1/-1">' + kosong(st.milik ? 'Anda belum punya Kelas Belajar.' : 'Belum ada Kelas Belajar.', 'play') + '</div>';
    };
    gambar();
    $('#cari-kb', ctx.el).oninput = debounce(function () { st.q = this.value; gambar(); }, 140);
    $('#f-kb', ctx.el).onchange = function () { st.f = this.value; gambar(); };
    var cm = $('#kb-milik', ctx.el); if (cm) cm.onchange = function () { st.milik = cm.checked; gambar(); };
    ctx.aksi('buat', function () { KB.formKelas(ctx, pen, null); });
  },
  formKelas: function (ctx, pen, kb, nEp) {
    var opsi = pen.penugasan.map(function (p) { return [p.id_kelas + '|' + p.id_mapel, p.mapel + ' — ' + p.kelas]; });
    if (kb && !opsi.some(function (o) { return o[0] === kb.id_kelas + '|' + kb.id_mapel; })) opsi.unshift([kb.id_kelas + '|' + kb.id_mapel, kb._mapel + ' — ' + kb._kelas]);
    var lain, kembar = ((kb && kb._kembar) || []).map(function (x) { return x.k; });
    var m = UI.formModal({ judul: kb ? 'Info Kelas Belajar' : 'Buat Kelas Belajar', sukses: false,
      nilai: kb ? Object.assign({ pen: kb.id_kelas + '|' + kb.id_mapel }, kb, { status: kb.status === 'Terbit' ? 'Terbit' : 'Draf' }) : { status: 'Draf', pen: opsi[0] && opsi[0][0] },
      bidang: [{ k: 'pen', label: 'Kelas & mapel', tipe: 'pilih', kosong: false, wajib: true, penuh: true, opsi: opsi }, { tipe: 'html', html: KelasLain.wadah }, { k: 'judul', label: 'Judul', wajib: true, penuh: true, ph: 'mis. Matematika Seru: Persamaan Kuadrat' }, { k: 'deskripsi', label: 'Deskripsi', tipe: 'area', baris: 3, ph: 'Tujuan belajar & cara mengikuti kelas ini' },
        { k: 'status', label: 'Status', tipe: 'pilih', kosong: false, opsi: [['Draf', 'Draf (belum terlihat siswa)'], ['Terbit', 'Terbit (terlihat siswa)']] }, { k: 'cover', label: 'Gambar sampul (opsional)', tipe: 'berkas', terima: 'image/*' }],
      berkas: { maksPx: 1280 }, tombol: kb ? 'Simpan' : 'Buat & isi episode',
      saatBuka: function (mm, frm) {
        var pil = $('[name=pen]', frm);
        lain = KelasLain.pasang($('[data-kls-lain]', frm), { pen: pen, asal: pil.value, ada: kembar, tanda: 'sudah ada', judul: kb ? 'Terapkan juga ke kelas lain' : 'Buat juga di kelas lain',
          bantu: kb ? 'Info kelas ini diterapkan dan materi yang belum ada ikut disalin ke kelas yang dicentang.' : 'Satu kali buat untuk beberapa kelas. Video, dokumen, dan tugas nanti juga bisa dikirim sekaligus.' });
        pil.addEventListener('change', function () { if (lain) lain.asal(pil.value); });
      },
      simpan: function (d) { var k = d.pen.split('|'), row = { id_kelas: k[0], id_mapel: k[1], judul: d.judul, deskripsi: d.deskripsi, status: d.status }; if (kb) row.id = kb.id; if (d.cover) row._berkas = Object.assign({ kolom: 'cover_id' }, d.cover); return TS('kb.simpan', { row: row, kelas_lain: lain ? lain.baca() : [] }, ctx); },
      setelah: function (h) {
        var s = h && h.disalin, isi = s && (s.episode || s.dokumen) ? ' ' + s.episode + ' episode & ' + s.dokumen + ' dokumen ikut disalin.' : '';
        UI.toast((kb ? 'Kelas Belajar diperbarui' : 'Kelas Belajar dibuat') + KelasLain.ke(h) + '.' + (kb ? isi : ' Lanjutkan dengan menambah episode.'), 'sukses');
        if (!kb && h && h.id) Router.ke('kelas-belajar', { id: h.id }); else Router.muatUlang(); } });
    if (kb && !nEp) {
      $('.modal-kaki', m.el).insertAdjacentHTML('afterbegin', '<button class="btn merah" type="button" id="hapus-kb" style="margin-right:auto">' + ik('trash', 'k') + ' Hapus kelas</button>');
      $('#hapus-kb', m.el).onclick = function () { UI.konfirmasi('Hapus Kelas Belajar <b>' + esc(kb.judul) + '</b>? Dokumennya ikut tidak tampil lagi.', { bahaya: true, ok: 'Hapus' }).then(function (y) { if (y) T('res.hapus', { r: 'kelas-belajar', id: kb.id }).then(function () { m.tutup(); UI.toast('Kelas Belajar dihapus.', 'sukses'); Router.ke('kelas-belajar', {}); }, UI.galat); }); };
    }
  },
  embed: function (e, milik) {
    if (!e) return '<div class="video kb-kosong-video">' + (milik ? '<div class="kb-cta">' + ik('video', 'b') + '<b>Belum ada episode</b><span class="kecil">Unggah video dari perangkat atau tempel tautan YouTube.</span><div class="baris" style="justify-content:center"><button class="btn emas" data-aksi="unggah-video">' + ik('upload', 'k') + ' Unggah video</button><button class="btn" data-aksi="tambah-yt">' + ik('play', 'k') + ' Tautan YouTube</button></div></div>' : kosong('Belum ada episode.', 'play')) + '</div>';
    var src = e.sumber === 'YouTube' ? 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(e.id_video) + '?rel=0&modestbranding=1' : Drive.pratinjau(e.id_video);
    return '<div class="video"><iframe src="' + esc(src) + '" title="' + esc(e.judul) + '" allow="accelerometer; autoplay; clipboard-write; encrypted-media; picture-in-picture; fullscreen" allowfullscreen loading="lazy"></iframe></div>';
  },
  /* satu baris dokumen: berkas Drive atau tautan */
  dok: function (x, milik, eps) {
    var url = /^https?:\/\//i.test(x.id_file), img = /image/.test(x.mime), ep = x.id_episode && eps ? eps.find(function (e) { return e.id === x.id_episode; }) : null;
    var buka = !x.id_file ? '<span class="mini redup">Berkas belum tersedia</span>' : url ? '<a class="btn kecil" target="_blank" rel="noopener" href="' + esc(x.id_file) + '">' + ik('link', 'k') + '<span class="kb-lbl"> Buka</span></a>' :
      '<a class="btn kecil" target="_blank" rel="noopener" href="' + esc(Drive.buka(x.id_file)) + '">' + ik('eye', 'k') + '<span class="kb-lbl"> Buka</span></a>' +
      '<button type="button" class="btn kecil hantu" title="Unduh ' + esc(x.nama_file || x.judul) + '" data-unduh-dok="' + esc(x.id_file) + '" data-nama="' + esc(x.nama_file || x.judul) + '">' + ik('download', 'k') + '<span class="kb-lbl"> Unduh</span></button>';
    return '<div class="item-daftar kb-dok"><span class="ik-kotak ' + (url ? 'hijau' : img ? 'emas' : 'biru') + '">' + ik(url ? 'link' : img ? 'image' : 'file') + '</span><div class="isi-lebar"><b>' + esc(x.judul) + '</b><div class="mini redup">' + esc(x.jenis || 'Modul') + (ep ? ' · Ep. ' + ep.urutan : '') + (x.ukuran ? ' · ' + F.ukuran(x.ukuran) : '') + (x.nama_file ? ' · ' + esc(x.nama_file) : '') + '</div></div>' + buka +
      (milik ? '<button type="button" class="tbl-ikon" title="Ubah dokumen" data-ubah-dok="' + esc(x.id) + '">' + ik('edit') + '</button><button type="button" class="tbl-ikon" style="color:var(--merah)" title="Hapus dokumen" data-hapus-dok="' + esc(x.id) + '">' + ik('trash') + '</button>' : '') + '</div>';
  },
  studio: function (kb, eps, docs, kembar) {
    var drafLain = (kembar || []).filter(function (x) { return x.status !== 'Terbit'; });
    var aksi = [['unggah-video', 'upload', 'Unggah video', 'Satu atau beberapa video sekaligus, otomatis jadi episode berurutan'], ['tambah-yt', 'play', 'Tautan YouTube', 'Tempel banyak tautan sekaligus, satu per baris'],
      ['tambah-dok', 'file', 'Dokumen materi', 'PDF, Word, PPT, gambar (maks. 8 MB) atau tautan'], ['ubah-kb', 'edit', 'Info kelas', 'Judul, deskripsi, sampul & status terbit']];
    var draf = eps.filter(function (e) { return e.status !== 'Terbit'; }).length;
    return '<div class="kartu kb-studio"><div class="kb-studio-kepala"><div><div class="mini redup" style="letter-spacing:.08em;font-weight:700">STUDIO GURU</div><h3 style="margin:2px 0 0">Kelola isi kelas</h3></div><div class="baris" style="gap:6px">' + lencana(kb.status === 'Terbit' ? 'Terbit' : 'Draf') + '<span class="lencana">' + eps.length + ' episode' + (draf ? ' · ' + draf + ' draf' : '') + '</span><span class="lencana">' + docs.length + ' dokumen</span></div></div>' +
      (kb.status !== 'Terbit' ? '<div class="kb-draf">' + ik('info', 'k') + '<span class="isi-lebar">Kelas ini masih <b>Draf</b>, siswa belum bisa melihatnya.</span><button type="button" class="btn kecil emas" data-aksi="terbitkan">' + ik('send', 'k') + ' Terbitkan</button>' + (drafLain.length ? '<button type="button" class="btn kecil" data-aksi="terbitkan" data-semua="1">' + ik('users', 'k') + ' Terbitkan di ' + (drafLain.length + 1) + ' kelas</button>' : '') + '</div>' : '') +
      ((kembar || []).length ? '<div class="kb-kembar">' + ik('users', 'k') + '<span>Kelas ini juga ada di: ' + kembar.map(function (x) { return '<a href="#/kelas-belajar?id=' + esc(x.id) + '">' + esc(x.kelas) + (x.mapel !== kb._mapel ? ' · ' + esc(x.mapel) : '') + '</a>' + (x.status !== 'Terbit' ? ' <small>(draf)</small>' : ''); }).join(', ') + '. Materi baru bisa dikirim sekaligus.</span></div>' : '') +
      '<div class="kb-aksi-grid">' + aksi.map(function (a) { return '<button type="button" class="kb-aksi" data-aksi="' + a[0] + '"><span class="ik-kotak emas">' + ik(a[1]) + '</span><span class="isi-lebar"><b>' + a[2] + '</b><small>' + a[3] + '</small></span></button>'; }).join('') + '</div></div>';
  },
  detail: function (ctx, d, tugas) {
    var kb = Object.assign({ _kembar: d.kembar || [] }, d.kb), eps = d.episode.slice().sort(function (a, b) { return a.urutan - b.urutan; }), sw = Sesi.punya('SW'), milik = d.milik, pr = d.progres || {};
    var tampil = eps.filter(function (e) { return milik || e.status === 'Terbit'; });
    var aktif = tampil.find(function (e) { return e.id === ctx.q.ep; }) || tampil.find(function (e) { return sw && (pr[e.id] || 0) < 90; }) || tampil[0];
    var adaEp = function (id) { return eps.some(function (e) { return e.id === id; }); };
    var dokEp = aktif ? d.dokumen.filter(function (x) { return x.id_episode === aktif.id; }) : [], umum = d.dokumen.filter(function (x) { return !x.id_episode || !adaEp(x.id_episode); });
    var nDok = {}; d.dokumen.forEach(function (x) { if (x.id_episode) nDok[x.id_episode] = (nDok[x.id_episode] || 0) + 1; });
    Shell.judul(kb.judul, kb._mapel + ' · Kelas ' + kb._kelas + ' · ' + kb._guru);
    ctx.el.innerHTML = '<div class="baris antara" style="margin-bottom:14px"><a class="btn kecil hantu" href="#/kelas-belajar">' + ik('arrowL', 'k') + ' Katalog</a>' + (sw ? '<div class="baris" style="min-width:220px"><span class="kecil redup">Progres Anda</span><div class="isi-lebar">' + Grafik.progres(d.persen, d.persen >= 100 ? 'hijau' : '') + '</div><b id="persen-kb">' + d.persen + '%</b></div>' : '') + '</div>' +
      (milik ? KB.studio(kb, eps, d.dokumen, d.kembar) : '') +
      '<div class="kb-tata"><div class="kb-utama"><div id="pemutar">' + KB.embed(aktif, milik) + '</div>' +
      (aktif ? '<div class="kartu" style="margin-top:14px"><div class="baris antara"><div><div class="mini redup">Episode ' + aktif.urutan + ' dari ' + tampil.length + (aktif.durasi ? ' · ' + esc(aktif.durasi) : '') + (aktif.status !== 'Terbit' ? ' · ' + lencana('Draf') : '') + '</div><h3 style="margin:4px 0">' + esc(aktif.judul) + '</h3></div>' +
        (sw ? '<button class="btn ' + ((pr[aktif.id] || 0) >= 90 ? 'hijau' : 'emas') + '" data-aksi="selesai" data-id="' + esc(aktif.id) + '">' + ik('checkCircle', 'k') + ((pr[aktif.id] || 0) >= 90 ? ' Sudah selesai' : ' Tandai selesai') + '</button>' : milik ? '<button class="btn kecil" data-ubah-ep="' + esc(aktif.id) + '">' + ik('edit', 'k') + ' Ubah episode</button>' : '') + '</div>' +
        (aktif.deskripsi ? '<p class="redup" style="margin-bottom:0;white-space:pre-line">' + esc(aktif.deskripsi) + '</p>' : '') +
        (dokEp.length || milik ? '<div class="kb-materi-ep"><div class="baris antara"><b class="kecil">' + ik('file', 'k') + ' Materi episode ini</b>' + (milik ? '<button type="button" class="btn kecil hantu" data-dok-ep="' + esc(aktif.id) + '">' + ik('plus', 'k') + ' Tambah</button>' : '') + '</div>' + (dokEp.length ? dokEp.map(function (x) { return KB.dok(x, milik); }).join('') : '<div class="mini redup" style="padding:8px 0">Belum ada dokumen khusus episode ini.</div>') + '</div>' : '') + '</div>'
        : '<div class="kartu" style="margin-top:14px"><h3 style="margin:0 0 4px">' + esc(kb.judul) + '</h3><p class="redup" style="margin:0">' + esc(kb.deskripsi || '') + '</p></div>') + '</div>' +
      TugasKB.kartuKB(tugas || [], milik) +
      '<div class="kartu kb-dok-umum"><div class="kartu-kepala"><h3>' + ik('file') + (dokEp.length || d.dokumen.length > umum.length ? 'Dokumen Umum' : 'Dokumen Materi') + '</h3>' + (milik ? '<button type="button" class="btn kecil" data-aksi="tambah-dok">' + ik('upload', 'k') + ' Tambah</button>' : '') + '</div>' + (umum.length ? umum.map(function (x) { return KB.dok(x, milik); }).join('') : kosong('Belum ada dokumen.', 'file')) + '</div>' +
      '<div class="kartu kb-daftar"><div class="kartu-kepala"><h3>' + ik('list') + 'Daftar Episode</h3><span class="lencana">' + tampil.length + '</span></div><div class="daftar-ep">' + tampil.map(function (e, i) {
        var p = pr[e.id] || 0;
        return '<div class="kb-ep' + (aktif && e.id === aktif.id ? ' on' : '') + (p >= 90 ? ' ok' : '') + '"><button type="button" class="kb-ep-main" data-ep="' + esc(e.id) + '"><span class="no">' + (p >= 90 ? '✓' : e.urutan) + '</span><span class="isi-lebar"><b class="kecil">' + esc(e.judul) + '</b><span class="mini redup kb-ep-meta">' + ik(e.sumber === 'YouTube' ? 'play' : 'video', 'k') + ' ' + (e.sumber === 'YouTube' ? 'YouTube' : 'Video') + (e.durasi ? ' · ' + esc(e.durasi) : '') + (nDok[e.id] ? ' · ' + ik('file', 'k') + ' ' + nDok[e.id] : '') + (e.status !== 'Terbit' ? ' · Draf' : '') + (sw && p && p < 90 ? ' · ' + p + '%' : '') + '</span></span></button>' +
          (milik ? '<span class="kb-ep-alat"><button type="button" class="tbl-ikon" title="Naikkan" data-geser="-1" data-i="' + i + '"' + (i ? '' : ' disabled') + '>' + ik('chevU', 'k') + '</button><button type="button" class="tbl-ikon" title="Turunkan" data-geser="1" data-i="' + i + '"' + (i < tampil.length - 1 ? '' : ' disabled') + '>' + ik('chevD', 'k') + '</button><button type="button" class="tbl-ikon" title="Ubah episode" data-ubah-ep="' + esc(e.id) + '">' + ik('edit', 'k') + '</button></span>' : '') + '</div>';
      }).join('') + (tampil.length ? '' : kosong('Belum ada episode.', 'video')) + '</div>' +
      (milik && tampil.length ? '<div class="baris" style="margin-top:10px;gap:6px"><button type="button" class="btn kecil isi-lebar" data-aksi="unggah-video">' + ik('upload', 'k') + ' Video</button><button type="button" class="btn kecil isi-lebar" data-aksi="tambah-yt">' + ik('play', 'k') + ' YouTube</button></div>' : '') + '</div></div>';
    if (sw && aktif && !(pr[aktif.id] > 0)) T('kb.progres', { id_kelas_belajar: kb.id, id_episode: aktif.id, persen: 10 }, { diam: true }).catch(function () { });
    ctx.on('click', '[data-ep]', function (e, b) { Router.ke('kelas-belajar', { id: kb.id, ep: b.dataset.ep }); });
    ctx.on('click', '[data-unduh-dok]', function (e, b) { Berkas.unduh(b.dataset.unduhDok, b.dataset.nama); });
    var tandai = function (id, b) {
      if ((pr[id] || 0) >= 90) return Promise.resolve();
      return UI.sibuk(b, T('kb.progres', { id_kelas_belajar: kb.id, id_episode: id, persen: 100, selesai: true })).then(function (r) {
        pr[id] = 100; Data.c[Data.kunci('kb.detail', { id: kb.id })] = { d: Object.assign({}, d, { progres: pr, persen: r.persen }), t: Date.now(), h: 0 };
        Object.keys(Data.c).forEach(function (k) { if (k.indexOf('kb.katalog') === 0 || k.indexOf('dash.data') === 0) Data.c[k].basi = true; });
        UI.toast('Alhamdulillah, episode selesai. Progres ' + r.persen + '%.', 'sukses');
        var nx = tampil[tampil.indexOf(aktif) + 1]; if (nx) Router.ke('kelas-belajar', { id: kb.id, ep: nx.id }); else Router.render(ctx.id, ctx.q, { diam: true });
      }, UI.galat);
    };
    ctx.aksi('selesai', function (ds, b) { tandai(ds.id, b); });
    if (!milik) return;
    ctx.aksi('tugas-kb', function () { Q('kbm.penugasan', {}).then(function (pen) { TugasKB.form(ctx, pen, null, kb); }, UI.galat); });
    ctx.aksi('ubah-kb', function () { Q('kbm.penugasan', {}).then(function (pen) { KB.formKelas(ctx, pen, kb, eps.length); }, UI.galat); });
    var denganPen = function (fn) { Q('kbm.penugasan', {}).then(fn, UI.galat); };   // v1.9: daftar kelas yang diampu untuk "kirim juga ke kelas lain"
    ctx.aksi('terbitkan', function (ds, b) { UI.sibuk(b, TS('kb.terbitkan', { id: kb.id, semua: !!ds.semua }, ctx)).then(function (r) { UI.toast('Kelas Belajar terbit. Siswa kelas ' + (r.namaKelas.join(', ') || kb._kelas) + ' kini bisa melihatnya.', 'sukses'); Router.muatUlang(); }, UI.galat); });
    ctx.aksi('unggah-video', function () { denganPen(function (pen) { KB.unggahVideo(ctx, kb, eps.length, pen); }); });
    ctx.aksi('tambah-yt', function () { denganPen(function (pen) { KB.tambahYoutube(ctx, kb, eps.length, pen); }); });
    ctx.aksi('tambah-dok', function () { denganPen(function (pen) { KB.formDok(ctx, kb, eps, null, '', pen); }); });
    ctx.on('click', '[data-dok-ep]', function (e, b) { denganPen(function (pen) { KB.formDok(ctx, kb, eps, null, b.dataset.dokEp, pen); }); });
    ctx.on('click', '[data-ubah-ep]', function (e, b) { KB.formEpisode(ctx, kb, eps.find(function (x) { return x.id === b.dataset.ubahEp; })); });
    ctx.on('click', '[data-ubah-dok]', function (e, b) { KB.formDok(ctx, kb, eps, d.dokumen.find(function (x) { return x.id === b.dataset.ubahDok; })); });
    ctx.on('click', '[data-geser]', function (e, b) {
      var i = +b.dataset.i, j = i + (+b.dataset.geser), ids = tampil.map(function (x) { return x.id; }); if (j < 0 || j >= ids.length) return;
      var t = ids[i]; ids[i] = ids[j]; ids[j] = t;
      UI.sibuk(b, TS('kb.episodeUrut', { id_kelas_belajar: kb.id, urutan: ids }, ctx)).then(function () { Router.muatUlang(); }, UI.galat);
    });
    ctx.on('click', '[data-hapus-dok]', function (e, b) { UI.konfirmasi('Hapus dokumen ini?', { bahaya: true, ok: 'Hapus' }).then(function (y) { if (y) TS('kb.dokumenHapus', { id: b.dataset.hapusDok }, ctx).then(function () { UI.toast('Dokumen dihapus.', 'sukses'); Router.muatUlang(); }, UI.galat); }); });
  },
  /* kirim 1 video: server membuat sesi unggah resumable Drive → peramban PUT langsung */
  kirimVideo: function (kb, f, progres, simpanXhr) {
    return T('kb.sesiUnggah', { id_kelas_belajar: kb.id, mime: f.type || 'video/mp4', nama: f.name, ukuran: f.size, origin: location.origin }, { diam: true }).then(function (r) {
      return new Promise(function (ok, gagal) {
        var x = new XMLHttpRequest(); if (simpanXhr) simpanXhr(x);
        x.open('PUT', r.url); x.setRequestHeader('Content-Type', f.type || 'video/mp4');
        x.upload.onprogress = function (e) { if (e.lengthComputable && progres) progres(e.loaded, e.total); };
        x.onload = function () { try { var j = JSON.parse(x.responseText); if (j.id) return ok(j.id); } catch (e) { } gagal(new Error('Unggah gagal (' + x.status + ').')); };
        x.onerror = function () { gagal(new Error('Koneksi terputus saat mengunggah.')); }; x.onabort = function () { gagal(new Error('Unggahan dibatalkan.')); };
        x.send(f);
      });
    });
  },
  durasi: function (f) {
    return new Promise(function (ok) {
      var v = document.createElement('video'), u = URL.createObjectURL(f), t = setTimeout(function () { ok(''); }, 5000);
      v.preload = 'metadata';
      v.onloadedmetadata = function () { clearTimeout(t); var s = Math.round(v.duration); URL.revokeObjectURL(u); if (!isFinite(s) || s <= 0) return ok(''); var j = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), d = s % 60; ok((j ? j + ':' + String(m).padStart(2, '0') : m) + ':' + String(d).padStart(2, '0')); };
      v.onerror = function () { clearTimeout(t); URL.revokeObjectURL(u); ok(''); };
      v.src = u;
    });
  },
  idYoutube: function (s) { var m = String(s || '').match(/(?:youtu\.be\/|v=|embed\/|shorts\/|live\/)([A-Za-z0-9_-]{11})/); return m ? m[1] : (/^[A-Za-z0-9_-]{11}$/.test(String(s || '').trim()) ? String(s).trim() : ''); },
  judulBerkas: function (nama) {   // "02_rumus-abc.mp4" → "Rumus abc" (nomor episode sudah tampil terpisah)
    var s = String(nama || '').replace(/\.\w{2,5}$/, '').replace(/_+/g, ' ').replace(/(\S)-(?=\S)/g, '$1 ').replace(/\s+/g, ' ').trim();
    var t = s.replace(/^(ep(isode)?\.?\s*)?\d{1,3}\s*[.)\-:]?\s+/i, ''); s = t || s;
    return s ? s.charAt(0).toUpperCase() + s.slice(1) : 'Episode';
  },
  /* v1.9: pilihan "kirim juga ke kelas lain" untuk materi; kelas kembaran (judul sama) otomatis tercentang */
  lainMateri: function (el, kb, pen) {
    var k = (kb._kembar || []).map(function (x) { return x.k; });
    return KelasLain.pasang(el, { pen: pen, asal: kb.id_kelas + '|' + kb.id_mapel, pilih: k, ada: k, tanda: 'sudah ada', judul: 'Kirim juga ke kelas lain', bantu: 'Masuk ke Kelas Belajar berjudul sama di kelas itu; bila belum ada, dibuatkan otomatis.' });
  },
  /* antrean unggah banyak video → 1 kali simpan episode */
  unggahVideo: function (ctx, kb, nEp, pen) {
    var antre = [], sibuk = false, xhr = null, batal = false;
    var m = UI.modal({ judul: 'Unggah Video Episode', lebar: 'lebar', isi:
      '<div class="unggah kb-zona" id="kv-zona">' + ik('upload') + '<div><b>Klik atau seret video ke sini</b></div><div class="mini redup">Boleh beberapa berkas sekaligus (MP4, WebM, MOV; maks. 4 GB per video). Urutan episode mengikuti daftar di bawah.</div><input type="file" accept="video/*" multiple></div>' +
      '<div id="kv-daftar" class="kb-antre"></div>' +
      '<div class="baris antara" style="margin-top:12px"><label class="baris kecil" style="gap:8px">Status episode <select class="masukan" id="kv-status" style="width:auto"><option value="Terbit">Terbit</option><option value="Draf">Draf</option></select></label><span class="mini redup" id="kv-ringkas"></span></div>' + KelasLain.wadah +
      '<p class="mini redup" style="margin:8px 0 0">' + 'Video diunggah langsung ke folder Drive sekolah (bukan lewat server aplikasi). Biarkan jendela ini terbuka sampai selesai.' + '</p>',
      kaki: '<button class="btn" data-tutup type="button">Tutup</button><button class="btn emas" id="kv-mulai" type="button" disabled>' + ik('upload') + ' Unggah & simpan</button>',
      saatTutup: function () { batal = true; if (xhr) try { xhr.abort(); } catch (e) { } } });
    var lain = KB.lainMateri($('[data-kls-lain]', m.el), kb, pen);
    var daftar = $('#kv-daftar', m.el), mulai = $('#kv-mulai', m.el), zona = $('#kv-zona', m.el), inp = $('input[type=file]', zona);
    var gambar = function () {
      daftar.innerHTML = antre.map(function (it, i) {
        var tx = { antri: 'Siap diunggah', unggah: 'Mengunggah ' + (it.p || 0) + '%…', ok: 'Terunggah ✓', gagal: it.pesan || 'Gagal' }[it.st];
        return '<div class="kb-antre-item ' + it.st + '" data-i="' + i + '"><span class="no">' + (nEp + i + 1) + '</span><div class="isi-lebar"><input class="masukan" data-judul="' + i + '" value="' + esc(it.judul) + '" aria-label="Judul episode ' + (nEp + i + 1) + '"' + (sibuk ? ' disabled' : '') + '><div class="mini redup kb-antre-info">' + esc(it.f.name) + ' · ' + F.ukuran(it.f.size) + (it.durasi ? ' · ' + it.durasi : '') + ' · <span class="kb-st">' + esc(tx) + '</span></div><div class="progres emas"' + (it.st === 'antri' ? ' hidden' : '') + '><i style="width:' + (it.st === 'ok' ? 100 : it.p || 0) + '%"></i></div></div>' +
          (sibuk ? '' : '<span class="kb-ep-alat"><button type="button" class="tbl-ikon" title="Naikkan" data-naik="' + i + '"' + (i ? '' : ' disabled') + '>' + ik('chevU', 'k') + '</button><button type="button" class="tbl-ikon" title="Keluarkan dari daftar" data-buang="' + i + '">' + ik('x', 'k') + '</button></span>') + '</div>';
      }).join('');
      var tot = antre.reduce(function (a, x) { return a + x.f.size; }, 0);
      $('#kv-ringkas', m.el).textContent = antre.length ? antre.length + ' video · ' + F.ukuran(tot) + ' · jadi episode ' + (nEp + 1) + (antre.length > 1 ? '–' + (nEp + antre.length) : '') : '';
      mulai.disabled = sibuk || !antre.length;
      zona.hidden = sibuk;
    };
    var perbarui = function (i) {
      var it = antre[i], el = $('.kb-antre-item[data-i="' + i + '"]', daftar); if (!el) return;
      el.className = 'kb-antre-item ' + it.st; var bar = $('.progres', el); bar.hidden = it.st === 'antri'; $('i', bar).style.width = (it.st === 'ok' ? 100 : it.p || 0) + '%';
      $('.kb-st', el).textContent = { antri: 'Siap diunggah', unggah: 'Mengunggah ' + (it.p || 0) + '%…', ok: 'Terunggah ✓', gagal: it.pesan || 'Gagal' }[it.st];
    };
    var tambah = function (files) {
      var baru = Array.prototype.filter.call(files, function (f) { return /^video\//.test(f.type) || /\.(mp4|webm|mov|m4v|mkv|avi)$/i.test(f.name); })
        .sort(function (a, b) { return a.name.localeCompare(b.name, 'id', { numeric: true }); });
      if (!baru.length) return UI.toast('Pilih berkas video.', 'peringatan');
      if (antre.length + baru.length > 40) return UI.toast('Maksimal 40 video sekali unggah.', 'peringatan');
      baru.forEach(function (f) { var it = { f: f, judul: KB.judulBerkas(f.name), st: 'antri', durasi: '' }; antre.push(it); KB.durasi(f).then(function (d) { it.durasi = d; if (!sibuk) gambar(); }); });
      gambar();
    };
    inp.onchange = function () { tambah(inp.files); inp.value = ''; };
    ['dragover', 'dragenter'].forEach(function (ev) { zona.addEventListener(ev, function (e) { e.preventDefault(); zona.classList.add('seret'); }); });
    ['dragleave', 'drop'].forEach(function (ev) { zona.addEventListener(ev, function () { zona.classList.remove('seret'); }); });
    zona.addEventListener('drop', function (e) { e.preventDefault(); tambah(e.dataTransfer.files); });
    daftar.addEventListener('input', function (e) { var i = e.target.dataset.judul; if (i != null) antre[+i].judul = e.target.value; });
    daftar.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b || sibuk) return;
      if (b.dataset.buang != null) { antre.splice(+b.dataset.buang, 1); gambar(); }
      else if (b.dataset.naik != null) { var i = +b.dataset.naik, t = antre[i]; antre[i] = antre[i - 1]; antre[i - 1] = t; gambar(); }
    });
    mulai.onclick = function () {
      var kosongJudul = antre.findIndex(function (x) { return !String(x.judul).trim(); });
      if (kosongJudul >= 0) { UI.toast('Judul episode ' + (nEp + kosongJudul + 1) + ' masih kosong.', 'peringatan'); var el = $('[data-judul="' + kosongJudul + '"]', daftar); if (el) el.focus(); return; }
      sibuk = true; gambar(); mulai.innerHTML = '<span class="putar"></span> Mengunggah…';
      antre.reduce(function (pr, it, i) {
        return pr.then(function () {
          if (batal || it.st === 'ok') return;
          it.st = 'unggah'; it.p = 0; perbarui(i);
          return KB.kirimVideo(kb, it.f, function (n, t) { it.p = Math.min(99, Math.round(n / t * 100)); perbarui(i); }, function (x) { xhr = x; })
            .then(function (id) { it.st = 'ok'; it.id = id; perbarui(i); }, function (er) { it.st = 'gagal'; it.pesan = er.message; perbarui(i); });
        });
      }, Promise.resolve()).then(function () {
        if (batal) return;
        var siap = antre.filter(function (x) { return x.st === 'ok'; });
        if (!siap.length) { sibuk = false; gambar(); mulai.innerHTML = ik('refresh') + ' Coba lagi'; return; }
        mulai.innerHTML = '<span class="putar"></span> Menyimpan episode…';
        return TS('kb.episodeMassal', { id_kelas_belajar: kb.id, kelas_lain: lain ? lain.baca() : [], status: $('#kv-status', m.el).value, daftar: siap.map(function (x) { return { judul: x.judul, sumber: 'Drive', id_video: x.id, durasi: x.durasi }; }) }, ctx).then(function (r) {
          antre = antre.filter(function (x) { return x.st !== 'ok'; }); nEp += r.jumlah;
          if (!antre.length) { m.tutup(); UI.toast(r.jumlah + ' episode baru tersimpan' + KelasLain.ke(r) + '.', 'sukses'); Router.muatUlang(); return; }
          sibuk = false; gambar(); mulai.innerHTML = ik('refresh') + ' Coba lagi yang gagal'; UI.toast(r.jumlah + ' episode tersimpan, ' + antre.length + ' video gagal diunggah.', 'peringatan');
        });
      }).catch(function (er) { sibuk = false; gambar(); mulai.innerHTML = ik('upload') + ' Unggah & simpan'; UI.galat(er); });
    };
  },
  /* tempel banyak tautan YouTube → banyak episode */
  tambahYoutube: function (ctx, kb, nEp, pen) {
    var judul = {}, durasi = {};
    var m = UI.modal({ judul: 'Episode dari YouTube', lebar: 'lebar', isi:
      '<div class="bidang"><label for="yt-teks">Tautan video YouTube</label><textarea class="masukan" id="yt-teks" rows="5" placeholder="https://youtu.be/…&#10;Judul episode | https://www.youtube.com/watch?v=…"></textarea><div class="bantu">Satu tautan per baris. Boleh diawali judul lalu tanda <b>|</b>. Pakai video <b>unlisted</b> agar hanya siswa yang mendapat tautannya.</div></div>' +
      '<div id="yt-daftar" class="kb-antre" style="margin-top:12px"></div>' +
      '<div class="baris antara" style="margin-top:12px"><label class="baris kecil" style="gap:8px">Status episode <select class="masukan" id="yt-status" style="width:auto"><option value="Terbit">Terbit</option><option value="Draf">Draf</option></select></label><span class="mini redup" id="yt-ringkas"></span></div>' + KelasLain.wadah,
      kaki: '<button class="btn" data-tutup type="button">Batal</button><button class="btn emas" id="yt-simpan" type="button" disabled>' + ik('check') + ' Simpan episode</button>' });
    var lain = KB.lainMateri($('[data-kls-lain]', m.el), kb, pen);
    var teks = $('#yt-teks', m.el), daftar = $('#yt-daftar', m.el), tombol = $('#yt-simpan', m.el), item = [];
    var urai = function () {
      var salah = 0;
      item = teks.value.split(/\n+/).map(function (l) { return l.trim(); }).filter(Boolean).map(function (l) {
        var bag = l.split('|'), url = bag.pop().trim(), j = bag.join('|').trim(), id = KB.idYoutube(url);
        if (!id) { salah++; return null; }
        return { id: id, judulAwal: j };
      }).filter(Boolean);
      daftar.innerHTML = item.map(function (x, i) {
        var no = nEp + i + 1, j = judul[x.id + '|' + i] != null ? judul[x.id + '|' + i] : (x.judulAwal || 'Episode ' + no);
        return '<div class="kb-antre-item ok"><img class="kb-yt-gambar" loading="lazy" alt="" onerror="this.style.visibility=\'hidden\'" src="https://i.ytimg.com/vi/' + esc(x.id) + '/mqdefault.jpg"><span class="no">' + no + '</span><div class="isi-lebar"><input class="masukan" data-j="' + i + '" value="' + esc(j) + '" aria-label="Judul episode ' + no + '"><div class="baris mini redup" style="gap:6px;margin-top:4px">youtu.be/' + esc(x.id) + ' · durasi <input class="masukan kb-durasi" data-d="' + i + '" value="' + esc(durasi[x.id + '|' + i] || '') + '" placeholder="mm:dd" aria-label="Durasi episode ' + no + '"></div></div></div>';
      }).join('') + (salah ? '<div class="mini" style="color:var(--merah)">' + salah + ' baris bukan tautan YouTube yang valid dan dilewati.</div>' : '');
      $('#yt-ringkas', m.el).textContent = item.length ? item.length + ' video · jadi episode ' + (nEp + 1) + (item.length > 1 ? '–' + (nEp + item.length) : '') : '';
      tombol.disabled = !item.length;
    };
    teks.addEventListener('input', debounce(urai, 250));
    daftar.addEventListener('input', function (e) { var t = e.target; if (t.dataset.j != null) judul[item[+t.dataset.j].id + '|' + t.dataset.j] = t.value; if (t.dataset.d != null) durasi[item[+t.dataset.d].id + '|' + t.dataset.d] = t.value; });
    tombol.onclick = function () {
      var rows = item.map(function (x, i) { return { judul: ($('[data-j="' + i + '"]', daftar).value || '').trim(), sumber: 'YouTube', id_video: x.id, durasi: ($('[data-d="' + i + '"]', daftar).value || '').trim() }; });
      var k = rows.findIndex(function (r) { return !r.judul; }); if (k >= 0) { UI.toast('Judul episode ' + (nEp + k + 1) + ' masih kosong.', 'peringatan'); $('[data-j="' + k + '"]', daftar).focus(); return; }
      UI.sibuk(tombol, TS('kb.episodeMassal', { id_kelas_belajar: kb.id, kelas_lain: lain ? lain.baca() : [], status: $('#yt-status', m.el).value, daftar: rows }, ctx)).then(function (r) { m.tutup(); UI.toast(r.jumlah + ' episode baru tersimpan' + KelasLain.ke(r) + '.', 'sukses'); Router.muatUlang(); }, UI.galat);
    };
  },
  formDok: function (ctx, kb, eps, dok, idEp, pen) {
    var tautan = dok && /^https?:\/\//i.test(dok.id_file), lain;
    UI.formModal({ judul: dok ? 'Ubah Dokumen Materi' : 'Tambah Dokumen Materi', sukses: false, setelah: function (r) { UI.toast(dok ? 'Dokumen diperbarui.' : 'Dokumen tersimpan' + KelasLain.ke(r) + '.', 'sukses'); Router.muatUlang(); }, berkas: { asli: true },
      nilai: dok ? Object.assign({}, dok, { sumber: tautan ? 'Tautan' : 'Berkas', url: tautan ? dok.id_file : '' }) : { jenis: 'Modul', sumber: 'Berkas', id_episode: idEp || '' },
      bidang: [{ k: 'sumber', label: 'Sumber', tipe: 'pilih', kosong: false, penuh: true, opsi: [['Berkas', 'Unggah berkas dari perangkat'], ['Tautan', 'Tautan (Google Drive/Docs/Slides, Canva, situs web)']] },
        { k: 'berkas', label: dok && !tautan ? 'Ganti berkas (opsional)' : 'Berkas (PDF, Word, PowerPoint, Excel, gambar · maks. 8 MB)', tipe: 'berkas', terima: '.pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,image/*', bantu: 'Berkas lebih besar? Simpan di Google Drive lalu pilih sumber Tautan.' },
        { k: 'url', label: 'Tautan', tipe: 'url', penuh: true, ph: 'https://docs.google.com/…', bantu: 'Pastikan aksesnya "Siapa saja yang memiliki link" agar siswa bisa membuka.' },
        { k: 'judul', label: 'Judul dokumen', penuh: true, ph: 'Kosongkan untuk memakai nama berkas' },
        { k: 'jenis', label: 'Jenis', tipe: 'pilih', kosong: false, opsi: ['Modul', 'Ringkasan', 'LKPD', 'Latihan', 'Slide', 'Rubrik', 'Tautan', 'Lainnya'] },
        { k: 'id_episode', label: 'Terkait episode', tipe: 'pilih', kosong: '— Umum (semua episode) —', opsi: eps.map(function (e) { return [e.id, e.urutan + '. ' + e.judul]; }) }].concat(dok ? [] : [{ tipe: 'html', html: KelasLain.wadah }]),
      saatBuka: function (m, frm) {
        lain = dok ? null : KB.lainMateri($('[data-kls-lain]', frm), kb, pen);
        var pilih = $('[name=sumber]', frm), atur = function () { var t = pilih.value === 'Tautan'; $('.bidang[data-k=berkas]', frm).hidden = t; $('.bidang[data-k=url]', frm).hidden = !t; var j = $('[name=jenis]', frm); if (t && j.value === 'Modul' && !dok) j.value = 'Tautan'; };
        pilih.onchange = atur; atur();
      },
      simpan: function (dt) {
        if (dt.sumber === 'Berkas' && !dt.berkas && !(dok && !tautan)) throw new ApiError('VALIDATION', 'Pilih berkas dokumen.', { berkas: 'Wajib' });
        if (dt.sumber === 'Tautan' && !/^https?:\/\/\S+\.\S+/i.test(dt.url || '')) throw new ApiError('VALIDATION', 'Tautan harus diawali https://', { url: 'Tempel tautan lengkap' });
        var p = Object.assign({ id_kelas_belajar: kb.id }, dt); if (dok) p.id = dok.id; if (lain) p.kelas_lain = lain.baca(); if (dt.sumber !== 'Berkas') delete p.berkas;
        return TS('kb.dokumenSimpan', p, ctx);
      } });
  },
  formEpisode: function (ctx, kb, ep) {
    var m = UI.formModal({ judul: ep ? 'Ubah Episode ' + ep.urutan : 'Tambah Episode', sukses: 'Episode tersimpan.', nilai: ep ? Object.assign({}, ep, { id_video: ep.sumber === 'YouTube' ? 'https://youtu.be/' + ep.id_video : ep.id_video, status: ep.status === 'Terbit' ? 'Terbit' : 'Draf' }) : { sumber: 'YouTube', status: 'Terbit' },
      bidang: [{ k: 'judul', label: 'Judul episode', wajib: true, penuh: true }, { k: 'sumber', label: 'Sumber video', tipe: 'pilih', kosong: false, opsi: [['YouTube', 'YouTube (unlisted)'], ['Drive', 'Video unggahan (Drive)']] }, { k: 'durasi', label: 'Durasi', ph: 'mis. 12:30' },
        { k: 'id_video', label: 'Tautan YouTube / ID video Drive', wajib: true, penuh: true, ph: 'https://youtu.be/…', bantu: 'Atau ganti dengan video dari perangkat (otomatis mengisi kolom ini).' },
        { tipe: 'html', html: '<div class="baris"><button type="button" class="btn kecil" id="unggah-video">' + ik('upload', 'k') + ' ' + (ep ? 'Ganti dengan video lain' : 'Unggah video') + '</button><span class="mini redup" id="status-unggah"></span></div><div class="progres emas" style="margin-top:6px" hidden id="bar-unggah"><i style="width:0"></i></div>' },
        { k: 'deskripsi', label: 'Deskripsi / tugas singkat', tipe: 'area', baris: 3 }, { k: 'status', label: 'Status', tipe: 'pilih', kosong: false, opsi: ['Terbit', 'Draf'] }],
      tombol: 'Simpan Episode',
      simpan: function (d) { var row = Object.assign({ id_kelas_belajar: kb.id }, d); if (ep) row.id = ep.id; return TS('kb.episodeSimpan', { row: row }, ctx); } });
    if (ep) $('.modal-kaki', m.el).insertAdjacentHTML('afterbegin', '<button class="btn merah" type="button" id="hapus-ep" style="margin-right:auto">' + ik('trash', 'k') + ' Hapus</button>');
    var he = $('#hapus-ep', m.el); if (he) he.onclick = function () { UI.konfirmasi('Hapus episode <b>' + esc(ep.judul) + '</b>? Nomor episode sesudahnya ikut bergeser.', { bahaya: true, ok: 'Hapus' }).then(function (y) { if (y) TS('kb.episodeHapus', { id: ep.id }, ctx).then(function () { m.tutup(); UI.toast('Episode dihapus.', 'sukses'); Router.ke('kelas-belajar', { id: kb.id }); }, UI.galat); }); };
    $('#unggah-video', m.el).onclick = function () {
      var inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'video/*';
      inp.onchange = function () {
        var f = inp.files[0]; if (!f) return; var stt = $('#status-unggah', m.el), bar = $('#bar-unggah', m.el), simpan = $('[data-simpan]', m.el);
        stt.textContent = 'Menyiapkan unggahan…'; bar.hidden = false; simpan.disabled = true;
        KB.durasi(f).then(function (d) { if (d) $('[name=durasi]', m.el).value = d; });
        KB.kirimVideo(kb, f, function (n, t) { var p = Math.round(n / t * 100); $('i', bar).style.width = p + '%'; stt.textContent = 'Mengunggah ' + p + '% · ' + F.ukuran(n) + ' / ' + F.ukuran(t); })
          .then(function (id) { $('[name=sumber]', m.el).value = 'Drive'; $('[name=id_video]', m.el).value = id; var j = $('[name=judul]', m.el); if (!j.value) j.value = KB.judulBerkas(f.name); stt.textContent = 'Selesai ✓ Klik Simpan Episode.'; simpan.disabled = false; },
            function (er) { stt.textContent = er.message; simpan.disabled = false; UI.galat(er); });
      };
      inp.click();
    };
  },
  supervisi: function (ctx, rows) {
    Tabel.buat($('#t-sup', ctx.el), {
      judul: 'Supervisi Kelas Belajar per Guru', ikon: 'shieldCheck', data: rows, kunci: 'NIP', st: ctx.st.sup = ctx.st.sup || {}, ekspor: { nama: 'Supervisi Kelas Belajar' },
      kolom: [{ k: 'guru', label: 'Guru', fmt: function (v, r) { return '<div class="sel-orang">' + avatar(v) + '<div><b>' + esc(v) + '</b><small>' + esc(r.NIP) + '</small></div></div>'; } }, { k: 'kelas', label: 'Kelas belajar', angka: true }, { k: 'terbit', label: 'Terbit', angka: true }, { k: 'episode', label: 'Episode', angka: true }, { k: 'dokumen', label: 'Dokumen', angka: true },
        { k: 'rataProgres', label: 'Rata progres siswa', fmt: function (v) { return '<div style="min-width:120px">' + Grafik.progres(v) + '<span class="mini">' + v + '%</span></div>'; }, ekspor: function (r) { return r.rataProgres; } }, { k: 'lengkap', label: 'Kelengkapan', fmt: function (v) { return lencana(v); } }],
      filter: [{ k: 'lengkap', label: 'Kelengkapan' }]
    });
  }
};

/* ---------- TUGAS KELAS BELAJAR (LMS): beri tugas, kumpulkan, nilai → Penilaian ---------- */
var TugasKB = {
  WARNA: { Belum: 'emas', Dikumpulkan: 'biru', Dinilai: 'hijau', Revisi: 'ungu', Terlewat: 'merah' },
  LABEL: { Belum: 'Belum dikerjakan', Dikumpulkan: 'Sudah dikumpulkan', Dinilai: 'Sudah dinilai', Revisi: 'Perlu revisi', Terlewat: 'Tidak dikumpulkan' },
  status: function (s) { return '<span class="lencana ' + (TugasKB.WARNA[s] || '') + '">' + esc(TugasKB.LABEL[s] || s || '–') + '</span>'; },
  ms: function (t) { var d = new Date(String(t || '').replace(' ', 'T').slice(0, 16) + ':00+07:00'); return isNaN(d) ? null : d.getTime(); },
  sisa: function (tenggat) {
    var t = TugasKB.ms(tenggat); if (t == null) return '';
    var m = Math.round((t - (Date.now() + (API.selisih || 0))) / 60000), a = Math.abs(m), h = Math.floor(a / 1440), j = Math.floor(a % 1440 / 60), n = a % 60;
    var teks = h ? h + ' hari' + (j ? ' ' + j + ' jam' : '') : j ? j + ' jam' + (n ? ' ' + n + ' mnt' : '') : n + ' menit';
    return m >= 0 ? 'Sisa ' + teks : 'Lewat ' + teks;
  },
  waktu: function (s) { return s ? F.hari(s) + ', ' + F.tgl(s) + ' · ' + F.jam(s) + ' WIB' : '–'; },
  keInput: function (s) { return s ? String(s).replace(' ', 'T').slice(0, 16) : ''; },
  sumber: function (v) { return v === 'Titip' ? '<span class="lencana emas">' + ik('users', 'k') + ' Titip kelas</span>' : '<span class="lencana biru">Tatap muka</span>'; },
  lampiran: function (t) {
    return (t.lampiran_url ? '<a class="btn kecil" target="_blank" rel="noopener" href="' + esc(t.lampiran_url) + '">' + ik('link', 'k') + ' Buka tautan soal</a>' : '') +
      (t.lampiran_id ? '<button type="button" class="btn kecil" data-lihat-berkas="' + esc(t.lampiran_id) + '" data-judul="' + esc(t.lampiran_nama || t.judul) + '">' + ik('eye', 'k') + ' Buka ' + esc(t.lampiran_nama || 'berkas soal') + '</button>' +
        '<button type="button" class="btn kecil hantu" data-unduh-berkas="' + esc(t.lampiran_id) + '" data-nama="' + esc(t.lampiran_nama || '') + '">' + ik('download', 'k') + ' Unduh</button>' : '');
  },
  /* satu baris tugas untuk siswa / orang tua */
  itemSiswa: function (r) {
    var ss = r.siswa || [], s = ss[0] || {}, st = s.status || 'Belum', banyak = ss.length > 1;
    var ikon = st === 'Dinilai' ? 'award' : st === 'Dikumpulkan' ? 'checkCircle' : st === 'Terlewat' ? 'alert' : 'clipboard';
    return '<a class="item-daftar tgs-item" href="#/kelas-belajar?tab=tugas&t=' + encodeURIComponent(r.id) + '"><span class="ik-kotak ' + (TugasKB.WARNA[st] || '') + '">' + ik(ikon) + '</span><div class="isi-lebar"><b>' + esc(r.judul) + '</b>' +
      '<div class="mini redup">' + esc(r.mapel) + ' · ' + esc(r.guru) + (r.sumber === 'Titip' ? ' · Titip kelas' : '') + '</div>' +
      '<div class="mini">' + ik('clock', 'k') + ' ' + TugasKB.waktu(r.tenggat) + ((st === 'Belum' || st === 'Revisi') && !banyak ? ' · <b class="' + (r.lewat ? 'teks-merah' : 'teks-emas') + '">' + TugasKB.sisa(r.tenggat) + '</b>' : '') + '</div>' +
      (banyak ? '<div class="baris" style="gap:4px;margin-top:4px">' + ss.map(function (x) { return '<span class="mini">' + esc(String(x.nama).split(' ')[0]) + ':</span>' + TugasKB.status(x.status) + (x.status === 'Dinilai' ? ' <b>' + esc(x.nilai) + '</b>' : ''); }).join(' ') + '</div>' : '') +
      '</div>' + (banyak ? '' : '<div class="tgs-kanan">' + (st === 'Dinilai' ? '<b class="tgs-nilai">' + esc(s.nilai) + '</b>' : '') + TugasKB.status(st) + '</div>') + '</a>';
  },
  daftar: function (ctx, w, rows, pen) {
    if (Sesi.punya('SW OT')) {
      var flat = [], nil = [];
      rows.forEach(function (r) { (r.siswa || []).forEach(function (s) { flat.push(s.status); if (s.status === 'Dinilai') nil.push(+s.nilai || 0); }); });
      var n = function (s) { return flat.filter(function (x) { return x === s; }).length; };
      var aktif = rows.filter(function (r) { return (r.siswa || []).some(function (s) { return s.status === 'Belum' || s.status === 'Revisi'; }); }).sort(function (a, b) { return a.tenggat < b.tenggat ? -1 : 1; });
      var lain = rows.filter(function (r) { return aktif.indexOf(r) < 0; });
      w.innerHTML = '<div class="grid g4" style="margin-bottom:16px">' + kpi({ t: 'Belum Dikerjakan', n: n('Belum') + n('Revisi'), k: n('Revisi') ? n('Revisi') + ' perlu revisi' : 'tugas aktif', ikon: 'clipboard', warna: 'emas' }) +
        kpi({ t: 'Sudah Dikumpulkan', n: n('Dikumpulkan'), k: 'menunggu dinilai guru', ikon: 'checkCircle', warna: 'biru' }) +
        kpi({ t: 'Rata-rata Nilai Tugas', n: nil.length ? Math.round(nil.reduce(function (a, b) { return a + b; }, 0) / nil.length * 10) / 10 : '–', k: nil.length + ' tugas dinilai', ikon: 'award' }) +
        kpi({ t: 'Tidak Dikumpulkan', n: n('Terlewat'), k: 'lewat batas waktu', ikon: 'alert', warna: 'merah' }) + '</div>' +
        '<div class="grid g2 tgs-dua">' + kartu('Tugas yang Harus Dikerjakan', aktif.length ? aktif.map(TugasKB.itemSiswa).join('') : kosong('Tidak ada tugas yang menunggu. Alhamdulillah!', 'checkCircle'), { ikon: 'clipboard' }) +
        kartu('Riwayat Tugas', lain.length ? lain.map(TugasKB.itemSiswa).join('') : kosong('Belum ada riwayat tugas.', 'clock'), { ikon: 'clock' }) + '</div>';
      return;
    }
    var bisa = !!(pen && pen.penugasan && pen.penugasan.length), milik = rows.filter(function (r) { return r.milik; });
    var tunggu = milik.reduce(function (a, r) { return a + Math.max(0, (r.kumpul || 0) - (r.dinilai || 0)); }, 0);
    w.innerHTML = infoPenugasan(pen) + '<div class="grid g4" style="margin-bottom:16px">' + kpi({ t: 'Tugas', n: rows.length, k: milik.length !== rows.length ? milik.length + ' milik Anda' : 'semua kelas', ikon: 'clipboard' }) +
      kpi({ t: 'Masih Berjalan', n: rows.filter(function (r) { return !r.lewat && r.status === 'Terbit'; }).length, k: 'belum lewat batas waktu', ikon: 'clock', warna: 'biru' }) +
      kpi({ t: 'Menunggu Dinilai', n: tunggu, k: 'jawaban siswa', ikon: 'edit', warna: 'emas' }) +
      kpi({ t: 'Titip Kelas', n: rows.filter(function (r) { return r.sumber === 'Titip'; }).length, k: 'dari ajuan ketidakhadiran', ikon: 'users', warna: 'merah' }) + '</div><div id="t-tugas"></div>';
    Tabel.buat($('#t-tugas', w), {
      judul: 'Daftar Tugas', ikon: 'clipboard', data: rows, st: ctx.st.tg = ctx.st.tg || {}, kunci: 'id', ekspor: { nama: 'Tugas Kelas Belajar' }, kosong: bisa ? 'Belum ada tugas. Klik Beri Tugas untuk membuat yang pertama.' : 'Belum ada tugas.',
      alat: bisa ? '<button class="btn emas kecil" data-aksi="tugas-baru">' + ik('plus', 'k') + ' Beri Tugas</button>' : '',
      kolom: [{ k: 'judul', label: 'Tugas', fmt: function (v, r) { return '<b>' + esc(v) + '</b><div class="mini redup">' + esc(r.mapel + ' · Kelas ' + r.kelas) + (r.milik && Sesi.punya('GR') ? '' : ' · ' + esc(r.guru)) + '</div>'; } },
        { k: 'sumber', label: 'Sumber', fmt: TugasKB.sumber, ekspor: function (r) { return r.sumber === 'Titip' ? 'Titip kelas' : 'Tatap muka'; } },
        { k: 'tenggat', label: 'Batas waktu', fmt: function (v, r) { return '<b>' + F.tgl(v) + '</b> ' + F.jam(v) + '<div class="mini ' + (r.lewat ? 'redup' : 'teks-emas') + '">' + (r.lewat ? 'Ditutup' : TugasKB.sisa(v)) + '</div>'; } },
        { k: 'kumpul', label: 'Terkumpul', fmt: function (v, r) { return '<div style="min-width:120px">' + Grafik.progres(r.total ? Math.round(v / r.total * 100) : 0, r.total && v >= r.total ? 'hijau' : '') + '<span class="mini">' + v + '/' + r.total + (r.terlambat ? ' · ' + r.terlambat + ' terlambat' : '') + '</span></div>'; }, ekspor: function (r) { return r.kumpul + '/' + r.total; } },
        { k: 'dinilai', label: 'Dinilai', fmt: function (v, r) { return '<b>' + v + '</b>' + (r.kumpul > v ? ' <span class="lencana emas">' + (r.kumpul - v) + ' baru</span>' : ''); }, ekspor: function (r) { return r.dinilai; } },
        { k: 'status', label: 'Status', fmt: function (v) { return lencana(v); } }],
      filter: [{ k: 'kelas', label: 'Kelas' }, { k: 'mapel', label: 'Mapel' }, { k: 'sumber', label: 'Sumber' }],
      aksi: function (r) { return '<button class="btn kecil" data-buka-tugas="' + esc(r.id) + '">' + ik(r.milik ? 'edit' : 'eye', 'k') + (r.milik ? ' Periksa' : ' Lihat') + '</button>'; },
      klik: function (r) { TugasKB.ke(r.id); }
    });
    ctx.on('click', '[data-buka-tugas]', function (e, b) { e.stopPropagation(); TugasKB.ke(b.dataset.bukaTugas); });
    ctx.aksi('tugas-baru', function () { TugasKB.form(ctx, pen, null, null); });
  },
  ke: function (id) { Router.ke('kelas-belajar', { tab: 'tugas', t: id }); },
  form: function (ctx, pen, t, kb) {
    var opsi = ((pen && pen.penugasan) || []).map(function (p) { return [p.id_kelas + '|' + p.id_mapel, p.mapel + ' — ' + p.kelas]; });
    if (t && !opsi.some(function (o) { return o[0] === t.id_kelas + '|' + t.id_mapel; })) opsi.unshift([t.id_kelas + '|' + t.id_mapel, t.mapel + ' — ' + t.kelas]);
    if (kb && !opsi.some(function (o) { return o[0] === kb.id_kelas + '|' + kb.id_mapel; })) opsi.unshift([kb.id_kelas + '|' + kb.id_mapel, kb._mapel + ' — ' + kb._kelas]);
    if (!opsi.length) return UI.toast('Anda belum punya Penugasan Mengajar, jadi belum bisa memberi tugas.', 'peringatan');
    var besok = new Date(Date.now() + (API.selisih || 0) + 7 * 3600e3 + 864e5).toISOString().slice(0, 10) + 'T23:59';
    var lain, kembar = ((t ? t.kembar : kb && kb._kembar) || []).map(function (x) { return x.k; });
    var m = UI.formModal({ judul: t ? 'Ubah Tugas' : 'Beri Tugas', lebar: 'lebar', sukses: false, berkas: { asli: true },
      atas: t ? '' : '<div class="info" style="margin-bottom:12px">' + ik('info') + '<span>Siswa melihat tugas ini di Kelas Belajar, mengumpulkan sebelum batas waktu, lalu Anda menilai. Nilainya otomatis masuk ke <b>Asesmen → Penilaian</b>. Berhalangan hadir? Titipkan tugas lewat <b>Absen → Form Izin</b>.</span></div>',
      nilai: t ? Object.assign({}, t, { pen: t.id_kelas + '|' + t.id_mapel, mulai: TugasKB.keInput(t.mulai), tenggat: TugasKB.keInput(t.tenggat) }) : { pen: kb ? kb.id_kelas + '|' + kb.id_mapel : opsi[0][0], jenis: 'Formatif', tenggat: besok, status: 'Terbit' },
      saatBuka: function (mm, frm) {
        var pil = $('[name=pen]', frm);
        lain = KelasLain.pasang($('[data-kls-lain]', frm), { pen: pen, asal: pil.value, ada: kembar, pilih: t ? [] : kembar, tanda: t ? 'sudah ada' : 'Kelas Belajar sama', judul: t ? 'Terapkan juga ke kelas lain' : 'Kirim juga ke kelas lain',
          bantu: t ? 'Tugas yang sama di kelas itu ikut diperbarui; bila belum ada, dibuatkan.' : 'Tugas yang sama dibuat untuk tiap kelas. Jawaban dan nilai siswa tetap terpisah per kelas.' });
        pil.addEventListener('change', function () { if (lain) lain.asal(pil.value); });
      },
      bidang: [{ k: 'pen', label: 'Kelas & mapel', tipe: 'pilih', kosong: false, wajib: true, penuh: true, opsi: opsi }, { tipe: 'html', html: KelasLain.wadah },
        { k: 'judul', label: 'Judul tugas', wajib: true, penuh: true, ph: 'mis. Latihan Soal Persamaan Kuadrat' },
        { k: 'instruksi', label: 'Perintah / instruksi untuk siswa', tipe: 'area', baris: 5, ph: 'Tulis langkah pengerjaan, bentuk jawaban (tulis langsung, tautan, atau unggah berkas), dan kriteria penilaian.' },
        { k: 'mulai', label: 'Dibuka mulai', tipe: 'waktu', bantu: 'Kosongkan agar langsung dibuka.' },
        { k: 'tenggat', label: 'Batas akhir pengumpulan', tipe: 'waktu', wajib: true, bantu: 'Tanggal & jam (WIB).' },
        { k: 'jenis', label: 'Jenis penilaian', tipe: 'pilih', kosong: false, opsi: ['Formatif', 'Sumatif', 'Praktik', 'Proyek'], bantu: 'Dipakai saat nilai masuk ke Penilaian.' },
        { k: 'status', label: 'Status', tipe: 'pilih', kosong: false, opsi: [['Terbit', 'Terbit (siswa bisa melihat)'], ['Draf', 'Draf (belum terlihat siswa)']] },
        { k: 'boleh_terlambat', label: 'Pengumpulan terlambat', tipe: 'centang', teks: 'Tetap terima jawaban setelah batas waktu (ditandai terlambat)', penuh: true },
        { k: 'lampiran_url', label: 'Tautan soal / materi (opsional)', tipe: 'url', penuh: true, ph: 'https://docs.google.com/…' },
        { k: 'lampiran', label: t && t.lampiran_id ? 'Ganti berkas soal (opsional)' : 'Berkas soal / LKPD (PDF, Word, PowerPoint · maks. 8 MB)', tipe: 'berkas', terima: '.pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,image/*' }],
      tombol: t ? 'Simpan' : 'Kirim Tugas',
      simpan: function (d) {
        var k = d.pen.split('|'), p = { id_kelas: k[0], id_mapel: k[1], judul: d.judul, instruksi: d.instruksi, mulai: d.mulai, tenggat: d.tenggat, jenis: d.jenis, status: d.status, boleh_terlambat: d.boleh_terlambat, lampiran_url: d.lampiran_url };
        if (t) p.id = t.id; if (kb && !t && d.pen === kb.id_kelas + '|' + kb.id_mapel) p.id_kelas_belajar = kb.id; if (d.lampiran) p.lampiran = d.lampiran;
        p.kelas_lain = lain ? lain.baca() : [];
        return TS('tugas.simpan', p, ctx);
      },
      setelah: function (h) {
        UI.toast((t ? 'Tugas diperbarui' : h && h.status !== 'Draf' ? 'Tugas terkirim ke siswa' : 'Tugas tersimpan sebagai draf') + KelasLain.ke(h) + '.', 'sukses');
        if (!t && h && h.id && !(h.jumlahKelas > 1)) TugasKB.ke(h.id);
        else if (!t && !kb && ctx.q.tab !== 'tugas') Router.ke('kelas-belajar', { tab: 'tugas' });
        else Router.muatUlang();
      } });
    return m;
  },
  detail: function (ctx, d) {
    var ortu = Sesi.punya('OT'), siswa = Sesi.punya('SW'), lamp = TugasKB.lampiran(d);
    Shell.judul(d.judul, d.mapel + ' · Kelas ' + d.kelas + ' · ' + d.guru);
    var info = '<div class="kartu tgs-info"><div class="baris" style="gap:6px">' + TugasKB.sumber(d.sumber) + '<span class="lencana">' + esc(d.jenis || 'Formatif') + '</span>' + (d.status !== 'Terbit' ? lencana('Draf') : '') + '</div>' +
      '<h2 class="tgs-judul">' + esc(d.judul) + '</h2><div class="redup kecil">' + esc(d.mapel) + ' · Kelas ' + esc(d.kelas) + ' · ' + esc(d.guru) + '</div>' +
      (d.sumber === 'Titip' ? '<div class="info emas" style="margin-top:12px">' + ik('users') + '<span>Guru berhalangan hadir dan menitipkan tugas ini. Kerjakan sesuai perintah lalu kumpulkan sebelum batas waktu.</span></div>' : '') +
      '<div class="tgs-tenggat' + (d.lewat ? ' lewat' : '') + '">' + ik('clock') + '<div class="isi-lebar"><small>Batas akhir pengumpulan</small><b>' + TugasKB.waktu(d.tenggat) + '</b>' + (d.boleh_terlambat === 'Y' ? '<small>Pengumpulan terlambat masih diterima</small>' : '') + '</div><span class="tgs-sisa">' + (d.lewat ? 'Ditutup' : TugasKB.sisa(d.tenggat)) + '</span></div>' +
      (d.instruksi ? '<div class="tgs-instruksi">' + esc(d.instruksi) + '</div>' : '') +
      (lamp ? '<div class="baris" style="gap:6px;margin-top:12px">' + lamp + '</div>' : '') +
      (d.milik ? '<div class="baris tgs-alat"><button class="btn kecil" data-aksi="ubah-tugas">' + ik('edit', 'k') + ' Ubah tugas</button>' + (d.id_asesmen ? '<a class="btn kecil hantu" href="#/asesmen">' + ik('award', 'k') + ' Lihat di Penilaian</a>' : '') + '<button class="btn kecil merah" data-aksi="hapus-tugas" style="margin-left:auto">' + ik('trash', 'k') + ' Hapus</button></div>' : '') + '</div>';
    ctx.el.innerHTML = '<div class="baris antara" style="margin-bottom:14px"><a class="btn kecil hantu" href="#/kelas-belajar?tab=tugas">' + ik('arrowL', 'k') + ' Semua tugas</a>' + (d.id_kelas_belajar ? '<a class="btn kecil hantu" href="#/kelas-belajar?id=' + encodeURIComponent(d.id_kelas_belajar) + '">' + ik('play', 'k') + ' ' + esc(d.kb || 'Kelas Belajar') + '</a>' : '') + '</div>' +
      '<div class="tgs-tata' + (siswa || ortu ? ' dua' : '') + '">' + info + '<div id="tgs-kerja"></div></div>';
    ctx.on('click', '[data-lihat-berkas]', function (e, b) { Berkas.lihat(b.dataset.lihatBerkas, b.dataset.judul); });
    ctx.on('click', '[data-unduh-berkas]', function (e, b) { Berkas.unduh(b.dataset.unduhBerkas, b.dataset.nama, true); });
    var w = $('#tgs-kerja', ctx.el);
    if (siswa || ortu) TugasKB.lembar(ctx, w, d); else TugasKB.roster(ctx, w, d);
    if (!d.milik) return;
    ctx.aksi('ubah-tugas', function () { Q('kbm.penugasan', {}).then(function (pen) { TugasKB.form(ctx, pen, d, null); }, UI.galat); });
    ctx.aksi('hapus-tugas', function () {
      UI.konfirmasi('Hapus tugas <b>' + esc(d.judul) + '</b>? Semua jawaban siswa dan nilainya di Penilaian ikut terhapus.', { bahaya: true, ok: 'Hapus' }).then(function (y) {
        if (y) T('tugas.hapus', { id: d.id }).then(function () { UI.toast('Tugas dihapus.', 'sukses'); Router.ke('kelas-belajar', { tab: 'tugas' }); }, UI.galat);
      });
    });
  },
  jawabanHtml: function (s) {
    return (s.jawaban ? '<div class="tgs-jawaban">' + esc(s.jawaban) + '</div>' : '') +
      ((s.tautan || s.berkas_id) ? '<div class="baris" style="gap:6px;margin-top:8px">' + (s.tautan ? '<a class="btn kecil" target="_blank" rel="noopener" href="' + esc(s.tautan) + '">' + ik('link', 'k') + ' Buka tautan jawaban</a>' : '') +
        (s.berkas_id ? '<button type="button" class="btn kecil" data-lihat-berkas="' + esc(s.berkas_id) + '" data-judul="' + esc(s.nama_berkas || 'Berkas jawaban') + '">' + ik('eye', 'k') + ' ' + esc(s.nama_berkas || 'Berkas jawaban') + '</button><button type="button" class="btn kecil hantu" data-unduh-berkas="' + esc(s.berkas_id) + '" data-nama="' + esc(s.nama_berkas || '') + '">' + ik('download', 'k') + ' Unduh</button>' : '') + '</div>' : '');
  },
  /* lembar kerja siswa / status anak untuk orang tua */
  lembar: function (ctx, w, d) {
    var saya = d.saya || [];
    if (!saya.length) { w.innerHTML = kartu('Jawaban', kosong('Tugas ini bukan untuk kelas Anda.', 'lock')); return; }
    var hasil = function (s) { return s.status === 'Dinilai' ? '<div class="tgs-hasil"><div><small>Nilai</small><b>' + esc(s.nilai) + '</b></div>' + (s.komentar ? '<p>' + esc(s.komentar) + '</p>' : '<p class="redup">Tanpa catatan guru.</p>') + '</div>' : ''; };
    var terkirim = function (s) { return s.dikumpul ? '<div class="info" style="margin-bottom:10px">' + ik('checkCircle') + '<span>Dikumpulkan ' + F.hari(s.dikumpul) + ', ' + F.tgl(s.dikumpul) + ' pukul ' + F.jam(s.dikumpul) + (s.terlambat ? ' <b class="teks-merah">(terlambat)</b>' : '') + '</span></div>' : ''; };
    if (Sesi.punya('OT')) {
      w.innerHTML = kartu('Status Tugas Anak', saya.map(function (s) { return '<div class="tgs-anak"><div class="baris antara"><div class="sel-orang">' + avatar(s.nama, s.foto) + '<div><b>' + esc(s.nama) + '</b><small>' + esc(s.NIS) + '</small></div></div>' + TugasKB.status(s.status) + '</div>' + terkirim(s) + hasil(s) + (s.status === 'Revisi' && s.komentar ? '<div class="info emas">' + ik('info') + '<span>Catatan guru: ' + esc(s.komentar) + '</span></div>' : '') + '</div>'; }).join(''), { ikon: 'users' });
      return;
    }
    var s = saya[0];
    if (!d.bisaKumpul) {
      w.innerHTML = kartu('Jawaban Saya', '<div class="baris antara" style="margin-bottom:10px">' + TugasKB.status(s.status) + '</div>' + hasil(s) + terkirim(s) + (s.dikumpul ? TugasKB.jawabanHtml(s) : s.status === 'Terlewat' ? kosong('Batas waktu sudah lewat dan tugas ini tidak dikumpulkan.', 'alert') : kosong('Tugas belum bisa dikumpulkan.', 'lock')), { ikon: 'edit' });
      return;
    }
    w.innerHTML = kartu(s.dikumpul ? 'Perbarui Jawaban' : 'Kerjakan Tugas',
      (s.status === 'Revisi' ? '<div class="info emas" style="margin-bottom:10px">' + ik('info') + '<span><b>Guru meminta perbaikan.</b> ' + esc(s.komentar || '') + '</span></div>' : '') + terkirim(s) +
      (s.berkas_id ? '<div class="mini redup" style="margin-bottom:8px">Berkas terkirim: ' + esc(s.nama_berkas || 'berkas') + '. Unggah lagi bila ingin mengganti.</div>' : '') +
      '<form id="f-tgs" novalidate>' + UI.form([{ k: 'jawaban', label: 'Jawaban', tipe: 'area', baris: 8, ph: 'Tulis jawaban sesuai perintah guru…' },
        { k: 'tautan', label: 'Tautan jawaban (opsional)', tipe: 'url', penuh: true, ph: 'https://docs.google.com/…', bantu: 'Google Docs/Slides, Canva, video YouTube, dll. Pastikan bisa dibuka guru.' },
        { k: 'berkas', label: s.berkas_id ? 'Ganti berkas jawaban (opsional)' : 'Unggah berkas jawaban (PDF, Word, PowerPoint, foto · maks. 8 MB)', tipe: 'berkas', terima: '.pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,image/*', ph: 'Klik untuk memilih berkas atau memotret jawaban' }], { jawaban: s.jawaban, tautan: s.tautan }) +
      '<button class="btn emas blok" style="min-height:48px;margin-top:6px">' + ik('send') + (s.dikumpul ? ' Kirim Perbaikan Jawaban' : ' Kumpulkan Tugas') + '</button>' + (d.lewat ? '<div class="mini teks-merah" style="margin-top:6px">Batas waktu sudah lewat, jawaban akan ditandai terlambat.</div>' : '') + '</form>', { ikon: 'edit' });
    var f = $('#f-tgs', w); UI.pasangBerkas(f, { maksPx: 1800 });
    f.onsubmit = function (e) {
      e.preventDefault(); var x = UI.bacaForm(f);
      if (!x.jawaban && !x.tautan && !x.berkas && !s.berkas_id) return UI.tampilGalat(f, { message: 'Isi jawaban, tempel tautan, atau unggah berkas.', fields: { jawaban: 'Isi salah satu' } });
      UI.sibuk($('button.emas', f), TS('tugas.kumpul', { id: d.id, jawaban: x.jawaban, tautan: x.tautan, berkas: x.berkas }, ctx)).then(function (r) { UI.toast(r.pesan, r.terlambat ? 'peringatan' : 'sukses'); Router.muatUlang(); }, function (er) { UI.tampilGalat(f, er); });
    };
  },
  /* daftar jawaban & penilaian guru (nilai sekaligus, sinkron ke Penilaian) */
  roster: function (ctx, w, d) {
    var r = d.roster || [], bisa = d.milik, kumpul = r.filter(function (x) { return x.dikumpul; }).length, dinilai = r.filter(function (x) { return x.status === 'Dinilai'; }).length;
    var belum = r.filter(function (x) { return x.status === 'Belum' || x.status === 'Terlewat'; }).length, telat = r.filter(function (x) { return x.terlambat; }).length;
    w.innerHTML = '<div class="grid g4" style="margin:16px 0">' + kpi({ t: 'Dikumpulkan', n: kumpul + '/' + r.length, ikon: 'checkCircle', warna: 'biru' }) + kpi({ t: 'Sudah Dinilai', n: dinilai, ikon: 'award' }) + kpi({ t: 'Belum Mengumpulkan', n: belum, ikon: 'clipboard', warna: 'emas' }) + kpi({ t: 'Terlambat', n: telat, ikon: 'clock', warna: 'merah' }) + '</div>' +
      kartu('Jawaban & Nilai Siswa', (bisa ? '<div class="mini redup" style="margin-bottom:8px">Isi nilai 0–100 lalu klik <b>Simpan Nilai</b>. Nilai otomatis masuk ke Asesmen → Penilaian sebagai <b>Tugas · ' + esc(d.judul) + '</b>.</div>' : '') +
        '<div class="tabel-bungkus"><table class="t tgs-tabel"><thead><tr><th>No</th><th>Siswa</th><th>Status</th><th>Jawaban</th><th class="angka">Nilai</th><th>Catatan guru</th></tr></thead><tbody>' +
        r.map(function (s, i) {
          return '<tr data-nis="' + esc(s.NIS) + '"><td>' + (i + 1) + '</td><td><div class="sel-orang">' + avatar(s.nama, s.foto) + '<div><b>' + esc(s.nama) + '</b><small>' + esc(s.NIS) + '</small></div></div></td>' +
            '<td>' + TugasKB.status(s.status) + (s.dikumpul ? '<div class="mini redup">' + F.tgl(s.dikumpul) + ' ' + F.jam(s.dikumpul) + (s.terlambat ? ' · <b class="teks-merah">terlambat</b>' : '') + '</div>' : '') + '</td>' +
            '<td>' + (s.dikumpul ? '<button type="button" class="btn kecil" data-jawaban="' + esc(s.NIS) + '">' + ik('eye', 'k') + ' Lihat</button>' : '<span class="mini redup">–</span>') + '</td>' +
            '<td class="angka">' + (bisa ? '<input type="number" class="masukan tgs-nilai-in" min="0" max="100" step="any" data-nilai value="' + esc(s.nilai) + '" aria-label="Nilai ' + esc(s.nama) + '">' : '<b>' + esc(s.nilai === '' ? '–' : s.nilai) + '</b>') + '</td>' +
            '<td>' + (bisa ? '<input class="masukan" data-kom value="' + esc(s.komentar || '') + '" placeholder="Catatan (opsional)" aria-label="Catatan untuk ' + esc(s.nama) + '">' : '<span class="mini">' + esc(s.komentar || '') + '</span>') + '</td></tr>';
        }).join('') + '</tbody></table></div>' +
        (bisa ? '<div class="baris antara" style="margin-top:12px"><div class="baris" style="gap:6px"><button type="button" class="btn kecil" data-aksi="isi-kosong">' + ik('edit', 'k') + ' Isi nilai kosong…</button><button type="button" class="btn kecil hantu" data-aksi="unduh-nilai">' + ik('excel', 'k') + ' Unduh Excel</button></div><button type="button" class="btn emas" data-aksi="simpan-nilai">' + ik('check', 'k') + ' Simpan Nilai</button></div>' : ''),
        { ikon: 'users' });
    var awal = {}; $$('tr[data-nis]', w).forEach(function (tr) { var n = $('[data-nilai]', tr), k = $('[data-kom]', tr); awal[tr.dataset.nis] = (n ? n.value : '') + '|' + (k ? k.value : ''); });
    var cari = function (nis) { return r.filter(function (x) { return String(x.NIS) === String(nis); })[0]; };
    ctx.on('click', '[data-jawaban]', function (e, b) {
      var s = cari(b.dataset.jawaban); if (!s) return;
      var m = UI.modal({ judul: 'Jawaban · ' + s.nama, lebar: 'lebar', isi: '<div class="baris" style="gap:6px;margin-bottom:10px">' + TugasKB.status(s.status) + '<span class="mini redup">Dikumpulkan ' + F.tgl(s.dikumpul) + ' ' + F.jam(s.dikumpul) + (s.terlambat ? ' · terlambat' : '') + '</span></div>' + (TugasKB.jawabanHtml(s) || kosong('Siswa tidak menulis jawaban.', 'file')),
        kaki: (bisa ? '<button class="btn" type="button" id="tgs-revisi" style="margin-right:auto">' + ik('refresh', 'k') + ' Minta revisi</button>' : '') + '<button class="btn" data-tutup type="button">Tutup</button>' });
      m.el.addEventListener('click', function (ev) {
        var lb = ev.target.closest('[data-lihat-berkas]'), ub = ev.target.closest('[data-unduh-berkas]');
        if (lb) Berkas.lihat(lb.dataset.lihatBerkas, lb.dataset.judul); if (ub) Berkas.unduh(ub.dataset.unduhBerkas, ub.dataset.nama, true);
      });
      var rv = $('#tgs-revisi', m.el); if (rv) rv.onclick = function () {
        UI.konfirmasi('Kembalikan jawaban <b>' + esc(s.nama) + '</b> agar diperbaiki? Siswa bisa mengirim ulang walau batas waktu lewat.', { ok: 'Kembalikan', input: { label: 'Catatan perbaikan untuk siswa', area: true, wajib: true } }).then(function (k) {
          if (!k) return; var o = {}; o[s.NIS] = { kembalikan: 'Y', komentar: k };
          TS('tugas.nilai', { id: d.id, nilai: o }, ctx).then(function () { m.tutup(); UI.toast('Jawaban dikembalikan untuk revisi.', 'sukses'); Router.muatUlang(); }, UI.galat);
        });
      };
    });
    if (!bisa) return;
    ctx.aksi('isi-kosong', function () {
      UI.konfirmasi('Isi nilai yang masih kosong (hanya siswa yang sudah mengumpulkan) dengan:', { judul: 'Isi Nilai Kosong', ok: 'Isi', input: { label: 'Nilai (0–100)', wajib: true } }).then(function (v) {
        if (v === false || v === '') return; $$('tr[data-nis]', w).forEach(function (tr) { var s = cari(tr.dataset.nis), n = $('[data-nilai]', tr); if (s && s.dikumpul && n && n.value === '') n.value = v; });
      });
    });
    ctx.aksi('unduh-nilai', function () { XLSX.unduh('Nilai Tugas ' + d.judul + ' ' + d.kelas + '.xlsx', [{ nama: 'Nilai', baris: [['NIS', 'Nama', 'Status', 'Dikumpulkan', 'Terlambat', 'Nilai', 'Catatan']].concat($$('tr[data-nis]', w).map(function (tr) { var s = cari(tr.dataset.nis); return [s.NIS, s.nama, TugasKB.LABEL[s.status] || s.status, s.dikumpul, s.terlambat ? 'Ya' : '', $('[data-nilai]', tr).value, $('[data-kom]', tr).value]; })) }]); });
    ctx.aksi('simpan-nilai', function (ds, b) {
      var o = {}, n = 0, salah = '';
      $$('tr[data-nis]', w).forEach(function (tr) {
        var nv = $('[data-nilai]', tr).value.trim(), kv = $('[data-kom]', tr).value.trim();
        if (nv + '|' + kv === awal[tr.dataset.nis]) return;
        if (nv !== '' && (isNaN(+nv) || +nv < 0 || +nv > 100)) { salah = salah || cari(tr.dataset.nis).nama; return; }
        o[tr.dataset.nis] = { nilai: nv, komentar: kv }; n++;
      });
      if (salah) return UI.toast('Nilai ' + salah + ' harus 0–100.', 'galat');
      if (!n) return UI.toast('Belum ada nilai yang berubah.', 'info');
      UI.sibuk(b, TS('tugas.nilai', { id: d.id, nilai: o }, ctx)).then(function (h) { UI.toast(h.pesan, 'sukses'); Router.muatUlang(); }, UI.galat);
    });
  },
  /* kartu tugas di halaman Kelas Belajar */
  kartuKB: function (rows, milik) {
    return '<div class="kartu kb-tugas"><div class="kartu-kepala"><h3>' + ik('clipboard') + 'Tugas</h3>' + (milik ? '<button type="button" class="btn kecil" data-aksi="tugas-kb">' + ik('plus', 'k') + ' Beri tugas</button>' : '<span class="lencana">' + rows.length + '</span>') + '</div>' +
      (rows.length ? rows.slice(0, 6).map(function (r) {
        var s = (r.siswa || [])[0];
        return '<a class="item-daftar" href="#/kelas-belajar?tab=tugas&t=' + encodeURIComponent(r.id) + '"><span class="ik-kotak ' + (s ? TugasKB.WARNA[s.status] || '' : r.lewat ? '' : 'emas') + '">' + ik('clipboard') + '</span><div class="isi-lebar"><b class="kecil">' + esc(r.judul) + '</b><div class="mini redup">' + (r.lewat ? 'Ditutup ' : 'Batas ') + F.tgl(r.tenggat) + ' ' + F.jam(r.tenggat) + (s ? '' : ' · ' + r.kumpul + '/' + r.total + ' terkumpul') + '</div></div>' + (s ? TugasKB.status(s.status) : r.kumpul > r.dinilai ? '<span class="lencana emas">' + (r.kumpul - r.dinilai) + ' baru</span>' : '') + '</a>';
      }).join('') + (rows.length > 6 ? '<a class="btn kecil hantu blok" href="#/kelas-belajar?tab=tugas" style="margin-top:8px">Lihat semua tugas</a>' : '') : kosong(milik ? 'Belum ada tugas. Beri tugas agar siswa berlatih.' : 'Belum ada tugas.', 'clipboard')) + '</div>';
  }
};

/* ---------- REKAPITULASI KBM ---------- */
Router.daftar('rekap-kbm', {
  judul: 'Rekapitulasi KBM', kerangka: 'tabel',
  muat: function (q) { return [['kbm.rekap', q.per && q.per !== 'guru' ? { per: q.per } : {}]]; },
  render: function (ctx) {
    return muatData(ctx).then(function (h) {
      if (ctx.basi()) return;
      var rows = h[0], per = ctx.q.per || 'guru', label = { guru: 'Guru', kelas: 'Kelas', mapel: 'Mata Pelajaran' }[per];
      var tot = rows.reduce(function (a, r) { a.sesi += r.sesi; a.valid += r.valid; a.menunggu += r.menunggu; a.hadir += r.hadir; a.total += r.total; return a; }, { sesi: 0, valid: 0, menunggu: 0, hadir: 0, total: 0 });
      ctx.el.innerHTML = UI.tab([['guru', 'Per Guru', 'user'], ['kelas', 'Per Kelas', 'layers'], ['mapel', 'Per Mapel', 'book']], per) +
        '<div class="grid g4" style="margin-bottom:18px">' + kpi({ t: 'Total Sesi KBM', n: F.angka(tot.sesi), ikon: 'book' }) + kpi({ t: 'Jurnal Valid', n: F.persen(tot.sesi ? tot.valid / tot.sesi * 100 : 0), k: F.angka(tot.valid) + ' jurnal', ikon: 'checkCircle', warna: 'biru' }) + kpi({ t: 'Menunggu Validasi', n: F.angka(tot.menunggu), ikon: 'clock', warna: 'emas' }) + kpi({ t: 'Kehadiran Siswa', n: F.persen(tot.total ? tot.hadir / tot.total * 100 : 0), k: F.angka(tot.hadir) + ' dari ' + F.angka(tot.total), ikon: 'users', warna: 'ungu' }) + '</div>' +
        '<div class="grid g84"><div id="t-rekap"></div>' + kartu('% Kehadiran Siswa per ' + label, Grafik.horizontal(rows.slice().sort(function (a, b) { return b.persenHadir - a.persenHadir; }).slice(0, 12).map(function (r) { return { l: r.nama, v: r.persenHadir, w: r.persenHadir < 80 ? '#c5221f' : '#1B5E3F' }; }), { maks: 100, fmt: function (v) { return v + '%'; } }), { ikon: 'chart' }) + '</div>';
      ctx.aksi('tab', function (d) { Router.ke('rekap-kbm', { per: d.v === 'guru' ? '' : d.v }); });
      Tabel.buat($('#t-rekap', ctx.el), {
        judul: 'Rekap per ' + label, ikon: 'chart', data: rows, kunci: 'kunci', st: ctx.st[per] = ctx.st[per] || {}, ekspor: { nama: 'Rekap KBM per ' + label }, urutAwal: ['sesi', -1],
        kolom: [{ k: 'nama', label: label, fmt: function (v) { return '<b>' + esc(v) + '</b>'; } }, { k: 'sesi', label: 'Sesi', angka: true }, { k: 'valid', label: 'Valid', angka: true }, { k: 'menunggu', label: 'Menunggu', angka: true }, { k: 'ditolak', label: 'Ditolak', angka: true },
          { k: 'persenValid', label: '% Valid', angka: true, fmt: function (v) { return v + '%'; } }, { k: 'persenHadir', label: '% Hadir', angka: true, fmt: function (v) { return '<b style="color:' + (v < 80 ? 'var(--merah)' : 'var(--hijau-teks)') + '">' + v + '%</b>'; } }]
      });
    });
  }
});


/* ---------- v1.3: PRESENSI SISWA MANUAL (tanpa HP) · MATRIKS BULANAN · KALENDER KBM ---------- */
var KbmManual = {
  STATUS: [['H', 'Hadir'], ['I', 'Izin'], ['S', 'Sakit'], ['A', 'Alpa']],
  param: function (q) { return { tanggal: q.tgl || F.hariIni(), id_kelas: q.k || '', id_mapel: q.m || '', NIP: q.g || '' }; },
  unik: function (rows, k, l) { var ada = {}, o = []; rows.forEach(function (r) { if (!ada[r[k]]) { ada[r[k]] = 1; o.push([r[k], r[l]]); } }); return o.sort(function (a, b) { return String(a[1]) < String(b[1]) ? -1 : 1; }); },
  opsi: function (list, v) { return list.map(function (x) { return '<option value="' + esc(x[0]) + '"' + (String(x[0]) === String(v) ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join(''); },
  tombolKal: function () { return '<button type="button" class="btn kecil kb-btn-kal" data-aksi="kal">' + ik('calendar', 'k') + ' Sembunyikan / Atur Hari Libur & Tanggal Merah</button>'; },

  /* kartu marun: libur rutin mingguan + tanggal merah khusus KBM (Admin Utama / Wakasek Kurikulum) */
  kalender: function (lib, buka) {
    var NH = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'], kini = F.hariIni();
    var merah = lib.daftar.filter(function (r) { return (r.berlaku || 'Semua') !== 'Pegawai' && String(r.tanggal) >= kini.slice(0, 4) + '-01-01'; });
    return '<div class="kb-kal" id="kb-kal"' + (buka ? '' : ' hidden') + '>' +
      '<div class="kb-kal-kepala"><span class="kb-kal-ik">' + ik('calendar') + '</span><div><b>Pengaturan Kalender KBM (Admin Utama)</b><small>Hari libur rutin siswa & tanggal merah. Tanggal ini diberi peringatan di form presensi dan tidak dihitung sebagai hari efektif KBM.</small></div></div>' +
      '<div class="kb-kal-grid"><div><div class="kb-kal-lbl">Libur rutin mingguan KBM <small>(default Sabtu & Minggu)</small></div><div class="ab-hari kb-hari" id="kb-hari">' +
      NH.map(function (h) { return '<label class="ab-cek"><input type="checkbox" value="' + h + '"' + (lib.rutinKbm.indexOf(h) >= 0 ? ' checked' : '') + '><span>' + h + '</span></label>'; }).join('') + '</div>' +
      '<div class="kb-kal-stat">Bulan ini: <b>' + lib.kbm.efektif + '</b> hari efektif KBM dari ' + lib.kbm.kalender + ' hari kalender.</div></div>' +
      '<div><div class="kb-kal-lbl">Tanggal merah / libur khusus</div><div class="kb-merah-list">' + (merah.length ? merah.map(function (r) {
        return '<div class="kb-merah' + (r.tanggal < kini ? ' lewat' : '') + '"><b>' + esc(F.tgl(r.tanggal)) + '</b><span class="isi-lebar">' + esc(r.nama) + '<small>' + esc(r.berlaku === 'KBM' ? 'Khusus KBM' : 'Pegawai & KBM') + ' · ' + esc(r.jenis) + '</small></span><button type="button" class="tbl-ikon" title="Hapus" data-hapus-libur="' + esc(r.id) + '">' + ik('trash') + '</button></div>';
      }).join('') : '<div class="mini">Belum ada tanggal merah tahun ini.</div>') + '</div>' +
      '<form class="kb-merah-form" id="f-kbm-merah"><input type="date" class="masukan" name="tanggal" required aria-label="Tanggal"><input class="masukan" name="nama" placeholder="Keterangan, mis. Natal" required aria-label="Keterangan"><select class="masukan" name="jenis" aria-label="Jenis libur">' + lib.jenis.map(function (j) { return '<option>' + esc(j) + '</option>'; }).join('') + '</select><button class="btn kecil emas">' + ik('plus', 'k') + ' Tambah</button></form></div></div>' +
      '<button type="button" class="btn emas" data-aksi="simpan-libur-kbm">' + ik('check', 'k') + ' Simpan Pengaturan Libur</button></div>';
  },
  pasangKalender: function (ctx) {
    ctx.aksi('kal', function () { var k = $('#kb-kal', ctx.el); if (!k) return; k.hidden = !k.hidden; ctx.st.kalBuka = !k.hidden; });
    ctx.aksi('simpan-libur-kbm', function (x, b) {
      var hari = $$('#kb-hari input:checked', ctx.el).map(function (i) { return i.value; });
      UI.sibuk(b, TS('libur.rutin', { untuk: 'kbm', hari: hari }, ctx)).then(function (r) { if (Sesi.boot && Sesi.boot.setting) Sesi.boot.setting.LIBUR_RUTIN_KBM = r.hari.join(',') || '-'; UI.toast(r.pesan, 'sukses'); Router.muatUlang(); }, UI.galat);
    });
    var f = $('#f-kbm-merah', ctx.el);
    if (f) f.onsubmit = function (e) { e.preventDefault(); if (!UI.cekWajib(f)) return; var x = UI.bacaForm(f); x.berlaku = 'KBM'; UI.sibuk($('button', f), TS('libur.tambah', x, ctx)).then(function (r) { UI.toast(r.pesan, 'sukses'); Router.muatUlang(); }, UI.galat); };
    ctx.on('click', '[data-hapus-libur]', function (e, b) { UI.konfirmasi('Hapus tanggal merah ini? Tanggal tersebut kembali dihitung hari efektif.', { bahaya: true, ok: 'Hapus' }).then(function (y) { if (y) UI.sibuk(b, TS('libur.hapus', { id: b.dataset.hapusLibur }, ctx)).then(function (r) { UI.toast(r.pesan, 'sukses'); Router.muatUlang(); }, UI.galat); }); });
  },

  /* ===== Form input presensi KBM (realisasi harian) ===== */
  form: function (ctx, tab, d, lib) {
    var sa = Sesi.punya('SA'), atur = Sesi.kurikulum(), roster = d.roster || [], info = d.info || { kerja: true }, pil = d.pilihan || [];
    var milik = pil.filter(function (p) { return !d.NIP || p.NIP === d.NIP; }), stt = {};
    roster.forEach(function (r) { stt[r.NIS] = { s: r.status, k: r.ket }; });
    var minTgl = d.batasHari ? new Date(Date.parse(d.hariIni + 'T00:00:00Z') - d.batasHari * 864e5).toISOString().slice(0, 10) : '';
    var materi = d.jurnal && !/^Presensi manual/.test(d.jurnal.materi || '') ? d.jurnal.materi : '';
    var pesanWA = function (r) { return 'Assalamu\'alaikum ' + r.nama + ', ini pesan dari ' + (d.guru || 'guru') + ' terkait KBM ' + (d.mapel || '') + ' kelas ' + (d.kelas || '') + ' tanggal ' + F.tgl(d.tanggal, true) + '.'; };
    var tabel = roster.length ? '<div class="kb-tabel-bungkus"><table class="kb-tabel"><thead><tr><th>No</th><th>Siswa & NIS</th><th>L/P</th><th>Status Kehadiran</th><th>No. WA Siswa</th><th>Keterangan (opsional)</th></tr></thead><tbody>' +
      roster.map(function (r, i) {
        return '<tr data-nis="' + esc(r.NIS) + '"><td class="no">' + (i + 1) + '</td><td>' + '<div class="sel-orang">' + avatar(r.nama, r.foto_id) + '<div><b>' + esc(r.nama) + '</b><small>NIS ' + esc(r.NIS) + (r.metode && r.metode !== 'Manual' ? ' · ' + esc(r.metode) : '') + '</small></div></div></td>' +
          '<td><span class="kb-jk ' + r.jk + '">' + r.jk + '</span></td>' +
          '<td><div class="kb-pil" role="radiogroup" aria-label="Status ' + esc(r.nama) + '">' + KbmManual.STATUS.map(function (s) { return '<button type="button" role="radio" data-s="' + s[0] + '" class="' + s[0] + (r.status === s[0] ? ' on' : '') + '" aria-checked="' + (r.status === s[0]) + '">' + s[1] + '</button>'; }).join('') + '</div></td>' +
          '<td>' + (r.no_wa ? '<a class="btn kecil kb-wa" target="_blank" rel="noopener" href="' + esc(waLink(r.no_wa, pesanWA(r))) + '">' + ik('whatsapp', 'k') + ' ' + esc(r.no_wa) + '</a>' : '<span class="kb-wa-kosong">Belum diisi</span>') + '</td>' +
          '<td><input class="masukan kb-ket" data-ket="' + esc(r.NIS) + '" value="' + esc(r.ket) + '" placeholder="Opsional, mis. surat dokter" maxlength="200" aria-label="Keterangan ' + esc(r.nama) + '"></td></tr>';
      }).join('') + '</tbody></table></div>' : kosong(pil.length ? 'Kelas ini belum memiliki siswa aktif. Tambahkan siswa di menu Data Siswa.' : 'Belum ada Penugasan Mengajar. Minta Wakasek Kurikulum mengisi Penugasan Mengajar.', 'users');
    ctx.el.innerHTML = tab + '<section class="kartu ab-kartu">' +
      Absen.kepala('Kehadiran Peserta Didik per Pertemuan', 'Presensi Siswa KBM & Matriks Rekap', atur ? KbmManual.tombolKal() : '', 'Untuk siswa yang tidak membawa HP. Daftar siswa diambil otomatis dari menu <b>Data Siswa</b>; hasil tersimpan sebagai jurnal KBM dan menyatu dengan rekap kehadiran serta laporan orang tua.') +
      (atur ? KbmManual.kalender(lib, ctx.st.kalBuka) : '') +
      '<div class="kb-form"><div class="kb-form-kepala"><div class="kb-form-judul"><h4>' + ik('clipboard', 'k') + ' Form Input Presensi KBM (Realisasi Harian)</h4>' +
      (d.jurnal ? '<span class="lencana hijau">Sudah Diisi · ' + esc(d.jurnal.ringkasan_hadir || '') + '</span>' : '<span class="lencana merah">Belum Diisi</span>') + '</div>' +
      '<div class="baris" style="gap:8px"><button type="button" class="btn hantu" data-aksi="semua-hadir"' + (roster.length ? '' : ' disabled') + '>' + ik('checkCircle', 'k') + ' Semua Hadir</button><button type="button" class="btn hijau" data-aksi="simpan-presensi"' + (roster.length && !d.berlangsung ? '' : ' disabled') + '>' + ik('check', 'k') + ' Simpan Presensi</button></div></div>' +
      (!info.kerja ? '<div class="info merah kb-libur">' + ik('alert') + '<span><b>' + esc(d.hari + ', ' + F.tgl(d.tanggal, true)) + '</b> adalah <b>' + esc(info.nama || 'hari libur') + '</b>' + (info.kategori ? ' (' + esc(info.kategori) + ')' : '') + ' — hari libur KBM. Presensi hanya disimpan bila KBM tetap berlangsung (akan diminta konfirmasi).</span></div>' : '') +
      (d.berlangsung ? '<div class="info emas">' + ik('qr') + '<span class="isi-lebar">Sesi QR untuk kelas & mapel ini masih berlangsung. Tutup sesi lebih dulu, atau koreksi status siswa dari layar sesi.</span><a class="btn kecil" href="#/jurnal">Buka Jurnal & Sesi QR</a></div>' : '') +
      '<form class="kb-pilih" id="f-kbm-pilih" onsubmit="return false">' +
      '<label class="bidang"><span>Guru Pengampu' + (sa ? ' (Admin)' : '') + '</span>' + (sa ? '<select class="masukan" name="g">' + KbmManual.opsi(KbmManual.unik(pil, 'NIP', 'guru'), d.NIP) + '</select>' : '<input class="masukan" value="' + esc(d.guru) + '" disabled>') + '</label>' +
      '<label class="bidang"><span>Tanggal</span><input type="date" class="masukan" name="tgl" value="' + esc(d.tanggal) + '" max="' + esc(d.hariIni) + '"' + (minTgl ? ' min="' + minTgl + '"' : '') + '></label>' +
      '<label class="bidang"><span>Kelas Rombel</span><select class="masukan" name="k">' + KbmManual.opsi(KbmManual.unik(milik, 'id_kelas', 'kelas'), d.id_kelas) + '</select></label>' +
      '<label class="bidang"><span>Mata Pelajaran</span><select class="masukan" name="m">' + KbmManual.opsi(KbmManual.unik(milik.filter(function (p) { return p.id_kelas === d.id_kelas; }), 'id_mapel', 'mapel'), d.id_mapel) + '</select></label>' +
      '<label class="bidang"><span>Jam ke-</span><input class="masukan" name="jam_ke" value="' + esc(d.jurnal ? d.jurnal.jam_ke : '') + '" placeholder="mis. 1-2"></label>' +
      '<label class="bidang kb-materi"><span>Materi pokok (opsional)</span><input class="masukan" name="materi" value="' + esc(materi) + '" placeholder="Materi yang diajarkan pada pertemuan ini"></label></form>' +
      '<div class="kb-ringkas" id="kb-ringkas"></div>' + tabel +
      (d.batasHari ? '<div class="mini redup" style="margin-top:10px">' + ik('info', 'k') + ' Guru dapat mengisi atau mengubah presensi manual paling lambat ' + d.batasHari + ' hari setelah pertemuan. Data jurnal diajukan ke Wakasek Kurikulum untuk validasi.</div>' : '') +
      '</div></section>';
    if (atur) KbmManual.pasangKalender(ctx);
    var hitung = function () {
      var n = { H: 0, I: 0, S: 0, A: 0, '': 0 }; roster.forEach(function (r) { n[stt[r.NIS].s || '']++; });
      var e = $('#kb-ringkas', ctx.el); if (!e) return;
      e.innerHTML = KbmManual.STATUS.map(function (s) { return '<span class="kb-hit ' + s[0] + '">' + s[1] + ' <b>' + n[s[0]] + '</b></span>'; }).join('') + (n[''] ? '<span class="kb-hit kosong">Belum dipilih <b>' + n[''] + '</b></span>' : '') + '<span class="kb-hit total">Total siswa <b>' + roster.length + '</b></span>';
    };
    var tandai = function (tr, s) { $$('[data-s]', tr).forEach(function (x) { var on = x.dataset.s === s; x.classList.toggle('on', on); x.setAttribute('aria-checked', on); }); tr.classList.remove('kb-kurang'); };
    hitung();
    ctx.on('click', '.kb-pil [data-s]', function (e, b) { var tr = b.closest('tr'); stt[tr.dataset.nis].s = b.dataset.s; tandai(tr, b.dataset.s); hitung(); });
    ctx.on('input', '.kb-ket', function (e, i) { stt[i.dataset.ket].k = i.value; });
    ctx.aksi('semua-hadir', function () { $$('.kb-tabel tbody tr', ctx.el).forEach(function (tr) { stt[tr.dataset.nis].s = 'H'; tandai(tr, 'H'); }); hitung(); });
    var f = $('#f-kbm-pilih', ctx.el);
    f.onchange = function (e) {
      var n = e.target.name; if (n === 'jam_ke' || n === 'materi') return;
      var x = UI.bacaForm(f), q = { tab: 'presensi', tgl: x.tgl || d.tanggal, g: sa ? x.g : '', k: x.k, m: x.m };
      if (n === 'g') { q.k = ''; q.m = ''; }
      if (n === 'k') { var m1 = milik.filter(function (p) { return p.id_kelas === x.k; })[0]; q.m = m1 ? m1.id_mapel : ''; }
      Router.ke('jurnal', q);
    };
    ctx.aksi('simpan-presensi', function (x, b) {
      var kurang = roster.filter(function (r) { return !stt[r.NIS].s; });
      if (kurang.length) {
        $$('.kb-tabel tbody tr', ctx.el).forEach(function (tr) { if (!stt[tr.dataset.nis].s) tr.classList.add('kb-kurang'); });
        var tr0 = $('.kb-tabel tr.kb-kurang', ctx.el); if (tr0) tr0.scrollIntoView({ block: 'center', behavior: 'smooth' });
        return UI.toast('Pilih status untuk ' + kurang.length + ' siswa yang ditandai merah, atau klik "Semua Hadir".', 'galat');
      }
      var v = UI.bacaForm(f);
      var kirim = function (abaikan) {
        var p = { tanggal: d.tanggal, id_kelas: d.id_kelas, id_mapel: d.id_mapel, NIP: d.NIP, jam_ke: v.jam_ke, materi: v.materi, id_jurnal: d.jurnal ? d.jurnal.id : '', abaikanLibur: !!abaikan,
          daftar: roster.map(function (r) { return { NIS: r.NIS, status: stt[r.NIS].s, ket: stt[r.NIS].k || '' }; }) };
        UI.sibuk(b, TS('kbm.presensiManual', p, ctx)).then(function (r) { UI.toast(r.pesan, 'sukses'); Router.muatUlang(); }, UI.galat);
      };
      if (!info.kerja) UI.konfirmasi('<b>' + esc(info.nama || 'Hari libur') + '</b>.<br>Tetap simpan presensi karena KBM memang berlangsung pada tanggal ini?', { ok: 'Tetap Simpan' }).then(function (y) { if (y) kirim(true); });
      else kirim(false);
    });
  },

  /* pilihan cepat rentang tanggal untuk matriks */
  rentangCepat: function (j) {
    var t = F.hariIni(), d = new Date(t + 'T00:00:00Z'), iso = function (x) { return x.toISOString().slice(0, 10); };
    if (j === 'minggu') { var w = (d.getUTCDay() + 6) % 7, a = new Date(d); a.setUTCDate(d.getUTCDate() - w); return [iso(a), t]; }
    if (j === '30') { var b = new Date(d); b.setUTCDate(d.getUTCDate() - 29); return [iso(b), t]; }
    if (j === 'semester') { var m = d.getUTCMonth() + 1, y = d.getUTCFullYear(); return m >= 7 ? [y + '-07-01', t] : [y + '-01-01', t]; }
    return [t.slice(0, 8) + '01', t];
  },
  /* ===== Matriks rekap (bulanan / rentang tanggal) per kelas × mapel ===== */
  matriks: function (ctx, tab, d, lib) {
    var atur = Sesi.kurikulum(), pil = d.pilihan || [], kol = d.kolom || [], rows = d.rows || [], tot = d.total || { H: 0, I: 0, S: 0, A: 0 };
    var kelasU = KbmManual.unik(pil, 'id_kelas', 'kelas'), mapelU = KbmManual.unik(pil.filter(function (p) { return p.id_kelas === d.id_kelas; }), 'id_mapel', 'mapel');
    var sel = function (v) { return '<td class="kb-c ' + (v || 'x') + '">' + (v || '·') + '</td>'; };
    var tabel = kol.length ? '<div class="kb-mtx-bungkus"><table class="kb-mtx"><thead><tr><th class="lk1">No</th><th class="lk2">Nama Siswa</th><th>L/P</th>' +
      kol.map(function (k) { return '<th title="' + esc(F.hari(k.tanggal) + ', ' + F.tgl(k.tanggal) + ' · jam ke-' + k.jam_ke + ' · ' + k.metode + ' · ' + k.guru) + '">' + k.tgl + (k.metode === 'Manual' ? '<i>M</i>' : '') + '</th>'; }).join('') +
      '<th class="kb-t H">H</th><th class="kb-t I">I</th><th class="kb-t S">S</th><th class="kb-t A">A</th><th>%</th></tr></thead><tbody>' +
      rows.map(function (r, i) { return '<tr><td class="lk1">' + (i + 1) + '</td><td class="lk2"><b>' + esc(r.nama) + '</b><small>' + esc(r.NIS) + '</small></td><td class="tengah">' + r.jk + '</td>' + kol.map(function (k) { return sel(r[k.k]); }).join('') + '<td class="kb-t H">' + r.H + '</td><td class="kb-t I">' + r.I + '</td><td class="kb-t S">' + r.S + '</td><td class="kb-t A">' + r.A + '</td><td class="kb-pc' + (r.persen < 75 ? ' rendah' : '') + '">' + F.persen(r.persen) + '</td></tr>'; }).join('') +
      '</tbody></table></div><div class="kb-mtx-leg"><span class="kb-c H">H</span> Hadir <span class="kb-c I">I</span> Izin <span class="kb-c S">S</span> Sakit <span class="kb-c A">A</span> Alpa <span class="kb-c x">·</span> belum tercatat · <i>M</i> = input manual (tanpa QR) · arahkan kursor ke tanggal untuk detail pertemuan</div>'
      : kosong(d.id_kelas ? 'Belum ada pertemuan KBM tercatat untuk ' + (d.kelas || '') + ' · ' + (d.mapel || '') + ' pada ' + d.label + '.' : 'Belum ada Penugasan Mengajar.', 'grid');
    var rtg = !!d.rentang, hariIni = F.hariIni();
    ctx.el.innerHTML = tab + '<section class="kartu ab-kartu">' +
      Absen.kepala('Kehadiran Peserta Didik per Pertemuan', rtg ? 'Matriks Rekap Kehadiran · Rentang Tanggal' : 'Matriks Rekap Kehadiran Bulanan', atur ? KbmManual.tombolKal() : '', 'Setiap kolom adalah satu pertemuan (jurnal KBM) dari sesi QR maupun input manual. Pilih <b>Per bulan</b> atau <b>Rentang tanggal</b> (dari–sampai) untuk menentukan periode yang ditampilkan & dicetak. Libur rutin & tanggal merah KBM tidak dihitung sebagai hari efektif.') +
      (atur ? KbmManual.kalender(lib, ctx.st.kalBuka) : '') +
      '<form class="ab-periode" id="f-mtx" onsubmit="return false"><label class="bidang"><span class="mini redup">Periode</span><select class="masukan" name="mode"><option value="bulan"' + (rtg ? '' : ' selected') + '>Per bulan</option><option value="rentang"' + (rtg ? ' selected' : '') + '>Rentang tanggal</option></select></label>' +
      '<label class="bidang"' + (rtg ? ' hidden' : '') + '><span class="mini redup">Bulan</span><input type="month" class="masukan" name="bln" value="' + esc(d.bulan) + '"></label>' +
      '<label class="bidang"' + (rtg ? '' : ' hidden') + '><span class="mini redup">Dari tanggal</span><input type="date" class="masukan" name="dari" value="' + esc(d.dari || '') + '" max="' + esc(hariIni) + '"></label>' +
      '<label class="bidang"' + (rtg ? '' : ' hidden') + '><span class="mini redup">Sampai tanggal</span><input type="date" class="masukan" name="sampai" value="' + esc(d.sampai || '') + '"></label>' +
      '<label class="bidang"' + (rtg ? '' : ' hidden') + '><span class="mini redup">Pilihan cepat</span><select class="masukan" name="cepat"><option value="">— pilih —</option><option value="minggu">Minggu ini</option><option value="bulan">Bulan ini</option><option value="30">30 hari terakhir</option><option value="semester">Semester berjalan</option></select></label>' +
      '<label class="bidang"><span class="mini redup">Kelas Rombel</span><select class="masukan" name="k">' + KbmManual.opsi(kelasU, d.id_kelas) + '</select></label>' +
      '<label class="bidang"><span class="mini redup">Mata Pelajaran</span><select class="masukan" name="m">' + KbmManual.opsi(mapelU, d.id_mapel) + '</select></label>' +
      '<div class="baris" style="gap:6px;align-self:flex-end"><button type="button" class="btn kecil" data-aksi="mtx-xlsx"' + (kol.length ? '' : ' disabled') + '>' + ik('excel', 'k') + ' Excel</button><button type="button" class="btn kecil emas" data-aksi="mtx-cetak"' + (kol.length ? '' : ' disabled') + '>' + ik('print', 'k') + ' Cetak Matriks</button></div></form>' +
      '<div class="info" style="margin:10px 0 14px">' + ik('calendar') + '<span><b>' + esc(d.label) + '</b> · ' + (d.kelas ? '<b>' + esc(d.kelas) + ' · ' + esc(d.mapel) + '</b> · ' : '') + kol.length + ' pertemuan tercatat · ' + d.statBulan.efektif + ' hari efektif KBM dari ' + d.statBulan.kalender + ' hari kalender.' + (d.terpotong ? ' Ditampilkan ' + kol.length + ' pertemuan pertama dari ' + d.terpotong + '; perpendek rentang untuk melihat sisanya.' : '') + '</span></div>' +
      '<div class="ab-tile4"><div class="ab-tile hijau"><small>Rata-rata Kehadiran</small><b>' + F.persen(d.rata || 0) + '</b></div><div class="ab-tile emas"><small>Izin</small><b>' + tot.I + '<i> kali</i></b></div><div class="ab-tile"><small>Sakit</small><b>' + tot.S + '<i> kali</i></b></div><div class="ab-tile merah"><small>Alpa</small><b>' + tot.A + '<i> kali</i></b></div></div>' +
      '<div style="margin-top:14px">' + tabel + '</div></section>';
    if (atur) KbmManual.pasangKalender(ctx);
    var f = $('#f-mtx', ctx.el);
    f.onchange = function (e) {
      var x = UI.bacaForm(f), nm = e.target.name, q = { tab: 'matriks', k: x.k, m: x.m };
      if (nm === 'k') { var m1 = pil.filter(function (p) { return p.id_kelas === x.k; })[0]; q.m = m1 ? m1.id_mapel : ''; }
      if (nm === 'cepat' && x.cepat) { var r = KbmManual.rentangCepat(x.cepat); x.mode = 'rentang'; x.dari = r[0]; x.sampai = r[1]; }
      if (x.mode === 'rentang') {
        q.mode = 'rentang'; q.dari = x.dari || d.dari; q.sampai = x.sampai || d.sampai;
        if (nm === 'mode' && !d.rentang) { var hi = F.hariIni(); if (q.dari <= hi && hi < q.sampai) q.sampai = hi; }   /* baru beralih ke rentang: sampai hari ini */
        if (!q.dari || !q.sampai) return;
        if (q.sampai < q.dari) { if (nm === 'dari') q.sampai = q.dari; else q.dari = q.sampai; }
      } else q.bln = x.bln || d.bulan;
      Router.ke('jurnal', q);
    };
    var kepala = ['No', 'NIS', 'Nama Siswa', 'L/P'].concat(kol.map(function (k) { return String(k.tgl); })).concat(['H', 'I', 'S', 'A', '% Hadir']);
    var isi = function () { return rows.map(function (r, i) { return [i + 1, r.NIS, r.nama, r.jk].concat(kol.map(function (k) { return r[k.k] || ''; })).concat([r.H, r.I, r.S, r.A, r.persen]); }); };
    ctx.aksi('mtx-xlsx', function () { var nm = 'Matriks Presensi ' + d.kelas + ' ' + d.mapel + ' ' + d.label; XLSX.unduh(nm + '.xlsx', [{ nama: 'Matriks', baris: [kepala].concat(isi()) }]); });
    ctx.aksi('mtx-cetak', function () {
      var s = Cetak.sekolah(), guru = kol.length ? kol[kol.length - 1].guru : '';
      var uk = kol.length > 45 ? 7 : kol.length > 31 ? 8 : kol.length > 20 ? 9 : 0;
      var h = Cetak.kop() + Cetak.judul('MATRIKS KEHADIRAN PESERTA DIDIK', '', 'Kelas ' + d.kelas + ' · ' + d.mapel + ' · ' + (rtg ? 'Periode ' : '') + d.label + ' · ' + kol.length + ' pertemuan') +
        '<table class="kb-mtx-cetak"' + (uk ? ' style="font-size:' + uk + 'pt"' : '') + '><thead><tr><th>No</th><th>Nama Siswa</th><th>L/P</th>' + kol.map(function (k) { return '<th>' + k.tgl + '</th>'; }).join('') + '<th>H</th><th>I</th><th>S</th><th>A</th><th>%</th></tr></thead><tbody>' +
        rows.map(function (r, i) { return '<tr><td class="tengah">' + (i + 1) + '</td><td>' + esc(r.nama) + '</td><td class="tengah">' + r.jk + '</td>' + kol.map(function (k) { var v = r[k.k] || ''; return '<td class="tengah"' + (v === 'A' ? ' style="color:#b3261e;font-weight:700"' : '') + '>' + v + '</td>'; }).join('') + '<td class="tengah">' + r.H + '</td><td class="tengah">' + r.I + '</td><td class="tengah">' + r.S + '</td><td class="tengah">' + r.A + '</td><td class="tengah"><b>' + F.persen(r.persen) + '</b></td></tr>'; }).join('') +
        '</tbody></table><p class="mini" style="margin-top:6px">Keterangan: H = Hadir, I = Izin, S = Sakit, A = Alpa. Angka kolom = tanggal pertemuan. Rata-rata kehadiran kelas: ' + F.persen(d.rata || 0) + '.</p>' +
        Cetak.ttd({ baris: [{ blok: [{ atas: 'Mengetahui,', jabatan: 'Kepala ' + s.nama, nama: s.kepala_sekolah, nip: s.nip_kepala }, { atas: '', jabatan: 'Guru Mata Pelajaran', nama: guru, nip: '', titimangsa: true }] }] }) + Cetak.kaki();
      Cetak.buka('Matriks Kehadiran ' + d.kelas + ' ' + d.mapel, h, { lanskap: true });
    });
  }
};

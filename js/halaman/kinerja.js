/* =====================================================================
 * SIMONIKA — Kinerja: E-Kinerja (SKP), Kartu Kendali Mutu, Portofolio
 * Inovasi Guru, Berkasku (arsip dokumen lembaga)
 * ===================================================================== */
var ASPEK_MUTU = ['Perencanaan Pembelajaran', 'Pelaksanaan KBM', 'Penilaian Pembelajaran', 'Administrasi Guru', 'Kedisiplinan', 'Akhlak & Keteladanan'];
var KATEGORI_BERKAS = ['Surat Masuk', 'Surat Keluar', 'SK', 'Akreditasi', 'Ijazah-Sertifikat', 'KK-SK', 'Dokumen Lembaga'];
function periodeOpsi() { var y = +String(Sesi.setting('TA_AKTIF', '2026/2027')).slice(0, 4) || new Date().getFullYear(); return [y + '-S1', (y + 1) + '-S2', (y - 1) + '-S2', (y - 1) + '-S1'].map(function (p) { return [p, p.replace('-S1', ' Semester Ganjil').replace('-S2', ' Semester Genap')]; }); }
function tombolBukti(id) { return id ? '<button class="btn kecil hantu" data-bukti="' + esc(id) + '">' + ik('file', 'k') + ' Bukti</button>' : ''; }

/* alur ajukan → nilai (SKP & Inovasi) dipakai bersama */
var Alur = {
  pasang: function (ctx, rows, aksi, judul) {
    ctx.on('click', '[data-bukti]', function (e, b) { Berkas.lihat(b.dataset.bukti, 'Bukti ' + judul); });
    ctx.on('click', '[data-ajukan]', function (e, b) { UI.konfirmasi('Ajukan ' + judul + ' ini untuk dinilai pimpinan (Kepala Sekolah, Wakasek, Pengawas, atau Yayasan)? Setelah diajukan, data tidak dapat diubah.', { ok: 'Ajukan' }).then(function (y) { if (y) UI.sibuk(b, TS(aksi + '.ajukan', { id: b.dataset.ajukan }, ctx)).then(function () { UI.toast('Diajukan.', 'sukses'); Router.muatUlang(); }, UI.galat); }); });
    ctx.on('click', '[data-nilai]', function (e, b) {
      var r = rows.find(function (x) { return x.id === b.dataset.nilai; });
      UI.formModal({ judul: 'Penilaian ' + judul + ' · ' + (r._pegawai || r._nama || ''), tombol: 'Simpan Penilaian', sukses: 'Penilaian tersimpan.', nilai: { keputusan: 'Valid', nilai: r.nilai || '' },
        atas: '<table class="t" style="margin-bottom:14px">' + (r.indikator ? '<tr><td class="redup">Indikator</td><td><b>' + esc(r.indikator) + '</b></td></tr>' : '<tr><td class="redup">Judul</td><td><b>' + esc(r.judul) + '</b></td></tr>') + '<tr><td class="redup">Uraian</td><td>' + esc(r.uraian) + '</td></tr>' + (r.target ? '<tr><td class="redup">Target / realisasi</td><td>' + esc(r.target) + ' / ' + esc(r.realisasi || '–') + '</td></tr>' : '') + (r.tautan ? '<tr><td class="redup">Tautan</td><td><a target="_blank" rel="noopener" href="' + esc(r.tautan) + '">' + esc(r.tautan) + '</a></td></tr>' : '') + '<tr><td class="redup">Bukti</td><td>' + (r.bukti_id ? tombolBukti(r.bukti_id) : '<span class="redup">tidak ada</span>') + '</td></tr></table>',
        bidang: [{ k: 'keputusan', label: 'Keputusan', tipe: 'pilih', kosong: false, opsi: [['Valid', 'Valid (final)'], ['Dinilai', 'Dinilai (sementara)'], ['Ditolak', 'Kembalikan untuk revisi']] }, { k: 'nilai', label: 'Nilai (0–100)', tipe: 'angka', min: 0, max: 100 }, { k: 'catatan', label: 'Catatan untuk pegawai', tipe: 'area', baris: 2 }],
        saatBuka: function (m) { var bb = $('[data-bukti]', m.el); if (bb) bb.onclick = function () { Berkas.lihat(r.bukti_id, 'Bukti'); }; },
        simpan: function (d) { return TS(aksi + '.nilai', Object.assign({ id: r.id }, d), ctx); } });
    });
  },
  tombol: function (r, aksi) {
    var milik = r.NIP === (Sesi.me.nip || Sesi.me.ref) || Sesi.punya('SA');
    return tombolBukti(r.bukti_id) + (milik && ['Draft', 'Ditolak'].indexOf(r.status) >= 0 ? '<button class="btn kecil emas" data-ajukan="' + esc(r.id) + '">' + ik('send', 'k') + ' Ajukan</button>' : '') +
      (Sesi.penilai() && r.NIP !== Sesi.nip() && ['Diajukan', 'Dinilai'].indexOf(r.status) >= 0 ? '<button class="btn kecil hijau" data-nilai="' + esc(r.id) + '">' + ik('award', 'k') + ' Nilai</button>' : '');
  }
};

/* ---------- E-KINERJA / SKP ---------- */
var SKP_INDIKATOR = {   /* sama dengan CC.INDIKATOR_SKP (logika/41-kurva-skp.js) — urutan = urutan warna kurva */
  Guru: ['Menyusun perangkat pembelajaran', 'Melaksanakan pembelajaran', 'Melaksanakan penilaian', 'Membimbing kegiatan ekstrakurikuler', 'Pengembangan keprofesian berkelanjutan', 'Tugas tambahan'],
  TU: ['Administrasi persuratan & kearsipan', 'Administrasi kepegawaian', 'Administrasi keuangan', 'Administrasi kesiswaan & Dapodik', 'Pengelolaan sarana prasarana', 'Layanan umum & humas']
};
var SKP_TAB = [['kurva', 'Kurva Capaian SKP', 'chart'], ['daftar', 'Daftar & Validasi SKP', 'clipboard']];
var R_SKP_PANTAU = 'SA KS WK KY PP';
var R_SUPERVISI = 'SA KS WK KY PP GR';                  /* v1.6: sub-menu Supervisi (guru & penilai) */
function tabSkp(q) { var bisa = Sesi.punya(R_SKP_PANTAU), t = q.tab || (bisa ? 'kurva' : 'daftar'); if (t === 'supervisi' && !Sesi.punya(R_SUPERVISI)) t = 'daftar'; return t === 'kurva' && !bisa ? 'daftar' : t; }
function tabSkpDaftar() { return (Sesi.punya(R_SKP_PANTAU) ? SKP_TAB : [['daftar', 'SKP Saya', 'clipboard']]).concat(Sesi.punya(R_SUPERVISI) ? [['supervisi', 'Supervisi', 'award']] : []); }
Router.daftar('ekinerja', {
  judul: 'E-Kinerja (SKP)', kerangka: 'tabel',
  sub: function (q) { var t = tabSkp(q); return t === 'kurva' ? 'Kurva sinusoidal capaian SKP seluruh guru & tendik · tiap indikator berwarna berbeda' : t === 'supervisi' ? 'Supervisi akademik · verifikasi administrasi, jadwal & tempat, penilaian, SK' : 'Sasaran Kinerja Pegawai · dinilai & divalidasi pimpinan'; },
  muat: function (q) { var t = tabSkp(q); return t === 'kurva' ? [['skp.kurva', { periode: q.per || '' }]] : t === 'supervisi' ? [['supervisi.data', { periode: q.per || '' }]] : [['res.list', { r: 'skp' }]]; },
  render: function (ctx) {
    var t = tabSkp(ctx.q), tabs = tabSkpDaftar(), tab = tabs.length > 1 ? '<div class="ab-tab">' + UI.tab(tabs, t) + '</div>' : '';
    ctx.aksi('tab', function (d) { Router.ke('ekinerja', d.v === 'kurva' ? {} : { tab: d.v }); });
    if (t === 'kurva') return KurvaSkp.render(ctx, tab);
    if (t === 'supervisi') return Supervisi.render(ctx, tab);
    return muatData(ctx).then(function (h) {
      if (ctx.basi()) return;
      var rows = h[0], semua = Sesi.punya(R_SKP_PANTAU), n = {}; rows.forEach(function (r) { n[r.status] = (n[r.status] || 0) + 1; });
      var dinilai = rows.filter(function (r) { return r.nilai !== '' && r.nilai != null; }), rata = dinilai.length ? Math.round(dinilai.reduce(function (a, r) { return a + (+r.nilai || 0); }, 0) / dinilai.length) : 0;
      var daftarInd = Sesi.punya('SA') ? SKP_INDIKATOR.Guru.concat(SKP_INDIKATOR.TU) : Sesi.punya('TU') ? SKP_INDIKATOR.TU : SKP_INDIKATOR.Guru;
      ctx.el.innerHTML = tab + '<div class="grid g4" style="margin-bottom:18px">' + kpi({ t: 'Total SKP', n: rows.length, k: (n.Draft || 0) + ' draft', ikon: 'clipboard' }) + kpi({ t: 'Menunggu Penilaian', n: (n.Diajukan || 0) + (n.Dinilai || 0), ikon: 'clock', warna: 'emas' }) + kpi({ t: 'Valid', n: n.Valid || 0, k: (n.Ditolak || 0) + ' dikembalikan', ikon: 'checkCircle', warna: 'biru' }) + kpi({ t: 'Rata-rata Nilai', n: rata, ikon: 'award', warna: 'ungu' }) + '</div>' +
        (Sesi.punya('GR TU') ? '<div class="info" style="margin-bottom:16px">' + ik('info') + '<span>Isi indikator & bukti dukung (foto/PDF), lalu klik <b>Ajukan</b>. Pimpinan (Kepala Sekolah, Wakasek, Pengawas, atau Yayasan) menilai; data yang dikembalikan dapat diperbaiki lalu diajukan ulang.</span></div>' : '') +
        (Sesi.penilai() && !Sesi.punya('SA') ? '<div class="info" style="margin-bottom:16px">' + ik('award') + '<span>Sebagai <b>' + esc(Sesi.me.peranLabel || '') + '</b> Anda dapat membuka SKP seluruh pegawai, memberi <b>Nilai</b> (Valid / Dinilai / Kembalikan) dan catatan <b>Supervisi</b>. SKP milik Anda sendiri dinilai pimpinan lain.' + (Sesi.nip() ? ' SKP Anda sendiri dapat diisi lewat tombol <b>Tambah SKP</b>.' : '') + '</span></div>' : '') + '<div id="t-skp"></div>';
      Sumber.tabel($('#t-skp', ctx.el), ctx, rows, {
        r: 'skp', judul: semua ? 'SKP Seluruh Pegawai' : 'SKP Saya', ikon: 'clipboard', tulis: Sesi.punya('SA GR TU') || (Sesi.punya('KS WK KY PP') && !!Sesi.nip()), satuan: 'SKP', labelHapus: 'indikator', tombolTambah: 'Tambah SKP',
        ubah: function (r) { return (r.NIP === (Sesi.me.nip || Sesi.me.ref) || Sesi.punya('SA')) && ['Draft', 'Ditolak'].indexOf(r.status) >= 0; }, hapus: function (r) { return (r.NIP === (Sesi.me.nip || Sesi.me.ref) || Sesi.punya('SA')) && r.status === 'Draft'; },
        kolom: [semua ? { k: '_pegawai', label: 'Pegawai', fmt: function (v, r) { return '<div class="sel-orang">' + avatar(v) + '<div><b>' + esc(v) + '</b><small>' + esc(r.NIP) + '</small></div></div>'; } } : null,
          { k: 'periode', label: 'Periode' }, { k: 'indikator', label: 'Indikator', fmt: function (v, r) { return '<b>' + esc(v) + '</b><div class="mini redup potong" style="max-width:320px">' + esc(r.uraian) + '</div>'; } },
          { k: 'target', label: 'Target' }, { k: 'realisasi', label: 'Realisasi' }, { k: 'nilai', label: 'Nilai', angka: true, fmt: function (v) { return v === '' || v == null ? '–' : '<b>' + esc(v) + '</b>'; } },
          { k: 'status', label: 'Status', fmt: function (v, r) { return lencana(v) + (r.catatan ? '<div class="mini redup" title="' + esc(r.catatan) + '">' + ik('chat', 'k') + ' catatan</div>' : ''); } }],
        filter: [{ k: 'status', label: 'Status' }, { k: 'periode', label: 'Periode' }].concat(semua ? [{ k: '_pegawai', label: 'Pegawai' }] : []),
        nilaiBaru: { periode: periodeOpsi()[0][0] },
        bidang: [{ k: 'periode', label: 'Periode', tipe: 'pilih', kosong: false, opsi: periodeOpsi(), wajib: true }, { k: 'indikator', label: 'Indikator kinerja', wajib: true, daftar: daftarInd },
          { k: 'uraian', label: 'Uraian kegiatan', tipe: 'area', wajib: true }, { k: 'target', label: 'Target', ph: 'mis. 100% / 2 dokumen' }, { k: 'realisasi', label: 'Realisasi', ph: 'mis. 95%' }],
        berkas: { label: 'Bukti dukung (foto/PDF, maks. 8 MB)', terima: 'image/*,application/pdf', kolom: 'bukti_id' },
        aksiLain: function (r) { return Alur.tombol(r, 'skp') + (Sesi.penilai() ? '<button class="tbl-ikon" title="Catatan supervisi" aria-label="Catatan supervisi" data-sup="' + esc(r.id) + '">' + ik('chat') + '</button>' : ''); },
        klik: function (r) { UI.modal({ judul: 'SKP · ' + r.indikator, isi: '<table class="t">' + [['Pegawai', r._pegawai], ['Periode', r.periode], ['Uraian', r.uraian], ['Target', r.target], ['Realisasi', r.realisasi], ['Nilai', r.nilai], ['Status', r.status], ['Penilai', r.penilai], ['Catatan', r.catatan]].map(function (x) { return '<tr><td class="redup" style="width:28%">' + x[0] + '</td><td style="white-space:pre-wrap">' + esc(x[1] || '–') + '</td></tr>'; }).join('') + '</table>' }); }
      });
      Alur.pasang(ctx, rows, 'skp', 'SKP');
      ctx.on('click', '[data-sup]', function (e, b) { UI.konfirmasi('Catatan supervisi untuk SKP ini (tercatat dengan nama Anda).', { judul: 'Supervisi SKP', ok: 'Simpan', input: { label: 'Catatan', area: true, wajib: true } }).then(function (v) { if (v) TS('skp.supervisi', { id: b.dataset.sup, catatan: v }, ctx).then(function () { UI.toast('Catatan supervisi tersimpan.', 'sukses'); Router.muatUlang(); }, UI.galat); }); });
    });
  }
});

/* ---------- KURVA CAPAIAN SKP (SA KS WK KY PP) ----------
 * Sumbu X = pegawai, sumbu Y = tahap SKP per indikator (Belum → Draft → Diajukan → Dinilai → Valid).
 * Kurva halus (kubik monoton, tanpa lewat batas 0–100) sehingga naik-turun antarpegawai tampak sinusoidal.
 * Warna per indikator = --ind-1..7 (urutan tetap, lolos uji buta warna). Matriks di bawahnya = tampilan tabel. */
var KurvaSkp = {
  LABEL: { Valid: 'Valid', Dinilai: 'Dinilai', Diajukan: 'Diajukan', Draft: 'Draft', Ditolak: 'Dikembalikan', '': 'Belum' },
  IKON: { Valid: 'checkCircle', Dinilai: 'award', Diajukan: 'send', Draft: 'edit', Ditolak: 'alert', '': 'xCircle' },
  KELAS: { Valid: 'valid', Dinilai: 'proses', Diajukan: 'proses', Draft: 'draft', Ditolak: 'kembali', '': 'belum' },
  warna: function (i) { return 'var(--ind-' + (i % 7 + 1) + ')'; },
  pendek: function (n) { var w = String(n || '').replace(/,.*$/, '').replace(/^((drs?|dra|dr|h|hj|ir|prof|ust|ustadz|ustadzah)\.?\s+)+/i, '').trim().split(/\s+/); return w[0] + (w[1] ? ' ' + w[1].charAt(0) + '.' : ''); },
  urutkan: function (list, cara) {
    var a = list.slice();
    if (cara === 'tinggi') a.sort(function (x, y) { return y.progres - x.progres || (x.nama < y.nama ? -1 : 1); });
    else if (cara === 'rendah') a.sort(function (x, y) { return x.progres - y.progres || (x.nama < y.nama ? -1 : 1); });
    return a;
  },
  /* jalur kubik monoton (gaya monotoneX): halus, puncak datar, tidak melampaui titik data */
  jalur: function (p) {
    var n = p.length, r = function (v) { return Math.round(v * 10) / 10; }, sg = function (v) { return v < 0 ? -1 : v > 0 ? 1 : 0; };
    if (!n) return ''; if (n === 1) return 'M' + r(p[0][0] - 12) + ' ' + r(p[0][1]) + 'H' + r(p[0][0] + 12);
    var t = [], i;
    for (i = 1; i < n - 1; i++) {
      var h0 = p[i][0] - p[i - 1][0], h1 = p[i + 1][0] - p[i][0], s0 = (p[i][1] - p[i - 1][1]) / h0, s1 = (p[i + 1][1] - p[i][1]) / h1, q = (s0 * h1 + s1 * h0) / (h0 + h1);
      t[i] = (sg(s0) + sg(s1)) * Math.min(Math.abs(s0), Math.abs(s1), 0.5 * Math.abs(q)) || 0;
    }
    var ujung = function (a, b, tt) { var h = b[0] - a[0]; return h ? (3 * (b[1] - a[1]) / h - tt) / 2 : tt; };
    t[0] = n > 2 ? ujung(p[0], p[1], t[1]) : (p[1][1] - p[0][1]) / (p[1][0] - p[0][0]);
    t[n - 1] = n > 2 ? ujung(p[n - 2], p[n - 1], t[n - 2]) : t[0];
    var s = 'M' + r(p[0][0]) + ' ' + r(p[0][1]);
    for (i = 0; i < n - 1; i++) { var d = (p[i + 1][0] - p[i][0]) / 3; s += 'C' + r(p[i][0] + d) + ' ' + r(p[i][1] + t[i] * d) + ',' + r(p[i + 1][0] - d) + ' ' + r(p[i + 1][1] - t[i + 1] * d) + ',' + r(p[i + 1][0]) + ' ' + r(p[i + 1][1]); }
    return s;
  },
  svg: function (G, peg, st) {
    var self = this, n = peg.length, N = G.indikator.length, sorot = st.sorot;
    if (!n) return '<div style="padding:30px">' + kosong('Belum ada pegawai pada kelompok ini.', 'users') + '</div>';
    var W = Math.max(860, 74 * n + 130), H = 360, pl = 104, pr = 20, pt = 18, pb = 74, lang = (W - pl - pr) / n;
    var X = function (i) { return pl + lang * (i + 0.5); }, Y = function (v) { return pt + (H - pt - pb) * (1 - v / 100); };
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" style="min-width:' + Math.min(W, 1100) + 'px" role="img" aria-label="Kurva capaian SKP per indikator untuk ' + n + ' pegawai">';
    [[100, 'Valid'], [75, 'Dinilai'], [50, 'Diajukan'], [25, 'Draft/Kembali'], [0, 'Belum']].forEach(function (g) {
      s += '<line class="ks-grid' + (g[0] ? '' : ' dasar') + '" x1="' + pl + '" x2="' + (W - pr) + '" y1="' + Y(g[0]) + '" y2="' + Y(g[0]) + '"/><text class="ks-ysb" x="' + (pl - 10) + '" y="' + (Y(g[0]) + 4) + '" text-anchor="end">' + g[1] + '</text>';
    });
    peg.forEach(function (x, i) { s += '<text class="ks-xsb" transform="translate(' + X(i) + ' ' + (H - pb + 16) + ') rotate(-32)" text-anchor="end">' + esc(self.pendek(x.nama)) + '</text>'; });
    s += '<line id="ks-garis" class="ks-garis" x1="0" x2="0" y1="' + pt + '" y2="' + (H - pb) + '" style="display:none"/>';
    var urut = []; for (var k = 0; k < N; k++) if (!st.sembunyi[k]) urut.push(k);
    if (sorot != null && urut.indexOf(sorot) >= 0) { urut.splice(urut.indexOf(sorot), 1); urut.push(sorot); }   // yang disorot digambar paling atas
    urut.forEach(function (ii) {
      var geser = (ii - (N - 1) / 2) * 2.2;     // geser tipis agar garis bernilai sama tidak saling menutup
      var pts = peg.map(function (x, i) { var c = x.sel[ii]; return [X(i), Y(c ? (KurvaSkp.tahap[c.s] || 0) : 0) + geser]; });
      var d = self.jalur(pts), redup = sorot != null && sorot !== ii, w = self.warna(ii);
      s += '<g class="ks-seri' + (redup ? ' redup' : '') + '" style="--w:' + w + '">';
      if (sorot === ii) s += '<path class="ks-area" d="' + d + 'L' + pts[n - 1][0] + ' ' + Y(0) + 'L' + pts[0][0] + ' ' + Y(0) + 'Z"/>';
      s += '<path class="ks-halo" d="' + d + '"/><path class="ks-garis-seri" d="' + d + '"/>';
      pts.forEach(function (q, i) { var c = peg[i].sel[ii]; s += '<circle class="ks-titik' + (c ? '' : ' kosong') + '" cx="' + q[0] + '" cy="' + q[1] + '" r="' + (c && c.s === 'Valid' ? 4.5 : 3.6) + '"/>'; });
      s += '</g>';
    });
    peg.forEach(function (x, i) { s += '<rect class="ks-kol" data-kol="' + i + '" x="' + (X(i) - lang / 2) + '" y="' + pt + '" width="' + lang + '" height="' + (H - pt - pb + 40) + '"/>'; });
    return s + '</svg>';
  },
  tip: function (G, x) {
    var self = this;
    return '<div class="ks-tip-k"><b>' + esc(x.nama) + '</b><small>' + esc(x.jabatan || x.kategori) + '</small></div><div class="ks-tip-p"><span>Progres ' + x.progres + '%</span><span>' + x.valid + '/' + x.jumlah + ' valid</span></div>' +
      G.indikator.map(function (nm, i) { var c = x.sel[i], s = c ? c.s : ''; return '<div class="ks-tip-b"><i style="background:' + self.warna(i) + '"></i><span>' + esc(nm) + '</span><b class="ks-st ' + self.KELAS[s] + '">' + ik(self.IKON[s], 'k') + ' ' + self.LABEL[s] + (c && c.n !== '' ? ' · ' + c.n : '') + '</b></div>'; }).join('');
  },
  legenda: function (G, st) {
    var self = this, tot = G.pegawai.length;
    return G.indikator.map(function (nm, i) {
      var a = G.statInd[i], mati = st.sembunyi[i];
      return '<button type="button" class="ks-chip' + (mati ? ' mati' : '') + '" data-ind="' + i + '" aria-pressed="' + (mati ? 'false' : 'true') + '" style="--w:' + self.warna(i) + '" title="Klik untuk menyembunyikan/menampilkan kurva">' +
        '<i></i><span><b>' + esc(nm) + '</b><small>' + a.valid + ' valid · ' + a.proses + ' proses · ' + (a.draft + a.belum) + ' belum</small></span><em>' + (tot ? Math.round(a.valid / tot * 100) : 0) + '%</em></button>';
    }).join('');
  },
  matriks: function (G, peg, st) {
    var self = this, cari = String(st.cari || '').toLowerCase();
    var tampil = peg.filter(function (x) { return (!cari || x.nama.toLowerCase().indexOf(cari) >= 0) && (st.saring === 'belum' ? x.belum > 0 : st.saring === 'tuntas' ? x.valid === x.jumlah : true); });
    var h = '<div class="ks-mtx-wrap"><table class="ks-mtx"><thead><tr><th class="ks-mtx-nama">Pegawai</th>' + G.indikator.map(function (nm, i) { var a = G.statInd[i]; return '<th style="--w:' + self.warna(i) + '"><span>' + esc(nm) + '</span><small>' + a.valid + '/' + G.pegawai.length + ' valid</small></th>'; }).join('') + '<th>Progres</th><th>Tindak Lanjut</th></tr></thead><tbody>';
    if (!tampil.length) h += '<tr><td colspan="' + (G.indikator.length + 3) + '">' + kosong('Tidak ada pegawai yang cocok dengan saringan.', 'search') + '</td></tr>';
    tampil.forEach(function (x) {
      var pi = G.pegawai.indexOf(x), kurang = G.indikator.filter(function (nm, i) { var c = x.sel[i]; return !c || c.s === 'Draft' || c.s === 'Ditolak'; }).filter(function (nm) { return nm.indexOf('Lainnya') < 0; });
      h += '<tr><td class="ks-mtx-nama">' + Absen.orang(x.nama, x.foto_id, x.jabatan || x.kategori) + '</td>' + x.sel.map(function (c, i) {
        var s = c ? c.s : ''; return '<td><button type="button" class="ks-sel ' + self.KELAS[s] + '" data-p="' + pi + '" data-i="' + i + '" style="--w:' + self.warna(i) + '" title="' + esc(G.indikator[i] + ' — ' + self.LABEL[s]) + '">' + ik(self.IKON[s], 'k') + '<span>' + self.LABEL[s] + (c && c.n !== '' ? ' <b>' + c.n + '</b>' : '') + '</span></button></td>';
      }).join('') +
        '<td class="ks-mtx-pr"><div class="baris antara mini"><b>' + x.progres + '%</b><span class="redup">' + x.valid + '/' + x.jumlah + '</span></div>' + Grafik.progres(x.progres, x.progres >= 100 ? 'hijau' : x.progres < 50 ? 'merah' : 'emas') + '</td>' +
        '<td>' + (kurang.length && x.no_wa ? '<a class="btn kecil hijau" target="_blank" rel="noopener" href="' + esc(waLink(x.no_wa, self.pesanWa(x, kurang, st.label))) + '">' + ik('whatsapp', 'k') + ' Ingatkan (' + kurang.length + ')</a>' : kurang.length ? '<span class="mini redup">WA belum diisi</span>' : '<span class="ks-st valid">' + ik('checkCircle', 'k') + ' Tuntas</span>') + '</td></tr>';
    });
    h += '</tbody><tfoot><tr><td class="ks-mtx-nama"><b>% Tervalidasi</b></td>' + G.statInd.map(function (a) { var p = G.pegawai.length ? Math.round(a.valid / G.pegawai.length * 100) : 0; return '<td><b>' + p + '%</b></td>'; }).join('') + '<td><b>' + G.rata + '%</b><div class="mini redup">rata-rata progres</div></td><td></td></tr></tfoot></table></div>';
    return h;
  },
  pesanWa: function (x, kurang, label) {
    var s = Cetak.sekolah();
    return 'Assalamu\'alaikum Bapak/Ibu ' + x.nama + ',\nMohon berkenan melengkapi SKP periode ' + label + ' pada aplikasi SIMONIKA untuk indikator berikut:\n' + kurang.map(function (k) { return '• ' + k; }).join('\n') + '\n\nJazakumullah khairan katsiran.\n— ' + (s.nama || 'Tim Kinerja');
  },
  render: function (ctx, tab) {
    var self = this;
    return muatData(ctx).then(function (h) {
      if (ctx.basi()) return;
      var d = h[0], st = ctx.st;
      KurvaSkp.tahap = d.tahap || { Valid: 100, Dinilai: 75, Diajukan: 50, Ditolak: 25, Draft: 25 };
      st.grup = st.grup && d.grup[st.grup] ? st.grup : 'Guru'; st.urut = st.urut || 'nama'; st.saring = st.saring || 'semua';
      st.semb = st.semb || { Guru: {}, TU: {} }; st.label = d.label;
      var R = d.ringkas, gr = d.grup, G = function () { return gr[st.grup]; };
      var kanan = '<select class="ks-pilih" id="ks-per" aria-label="Periode">' + d.periodeAda.map(function (p) { return '<option value="' + esc(p[0]) + '"' + (p[0] === d.periode ? ' selected' : '') + '>' + esc(p[1]) + '</option>'; }).join('') + '</select>' +
        '<button class="btn kecil" data-aksi="ks-xlsx">' + ik('excel', 'k') + ' Excel</button><button class="btn kecil emas" data-aksi="ks-cetak">' + ik('print', 'k') + ' Cetak</button>';
      var menunggu = Sesi.punya('SA') ? R.proses : ((Sesi.boot && Sesi.boot.badge && Sesi.boot.badge.skp) || 0);   // pimpinan: tanpa SKP miliknya sendiri
      ctx.el.innerHTML = tab + '<section class="kartu ab-panel">' + Absen.kepala('E-KINERJA · MONITORING CAPAIAN', 'Kurva Capaian SKP Guru & Tendik', kanan, 'Periode <b>' + esc(d.label) + '</b>. Tiap indikator punya warna sendiri: titik di garis <b>Valid</b> berarti SKP indikator itu sudah tuntas, titik di garis <b>Belum</b> berarti belum dikerjakan.') +
        '<div class="ab-tile4"><div class="ab-tile"><small>Pegawai Dipantau</small><b>' + R.pegawai + '<i> orang</i></b><div class="mini redup">' + gr.Guru.pegawai.length + ' guru · ' + gr.TU.pegawai.length + ' tendik/TU</div></div>' +
        '<div class="ab-tile hijau"><small>Indikator Tervalidasi</small><b>' + R.valid + '<i> / ' + R.sel + '</i></b><div class="mini redup">' + R.persenValid + '% tuntas</div></div>' +
        '<div class="ab-tile emas"><small>Sedang Diproses</small><b>' + R.proses + '<i> SKP</i></b><div class="mini redup">diajukan / dinilai</div></div>' +
        '<div class="ab-tile merah"><small>Belum Dikerjakan</small><b>' + (R.belum + R.draft) + '<i> indikator</i></b><div class="mini redup">' + R.belum + ' kosong · ' + R.draft + ' draft/kembali</div></div></div>' +
        (menunggu && Sesi.penilai() ? '<div class="info" style="margin-top:12px">' + ik('clock') + '<span><b>' + menunggu + ' SKP</b> menunggu penilaian Anda. <a href="#/ekinerja?tab=daftar">Buka Daftar & Validasi SKP →</a></span></div>' : '') + '</section>' +
        '<section class="kartu ab-panel" style="margin-top:16px"><div class="ks-alat"><div class="ks-seg" role="tablist">' +
        ['Guru', 'TU'].map(function (g) { return '<button type="button" role="tab" data-grup="' + g + '" class="' + (st.grup === g ? 'aktif' : '') + '">' + (g === 'Guru' ? ik('graduation', 'k') + ' Guru' : ik('building', 'k') + ' Tendik / TU') + ' <em>' + gr[g].pegawai.length + '</em></button>'; }).join('') +
        '</div><label class="ks-label">Urutkan <select class="ks-pilih" id="ks-urut"><option value="nama">Nama A–Z</option><option value="tinggi">Progres tertinggi</option><option value="rendah">Progres terendah</option></select></label>' +
        '<button type="button" class="btn kecil hantu" data-aksi="ks-semua">' + ik('eye', 'k') + ' Tampilkan semua kurva</button></div>' +
        '<div class="ks-legenda" id="ks-leg"></div><div class="ks-grafik" id="ks-graf"><div class="ks-skrol"><div id="ks-svg"></div></div><div class="ks-tip" id="ks-tip" hidden></div></div>' +
        '<p class="mini redup" style="margin:6px 2px 0">Arahkan kursor (atau ketuk) nama pegawai untuk melihat rincian semua indikatornya. Klik kotak warna di atas untuk menyembunyikan kurva tertentu; garis yang bernilai sama digeser tipis agar tidak saling menutup.</p></section>' +
        '<section class="kartu ab-panel" style="margin-top:16px"><div class="ab-kepala"><div><div class="ab-eyebrow">MATRIKS SUDAH / BELUM</div><h3>Peta SKP per Pegawai × Indikator</h3><p>Kotak berwarna = sudah dikerjakan; kotak bergaris putus-putus = belum. Klik kotak untuk melihat uraian, nilai & catatan.</p></div>' +
        '<div class="ab-kanan"><input class="ks-cari" id="ks-cari" type="search" placeholder="Cari nama…" aria-label="Cari pegawai"><select class="ks-pilih" id="ks-saring" aria-label="Saring"><option value="semua">Semua pegawai</option><option value="belum">Masih ada yang belum</option><option value="tuntas">Sudah tuntas semua</option></select></div></div>' +
        '<div id="ks-mtx"></div><div class="ks-ket">' + ['Valid', 'Dinilai', 'Diajukan', 'Draft', 'Ditolak', ''].map(function (s) { return '<span class="ks-st ' + self.KELAS[s] + '">' + ik(self.IKON[s], 'k') + ' ' + self.LABEL[s] + '</span>'; }).join('') + '</div></section>';
      $('#ks-urut', ctx.el).value = st.urut; $('#ks-saring', ctx.el).value = st.saring; $('#ks-cari', ctx.el).value = st.cari || '';
      var peg = [];
      var gambar = function (semua) {
        var g = G(); peg = self.urutkan(g.pegawai, st.urut);
        var opsi = { sembunyi: st.semb[st.grup], sorot: st.sorot };
        $('#ks-svg', ctx.el).innerHTML = self.svg(g, peg, opsi);
        $('#ks-leg', ctx.el).innerHTML = self.legenda(g, opsi);
        if (semua !== false) $('#ks-mtx', ctx.el).innerHTML = self.matriks(g, peg, { cari: st.cari, saring: st.saring, label: d.label });
        $('#ks-tip', ctx.el).hidden = true;
      };
      gambar();
      $('#ks-per', ctx.el).onchange = function (e) { Router.ke('ekinerja', e.target.value === d.kini ? {} : { per: e.target.value }); };
      $('#ks-urut', ctx.el).onchange = function (e) { st.urut = e.target.value; gambar(); };
      $('#ks-saring', ctx.el).onchange = function (e) { st.saring = e.target.value; gambar(); };
      $('#ks-cari', ctx.el).oninput = debounce(function (e) { st.cari = e.target.value; $('#ks-mtx', ctx.el).innerHTML = self.matriks(G(), peg, { cari: st.cari, saring: st.saring, label: d.label }); }, 200);
      ctx.on('click', '[data-grup]', function (e, b) { st.grup = b.dataset.grup; st.sorot = null; Array.prototype.forEach.call(ctx.el.querySelectorAll('[data-grup]'), function (x) { x.classList.toggle('aktif', x === b); }); gambar(); });
      ctx.on('click', '[data-ind]', function (e, b) { var i = +b.dataset.ind, m = st.semb[st.grup]; if (m[i]) delete m[i]; else m[i] = 1; st.sorot = null; gambar(false); });
      ctx.on('mouseover', '[data-ind]', function (e, b) { var i = +b.dataset.ind; if (st.sorot === i || st.semb[st.grup][i]) return; st.sorot = i; $('#ks-svg', ctx.el).innerHTML = self.svg(G(), peg, { sembunyi: st.semb[st.grup], sorot: i }); });
      ctx.on('mouseout', '.ks-legenda', function (e) { if (e.relatedTarget && e.target.closest('.ks-legenda').contains(e.relatedTarget)) return; if (st.sorot == null) return; st.sorot = null; $('#ks-svg', ctx.el).innerHTML = self.svg(G(), peg, { sembunyi: st.semb[st.grup] }); });
      ctx.aksi('ks-semua', function () { st.semb[st.grup] = {}; st.sorot = null; gambar(false); });
      var tunjuk = function (b) {
        var i = +b.dataset.kol, x = peg[i], tip = $('#ks-tip', ctx.el), graf = $('#ks-graf', ctx.el), skrol = $('.ks-skrol', ctx.el), svg = $('#ks-svg svg', ctx.el);
        if (!x || !svg) return;
        var vb = svg.viewBox.baseVal, skala = svg.getBoundingClientRect().width / vb.width, cx = (+b.getAttribute('x') + +b.getAttribute('width') / 2), px = cx * skala - skrol.scrollLeft;
        var gl = $('#ks-garis', ctx.el); gl.setAttribute('x1', cx); gl.setAttribute('x2', cx); gl.style.display = '';
        tip.innerHTML = self.tip(G(), x); tip.hidden = false;
        var lebar = tip.offsetWidth, kiri = px + 16; if (kiri + lebar > graf.clientWidth - 6) kiri = px - lebar - 16; tip.style.left = Math.max(6, kiri) + 'px';
      };
      ctx.on('mouseover', '[data-kol]', function (e, b) { tunjuk(b); });
      ctx.on('click', '[data-kol]', function (e, b) { tunjuk(b); });
      ctx.on('mouseout', '#ks-svg', function (e) { if (e.relatedTarget && $('#ks-svg', ctx.el).contains(e.relatedTarget)) return; $('#ks-tip', ctx.el).hidden = true; var gl = $('#ks-garis', ctx.el); if (gl) gl.style.display = 'none'; });
      ctx.on('click', '[data-p]', function (e, b) {
        var g = G(), x = g.pegawai[+b.dataset.p], i = +b.dataset.i, c = x.sel[i], nm = g.indikator[i];
        var isi = '<div class="ks-modal-k" style="--w:' + self.warna(i) + '"><i></i><div><small>Indikator</small><b>' + esc(nm) + '</b></div></div>' + Absen.orang(x.nama, x.foto_id, x.jabatan) +
          (c ? '<table class="t" style="margin-top:12px">' + [['Status', '<span class="ks-st ' + self.KELAS[c.s] + '">' + ik(self.IKON[c.s], 'k') + ' ' + self.LABEL[c.s] + '</span>'], ['Indikator tertulis', esc(c.ind)], ['Uraian', esc(c.ur || '–')], ['Target / Realisasi', esc((c.tg || '–') + ' / ' + (c.re || '–'))], ['Nilai', c.n === '' ? '–' : '<b>' + c.n + '</b>'], ['Diperbarui', c.t ? F.tgl(c.t) : '–'], ['Catatan', esc(c.cat || '–')], ['Jumlah entri', c.j + ' SKP']].map(function (r) { return '<tr><td class="redup" style="width:34%">' + r[0] + '</td><td style="white-space:pre-wrap">' + r[1] + '</td></tr>'; }).join('') + '</table>'
            : '<div class="info" style="margin-top:12px">' + ik('info') + '<span>Belum ada SKP untuk indikator ini pada periode ' + esc(d.label) + '.</span></div>') +
          '<div class="baris" style="gap:8px;margin-top:14px;flex-wrap:wrap">' + ((!c || c.s === 'Draft' || c.s === 'Ditolak') && x.no_wa ? '<a class="btn kecil hijau" target="_blank" rel="noopener" href="' + esc(waLink(x.no_wa, self.pesanWa(x, [nm], d.label))) + '">' + ik('whatsapp', 'k') + ' Ingatkan via WA</a>' : '') +
          '<a class="btn kecil" href="#/ekinerja?tab=daftar">' + ik('clipboard', 'k') + ' Buka Daftar & Validasi</a></div>';
        UI.modal({ judul: 'SKP · ' + x.nama, isi: isi });
      });
      var barisXlsx = function () {
        var g = G(), list = self.urutkan(g.pegawai, st.urut);
        return [['No', 'NIP', 'Nama', 'Jabatan'].concat(g.indikator).concat(['Valid', 'Dikerjakan', 'Jumlah Indikator', 'Progres (%)'])].concat(list.map(function (x, n) {
          return [n + 1, x.NIP, x.nama, x.jabatan].concat(x.sel.map(function (c) { return c ? self.LABEL[c.s] + (c.n !== '' ? ' (' + c.n + ')' : '') : 'Belum'; })).concat([x.valid, x.dikerjakan, x.jumlah, x.progres]);
        }));
      };
      ctx.aksi('ks-xlsx', function () { XLSX.unduh('Capaian SKP ' + (st.grup === 'TU' ? 'Tendik' : 'Guru') + ' ' + d.label + '.xlsx', [{ nama: st.grup === 'TU' ? 'Tendik-TU' : 'Guru', baris: barisXlsx() }]); });
      ctx.aksi('ks-cetak', function () {
        var g = G(), list = self.urutkan(g.pegawai, st.urut), s = Cetak.sekolah(), svg = $('#ks-svg', ctx.el).innerHTML;
        var hasil = Cetak.kop() + Cetak.judul('REKAP CAPAIAN SASARAN KINERJA PEGAWAI (SKP)', '', (st.grup === 'TU' ? 'Tenaga Kependidikan / TU' : 'Guru') + ' · ' + d.label + ' · ' + list.length + ' pegawai') +
          '<div class="ks-cetak-graf">' + svg + '</div><div class="ks-cetak-leg">' + g.indikator.map(function (nm, i) { return '<span><i style="background:' + self.warna(i) + '"></i>' + esc(nm) + '</span>'; }).join('') + '</div>' +
          '<table class="kb-mtx-cetak"><thead><tr><th style="width:30px">No</th><th style="width:19%">Nama Pegawai</th>' + g.indikator.map(function (nm) { return '<th>' + esc(nm) + '</th>'; }).join('') + '<th>Progres</th></tr></thead><tbody>' +
          list.map(function (x, n) { return '<tr><td class="tengah">' + (n + 1) + '</td><td>' + esc(x.nama) + '<br><small>' + esc(x.jabatan) + '</small></td>' + x.sel.map(function (c) { var t = c ? self.LABEL[c.s] + (c.n !== '' ? ' (' + c.n + ')' : '') : '–'; return '<td class="tengah"' + (!c ? ' style="color:#b3261e"' : c.s === 'Valid' ? ' style="font-weight:700"' : '') + '>' + t + '</td>'; }).join('') + '<td class="tengah"><b>' + x.progres + '%</b></td></tr>'; }).join('') +
          '</tbody></table><p class="mini" style="margin-top:6px">Tahap: Belum (0) · Draft/Dikembalikan (25) · Diajukan (50) · Dinilai (75) · Valid (100). Progres = rata-rata tahap seluruh indikator. Rata-rata kelompok: ' + g.rata + '%.</p>' +
          Cetak.ttd({ baris: [{ blok: [{ atas: 'Mengetahui,', jabatan: 'Kepala ' + s.nama, nama: s.kepala_sekolah, nip: s.nip_kepala, titimangsa: true }] }] }) + Cetak.kaki();
        Cetak.buka('Capaian SKP ' + d.label, hasil, { lanskap: true });
      });
    });
  }
};

/* ---------- KARTU KENDALI MUTU ---------- */
/* ---------- v1.7.1 · KENDALI MUTU → RATA-RATA PER ASPEK (Siswa · Kelas · Guru · Sekolah) ----------
 * Sumbu X = periode (bulan / semester), sumbu Y = skor 0–100 (satu sumbu, diperbesar otomatis ke rentang data).
 * Kurva halus kubik monoton (KurvaSkp.jalur) → naik-turun tampak sinusoidal; tiap aspek warna --ind-1..6 (urutan tetap).
 * Titik kosong (aspek belum berdata) dilewati; garis menyambung titik yang ada. Tabel di bawah = tampilan angka. */
function bolehTrenMutu() { return !!Sesi.me && (Sesi.punya('KS KY PP') || Sesi.kurikulum()); }
function tabMutu(q) { return q.tab === 'tren' && bolehTrenMutu() ? 'tren' : 'kartu'; }
var TrenMutu = {
  TINGKAT: [['sekolah', 'Sekolah', 'building'], ['guru', 'Guru', 'graduation'], ['kelas', 'Kelas', 'users'], ['siswa', 'Siswa', 'user']],
  payload: function (q) { return { tingkat: q.tk || 'sekolah', skala: q.sk === 'semester' ? 'semester' : 'bulan', kelas: q.kls || '', siswa: q.sw || '', guru: q.gr || '' }; },
  ke: function (q, ubah) { var o = Object.assign({ tab: 'tren', tk: q.tk || '', sk: q.sk || '', kls: q.kls || '', sw: q.sw || '', gr: q.gr || '' }, ubah); Object.keys(o).forEach(function (k) { if (!o[k]) delete o[k]; }); Router.ke('kendali-mutu', o); },
  angka: function (v) { return v == null ? '–' : String(Math.round(v * 10) / 10).replace('.', ','); },
  arah: function (d, ringkas) {
    if (d == null) return ringkas ? '' : '<span class="tm-arah datar">' + ik('datar', 'k') + ' belum ada pembanding</span>';
    if (Math.abs(d) < 0.5) return '<span class="tm-arah datar">' + ik('datar', 'k') + ' tetap</span>';
    return '<span class="tm-arah ' + (d > 0 ? 'naik' : 'turun') + '">' + ik(d > 0 ? 'naik' : 'turun', 'k') + ' ' + (d > 0 ? '+' : '−') + this.angka(Math.abs(d)) + '</span>';
  },
  ranah: function (g, sembunyi) {
    var v = []; g.seri.forEach(function (sr, i) { if (!sembunyi[i]) sr.forEach(function (x) { if (x != null) v.push(x); }); });
    if (!v.length) return [0, 100];
    var lo = Math.max(0, Math.floor((Math.min.apply(null, v) - 4) / 10) * 10), hi = Math.min(100, Math.ceil((Math.max.apply(null, v) + 4) / 10) * 10);
    if (hi - lo < 30) { lo = Math.max(0, hi - 30); if (hi - lo < 30) hi = Math.min(100, lo + 30); }
    return [lo, hi];
  },
  svg: function (d, g, st) {
    var per = d.periode, n = per.length, N = g.aspek.length, sm = st.sembunyi, sorot = st.sorot, r = this.ranah(g, sm), lo = r[0], hi = r[1];
    var cw = Math.round(st.cw || 0), hp = cw > 0 && cw < 600, W = Math.max(cw > 200 ? cw : 720, (hp ? 44 : 92) * n + (hp ? 56 : 80)), H = hp ? 300 : 330, pl = 46, pr = 18, pt = 16, pb = 44, lang = (W - pl - pr) / n;
    var X = function (j) { return pl + lang * (j + 0.5); }, Y = function (v) { return pt + (H - pt - pb) * (1 - (v - lo) / (hi - lo)); };
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" style="min-width:' + (hp ? W : Math.min(W, 900)) + 'px" role="img" aria-label="' + esc(g.judul + ': kurva rata-rata ' + N + ' aspek per periode') + '">';
    for (var t = lo; t <= hi; t += (hi - lo > 50 ? 20 : 10)) s += '<line class="ks-grid' + (t === lo ? ' dasar' : '') + '" x1="' + pl + '" x2="' + (W - pr) + '" y1="' + Y(t) + '" y2="' + Y(t) + '"/><text class="ks-ysb" x="' + (pl - 10) + '" y="' + (Y(t) + 4) + '" text-anchor="end">' + t + '</text>';
    per.forEach(function (p, j) { s += '<text class="ks-xsb" x="' + X(j) + '" y="' + (H - pb + 20) + '" text-anchor="middle">' + esc(p.l) + '</text>'; });
    s += '<line class="ks-garis" data-garis x1="0" x2="0" y1="' + pt + '" y2="' + (H - pb) + '" style="display:none"/>';
    var urut = []; for (var k = 0; k < N; k++) if (!sm[k]) urut.push(k);
    if (sorot != null && urut.indexOf(sorot) >= 0) { urut.splice(urut.indexOf(sorot), 1); urut.push(sorot); }
    urut.forEach(function (i) {
      var pts = []; g.seri[i].forEach(function (v, j) { if (v != null) pts.push([X(j), Y(v)]); });
      if (!pts.length) return;
      var dd = KurvaSkp.jalur(pts), redup = sorot != null && sorot !== i;
      s += '<g class="ks-seri' + (redup ? ' redup' : '') + '" style="--w:' + KurvaSkp.warna(i) + '">';
      if (sorot === i && pts.length > 1) s += '<path class="ks-area" d="' + dd + 'L' + pts[pts.length - 1][0] + ' ' + Y(lo) + 'L' + pts[0][0] + ' ' + Y(lo) + 'Z"/>';
      s += '<path class="ks-halo" d="' + dd + '"/><path class="ks-garis-seri" d="' + dd + '"/>';
      pts.forEach(function (q) { s += '<circle class="ks-titik" cx="' + q[0] + '" cy="' + q[1] + '" r="4"/>'; });
      s += '</g>';
    });
    per.forEach(function (p, j) { s += '<rect class="ks-kol" data-kj="' + j + '" x="' + (X(j) - lang / 2) + '" y="' + pt + '" width="' + lang + '" height="' + (H - pt - pb + 30) + '"/>'; });
    return s + '</svg>';
  },
  tip: function (d, g, j) {
    var self = this, p = d.periode[j], idx = g.indeks[j], sebelum = null;
    for (var b = j - 1; b >= 0; b--) if (g.indeks[b] != null) { sebelum = g.indeks[b]; break; }
    return '<div class="ks-tip-k"><b>' + esc(p.panjang || p.l) + '</b><small>' + esc(g.judul) + '</small></div><div class="ks-tip-p"><span>Indeks mutu ' + self.angka(idx) + '</span>' + (idx != null && sebelum != null ? self.arah(idx - sebelum) : '<span></span>') + '</div>' +
      g.aspek.map(function (nm, i) {
        var v = g.seri[i][j], pv = null; for (var b2 = j - 1; b2 >= 0; b2--) if (g.seri[i][b2] != null) { pv = g.seri[i][b2]; break; }
        return '<div class="ks-tip-b"><i style="background:' + KurvaSkp.warna(i) + '"></i><span>' + esc(nm) + '</span><b>' + self.angka(v) + (v != null && pv != null && Math.abs(v - pv) >= 0.5 ? ' <small class="' + (v > pv ? 'naik' : 'turun') + '">' + (v > pv ? '▲' : '▼') + self.angka(Math.abs(v - pv)) + '</small>' : '') + '</b></div>';
      }).join('');
  },
  legenda: function (g, st) {
    var self = this;
    return g.aspek.map(function (nm, i) {
      var r = g.ringkas[i], mati = st.sembunyi[i];
      return '<button type="button" class="ks-chip tm-chip' + (mati ? ' mati' : '') + '" data-asp="' + i + '" aria-pressed="' + (mati ? 'false' : 'true') + '" style="--w:' + KurvaSkp.warna(i) + '" title="' + esc((g.ket[i] || '') + ' · klik untuk menyembunyikan/menampilkan') + '">' +
        '<i></i><span><b>' + esc(nm) + '</b><small>' + (r.titik ? 'rata-rata ' + self.angka(r.rata) + (r.selisih != null ? ' · ' : '') : 'belum ada data') + '</small>' + self.arah(r.selisih, true) + '</span><em>' + self.angka(r.akhir) + '</em></button>';
    }).join('');
  },
  tabel: function (d, g) {
    var self = this, warnaSkor = function (v) { return v == null ? '' : v < 70 ? ' class="tm-rendah"' : v < 85 ? ' class="tm-sedang"' : ' class="tm-tinggi"'; };
    return '<div class="ks-mtx-wrap"><table class="ks-mtx tm-tabel"><thead><tr><th class="ks-mtx-nama">Aspek</th>' + d.periode.map(function (p) { return '<th><span>' + esc(p.l) + '</span></th>'; }).join('') + '<th>Rata-rata</th><th>Perubahan terakhir</th></tr></thead><tbody>' +
      g.aspek.map(function (nm, i) {
        var r = g.ringkas[i];
        return '<tr><td class="ks-mtx-nama"><span class="tm-asp" style="--w:' + KurvaSkp.warna(i) + '"><i></i><span><b>' + esc(nm) + '</b><small>' + esc(g.ket[i] || '') + '</small></span></span></td>' +
          g.seri[i].map(function (v) { return '<td' + warnaSkor(v) + '>' + self.angka(v) + '</td>'; }).join('') + '<td' + warnaSkor(r.rata) + '><b>' + self.angka(r.rata) + '</b></td><td>' + self.arah(r.selisih) + '</td></tr>';
      }).join('') + '</tbody><tfoot><tr><td class="ks-mtx-nama"><b>Indeks mutu</b><div class="mini redup">rata-rata aspek berdata</div></td>' + g.indeks.map(function (v) { return '<td><b>' + self.angka(v) + '</b></td>'; }).join('') + '<td></td><td></td></tr></tfoot></table></div>';
  },
  ringkasKel: function (g) {
    var isi = g.indeks.filter(function (v) { return v != null; }), akhir = isi.length ? isi[isi.length - 1] : null, sebelum = isi.length > 1 ? isi[isi.length - 2] : null;
    var naik = g.ringkas.filter(function (r) { return r.selisih != null && r.selisih >= 0.5; }).length, turun = g.ringkas.filter(function (r) { return r.selisih != null && r.selisih <= -0.5; }).length;
    var lemah = null; g.ringkas.forEach(function (r, i) { if (r.akhir != null && (lemah == null || r.akhir < g.ringkas[lemah].akhir)) lemah = i; });
    return { akhir: akhir, selisih: akhir != null && sebelum != null ? akhir - sebelum : null, naik: naik, turun: turun, lemah: lemah };
  },
  render: function (ctx, tab) {
    var self = this, q = ctx.q;
    return muatData(ctx).then(function (h) {
      if (ctx.basi()) return;
      var d = h[0], st = ctx.st; st.semb = st.semb || {}; st.sorot = st.sorot || {};
      var tk = d.tingkat, o = d.opsi;
      var pilihan = function (id, label, daftar, nilai, awal) { return '<label class="ks-label">' + label + ' <select class="ks-pilih" id="' + id + '">' + (awal ? '<option value="">' + esc(awal) + '</option>' : '') + daftar.map(function (x) { return '<option value="' + esc(x[0]) + '"' + (String(x[0]) === String(nilai) ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join('') + '</select></label>'; };
      var alat = '<div class="ks-seg" role="tablist" aria-label="Tingkat">' + self.TINGKAT.map(function (t) { return '<button type="button" role="tab" data-tk="' + t[0] + '" aria-selected="' + (tk === t[0]) + '" class="' + (tk === t[0] ? 'aktif' : '') + '">' + ik(t[2], 'k') + ' ' + t[1] + '</button>'; }).join('') + '</div>' +
        (tk === 'guru' ? pilihan('tm-guru', 'Guru', o.guru, d.guru, 'Semua guru (rata-rata)') : '') +
        (tk === 'kelas' || tk === 'siswa' ? pilihan('tm-kelas', 'Kelas', o.kelas, d.kelas) : '') +
        (tk === 'siswa' ? pilihan('tm-siswa', 'Siswa', o.siswa || [], d.siswa) : '');
      var kanan = '<select class="ks-pilih" id="tm-skala" aria-label="Skala waktu"><option value="bulan"' + (d.skala === 'bulan' ? ' selected' : '') + '>Per bulan · TA ' + esc(d.ta) + '</option><option value="semester"' + (d.skala === 'semester' ? ' selected' : '') + '>Per semester</option></select>' +
        '<button class="btn kecil" data-aksi="tm-xlsx">' + ik('excel', 'k') + ' Excel</button><button class="btn kecil emas" data-aksi="tm-cetak">' + ik('print', 'k') + ' Cetak</button>';
      var sj = d.subjek || {}, satu = d.kelompok.length === 1, tiles = d.kelompok.map(function (g) {
        var r = self.ringkasKel(g), nm = g.kode === 'guru' ? 'guru' : 'siswa', tinggi = null;
        g.ringkas.forEach(function (x, i) { if (x.akhir != null && (tinggi == null || x.akhir > g.ringkas[tinggi].akhir)) tinggi = i; });
        var aspTile = function (label, i, kelas) { return '<div class="ab-tile ' + kelas + '"><small>' + label + '</small>' + (i != null ? '<div class="tm-asp-tile" style="--w:' + KurvaSkp.warna(i) + '"><i></i><span>' + esc(g.aspek[i]) + '</span></div><div class="mini redup">skor periode terakhir <b class="tm-angka">' + self.angka(g.ringkas[i].akhir) + '</b></div>' : '<b>–</b><div class="mini redup">belum ada data</div>') + '</div>'; };
        return '<div class="ab-tile ' + (r.selisih == null ? '' : r.selisih >= 0.5 ? 'hijau' : r.selisih <= -0.5 ? 'merah' : 'emas') + '"><small>Indeks mutu ' + nm + '</small><b>' + self.angka(r.akhir) + '<i> / 100</i></b><div class="mini">' + (r.selisih == null ? '<span class="redup">belum ada periode pembanding</span>' : self.arah(r.selisih) + ' <span class="redup">vs periode sebelumnya</span>') + '</div></div>' +
          '<div class="ab-tile"><small>Aspek ' + nm + ' naik / turun</small><b>' + r.naik + '<i> naik</i> · ' + r.turun + '<i> turun</i></b><div class="mini redup">' + (satu ? 'dibanding periode sebelumnya' : (r.lemah != null ? 'Terendah: <span class="tm-lemah">' + esc(g.aspek[r.lemah]) + ' (' + self.angka(g.ringkas[r.lemah].akhir) + ')</span>' : 'belum ada data')) + '</div></div>' +
          (satu ? aspTile('Aspek tertinggi', tinggi, 'hijau') + aspTile('Aspek terendah · perlu perhatian', r.lemah, 'merah') : '');
      }).join('');
      ctx.el.innerHTML = tab + '<section class="kartu ab-panel">' + Absen.kepala('KENDALI MUTU · TREN', 'Rata-rata per Aspek', kanan, 'Rata-rata tiap aspek mutu dari waktu ke waktu. Kurva <b>naik</b> berarti mutu membaik, kurva <b>turun</b> perlu tindak lanjut. Skala 0–100; tiap aspek punya warna sendiri.') +
        '<div class="ks-alat tm-alat">' + alat + '</div>' +
        '<div class="tm-subjek">' + (sj.nama ? Absen.orang(sj.nama, sj.foto_id, sj.info) : '') + '</div>' +
        '<div class="ab-tile4">' + tiles + '</div></section>' +
        d.kelompok.map(function (g, gi) {
          return '<section class="kartu ab-panel" style="margin-top:16px"><div class="ab-kepala"><div><div class="ab-eyebrow">' + esc(g.kode === 'guru' ? 'ASPEK KARTU KENDALI MUTU' : 'ASPEK MUTU SISWA') + '</div><h3>' + esc(g.judul) + '</h3><p>' + esc(g.kode === 'guru' ? 'Skor supervisi pimpinan per aspek · ' + g.subjek + ' guru' : 'Dihitung otomatis dari nilai, presensi, poin, tugas & Al-Qur\'anku · ' + g.subjek + ' siswa') + '</p></div>' +
            '<div class="ab-kanan"><button type="button" class="btn kecil hantu" data-aksi="tm-semua" data-g="' + gi + '">' + ik('eye', 'k') + ' Tampilkan semua kurva</button></div></div>' +
            '<div class="ks-legenda" data-leg="' + gi + '"></div><div class="ks-grafik" data-graf="' + gi + '"><div class="ks-skrol"><div data-svg="' + gi + '"></div></div><div class="ks-tip" data-tip="' + gi + '" hidden></div></div>' +
            '<p class="mini redup" style="margin:6px 2px 12px">Arahkan kursor (atau ketuk) sebuah periode untuk melihat angka semua aspek. Klik kotak warna untuk menyembunyikan kurva; titik yang tidak ada berarti aspek itu belum berdata pada periode tersebut.</p>' +
            '<div data-tabel="' + gi + '"></div></section>';
        }).join('');
      var semb = function (gi) { var k = tk + gi; return st.semb[k] = st.semb[k] || {}; };
      var lebar = function (gi) {   // halaman dirakit di luar layar dulu → perkiraan dari #konten, lalu digambar ulang via ctx.nanti
        var e = $('[data-graf="' + gi + '"]', ctx.el), w = e ? e.clientWidth : 0;
        if (!w) { var k = document.getElementById('konten'); w = k ? k.clientWidth - (innerWidth < 720 ? 62 : 90) : 0; }
        return w > 0 ? w - 10 : 0;
      };
      var gambar = function (gi, tabel) {
        var g = d.kelompok[gi], opsi = { sembunyi: semb(gi), sorot: st.sorot[gi], cw: lebar(gi) };
        $('[data-svg="' + gi + '"]', ctx.el).innerHTML = g.subjek ? self.svg(d, g, opsi) : '<div style="padding:30px">' + kosong('Belum ada data pada tingkat ini.', 'chart') + '</div>';
        $('[data-leg="' + gi + '"]', ctx.el).innerHTML = self.legenda(g, opsi);
        $('[data-tip="' + gi + '"]', ctx.el).hidden = true;
        if (tabel !== false) $('[data-tabel="' + gi + '"]', ctx.el).innerHTML = self.tabel(d, g);
      };
      var dipakai = d.kelompok.map(function (g, gi) { gambar(gi); return lebar(gi); });
      ctx.nanti(function () { d.kelompok.forEach(function (g, gi) { if (Math.abs(lebar(gi) - dipakai[gi]) > 8) gambar(gi, false); }); });
      ctx.on('click', 'button[data-tk]', function (e, b) { self.ke(q, { tk: b.dataset.tk === 'sekolah' ? '' : b.dataset.tk }); });
      $('#tm-skala', ctx.el).onchange = function (e) { self.ke(q, { sk: e.target.value === 'semester' ? 'semester' : '' }); };
      var sg = $('#tm-guru', ctx.el); if (sg) sg.onchange = function (e) { self.ke(q, { gr: e.target.value }); };
      var sk = $('#tm-kelas', ctx.el); if (sk) sk.onchange = function (e) { self.ke(q, { kls: e.target.value, sw: '' }); };
      var ss = $('#tm-siswa', ctx.el); if (ss) ss.onchange = function (e) { self.ke(q, { kls: d.kelas, sw: e.target.value }); };
      ctx.on('click', '[data-asp]', function (e, b) { var gi = +b.closest('[data-leg]').dataset.leg, i = +b.dataset.asp, m = semb(gi); if (m[i]) delete m[i]; else m[i] = 1; st.sorot[gi] = null; gambar(gi, false); });
      ctx.on('mouseover', '[data-asp]', function (e, b) { var gi = +b.closest('[data-leg]').dataset.leg, i = +b.dataset.asp; if (st.sorot[gi] === i || semb(gi)[i]) return; st.sorot[gi] = i; $('[data-svg="' + gi + '"]', ctx.el).innerHTML = self.svg(d, d.kelompok[gi], { sembunyi: semb(gi), sorot: i, cw: lebar(gi) }); });
      ctx.on('mouseout', '.ks-legenda', function (e) { var L = e.target.closest('.ks-legenda'); if (e.relatedTarget && L.contains(e.relatedTarget)) return; var gi = +L.dataset.leg; if (st.sorot[gi] == null) return; st.sorot[gi] = null; $('[data-svg="' + gi + '"]', ctx.el).innerHTML = self.svg(d, d.kelompok[gi], { sembunyi: semb(gi), cw: lebar(gi) }); });
      ctx.aksi('tm-semua', function (x) { var gi = +x.g; st.semb[tk + gi] = {}; st.sorot[gi] = null; gambar(gi, false); });
      var tunjuk = function (b) {
        var graf = b.closest('[data-graf]'), gi = +graf.dataset.graf, j = +b.dataset.kj, tip = $('[data-tip="' + gi + '"]', ctx.el), skrol = $('.ks-skrol', graf), svg = $('svg', graf);
        if (!svg) return;
        var vb = svg.viewBox.baseVal, skala = svg.getBoundingClientRect().width / vb.width, cx = (+b.getAttribute('x') + +b.getAttribute('width') / 2), px = cx * skala - skrol.scrollLeft;
        var gl = $('[data-garis]', graf); gl.setAttribute('x1', cx); gl.setAttribute('x2', cx); gl.style.display = '';
        tip.innerHTML = self.tip(d, d.kelompok[gi], j); tip.hidden = false;
        var lebar = tip.offsetWidth, kiri = px + 16; if (kiri + lebar > graf.clientWidth - 6) kiri = px - lebar - 16; tip.style.left = Math.max(6, kiri) + 'px';
      };
      ctx.on('mouseover', 'rect[data-kj]', function (e, b) { tunjuk(b); });
      ctx.on('click', 'rect[data-kj]', function (e, b) { tunjuk(b); });
      ctx.on('mouseout', '[data-svg]', function (e) { var w = e.target.closest('[data-svg]'); if (e.relatedTarget && w.contains(e.relatedTarget)) return; var graf = w.closest('[data-graf]'); $('[data-tip]', graf).hidden = true; var gl = $('[data-garis]', graf); if (gl) gl.style.display = 'none'; });
      var judulLap = (sj.nama || '') + ' · ' + (d.skala === 'semester' ? 'per semester' : 'per bulan TA ' + d.ta);
      ctx.aksi('tm-xlsx', function () {
        XLSX.unduh('Rata-rata per Aspek ' + (sj.nama || tk) + '.xlsx', d.kelompok.map(function (g) {
          return { nama: g.kode === 'guru' ? 'Mutu Guru' : 'Mutu Siswa', baris: [['Aspek', 'Keterangan'].concat(d.periode.map(function (p) { return p.panjang || p.l; })).concat(['Rata-rata', 'Perubahan terakhir'])].concat(g.aspek.map(function (nm, i) {
            var r = g.ringkas[i]; return [nm, g.ket[i] || ''].concat(g.seri[i].map(function (v) { return v == null ? '' : v; })).concat([r.rata == null ? '' : r.rata, r.selisih == null ? '' : r.selisih]);
          })).concat([['Indeks mutu', 'rata-rata aspek berdata'].concat(g.indeks.map(function (v) { return v == null ? '' : v; }))]) };
        }));
      });
      ctx.aksi('tm-cetak', function () {
        var s = Cetak.sekolah();
        var hasil = Cetak.kop() + Cetak.judul('LAPORAN RATA-RATA MUTU PER ASPEK', '', judulLap) + d.kelompok.map(function (g, gi) {
          return '<h4 style="margin:14px 0 4px">' + esc(g.judul) + '</h4><div class="ks-cetak-graf">' + $('[data-svg="' + gi + '"]', ctx.el).innerHTML + '</div><div class="ks-cetak-leg">' + g.aspek.map(function (nm, i) { return '<span><i style="background:' + KurvaSkp.warna(i) + '"></i>' + esc(nm) + '</span>'; }).join('') + '</div>' +
            '<table class="kb-mtx-cetak"><thead><tr><th style="width:22%">Aspek</th>' + d.periode.map(function (p) { return '<th>' + esc(p.l) + '</th>'; }).join('') + '<th>Rata-rata</th><th>Perubahan</th></tr></thead><tbody>' +
            g.aspek.map(function (nm, i) { var r = g.ringkas[i]; return '<tr><td>' + esc(nm) + '</td>' + g.seri[i].map(function (v) { return '<td class="tengah">' + self.angka(v) + '</td>'; }).join('') + '<td class="tengah"><b>' + self.angka(r.rata) + '</b></td><td class="tengah">' + (r.selisih == null ? '–' : (r.selisih > 0 ? '+' : '') + self.angka(r.selisih)) + '</td></tr>'; }).join('') +
            '<tr><td><b>Indeks mutu</b></td>' + g.indeks.map(function (v) { return '<td class="tengah"><b>' + self.angka(v) + '</b></td>'; }).join('') + '<td></td><td></td></tr></tbody></table>';
        }).join('') + '<p class="mini" style="margin-top:6px">Skala 0–100. Aspek siswa: ' + esc(CC_KET_SISWA()) + '.</p>' +
          Cetak.ttd({ baris: [{ blok: [{ atas: 'Mengetahui,', jabatan: 'Kepala ' + s.nama, nama: s.kepala_sekolah, nip: s.nip_kepala, titimangsa: true }] }] }) + Cetak.kaki();
        Cetak.buka('Rata-rata per Aspek ' + (sj.nama || ''), hasil, { lanskap: true });
      });
      function CC_KET_SISWA() { var g = d.kelompok.filter(function (x) { return x.kode === 'siswa'; })[0]; return g ? g.aspek.map(function (a, i) { return a + ' = ' + g.ket[i]; }).join('; ') : 'tidak ditampilkan'; }
    });
  }
};

Router.daftar('kendali-mutu', {
  judul: 'Kartu Kendali Mutu', kerangka: 'tabel',
  sub: function (q) { return tabMutu(q) === 'tren' ? 'Rata-rata per aspek · Siswa, Kelas, Guru & Sekolah · kurva tiap aspek berwarna berbeda' : 'Supervisi akademik guru · 6 aspek mutu'; },
  muat: function (q) { if (tabMutu(q || {}) === 'tren') return [['mutu.tren', TrenMutu.payload(q)]]; var a = [['res.list', { r: 'kendali-mutu' }]]; if (Sesi.me && Sesi.penilai()) a.push(['res.list', { r: 'pegawai' }]); return a; },
  render: function (ctx) {
    var t = tabMutu(ctx.q), tab = bolehTrenMutu() ? '<div class="ab-tab">' + UI.tab([['kartu', 'Kartu Kendali Mutu', 'shieldCheck'], ['tren', 'Rata-rata per Aspek', 'chart']], t) + '</div>' : '';
    ctx.aksi('tab', function (d) { Router.ke('kendali-mutu', d.v === 'tren' ? { tab: 'tren' } : {}); });
    if (t === 'tren') return TrenMutu.render(ctx, tab);
    return muatData(ctx).then(function (h) {
      if (ctx.basi()) return;
      var rows = h[0], peg = (h[1] || []).filter(function (p) { return /guru|bk/i.test(p.kategori || 'Guru') && String(p.NIP) !== Sesi.nip(); }), tulis = Sesi.penilai();   // pimpinan tidak menilai dirinya sendiri
      var per = {}; rows.forEach(function (r) { var g = per[r.NIP] = per[r.NIP] || { nama: r._guru, NIP: r.NIP, aspek: {}, n: 0, total: 0 }; g.aspek[r.aspek] = +r.skor; g.n++; g.total += +r.skor || 0; });
      var guru = Object.keys(per).map(function (k) { var g = per[k]; g.rata = Math.round(g.total / g.n); return g; }).sort(function (a, b) { return b.rata - a.rata; });
      var rataAspek = ASPEK_MUTU.map(function (a) { var v = rows.filter(function (r) { return r.aspek === a; }); return { l: a, v: v.length ? Math.round(v.reduce(function (s, r) { return s + (+r.skor || 0); }, 0) / v.length) : 0 }; });
      ctx.el.innerHTML = tab + '<div class="grid g2" style="margin-bottom:18px">' + kartu(tulis ? 'Rata-rata per Aspek (sekolah)' : 'Skor Mutu Saya per Aspek', Grafik.horizontal(rataAspek.map(function (x) { return { l: x.l, v: x.v, w: x.v < 70 ? '#c5221f' : x.v < 85 ? '#F2A81D' : '#1B5E3F' }; }), { maks: 100 }), { ikon: 'target' }) +
        kartu('Peringkat Rata-rata Guru', guru.length ? guru.slice(0, 8).map(function (g) { return '<div class="item-daftar">' + avatar(g.nama) + '<div class="isi-lebar"><b>' + esc(g.nama) + '</b><div class="mini redup">' + g.n + ' aspek dinilai</div></div>' + Grafik.cincin(g.rata, { ukuran: 52 }) + '</div>'; }).join('') : kosong('Belum ada penilaian.', 'shieldCheck'), { ikon: 'award' }) + '</div><div id="t-mutu"></div>';
      Sumber.tabel($('#t-mutu', ctx.el), ctx, rows, {
        r: 'kendali-mutu', judul: 'Rincian Kartu Kendali Mutu', ikon: 'shieldCheck', tulis: tulis, satuan: 'Penilaian Mutu', labelHapus: 'aspek', tombolTambah: 'Nilai Guru',
        kolom: [{ k: '_guru', label: 'Guru', fmt: function (v, r) { return '<div class="sel-orang">' + avatar(v) + '<div><b>' + esc(v) + '</b><small>' + esc(r.NIP) + '</small></div></div>'; } }, { k: 'periode', label: 'Periode' }, { k: 'aspek', label: 'Aspek' },
          { k: 'skor', label: 'Skor', angka: true, fmt: function (v) { return '<b style="color:' + (+v < 70 ? 'var(--merah)' : +v < 85 ? 'var(--emas-teks)' : 'var(--hijau-teks)') + '">' + esc(v) + '</b>'; } }, { k: 'catatan', label: 'Catatan' }, { k: 'supervisor', label: 'Supervisor' }, { k: 'tanggal', label: 'Tanggal', fmt: F.tgl }],
        filter: [{ k: '_guru', label: 'Guru' }, { k: 'aspek', label: 'Aspek' }, { k: 'periode', label: 'Periode' }],
        bidang: function () { return dasarMutu().concat([{ k: 'aspek', label: 'Aspek', tipe: 'pilih', kosong: false, opsi: ASPEK_MUTU }, { k: 'skor', label: 'Skor (0–100)', tipe: 'angka', min: 0, max: 100, wajib: true }, { k: 'catatan', label: 'Catatan', tipe: 'area', baris: 2 }]); },
        /* tambah: 6 aspek sekaligus; dikirim paralel, yang terakhir membawa _sesudah agar daftar langsung segar */
        tambah: function () {
          UI.formModal({ judul: 'Nilai Kartu Kendali Mutu', lebar: 'lebar', nilai: { periode: periodeOpsi()[0][0] }, sukses: 'Penilaian mutu tersimpan.',
            bidang: dasarMutu().concat([{ tipe: 'judul', label: 'Skor tiap aspek (0–100) — kosongkan yang belum dinilai' }]).concat(ASPEK_MUTU.map(function (a, i) { return { k: 'skor_' + i, label: a, tipe: 'angka', min: 0, max: 100 }; })).concat([{ k: 'catatan', label: 'Catatan umum', tipe: 'area', baris: 2 }]),
            simpan: function (d) {
              var daftar = ASPEK_MUTU.map(function (a, i) { return { NIP: d.NIP, periode: d.periode, aspek: a, skor: d['skor_' + i], catatan: d.catatan }; }).filter(function (x) { return x.skor !== '' && x.skor != null; });
              if (!daftar.length) throw new ApiError('VALIDATION', 'Isi minimal satu skor aspek.');
              return Promise.all(daftar.slice(0, -1).map(function (row) { return T('res.save', { r: 'kendali-mutu', row: row }); })).then(function () { return TS('res.save', { r: 'kendali-mutu', row: daftar[daftar.length - 1] }, ctx); });
            } });
        }
      });
      function dasarMutu() { return [{ k: 'NIP', label: 'Guru', tipe: 'pilih', wajib: true, penuh: true, opsi: peg.map(function (p) { return [p.NIP, p.nama + ' (' + (p.jabatan || p.kategori) + ')']; }) }, { k: 'periode', label: 'Periode', tipe: 'pilih', kosong: false, opsi: periodeOpsi() }]; }
    });
  }
});

/* ---------- PORTOFOLIO INOVASI GURU ---------- */
Router.daftar('inovasi', {
  judul: 'Portofolio Inovasi Guru', kerangka: 'tabel',
  muat: function () { return [['res.list', { r: 'inovasi' }]]; },
  render: function (ctx) {
    return muatData(ctx).then(function (h) {
      if (ctx.basi()) return;
      var rows = h[0], semua = Sesi.punya('SA KS WK KY PP'), n = {}; rows.forEach(function (r) { n[r.status] = (n[r.status] || 0) + 1; });
      var kat = {}; rows.forEach(function (r) { kat[r.kategori || 'Lainnya'] = (kat[r.kategori || 'Lainnya'] || 0) + 1; });
      ctx.el.innerHTML = '<div class="grid g84" style="margin-bottom:18px"><div class="grid g3" style="align-content:start">' + kpi({ t: 'Karya Inovasi', n: rows.length, ikon: 'bulb' }) + kpi({ t: 'Menunggu Penilaian', n: (n.Diajukan || 0) + (n.Dinilai || 0), ikon: 'clock', warna: 'emas' }) + kpi({ t: 'Tervalidasi', n: n.Valid || 0, ikon: 'award', warna: 'biru' }) + '</div>' +
        kartu('Kategori', Object.keys(kat).length ? Grafik.donat(Object.keys(kat).map(function (k) { return { l: k, v: kat[k] }; }), { sub: 'karya', ukuran: 120 }) : kosong('Belum ada karya.', 'bulb'), { ikon: 'chart' }) + '</div><div id="t-ino"></div>';
      Sumber.tabel($('#t-ino', ctx.el), ctx, rows, {
        r: 'inovasi', judul: semua ? 'Inovasi Seluruh Guru' : 'Inovasi Saya', ikon: 'bulb', tulis: Sesi.punya('SA GR'), satuan: 'Inovasi', tombolTambah: 'Tambah Karya',
        ubah: function (r) { return (r.NIP === (Sesi.me.nip || Sesi.me.ref) || Sesi.punya('SA')) && ['Draft', 'Ditolak'].indexOf(r.status) >= 0; }, hapus: function (r) { return (r.NIP === (Sesi.me.nip || Sesi.me.ref) || Sesi.punya('SA')) && r.status === 'Draft'; },
        kolom: [{ k: 'judul', label: 'Judul karya', fmt: function (v, r) { return '<b>' + esc(v) + '</b><div class="mini redup potong" style="max-width:340px">' + esc(r.uraian) + '</div>' + (r.tautan ? '<a class="mini" target="_blank" rel="noopener" href="' + esc(r.tautan) + '">' + ik('link', 'k') + ' tautan</a>' : ''); } },
          semua ? { k: '_pegawai', label: 'Guru' } : null, { k: 'kategori', label: 'Kategori' }, { k: 'tanggal', label: 'Tanggal', fmt: F.tgl }, { k: 'nilai', label: 'Nilai', angka: true }, { k: 'status', label: 'Status', fmt: function (v) { return lencana(v); } }],
        filter: [{ k: 'status', label: 'Status' }, { k: 'kategori', label: 'Kategori' }],
        bidang: [{ k: 'judul', label: 'Judul karya inovasi', wajib: true, penuh: true }, { k: 'kategori', label: 'Kategori', daftar: ['Metode Pembelajaran', 'Media Pembelajaran', 'Asesmen', 'Karya Tulis / PTK', 'Teknologi Pendidikan', 'Pembinaan Karakter', 'Lainnya'] },
          { k: 'tautan', label: 'Tautan (video/blog/jurnal)', tipe: 'url', ph: 'https://' }, { k: 'uraian', label: 'Uraian singkat & dampak', tipe: 'area', wajib: true }],
        berkas: { label: 'Bukti karya (foto/PDF)', terima: 'image/*,application/pdf', kolom: 'bukti_id' },
        aksiLain: function (r) { return Alur.tombol(r, 'inovasi'); }
      });
      Alur.pasang(ctx, rows, 'inovasi', 'Inovasi');
    });
  }
});

/* ---------- BERKASKU (ARSIP) ---------- */
/* ---------- BERKASKU v1.5: Berkas Guru · Berkas TU · Berkas Sekolah (cukup tautan Google Drive) ---------- */
var BerkasKu = {
  RUANG: {
    Guru: { label: 'Berkas Guru', ikon: 'graduation', baca: 'SA KS WK KY GR', tulis: 'SA KS WK GR', ket: 'Perangkat ajar, SK mengajar, sertifikat & karya guru. Berkas Anda hanya terlihat oleh Anda dan pimpinan, kecuali dibagikan ke semua guru.', kategori: ['Perangkat Ajar', 'SK & Penugasan', 'Sertifikat & Diklat', 'Karya & Publikasi', 'Penilaian', 'Lainnya'] },
    TU: { label: 'Berkas TU', ikon: 'clipboard', baca: 'SA KS WK KY TU', tulis: 'SA KS TU', ket: 'Surat masuk/keluar, kepegawaian, mutasi siswa, ijazah, keuangan & inventaris. Terlihat oleh seluruh staf TU dan pimpinan.', kategori: ['Surat Masuk', 'Surat Keluar', 'Kepegawaian', 'Kesiswaan & Mutasi', 'Ijazah-Sertifikat', 'KK-SK', 'Keuangan & Inventaris', 'Lainnya'] },
    Sekolah: { label: 'Berkas Sekolah', ikon: 'home', baca: 'SA KS WK KY PP GR TU', tulis: 'SA KS WK KY TU', ket: 'SK, kurikulum, akreditasi, profil & legalitas sekolah. Terlihat oleh semua guru & tendik; Pengawas hanya melihat dokumen akreditasi.', kategori: ['SK', 'Akreditasi', 'Kurikulum', 'Profil & Legalitas', 'Program & Laporan', 'Dokumen Lembaga', 'Lainnya'] },
    Surat: { label: 'Berkas Surat', ikon: 'file', baca: 'SA KS TU', tulis: 'SA TU', ket: 'Template surat resmi sekolah & keperluan siswa, bernomor agenda otomatis.', kategori: [] }
  },
  urutan: ['Guru', 'TU', 'Surat', 'Sekolah'],
  daftar: function () { var self = this; return this.urutan.filter(function (k) { return Sesi.punya(self.RUANG[k].baca); }); },
  awal: function () { return Sesi.punya('GR') ? 'Guru' : Sesi.punya('TU') ? 'TU' : 'Sekolah'; },
  host: function (u) { var m = /^https?:\/\/([^/]+)\/(\w+)/.exec(u || ''); if (!m) return ''; var h = m[1].replace(/^www\./, ''); return h === 'docs.google.com' ? (m[2] === 'spreadsheets' ? 'Google Sheets' : m[2] === 'presentation' ? 'Google Slides' : m[2] === 'forms' ? 'Google Forms' : 'Google Docs') : h === 'drive.google.com' ? (/\/folders\//.test(u) ? 'Folder Google Drive' : 'Google Drive') : h; },
  ikonBaris: function (r) { var h = this.host(r.tautan); return r.tautan ? (/Sheets/.test(h) ? ['excel', 'hijau'] : /Slides/.test(h) ? ['file', 'emas'] : /Folder/.test(h) ? ['folder', 'emas'] : /Docs/.test(h) ? ['file', 'biru'] : ['link', 'hijau']) : [/image/.test(r.mime) ? 'image' : 'file', /pdf/.test(r.mime) ? 'merah' : 'biru']; },
  render: function (ctx, rows) {
    var self = this, dft = this.daftar(), ru = dft.indexOf(ctx.st.ruang) >= 0 ? ctx.st.ruang : dft.indexOf(ctx.q.ruang) >= 0 ? ctx.q.ruang : dft.indexOf(this.awal()) >= 0 ? this.awal() : dft[0];
    ctx.st.ruang = ru;
    ctx.aksi('tab', function (d) { if (d.v === ru) return; ctx.st.ruang = d.v; ctx.st.berkasku = { f: { kategori: ctx.st['kat' + d.v] || '' } }; Router.render(ctx.id, ctx.q, { diam: true }); });
    if (ru === 'Surat') {                                   // v1.6: Berkas Surat (template surat TU)
      var nS = {}; rows.forEach(function (r) { nS[r.ruang] = (nS[r.ruang] || 0) + 1; });
      return Promise.all([Q('surat.katalog', {}), Q('res.list', { r: 'surat-tu' })]).then(function (h) {
        if (ctx.basi()) return;
        var head = UI.tab(dft.map(function (k) { return [k, self.RUANG[k].label, self.RUANG[k].ikon, k === 'Surat' ? h[1].length : nS[k] || 0, k === ru ? 'emas' : '']; }), ru, 'ruang');
        SuratTU.render(ctx, h[0], h[1], head);
      });
    }
    var R = this.RUANG[ru], isi = rows.filter(function (r) { return r.ruang === ru; }), kat = ctx.st['kat' + ru] || '', jml = {}, n = {};
    rows.forEach(function (r) { n[r.ruang] = (n[r.ruang] || 0) + 1; });
    isi.forEach(function (r) { jml[r.kategori] = (jml[r.kategori] || 0) + 1; });
    var kats = R.kategori.concat(Object.keys(jml).filter(function (k) { return R.kategori.indexOf(k) < 0; }));
    var bisaTulis = Sesi.punya(R.tulis), me = Sesi.me.nip || Sesi.me.ref;
    ctx.el.innerHTML = UI.tab(dft.map(function (k) { return [k, self.RUANG[k].label, self.RUANG[k].ikon, n[k] || 0, k === ru ? 'emas' : '']; }), ru, 'ruang') +
      '<div class="info brk-info">' + ik('link') + '<span><b>' + esc(R.label) + '.</b> ' + esc(R.ket) + (bisaTulis ? ' Simpan berkas di Google Drive Anda, atur <i>Bagikan → Siapa saja yang memiliki link</i> (atau akun sekolah), lalu tempel tautannya. Server SIMONIKA hanya menyimpan tautan, jadi hemat kuota.' : '') + '</span></div>' +
      '<div class="brk-kat">' + [['', 'Semua', isi.length]].concat(kats.map(function (k) { return [k, k, jml[k] || 0]; })).map(function (x) { return '<button type="button" class="chip-kat' + (x[0] === kat ? ' on' : '') + '" data-aksi="kat" data-v="' + esc(x[0]) + '">' + esc(x[1]) + ' <span>' + x[2] + '</span></button>'; }).join('') + '</div><div id="t-brk"></div>';
    ctx.aksi('kat', function (d) { ctx.st['kat' + ru] = d.v; ctx.st.berkasku = { f: { kategori: d.v } }; Router.render(ctx.id, ctx.q, { diam: true }); });
    if (!ctx.st.berkasku) ctx.st.berkasku = { f: { kategori: kat } };
    var kolom = [{ k: 'judul', label: 'Judul', fmt: function (v, r) { var ic = self.ikonBaris(r); return '<div class="sel-orang"><span class="ik-kotak ' + ic[1] + '">' + ik(ic[0]) + '</span><div><b>' + esc(v) + '</b><small>' + esc(r.tautan ? self.host(r.tautan) : (r.nama_file || 'Berkas lama (Drive sekolah)')) + (r.nomor ? ' · No. ' + esc(r.nomor) : '') + '</small></div></div>'; } },
      { k: 'kategori', label: 'Kategori', fmt: function (v) { return lencana(v, 'biru'); } }, { k: 'tanggal', label: 'Tanggal', fmt: F.tgl }, { k: 'tahun_ajaran', label: 'TA' }];
    if (ru === 'Guru') kolom.push({ k: 'bagikan', label: 'Akses', fmt: function (v, r) { return v === 'YA' ? lencana('Semua guru', 'hijau') : lencana(r._milik ? 'Pribadi' : 'Pemilik & pimpinan', ''); }, ekspor: function (r) { return r.bagikan === 'YA' ? 'Semua guru' : 'Pribadi'; } });
    if (ru === 'Sekolah') kolom.push({ k: 'akreditasi', label: 'Akreditasi', fmt: function (v) { return /^(y|ya)$/i.test(v) ? lencana('Ya', 'hijau') : '–'; } });
    kolom.push({ k: '_oleh', label: 'Pemilik' });
    Sumber.tabel($('#t-brk', ctx.el), ctx, isi, {
      r: 'berkasku', judul: kat || R.label, ikon: R.ikon, tulis: bisaTulis, satuan: 'Berkas (Tautan Google Drive)', tombolTambah: 'Tambah Tautan Berkas', cariJuga: ['nomor', 'keterangan', '_oleh'],
      ubah: function (r) { return r._ubah; }, hapus: function (r) { return r._ubah; },
      kolom: kolom, filter: [{ k: 'kategori', label: 'Kategori', opsi: kats }, { k: 'tahun_ajaran', label: 'TA' }],
      kosong: bisaTulis ? 'Belum ada berkas. Klik "Tambah Tautan Berkas" untuk menyimpan tautan Google Drive.' : 'Belum ada berkas di ruang ini.',
      nilaiBaru: { ruang: ru, kategori: kat || R.kategori[0], tahun_ajaran: Sesi.setting('TA_AKTIF', ''), tanggal: F.hariIni(), akreditasi: 'TIDAK', bagikan: '' },
      bidang: function (row) {
        var b = [{ k: 'judul', label: 'Judul / perihal', wajib: true, penuh: true }, { k: 'tautan', label: 'Tautan Google Drive', tipe: 'url', wajib: !(row && row.id_file), penuh: true, ph: 'https://drive.google.com/file/d/…', bantu: 'Buka berkas di Google Drive → Bagikan → Salin link. Bisa juga tautan Google Docs/Sheets/Slides atau folder Drive.' },
          { k: 'kategori', label: 'Kategori', tipe: 'pilih', kosong: false, opsi: kats, wajib: true }, { k: 'nomor', label: 'Nomor surat / dokumen' }, { k: 'tanggal', label: 'Tanggal', tipe: 'tanggal' }, { k: 'tahun_ajaran', label: 'Tahun ajaran' }];
        if (ru === 'Guru') b.push({ k: 'bagikan', label: 'Akses', tipe: 'pilih', kosong: false, opsi: [['', 'Pribadi (saya & pimpinan)'], ['YA', 'Bagikan ke semua guru']] });
        if (ru === 'Sekolah') b.push({ k: 'akreditasi', label: 'Dokumen akreditasi?', tipe: 'pilih', kosong: false, opsi: [['TIDAK', 'Tidak'], ['YA', 'Ya — dapat dilihat Pengawas']] });
        b.push({ k: 'keterangan', label: 'Keterangan', tipe: 'area', baris: 2 });
        return b;
      },
      sebelumSimpan: function (kirim, row) { kirim.ruang = row ? row.ruang : ru; },
      aksiLain: function (r) {
        return r.tautan ? '<a class="btn kecil" target="_blank" rel="noopener" href="' + esc(r.tautan) + '">' + ik('link', 'k') + ' Buka</a><button type="button" class="tbl-ikon" title="Salin tautan" data-salin="' + esc(r.tautan) + '">' + ik('salin') + '</button>' :
          r.id_file ? '<button class="btn kecil" data-lihat="' + esc(r.id_file) + '" data-j="' + esc(r.judul) + '">' + ik('eye', 'k') + ' Buka</button>' : '';
      }
    });
    ctx.on('click', '[data-lihat]', function (e, b) { Berkas.lihat(b.dataset.lihat, b.dataset.j); });
    ctx.on('click', '[data-salin]', function (e, b) {
      var t = b.dataset.salin, ok = function () { UI.toast('Tautan tersalin.', 'sukses'); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok, function () { window.prompt('Salin tautan:', t); }); else window.prompt('Salin tautan:', t);
    });
  }
};
Router.daftar('berkasku', {
  judul: 'Berkasku', kerangka: 'tabel',
  sub: function () { return Sesi.punya('SA KS TU') ? 'Berkas Guru · Berkas TU · Berkas Surat · Berkas Sekolah' : 'Berkas Guru · Berkas TU · Berkas Sekolah — cukup simpan tautan Google Drive'; },
  muat: function (q) { return [['res.list', { r: 'berkasku' }]].concat(q && q.ruang === 'Surat' ? [['surat.katalog', {}], ['res.list', { r: 'surat-tu' }]] : []); },
  render: function (ctx) {
    return muatData(ctx).then(function (h) { if (ctx.basi()) return; return BerkasKu.render(ctx, h[0]); });
  }
});

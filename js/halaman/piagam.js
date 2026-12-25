/* =====================================================================
 * SIMONIKA — PERINGKAT & PIAGAM ANAK HEBAT (v1.9)
 * Tab "Peringkat & Piagam" di menu Anak Hebat untuk Super Admin, pimpinan (KS · KY · PP) & Wakasek
 * Kurikulum: nilai otomatis tiap triwulan (3 bulan), peringkat sekolah/kelas, tetapkan hasil, lalu
 * cetak piagam A4 mendatar satu per satu atau sekaligus. Tiap piagam memuat nomor seri + QR yang bisa dicek.
 * ===================================================================== */
var Piagam = {
  JENIS: [['layak', 'Semua yang layak'], ['3', '3 besar sekolah'], ['10', '10 besar sekolah'], ['kelas', 'Juara 1–3 tiap kelas'], ['pilih', 'Siswa yang dicentang']],
  angka: function (v) { return v == null || v === '' ? '–' : String(v).replace('.', ','); },
  medali: function (n) {
    var W = { 1: ['#F7C04A', '#B77905'], 2: ['#E3E8EC', '#7A8791'], 3: ['#E8B48A', '#9A5A2B'] }[n] || ['#CFE8D8', '#1B5E3F'];
    return '<svg class="pg-medali" viewBox="0 0 64 80" aria-hidden="true"><path d="M20 40L12 76l20-11 20 11-8-36z" fill="' + W[1] + '" opacity=".85"/><circle cx="32" cy="29" r="26" fill="' + W[0] + '" stroke="' + W[1] + '" stroke-width="3"/><circle cx="32" cy="29" r="19.5" fill="none" stroke="' + W[1] + '" stroke-width="1.4" stroke-dasharray="2.6 2.4"/><text x="32" y="' + (String(n).length > 2 ? 35 : 38) + '" text-anchor="middle" font-family="Merriweather,Georgia,serif" font-weight="900" font-size="' + (String(n).length > 2 ? 17 : 25) + '" fill="#3b2a05">' + esc(n) + '</text></svg>';
  },
  gelar: function (r, utamaKelas) {
    if (utamaKelas && r.peringkat_kelas <= 3) return 'Peringkat ' + r.peringkat_kelas + ' Kelas ' + r.kelas;
    if (r.peringkat <= 10) return 'Peringkat ' + r.peringkat + ' Tingkat Sekolah';
    if (r.peringkat_kelas <= 3) return 'Peringkat ' + r.peringkat_kelas + ' Kelas ' + r.kelas;
    return 'Predikat ' + r.predikat;
  },
  /* satu lembar piagam (A4 mendatar 297 × 210 mm) */
  lembar: function (r, d, o) {
    o = o || {};
    var s = Cetak.sekolah(d.kepala), src = Cetak.logoSrc(s), gelar = this.gelar(r, o.kelas), pjg = String(r.nama).length;
    var no = r.peringkat <= 10 && !(o.kelas && r.peringkat_kelas <= 3) ? r.peringkat : r.peringkat_kelas <= 3 ? r.peringkat_kelas : '★';
    var sudut = '<svg viewBox="0 0 90 90" aria-hidden="true"><path d="M4 86V22A18 18 0 0 1 22 4h64" fill="none" stroke="#C98A0C" stroke-width="3"/><path d="M14 80V30a16 16 0 0 1 16-16h50" fill="none" stroke="#0F3D2E" stroke-width="1.6"/><path d="M24 24l7 3 3 7-3 7-7 3-7-3-3-7 3-7z" fill="#F2A81D" stroke="#C98A0C"/><circle cx="24" cy="34" r="3.4" fill="#0F3D2E"/></svg>';
    return '<section class="piagam"><div class="pg-bingkai"></div>' + ['ka', 'kb', 'kc', 'kd'].map(function (k) { return '<i class="pg-sudut ' + k + '">' + sudut + '</i>'; }).join('') +
      '<div class="pg-isi"><header><span class="pg-logo">' + (src ? '<img src="' + esc(src) + '" alt="">' : Cetak.lambang()) + '</span><div><small>' + esc(String(s.kop_cabang).toUpperCase()) + '</small><b>' + esc(String(s.nama).toUpperCase()) + '</b>' + (s.alamat ? '<em>' + esc(s.alamat) + '</em>' : '') + '</div></header>' +
      '<h1>PIAGAM PENGHARGAAN</h1><p class="pg-sub">ANAK HEBAT</p><p class="pg-no">' + (r.nomor ? 'Nomor: ' + esc(r.nomor) : 'CONTOH · nomor terbit setelah penilaian ditetapkan') + '</p>' +
      '<p class="pg-kpd">diberikan kepada</p><h2' + (pjg > 34 ? ' class="kecil"' : pjg > 26 ? ' class="sedang"' : '') + '>' + esc(r.nama) + '</h2><p class="pg-id">Kelas ' + esc(r.kelas) + ' &nbsp;·&nbsp; NIS ' + esc(r.NIS) + '</p>' +
      '<p class="pg-gelar">' + esc(gelar) + '</p>' +
      '<p class="pg-alasan">atas ketekunannya mengamalkan <b>7 Kebiasaan Anak Indonesia Hebat</b>, menjaga sholat lima waktu, membantu orang tua, mengaji, dan membaca buku di rumah pada <b>' + esc(d.label) + ' (' + esc(d.rentang) + ')</b> Tahun Ajaran ' + esc(d.ta) + ', dengan nilai <b>' + this.angka(r.nilai) + '</b> dan predikat <b>' + esc(r.predikat) + '</b>.</p>' +
      '<footer><div class="pg-kiri"><div class="pg-rinci"><div><b>' + this.angka(r.skor) + '</b><span>rata-rata skor harian</span></div><div><b>' + r.hari + ' hari</b><span>mengisi ceklis</span></div><div><b>' + this.angka(r.sh) + '%</b><span>sholat lima waktu</span></div></div>' + this.verif(r) + '</div>' +
      '<div class="pg-cap">' + this.medali(no) + '</div>' +
      '<div class="pg-ttd"><span>' + esc(Cetak.titimangsa(r.tanggal || F.hariIni(), s.kota)) + '</span><span>Kepala Sekolah,</span><i></i><b>' + (esc(s.kepala_sekolah || '') || '&nbsp;') + '</b><span>' + (esc(Cetak.nip(s.nip_kepala)) || '&nbsp;') + '</span></div></footer>' +
      '<p class="pg-moto">Berlomba-lombalah dalam kebaikan</p></div></section>';
  },
  /* nomor seri + QR keaslian (tautan ke halaman publik #/verifikasi) */
  tautan: function (kode) { return appUrl() + '#/verifikasi?pah=' + kode; },
  verif: function (r) {
    if (!r.kode) return '<div class="pg-verif kosong"><span class="pg-qr">QR</span><div>Nomor seri dan QR keaslian terbit setelah penilaian ditetapkan.</div></div>';
    return '<div class="pg-verif"><span class="pg-qr">' + QR.svg(this.tautan(r.kode), { margin: 0, warna: '#0F3D2E' }) + '</span><div>Nomor seri<b>' + esc(r.seri) + '</b>Pindai QR untuk memeriksa keaslian.<br>Kode: <span>' + esc(r.kode) + '</span></div></div>';
  },
  /* cek nomor seri (Super Admin, pimpinan, Wakasek Kurikulum) */
  cek: function (awal) {
    var self = this, m = UI.modal({ judul: 'Cek Nomor Seri Piagam', isi: '<p class="kecil redup" style="margin-top:0">Ketik nomor seri di kiri bawah piagam (mis. <span class="mono">PAH-2026-000001</span>), atau tempel kode/tautan dari QR-nya.</p>' +
      '<form class="baris kw-form" id="pg-cf"><input id="pg-cno" class="isi-lebar" placeholder="PAH-2026-000001" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Nomor seri piagam"><button class="btn" type="button" id="pg-cqr" title="Pindai QR dengan kamera">' + ik('qr', 'k') + ' Pindai</button><button class="btn emas" type="submit">' + ik('search', 'k') + ' Cek</button></form><div id="pg-chasil" style="margin-top:14px" aria-live="polite"></div>' });
    var h = $('#pg-chasil', m.el), inp = $('#pg-cno', m.el), baris = function (a, b) { return '<tr><td class="redup">' + a + '</td><td>' + b + '</td></tr>'; };
    var jalan = function (v) {
      v = String(v || '').trim(); if (!v) { inp.focus(); return Promise.resolve(); } inp.value = v; h.innerHTML = '<div class="mini redup">Memeriksa…</div>';
      return API.panggil('piagam.cek', { nomor: v }).then(function (g) {
        if (!g.valid) { h.innerHTML = '<div class="kw-hasil galat">' + ik('xCircle') + '<div><b>' + esc(g.seri) + ' tidak terdaftar</b><p>Nomor seri tidak ditemukan di sistem. Piagam kemungkinan palsu atau nomornya salah ketik.</p></div></div>'; return; }
        var palsu = g.cocokKode === false, buruk = palsu || !g.berlaku;
        h.innerHTML = '<div class="kw-hasil ' + (buruk ? 'galat' : 'ok') + '">' + ik(buruk ? 'alert' : 'shieldCheck') + '<div class="isi-lebar"><b>' + (palsu ? 'Nomor terdaftar, tetapi kode QR TIDAK cocok' : g.berlaku ? 'Piagam ASLI & tercatat' : 'Piagam tidak berlaku lagi') + '</b>' + (g.cocokKode ? ' <span class="lencana hijau kecil">kode QR cocok</span>' : '') +
          (palsu || g.berlaku ? '' : '<p>Penilaian triwulan ini diperbarui dan siswa tidak lagi memenuhi syarat piagam.</p>') +
          '<table class="t" style="margin-top:8px">' + baris('Nomor seri', '<span class="mono">' + esc(g.seri) + '</span>') + baris('Nomor piagam', esc(g.nomor)) + baris('Siswa', '<b>' + esc(g.siswa) + '</b> · NIS ' + esc(g.NIS) + ' · ' + esc(g.kelas)) + baris('Triwulan', esc(g.triwulan) + ' · TA ' + esc(g.ta)) +
          baris('Nilai', '<b>' + self.angka(g.nilai) + '</b> · ' + esc(g.predikat)) + baris('Peringkat', g.peringkat + ' tingkat sekolah · ' + g.peringkat_kelas + ' di kelas') + baris('Ditetapkan', esc(g.tanggal) + ' · ' + esc(g.oleh)) + '</table></div></div>';
      }, function (er) { h.innerHTML = '<div class="info merah">' + ik('alert') + '<span>' + esc(er.message) + '</span></div>'; });
    };
    $('#pg-cf', m.el).onsubmit = function (e) { e.preventDefault(); jalan(inp.value); };
    $('#pg-cqr', m.el).onclick = function () { Pemindai.buka({ judul: 'Pindai QR Piagam', petunjuk: 'Arahkan kamera ke QR di kiri bawah piagam.', contoh: 'PAH-2026-000001.Ab3dE5fG7h', saatKode: function (k) { return jalan(k).then(function () { return { ok: true, pesan: 'Terbaca', tutup: true }; }); } }); };
    if (awal) jalan(awal); else setTimeout(function () { inp.focus(); }, 60);
  },
  cetak: function (rows, d, o) {
    var self = this; if (!rows.length) return UI.toast('Tidak ada siswa layak piagam pada pilihan ini.', 'galat');
    UI.toast('Menyiapkan ' + rows.length + ' piagam. Pilih kertas A4 mendatar (landscape).', 'info');
    Cetak.buka('Piagam Anak Hebat ' + d.label + ' ' + d.ta.replace('/', '-') + (rows.length === 1 ? ' - ' + rows[0].nama : ''), rows.map(function (r) { return self.lembar(r, d, o); }).join(''),
      { gaya: '@page{size:A4 landscape;margin:0}html,body{width:297mm}' });
  },
  saring: function (d, jenis, st) {
    var layak = d.rows.filter(function (r) { return r.layak; }), pil = (st && st.pilih) || {};
    if (jenis === '3' || jenis === '10') return layak.filter(function (r) { return r.peringkat <= +jenis; });
    if (jenis === 'kelas') return layak.filter(function (r) { return r.peringkat_kelas <= 3; }).sort(function (a, b) { return a.kelas < b.kelas ? -1 : a.kelas > b.kelas ? 1 : a.peringkat_kelas - b.peringkat_kelas; });
    if (jenis === 'pilih') return layak.filter(function (r) { return pil[r.NIS]; });
    return layak;
  },
  lihat: function (r, d) {
    var self = this; UI.modal({ judul: 'Piagam ' + r.nama, lebar: 'lebar', isi: '<div class="pg-pratinjau">' + this.lembar(r, d) + '</div>' + (r.nomor ? '' : '<div class="info emas" style="margin-top:12px">' + ik('info') + '<span>Ini pratinjau. Tekan <b>Tetapkan Penilaian</b> dulu agar piagam mendapat nomor seri dan bisa dicetak.</span></div>'),
      kaki: '<button class="btn" data-tutup>Tutup</button>' + (r.nomor ? '<button class="btn emas" data-cetak1>' + ik('print', 'k') + ' Cetak Piagam</button>' : ''),
      saatBuka: function (m) {
        var el = m.el, w = $('.pg-pratinjau', el), pas = function () { var k = w.clientWidth / $('.piagam', w).offsetWidth; $('.piagam', w).style.transform = 'scale(' + k + ')'; w.style.height = Math.round($('.piagam', w).offsetHeight * k) + 'px'; };
        pas(); setTimeout(pas, 260);
        window.addEventListener('resize', function ubah() { if (!document.contains(w)) return window.removeEventListener('resize', ubah); pas(); });
        var b = $('[data-cetak1]', el); if (b) b.onclick = function () { self.cetak([r], d); };
      } });
  },
  /* tetapkan / perbarui hasil triwulan */
  tetapkan: function (ctx, d, btn) {
    var jalan = d.status === 'berjalan', ulang = !!d.tetap;
    UI.konfirmasi((ulang ? 'Perbarui penilaian ' : 'Tetapkan penilaian ') + d.label + ' (' + d.rentang + ')? ' + (jalan ? 'Triwulan ini baru selesai ' + F.tgl(d.sampai) + ', jadi hasilnya memakai ceklis sampai hari ini. ' : '') +
      (ulang ? 'Nilai dan peringkat dihitung ulang; nomor piagam dan nomor seri yang sudah terbit tetap dipakai.' : 'Nilai dan peringkat dibekukan, lalu siswa yang layak mendapat nomor piagam dan nomor seri.'), { judul: ulang ? 'Perbarui Penilaian' : 'Tetapkan Penilaian', ok: ulang ? 'Perbarui' : 'Tetapkan' }).then(function (ya) {
      if (!ya) return;
      UI.sibuk(btn, TS('anak.nilaiTetapkan', { tw: d.tw, paksa: true }, ctx)).then(function (r) { UI.toast(r.pesan, 'sukses'); Router.muatUlang(); }, UI.galat);
    });
  },
  hal: function (ctx, d) {
    var self = this, q = ctx.q, st = ctx.st.pg = ctx.st.pg || {}, r = d.ringkas, tetap = d.tetap; st.pilih = st.pilih || {};
    if (st.tw !== d.tw) { st.pilih = {}; st.tw = d.tw; st.hal = 1; }
    var pilihTw = '<label class="ks-label">Triwulan <select class="ks-pilih" id="pg-tw">' + d.periode.map(function (p) { return '<option value="' + esc(p.tw) + '"' + (p.tw === d.tw ? ' selected' : '') + '>' + esc(p.label + ' · ' + p.rentang + (p.tetap ? ' ✓' : p.status === 'berjalan' ? ' (berjalan)' : '')) + '</option>'; }).join('') + '</select></label><button type="button" class="btn" data-aksi="pg-cek">' + ik('shieldCheck', 'k') + ' Cek Nomor Seri</button>';
    var info = '';
    if (d.menunggu) info += '<div class="info emas pg-info">' + ik('bell') + '<span><b>' + esc(d.menunggu.label) + '</b> (' + esc(d.menunggu.rentang) + ') sudah selesai dan belum ditetapkan.</span><button class="btn kecil" data-aksi="pg-buka" data-v="' + esc(d.menunggu.tw) + '">Buka</button></div>';
    if (d.perluHitung) info += '<div class="info emas pg-info">' + ik('alert') + '<span>Sebagian ceklis triwulan ini tercatat sebelum versi 1.9 dan belum masuk hitungan. Tekan tombol ini sekali untuk melengkapinya.</span><button class="btn kecil emas" data-aksi="pg-hitung">' + ik('refresh', 'k') + ' Hitung data triwulan</button></div>';
    else if (tetap) info += '<div class="info hijau pg-info">' + ik('checkCircle') + '<span>Ditetapkan ' + esc(tetap.label) + ' oleh <b>' + esc(tetap.oleh) + '</b>. ' + (tetap.berubah ? 'Nilai ' + tetap.berubah + ' siswa berubah sejak itu.' : 'Piagam siap dicetak.') + '</span>' + (tetap.berubah ? '<button class="btn kecil" data-aksi="pg-tetapkan">' + ik('refresh', 'k') + ' Perbarui Penilaian</button>' : '') + '</div>';
    else if (d.rows.length) info += '<div class="info pg-info">' + ik('info') + '<span>Peringkat ini masih <b>sementara</b> dan mengikuti ceklis terbaru. Tetapkan penilaian agar hasilnya tetap dan piagam mendapat nomor.</span><button class="btn kecil emas" data-aksi="pg-tetapkan">' + ik('award', 'k') + ' Tetapkan Penilaian</button></div>';
    var podium = d.rows.slice(0, 3), urut = podium.length === 3 ? [podium[1], podium[0], podium[2]] : podium;
    ctx.el.innerHTML = AnakHebat.alat(ctx, 'piagam') + '<section class="kartu ab-panel">' + Absen.kepala('ANAK HEBAT · PENILAIAN 3 BULANAN', 'Peringkat & Piagam', pilihTw, d.label + ' · ' + d.rentang + ' · Tahun Ajaran ' + d.ta) + info +
      '<div class="ab-tile4"><div class="ab-tile"><small>Siswa dinilai</small><b>' + r.dinilai + '</b><div class="mini redup">' + (r.belum ? r.belum + ' siswa belum pernah mengisi' : 'semua siswa sudah mengisi') + '</div></div>' +
      '<div class="ab-tile hijau"><small>Layak piagam</small><b>' + r.layak + '<i> siswa</i></b><div class="mini">nilai ≥ ' + d.batas.nilai + ' dan mengisi ≥ ' + d.batas.konsisten + '%</div></div>' +
      '<div class="ab-tile"><small>Rata-rata nilai</small><b>' + self.angka(r.rata) + '<i> / 100</i></b><div class="mini redup">dari siswa yang dinilai</div></div>' +
      '<div class="ab-tile"><small>Hari aktif dihitung</small><b>' + d.hariAktif + '<i> hari</i></b><div class="mini redup">' + (d.awal ? 'sejak ' + F.tgl(d.awal) : 'belum ada ceklis') + '</div></div></div>' +
      (urut.length ? '<div class="pg-podium">' + urut.map(function (x) { return '<button type="button" class="pg-juara j' + x.peringkat + '" data-aksi="pg-lihat" data-v="' + esc(x.NIS) + '">' + self.medali(x.peringkat) + '<b>' + esc(x.nama) + '</b><span>Kelas ' + esc(x.kelas) + '</span><strong>' + self.angka(x.nilai) + '</strong><small>' + esc(x.predikat) + '</small></button>'; }).join('') + '</div>' : '') + '</section>' +
      (d.rows.length ? '<section class="kartu pg-cetak"><div><h3>' + ik('print') + ' Cetak piagam</h3><p>' + (tetap ? 'A4 mendatar, satu lembar per siswa, dengan logo sekolah, nama Kepala Sekolah, nomor seri, dan QR keaslian.' + (d.kepala && d.kepala.kepala_sekolah ? '' : ' <b>Nama Kepala Sekolah masih kosong</b>, isi di <a href="#/profil-lembaga">Profil Lembaga</a>.') : 'Aktif setelah penilaian ditetapkan. Pratinjau bisa dilihat lewat tombol piagam di tabel.') + '</p></div>' +
        '<label class="ks-label">Untuk <select class="ks-pilih" id="pg-jenis">' + self.JENIS.map(function (x) { return '<option value="' + x[0] + '"' + ((st.jenis || 'layak') === x[0] ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></label>' +
        '<button class="btn emas" data-aksi="pg-cetak"' + (tetap ? '' : ' disabled') + '>' + ik('print', 'k') + ' <span id="pg-n"></span></button></section>' : '') +
      '<div id="pg-t" style="margin-top:16px"></div><div id="pg-tk" style="margin-top:16px"></div>' +
      '<details class="kartu pg-cara"><summary>' + ik('tanya', 'k') + ' Cara menghitung nilai</summary><ul><li><b>Nilai</b> = ' + d.bobot.skor + '% rata-rata skor ceklis harian + ' + d.bobot.konsisten + '% konsistensi mengisi.</li><li><b>Konsistensi</b> = jumlah hari siswa mengisi ÷ hari aktif. Hari aktif dihitung sejak ceklis pertama di sekolah pada triwulan itu.</li><li><b>Predikat</b>: ' + d.predikat.map(function (x) { return esc(x[1]) + (x[0] ? ' ≥ ' + x[0] : ' di bawahnya'); }).join(' · ') + '.</li><li>Bila nilai sama, urutan ditentukan oleh konsistensi, lalu sholat lima waktu, lalu skor.</li><li><b>Peringkat kelas</b> memakai rata-rata seluruh siswa; siswa yang belum pernah mengisi dihitung 0.</li></ul></details>';
    var hitungN = function () { var n = self.saring(d, st.jenis || 'layak', st).length, el = $('#pg-n', ctx.el); if (el) el.textContent = 'Cetak ' + n + ' Piagam'; };
    Tabel.buat($('#pg-t', ctx.el), {
      judul: 'Peringkat Siswa · ' + d.label, ikon: 'award', data: d.rows, kunci: 'NIS', st: st, perHalaman: window.innerWidth < 720 ? 8 : 20, ekspor: { nama: 'Peringkat Anak Hebat ' + d.label + ' ' + d.ta.replace('/', '-') }, pilih: !!tetap, saatPilih: hitungN, cariJuga: ['seri', 'nomor'],
      kosong: 'Belum ada ceklis Anak Hebat pada triwulan ini.', ikonKosong: 'star',
      filter: [{ k: 'kelas', label: 'Kelas' }, { k: 'predikat', label: 'Predikat' }],
      kolom: [{ k: 'peringkat', label: 'Peringkat', angka: true, fmt: function (v) { return '<span class="pg-no-urut' + (v <= 3 ? ' p' + v : '') + '">' + v + '</span>'; } },
        { k: 'nama', label: 'Siswa', fmt: function (v, x) { return '<div class="sel-orang">' + avatar(v) + '<div><b>' + esc(v) + '</b><small>NIS ' + esc(x.NIS) + '</small></div></div>'; } },
        { k: 'kelas', label: 'Kelas', fmt: function (v, x) { return esc(v) + '<div class="mini redup pg-rapat">peringkat ' + x.peringkat_kelas + '</div>'; } },
        { k: 'nilai', label: 'Nilai', angka: true, fmt: function (v) { return '<b>' + self.angka(v) + '</b>'; } }, { k: 'skor', label: 'Skor harian', angka: true, fmt: self.angka },
        { k: 'konsisten', label: 'Konsistensi', angka: true, fmt: function (v, x) { return self.angka(v) + '%<div class="mini redup">' + x.hari + ' hari</div>'; } }, { k: 'sh', label: 'Sholat', angka: true, fmt: function (v) { return self.angka(v) + '%'; } },
        { k: 'predikat', label: 'Predikat', fmt: function (v, x) { return lencana(v, x.nilai >= 80 ? 'hijau' : x.nilai >= 70 ? 'emas' : ''); } },
        { k: 'layak', label: 'Piagam', fmt: function (v, x) { return v ? '<button type="button" class="btn kecil" data-aksi="pg-lihat" data-v="' + esc(x.NIS) + '">' + ik('award', 'k') + ' Lihat</button>' + (x.seri ? '<div class="mono pg-seri">' + esc(x.seri) + '</div>' : '') : '<span class="kecil redup">belum layak</span>'; }, ekspor: function (x) { return x.layak ? (x.nomor || 'Layak') : 'Belum layak'; } }].concat(tetap ? [{ k: 'seri', label: 'Nomor seri', layar: false, ekspor: function (x) { return x.layak ? x.seri : ''; } }] : [])
    });
    Tabel.buat($('#pg-tk', ctx.el), {
      judul: 'Peringkat Kelas · ' + d.label, ikon: 'users', data: d.kelas, kunci: 'id_kelas', st: ctx.st.pgk = ctx.st.pgk || {}, cari: false, perHalaman: 40, ekspor: { nama: 'Peringkat Kelas Anak Hebat ' + d.label },
      kolom: [{ k: 'peringkat', label: 'Peringkat', angka: true, fmt: function (v) { return '<span class="pg-no-urut' + (v <= 3 ? ' p' + v : '') + '">' + v + '</span>'; } }, { k: 'kelas', label: 'Kelas', fmt: function (v) { return '<b>' + esc(v) + '</b>'; } },
        { k: 'nilai', label: 'Nilai kelas', angka: true, fmt: function (v) { return '<b>' + self.angka(v) + '</b>'; } }, { k: 'dinilai', label: 'Siswa dinilai', angka: true, fmt: function (v, x) { return v + '/' + x.siswa; } }, { k: 'layak', label: 'Layak piagam', angka: true }, { k: 'konsisten', label: 'Konsistensi', angka: true, fmt: function (v) { return self.angka(v) + '%'; } }, { k: 'juara', label: 'Juara kelas', fmt: function (v) { return esc(v || '–'); } }]
    });
    hitungN();
    var buka = function (tw) { AnakHebat.ke(q, { tab: 'piagam', tw: tw }); };
    $('#pg-tw', ctx.el).onchange = function (e) { buka(e.target.value); };
    var jn = $('#pg-jenis', ctx.el); if (jn) jn.onchange = function () { st.jenis = jn.value; hitungN(); };
    ctx.aksi('pg-buka', function (x) { buka(x.v); });
    ctx.aksi('pg-lihat', function (x) { var s = d.rows.filter(function (y) { return y.NIS === x.v; })[0]; if (s) self.lihat(s, d); });
    ctx.aksi('pg-cek', function () { self.cek(); });
    ctx.aksi('pg-tetapkan', function (x, el) { self.tetapkan(ctx, d, el); });
    ctx.aksi('pg-hitung', function (x, el) { UI.sibuk(el, TS('anak.nilaiHitung', { tw: d.tw }, ctx)).then(function (h) { UI.toast(h.pesan, 'sukses'); Router.muatUlang(); }, UI.galat); });
    ctx.aksi('pg-cetak', function () { var j = st.jenis || 'layak'; self.cetak(self.saring(d, j, st), d, { kelas: j === 'kelas' }); });
  }
};

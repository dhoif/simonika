/* =====================================================================
 * SIMONIKA — Asesmen: Penilaian, Bank Soal, Ujian CBT (guru & siswa),
 * Analisis perkembangan per kelas & per siswa, Laporan untuk orang tua
 * ===================================================================== */
var ASM = {
  TIPE: { PG: 'Pilihan ganda', PGK: 'PG kompleks', BS: 'Benar / Salah', IS: 'Isian singkat', ES: 'Uraian' },
  HURUF: 'ABCDEFGH',
  JENIS: ['Formatif', 'Sumatif', 'Sumatif Tengah Semester', 'Sumatif Akhir Semester', 'Praktik', 'Proyek'],
  PERIODE: [['', 'Terkini'], ['ganjil', 'Semester Ganjil'], ['genap', 'Semester Genap'], ['ta', 'Satu Tahun'], ['semua', 'Semua']],
  staf: function () { return Sesi.punya('SA KS WK KY PP GR TU'); },
  tulis: function () { return !!Sesi.me && Sesi.mengajar(); },   // v1.7.1: semua yang mengajar (Guru, Wakasek, dst.)
  tabs: function () {
    if (Sesi.punya('SW')) return [['cbt', 'Ujian CBT', 'monitor'], ['laporan', 'Perkembanganku', 'chart'], ['nilai', 'Daftar Nilai', 'award']];
    if (Sesi.punya('OT')) return [['laporan', 'Laporan Perkembangan', 'chart'], ['nilai', 'Daftar Nilai', 'award'], ['cbt', 'Ujian CBT', 'monitor']];
    var t = [['penilaian', 'Penilaian', 'award']];
    if (Sesi.punya('SA KS WK GR') || ASM.tulis()) t.push(['bank', 'Bank Soal', 'layers']);
    return t.concat([['cbt', 'Ujian CBT', 'monitor'], ['analisis', 'Analisis Perkembangan', 'chart']]);
  },
  tab: function (q) { var t = this.tabs(), v = q && q.tab; return t.some(function (x) { return x[0] === v; }) ? v : t[0][0]; },
  ke: function (q) { var t = ASM.tabs()[0][0]; if (q.tab === t) q.tab = ''; Router.ke('asesmen', q); },
  teks: function (t) { return esc(t).replace(/\n/g, '<br>'); },
  potong: function (t, n) { t = String(t || '').replace(/\s+/g, ' '); return t.length > n ? t.slice(0, n) + '…' : t; },
  warnaNilai: function (v, kkm) { return v === '' || v == null ? 'var(--teks-2)' : +v < +kkm ? 'var(--merah)' : 'var(--hijau-teks)'; },
  warnaPredikat: function (p) { return { 'Sangat Baik': 'hijau', 'Baik': 'biru', 'Cukup': 'emas', 'Perlu Bimbingan': 'merah' }[p] || ''; },
  tren: function (t, d) { var k = t === 'naik' ? 'naik' : t === 'turun' ? 'turun' : 'datar'; return '<span class="tren ' + k + '" title="' + (t === 'naik' ? 'Meningkat' : t === 'turun' ? 'Menurun' : 'Stabil') + '">' + ik(k, 'k') + (d ? (d > 0 ? '+' : '') + String(d).replace('.', ',') : '') + '</span>'; },
  chipPeriode: function (aktif) { return '<div class="baris" style="gap:6px">' + ASM.PERIODE.map(function (p) { return '<button class="chip' + (p[0] === (aktif || '') ? ' on' : '') + '" data-aksi="periode" data-v="' + p[0] + '">' + esc(p[1]) + '</button>'; }).join('') + '</div>'; },
  /* batang nilai dengan penanda KKM (garis) dan rata-rata kelas (titik) */
  batangKKM: function (v, kkm, rk) { return '<div class="batang-kkm" title="Nilai ' + v + ' · KKM ' + kkm + (rk != null ? ' · rata kelas ' + rk : '') + '"><i class="' + (+v >= +kkm ? 'ok' : 'kurang') + '" style="width:' + Math.max(0, Math.min(100, +v || 0)) + '%"></i><em style="left:' + kkm + '%"></em>' + (rk != null ? '<u style="left:' + Math.max(0, Math.min(100, rk)) + '%"></u>' : '') + '</div>'; },
  subTab: function (daftar, aktif) { return UI.tab(daftar, aktif, 'sub').replace(/data-aksi="tab"/g, 'data-aksi="sub"'); }
};

Router.daftar('asesmen', {
  judul: 'Asesmen, CBT & Laporan', kerangka: 'tabel',
  sub: function (q) { return q && q.ujian ? 'Mode ujian' : ''; },
  muat: function (q) {
    q = q || {}; if (q.ujian) return [];
    var t = ASM.tab(q), pen = ASM.tulis() ? [['kbm.penugasan', {}]] : [];
    if (t === 'penilaian') return [['asesmen.list', {}]].concat(pen);
    if (t === 'nilai') return [['asesmen.list', {}]];
    if (t === 'bank') return [['soal.list', {}]].concat(pen);
    if (t === 'cbt') return q.id && ASM.staf() ? [['cbt.hasil', { id: q.id }]] : [['cbt.list', {}]].concat(pen);
    if (t === 'analisis' && !q.NIS) return [['analisis.kelas', { id_kelas: q.kelas || '', periode: q.periode || '' }]];
    return [['analisis.siswa', { NIS: q.NIS || '', periode: q.periode || '' }]];
  },
  render: function (ctx) {
    if (ctx.q.ujian && Sesi.punya('SW')) return CBT.layar(ctx);
    return muatData(ctx).then(function (h) {
      if (ctx.basi()) return;
      var t = ASM.tab(ctx.q);
      ctx.el.innerHTML = UI.tab(ASM.tabs(), t) + '<div id="asm"></div>';
      ctx.aksi('tab', function (d) { var q = { tab: d.v }; if (Sesi.punya('OT') && ctx.q.NIS) q.NIS = ctx.q.NIS; ASM.ke(q); });
      ctx.aksi('periode', function (d) { ASM.ke(Object.assign({}, ctx.q, { periode: d.v })); });
      var w = $('#asm', ctx.el);
      if (t === 'penilaian') return Asesmen.guru(ctx, w, h[0], h[1]);
      if (t === 'nilai') return Asesmen.siswa(ctx, w, h[0]);
      if (t === 'bank') return BankSoal.tampil(ctx, w, h[0], h[1]);
      if (t === 'cbt') return !ASM.staf() ? CBT.daftar(ctx, w, h[0]) : ctx.q.id ? CBTGuru.hasil(ctx, w, h[0]) : CBTGuru.daftar(ctx, w, h[0], h[1]);
      if (t === 'analisis' && !ctx.q.NIS) return Analisis.kelas(ctx, w, h[0]);
      return Laporan.tampil(ctx, w, h[0]);
    });
  }
});

/* =====================================================================
 * PENILAIAN (input nilai manual / impor Excel)
 * ===================================================================== */
var Asesmen = {
  siswa: function (ctx, w, rows) {
    var rata = rows.length ? Math.round(rows.reduce(function (a, r) { return a + (+r.nilai || 0); }, 0) / rows.length * 10) / 10 : 0, tuntas = rows.filter(function (r) { return +r.nilai >= +r.kkm; }).length;
    var mp = {}; rows.forEach(function (r) { (mp[r._mapel] = mp[r._mapel] || []).push(+r.nilai || 0); });
    w.innerHTML = '<div class="grid g4" style="margin-bottom:18px">' + kpi({ t: 'Rata-rata Nilai', n: rata, ikon: 'award' }) + kpi({ t: 'Penilaian', n: rows.length, ikon: 'clipboard', warna: 'biru' }) + kpi({ t: 'Tuntas KKM', n: tuntas, k: 'dari ' + rows.length + ' penilaian', ikon: 'checkCircle', warna: 'emas' }) + kpi({ t: 'Belum Tuntas', n: rows.length - tuntas, ikon: 'alert', warna: rows.length - tuntas ? 'merah' : 'ungu' }) + '</div>' +
      '<div class="grid g84"><div id="t-nilai"></div>' + kartu('Rata-rata per Mapel', Object.keys(mp).length ? Grafik.horizontal(Object.keys(mp).sort().map(function (k) { var a = mp[k]; return { l: k, v: Math.round(a.reduce(function (x, y) { return x + y; }, 0) / a.length) }; }), { maks: 100 }) : kosong('Belum ada nilai.', 'chart'), { ikon: 'chart' }) + '</div>';
    Tabel.buat($('#t-nilai', w), {
      judul: 'Daftar Nilai', ikon: 'award', data: rows, st: ctx.st.n = ctx.st.n || {}, ekspor: { nama: 'Nilai Asesmen' }, urutAwal: ['tanggal', -1], kunci: 'id', kosong: 'Belum ada nilai yang dimasukkan guru.',
      kolom: [{ k: 'tanggal', label: 'Tanggal', fmt: F.tgl }, Sesi.punya('OT') && (Sesi.me.anak || []).length > 1 ? { k: '_nama', label: 'Anak' } : null, { k: '_mapel', label: 'Mapel' }, { k: 'judul', label: 'Penilaian' }, { k: 'jenis', label: 'Jenis', fmt: function (v) { return lencana(v, 'biru'); } },
        { k: 'nilai', label: 'Nilai', angka: true, fmt: function (v, r) { return '<b style="color:' + ASM.warnaNilai(v, r.kkm) + '">' + esc(v) + '</b>'; } }, { k: 'kkm', label: 'KKM', angka: true }, { k: 'rata', label: 'Rata kelas', angka: true }],
      filter: [{ k: '_mapel', label: 'Mapel' }, { k: 'jenis', label: 'Jenis' }]
    });
  },
  guru: function (ctx, w, rows, pen) {
    var tulis = !!(pen && pen.penugasan.length);
    var cbt = rows.filter(function (r) { return /^CBT · /.test(r.judul); }).length, tgs = rows.filter(function (r) { return /^Tugas · /.test(r.judul); }).length, rr = rows.map(function (r) { return +r.rata || 0; });
    w.innerHTML = infoPenugasan(pen) + '<div class="grid g4" style="margin-bottom:16px">' + kpi({ t: 'Penilaian', n: rows.length, ikon: 'clipboard' }) + kpi({ t: 'Dari CBT & Tugas', n: cbt + tgs, k: cbt + ' ujian CBT · ' + tgs + ' tugas', ikon: 'monitor', warna: 'biru', href: '#/kelas-belajar?tab=tugas' }) +
      kpi({ t: 'Rata-rata', n: rr.length ? Math.round(rr.reduce(function (a, b) { return a + b; }, 0) / rr.length * 10) / 10 : '–', ikon: 'award', warna: 'emas' }) + kpi({ t: 'Kelas Tuntas ≥ 75%', n: rows.filter(function (r) { return r.jumlah && r.tuntas / r.jumlah >= 0.75; }).length, k: 'dari ' + rows.length + ' penilaian', ikon: 'checkCircle', warna: 'ungu' }) + '</div><div id="t-asm"></div>';
    Tabel.buat($('#t-asm', w), {
      judul: 'Daftar Penilaian', ikon: 'award', data: rows, st: ctx.st.a = ctx.st.a || {}, ekspor: { nama: 'Daftar Asesmen' }, urutAwal: ['tanggal', -1],
      alat: tulis ? '<button class="btn emas kecil" data-aksi="baru">' + ik('plus', 'k') + ' Input Nilai</button>' : '',
      kolom: [{ k: 'tanggal', label: 'Tanggal', fmt: F.tgl }, { k: '_kelas', label: 'Kelas' }, { k: '_mapel', label: 'Mapel' }, { k: 'judul', label: 'Penilaian', fmt: function (v, r) { return '<b>' + esc(v) + '</b><div class="mini redup">' + esc(r.jenis) + '</div>'; } }, Sesi.punya('GR') ? null : { k: '_guru', label: 'Guru' },
        { k: 'rata', label: 'Rata-rata', angka: true, fmt: function (v, r) { return '<b style="color:' + ASM.warnaNilai(v, r.kkm) + '">' + esc(v) + '</b>'; } }, { k: 'tuntas', label: 'Tuntas', fmt: function (v, r) { return v + '/' + r.jumlah + ' <span class="mini redup">(KKM ' + r.kkm + ')</span>'; }, ekspor: function (r) { return r.tuntas + '/' + r.jumlah; } }],
      filter: [{ k: '_kelas', label: 'Kelas' }, { k: '_mapel', label: 'Mapel' }, { k: 'jenis', label: 'Jenis' }],
      aksi: function (r) { var bisa = tulis && Asesmen.bisaUbah(r); return '<button class="btn kecil" data-buka="' + esc(r.id) + '">' + ik(bisa ? 'edit' : 'eye', 'k') + (bisa ? ' Nilai' : ' Lihat') + '</button>'; },
      klik: function (r) { Asesmen.form(ctx, pen, r); }
    });
    ctx.on('click', '[data-buka]', function (e, b) { Asesmen.form(ctx, pen, rows.find(function (r) { return r.id === b.dataset.buka; })); });
    ctx.aksi('baru', function () { Asesmen.form(ctx, pen, null); });
  },
  bisaUbah: function (a) { return !/^(CBT|Tugas) · /.test(a.judul) && (Sesi.punya('SA') || a.NIP === (Sesi.me.nip || Sesi.me.ref)); },
  form: function (ctx, pen, a) {
    var tulis = !!(pen && pen.penugasan.length) && (!a || Asesmen.bisaUbah(a)), dariCBT = a && /^CBT · /.test(a.judul), dariTugas = a && /^Tugas · /.test(a.judul);
    var opsi = pen ? pen.penugasan.map(function (p) { return [p.id_kelas + '|' + p.id_mapel, p.mapel + ' — ' + p.kelas]; }) : [];
    var nilai = a ? (typeof a.nilai === 'string' ? JSON.parse(a.nilai || '{}') : a.nilai || {}) : {};
    var m = UI.modal({ judul: a ? 'Penilaian · ' + a.judul : 'Input Nilai Baru', lebar: 'lebar', isi: (dariCBT ? '<div class="info" style="margin-bottom:14px">' + ik('monitor') + '<span>Nilai ini dikirim otomatis dari <b>Ujian CBT</b>. Koreksi atau reset jawaban dilakukan melalui tab Ujian CBT, lalu nilai di sini ikut diperbarui.</span></div>' : '') +
      (dariTugas ? '<div class="info emas" style="margin-bottom:14px">' + ik('clipboard') + '<span>Nilai ini dikirim otomatis dari <b>Tugas Kelas Belajar</b>. Ubah nilai lewat <a href="#/kelas-belajar?tab=tugas">Kelas Belajar → Tugas</a>, lalu nilai di sini ikut diperbarui.</span></div>' : '') + '<form id="f-asm">' + UI.form([
      { k: 'pen', label: 'Kelas & mapel', tipe: 'pilih', kosong: false, wajib: true, opsi: a ? [[a.id_kelas + '|' + a.id_mapel, a._mapel + ' — ' + a._kelas]] : opsi },
      { k: 'jenis', label: 'Jenis penilaian', tipe: 'pilih', kosong: false, opsi: ASM.JENIS },
      { k: 'judul', label: 'Judul / materi', wajib: true }, { k: 'tanggal', label: 'Tanggal', tipe: 'tanggal', wajib: true }, { k: 'keterangan', label: 'Keterangan', penuh: true }], a ? { pen: a.id_kelas + '|' + a.id_mapel, jenis: a.jenis, judul: a.judul, tanggal: a.tanggal, keterangan: a.keterangan } : { tanggal: F.hariIni(), jenis: 'Formatif' }) + '</form>' +
      '<div class="baris antara" style="margin:16px 0 8px"><b>Nilai siswa (0–100)</b><span class="baris">' + (tulis ? '<button class="btn kecil" id="isi-semua">' + ik('edit', 'k') + ' Isi semua…</button><button class="btn kecil" id="impor-n">' + ik('excel', 'k') + ' Impor Excel</button>' : '') + '<button class="btn kecil" id="unduh-n">' + ik('download', 'k') + ' Excel</button></span></div><div id="daftar-n" class="tabel-bungkus"><div class="tengah" style="padding:20px"><span class="putar"></span></div></div>',
      kaki: (a && tulis ? '<button class="btn merah" id="hapus-asm" style="margin-right:auto">' + ik('trash', 'k') + ' Hapus</button>' : '') + '<button class="btn" data-tutup>Tutup</button>' + (tulis ? '<button class="btn emas" id="simpan-asm">' + ik('check', 'k') + ' Simpan Nilai</button>' : '') });
    var f = $('#f-asm', m.el), roster = [];
    if (!tulis) $$('input,select', f).forEach(function (e) { e.disabled = true; });
    var gambarRoster = function () {
      var k = $('[name=pen]', f).value.split('|');
      $('#daftar-n', m.el).innerHTML = '<div class="tengah" style="padding:20px"><span class="putar"></span></div>';
      (a && !tulis ? Q('asesmen.detail', { id: a.id }) : Q('asesmen.roster', { id_kelas: k[0], id_mapel: k[1] })).then(function (r) {
        roster = r; if (a && !tulis) r.forEach(function (s) { nilai[s.NIS] = s.nilai; });
        $('#daftar-n', m.el).innerHTML = r.length ? '<table class="t"><thead><tr><th>No</th><th>NIS</th><th>Nama</th><th class="angka" style="width:120px">Nilai</th></tr></thead><tbody>' + r.map(function (s, i) { var v = nilai[s.NIS]; return '<tr><td>' + (i + 1) + '</td><td class="mono">' + esc(s.NIS) + '</td><td>' + esc(s.nama) + '</td><td class="angka">' + (tulis ? '<input class="masukan" type="number" min="0" max="100" step="0.5" style="width:100px;text-align:right" data-nis="' + esc(s.NIS) + '" value="' + (v == null ? '' : esc(v)) + '">' : '<b style="color:' + ASM.warnaNilai(v, a.kkm) + '">' + esc(v) + '</b>') + '</td></tr>'; }).join('') + '</tbody></table>' : kosong('Belum ada siswa.', 'users');
      }, function (er) { $('#daftar-n', m.el).innerHTML = kosong(er.message, 'alert'); });
    };
    gambarRoster(); $('[name=pen]', f).onchange = function () { nilai = {}; gambarRoster(); };
    var bacaNilai = function () { var o = {}; if (!tulis) return nilai; $$('[data-nis]', m.el).forEach(function (i) { if (i.value !== '') o[i.dataset.nis] = Number(i.value); }); return o; };
    $('#unduh-n', m.el).onclick = function () { var n = bacaNilai(); XLSX.unduh('Nilai ' + ($('[name=judul]', f).value || 'asesmen') + '.xlsx', [{ nama: 'Nilai', baris: [['NIS', 'Nama', 'Nilai']].concat(roster.map(function (s) { return [s.NIS, s.nama, n[s.NIS] == null ? '' : n[s.NIS]]; })) }]); };
    if (!tulis) return;
    $('#isi-semua', m.el).onclick = function () { UI.konfirmasi('Isi nilai yang masih kosong dengan:', { judul: 'Isi Semua', ok: 'Isi', input: { label: 'Nilai (0–100)', wajib: true } }).then(function (v) { if (v === false || v === '') return; $$('[data-nis]', m.el).forEach(function (i) { if (i.value === '') i.value = v; }); }); };
    $('#impor-n', m.el).onclick = function () {
      var inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.xlsx,.csv';
      inp.onchange = function () { XLSX.baca(inp.files[0]).then(function (baris) { var o = XLSX.keObjek(baris), n = 0; o.forEach(function (r) { var nis = String(r.NIS || r.nis || '').trim(), v = r.Nilai != null ? r.Nilai : r.nilai; var e = nis && $('[data-nis="' + nis + '"]', m.el); if (e && v !== '' && v != null) { e.value = v; n++; } }); UI.toast(n + ' nilai terisi dari berkas.', 'sukses'); }, UI.galat); };
      inp.click();
    };
    var hp = $('#hapus-asm', m.el); if (hp) hp.onclick = function () { UI.konfirmasi('Hapus penilaian <b>' + esc(a.judul) + '</b> beserta seluruh nilainya?', { bahaya: true, ok: 'Hapus' }).then(function (y) { if (y) TS('asesmen.hapus', { id: a.id }, ctx).then(function () { m.tutup(); UI.toast('Penilaian dihapus.', 'sukses'); Router.muatUlang(); }, UI.galat); }); };
    $('#simpan-asm', m.el).onclick = function () {
      if (!UI.cekWajib(f)) return; var d = UI.bacaForm(f), k = d.pen.split('|'), n = bacaNilai();
      if (!Object.keys(n).length) return UI.toast('Isi minimal satu nilai.', 'galat');
      UI.sibuk(this, TS('asesmen.simpan', { id: a ? a.id : undefined, id_kelas: k[0], id_mapel: k[1], jenis: d.jenis, judul: d.judul, tanggal: d.tanggal, keterangan: d.keterangan, nilai: n }, ctx)).then(function () { m.tutup(); UI.toast('Nilai tersimpan.', 'sukses'); Router.muatUlang(); }, function (er) { UI.tampilGalat(f, er); if (er.fields) Object.keys(er.fields).forEach(function (nis) { var e = $('[data-nis="' + nis + '"]', m.el); if (e) e.style.borderColor = 'var(--merah)'; }); });
    };
  }
};

/* =====================================================================
 * BANK SOAL
 * ===================================================================== */
var BankSoal = {
  mapelOpsi: function (pen) { var s = {}, o = []; ((pen && pen.penugasan) || []).forEach(function (p) { if (!s[p.id_mapel]) { s[p.id_mapel] = 1; o.push([p.id_mapel, p.mapel]); } }); return o.sort(function (a, b) { return a[1] < b[1] ? -1 : 1; }); },
  tampil: function (ctx, w, rows, pen) {
    var tulis = !!(ASM.tulis() && pen && pen.penugasan.length), mapel = {}; rows.forEach(function (r) { mapel[r.id_mapel] = 1; });
    w.innerHTML = infoPenugasan(pen) + '<div class="grid g4" style="margin-bottom:16px">' + kpi({ t: 'Soal Tersedia', n: rows.length, ikon: 'layers' }) + kpi({ t: 'Soal Saya', n: rows.filter(function (r) { return r.milik; }).length, ikon: 'user', warna: 'emas' }) +
      kpi({ t: 'Mata Pelajaran', n: Object.keys(mapel).length, ikon: 'book', warna: 'biru' }) + kpi({ t: 'Soal Uraian', n: rows.filter(function (r) { return r.tipe === 'ES'; }).length, k: 'dikoreksi guru', ikon: 'edit', warna: 'ungu' }) + '</div><div id="t-soal"></div>';
    var t = Tabel.buat($('#t-soal', w), {
      judul: 'Bank Soal', ikon: 'layers', data: rows, st: ctx.st.bank = ctx.st.bank || {}, ekspor: { nama: 'Bank Soal' }, urutAwal: ['dibuat', -1], cariJuga: ['topik', 'kunci', 'pembahasan'], pilih: tulis,
      kosong: tulis ? 'Belum ada soal. Tambahkan satu per satu atau impor dari Excel.' : 'Belum ada soal.',
      alat: tulis ? '<button class="btn kecil merah" data-aksi="hapus-pilih" hidden>' + ik('trash', 'k') + ' Hapus terpilih</button><button class="btn kecil" data-aksi="templat-soal">' + ik('download', 'k') + ' Templat</button><button class="btn kecil" data-aksi="impor-soal">' + ik('excel', 'k') + ' Impor</button><button class="btn emas kecil" data-aksi="soal-baru">' + ik('plus', 'k') + ' Soal</button>' : '',
      kolom: [
        { k: 'pertanyaan', label: 'Pertanyaan', fmt: function (v, r) { return '<div style="max-width:440px">' + (r.gambar_id ? ik('image', 'k') + ' ' : '') + '<b>' + esc(ASM.potong(v, 140)) + '</b><div class="mini redup">' + esc([r.topik, r.tingkat ? 'Kelas ' + r.tingkat : ''].filter(Boolean).join(' · ') || '—') + '</div></div>'; } },
        { k: '_mapel', label: 'Mapel' },
        { k: '_tipe', label: 'Tipe', fmt: function (v, r) { return lencana(v, r.tipe === 'ES' ? 'ungu' : 'biru'); } },
        { k: 'kesulitan', label: 'Kesulitan', fmt: function (v) { return lencana(v, v === 'Mudah' ? 'hijau' : v === 'Sukar' ? 'merah' : 'emas'); } },
        { k: 'bobot', label: 'Bobot', angka: true },
        { k: '_guru', label: 'Pembuat', fmt: function (v, r) { return r.milik ? (r.bagi === 'Y' ? lencana('Saya · dibagikan', 'hijau') : lencana('Saya · pribadi')) : '<span class="kecil">' + esc(v) + '</span>'; } }
      ],
      filter: [{ k: '_mapel', label: 'Mapel' }, { k: '_tipe', label: 'Tipe' }, { k: 'tingkat', label: 'Kelas' }, { k: 'kesulitan', label: 'Kesulitan' }],
      aksi: function (r) { return '<button class="tbl-ikon" title="Pratinjau" data-s="lihat" data-id="' + esc(r.id) + '">' + ik('eye') + '</button>' + (tulis ? '<button class="tbl-ikon" title="Salin menjadi soal baru" data-s="salin" data-id="' + esc(r.id) + '">' + ik('salin') + '</button>' : '') + (r.milik ? '<button class="tbl-ikon" title="Ubah" data-s="ubah" data-id="' + esc(r.id) + '">' + ik('edit') + '</button><button class="tbl-ikon" title="Hapus" style="color:var(--merah)" data-s="hapus" data-id="' + esc(r.id) + '">' + ik('trash') + '</button>' : ''); },
      klik: function (r) { BankSoal.lihat(r); },
      saatPilih: function (ids) { var b = $('[data-aksi="hapus-pilih"]', w); if (b) { b.hidden = !ids.length; b.innerHTML = ik('trash', 'k') + ' Hapus ' + ids.length + ' soal'; } }
    });
    var cari = function (id) { return rows.find(function (x) { return x.id === id; }); };
    ctx.on('click', '[data-s]', function (e, b) {
      var s = cari(b.dataset.id); if (!s) return;
      if (b.dataset.s === 'lihat') BankSoal.lihat(s);
      else if (b.dataset.s === 'salin') BankSoal.form(ctx, pen, s, { salin: true });
      else if (b.dataset.s === 'ubah') BankSoal.form(ctx, pen, s);
      else UI.konfirmasi('Hapus soal <b>' + esc(ASM.potong(s.pertanyaan, 80)) + '</b>? Soal juga dikeluarkan dari ujian yang belum dikerjakan.', { bahaya: true, ok: 'Hapus' }).then(function (y) { if (y) TS('soal.hapus', { id: s.id }, ctx).then(function () { UI.toast('Soal dihapus.', 'sukses'); Router.muatUlang(); }, UI.galat); });
    });
    ctx.aksi('soal-baru', function () { BankSoal.form(ctx, pen, null); });
    ctx.aksi('impor-soal', function () { BankSoal.impor(ctx, pen); });
    ctx.aksi('templat-soal', function () { BankSoal.templat(); });
    ctx.aksi('hapus-pilih', function () {
      var ids = t.terpilih().filter(function (id) { var s = cari(id); return s && s.milik; }); if (!ids.length) return UI.toast('Pilih soal milik Anda.', 'galat');
      UI.konfirmasi('Hapus <b>' + ids.length + ' soal</b> terpilih?', { bahaya: true, ok: 'Hapus' }).then(function (y) { if (y) TS('soal.hapus', { ids: ids }, ctx).then(function (h) { t.bersihkanPilihan(); UI.toast(h.dihapus + ' soal dihapus.', 'sukses'); Router.muatUlang(); }, UI.galat); });
    });
  },
  /* tampilan soal (dipakai pratinjau, lembar jawaban) */
  isiSoal: function (s, o) {
    o = o || {}; var kunci = String(s.kunci || ''), ks = kunci.split(','), jw = o.jawaban, h = '';
    h += '<div class="cbt-tanya">' + ASM.teks(s.pertanyaan) + '</div>' + (s.gambar_id ? '<img class="cbt-gambar" src="' + esc(Drive.gambar(s.gambar_id, 1000)) + '" alt="Gambar soal" loading="lazy">' : '');
    if (s.tipe === 'PG' || s.tipe === 'PGK') h += '<div class="cbt-opsi baca">' + (s.opsi || []).map(function (t, i) {
      var k = ASM.HURUF[i], benar = ks.indexOf(k) >= 0, pilih = o.tinjau && (Array.isArray(jw) ? jw.indexOf(k) >= 0 : jw === k);
      return '<div class="cbt-pil' + (benar && o.kunci !== false ? ' kunci' : '') + (pilih ? ' on' + (benar ? '' : ' salah') : '') + '"><span class="h">' + k + '</span><span>' + ASM.teks(t) + '</span>' + (benar && o.kunci !== false ? '<span class="tanda">' + ik('check', 'k') + '</span>' : '') + '</div>';
    }).join('') + '</div>';
    else if (s.tipe === 'BS') h += '<div class="cbt-opsi baca bs">' + [['B', 'Benar'], ['S', 'Salah']].map(function (x) { var benar = kunci === x[0], pilih = o.tinjau && jw === x[0]; return '<div class="cbt-pil' + (benar && o.kunci !== false ? ' kunci' : '') + (pilih ? ' on' + (benar ? '' : ' salah') : '') + '"><span class="h">' + x[0] + '</span><span>' + x[1] + '</span></div>'; }).join('') + '</div>';
    else if (o.tinjau) h += '<div class="jawab-siswa"><div class="mini redup">Jawaban siswa</div>' + (jw ? ASM.teks(jw) : '<i class="redup">(tidak dijawab)</i>') + '</div>';
    if ((s.tipe === 'IS' || s.tipe === 'ES') && kunci && o.kunci !== false) h += '<div class="info hijau" style="margin-top:10px">' + ik('key') + '<span><b>' + (s.tipe === 'IS' ? 'Jawaban benar: ' : 'Rubrik / kunci: ') + '</b>' + ASM.teks(s.tipe === 'IS' ? kunci.split('|').join(' / ') : kunci) + '</span></div>';
    if (s.pembahasan && o.pembahasan !== false) h += '<details class="pembahasan"><summary>' + ik('bulb', 'k') + ' Pembahasan</summary><div>' + ASM.teks(s.pembahasan) + '</div></details>';
    return h;
  },
  lihat: function (s) {
    UI.modal({ judul: 'Pratinjau Soal', isi: '<div class="baris" style="margin-bottom:12px">' + lencana(ASM.TIPE[s.tipe] || s.tipe, 'biru') + lencana(s.kesulitan, s.kesulitan === 'Mudah' ? 'hijau' : s.kesulitan === 'Sukar' ? 'merah' : 'emas') + lencana('Bobot ' + s.bobot) + '<span class="mini redup">' + esc([s._mapel, s.tingkat ? 'Kelas ' + s.tingkat : '', s.topik].filter(Boolean).join(' · ')) + '</span></div>' + BankSoal.isiSoal(s), kaki: '<button class="btn" data-tutup>Tutup</button>' });
  },
  /* o: { salin, setelah(row), id_mapel } */
  form: function (ctx, pen, s, o) {
    o = o || {}; var mapel = BankSoal.mapelOpsi(pen), ubah = s && !o.salin;
    s = s || {}; var st = { tipe: s.tipe || 'PG', opsi: (s.opsi && s.opsi.length ? s.opsi.slice() : ['', '', '', '']), kunci: s.kunci || '' };
    var m = UI.modal({ judul: o.salin ? 'Salin Soal' : ubah ? 'Ubah Soal' : 'Soal Baru', lebar: 'lebar', isi: '<form id="f-soal" novalidate>' + UI.form([
      { k: 'id_mapel', label: 'Mata pelajaran', tipe: 'pilih', wajib: true, opsi: mapel, kosong: mapel.length > 1 ? '— Pilih —' : false },
      { k: 'tingkat', label: 'Kelas (tingkat)', tipe: 'pilih', opsi: ['X', 'XI', 'XII'], kosong: '— Semua —' },
      { k: 'tipe', label: 'Tipe soal', tipe: 'pilih', kosong: false, opsi: Object.keys(ASM.TIPE).map(function (k) { return [k, ASM.TIPE[k]]; }) },
      { k: 'kesulitan', label: 'Tingkat kesulitan', tipe: 'pilih', kosong: false, opsi: ['Mudah', 'Sedang', 'Sukar'] },
      { k: 'topik', label: 'Topik / materi', ph: 'Mis. Fungsi kuadrat' },
      { k: 'bobot', label: 'Bobot (skor maksimal)', tipe: 'angka', min: 0.5, max: 100, langkah: 0.5, bantu: 'Pilihan ganda biasanya 1, uraian 4–10.' },
      { k: 'pertanyaan', label: 'Pertanyaan', tipe: 'area', wajib: true, baris: 4 },
      { k: '_gambar', label: 'Gambar pendukung (opsional)', tipe: 'berkas', terima: 'image/*', ph: 'Klik atau seret gambar (otomatis dikompres)' },
      { k: 'jawab', tipe: 'html', html: '<div class="bidang" data-k="kunci"><label>Jawaban & kunci <span class="wajib">*</span></label><div id="soal-jawab"></div><div class="galat"></div></div>' },
      { k: 'pembahasan', label: 'Pembahasan (dilihat guru saat meninjau jawaban)', tipe: 'area', baris: 3 },
      { k: 'bagi', label: 'Berbagi', tipe: 'centang', teks: 'Bagikan ke guru lain yang mengampu mapel ini' }
    ], { id_mapel: s.id_mapel || o.id_mapel || (mapel.length === 1 ? mapel[0][0] : ''), tingkat: s.tingkat, tipe: st.tipe, kesulitan: s.kesulitan || 'Sedang', topik: s.topik, bobot: s.bobot || '', pertanyaan: s.pertanyaan, _gambar: s.gambar_id || '', pembahasan: s.pembahasan, bagi: s.bagi || 'Y' }) +
      (s.gambar_id ? '<label class="centang" style="margin-top:8px"><input type="checkbox" id="hapus-gbr"> Hapus gambar yang tersimpan</label>' : '') + '</form>',
      kaki: '<button class="btn" data-tutup type="button">Batal</button><button class="btn emas" id="simpan-soal">' + ik('check', 'k') + ' Simpan Soal</button>' });
    var frm = $('#f-soal', m.el), jawab = $('#soal-jawab', m.el); UI.pasangBerkas(frm, { maksPx: 1400 });
    if (ubah) $('[name=id_mapel]', frm).disabled = true;
    var ambilOpsi = function () { var a = $$('[data-opsi]', jawab); if (a.length) st.opsi = a.map(function (i) { return i.value; }); var k = $$('[data-kunci]:checked', jawab).map(function (i) { return i.value; }); if (st.tipe === 'PG' || st.tipe === 'PGK' || st.tipe === 'BS') st.kunci = k.join(','); var t = $('[data-kunci-teks]', jawab); if (t) st.kunci = t.value; };
    var gambar = function () {
      var t = st.tipe, ks = String(st.kunci).split(','), h = '';
      if (t === 'PG' || t === 'PGK') {
        h = '<div class="mini redup" style="margin-bottom:8px">' + (t === 'PG' ? 'Tandai <b>satu</b> jawaban benar dengan memilih hurufnya.' : 'Tandai <b>semua</b> jawaban benar. Nilai sebagian diberikan bila siswa memilih sebagian.') + '</div>' +
          st.opsi.map(function (v, i) { var k = ASM.HURUF[i]; return '<div class="opsi-baris"><label class="opsi-kunci" title="Tandai sebagai jawaban benar"><input type="' + (t === 'PG' ? 'radio' : 'checkbox') + '" name="_kp" data-kunci value="' + k + '"' + (ks.indexOf(k) >= 0 ? ' checked' : '') + '><span>' + k + '</span></label><input class="masukan" data-opsi="' + i + '" value="' + esc(v) + '" placeholder="Pilihan ' + k + '">' + (st.opsi.length > 2 ? '<button type="button" class="tbl-ikon" data-hapus-opsi="' + i + '" title="Hapus pilihan">' + ik('x') + '</button>' : '') + '</div>'; }).join('') +
          (st.opsi.length < 8 ? '<button type="button" class="btn kecil" id="tambah-opsi">' + ik('plus', 'k') + ' Tambah pilihan</button>' : '');
      } else if (t === 'BS') h = '<div class="baris">' + [['B', 'Benar'], ['S', 'Salah']].map(function (x) { return '<label class="opsi-kunci lebar"><input type="radio" name="_kp" data-kunci value="' + x[0] + '"' + (st.kunci === x[0] ? ' checked' : '') + '><span>' + x[1] + '</span></label>'; }).join('') + '</div><div class="mini redup" style="margin-top:6px">Pilih pernyataan di atas benar atau salah.</div>';
      else if (t === 'IS') h = '<input class="masukan" data-kunci-teks value="' + esc(st.kunci) + '" placeholder="Mis. 5|lima"><div class="mini redup" style="margin-top:6px">Pisahkan jawaban alternatif dengan tanda <b>|</b>. Huruf besar/kecil, spasi, dan titik di akhir diabaikan; 2,5 dianggap sama dengan 2.5.</div>';
      else h = '<textarea class="masukan" data-kunci-teks rows="3" placeholder="Rubrik penilaian / poin-poin jawaban (tidak terlihat siswa)">' + esc(st.kunci) + '</textarea><div class="mini redup" style="margin-top:6px">Uraian dinilai guru setelah siswa mengumpulkan (menu Ujian CBT → Hasil → Koreksi).</div>';
      jawab.innerHTML = h;
      var b = $('#tambah-opsi', jawab); if (b) b.onclick = function () { ambilOpsi(); st.opsi.push(''); gambar(); $$('[data-opsi]', jawab).pop().focus(); };
      $$('[data-hapus-opsi]', jawab).forEach(function (x) { x.onclick = function () { ambilOpsi(); var i = +x.dataset.hapusOpsi, hapusK = ASM.HURUF[i]; st.opsi.splice(i, 1); st.kunci = String(st.kunci).split(',').filter(function (k) { return k && k !== hapusK; }).map(function (k) { var j = ASM.HURUF.indexOf(k); return j > i ? ASM.HURUF[j - 1] : k; }).join(','); gambar(); }; });
    };
    gambar();
    $('[name=tipe]', frm).onchange = function () {
      ambilOpsi(); var lama = st.tipe; st.tipe = this.value;
      if ((lama === 'PG' || lama === 'PGK') !== (st.tipe === 'PG' || st.tipe === 'PGK') || lama === 'BS' || st.tipe === 'BS') st.kunci = '';
      else if (st.tipe === 'PG') st.kunci = String(st.kunci).split(',')[0] || '';
      var bb = $('[name=bobot]', frm); if (!bb.value) bb.placeholder = st.tipe === 'ES' ? '5' : '1';
      gambar();
    };
    $('#simpan-soal', m.el).onclick = function () {
      if (!UI.cekWajib(frm)) return; ambilOpsi();
      var d = UI.bacaForm(frm); delete d._kp; delete d.jawab;
      var row = { id: ubah ? s.id : undefined, id_mapel: ubah ? s.id_mapel : d.id_mapel, tingkat: d.tingkat, tipe: d.tipe, kesulitan: d.kesulitan, topik: d.topik, bobot: d.bobot || (d.tipe === 'ES' ? 5 : 1), pertanyaan: d.pertanyaan, pembahasan: d.pembahasan, bagi: d.bagi,
        opsi: d.tipe === 'PG' || d.tipe === 'PGK' ? st.opsi : [], kunci: st.kunci, _gambar: d._gambar && d._gambar.data ? d._gambar : undefined, hapusGambar: !!($('#hapus-gbr', m.el) || {}).checked, salinDari: o.salin ? s.id : undefined };
      if (!row.id_mapel) return UI.tampilGalat(frm, { message: 'Pilih mata pelajaran.', fields: { id_mapel: 'Wajib' } });
      UI.sibuk(this, TS('soal.simpan', { row: row }, ctx)).then(function (r) {
        m.tutup(); UI.toast(ubah ? 'Soal diperbarui.' : 'Soal ditambahkan ke bank soal.', 'sukses');
        if (o.setelah) o.setelah(r); else Router.muatUlang();
      }, function (er) { UI.tampilGalat(frm, er); });
    };
    return m;
  },
  templat: function () {
    XLSX.unduh('Templat Bank Soal', [{ nama: 'Soal', baris: [
      ['Tipe', 'Pertanyaan', 'A', 'B', 'C', 'D', 'E', 'Kunci', 'Bobot', 'Topik', 'Tingkat', 'Kesulitan', 'Pembahasan'],
      ['PG', 'Hasil dari 2 + 3 × 4 adalah …', '20', '14', '24', '11', '9', 'B', 1, 'Operasi hitung', 'X', 'Mudah', 'Kalikan dahulu: 3 × 4 = 12, lalu 2 + 12 = 14.'],
      ['PGK', 'Manakah yang termasuk bilangan prima?', '2', '4', '5', '9', '', 'A,C', 2, 'Bilangan', 'X', 'Sedang', '2 dan 5 hanya habis dibagi 1 dan dirinya sendiri.'],
      ['BS', 'Akar kuadrat dari 49 adalah 7.', '', '', '', '', '', 'B', 1, 'Akar', 'X', 'Mudah', ''],
      ['IS', 'Nilai x dari 2x = 10 adalah …', '', '', '', '', '', '5|lima', 1, 'Persamaan linear', 'X', 'Mudah', ''],
      ['ES', 'Jelaskan langkah menyelesaikan x² − 5x + 6 = 0 dengan pemfaktoran!', '', '', '', '', '', 'Faktor (x−2)(x−3) (2); akar x=2 atau x=3 (2); penjelasan runtut (1)', 5, 'Persamaan kuadrat', 'X', 'Sedang', '']] },
    { nama: 'Petunjuk', baris: [['PETUNJUK PENGISIAN'],
      ['Tipe: PG = pilihan ganda, PGK = PG kompleks (jawaban benar lebih dari satu), BS = Benar/Salah, IS = isian singkat, ES = uraian.'],
      ['Pilihan jawaban di kolom A sampai H (PG/PGK minimal 2, berurutan, tanpa yang kosong di tengah). Kolom pilihan boleh dihapus/ditambah sampai H.'],
      ['Kunci: PG = satu huruf (B) · PGK = huruf dipisah koma (A,C) · BS = B atau S · IS = jawaban benar, alternatif dipisah | (5|lima) · ES = rubrik (boleh kosong).'],
      ['Bobot = skor maksimal soal (PG umumnya 1, uraian 4–10). Kesulitan: Mudah / Sedang / Sukar. Tingkat: X / XI / XII.'],
      ['Maksimal 300 soal sekali impor. Baris yang salah dilewati dan dilaporkan nomor barisnya.']] }]);
  },
  impor: function (ctx, pen) {
    var mapel = BankSoal.mapelOpsi(pen);
    UI.formModal({ judul: 'Impor Soal dari Excel', tombol: 'Impor', sukses: false,
      atas: '<div class="info" style="margin-bottom:14px">' + ik('info') + '<span>Gunakan <a href="#" id="unduh-templat">templat Excel</a> agar kolomnya sesuai. Satu baris = satu soal. Soal yang diimpor menjadi milik Anda.</span></div>',
      bidang: [{ k: 'id_mapel', label: 'Mata pelajaran', tipe: 'pilih', wajib: true, opsi: mapel, kosong: mapel.length > 1 ? '— Pilih —' : false },
        { k: 'tingkat', label: 'Kelas (bila kolom Tingkat kosong)', tipe: 'pilih', opsi: ['X', 'XI', 'XII'], kosong: '— Semua —' },
        { k: 'bagi', label: 'Berbagi', tipe: 'centang', teks: 'Bagikan ke guru lain yang mengampu mapel ini', nilai: 'Y' },
        { k: 'f', tipe: 'html', html: '<div class="bidang"><label for="berkas-soal">Berkas Excel (.xlsx / .csv) <span class="wajib">*</span></label><input type="file" id="berkas-soal" accept=".xlsx,.xls,.csv" class="masukan"></div>' }],
      saatBuka: function (m) { $('#unduh-templat', m.el).onclick = function (e) { e.preventDefault(); BankSoal.templat(); }; },
      simpan: function (d, m) {
        var f = $('#berkas-soal', m.el).files[0]; if (!f) throw new ApiError('VALIDATION', 'Pilih berkas Excel terlebih dahulu.');
        return XLSX.baca(f).then(function (baris) {
          var rows = XLSX.keObjek(baris);
          if (!rows.length) throw new ApiError('VALIDATION', 'Berkas kosong. Gunakan templat yang disediakan.');
          if (rows.length > 300) throw new ApiError('VALIDATION', 'Maksimal 300 soal sekali impor (berkas berisi ' + rows.length + ' baris).');
          return TS('soal.impor', { id_mapel: d.id_mapel, tingkat: d.tingkat, bagi: d.bagi, rows: rows }, ctx);
        });
      },
      setelah: function (h) {
        UI.toast(h.masuk + ' soal berhasil diimpor.', h.masuk ? 'sukses' : 'galat'); Router.muatUlang();
        if (h.galat.length) UI.modal({ judul: h.galat.length + ' baris dilewati', isi: '<div class="tabel-bungkus"><table class="t"><thead><tr><th>Baris</th><th>Masalah</th></tr></thead><tbody>' + h.galat.map(function (g) { return '<tr><td>' + g.baris + '</td><td>' + esc(g.pesan) + '</td></tr>'; }).join('') + '</tbody></table></div>', kaki: '<button class="btn" data-tutup>Tutup</button>' });
      } });
  }
};

/* =====================================================================
 * UJIAN CBT — sisi guru / pimpinan
 * ===================================================================== */
var CBTGuru = {
  warnaFase: { 'Draf': '', 'Akan Datang': 'emas', 'Berlangsung': 'biru', 'Berakhir': 'hijau' },
  daftar: function (ctx, w, rows, pen) {
    var tulis = !!(ASM.tulis() && pen && pen.penugasan.length), tunggu = rows.reduce(function (a, r) { return a + (r.milik ? r.menunggu || 0 : 0); }, 0), rr = rows.filter(function (r) { return r.selesaiN; }).map(function (r) { return r.rata; });
    w.innerHTML = infoPenugasan(pen) + '<div class="grid g4" style="margin-bottom:16px">' + kpi({ t: 'Sedang Berlangsung', n: rows.filter(function (r) { return r.fase === 'Berlangsung'; }).length, ikon: 'monitor', warna: 'biru' }) + kpi({ t: 'Akan Datang', n: rows.filter(function (r) { return r.fase === 'Akan Datang'; }).length, ikon: 'calendar', warna: 'emas' }) +
      kpi({ t: 'Perlu Dikoreksi', n: tunggu, k: 'lembar jawaban uraian', ikon: 'edit', warna: tunggu ? 'merah' : 'ungu' }) + kpi({ t: 'Rata-rata Nilai', n: rr.length ? Math.round(rr.reduce(function (a, b) { return a + b; }, 0) / rr.length * 10) / 10 : '–', k: rr.length + ' ujian bernilai', ikon: 'award' }) + '</div><div id="t-cbt"></div>';
    Tabel.buat($('#t-cbt', w), {
      judul: 'Ujian CBT', ikon: 'monitor', data: rows, st: ctx.st.cbt = ctx.st.cbt || {}, urutAwal: ['mulai', -1], ekspor: { nama: 'Daftar Ujian CBT' },
      kosong: tulis ? 'Belum ada ujian. Klik "Ujian Baru", lalu pilih soal dari Bank Soal.' : 'Belum ada ujian CBT.',
      alat: tulis ? '<button class="btn emas kecil" data-aksi="cbt-baru">' + ik('plus', 'k') + ' Ujian Baru</button>' : '',
      kolom: [
        { k: 'judul', label: 'Ujian', fmt: function (v, r) { return '<b>' + esc(v) + '</b><div class="mini redup">' + esc(r._mapel + ' · ' + r.jenis + ' · ' + r.jumlahSoal + ' soal · ' + r.durasi + ' menit') + '</div>'; } },
        { k: '_kelas', label: 'Kelas' },
        { k: 'mulai', label: 'Jadwal', fmt: function (v, r) { return F.tglJam(v) + '<div class="mini redup">s.d. ' + F.tglJam(r.selesai) + '</div>'; } },
        { k: 'fase', label: 'Status', fmt: function (v, r) { return lencana(v, CBTGuru.warnaFase[v]) + (r.terbit ? ' ' + lencana('Nilai terkirim', 'hijau') : '') + (r.token ? '<div class="mini redup" style="margin-top:4px">Token <b class="mono">' + esc(r.token) + '</b></div>' : ''); } },
        { k: 'selesaiN', label: 'Mengumpulkan', fmt: function (v, r) { return '<div style="min-width:110px">' + v + '/' + r.peserta + Grafik.progres(r.peserta ? v / r.peserta * 100 : 0, ' ') + (r.menunggu ? '<div class="mini" style="color:var(--merah)">' + r.menunggu + ' perlu dikoreksi</div>' : '') + '</div>'; }, ekspor: function (r) { return r.selesaiN + '/' + r.peserta; } },
        { k: 'rata', label: 'Rata-rata', angka: true, fmt: function (v, r) { return r.selesaiN ? '<b style="color:' + ASM.warnaNilai(v, r.kkm) + '">' + v + '</b>' : '–'; } },
        Sesi.punya('GR') ? null : { k: '_guru', label: 'Guru' }
      ],
      filter: [{ k: '_mapel', label: 'Mapel' }, { k: 'fase', label: 'Status' }, { k: 'jenis', label: 'Jenis' }],
      aksi: function (r) { return '<button class="btn kecil" data-hasil="' + esc(r.id) + '">' + ik('chart', 'k') + ' Hasil</button>' + (r.milik ? '<button class="tbl-ikon" title="Ubah ujian" data-ubah-cbt="' + esc(r.id) + '">' + ik('edit') + '</button>' : ''); },
      klik: function (r) { ASM.ke({ tab: 'cbt', id: r.id }); }
    });
    ctx.on('click', '[data-hasil]', function (e, b) { ASM.ke({ tab: 'cbt', id: b.dataset.hasil }); });
    ctx.on('click', '[data-ubah-cbt]', function (e, b) { CBTGuru.ubah(ctx, b.dataset.ubahCbt, pen); });
    ctx.aksi('cbt-baru', function () { CBTGuru.form(ctx, pen, null); });
  },
  ubah: function (ctx, id, pen) {
    var lanjut = function (p) { return Q('cbt.detail', { id: id }).then(function (d) { CBTGuru.form(ctx, p, d); }, UI.galat); };
    return pen ? lanjut(pen) : Q('kbm.penugasan', {}).then(lanjut, UI.galat);
  },
  token: function () { var h = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = ''; for (var i = 0; i < 6; i++) s += h[Math.floor(Math.random() * h.length)]; return s; },
  form: function (ctx, pen, det) {
    var uj = det ? det.ujian : null, terkunci = !!(uj && uj.adaJawaban), mapel = BankSoal.mapelOpsi(pen), hari = F.hariIni();
    var pilihan = uj ? uj.soal.slice() : [], kelasPilih = uj ? String(uj.kelas).split(',') : [], bank = [], bankMapel = '';
    var nilai = uj ? { judul: uj.judul, id_mapel: uj.id_mapel, jenis: uj.jenis, mulai: String(uj.mulai).slice(0, 10), mulai_jam: String(uj.mulai).slice(11, 16), selesai: String(uj.selesai).slice(0, 10), selesai_jam: String(uj.selesai).slice(11, 16), durasi: uj.durasi, kkm: uj.kkm, token: uj.token, acak_soal: uj.acak_soal, acak_opsi: uj.acak_opsi, tampil_nilai: uj.tampil_nilai, petunjuk: uj.petunjuk, status: uj.status }
      : { jenis: 'Formatif', id_mapel: mapel.length === 1 ? mapel[0][0] : '', mulai: hari, mulai_jam: '07:30', selesai: hari, selesai_jam: '15:00', durasi: 60, acak_soal: 'Y', acak_opsi: 'Y', tampil_nilai: 'N', status: 'Draf', anti_curang: 'Y', layar_penuh: 'Y', batas_langgar: 3, tindakan_langgar: 'Kunci' };
    if (uj) Object.assign(nilai, { anti_curang: uj.anti_curang || 'Y', layar_penuh: uj.layar_penuh || 'N', batas_langgar: uj.batas_langgar || 3, tindakan_langgar: uj.tindakan_langgar || 'Catat' });
    var m = UI.modal({ judul: uj ? 'Ubah Ujian CBT' : 'Ujian CBT Baru', lebar: 'lebar', isi: '<form id="f-cbt" novalidate>' + UI.form([
      { k: 'judul', label: 'Judul ujian', wajib: true, penuh: true, ph: 'Mis. Penilaian Harian Bab 2 – Fungsi Kuadrat' },
      { k: 'id_mapel', label: 'Mata pelajaran', tipe: 'pilih', wajib: true, opsi: mapel, kosong: mapel.length > 1 ? '— Pilih —' : false },
      { k: 'jenis', label: 'Jenis penilaian', tipe: 'pilih', kosong: false, opsi: ASM.JENIS },
      { k: 'kelas', tipe: 'html', html: '<div class="bidang" data-k="kelas"><label>Kelas peserta <span class="wajib">*</span></label><div id="cbt-kelas" class="baris"></div><div class="galat"></div></div>' },
      { k: 'mulai', label: 'Dibuka tanggal', tipe: 'tanggal', wajib: true }, { k: 'mulai_jam', label: 'Pukul (WIB)', tipe: 'jam', wajib: true },
      { k: 'selesai', label: 'Ditutup tanggal', tipe: 'tanggal', wajib: true }, { k: 'selesai_jam', label: 'Pukul (WIB)', tipe: 'jam', wajib: true },
      { k: 'durasi', label: 'Durasi pengerjaan (menit)', tipe: 'angka', min: 5, max: 600, wajib: true, bantu: 'Dihitung sejak siswa menekan Mulai.' },
      { k: 'kkm', label: 'KKM', tipe: 'angka', min: 0, max: 100, ph: 'Ikuti KKM mapel' },
      { k: 'token', label: 'Token ujian (opsional)', ph: 'Kosongkan bila tanpa token', bantu: '<a href="#" id="acak-token">Buat token acak</a> · diberikan pengawas saat ujian dimulai.' },
      { k: 'status', label: 'Status', tipe: 'pilih', kosong: false, opsi: [['Draf', 'Draf (belum terlihat siswa)'], ['Terbit', 'Terbit (terlihat siswa sesuai jadwal)'], ['Selesai', 'Selesai (ditutup)']] },
      { k: 'acak_soal', label: 'Pengacakan', tipe: 'centang', teks: 'Acak urutan soal per siswa' }, { k: 'acak_opsi', label: '\u00a0', tipe: 'centang', teks: 'Acak urutan pilihan jawaban' },
      { k: 'tampil_nilai', label: 'Nilai untuk siswa', tipe: 'centang', teks: 'Tampilkan nilai langsung setelah siswa mengumpulkan', penuh: true },
      { k: 'h_aman', tipe: 'html', html: '<div class="form-subjudul">' + ik('shieldCheck', 'k') + ' <b>Pengaman ujian (anti-mencontek)</b><small>Keluar halaman, membuka aplikasi/menu lain, layar terbagi, salin-tempel, dan tangkapan layar dicatat serta membunyikan alarm keras di perangkat siswa.</small></div>' },
      { k: 'anti_curang', label: 'Pengaman', tipe: 'centang', teks: 'Aktifkan anti-mencontek + alarm suara' }, { k: 'layar_penuh', label: '\u00a0', tipe: 'centang', teks: 'Wajib layar penuh (laptop & Android)' },
      { k: 'batas_langgar', label: 'Batas pelanggaran', tipe: 'angka', min: 1, max: 20, bantu: 'Jumlah pelanggaran sebelum tindakan dijalankan.' },
      { k: 'tindakan_langgar', label: 'Bila batas tercapai', tipe: 'pilih', kosong: false, opsi: [['Kunci', 'Kunci ujian (dibuka pengawas)'], ['Kumpulkan', 'Kumpulkan jawaban otomatis'], ['Catat', 'Hanya catat & bunyikan alarm']] },
      { k: 'petunjuk', label: 'Petunjuk untuk siswa', tipe: 'area', baris: 2, ph: 'Mis. Kerjakan dengan jujur. Gunakan kertas coretan bila perlu.' },
      { k: 'soal', tipe: 'html', html: '<div class="bidang" data-k="soal"><label>Soal ujian</label><div id="cbt-pilih-soal"></div><div class="galat"></div></div>' }
    ], nilai) + '</form>',
      kaki: (uj && uj.milik && !terkunci ? '<button class="btn merah" id="hapus-cbt" style="margin-right:auto" type="button">' + ik('trash', 'k') + ' Hapus</button>' : '') + '<button class="btn" data-tutup type="button">Batal</button><button class="btn emas" id="simpan-cbt">' + ik('check', 'k') + ' Simpan Ujian</button>' });
    var frm = $('#f-cbt', m.el), wKelas = $('#cbt-kelas', m.el), wSoal = $('#cbt-pilih-soal', m.el), cari = '', saringT = '';
    if (uj) $('[name=id_mapel]', frm).disabled = true;
    $('#acak-token', m.el).onclick = function (e) { e.preventDefault(); $('[name=token]', frm).value = CBTGuru.token(); };
    var gambarKelas = function () {
      var idm = $('[name=id_mapel]', frm).value, kls = (pen.penugasan || []).filter(function (p) { return p.id_mapel === idm; });
      var seen = {}; kls = kls.filter(function (p) { if (seen[p.id_kelas]) return false; seen[p.id_kelas] = 1; return true; });
      if (uj) kelasPilih.forEach(function (k) { if (!seen[k]) kls.push({ id_kelas: k, kelas: k }); });
      wKelas.innerHTML = kls.length ? kls.map(function (p) { return '<label class="chip-cek"><input type="checkbox" value="' + esc(p.id_kelas) + '"' + (kelasPilih.indexOf(p.id_kelas) >= 0 ? ' checked' : '') + '><span>' + esc(p.kelas) + '</span></label>'; }).join('') : '<span class="mini redup">' + (idm ? 'Tidak ada kelas untuk mapel ini.' : 'Pilih mata pelajaran dulu.') + '</span>';
      $$('input', wKelas).forEach(function (c) { c.onchange = function () { kelasPilih = $$('input:checked', wKelas).map(function (x) { return x.value; }); }; });
    };
    var bobotTotal = function () { var peta = {}; bank.forEach(function (s) { peta[s.id] = s; }); return pilihan.reduce(function (a, id) { return a + (+(peta[id] || {}).bobot || 0); }, 0); };
    var gambarSoal = function () {
      if (!bankMapel) { wSoal.innerHTML = '<div class="mini redup">Pilih mata pelajaran untuk menampilkan bank soal.</div>'; return; }
      var tingkat = {}; bank.forEach(function (s) { if (s.tingkat) tingkat[s.tingkat] = 1; });
      var tampil = bank.filter(function (s) { return (!saringT || s.tingkat === saringT) && (!cari || (s.pertanyaan + ' ' + s.topik).toLowerCase().indexOf(cari) >= 0); });
      var info = terkunci ? '<div class="info emas" style="margin-bottom:10px">' + ik('lock') + '<span>Sudah ada siswa yang mengumpulkan, sehingga daftar soal dikunci.</span></div>' : '';
      wSoal.innerHTML = info + '<div class="pilih-soal-alat"><div class="cari">' + ik('search', 'k') + '<input class="masukan" id="cari-soal" placeholder="Cari soal / topik…" value="' + esc(cari) + '"></div>' +
        '<select class="masukan" id="saring-tingkat" style="width:auto"><option value="">Semua kelas</option>' + Object.keys(tingkat).sort().map(function (t) { return '<option' + (t === saringT ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join('') + '</select>' +
        (terkunci ? '' : '<button type="button" class="btn kecil" id="pilih-tampil">Pilih semua yang tampil</button><button type="button" class="btn kecil" id="soal-baru-cbt">' + ik('plus', 'k') + ' Soal baru</button>') + '</div>' +
        '<div class="pilih-soal-ringkas"><b>' + pilihan.length + '</b> soal dipilih · total bobot <b>' + bobotTotal() + '</b>' + (pilihan.length ? ' · <a href="#" id="kosongkan-soal">kosongkan</a>' : '') + '</div>' +
        '<div class="pilih-soal">' + (tampil.length ? tampil.map(function (s) {
          var i = pilihan.indexOf(s.id);
          return '<label class="pilih-soal-item' + (i >= 0 ? ' on' : '') + '"><input type="checkbox" data-sid="' + esc(s.id) + '"' + (i >= 0 ? ' checked' : '') + (terkunci ? ' disabled' : '') + '><span class="urut">' + (i >= 0 ? i + 1 : '') + '</span><span class="isi"><b>' + esc(ASM.potong(s.pertanyaan, 160)) + '</b><small>' + esc([ASM.TIPE[s.tipe], 'bobot ' + s.bobot, s.kesulitan, s.tingkat ? 'Kelas ' + s.tingkat : '', s.topik, s.milik ? '' : s._guru].filter(Boolean).join(' · ')) + '</small></span><button type="button" class="tbl-ikon" data-lihat="' + esc(s.id) + '" title="Pratinjau">' + ik('eye') + '</button></label>';
        }).join('') : kosong(bank.length ? 'Tidak ada soal yang cocok.' : 'Bank soal mapel ini masih kosong. Klik "Soal baru" atau isi melalui tab Bank Soal.', 'layers')) + '</div>' +
        '<div class="mini redup" style="margin-top:6px">Urutan soal mengikuti urutan dicentang. Aktifkan "Acak urutan soal" agar setiap siswa mendapat urutan berbeda.</div>';
      var ci = $('#cari-soal', wSoal); ci.oninput = debounce(function () { cari = ci.value.toLowerCase().trim(); gambarSoal(); var c2 = $('#cari-soal', wSoal); c2.focus(); c2.setSelectionRange(c2.value.length, c2.value.length); }, 250);
      $('#saring-tingkat', wSoal).onchange = function () { saringT = this.value; gambarSoal(); };
      $$('[data-sid]', wSoal).forEach(function (c) { c.onchange = function () { var id = c.dataset.sid, i = pilihan.indexOf(id); if (c.checked && i < 0) pilihan.push(id); else if (!c.checked && i >= 0) pilihan.splice(i, 1); gambarSoal(); }; });
      $$('[data-lihat]', wSoal).forEach(function (b) { b.onclick = function (e) { e.preventDefault(); BankSoal.lihat(bank.find(function (s) { return s.id === b.dataset.lihat; })); }; });
      var pt = $('#pilih-tampil', wSoal); if (pt) pt.onclick = function () { tampil.forEach(function (s) { if (pilihan.indexOf(s.id) < 0) pilihan.push(s.id); }); gambarSoal(); };
      var kk = $('#kosongkan-soal', wSoal); if (kk) kk.onclick = function (e) { e.preventDefault(); if (!terkunci) { pilihan = []; gambarSoal(); } };
      var sb = $('#soal-baru-cbt', wSoal); if (sb) sb.onclick = function () { BankSoal.form(ctx, pen, null, { id_mapel: bankMapel, setelah: function (row) { pilihan.push(row.id); muatBank(true); } }); };
    };
    var muatBank = function (paksa) {
      var idm = $('[name=id_mapel]', frm).value; bankMapel = idm;
      if (!idm) { bank = []; return gambarSoal(); }
      wSoal.innerHTML = '<div class="tengah" style="padding:16px"><span class="putar"></span></div>';
      Q('soal.list', { id_mapel: idm }, paksa ? { paksa: true } : {}).then(function (r) { if (bankMapel !== idm) return; bank = r; gambarSoal(); }, function (er) { wSoal.innerHTML = kosong(er.message, 'alert'); });
    };
    gambarKelas(); muatBank();
    $('[name=id_mapel]', frm).onchange = function () { kelasPilih = []; pilihan = []; gambarKelas(); muatBank(); };
    var hp = $('#hapus-cbt', m.el); if (hp) hp.onclick = function () { UI.konfirmasi('Hapus ujian <b>' + esc(uj.judul) + '</b>?', { bahaya: true, ok: 'Hapus' }).then(function (y) { if (y) TS('cbt.hapus', { id: uj.id }, ctx).then(function () { m.tutup(); UI.toast('Ujian dihapus.', 'sukses'); ASM.ke({ tab: 'cbt' }); Router.muatUlang(); }, UI.galat); }); };
    $('#simpan-cbt', m.el).onclick = function () {
      if (!UI.cekWajib(frm)) return; var d = UI.bacaForm(frm);
      if (!kelasPilih.length) return UI.tampilGalat(frm, { message: 'Pilih minimal satu kelas peserta.', fields: { kelas: 'Pilih kelas' } });
      if (d.status !== 'Draf' && !pilihan.length) return UI.tampilGalat(frm, { message: 'Pilih minimal satu soal sebelum ujian diterbitkan, atau simpan sebagai Draf.', fields: { soal: 'Belum ada soal' } });
      var row = { id: uj ? uj.id : undefined, judul: d.judul, id_mapel: uj ? uj.id_mapel : d.id_mapel, kelas: kelasPilih.join(','), jenis: d.jenis, mulai: d.mulai + ' ' + d.mulai_jam, selesai: d.selesai + ' ' + d.selesai_jam,
        durasi: d.durasi, kkm: d.kkm, token: d.token, acak_soal: d.acak_soal, acak_opsi: d.acak_opsi, tampil_nilai: d.tampil_nilai, petunjuk: d.petunjuk, status: d.status, soal: pilihan,
        anti_curang: d.anti_curang, layar_penuh: d.layar_penuh, batas_langgar: d.batas_langgar, tindakan_langgar: d.tindakan_langgar };
      UI.sibuk(this, TS('cbt.simpan', { row: row }, ctx)).then(function (r) {
        m.tutup(); UI.toast(r.status === 'Draf' ? 'Ujian disimpan sebagai draf.' : 'Ujian diterbitkan. Siswa dapat mengerjakan sesuai jadwal.', 'sukses');
        if (!uj) ASM.ke({ tab: 'cbt', id: r.id }); else Router.muatUlang();
      }, function (er) { UI.tampilGalat(frm, er); });
    };
  },
  /* ---------- hasil ujian: peserta, analisis butir, sebaran ---------- */
  hasil: function (ctx, w, h) {
    var u = h.ujian, s = h.stat, sub = ctx.st.subHasil || (u.fase === 'Berlangsung' ? 'pantau' : 'peserta'), milik = u.milik;
    var tombol = milik ? [
      '<button class="btn kecil" data-aksi="ubah-uj">' + ik('edit', 'k') + ' Ubah</button>',
      u.status === 'Draf' ? '<button class="btn kecil hijau" data-aksi="status" data-v="Terbit">' + ik('send', 'k') + ' Terbitkan ujian</button>' : u.status === 'Terbit' ? '<button class="btn kecil" data-aksi="status" data-v="Selesai">' + ik('lock', 'k') + ' Tutup ujian</button>' : '<button class="btn kecil" data-aksi="status" data-v="Terbit">' + ik('refresh', 'k') + ' Buka kembali</button>',
      s.selesai ? '<button class="btn kecil emas" data-aksi="terbit-nilai">' + ik('award', 'k') + (u.terbit ? ' Perbarui nilai di Penilaian' : ' Kirim nilai ke Penilaian') + '</button>' : ''].join('') : '';
    w.innerHTML = '<div class="kartu hasil-kepala"><div class="baris antara" style="align-items:flex-start"><div style="min-width:0"><a href="#/asesmen?tab=cbt" class="kecil">' + ik('chevL', 'k') + ' Semua ujian</a><h2 style="margin:6px 0 4px">' + esc(u.judul) + '</h2>' +
      '<div class="redup kecil">' + esc(u._mapel + ' · ' + u.jenis + ' · Kelas ' + u._kelas) + ' · ' + F.tglJam(u.mulai) + ' – ' + F.tglJam(u.selesai) + ' · ' + u.durasi + ' menit · KKM ' + u.kkm + '</div></div>' +
      '<div class="baris">' + lencana(u.fase, CBTGuru.warnaFase[u.fase]) + (u.terbit ? lencana('Nilai terkirim', 'hijau') : '') + (u.token ? '<span class="lencana ungu">Token&nbsp;<b class="mono">' + esc(u.token) + '</b></span>' : '') + '</div></div>' +
      '<div class="baris" style="margin-top:14px">' + tombol + '<button class="btn kecil" data-aksi="unduh-hasil">' + ik('excel', 'k') + ' Excel</button><button class="btn kecil" data-aksi="cetak-hasil">' + ik('print', 'k') + ' Cetak</button></div></div>' +
      '<div class="grid g4" style="margin:16px 0">' + kpi({ t: 'Mengumpulkan', n: s.selesai + '<small>/' + s.peserta + '</small>', k: s.belum + ' siswa belum', ikon: 'users' }) +
      kpi({ t: 'Rata-rata', n: s.selesai ? s.rata : '–', k: s.selesai ? 'terendah ' + s.min + ' · tertinggi ' + s.maks : 'belum ada nilai', ikon: 'award', warna: 'emas' }) +
      kpi({ t: 'Tuntas KKM', n: s.selesai ? Math.round(s.tuntas / s.selesai * 100) + '%' : '–', k: s.tuntas + ' dari ' + s.selesai + ' siswa', ikon: 'checkCircle', warna: 'biru' }) +
      kpi({ t: 'Perlu Dikoreksi', n: s.menunggu, k: 'soal uraian', ikon: 'edit', warna: s.menunggu ? 'merah' : 'ungu' }) + '</div>' +
      ASM.subTab([['pantau', 'Pantau Langsung', 'shieldCheck'], ['peserta', 'Peserta', 'users', s.selesai + '/' + s.peserta], ['butir', 'Analisis Butir Soal', 'list'], ['sebaran', 'Sebaran Nilai', 'chart']], sub) + '<div id="hasil-isi"></div>';
    var isi = $('#hasil-isi', w);
    var gambar = function () {
      $$('[data-aksi="sub"]', w).forEach(function (b) { b.classList.toggle('on', b.dataset.v === sub); });
      clearInterval(CBTGuru._tPantau);
      if (sub === 'pantau') return CBTGuru.pantau(ctx, isi, h);
      if (sub === 'butir') return CBTGuru.butir(isi, h);
      if (sub === 'sebaran') { isi.innerHTML = '<div class="grid g84">' + kartu('Sebaran Nilai', s.selesai ? Grafik.batang(h.distribusi.map(function (d, i) { return { l: d.l, v: d.v, w: i === 0 ? '#c5221f' : i === 1 ? '#F2A81D' : 'var(--grafik-1)' }; }), { tinggi: 230 }) : kosong('Belum ada siswa yang mengumpulkan.', 'chart'), { ikon: 'chart' }) + kartu('Ketuntasan', Grafik.donat([{ l: 'Tuntas', v: s.tuntas, w: '#1e7a4c' }, { l: 'Belum tuntas', v: s.selesai - s.tuntas, w: '#c5221f' }, { l: 'Belum mengerjakan', v: s.belum, w: '#9aa8a1' }], { tengah: s.peserta, sub: 'peserta' }), { ikon: 'target' }) + '</div>'; return; }
      CBTGuru.peserta(ctx, isi, h);
    };
    ctx.aksi('sub', function (d) { sub = ctx.st.subHasil = d.v; gambar(); });
    gambar();
    var perluDinilai = h.peserta.filter(function (p) { return p.status === 'Perlu Dinilai'; }).map(function (p) { return p.NIS; });
    ctx.on('click', '[data-jwb]', function (e, b) { CBTGuru.jawaban(ctx, u, b.dataset.jwb, perluDinilai); });
    ctx.aksi('koreksi-mulai', function () { CBTGuru.jawaban(ctx, u, perluDinilai[0], perluDinilai); });
    ctx.on('click', '[data-reset]', function (e, b) {
      var p = h.peserta.find(function (x) { return x.NIS === b.dataset.reset; });
      UI.konfirmasi('Reset jawaban <b>' + esc(p.nama) + '</b>? Lembar jawaban ditandai "Direset" dan siswa dapat mengerjakan ulang selama ujian masih dibuka.', { bahaya: true, ok: 'Reset' }).then(function (y) { if (y) TS('cbt.reset', { id: u.id, NIS: p.NIS }, ctx).then(function () { UI.toast('Peserta direset.', 'sukses'); Router.muatUlang(); }, UI.galat); });
    });
    ctx.on('click', '[data-buka-kunci]', function (e, b) {
      var nm = b.dataset.nama;
      UI.konfirmasi('Buka kunci ujian <b>' + esc(nm) + '</b>? Siswa mendapat satu kesempatan lagi; pelanggaran berikutnya mengunci kembali.', { ok: 'Buka kunci' }).then(function (y) {
        if (y) T('cbt.bukaKunci', { id: u.id, NIS: b.dataset.bukaKunci }).then(function () { UI.toast('Kunci ' + nm + ' dibuka. Siswa dapat melanjutkan dalam beberapa detik.', 'sukses'); if (sub === 'pantau') CBTGuru.pantau(ctx, isi, h, true); }, UI.galat);
      });
    });
    ctx.aksi('ubah-uj', function () { CBTGuru.ubah(ctx, u.id); });
    ctx.aksi('status', function (d) {
      var pesan = { Terbit: 'Terbitkan ujian? Siswa dapat mengerjakan sesuai jadwal.', Selesai: 'Tutup ujian sekarang? Siswa yang belum mengumpulkan tidak dapat mengerjakan lagi.' }[d.v];
      UI.konfirmasi(pesan, { ok: d.v === 'Selesai' ? 'Tutup ujian' : 'Terbitkan' }).then(function (y) { if (y) TS('cbt.status', { id: u.id, status: d.v }, ctx).then(function () { UI.toast('Status ujian diperbarui.', 'sukses'); Router.muatUlang(); }, UI.galat); });
    });
    ctx.aksi('terbit-nilai', function () {
      var kirim = function (paksa) { return TS('cbt.terbitkan', { id: u.id, paksa: paksa }, ctx).then(function (r) { UI.toast('Nilai terkirim ke menu Penilaian (' + r.kelas + ' kelas). Orang tua dapat melihatnya di laporan perkembangan.', 'sukses'); Router.muatUlang(); }, UI.galat); };
      UI.konfirmasi('Nilai CBT akan dicatat sebagai penilaian <b>' + esc(u.jenis) + '</b> di menu Penilaian dan muncul di laporan orang tua. Koreksi berikutnya ikut memperbarui nilai tersebut.' + (s.menunggu ? '<div class="info merah" style="margin-top:10px">' + ik('alert') + '<span>' + s.menunggu + ' lembar jawaban masih punya uraian yang belum dinilai (dihitung 0 sementara).</span></div>' : ''), { judul: 'Kirim Nilai', ok: s.menunggu ? 'Tetap kirim' : 'Kirim nilai' }).then(function (y) { if (y) kirim(!!s.menunggu); });
    });
    ctx.aksi('unduh-hasil', function () {
      XLSX.unduh('Hasil ' + u.judul, [{ nama: 'Peserta', baris: [['NIS', 'Nama', 'Kelas', 'Status', 'Nilai', 'Ketuntasan', 'Pelanggaran', 'Mulai', 'Selesai', 'Catatan']].concat(h.peserta.map(function (p) { return [p.NIS, p.nama, p.kelas, p.status, p.nilai, p.tuntas, p.pelanggaran, p.mulai, p.selesai, p.catatan]; })) },
        { nama: 'Analisis Butir', baris: [['No', 'Tipe', 'Soal', 'Kunci', 'Bobot', 'Tingkat kesukaran (p)', 'Kategori', 'Daya beda (D)', 'Kategori', 'Tidak dijawab', 'Saran']].concat(h.butir.map(function (b) { return [b.no, b.tipe, b.pertanyaan, b.kunci, b.bobot, b.p == null ? '' : b.p, b.kesukaran, b.d == null ? '' : b.d, b.daya, b.kosong, b.saran]; })) }]);
    });
    ctx.aksi('cetak-hasil', function () { Cetak.tabel('Hasil Ujian CBT · ' + u.judul, ['NIS', 'Nama', 'Kelas', 'Status', 'Nilai', 'Ketuntasan'], h.peserta.map(function (p) { return [p.NIS, p.nama, p.kelas, p.status, p.nilai, p.tuntas]; }), u._mapel + ' · ' + u.jenis + ' · rata-rata ' + s.rata + ' · KKM ' + u.kkm + '.'); });
  },
  peserta: function (ctx, el, h) {
    var u = h.ujian, perluDinilai = h.peserta.filter(function (p) { return p.status === 'Perlu Dinilai'; }).map(function (p) { return p.NIS; });
    el.innerHTML = (perluDinilai.length && u.milik ? '<div class="info emas" style="margin-bottom:12px">' + ik('edit') + '<span><b>' + perluDinilai.length + ' lembar jawaban</b> berisi soal uraian yang menunggu nilai Anda. <a href="#" data-aksi="koreksi-mulai">Mulai koreksi</a></span></div>' : '') + '<div id="t-peserta"></div>';
    Tabel.buat($('#t-peserta', el), {
      judul: 'Peserta', ikon: 'users', data: h.peserta, kunci: 'NIS', st: ctx.st.peserta = ctx.st.peserta || {}, urutAwal: ['nama', 1], ekspor: { nama: 'Peserta ' + u.judul },
      kolom: [{ k: 'nama', label: 'Nama', fmt: function (v, r) { return '<b>' + esc(v) + '</b><div class="mini redup">' + esc(r.NIS) + '</div>'; } }, { k: 'kelas', label: 'Kelas' },
        { k: 'status', label: 'Status', fmt: function (v) { return lencana(v, v === 'Selesai' ? 'hijau' : v === 'Perlu Dinilai' ? 'emas' : ''); } },
        { k: 'nilai', label: 'Nilai', angka: true, fmt: function (v, r) { return r.status === 'Belum' ? '–' : '<b style="color:' + ASM.warnaNilai(v, u.kkm) + '">' + v + '</b>' + (r.status === 'Perlu Dinilai' ? '<div class="mini redup">sementara</div>' : ''); } },
        { k: 'pelanggaran', label: 'Pelanggaran', angka: true, fmt: function (v) { return v ? '<span style="color:var(--merah)">' + ik('alert', 'k') + ' ' + v + '×</span>' : v === 0 ? '0' : '–'; } },
        { k: 'selesai', label: 'Dikumpulkan', fmt: function (v, r) { return v ? F.tglJam(v) + (r.catatan ? '<div class="mini redup">' + esc(r.catatan) + '</div>' : '') : '–'; } }],
      filter: [{ k: 'kelas', label: 'Kelas' }, { k: 'status', label: 'Status' }, { k: 'tuntas', label: 'Ketuntasan' }],
      aksi: function (r) { return r.status === 'Belum' ? '' : '<button class="btn kecil" data-jwb="' + esc(r.NIS) + '">' + ik(r.status === 'Perlu Dinilai' && u.milik ? 'edit' : 'eye', 'k') + (r.status === 'Perlu Dinilai' && u.milik ? ' Koreksi' : ' Jawaban') + '</button>' + (u.milik ? '<button class="tbl-ikon" title="Reset: siswa boleh mengulang" data-reset="' + esc(r.NIS) + '">' + ik('refresh') + '</button>' : ''); },
      klik: function (r) { if (r.status !== 'Belum') CBTGuru.jawaban(ctx, u, r.NIS, perluDinilai); }
    });
  },
  /* ---------- pantau langsung: status peserta, pelanggaran, buka kunci (segar tiap 8 detik) ---------- */
  pantau: function (ctx, el, h, diam) {
    var u = h.ujian, isi = el;
    if (!diam) isi.innerHTML = '<div class="tengah" style="padding:30px"><span class="putar"></span></div>';
    var gambar = function (d) {
      if (ctx.basi() || !isi.isConnected) return;
      var g = d.pengaman, st = d.stat, lama = CBTGuru._pantauLama || {}, baru = {};
      d.peserta.forEach(function (p) { baru[p.NIS] = p.pelanggaran; });
      if (CBTGuru._pantauId === u.id) {
        var naik = d.peserta.filter(function (p) { return p.pelanggaran > (lama[p.NIS] || 0) && p.status !== 'Selesai'; });
        if (naik.length) { var dd = Suara.info(); Suara.ucap(naik.length > 2 ? naik.length + ' siswa melakukan pelanggaran.' : naik.map(function (p) { return p.nama.split(' ').slice(0, 2).join(' ') + (p.status === 'Terkunci' ? ', terkunci.' : ', ' + ((p.terakhir && p.terakhir.label) || 'melanggar') + '.'); }).join(' '), { tunda: dd, antre: true }); }
      }
      CBTGuru._pantauLama = baru; CBTGuru._pantauId = u.id;
      var lalu = function (t) { if (!t) return '–'; var dtk = Math.max(0, Math.round((d.sekarang - t) / 1000)); return dtk < 60 ? dtk + ' dtk lalu' : Math.round(dtk / 60) + ' mnt lalu'; };
      var warna = { 'Mengerjakan': 'biru', 'Terkunci': 'merah', 'Selesai': 'hijau', 'Belum mulai': '' };
      isi.innerHTML = '<div class="info ' + (g.aktif ? 'hijau' : 'emas') + '" style="margin-bottom:12px">' + ik(g.aktif ? 'shieldCheck' : 'alert') + '<span>' + (g.aktif ? '<b>Pengaman aktif</b> · batas ' + g.batas + ' pelanggaran → ' + ({ Kunci: 'ujian dikunci', Kumpulkan: 'dikumpulkan otomatis', Catat: 'hanya dicatat' })[g.tindakan] + (g.penuh ? ' · wajib layar penuh' : '') : 'Pengaman anti-mencontek <b>tidak aktif</b> untuk ujian ini. Pelanggaran tetap dihitung tanpa alarm.') + ' · diperbarui otomatis tiap 8 detik.</span></div>' +
        '<div class="grid g4" style="margin-bottom:14px">' + kpi({ t: 'Mengerjakan', n: st.mengerjakan, ikon: 'monitor', warna: 'biru' }) + kpi({ t: 'Terkunci', n: st.terkunci, k: st.terkunci ? 'menunggu dibuka pengawas' : 'tidak ada', ikon: 'lock', warna: st.terkunci ? 'merah' : 'ungu' }) +
        kpi({ t: 'Total Pelanggaran', n: st.pelanggaran, ikon: 'alert', warna: st.pelanggaran ? 'emas' : 'hijau' }) + kpi({ t: 'Belum Mulai', n: st.belum, k: st.selesai + ' sudah mengumpulkan', ikon: 'users' }) + '</div><div id="t-pantau"></div>';
      Tabel.buat($('#t-pantau', isi), {
        judul: 'Pantauan Peserta', ikon: 'shieldCheck', data: d.peserta, kunci: 'NIS', st: ctx.st.pantau = ctx.st.pantau || {}, urutAwal: ['pelanggaran', -1], perHalaman: 50,
        kolom: [{ k: 'nama', label: 'Nama', fmt: function (v, r) { return '<b>' + esc(v) + '</b><div class="mini redup">' + esc(r.NIS + ' · ' + r.kelas) + '</div>'; } },
          { k: 'status', label: 'Status', fmt: function (v) { return lencana(v, warna[v]); } },
          { k: 'pelanggaran', label: 'Pelanggaran', angka: true, fmt: function (v, r) {
            if (!v) return '<span class="redup">0</span>';
            var rk = Object.keys(r.ringkas || {}).map(function (j) { return esc(d.label[j] || j) + ' ' + r.ringkas[j] + '×'; }).join(' · ');
            return '<b style="color:var(--merah)">' + v + (r.batas ? ' / ' + r.batas : '') + '</b>' + (rk ? '<div class="mini redup">' + rk + '</div>' : ''); } },
          { k: 'terakhir', label: 'Terakhir', fmt: function (v) { return v ? esc(v.label) + '<div class="mini redup">' + new Date(v.t).toTimeString().slice(0, 8) + '</div>' : '–'; }, ekspor: function (r) { return r.terakhir ? r.terakhir.label : ''; } },
          { k: 'jawab', label: 'Terjawab', angka: true, fmt: function (v, r) { return r.status === 'Selesai' ? '<b>' + r.nilai + '</b><div class="mini redup">nilai</div>' : r.status === 'Belum mulai' ? '–' : (v || 0) + '/' + d.soal; } },
          { k: 'sisa', label: 'Sisa waktu', fmt: function (v, r) { return r.status === 'Mengerjakan' || r.status === 'Terkunci' ? CBT.fmt(v) : '–'; } },
          { k: 'sinkron', label: 'Sinkron', fmt: function (v, r) { return r.status === 'Mengerjakan' || r.status === 'Terkunci' ? lalu(v) : '–'; } }],
        filter: [{ k: 'status', label: 'Status' }, { k: 'kelas', label: 'Kelas' }],
        aksi: function (r) { return r.status === 'Terkunci' ? '<button class="btn kecil merah" data-buka-kunci="' + esc(r.NIS) + '" data-nama="' + esc(r.nama) + '">' + ik('key', 'k') + ' Buka kunci</button>' : ''; }
      });
    };
    var muat = function () { return Q('cbt.pantau', { id: u.id }, { paksa: true }).then(gambar, function (er) { if (!diam && isi.isConnected) isi.innerHTML = kartu('', kosong(er.message, 'alert')); }); };
    clearInterval(CBTGuru._tPantau);
    CBTGuru._tPantau = setInterval(function () { if (ctx.basi() || !isi.isConnected) return clearInterval(CBTGuru._tPantau); if (!document.hidden) { diam = true; muat(); } }, 8000);
    return muat();
  },
  butir: function (el, h) {
    if (!h.stat.selesai) { el.innerHTML = kartu('', kosong('Analisis butir tersedia setelah ada siswa yang mengumpulkan.', 'list')); return; }
    var hit = function (re) { return h.butir.filter(function (b) { return re.test(b.saran); }).length; };
    var sebaran = function (b) {
      if (!b.sebaran) return '<span class="mini redup">' + (b.tipe === 'ES' ? 'uraian' : 'isian') + '</span>';
      var k = String(b.kunci).split(','), huruf = b.tipe === 'BS' ? ['B', 'S'] : ASM.HURUF.slice(0, (b.opsi || []).length).split(''), tot = h.stat.selesai || 1;
      return '<div class="sebaran">' + huruf.map(function (x) { var n = b.sebaran[x] || 0; return '<span class="' + (k.indexOf(x) >= 0 ? 'kunci' : '') + '" title="' + x + ': ' + n + ' siswa"><i style="height:' + Math.max(4, Math.round(n / tot * 36)) + 'px"></i>' + x + '</span>'; }).join('') + '</div>';
    };
    el.innerHTML = '<div class="grid g4" style="margin-bottom:14px">' + kpi({ t: 'Layak Dipakai', n: hit(/Layak/), ikon: 'checkCircle' }) + kpi({ t: 'Perlu Direvisi', n: hit(/revisi|mudah/i), ikon: 'edit', warna: 'emas' }) + kpi({ t: 'Cek Kunci', n: hit(/kunci/i), ikon: 'key', warna: 'merah' }) + kpi({ t: 'Belum Ada Data', n: hit(/Belum/), ikon: 'info', warna: 'ungu' }) + '</div>' +
      '<details class="kartu cara-baca" style="margin-bottom:14px"><summary>' + ik('tanya', 'k') + ' Cara membaca analisis butir</summary><ul><li><b>Tingkat kesukaran (p)</b> = proporsi skor yang diperoleh siswa (0–1). p ≥ 0,70 mudah · 0,30–0,69 sedang · &lt; 0,30 sukar.</li><li><b>Daya beda (D)</b> = selisih p antara 27% siswa nilai tertinggi dan 27% terendah (dihitung bila ≥ 6 peserta). D ≥ 0,40 sangat baik · 0,30 baik · 0,20 cukup · &lt; 0,20 kurang · negatif berarti siswa pandai justru salah — periksa kunci.</li><li><b>Sebaran</b> menunjukkan berapa siswa memilih tiap opsi; kolom hijau adalah kunci. Pengecoh yang tidak dipilih siapa pun sebaiknya diganti.</li></ul></details><div id="t-butir"></div>';
    Tabel.buat($('#t-butir', el), {
      judul: 'Analisis Butir Soal', ikon: 'list', data: h.butir, kunci: 'id', urutAwal: ['no', 1], ekspor: { nama: 'Analisis Butir ' + h.ujian.judul }, perHalaman: 50,
      kolom: [{ k: 'no', label: 'No', angka: true }, { k: 'pertanyaan', label: 'Soal', fmt: function (v, r) { return '<div style="max-width:360px">' + esc(ASM.potong(v, 120)) + '<div class="mini redup">' + esc(ASM.TIPE[r.tipe] || r.tipe) + ' · kunci ' + esc(ASM.potong(r.kunci, 30) || '—') + '</div></div>'; } },
        { k: 'p', label: 'Kesukaran', fmt: function (v, r) { return v == null ? '–' : '<b>' + String(v).replace('.', ',') + '</b> ' + lencana(r.kesukaran, r.kesukaran === 'Mudah' ? 'hijau' : r.kesukaran === 'Sukar' ? 'merah' : 'emas'); }, ekspor: function (r) { return r.p; } },
        { k: 'd', label: 'Daya beda', fmt: function (v, r) { return v == null ? '<span class="mini redup">–</span>' : '<b>' + String(v).replace('.', ',') + '</b> ' + lencana(r.daya, v >= 0.3 ? 'hijau' : v >= 0.2 ? 'emas' : 'merah'); }, ekspor: function (r) { return r.d; } },
        { k: 'sebaran', label: 'Sebaran jawaban', cari: false, fmt: function (v, r) { return sebaran(r); }, ekspor: function (r) { return r.sebaran ? JSON.stringify(r.sebaran) : ''; } },
        { k: 'kosong', label: 'Tak dijawab', angka: true },
        { k: 'saran', label: 'Saran', fmt: function (v) { return lencana(v, /Layak/.test(v) ? 'hijau' : /kunci/i.test(v) ? 'merah' : /Belum/.test(v) ? '' : 'emas'); } }],
      filter: [{ k: 'saran', label: 'Saran' }, { k: 'kesukaran', label: 'Kesukaran' }]
    });
  },
  /* lembar jawaban + koreksi uraian/isian; daftar = NIS yang perlu dinilai (untuk "Simpan & berikutnya") */
  jawaban: function (ctx, u, nis, daftar) {
    var m = UI.modal({ judul: 'Lembar Jawaban', lebar: 'lebar', isi: '<div class="tengah" style="padding:30px"><span class="putar"></span></div>', kaki: '<button class="btn" data-tutup>Tutup</button>' });
    Q('cbt.jawaban', { id: u.id, NIS: nis }).then(function (j) {
      var bisa = j.milik, ada = j.soal.some(function (s) { return s.tipe === 'ES' || s.tipe === 'IS'; }), sisa = (daftar || []).filter(function (x) { return x !== nis; });
      var benar = 0; j.soal.forEach(function (s) { if (s.skor != null && +s.skor >= s.bobot) benar++; });
      m.isi.innerHTML = '<div class="lembar-kepala"><div><h3 style="margin:0">' + esc(j.siswa.nama) + '</h3><div class="mini redup">' + esc(j.siswa.NIS + ' · ' + j.siswa.kelas) + ' · mulai ' + F.tglJam(j.mulai) + ' · kumpul ' + F.tglJam(j.selesai) + '</div>' +
        (j.pelanggaran ? '<div class="mini" style="color:var(--merah);margin-top:4px">' + ik('alert', 'k') + ' Pelanggaran ' + j.pelanggaran + '×' + ((j.rincian || []).length ? ': ' + j.rincian.map(function (x) { return esc((j.label || {})[x[0]] || x[0]) + ' (' + new Date(x[1]).toTimeString().slice(0, 8) + ')'; }).join(' · ') : '') + '</div>' : '') + (j.catatan ? '<div class="mini redup">' + esc(j.catatan) + '</div>' : '') + '</div>' +
        '<div class="lembar-nilai"><b id="nilai-jwb">' + j.nilai + '</b><span>' + lencana(j.status, j.status === 'Selesai' ? 'hijau' : 'emas') + '</span><small>' + benar + '/' + j.soal.length + ' soal skor penuh</small></div></div>' +
        j.soal.map(function (s) {
          var kls = s.skor == null ? 'tunda' : +s.skor >= s.bobot ? 'benar' : +s.skor > 0 ? 'sebagian' : 'salah', edit = bisa && (s.tipe === 'ES' || s.tipe === 'IS');
          return '<div class="tinjau ' + kls + '"><div class="baris antara tinjau-kepala"><b>Soal ' + s.no + '</b><span class="baris">' + lencana(ASM.TIPE[s.tipe], 'biru') +
            (edit ? '<label class="skor-input">Skor <input type="number" class="masukan" min="0" max="' + s.bobot + '" step="0.5" data-skor="' + esc(s.id) + '" value="' + (s.skor == null ? '' : s.skor) + '" placeholder="0–' + s.bobot + '"> / ' + s.bobot + '</label>' : '<b>' + (s.skor == null ? '–' : s.skor) + ' / ' + s.bobot + '</b>') + '</span></div>' +
            BankSoal.isiSoal(s, { tinjau: true, jawaban: s.jawaban }) + '</div>';
        }).join('') +
        (bisa ? '<div class="bidang" style="margin-top:14px"><label for="catatan-jwb">Catatan untuk lembar ini (opsional)</label><textarea id="catatan-jwb" class="masukan" rows="2">' + esc(j.catatan) + '</textarea></div>' : '');
      if (bisa && ada) {
        $('.modal-kaki', m.el).innerHTML = '<button class="btn" data-tutup>Tutup</button>' + (sisa.length ? '<button class="btn" id="simpan-lanjut">' + ik('arrowR', 'k') + ' Simpan & berikutnya (' + sisa.length + ')</button>' : '') + '<button class="btn emas" id="simpan-jwb">' + ik('check', 'k') + ' Simpan nilai</button>';
        var simpan = function (btn, lanjut) {
          var skor = {}, salah = false;
          $$('[data-skor]', m.el).forEach(function (i) { if (i.value === '') return; var v = +i.value, mx = +i.max; if (v < 0 || v > mx) { i.style.borderColor = 'var(--merah)'; salah = true; } else skor[i.dataset.skor] = v; });
          if (salah) return UI.toast('Skor harus di antara 0 dan bobot soal.', 'galat');
          UI.sibuk(btn, TS('cbt.nilaiEsai', { id: u.id, NIS: nis, skor: skor, catatan: $('#catatan-jwb', m.el).value }, ctx)).then(function (r) {
            UI.toast('Nilai ' + j.siswa.nama + ': ' + r.nilai + (r.menunggu ? ' (masih ada uraian kosong)' : ''), 'sukses'); m.tutup(); Router.muatUlang();
            if (lanjut && sisa.length) CBTGuru.jawaban(ctx, u, sisa[0], sisa);
          }, UI.galat);
        };
        $('#simpan-jwb', m.el).onclick = function () { simpan(this, false); };
        var sl = $('#simpan-lanjut', m.el); if (sl) sl.onclick = function () { simpan(this, true); };
      }
    }, function (er) { m.isi.innerHTML = kosong(er.message, 'alert'); });
  }
};

/* =====================================================================
 * UJIAN CBT — sisi siswa (daftar ujian + layar ujian) & orang tua
 * ===================================================================== */
var CBT = {
  akar: null,
  el: function (sel) { return (CBT.akar && CBT.akar.querySelector(sel)) || document.querySelector(sel); },
  diLayar: function () { return !!(CBT.akar && CBT.akar.isConnected && CBT.akar.querySelector('#cbt-layar')); },
  s: null, data: {}, jam: null,
  kunciLokal: function (id) { return 'cbt_' + Sesi.uid + '_' + id; },
  lokal: function (id) { try { return JSON.parse(localStorage.getItem(CBT.kunciLokal(id)) || 'null'); } catch (e) { return null; } },
  daftar: function (ctx, w, rows) {
    var sw = Sesi.punya('SW');
    if (!rows.length) { w.innerHTML = kartu('', kosong(sw ? 'Belum ada ujian CBT untuk kelasmu.' : 'Belum ada ujian CBT untuk ananda.', 'monitor')); return; }
    var aktif = rows.filter(function (r) { return !r.sudah && r.fase === 'Berlangsung'; }), datang = rows.filter(function (r) { return !r.sudah && r.fase === 'Akan Datang'; }), selesai = rows.filter(function (r) { return r.sudah || r.fase === 'Berakhir'; });
    var kartuUj = function (r) {
      var lanjut = r.dikerjakan || !!CBT.lokal(r.id), tombol = '';
      if (sw && r.fase === 'Berlangsung') tombol = '<button class="btn ' + (lanjut ? 'hijau' : 'emas') + ' blok" data-mulai="' + esc(r.id) + '">' + ik('play', 'k') + (lanjut ? ' Lanjutkan Ujian' : ' Mulai Ujian') + '</button>';
      else if (r.fase === 'Akan Datang') tombol = '<div class="info emas">' + ik('clock') + '<span>Dibuka ' + F.tglJam(r.mulai) + ' WIB</span></div>';
      return '<div class="kartu cbt-kartu' + (r.fase === 'Berlangsung' ? ' aktif' : '') + '"><div class="baris antara">' + lencana(r.fase, CBTGuru.warnaFase[r.fase]) + '<span class="mini redup">' + esc(r._mapel) + '</span></div>' +
        '<h3>' + esc(r.judul) + '</h3>' + (!sw ? '<div class="kecil">' + ik('user', 'k') + ' ' + esc(r._nama) + '</div>' : '') +
        '<div class="cbt-meta"><span>' + ik('calendar', 'k') + F.tglJam(r.mulai) + ' – ' + F.tglJam(r.selesai) + '</span><span>' + ik('timer', 'k') + r.durasi + ' menit</span><span>' + ik('list', 'k') + r.jumlahSoal + ' soal</span>' + (r.perluToken ? '<span>' + ik('key', 'k') + 'Pakai token</span>' : '') + '</div>' + tombol + '</div>';
    };
    w.innerHTML = (aktif.length ? '<h3 class="judul-bagian">' + ik('timer') + ' Sedang Berlangsung</h3><div class="grid g3 cbt-grid">' + aktif.map(kartuUj).join('') + '</div>' : '') +
      (datang.length ? '<h3 class="judul-bagian">' + ik('calendar') + ' Akan Datang</h3><div class="grid g3 cbt-grid">' + datang.map(kartuUj).join('') + '</div>' : '') +
      (selesai.length ? '<h3 class="judul-bagian">' + ik('checkCircle') + ' Riwayat & Hasil</h3><div id="t-riwayat-cbt"></div>' : '');
    if (selesai.length) Tabel.buat($('#t-riwayat-cbt', w), {
      data: selesai, kunci: 'id', st: ctx.st.rcbt = ctx.st.rcbt || {}, urutAwal: ['mulai', -1], cari: false,
      kolom: [{ k: 'judul', label: 'Ujian', fmt: function (v, r) { return '<b>' + esc(v) + '</b><div class="mini redup">' + esc(r._mapel + ' · ' + r.jenis) + '</div>'; } }, !sw && (Sesi.me.anak || []).length > 1 ? { k: '_nama', label: 'Anak' } : null, { k: 'mulai', label: 'Tanggal', fmt: F.tgl },
        { k: 'nilai', label: 'Nilai', angka: true, fmt: function (v, r) { return !r.sudah ? lencana('Tidak mengerjakan', 'merah') : r.nilai == null ? '<span class="mini redup">Diumumkan guru</span>' : '<b style="color:' + ASM.warnaNilai(v, r.kkm) + ';font-size:16px">' + v + '</b>' + (r.menunggu ? '<div class="mini redup">uraian sedang dikoreksi</div>' : ''); }, ekspor: function (r) { return r.nilai; } },
        { k: 'kkm', label: 'KKM', angka: true }, { k: 'sudah', label: 'Keterangan', fmt: function (v, r) { return !v ? '–' : r.nilai == null ? lencana('Terkumpul', 'hijau') : +r.nilai >= +r.kkm ? lencana('Tuntas') : lencana('Belum tuntas', 'merah'); } }]
    });
    ctx.on('click', '[data-mulai]', function (e, b) { CBT.konfirmasi(rows.find(function (r) { return r.id === b.dataset.mulai; })); });
  },
  konfirmasi: function (r) {
    if (r.dikerjakan || CBT.lokal(r.id)) return Router.ke('asesmen', { ujian: r.id });
    var g = r.pengaman || {}, aman = !!g.aktif;
    var aturan = aman ? '<li><b>Pengaman anti-mencontek aktif.</b> Keluar dari halaman, membuka aplikasi/menu lain, layar terbagi, menyalin/menempel, dan tangkapan layar <b>tercatat</b> dan membunyikan <b>alarm keras</b>.</li>' +
      '<li>Batas pelanggaran <b>' + g.batas + ' kali</b>: ' + (g.tindakan === 'Kunci' ? 'ujian <b>dikunci</b> sampai pengawas membukanya.' : g.tindakan === 'Kumpulkan' ? 'jawaban <b>dikumpulkan otomatis</b>.' : 'pelanggaran dilaporkan ke guru.') + '</li>' +
      (g.penuh ? '<li>Ujian berjalan dalam <b>layar penuh</b>. Keluar dari layar penuh dihitung pelanggaran.</li>' : '') : '<li>Jangan keluar dari halaman ujian. Setiap kali keluar akan tercatat.</li>';
    var cek = aman ? '<div class="cbt-cek" id="cbt-cek"><div class="baris antara"><b>' + ik('dengar', 'k') + ' Cek suara</b><span class="lencana" id="cek-status">Belum dicek</span></div>' +
      '<p class="mini redup" style="margin:6px 0 10px">Naikkan volume HP dan matikan mode senyap. Ketuk <b>Putar bunyi</b>, lalu pilih berapa kali bunyi "bip" terdengar. Alarm ujian berbunyi sekeras ini.</p>' +
      '<div class="baris"><button type="button" class="btn kecil" id="cek-putar">' + ik('putar', 'k') + ' Putar bunyi</button><span class="cek-pilih">' + [1, 2, 3, 4, 5].map(function (n) { return '<button type="button" class="btn kecil" data-cek="' + n + '" disabled>' + n + '</button>'; }).join('') + '</span></div></div>' : '';
    var m = UI.modal({ judul: 'Mulai Ujian', isi: '<h3 style="margin:0 0 4px">' + esc(r.judul) + '</h3><div class="redup kecil">' + esc(r._mapel + ' · ' + r.jumlahSoal + ' soal · ' + r.durasi + ' menit') + '</div>' +
      (r.petunjuk ? '<div class="info" style="margin-top:12px">' + ik('info') + '<span>' + ASM.teks(r.petunjuk) + '</span></div>' : '') +
      '<ul class="aturan-cbt"><li>Waktu <b>' + r.durasi + ' menit</b> mulai berjalan saat kamu menekan Mulai, dan tetap berjalan walau aplikasi ditutup.</li><li>Jawaban tersimpan otomatis di perangkat dan di server.</li>' + aturan + '<li>Bila waktu habis, jawaban dikumpulkan otomatis.</li></ul>' + cek +
      (r.perluToken ? '<div class="bidang" data-k="token"><label for="cbt-token">Token ujian</label><input id="cbt-token" class="masukan mono token-input" autocomplete="off" autocapitalize="characters" placeholder="Minta token ke pengawas"><div class="galat"></div></div>' : ''),
      kaki: '<button class="btn" data-tutup>Batal</button><button class="btn emas" id="cbt-go"' + (aman ? ' disabled title="Selesaikan cek suara dulu"' : '') + '>' + ik('play', 'k') + ' Mulai Sekarang</button>' });
    var go = CBT.el('#cbt-go', m.el);
    if (aman) {
      var st = CBT.el('#cek-status', m.el), pilih = $$('[data-cek]', m.el), n = 0;
      CBT.el('#cek-putar', m.el).onclick = function () {
        n = 2 + Math.floor(Math.random() * 3); CBT._cekN = n; st.textContent = 'Dengarkan…'; st.className = 'lencana biru';
        pilih.forEach(function (b) { b.disabled = true; b.classList.remove('emas'); });
        var d = Suara.bip(n); CBT._suaraSiap = true;
        setTimeout(function () { pilih.forEach(function (b) { b.disabled = false; }); st.textContent = 'Berapa kali?'; }, Math.min(d || 0, 3000) + 150);
      };
      pilih.forEach(function (b) {
        b.onclick = function () {
          if (+b.dataset.cek === n) { st.textContent = 'Suara terdengar ✓'; st.className = 'lencana hijau'; b.classList.add('emas'); go.disabled = false; go.removeAttribute('title'); pilih.forEach(function (x) { x.disabled = true; }); Suara.sukses({ paksa: true }); }
          else { st.textContent = 'Belum tepat. Naikkan volume, lalu putar ulang.'; st.className = 'lencana merah'; pilih.forEach(function (x) { x.disabled = true; }); n = -1; }
        };
      });
    }
    go.onclick = function () {
      var inp = CBT.el('#cbt-token', m.el), tok = inp ? inp.value.trim() : '';
      if (inp && !tok) { inp.focus(); return; }
      Suara.buka(); if (aman) { CBT._suaraSiap = true; Suara.modePutar(true); }
      if (aman && g.penuh) CBT.layarPenuh();                       // harus di dalam ketukan ini (aturan peramban)
      UI.sibuk(this, T('cbt.mulai', { id: r.id, token: tok })).then(function (d) { CBT.data[r.id] = { d: d, t: Date.now() }; m.tutup(); Router.ke('asesmen', { ujian: r.id }); },
        function (er) { UI.tampilGalat(m.isi, er); CBT.keluarPenuh(); });
    };
  },
  /* layar ujian: #/asesmen?ujian=ID */
  layar: function (ctx) {
    var id = ctx.q.ujian, s = CBT.s;
    if (window.Mushaf && Mushaf.P && Mushaf.P.s) { Mushaf.henti(); UI.toast('Murottal dihentikan selama ujian berlangsung.', 'info'); }
    if (s && s.id === id) { CBT.gambar(ctx); return Promise.resolve(); }
    var c = CBT.data[id]; delete CBT.data[id];
    var ambil = c && Date.now() - c.t < 60000 ? Promise.resolve(c.d) : T('cbt.mulai', { id: id });
    return ambil.then(function (d) {
      if (ctx.basi()) return;
      if (d.selesai) { CBT.selesaiLayar(ctx.el, { judul: '', hasil: d.hasil, sudah: true }); return; }
      CBT.mulai(d); CBT.gambar(ctx);
    }, function (er) {
      if (ctx.basi()) return;
      if (!(er.fields && er.fields.token)) throw er;
      ctx.el.innerHTML = '<div class="kartu" style="max-width:440px;margin:30px auto;text-align:center">' + ik('key') + '<h3>Masukkan token ujian</h3><p class="redup kecil">Token diberikan oleh pengawas saat ujian dimulai.</p><input id="tok2" class="masukan mono token-input" autocomplete="off"><div class="baris" style="justify-content:center;margin-top:12px"><a class="btn" href="#/asesmen">Kembali</a><button class="btn emas" id="tok2-ok">' + ik('play', 'k') + ' Mulai</button></div></div>';
      ctx.nanti(function () { $('#tok2-ok').onclick = function () { var v = $('#tok2').value.trim(); if (!v) return; UI.sibuk(this, T('cbt.mulai', { id: id, token: v })).then(function (d) { CBT.data[id] = { d: d, t: Date.now() }; Router.render('asesmen', Router.q); }, UI.galat); }; });
    });
  },
  mulai: function (d) {
    var lok = CBT.lokal(d.ujian.id) || {}, sisaMs = d.sisa * 1000, g = d.pengaman || { aktif: false, batas: 99, tindakan: 'Catat' };
    CBT.s = { id: d.ujian.id, d: d, soal: d.soal, j: lok.j || d.jawaban || {}, r: {}, p: Math.max(lok.p || 0, d.pelanggaran || 0), l: (lok.l && lok.l.length >= (d.rincian || []).length ? lok.l : d.rincian || []).slice(),
      i: lok.i || 0, ubah: false, kirim: false, akhir: Date.now() + sisaMs, totalMs: d.ujian.durasi * 60000, sinkron: 0, g: g };
    CBT.s.kunci = !!g.kunci || (g.aktif && g.tindakan === 'Kunci' && CBT.s.p >= g.batas);
    (lok.r || d.ragu || []).forEach(function (x) { CBT.s.r[x] = 1; });
    if (CBT.s.i >= CBT.s.soal.length) CBT.s.i = 0;
    clearInterval(CBT.jam); CBT.jam = setInterval(CBT.detik, 1000);
    CBT.pasangPengaman();
  },
  /* ---------- pengaman anti-mencontek ---------- */
  pengamanAktif: function () { var s = CBT.s; return !!(s && !s.kirim && s.g && s.g.aktif && CBT.diLayar()); },
  fsDukung: function () { var d = document.documentElement; return !!(document.fullscreenEnabled || document.webkitFullscreenEnabled) && !!(d.requestFullscreen || d.webkitRequestFullscreen); },
  fsAktif: function () { return !!(document.fullscreenElement || document.webkitFullscreenElement); },
  layarPenuh: function () {
    if (!CBT.fsDukung() || CBT.fsAktif()) return;
    var d = document.documentElement;
    try { var p = d.requestFullscreen ? d.requestFullscreen({ navigationUI: 'hide' }) : d.webkitRequestFullscreen(); if (p && p.catch) p.catch(function () { }); } catch (e) { }
  },
  keluarPenuh: function () { if (CBT.fsAktif()) try { var p = (document.exitFullscreen || document.webkitExitFullscreen).call(document); if (p && p.catch) p.catch(function () { }); } catch (e) { } },
  /* layar terbagi / jendela mengambang di HP & tablet (di laptop dicegah lewat layar penuh) */
  terbagi: function () {
    if (!(window.matchMedia && matchMedia('(pointer: coarse)').matches)) return false;
    var sw = screen.width, sh = screen.height, lanskap = innerWidth > innerHeight, W = lanskap ? Math.max(sw, sh) : Math.min(sw, sh), H = lanskap ? Math.min(sw, sh) : Math.max(sw, sh);
    var ketik = /INPUT|TEXTAREA/.test((document.activeElement || {}).tagName || '');
    return innerWidth < W * 0.75 || (!ketik && innerHeight < H * 0.55);
  },
  pasangPengaman: function () {
    if (CBT._pasang) return; CBT._pasang = true;
    var aktif = CBT.pengamanAktif;
    document.addEventListener('visibilitychange', function () {
      var s = CBT.s; if (!s || s.kirim) return;
      if (document.hidden) {
        clearTimeout(CBT._tBlur); s._sembunyi = Date.now();
        if (s.g && s.g.aktif) CBT.langgar('tab'); else { s.p++; s.ubah = true; CBT.simpanLokal(); }
      } else {
        if (s.g && s.g.aktif) { if (s._sembunyi && Date.now() - s._sembunyi > 2500 && s.l.length) CBT.alarmUlang(); }
        else if (CBT.diLayar()) UI.toast('Kamu keluar dari halaman ujian (' + s.p + '×). Tercatat oleh sistem.', 'galat');
        s._sembunyi = 0;
      }
    });
    window.addEventListener('blur', function () {
      if (!aktif()) return; clearTimeout(CBT._tBlur);
      CBT._tBlur = setTimeout(function () { if (aktif() && !document.hidden && !document.hasFocus()) CBT.langgar('fokus'); }, 2000);
    });
    window.addEventListener('focus', function () { clearTimeout(CBT._tBlur); });
    var fs = function () { var s = CBT.s; if (!aktif() || !s.g.penuh || !CBT.fsDukung() || CBT.fsAktif()) return; CBT.langgar('layar'); CBT.gerbang(); };
    document.addEventListener('fullscreenchange', fs); document.addEventListener('webkitfullscreenchange', fs);
    window.addEventListener('hashchange', function (e) {
      var s = CBT.s; if (!s || s.kirim || !s.g || !s.g.aktif) return;
      var dari = /[?&]ujian=/.test(String(e.oldURL || '').split('#')[1] || ''), ke = /[?&]ujian=/.test(location.hash);
      if (dari && !ke) { CBT.langgar('menu'); var g = CBT.el('#cbt-gerbang'); if (g) g.remove(); }
    });
    ['copy', 'cut', 'paste'].forEach(function (ev) { document.addEventListener(ev, function (e) { if (!aktif()) return; e.preventDefault(); CBT.langgar('salin'); }, true); });
    ['contextmenu', 'dragstart', 'selectstart'].forEach(function (ev) { document.addEventListener(ev, function (e) { if (aktif() && !(ev === 'selectstart' && /INPUT|TEXTAREA/.test((e.target || {}).tagName || ''))) e.preventDefault(); }, true); });
    document.addEventListener('keydown', function (e) {
      if (!aktif()) return; var k = String(e.key || '').toLowerCase(), mod = e.ctrlKey || e.metaKey;
      if (k === 'f12' || (mod && e.shiftKey && /^[ijc]$/.test(k)) || (mod && /^[psuo]$/.test(k))) { e.preventDefault(); CBT.langgar('pintas'); }
      else if (mod && /^[cxv]$/.test(k)) { e.preventDefault(); CBT.langgar('salin'); }
      else if (k === 'printscreen') { e.preventDefault(); CBT.langgar('tangkap'); }
    }, true);
    document.addEventListener('keyup', function (e) {
      if (!aktif() || String(e.key || '').toLowerCase() !== 'printscreen') return;
      CBT.langgar('tangkap'); try { if (navigator.clipboard) navigator.clipboard.writeText('SIMONIKA: tangkapan layar ujian tidak diizinkan.').catch(function () { }); } catch (x) { }
    }, true);
    window.addEventListener('resize', debounce(function () { if (aktif() && CBT.terbagi()) CBT.langgar('belah'); }, 900));
    window.addEventListener('beforeunload', function (e) { if (CBT.s && !CBT.s.kirim) { CBT.simpanLokal(); e.preventDefault(); e.returnValue = ''; } });
  },
  /* satu pelanggaran: hitung, alarm sesuai jenis, kirim segera ke server, lalu kunci / kumpulkan bila batas tercapai */
  langgar: function (jenis) {
    var s = CBT.s; if (!s || s.kirim || !s.g || !s.g.aktif) return;
    var now = Date.now();
    if (s._tL && now - s._tL < 2500) return;          // satu kejadian bisa memicu beberapa event sekaligus
    s._tL = now; s.p++; s.l.push([jenis, now]); if (s.l.length > 100) s.l.shift();
    s.ubah = true; s.segera = true; CBT.simpanLokal();
    var g = s.g, capai = s.p >= g.batas, kunci = capai && g.tindakan === 'Kunci', kumpul = capai && g.tindakan === 'Kumpulkan';
    Suara.pelanggaran(jenis, { sisa: g.tindakan === 'Catat' ? null : Math.max(0, g.batas - s.p), kunci: kunci, kumpul: kumpul });
    CBT.peringatan(jenis, kunci, kumpul);
    if (!s.sinkronJalan) CBT.cadang();
    if (kunci) CBT.kunci();
    else if (kumpul) setTimeout(function () { if (CBT.s === s && !s.kirim) CBT.kumpul(true, 'langgar'); }, 2200);
  },
  label: function (j) { return ((CBT.s && CBT.s.g && CBT.s.g.label) || {})[j] || j; },
  alarmUlang: function () { var s = CBT.s, x = s && s.l[s.l.length - 1]; if (x) Suara.pelanggaran(x[0], { sisa: s.g.tindakan === 'Catat' ? null : Math.max(0, s.g.batas - s.p), kunci: s.kunci }); },
  peringatan: function (jenis, kunci, kumpul) {
    var s = CBT.s, el = document.getElementById('cbt-peringatan');
    if (!el) { el = document.createElement('div'); el.id = 'cbt-peringatan'; el.className = 'cbt-peringatan'; el.setAttribute('role', 'alert'); document.body.appendChild(el); }
    el.innerHTML = ik('alert') + '<div><b>Pelanggaran ke-' + s.p + ': ' + esc(CBT.label(jenis)) + '</b><small>' + (kunci ? 'Batas tercapai. Ujian dikunci, hubungi pengawas.' : kumpul ? 'Batas tercapai. Jawaban dikumpulkan otomatis.' : s.g.tindakan === 'Catat' ? 'Tercatat dan dilaporkan ke guru.' : 'Sisa kesempatan ' + Math.max(0, s.g.batas - s.p) + ' kali.') + '</small></div>';
    el.classList.remove('tampil'); void el.offsetWidth; el.classList.add('tampil');
    clearTimeout(CBT._tPer); CBT._tPer = setTimeout(function () { el.classList.remove('tampil'); }, 6500);
  },
  /* gerbang: ketukan siswa membuka audio (alarm bisa berbunyi) dan masuk layar penuh bila diwajibkan */
  perluGerbang: function () { var s = CBT.s; return !!(s && s.g && s.g.aktif && !s.kunci && (!CBT._suaraSiap || (s.g.penuh && CBT.fsDukung() && !CBT.fsAktif()))); },
  gerbang: function () {
    var akar = CBT.el('#cbt-layar'); if (!akar || !CBT.perluGerbang() || CBT.el('#cbt-gerbang')) return;
    var s = CBT.s, penuh = s.g.penuh && CBT.fsDukung(), el = document.createElement('div');
    el.id = 'cbt-gerbang'; el.className = 'cbt-tirai';
    el.innerHTML = '<div class="cbt-tirai-kotak"><span class="ikon-besar">' + ik('shieldCheck') + '</span><h2>' + (s.p ? 'Lanjutkan ujian' : 'Siap mengerjakan') + '</h2>' +
      '<p>Pengaman anti-mencontek aktif. Pelanggaran tercatat dan membunyikan alarm keras' + (s.p ? ' (sudah ' + s.p + ' dari batas ' + s.g.batas + ')' : '') + '.</p>' +
      '<button type="button" class="btn emas besar" id="cbt-gerbang-ok">' + ik(penuh ? 'monitor' : 'play', 'k') + (penuh ? ' Masuk layar penuh & lanjutkan' : ' Lanjutkan ujian') + '</button><small class="redup">Waktu tetap berjalan.</small></div>';
    akar.appendChild(el);
    CBT.el('#cbt-gerbang-ok').onclick = function () {
      Suara.buka(); Suara.modePutar(true); CBT._suaraSiap = true;
      if (penuh) CBT.layarPenuh();
      el.remove(); if (CBT.terbagi()) CBT.langgar('belah');
    };
  },
  kunci: function () {
    var s = CBT.s; if (!s) return; s.kunci = true;
    var akar = CBT.el('#cbt-layar'), g = CBT.el('#cbt-gerbang'); if (g) g.remove();
    if (!akar || CBT.el('#cbt-terkunci')) return;
    var el = document.createElement('div'); el.id = 'cbt-terkunci'; el.className = 'cbt-tirai kunci';
    el.innerHTML = '<div class="cbt-tirai-kotak"><span class="ikon-besar">' + ik('lock') + '</span><h2>Ujian dikunci</h2><p>Kamu melakukan <b id="kunci-n">' + s.p + '</b> pelanggaran (batas ' + s.g.batas + '). Jawabanmu aman tersimpan.</p>' +
      '<p class="kecil">Minta pengawas membuka kunci melalui <b>Asesmen → Ujian CBT → Hasil → Pantau Langsung</b>.</p><div class="cbt-tunggu"><span class="putar"></span> Menunggu pengawas… <b id="kunci-sisa"></b></div>' +
      '<button type="button" class="btn kecil" id="kunci-cek">' + ik('refresh', 'k') + ' Cek sekarang</button></div>';
    akar.appendChild(el);
    CBT.el('#kunci-cek').onclick = function () { if (!s.sinkronJalan) CBT.cadang(); };
  },
  bukaKunci: function (batas) {
    var s = CBT.s; if (!s) return; s.kunci = false; s.g.batas = batas;
    var el = CBT.el('#cbt-terkunci'); if (el) el.remove();
    UI.toast('Kunci dibuka pengawas. Sisa kesempatan ' + Math.max(0, batas - s.p) + ' kali.', 'sukses');
    var d = Suara.sukses({ paksa: true }); Suara.ucap('Kunci dibuka. Silakan lanjutkan ujian dengan jujur.', { paksa: true, tunda: d });
    CBT.gerbang();
  },
  tandaAir: function (d) {
    var t = (d.siswa.nama + ' · ' + d.siswa.NIS + ' · ' + d.siswa.kelas + ' · ' + new Date().toLocaleDateString('id-ID')).replace(/[<>&"']/g, '');
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="380" height="210"><text x="190" y="110" text-anchor="middle" transform="rotate(-24 190 105)" font-family="sans-serif" font-size="15" font-weight="600" fill="#7a7a7a" fill-opacity="0.13">' + t + '</text></svg>';
    return '<div class="cbt-tanda" aria-hidden="true" style="background-image:url(&quot;data:image/svg+xml,' + encodeURIComponent(svg) + '&quot;)"></div>';
  },
  terjawab: function (v) { return !(v == null || v === '' || (Array.isArray(v) && !v.length)); },
  simpanLokal: function () { var s = CBT.s; if (!s) return; try { localStorage.setItem(CBT.kunciLokal(s.id), JSON.stringify({ j: s.j, r: Object.keys(s.r), p: s.p, l: s.l, i: s.i, t: Date.now() })); } catch (e) { } },
  ubah: function () { var s = CBT.s; s.ubah = true; CBT.simpanLokal(); CBT.gambarNomor(); },
  fmt: function (dtk) { dtk = Math.max(0, dtk); var h = Math.floor(dtk / 3600), mn = Math.floor(dtk % 3600 / 60), d = dtk % 60, dua = function (x) { return ('0' + x).slice(-2); }; return (h ? h + ':' + dua(mn) : dua(mn)) + ':' + dua(d); },
  detik: function () {
    var s = CBT.s; if (!s) { clearInterval(CBT.jam); return; }
    var sisa = Math.round((s.akhir - Date.now()) / 1000), layar = CBT.diLayar(), w = CBT.el('#cbt-waktu'), pil = CBT.el('#cbt-pengingat');
    if (w) { $('span', w).textContent = CBT.fmt(sisa); w.className = 'cbt-waktu' + (sisa <= 60 ? ' kritis' : sisa <= 300 ? ' hampir' : ''); var b = CBT.el('#cbt-sisa-bar'); if (b) b.style.width = Math.max(0, Math.min(100, sisa * 1000 / s.totalMs * 100)) + '%'; }
    if (!layar) {                         // siswa pindah menu: tampilkan pil pengingat, waktu tetap berjalan
      document.body.classList.remove('mode-ujian');
      if (!pil && !s.kirim) { pil = document.createElement('a'); pil.id = 'cbt-pengingat'; pil.className = 'cbt-pengingat'; pil.href = '#/asesmen?ujian=' + encodeURIComponent(s.id); document.body.appendChild(pil); }
      if (pil) pil.innerHTML = ik('timer', 'k') + ' Ujian berlangsung · ' + CBT.fmt(sisa) + ' · Kembali';
    } else if (pil) pil.remove();
    if (sisa <= 0 && !s.kirim) return CBT.kumpul(true);
    var ks = CBT.el('#kunci-sisa'); if (ks) ks.textContent = '· sisa waktu ' + CBT.fmt(sisa);
    if (!s.sinkronJalan && ((s.ubah && (s.segera || Date.now() - s.sinkron > 20000)) || (s.kunci && Date.now() - s.sinkron > 5000))) CBT.cadang();
  },
  cadang: function () {
    var s = CBT.s; if (!s) return; s.sinkronJalan = true; s.ubah = false;
    var st = CBT.el('#cbt-simpan'); if (st) st.innerHTML = '<span class="putar" style="width:12px;height:12px;border-width:2px"></span> Menyimpan…';
    s.segera = false;
    T('cbt.cadang', { id: s.id, jawaban: s.j, ragu: Object.keys(s.r), pelanggaran: s.p, rincian: s.l }, { diam: true }).then(function (r) {
      s.sinkron = Date.now(); s.sinkronJalan = false;
      if (r && r.selesai) { CBT.selesai(s, null); return; }
      if (r && s.g && s.g.aktif) {
        if (r.pelanggaran > s.p) s.p = r.pelanggaran;
        if (r.batas) s.g.batas = r.batas;
        if (r.kunci && !s.kunci) CBT.kunci(); else if (!r.kunci && s.kunci) CBT.bukaKunci(r.batas);
        var kn = CBT.el('#kunci-n'); if (kn) kn.textContent = s.p;
      }
      var x = CBT.el('#cbt-simpan'); if (x) x.innerHTML = ik('checkCircle', 'k') + ' Tersimpan ' + new Date().toTimeString().slice(0, 5);
    }, function () { s.sinkron = Date.now(); s.sinkronJalan = false; s.ubah = true; var x = CBT.el('#cbt-simpan'); if (x) x.innerHTML = ik('alert', 'k') + ' Belum tersinkron · aman di perangkat'; });
  },
  gambar: function (ctx) {
    var s = CBT.s, d = s.d; CBT.akar = ctx.el; document.body.classList.add('mode-ujian'); var pil = CBT.el('#cbt-pengingat'); if (pil) pil.remove();
    var aman = !!(s.g && s.g.aktif);
    ctx.el.innerHTML = '<div id="cbt-layar" class="cbt' + (aman ? ' cbt-aman' : '') + '">' + (aman ? CBT.tandaAir(d) : '') + '<div class="kartu cbt-atas"><div class="cbt-judul"><span class="lencana biru">' + esc(d.ujian._mapel) + '</span><b>' + esc(d.ujian.judul) + '</b><small>' + esc(d.siswa.nama + ' · ' + d.siswa.kelas) + '</small></div>' +
      '<div class="cbt-waktu" id="cbt-waktu" aria-live="off">' + ik('timer') + '<span>' + CBT.fmt(Math.round((s.akhir - Date.now()) / 1000)) + '</span></div>' +
      '<div class="baris">' + (aman ? '<span class="lencana hijau cbt-perisai" title="Pengaman anti-mencontek aktif">' + ik('shieldCheck', 'k') + ' Diawasi' + (s.p ? ' · ' + s.p + '/' + s.g.batas : '') + '</span>' : '<a class="btn hantu kecil" href="#/asesmen" title="Waktu tetap berjalan">' + ik('chevL', 'k') + ' Keluar</a>') + '<button class="btn emas" data-aksi="kumpul">' + ik('send', 'k') + ' Kumpulkan</button></div>' +
      '<div class="cbt-sisa"><i id="cbt-sisa-bar"></i></div></div>' +
      '<div class="cbt-badan"><div class="kartu cbt-soal" id="cbt-soal"></div><aside class="kartu cbt-peta"><div class="baris antara"><b>Nomor Soal</b><span id="cbt-simpan" class="mini redup">' + ik('checkCircle', 'k') + ' Tersimpan di perangkat</span></div><div class="cbt-nomor" id="cbt-nomor"></div>' +
      '<div class="legenda"><span><i style="background:var(--hijau-naik)"></i>Terjawab</span><span><i style="background:var(--emas)"></i>Ragu-ragu</span><span><i style="background:var(--garis-2)"></i>Belum</span></div><div class="mini redup" id="cbt-hitung" style="margin-top:8px"></div></aside></div></div>';
    CBT.gambarSoal(); CBT.gambarNomor(); ctx.nanti(function () { CBT.detik(); if (s.kunci) CBT.kunci(); else CBT.gerbang(); });
    ctx.on('click', '[data-pil]', function (e, b) {
      var so = s.soal[s.i], k = b.dataset.pil;
      if (so.tipe === 'PGK') { var a = Array.isArray(s.j[so.id]) ? s.j[so.id].slice() : [], i = a.indexOf(k); if (i >= 0) a.splice(i, 1); else a.push(k); s.j[so.id] = a.sort(); }
      else s.j[so.id] = s.j[so.id] === k ? '' : k;
      $$('[data-pil]', ctx.el).forEach(function (x) { var v = s.j[so.id]; x.classList.toggle('on', Array.isArray(v) ? v.indexOf(x.dataset.pil) >= 0 : v === x.dataset.pil); });
      CBT.ubah();
    });
    ctx.on('input', '#cbt-jawab', function (e, t) { s.j[s.soal[s.i].id] = t.value; var c = CBT.el('#cbt-karakter'); if (c) c.textContent = t.value.length + ' karakter'; CBT.ubahLambat(); });
    ctx.on('change', '#cbt-ragu', function (e, t) { var id = s.soal[s.i].id; if (t.checked) s.r[id] = 1; else delete s.r[id]; CBT.ubah(); });
    ctx.on('click', '[data-no]', function (e, b) { CBT.ke(+b.dataset.no); });
    ctx.aksi('sebelum', function () { CBT.ke(s.i - 1); });
    ctx.aksi('berikut', function () { if (s.i < s.soal.length - 1) CBT.ke(s.i + 1); else CBT.kumpul(false); });
    ctx.aksi('kumpul', function () { CBT.kumpul(false); });
    if (!CBT._kunciTombol) { CBT._kunciTombol = true; document.addEventListener('keydown', function (e) { if (!CBT.s || !CBT.diLayar() || CBT.s.kunci || CBT.el('#cbt-gerbang') || document.querySelector('.lapis') || /INPUT|TEXTAREA|SELECT/.test((e.target || {}).tagName || '')) return; if (e.key === 'ArrowRight') CBT.ke(CBT.s.i + 1); else if (e.key === 'ArrowLeft') CBT.ke(CBT.s.i - 1); else { var b = $('[data-pil="' + String(e.key).toUpperCase() + '"]'); if (b && /^[a-h]$/i.test(e.key)) b.click(); } }); }
  },
  ubahLambat: debounce(function () { if (CBT.s) CBT.ubah(); }, 400),
  ke: function (i) { var s = CBT.s; if (!s || i < 0 || i >= s.soal.length) return; s.i = i; CBT.simpanLokal(); CBT.gambarSoal(); CBT.gambarNomor(); var el = CBT.el('#cbt-soal'); if (el && el.getBoundingClientRect().top < 60) el.scrollIntoView({ block: 'start', behavior: 'smooth' }); },
  gambarSoal: function () {
    var s = CBT.s, el = CBT.el('#cbt-soal'); if (!el) return;
    var so = s.soal[s.i], j = s.j[so.id], n = s.soal.length, h = '';
    h += '<div class="baris antara cbt-soal-kepala"><span class="cbt-no">Soal ' + (s.i + 1) + ' <small>dari ' + n + '</small></span>' + lencana(ASM.TIPE[so.tipe] + (so.bobot > 1 ? ' · bobot ' + so.bobot : ''), 'biru') + '</div>';
    h += '<div class="cbt-tanya">' + ASM.teks(so.pertanyaan) + '</div>' + (so.gambar_id ? '<img class="cbt-gambar" src="' + esc(Drive.gambar(so.gambar_id, 1200)) + '" alt="Gambar soal">' : '');
    if (so.tipe === 'PG' || so.tipe === 'PGK') h += (so.tipe === 'PGK' ? '<div class="mini redup" style="margin-bottom:6px">' + ik('info', 'k') + ' Jawaban benar bisa lebih dari satu. Pilih semua yang benar.</div>' : '') + '<div class="cbt-opsi' + (so.tipe === 'PGK' ? ' banyak' : '') + '">' + so.opsi.map(function (o, x) { var on = Array.isArray(j) ? j.indexOf(o.k) >= 0 : j === o.k; return '<button type="button" class="cbt-pil' + (on ? ' on' : '') + '" data-pil="' + o.k + '"><span class="h">' + ASM.HURUF[x] + '</span><span>' + ASM.teks(o.t) + '</span></button>'; }).join('') + '</div>';
    else if (so.tipe === 'BS') h += '<div class="cbt-opsi bs">' + [['B', 'Benar'], ['S', 'Salah']].map(function (x) { return '<button type="button" class="cbt-pil' + (j === x[0] ? ' on' : '') + '" data-pil="' + x[0] + '"><span class="h">' + ik(x[0] === 'B' ? 'check' : 'x', 'k') + '</span><span>' + x[1] + '</span></button>'; }).join('') + '</div>';
    else if (so.tipe === 'IS') h += '<input id="cbt-jawab" class="masukan cbt-isian" maxlength="200" autocomplete="off" placeholder="Ketik jawaban singkat…" value="' + esc(j || '') + '">';
    else h += '<textarea id="cbt-jawab" class="masukan cbt-esai" rows="8" maxlength="5000" placeholder="Tulis jawaban uraianmu di sini…">' + esc(j || '') + '</textarea><div class="mini redup" id="cbt-karakter">' + String(j || '').length + ' karakter</div>';
    h += '<div class="cbt-kaki"><button class="btn" data-aksi="sebelum"' + (s.i ? '' : ' disabled') + '>' + ik('chevL', 'k') + ' Sebelumnya</button><label class="centang cbt-ragu"><input type="checkbox" id="cbt-ragu"' + (s.r[so.id] ? ' checked' : '') + '> Ragu-ragu</label>' +
      '<button class="btn ' + (s.i === n - 1 ? 'emas' : 'hijau') + '" data-aksi="berikut">' + (s.i === n - 1 ? ik('send', 'k') + ' Selesai' : 'Berikutnya ' + ik('arrowR', 'k')) + '</button></div>';
    el.innerHTML = h;
  },
  gambarNomor: function () {
    var s = CBT.s, el = CBT.el('#cbt-nomor'); if (!el) return; var jw = 0;
    el.innerHTML = s.soal.map(function (so, i) { var t = CBT.terjawab(s.j[so.id]); if (t) jw++; return '<button type="button" data-no="' + i + '" class="' + (s.r[so.id] ? 'ragu' : t ? 'isi' : '') + (i === s.i ? ' kini' : '') + '" aria-label="Soal ' + (i + 1) + '">' + (i + 1) + '</button>'; }).join('');
    var c = CBT.el('#cbt-hitung'); if (c) c.innerHTML = '<b>' + jw + '</b> dari ' + s.soal.length + ' soal terjawab' + (Object.keys(s.r).length ? ' · <b>' + Object.keys(s.r).length + '</b> ragu-ragu' : '');
  },
  kumpul: function (otomatis, alasan) {
    var s = CBT.s; if (!s || s.kirim) return;
    var lanjut = function () {
      s.kirim = true; CBT.simpanLokal();
      var lapis = document.createElement('div'); lapis.className = 'lapis'; lapis.id = 'cbt-kirim'; lapis.innerHTML = '<div class="modal sempit" style="padding:28px;text-align:center"><span class="putar"></span><h3 style="margin:12px 0 4px">' + (alasan === 'langgar' ? 'Batas pelanggaran tercapai' : otomatis ? 'Waktu habis' : 'Mengumpulkan jawaban') + '</h3><p class="redup kecil" style="margin:0">Jawabanmu sedang dikirim. Jangan tutup aplikasi.</p></div>';
      if (CBT.diLayar()) document.body.appendChild(lapis);
      var coba = 0, kirim = function () { return T('cbt.kumpul', { id: s.id, jawaban: s.j, pelanggaran: s.p, rincian: s.l, otomatis: !!otomatis, alasan: alasan || '' }).catch(function (er) { if ((er.code === 'JARINGAN' || er.code === 'SERVER_BUSY') && ++coba < 5) return jeda(1500 * coba).then(kirim); throw er; }); };
      (otomatis && alasan !== 'langgar' ? jeda(Math.random() * 6000) : Promise.resolve()).then(kirim).then(function (r) { lapis.remove(); CBT.selesai(s, r.hasil); },
        function (er) {
          lapis.remove(); s.kirim = false; UI.galat(er);
          if (otomatis) s.akhir = Date.now() + 15000;   // coba lagi otomatis 15 detik lagi
        });
    };
    if (otomatis) return lanjut();
    var kosongN = s.soal.filter(function (so) { return !CBT.terjawab(s.j[so.id]); }).length, raguN = Object.keys(s.r).length;
    UI.konfirmasi('Kumpulkan jawaban sekarang? Setelah dikumpulkan, jawaban tidak dapat diubah.' + (kosongN || raguN ? '<div class="info emas" style="margin-top:12px">' + ik('alert') + '<span>' + (kosongN ? '<b>' + kosongN + ' soal</b> belum dijawab. ' : '') + (raguN ? '<b>' + raguN + ' soal</b> masih ditandai ragu-ragu.' : '') + '</span></div>' : '<div class="info hijau" style="margin-top:12px">' + ik('checkCircle') + '<span>Semua soal sudah dijawab.</span></div>'), { judul: 'Kumpulkan Jawaban', ok: 'Ya, kumpulkan' }).then(function (y) { if (y) lanjut(); });
  },
  selesai: function (s, hasil) {
    clearInterval(CBT.jam); CBT.s = null; try { localStorage.removeItem(CBT.kunciLokal(s.id)); } catch (e) { }
    CBT.keluarPenuh(); Suara.modePutar(false); var pr = document.getElementById('cbt-peringatan'); if (pr) pr.remove();
    document.body.classList.remove('mode-ujian'); var pil = CBT.el('#cbt-pengingat'); if (pil) pil.remove();
    var layar = CBT.diLayar() ? CBT.akar.querySelector('#cbt-layar') : null;
    if (layar) CBT.selesaiLayar(layar.parentNode, { judul: s.d.ujian.judul, hasil: hasil });
    else UI.toast('Jawaban ujian "' + s.d.ujian.judul + '" sudah terkumpul.', 'sukses');
  },
  selesaiLayar: function (el, o) {
    var h = o.hasil || {}, nilai = h.tampil && h.nilai != null;
    el.innerHTML = '<div class="kartu cbt-selesai"><div class="ikon-besar">' + ik('checkCircle') + '</div><h2>' + (o.sudah ? 'Ujian sudah dikumpulkan' : 'Jawaban terkirim') + '</h2>' + (o.judul ? '<p class="redup">' + esc(o.judul) + '</p>' : '') +
      (nilai ? '<div class="cbt-skor"><b style="color:' + ASM.warnaNilai(h.nilai, h.kkm) + '">' + h.nilai + '</b><span>' + (h.menunggu ? 'Nilai sementara · soal uraian sedang dikoreksi guru' : +h.nilai >= +h.kkm ? 'Alhamdulillah, tuntas (KKM ' + h.kkm + ')' : 'Belum mencapai KKM ' + h.kkm + '. Tetap semangat belajar!') + '</span></div>' : '<p>Nilai akan diumumkan oleh guru setelah pemeriksaan.</p>') +
      '<a class="btn emas" href="#/asesmen">' + ik('chevL', 'k') + ' Kembali ke daftar ujian</a></div>';
  }
};

/* =====================================================================
 * ANALISIS PERKEMBANGAN PER KELAS
 * ===================================================================== */
var Analisis = {
  kelas: function (ctx, w, h) {
    if (h.kosong || !h.daftarKelas.length) { w.innerHTML = kartu('', kosong('Belum ada kelas dalam cakupan Anda.', 'chart')); return; }
    var r = h.ringkas, k = h.kelas, q = ctx.q;
    var mapelBar = h.mapel.length ? h.mapel.map(function (m) { return '<div class="asm-mapel"><div class="baris antara kecil"><span class="potong"><b>' + esc(m.nama) + '</b></span><b style="color:' + ASM.warnaNilai(m.rata, m.kkm) + '">' + m.rata + '</b></div>' + ASM.batangKKM(m.rata, m.kkm) + '<div class="mini redup">Tuntas ' + m.persenTuntas + '% (' + m.tuntas + '/' + m.siswa + ' siswa) · KKM ' + m.kkm + ' · ' + m.nilai + ' nilai</div></div>'; }).join('') : kosong('Belum ada nilai pada periode ini.', 'chart');
    var perhatian = h.perhatian.length ? '<div class="daftar-perhatian">' + h.perhatian.slice(0, 8).map(function (p) { return '<a href="#/asesmen?tab=analisis&kelas=' + encodeURIComponent(k.id) + '&NIS=' + encodeURIComponent(p.NIS) + (q.periode ? '&periode=' + q.periode : '') + '" class="item-daftar">' + avatar(p.nama) + '<div class="isi-lebar" style="min-width:0"><b>' + esc(p.nama) + '</b><div class="mini redup">' + esc(p.alasan.join(' · ')) + '</div></div><b style="color:' + ASM.warnaNilai(p.rata, 75) + '">' + p.rata + '</b></a>'; }).join('') + '</div>' : '<div class="info hijau">' + ik('checkCircle') + '<span>Tidak ada siswa yang perlu perhatian khusus.</span></div>';
    w.innerHTML = '<div class="kartu asm-saring"><div class="baris antara"><div class="baris"><label class="kecil tebal" for="pilih-kelas">' + ik('users', 'k') + ' Kelas</label><select class="masukan" id="pilih-kelas" style="width:auto;min-width:140px">' + h.daftarKelas.map(function (x) { return '<option value="' + esc(x.id) + '"' + (x.id === k.id ? ' selected' : '') + '>' + esc(x.nama) + '</option>'; }).join('') + '</select><span class="mini redup">Wali: ' + esc(k.wali || '–') + ' · ' + k.jumlah + ' siswa</span></div>' + ASM.chipPeriode(q.periode) + '</div>' +
      '<div class="mini redup" style="margin-top:8px">' + ik('calendar', 'k') + ' ' + esc(h.periode.label) + (h.mapelTerbatas ? ' · menampilkan mapel yang Anda ampu: ' + esc(h.mapelTerbatas.join(', ')) : '') + '</div></div>' +
      '<div class="grid g4" style="margin:16px 0">' + kpi({ t: 'Rata-rata Kelas', n: r.siswaBernilai ? r.rata : '–', k: r.penilaian + ' penilaian', ikon: 'award' }) + kpi({ t: 'Tuntas Semua Mapel', n: r.persenTuntas + '%', k: r.tuntasSemua + ' dari ' + r.siswaBernilai + ' siswa', ikon: 'checkCircle', warna: 'emas' }) +
      kpi({ t: 'Perlu Perhatian', n: r.perhatian, k: 'siswa', ikon: 'bendera', warna: r.perhatian ? 'merah' : 'ungu' }) + kpi({ t: 'Kehadiran', n: r.hadir != null ? r.hadir + '%' : '–', k: 'rata-rata kelas', ikon: 'calendar', warna: 'biru' }) + '</div>' +
      '<div class="grid g84">' + kartu('Rata-rata per Mata Pelajaran', mapelBar + (h.mapel.length ? '<div class="legenda"><span><i style="background:var(--hijau-naik)"></i>Di atas KKM</span><span><i style="background:#c5221f"></i>Di bawah KKM</span><span><i style="background:var(--teks)"></i>Garis = KKM</span></div>' : ''), { ikon: 'chart' }) +
      kartu('Perlu Perhatian', perhatian, { ikon: 'bendera', kanan: h.perhatian.length > 8 ? '<span class="mini redup">8 teratas dari ' + h.perhatian.length + '</span>' : '' }) + '</div>' +
      '<div class="grid g2 tumpuk" style="margin-top:16px">' + kartu('Tren Rata-rata Kelas per Bulan', h.tren.label.length > 1 ? Grafik.garis(h.tren.label, [{ nama: 'Rata-rata kelas', data: h.tren.data }], { maks: 100, tinggi: 200 }) : kosong('Butuh nilai minimal dua bulan.', 'chart'), { ikon: 'naik' }) +
      kartu('Sebaran Rata-rata Siswa', r.siswaBernilai ? Grafik.batang(h.distribusi.map(function (d, i) { return { l: d.l, v: d.v, w: i === 0 ? '#c5221f' : i === 1 ? '#F2A81D' : 'var(--grafik-1)' }; }), { tinggi: 200 }) : kosong('Belum ada nilai.', 'chart'), { ikon: 'users' }) + '</div>' +
      '<div id="t-matriks" style="margin-top:16px"></div>';
    var data = h.siswa.map(function (s) { var o = Object.assign({}, s, { _bawah: s.dibawahKKM.length, _turun: s.menurun.join(', ') }); h.mapel.forEach(function (m) { o['m_' + m.id] = s.nilaiMapel[m.id] != null ? s.nilaiMapel[m.id] : ''; }); return o; });
    Tabel.buat($('#t-matriks', w), {
      judul: 'Matriks Nilai Siswa', ikon: 'grid', data: data, kunci: 'NIS', st: ctx.st['mx_' + k.id] = ctx.st['mx_' + k.id] || {}, urutAwal: ['peringkat', 1], perHalaman: 40, ekspor: { nama: 'Analisis ' + k.nama + ' ' + h.periode.label }, responsif: false,
      kananJudul: '<span class="mini redup">Klik nama siswa untuk laporan lengkap</span>',
      kolom: [{ k: 'peringkat', label: '#', angka: true, fmt: function (v) { return v || '–'; } }, { k: 'nama', label: 'Nama', fmt: function (v, s) { return '<b>' + esc(v) + '</b>' + (s._bawah ? ' <span class="lencana merah" title="' + esc(s.dibawahKKM.join(', ')) + '">' + s._bawah + ' &lt; KKM</span>' : '') + (s.menurun.length ? ' <span title="Menurun: ' + esc(s._turun) + '" style="color:var(--merah)">' + ik('turun', 'k') + '</span>' : ''); } },
        { k: 'rata', label: 'Rata', angka: true, fmt: function (v, s) { return s.jumlahNilai ? '<b>' + v + '</b>' : '–'; } }, { k: 'predikat', label: 'Predikat', fmt: function (v) { return lencana(v, ASM.warnaPredikat(v)); } }]
        .concat(h.mapel.map(function (m) { return { k: 'm_' + m.id, label: m.id, angka: true, fmt: function (v) { return v === '' ? '<span class="redup">·</span>' : '<span class="sel-nilai ' + (+v < m.kkm ? 'kurang' : +v >= 90 ? 'tinggi' : '') + '" title="' + esc(m.nama) + '">' + v + '</span>'; } }; }))
        .concat([{ k: 'hadir', label: 'Hadir', angka: true, fmt: function (v, s) { return v == null ? '–' : '<span style="color:' + (v < 85 ? 'var(--merah)' : 'inherit') + '">' + v + '%</span>' + (s.alpa ? '<div class="mini redup">' + s.alpa + ' alpa</div>' : ''); } }]),
      filter: [{ k: 'predikat', label: 'Predikat' }],
      klik: function (s) { ASM.ke({ tab: 'analisis', kelas: k.id, NIS: s.NIS, periode: q.periode }); }
    });
    if (h.mapel.length) $('#t-matriks', w).insertAdjacentHTML('beforeend', '<div class="mini redup" style="padding:0 16px 14px">' + h.mapel.map(function (m) { return '<b>' + esc(m.id) + '</b> ' + esc(m.nama); }).join(' · ') + '</div>');
    $('#pilih-kelas', w).onchange = function () { ASM.ke({ tab: 'analisis', kelas: this.value, periode: q.periode }); };
  }
};

/* =====================================================================
 * LAPORAN PERKEMBANGAN PER SISWA (bahasa sederhana untuk orang tua)
 * ===================================================================== */
var Laporan = {
  tampil: function (ctx, w, h) {
    var s = h.siswa, r = h.ringkas, q = ctx.q, staf = ASM.staf(), ot = Sesi.punya('OT'), sapa = staf ? 'siswa' : ot ? 'ananda' : 'kamu';
    var depan = String(s.nama).split(' ')[0], hd = h.hadir || {};
    var anak = h.anak.length > 1 ? '<div class="baris" style="margin-bottom:14px">' + h.anak.map(function (a) { return '<button class="chip' + (a.NIS === s.NIS ? ' on' : '') + '" data-aksi="anak" data-v="' + esc(a.NIS) + '">' + esc(a.nama) + ' · ' + esc(a.kelas) + '</button>'; }).join('') + '</div>' : '';
    var wa = ot && h.wali.hp ? waLink(h.wali.hp, 'Assalamu\'alaikum ' + (h.wali.nama || 'Bapak/Ibu wali kelas') + ', saya orang tua dari ' + s.nama + ' (kelas ' + s.kelas + '). Saya ingin berdiskusi tentang laporan perkembangan belajar ananda.') : '';
    var mapel = h.mapel.length ? h.mapel.map(function (m) {
      return '<details class="lapor-mapel"><summary><div class="nm"><b>' + esc(m.nama) + '</b><small>' + m.jumlah + ' penilaian · terakhir ' + m.terakhir + '</small></div><div class="bt">' + ASM.batangKKM(m.rata, m.kkm, m.rataKelas) + '</div>' +
        '<div class="ni"><b style="color:' + ASM.warnaNilai(m.rata, m.kkm) + '">' + m.rata + '</b>' + ASM.tren(m.tren, m.selisih) + '</div><div class="st">' + lencana(m.predikat, ASM.warnaPredikat(m.predikat)) + '</div></summary>' +
        '<div class="lapor-rinci"><div class="mini redup">KKM ' + m.kkm + (m.rataKelas != null ? ' · rata-rata kelas ' + m.rataKelas : '') + ' · tertinggi ' + m.tertinggi + ' · terendah ' + m.terendah + '</div>' + (m.nilai.length > 1 ? Grafik.garis(m.nilai.map(function (x) { return F.tgl(x.t).replace(/ \d{4}$/, ''); }), [{ nama: m.nama, data: m.nilai.map(function (x) { return x.v; }) }], { maks: 100, tinggi: 150 }) : '') +
        '<table class="t"><tbody>' + m.nilai.slice().reverse().map(function (x) { return '<tr><td>' + F.tgl(x.t) + '</td><td>' + esc(x.j) + ' <span class="mini redup">' + esc(x.jn) + '</span></td><td class="angka"><b style="color:' + ASM.warnaNilai(x.v, m.kkm) + '">' + x.v + '</b></td></tr>'; }).join('') + '</tbody></table></div></details>';
    }).join('') : kosong('Belum ada nilai pada periode ini.', 'award');
    w.innerHTML = (staf ? '<a class="btn hantu kecil" style="margin-bottom:10px" href="#/asesmen?tab=analisis' + (q.kelas ? '&kelas=' + encodeURIComponent(q.kelas) : '') + (q.periode ? '&periode=' + q.periode : '') + '">' + ik('chevL', 'k') + ' Kembali ke analisis kelas</a>' : '') + anak +
      '<div class="lapor-hero"><div class="lapor-identitas">' + avatar(s.nama, s.foto_id, 'sedang') + '<div style="min-width:0"><div class="lapor-label">Laporan Perkembangan Akademik</div><h2>' + esc(s.nama) + '</h2><div class="kecil">Kelas ' + esc(s.kelas) + ' · NIS ' + esc(s.NIS) + ' · ' + esc(h.periode.label) + '</div></div></div>' +
      '<div class="lapor-skor"><div class="n">' + (h.mapel.length ? r.rata : '–') + '</div><div class="k">rata-rata nilai' + (r.rataKelas != null ? ' · kelas ' + r.rataKelas : '') + '</div>' + (h.mapel.length ? '<span class="lencana ' + ASM.warnaPredikat(r.predikat) + '">' + esc(r.predikat) + '</span>' : '') + '</div></div>' +
      '<div class="baris antara" style="margin:14px 0">' + ASM.chipPeriode(q.periode) + '<div class="baris">' + (wa ? '<a class="btn kecil" target="_blank" rel="noopener" href="' + esc(wa) + '">' + ik('whatsapp', 'k') + ' Hubungi wali kelas</a>' : '') + '<button class="btn kecil emas" data-aksi="cetak-lapor">' + ik('print', 'k') + ' Cetak laporan</button></div></div>' +
      '<div class="grid g4" style="margin-bottom:16px">' + kpi({ t: 'Mapel Tuntas', n: r.tuntas + '<small>/' + h.mapel.length + '</small>', k: r.belumTuntas ? r.belumTuntas + ' mapel perlu pendampingan' : 'semua mencapai KKM', ikon: 'checkCircle', warna: r.belumTuntas ? 'emas' : '' }) +
      (r.peringkat ? kpi({ t: 'Peringkat Kelas', n: r.peringkat + '<small>/' + r.jumlahSiswa + '</small>', k: 'berdasarkan rata-rata', ikon: 'award', warna: 'ungu' }) : kpi({ t: 'Penilaian', n: r.penilaian, k: 'nilai tercatat', ikon: 'clipboard', warna: 'ungu' })) +
      kpi({ t: 'Kehadiran', n: hd.persen != null ? hd.persen + '%' : '–', k: hd.sesi ? (hd.A ? hd.A + ' kali alpa' : 'tanpa alpa') : 'belum ada data', ikon: 'calendar', warna: hd.persen != null && hd.persen < 85 ? 'merah' : 'biru' }) +
      kpi({ t: 'Ujian CBT', n: h.cbt.jumlah, k: h.cbt.rata != null ? 'rata-rata ' + h.cbt.rata : 'belum ada', ikon: 'monitor' }) + '</div>' +
      '<div class="grid g84">' + kartu(staf ? 'Ringkasan Perkembangan' : ot ? 'Ringkasan untuk Orang Tua' : 'Ringkasan Belajarmu', '<div class="narasi">' + h.narasi.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') + '</div>', { ikon: 'chat' }) +
      kartu(ot ? 'Saran Pendampingan di Rumah' : staf ? 'Saran Tindak Lanjut' : 'Saran untukmu', '<ul class="daftar-saran">' + h.saran.map(function (p) { return '<li>' + ik('checkCircle', 'k') + '<span>' + esc(p) + '</span></li>'; }).join('') + '</ul>', { ikon: 'heart' }) + '</div>' +
      kartu('Capaian per Mata Pelajaran', (h.mapel.length ? '<div class="lapor-legenda"><span><i class="ok"></i>Nilai rata-rata</span><span><i class="kkm"></i>Batas KKM</span><span><i class="kls"></i>Rata-rata kelas</span><span>' + ASM.tren('naik') + ' naik · ' + ASM.tren('turun') + ' turun</span><span class="redup">Klik mapel untuk melihat rincian</span></div>' : '') + mapel, { ikon: 'book', kelas: 'mt' }) +
      '<div class="grid g84" style="margin-top:16px">' + kartu('Perkembangan dari Waktu ke Waktu', h.bulanan.label.length > 1 ? Grafik.garis(h.bulanan.label, [{ nama: depan, data: h.bulanan.siswa }, { nama: 'Rata-rata kelas', data: h.bulanan.kelas, warna: '#F2A81D' }], { maks: 100, tinggi: 210 }) : kosong('Grafik muncul setelah ada nilai minimal dua bulan.', 'chart'), { ikon: 'naik' }) +
      kartu('Cara Membaca Laporan', '<ul class="cara-baca"><li><b>KKM</b> (Kriteria Ketuntasan Minimal) adalah nilai minimal agar ' + sapa + ' dianggap menguasai materi.</li><li><b>Predikat</b>: Sangat Baik ≥ 90 · Baik ≥ 80 · Cukup ≥ KKM · Perlu Bimbingan &lt; KKM.</li><li><b>Tren</b> membandingkan dua penilaian terakhir dengan penilaian sebelumnya (berubah ≥ 5 poin).</li><li>Nilai diperbarui otomatis setiap guru memasukkan nilai atau ujian CBT dinilai.</li></ul>', { ikon: 'tanya' }) + '</div>' +
      '<div id="t-riwayat" style="margin-top:16px"></div>' + '<div class="mini redup" style="margin-top:10px;text-align:right">Diperbarui ' + F.tglJam(h.dibuat) + ' WIB</div>';
    Tabel.buat($('#t-riwayat', w), { judul: 'Riwayat Nilai', ikon: 'award', data: h.riwayat.map(function (x, i) { return Object.assign({ id: i }, x); }), st: ctx.st.riw = ctx.st.riw || {}, urutAwal: ['tanggal', -1], ekspor: { nama: 'Nilai ' + s.nama },
      kolom: [{ k: 'tanggal', label: 'Tanggal', fmt: F.tgl }, { k: 'mapel', label: 'Mapel' }, { k: 'judul', label: 'Penilaian', fmt: function (v, x) { return esc(v) + ' <span class="mini redup">' + esc(x.jenis) + '</span>'; } },
        { k: 'nilai', label: 'Nilai', angka: true, fmt: function (v, x) { return '<b style="color:' + ASM.warnaNilai(v, x.kkm) + '">' + v + '</b>'; } }, { k: 'kkm', label: 'KKM', angka: true }, { k: 'rataKelas', label: 'Rata kelas', angka: true }],
      filter: [{ k: 'mapel', label: 'Mapel' }, { k: 'jenis', label: 'Jenis' }] });
    ctx.aksi('anak', function (d) { ASM.ke({ tab: q.tab, NIS: d.v, periode: q.periode }); });
    ctx.aksi('cetak-lapor', function () { Laporan.cetak(h); });
  },
  cetak: function (h) {
    var s = h.siswa, r = h.ringkas, hd = h.hadir || {};
    var sk = Cetak.sekolah();
    Cetak.buka('Laporan Perkembangan ' + s.nama, Cetak.kop() + Cetak.judul('LAPORAN PERKEMBANGAN AKADEMIK SISWA', '', h.periode.label) +
      '<table style="margin-bottom:12px"><tbody><tr><td style="width:24%">Nama siswa</td><td><b>' + esc(s.nama) + '</b></td><td style="width:20%">Kelas</td><td>' + esc(s.kelas) + '</td></tr><tr><td>NIS</td><td>' + esc(s.NIS) + '</td><td>Wali kelas</td><td>' + esc(h.wali.nama || '–') + '</td></tr>' +
      '<tr><td>Rata-rata nilai</td><td><b>' + r.rata + '</b> (' + esc(r.predikat) + ')' + (r.rataKelas != null ? ' · rata kelas ' + r.rataKelas : '') + '</td><td>Kehadiran</td><td>' + (hd.persen != null ? hd.persen + '% · S ' + hd.S + ' · I ' + hd.I + ' · A ' + hd.A : '–') + '</td></tr></tbody></table>' +
      '<h4 style="margin:10px 0 4px">A. Ringkasan</h4>' + h.narasi.map(function (p) { return '<p style="margin:0 0 6px;text-align:justify">' + esc(p) + '</p>'; }).join('') +
      '<h4 style="margin:12px 0 4px">B. Capaian per Mata Pelajaran</h4><table><thead><tr><th>No</th><th>Mata Pelajaran</th><th>KKM</th><th>Rata-rata</th><th>Rata Kelas</th><th>Tren</th><th>Predikat</th></tr></thead><tbody>' +
      h.mapel.map(function (m, i) { return '<tr><td>' + (i + 1) + '</td><td>' + esc(m.nama) + '</td><td class="tengah">' + m.kkm + '</td><td class="tengah"><b>' + m.rata + '</b></td><td class="tengah">' + (m.rataKelas == null ? '–' : m.rataKelas) + '</td><td>' + (m.tren === 'naik' ? 'Naik (+' + m.selisih + ')' : m.tren === 'turun' ? 'Turun (' + m.selisih + ')' : 'Stabil') + '</td><td>' + esc(m.predikat) + '</td></tr>'; }).join('') + '</tbody></table>' +
      '<h4 style="margin:12px 0 4px">C. Saran untuk Orang Tua</h4><ol style="margin:0;padding-left:20px">' + h.saran.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ol>' +
      Cetak.ttd({ tempat: sk.kota, baris: [
        [{ atas: 'Mengetahui,', jabatan: 'Orang Tua / Wali' }, { jabatan: 'Wali Kelas', nama: h.wali.nama, nip: h.wali.nip }],
        { blok: [{ atas: 'Mengetahui,', jabatan: 'Kepala ' + sk.nama, nama: sk.kepala_sekolah, nip: sk.nip_kepala }], rata: 'tengah' }
      ] }) + Cetak.kaki('Dicetak dari SIMONIKA Terpadu · data per ' + F.tglJam(h.dibuat) + ' WIB'));
  }
};

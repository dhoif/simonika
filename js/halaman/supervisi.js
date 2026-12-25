/* =====================================================================
 * SIMONIKA v1.6 — E-KINERJA › SUPERVISI AKADEMIK
 * Sebelum (verifikasi berkas administrasi + nilai & catatan pengawas)
 * → Proses (jadwal, pelaksanaan & tempat; pengumuman hanya untuk guru yang
 *   administrasinya lengkap) → Penilaian (instrumen 1–4) → SK bernomor.
 * ===================================================================== */
var Supervisi = {
  WARNA: { Belum: '', Draft: 'emas', Diajukan: 'emas', 'Perlu Revisi': 'merah', Terverifikasi: 'biru', Terjadwal: 'biru', Selesai: 'hijau' },
  TAHAP: [['adm', 'Administrasi', 'clipboard', 'Unggah & verifikasi berkas'], ['jadwal', 'Jadwal', 'calendar', 'Pengumuman, waktu & tempat'], ['obs', 'Pelaksanaan', 'eye', 'Observasi kelas & penilaian'], ['sk', 'SK Supervisi', 'award', 'Surat keterangan terbit']],
  status: function (s) { return '<span class="lencana ' + (this.WARNA[s] || '') + '">' + esc(s === 'Belum' ? 'Belum mulai' : s) + '</span>'; },
  langkahKe: function (s) { return { Belum: 0, Draft: 0, Diajukan: 0, 'Perlu Revisi': 0, Terverifikasi: 1, Terjadwal: 2, Selesai: 4 }[s] || 0; },
  alur: function (s) {
    var n = this.langkahKe(s);
    return '<ol class="spv-alur">' + this.TAHAP.map(function (t, i) { return '<li class="' + (i < n ? 'ok' : i === n ? 'kini' : '') + '"><span class="spv-bul">' + (i < n ? ik('check', 'k') : ik(t[2], 'k')) + '</span><div><b>' + esc(t[1]) + '</b><small>' + esc(t[3]) + '</small></div></li>'; }).join('') + '</ol>';
  },
  meter: function (k) {
    var p = k.wajib ? Math.round(k.isi / k.wajib * 100) : 0;
    return '<div class="spv-meter"><div class="spv-meter-t"><span>Kelengkapan administrasi wajib</span><b>' + k.isi + '/' + k.wajib + '</b></div><div class="spv-jalur"><i style="width:' + p + '%"></i></div></div>';
  },
  jadwalTeks: function (r) { return SuratTU.tglPanjang(r.tanggal) + (r.jam ? ', pukul ' + r.jam + ' WIB' : ''); },

  render: function (ctx, tab) {
    var S = this;
    return Q('supervisi.data', { periode: ctx.q.per || '' }).then(function (d) {
      if (ctx.basi()) return;
      S.d = d;
      var per = '<div class="spv-per"><label class="mini redup" for="spv-per">Semester</label><select id="spv-per" class="pilih-kecil">' + d.daftarPeriode.map(function (p) { return '<option value="' + esc(p) + '"' + (p === d.periode ? ' selected' : '') + '>' + esc(p.replace(/-S1$/, ' · Ganjil').replace(/-S2$/, ' · Genap')) + '</option>'; }).join('') + '</select></div>';
      var html = tab + '<div class="spv-kepala"><div><h2 class="spv-judul">' + ik('award') + ' Supervisi Akademik</h2><p class="redup kecil">' + esc(d.labelPeriode) + ' · verifikasi administrasi → jadwal & tempat → observasi & penilaian → SK supervisi</p></div>' + per + '</div>';
      if (d.saya) html += S.bagianGuru(d.saya, d);
      if (d.penilai) html += S.bagianPenilai(d);
      if (!d.saya && !d.penilai) html += kosong('Supervisi akademik berlaku untuk guru. Akun Anda belum terhubung ke data guru.', 'award');
      ctx.el.innerHTML = html;
      if (d.penilai) S.tabel(ctx, d);
      ctx.on('change', '#spv-per', function (e, el) { Router.ke('ekinerja', { tab: 'supervisi', per: el.value }); });
      S.pasang(ctx, d);
    });
  },

  /* ---------- tampilan guru ---------- */
  bagianGuru: function (r, d) {
    var S = this, k = r.kelengkapan, bisaUbah = ['Belum', 'Draft', 'Perlu Revisi'].indexOf(r.status) >= 0;
    var docs = d.adm.map(function (x) {
      var a = r.adm[x.k] || {}, cek = a.v === 'ok' ? '<span class="lencana hijau kecil">' + ik('check', 'k') + ' Sesuai</span>' : a.v === 'kurang' ? '<span class="lencana merah kecil">Perlu perbaikan</span>' : a.u ? '<span class="lencana kecil">Belum dicek</span>' : '';
      return '<li class="spv-dok' + (a.u ? ' ada' : '') + '"><span class="spv-dok-ik">' + ik(a.u ? 'checkCircle' : 'file', 'k') + '</span><div class="isi-lebar"><b>' + esc(x.l) + (x.w ? ' <span class="wajib">*</span>' : '') + '</b>' +
        (a.u ? '<a class="mini" href="' + esc(a.u) + '" target="_blank" rel="noopener">' + esc(BerkasKu.host(a.u) || 'Buka tautan') + ' ↗</a>' : '<span class="mini redup">belum diunggah</span>') + (a.c ? '<div class="mini spv-cat">' + ik('chat', 'k') + ' ' + esc(a.c) + '</div>' : '') + '</div>' + cek + '</li>';
    }).join('');
    var umum;
    if (r.status === 'Terjadwal') umum = '<div class="spv-umum">' + ik('megaphone') + '<div><b>Pengumuman Supervisi Akademik</b><p>Anda dijadwalkan disupervisi pada <b>' + esc(S.jadwalTeks(r)) + '</b> di <b>' + esc(r.tempat) + '</b>' + (r.kelas ? ', kelas <b>' + esc(r.kelas) + '</b>' : '') + (r.mapel ? ', mapel <b>' + esc(r.mapel) + '</b>' : '') + '. Supervisor: <b>' + esc(r.supervisor || '–') + '</b>.</p><p class="mini">Siapkan modul ajar dan perangkat yang telah diverifikasi. Pengumuman juga dikirim melalui notifikasi aplikasi & WhatsApp.</p></div></div>';
    else if (r.status === 'Selesai') umum = '<div class="spv-hasil"><div class="spv-skor"><span>' + esc(String(r.nilai).replace('.', ',')) + '</span><small>' + esc(r.predikat) + '</small></div><div class="isi-lebar"><b>Supervisi selesai · ' + esc(F.tgl(r.tgl_obs || r.tanggal, true)) + '</b>' +
      '<p class="kecil">' + (r.catatan ? '<b>Catatan:</b> ' + esc(r.catatan) + '<br>' : '') + (r.tindak_lanjut ? '<b>Tindak lanjut:</b> ' + esc(r.tindak_lanjut) : '') + '</p>' +
      '<div class="baris-aksi"><button class="btn emas kecil" data-aksi="spv-sk" data-id="' + esc(r.id) + '">' + ik('print', 'k') + ' Cetak SK Supervisi</button><span class="mini redup mono">' + esc(r.no_sk) + '</span></div></div></div>';
    else if (r.status === 'Terverifikasi') umum = '<div class="info hijau">' + ik('checkCircle') + '<span>Administrasi Anda <b>lengkap & terverifikasi</b>' + (r.nilai_adm !== '' ? ' dengan nilai <b>' + esc(r.nilai_adm) + '</b>' : '') + '. Anda akan menerima <b>pengumuman jadwal supervisi</b> setelah pengawas/pimpinan menetapkan waktu & tempat.</span></div>';
    else if (r.status === 'Diajukan') umum = '<div class="info">' + ik('clock') + '<span>Administrasi sudah diajukan dan <b>menunggu verifikasi</b> pengawas/pimpinan. Pengumuman jadwal hanya dikirim kepada guru yang administrasinya lengkap & terverifikasi.</span></div>';
    else umum = '<div class="info emas">' + ik('alert') + '<span>' + (r.status === 'Perlu Revisi' ? '<b>Dikembalikan untuk direvisi.</b> ' + esc(r.catatan_adm || '') + ' ' : '') + 'Lengkapi <b>' + k.wajib + ' dokumen wajib</b> administrasi pembelajaran (tautan Google Drive), lalu <b>Ajukan</b>. Hanya guru yang administrasinya <b>lengkap & terverifikasi</b> yang menerima pengumuman supervisi.' + (k.kurang.length && k.kurang.length < k.wajib ? ' Belum ada: ' + esc(k.kurang.join(', ')) + '.' : '') + '</span></div>';
    var nilaiAdm = r.nilai_adm !== '' && r.nilai_adm != null ? '<div class="spv-nadm"><small>Nilai administrasi</small><b>' + esc(r.nilai_adm) + '</b>' + (r.penilai_adm ? '<span class="mini redup">' + esc(r.penilai_adm) + '</span>' : '') + (r.catatan_adm && r.status !== 'Perlu Revisi' ? '<span class="mini">' + esc(r.catatan_adm) + '</span>' : '') + '</div>' : '';
    return kartu('Supervisi Saya', '<div class="spv-saya-atas">' + avatar(r.nama, r.foto_id, 'sedang') + '<div class="isi-lebar"><b>' + esc(r.nama) + '</b><small>' + esc(r.jabatan || 'Guru') + ' · NIP/NBM ' + esc(r.NIP) + '</small></div>' + S.status(r.status) + '</div>' +
      S.alur(r.status) + umum + '<div class="spv-grid2"><div>' + S.meter(k) + '<ul class="spv-dok-list">' + docs + '</ul>' +
      (bisaUbah ? '<div class="baris-aksi" style="margin-top:12px"><button class="btn emas" data-aksi="spv-adm">' + ik('link', 'k') + ' ' + (k.isi ? 'Ubah' : 'Isi') + ' Tautan Administrasi</button>' + (k.lengkap ? '<button class="btn hijau" data-aksi="spv-ajukan">' + ik('send', 'k') + ' Ajukan Verifikasi</button>' : '') + '</div>' : '') + '</div>' +
      '<div>' + nilaiAdm + (r.status === 'Terjadwal' || r.status === 'Selesai' ? '<div class="spv-jadwal-kotak"><div class="mini redup">JADWAL & TEMPAT</div><b>' + esc(S.jadwalTeks(r)) + '</b><div class="kecil">' + esc(r.tempat || '–') + (r.kelas ? ' · ' + esc(r.kelas) : '') + (r.mapel ? ' · ' + esc(r.mapel) : '') + '</div><div class="mini redup">Supervisor: ' + esc(r.supervisor || '–') + '</div></div>' : '') +
      '<div class="spv-ket mini redup">' + ik('info', 'k') + '<span>Nilai administrasi otomatis masuk SKP <b>"' + esc(SKP_INDIKATOR.Guru[0]) + '"</b> dan nilai observasi masuk <b>"' + esc(SKP_INDIKATOR.Guru[1]) + '"</b> (status Valid).</span></div></div></div>', { ikon: 'user', kelas: 'spv-saya' });
  },

  /* ---------- tampilan pengawas / pimpinan ---------- */
  bagianPenilai: function (d) {
    var st = d.ringkas || {}, n = function (k) { return st[k] || 0; };
    return '<div class="grid spv-kpi" style="margin:16px 0">' +
      kpi({ t: 'Belum / Draft', n: n('Belum') + n('Draft'), k: 'belum mengajukan', ikon: 'file' }) + kpi({ t: 'Menunggu Verifikasi', n: n('Diajukan'), k: 'administrasi diajukan', ikon: 'clock', warna: 'emas' }) +
      kpi({ t: 'Perlu Revisi', n: n('Perlu Revisi'), k: 'dikembalikan', ikon: 'alert', warna: 'merah' }) + kpi({ t: 'Siap Dijadwalkan', n: n('Terverifikasi'), k: 'lengkap & terverifikasi', ikon: 'checkCircle', warna: 'biru' }) +
      kpi({ t: 'Terjadwal', n: n('Terjadwal'), k: 'menunggu observasi', ikon: 'calendar', warna: 'biru' }) + kpi({ t: 'Selesai', n: n('Selesai'), k: 'SK terbit', ikon: 'award', warna: 'hijau' }) + '</div>' +
      '<div class="info" style="margin-bottom:14px">' + ik('award') + '<span>Sebagai <b>' + esc(Sesi.me.peranLabel || 'penilai') + '</b>: (1) <b>Verifikasi</b> tiap berkas administrasi serta beri <b>nilai & catatan</b> — otomatis menjadi nilai SKP guru; (2) <b>Jadwalkan</b> waktu & tempat — pengumuman hanya terkirim ke guru yang administrasinya lengkap & terverifikasi; (3) <b>Nilai</b> observasi dengan instrumen 1–4; (4) SK Telah Melaksanakan Supervisi terbit otomatis dengan nomor agenda TU.</span></div>' +
      '<div id="t-spv"></div>';
  },
  tabel: function (ctx, d) {
    var S = this, rows = d.daftar.map(function (r) { return Object.assign({ _status: r.status, _lengkap: r.kelengkapan.isi + '/' + r.kelengkapan.wajib, _jadwal: r.tanggal ? F.tgl(r.tanggal) + (r.jam ? ' ' + r.jam : '') : '' }, r); });
    Sumber.tabel($('#t-spv', ctx.el), ctx, rows, {
      r: 'supervisi-guru', judul: 'Supervisi Guru · ' + d.labelPeriode, ikon: 'users', tulis: false, satuan: 'Guru', urutAwal: ['nama', 1], cariJuga: ['NIP', 'mapel', 'tempat'],
      ekspor: { nama: 'Rekap Supervisi ' + d.periode, sub: d.labelPeriode },
      alat: '<button class="btn emas" data-aksi="spv-jadwal">' + ik('calendar', 'k') + ' Jadwalkan Supervisi</button>',
      kolom: [{ k: 'nama', label: 'Guru', fmt: function (v, r) { return '<div class="sel-orang">' + avatar(v, r.foto_id) + '<div><b>' + esc(v) + '</b><small>' + esc(r.jabatan || r.NIP) + '</small></div></div>'; } },
        { k: '_lengkap', label: 'Administrasi', fmt: function (v, r) { var k = r.kelengkapan, p = Math.round(k.isi / k.wajib * 100); return '<div class="spv-mini"><div class="spv-jalur"><i style="width:' + p + '%"></i></div><span>' + esc(v) + (r.nilai_adm !== '' && r.nilai_adm != null ? ' · nilai <b>' + esc(r.nilai_adm) + '</b>' : '') + '</span></div>'; }, ekspor: function (r) { return r._lengkap + (r.nilai_adm !== '' ? ' (nilai ' + r.nilai_adm + ')' : ''); } },
        { k: '_status', label: 'Tahap', fmt: function (v) { return S.status(v); } },
        { k: '_jadwal', label: 'Jadwal & tempat', fmt: function (v, r) { return v ? '<b>' + esc(v) + '</b><div class="mini redup">' + esc(r.tempat) + (r.kelas ? ' · ' + esc(r.kelas) : '') + '</div>' : '<span class="mini redup">–</span>'; } },
        { k: 'nilai', label: 'Nilai', angka: true, fmt: function (v, r) { return v === '' || v == null ? '–' : '<b>' + esc(String(v).replace('.', ',')) + '</b><div class="mini redup">' + esc(r.predikat) + '</div>'; } }],
      filter: [{ k: '_status', label: 'Tahap' }],
      kosong: 'Belum ada data guru aktif.',
      aksiLain: function (r) {
        var b = '', s = r.status;
        if (['Diajukan', 'Perlu Revisi', 'Terverifikasi'].indexOf(s) >= 0 && r.id) b += '<button class="btn kecil' + (s === 'Diajukan' ? ' emas' : '') + '" data-aksi="spv-verif" data-id="' + esc(r.id) + '">' + ik('clipboard', 'k') + ' Verifikasi</button>';
        if (s === 'Terverifikasi') b += '<button class="btn kecil" data-aksi="spv-jadwal" data-id="' + esc(r.id) + '">' + ik('calendar', 'k') + ' Jadwalkan</button>';
        if (s === 'Terjadwal') b += '<button class="btn emas kecil" data-aksi="spv-nilai" data-id="' + esc(r.id) + '">' + ik('star', 'k') + ' Nilai</button><button class="tbl-ikon" title="Ubah jadwal" data-aksi="spv-jadwal" data-id="' + esc(r.id) + '">' + ik('edit') + '</button><button class="tbl-ikon" title="Batalkan jadwal" data-aksi="spv-batal" data-id="' + esc(r.id) + '">' + ik('x') + '</button>';
        if (s === 'Selesai') b += '<button class="tbl-ikon" title="Cetak SK" data-aksi="spv-sk" data-id="' + esc(r.id) + '">' + ik('print') + '</button><button class="tbl-ikon" title="Ubah nilai" data-aksi="spv-nilai" data-id="' + esc(r.id) + '">' + ik('edit') + '</button>';
        if (['Belum', 'Draft', 'Perlu Revisi'].indexOf(s) >= 0 && r.no_wa) b += '<a class="tbl-ikon" title="Ingatkan via WhatsApp" target="_blank" rel="noopener" href="' + esc(waLink(r.no_wa, "Assalamu'alaikum " + r.nama + ', mohon melengkapi tautan administrasi pembelajaran di SIMONIKA (E-Kinerja › Supervisi) untuk supervisi akademik ' + d.labelPeriode + '. Belum ada: ' + r.kelengkapan.kurang.join(', ') + '. ' + appUrl() + '#/ekinerja?tab=supervisi')) + '">' + ik('whatsapp') + '</a>';
        return b;
      },
      klik: function (r) { S.detail(r); }
    });
  },
  cari: function (id) { return ((this.d && this.d.daftar) || []).concat(this.d && this.d.saya ? [this.d.saya] : []).filter(function (r) { return r.id === id; })[0]; },
  pasang: function (ctx, d) {
    var S = this;
    ctx.aksi('spv-adm', function () { S.formAdm(d.saya, d, false); });
    ctx.aksi('spv-ajukan', function (x, b) {
      var a = {}; Object.keys(d.saya.adm).forEach(function (k) { a[k] = d.saya.adm[k].u; });
      UI.konfirmasi('Ajukan administrasi pembelajaran untuk diverifikasi pengawas/pimpinan? Setelah diajukan, tautan tidak dapat diubah kecuali dikembalikan untuk revisi.', { ok: 'Ajukan' }).then(function (ya) {
        if (ya) UI.sibuk(b, T('supervisi.simpanAdm', { periode: d.periode, adm: a, ajukan: true })).then(function () { UI.toast('Administrasi diajukan untuk diverifikasi.', 'sukses'); Router.muatUlang(); }, UI.galat);
      });
    });
    ctx.aksi('spv-verif', function (x) { S.formVerif(S.cari(x.id), d); });
    ctx.aksi('spv-jadwal', function (x) { S.formJadwal(x.id ? S.cari(x.id) : null, d); });
    ctx.aksi('spv-batal', function (x, b) { var r = S.cari(x.id); UI.konfirmasi('Batalkan jadwal supervisi <b>' + esc(r.nama) + '</b>? Status kembali menjadi Terverifikasi.', { bahaya: true, ok: 'Batalkan jadwal' }).then(function (ya) { if (ya) UI.sibuk(b, T('supervisi.batalJadwal', { id: r.id })).then(function () { UI.toast('Jadwal dibatalkan.', 'sukses'); Router.muatUlang(); }, UI.galat); }); });
    ctx.aksi('spv-nilai', function (x) { S.formNilai(S.cari(x.id), d); });
    ctx.aksi('spv-sk', function (x) { S.cetakSK({ id: x.id }); });
  },
  detail: function (r) {
    var d = this.d, S = this;
    UI.modal({ judul: 'Supervisi · ' + r.nama, lebar: 'lebar', isi: S.alur(r.status) + S.meter(r.kelengkapan) + '<table class="t"><thead><tr><th>Dokumen administrasi</th><th>Tautan</th><th>Hasil cek</th></tr></thead><tbody>' + d.adm.map(function (x) {
      var a = r.adm[x.k] || {};
      return '<tr><td>' + esc(x.l) + (x.w ? ' <span class="wajib">*</span>' : '') + '</td><td>' + (a.u ? '<a href="' + esc(a.u) + '" target="_blank" rel="noopener">Buka ↗</a>' : '<span class="redup">–</span>') + '</td><td>' + (a.v === 'ok' ? lencana('Sesuai', 'hijau') : a.v === 'kurang' ? lencana('Kurang', 'merah') : '–') + (a.c ? '<div class="mini">' + esc(a.c) + '</div>' : '') + '</td></tr>';
    }).join('') + '</tbody></table>' + (r.nilai_adm !== '' ? '<p class="kecil" style="margin-top:10px"><b>Nilai administrasi:</b> ' + esc(r.nilai_adm) + ' · ' + esc(r.penilai_adm || '') + (r.catatan_adm ? '<br><b>Catatan:</b> ' + esc(r.catatan_adm) : '') + '</p>' : '') +
      (r.tanggal ? '<p class="kecil"><b>Jadwal:</b> ' + esc(S.jadwalTeks(r)) + ' · ' + esc(r.tempat) + ' · Supervisor ' + esc(r.supervisor || '–') + '</p>' : '') +
      (r.status === 'Selesai' ? '<p class="kecil"><b>Nilai observasi:</b> ' + esc(String(r.nilai).replace('.', ',')) + ' (' + esc(r.predikat) + ') · SK ' + esc(r.no_sk) + '</p>' : '') });
  },
  formAdm: function (r, d) {
    UI.formModal({ judul: 'Tautan Administrasi Pembelajaran', lebar: 'lebar', tombol: 'Simpan', sukses: false,
      atas: '<div class="info" style="margin-bottom:12px">' + ik('link') + '<span>Simpan tiap dokumen di Google Drive, atur <i>Bagikan → Siapa saja yang memiliki link (pelihat)</i>, lalu tempel tautannya. Bertanda <span class="wajib">*</span> wajib. Centang <b>Ajukan</b> bila semua dokumen wajib sudah lengkap.</span></div>',
      bidang: d.adm.map(function (x) { return { k: x.k, label: x.l + (x.w ? ' *' : ' (opsional)'), tipe: 'url', penuh: true, ph: 'https://drive.google.com/…' }; }).concat([{ k: 'ajukan', label: 'Pengajuan', tipe: 'centang', teks: 'Ajukan untuk diverifikasi pengawas/pimpinan setelah disimpan', penuh: true }]),
      nilai: (function () { var o = {}; Object.keys(r.adm).forEach(function (k) { o[k] = r.adm[k].u; }); return o; })(),
      simpan: function (x) { var aj = x.ajukan === true || /^(y|ya|on|true|1)$/i.test(String(x.ajukan)); delete x.ajukan; return T('supervisi.simpanAdm', { periode: d.periode, adm: x, ajukan: aj }); },
      setelah: function (h) { UI.toast(h.status === 'Diajukan' ? 'Administrasi diajukan untuk diverifikasi.' : 'Tautan tersimpan (' + h.kelengkapan.isi + '/' + h.kelengkapan.wajib + ' dokumen wajib).', 'sukses'); Router.muatUlang(); } });
  },
  formVerif: function (r, d) {
    if (!r) return;
    var baris = d.adm.map(function (x) {
      var a = r.adm[x.k] || {};
      return '<div class="spv-v" data-k="' + x.k + '"><div class="spv-v-l"><b>' + esc(x.l) + (x.w ? ' <span class="wajib">*</span>' : '') + '</b>' + (a.u ? '<a class="mini" href="' + esc(a.u) + '" target="_blank" rel="noopener">Buka dokumen ↗</a>' : '<span class="mini redup">belum diunggah</span>') + '</div>' +
        (a.u ? '<div class="spv-seg"><label><input type="radio" name="v-' + x.k + '" value="ok"' + (a.v === 'ok' ? ' checked' : '') + '> Sesuai</label><label><input type="radio" name="v-' + x.k + '" value="kurang"' + (a.v === 'kurang' ? ' checked' : '') + '> Kurang</label></div><input class="spv-v-c" placeholder="Catatan (opsional)" value="' + esc(a.c || '') + '" maxlength="300">' : '<span class="lencana merah kecil">Belum ada</span>') + '</div>';
    }).join('');
    var m = UI.modal({ judul: 'Verifikasi Administrasi · ' + r.nama, lebar: 'lebar', isi: '<div class="sbk-ringkas">' + avatar(r.nama, r.foto_id) + '<div><b>' + esc(r.nama) + '</b><small>' + esc(r.jabatan) + ' · ' + esc(d.labelPeriode) + ' · ' + r.kelengkapan.isi + '/' + r.kelengkapan.wajib + ' dokumen wajib diunggah</small></div></div>' +
      '<div class="spv-v-semua"><button type="button" class="btn kecil" id="spv-semua-ok">' + ik('check', 'k') + ' Tandai semua yang ada: Sesuai</button></div><div class="spv-v-list">' + baris + '</div>' +
      '<div class="form" style="margin-top:12px"><div class="bidang"><label for="spv-nadm">Nilai administrasi (0–100) <span class="wajib">*</span></label><input id="spv-nadm" type="number" min="0" max="100" step="1" value="' + esc(r.nilai_adm) + '"><div class="bantu" id="spv-saran"></div></div>' +
      '<div class="bidang penuh"><label for="spv-cadm">Catatan untuk guru (masuk catatan SKP)</label><textarea id="spv-cadm" rows="3" maxlength="1000">' + esc(r.catatan_adm || '') + '</textarea></div></div>',
      kaki: '<button class="btn" data-tutup>Batal</button><button class="btn merah" id="spv-revisi">' + ik('xCircle', 'k') + ' Kembalikan untuk Revisi</button><button class="btn emas" id="spv-ok">' + ik('checkCircle', 'k') + ' Verifikasi Lengkap</button>' });
    var wajib = d.adm.filter(function (x) { return x.w; });
    var saran = function () {
      var ok = wajib.filter(function (x) { var i = $('input[name="v-' + x.k + '"]:checked', m.el); return i && i.value === 'ok'; }).length, opsional = d.adm.filter(function (x) { return !x.w; }).filter(function (x) { var i = $('input[name="v-' + x.k + '"]:checked', m.el); return i && i.value === 'ok'; }).length;
      var s = Math.min(100, Math.round(ok / wajib.length * 90 + opsional * 5));
      $('#spv-saran', m.el).innerHTML = 'Saran otomatis: <b>' + s + '</b> (' + ok + '/' + wajib.length + ' dokumen wajib sesuai' + (opsional ? ', +' + opsional + ' pendukung' : '') + '). <a href="#" id="spv-pakai">Pakai</a>';
      var a = $('#spv-pakai', m.el); if (a) a.onclick = function (e) { e.preventDefault(); $('#spv-nadm', m.el).value = s; };
    };
    m.el.addEventListener('change', saran); saran();
    $('#spv-semua-ok', m.el).onclick = function () { $$('.spv-v input[value=ok]', m.el).forEach(function (i) { i.checked = true; }); saran(); };
    var kirim = function (keputusan, btn) {
      var cek = {}; $$('.spv-v', m.el).forEach(function (el) { var k = el.dataset.k, v = $('input[type=radio]:checked', el), c = $('.spv-v-c', el); cek[k] = { v: v ? v.value : '', c: c ? c.value : '' }; });
      UI.sibuk(btn, T('supervisi.verifikasi', { id: r.id, keputusan: keputusan, cek: cek, nilai_adm: $('#spv-nadm', m.el).value, catatan_adm: $('#spv-cadm', m.el).value })).then(function () {
        m.tutup(); UI.toast(keputusan === 'Terverifikasi' ? 'Administrasi ' + r.nama + ' terverifikasi — nilai masuk SKP.' : 'Dikembalikan ke ' + r.nama + ' untuk direvisi.', 'sukses'); Router.muatUlang();
      }, UI.galat);
    };
    $('#spv-ok', m.el).onclick = function () { kirim('Terverifikasi', this); };
    $('#spv-revisi', m.el).onclick = function () { kirim('Perlu Revisi', this); };
  },
  formJadwal: function (r, d) {
    var siap = d.daftar.filter(function (x) { return x.status === 'Terverifikasi' || x.status === 'Terjadwal'; });
    if (!siap.length) return UI.toast('Belum ada guru yang administrasinya lengkap & terverifikasi. Pengumuman supervisi hanya dapat dikirim kepada guru tersebut.', 'galat');
    var besok = (function () { var t = new Date(F.hariIni() + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + (t.getUTCDay() === 6 ? 2 : 1)); return t.toISOString().slice(0, 10); })();
    var mp = {}; Sesi.me && (mp[Sesi.me.nip || Sesi.me.ref] = 1);
    UI.formModal({ judul: r ? 'Jadwal Supervisi · ' + r.nama : 'Jadwalkan & Umumkan Supervisi', lebar: 'lebar', tombol: 'Simpan & Umumkan', sukses: false,
      atas: '<div class="info" style="margin-bottom:12px">' + ik('megaphone') + '<span>Hanya guru berstatus <b>Terverifikasi</b> (administrasi lengkap) yang dapat dipilih. Pengumuman jadwal dikirim ke masing-masing guru melalui notifikasi aplikasi & WhatsApp.</span></div>',
      bidang: [r ? { tipe: 'html', k: '_g', html: '<div class="sbk-ringkas">' + avatar(r.nama, r.foto_id) + '<div><b>' + esc(r.nama) + '</b><small>' + esc(r.jabatan) + ' · administrasi ' + r.kelengkapan.isi + '/' + r.kelengkapan.wajib + (r.nilai_adm !== '' ? ' · nilai ' + esc(r.nilai_adm) : '') + '</small></div></div>' } :
          { k: 'ids', label: 'Guru yang dijadwalkan', tipe: 'multi', wajib: true, opsi: siap.map(function (x) { return [x.id, x.nama + (x.status === 'Terjadwal' ? ' (sudah terjadwal)' : '')]; }) },
        { k: 'tanggal', label: 'Tanggal pelaksanaan', tipe: 'tanggal', wajib: true }, { k: 'jam', label: 'Jam mulai', tipe: 'jam', wajib: true },
        { k: 'tempat', label: 'Tempat', wajib: true, penuh: true, daftar: ['Ruang kelas', 'Laboratorium IPA', 'Laboratorium Komputer', 'Perpustakaan', 'Aula', 'Masjid sekolah'] },
        { k: 'kelas', label: 'Kelas yang diobservasi', ph: 'mis. XI IPA 1' }, { k: 'mapel', label: 'Mata pelajaran', ph: 'mis. Biologi' },
        { k: 'nip_supervisor', label: 'Supervisor', tipe: 'pilih', kosong: '— Saya sendiri —', opsi: (d.supervisor || []).map(function (g) { return [g.NIP, g.nama + (g.jabatan ? ' · ' + g.jabatan : '')]; }), penuh: true }]
        .concat(r ? [] : [{ k: 'selang', label: 'Selang antar-guru (menit)', tipe: 'angka', min: 0, max: 240, bantu: 'Isi mis. 45 agar jam tiap guru berurutan otomatis. 0 = jam sama.' }]),
      nilai: r ? { tanggal: r.tanggal || besok, jam: r.jam || '07:30', tempat: r.tempat || 'Ruang kelas', kelas: r.kelas, mapel: r.mapel, nip_supervisor: r.nip_supervisor } : { tanggal: besok, jam: '07:30', tempat: 'Ruang kelas', selang: 45, ids: siap.filter(function (x) { return x.status === 'Terverifikasi'; }).map(function (x) { return x.id; }).join(' ') },
      simpan: function (x) { if (r) x.ids = r.id; return T('supervisi.jadwal', x); },
      setelah: function (h) { UI.toast(h.dijadwalkan + ' guru dijadwalkan & diberi pengumuman.' + (h.ditolak && h.ditolak.length ? ' Dilewati: ' + h.ditolak.join('; ') : ''), 'sukses'); Router.muatUlang(); } });
  },
  formNilai: function (r, d) {
    if (!r) return;
    var grup = {}, urut = []; d.instrumen.forEach(function (x) { if (!grup[x.g]) { grup[x.g] = []; urut.push(x.g); } grup[x.g].push(x); });
    var no = 0;
    var isi = '<div class="sbk-ringkas">' + avatar(r.nama, r.foto_id) + '<div><b>' + esc(r.nama) + '</b><small>' + esc(this.jadwalTeks(r)) + ' · ' + esc(r.tempat) + (r.kelas ? ' · ' + esc(r.kelas) : '') + (r.mapel ? ' · ' + esc(r.mapel) : '') + '</small></div></div>' +
      '<div class="spv-legenda mini redup">' + Object.keys(d.skor).map(function (k) { return '<span><b>' + k + '</b> ' + esc(d.skor[k]) + '</span>'; }).join('') + '</div>' +
      urut.map(function (g) {
        return '<h4 class="spv-ig">' + esc(g) + '</h4>' + grup[g].map(function (x) {
          no++; var v = r.skor[x.k];
          return '<div class="spv-butir"><span class="spv-no">' + no + '</span><span class="isi-lebar">' + esc(x.l) + '</span><div class="spv-seg spv-skor4" role="radiogroup" aria-label="' + esc(x.l) + '">' + [1, 2, 3, 4].map(function (s) { return '<label title="' + esc(d.skor[s]) + '"><input type="radio" name="s-' + x.k + '" value="' + s + '"' + (+v === s ? ' checked' : '') + '><span>' + s + '</span></label>'; }).join('') + '</div></div>';
        }).join('');
      }).join('') +
      '<div class="spv-total" id="spv-total"></div><div class="form" style="margin-top:10px"><div class="bidang penuh"><label for="spv-cat">Catatan supervisor</label><textarea id="spv-cat" rows="3" maxlength="2000">' + esc(r.catatan || '') + '</textarea></div>' +
      '<div class="bidang penuh"><label for="spv-tl">Rencana tindak lanjut</label><textarea id="spv-tl" rows="2" maxlength="2000">' + esc(r.tindak_lanjut || '') + '</textarea></div></div>';
    var m = UI.modal({ judul: 'Penilaian Observasi Supervisi', lebar: 'lebar', isi: isi, kaki: '<button class="btn" data-tutup>Batal</button><button class="btn emas" id="spv-simpan">' + ik('award', 'k') + ' Simpan Nilai & Terbitkan SK</button>' });
    var hitung = function () {
      var t = 0, n = 0; d.instrumen.forEach(function (x) { var i = $('input[name="s-' + x.k + '"]:checked', m.el); if (i) { t += +i.value; n++; } });
      var nilai = Math.round(t / (d.instrumen.length * 4) * 10000) / 100, pred = nilai >= 91 ? 'Amat Baik' : nilai >= 81 ? 'Baik' : nilai >= 71 ? 'Cukup' : 'Kurang';
      $('#spv-total', m.el).innerHTML = '<span>Terisi <b>' + n + '/' + d.instrumen.length + '</b> butir</span><span>Skor ' + t + '/' + d.instrumen.length * 4 + '</span><span class="spv-total-n">' + (n ? String(nilai).replace('.', ',') : '–') + '</span><span class="lencana ' + (n === d.instrumen.length ? (pred === 'Kurang' ? 'merah' : pred === 'Cukup' ? 'emas' : 'hijau') : '') + '">' + (n === d.instrumen.length ? pred : 'belum lengkap') + '</span>';
    };
    m.el.addEventListener('change', hitung); hitung();
    $('#spv-simpan', m.el).onclick = function () {
      var skor = {}; d.instrumen.forEach(function (x) { var i = $('input[name="s-' + x.k + '"]:checked', m.el); if (i) skor[x.k] = +i.value; });
      if (Object.keys(skor).length < d.instrumen.length) return UI.toast('Semua butir instrumen wajib diberi skor 1–4.', 'galat');
      UI.sibuk(this, T('supervisi.nilai', { id: r.id, skor: skor, catatan: $('#spv-cat', m.el).value, tindak_lanjut: $('#spv-tl', m.el).value })).then(function (h) {
        m.tutup(); Router.muatUlang();
        UI.konfirmasi('Nilai supervisi <b>' + esc(r.nama) + '</b>: <b>' + esc(String(h.nilai).replace('.', ',')) + ' (' + esc(h.predikat) + ')</b>. SK Telah Melaksanakan Supervisi terbit dengan nomor <b class="mono">' + esc(h.no_sk) + '</b> dan tersimpan di Berkasku › Berkas Surat.', { judul: 'Supervisi selesai', ok: 'Cetak SK sekarang' }).then(function (ya) { if (ya) Supervisi.cetakSK({ id: r.id }); });
      }, UI.galat);
    };
  },

  /* ---------- SK Telah Melaksanakan Supervisi ---------- */
  cetakSK: function (o) {
    return Q('supervisi.sk', o).then(function (k) {
      var sk = Cetak.sekolah(), info = function (a, b) { return '<div>' + a + '</div><div>:</div><div>' + b + '</div>'; }, p_ = function (t) { return '<p class="sbk-p">' + t + '</p>'; };
      var smt = /-S1$/.test(k.periode) ? 'Ganjil' : 'Genap', ta = String(k.labelPeriode || '').replace(/^.*?(\d{4}\/\d{4}).*$/, '$1');
      var isi = Cetak.judul('SURAT KETERANGAN', k.no_sk, 'TELAH MELAKSANAKAN SUPERVISI AKADEMIK') +
        p_('Yang bertanda tangan di bawah ini, Kepala ' + esc(sk.nama) + ', menerangkan dengan sesungguhnya bahwa:') +
        '<div class="dok-isian">' + info('Nama', '<b>' + esc(k.nama) + '</b>') + info('NIP / NBM', esc(k.NIP)) + (k.nuptk ? info('NUPTK', esc(k.nuptk)) : '') + info('Jabatan', esc(k.jabatan)) + info('Mata pelajaran', esc(k.mapel || '–')) + info('Unit kerja', esc(sk.nama)) + '</div>' +
        p_('telah melaksanakan <b>Supervisi Akademik</b> pada Semester ' + smt + ' Tahun Pelajaran ' + esc(ta) + ' dengan rincian sebagai berikut:') +
        '<div class="dok-isian">' + info('Hari, tanggal', esc(SuratTU.tglPanjang(k.tanggal))) + (k.jam ? info('Pukul', esc(k.jam) + ' WIB') : '') + info('Tempat / kelas', esc((k.tempat || '–') + (k.kelas ? ' / ' + k.kelas : ''))) + info('Supervisor', esc(k.supervisor || '–') + (k.jabatan_supervisor ? ' (' + esc(k.jabatan_supervisor) + ')' : '')) +
        (k.nilai_adm !== '' && k.nilai_adm != null ? info('Nilai administrasi pembelajaran', '<b>' + esc(k.nilai_adm) + '</b>') : '') + info('Nilai pelaksanaan pembelajaran', '<b>' + esc(String(k.nilai).replace('.', ',')) + '</b>') + info('Predikat', '<b>' + esc(String(k.predikat).toUpperCase()) + '</b>') + '</div>' +
        p_('Surat keterangan ini diberikan sebagai bukti telah dilaksanakannya supervisi akademik dan dapat dipergunakan sebagai bukti dukung Sasaran Kinerja Pegawai (SKP), Penilaian Kinerja Guru (PKG), serta keperluan pengembangan keprofesian berkelanjutan.') +
        p_('Demikian surat keterangan ini dibuat untuk dipergunakan sebagaimana mestinya.') +
        Cetak.ttd({ tanggal: k.tgl_sk, tempat: sk.kota, baris: [[{ jabatan: 'Supervisor', nama: k.supervisor, atas: 'Mengetahui,' }, { jabatan: 'Kepala ' + sk.nama, nama: sk.kepala_sekolah, nip: sk.nip_kepala }]] });
      Cetak.buka('SK Supervisi - ' + k.nama, Cetak.kop() + isi + Cetak.kaki(), { gaya: Konseling.gaya });
    }, UI.galat);
  }
};

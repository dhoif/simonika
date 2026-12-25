/* =====================================================================
 * SIMONIKA v1.9 — DISPENSASI SISWA (tab di menu Presensi Siswa KBM)
 * Siswa & orang tua: formulir pengajuan (jenis, tanggal, orang tua/wali, alasan, foto bukti,
 * tanda tangan langsung di layar) + riwayat & status.
 * Guru BK, Wakasek Kesiswaan, Wakasek Kurikulum: antrean validasi (Diterima / Ditolak).
 * ===================================================================== */
var Dispensasi = {
  pengaju: function () { return Sesi.punya('SW OT'); },
  param: function (q) { return q.NIS ? { NIS: q.NIS } : {}; },
  muat: function (q) { return this.pengaju() ? [['dispen.saya', this.param(q)]] : [['dispen.list', {}]]; },
  tabs: function (aktif, menunggu) {
    var b = menunggu != null ? menunggu : ((Sesi.boot && Sesi.boot.badge) || {}).dispen;
    return '<div class="ab-tab" style="margin-bottom:16px">' + UI.tab([['', 'Kehadiran', 'calendar'], ['dispensasi', 'Dispensasi', 'file'].concat(b ? [b, 'merah'] : [])], aktif) + '</div>';
  },
  pasangTab: function (ctx) { ctx.aksi('tab', function (d) { var q = {}; if (ctx.q.NIS) q.NIS = ctx.q.NIS; if (d.v) q.tab = d.v; Router.ke('presensi-siswa', q); }); },
  render: function (ctx, d) { if (this.pengaju()) this.formulir(ctx, d); else this.antrean(ctx, d); },

  /* ---------- siswa / orang tua ---------- */
  formulir: function (ctx, d) {
    var self = this, anak = Sesi.me.role === 'OT' ? (Sesi.me.anak || []) : [], simpan = ctx.st.dspForm;
    ctx.el.innerHTML = this.tabs('dispensasi') +
      (anak.length > 1 ? '<div class="baris" style="margin-bottom:14px">' + anak.map(function (a) { return '<button class="chip' + (a.nis === d.siswa.NIS ? ' on' : '') + '" data-aksi="dsp-anak" data-nis="' + esc(a.nis) + '">' + esc(a.nama) + '</button>'; }).join('') + '</div>' : '') +
      '<div class="dsp-dua"><div id="dsp-form"></div><section class="kartu dsp-riwayat"><div class="kartu-kepala"><h3>' + ik('clock') + 'Riwayat Pengajuan</h3></div>' +
      '<p class="kecil redup" style="margin-top:0">' + esc(d.siswa.nama) + ' · ' + esc(d.siswa.kelas) + '</p>' +
      (d.rows.length ? '<div class="dsp-daftar">' + d.rows.map(function (r) { return self.kartuRiwayat(r); }).join('') + '</div>' : kosong('Belum ada pengajuan dispensasi.', 'file')) + '</section></div>';
    this.pasangTab(ctx);
    ctx.aksi('dsp-anak', function (x) { Router.ke('presensi-siswa', { tab: 'dispensasi', NIS: x.nis }); });
    /* formulir yang sedang diisi (termasuk foto & tanda tangan) tidak hilang saat data latar disegarkan */
    var wadah = $('#dsp-form', ctx.el);
    if (simpan && simpan.nis === d.siswa.NIS && simpan.hari === d.hariIni) wadah.replaceWith(simpan.el);
    else { var el = this.buatForm(d); ctx.st.dspForm = { nis: d.siswa.NIS, hari: d.hariIni, el: el }; wadah.replaceWith(el); }
    ctx.on('click', '[data-dsp]', function (e, b) { var r = d.rows.find(function (x) { return x.id === b.dataset.dsp; }); if (r) self.detail(ctx, r, false); });
    ctx.aksi('dsp-batal', function (x, b) {
      UI.konfirmasi('Batalkan pengajuan dispensasi ini?', { judul: 'Batalkan pengajuan', ok: 'Batalkan pengajuan', bahaya: true }).then(function (y) { if (y) UI.sibuk(b, TS('dispen.batal', { id: x.id }, ctx)).then(function (r) { UI.toast(r.pesan, 'sukses'); Router.muatUlang(); }, UI.galat); });
    });
  },
  kartuRiwayat: function (r) {
    return '<article class="dsp-item"><div class="dsp-item-atas"><b>' + esc(r._jenis) + '</b>' + lencana(r.status) + '</div><div class="kecil">' + ik('calendar', 'k') + ' ' + esc(r._rentang) + ' <span class="redup">· ' + r.hari + ' hari</span></div>' +
      (r.status === 'Ditolak' && r.catatan ? '<div class="dsp-catatan">' + ik('alert', 'k') + '<span>' + esc(r.catatan) + '</span></div>' : '') +
      '<div class="mini redup">' + (r.validator ? r.status + ' oleh ' + esc(r.validator) + ' (' + esc(r.jabatan_validator) + ') · ' + F.tglJam(r.divalidasi) : 'Diajukan ' + F.tglJam(r.dibuat) + ' oleh ' + esc(r.pengaju || '')) + '</div>' +
      '<div class="baris" style="gap:6px;margin-top:8px"><button type="button" class="btn kecil" data-dsp="' + esc(r.id) + '">' + ik('eye', 'k') + ' Lihat</button>' + (r.status === 'Menunggu' ? '<button type="button" class="btn kecil hantu" style="color:var(--merah)" data-aksi="dsp-batal" data-id="' + esc(r.id) + '">Batalkan</button>' : '') + '</div></article>';
  },
  buatForm: function (d) {
    var self = this, el = document.createElement('section'); el.className = 'kartu dsp-form';
    var bintang = ' <span class="wajib">*</span>', bd = function (k, label, isi) { return '<div class="bidang" data-k="' + k + '"><label for="dsp-' + k + '">' + label + bintang + '</label>' + isi + '<div class="galat"></div></div>'; };
    el.innerHTML = '<header class="dsp-kepala"><span class="dsp-ikon">' + ik('file') + '</span><div><h3>Ajukan Dispensasi</h3><p>Lengkapi bukti foto &amp; tanda tangan orang tua/wali.</p></div></header>' +
      '<form novalidate autocomplete="off">' +
      bd('jenis', 'Jenis dispensasi', '<select id="dsp-jenis" name="jenis" required>' + d.jenis.map(function (j) { return '<option value="' + esc(j.id) + '">' + esc(j.pilih) + '</option>'; }).join('') + '</select>') +
      '<div class="dsp-2">' + bd('dari', 'Dari tanggal', '<input type="date" id="dsp-dari" name="dari" required value="' + esc(d.hariIni) + '" min="' + esc(d.min) + '" max="' + esc(d.maks) + '">') + bd('sampai', 'Sampai tanggal', '<input type="date" id="dsp-sampai" name="sampai" required value="' + esc(d.hariIni) + '" min="' + esc(d.min) + '">') + '</div>' +
      '<div class="dsp-2">' + bd('nama_ortu', 'Nama orang tua / wali', '<input id="dsp-nama_ortu" name="nama_ortu" required maxlength="80" placeholder="Bpk./Ibu..." value="' + esc(d.siswa.nama_ortu) + '">') + bd('no_wa_ortu', 'No. WA orang tua', '<input type="tel" inputmode="tel" id="dsp-no_wa_ortu" name="no_wa_ortu" required maxlength="18" placeholder="0812..." value="' + esc(d.siswa.no_wa_ortu) + '">') + '</div>' +
      bd('alasan', 'Keterangan / alasan lengkap', '<textarea id="dsp-alasan" name="alasan" rows="2" required maxlength="1000" placeholder="Jelaskan kondisi sakit atau keperluan izin..."></textarea>') +
      '<div class="bidang dsp-bukti" data-k="bukti"><label for="dsp-bukti"></label><p></p><div class="dsp-berkas"><input type="file" id="dsp-bukti" accept="image/*,application/pdf"><img alt="Pratinjau bukti" hidden></div><div class="galat"></div></div>' +
      '<div class="bidang dsp-ttd" data-k="ttd"><div class="dsp-ttd-atas"><span class="lbl-bidang">Tanda tangan orang tua / wali' + bintang + '</span><button type="button" class="dsp-ulang">Ulangi TTD</button></div>' +
      '<canvas aria-label="Kotak tanda tangan orang tua atau wali" tabindex="0"></canvas><p>Goreskan tanda tangan orang tua/wali langsung di kotak putih di atas.</p><div class="galat"></div></div>' +
      '<button type="submit" class="dsp-kirim">' + ik('send') + ' Kirim Pengajuan Dispensasi</button></form>';
    var frm = $('form', el), berkas = null, memuat = null, img = $('.dsp-berkas img', el), ttd = this.tandaTangan($('canvas', el));
    var jenis = function () { return d.jenis.find(function (j) { return j.id === frm.jenis.value; }) || d.jenis[0]; };
    var aturJenis = function () { var j = jenis(), b = $('.dsp-bukti', el); $('label', b).innerHTML = esc(j.judulBukti) + (j.bukti ? bintang : ' <span class="redup">(opsional)</span>'); $('p', b).textContent = j.ketBukti; };
    var bersih = function (k) { var b = $('.bidang[data-k="' + k + '"]', el); if (b) { b.classList.remove('salah'); $('.galat', b).textContent = ''; } };
    frm.jenis.onchange = function () { aturJenis(); bersih('bukti'); }; aturJenis();
    frm.dari.onchange = function () { frm.sampai.min = frm.dari.value; if (frm.sampai.value < frm.dari.value) frm.sampai.value = frm.dari.value; };
    frm.addEventListener('input', function (e) { if (e.target.name) bersih(e.target.name); });
    $('#dsp-bukti', el).onchange = function () {
      var f = this.files[0]; berkas = null; img.hidden = true; bersih('bukti'); if (!f) return;
      memuat = Berkas.baca(f, { maksPx: 1600 }).then(function (b) { berkas = b; if (/^image\//.test(b.mime)) { img.src = b.data; img.hidden = false; } }, function (er) { UI.tampilGalat(el, { message: er.message, fields: { bukti: er.message } }); });
    };
    ttd.saatGores = function () { bersih('ttd'); };
    $('.dsp-ulang', el).onclick = function () { ttd.bersih(); };
    frm.onsubmit = function (e) {
      e.preventDefault();
      var tombol = $('.dsp-kirim', el), v = { NIS: d.siswa.NIS }, f = {};
      ['jenis', 'dari', 'sampai', 'nama_ortu', 'no_wa_ortu', 'alasan'].forEach(function (k) { v[k] = String(frm[k].value || '').trim(); if (!v[k]) f[k] = 'Wajib diisi'; });
      if (v.alasan && v.alasan.length < 10) f.alasan = 'Jelaskan minimal 10 karakter';
      if (v.no_wa_ortu && !/^(\+?62|0)8\d{7,12}$/.test(v.no_wa_ortu.replace(/[\s().-]/g, ''))) f.no_wa_ortu = 'Nomor WA diawali 08…';
      UI.sibuk(tombol, Promise.resolve(memuat).then(function () {
        if (jenis().bukti && !berkas) f.bukti = 'Wajib unggah ' + jenis().judulBukti.toLowerCase();
        if (ttd.kosong()) f.ttd = 'Tanda tangan orang tua / wali wajib diisi';
        var k = Object.keys(f); if (k.length) throw new ApiError('VALIDATION', 'Lengkapi pengajuan dispensasi.', f);
        if (berkas) v.bukti = { nama: berkas.nama, mime: berkas.mime, data: berkas.data };
        v.ttd = { nama: 'ttd-' + d.siswa.NIS + '.png', mime: 'image/png', data: ttd.data() };
        return T('dispen.ajukan', v, { sesudah: self.muat(Router.q || {}) });
      })).then(function (r) {
        var st = HST['presensi-siswa']; if (st) st.dspForm = null;
        UI.toast(r.pesan, 'sukses'); if (window.Suara && Suara.sukses) Suara.sukses(); window.scrollTo(0, 0); Router.muatUlang();
      }, function (er) { UI.tampilGalat(el, er); var s = $('.bidang.salah', el); if (s) s.scrollIntoView({ block: 'center', behavior: 'smooth' }); });
    };
    return el;
  },
  /* kotak tanda tangan: jari, stylus, atau mouse; gambar dipotong pas goresan agar ringan */
  tandaTangan: function (c) {
    var o = { saatGores: null }, g = c.getContext('2d'), garis = [], kini = null, L = 0, T0 = 0;
    var ukur = function () {
      var r = c.getBoundingClientRect(); if (!r.width || (Math.round(r.width) === L && Math.round(r.height) === T0)) return;
      var sk = L ? r.width / L : 1, d = Math.min(3, window.devicePixelRatio || 1); if (L) garis.forEach(function (a) { a.forEach(function (p) { p.x *= sk; p.y *= sk; }); });
      L = Math.round(r.width); T0 = Math.round(r.height); c.width = L * d; c.height = T0 * d; g.setTransform(d, 0, 0, d, 0, 0); gambar();
    };
    var lukis = function (g2, a, dx, dy) {
      if (!a.length) return; g2.lineWidth = 2.4; g2.lineCap = g2.lineJoin = 'round'; g2.strokeStyle = g2.fillStyle = '#11303f';
      if (a.length < 3) { g2.beginPath(); g2.arc(a[0].x - dx, a[0].y - dy, 1.6, 0, 7); g2.fill(); return; }
      g2.beginPath(); g2.moveTo(a[0].x - dx, a[0].y - dy);
      for (var i = 1; i < a.length - 1; i++) g2.quadraticCurveTo(a[i].x - dx, a[i].y - dy, (a[i].x + a[i + 1].x) / 2 - dx, (a[i].y + a[i + 1].y) / 2 - dy);
      g2.lineTo(a[a.length - 1].x - dx, a[a.length - 1].y - dy); g2.stroke();
    };
    var gambar = function () { g.clearRect(0, 0, L, T0); garis.forEach(function (a) { lukis(g, a, 0, 0); }); };
    var titik = function (e) { var r = c.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    c.addEventListener('pointerdown', function (e) { if (e.button > 0) return; e.preventDefault(); ukur(); try { c.setPointerCapture(e.pointerId); } catch (x) { } kini = [titik(e)]; garis.push(kini); gambar(); });
    c.addEventListener('pointermove', function (e) { if (!kini) return; e.preventDefault(); var h = e.getCoalescedEvents ? e.getCoalescedEvents() : []; (h.length ? h : [e]).forEach(function (x) { kini.push(titik(x)); }); gambar(); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { c.addEventListener(n, function () { if (!kini) return; kini = null; if (o.saatGores) o.saatGores(); }); });
    if (window.ResizeObserver) new ResizeObserver(ukur).observe(c); else setTimeout(ukur, 200);
    var panjang = function () { var p = 0; garis.forEach(function (a) { for (var i = 1; i < a.length; i++) p += Math.hypot(a[i].x - a[i - 1].x, a[i].y - a[i - 1].y); }); return p; };
    o.bersih = function () { garis = []; kini = null; gambar(); };
    o.kosong = function () { return panjang() < 40; };                         // sekadar titik/tersentuh ≠ tanda tangan
    o.data = function () {
      var x0 = 1e9, y0 = 1e9, x1 = 0, y1 = 0, m = 10; garis.forEach(function (a) { a.forEach(function (p) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }); });
      x0 = Math.max(0, x0 - m); y0 = Math.max(0, y0 - m); x1 = Math.min(L, x1 + m); y1 = Math.min(T0, y1 + m);
      var k = document.createElement('canvas'), s = 2; k.width = Math.ceil((x1 - x0) * s); k.height = Math.ceil((y1 - y0) * s);
      var h = k.getContext('2d'); h.fillStyle = '#fff'; h.fillRect(0, 0, k.width, k.height); h.scale(s, s); garis.forEach(function (a) { lukis(h, a, x0, y0); }); return k.toDataURL('image/png');
    };
    return o;
  },

  /* ---------- validator & pemantau ---------- */
  antrean: function (ctx, d) {
    var self = this, st = d.stat, u = function (w, t, n, k) { return '<div class="ab-tile ' + w + '"><small>' + t + '</small><b>' + n + '</b><div class="mini redup">' + k + '</div></div>'; };
    ctx.el.innerHTML = this.tabs('dispensasi', d.validator ? st.menunggu : 0) + '<section class="kartu ab-panel">' + Absen.kepala('PRESENSI SISWA KBM · DISPENSASI', d.validator ? 'Validasi Dispensasi' : 'Dispensasi Siswa', '', d.validator ? 'Periksa bukti foto dan tanda tangan orang tua, lalu terima atau tolak. Yang diterima otomatis tercatat Sakit/Izin di presensi KBM.' : 'Divalidasi oleh Guru BK, Wakasek Kesiswaan, dan Wakasek Kurikulum.') +
      '<div class="ab-tile4">' + u(st.menunggu ? 'emas' : 'hijau', 'Menunggu validasi', st.menunggu, st.menunggu ? 'perlu diperiksa' : 'semua sudah diperiksa') + u('', 'Berlaku hari ini', st.hariIni, 'siswa izin / sakit') + u('hijau', 'Diterima', st.diterima, 'tahun ajaran ini') + u(st.ditolak ? 'merah' : '', 'Ditolak', st.ditolak, 'tahun ajaran ini') + '</div></section><div id="dsp-t" style="margin-top:16px"></div>';
    this.pasangTab(ctx);
    Tabel.buat($('#dsp-t', ctx.el), {
      judul: 'Daftar Pengajuan', ikon: 'file', data: d.rows, st: ctx.st.dspT = ctx.st.dspT || {}, cari: 'Cari nama siswa…', perHalaman: 20, ekspor: { nama: 'Dispensasi Siswa ' + d.hariIni }, kosong: 'Belum ada pengajuan dispensasi.',
      kolom: [{ k: '_nama', label: 'Siswa', fmt: function (v, r) { return '<div class="sel-orang">' + avatar(v) + '<div><b>' + esc(v) + '</b><small>' + esc(r._kelas) + ' · NIS ' + esc(r.NIS) + '</small></div></div>'; } }, { k: '_kelas', label: 'Kelas' }, { k: '_jenis', label: 'Jenis' },
        { k: 'dari', label: 'Tanggal', fmt: function (v, r) { return esc(r._rentang) + '<div class="mini redup">' + r.hari + ' hari</div>'; }, ekspor: function (r) { return r._rentang; } }, { k: 'status', label: 'Status', fmt: function (v) { return lencana(v); } },
        { k: 'validator', label: 'Divalidasi oleh', fmt: function (v, r) { return v ? esc(v) + '<div class="mini redup">' + esc(r.jabatan_validator) + '</div>' : '–'; }, ekspor: function (r) { return r.validator ? r.validator + ' (' + r.jabatan_validator + ')' : ''; } }],
      filter: [{ k: 'status', label: 'Status', opsi: ['Menunggu', 'Diterima', 'Ditolak'] }, { k: '_kelas', label: 'Kelas' }, { k: '_jenis', label: 'Jenis' }],
      aksi: function (r) { return d.validator && r.status === 'Menunggu' ? '<button type="button" class="btn emas kecil">' + ik('checkCircle', 'k') + ' Periksa</button>' : r.lengkap ? '<button type="button" class="btn kecil hantu">' + ik('eye', 'k') + ' Lihat</button>' : ''; },
      klik: function (r) { self.detail(ctx, r, d.validator); }
    });
  },
  gambar: function (el, id) {
    T('berkas.lihat', { id: id }, { diam: true }).then(function (b) {
      var src = 'data:' + b.mime + ';base64,' + b.data;
      el.innerHTML = /^image\//.test(b.mime) ? '<img src="' + src + '" alt="' + esc(el.dataset.alt || '') + '">' : '<button type="button" class="btn kecil">' + ik('file', 'k') + ' Buka ' + esc(b.nama) + '</button>';
      el.onclick = function () { Berkas.lihat(id, el.dataset.alt); };
    }, function (er) { el.innerHTML = '<span class="mini redup">' + esc(er.message) + '</span>'; });
  },
  detail: function (ctx, r, validator) {
    var brs = function (k, v) { return '<tr><td class="redup" style="width:34%">' + k + '</td><td>' + v + '</td></tr>'; }, muatG = '<span class="putar"></span>';
    var isi = '<table class="t dsp-info">' + brs('Siswa', '<b>' + esc(r._nama) + '</b> · ' + esc(r._kelas)) + brs('Jenis', esc(r._jenis)) + brs('Tanggal', esc(r._rentang) + ' (' + r.hari + ' hari)') +
      (r.lengkap ? brs('Orang tua / wali', esc(r.nama_ortu)) + brs('No. WA', '<a href="https://wa.me/' + esc(String(r.no_wa_ortu).replace(/^0/, '62')) + '" target="_blank" rel="noopener">' + esc(r.no_wa_ortu) + '</a>' + (r.wa_beda ? '<div class="dsp-beda">' + ik('alert', 'k') + ' Berbeda dengan nomor di Data Siswa (' + esc(r.wa_terdaftar) + '). Pastikan ke orang tua.</div>' : '')) + brs('Alasan', '<span style="white-space:pre-wrap">' + esc(r.alasan) + '</span>') + brs('Diajukan', F.tglJam(r.dibuat) + ' · ' + esc(r.pengaju)) : '') +
      brs('Status', lencana(r.status) + (r.validator ? '<div class="mini redup">oleh ' + esc(r.validator) + ' (' + esc(r.jabatan_validator) + ') · ' + F.tglJam(r.divalidasi) + '</div>' : '') + (r.catatan ? '<div class="kecil">Catatan: ' + esc(r.catatan) + '</div>' : '')) + '</table>' +
      (r.lengkap ? '<div class="dsp-foto"><figure><figcaption>' + (r.kode === 'S' ? 'Foto surat keterangan dokter' : 'Foto bukti pendukung') + '</figcaption><div class="dsp-gbr" data-alt="Bukti dispensasi">' + (r.bukti_id ? muatG : '<span class="mini redup">Tidak dilampirkan</span>') + '</div></figure>' +
        '<figure><figcaption>Tanda tangan orang tua / wali</figcaption><div class="dsp-gbr putih" data-alt="Tanda tangan orang tua / wali">' + (r.ttd_id ? muatG : '<span class="mini redup">–</span>') + '</div></figure></div>' : '<div class="info" style="margin-top:14px">' + ik('lock') + '<span>Alasan, bukti foto, dan tanda tangan hanya terlihat oleh validator, Kepala Sekolah, dan wali kelas.</span></div>');
    if (validator) isi += '<div class="bidang" data-k="catatan" style="margin-top:14px"><label for="dsp-cat">Catatan ' + (r.status === 'Menunggu' ? '(wajib bila ditolak)' : 'perubahan keputusan (wajib bila ditolak)') + '</label><textarea id="dsp-cat" rows="2" maxlength="500" placeholder="mis. Surat dokter kurang jelas, mohon foto ulang."></textarea><div class="galat"></div></div>';
    var kaki = !validator ? '' : '<button type="button" class="btn" data-tutup>Tutup</button>' + (r.status !== 'Ditolak' ? '<button type="button" class="btn merah" data-put="Ditolak">' + ik('xCircle', 'k') + (r.status === 'Diterima' ? ' Ubah jadi Ditolak' : ' Tolak') + '</button>' : '') + (r.status !== 'Diterima' ? '<button type="button" class="btn hijau" data-put="Diterima">' + ik('checkCircle', 'k') + (r.status === 'Ditolak' ? ' Ubah jadi Diterima' : ' Terima') + '</button>' : '');
    var m = UI.modal({ judul: 'Dispensasi · ' + r._nama, lebar: 'lebar', isi: isi, kaki: kaki, tanpaFokus: true }), g = $$('.dsp-gbr', m.el), self = this;
    if (r.lengkap) { if (r.bukti_id) self.gambar(g[0], r.bukti_id); if (r.ttd_id) self.gambar(g[1], r.ttd_id); }
    $$('[data-put]', m.el).forEach(function (b) {
      b.onclick = function () {
        var cat = $('#dsp-cat', m.el).value.trim();
        if (b.dataset.put === 'Ditolak' && cat.length < 5) { UI.tampilGalat(m.el, { message: 'Tulis alasan penolakan.', fields: { catatan: 'Wajib diisi bila ditolak' } }); $('#dsp-cat', m.el).focus(); return; }
        UI.sibuk(b, T('dispen.validasi', { id: r.id, keputusan: b.dataset.put, catatan: cat }, { sesudah: [['auth.boot', {}], ['dispen.list', {}]] })).then(function (h) { m.tutup(); UI.toast(h.pesan, 'sukses'); Shell.gambarMenu(); Router.muatUlang(); }, function (er) { UI.tampilGalat(m.el, er); });
      };
    });
  }
};

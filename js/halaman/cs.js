/* =====================================================================
 * SIMONIKA v1.8 — SIMONIKA MENYAPA (menu id 'cs'; sebelum v1.9 bernama "Layanan CS (AI)")
 * Semua peran: obrolan tanya-jawab cara memakai SIMONIKA. Jawaban disusun Penyedia AI (failover)
 * dari pengetahuan bawaan aplikasi + info sekolah + pengetahuan manual admin. Bila AI belum diatur,
 * CS tetap menjawab langsung dari panduan. Percakapan disimpan di sessionStorage per akun (hilang
 * saat tab ditutup), tidak di server.
 * Super Admin: tab Pengetahuan Manual (tambah/ubah/hapus jawaban resmi), Pengetahuan Bawaan (baca),
 * dan Pertanyaan Masuk (statistik, belum terjawab → "Jadikan pengetahuan").
 * ===================================================================== */
var CS = {
  TAB: [['tanya', 'Tanya Simonika', 'headset'], ['pengetahuan', 'Pengetahuan Manual', 'edit'], ['bawaan', 'Pengetahuan Bawaan', 'book'], ['riwayat', 'Pertanyaan Masuk', 'chart']],
  SASARAN: [['SEMUA', 'Semua pengguna'], ['PEGAWAI', 'Guru & pegawai'], ['SISWA', 'Siswa'], ['ORTU', 'Orang tua/wali'], ['PIMPINAN', 'Pimpinan'], ['ADMIN', 'Super Admin']],
  KATEGORI: ['Umum', 'Akun & Login', 'Presensi', 'Akademik', 'Kesiswaan', 'Keuangan', 'Ibadah', 'Lainnya'],
  PERAN: { SA: 'Super Admin', KS: 'Kepala Sekolah', WK: 'Wakasek', KY: 'Yayasan', PP: 'Pengawas', GR: 'Guru', TU: 'Tata Usaha', SW: 'Siswa', OT: 'Orang Tua' },
  pesan: null, _uid: null, menunggu: false, awal: null, draf: '',
  admin: function () { return !!Sesi.me && Sesi.punya('SA'); },
  tab: function (q) { var t = q.tab || 'tanya'; return this.admin() && ['pengetahuan', 'bawaan', 'riwayat'].indexOf(t) >= 0 ? t : 'tanya'; },
  tabBar: function (ctx, t) {
    if (!this.admin()) return '';
    ctx.aksi('tab', function (x) { Router.ke('cs', x.v === 'tanya' ? {} : { tab: x.v }); });
    return '<div class="ab-tab" style="margin-bottom:16px">' + UI.tab(this.TAB, t) + '</div>';
  },
  /* ---------- percakapan (sessionStorage per akun) ---------- */
  kunci: function () { return 'cs_' + (Sesi.uid || 'tamu'); },
  daftar: function () {
    if (this.pesan && this._uid === Sesi.uid) return this.pesan;
    this._uid = Sesi.uid; this.menunggu = false; this.draf = '';
    try { this.pesan = JSON.parse(sessionStorage.getItem(this.kunci()) || '[]'); } catch (e) { this.pesan = []; }
    if (!Array.isArray(this.pesan)) this.pesan = [];
    return this.pesan;
  },
  simpan: function () { try { this.pesan = this.pesan.slice(-40); sessionStorage.setItem(this.kunci(), JSON.stringify(this.pesan)); } catch (e) { } },
  riwayat: function () {
    var p = this.daftar(), out = [];
    for (var i = 0; i < p.length - 1; i++) if (p[i].dari === 'saya' && p[i + 1].dari === 'cs' && p[i + 1].mode !== 'galat') out.push({ q: p[i].teks, a: p[i + 1].teks });
    return out.slice(-3);
  },
  /* teks jawaban → HTML aman (tebal **…**, daftar bernomor & berpoin, paragraf) */
  md: function (t) {
    var out = '', ls = null, mulai = 1;
    var tutup = function () { if (ls) { out += '</' + ls + '>'; ls = null; } };
    esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').split('\n').forEach(function (b) {
      var m = b.match(/^\s*(\d+)[.)]\s+(.*)$/), u = b.match(/^\s*[-•*]\s+(.*)$/);
      if (m) { if (ls !== 'ol') { tutup(); mulai = +m[1] || 1; out += '<ol' + (mulai > 1 ? ' start="' + mulai + '"' : '') + '>'; ls = 'ol'; } out += '<li>' + m[2] + '</li>'; }
      else if (u) { if (ls !== 'ul') { tutup(); out += '<ul>'; ls = 'ul'; } out += '<li>' + u[1] + '</li>'; }
      else if (b.trim()) { tutup(); out += '<p>' + b + '</p>'; }
    });
    tutup(); return out;
  },
  jam: function (iso) { try { var d = iso ? new Date(iso) : new Date(); return ('0' + d.getHours()).slice(-2) + '.' + ('0' + d.getMinutes()).slice(-2); } catch (e) { return ''; } },
  htmlPesan: function (m, i) {
    if (m.dari === 'saya') return '<div class="cs-p saya"><div class="cs-gel">' + this.md(m.teks) + '</div><small>' + esc(this.jam(m.waktu)) + '</small></div>';
    var label = m.mode === 'galat' ? '<span class="lencana merah">' + ik('alert', 'k') + ' Gagal</span>' : m.mode === 'cadangan' ? '<span class="lencana emas">' + ik('book', 'k') + ' Dari panduan</span>' :
      m.cache ? '<span class="lencana hijau">' + ik('check', 'k') + ' Jawaban tersimpan</span>' : '<span class="lencana hijau">' + ik('check', 'k') + ' Dijawab' + (m.ms >= 100 ? ' · ' + (m.ms / 1000).toFixed(1).replace('.', ',') + ' dtk' : '') + '</span>';
    var menu = (m.menu || []).map(function (x) { return '<a class="btn kecil cs-menu" href="#/' + esc(x.id) + '">' + ik('arrowR', 'k') + ' Buka ' + esc(x.label) + '</a>'; }).join('');
    var nilai = m.id ? '<span class="cs-nilai">' + [['BAIK', 'check', 'Membantu'], ['KURANG', 'x', 'Kurang tepat']].map(function (x) {
      return '<button type="button" class="cs-jempol' + (m.nilai === x[0] ? ' on' : '') + '" data-cs-nilai="' + x[0] + '" data-i="' + i + '" title="' + x[2] + '" aria-pressed="' + (m.nilai === x[0]) + '">' + ik(x[1], 'k') + '<span>' + x[2] + '</span></button>';
    }).join('') + '</span>' : '';
    return '<div class="cs-p cs' + (m.mode === 'galat' ? ' galat' : '') + '"><span class="cs-ava" aria-hidden="true">' + ik('headset') + '</span><div class="isi-lebar"><div class="cs-gel">' + this.md(m.teks) +
      (menu ? '<div class="cs-menu-baris">' + menu + '</div>' : '') + (m.alasan ? '<p class="cs-alasan">' + ik('info', 'k') + esc(m.alasan) + '</p>' : '') + '</div>' +
      '<div class="cs-meta">' + label + '<small>' + esc(this.jam(m.waktu)) + '</small>' + nilai + '</div></div></div>';
  },
  htmlLog: function () {
    var self = this, d = this.awal || {}, p = this.daftar();
    var sapa = '<div class="cs-p cs"><span class="cs-ava" aria-hidden="true">' + ik('headset') + '</span><div class="isi-lebar"><div class="cs-gel"><p>' + esc(d.sapaan || 'Assalamu\'alaikum. Saya Simonika, asisten digital sekolah. Ada yang bisa saya bantu hari ini?') + '</p>' +
      '<p class="cs-redup">Contoh: <i>"bagaimana cara absen dhuha?"</i>, <i>"saya lupa kata sandi"</i>, <i>"cara bayar infak lewat transfer"</i>.</p></div></div></div>';
    return sapa + p.map(function (m, i) { return self.htmlPesan(m, i); }).join('') +
      (this.menunggu ? '<div class="cs-p cs"><span class="cs-ava" aria-hidden="true">' + ik('headset') + '</span><div class="cs-gel cs-ketik" aria-label="Simonika sedang mengetik"><i></i><i></i><i></i></div></div>' : '');
  },
  saranAktif: function () {
    var p = this.daftar(), akhir = p[p.length - 1];
    return akhir && akhir.dari === 'cs' && akhir.saran && akhir.saran.length ? akhir.saran : (this.awal && this.awal.saran) || [];
  },
  htmlSaran: function () { return this.saranAktif().map(function (s) { return '<button type="button" class="chip cs-chip" data-cs-tanya="' + esc(s) + '">' + esc(s) + '</button>'; }).join(''); },
  segar: function () {
    var log = document.getElementById('cs-log'); if (!log) return;
    log.innerHTML = this.htmlLog(); log.scrollTop = log.scrollHeight;
    var s = document.getElementById('cs-saran'); if (s) s.innerHTML = this.htmlSaran();
    var b = document.querySelector('#cs-form [type=submit]'); if (b) b.disabled = this.menunggu;
  },
  kirim: function (teks) {
    teks = String(teks || '').replace(/\s+/g, ' ').trim();
    if (this.menunggu) return;
    if (teks.length < 3) return UI.toast('Tulis pertanyaan minimal 3 huruf.', 'info');
    var self = this, p = this.daftar(), riwayat = this.riwayat();
    p.push({ dari: 'saya', teks: teks.slice(0, 600), waktu: new Date().toISOString() });
    this.menunggu = true; this.simpan(); this.segar();
    T('cs.tanya', { pertanyaan: teks.slice(0, 600), riwayat: riwayat }, { diam: true, batasMs: 90000 }).then(function (r) {
      self.daftar().push({ dari: 'cs', teks: r.jawaban, id: r.id, mode: r.mode, menu: r.menu || [], saran: r.saran || [], alasan: r.alasan || '', ms: r.ms || 0, cache: !!r.dariCache, waktu: new Date().toISOString() });
    }, function (er) {
      self.daftar().push({ dari: 'cs', teks: (er && er.message) || 'Gagal menghubungi server. Periksa koneksi lalu coba lagi.', mode: 'galat', waktu: new Date().toISOString() });
    }).then(function () { self.menunggu = false; self.simpan(); self.segar(); });
  },
  nilai: function (i, v) {
    var m = this.daftar()[i], self = this; if (!m || !m.id) return;
    var baru = m.nilai === v ? '' : v; m.nilai = baru; this.simpan(); this.segar();
    T('cs.nilai', { id: m.id, nilai: baru }, { diam: true }).then(function () { if (baru) UI.toast(baru === 'BAIK' ? 'Terima kasih atas penilaiannya.' : 'Terima kasih. Admin akan melengkapi jawaban ini.', 'sukses'); }, function (er) { m.nilai = ''; self.simpan(); self.segar(); UI.galat(er); });
  },
  /* ---------- halaman tanya (semua peran) ---------- */
  tanya: function (ctx, d) {
    var self = this; this.awal = d || {}; this.daftar();
    var siap = d && d.siap, admin = this.admin();
    var status = siap ? '<span class="lencana hijau">' + ik('checkCircle', 'k') + ' Siap menyapa</span>' : '<span class="lencana emas">' + ik('book', 'k') + ' Mode panduan</span>';
    var samping = '<aside class="cs-samping">' +
      kartu('Pertanyaan populer', '<div class="cs-populer">' + ((d && d.saran) || []).map(function (s) { return '<button type="button" class="cs-pop" data-cs-tanya="' + esc(s) + '">' + ik('tanya', 'k') + '<span>' + esc(s) + '</span></button>'; }).join('') + '</div>', { ikon: 'bulb' }) +
      kartu('Cara kerja', '<ul class="cs-cara"><li>Jawaban disusun dari <b>panduan aplikasi</b> (' + ((d && d.bawaan) || 0) + ' topik), <b>info sekolah</b>, dan <b>pengetahuan dari admin</b> (' + ((d && d.manual) || 0) + ').</li>' +
        '<li>' + (siap ? 'Simonika adalah asisten digital: jawaban disusun otomatis, bukan diketik petugas.' : 'Saat ini Simonika menjawab langsung dari panduan.' + (admin ? ' <a href="#/pengaturan?tab=ai">Aktifkan jawaban lengkap →</a>' : '')) + '</li>' +
        '<li>Jangan menulis kata sandi atau data pribadi. Untuk nilai, poin, dan tagihan, buka menu terkait.</li>' +
        '<li>Percakapan hanya tersimpan di peramban ini sampai tab ditutup.</li></ul>' +
        ((d && (d.telepon || d.email)) ? '<div class="cs-kontak"><b>' + esc(d.sekolah || 'Sekolah') + '</b>' + (d.telepon ? '<a href="tel:' + esc(String(d.telepon).replace(/[^\d+]/g, '')) + '">' + ik('phone', 'k') + esc(d.telepon) + '</a>' : '') + (d.email ? '<a href="mailto:' + esc(d.email) + '">' + ik('mail', 'k') + esc(d.email) + '</a>' : '') + '</div>' : ''), { ikon: 'info' }) +
      '</aside>';
    ctx.el.innerHTML = this.tabBar(ctx, 'tanya') + '<div class="cs-wadah"><section class="kartu cs-obrol">' +
      '<header class="cs-kepala"><span class="cs-ava besar" aria-hidden="true">' + ik('headset') + '</span><div class="isi-lebar"><h3>Simonika Menyapa</h3><p>' + status + '<span class="cs-redup">Asisten digital 24 jam · ' + esc((d && d.sekolah) || '') + '</span></p></div>' +
      '<button type="button" class="btn kecil hantu" data-aksi="cs-baru" title="Mulai percakapan baru">' + ik('refresh', 'k') + '<span class="cs-sembunyi-hp"> Percakapan baru</span></button></header>' +
      '<div class="cs-log" id="cs-log" role="log" aria-live="polite">' + this.htmlLog() + '</div>' +
      '<div class="cs-saran" id="cs-saran">' + this.htmlSaran() + '</div>' +
      '<form class="cs-form" id="cs-form" autocomplete="off"><textarea name="q" rows="1" maxlength="600" placeholder="' + (window.innerWidth < 560 ? 'Tulis pertanyaan…' : 'Tulis pertanyaan… (Enter untuk kirim)') + '" aria-label="Pertanyaan untuk Simonika"></textarea>' +
      '<button type="submit" class="btn emas cs-kirim" aria-label="Kirim"' + (this.menunggu ? ' disabled' : '') + '>' + ik('send') + '</button></form>' +
      '<p class="cs-catatan">' + ik('shield', 'k') + ' Jawaban otomatis bisa keliru, jadi cocokkan dengan menu terkait. Pertanyaan dicatat tanpa nama untuk perbaikan layanan.</p></section>' + samping + '</div>';
    var log = $('#cs-log', ctx.el), frm = $('#cs-form', ctx.el), ta = frm.q;
    ctx.nanti(function () { log.scrollTop = log.scrollHeight; if (window.innerWidth > 900 && !(window.matchMedia && matchMedia('(pointer: coarse)').matches)) ta.focus(); });
    var tinggi = function () { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 140) + 'px'; };
    if (self.draf) { ta.value = self.draf; ctx.nanti(tinggi); }
    ta.addEventListener('input', function () { self.draf = ta.value; tinggi(); });
    ta.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); frm.requestSubmit ? frm.requestSubmit() : frm.dispatchEvent(new Event('submit', { cancelable: true })); } });
    frm.addEventListener('submit', function (e) { e.preventDefault(); var v = ta.value; if (self.menunggu || v.trim().length < 3) { if (v.trim().length < 3) UI.toast('Tulis pertanyaan minimal 3 huruf.', 'info'); return; } ta.value = ''; self.draf = ''; tinggi(); self.kirim(v); });
    ctx.on('click', '[data-cs-tanya]', function (e, b) { self.kirim(b.getAttribute('data-cs-tanya')); });
    ctx.on('click', '[data-cs-nilai]', function (e, b) { self.nilai(+b.dataset.i, b.dataset.csNilai); });
    ctx.aksi('cs-baru', function () {
      if (!self.daftar().length) return;
      UI.konfirmasi('Hapus percakapan ini dan mulai dari awal?', { ok: 'Mulai baru' }).then(function (y) { if (!y) return; self.pesan = []; self.menunggu = false; self.simpan(); self.segar(); });
    });
  },
  /* ---------- Super Admin: pengetahuan manual ---------- */
  opsiManual: function (rows) {
    var menu = ((Sesi.boot && Sesi.boot.menu) || []).map(function (m) { return [m.id, m.label]; }), sas = {}; this.SASARAN.forEach(function (s) { sas[s[0]] = s[1]; });
    return {
      r: 'cs-pengetahuan', judul: 'Pengetahuan Manual', ikon: 'book', tulis: true, satuan: 'Pengetahuan', labelHapus: 'judul', tombolTambah: 'Tambah Pengetahuan', urutAwal: ['urutan', 1], lebarForm: 'lebar',
      kolom: [{ k: 'urutan', label: '#', angka: true },
        { k: 'judul', label: 'Topik / pertanyaan', fmt: function (v, r) { return '<b>' + esc(v) + '</b>' + (r.kata_kunci ? '<div class="mini redup">' + ik('search', 'k') + ' ' + esc(r.kata_kunci) + '</div>' : '') + (r.kategori ? '<span class="lencana">' + esc(r.kategori) + '</span>' : ''); } },
        { k: 'isi', label: 'Jawaban resmi', fmt: function (v) { v = String(v || ''); return '<div class="kecil cs-isi-sel">' + esc(v.length > 180 ? v.slice(0, 180) + '…' : v) + '</div>'; } },
        { k: 'sasaran', label: 'Untuk', fmt: function (v) { return esc(sas[v || 'SEMUA'] || v); } },
        { k: 'aktif', label: 'Status', fmt: function (v) { return v === 'TIDAK' ? '<span class="lencana">Nonaktif</span>' : '<span class="lencana hijau">Aktif</span>'; } },
        { k: 'diperbarui', label: 'Diperbarui', fmt: function (v, r) { return '<span class="kecil">' + esc(String(v || '').slice(0, 16)) + '</span>' + (r.oleh ? '<div class="mini redup">' + esc(r.oleh) + '</div>' : ''); } }],
      filter: [{ k: 'kategori', label: 'Kategori' }, { k: 'aktif', label: 'Status' }], cariJuga: ['isi', 'kata_kunci'],
      kosong: 'Belum ada pengetahuan manual. Tambahkan jawaban resmi sekolah, mis. jadwal, aturan, atau kontak penting.',
      nilaiBaru: { sasaran: 'SEMUA', aktif: 'YA', kategori: 'Umum', urutan: (rows || []).length + 1 },
      bidang: [{ k: 'judul', label: 'Topik / pertanyaan yang sering diajukan', wajib: true, ph: 'mis. Jam berapa batas absen datang siswa?' },
        { k: 'isi', label: 'Jawaban resmi sekolah', tipe: 'area', baris: 7, wajib: true, ph: 'Tulis jawaban yang lengkap dan jelas (maks. 2.500 karakter). Boleh memakai langkah bernomor: 1. … 2. …' },
        { k: 'kata_kunci', label: 'Kata kunci (opsional, membantu pencarian)', ph: 'mis. absen, datang, telat, jam masuk' },
        { k: 'kategori', label: 'Kategori', tipe: 'pilih', kosong: false, opsi: this.KATEGORI },
        { k: 'sasaran', label: 'Berlaku untuk', tipe: 'pilih', kosong: false, opsi: this.SASARAN },
        { k: 'menu', label: 'Menu terkait (muncul sebagai tombol di jawaban)', tipe: 'pilih', kosong: '— Tidak ada —', opsi: menu },
        { k: 'urutan', label: 'Urutan', tipe: 'angka' },
        { k: 'aktif', label: 'Status', tipe: 'pilih', kosong: false, opsi: [['YA', 'Aktif'], ['TIDAK', 'Nonaktif']] }]
    };
  },
  manual: function (ctx, rows) {
    var self = this;
    ctx.el.innerHTML = this.tabBar(ctx, 'pengetahuan') +
      '<div class="info emas" style="margin-bottom:14px">' + ik('info') + '<span>Tulis <b>jawaban resmi sekolah</b> yang belum ada di panduan aplikasi, mis. jadwal kegiatan, aturan seragam, kontak wali kelas, atau prosedur khusus. Pengetahuan manual <b>diutamakan</b> bila berbeda dengan panduan bawaan. Jangan menulis sandi atau data pribadi siswa.</span></div>' +
      '<div id="cs-man"></div>' +
      '<section class="kartu" style="margin-top:16px"><div class="kartu-kepala"><h3>' + ik('search') + 'Uji pencarian pengetahuan</h3></div><p class="kecil redup" style="margin-top:0">Ketik pertanyaan seperti pengguna untuk melihat topik mana yang akan dibaca Simonika.</p>' +
      '<form class="baris cs-uji-form" id="cs-uji"><input class="masukan isi-lebar" name="q" placeholder="mis. kapan batas bayar infak?" maxlength="300" aria-label="Pertanyaan uji"><select class="masukan" name="peran" aria-label="Uji sebagai peran"><option value="">Semua peran</option>' + Object.keys(self.PERAN).map(function (k) { return '<option value="' + k + '">Sebagai ' + esc(self.PERAN[k]) + '</option>'; }).join('') + '</select><button class="btn" type="submit">' + ik('search', 'k') + ' Uji</button></form><div id="cs-uji-hasil" class="cs-uji-hasil"></div></section>';
    Sumber.tabel($('#cs-man', ctx.el), ctx, rows, this.opsiManual(rows));
    $('#cs-uji', ctx.el).addEventListener('submit', function (e) {
      e.preventDefault(); var v = this.q.value.trim(), out = $('#cs-uji-hasil', ctx.el); if (v.length < 3) return;
      out.innerHTML = '<p class="kecil redup">Mencari…</p>';
      Q('cs.cariUji', this.peran.value ? { pertanyaan: v, peran: this.peran.value } : { pertanyaan: v }, { paksa: true }).then(function (r) {
        out.innerHTML = r.length ? '<ol>' + r.map(function (x) { return '<li><b>' + esc(x.judul) + '</b> ' + (x.manual ? '<span class="lencana emas">manual</span>' : '<span class="lencana">bawaan</span>') + ' <span class="mini redup">skor ' + esc(x.skor) + '</span></li>'; }).join('') + '</ol>' :
          '<div class="info">' + ik('alert') + '<span>Tidak ada topik yang cocok, sehingga Simonika akan menjawab "belum tahu". Tambahkan pengetahuan manual dengan kata kunci yang mirip.</span></div>';
      }, function (er) { out.innerHTML = ''; UI.galat(er); });
    });
  },
  /* ---------- Super Admin: pengetahuan bawaan (baca saja) ---------- */
  bawaan: function (ctx, d) {
    var kartuT = function (t, din) { return '<article class="cs-topik" data-cari="' + esc((t.judul + ' ' + t.isi + ' ' + (t.kata || '')).toLowerCase()) + '"><div class="baris antara"><b>' + esc(t.judul) + '</b>' + (din ? '<span class="lencana biru">otomatis</span>' : t.menu ? '<span class="lencana">#/' + esc(t.menu) + '</span>' : '') + '</div><p>' + esc(t.isi) + '</p></article>'; };
    ctx.el.innerHTML = this.tabBar(ctx, 'bawaan') +
      '<div class="info" style="margin-bottom:14px">' + ik('info') + '<span>Pengetahuan bawaan ditulis dari seluruh fitur SIMONIKA dan ikut diperbarui setiap versi aplikasi (versi ' + esc(d.versi) + '). Bagian <b>Info sekolah langsung</b> diambil otomatis dari Profil Lembaga, Konfigurasi, menu peran, pengumuman, dan hari libur. Untuk menambah atau mengoreksi, gunakan tab <b>Pengetahuan Manual</b>.</span></div>' +
      '<div class="baris" style="margin-bottom:12px"><input class="masukan isi-lebar" id="cs-cari-b" placeholder="Cari topik bawaan…" aria-label="Cari topik bawaan"><span class="kecil redup" id="cs-n-b">' + (d.bawaan.length + d.dinamis.length) + ' topik</span></div>' +
      '<h4 class="cs-sub">Info sekolah langsung</h4><div class="cs-topik-grid">' + d.dinamis.map(function (t) { return kartuT(t, true); }).join('') + '</div>' +
      '<h4 class="cs-sub">Panduan fitur aplikasi</h4><div class="cs-topik-grid">' + d.bawaan.map(function (t) { return kartuT(t, false); }).join('') + '</div>';
    var inp = $('#cs-cari-b', ctx.el);
    inp.addEventListener('input', function () {
      var q = inp.value.trim().toLowerCase(), n = 0;
      Array.prototype.forEach.call(ctx.el.querySelectorAll('.cs-topik'), function (a) { var ok = !q || a.getAttribute('data-cari').indexOf(q) >= 0; a.hidden = !ok; if (ok) n++; });
      $('#cs-n-b', ctx.el).textContent = n + ' topik';
    });
  },
  /* ---------- Super Admin: pertanyaan masuk ---------- */
  riwayatHal: function (ctx, d) {
    var self = this, s = d.stat, pr = function (n) { return s.total ? Math.round(n / s.total * 100) + '%' : '–'; };
    var stLabel = { YA: ['hijau', 'Terjawab'], TIDAK: ['merah', 'Belum terjawab'], CADANGAN: ['emas', 'Dari panduan'] };
    ctx.el.innerHTML = this.tabBar(ctx, 'riwayat') +
      (d.aiSiap ? '' : '<div class="info emas" style="margin-bottom:14px">' + ik('alert') + '<span>Semua pertanyaan saat ini dijawab langsung dari panduan. <a href="#/pengaturan?tab=ai">Aktifkan jawaban lengkap →</a></span></div>') +
      '<div class="grid g4" style="margin-bottom:16px">' + kpi({ t: 'Pertanyaan', n: s.total, k: Object.keys(s.peran).map(function (r) { return (self.PERAN[r] || r) + ' ' + s.peran[r]; }).join(' · ') || 'belum ada', ikon: 'headset' }) +
      kpi({ t: 'Terjawab', n: pr(s.ya), k: s.ya + ' pertanyaan · ' + s.cache + ' dari jawaban tersimpan', ikon: 'checkCircle', warna: '' }) +
      kpi({ t: 'Belum terjawab', n: s.tidak, k: 'lengkapi lewat "Jadikan pengetahuan"', ikon: 'alert', warna: 'merah' }) +
      kpi({ t: 'Penilaian pengguna', n: s.baik + ' / ' + s.kurang, k: 'membantu / kurang tepat · ' + s.cadangan + ' dari panduan', ikon: 'star', warna: 'emas' }) + '</div>' +
      (s.topikTeratas.length ? '<div class="kartu" style="margin-bottom:16px"><div class="kartu-kepala"><h3>' + ik('chart') + 'Topik paling sering ditanyakan</h3></div><div class="baris" style="flex-wrap:wrap;gap:8px">' +
        s.topikTeratas.map(function (t) { return '<span class="chip-kat">' + esc(t.judul) + '<span>' + t.n + '</span></span>'; }).join('') + '</div></div>' : '') +
      '<div id="cs-log-t"></div>';
    Tabel.buat($('#cs-log-t', ctx.el), {
      judul: 'Pertanyaan Masuk (terbaru)', ikon: 'chat', data: d.rows, st: ctx.st.cslog = ctx.st.cslog || {}, ekspor: { nama: 'Pertanyaan Simonika Menyapa' }, perHalaman: 20,
      kosong: 'Belum ada pertanyaan yang masuk.', ikonKosong: 'headset', cariJuga: ['jawaban'],
      filter: [{ k: 'terjawab', label: 'Status' }, { k: 'peran', label: 'Peran' }, { k: 'nilai', label: 'Nilai' }],
      kolom: [{ k: 'waktu', label: 'Waktu', fmt: function (v) { return '<span class="kecil">' + esc(String(v || '').slice(0, 16)) + '</span>'; } },
        { k: 'peran', label: 'Peran', fmt: function (v) { return esc(self.PERAN[v] || v); } },
        { k: 'pertanyaan', label: 'Pertanyaan & jawaban', fmt: function (v, r) { return '<b>' + esc(v) + '</b><div class="mini redup cs-isi-sel">' + esc(String(r.jawaban || '').replace(/\*\*/g, '').slice(0, 200)) + '</div>'; } },
        { k: 'terjawab', label: 'Status', fmt: function (v) { var x = stLabel[v] || ['', v || '–']; return '<span class="lencana ' + x[0] + '">' + esc(x[1]) + '</span>'; } },
        { k: 'nilai', label: 'Nilai', fmt: function (v) { return v === 'BAIK' ? '<span class="lencana hijau">' + ik('check', 'k') + ' Membantu</span>' : v === 'KURANG' ? '<span class="lencana merah">' + ik('x', 'k') + ' Kurang</span>' : '<span class="redup">–</span>'; } },
        { k: 'sumber', label: 'Sumber', fmt: function (v, r) { var L = { ai: r.penyedia || 'penyedia', cache: 'jawaban tersimpan', pengetahuan: 'panduan', gagal: 'panduan (penyedia gagal)', batas: 'panduan (batas per jam)' }; return '<span class="kecil">' + esc(L[v] || v || '–') + '</span>' + (+r.ms >= 100 ? '<div class="mini redup">' + (r.ms / 1000).toFixed(1).replace('.', ',') + ' dtk</div>' : ''); } }],
      aksi: function (r) { return '<button class="tbl-ikon" title="Jadikan pengetahuan manual" data-aksi="cs-jadikan" data-id="' + esc(r.id) + '">' + ik('plus') + '</button>'; }
    });
    ctx.aksi('cs-jadikan', function (x) {
      var r = d.rows.filter(function (y) { return y.id === x.id; })[0]; if (!r) return;
      var o = self.opsiManual([]); o.nilaiBaru = { judul: r.pertanyaan, isi: r.terjawab === 'YA' ? r.jawaban : '', sasaran: r.peran === 'SW' ? 'SISWA' : r.peran === 'OT' ? 'ORTU' : 'SEMUA', aktif: 'YA', kategori: 'Umum' };
      o.setelahSimpan = function () { UI.toast('Pengetahuan ditambahkan dan langsung dipakai.', 'sukses'); };
      Sumber.form(ctx, o, null);
    });
  }
};

Router.daftar('cs', {
  judul: 'Simonika Menyapa', kerangka: 'kartu',
  sub: function () { return 'Sapa Simonika, asisten digital sekolah, untuk bertanya apa saja tentang aplikasi ini'; },
  muat: function (q) {
    if (!Sesi.me) return [];
    var t = CS.tab(q);
    if (t === 'pengetahuan') return [['res.list', { r: 'cs-pengetahuan' }]];
    if (t === 'bawaan') return [['cs.pengetahuan', {}]];
    if (t === 'riwayat') return [['cs.log', {}]];
    return [['cs.awal', {}]];
  },
  render: function (ctx) {
    return muatData(ctx).then(function (h) {
      if (ctx.basi()) return;
      var t = CS.tab(ctx.q);
      if (t === 'pengetahuan') return CS.manual(ctx, h[0]);
      if (t === 'bawaan') return CS.bawaan(ctx, h[0]);
      if (t === 'riwayat') return CS.riwayatHal(ctx, h[0]);
      CS.tanya(ctx, h[0]);
    });
  }
});

/* =====================================================================
 * SIMONIKA Terpadu — inti klien (pola gas-scale-turbo2)
 * API (POST text/plain, tanpa preflight) · Data (SWR + batch + prefetch)
 * Sesi (token + boot tersimpan, F5 tanpa menunggu) · Router instan · UI
 * ===================================================================== */
var CFG = window.CONFIG || {};
var SERVER_SIAP = /^https:\/\/\S+$/.test(CFG.GAS_API_URL || '') && !/GANTI|XXXX/.test(CFG.GAS_API_URL) || /^http:\/\/(localhost|127\.0\.0\.1)[:/]/.test(CFG.GAS_API_URL || '');   // alamat /exec sudah diisi di js/config.js

/* ---------- utilitas ---------- */
function $(s, r) { return (r || document).querySelector(s); }
function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
function esc(v) { return v == null ? '' : String(v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function debounce(fn, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms); }; }
function jeda(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
function hashData(d) { var s = JSON.stringify(d) || '', h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h; }
function salin(o) { return JSON.parse(JSON.stringify(o)); }
/* salin teks ke papan klip (dengan cadangan execCommand untuk browser lama / non-HTTPS) */
function salinTeks(t) {
  var ok = function () { UI.toast('Tersalin ke papan klip.', 'sukses'); };
  var cadangan = function () { var ta = document.createElement('textarea'); ta.value = t; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;opacity:0;top:0;left:0'; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); ok(); } catch (e) { UI.toast('Salin manual: ' + t, 'info'); } ta.remove(); };
  try { if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(t).then(ok, cadangan); } catch (e) { }
  cadangan();
}
function muatSkrip(src) { return new Promise(function (ok, gagal) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = function () { gagal(new Error('Gagal memuat ' + src)); }; document.head.appendChild(s); }); }
var BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
var BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
var HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
var F = {
  angka: function (n) { n = Number(n) || 0; return n.toLocaleString('id-ID'); },
  rp: function (n) { return 'Rp ' + (Number(n) || 0).toLocaleString('id-ID'); },
  rpSingkat: function (n) { n = Number(n) || 0; var a = Math.abs(n); return a >= 1e9 ? 'Rp ' + (n / 1e9).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' M' : a >= 1e6 ? 'Rp ' + (n / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' jt' : F.rp(n); },
  persen: function (n) { return (Math.round((Number(n) || 0) * 10) / 10) + '%'; },
  tgl: function (s, panjang) { if (!s) return '–'; var m = String(s).match(/^(\d{4})-(\d{2})-(\d{2})/); if (!m) return esc(s); return +m[3] + ' ' + (panjang ? BULAN : BLN)[+m[2] - 1] + ' ' + m[1]; },
  tglJam: function (s) { if (!s) return '–'; var j = String(s).match(/(\d{2}:\d{2})/); return F.tgl(s) + (j && String(s).length > 10 ? ', ' + j[1] : ''); },
  jam: function (s) { var j = String(s || '').match(/(\d{2}:\d{2})/); return j ? j[1] : '–'; },
  menit: function (s) { var m = String(s || '').match(/(\d{1,2})[:.](\d{2})/); return m ? (+m[1]) * 60 + (+m[2]) : null; },
  bulan: function (s) { var m = String(s || '').match(/^(\d{4})-(\d{2})/); return m ? BULAN[+m[2] - 1] + ' ' + m[1] : esc(s); },
  hari: function (s) { var d = new Date(String(s).slice(0, 10) + 'T00:00:00'); return isNaN(d) ? '' : HARI[d.getDay()]; },
  inisial: function (n) { return String(n || '?').replace(/^(Drs?\.|Hj?\.|Ir\.|Bpk\.|Ibu)\s*/i, '').split(/[\s,]+/).filter(Boolean).slice(0, 2).map(function (x) { return x[0]; }).join('').toUpperCase(); },
  relatif: function (s) { var d = new Date(String(s).replace(' ', 'T') + '+07:00'); if (isNaN(d)) return esc(s); var m = Math.round((Date.now() + API.selisih - d.getTime()) / 60000); if (m < 1) return 'baru saja'; if (m < 60) return m + ' menit lalu'; if (m < 1440) return Math.round(m / 60) + ' jam lalu'; if (m < 10080) return Math.round(m / 1440) + ' hari lalu'; return F.tgl(s); },
  ukuran: function (b) { b = +b || 0; return b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB'; },
  hariIni: function () { var d = new Date(Date.now() + API.selisih + 7 * 3600e3); return d.toISOString().slice(0, 10); }
};
var WARNA_STATUS = {
  hijau: /^(valid|lunas|terkirim|tepat|tepat waktu|hadir|h|selesai|terbit|aktif|terdaftar|diterima|disetujui|terverifikasi|ya|gratis|tuntas|lengkap|sudah)$/i,
  emas: /^(menunggu|menunggu verifikasi|diajukan|proses|usulan|izin|sakit|i|s|antri|revisi|draf|draft|diproses|ditinjau|pulang awal|mendekati|belum bayar|belum lengkap)$/i,
  merah: /^(ditolak|terlambat|alpa|a|gagal|batal|dibatalkan|nonaktif|tidak terdaftar|belum absen|tidak tuntas|darurat|tinggi|berat)$/i,
  biru: /^(berlangsung|baru|live|dibuka|sedang|investigasi)$/i
};
function lencana(s, kelas) { s = s == null || s === '' ? '–' : String(s); var w = Object.keys(WARNA_STATUS).find(function (k) { return WARNA_STATUS[k].test(s.trim()); }) || ''; return '<span class="lencana ' + (kelas || w) + '">' + esc(s) + '</span>'; }
function kosong(pesan, ikon) { return '<div class="kosong">' + ik(ikon || 'folder') + '<div>' + esc(pesan || 'Belum ada data.') + '</div></div>'; }
function avatar(nama, foto, kls) { return '<span class="avatar ' + (kls || 'kecil') + '">' + (foto ? '<img loading="lazy" src="' + esc(Drive.gambar(foto, 200)) + '" alt="" onerror="this.remove()">' : '') + esc(F.inisial(nama)) + '</span>'; }
var Drive = {
  gambar: function (id, sz) { return /^(data:|https?:)/.test(id) ? id : 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(id) + '&sz=w' + (sz || 600); },
  pratinjau: function (id) { return /^https?:/.test(id) ? id : 'https://drive.google.com/file/d/' + encodeURIComponent(id) + '/preview'; },
  buka: function (id) { return /^https?:/.test(id) ? id : 'https://drive.google.com/file/d/' + encodeURIComponent(id) + '/view'; },
  unduh: function (id) { return /^https?:/.test(id) ? id : 'https://drive.google.com/uc?export=download&id=' + encodeURIComponent(id); }
};

/* ---------- bilah progres ---------- */
var Muat = {
  n: 0, t: null,
  mulai: function () { var b = $('#bilah'); this.n++; if (!b) return; b.classList.add('jalan'); b.style.width = '30%'; clearTimeout(this.t); this.t = setTimeout(function () { b.style.width = '75%'; }, 400); },
  selesai: function () { var b = $('#bilah'); this.n = Math.max(0, this.n - 1); if (!b || this.n) return; b.style.width = '100%'; setTimeout(function () { b.classList.remove('jalan'); b.style.width = '0'; }, 260); }
};

/* ---------- klien API ---------- */
var BACA = {};
('absen.rekap absen.status akun.daftarImpersonate asesmen.list asesmen.roster audit.list auth.boot berkas.lihat blast.list blast.pratinjau bully.cek bully.detail bully.list bully.saya ' +
 'cfg.get crm.interaksi dash.data disiplin.detail disiplin.list hadir.kelas hadir.siswa harian.list infak.antrean infak.kwitansi infak.list infak.pratinjau infak.saya kb.detail kb.katalog ' +
 'kb.supervisi kbm.detail kbm.list kbm.penugasan kbm.rekap kbm.sesiLive kwitansi.verifikasi log.terbaru login.list lokasi.qr notif.antrean notif.matriks profil.get quran.list res.list ' +
 'reset.pratinjau sistem.info siswa.kartu sp.cetak sp.verifikasi ultah.list ultah.kalender quran.saya quran.tadarus kb.sesiUnggah ' +
 'soal.list cbt.list cbt.detail cbt.hasil cbt.jawaban analisis.kelas analisis.siswa asesmen.detail logo.ambil kartu.data kartu.verifikasi ' +
 'absen.monitor absen.rekapPersen absen.rincian libur.data kbm.manual kbm.matriks skp.kurva cbt.pantau tugas.list tugas.detail konsul.list konsul.detail bk.profil disiplin.telat ' +
 'surat.katalog supervisi.data supervisi.sk infak.konfirmasi kwitansi.cek mutu.tren ' +
 'harian.sesi harian.rekap5 harian.rekapBulan harian.saya anak.saya anak.pantau anak.kelas anak.siswa anak.nilai piagam.cek piagam.verifikasi dispen.saya dispen.list ai.list ai.katalog cs.awal cs.log cs.pengetahuan cs.cariUji').split(/\s+/).forEach(function (a) { BACA[a] = 1; });
var TANPA_INVALIDASI = { 'notif.kuras': 1, 'kb.progres': 1, 'cbt.mulai': 1, 'cbt.cadang': 1, 'ai.model': 1, 'ai.uji': 1, 'siswa.pindaiDokumen': 1, 'cs.tanya': 1, 'cs.nilai': 1 };          // aksi yang tidak perlu mematikan cache klien
function ApiError(code, message, fields) { this.code = code || 'SERVER'; this.message = message || 'Terjadi kesalahan.'; this.fields = fields || null; }
ApiError.prototype = Object.create(Error.prototype);

var API = {
  token: '', putus: false, lastMs: 0, versiServer: '', selisih: 0,
  panggil: function (action, payload, o) {
    o = o || {};
    var self = this, req = { action: action, token: this.token, payload: payload || {}, ua: navigator.userAgent.slice(0, 100) };
    if (o.sesudah) req.payload._sesudah = o.sesudah;
    if (!o.diam) Muat.mulai();
    return this._kirim(req, o, 0).then(function (res) {
      if (!o.diam) Muat.selesai();
      if (res.t) self.selisih = res.t - Date.now();
      if (res.tokenBaru) { self.token = res.tokenBaru; Sesi.simpanToken(res.tokenBaru); }
      if (res.ms != null) self.lastMs = res.ms;
      if (res.v) self.versiServer = res.v;
      if (res.nq > 0) kurasNotif();
      if (!res.ok) {
        var er = res.error || {};
        if (er.code === 'AUTH_REQUIRED' && action !== 'auth.login') Sesi.berakhir(er.message);
        throw new ApiError(er.code, er.message, er.fields);
      }
      if (!BACA[action] && action !== 'batch' && !TANPA_INVALIDASI[action]) Data.setelahTulis(o.sesudah, res.sesudah);
      return o.lengkap ? res : res.data;
    }, function (err) {
      if (!o.diam) Muat.selesai();
      throw err instanceof ApiError ? err : new ApiError('JARINGAN', (err && err.message) || 'Koneksi gagal.');
    });
  },
  _kirim: function (req, o, coba) {
    var self = this, bolehUlang = BACA[req.action] || req.action === 'batch';
    var jalan;
    if (!SERVER_SIAP) jalan = Promise.resolve({ ok: false, error: { code: 'KONFIG', message: 'Alamat server belum diisi di js/config.js.' } });
    else {
      var ctrl = window.AbortController ? new AbortController() : null;
      var batas = setTimeout(function () { if (ctrl) ctrl.abort(); }, o.batasMs || 45000);
      jalan = fetch(CFG.GAS_API_URL, {
        method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },   // simple request: TANPA preflight CORS
        body: JSON.stringify(req), redirect: 'follow', signal: ctrl ? ctrl.signal : undefined
      }).then(function (r) { clearTimeout(batas); if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
        .then(function (t) { try { return JSON.parse(t); } catch (e) { throw new Error('Respons server bukan JSON. Periksa URL /exec dan akses "Anyone".'); } },
          function (e) { clearTimeout(batas); throw e; });
    }
    return jalan.then(function (res) {
      self.putus = false; Shell.luring(false);
      if (!res.ok && res.error && res.error.code === 'SERVER_BUSY' && coba < 3) return jeda(700 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
      return res;
    }, function (err) {
      if (bolehUlang && coba < 2) return jeda(600 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
      self.putus = true; Shell.luring(true);                       // TULIS tidak pernah diulang otomatis saat jaringan putus
      throw new ApiError('JARINGAN', err && err.name === 'AbortError' ? 'Server tidak merespons (batas waktu). Coba lagi.' : (navigator.onLine === false ? 'Anda sedang offline.' : 'Tidak dapat terhubung ke server.'));
    });
  },
  hangatkan: function (lingkup) {
    if (!SERVER_SIAP) return;
    try { var k = 'warm_' + lingkup, t = +sessionStorage.getItem(k) || 0; if (Date.now() - t < 240000) return;
      sessionStorage.setItem(k, Date.now()); fetch(CFG.GAS_API_URL + '?w=' + lingkup, { mode: 'no-cors' }).catch(function () { }); } catch (e) { }
  }
};
var kurasNotif = debounce(function () { API.panggil('notif.kuras', {}, { diam: true }).catch(function () { }); }, 600);

/* ---------- lapisan data: SWR + dedupe + epoch + batcher + prefetch ---------- */
var Data = {
  c: {}, inflight: {}, epoch: 0, dipakai: {}, antre: null, SEGAR: 30000,
  kunci: function (a, p) { return a + '|' + JSON.stringify(p || {}); },
  ambil: function (a, p, o) {
    o = o || {}; var k = this.kunci(a, p), e = this.c[k], segar = o.ttl == null ? this.SEGAR : o.ttl;
    this.dipakai[k] = 1;
    if (e && !o.paksa && !e.tulis) {
      if (e.basi || Date.now() - e.t > segar) this._jaringan(a, p, k, true);
      return Promise.resolve(e.d);
    }
    return this._jaringan(a, p, k, false, o.paksa);
  },
  ada: function (a, p) { var e = this.c[this.kunci(a, p)]; return !!(e && !e.tulis); },
  _jaringan: function (a, p, k, latar, segarkan) {
    var self = this, ep = this.epoch;
    if (this.inflight[k]) return this.inflight[k];
    var muat = segarkan ? Object.assign({ _fresh: true }, p || {}) : p;
    var pr = this._antre(a, muat, latar).then(function (d) {
      delete self.inflight[k];
      if (ep !== self.epoch && latar) return d;
      var lama = self.c[k], h = hashData(d);
      self.c[k] = { d: d, t: Date.now(), h: h };
      self.simpanSesi();
      if (latar && lama && lama.h !== h && self.dipakai[k]) Router.segarkanDiam();
      return d;
    }, function (er) { delete self.inflight[k]; if (latar) return null; throw er; });
    this.inflight[k] = pr; return pr;
  },
  _antre: function (a, p, diam) {
    var self = this;
    return new Promise(function (ok, gagal) {
      if (!self.antre) { self.antre = []; setTimeout(function () { self._kirimAntre(); }, 0); }
      self.antre.push({ a: a, p: p, ok: ok, gagal: gagal, diam: diam });
    });
  },
  _kirimAntre: function () {
    var q = this.antre; this.antre = null;
    while (q && q.length) {
      var paket = q.splice(0, 10);
      if (paket.length === 1) { var j = paket[0]; API.panggil(j.a, j.p, { diam: j.diam }).then(j.ok, j.gagal); continue; }
      (function (paket) {
        API.panggil('batch', { calls: paket.map(function (j) { return { action: j.a, payload: j.p }; }) }, { diam: paket.every(function (j) { return j.diam; }) })
          .then(function (hasil) {
            paket.forEach(function (j, i) {
              var r = hasil[i] || {};
              if (r.tokenBaru) { API.token = r.tokenBaru; Sesi.simpanToken(r.tokenBaru); }
              if (r.ok) j.ok(r.data);
              else { if (r.error && r.error.code === 'AUTH_REQUIRED') Sesi.berakhir(r.error.message); j.gagal(new ApiError((r.error || {}).code, (r.error || {}).message, (r.error || {}).fields)); }
            });
          }, function (er) { paket.forEach(function (j) { j.gagal(er); }); });
      })(paket);
    }
  },
  setelahTulis: function (minta, hasil) {
    this.epoch++; var c = this.c, self = this;
    Object.keys(c).forEach(function (k) { c[k].basi = true; c[k].tulis = true; });
    (hasil || []).forEach(function (r, i) { var q = minta && minta[i]; if (r && r.ok && q) self.c[self.kunci(q[0], q[1])] = { d: r.data, t: Date.now(), h: hashData(r.data) }; });
    if (hasil && hasil[0] && minta && minta[0] && minta[0][0] === 'auth.boot' && hasil[0].ok) Sesi.terapkanBoot(hasil[0].data);
    this.simpanSesi();
  },
  hapusSemua: function () { this.c = {}; this.inflight = {}; this.dipakai = {}; this.epoch++; try { sessionStorage.removeItem('swr_' + Sesi.uid); } catch (e) { } },
  prefetch: function (daftar, segera) {
    var self = this, f = function () { daftar.forEach(function (x) { var k = self.kunci(x[0], x[1] || {}); if ((!self.c[k] || self.c[k].tulis) && !self.inflight[k]) self._jaringan(x[0], x[1] || {}, k, true); }); };
    if (segera) f(); else if (window.requestIdleCallback) requestIdleCallback(f, { timeout: 2500 }); else setTimeout(f, 900);
  },
  /* F5 tidak memulai dari nol: v1.7 sampai 80 entri terbaru per pengguna (sessionStorage); bila kuota penuh, simpan lebih sedikit */
  simpanSesi: debounce(function () {
    if (!Sesi.uid) return;
    var kunci = Object.keys(Data.c).filter(function (k) { return k.indexOf('berkas.lihat') !== 0 && k.indexOf('auth.boot') !== 0; }).sort(function (a, b) { return Data.c[b].t - Data.c[a].t; });
    [80, 40, 15].some(function (n) {
      var o = {}; kunci.slice(0, n).forEach(function (k) { o[k] = Data.c[k]; });
      try { var s = JSON.stringify(o); if (s.length > 4e6) return false; sessionStorage.setItem('swr_' + Sesi.uid, s); return true; } catch (e) { return false; }
    });
  }, 1200),
  pulihkanSesi: function () { try { var o = JSON.parse(sessionStorage.getItem('swr_' + Sesi.uid) || '{}'); Object.keys(o).forEach(function (k) { o[k].basi = true; Data.c[k] = o[k]; }); } catch (e) { } }
};
function Q(a, p, o) { return Data.ambil(a, p || {}, o); }
function T(a, p, o) { return API.panggil(a, p || {}, o); }

/* ---------- sesi ---------- */
var Sesi = {
  uid: '', me: null, boot: null,
  K: 'simonika_sesi',
  /* v1.7 "Ingat saya": dicentang → sesi disimpan di localStorage (tetap masuk setelah peramban ditutup);
     tidak dicentang → sessionStorage (keluar otomatis saat tab/peramban ditutup) */
  gudang: function () {
    try { if (localStorage.getItem(this.K)) return localStorage; if (sessionStorage.getItem(this.K)) return sessionStorage; } catch (e) { return null; }
    return this.ingatDipilih() ? localStorage : sessionStorage;
  },
  ingatDipilih: function () { try { return localStorage.getItem('simonika_ingat') !== '0'; } catch (e) { return true; } },
  usernameDiingat: function () { try { return this.ingatDipilih() ? (localStorage.getItem('simonika_ingat_u') || '') : ''; } catch (e) { return ''; } },
  aturIngat: function (ya, username) {
    try {
      localStorage.setItem('simonika_ingat', ya ? '1' : '0');
      if (ya && username) localStorage.setItem('simonika_ingat_u', String(username).slice(0, 60)); else localStorage.removeItem('simonika_ingat_u');
      localStorage.removeItem(this.K); sessionStorage.removeItem(this.K);
    } catch (e) { }
  },
  muat: function () { try { var g = this.gudang(), s = g && JSON.parse(g.getItem(this.K) || 'null'); if (s && s.token) { API.token = s.token; this.uid = s.uid; return true; } } catch (e) { } return false; },
  simpan: function (token, me) { API.token = token; this.uid = me ? me.id + '.' + me.role + (me.imp ? '.imp' : '') : this.uid; try { this.gudang().setItem(this.K, JSON.stringify({ token: token, uid: this.uid })); } catch (e) { } },
  simpanToken: function (t) { try { var g = this.gudang(), s = JSON.parse(g.getItem(this.K) || '{}'); s.token = t; g.setItem(this.K, JSON.stringify(s)); } catch (e) { } },
  terapkanBoot: function (b) {
    this.boot = b; this.me = b.me;
    var uidBaru = b.me.id + '.' + b.me.role + (b.me.imp ? '.imp' : '');
    if (this.uid !== uidBaru) { this.uid = uidBaru; try { var g = this.gudang(), s = JSON.parse(g.getItem(this.K) || '{}'); s.uid = uidBaru; g.setItem(this.K, JSON.stringify(s)); } catch (e) { } }
    try { sessionStorage.setItem('boot_' + this.uid, JSON.stringify(b)); if (this.gudang() === localStorage) localStorage.setItem('simonika_boot', JSON.stringify({ uid: this.uid, t: Date.now(), b: b })); } catch (e) { }
    Data.c[Data.kunci('auth.boot', {})] = { d: b, t: Date.now(), h: hashData(b) };
    if (window.Logo && b.sekolah) Logo.sinkron(b.sekolah).catch(function () { });   // ikon/logo kustom: ambil hanya bila versinya berubah
  },
  /* boot tersimpan: sesi tab ini, atau (v1.7) salinan terakhir di perangkat ≤ 7 hari agar aplikasi yang dibuka ulang langsung tampil */
  bootTersimpan: function () {
    try {
      var b = JSON.parse(sessionStorage.getItem('boot_' + this.uid) || 'null'); if (b) return b;
      var l = JSON.parse(localStorage.getItem('simonika_boot') || 'null');
      return l && l.uid === this.uid && Date.now() - l.t < 7 * 864e5 ? l.b : null;
    } catch (e) { return null; }
  },
  muatBoot: function () { return Q('auth.boot', {}, { paksa: true }).then(function (b) { Sesi.terapkanBoot(b); return b; }); },
  setting: function (k, def) { var s = (this.boot && this.boot.setting) || {}; return s[k] == null || s[k] === '' ? def : s[k]; },
  punya: function (roles) { var me = this.me; if (!me) return false; return String(roles).split(/\s+/).indexOf(me.role) >= 0; },
  sub: function (s) { return !!(this.me && (this.me.sub || []).indexOf(s) >= 0); },
  /* pimpinan yang berhak menilai & memvalidasi SKP / Inovasi: SA, Kepala Sekolah, Wakasek, Yayasan, Pengawas */
  penilai: function () { return !!(this.me && this.me.penilai); },
  /* v1.7: akun yang juga guru mapel (GR, SA, atau pimpinan/TU yang tercatat di Penugasan Mengajar) */
  mengajar: function () { var me = this.me; return !!me && (me.role === 'SA' || me.role === 'GR' || !!me.mengajar); },
  /* urusan kurikulum (jurnal, kelas, mapel, penugasan): SA atau Wakasek bidang Kurikulum (Wakasek tanpa bidang = Kurikulum) */
  kurikulum: function () { var me = this.me; return !!me && (me.role === 'SA' || (me.role === 'WK' && (me.bidang || ['KURIKULUM']).indexOf('KURIKULUM') >= 0)); },
  /* kewenangan kesiswaan: guru bertugas kesiswaan atau Wakasek Kesiswaan */
  kesiswaan: function () { var me = this.me; return !!me && (me.role === 'GR' || me.role === 'WK') && (me.sub || []).indexOf('KESISWAAN') >= 0; },
  /* NIP pegawai milik akun yang sedang masuk (untuk mencegah menilai diri sendiri) */
  nip: function () { var me = this.me; return me ? String(me.nip || me.ref || '') : ''; },
  masuk: function (u, sandi) {
    Data.hapusSemua();
    var halAwal = Router.halamanAwal(), def = Halaman[halAwal];
    var muat = def && def.muat ? def.muat({}, true) : [];
    return T('auth.login', { username: u, sandi: sandi }, { lengkap: true, sesudah: [['auth.boot', {}]].concat(muat) }).then(function (res) {
      Sesi.simpan(res.data.token, null);
      var boot = res.sesudah && res.sesudah[0];
      if (!boot || !boot.ok) return Sesi.muatBoot();
      Sesi.terapkanBoot(boot.data);
      (res.sesudah || []).slice(1).forEach(function (r, i) { var q = muat[i]; if (r.ok && q) Data.c[Data.kunci(q[0], q[1])] = { d: r.data, t: Date.now(), h: hashData(r.data) }; });
      return boot.data;
    });
  },
  gantiToken: function (token, pesan) {                     // impersonate / ganti peran / akhiri impersonate
    Data.hapusSemua(); this.simpan(token, null);
    return this.muatBoot().then(function () { Shell.pasang(); location.hash = '#/dashboard'; Router.tampilkan(true); if (pesan) UI.toast(pesan, 'sukses'); });
  },
  hapus: function () {
    try { sessionStorage.removeItem('boot_' + this.uid); sessionStorage.removeItem('swr_' + this.uid); localStorage.removeItem(this.K); sessionStorage.removeItem(this.K); localStorage.removeItem('simonika_boot'); } catch (e) { }
    if (window.Mushaf && Mushaf.P && Mushaf.P.s) Mushaf.henti();
    Data.hapusSemua(); API.token = ''; this.uid = ''; this.me = null; this.boot = null; HST = {};
    if (window.Router) { Router.seq++; Router.saatIni = null; }       // render halaman yang masih menunggu data menjadi basi (tidak digambar setelah keluar)
  },
  keluar: function () { this.hapus(); Aplikasi.layarMasuk(); },
  berakhir: function (pesan) { if (!this.me && !API.token) return; this.hapus(); Aplikasi.layarMasuk(pesan || 'Sesi berakhir. Silakan masuk kembali.'); }
};

/* ---------- router instan ---------- */
var Halaman = {}, HST = {};
/* Tab pil: tombol aktif selalu terlihat (digeser ke tengah) di layar sempit */
function tengahkanTab(akar) {
  Array.prototype.forEach.call((akar || document).querySelectorAll('.tab'), function (t) {
    var b = t.querySelector('button.on, a.on'); if (!b || t.scrollWidth <= t.clientWidth) return;
    t.scrollLeft = b.offsetLeft - (t.clientWidth - b.offsetWidth) / 2;
  });
}
document.addEventListener('click', function (e) {
  var b = e.target.closest && e.target.closest('.tab button, .tab a'); if (!b) return;
  var t = b.parentNode; if (t.scrollWidth <= t.clientWidth) return;
  setTimeout(function () { try { t.scrollTo({ left: b.offsetLeft - (t.clientWidth - b.offsetWidth) / 2, behavior: 'smooth' }); } catch (x) { t.scrollLeft = b.offsetLeft - (t.clientWidth - b.offsetWidth) / 2; } }, 0);
});
var Router = {
  seq: 0, saatIni: null, q: {}, gulir: {},
  daftar: function (id, def) { Halaman[id] = def; },
  urai: function (hash) {
    var h = (hash == null ? location.hash : String(hash)).replace(/^#\/?/, ''), bag = h.split('?'), id = bag[0] || '', q = {};
    (bag[1] || '').split('&').forEach(function (kv) { if (!kv) return; var p = kv.split('='); q[decodeURIComponent(p[0])] = decodeURIComponent((p[1] || '').replace(/\+/g, ' ')); });
    return { id: id, q: q };
  },
  ke: function (id, q) { var s = Object.keys(q || {}).filter(function (k) { return q[k] !== '' && q[k] != null; }).map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(q[k]); }).join('&'); location.hash = '#/' + id + (s ? '?' + s : ''); },
  halamanAwal: function () { return 'dashboard'; },
  boleh: function (id) {
    if (!Sesi.boot) return false;
    if (['dashboard', 'menu', 'profil-saya'].indexOf(id) >= 0) return true;
    return (Sesi.boot.menu || []).some(function (m) { return m.id === id; });
  },
  tampilkan: function (paksa) {
    var r = this.urai(), id = r.id || this.halamanAwal();
    if (Publik[id]) return Publik[id](r.q);
    if (id === 'scan' && r.q.s && r.q.t) return ScanTautan(r.q);
    if (!Sesi.boot) { if (document.querySelector('[data-publik]') && window.Aplikasi) Aplikasi.layarMasuk(); return; }   // dari halaman publik kembali ke halaman masuk
    if (!$('#konten') && window.Shell) { Shell.pasang(); this.saatIni = null; paksa = true; }   // kembali dari halaman publik saat masih login
    if (!Halaman[id] || !this.boleh(id)) { if (id !== 'dashboard') { location.replace('#/dashboard'); } return; }
    var sama = this.saatIni === id && JSON.stringify(this.q) === JSON.stringify(r.q);
    if (sama && !paksa) return;
    if (this.saatIni) this.gulir[this.saatIni] = window.scrollY;
    this.saatIni = id; this.q = r.q;
    Shell.aktifkan(id);
    document.body.classList.remove('laci-buka');
    this.render(id, r.q, { gulirAtas: !sama });
  },
  render: function (id, q, o) {
    o = o || {};
    var def = Halaman[id], seq = ++this.seq, wadah = $('#konten'), self = this;
    if (!wadah) return;
    var el = document.createElement('div'); el.className = 'konten-isi';
    var ctx = {
      el: el, q: q || {}, id: id,
      basi: function () { return seq !== self.seq; },
      st: HST[id] = HST[id] || {},
      ulang: function () { Router.muatUlang(); },
      nanti: function (fn) { ctx._nanti.push(fn); }, _nanti: [],
      on: function (ev, sel, fn) { el.addEventListener(ev, function (e) { var t = e.target.closest(sel); if (t && el.contains(t)) fn(e, t); }); },
      aksi: function (nama, fn) { ctx._aksi[nama] = fn; }, _aksi: {}
    };
    el.addEventListener('click', function (e) { var t = e.target.closest('[data-aksi]'); if (!t || !el.contains(t)) return; var f = ctx._aksi[t.getAttribute('data-aksi')]; if (f) { e.preventDefault(); f(t.dataset, t, e); } });
    Shell.judul(def.judul || '', def.sub ? def.sub(q) : '');
    var kerangkaT = o.diam ? null : setTimeout(function () { if (seq === self.seq && !o.diam) { wadah.innerHTML = '<div class="konten-isi">' + Kerangka(def.kerangka) + '</div>'; } }, 90);
    var lama = wadah.firstElementChild;
    if (o.redup && lama) lama.classList.add('memuat-ulang');
    return Promise.resolve().then(function () { return def.render(ctx); }).then(function () {
      clearTimeout(kerangkaT);
      if (ctx.basi()) return;
      var y = window.scrollY;
      wadah.innerHTML = ''; wadah.appendChild(el);
      if (o.diam || o.redup) window.scrollTo(0, y); else if (o.gulirAtas) window.scrollTo(0, self.gulir[id] && !o.gulirAtas ? self.gulir[id] : 0);
      ctx._nanti.forEach(function (f) { try { f(); } catch (e) { console.error(e); } });
      tengahkanTab(el);
      if (window.Prefetch && !o.diam) Prefetch.halaman(id, el);
    }, function (er) {
      clearTimeout(kerangkaT);
      if (ctx.basi()) return;
      console.error(er);
      wadah.innerHTML = '<div class="konten-isi"><div class="kartu">' + kosong(er.message || 'Gagal memuat halaman.', 'alert') + '<div class="tengah"><button class="btn" onclick="Router.muatUlang()">' + ik('refresh') + ' Coba lagi</button></div></div></div>';
    });
  },
  segarkanDiam: debounce(function () { if (Router.saatIni && Halaman[Router.saatIni] && !document.querySelector('.lapis')) Router.render(Router.saatIni, Router.q, { diam: true }); }, 120),
  muatUlang: function () { if (Router.saatIni) Router.render(Router.saatIni, Router.q, { redup: true }); }
};
var Publik = {};
function Kerangka(jenis) {
  var k = function (w, h) { return '<div class="kerangka" style="width:' + w + ';height:' + (h || 14) + 'px;margin:8px 0"></div>'; };
  if (jenis === 'dashboard') return '<div class="grid g84"><div class="kartu">' + k('40%', 22) + k('70%') + k('55%') + '</div><div class="kartu">' + k('60%', 22) + k('90%') + '</div></div><div class="grid g4" style="margin-top:16px">' + [1, 2, 3, 4].map(function () { return '<div class="kartu">' + k('50%') + k('40%', 30) + '</div>'; }).join('') + '</div>';
  return '<div class="kartu">' + k('30%', 22) + k('100%', 40) + [1, 2, 3, 4, 5, 6].map(function () { return k('100%', 18); }).join('') + '</div>';
}

/* ---------- UI: toast, modal, konfirmasi, formulir ---------- */
var UI = {
  toast: function (pesan, jenis) {
    var w = $('#toast'); if (!w) return;
    var t = document.createElement('div'); t.className = 'toast ' + (jenis || '');
    t.innerHTML = ik(jenis === 'galat' ? 'xCircle' : jenis === 'sukses' ? 'checkCircle' : 'info') + '<span>' + esc(pesan) + '</span>';
    w.appendChild(t); setTimeout(function () { t.style.opacity = '0'; t.style.transition = 'opacity .3s'; setTimeout(function () { t.remove(); }, 320); }, jenis === 'galat' ? 5200 : 3200);
  },
  galat: function (er) { UI.toast((er && er.message) || 'Terjadi kesalahan.', 'galat'); },
  modal: function (o) {
    var lapis = document.createElement('div'); lapis.className = 'lapis';
    lapis.innerHTML = '<div class="modal ' + (o.lebar || '') + '" role="dialog" aria-modal="true"><div class="modal-kepala"><h3>' + esc(o.judul || '') + '</h3><button class="tbl-ikon" data-tutup aria-label="Tutup">' + ik('x') + '</button></div><div class="modal-isi"></div>' + (o.kaki ? '<div class="modal-kaki">' + o.kaki + '</div>' : '') + '</div>';
    var isi = $('.modal-isi', lapis); if (typeof o.isi === 'string') isi.innerHTML = o.isi; else if (o.isi) isi.appendChild(o.isi);
    var m = { el: lapis, isi: isi, tutup: function (hasil) { if (!lapis.parentNode) return; lapis.remove(); document.removeEventListener('keydown', esc_); document.body.style.overflow = ''; if (o.saatTutup) o.saatTutup(hasil); } };
    function esc_(e) { if (e.key === 'Escape') m.tutup(); }
    lapis.addEventListener('click', function (e) { if (e.target === lapis || e.target.closest('[data-tutup]')) m.tutup(); });
    document.addEventListener('keydown', esc_);
    document.body.appendChild(lapis); document.body.style.overflow = 'hidden';
    if (o.saatBuka) o.saatBuka(m);
    var f = $('input:not([type=hidden]):not([readonly]),select,textarea', isi); if (f && !o.tanpaFokus && window.innerWidth > 720) setTimeout(function () { f.focus(); }, 60);
    return m;
  },
  konfirmasi: function (pesan, o) {
    o = o || {};
    return new Promise(function (ok) {
      var selesai = false;
      var m = UI.modal({ judul: o.judul || 'Konfirmasi', lebar: 'sempit', isi: '<p>' + pesan + '</p>' + (o.input ? '<div class="bidang" style="margin-top:12px"><label>' + esc(o.input.label) + '</label>' + (o.input.area ? '<textarea id="konf-in"></textarea>' : '<input id="konf-in" placeholder="' + esc(o.input.placeholder || '') + '">') + '</div>' : ''),
        kaki: '<button class="btn" data-tutup>Batal</button><button class="btn ' + (o.bahaya ? 'merah' : 'emas') + '" id="konf-ok">' + esc(o.ok || 'Ya, lanjutkan') + '</button>',
        saatTutup: function () { if (!selesai) ok(false); } });
      $('#konf-ok', m.el).onclick = function () {
        var v = true; if (o.input) { v = $('#konf-in', m.el).value.trim(); if (o.input.wajib && !v) { $('#konf-in', m.el).focus(); return; } }
        selesai = true; m.tutup(); ok(v);
      };
    });
  },
  /* bidang: {k,label,tipe,opsi,wajib,bantu,penuh,ph,min,max,langkah,terima,baris,nilai} */
  form: function (bidang, nilai) {
    nilai = nilai || {};
    return '<div class="form">' + bidang.map(function (b) {
      if (b.tipe === 'judul') return '<div class="penuh"><h4 style="margin-top:6px">' + esc(b.label) + '</h4></div>';
      if (b.tipe === 'html') return '<div class="' + (b.penuh === false ? '' : 'penuh') + '">' + b.html + '</div>';
      var v = nilai[b.k] != null ? nilai[b.k] : (b.nilai != null ? b.nilai : ''), id = 'f-' + b.k.replace(/\W/g, '_'), inp;
      var atr = ' id="' + id + '" name="' + esc(b.k) + '"' + (b.wajib ? ' required' : '') + (b.ph ? ' placeholder="' + esc(b.ph) + '"' : '') + (b.baca ? ' readonly' : '');
      var opsi = function () { return (typeof b.opsi === 'function' ? b.opsi() : b.opsi || []).map(function (o) { var val = Array.isArray(o) ? o[0] : (o && o.v != null ? o.v : o), lbl = Array.isArray(o) ? o[1] : (o && o.l != null ? o.l : o); return '<option value="' + esc(val) + '"' + (String(val) === String(v) ? ' selected' : '') + '>' + esc(lbl) + '</option>'; }).join(''); };
      switch (b.tipe) {
        case 'pilih': inp = '<select' + atr + '>' + (b.kosong !== false ? '<option value="">' + esc(b.kosong || '— Pilih —') + '</option>' : '') + opsi() + '</select>'; break;
        case 'area': inp = '<textarea' + atr + ' rows="' + (b.baris || 4) + '">' + esc(v) + '</textarea>'; break;
        case 'multi':   /* banyak pilihan (mis. peran ganda): kotak centang + nilai tersembunyi dipisah spasi */
          var dipilih = String(v || '').split(/[\s,]+/).filter(Boolean);
          inp = '<div class="multi-cek" data-multi="' + esc(b.k) + '">' + (typeof b.opsi === 'function' ? b.opsi() : b.opsi || []).map(function (o) {
            var val = Array.isArray(o) ? o[0] : (o && o.v != null ? o.v : o), lbl = Array.isArray(o) ? o[1] : (o && o.l != null ? o.l : o);
            return '<label class="centang"><input type="checkbox" data-mv="' + esc(val) + '"' + (dipilih.indexOf(String(val)) >= 0 ? ' checked' : '') + '> ' + esc(lbl) + '</label>';
          }).join('') + '<input type="hidden"' + atr.replace(' readonly', '') + ' value="' + esc(dipilih.join(' ')) + '"></div>'; break;
        case 'centang': inp = '<label class="centang"><input type="checkbox"' + atr + (v === true || /^(y|ya|yes|1|true|on)$/i.test(String(v)) ? ' checked' : '') + '> ' + esc(b.teks || 'Ya') + '</label>'; break;
        case 'berkas': inp = '<div class="unggah" data-berkas="' + esc(b.k) + '">' + ik('upload') + '<div class="kecil">' + esc(b.ph || 'Klik atau seret berkas ke sini') + '</div><div class="nama-berkas mini redup">' + (v && typeof v === 'string' ? 'Berkas tersimpan · ganti bila perlu' : '') + '</div><input type="file"' + (b.terima ? ' accept="' + esc(b.terima) + '"' : '') + ' id="' + id + '"></div>'; break;
        default:
          var tipe = { angka: 'number', tanggal: 'date', waktu: 'datetime-local', jam: 'time', sandi: 'password', email: 'email', hp: 'tel', bulan: 'month', url: 'url' }[b.tipe] || 'text';
          inp = '<input type="' + tipe + '"' + atr + ' value="' + esc(v) + '"' + (b.min != null ? ' min="' + b.min + '"' : '') + (b.max != null ? ' max="' + b.max + '"' : '') + (b.langkah ? ' step="' + b.langkah + '"' : '') + (b.tipe === 'hp' ? ' inputmode="tel"' : '') + (b.daftar ? ' list="' + id + '-dl"' : '') + '>' + (b.daftar ? '<datalist id="' + id + '-dl">' + b.daftar.map(function (x) { return '<option value="' + esc(x) + '">'; }).join('') + '</datalist>' : '');
      }
      return '<div class="bidang' + (b.penuh || b.tipe === 'area' || b.tipe === 'berkas' ? ' penuh' : '') + '" data-k="' + esc(b.k) + '"><label for="' + id + '">' + esc(b.label) + (b.wajib ? ' <span class="wajib">*</span>' : '') + '</label>' + inp + (b.bantu ? '<div class="bantu">' + b.bantu + '</div>' : '') + '<div class="galat"></div></div>';
    }).join('') + '</div>';
  },
  pasangBerkas: function (akar, opsi) {
    $$('.unggah[data-berkas]', akar).forEach(function (u) {
      var inp = $('input[type=file]', u);
      ['dragover', 'dragenter'].forEach(function (ev) { u.addEventListener(ev, function (e) { e.preventDefault(); u.classList.add('seret'); }); });
      ['dragleave', 'drop'].forEach(function (ev) { u.addEventListener(ev, function () { u.classList.remove('seret'); }); });
      u.addEventListener('drop', function (e) { e.preventDefault(); if (e.dataTransfer.files[0]) proses(e.dataTransfer.files[0]); });
      inp.addEventListener('change', function () { if (inp.files[0]) proses(inp.files[0]); });
      function proses(f) {
        $('.nama-berkas', u).textContent = 'Memproses ' + f.name + '…';
        Berkas.baca(f, opsi).then(function (b) { u._berkas = b; $('.nama-berkas', u).innerHTML = esc(b.nama) + ' · ' + F.ukuran(b.ukuran); var img = $('img', u); if (img) img.remove(); if (/^image\//.test(b.mime)) { img = document.createElement('img'); img.src = b.data; u.appendChild(img); } },
          function (er) { $('.nama-berkas', u).textContent = er.message; UI.galat(er); });
      }
    });
  },
  sinkronMulti: function (akar) { $$('[data-multi]', akar).forEach(function (g) { var h = $('input[type=hidden]', g); if (h) h.value = $$('input[data-mv]', g).filter(function (x) { return x.checked; }).map(function (x) { return x.dataset.mv; }).join(' '); }); },
  bacaForm: function (akar) {
    UI.sinkronMulti(akar);
    var o = {};
    $$('[name]', akar).forEach(function (e) { if (e.type === 'file') return; o[e.name] = e.type === 'checkbox' ? (e.checked ? 'Y' : 'N') : (e.type === 'number' && e.value !== '' ? Number(e.value) : e.value.trim()); });
    $$('.unggah[data-berkas]', akar).forEach(function (u) { if (u._berkas) o[u.dataset.berkas] = { nama: u._berkas.nama, mime: u._berkas.mime, data: u._berkas.data }; });
    return o;
  },
  tampilGalat: function (akar, er) {
    $$('.bidang', akar).forEach(function (b) { b.classList.remove('salah'); var g = $('.galat', b); if (g) g.textContent = ''; });
    var ada = false;
    if (er && er.fields) Object.keys(er.fields).forEach(function (k) { if (!er.fields[k]) return; var b = $('.bidang[data-k="' + k + '"]', akar); if (b) { ada = true; b.classList.add('salah'); $('.galat', b).textContent = er.fields[k]; } });
    UI.galat(er); return ada;
  },
  cekWajib: function (akar) {
    UI.sinkronMulti(akar);
    var kurang = {};
    $$('[required]', akar).forEach(function (e) { if (!String(e.value || '').trim()) kurang[e.name] = 'Wajib diisi'; });
    if (Object.keys(kurang).length) { UI.tampilGalat(akar, { message: 'Lengkapi isian yang wajib.', fields: kurang }); return false; }
    return true;
  },
  sibuk: function (btn, pr) {
    if (!btn) return pr; var isi = btn.innerHTML; btn.disabled = true; btn.innerHTML = '<span class="putar"></span> Memproses…';
    var pulih = function () { btn.disabled = false; btn.innerHTML = isi; };
    return Promise.resolve(pr).then(function (r) { pulih(); return r; }, function (e) { pulih(); throw e; });
  },
  /* formulir dalam modal: simpan(data) mengembalikan promise; sukses → tutup + toast + muat ulang halaman */
  formModal: function (o) {
    var m = UI.modal({ judul: o.judul, lebar: o.lebar, isi: (o.atas || '') + '<form novalidate>' + UI.form(o.bidang, o.nilai) + '</form>' + (o.bawah || ''),
      kaki: '<button class="btn" data-tutup type="button">Batal</button><button class="btn emas" data-simpan>' + ik('check') + ' ' + esc(o.tombol || 'Simpan') + '</button>' });
    var frm = $('form', m.el); UI.pasangBerkas(frm, o.berkas);
    if (o.saatBuka) o.saatBuka(m, frm);
    var kirim = function (e) {
      if (e) e.preventDefault();
      if (!UI.cekWajib(frm)) return;
      var data = UI.bacaForm(frm);
      UI.sibuk($('[data-simpan]', m.el), Promise.resolve().then(function () { return o.simpan(data, m); })).then(function (h) {
        if (h === false) return;
        m.tutup(); if (o.sukses !== false) UI.toast(typeof o.sukses === 'string' ? o.sukses : 'Tersimpan.', 'sukses');
        if (o.setelah) o.setelah(h); else Router.muatUlang();
      }, function (er) { UI.tampilGalat(frm, er); });
    };
    frm.addEventListener('submit', kirim); $('[data-simpan]', m.el).onclick = kirim;
    return m;
  },
  tab: function (daftar, aktif, nama) {
    return '<div class="tab" data-tab="' + esc(nama || 'tab') + '">' + daftar.map(function (t) { return '<button data-aksi="tab" data-v="' + esc(t[0]) + '" class="' + (t[0] === aktif ? 'on' : '') + '">' + (t[2] ? ik(t[2], 'k') : '') + esc(t[1]) + (t[3] != null ? ' <span class="lencana ' + (t[4] || '') + '">' + t[3] + '</span>' : '') + '</button>'; }).join('') + '</div>';
  }
};

/* ---------- berkas: baca + kompres gambar (maks. 8 MB) ---------- */
var Berkas = {
  MAKS: 8 * 1024 * 1024,
  baca: function (f, o) {
    o = o || {};
    return new Promise(function (ok, gagal) {
      if (/^image\/(jpeg|png|webp)$/.test(f.type) && !o.asli) {
        var img = new Image(), url = URL.createObjectURL(f);
        img.onload = function () {
          var maks = o.maksPx || 1600, s = Math.min(1, maks / Math.max(img.width, img.height)), c = document.createElement('canvas');
          c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
          var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
          URL.revokeObjectURL(url);
          var d = c.toDataURL('image/jpeg', o.kualitas || 0.82);
          ok({ nama: f.name.replace(/\.\w+$/, '') + '.jpg', mime: 'image/jpeg', data: d, ukuran: Math.round(d.length * 0.75) });
        };
        img.onerror = function () { URL.revokeObjectURL(url); gagal(new Error('Gambar tidak dapat dibaca.')); };
        img.src = url; return;
      }
      if (f.size > (o.maks || Berkas.MAKS)) return gagal(new Error('Berkas terlalu besar (maks. ' + F.ukuran(o.maks || Berkas.MAKS) + ').'));
      var r = new FileReader(); r.onload = function () { ok({ nama: f.name, mime: f.type || 'application/octet-stream', data: r.result, ukuran: f.size }); }; r.onerror = function () { gagal(new Error('Berkas tidak dapat dibaca.')); }; r.readAsDataURL(f);
    });
  },
  pilih: function (terima, o) { return new Promise(function (ok, gagal) { var i = document.createElement('input'); i.type = 'file'; if (terima) i.accept = terima; i.onchange = function () { if (i.files[0]) Berkas.baca(i.files[0], o).then(ok, gagal); }; i.click(); }); },
  /* lihat berkas privat (bukti) via API berbasis RBAC */
  lihat: function (id, judul) {
    if (!id) return;
    var m = UI.modal({ judul: judul || 'Berkas', lebar: 'lebar', isi: '<div class="tengah" style="padding:40px"><span class="putar"></span></div>' });
    T('berkas.lihat', { id: id }, { diam: true }).then(function (b) {
      if (b.terlaluBesar || b.publik) { m.isi.innerHTML = '<div class="video" style="aspect-ratio:4/3"><iframe src="' + Drive.pratinjau(id) + '" allow="autoplay"></iframe></div>'; return; }
      var src = 'data:' + b.mime + ';base64,' + b.data;
      m.isi.innerHTML = /^image\//.test(b.mime) ? '<img src="' + src + '" style="max-width:100%;border-radius:12px;display:block;margin:auto" alt="">' :
        /pdf/.test(b.mime) ? '<iframe src="' + src + '" style="width:100%;height:70vh;border:0;border-radius:12px"></iframe>' :
          '<div class="kosong">' + ik('file') + '<div>' + esc(b.nama) + '</div><a class="btn emas" download="' + esc(b.nama) + '" href="' + src + '">' + ik('download') + ' Unduh</a></div>';
    }, function (er) { m.isi.innerHTML = kosong(er.message, 'lock'); });
  },
  /* unduh: berkas publik (materi Kelas Belajar) langsung dari Drive; berkas privat lewat API berbasis RBAC */
  unduh: function (id, nama, privat) {
    if (!id) return;
    if (!privat) { window.open(Drive.unduh(id), '_blank', 'noopener'); return; }
    T('berkas.lihat', { id: id }).then(function (b) {
      if (b.terlaluBesar || b.publik) { window.open(Drive.unduh(id), '_blank', 'noopener'); return; }
      var a = document.createElement('a'); a.href = 'data:' + b.mime + ';base64,' + b.data; a.download = b.nama || nama || 'berkas'; document.body.appendChild(a); a.click(); a.parentNode.removeChild(a);
    }, UI.galat);
  }
};

/* ---------- lokasi GPS ---------- */
/* v1.7: GPS dibaca sebagai aliran (watchPosition) sejak halaman absen/beranda terbuka, sehingga saat tombol absen
 * ditekan posisi sudah siap (tanpa menunggu) dan server menerima 3–5 sampel untuk deteksi fake GPS. */
var GPS = {
  _w: null, _buf: [], _sampai: 0, _galat: null, _pasang: false,
  pesanGalat: function (kode) { return kode === 1 ? 'Izin lokasi ditolak. Aktifkan izin lokasi untuk situs ini.' : 'Lokasi tidak dapat dibaca. Pastikan GPS aktif lalu coba lagi.'; },
  _tambah: function (p) {
    var c = p.coords, b = this._buf, s = { la: c.latitude, ln: c.longitude, ak: c.accuracy, al: c.altitude, sp: c.speed, t: p.timestamp, w: Date.now() };
    if (b.length && b[b.length - 1].t === s.t) return;
    b.push(s); if (b.length > 8) b.shift(); this._galat = null;
  },
  /* mulai mengukur di latar; berhenti sendiri setelah ms (hemat baterai) atau saat aplikasi disembunyikan */
  pantau: function (ms) {
    if (!navigator.geolocation) return;
    var self = this; this._sampai = Math.max(this._sampai, Date.now() + (ms || 120000));
    if (!this._pasang) { this._pasang = true; document.addEventListener('visibilitychange', function () { if (document.hidden) self.henti(); }); }
    if (this._w != null) return;
    try {
      this._w = navigator.geolocation.watchPosition(function (p) { self._tambah(p); if (Date.now() > self._sampai) self.henti(); },
        function (e) { self._galat = e.code || 2; if (e.code === 1) self.henti(); }, { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 });
    } catch (e) { this._w = null; }
    clearTimeout(this._tHenti); this._tHenti = setTimeout(function () { if (Date.now() >= self._sampai) self.henti(); }, (ms || 120000) + 500);
  },
  henti: function () { if (this._w != null) { try { navigator.geolocation.clearWatch(this._w); } catch (e) { } this._w = null; } },
  segar: function (umur) { var n = Date.now(); return this._buf.filter(function (s) { return n - s.w < (umur || 20000); }); },
  paket: function (s) {
    var best = s.reduce(function (a, x) { return !a || (x.ak != null && x.ak <= a.ak) ? x : a; }, null), tz = '';
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { }
    return { lat: best.la, lng: best.ln, akurasi: Math.round(best.ak), sampel: s.slice(-5), perangkat: { jam: Date.now(), tz: tz } };
  },
  /* posisi untuk absen: langsung bila aliran sudah berjalan; bila belum, kumpulkan sampai 3 fix atau 2,5 dtk sejak fix pertama */
  ambil: function () {
    var self = this;
    return new Promise(function (ok, gagal) {
      if (!navigator.geolocation) return gagal(new Error('Perangkat tidak mendukung GPS.'));
      var s = self.segar(), t0 = Date.now();
      if (s.length >= 3 || (s.length && Date.now() - s[0].w >= 2500)) { self.pantau(); return ok(self.paket(s)); }
      self._galat = null; self.pantau();
      var tik = setInterval(function () {
        var x = self.segar();
        if (x.length >= 3 || (x.length && Date.now() - x[0].w >= 2500)) { clearInterval(tik); return ok(self.paket(x)); }
        if (self._galat === 1 || Date.now() - t0 > 16000) { clearInterval(tik); if (x.length) return ok(self.paket(x)); gagal(new Error(self.pesanGalat(self._galat))); }
      }, 150);
    });
  },
  jarak: function (a, b, c, d) { var R = 6371000, r = Math.PI / 180, x = (c - a) * r, y = (d - b) * r, h = Math.sin(x / 2) * Math.sin(x / 2) + Math.cos(a * r) * Math.cos(c * r) * Math.sin(y / 2) * Math.sin(y / 2); return Math.round(2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h))); }
};
/* sidik perangkat ringan (bukan pelacakan): mencegah 1 HP dipakai memindai untuk banyak siswa */
function sidikPerangkat() { try { var k = 'simonika_dev', v = localStorage.getItem(k); if (!v) { v = 'D' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10); localStorage.setItem(k, v); } return v; } catch (e) { return 'D-anon'; } }

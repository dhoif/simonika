/* =====================================================================
 * SIMONIKA — Suara: nada notifikasi (Web Audio, tanpa berkas audio) +
 * ucapan bahasa Indonesia (speechSynthesis) + getar.
 * Dipakai: absen guru/pegawai, scan QR sesi oleh siswa, scan kartu siswa
 * di gerbang, layar sesi KBM (siswa masuk), dan alarm anti-mencontek CBT.
 * Saklar on/off ada di menu Akun (Profil & Kartu ID → Preferensi Aplikasi).
 * Catatan jujur: halaman web tidak dapat mengubah volume HP (tombol fisik /
 * mode senyap). Untuk CBT, volume di dalam aplikasi dikunci maksimum dan
 * siswa wajib lulus "cek suara" sebelum ujian dimulai.
 * ===================================================================== */
var Suara = {
  KUNCI: 'simonika_suara',
  _ac: null, _master: null, _suara: null, _elAlarm: null,

  aktif: function () { try { return localStorage.getItem(this.KUNCI) !== 'mati'; } catch (e) { return true; } },
  atur: function (ya) { try { localStorage.setItem(this.KUNCI, ya ? 'nyala' : 'mati'); } catch (e) { } if (ya) { this.buka(); this.sukses(); } },
  didukung: function () { return !!(window.AudioContext || window.webkitAudioContext); },

  /* konteks audio + rantai keluaran: gain tetap 1 → kompresor (agar keras tanpa pecah) → speaker */
  ac: function () {
    var A = window.AudioContext || window.webkitAudioContext; if (!A) return null;
    if (!this._ac) {
      try {
        var a = new A(), k = a.createDynamicsCompressor(), g = a.createGain();
        k.threshold.value = -12; k.knee.value = 8; k.ratio.value = 6; k.attack.value = 0.003; k.release.value = 0.2;
        g.gain.value = 1; g.connect(k); k.connect(a.destination);
        this._ac = a; this._master = g;
      } catch (e) { return null; }
    }
    if (this._ac.state === 'suspended' && this._ac.resume) this._ac.resume().catch(function () { });
    return this._ac;
  },
  /* membuka kunci audio peramban HP — wajib dipanggil di dalam ketukan pengguna */
  buka: function () {
    var a = this.ac();
    if (a) { try { var s = a.createBufferSource(); s.buffer = a.createBuffer(1, 1, 22050); s.connect(a.destination); s.start(0); } catch (e) { } }
    if (window.speechSynthesis) try { speechSynthesis.getVoices(); } catch (e) { }
  },
  /* iPhone (Safari 16.4+): suara tetap keluar walau sakelar senyap aktif */
  modePutar: function (ya) { try { if (navigator.audioSession) navigator.audioSession.type = ya ? 'playback' : 'auto'; } catch (e) { } },

  /* urut: [[frekuensi Hz, durasi detik, bentuk?, jeda?, frekuensi akhir?]] · o.keras 0..1 · o.paksa abaikan saklar */
  nada: function (urut, o) {
    o = o || {}; if (!o.paksa && !this.aktif()) return 0;
    var a = this.ac(); if (!a || !this._master) return 0;
    var t0 = a.currentTime + 0.02, t = t0, vol = o.keras == null ? 0.5 : o.keras, keluar = this._master;
    urut.forEach(function (n) {
      var f = n[0], d = n[1];
      if (f) {
        var os = a.createOscillator(), g = a.createGain();
        os.type = n[2] || 'sine'; os.frequency.setValueAtTime(f, t); if (n[4]) os.frequency.linearRampToValueAtTime(n[4], t + d);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
        g.gain.setValueAtTime(vol, t + Math.max(0.02, d - 0.05)); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
        os.connect(g); g.connect(keluar); os.start(t); os.stop(t + d + 0.03);
      }
      t += d + (n[3] || 0);
    });
    return Math.round((t - t0) * 1000);
  },
  _suaraId: function () {
    if (this._suara) return this._suara;
    var vs = []; try { vs = window.speechSynthesis ? speechSynthesis.getVoices() : []; } catch (e) { }
    this._suara = vs.filter(function (v) { return /^id([-_]|$)/i.test(v.lang); })[0] || vs.filter(function (v) { return /indones/i.test(v.name); })[0] || null;
    return this._suara;
  },
  /* ucapan bahasa Indonesia · o.tunda ms · o.paksa · o.antre (jangan potong ucapan sebelumnya) */
  ucap: function (teks, o) {
    o = o || {}; if (!teks || (!o.paksa && !this.aktif())) return;
    var ss = window.speechSynthesis; if (!ss || !window.SpeechSynthesisUtterance) return;
    var self = this;
    setTimeout(function () {
      try {
        if (!o.antre) ss.cancel();
        var u = new SpeechSynthesisUtterance(String(teks)); u.lang = 'id-ID'; u.volume = 1; u.rate = o.cepat || 1.02; u.pitch = 1;
        var v = self._suaraId(); if (v) u.voice = v;
        ss.speak(u);
      } catch (e) { }
    }, o.tunda || 0);
  },
  getar: function (pola) { try { if (navigator.vibrate) navigator.vibrate(pola); } catch (e) { } },

  /* ----- nada siap pakai ----- */
  sukses: function (o) { return this.nada([[784, 0.11], [1047, 0.11], [1319, 0.24]], o); },
  terlambat: function (o) { return this.nada([[659, 0.15], [523, 0.15], [440, 0.28]], o); },
  info: function (o) { return this.nada([[880, 0.12, 'sine', 0.04], [880, 0.12]], o); },
  ding: function (o) { return this.nada([[1175, 0.09], [1568, 0.26]], Object.assign({ keras: 0.42 }, o || {})); },
  gagal: function (o) { this.getar([90, 60, 90]); return this.nada([[247, 0.16, 'square', 0.05], [196, 0.3, 'square']], Object.assign({ keras: 0.32 }, o || {})); },

  /* ----- presensi ----- */
  kalimat: function (s) { return String(s || '').split(/[.•·!\n]/)[0].trim(); },
  absen: function (aksi, res) {
    var r = (res && res.rekaman) || {}, telat = r.status === 'Terlambat', d;
    if (aksi === 'absen.pulang') { d = this.sukses(); this.ucap('Absen pulang berhasil. Terima kasih, hati-hati di jalan.', { tunda: d }); }
    else if (telat) { d = this.terlambat(); this.getar([120, 80, 120]); this.ucap('Absen masuk tercatat. Anda terlambat.', { tunda: d }); }
    else { d = this.sukses(); this.getar(60); this.ucap('Absen masuk berhasil. Tepat waktu.', { tunda: d }); }
  },
  absenGagal: function (pesan, awal) { var d = this.gagal(); this.ucap((awal || 'Absen gagal. ') + this.kalimat(pesan), { tunda: d }); },
  scanSesi: function (res) { var d = this.sukses(); this.getar(60); this.ucap(/terlambat/i.test((res && res.pesan) || '') ? 'Presensi tercatat, terlambat.' : 'Presensi berhasil. Selamat belajar.', { tunda: d }); },
  scanGerbang: function (res) {
    if (res && res.duplikat) { this.info(); return; }
    var s = (res && res.siswa) || {}, telat = /terlambat/i.test((res && (res.status || res.pesan)) || ''), d = telat ? this.terlambat() : this.sukses();
    this.ucap((s.nama ? String(s.nama).split(' ').slice(0, 2).join(' ') + ', ' : '') + (telat ? 'terlambat.' : 'hadir.'), { tunda: d });
  },
  siswaMasuk: function (nama) { var d = this.ding(); if (nama) this.ucap(String(nama).split(' ').slice(0, 2).join(' ') + ', hadir.', { tunda: d, antre: true }); },

  /* ----- alarm CBT: abaikan saklar, keluaran maksimum, getar, ucapan ----- */
  SIRENE: [[880, 0.22, 'sawtooth', 0.03, 1480], [880, 0.22, 'sawtooth', 0.03, 1480], [880, 0.22, 'sawtooth', 0.03, 1480], [660, 0.36, 'square']],
  alarm: function (teks, o) {
    o = o || {}; this.buka(); this.modePutar(true);
    var d = this.nada(o.nada || this.SIRENE, { paksa: true, keras: 1 });
    if (!d) this._alarmMedia();      // tanpa Web Audio: pakai elemen audio
    this.getar(o.getar || [400, 120, 400, 120, 400]);
    if (teks) this.ucap(teks, { paksa: true, tunda: (d || 900) + 80, cepat: o.cepat || 1 });
    return d;
  },
  /* Setiap jenis pelanggaran punya bunyi & kalimat sendiri, sehingga pengawas di kelas tahu apa yang terjadi. */
  LANGGAR: {
    tab: ['Peringatan! Kamu keluar dari halaman ujian.', [[880, 0.22, 'sawtooth', 0.03, 1480], [880, 0.22, 'sawtooth', 0.03, 1480], [880, 0.22, 'sawtooth', 0.03, 1480], [660, 0.36, 'square']]],
    menu: ['Peringatan! Kamu membuka menu lain saat ujian.', [[1046, 0.16, 'square', 0.05], [784, 0.16, 'square', 0.05], [1046, 0.16, 'square', 0.05], [784, 0.3, 'square']]],
    fokus: ['Peringatan! Jangan membuka jendela atau aplikasi lain selama ujian.', [[960, 0.18, 'square', 0.04], [720, 0.18, 'square', 0.04], [960, 0.18, 'square', 0.04], [720, 0.18, 'square', 0.04], [960, 0.3, 'square']]],
    layar: ['Peringatan! Kamu keluar dari layar penuh. Kembali ke layar penuh untuk melanjutkan.', [[1250, 0.09, 'square', 0.05], [1250, 0.09, 'square', 0.05], [1250, 0.09, 'square', 0.05], [1250, 0.09, 'square', 0.05], [1250, 0.09, 'square', 0.12], [700, 0.4, 'sawtooth']]],
    belah: ['Peringatan! Layar terbagi atau jendela mengambang terdeteksi. Tutup aplikasi lain.', [[1400, 0.45, 'sawtooth', 0.06, 600], [1400, 0.45, 'sawtooth', 0.06, 600]]],
    salin: ['Peringatan! Menyalin dan menempel tidak diizinkan selama ujian.', [[330, 0.22, 'square', 0.06], [330, 0.22, 'square', 0.06], [262, 0.42, 'square']]],
    pintas: ['Peringatan! Tombol pintas tidak diizinkan selama ujian.', [[1500, 0.12, 'triangle', 0.04], [1000, 0.12, 'triangle', 0.04], [1500, 0.12, 'triangle', 0.04], [1000, 0.3, 'triangle']]],
    tangkap: ['Peringatan! Tangkapan layar tidak diizinkan.', [[2000, 0.07, 'square', 0.05], [2000, 0.07, 'square', 0.12], [700, 0.5, 'sawtooth', 0, 400]]]
  },
  /* o.sisa: sisa kesempatan · o.kunci: ujian dikunci · o.kumpul: dikumpulkan otomatis */
  pelanggaran: function (jenis, o) {
    o = o || {}; var t = this.LANGGAR[jenis] || this.LANGGAR.tab, kal = t[0];
    if (o.kunci) kal += ' Batas pelanggaran tercapai. Ujian dikunci. Hubungi pengawas.';
    else if (o.kumpul) kal += ' Batas pelanggaran tercapai. Jawabanmu dikumpulkan otomatis.';
    else if (o.sisa != null) kal += o.sisa > 0 ? ' Pelanggaran tercatat. Sisa kesempatan ' + o.sisa + ' kali lagi.' : ' Pelanggaran tercatat.';
    else kal += ' Pelanggaran tercatat.';
    return this.alarm(kal, { nada: o.kunci || o.kumpul ? t[1].concat([[0, 0.12], [660, 0.5, 'sawtooth', 0.05, 1320], [1320, 0.5, 'sawtooth', 0, 660]]) : t[1] });
  },
  /* cek suara sebelum ujian: n bunyi bip keras, siswa harus menyebut jumlahnya */
  bip: function (n) {
    this.buka(); this.modePutar(true);
    var u = []; for (var i = 0; i < n; i++) u.push([1000, 0.18, 'square', 0.38]);
    var d = this.nada(u, { paksa: true, keras: 1 });
    if (!d) { var self = this, k = 0; (function main() { self._alarmMedia(); if (++k < n) setTimeout(main, 1200); })(); d = n * 1200; }
    return d;
  },
  /* elemen <audio> cadangan; volume dikunci 1 dan tidak bisa dibisukan dari aplikasi */
  _alarmMedia: function () {
    try {
      if (!this._elAlarm) {
        var rate = 16000, n = Math.round(rate * 1.1), buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf), tulis = function (o, s) { for (var i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
        tulis(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); tulis(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
        v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); tulis(36, 'data'); v.setUint32(40, n * 2, true);
        for (var i = 0; i < n; i++) { var t = i / rate, f = 880 + 600 * ((t * 4) % 1), s = Math.sin(2 * Math.PI * f * t) > 0 ? 0.9 : -0.9; v.setInt16(44 + i * 2, s * 32767 * Math.min(1, (n - i) / 800), true); }
        var el = new Audio(URL.createObjectURL(new Blob([buf], { type: 'audio/wav' })));
        el.addEventListener('volumechange', function () { if (el.volume < 1) el.volume = 1; if (el.muted) el.muted = false; });
        this._elAlarm = el;
      }
      this._elAlarm.volume = 1; this._elAlarm.muted = false; this._elAlarm.currentTime = 0; this._elAlarm.play().catch(function () { });
    } catch (e) { }
  }
};
(function () {
  var buka = function () { Suara.buka(); };
  document.addEventListener('pointerdown', buka, { once: true, capture: true });
  document.addEventListener('keydown', buka, { once: true, capture: true });
  try { if (window.speechSynthesis) speechSynthesis.onvoiceschanged = function () { Suara._suara = null; }; } catch (e) { }
})();

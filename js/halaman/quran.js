/* =====================================================================
 * AL-QUR'ANKU — Mushaf Digital 30 Juz · Murottal · Terjemah · Tafsir · Tajwid
 *   Tab Mushaf   : baca per surah/juz, murottal 6 qori, tasmi', hafalan, "Tandai Dibaca" → tadarus harian
 *   Tab Catatan  : setoran tilawah/hafalan/ibadah siswa + paraf guru
 *   Tab Pantauan : tadarus guru & tendik per hari (Kepala Sekolah, Waka, Yayasan, Pengawas, Admin)
 * Teks Arab, latin, terjemah & audio : equran.id API v2 (Kemenag RI)
 * Tafsir Ibnu Katsir, As-Sa'di, Jalalayn : spa5k/tafsir_api (jsDelivr) · Tafsir Kemenag : equran.id
 * Nomor juz/halaman : mushaf Madinah riwayat Hafs (604 halaman)
 * ===================================================================== */
var QMETA = {
  jml: [7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,54,53,89,59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,52,52,44,28,28,20,56,40,31,50,40,46,42,29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,11,8,3,9,5,4,7,3,6,3,5,4,5,6],
  nama: [["Al-Fatihah","Pembukaan"],["Al-Baqarah","Sapi Betina"],["Ali 'Imran","Keluarga Imran"],["An-Nisa","Wanita"],["Al-Ma'idah","Jamuan (Hidangan Makanan)"],["Al-An'am","Binatang Ternak"],["Al-A'raf","Tempat-tempat Tinggi"],["Al-Anfal","Rampasan Perang"],["At-Tawbah","Pengampunan"],["Yunus","Yunus"],["Hud","Hud"],["Yusuf","Yusuf"],["Ar-Ra'd","Guruh (Petir)"],["Ibrahim","Ibrahim"],["Al-Hijr","Bukit"],["An-Nahl","Lebah Madu"],["Al-Isra","Perjalanan Malam"],["Al-Kahf","Para Penghuni Gua"],["Maryam","Maryam"],["Taha","Tha-Ha"],["Al-Anbya","Para Nabi"],["Al-Hajj","Haji"],["Al-Mu'minun","Orang-orang Mukmin"],["An-Nur","Cahaya"],["Al-Furqan","Pembeda"],["Ash-Shu'ara","Penyair"],["An-Naml","Semut"],["Al-Qasas","Kisah-kisah"],["Al-'Ankabut","Laba-laba"],["Ar-Rum","Bangsa Romawi"],["Luqman","Luqman"],["As-Sajdah","Sujud"],["Al-Ahzab","Golongan yang Bersekutu"],["Saba","Saba\\\\'"],["Fatir","Pencipta"],["Ya-Sin","Yas Sin"],["As-Saffat","Barisan-barisan"],["Sad","Shad"],["Az-Zumar","Para Rombongan"],["Ghafir","Sang Maha Pengampun"],["Fussilat","Yang Dijelaskan"],["Ash-Shuraa","Musyawarah"],["Az-Zukhruf","Perhiasan"],["Ad-Dukhan","Kabut"],["Al-Jathiyah","Yang Bertekuk Lutut"],["Al-Ahqaf","Bukit-bukir Pasir"],["Muhammad","Muhammad"],["Al-Fath","Kemenangan"],["Al-Hujurat","Kamar-kamar"],["Qaf","Qaf"],["Adh-Dhariyat","Angin yang Menerbangkan"],["At-Tur","Bukit"],["An-Najm","Bintang"],["Al-Qamar","Bulan"],["Ar-Rahman","Yang Maha Pemurah"],["Al-Waqi'ah","Hari Kiamat"],["Al-Hadid","Besi"],["Al-Mujadila","Wanita yang Menggugat"],["Al-Hashr","Pengusiran"],["Al-Mumtahanah","Wanita yang Diuji"],["As-Saf","Barisan"],["Al-Jumu'ah","Hari Jum\\\\'at"],["Al-Munafiqun","Kaum Munafik"],["At-Taghabun","Hari Dinampakkan Kesalahan"],["At-Talaq","Perceraian"],["At-Tahrim","Mengharamkan"],["Al-Mulk","Kerajaan"],["Al-Qalam","Pena"],["Al-Haqqah","Kenyataan (Hari Kiamat)"],["Al-Ma'arij","Tempat yang Naik"],["Nuh","Nuh"],["Al-Jinn","Jin"],["Al-Muzzammil","Orang yang Berselimut"],["Al-Muddaththir","Orang yang Berkemul"],["Al-Qiyamah","Hari Berbangkit"],["Al-Insan","Manusia"],["Al-Mursalat","Malaikat-malaikan yang Diutus"],["An-Naba","Berita Besar"],["An-Nazi'at","Malaikat yang Mencabut"],["'Abasa","Ia Bermuka Masam"],["At-Takwir","Menggulung"],["Al-Infitar","Terbelah"],["Al-Mutaffifin","Orang-orang Curang"],["Al-Inshiqaq","Terbelah"],["Al-Buruj","Gugusan Bintang"],["At-Tariq","Yang Datang di Malam Hari"],["Al-A'la","Yang Paling Tinggi"],["Al-Ghashiyah","Hari Pembalasan"],["Al-Fajr","Fajar"],["Al-Balad","Negeri"],["Ash-Shams","Matahari"],["Al-Layl","Malam"],["Ad-Duhaa","Waktu Dhuha"],["Ash-Sharh","Melapangkan"],["At-Tin","Buah Tin"],["Al-'Alaq","Segumpal Darah"],["Al-Qadr","Kemuliaan"],["Al-Bayyinah","Pembuktian"],["Az-Zalzalah","Kegoncangan"],["Al-'Adiyat","Berlari Kencang"],["Al-Qari'ah","Hari Kiamat"],["At-Takathur","Bermegah-megahan"],["Al-'Asr","Waktu Sore"],["Al-Humazah","Pengumpat"],["Al-Fil","Gajah"],["Quraysh","Suku Quraisy"],["Al-Ma'un","Barang yang Berguna"],["Al-Kawthar","Nikmat Berlimpah"],["Al-Kafirun","Orang-orang Kafir"],["An-Nasr","Pertolongan"],["Al-Masad","Gejolak Api (Sabut)"],["Al-Ikhlas","Ikhlash"],["Al-Falaq","Waktu Shubuh"],["An-Nas","Umat Manusia"]],
  juz: [1,149,260,386,517,641,751,900,1042,1201,1328,1479,1649,1803,2030,2215,2484,2674,2876,3215,3386,3564,3733,4090,4265,4511,4706,5105,5242,5673],
  hal: '1,7,5,b,8,5,8,b,9,4,8,7,7,5,5,8,4,7,7,7,8,7,4,8,a,6,7,5,5,4,6,6,8,5,4,5,6,3,4,8,3,4,4,3,5,5,5,7,1,4,9,6,7,7,8,8,7,9,9,7,6,8,9,8,7,6,b,8,8,5,4,8,8,7,6,8,6,6,5,3,5,4,3,7,4,7,7,8,6,9,5,7,5,3,7,4,8,8,6,7,6,7,7,8,8,5,3,3,4,4,4,6,8,5,5,4,5,7,7,6,6,6,7,6,8,5,5,7,8,a,9,8,9,8,7,9,5,8,9,4,7,9,8,6,7,6,5,4,5,6,8,b,b,8,7,6,8,6,a,6,8,6,8,9,g,a,7,6,6,6,4,4,7,8,9,8,b,8,8,9,8,7,5,7,9,8,6,6,7,7,6,5,5,4,7,7,7,7,4,7,7,7,6,7,5,6,5,7,6,8,6,5,8,9,b,8,9,8,a,9,9,8,7,7,9,9,8,8,9,9,a,7,9,b,9,a,a,8,8,7,6,9,b,6,9,8,9,8,8,5,8,5,a,6,8,6,5,8,6,9,9,a,f,g,k,j,k,f,8,c,8,8,c,a,8,7,8,6,9,8,8,a,7,a,a,b,b,9,8,9,b,a,8,b,b,5,7,7,b,8,8,d,9,e,d,b,e,d,d,d,c,j,f,p,e,d,c,b,b,f,c,a,a,e,b,9,d,f,9,9,b,b,5,a,8,7,8,8,9,9,8,6,h,a,f,h,f,f,f,e,a,a,7,4,5,7,a,5,3,5,9,9,c,b,c,c,a,j,k,l,n,s,p,n,o,n,l,d,9,d,9,b,8,d,c,a,8,8,7,7,8,7,9,b,7,7,a,8,9,7,8,7,7,b,b,a,9,8,9,9,a,b,8,9,6,b,9,a,6,9,7,8,5,8,7,4,8,b,7,7,8,9,8,9,9,8,7,c,8,6,d,f,d,e,g,d,o,r,p,q,o,r,t,g,a,g,j,m,a,5,b,a,9,7,9,b,7,8,9,9,8,7,9,9,8,b,8,b,9,9,9,8,8,a,5,7,9,d,7,c,c,b,e,d,d,g,i,l,k,d,9,a,a,9,6,8,7,b,8,a,9,9,6,8,5,5,7,7,f,k,g,o,l,n,h,i,q,i,o,l,m,m,o,r,r,y,q,n,8,7,6,5,6,5,a,4,6,7,8,5,6,7,9,8,7,7,9,9,5,7,7,5,c,e,j,r,i,q,s,t,f,i,d,f,j,i,u,s,q,k,p,v,u,p,v,16,t,p,s,r,m,w,u,n,r,t,q,r,c,i,l,h,e,e',
  sajdah: [1160,1722,1951,2138,2308,2613,2672,2915,3185,3518,3994,4256,4846,5905,6125]
};

/* Penanda tajwid dasar otomatis (dipakai di halaman/quran.js) */
var Tajwid = {
  ATURAN: {
    mad: ["Mad Far'i", '#d63031', 'Tanda madd: dibaca panjang 4–6 harakat (mad wajib/jaiz/lazim).'],
    ghunnah: ['Ghunnah', '#00a86b', 'Nun/mim bertasydid: didengungkan ±3 harakat.'],
    qalqalah: ['Qalqalah', '#e17000', 'Huruf ق ط ب ج د mati atau diwaqafkan: dibaca memantul.'],
    ikhfa: ["Ikhfa'", '#1e6fd9', 'Nun mati/tanwin bertemu 15 huruf ikhfa: disamarkan dengan dengung.'],
    ikhfaS: ["Ikhfa' Syafawi", '#3d9be9', 'Mim mati bertemu ب: disamarkan dengan dengung.'],
    idghamG: ['Idgham Bighunnah', '#8e44ad', 'Nun mati/tanwin bertemu ي ن م و: dilebur dengan dengung.'],
    idghamB: ['Idgham Bilaghunnah', '#c2185b', 'Nun mati/tanwin bertemu ل ر: dilebur tanpa dengung.'],
    idghamM: ['Idgham Mimi', '#6c5ce7', 'Mim mati bertemu م: dilebur dengan dengung.'],
    iqlab: ['Iqlab', '#00897b', 'Nun mati/tanwin bertemu ب: berubah menjadi suara mim dengan dengung.'],
    izhar: ['Izhar Halqi', '#8d6e63', 'Nun mati/tanwin bertemu huruf tenggorokan (ء ه ع ح غ خ): dibaca jelas.'],
    syamsiyah: ['Alif Lam Syamsiyah', '#90a4ae', 'Lam tidak dibaca, lebur ke huruf bertasydid sesudahnya.']
  },
  TANDA: /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06DC\u06DF-\u06E8\u06EA-\u06ED\u08D3-\u08FF]/,
  urai: function (teks) {
    var k = [], t = String(teks || '');
    for (var i = 0; i < t.length; i++) { var c = t[i]; if (this.TANDA.test(c) && k.length) k[k.length - 1].m += c; else k.push({ b: c, m: '' }); }
    return k;
  },
  huruf: function (b) { return /[\u0621-\u064A\u0671-\u06D3]/.test(b); },
  hidup: function (m) { return /[\u064B-\u0651\u0670\u08F0-\u08F2]/.test(m); },
  sukun: function (m) { return /[\u0652\u06E1]/.test(m); },
  tanwin: function (m) { return /[\u064B-\u064D\u08F0-\u08F2]/.test(m); },
  berikut: function (k, i) {                                            // huruf berikutnya yang dibaca (lewati spasi, tanda waqaf, alif/ya penanda tanwin)
    var spasi = false, kataSama = true;
    for (var j = i + 1; j < k.length; j++) {
      var b = k[j].b;
      if (/\s/.test(b)) { spasi = true; kataSama = false; continue; }
      if (!this.huruf(b)) { if (/[\u06DD\u06DE\u0660-\u0669]/.test(b)) return null; continue; }
      if (kataSama && /[اىٰ]/.test(b) && !this.hidup(k[j].m) && !this.sukun(k[j].m)) continue;
      return { j: j, b: b, m: k[j].m, spasi: spasi };
    }
    return null;
  },
  hukumNun: function (n) {
    if (!n) return '';
    var b = n.b;
    if (b === 'ب') return 'iqlab';
    if (/[ءأإؤئهعحغخ]/.test(b) || (b === 'ا' && this.hidup(n.m))) return 'izhar';
    if (/[ينمو]/.test(b)) return n.spasi ? 'idghamG' : 'izhar';     // dalam satu kata (دُنْيَا) = izhar wajib
    if (/[لر]/.test(b)) return 'idghamB';
    if (/[تثجدذزسشصضطظفقك]/.test(b)) return 'ikhfa';
    return '';
  },
  tandai: function (teks) {
    var k = this.urai(teks), hasil = new Array(k.length), temuan = {}, self = this, akhir = -1;
    k.forEach(function (c, i) { if (self.huruf(c.b)) akhir = i; });
    k.forEach(function (c, i) {
      var b = c.b, m = c.m, r = '';
      if (!self.huruf(b)) return;
      if (/[\u0653\u06E4]/.test(m) || b === '\u0622') r = 'mad';
      else if (/[نم]/.test(b) && /\u0651/.test(m)) r = 'ghunnah';
      else if (/[قطبجد]/.test(b) && (self.sukun(m) || i === akhir)) r = 'qalqalah';
      else if (/[\u06E2\u06ED]/.test(m) || (i + 1 < k.length && /^[\u06E2\u06ED]$/.test(k[i + 1].b))) r = 'iqlab';
      else if (self.tanwin(m) || (b === 'ن' && (self.sukun(m) || !self.hidup(m)) && i !== akhir)) r = self.hukumNun(self.berikut(k, i));
      else if (b === 'م' && (self.sukun(m) || !self.hidup(m)) && i !== akhir) { var n = self.berikut(k, i); r = n && n.b === 'ب' ? 'ikhfaS' : n && n.b === 'م' ? 'idghamM' : ''; }
      else if (b === 'ل' && !self.hidup(m) && !self.sukun(m) && i > 0 && /[اٱ]/.test(k[i - 1].b)) { var n2 = self.berikut(k, i), n3 = n2 && self.berikut(k, n2.j); if (n2 && !n2.spasi && /\u0651/.test(n2.m) && !(n2.b === 'ل' && n3 && n3.b === 'ه' && !n3.spasi)) r = 'syamsiyah'; }
      if (r) { hasil[i] = r; temuan[r] = (temuan[r] || 0) + 1; }
    });
    var html = k.map(function (c, i) {
      var t = esc(c.b + c.m), r = hasil[i];
      return r ? '<span class="tj tj-' + r + '" style="color:' + self.ATURAN[r][1] + '" title="' + esc(self.ATURAN[r][0]) + '">' + t + '</span>' : t;
    }).join('');
    return { html: html, temuan: temuan };
  }
};

var Mushaf = {
  API: 'https://equran.id/api/v2',
  TAFSIR: 'https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@v1.2.3/tafsir/',
  QORI: [['01', 'Abdullah Al-Juhany'], ['02', 'Abdul Muhsin Al-Qasim'], ['03', 'Abdurrahman as-Sudais'], ['04', 'Ibrahim Al-Dossari'], ['05', 'Misyari Rasyid Al-Afasi'], ['06', 'Yasser Al-Dosari']],
  LAJU: [0.75, 1, 1.25, 1.5],
  SUMBER: [
    ['ar-tafsir-ibn-kathir', 'Ibnu Katsir', 'Arab', 'rtl'],
    ['kemenag', 'Kemenag RI', 'Indonesia', 'ltr'],
    ['id-tafsir-as-saadi', "As-Sa'di", 'Indonesia', 'ltr'],
    ['in-tafsir-jalalayn', 'Jalalayn', 'Indonesia', 'ltr'],
    ['en-tafisr-ibn-kathir', 'Ibnu Katsir', 'English', 'ltr']
  ],
  BISMILLAH: 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ',
  HAL: 50,                                                  // ayat per tampilan (surah panjang dibagi per 50 ayat)
  PREF0: { qori: '05', laju: 1, skala: 100, lanjut: true, muroja: false, latin: true, arti: true, tafsir: 'ar-tafsir-ibn-kathir', ulang: 3 },
  mem: {}, dataSurah: {}, saya: null, ctx: null, seq: 0,
  P: { s: 0, a: 0, akhir: 0, ulang: 1, ke: 1, mode: '', data: null, main: false, tuntas: false },

  /* ---------- posisi: surah:ayat ⇄ nomor mutlak (1–6236), juz, halaman, sajdah ---------- */
  cari: function (arr, x) { var lo = 0, hi = arr.length - 1; while (lo < hi) { var m = (lo + hi + 1) >> 1; if (arr[m] <= x) lo = m; else hi = m - 1; } return lo; },
  awal: function (s) { if (!this._awal) { var a = [], n = 1; QMETA.jml.forEach(function (j) { a.push(n); n += j; }); this._awal = a; } return this._awal[s - 1]; },
  abs: function (s, a) { return this.awal(s) + a - 1; },
  dariAbs: function (id) { this.awal(1); var i = this.cari(this._awal, id); return { s: i + 1, a: id - this._awal[i] + 1 }; },
  juz: function (s, a) { return this.cari(QMETA.juz, this.abs(s, a)) + 1; },
  hal: function (s, a) { if (!this._hal) { var n = 0; this._hal = QMETA.hal.split(',').map(function (x) { n += parseInt(x, 36); return n; }); } return this.cari(this._hal, this.abs(s, a)) + 1; },
  sajdah: function (s, a) { return QMETA.sajdah.indexOf(this.abs(s, a)) >= 0; },
  angka: function (n) { return String(n).replace(/\d/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.charAt(+d); }); },
  latin: function (s) { return QMETA.nama[s - 1][0]; },
  namaQori: function (k) { var q = this.QORI.filter(function (x) { return x[0] === k; })[0]; return q ? q[1] : ''; },
  halaman: function (s, a) { var j = QMETA.jml[s - 1], d = Math.floor((Math.max(1, a) - 1) / this.HAL) * this.HAL + 1; return { s: s, dari: d, sampai: Math.min(j, d + this.HAL - 1) }; },

  /* ---------- preferensi & posisi terakhir (per perangkat) ---------- */
  pref: function () {
    if (!this._pref) { var p = {}; try { p = JSON.parse(localStorage.getItem('qm_pref') || '{}') || {}; } catch (e) { } this._pref = Object.assign({}, this.PREF0, p); }
    return this._pref;
  },
  setel: function (k, v) { this.pref()[k] = v; try { localStorage.setItem('qm_pref', JSON.stringify(this._pref)); } catch (e) { } },
  kunci: function (k) { return 'qm_' + k + '_' + (Sesi.uid || (Sesi.me && Sesi.me.id) || 'tamu'); },
  akhir: function (s, a) {
    if (s) { try { localStorage.setItem(this.kunci('akhir'), JSON.stringify({ s: s, a: a, t: Date.now() })); } catch (e) { } return null; }
    try { var x = JSON.parse(localStorage.getItem(this.kunci('akhir')) || 'null'); return x && QMETA.jml[x.s - 1] >= x.a ? x : null; } catch (e) { return null; }
  },
  /* akun tanpa data pegawai/siswa (admin, yayasan, pengawas, orang tua): penanda baca disimpan di perangkat saja */
  lokal: function (baru) {
    var k = this.kunci('lokal'), hari = F.hariIni(), o = {};
    try { o = JSON.parse(localStorage.getItem(k) || '{}') || {}; } catch (e) { }
    var r = o.tgl === hari ? o.r || [] : [];
    if (baru) { r.push(baru); try { localStorage.setItem(k, JSON.stringify({ tgl: hari, r: r })); } catch (e) { } }
    return r;
  },
  st: function () {
    var h = HST.alquranku = HST.alquranku || {};
    if (!h.m) { var ak = this.akhir(); h.m = ak ? this.halaman(ak.s, ak.a) : this.halaman(1, 1); }
    return h.m;
  },

  /* ---------- sumber data (fetch + memori; Service Worker menyimpan salinan untuk dibuka lagi) ---------- */
  json: function (url) {
    var self = this;
    if (this.mem[url]) return this.mem[url];
    var ctrl = window.AbortController ? new AbortController() : null, batas = setTimeout(function () { if (ctrl) ctrl.abort(); }, 25000);
    var p = fetch(url, { signal: ctrl ? ctrl.signal : undefined }).then(function (r) {
      clearTimeout(batas);
      if (!r.ok) { var e = new Error(r.status === 404 ? 'Data tidak ditemukan pada sumber.' : 'Server sumber membalas kode ' + r.status + '. Coba lagi sebentar.'); e.status = r.status; throw e; }
      return r.json();
    }).catch(function (e) {
      clearTimeout(batas); delete self.mem[url];
      if (e && e.status) throw e;
      throw new Error(e && e.name === 'AbortError' ? 'Server mushaf terlalu lama merespons. Coba lagi.' : 'Tidak dapat terhubung ke server mushaf (equran.id). Periksa koneksi internet, lalu coba lagi.');
    });
    this.mem[url] = p;
    return p;
  },
  surat: function (n) {
    var self = this;
    if (this.dataSurah[n]) return Promise.resolve(this.dataSurah[n]);
    return this.json(this.API + '/surat/' + n).then(function (r) {
      var d = r && r.data;
      if (!d || !d.ayat || !d.ayat.length) throw new Error('Format data surah dari equran.id tidak dikenali.');
      self.dataSurah[n] = d;
      return d;
    });
  },
  tafsir: function (slug, s, a) {
    var self = this;
    if (slug === 'kemenag') {
      return this.json(this.API + '/tafsir/' + s).then(function (r) {
        var t = ((r && r.data && r.data.tafsir) || []).filter(function (x) { return +x.ayat === a; })[0];
        if (!t || !t.teks) throw new Error('Tafsir Kemenag untuk ayat ini belum tersedia.');
        return { teks: t.teks, dari: a };
      });
    }
    var coba = function (k) {
      return self.json(self.TAFSIR + slug + '/' + s + '/' + k + '.json').then(function (r) {
        if (!r || !r.text) throw new Error('Tafsir ayat ini belum tersedia pada sumber ini.');
        return { teks: r.text, dari: k };
      }, function (e) {
        if (e.status === 404 && k > 1 && a - k < 10) return coba(k - 1);      // tafsir beberapa ayat dihimpun pada ayat pertamanya
        throw e.status === 404 ? new Error('Tafsir ayat ini belum tersedia pada sumber ini. Coba sumber lain.') : e;
      });
    };
    return coba(a);
  },

  /* ---------- pemutar murottal ----------
     Dua elemen Audio bergantian: satu diputar, satu memuat ayat berikutnya lebih dulu, sehingga jeda antar-ayat
     nyaris hilang. Sorotan ayat mengikuti suara: tanda "memuat" selama audio belum berbunyi, lalu bilah kemajuan
     berjalan sesuai detik bacaan qori. */
  buatAudio: function () {
    var self = this, au = new Audio(); au.preload = 'auto';
    var aktif = function () { return au === self._au; };
    au.addEventListener('ended', function () { if (aktif()) self.selesai(); });
    au.addEventListener('play', function () { if (aktif()) { self.P.main = true; self.bar(); } });
    au.addEventListener('playing', function () { if (!aktif()) return; self.P.main = true; self.P.memuat = false; self.sorot(); self.bar(); self.pramuat(); });
    au.addEventListener('waiting', function () { if (aktif() && self.P.s) { self.P.memuat = true; self.tandaMuat(); self.bar(); } });
    au.addEventListener('pause', function () { if (aktif()) { self.P.main = false; self.bar(); } });
    au.addEventListener('timeupdate', function () { if (aktif()) self.kemajuan(); });
    au.addEventListener('error', function () { if (aktif() && self.P.s && au.getAttribute('src')) { UI.toast('Audio murottal gagal dimuat. Periksa koneksi internet.', 'galat'); self.henti(); } });
    return au;
  },
  audio: function () {
    var self = this;
    if (!this._au) {
      this._au = this.buatAudio();
      window.addEventListener('hashchange', function () { self.bar(); });   // v1.5: murottal tetap berbunyi saat pindah menu
      document.addEventListener('play', function (e) { var t = e.target; if (t && t.tagName === 'VIDEO' && self._au && !self._au.paused) { self._au.pause(); UI.toast('Murottal dijeda karena video diputar. Lanjutkan dari pemutar di bawah.', 'info'); } }, true);
    }
    return this._au;
  },
  /* Elemen kedua dibuka (diputar senyap sesaat) di dalam ketukan pengguna, agar iPhone mengizinkannya berbunyi nanti. */
  bukaCadangan: function () {
    if (this._pre) return;
    var self = this, p = this._pre = this.buatAudio();
    p.muted = true; p.src = this.wavSunyi();
    try { var pr = p.play(); if (pr && pr.then) pr.then(function () { p.pause(); self._preSiap = true; }, function () { self._preSiap = false; }); else { p.pause(); self._preSiap = true; } } catch (e) { self._preSiap = false; }
  },
  wavSunyi: function () {
    if (this._sunyi) return this._sunyi;
    var n = 400, b = new ArrayBuffer(44 + n * 2), v = new DataView(b), t = function (o, x) { for (var i = 0; i < x.length; i++) v.setUint8(o + i, x.charCodeAt(i)); };
    t(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); t(8, 'WAVE'); t(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, 8000, true); v.setUint32(28, 16000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); t(36, 'data'); v.setUint32(40, n * 2, true);
    try { this._sunyi = URL.createObjectURL(new Blob([b], { type: 'audio/wav' })); } catch (e) { this._sunyi = ''; }
    return this._sunyi;
  },
  srcAyat: function (d, a) {
    var ay = d && d.ayat[a - 1], pf = this.pref();
    return ay ? (ay.audio || {})[pf.qori] || (ay.audio || {})['05'] || '' : '';
  },
  /* muat ayat berikutnya di elemen cadangan (hanya bila murottal memang akan berlanjut ke sana) */
  pramuat: function () {
    var P = this.P, p = this._pre;
    if (!p || !this._preSiap || !P.s || !P.data || P.ke < P.ulang || P.mode === 'hafalan') return;
    if (!(this.pref().lanjut || (P.mode === 'surah' && P.a < P.akhir))) return;
    var src = this.srcAyat(P.data, P.a + 1);
    if (!src || p.getAttribute('src') === src) return;
    p.muted = true; p.src = src; try { p.load(); } catch (e) { }
  },
  putar: function (o) {
    var au = this.audio(), d = o.data || (this.P.s === o.s && this.P.data) || this.dataSurah[o.s], ay = d && d.ayat[o.a - 1], pf = this.pref();
    if (!ay) return;
    var src = this.srcAyat(d, o.a);
    if (!src) return UI.toast('Audio ayat ini tidak tersedia.', 'galat');
    this.bukaCadangan();
    Object.assign(this.P, { s: o.s, a: o.a, akhir: o.akhir || o.a, ulang: o.ulang || 1, ke: o.ke || 1, mode: o.mode || 'ayat', data: d, tuntas: false });
    var p = this._pre;
    if (p && this._preSiap && p !== au && p.getAttribute('src') === src && !p.error && p.readyState >= 2) {
      this._pre = au; this._au = p; au.pause(); au = p;                     // ayat ini sudah termuat di cadangan → tukar, langsung berbunyi
      try { au.currentTime = 0; } catch (e) { }
    } else au.src = src;
    au.muted = false; au.defaultPlaybackRate = pf.laju; au.playbackRate = pf.laju;
    this.P.memuat = au.readyState < 3;
    var pr = au.play();
    if (pr && pr.catch) pr.catch(function (e) { if (e && e.name === 'NotAllowedError') UI.toast('Browser menahan pemutaran audio. Ketuk tombol putar sekali lagi.', 'info'); });
    this.akhir(o.s, o.a); this.bar(); this.sorot();
  },
  selesai: function () {
    var P = this.P;
    if (!P.s) return;
    if (P.ke < P.ulang) return this.putar({ s: P.s, a: P.a, akhir: P.akhir, ulang: P.ulang, ke: P.ke + 1, mode: P.mode });
    if (P.mode === 'hafalan') { P.main = false; P.tuntas = true; return this.bar(); }
    if (this.pref().lanjut || (P.mode === 'surah' && P.a < P.akhir)) return this.berikut();
    this.henti();
  },
  berikut: function (mundur) {
    var self = this, P = this.P, st = this.st(), ikut = st.s === P.s && P.a >= st.dari && P.a <= st.sampai, s = P.s, a = P.a + (mundur ? -1 : 1), mode = P.mode === 'hafalan' ? 'ayat' : P.mode, akhir = P.akhir;
    if (a < 1) { if (s === 1) return; s--; a = QMETA.jml[s - 1]; }
    if (a > QMETA.jml[s - 1]) { s++; a = 1; }
    if (s > 114) { this.henti(); return UI.toast('Alhamdulillah, murottal sampai akhir mushaf (QS. An-Nas).', 'sukses'); }
    if (s !== P.s || a > akhir) akhir = QMETA.jml[s - 1];
    if (ikut && (s !== st.s || a > st.sampai || a < st.dari)) {             // pembaca mengikuti murottal → tampilan ikut berpindah
      Object.assign(st, this.halaman(s, a));
      if (this.diMushaf() && document.getElementById('qm-isi')) return this.tampil({ lalu: function (d) { self.putar({ s: s, a: a, akhir: akhir, mode: mode, data: d }); } });
    }
    if (s === P.s) return this.putar({ s: s, a: a, akhir: akhir, mode: mode });
    this.surat(s).then(function (d) { if (self.P.s) self.putar({ s: s, a: a, akhir: akhir, mode: mode, data: d }); }, function (e) { UI.toast(e.message, 'galat'); self.henti(); });
  },
  henti: function () {
    var au = this._au;
    Object.assign(this.P, { s: 0, main: false, mode: '', tuntas: false });
    [au, this._pre].forEach(function (x) { if (x && x.getAttribute('src') && x.getAttribute('src') !== this._sunyi) { x.pause(); x.removeAttribute('src'); try { x.load(); } catch (e) { } } }, this);
    this.P.memuat = false;
    this.sorot(); this.bar();
  },
  jedaLanjut: function () {
    var au = this.audio();
    if (!this.P.s) return;
    if (this.P.tuntas) return this.putar({ s: this.P.s, a: this.P.a, ulang: this.P.ulang, mode: this.P.mode });
    if (au.paused) au.play(); else au.pause();
  },
  ayatAktif: function () { return this.P.s ? document.getElementById('qm-a-' + this.P.s + '-' + this.P.a) : null; },
  sorot: function () {
    var el = this.ayatAktif();
    $$('.qm-ayat.main').forEach(function (e) { if (e !== el) { e.classList.remove('main', 'memuat'); e.style.removeProperty('--qm-prog'); } });
    if (!el) return;
    if (!el.classList.contains('main')) el.style.setProperty('--qm-prog', '0');
    el.classList.add('main'); el.classList.toggle('memuat', !!this.P.memuat);
    this.gulirKe(el);
  },
  tandaMuat: function () { var el = this.ayatAktif(); if (el) el.classList.add('memuat'); },
  /* jaga ayat yang sedang dibaca tetap terlihat: di bawah kepala/alat yang menempel dan di atas pemutar */
  gulirKe: function (el) {
    var r = el.getBoundingClientRect(), atas = 10, bawah = window.innerHeight - 10;
    ['.kepala', '.qm-alat'].forEach(function (q) {
      var e = document.querySelector(q), cs = e && getComputedStyle(e);
      if (e && cs.display !== 'none' && /sticky|fixed/.test(cs.position)) { var b = e.getBoundingClientRect().bottom; if (b > 0 && b < window.innerHeight / 2) atas = Math.max(atas, b + 10); }
    });
    var pm = document.getElementById('qm-pemutar'), nav = document.getElementById('bawah');
    if (pm && !pm.hidden) bawah = Math.min(bawah, pm.getBoundingClientRect().top - 10);
    else if (nav && nav.offsetHeight) bawah = Math.min(bawah, nav.getBoundingClientRect().top - 10);
    if (r.top >= atas && r.bottom <= bawah) return;
    var ruang = bawah - atas, geser = r.height > ruang ? r.top - atas : r.top - atas - (ruang - r.height) / 2;
    var halus = !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
    window.scrollTo({ top: Math.max(0, window.scrollY + geser), behavior: halus ? 'smooth' : 'auto' });
  },
  kemajuan: function () {
    var au = this._au, el = this.ayatAktif();
    if (!au || !this.P.s || !au.duration || !isFinite(au.duration)) return;
    var x = Math.min(1, au.currentTime / au.duration);
    if (el) { el.style.setProperty('--qm-prog', x.toFixed(3)); if (this.P.memuat && !au.paused) { this.P.memuat = false; el.classList.remove('memuat'); this.bar(); } }
    var b = document.querySelector('#qm-pemutar .qm-p-prog'); if (b) b.style.setProperty('--qm-prog', x.toFixed(3));
  },
  /* ---------- pemutar global (v1.5) ----------
     Satu pemutar di <body>, tidak ikut terhapus saat pindah menu: murottal tetap berbunyi sambil mengerjakan
     tugas lain. Di luar halaman Mushaf tampil ringkas; ketuk judul untuk kembali ke ayat yang sedang dibaca.
     Kontrol juga muncul di layar kunci / notifikasi HP (Media Session). */
  diMushaf: function () { return /^#\/alquranku(\?|$)/.test(location.hash) && !/[?&]tab=(?!mushaf)/.test(location.hash); },
  pemutar: function () {
    var b = document.getElementById('qm-pemutar'), self = this;
    if (b) return b;
    b = document.createElement('div'); b.className = 'qm-pemutar'; b.id = 'qm-pemutar'; b.hidden = true;
    b.setAttribute('role', 'region'); b.setAttribute('aria-label', 'Pemutar murottal');
    b.innerHTML = '<span class="qm-p-prog" aria-hidden="true"></span><button type="button" class="qm-p-info" data-qp="buka" title="Buka ayat ini di Mushaf"><span class="qm-p-ikon">' + ik('dengar') + '</span><span class="qm-p-teks"><b class="qm-p-judul"></b><small class="qm-p-sub"></small></span></button>' +
      '<div class="qm-p-tombol"><button type="button" data-qp="mundur" aria-label="Ayat sebelumnya">' + ik('lompat') + '</button><button type="button" class="qm-p-utama" data-qp="jeda" aria-label="Jeda">' + ik('jeda') + '</button><button type="button" data-qp="maju" aria-label="Ayat berikutnya">' + ik('lompat') + '</button><button type="button" data-qp="henti" aria-label="Hentikan murottal">' + ik('henti') + '</button></div>' +
      '<div class="qm-p-hafal" hidden><button type="button" class="btn kecil" data-qp="ulang">' + ik('ulang', 'k') + ' Ulangi</button><button type="button" class="btn emas kecil" data-qp="catat">' + ik('check', 'k') + ' Catat Hafalan</button></div>';
    b.addEventListener('click', function (e) {
      var t = e.target.closest('[data-qp]'), P = self.P; if (!t) return;
      var k = t.getAttribute('data-qp');
      if (k === 'jeda') self.jedaLanjut();
      else if (k === 'henti') self.henti();
      else if (k === 'maju') { if (P.s) self.berikut(); }
      else if (k === 'mundur') { if (P.s) self.berikut(true); }
      else if (k === 'ulang') self.putar({ s: P.s, a: P.a, ulang: P.ulang, mode: 'hafalan' });
      else if (k === 'catat') { var st = self.st(); if (st.s !== P.s) Object.assign(st, self.halaman(P.s, P.a)); self.tandai(P.a, t, 'Hafalan'); }
      else if (k === 'buka') self.bukaMushaf();
    });
    document.body.appendChild(b);
    return b;
  },
  bukaMushaf: function () {
    var P = this.P; if (!P.s) return;
    var st = this.st(), beda = st.s !== P.s || P.a < st.dari || P.a > st.sampai;
    if (beda) Object.assign(st, this.halaman(P.s, P.a));
    if (this.diMushaf() && document.getElementById('qm-isi')) { if (beda) this.tampil({ ke: P.a }); else this.sorot(); return; }
    Router.ke('alquranku', {});
  },
  bar: function () {
    var b = this.pemutar(), P = this.P, di = this.diMushaf();
    document.documentElement.classList.toggle('qm-aktif', !!P.s && !di);
    this.media();
    if (!P.s) { b.hidden = true; return; }
    b.hidden = false; b.classList.toggle('qm-mini', !di);
    $('.qm-p-judul', b).textContent = 'QS. ' + this.latin(P.s) + ' : ' + P.a;
    $('.qm-p-sub', b).textContent = (P.memuat ? 'Memuat suara… · ' : '') + this.namaQori(this.pref().qori) + ' · ' + this.pref().laju + '×' + (P.ulang > 1 ? ' · ulang ' + P.ke + '/' + P.ulang : '') + (P.mode === 'hafalan' ? ' · hafalan' : P.mode === 'surah' ? ' · murottal' : '');
    b.classList.toggle('memuat', !!P.memuat);
    var j = $('[data-qp="jeda"]', b); j.innerHTML = ik(P.main ? 'jeda' : 'putar'); j.setAttribute('aria-label', P.main ? 'Jeda' : 'Putar');
    $('[data-qp="buka"]', b).title = di ? 'Tampilkan ayat yang sedang dibaca' : "Kembali ke Mushaf (Al-Qur'anku)";
    $('.qm-p-hafal', b).hidden = !(P.mode === 'hafalan' && P.tuntas);
    $('[data-qp="catat"]', b).hidden = !di;
  },
  media: function () {
    var ms = navigator.mediaSession, P = this.P, self = this;
    if (!ms) return;
    if (!this._msPasang) {
      this._msPasang = true;
      var h = { play: function () { if (self.P.s && self._au && self._au.paused) self.jedaLanjut(); }, pause: function () { if (self._au && !self._au.paused) self._au.pause(); },
        previoustrack: function () { if (self.P.s) self.berikut(true); }, nexttrack: function () { if (self.P.s) self.berikut(); }, stop: function () { self.henti(); } };
      Object.keys(h).forEach(function (k) { try { ms.setActionHandler(k, h[k]); } catch (e) { } });
    }
    try {
      if (!P.s) { this._msJudul = ''; ms.metadata = null; ms.playbackState = 'none'; return; }
      var judul = 'QS. ' + this.latin(P.s) + ' : ' + P.a;
      if (this._msJudul !== judul && window.MediaMetadata) {
        this._msJudul = judul;
        ms.metadata = new MediaMetadata({ title: judul, artist: this.namaQori(this.pref().qori), album: "Al-Qur'anku · SIMONIKA", artwork: [{ src: 'img/ikon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'img/ikon-512.png', sizes: '512x512', type: 'image/png' }] });
      }
      ms.playbackState = P.main ? 'playing' : 'paused';
    } catch (e) { }
  },

  /* ---------- tadarus hari ini ---------- */
  rentangHariIni: function () { var d = this.saya || {}; return d.subjek ? (d.dibaca || []).slice() : this.lokal(); },
  tandai: function (a, btn, mode) {
    var self = this, st = this.st(), s = st.s, d = this.saya || {}, nm = this.latin(s), hafal = mode === 'Hafalan';
    var r = this.rentangHariIni().filter(function (x) { return +x.surah === s; });
    if (!hafal && r.some(function (x) { return a >= +x.dari && a <= +x.sampai; })) return UI.toast('QS. ' + nm + ' : ' + a + ' sudah ditandai dibaca hari ini.', 'info');
    var prev = 0; r.forEach(function (x) { if (+x.sampai < a && +x.sampai > prev) prev = +x.sampai; });
    var dari = hafal ? a : Math.min(a, Math.max(prev + 1, st.s === s ? st.dari : 1));
    var p = { surah: s, nama: nm, dari: dari, sampai: a, mode: mode || 'Tilawah' }, rentang = dari + (a > dari ? '–' + a : ''), n = a - dari + 1;
    if (!d.subjek) {
      this.lokal({ surah: s, dari: dari, sampai: a });
      this.akhir(s, a); this.segarkanStatus();
      return UI.toast('QS. ' + nm + ' ' + rentang + ' ditandai di perangkat ini (' + n + ' ayat).', 'sukses');
    }
    var pr = T('quran.tandai', p).then(function (res) {
      self.saya = Object.assign({}, self.saya, res);
      try { Data.c[Data.kunci('quran.saya', {})] = { d: self.saya, t: Date.now(), h: hashData(self.saya) }; } catch (e) { }
      self.akhir(s, a); self.segarkanStatus();
      UI.toast((hafal ? 'Hafalan ' : '') + 'QS. ' + nm + ' ' + rentang + ' tercatat (' + n + ' ayat).' + (res.subjek === 'Siswa' ? ' Menunggu paraf guru.' : ' Hari ini: ' + F.angka(res.ayatHariIni) + ' ayat.'), 'sukses');
      return res;
    });
    return (btn ? UI.sibuk(btn, pr) : pr).catch(UI.galat);
  },
  segarkanStatus: function () {
    var el = this.ctx && this.ctx.el, box = el && $('#qm-status', el);
    if (box) box.innerHTML = this.htmlStatus(this.saya);
    this.tandaiTampil();
  },
  tandaiTampil: function () {
    var el = this.ctx && this.ctx.el, st = this.st();
    if (!el) return;
    var r = this.rentangHariIni().filter(function (x) { return +x.surah === st.s; });
    $$('.qm-ayat', el).forEach(function (k) {
      var a = +k.getAttribute('data-a'), ok = r.some(function (x) { return a >= +x.dari && a <= +x.sampai; });
      k.classList.toggle('dibaca', ok);
      var c = $('.qm-cek', k); if (c) c.hidden = !ok;
    });
  },

  /* ---------- HTML ---------- */
  htmlStatus: function (d) {
    d = d || {};
    if (!d.subjek) {
      var l = this.lokal(), n = l.reduce(function (a, x) { return a + (+x.sampai - +x.dari + 1); }, 0);
      return '<div class="qm-status info"><small>Mode baca</small><b>' + (n ? F.angka(n) + ' ayat ditandai hari ini' : 'Selamat membaca') + '</b><span>Akun ini tidak terhubung ke data pegawai/siswa, jadi penanda baca hanya disimpan di perangkat ini.</span></div>';
    }
    var kata = d.subjek === 'Siswa' ? 'Tilawah' : 'Tadarus';
    var pekan = (d.pekan || []).map(function (x) {
      return '<i class="' + (x.ada ? 'ada' : '') + (x.tgl === d.hari ? ' kini' : '') + '" title="' + esc(F.hari(x.tgl) + ', ' + F.tgl(x.tgl) + ' · ' + (x.ada ? x.ayat + ' ayat' : 'belum ' + kata.toLowerCase())) + '"><em>' + esc(F.hari(x.tgl).slice(0, 3)) + '</em></i>';
    }).join('');
    return '<div class="qm-status ' + (d.sudah ? 'sudah' : 'belum') + '"><small>' + (d.sudah ? 'Sudah ' : 'Belum ') + kata + ' Hari Ini</small>' +
      '<b>' + (d.sudah ? F.angka(d.ayatHariIni) + ' ayat hari ini' : 'Yuk, mulai ' + kata.toLowerCase() + ' hari ini') + '</b>' +
      '<span>' + (d.runtun ? 'Runtun ' + d.runtun + ' hari berturut-turut' : 'Belum ada runtun') + ' · ' + F.angka(d.ayatBulan || 0) + ' ayat bulan ini</span>' +
      '<div class="qm-pekan" aria-label="7 hari terakhir">' + pekan + '</div></div>';
  },
  posisiLanjut: function (d) {
    var ak = this.akhir();
    if (ak) return { s: ak.s, a: ak.a };
    var t = d && d.terakhir;
    return t && t.surah ? { s: t.surah, a: Math.min(QMETA.jml[t.surah - 1], (t.ayat || 0) + 1) } : null;
  },
  htmlHero: function (d) {
    var ak = this.posisiLanjut(d), pantau = Sesi.punya('SA KS WK KY PP');
    return '<section class="qm-hero"><div class="qm-hero-isi"><div class="qm-eyebrow">' + ik('book', 'k') + ' Mushaf Digital 30 Juz • Terjemah &amp; Tafsir</div>' +
      '<h2>Al-Qur\'anku Digital, Murottal Qori &amp; Tafsir Ibnu Katsir</h2>' +
      '<p>Baca per surah atau juz, dengarkan murottal 6 qori, pelajari tajwid &amp; tafsir, lalu tekan <b>Tandai Dibaca</b> agar tadarus harian tercatat otomatis.</p>' +
      '<div class="qm-hero-aksi">' + (ak ? '<button type="button" class="btn emas" data-aksi="qm-lanjutkan" data-s="' + ak.s + '" data-a="' + ak.a + '">' + ik('penanda', 'k') + ' Lanjutkan QS. ' + esc(this.latin(ak.s)) + ' : ' + ak.a + '</button>' : '') +
      (pantau ? '<button type="button" class="btn btn-gelap" data-aksi="tab" data-v="tadarus">' + ik('users', 'k') + ' Pantauan Tadarus Guru &amp; Tendik</button>' : '') + '</div></div>' +
      '<div id="qm-status">' + this.htmlStatus(d) + '</div>' +
      '<div class="qm-hero-hiasan arab" aria-hidden="true">ٱقْرَأْ</div></section>';
  },
  htmlAlat: function () {
    var pf = this.pref(), i, juz = '', sur = '';
    for (i = 1; i <= 30; i++) juz += '<option value="' + i + '">Juz ' + i + '</option>';
    for (i = 1; i <= 114; i++) sur += '<option value="' + i + '">' + i + '. ' + esc(QMETA.nama[i - 1][0]) + '</option>';
    var cek = function (id, k, label) { return '<label class="chip-cek"><input type="checkbox" id="' + id + '"' + (pf[k] ? ' checked' : '') + '><span>' + label + '</span></label>'; };
    return '<div class="qm-alat" id="qm-alat">' +
      '<div class="qm-alat-baris"><label class="qm-f"><span>Juz</span><select id="qm-juz">' + juz + '</select></label>' +
      '<label class="qm-f lebar"><span>Surah</span><select id="qm-surah">' + sur + '</select></label>' +
      '<label class="qm-f angka"><span>Ayat dari</span><input type="number" id="qm-dari" min="1" inputmode="numeric"></label>' +
      '<label class="qm-f angka"><span>sampai</span><input type="number" id="qm-sampai" min="1" inputmode="numeric"></label>' +
      '<button type="button" class="btn hijau" data-aksi="qm-tampilkan">' + ik('eye', 'k') + ' Tampilkan</button><button type="button" class="btn" data-aksi="qm-semua">Semua</button></div>' +
      '<div class="qm-alat-baris"><label class="qm-f lebar"><span>Qori</span><select id="qm-qori">' + this.QORI.map(function (q) { return '<option value="' + q[0] + '"' + (q[0] === pf.qori ? ' selected' : '') + '>' + esc(q[1]) + '</option>'; }).join('') + '</select></label>' +
      '<label class="qm-f"><span>Kecepatan</span><select id="qm-laju">' + this.LAJU.map(function (v) { return '<option value="' + v + '"' + (v === +pf.laju ? ' selected' : '') + '>' + v + '×</option>'; }).join('') + '</select></label>' +
      '<div class="qm-saklar">' + cek('qm-muroja', 'muroja', "Muroja'ah") + cek('qm-lanjut', 'lanjut', 'Lanjut Otomatis') + cek('qm-latin', 'latin', 'Latin') + cek('qm-arti', 'arti', 'Terjemah') + '</div>' +
      '<div class="qm-ukuran" role="group" aria-label="Ukuran huruf Arab"><button type="button" data-aksi="qm-huruf" data-n="-10" aria-label="Perkecil huruf">A-</button><b id="qm-skala">' + pf.skala + '%</b><button type="button" data-aksi="qm-huruf" data-n="10" aria-label="Perbesar huruf">A+</button></div></div></div>';
  },
  htmlSurah: function (d, st) {
    var s = +d.nomor || st.s, j = QMETA.jml[s - 1], nm = this.latin(s), j1 = this.juz(s, st.dari), j2 = this.juz(s, st.sampai);
    var h = '<section class="qm-banner"><div class="qm-no"><span>' + s + '</span></div><div class="qm-b-isi"><div class="qm-b-judul"><h2>' + esc(nm) + '</h2><span class="arab" lang="ar">' + esc(d.nama || '') + '</span></div>' +
      '<p>' + esc(d.arti || QMETA.nama[s - 1][1]) + ' · ' + (d.tempatTurun === 'Madinah' ? 'Madaniyah' : 'Makkiyah') + ' · ' + j + ' ayat · Juz ' + j1 + (j2 !== j1 ? '–' + j2 : '') + '</p>' +
      (st.dari > 1 || st.sampai < j ? '<div class="qm-b-tampil">Menampilkan ayat ' + st.dari + '–' + st.sampai + ' dari ' + j + '</div>' : '') + '</div>' +
      '<div class="qm-b-aksi"><button type="button" class="btn emas" data-aksi="qm-putar">' + ik('putar', 'k') + ' Putar</button><button type="button" class="btn btn-gelap" data-aksi="qm-info">' + ik('info', 'k') + ' Info Surah</button></div></section>';
    if (st.dari === 1 && s !== 1 && s !== 9) h += '<div class="qm-basmalah arab" lang="ar">' + this.BISMILLAH + '</div>';
    h += '<div class="qm-daftar">';
    for (var a = st.dari; a <= st.sampai; a++) h += this.htmlAyat(d, s, a);
    return h + '</div>' + this.htmlNav(st);
  },
  htmlAyat: function (d, s, a) {
    var ay = d.ayat[a - 1] || {}, sj = this.sajdah(s, a), nm = this.latin(s);
    var b = function (aksi, ikon, label, kls) { return '<button type="button" class="qm-b' + (kls ? ' ' + kls : '') + '" data-aksi="' + aksi + '" data-a="' + a + '">' + ik(ikon, 'k') + '<span>' + label + '</span></button>'; };
    return '<article class="qm-ayat' + (sj ? ' sajdah' : '') + '" id="qm-a-' + s + '-' + a + '" data-a="' + a + '">' +
      '<header class="qm-ay-kepala"><div class="qm-ref"><b>QS. ' + esc(nm) + ' : ' + a + '</b><span>Juz ' + this.juz(s, a) + ' • Hal. ' + this.hal(s, a) + '</span>' +
      (sj ? '<span class="qm-sajdah" title="Ayat sajdah: disunnahkan sujud tilawah">۩ Sajdah</span>' : '') + '<span class="qm-cek" hidden>' + ik('check', 'k') + ' Dibaca</span></div>' +
      '<div class="qm-tombol">' + b('qm-dengar', 'dengar', 'Dengar') + b('qm-tasmi', 'mik', "Tasmi'") + b('qm-tajwid', 'palet', 'Tajwid') + b('qm-hafal', 'ulang', 'Hafalan') + b('qm-tafsir', 'book', 'Tafsir Ibnu Katsir') + b('qm-tandai', 'penanda', 'Tandai Dibaca', 'tandai') + '</div></header>' +
      '<div class="qm-arab arab" lang="ar" dir="rtl" data-aksi="qm-buka">' + esc(ay.teksArab || '') + ' <span class="qm-bulat">' + this.angka(a) + '</span></div>' +
      '<p class="qm-latin">' + esc(String(ay.teksLatin || '').replace(/<[^>]+>/g, '')) + '</p>' +
      '<p class="qm-arti"><b>Artinya:</b> ' + esc(ay.teksIndonesia || '') + '</p></article>';
  },
  htmlNav: function (st) {
    var s = st.s, j = QMETA.jml[s - 1], kiri, kanan;
    if (st.dari > 1) { var d0 = Math.max(1, st.dari - this.HAL); kiri = '<button type="button" class="btn" data-aksi="qm-nav" data-s="' + s + '" data-d="' + d0 + '">' + ik('kiri', 'k') + ' Ayat ' + d0 + '–' + (st.dari - 1) + '</button>'; }
    else kiri = s > 1 ? '<button type="button" class="btn" data-aksi="qm-nav" data-s="' + (s - 1) + '" data-d="1">' + ik('kiri', 'k') + ' ' + esc(this.latin(s - 1)) + '</button>' : '<span></span>';
    if (st.sampai < j) kanan = '<button type="button" class="btn hijau" data-aksi="qm-nav" data-s="' + s + '" data-d="' + (st.sampai + 1) + '">Ayat ' + (st.sampai + 1) + '–' + Math.min(j, st.sampai + this.HAL) + ' ' + ik('kanan', 'k') + '</button>';
    else kanan = s < 114 ? '<button type="button" class="btn hijau" data-aksi="qm-nav" data-s="' + (s + 1) + '" data-d="1">Surah berikutnya: ' + esc(this.latin(s + 1)) + ' ' + ik('kanan', 'k') + '</button>' : '<span class="mini redup">صَدَقَ اللّٰهُ الْعَظِيْمُ · akhir mushaf</span>';
    return '<nav class="qm-nav" aria-label="Navigasi ayat">' + kiri + kanan + '</nav>';
  },
  kerangka: function () {
    var k = function (w, h) { return '<div class="kerangka" style="width:' + w + ';height:' + h + 'px;margin:10px 0"></div>'; };
    return '<div class="qm-banner kosong-mu">' + k('40%', 26) + '</div>' + [1, 2, 3].map(function () { return '<div class="qm-ayat">' + k('30%', 16) + '<div style="direction:rtl">' + k('92%', 30) + k('70%', 30) + '</div>' + k('85%', 14) + '</div>'; }).join('');
  },

  /* ---------- tampilkan surah & rentang ayat ---------- */
  sinkronAlat: function () {
    var el = this.ctx && this.ctx.el, st = this.st();
    if (!el || !$('#qm-surah', el)) return;
    $('#qm-surah', el).value = st.s; $('#qm-juz', el).value = this.juz(st.s, st.dari);
    var j = QMETA.jml[st.s - 1];
    [['#qm-dari', st.dari], ['#qm-sampai', st.sampai]].forEach(function (x) { var i = $(x[0], el); i.value = x[1]; i.max = j; });
  },
  tampil: function (o) {
    o = o || {};
    var self = this, ctx = this.ctx, st = this.st(), wadah = ctx && $('#qm-isi', ctx.el), seq = ++this.seq;
    if (!wadah) return;
    this.sinkronAlat();
    var gambar = function (d) {
      if (seq !== self.seq || ctx.basi()) return;
      wadah.innerHTML = self.htmlSurah(d, st);
      self.tandaiTampil();
      if (o.ke) { var e = $('#qm-a-' + st.s + '-' + o.ke, ctx.el); if (e) setTimeout(function () { e.scrollIntoView({ behavior: 'smooth', block: 'center' }); e.classList.add('kilat'); setTimeout(function () { e.classList.remove('kilat'); }, 1800); }, 60); }
      else if (o.gulir && wadah.isConnected) { var y = wadah.getBoundingClientRect().top + window.scrollY - (window.innerWidth > 720 ? 210 : 90); if (window.scrollY > y) window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' }); }
      if (o.lalu) o.lalu(d); else self.sorot();
    };
    if (this.dataSurah[st.s]) return gambar(this.dataSurah[st.s]);
    wadah.innerHTML = this.kerangka();
    this.surat(st.s).then(gambar, function (e) {
      if (seq !== self.seq || ctx.basi()) return;
      wadah.innerHTML = '<div class="kartu qm-galat">' + kosong(e.message, 'alert') + '<div class="tengah"><button type="button" class="btn" data-aksi="qm-ulang">' + ik('refresh', 'k') + ' Coba lagi</button></div>' +
        '<p class="mini redup tengah">Mushaf memuat teks, terjemah &amp; murottal dari equran.id (Kemenag RI). Surah yang pernah dibuka tetap bisa dibaca saat sinyal lemah.</p></div>';
      if (o.lalu) self.henti();
    });
  },
  pindah: function (s, dari, sampai, o) {
    var j = QMETA.jml[s - 1], st = this.st();
    dari = Math.max(1, Math.min(j, dari || 1));
    sampai = sampai ? Math.max(dari, Math.min(j, sampai)) : Math.min(j, dari + this.HAL - 1);
    Object.assign(st, { s: s, dari: dari, sampai: sampai });
    this.tampil(Object.assign({ gulir: true }, o || {}));
  },

  /* ---------- jendela: info surah, tafsir, tajwid, tasmi' ---------- */
  bukaInfo: function (s) {
    var d = this.dataSurah[s];
    if (!d) return;
    var teks = new DOMParser().parseFromString(String(d.deskripsi || ''), 'text/html').body.textContent || '';
    UI.modal({ judul: 'QS. ' + this.latin(s) + ' (' + (d.nama || '') + ')', tanpaFokus: true,
      isi: '<dl class="qm-info"><div><dt>Arti</dt><dd>' + esc(d.arti || QMETA.nama[s - 1][1]) + '</dd></div><div><dt>Turun di</dt><dd>' + esc(d.tempatTurun || '-') + ' (' + (d.tempatTurun === 'Madinah' ? 'Madaniyah' : 'Makkiyah') + ')</dd></div>' +
        '<div><dt>Jumlah ayat</dt><dd>' + QMETA.jml[s - 1] + '</dd></div><div><dt>Letak</dt><dd>Juz ' + this.juz(s, 1) + ' · Hal. ' + this.hal(s, 1) + '</dd></div></dl>' +
        '<p class="qm-info-teks">' + esc(teks.trim() || 'Keterangan surah belum tersedia.') + '</p><p class="mini redup">Sumber: equran.id (Kemenag RI).</p>' });
  },
  bukaTafsir: function (s, a) {
    var self = this, slug = this.pref().tafsir, ay = a;
    var m = UI.modal({ judul: 'Tafsir · QS. ' + this.latin(s) + ' : ' + a, lebar: 'lebar', tanpaFokus: true,
      isi: '<div class="qm-tf"><div class="qm-tf-sumber" role="tablist" aria-label="Sumber tafsir">' + this.SUMBER.map(function (x) { return '<button type="button" role="tab" class="chip' + (x[0] === slug ? ' on' : '') + '" data-sumber="' + x[0] + '">' + esc(x[1]) + ' <small>' + esc(x[2]) + '</small></button>'; }).join('') + '</div>' +
        '<div class="qm-tf-ayat"></div><div class="qm-tf-isi" aria-live="polite"></div>' +
        '<p class="mini redup qm-tf-cat">Tafsir Ibnu Katsir tersedia dalam bahasa Arab (asli) dan Inggris. Untuk bahasa Indonesia pilih <b>Kemenag RI</b>, <b>As-Sa\'di</b>, atau <b>Jalalayn</b>.</p></div>',
      kaki: '<button type="button" class="btn" data-n="-1">' + ik('kiri', 'k') + ' Ayat sebelumnya</button><button type="button" class="btn hijau" data-n="1">Ayat berikutnya ' + ik('kanan', 'k') + '</button>' });
    var muat = function () {
      var src = self.SUMBER.filter(function (x) { return x[0] === slug; })[0] || self.SUMBER[0], d = self.dataSurah[s], x = d && d.ayat[ay - 1];
      $('.modal-kepala h3', m.el).textContent = 'Tafsir ' + src[1] + ' · QS. ' + self.latin(s) + ' : ' + ay;
      $$('[data-sumber]', m.el).forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-sumber') === slug); b.setAttribute('aria-selected', b.getAttribute('data-sumber') === slug); });
      $('.qm-tf-ayat', m.el).innerHTML = x ? '<div class="arab" lang="ar" dir="rtl">' + esc(x.teksArab) + ' <span class="qm-bulat">' + self.angka(ay) + '</span></div><p>' + esc(x.teksIndonesia || '') + '</p>' : '';
      var isi = $('.qm-tf-isi', m.el), no = ++muat.n;
      isi.className = 'qm-tf-isi ' + src[3]; isi.innerHTML = '<div class="qm-tf-muat"><span class="putar"></span> Memuat tafsir ' + esc(src[1]) + '…</div>';
      $('[data-n="-1"]', m.el).disabled = ay <= 1; $('[data-n="1"]', m.el).disabled = ay >= QMETA.jml[s - 1];
      self.tafsir(slug, s, ay).then(function (t) {
        if (no !== muat.n) return;
        var teks = String(t.teks).replace(/\r/g, '').replace(/\[\[([^\]]*)\]\]/g, ' ($1) ');
        isi.innerHTML = (t.dari < ay ? '<div class="info">' + ik('info') + '<span>Tafsir ayat ' + t.dari + '–' + ay + ' dihimpun menjadi satu pada sumber ini.</span></div>' : '') +
          '<div' + (src[3] === 'rtl' ? ' class="arab" lang="ar" dir="rtl"' : '') + '>' + teks.split(/\n+/).filter(function (p) { return p.trim(); }).map(function (p) { return '<p>' + esc(p.trim()) + '</p>'; }).join('') + '</div>';
      }, function (e) { if (no === muat.n) isi.innerHTML = kosong(e.message, 'alert'); });
    };
    muat.n = 0;
    m.el.addEventListener('click', function (e) {
      var b = e.target.closest('[data-sumber]');
      if (b) { slug = b.getAttribute('data-sumber'); self.setel('tafsir', slug); return muat(); }
      var n = e.target.closest('[data-n]');
      if (n && !n.disabled) { ay = Math.max(1, Math.min(QMETA.jml[s - 1], ay + (+n.getAttribute('data-n')))); muat(); $('.modal-isi', m.el).scrollTop = 0; }
    });
    muat();
  },
  bukaTajwid: function (s, a) {
    var d = this.dataSurah[s], ay = d && d.ayat[a - 1];
    if (!ay) return;
    var t = Tajwid.tandai(ay.teksArab), semua = Object.keys(Tajwid.ATURAN), ada = semua.filter(function (k) { return t.temuan[k]; });
    var item = function (k, n) { var r = Tajwid.ATURAN[k]; return '<div class="qm-tj-item"><i style="background:' + r[1] + '"></i><div><b>' + esc(r[0]) + (n ? ' <span class="lencana">' + n + '×</span>' : '') + '</b><p>' + esc(r[2]) + '</p></div></div>'; };
    UI.modal({ judul: 'Tajwid · QS. ' + this.latin(s) + ' : ' + a, lebar: 'lebar', tanpaFokus: true,
      isi: '<div class="qm-tj"><div class="qm-tj-arab arab" lang="ar" dir="rtl">' + t.html + ' <span class="qm-bulat">' + this.angka(a) + '</span></div>' +
        '<h4>Hukum bacaan pada ayat ini</h4>' + (ada.length ? '<div class="qm-tj-daftar">' + ada.map(function (k) { return item(k, t.temuan[k]); }).join('') + '</div>' : kosong('Tidak ada hukum tajwid dasar yang terdeteksi pada ayat ini.', 'info')) +
        '<details class="qm-tj-legenda"><summary>Legenda warna semua hukum</summary><div class="qm-tj-daftar">' + semua.map(function (k) { return item(k); }).join('') + '</div></details>' +
        '<p class="mini redup">Pewarnaan dibuat otomatis untuk hukum tajwid dasar (nun/mim mati &amp; tanwin, qalqalah, ghunnah, mad, alif lam syamsiyah) sebagai alat bantu belajar. Untuk ketepatan bacaan, tetap talaqqi kepada guru Al-Qur\'an.</p></div>' });
  },
  tasmi: function (s, a) {
    var self = this, d = this.dataSurah[s], ay = d && d.ayat[a - 1];
    if (!ay) return;
    var dukung = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
    var rek = null, aliran = null, potong = [], url = '', mulai = 0, jam = null, qori = null;
    var berhenti = function (buang) {
      clearInterval(jam);
      if (rek && rek.state !== 'inactive') { if (buang) rek.ondataavailable = rek.onstop = null; try { rek.stop(); } catch (e) { } }
      if (aliran) { aliran.getTracks().forEach(function (t) { t.stop(); }); aliran = null; }
      if (qori) { qori.pause(); if (buang) qori = null; }
    };
    if (this.P.s) this.audio().pause();
    var m = UI.modal({ judul: "Tasmi' · QS. " + this.latin(s) + ' : ' + a, tanpaFokus: true,
      isi: '<div class="qm-ts"><p class="mini redup">Perdengarkan bacaan atau hafalan Anda, lalu bandingkan dengan bacaan qori. Rekaman hanya ada di perangkat ini dan terhapus saat jendela ditutup.</p>' +
        '<div class="qm-ts-arab arab" lang="ar" dir="rtl">' + esc(ay.teksArab) + ' <span class="qm-bulat">' + this.angka(a) + '</span></div>' +
        '<label class="chip-cek"><input type="checkbox" id="qm-ts-tutup"><span>Sembunyikan teks (uji hafalan)</span></label>' +
        (dukung ? '<div class="qm-ts-alat"><button type="button" class="btn merah" id="qm-ts-rekam">' + ik('mik', 'k') + ' Mulai Rekam</button><span class="qm-ts-waktu" id="qm-ts-waktu">00:00</span><button type="button" class="btn" id="qm-ts-qori">' + ik('dengar', 'k') + ' Dengar Qori</button></div><div id="qm-ts-hasil"></div>'
          : '<div class="info emas">' + ik('info') + '<span>Browser ini belum mendukung perekaman suara. Gunakan Chrome, Edge, atau Safari versi terbaru.</span></div>') + '</div>',
      saatTutup: function () { berhenti(true); if (url) URL.revokeObjectURL(url); }
    });
    $('#qm-ts-tutup', m.el).onchange = function () { $('.qm-ts-arab', m.el).classList.toggle('tutup', this.checked); };
    if (!dukung) return;
    var btn = $('#qm-ts-rekam', m.el), waktu = $('#qm-ts-waktu', m.el), hasil = $('#qm-ts-hasil', m.el);
    $('#qm-ts-qori', m.el).onclick = function () {
      var src = (ay.audio || {})[self.pref().qori] || (ay.audio || {})['05'];
      if (!qori) qori = new Audio(src);
      qori.currentTime = 0; qori.playbackRate = self.pref().laju; qori.play().catch(function () { UI.toast('Audio qori gagal diputar.', 'galat'); });
    };
    btn.onclick = function () {
      if (rek && rek.state === 'recording') { rek.stop(); return; }
      navigator.mediaDevices.getUserMedia({ audio: true }).then(function (s2) {
        aliran = s2; potong = []; rek = new MediaRecorder(s2);
        rek.ondataavailable = function (e) { if (e.data && e.data.size) potong.push(e.data); };
        rek.onstop = function () {
          berhenti(); btn.innerHTML = ik('mik', 'k') + ' Rekam Ulang'; btn.classList.remove('rekam');
          if (url) URL.revokeObjectURL(url);
          url = URL.createObjectURL(new Blob(potong, { type: rek.mimeType || 'audio/webm' }));
          hasil.innerHTML = '<div class="qm-ts-putar"><b>Rekaman Anda</b><audio controls src="' + url + '"></audio></div>' +
            '<div class="qm-ts-alat"><button type="button" class="btn hijau" id="qm-ts-catat">' + ik('check', 'k') + ' Catat sebagai Hafalan</button></div>';
          $('#qm-ts-catat', m.el).onclick = function () { self.tandai(a, this, 'Hafalan'); };
        };
        rek.start(); mulai = Date.now();
        btn.innerHTML = ik('henti', 'k') + ' Selesai'; btn.classList.add('rekam');
        jam = setInterval(function () { var t = Math.floor((Date.now() - mulai) / 1000); waktu.textContent = ('0' + Math.floor(t / 60)).slice(-2) + ':' + ('0' + t % 60).slice(-2); if (t >= 300) rek.stop(); }, 250);
      }, function () { UI.toast('Izin mikrofon ditolak. Aktifkan mikrofon untuk situs ini di pengaturan browser.', 'galat'); });
    };
  },

  /* ---------- halaman tab Mushaf ---------- */
  render: function (ctx, d, kepala) {
    var self = this, pf = this.pref(), st = this.st();
    this.ctx = ctx; this.saya = d; this.audio();
    ctx.el.innerHTML = kepala + '<div class="qm' + (pf.muroja ? ' muroja' : '') + (pf.latin ? '' : ' tanpa-latin') + (pf.arti ? '' : ' tanpa-arti') + '" id="qm" style="--qm-skala:' + pf.skala / 100 + '">' +
      this.htmlHero(d) + this.htmlAlat() + '<div id="qm-isi" class="qm-isi"></div>' +
      '</div>';
    var root = $('#qm', ctx.el), el = ctx.el;
    var ayat = function (v) { return +v.a; };
    /* alat baca */
    $('#qm-juz', el).onchange = function () { var p = self.dariAbs(QMETA.juz[+this.value - 1]); self.pindah(p.s, p.a); };
    $('#qm-surah', el).onchange = function () { self.pindah(+this.value, 1); };
    ctx.aksi('qm-tampilkan', function () { var dr = +$('#qm-dari', el).value || 1, sp = +$('#qm-sampai', el).value || dr; if (sp < dr) { var t = dr; dr = sp; sp = t; } self.pindah(st.s, dr, sp); });
    ctx.on('keydown', '#qm-dari,#qm-sampai', function (e) { if (e.key === 'Enter') { e.preventDefault(); ctx._aksi['qm-tampilkan'](); } });
    ctx.aksi('qm-semua', function () { self.pindah(st.s, 1, QMETA.jml[st.s - 1]); });
    ctx.aksi('qm-nav', function (v) { self.pindah(+v.s, +v.d); });
    ctx.aksi('qm-ulang', function () { self.tampil(); });
    $('#qm-qori', el).onchange = function () { self.setel('qori', this.value); self.bar(); UI.toast('Qori: ' + self.namaQori(this.value) + (self.P.s ? ' (berlaku mulai ayat berikutnya)' : ''), 'info'); };
    $('#qm-laju', el).onchange = function () { self.setel('laju', +this.value); if (self._au) { self._au.defaultPlaybackRate = +this.value; self._au.playbackRate = +this.value; } self.bar(); };
    [['#qm-muroja', 'muroja', 'muroja', false], ['#qm-lanjut', 'lanjut'], ['#qm-latin', 'latin', 'tanpa-latin', true], ['#qm-arti', 'arti', 'tanpa-arti', true]].forEach(function (x) {
      $(x[0], el).onchange = function () { self.setel(x[1], this.checked); if (x[2]) root.classList.toggle(x[2], x[3] ? !this.checked : this.checked); if (x[1] === 'muroja') $$('.qm-arab.buka', el).forEach(function (e) { e.classList.remove('buka'); }); };
    });
    ctx.aksi('qm-huruf', function (v) { var n = Math.max(70, Math.min(200, self.pref().skala + (+v.n))); self.setel('skala', n); root.style.setProperty('--qm-skala', n / 100); $('#qm-skala', el).textContent = n + '%'; });
    ctx.aksi('qm-buka', function (v, t) { if (root.classList.contains('muroja')) t.classList.toggle('buka'); });
    /* hero */
    ctx.aksi('qm-lanjutkan', function (v) { var s = +v.s, a = +v.a, h = self.halaman(s, a); self.pindah(h.s, h.dari, h.sampai, { ke: a, gulir: false }); });
    /* banner & ayat */
    ctx.aksi('qm-putar', function () { self.putar({ s: st.s, a: st.dari, akhir: st.sampai, mode: 'surah' }); });
    ctx.aksi('qm-info', function () { self.bukaInfo(st.s); });
    ctx.aksi('qm-dengar', function (v) { var a = ayat(v); if (self.P.s === st.s && self.P.a === a && self.P.main) return self._au.pause(); self.putar({ s: st.s, a: a, akhir: a, mode: 'ayat' }); });
    ctx.aksi('qm-hafal', function (v) { var a = ayat(v); self.putar({ s: st.s, a: a, ulang: self.pref().ulang, mode: 'hafalan' }); UI.toast('Mode hafalan: ayat ' + a + ' diulang ' + self.pref().ulang + '× — tirukan bacaan qori.', 'info'); });
    ctx.aksi('qm-tasmi', function (v) { self.tasmi(st.s, ayat(v)); });
    ctx.aksi('qm-tajwid', function (v) { self.bukaTajwid(st.s, ayat(v)); });
    ctx.aksi('qm-tafsir', function (v) { self.bukaTafsir(st.s, ayat(v)); });
    ctx.aksi('qm-tandai', function (v, b) { self.tandai(ayat(v), b); });
    this.tampil();
    ctx.nanti(function () { self.bar(); self.sorot(); });
  }
};

/* =====================================================================
 * PANTAUAN TADARUS GURU & TENDIK (KS, WK, Yayasan, Pengawas, Admin)
 * ===================================================================== */
var Tadarus = {
  payload: function (q) { var p = {}; if (q.dari) p.dari = q.dari; if (q.sampai) p.sampai = q.sampai; return p; },
  tingkat: function (v) { return !v ? 0 : v < 10 ? 1 : v < 25 ? 2 : 3; },
  sapa: function (x) { return /^(p|perempuan|wanita)$/i.test(String(x.jk || '').trim()) ? 'Ibu' : 'Bapak'; },
  pesanWA: function (x) {
    return "Assalamu'alaikum " + this.sapa(x) + ' ' + x.nama + ',\nPengingat lembut: tadarus Al-Qur\'an hari ini belum tercatat di SIMONIKA. Yuk luangkan beberapa menit, buka menu Al-Qur\'anku → Mushaf Digital, lalu tekan "Tandai Dibaca".\n\n"Bacalah Al-Qur\'an, karena ia akan datang pada hari kiamat sebagai pemberi syafaat bagi pembacanya." (HR. Muslim)\n\nJazakumullahu khairan.\n— ' + Cetak.sekolah().nama;
  },
  render: function (ctx, d, kepala) {
    var self = this, S = d.stat, st = ctx.st.td = ctx.st.td || { saring: 'semua', cari: '', urut: 'status' }, n = d.hari.length;
    var preset = function (k, label) { return '<button type="button" class="chip" data-aksi="td-preset" data-v="' + k + '">' + label + '</button>'; };
    var legenda = [[0, 'Belum'], [1, '1–9'], [2, '10–24'], [3, '≥ 25 ayat']].map(function (x) { return '<span><i class="qm-h qm-h' + x[0] + '"></i>' + x[1] + '</span>'; }).join('');
    ctx.el.innerHTML = kepala +
      '<div class="ab-kepala"><div><div class="ab-eyebrow">Pantauan tadarus · ' + n + ' hari</div><h3>Tadarus Al-Qur\'an Guru &amp; Tenaga Kependidikan</h3><p>Periode ' + F.tgl(d.dari, true) + ' s.d. ' + F.tgl(d.sampai, true) + '. Tercatat otomatis setiap kali pegawai menekan <b>Tandai Dibaca</b> di Mushaf Digital.</p></div>' +
      '<div class="ab-kanan"><button type="button" class="btn" data-aksi="td-xlsx">' + ik('excel', 'k') + ' Excel</button><button type="button" class="btn hijau" data-aksi="td-cetak">' + ik('print', 'k') + ' Cetak</button></div></div>' +
      '<div class="qm-td-periode"><label class="qm-f"><span>Dari</span><input type="date" id="td-dari" value="' + d.dari + '" max="' + d.hariIni + '"></label><label class="qm-f"><span>Sampai</span><input type="date" id="td-sampai" value="' + d.sampai + '" max="' + d.hariIni + '"></label>' +
      '<button type="button" class="btn hijau" data-aksi="td-terapkan">Terapkan</button><div class="baris">' + preset('bulan', 'Bulan ini') + preset('7', '7 hari') + preset('30', '30 hari') + preset('lalu', 'Bulan lalu') + '</div></div>' +
      '<div class="ab-tile4 qm-td-kpi">' +
      '<div class="ab-tile hijau"><small>Sudah tadarus hari ini</small><b>' + S.sudahHariIni + ' <i>/ ' + S.pegawai + ' orang</i></b></div>' +
      '<div class="ab-tile merah"><small>Belum tadarus hari ini</small><b>' + S.belumHariIni + ' <i>orang</i></b></div>' +
      '<div class="ab-tile emas"><small>Total ayat periode ini</small><b>' + F.angka(S.totalAyat) + ' <i>ayat · rata-rata ' + F.angka(S.rataAyat) + '/orang</i></b></div>' +
      '<div class="ab-tile"><small>Partisipasi harian</small><b>' + S.partisipasi + '<i>% hari-orang aktif</i></b></div></div>' +
      '<div class="kartu qm-td"><div class="qm-td-alat"><div class="baris" id="td-saring"></div><input type="search" class="ut-cari" id="td-cari" placeholder="Cari nama / jabatan…" aria-label="Cari pegawai">' +
      '<select class="ut-pilih" id="td-urut" aria-label="Urutan"><option value="status">Belum tadarus dulu</option><option value="nama">Abjad nama</option><option value="total">Ayat terbanyak</option><option value="runtun">Runtun terpanjang</option></select></div>' +
      '<div class="qm-td-legenda"><span class="mini redup">Ayat per hari:</span>' + legenda + '<span class="mini redup">· kotak bergaris = hari ini</span></div>' +
      '<div class="qm-td-daftar" id="td-daftar"></div></div>';
    var el = ctx.el;
    $('#td-cari', el).value = st.cari; $('#td-urut', el).value = st.urut;
    var gambar = function () {
      var q = st.cari.toLowerCase(), rows = d.pegawai.filter(function (x) {
        if (st.saring === 'sudah' && !x.sudah) return false;
        if (st.saring === 'belum' && x.sudah) return false;
        return !q || (x.nama + ' ' + (x.jabatan || '') + ' ' + (x.peran || '')).toLowerCase().indexOf(q) >= 0;
      });
      rows.sort(function (a, b) {
        if (st.urut === 'nama') return a.nama < b.nama ? -1 : 1;
        if (st.urut === 'total') return b.total - a.total || (a.nama < b.nama ? -1 : 1);
        if (st.urut === 'runtun') return b.runtun - a.runtun || b.total - a.total;
        return (a.sudah - b.sudah) || (a.nama < b.nama ? -1 : 1);
      });
      var hit = { semua: d.pegawai.length, sudah: S.sudahHariIni, belum: S.belumHariIni };
      $('#td-saring', el).innerHTML = [['semua', 'Semua'], ['sudah', 'Sudah hari ini'], ['belum', 'Belum hari ini']].map(function (x) { return '<button type="button" class="chip' + (st.saring === x[0] ? ' on' : '') + '" data-aksi="td-saring" data-v="' + x[0] + '">' + x[1] + ' (' + hit[x[0]] + ')</button>'; }).join('');
      $('#td-daftar', el).innerHTML = rows.length ? rows.map(function (x) {
        var pita = d.hari.map(function (t) { var v = x.perHari[t] || 0; return '<i class="qm-h qm-h' + self.tingkat(v) + (t === d.hariIni ? ' kini' : '') + '" title="' + esc(F.hari(t) + ', ' + F.tgl(t) + ' · ' + (v ? v + ' ayat' : 'belum tadarus')) + '"></i>'; }).join('');
        var ak = x.terakhir, wa = !x.sudah && x.hp ? waLink(x.hp, self.pesanWA(x)) : '';
        return '<div class="qm-td-baris' + (x.sudah ? '' : ' belum') + '"><div class="qm-td-org">' + avatar(x.nama, x.foto) + '<div><b>' + esc(x.nama) + '</b><small>' + esc(x.peran || x.jabatan || x.kategori || '') + '</small></div></div>' +
          '<div class="qm-td-st">' + (x.sudah ? lencana('Sudah · ' + x.hariIni + ' ayat', 'hijau') : lencana('Belum hari ini', 'merah')) + '<small>' + (x.runtun ? 'Runtun ' + x.runtun + ' hari' : 'Belum ada runtun') + '</small></div>' +
          '<div class="qm-td-pita" style="--n:' + n + '" role="img" aria-label="' + esc('Tadarus harian ' + x.nama + ': ' + x.hariAktif + ' dari ' + n + ' hari') + '">' + pita + '</div>' +
          '<div class="qm-td-jml"><b>' + F.angka(x.total) + '</b><small>ayat · ' + x.hariAktif + '/' + n + ' hari</small></div>' +
          '<div class="qm-td-akhir"><small>Terakhir</small>' + (ak ? 'QS. ' + esc(ak.nama || '') + ' : ' + ak.ayat + '<em>' + F.tgl(ak.tanggal) + '</em>' : '<em>Belum pernah</em>') + '</div>' +
          '<div class="qm-td-aksi">' + (wa ? '<a class="btn kecil" target="_blank" rel="noopener" href="' + esc(wa) + '">' + ik('whatsapp', 'k') + ' Ingatkan</a>' : '') + '</div></div>';
      }).join('') : kosong('Tidak ada pegawai yang cocok dengan saringan.', 'users');
    };
    gambar();
    ctx.aksi('td-saring', function (v) { st.saring = v.v; gambar(); });
    $('#td-cari', el).oninput = debounce(function () { st.cari = this.value.trim(); gambar(); }, 150);
    $('#td-urut', el).onchange = function () { st.urut = this.value; gambar(); };
    var ke = function (dari, sampai) { Router.ke('alquranku', { tab: 'tadarus', dari: dari, sampai: sampai }); };
    ctx.aksi('td-terapkan', function () { var a = $('#td-dari', el).value, b = $('#td-sampai', el).value; if (!a || !b) return UI.toast('Isi tanggal awal dan akhir.', 'info'); if (a > b) { var t = a; a = b; b = t; } ke(a, b); });
    ctx.aksi('td-preset', function (v) {
      var h = d.hariIni, tambah = function (iso, n2) { var x = new Date(iso + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n2); return x.toISOString().slice(0, 10); };
      if (v.v === 'bulan') return ke(h.slice(0, 8) + '01', h);
      if (v.v === 'lalu') { var akhir = tambah(h.slice(0, 8) + '01', -1); return ke(akhir.slice(0, 8) + '01', akhir); }
      ke(tambah(h, -(+v.v - 1)), h);
    });
    ctx.aksi('td-xlsx', function () {
      var kepalaX = ['No', 'Nama', 'NIP/NBM', 'Jabatan'].concat(d.hari.map(function (t) { return t.slice(8) + '/' + t.slice(5, 7); })).concat(['Total Ayat', 'Hari Aktif', 'Runtun (hari)', 'Status Hari Ini', 'Terakhir Dibaca']);
      var baris = d.pegawai.slice().sort(function (a, b) { return a.nama < b.nama ? -1 : 1; }).map(function (x, i) {
        return [i + 1, x.nama, String(x.NIP), x.jabatan || x.kategori || ''].concat(d.hari.map(function (t) { return x.perHari[t] || 0; })).concat([x.total, x.hariAktif, x.runtun, x.sudah ? 'Sudah' : 'Belum', x.terakhir ? 'QS. ' + x.terakhir.nama + ' : ' + x.terakhir.ayat + ' (' + x.terakhir.tanggal + ')' : '-']);
      });
      XLSX.unduh('Tadarus Guru & Tendik ' + d.dari + ' sd ' + d.sampai + '.xlsx', [{ nama: 'Tadarus', baris: [kepalaX].concat(baris) }]);
    });
    ctx.aksi('td-cetak', function () { self.cetak(d); });
  },
  cetak: function (d) {
    var s = Cetak.sekolah(), harian = d.hari.length <= 31, rows = d.pegawai.slice().sort(function (a, b) { return a.nama < b.nama ? -1 : 1; });
    var isi = Cetak.kop() + Cetak.judul('REKAP TADARUS AL-QUR\'AN GURU & TENAGA KEPENDIDIKAN', '', 'Periode ' + F.tgl(d.dari, true) + ' s.d. ' + F.tgl(d.sampai, true) + ' · ' + d.hari.length + ' hari') +
      '<table class="ab-cetak qm-cetak"><thead><tr><th>No</th><th>Nama / NIP</th><th>Jabatan</th>' + (harian ? d.hari.map(function (t) { return '<th class="tg">' + (+t.slice(8)) + '</th>'; }).join('') : '') + '<th>Total Ayat</th><th>Hari Aktif</th><th>Runtun</th></tr></thead><tbody>' +
      rows.map(function (x, i) {
        return '<tr><td class="tengah">' + (i + 1) + '</td><td><b>' + esc(x.nama) + '</b><div class="mini">' + esc(Cetak.nip(x.NIP)) + '</div></td><td>' + esc(x.jabatan || x.kategori || '') + '</td>' +
          (harian ? d.hari.map(function (t) { var v = x.perHari[t] || 0; return '<td class="tengah tg' + (v ? ' isi' : '') + '">' + (v || '') + '</td>'; }).join('') : '') +
          '<td class="tengah"><b>' + F.angka(x.total) + '</b></td><td class="tengah">' + x.hariAktif + '/' + d.hari.length + '</td><td class="tengah">' + x.runtun + '</td></tr>';
      }).join('') + '</tbody></table>' +
      '<p class="mini" style="margin-top:6px">Angka harian = jumlah ayat yang ditandai dibaca pada Mushaf Digital SIMONIKA. Partisipasi harian ' + d.stat.partisipasi + '% · total ' + F.angka(d.stat.totalAyat) + ' ayat · rata-rata ' + F.angka(d.stat.rataAyat) + ' ayat per pegawai.</p>' +
      Cetak.ttd({ baris: [{ blok: [{ atas: 'Mengetahui,', jabatan: 'Kepala ' + s.nama, nama: s.kepala_sekolah, nip: s.nip_kepala, titimangsa: true }], rata: 'kanan' }] }) + Cetak.kaki();
    Cetak.buka('Rekap Tadarus ' + d.dari + ' sd ' + d.sampai, isi, { lanskap: true });
  }
};

/* =====================================================================
 * CATATAN SETORAN — tilawah, hafalan, ibadah harian siswa + paraf guru
 * ===================================================================== */
var Quran = {
  IKON: { Tilawah: 'book', Hafalan: 'star', Ibadah: 'masjid', Murajaah: 'refresh' },
  SURAH: ['An-Naba', 'An-Nazi\'at', '\'Abasa', 'At-Takwir', 'Al-Infitar', 'Al-Mutaffifin', 'Al-Insyiqaq', 'Al-Buruj', 'At-Tariq', 'Al-A\'la', 'Al-Ghasyiyah', 'Al-Fajr', 'Al-Balad', 'Asy-Syams', 'Al-Lail', 'Ad-Duha', 'Asy-Syarh', 'At-Tin', 'Al-\'Alaq', 'Al-Qadr', 'Al-Bayyinah', 'Az-Zalzalah', 'Al-\'Adiyat', 'Al-Qari\'ah', 'At-Takasur', 'Al-\'Asr', 'Al-Humazah', 'Al-Fil', 'Quraisy', 'Al-Ma\'un', 'Al-Kausar', 'Al-Kafirun', 'An-Nasr', 'Al-Lahab', 'Al-Ikhlas', 'Al-Falaq', 'An-Nas', 'Al-Mulk', 'Yasin', 'Al-Kahf', 'Al-Waqi\'ah', 'Ar-Rahman'],
  form: function (ctx, kegiatan, siswa) {
    var guru = !Sesi.punya('SW');
    UI.formModal({ judul: guru ? 'Catat Setoran Siswa' : 'Catat ' + (kegiatan || 'Kegiatan'), tombol: 'Simpan', sukses: guru ? 'Setoran tercatat & diparaf.' : 'Tercatat. Menunggu paraf guru.', nilai: { kegiatan: kegiatan || 'Tilawah', tanggal: F.hariIni() },
      bidang: (guru ? [{ k: 'NIS', label: 'Siswa', tipe: 'pilih', wajib: true, penuh: true, opsi: opsiSiswa(siswa) }] : []).concat([
        { k: 'kegiatan', label: 'Kegiatan', tipe: 'pilih', kosong: false, opsi: [['Tilawah', 'Tilawah (membaca)'], ['Hafalan', 'Hafalan (ziyadah)'], ['Ibadah', 'Ibadah harian']] }, { k: 'tanggal', label: 'Tanggal', tipe: 'tanggal', wajib: true },
        { k: 'surah_ayat', label: 'Surah & ayat / ibadah', wajib: true, penuh: true, daftar: Quran.SURAH.concat(['Salat Duha', 'Salat Tahajud', 'Puasa Sunnah', 'Salat 5 waktu berjamaah']), ph: 'mis. An-Naba 1-20 / Salat Duha' },
        { k: 'jumlah', label: 'Jumlah', tipe: 'angka', wajib: true, min: 1 }, { k: 'satuan', label: 'Satuan', tipe: 'pilih', kosong: 'Otomatis', opsi: ['Halaman', 'Ayat', 'Juz', 'Kali', 'Rakaat'] },
        { k: 'catatan', label: 'Catatan', tipe: 'area', baris: 2 }]),
      simpan: function (d) { return TS('quran.catat', d, ctx); } });
  },
  /* tilawah 7 hari terakhir dalam halaman (Ayat ÷ 10, Juz × 20) */
  pekan: function (rows) {
    var out = [], hari = new Date(F.hariIni() + 'T00:00:00');
    var hal = function (r) { var n = +r.jumlah || 0; return r.satuan === 'Ayat' ? n / 10 : r.satuan === 'Juz' ? n * 20 : n; };
    for (var i = 6; i >= 0; i--) {
      var t = new Date(hari.getTime() - i * 864e5), iso = t.getFullYear() + '-' + ('0' + (t.getMonth() + 1)).slice(-2) + '-' + ('0' + t.getDate()).slice(-2);
      out.push({ l: F.hari(iso).slice(0, 3), v: Math.round(rows.filter(function (r) { return r.tanggal === iso && r.kegiatan === 'Tilawah'; }).reduce(function (a, r) { return a + hal(r); }, 0) * 10) / 10 });
    }
    return out;
  },
  daftar: function (rows, batas) {
    return rows.length ? rows.slice(0, batas || 40).map(function (r) {
      return '<div class="item-daftar"><span class="ik-kotak ' + (r.kegiatan === 'Hafalan' ? 'emas' : r.kegiatan === 'Ibadah' ? 'biru' : '') + '">' + ik(Quran.IKON[r.kegiatan] || 'book') + '</span><div class="isi-lebar"><b>' + esc(r.surah_ayat) + '</b> <span class="mini redup">· ' + esc(r.kegiatan) + '</span><div class="mini redup">' + F.hari(r.tanggal) + ', ' + F.tgl(r.tanggal) + (r.paraf_guru ? ' · paraf ' + esc(r.paraf_guru) : '') + (r.catatan ? ' · ' + esc(r.catatan) : '') + '</div></div><div class="kanan"><b>' + esc(r.jumlah) + '</b> <span class="mini">' + esc(r.satuan) + '</span><div>' + lencana(r.status, r.status === 'Menunggu' ? 'emas' : 'hijau') + '</div></div></div>';
    }).join('') : kosong('Belum ada catatan. Mulai hari ini, bismillah.', 'moon');
  },
  render: function (ctx, kepala) {
    return muatData(ctx).then(function (h) {
      if (ctx.basi()) return;
      var d = h[0], st = d.stat;
      if (Sesi.punya('SW OT')) {
        var nis = nisSaya(ctx.q), rows = d.rows.filter(function (r) { return !nis || String(r.NIS) === nis; }), sw = Sesi.punya('SW');
        var hafal = rows.filter(function (r) { return r.kegiatan === 'Hafalan'; }).reduce(function (a, r) { return a + (+r.jumlah || 0); }, 0), persen = Math.min(100, Math.round(hafal / 564 * 100));
        var hariIni = rows.some(function (r) { return r.tanggal === F.hariIni(); }), pekan = Quran.pekan(rows), tPekan = pekan.reduce(function (a, x) { return a + x.v; }, 0);
        ctx.el.innerHTML = kepala + chipAnak(ctx) + '<div class="grid g84 tumpuk" style="margin-bottom:18px"><div class="hero"><div class="baris" style="gap:22px;flex-wrap:nowrap">' + Grafik.cincin(persen, { ukuran: 120, warna: '#F2A81D' }) +
          '<div class="isi-lebar"><div class="lencana-peran">' + ik('moon', 'k') + ' Target Juz 30</div><h2 style="margin:8px 0 4px">' + F.angka(hafal) + ' <span style="font-size:15px;opacity:.8">/ 564 ayat hafalan</span></h2><p style="opacity:.85;margin:0">' + (hariIni ? '✓ Alhamdulillah, sudah mencatat hari ini.' : (sw ? 'Belum ada catatan hari ini — yuk tilawah walau satu halaman.' : 'Ananda belum mencatat kegiatan hari ini.')) + '</p>' +
          (sw ? '<div class="hero-aksi"><button class="btn emas" data-aksi="catat" data-v="Tilawah">' + ik('book', 'k') + ' Tilawah</button><button class="btn btn-gelap" data-aksi="catat" data-v="Hafalan">' + ik('star', 'k') + ' Setor Hafalan</button><button class="btn btn-gelap" data-aksi="catat" data-v="Ibadah">' + ik('masjid', 'k') + ' Ibadah</button></div>' : '') + '</div></div></div>' +
          kartu('Tilawah 7 Hari (halaman)', Grafik.batang(pekan, { tinggi: 130 }) + '<div class="mini redup tengah">Total ' + tPekan + ' halaman pekan ini</div>', { ikon: 'chart' }) + '</div>' +
          kartu('Riwayat Kegiatan', Quran.daftar(rows), { ikon: 'clock', kanan: '<span class="mini redup">' + rows.filter(function (r) { return r.status === 'Menunggu'; }).length + ' menunggu paraf</span>' });
        ctx.aksi('catat', function (x) { Quran.form(ctx, x.v); });
        ctx.aksi('anak', function (x) { Router.ke('alquranku', { tab: 'catatan', NIS: x.nis }); });
        return;
      }
      var guru = Sesi.punya('SA GR'), perKelas = {};
      d.rows.forEach(function (r) { if (r.kegiatan === 'Hafalan') perKelas[r._kelas] = (perKelas[r._kelas] || 0) + (+r.jumlah || 0); });
      ctx.el.innerHTML = kepala + '<div class="grid g4" style="margin-bottom:18px">' + kpi({ t: 'Hafalan Juz 30', n: F.angka(st.hafalanAyat) + ' ayat', k: Math.round(st.hafalanAyat / (st.targetAyat || 1) * 1000) / 10 + '% dari target ' + F.angka(st.targetAyat), ikon: 'star' }) +
        kpi({ t: 'Tilawah Pekan Ini', n: F.angka(st.tilawahMinggu), k: F.angka(st.tilawahBulan) + ' halaman bulan ini', ikon: 'book', warna: 'biru' }) + kpi({ t: 'Menunggu Paraf', n: st.menunggu, ikon: 'clock', warna: 'emas' }) +
        kpi({ t: 'Konsistensi Ibadah', n: st.konsisten + '%', k: 'siswa aktif mencatat ibadah', ikon: 'masjid', warna: 'ungu' }) + '</div>' +
        '<div class="grid g84 tumpuk" style="margin-bottom:18px"><div id="t-qrn"></div>' + kartu('Hafalan per Kelas (ayat)', Object.keys(perKelas).length ? Grafik.horizontal(Object.keys(perKelas).sort().map(function (k) { return { l: k, v: perKelas[k] }; })) : kosong('Belum ada hafalan.', 'star'), { ikon: 'chart' }) + '</div>';
      var t = Tabel.buat($('#t-qrn', ctx.el), {
        judul: 'Catatan Setoran', ikon: 'moon', data: d.rows, st: ctx.st.qr = ctx.st.qr || {}, pilih: guru, cari: 'Cari nama / surah…', cariJuga: ['surah_ayat', 'NIS'], urutAwal: ['tanggal', -1],
        ekspor: { nama: "Al-Qur'anku" },
        kolom: [{ k: 'tanggal', label: 'Tanggal', fmt: function (v) { return F.tgl(v); } }, { k: '_nama', label: 'Siswa', fmt: function (v, r) { return selSiswa(v, r); } },
          { k: 'kegiatan', label: 'Kegiatan' }, { k: 'surah_ayat', label: 'Surah / Ibadah' }, { k: 'jumlah', label: 'Jumlah', angka: true, fmt: function (v, r) { return '<b>' + esc(v) + '</b> <span class="mini">' + esc(r.satuan) + '</span>'; } },
          { k: 'status', label: 'Status', fmt: function (v, r) { return lencana(v, v === 'Menunggu' ? 'emas' : 'hijau') + (r.paraf_guru ? '<div class="mini redup">' + esc(r.paraf_guru) + '</div>' : ''); } }],
        filter: [{ k: '_kelas', label: 'Kelas' }, { k: 'kegiatan', label: 'Kegiatan' }, { k: 'status', label: 'Status' }],
        alat: guru ? '<button class="btn hijau kecil" data-aksi="paraf">' + ik('check', 'k') + ' Paraf terpilih</button><button class="btn emas kecil" data-aksi="catat-guru">' + ik('plus', 'k') + ' Catat Setoran</button>' : '',
        kosong: 'Belum ada catatan setoran.', ikonKosong: 'moon'
      });
      ctx.aksi('paraf', function (x, b) {
        var ids = t.terpilih().filter(function (id) { var r = d.rows.find(function (y) { return y.id === id; }); return r && r.status === 'Menunggu'; });
        if (!ids.length) return UI.toast('Centang setoran berstatus Menunggu terlebih dahulu.', 'info');
        UI.sibuk(b, TS('quran.paraf', { ids: ids }, ctx)).then(function (r) { t.bersihkanPilihan(); UI.toast(r.pesan, 'sukses'); Router.muatUlang(); }, UI.galat);
      });
      ctx.aksi('catat-guru', function () { Q('res.list', { r: 'siswa' }).then(function (s) { Quran.form(ctx, 'Hafalan', s); }, UI.galat); });
    });
  }
};

Router.daftar('alquranku', {
  judul: "Al-Qur'anku", kerangka: 'kartu',
  sub: function (q) { var t = Mushaf.tabAktif(q); return t === 'catatan' ? 'Tilawah, hafalan Juz 30 & ibadah harian · paraf guru' : t === 'tadarus' ? 'Pantauan tadarus harian guru & tenaga kependidikan' : 'Mushaf digital 30 juz · murottal · terjemah · tafsir · tajwid'; },
  muat: function (q) { var t = Mushaf.tabAktif(q); return t === 'catatan' ? [['quran.list', {}]] : t === 'tadarus' ? [['quran.tadarus', Tadarus.payload(q)]] : [['quran.saya', {}]]; },
  render: function (ctx) {
    var t = Mushaf.tabAktif(ctx.q), tabs = Mushaf.tabs(), kepala = tabs.length > 1 ? '<div class="ab-tab">' + UI.tab(tabs, t) + '</div>' : '';
    ctx.aksi('tab', function (v) { Router.ke('alquranku', v.v === 'mushaf' ? {} : { tab: v.v }); });
    if (t === 'catatan') return Quran.render(ctx, kepala);
    return muatData(ctx).then(function (h) {
      if (ctx.basi()) return;
      if (t === 'tadarus') Tadarus.render(ctx, h[0], kepala); else Mushaf.render(ctx, h[0], kepala);
    });
  }
});
Mushaf.tabAktif = function (q) {
  q = q || {};
  if (q.tab === 'catatan' && Sesi.punya('SA KS WK GR SW OT')) return 'catatan';
  if (q.tab === 'tadarus' && Sesi.punya('SA KS WK KY PP')) return 'tadarus';
  return 'mushaf';
};
Mushaf.tabs = function () {
  var t = [['mushaf', 'Mushaf Digital', 'book']];
  if (Sesi.punya('SA KS WK GR SW OT')) t.push(['catatan', Sesi.punya('SW') ? 'Catatan Ibadahku' : Sesi.punya('OT') ? 'Catatan Ananda' : 'Setoran Siswa', 'moon']);
  if (Sesi.punya('SA KS WK KY PP')) t.push(['tadarus', 'Pantauan Tadarus', 'users']);
  return t;
};

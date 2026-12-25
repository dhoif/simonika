/* =====================================================================
 * SIMONIKA — ANAK HEBAT (v1.8)
 * Siswa / orang tua: ceklis kegiatan harian dari bangun tidur sampai tidur lagi (7 Kebiasaan Anak
 * Indonesia Hebat, sholat lima waktu, membantu orang tua, mengaji, membaca buku). Tidak dikerjakan →
 * wajib alasan. Skor, perbandingan hari ini vs kemarin, linimasa, dan kurva sinusoidal N hari.
 * SA · pimpinan (KS · KY · PP) · Wakasek Kurikulum: pantauan sekolah, per kelas, per siswa (kurva + tabel),
 * dan Peringkat & Piagam triwulan (halaman/piagam.js).
 * Kurva memakai komponen Kendali Mutu (TrenMutu.svg + KurvaSkp.jalur) agar tampilannya seragam.
 * ===================================================================== */
function ahSemua(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
var AnakHebat = {
  TAB: [['sekolah', 'Sekolah', 'building'], ['kelas', 'Per Kelas', 'users'], ['siswa', 'Per Siswa', 'user'], ['piagam', 'Peringkat & Piagam', 'award', null, 'emas']],
  pantau: function () { return !!Sesi.me && (Sesi.punya('SA KS KY PP') || (Sesi.me.role === 'WK' && Sesi.sub('KURIKULUM'))); },
  tab: function (q) { var t = q.tab || 'sekolah'; return t === 'kelas' || t === 'siswa' || t === 'piagam' ? t : 'sekolah'; },
  hari: function (q) { var n = +q.hari; return n === 7 || n === 30 ? n : 14; },
  ke: function (q, ubah) { var o = Object.assign({ tab: q.tab || '', hari: q.hari || '', kelas: q.kelas || '', nis: q.nis || '', tgl: q.tgl || '', tw: q.tw || '' }, ubah); Object.keys(o).forEach(function (k) { if (!o[k]) delete o[k]; }); Router.ke('anak-hebat', o); },
  /* ---------- kurva sinusoidal (komponen Kendali Mutu) ---------- */
  periode: function (hari) { return hari.map(function (t) { var d = F.tgl(t); return { l: t.slice(8, 10) + '/' + t.slice(5, 7), panjang: d }; }); },
  kelompokG: function (judul, aspek, seri, ket) {
    var ringkas = seri.map(function (s) {
      var isi = s.filter(function (v) { return v != null; }), akhir = isi.length ? isi[isi.length - 1] : null, sblm = isi.length > 1 ? isi[isi.length - 2] : null;
      return { titik: isi.length, rata: isi.length ? Math.round(isi.reduce(function (a, b) { return a + b; }, 0) / isi.length * 10) / 10 : null, akhir: akhir, selisih: akhir != null && sblm != null ? akhir - sblm : null };
    });
    var indeks = (seri[0] || []).map(function (x, j) { var v = seri.map(function (s) { return s[j]; }).filter(function (y) { return y != null; }); return v.length ? Math.round(v.reduce(function (a, b) { return a + b; }, 0) / v.length * 10) / 10 : null; });
    return { judul: judul, aspek: aspek, seri: seri, ket: ket || [], ringkas: ringkas, indeks: indeks, subjek: true };
  },
  tip: function (d, g, j) {
    var p = d.periode[j];
    return '<div class="ks-tip-k"><b>' + esc(p.panjang || p.l) + '</b><small>' + esc(g.judul) + '</small></div>' + g.aspek.map(function (nm, i) {
      var v = g.seri[i][j], pv = j > 0 ? g.seri[i][j - 1] : null;
      return '<div class="ks-tip-b"><i style="background:' + KurvaSkp.warna(i) + '"></i><span>' + esc(nm) + '</span><b>' + (v == null ? '–' : v + '%') + (v != null && pv != null && v !== pv ? ' <small class="' + (v > pv ? 'naik' : 'turun') + '">' + (v > pv ? '▲' : '▼') + Math.abs(v - pv) + '</small>' : '') + '</b></div>';
    }).join('');
  },
  /* daftar grafik → kartu berisi legenda, kurva, tooltip. gs: [{judul, sub, g}] */
  grafik: function (ctx, wadah, d, gs) {
    var self = this, st = ctx.st.ahg = ctx.st.ahg || {};
    wadah.innerHTML = gs.map(function (x, gi) {
      return '<section class="kartu ab-panel ah-graf"><div class="ab-kepala"><div><div class="ab-eyebrow">KURVA AKTIVITAS</div><h3>' + esc(x.judul) + '</h3>' + (x.sub ? '<p>' + x.sub + '</p>' : '') + '</div>' +
        '<div class="ab-kanan"><button type="button" class="btn kecil hantu" data-aksi="ah-semua" data-g="' + gi + '">' + ik('eye', 'k') + ' Semua kurva</button></div></div>' +
        '<div class="ks-legenda" data-leg="' + gi + '"></div><div class="ks-grafik" data-graf="' + gi + '"><div class="ks-skrol"><div data-svg="' + gi + '"></div></div><div class="ks-tip" data-tip="' + gi + '" hidden></div></div>' +
        '<p class="mini redup" style="margin:6px 2px 0">Sumbu Y = persentase kegiatan terlaksana (0–100). Arahkan kursor / ketuk satu hari untuk melihat angka; klik kotak warna untuk menyembunyikan kurva.</p></section>';
    }).join('');
    var semb = function (gi) { var k = gs[gi].kunci || gi; return st[k] = st[k] || {}; };
    var lebar = function (gi) { var e = $('[data-graf="' + gi + '"]', wadah), w = e ? e.clientWidth : 0; if (!w) { var k = document.getElementById('konten'); w = k ? k.clientWidth - (innerWidth < 720 ? 62 : 90) : 0; } return w > 0 ? w - 10 : 0; };
    var gambar = function (gi, sorot) {
      var g = gs[gi].g, o = { sembunyi: semb(gi), sorot: sorot, cw: lebar(gi) };
      $('[data-svg="' + gi + '"]', wadah).innerHTML = g.seri.some(function (s) { return s.some(function (v) { return v != null; }); }) ? TrenMutu.svg(d, g, o) : '<div style="padding:30px">' + kosong('Belum ada ceklis pada rentang ini.', 'chart') + '</div>';
      if (sorot === undefined) $('[data-leg="' + gi + '"]', wadah).innerHTML = TrenMutu.legenda(g, o);
    };
    var dipakai = gs.map(function (x, gi) { gambar(gi); return lebar(gi); });
    ctx.nanti(function () { gs.forEach(function (x, gi) { if (Math.abs(lebar(gi) - dipakai[gi]) > 8) gambar(gi); }); });
    ctx.on('click', '.ah-graf [data-asp]', function (e, b) { var gi = +b.closest('[data-leg]').dataset.leg, i = +b.dataset.asp, m = semb(gi); if (m[i]) delete m[i]; else m[i] = 1; gambar(gi); });
    ctx.on('mouseover', '.ah-graf [data-asp]', function (e, b) { var gi = +b.closest('[data-leg]').dataset.leg, i = +b.dataset.asp; if (!semb(gi)[i]) gambar(gi, i); });
    ctx.on('mouseout', '.ah-graf .ks-legenda', function (e) { var L = e.target.closest('.ks-legenda'); if (e.relatedTarget && L.contains(e.relatedTarget)) return; gambar(+L.dataset.leg, null); });
    ctx.aksi('ah-semua', function (x) { var gi = +x.g; st[gs[gi].kunci || gi] = {}; gambar(gi); });
    var tunjuk = function (b) {
      var graf = b.closest('[data-graf]'), gi = +graf.dataset.graf, j = +b.dataset.kj, tip = $('[data-tip="' + gi + '"]', wadah), skrol = $('.ks-skrol', graf), svg = $('svg', graf);
      if (!svg) return;
      var vb = svg.viewBox.baseVal, skala = svg.getBoundingClientRect().width / vb.width, cx = (+b.getAttribute('x') + +b.getAttribute('width') / 2), px = cx * skala - skrol.scrollLeft;
      var gl = $('[data-garis]', graf); gl.setAttribute('x1', cx); gl.setAttribute('x2', cx); gl.style.display = '';
      tip.innerHTML = self.tip(d, gs[gi].g, j); tip.hidden = false;
      var lb = tip.offsetWidth, kiri = px + 16; if (kiri + lb > graf.clientWidth - 6) kiri = px - lb - 16; tip.style.left = Math.max(6, kiri) + 'px';
    };
    ctx.on('mouseover', '.ah-graf rect[data-kj]', function (e, b) { tunjuk(b); });
    ctx.on('click', '.ah-graf rect[data-kj]', function (e, b) { tunjuk(b); });
    ctx.on('mouseout', '.ah-graf [data-svg]', function (e) { var w = e.target.closest('[data-svg]'); if (e.relatedTarget && w.contains(e.relatedTarget)) return; var graf = w.closest('[data-graf]'); $('[data-tip]', graf).hidden = true; var gl = $('[data-garis]', graf); if (gl) gl.style.display = 'none'; });
  },
  /* kurva untuk deret harian [{tanggal, skor, k7, sh, ln, item:{id: 1|0 | %}}] */
  grafikDeret: function (item, kelompok, deret, perItem, nama) {
    var ambil = function (k) { return deret.map(function (x) { return x.kosong || x.n === 0 || x[k] == null ? null : x[k]; }); };
    var itemSeri = function (id) { return deret.map(function (x) { if (x.kosong || !x.item || x.n === 0) return null; var v = x.item[id]; if (v == null) return perItem ? 0 : null; return typeof v === 'object' ? (v.v === 1 ? 100 : v.v === 0 ? 0 : null) : v; }); };
    var gs = [{ kunci: 'ring', judul: 'Ringkasan Semua Aktivitas' + (nama ? ' · ' + nama : ''), sub: 'Skor harian & persentase tiap kelompok kegiatan', g: this.kelompokG('Ringkasan', ['Skor harian'].concat(kelompok.map(function (k) { return k.pendek; })), [ambil('skor'), ambil('k7'), ambil('sh'), ambil('ln')], ['15 kegiatan'].concat(kelompok.map(function (k) { return k.label; }))) }];
    kelompok.forEach(function (k) {
      var it = item.filter(function (x) { return x.g === k.id; });
      gs.push({ kunci: k.id, judul: k.label, sub: perItem ? 'Persentase siswa yang melaksanakan tiap kegiatan' : '100 = dilaksanakan · 0 = tidak dilaksanakan', g: AnakHebat.kelompokG(k.label, it.map(function (x) { return x.label; }), it.map(function (x) { return itemSeri(x.id); }), it.map(function (x) { return x.ket; })) });
    });
    return gs;
  },
  angka: function (v, sat) { return v == null ? '–' : v + (sat || ''); },
  banding: function (a, b) { if (a == null || b == null) return '<span class="tm-arah datar">' + ik('datar', 'k') + ' belum ada pembanding</span>'; var d = a - b; return Math.abs(d) < 1 ? '<span class="tm-arah datar">' + ik('datar', 'k') + ' sama dengan kemarin</span>' : '<span class="tm-arah ' + (d > 0 ? 'naik' : 'turun') + '">' + ik(d > 0 ? 'naik' : 'turun', 'k') + ' ' + (d > 0 ? '+' : '−') + Math.abs(d) + ' dari kemarin</span>'; },

  /* ---------- tampilan siswa / orang tua (juga dipakai pemantau per siswa) ---------- */
  saya: function (ctx, d, pemantau) {
    var self = this, q = ctx.q, h = d.isian, k = d.kemarin, it = d.item, kel = d.kelompok, isi = (h && h.item) || {};
    var jmlG = function (e, g) { if (!e) return null; return it.filter(function (x) { return x.g === g && e.item[x.id] && e.item[x.id].v === 1; }).length; };
    var nG = function (g) { return it.filter(function (x) { return x.g === g; }).length; };
    var pilihAnak = d.anak && d.anak.length > 1 ? '<div class="baris" style="margin-bottom:12px">' + d.anak.map(function (a) { return '<button class="chip' + (a.NIS === d.NIS ? ' on' : '') + '" data-aksi="ah-anak" data-v="' + esc(a.NIS) + '">' + esc(a.nama) + '</button>'; }).join('') + '</div>' : '';
    var kemarinTgl = F.tgl(d.deret.length > 1 ? d.deret[d.deret.length - 2].tanggal : '');
    var pilihTgl = d.bisaIsi || pemantau ? '<div class="tab" style="margin:0">' + (pemantau ? '' : [['', 'Hari ini'], ['kemarin', 'Kemarin']].map(function (x) { var on = x[0] === 'kemarin' ? !d.hariIni : d.hariIni; return '<button type="button" data-aksi="ah-hari" data-v="' + x[0] + '" class="' + (on ? 'on' : '') + '">' + ik('calendar', 'k') + x[1] + '</button>'; }).join('')) + '</div>' : '';
    var tile = function (judul, nilai, sub, warna) { return '<div class="ab-tile ' + (warna || '') + '"><small>' + judul + '</small><b>' + nilai + '</b><div class="mini">' + sub + '</div></div>'; };
    var kepala = pilihAnak + '<section class="kartu ab-panel ah-kepala">' + Absen.kepala('ANAK HEBAT · ' + F.tgl(d.tanggal, true).toUpperCase(), (pemantau ? 'Aktivitas ' : 'Hai, ') + esc(d.nama || '') + (pemantau ? '' : ' 👋'), pilihTgl, esc(d.kelas) + ' · Ceklis kegiatan dari bangun tidur sampai tidur lagi. Tidak dikerjakan? Tulis alasannya dengan jujur.') +
      '<div class="ab-tile4">' + tile('Skor hari ini', self.angka(h && h.skor) + '<i> / 100</i>', self.banding(h && h.skor, k && k.skor), h ? (h.skor >= 80 ? 'hijau' : h.skor >= 60 ? 'emas' : 'merah') : '') +
      tile('7 Kebiasaan', self.angka(jmlG(h, 'k7')) + '<i> / ' + nG('k7') + '</i>', 'kemarin ' + self.angka(jmlG(k, 'k7')) + '/' + nG('k7'), '') +
      tile('Sholat 5 waktu', self.angka(jmlG(h, 'sh')) + '<i> / 5</i>', 'kemarin ' + self.angka(jmlG(k, 'sh')) + '/5', h && jmlG(h, 'sh') === 5 ? 'hijau' : '') +
      tile('Hari beruntun', d.beruntun + '<i> hari</i>', 'mengisi ceklis tanpa putus', d.beruntun >= 7 ? 'hijau' : '') + '</div></section>';
    /* formulir ceklis */
    var bisa = d.bisaIsi && !pemantau;
    var baris = function (x) {
      var v = isi[x.id] || {}, ya = v.v === 1, tidak = v.v === 0;
      return '<div class="ah-item' + (ya ? ' ya' : tidak ? ' tidak' : '') + '" data-item="' + x.id + '"><span class="ah-ikon">' + ik(x.ikon || 'check') + '</span><div class="ah-teks"><b>' + esc(x.label) + '</b>' + (x.ket ? '<small>' + esc(x.ket) + '</small>' : '') + '</div>' +
        (bisa ? '<div class="ah-pilih"><button type="button" class="ah-ya" data-aksi="ah-v" data-id="' + x.id + '" data-v="1" aria-pressed="' + ya + '">' + ik('check', 'k') + ' Sudah</button><button type="button" class="ah-no" data-aksi="ah-v" data-id="' + x.id + '" data-v="0" aria-pressed="' + tidak + '">' + ik('x', 'k') + ' Tidak</button></div>'
          : '<div class="ah-status">' + (ya ? lencana('Sudah', 'hijau') : tidak ? lencana('Tidak', 'merah') : '<span class="redup kecil">belum diisi</span>') + (v.j ? ' <span class="mini redup">' + esc(v.j) + '</span>' : '') + '</div>') +
        (bisa ? '<div class="ah-rinci"><label class="ah-jam">Jam <input type="time" name="j_' + x.id + '" value="' + esc(v.j || '') + '"></label><input class="masukan ah-cat" name="c_' + x.id + '" maxlength="120" placeholder="Catatan (opsional)" value="' + esc(v.c || '') + '"></div>' +
          '<div class="ah-alasan"' + (tidak ? '' : ' hidden') + '><label>Alasan tidak dikerjakan <b style="color:var(--merah)">*</b></label><textarea name="a_' + x.id + '" maxlength="200" rows="2" placeholder="Contoh: sedang sakit / ada acara keluarga">' + esc(v.a || '') + '</textarea></div>'
          : (tidak && v.a ? '<div class="ah-alasan-baca">' + ik('chat', 'k') + ' ' + esc(v.a) + '</div>' : v.c ? '<div class="ah-alasan-baca">' + esc(v.c) + '</div>' : '')) + '</div>';
    };
    var form = '<form id="ah-form" class="ah-form" novalidate>' + (bisa ? '<div class="kartu rapat ah-jamtidur"><label>' + ik('sun', 'k') + ' Jam bangun <input type="time" name="bangun" value="' + esc((h && h.bangun) || '') + '"></label><label>' + ik('moon', 'k') + ' Jam tidur <input type="time" name="tidur" value="' + esc((h && h.tidur) || '') + '"></label><span class="mini redup">Isi bertahap sepanjang hari; tekan Simpan kapan saja.</span></div>' : '') +
      kel.map(function (g) { var xs = it.filter(function (x) { return x.g === g.id; }); return '<section class="kartu ah-kel"><div class="kartu-kepala"><h3>' + ik(g.id === 'sh' ? 'masjid' : g.id === 'k7' ? 'star' : 'heart') + esc(g.label) + '</h3><span class="lencana">' + (jmlG(h, g.id) || 0) + ' / ' + xs.length + '</span></div>' + xs.map(baris).join('') + '</section>'; }).join('') +
      (bisa ? '<div class="ah-simpan"><button class="btn emas" style="min-height:50px;padding:0 28px">' + ik('check') + ' Simpan Ceklis ' + (d.hariIni ? 'Hari Ini' : 'Kemarin') + '</button><span class="mini redup" id="ah-info"></span></div>' : '') + '</form>';
    /* linimasa bangun → tidur */
    var lini = function () {
      if (!h) return '<div style="padding:16px">' + kosong(pemantau ? 'Belum mengisi ceklis pada tanggal ini.' : 'Belum ada ceklis untuk tanggal ini.', 'clock') + '</div>';
      var ev = [], st = function (id) { var v = h.item[id]; return v ? (v.v === 1 ? 'hijau' : 'merah') : 'abu'; };
      if (h.bangun) ev.push({ j: h.bangun, l: 'Bangun tidur', w: h.item.bangun ? st('bangun') : 'emas', ik: 'sun', a: h.item.bangun && h.item.bangun.v === 0 ? h.item.bangun.a : '' });
      it.forEach(function (x) { var v = h.item[x.id]; if (!v || (x.id === 'bangun' && h.bangun) || (x.id === 'tidur' && h.tidur)) return; ev.push({ j: v.j || x.jam, l: x.label, w: v.v === 1 ? 'hijau' : 'merah', ik: x.ikon, a: v.v === 0 ? v.a : v.c, perkiraan: !v.j }); });
      if (h.tidur) ev.push({ j: h.tidur, l: 'Tidur', w: h.item.tidur ? st('tidur') : 'biru', ik: 'moon', a: h.item.tidur && h.item.tidur.v === 0 ? h.item.tidur.a : '' });
      ev.sort(function (a, b) { return a.j < b.j ? -1 : a.j > b.j ? 1 : 0; });
      return '<ol class="ah-lini">' + ev.map(function (e) { return '<li class="' + e.w + '"><time>' + esc(e.j) + (e.perkiraan ? '<small>±</small>' : '') + '</time><span>' + ik(e.ik || 'check', 'k') + '</span><div><b>' + esc(e.l) + '</b>' + (e.a ? '<small>' + esc(e.a) + '</small>' : '') + '</div></li>'; }).join('') + '</ol>';
    };
    var bandingG = function () {
      var baris2 = [['Skor', h && h.skor, k && k.skor]].concat(kel.map(function (g) { return [g.pendek, h && h[g.id], k && k[g.id]]; }));
      return '<div class="ah-banding">' + baris2.map(function (b) { return '<div><span>' + esc(b[0]) + '</span><div class="ah-bar"><i class="kini" style="width:' + (b[1] || 0) + '%"></i></div><b>' + self.angka(b[1], '%') + '</b><div class="ah-bar"><i class="lalu" style="width:' + (b[2] || 0) + '%"></i></div><b class="redup">' + self.angka(b[2], '%') + '</b></div>'; }).join('') +
        '</div>' + Grafik.legenda([{ l: pemantau ? F.tgl(d.tanggal) : (d.hariIni ? 'Hari ini' : F.tgl(d.tanggal)), w: 'var(--hijau)' }, { l: 'Sehari sebelumnya (' + kemarinTgl + ')', w: 'var(--emas, #F2A81D)' }]);
    };
    ctx.el.innerHTML = kepala + '<div class="grid g84" style="margin-top:16px"><div>' + form + '</div><div class="kolom" style="gap:16px;align-content:start">' + kartu('Hari Ini vs Kemarin', bandingG(), { ikon: 'chart' }) + kartu('Linimasa: Bangun → Tidur', lini(), { ikon: 'clock' }) + '</div></div><div id="ah-kurva" style="margin-top:16px"></div>';
    var p = { periode: self.periode(d.deret.map(function (x) { return x.tanggal; })) };
    self.grafik(ctx, $('#ah-kurva', ctx.el), p, self.grafikDeret(it, kel, d.deret, false, ''));
    ctx.aksi('ah-anak', function (x) { Router.ke('anak-hebat', { nis: x.v }); });
    ctx.aksi('ah-hari', function (x) { Router.ke('anak-hebat', Object.assign(q.nis ? { nis: q.nis } : {}, x.v === 'kemarin' ? { tgl: AnakHebat.kemarin() } : {})); });
    if (!bisa) return;
    var frm = $('#ah-form', ctx.el);
    ctx.aksi('ah-v', function (x, b) {
      var row = b.closest('.ah-item'), v = +x.v; row.classList.toggle('ya', v === 1); row.classList.toggle('tidak', v === 0);
      ahSemua('.ah-pilih button', row).forEach(function (t) { t.setAttribute('aria-pressed', String(+t.dataset.v === v)); });
      var al = $('.ah-alasan', row); al.hidden = v !== 0; if (v === 0) $('textarea', al).focus();
      row.dataset.v = v;
    });
    frm.onsubmit = function (e) {
      e.preventDefault();
      var item = {}, kurang = false;
      ahSemua('.ah-item', frm).forEach(function (row) {
        var id = row.dataset.item, v = row.dataset.v != null ? +row.dataset.v : (row.classList.contains('ya') ? 1 : row.classList.contains('tidak') ? 0 : null);
        if (v == null) return;
        var o = { v: v, j: $('[name=j_' + id + ']', row).value, c: $('[name=c_' + id + ']', row).value };
        if (v === 0) { o.a = $('[name=a_' + id + ']', row).value.trim(); var ta = $('[name=a_' + id + ']', row); ta.classList.toggle('salah', o.a.length < 3); if (o.a.length < 3) kurang = kurang || ta; }
        item[id] = o;
      });
      if (kurang) { UI.toast('Kegiatan yang tidak dikerjakan wajib diberi alasan.', 'galat'); kurang.focus(); return; }
      if (!Object.keys(item).length) { UI.toast('Centang minimal satu kegiatan.', 'galat'); return; }
      var data = { item: item, bangun: frm.bangun.value, tidur: frm.tidur.value, tanggal: d.tanggal };
      if (q.nis) data.NIS = q.nis;
      UI.sibuk($('button.emas', frm), TS('anak.simpan', data, ctx)).then(function (r) { UI.toast(r.pesan, 'sukses'); if (window.Suara && Suara.sukses) Suara.sukses(); Router.muatUlang(); }, function (er) {
        if (er.fields) Object.keys(er.fields).forEach(function (k) { var t = $('[name=' + k + ']', frm); if (t) t.classList.add('salah'); });
        UI.galat(er);
      });
    };
  },
  kemarin: function () { var d = new Date(Date.now() + (API.selisih || 0) + 7 * 3600e3 - 864e5); return d.toISOString().slice(0, 10); },

  /* ---------- pemantauan sekolah ---------- */
  alat: function (ctx, t) {
    var q = ctx.q, n = this.hari(q);
    ctx.aksi('tab', function (x) { AnakHebat.ke(q, { tab: x.v === 'sekolah' ? '' : x.v, nis: x.v === 'siswa' ? q.nis : '', tw: '' }); });
    ctx.aksi('ah-rentang', function (x) { AnakHebat.ke(q, { hari: x.v === '14' ? '' : x.v }); });
    return '<div class="ab-tab" style="margin-bottom:16px">' + UI.tab(this.TAB, t) + '</div>' + (t === 'piagam' ? '' :
      '<div class="baris" style="margin:-6px 0 14px"><span class="kecil redup">Rentang kurva:</span>' + [7, 14, 30].map(function (h) { return '<button class="chip' + (h === n ? ' on' : '') + '" data-aksi="ah-rentang" data-v="' + h + '">' + h + ' hari</button>'; }).join('') + '</div>');
  },
  sekolah: function (ctx, d) {
    var self = this, q = ctx.q, r = d.ringkas, p = { periode: self.periode(d.hari) };
    var urut = d.kelas.filter(function (k) { return k.rata != null; }).slice().sort(function (a, b) { return b.rata - a.rata; });
    ctx.el.innerHTML = self.alat(ctx, 'sekolah') + '<section class="kartu ab-panel">' + Absen.kepala('ANAK HEBAT · PANTAUAN SEKOLAH', 'Aktivitas Siswa di Rumah', '<button class="btn kecil" data-aksi="ah-xlsx">' + ik('excel', 'k') + ' Excel</button>', 'Pantauan 7 Kebiasaan Anak Indonesia Hebat, sholat lima waktu, membantu orang tua, mengaji, dan membaca buku · ' + F.tgl(d.dari) + ' – ' + F.tgl(d.sampai)) +
      '<div class="ab-tile4"><div class="ab-tile ' + (r.partisipasi >= 80 ? 'hijau' : r.partisipasi >= 50 ? 'emas' : 'merah') + '"><small>Mengisi ceklis hari ini</small><b>' + r.mengisi + '<i> / ' + d.totalSiswa + '</i></b><div class="mini">partisipasi ' + r.partisipasi + '%</div></div>' +
      '<div class="ab-tile"><small>Skor rata-rata hari ini</small><b>' + self.angka(r.skor) + '<i> / 100</i></b><div class="mini redup">dari siswa yang mengisi</div></div>' +
      '<div class="ab-tile"><small>Sholat 5 waktu hari ini</small><b>' + self.angka(r.sholat, '%') + '</b><div class="mini redup">rata-rata terlaksana</div></div>' +
      '<div class="ab-tile ' + (urut.length ? 'hijau' : '') + '"><small>Kelas teraktif (rata-rata skor)</small><b>' + (urut.length ? esc(urut[0].kelas) + '<i> ' + urut[0].rata + '</i>' : '–') + '</b><div class="mini redup">' + (urut.length > 1 ? 'terendah: ' + esc(urut[urut.length - 1].kelas) + ' (' + urut[urut.length - 1].rata + ')' : '') + '</div></div></div></section>' +
      '<div id="ah-kurva-kelas" style="margin-top:16px"></div><div id="ah-kurva" style="margin-top:0"></div><div id="ah-t-kelas" style="margin-top:16px"></div>';
    var gs = self.grafikDeret(d.item, d.kelompok, d.sekolah, true, 'Seluruh Sekolah');
    gs.unshift({ kunci: 'perkelas', judul: 'Skor Harian per Kelas', sub: 'Tiap kelas satu kurva · bandingkan kelas dari hari ke hari', g: self.kelompokG('Skor per kelas', d.kelas.map(function (k) { return k.kelas; }), d.kelas.map(function (k) { return k.deret.map(function (x) { return x.n ? x.skor : null; }); }), d.kelas.map(function (k) { return k.siswa + ' siswa'; })) });
    self.grafik(ctx, $('#ah-kurva', ctx.el), p, gs);
    Tabel.buat($('#ah-t-kelas', ctx.el), {
      judul: 'Rekap per Kelas · klik untuk melihat setiap anak', ikon: 'users', data: d.kelas, kunci: 'id_kelas', st: ctx.st.ahk = ctx.st.ahk || {}, cari: false, perHalaman: 40, ekspor: { nama: 'Anak Hebat per Kelas ' + d.sampai },
      kolom: [{ k: 'kelas', label: 'Kelas', fmt: function (v) { return '<b>' + esc(v) + '</b>'; } }, { k: 'siswa', label: 'Siswa', angka: true }, { k: 'hariIni', label: 'Mengisi hari ini', angka: true },
        { k: 'partisipasi', label: 'Partisipasi', angka: true, fmt: function (v) { return '<b style="color:' + (v < 50 ? 'var(--merah)' : v < 80 ? '#b7791f' : 'var(--hijau-teks)') + '">' + v + '%</b>'; } },
        { k: 'skor', label: 'Skor hari ini', angka: true, fmt: function (v) { return self.angka(v); } }, { k: 'rata', label: 'Rata-rata ' + d.hari.length + ' hari', angka: true, fmt: function (v) { return v == null ? '–' : '<b>' + v + '</b>'; } }],
      klik: function (r) { AnakHebat.ke(q, { tab: 'kelas', kelas: r.id_kelas }); }
    });
    ctx.aksi('ah-xlsx', function () {
      XLSX.unduh('Anak Hebat ' + d.dari + ' sd ' + d.sampai + '.xlsx', [{ nama: 'Sekolah', baris: [['Tanggal', 'Siswa mengisi', 'Skor', '7 Kebiasaan %', 'Sholat %', 'Aktivitas lain %'].concat(d.item.map(function (x) { return x.label + ' %'; }))].concat(d.sekolah.map(function (x) { return [x.tanggal, x.n, x.skor == null ? '' : x.skor, x.k7 == null ? '' : x.k7, x.sh == null ? '' : x.sh, x.ln == null ? '' : x.ln].concat(d.item.map(function (it) { return x.item ? x.item[it.id] : ''; })); })) },
        { nama: 'Per Kelas', baris: [['Kelas'].concat(d.hari)].concat(d.kelas.map(function (k) { return [k.kelas].concat(k.deret.map(function (x) { return x.n ? x.skor : ''; })); })) }]);
    });
  },
  kelasHal: function (ctx, pt, d) {
    var self = this, q = ctx.q;
    var pilih = '<label class="ks-label">Kelas <select class="ks-pilih" id="ah-kls"><option value="">— Pilih kelas —</option>' + pt.kelas.map(function (k) { return '<option value="' + esc(k.id_kelas) + '"' + (k.id_kelas === q.kelas ? ' selected' : '') + '>' + esc(k.kelas) + ' · ' + k.siswa + ' siswa</option>'; }).join('') + '</select></label>';
    if (!d) {
      ctx.el.innerHTML = self.alat(ctx, 'kelas') + '<section class="kartu ab-panel">' + Absen.kepala('ANAK HEBAT · PER KELAS', 'Pilih Kelas', pilih, 'Lihat aktivitas setiap anak dalam satu kelas.') + '<div class="ah-kelas-grid">' + pt.kelas.map(function (k) { return '<button class="kartu ah-kelas-k" data-aksi="ah-pilih" data-v="' + esc(k.id_kelas) + '"><b>' + esc(k.kelas) + '</b><span>' + k.hariIni + '/' + k.siswa + ' mengisi hari ini</span>' + Grafik.progres(k.partisipasi, k.partisipasi < 50 ? 'merah' : '') + '<small>rata-rata skor ' + self.angka(k.rata) + '</small></button>'; }).join('') + '</div></section>';
      ctx.aksi('ah-pilih', function (x) { AnakHebat.ke(q, { tab: 'kelas', kelas: x.v }); });
      $('#ah-kls', ctx.el).onchange = function (e) { AnakHebat.ke(q, { tab: 'kelas', kelas: e.target.value }); };
      return;
    }
    var k = pt.kelas.filter(function (x) { return x.id_kelas === q.kelas; })[0] || { deret: [] }, isi = d.baris.filter(function (b) { return b.isi; });
    var rata = function (kk) { var a = isi.filter(function (b) { return b[kk] != null; }); return a.length ? Math.round(a.reduce(function (t, b) { return t + b[kk]; }, 0) / a.length) : null; };
    ctx.el.innerHTML = self.alat(ctx, 'kelas') + '<section class="kartu ab-panel">' + Absen.kepala('ANAK HEBAT · KELAS ' + esc(d.kelas).toUpperCase(), 'Aktivitas Setiap Anak', pilih + '<input type="date" class="masukan" id="ah-tgl" value="' + esc(d.tanggal) + '" max="' + F.hariIni() + '" style="width:auto">', d.label + ' · klik nama siswa untuk melihat kurva pribadinya') +
      '<div class="ab-tile4"><div class="ab-tile"><small>Mengisi ceklis</small><b>' + isi.length + '<i> / ' + d.baris.length + '</i></b><div class="mini redup">' + (d.baris.length - isi.length) + ' belum mengisi</div></div><div class="ab-tile"><small>Skor rata-rata</small><b>' + self.angka(rata('skor')) + '</b><div class="mini redup">7 Kebiasaan ' + self.angka(rata('k7'), '%') + '</div></div>' +
      '<div class="ab-tile"><small>Sholat 5 waktu</small><b>' + self.angka(rata('sh'), '%') + '</b><div class="mini redup">aktivitas lain ' + self.angka(rata('ln'), '%') + '</div></div><div class="ab-tile ' + (d.alasan.length ? 'emas' : 'hijau') + '"><small>Kegiatan tidak dikerjakan</small><b>' + d.alasan.length + '</b><div class="mini redup">lihat alasan di bawah</div></div></div></section>' +
      '<div id="ah-t-siswa" style="margin-top:16px"></div><div id="ah-kurva" style="margin-top:16px"></div><div id="ah-t-alasan" style="margin-top:16px"></div>';
    var it = d.item, n = function (b, g) { return it.filter(function (x) { return x.g === g && b.item[x.id] && b.item[x.id].v === 1; }).length; };
    Tabel.buat($('#ah-t-siswa', ctx.el), {
      judul: 'Ceklis Siswa ' + d.kelas + ' · ' + d.label, ikon: 'users', data: d.baris, kunci: 'NIS', st: ctx.st['ahs' + q.kelas] = ctx.st['ahs' + q.kelas] || {}, perHalaman: 50, ekspor: { nama: 'Anak Hebat ' + d.kelas + ' ' + d.tanggal },
      kolom: [{ k: 'nama', label: 'Siswa', fmt: function (v, r) { return '<div class="sel-orang">' + avatar(v) + '<div><b>' + esc(v) + '</b><small>NIS ' + esc(r.NIS) + '</small></div></div>'; } },
        { k: 'skor', label: 'Skor', angka: true, fmt: function (v, r) { return r.isi ? '<b style="color:' + (v >= 80 ? 'var(--hijau-teks)' : v >= 60 ? '#b7791f' : 'var(--merah)') + '">' + v + '</b>' : lencana('Belum isi', 'emas'); }, ekspor: function (r) { return r.isi ? r.skor : 'Belum isi'; } },
        { k: 'k7', label: '7 Kebiasaan', angka: true, fmt: function (v, r) { return r.isi ? n(r, 'k7') + '/7' : '–'; }, ekspor: function (r) { return r.isi ? n(r, 'k7') : ''; } },
        { k: 'sholat', label: 'Sholat', angka: true, fmt: function (v, r) { return r.isi ? '<b>' + v + '</b>/5' : '–'; } },
        { k: 'ln', label: 'Bantu · Ngaji · Baca', fmt: function (v, r) { return r.isi ? ['bantu', 'mengaji', 'baca'].map(function (id) { var x = r.item[id]; return '<span class="ah-titik ' + (x && x.v === 1 ? 'ya' : x && x.v === 0 ? 'tidak' : '') + '" title="' + esc((it.filter(function (z) { return z.id === id; })[0] || {}).label) + '"></span>'; }).join('') : '–'; }, ekspor: function (r) { return r.isi ? n(r, 'ln') + '/3' : ''; } },
        { k: 'bangun', label: 'Bangun' }, { k: 'tidur', label: 'Tidur' }, { k: 'pengisi', label: 'Diisi oleh' }],
      filter: [{ k: 'pengisi', label: 'Diisi oleh' }],
      klik: function (r) { AnakHebat.ke(q, { tab: 'siswa', nis: r.NIS }); }
    });
    self.grafik(ctx, $('#ah-kurva', ctx.el), { periode: self.periode(pt.hari) }, self.grafikDeret(pt.item, pt.kelompok, k.deret, true, 'Kelas ' + d.kelas));
    Tabel.buat($('#ah-t-alasan', ctx.el), {
      judul: 'Alasan Kegiatan Tidak Dikerjakan · ' + d.label, ikon: 'chat', data: d.alasan.map(function (a, i) { a.no = i; return a; }), kunci: 'no', st: ctx.st['aha' + q.kelas] = ctx.st['aha' + q.kelas] || {}, ekspor: { nama: 'Alasan Anak Hebat ' + d.kelas + ' ' + d.tanggal },
      kolom: [{ k: 'nama', label: 'Siswa' }, { k: 'item', label: 'Kegiatan' }, { k: 'alasan', label: 'Alasan' }], filter: [{ k: 'item', label: 'Kegiatan' }]
    });
    $('#ah-kls', ctx.el).onchange = function (e) { AnakHebat.ke(q, { tab: 'kelas', kelas: e.target.value }); };
    $('#ah-tgl', ctx.el).onchange = function (e) { AnakHebat.ke(q, { tab: 'kelas', tgl: e.target.value }); };
  },
  siswaHal: function (ctx, d) {
    var q = ctx.q;
    if (!d) { ctx.el.innerHTML = this.alat(ctx, 'siswa') + '<div class="kartu">' + kosong('Pilih siswa dari tab Per Kelas (klik nama siswa).', 'user') + '<div class="tengah" style="margin-top:12px"><button class="btn emas" data-aksi="tab" data-v="kelas">' + ik('users', 'k') + ' Buka Per Kelas</button></div></div>'; return; }
    this.saya(ctx, d, true);
    ctx.el.insertAdjacentHTML('afterbegin', this.alat(ctx, 'siswa') + '<div style="margin:-4px 0 12px"><button type="button" class="btn kecil hantu" data-aksi="ah-balik">' + ik('arrowL', 'k') + ' Kembali</button> <input type="date" class="masukan" id="ah-tgl" value="' + esc(d.tanggal) + '" max="' + F.hariIni() + '" style="width:auto;margin-left:8px"></div>');
    ctx.aksi('ah-balik', function () { history.back(); });
    $('#ah-tgl', ctx.el).onchange = function (e) { AnakHebat.ke(q, { tab: 'siswa', tgl: e.target.value }); };
  }
};

Router.daftar('anak-hebat', {
  judul: 'Anak Hebat',
  sub: function () { return AnakHebat.pantau() ? 'Pantauan sekolah: 7 Kebiasaan Anak Indonesia Hebat, sholat 5 waktu & aktivitas siswa di rumah' : '7 Kebiasaan Anak Indonesia Hebat · sholat 5 waktu · bantu orang tua · mengaji · membaca buku'; },
  muat: function (q) {
    if (!Sesi.me) return [];
    var hari = AnakHebat.hari(q);
    if (!AnakHebat.pantau()) { var p = {}; if (q.nis) p.NIS = q.nis; if (q.tgl) p.tanggal = q.tgl; return [['anak.saya', p]]; }
    if (AnakHebat.tab(q) === 'piagam') return [['anak.nilai', q.tw ? { tw: q.tw } : {}]];
    var t = AnakHebat.tab(q), pt = ['anak.pantau', hari === 14 ? {} : { hari: hari }];
    if (t === 'kelas') return q.kelas ? [pt, ['anak.kelas', q.tgl ? { kelas: q.kelas, tanggal: q.tgl } : { kelas: q.kelas }]] : [pt];
    if (t === 'siswa') { if (!q.nis) return []; var s = { NIS: q.nis, hari: hari }; if (q.tgl) s.tanggal = q.tgl; return [['anak.siswa', s]]; }
    return [pt];
  },
  render: function (ctx) {
    return muatData(ctx).then(function (h) {
      if (ctx.basi()) return;
      if (!AnakHebat.pantau()) return AnakHebat.saya(ctx, h[0], false);
      var t = AnakHebat.tab(ctx.q);
      if (t === 'kelas') return AnakHebat.kelasHal(ctx, h[0], h[1]);
      if (t === 'siswa') return AnakHebat.siswaHal(ctx, h[0]);
      if (t === 'piagam') return Piagam.hal(ctx, h[0]);
      AnakHebat.sekolah(ctx, h[0]);
    });
  }
});

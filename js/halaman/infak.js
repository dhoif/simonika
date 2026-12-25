/* =====================================================================
 * SIMONIKA — Infak & Pembayaran (pola gas-tagihan-pembayaran)
 * Orang tua: lihat tagihan → 1 bukti untuk banyak tagihan → kwitansi ber-QR
 * TU/Bendahara: terbit multi-bulan, antrean verifikasi per bukti, potongan,
 * pengingat H-3/H-0, bayar tunai di sekolah.
 * ===================================================================== */
var Infak = {
  warna: function (s) { return s === 'Lunas' ? 'hijau' : s === 'Gratis' ? 'biru' : s === 'Terlambat' ? 'merah' : s === 'Menunggu Verifikasi' || s === 'Menunggu' ? 'emas' : s === 'Ditolak' ? 'merah' : ''; },
  bisaBayar: function (t) { return t.status === 'Belum Bayar' || t.status === 'Terlambat'; },
  terbilang: function (n) {
    n = Math.floor(Math.abs(+n || 0));
    var s = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
    var f = function (x) {
      if (x < 12) return s[x]; if (x < 20) return f(x - 10) + ' belas'; if (x < 100) return f(Math.floor(x / 10)) + ' puluh ' + f(x % 10);
      if (x < 200) return 'seratus ' + f(x - 100); if (x < 1000) return f(Math.floor(x / 100)) + ' ratus ' + f(x % 100);
      if (x < 2000) return 'seribu ' + f(x - 1000); if (x < 1e6) return f(Math.floor(x / 1000)) + ' ribu ' + f(x % 1000);
      if (x < 1e9) return f(Math.floor(x / 1e6)) + ' juta ' + f(x % 1e6); return f(Math.floor(x / 1e9)) + ' miliar ' + f(x % 1e9);
    };
    var h = n ? f(n).replace(/\s+/g, ' ').trim() : 'nol'; return h.charAt(0).toUpperCase() + h.slice(1) + ' rupiah';
  },
  /* kwitansi di peramban (0 kuota Drive) — cetak / simpan PDF dari dialog cetak */
  kwitansi: function (o) {
    Q('infak.kwitansi', o).then(function (k) {
      var url = appUrl() + '#/verifikasi?kw=' + k.kode, p = k.profil || {};
      var baris = function (a, b) { return '<div>' + a + '</div><div>:</div><div>' + b + '</div>'; }, sk = Cetak.sekolah(p);
      var html = Cetak.kop(p) + Cetak.judul('KWITANSI PEMBAYARAN', k.no_kwitansi) +
        '<div class="dok-isian" style="margin-left:0">' + baris('Telah terima dari', '<b>' + esc(k.pembayar || '-') + '</b>') + baris('Untuk siswa', esc(k.siswa.nama) + ' (NIS ' + esc(k.siswa.NIS) + ', ' + esc(k.siswa.kelas) + ')') +
        baris('Metode', esc(k.metode || '-')) + baris('Tanggal verifikasi', F.tgl(k.tanggal, true)) + baris('Terbilang', '<i>' + esc(Infak.terbilang(k.total)) + '</i>') + '</div>' +
        '<table><thead><tr><th style="width:28px">No</th><th>Pembayaran</th><th class="kanan" style="width:130px">Jumlah</th></tr></thead><tbody>' + k.item.map(function (x, i) { return '<tr><td class="tengah">' + (i + 1) + '</td><td>' + esc(x.nama) + '</td><td class="kanan">' + F.rp(x.jumlah) + '</td></tr>'; }).join('') +
        (k.lebih ? '<tr><td></td><td>Kelebihan bayar (dicatat)</td><td class="kanan">' + F.rp(k.lebih) + '</td></tr>' : '') + '<tr><td></td><td><b>TOTAL</b></td><td class="kanan"><b>' + F.rp(k.total) + '</b></td></tr></tbody></table>' +
        Cetak.ttd({ tanggal: k.tanggal, tempat: sk.kota, baris: [{ blok: [{ jabatan: 'Bendahara / Tata Usaha', nama: k.verifikator || '' }], rata: 'kanan' }] }) +
        Cetak.verif(url, '<b>Kwitansi elektronik — sah tanpa tanda tangan basah.</b><br>Pindai QR untuk memeriksa keaslian kwitansi.<br>Kode: <span style="font-family:monospace">' + esc(k.kode) + '</span>') +
        '<p class="mini" style="margin-top:6mm">Jazakumullah khairan katsiran. Semoga Allah membalas infak Bapak/Ibu dengan keberkahan.</p>';
      Cetak.buka('Kwitansi ' + k.no_kwitansi, html);
    }, UI.galat);
  },
  /* form bayar: 1 bukti untuk banyak tagihan (satu siswa) */
  formBayar: function (ctx, tag, kelola, rekening) {
    var total = tag.reduce(function (a, t) { return a + (+t.jumlah || 0); }, 0);
    UI.formModal({ judul: kelola ? 'Catat Pembayaran di Sekolah' : 'Bayar ' + (Sesi.setting('INFAK_LABEL', 'Infak')), tombol: kelola ? 'Simpan & Terbitkan Kwitansi' : 'Kirim Bukti Pembayaran', sukses: false, lebar: 'lebar',
      nilai: { metode: kelola ? 'Tunai' : 'Transfer', tanggal_bayar: F.hariIni(), jumlah: total },
      atas: '<div class="kartu" style="margin-bottom:14px;background:var(--hijau-lembut)"><div class="baris antara"><b>' + esc(tag[0]._nama || '') + '</b><span class="mini redup">' + tag.length + ' tagihan</span></div>' +
        tag.map(function (t) { return '<div class="baris antara kecil" style="padding:4px 0;border-bottom:1px dashed var(--garis)"><span>' + esc(t.nama_tagihan) + ' ' + lencana(t.status, Infak.warna(t.status)) + '</span><b>' + F.rp(t.jumlah) + '</b></div>'; }).join('') +
        '<div class="baris antara" style="margin-top:8px"><b>Total</b><b style="font-size:18px">' + F.rp(total) + '</b></div></div>' +
        (!kelola && rekening ? '<div class="info" style="margin-bottom:12px">' + ik('wallet') + '<span>Transfer ke <b>' + esc(rekening) + '</b>, lalu unggah foto bukti transfer. Satu bukti boleh untuk beberapa bulan sekaligus.</span></div>' : ''),
      bidang: [{ k: 'metode', label: 'Metode', tipe: 'pilih', kosong: false, opsi: kelola ? ['Tunai', 'Transfer', 'QRIS'] : ['Transfer', 'QRIS', 'Setor tunai via wali kelas'] }, { k: 'tanggal_bayar', label: 'Tanggal bayar', tipe: 'tanggal', wajib: true },
        { k: 'jumlah', label: 'Jumlah dibayar (Rp)', tipe: 'angka', wajib: true, min: total, bantu: 'Kelebihan bayar dicatat pada tagihan terakhir' }, { k: 'no_referensi', label: 'No. referensi / berita transfer', ph: 'opsional' },
        { k: '_berkas', label: kelola ? 'Bukti (opsional)' : 'Foto bukti transfer', tipe: 'berkas', terima: 'image/*,application/pdf', ph: 'Foto/tangkapan layar bukti, maks. 8 MB', wajib: !kelola }, { k: 'catatan', label: 'Catatan', tipe: 'area', baris: 2 }],
      simpan: function (d) {
        if (!kelola && !d._berkas) throw new ApiError('VALIDATION', 'Unggah foto bukti transfer.', { _berkas: 'Wajib' });
        return TS('infak.bayar', Object.assign({ ids: tag.map(function (t) { return t.id; }) }, d, kelola ? { langsungVerifikasi: true } : {}), ctx);
      },
      setelah: function (h) {
        Router.muatUlang();
        if (h.no_kwitansi) Infak.hasilKwitansi(h.no_kwitansi);
        else UI.toast(h.pesan || 'Bukti terkirim. Menunggu verifikasi bendahara.', 'sukses');
      } });
  },
  /* terbitkan tagihan: bulanan (banyak bulan sekali klik) atau sekali bayar */
  formTerbit: function (ctx) {
    Q('res.list', { r: 'kelas' }).then(function (kelas) {
      var b0 = F.hariIni().slice(0, 7), bulan = [];
      for (var i = -1; i < 12; i++) { var d = new Date(+b0.slice(0, 4), +b0.slice(5, 7) - 1 + i, 1), v = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2); bulan.push(v); }
      var html = '<label class="lbl-bidang">Bulan <span class="mini redup">(pilih beberapa — tetap 1 tagihan per bulan, ortu bebas mencicil)</span></label><div class="baris" id="tb-bulan" style="margin-top:6px">' + bulan.map(function (v, j) { return '<label class="chip' + (j === 1 ? ' on' : '') + '"><input type="checkbox" data-per="' + v + '"' + (j === 1 ? ' checked' : '') + ' style="display:none">' + esc(F.bulan(v)) + '</label>'; }).join('') + '</div>';
      var m0, payload = function (d) { var p = { jenis: d.jenis, jumlah: d.jumlah, kelas: d.kelas || '', keterangan: d.keterangan }; if (d.jenis === 'Sekali') { p.kode = d.kode; p.nama = d.nama; p.jatuh_tempo = d.jatuh_tempo; } else p.periode = $$('[data-per]:checked', m0.el).map(function (c) { return c.dataset.per; }); return p; };
      UI.formModal({ judul: 'Terbitkan Tagihan', tombol: 'Pratinjau', sukses: false, lebar: 'lebar', nilai: { jenis: 'Bulanan', jumlah: Sesi.setting('INFAK_NOMINAL', 150000) },
        atas: '<div class="info" style="margin-bottom:12px">' + ik('info') + '<span>Potongan/beasiswa diterapkan otomatis saat terbit. Tagihan yang sudah ada dilewati (aman diulang). Orang tua menerima 1 notifikasi WA berisi semua bulan.</span></div>',
        bidang: [{ k: 'jenis', label: 'Jenis tagihan', tipe: 'pilih', kosong: false, opsi: [['Bulanan', Sesi.setting('INFAK_LABEL', 'Infak') + ' bulanan'], ['Sekali', 'Sekali bayar (kegiatan/uang pangkal)']] },
          { k: 'kelas', label: 'Sasaran', tipe: 'pilih', kosong: 'Semua siswa aktif', opsi: opsiDari(kelas, 'id', 'nama') },
          { k: '_bulan', tipe: 'html', html: html }, { k: 'kode', label: 'Kode tagihan', ph: 'mis. PESANTREN-KILAT-2026' }, { k: 'nama', label: 'Nama tagihan', ph: 'mis. Pesantren Kilat Ramadhan' }, { k: 'jatuh_tempo', label: 'Jatuh tempo', tipe: 'tanggal' },
          { k: 'jumlah', label: 'Nominal per siswa (Rp)', tipe: 'angka', wajib: true, min: 0 }, { k: 'keterangan', label: 'Keterangan', penuh: true }],
        saatBuka: function (m, frm) {
          m0 = m;
          var atur = function () { var sekali = $('[name="jenis"]', frm).value === 'Sekali'; ['kode', 'nama', 'jatuh_tempo'].forEach(function (k) { $('[data-k="' + k + '"]', frm).style.display = sekali ? '' : 'none'; }); $('#tb-bulan', frm).parentNode.style.display = sekali ? 'none' : ''; };
          $('[name="jenis"]', frm).addEventListener('change', atur); atur();
          $('#tb-bulan', frm).addEventListener('change', function (e) { var c = e.target.closest('[data-per]'); if (c) c.parentNode.classList.toggle('on', c.checked); });
        },
        simpan: function (d) {
          var p = payload(d);
          return API.panggil('infak.pratinjau', p).then(function (r) {
            if (!r.jumlah) throw new ApiError('VALIDATION', 'Tidak ada tagihan baru — ' + r.lewati + ' sudah terbit sebelumnya.');
            var mk = UI.modal({ judul: 'Pratinjau Penerbitan', lebar: 'lebar',
              isi: '<div class="grid g3" style="margin-bottom:14px">' + kpi({ t: 'Tagihan baru', n: r.jumlah, k: r.siswa + ' siswa', ikon: 'receipt' }) + kpi({ t: 'Total nominal', n: F.rp(r.total), ikon: 'wallet', warna: 'emas' }) + kpi({ t: 'Dengan potongan', n: r.potongan, k: r.lewati + ' dilewati (sudah ada)', ikon: 'heart', warna: 'biru' }) + '</div>' +
                '<table class="t"><thead><tr><th>Siswa</th><th>Tagihan</th><th class="kanan">Nominal</th><th>Jatuh tempo</th></tr></thead><tbody>' + r.contoh.map(function (x) { return '<tr><td>' + esc(x._nama) + '</td><td>' + esc(x.nama_tagihan) + '</td><td class="kanan">' + F.rp(x.jumlah) + (x.potongan ? ' <span class="mini redup">(−' + F.rp(x.potongan) + ')</span>' : '') + '</td><td>' + F.tgl(x.jatuh_tempo) + '</td></tr>'; }).join('') + '</tbody></table>' + (r.jumlah > r.contoh.length ? '<div class="mini redup">… dan ' + (r.jumlah - r.contoh.length) + ' lainnya</div>' : ''),
              kaki: '<button class="btn" data-tutup>Kembali</button><button class="btn emas" id="tb-ok">' + ik('send') + ' Terbitkan ' + r.jumlah + ' Tagihan</button>' });
            $('#tb-ok', mk.el).onclick = function () { UI.sibuk(this, TS('infak.terbit', p, ctx)).then(function (h) { mk.tutup(); m.tutup(); UI.toast(h.pesan, 'sukses'); Router.muatUlang(); }, UI.galat); };
            return false;
          });
        } });
    }, UI.galat);
  },
  /* v1.6: pesan WA kwitansi / penolakan */
  pesanWA: function (g, url) {
    return "Assalamu'alaikum Bapak/Ibu " + (g.ortu || g.pembayar || '') + ',\n\nPembayaran untuk *' + g.nama + '* (' + (g.kelas || '') + ') telah *DITERIMA*.\nNo. kwitansi: *' + g.no_kwitansi + '*\nRincian: ' + (g.item || []).join(', ') + '\nJumlah: *' + F.rp(g.dibayar) + '*\n\nCek keaslian & cetak kwitansi:\n' + url + '\n\nJazakumullah khairan katsiran.\n— Tata Usaha ' + Sesi.setting('NAMA_SEKOLAH', '');
  },
  pesanTolak: function (g) {
    return "Assalamu'alaikum Bapak/Ibu " + (g.ortu || g.pembayar || '') + ',\n\nMohon maaf, bukti pembayaran ' + F.rp(g.dibayar) + ' untuk *' + g.nama + '* (' + (g.item || []).join(', ') + ') *belum dapat kami terima*.\nRespon TU: ' + (g.catatan || '-') + '\n\nSilakan unggah ulang bukti melalui aplikasi: ' + appUrl() + '#/infak\n— Tata Usaha ' + Sesi.setting('NAMA_SEKOLAH', '');
  },
  /* kwitansi baru terbit → ringkasan + cetak + kirim WA */
  hasilKwitansi: function (no, o) {
    o = o || {};
    if (!no) return;
    return API.panggil('kwitansi.cek', { nomor: no }).then(function (g) {
      if (!g.valid) return UI.toast('Kwitansi ' + no + ' tidak ditemukan.', 'galat');
      var url = appUrl() + '#/verifikasi?kw=' + g.kode, wa = g.hp ? waLink(g.hp, Infak.pesanWA(g, url)) : '';
      var m = UI.modal({ judul: 'Kwitansi Terbit', isi: '<div class="kw-terbit">' + ik('checkCircle') + '<div><small>Nomor seri kwitansi</small><b class="mono">' + esc(g.no_kwitansi) + '</b><span class="mini">' + esc(F.tgl(String(g.pada || '').slice(0, 10) || F.hariIni(), true)) + '</span></div></div>' +
        '<table class="t kw-rinci"><tr><td class="redup">Siswa</td><td><b>' + esc(g.nama) + '</b> · ' + esc(g.kelas) + '</td></tr><tr><td class="redup">Pembayaran</td><td>' + g.item.map(esc).join('<br>') + '</td></tr>' +
        '<tr><td class="redup">Jumlah</td><td><b>' + F.rp(g.dibayar) + '</b><div class="mini redup"><i>' + esc(Infak.terbilang(g.dibayar)) + '</i></div></td></tr><tr><td class="redup">Metode</td><td>' + esc(g.metode) + (g.pembayar ? ' · ' + esc(g.pembayar) : '') + '</td></tr>' +
        (o.kembali > 0 ? '<tr><td class="redup">Kembalian</td><td><b>' + F.rp(o.kembali) + '</b></td></tr>' : '') + '</table>' +
        (g.hp ? '<p class="mini redup" style="margin:10px 0 0">' + ik('whatsapp', 'k') + ' Notifikasi otomatis juga masuk antrean WA (bila gateway WA aktif). Tombol <b>Kirim ke WA</b> membuka WhatsApp ke ' + esc(g.ortu || 'orang tua') + ' (' + esc(g.hp) + ').</p>' : '<div class="info emas" style="margin-top:10px">' + ik('alert') + '<span>Nomor WA orang tua belum tercatat di Data Siswa.</span></div>'),
        kaki: '<button class="btn" id="kw-salin">' + ik('salin', 'k') + ' Salin No.</button>' + (wa ? '<a class="btn hijau" target="_blank" rel="noopener" href="' + esc(wa) + '">' + ik('whatsapp', 'k') + ' Kirim ke WA</a>' : '') + '<button class="btn emas" id="kw-cetak">' + ik('print', 'k') + ' Cetak Kwitansi</button>' });
      $('#kw-salin', m.el).onclick = function () { salinTeks(g.no_kwitansi); };
      $('#kw-cetak', m.el).onclick = function () { Infak.kwitansi({ no_kwitansi: g.no_kwitansi }); };
    }, UI.galat);
  },
  /* cek nomor seri kwitansi (petugas) */
  cekKwitansi: function () {
    var m = UI.modal({ judul: 'Cek Nomor Seri Kwitansi', isi: '<p class="kecil redup" style="margin-top:0">Masukkan nomor seri (mis. <span class="mono">KW-2026-000123</span>) atau tempel kode/tautan dari QR kwitansi untuk memastikan kwitansi asli & tercatat di sistem.</p>' +
      '<form class="baris kw-form" id="kw-f"><input id="kw-no" class="isi-lebar" placeholder="KW-2026-000123" autocomplete="off" spellcheck="false" aria-label="Nomor seri kwitansi"><button class="btn emas" type="submit">' + ik('search', 'k') + ' Cek</button></form><div id="kw-hasil" style="margin-top:14px"></div>' });
    var h = $('#kw-hasil', m.el);
    $('#kw-f', m.el).onsubmit = function (e) {
      e.preventDefault(); var v = $('#kw-no', m.el).value.trim(); if (!v) return;
      h.innerHTML = '<div class="mini redup">Memeriksa…</div>';
      API.panggil('kwitansi.cek', { nomor: v }).then(function (g) {
        if (!g.valid) { h.innerHTML = '<div class="kw-hasil galat">' + ik('xCircle') + '<div><b>' + esc(g.no_kwitansi) + ' tidak terdaftar</b><p>Nomor seri tidak ditemukan di sistem. Kwitansi kemungkinan palsu atau salah ketik.</p></div></div>'; return; }
        var palsu = g.cocokKode === false;
        h.innerHTML = '<div class="kw-hasil ' + (palsu ? 'galat' : 'ok') + '">' + ik(palsu ? 'alert' : 'shieldCheck') + '<div class="isi-lebar"><b>' + (palsu ? 'Nomor terdaftar, tetapi kode QR TIDAK cocok' : 'Kwitansi ASLI & tercatat') + '</b>' + (g.cocokKode ? ' <span class="lencana hijau kecil">kode QR cocok</span>' : '') +
          '<table class="t" style="margin-top:8px"><tr><td class="redup">No. kwitansi</td><td class="mono">' + esc(g.no_kwitansi) + '</td></tr><tr><td class="redup">Siswa</td><td>' + esc(g.nama) + ' · ' + esc(g.kelas) + '</td></tr><tr><td class="redup">Pembayaran</td><td>' + g.item.map(esc).join('<br>') + '</td></tr>' +
          '<tr><td class="redup">Jumlah</td><td><b>' + F.rp(g.dibayar) + '</b></td></tr><tr><td class="redup">Status</td><td>' + lencana(g.status === 'Terverifikasi' ? 'Lunas' : g.status, Infak.warna(g.status === 'Terverifikasi' ? 'Lunas' : g.status)) + ' · ' + esc(F.tgl(String(g.pada || '').slice(0, 10))) + ' · ' + esc(g.oleh || '') + '</td></tr></table>' +
          '<div class="baris" style="margin-top:10px"><button class="btn kecil" id="kw-c2">' + ik('print', 'k') + ' Cetak ulang</button>' + (g.hp ? '<a class="btn kecil hijau" target="_blank" rel="noopener" href="' + esc(waLink(g.hp, Infak.pesanWA(g, appUrl() + '#/verifikasi?kw=' + g.kode))) + '">' + ik('whatsapp', 'k') + ' Kirim ke WA</a>' : '') + '</div></div></div>';
        $('#kw-c2', m.el).onclick = function () { Infak.kwitansi({ no_kwitansi: g.no_kwitansi }); };
      }, function (er) { h.innerHTML = '<div class="info merah">' + ik('alert') + '<span>' + esc(er.message) + '</span></div>'; });
    };
    setTimeout(function () { var i = $('#kw-no', m.el); if (i) i.focus(); }, 60);
  },
  pengingat: function (ctx, b) {
    UI.sibuk(b, T('infak.reminder', { pratinjau: true })).then(function (r) {
      UI.konfirmasi('Pengingat jatuh tempo <b>H-3 & H-0</b> yang belum pernah dikirim: <b>' + r.pengingat + '</b> tagihan. ' + r.terlambat + ' tagihan lewat jatuh tempo ditandai Terlambat.<br><span class="mini redup">Pengingat juga dikirim otomatis setiap pagi oleh pemicu server.</span>', { judul: 'Kirim Pengingat WA', ok: 'Kirim ke antrean' }).then(function (y) {
        if (y) TS('infak.reminder', {}, ctx).then(function (h) { UI.toast(h.pesan, 'sukses'); Router.muatUlang(); }, UI.galat);
      });
    }, UI.galat);
  }
};

/* v1.6: sub-menu Jenis Pembayaran · Daftar Tagihan · Pembayaran Mandiri · Konfirmasi · Potongan */
var KATEGORI_BAYAR = ['Infak & SPP', 'Seragam', 'Atribut Sekolah', 'Buku & LKS', 'Kegiatan', 'Administrasi', 'Lainnya'];
var IKON_KAT = { 'Infak & SPP': 'heart', Seragam: 'user', 'Atribut Sekolah': 'award', 'Buku & LKS': 'book', Kegiatan: 'calendar', Administrasi: 'file', Lainnya: 'layers' };
function infakTab(q) {
  var staf = !Sesi.punya('OT SW'), t = q.tab === 'antrean' ? 'konfirmasi' : (q.tab || 'tagihan');
  if (t === 'mandiri' && staf && !Sesi.punya('SA TU')) t = 'tagihan';
  return (staf ? ['jenis', 'tagihan', 'mandiri', 'konfirmasi', 'potongan'] : ['tagihan', 'mandiri']).indexOf(t) >= 0 ? t : 'tagihan';
}
Router.daftar('infak', {
  judul: 'Infak & Pembayaran', kerangka: 'tabel',
  sub: function (q) { return Sesi.punya('OT SW') ? 'Tagihan · pembayaran mandiri (seragam, buku, kegiatan) · kwitansi ber-QR' : 'Jenis pembayaran · daftar tagihan · pembayaran mandiri · konfirmasi transfer · kwitansi bernomor seri'; },
  muat: function (q) {
    var t = infakTab(q), k = ['infak.konfirmasi', {}];
    if (Sesi.punya('OT SW')) return t === 'mandiri' ? [['infak.saya', {}], ['res.list', { r: 'jenis-bayar' }]] : [['infak.saya', {}]];
    if (t === 'jenis') return [['res.list', { r: 'jenis-bayar' }], k];
    if (t === 'mandiri') return [['res.list', { r: 'jenis-bayar' }], ['infak.list', {}], ['res.list', { r: 'siswa' }], k];
    if (t === 'konfirmasi') return [k];
    if (t === 'potongan') return [['res.list', { r: 'potongan' }], k].concat(Sesi.punya('SA TU') ? [['res.list', { r: 'siswa' }]] : []);
    return [['infak.list', {}], k];
  },
  render: function (ctx) {
    return muatData(ctx).then(function (h) {
      if (ctx.basi()) return;
      var tab = infakTab(ctx.q), kelola = Sesi.punya('SA TU');
      if (Sesi.punya('OT SW')) {
        var headO = '<div class="ab-tab">' + UI.tab([['tagihan', 'Tagihan & Riwayat', 'receipt'], ['mandiri', 'Pembayaran Mandiri', 'wallet']], tab) + '</div>';
        ctx.aksi('tab', function (d) { var q = d.v === 'tagihan' ? {} : { tab: d.v }; if (ctx.q.NIS) q.NIS = ctx.q.NIS; Router.ke('infak', q); });
        return tab === 'mandiri' ? InfakMandiri(ctx, headO, { jenis: h[1], saya: h[0] }) : InfakOrtu(ctx, h[0], headO);
      }
      ctx.aksi('tab', function (d) { Router.ke('infak', d.v === 'tagihan' ? {} : { tab: d.v }); });
      var konf = h.filter(function (x) { return x && x.menunggu; })[0] || { menunggu: [], riwayat: [] }, nK = konf.menunggu.length;
      var head = UI.tab([['jenis', 'Jenis Pembayaran', 'layers'], ['tagihan', 'Daftar Tagihan', 'receipt'], kelola ? ['mandiri', 'Pembayaran Mandiri', 'wallet'] : null, ['konfirmasi', 'Konfirmasi', 'checkCircle', nK || null, 'emas'], ['potongan', 'Potongan & Beasiswa', 'heart']].filter(Boolean), tab);
      if (tab === 'jenis') return InfakJenis(ctx, head, h[0]);
      if (tab === 'mandiri') return InfakMandiri(ctx, head, { jenis: h[0], tagihan: h[1].rows, siswa: h[2], kasir: true });
      if (tab === 'konfirmasi') return InfakKonfirmasi(ctx, head, konf, kelola);
      if (tab === 'potongan') return InfakPotongan(ctx, head, h[0], h[2] || [], kelola);
      var d = h[0], st = d.stat, persen = st.nominal ? Math.round(st.terkumpul / st.nominal * 100) : 0, perKode = {}, perKelas = {};
      d.rows.forEach(function (t) {
        if (t.status === 'Gratis') return;
        var a = perKode[t.kode_tagihan] = perKode[t.kode_tagihan] || { n: 0, l: 0, nama: t.nama_tagihan }; a.n++; if (t.status === 'Lunas') a.l++;
        var b = perKelas[t._kelas] = perKelas[t._kelas] || { n: 0, tung: 0 }; if (t.status === 'Belum Bayar' || t.status === 'Terlambat') b.tung += +t.jumlah || 0;
      });
      var kodeAkhir = Object.keys(perKode).filter(function (k) { return !/^BL-/.test(k); }).sort().slice(-6);
      ctx.el.innerHTML = head + '<div class="grid g4" style="margin:16px 0 18px">' + kpi({ t: 'Terkumpul', n: F.rpSingkat(st.terkumpul), k: F.rp(st.terkumpul) + ' · ' + persen + '% dari ' + F.rpSingkat(st.nominal), ikon: 'wallet' }) +
        kpi({ t: 'Lunas', n: F.angka(st.lunas), k: 'dari ' + F.angka(st.jumlah) + ' tagihan', ikon: 'checkCircle', warna: 'biru' }) + kpi({ t: 'Belum Bayar', n: F.angka(st.belum), k: st.terlambat + ' lewat jatuh tempo', ikon: 'alert', warna: 'merah' }) +
        kpi({ t: 'Menunggu Konfirmasi', n: nK, k: 'bukti transfer', ikon: 'clock', warna: 'emas', href: '#/infak?tab=konfirmasi' }) + '</div>' +
        '<div class="grid g2 tumpuk" style="margin-bottom:18px">' + kartu('Persentase Lunas per Tagihan', kodeAkhir.length ? Grafik.batang(kodeAkhir.map(function (k) { return { l: k.length === 7 ? F.bulan(k).slice(0, 3) : k.slice(0, 8), v: Math.round(perKode[k].l / perKode[k].n * 100) }; }), { maks: 100, fmt: function (v) { return v + '%'; } }) : kosong('Belum ada tagihan.', 'receipt'), { ikon: 'chart' }) +
        kartu('Tunggakan per Kelas', Object.keys(perKelas).some(function (k) { return perKelas[k].tung; }) ? Grafik.horizontal(Object.keys(perKelas).sort().map(function (k) { return { l: k, v: perKelas[k].tung }; }).filter(function (x) { return x.v; }), { fmt: function (v) { return F.rp(v); }, warna: 'var(--merah)' }) : kosong('Tidak ada tunggakan. Alhamdulillah!', 'checkCircle'), { ikon: 'layers' }) + '</div><div id="t-tgh"></div>';
      var t = Tabel.buat($('#t-tgh', ctx.el), {
        judul: 'Daftar Tagihan', ikon: 'receipt', data: d.rows.map(function (r) { r._sumber = /^BL-/.test(r.kode_tagihan) ? 'Pembelian' : r.jenis === 'Bulanan' ? 'Bulanan' : 'Sekali bayar'; return r; }), st: ctx.st.tgh = ctx.st.tgh || {}, pilih: kelola, cari: 'Cari nama siswa / NIS…', cariJuga: ['NIS', 'kode_tagihan'], urutAwal: ['jatuh_tempo', -1],
        ekspor: { nama: 'Tagihan ' + Sesi.setting('INFAK_LABEL', 'Infak'), sub: 'Rekap tagihan' },
        kolom: [{ k: '_nama', label: 'Siswa', fmt: function (v, r) { return selSiswa(v, r); } }, { k: '_kelas', label: 'Kelas' }, { k: 'nama_tagihan', label: 'Tagihan', fmt: function (v, r) { return esc(v) + '<div class="mini redup">' + esc(r._sumber) + (r._sumber === 'Pembelian' ? ' · ' + esc(r.kode_tagihan) : '') + '</div>'; } },
          { k: 'jatuh_tempo', label: 'Jatuh Tempo', fmt: function (v) { return F.tgl(v); } },
          { k: 'jumlah', label: 'Nominal', angka: true, fmt: function (v, r) { return '<b>' + F.rp(v) + '</b>' + (+r.potongan ? '<div class="mini redup" title="' + esc(r.alasan_potongan) + '">potongan ' + F.rp(r.potongan) + '</div>' : ''); } },
          { k: 'status', label: 'Status', fmt: function (v, r) { return lencana(v, Infak.warna(v)) + (r.tanggal_lunas ? '<div class="mini redup">' + F.tgl(r.tanggal_lunas) + '</div>' : ''); } }],
        filter: [{ k: '_sumber', label: 'Jenis' }, { k: 'nama_tagihan', label: 'Tagihan' }, { k: '_kelas', label: 'Kelas' }, { k: 'status', label: 'Status' }],
        alat: kelola ? '<button class="btn kecil" data-aksi="bayar-tunai">' + ik('wallet', 'k') + ' Catat bayar (terpilih)</button><button class="btn kecil" data-aksi="pengingat">' + ik('bell', 'k') + ' Pengingat WA</button><button class="btn emas kecil" data-aksi="terbit">' + ik('plus', 'k') + ' Terbitkan Tagihan</button>' : '',
        aksi: function (r) {
          return (r.status === 'Lunas' ? '<button class="tbl-ikon" title="Kwitansi" data-kw="' + esc(r.id) + '">' + ik('print') + '</button>' : '') +
            (kelola && Infak.bisaBayar(r) ? '<button class="tbl-ikon" title="Catat bayar" data-bayar="' + esc(r.id) + '">' + ik('wallet') + '</button><button class="tbl-ikon" title="Ubah nominal" data-nominal="' + esc(r.id) + '">' + ik('edit') + '</button>' : '') +
            (kelola && (Infak.bisaBayar(r) || r.status === 'Gratis') ? '<button class="tbl-ikon" title="Batalkan tagihan" style="color:var(--merah)" data-batal="' + esc(r.id) + '">' + ik('trash') + '</button>' : '');
        },
        kosong: 'Belum ada tagihan. Klik "Terbitkan Tagihan".', ikonKosong: 'receipt'
      });
      var cari = function (id) { return d.rows.find(function (x) { return x.id === id; }); };
      ctx.aksi('terbit', function () { Infak.formTerbit(ctx); });
      ctx.aksi('pengingat', function (x, b) { Infak.pengingat(ctx, b); });
      ctx.aksi('bayar-tunai', function () {
        var tag = t.terpilih().map(cari).filter(function (r) { return r && Infak.bisaBayar(r); });
        if (!tag.length) return UI.toast('Centang tagihan berstatus Belum Bayar/Terlambat terlebih dahulu.', 'info');
        if (tag.some(function (r) { return r.NIS !== tag[0].NIS; })) return UI.toast('Satu pembayaran hanya untuk tagihan satu siswa.', 'galat');
        Infak.formBayar(ctx, tag, true);
      });
      ctx.on('click', '[data-kw]', function (e, b) { Infak.kwitansi({ id_tagihan: b.dataset.kw }); });
      ctx.on('click', '[data-bayar]', function (e, b) { Infak.formBayar(ctx, [cari(b.dataset.bayar)], true); });
      ctx.on('click', '[data-nominal]', function (e, b) {
        var r = cari(b.dataset.nominal);
        UI.formModal({ judul: 'Ubah Nominal · ' + r._nama, sukses: 'Nominal diperbarui.', nilai: { jumlah: r.jumlah }, atas: '<p class="kecil">' + esc(r.nama_tagihan) + ' · nominal awal ' + F.rp(r.jumlah_asal) + '</p>',
          bidang: [{ k: 'jumlah', label: 'Nominal baru (Rp)', tipe: 'angka', wajib: true, min: 0, bantu: 'Isi 0 untuk membebaskan (Gratis)' }, { k: 'alasan', label: 'Alasan (tercatat di audit)', tipe: 'area', baris: 2, wajib: true }],
          simpan: function (f) { return TS('infak.ubahNominal', { id: r.id, jumlah: f.jumlah, alasan: f.alasan }, ctx); } });
      });
      ctx.on('click', '[data-batal]', function (e, b) {
        var r = cari(b.dataset.batal);
        UI.konfirmasi('Batalkan tagihan <b>' + esc(r.nama_tagihan) + '</b> untuk ' + esc(r._nama) + '? Hanya tagihan tanpa pembayaran yang dapat dibatalkan.', { bahaya: true, ok: 'Batalkan Tagihan' }).then(function (y) {
          if (y) TS('infak.batal', { id: r.id }, ctx).then(function () { UI.toast('Tagihan dibatalkan.', 'sukses'); Router.muatUlang(); }, UI.galat);
        });
      });
    });
  }
});

/* ---------- Jenis Pembayaran (katalog) — tambah/ubah/hapus hanya Kepala TU & Super Admin ---------- */
function InfakJenis(ctx, head, rows) {
  var bisa = Sesi.punya('SA') || !!(Sesi.me && Sesi.me.kepalaTU), aktif = rows.filter(function (r) { return r.aktif !== 'TIDAK'; }), kat = {};
  var terjual = rows.reduce(function (a, r) { return a + (+r._terjual || 0); }, 0), rp = rows.reduce(function (a, r) { return a + (+r._rp || 0); }, 0);
  aktif.forEach(function (r) { kat[r.kategori] = (kat[r.kategori] || 0) + 1; });
  ctx.el.innerHTML = head + '<div class="info' + (bisa ? '' : ' emas') + '" style="margin:16px 0">' + ik(bisa ? 'layers' : 'lock') + '<span>' + (bisa ? '<b>Jenis Pembayaran</b> menjadi katalog di <b>Pembayaran Mandiri</b> (loket TU, orang tua & siswa). Item yang sudah pernah dibeli tidak dapat dihapus — ubah statusnya menjadi <b>Nonaktif</b> agar tidak tampil lagi.' : 'Jenis pembayaran hanya dapat <b>ditambah, diubah & dihapus oleh Kepala Tata Usaha</b> (atau Super Admin). Anda tetap dapat melihat daftar ini dan memakainya di Pembayaran Mandiri.') + '</span></div>' +
    '<div class="grid g4" style="margin-bottom:18px">' + kpi({ t: 'Jenis Aktif', n: aktif.length, k: (rows.length - aktif.length) + ' nonaktif', ikon: 'layers' }) + kpi({ t: 'Kategori', n: Object.keys(kat).length, k: Object.keys(kat).slice(0, 3).join(' · '), ikon: 'grid', warna: 'biru' }) +
    kpi({ t: 'Item Terjual', n: F.angka(terjual), k: 'lunas (qty)', ikon: 'checkCircle', warna: 'hijau' }) + kpi({ t: 'Pendapatan Item', n: F.rpSingkat(rp), k: F.rp(rp), ikon: 'wallet', warna: 'emas' }) + '</div><div id="t-jby"></div>';
  Sumber.tabel($('#t-jby', ctx.el), ctx, rows, {
    r: 'jenis-bayar', judul: 'Jenis Pembayaran', ikon: 'layers', tulis: bisa, satuan: 'Jenis Pembayaran', labelHapus: 'nama', tombolTambah: 'Tambah Jenis', urutAwal: ['urut', 1], cariJuga: ['keterangan', 'varian'],
    kolom: [{ k: 'nama', label: 'Nama', fmt: function (v, r) { return '<div class="sel-orang"><span class="ik-kotak ' + (r.aktif === 'TIDAK' ? '' : 'emas') + '">' + ik(IKON_KAT[r.kategori] || 'layers') + '</span><div><b>' + esc(v) + '</b><small>' + esc(r.keterangan || r.kategori) + '</small>' + (r.varian ? '<div class="jby-var">' + String(r.varian).split(/\s*,\s*/).map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('') + '</div>' : '') + '</div></div>'; }, ekspor: function (r) { return r.nama + (r.varian ? ' [' + r.varian + ']' : ''); } },
      { k: 'kategori', label: 'Kategori', fmt: function (v) { return lencana(v, 'biru'); } }, { k: 'sifat', label: 'Sifat' },
      { k: 'nominal', label: 'Harga', angka: true, fmt: function (v, r) { return '<b>' + F.rp(v) + '</b><div class="mini redup">per ' + esc(r.satuan || 'pcs') + '</div>'; } },
      { k: '_terjual', label: 'Terjual', angka: true, fmt: function (v, r) { return '<b>' + F.angka(v) + '</b>' + (r._dipesan > v ? '<div class="mini redup">' + (r._dipesan - v) + ' dipesan</div>' : ''); } },
      { k: 'aktif', label: 'Status', fmt: function (v) { return lencana(v === 'TIDAK' ? 'Nonaktif' : 'Aktif', v === 'TIDAK' ? '' : 'hijau'); }, ekspor: function (r) { return r.aktif === 'TIDAK' ? 'Nonaktif' : 'Aktif'; } }],
    filter: [{ k: 'kategori', label: 'Kategori' }, { k: 'sifat', label: 'Sifat' }],
    nilaiBaru: { kategori: 'Seragam', sifat: 'Pembelian', satuan: 'pcs', aktif: 'YA' },
    bidang: [{ k: 'nama', label: 'Nama item / jenis pembayaran', wajib: true, penuh: true, ph: 'mis. Seragam Putih Abu-abu' }, { k: 'kategori', label: 'Kategori', tipe: 'pilih', kosong: false, opsi: KATEGORI_BAYAR, wajib: true },
      { k: 'sifat', label: 'Sifat', tipe: 'pilih', kosong: false, opsi: [['Pembelian', 'Pembelian barang (jumlah bebas)'], ['Iuran', 'Iuran / biaya (1× per transaksi)']] },
      { k: 'nominal', label: 'Harga (Rp)', tipe: 'angka', min: 0, wajib: true }, { k: 'satuan', label: 'Satuan', daftar: ['pcs', 'stel', 'set', 'buah', 'eksemplar', 'paket', 'orang', 'kegiatan'] },
      { k: 'varian', label: 'Ukuran / varian (opsional)', penuh: true, ph: 'mis. S, M, L, XL, XXL', bantu: 'Pisahkan dengan koma. Pembeli wajib memilih salah satu.' },
      { k: 'aktif', label: 'Status', tipe: 'pilih', kosong: false, opsi: [['YA', 'Aktif — tampil di katalog'], ['TIDAK', 'Nonaktif — disembunyikan']] }, { k: 'urut', label: 'Urutan tampil', tipe: 'angka', min: 0 },
      { k: 'keterangan', label: 'Keterangan', tipe: 'area', baris: 2 }]
  });
}

/* ---------- Pembayaran Mandiri: katalog + tagihan infak → 1 transaksi (loket TU / orang tua / siswa) ---------- */
function InfakMandiri(ctx, head, o) {
  var kasir = !!o.kasir, st = ctx.st.kr = ctx.st.kr || { item: [], ids: {}, NIS: '', kat: '', cari: '' };
  var jenis = (o.jenis || []).filter(function (j) { return j.aktif !== 'TIDAK'; }), nisO = kasir ? '' : nisSaya(ctx.q);
  if (!kasir && st.NIS !== nisO) { st.item = []; st.ids = {}; st.NIS = nisO; }
  var sumberTag = kasir ? (o.tagihan || []) : ((o.saya && o.saya.tagihan) || []), rekening = o.saya && o.saya.rekening;
  var belum = function () { return st.NIS ? sumberTag.filter(function (t) { return String(t.NIS) === String(st.NIS) && Infak.bisaBayar(t); }) : []; };
  var siswaInfo = function () {
    if (kasir) return (o.siswa || []).filter(function (s) { return String(s.NIS) === String(st.NIS); })[0] || {};
    var a = ((Sesi.me || {}).anak || []).filter(function (x) { return String(x.nis) === String(st.NIS); })[0];
    return a ? { nama: a.nama, NIS: st.NIS, _kelas: a.kelas || a.ket || '' } : { nama: Sesi.me.nama, NIS: st.NIS, _kelas: Sesi.me.kelas || '' };
  };
  var kats = KATEGORI_BAYAR.filter(function (k) { return jenis.some(function (j) { return j.kategori === k; }); });
  var kartuItem = function (j) {
    var v = String(j.varian || '').split(/\s*[,;]\s*/).filter(Boolean);
    return '<div class="byr-item" data-k="' + esc(j.kategori) + '" data-n="' + esc(String(j.nama).toLowerCase()) + '"><div class="byr-item-ik">' + ik(IKON_KAT[j.kategori] || 'layers') + '</div><div class="isi-lebar"><b>' + esc(j.nama) + '</b><small>' + esc(j.keterangan || j.kategori) + '</small>' +
      '<div class="byr-harga">' + F.rp(j.nominal) + '<span> / ' + esc(j.satuan || 'pcs') + '</span></div><div class="byr-pilih">' +
      (v.length ? '<select class="byr-var" aria-label="Ukuran/varian ' + esc(j.nama) + '"><option value="">Pilih ukuran…</option>' + v.map(function (x) { return '<option>' + esc(x) + '</option>'; }).join('') + '</select>' : '') +
      (j.sifat === 'Iuran' ? '<span class="mini redup">1× per transaksi</span>' : '<div class="byr-qty"><button type="button" data-q="-1" aria-label="Kurangi">−</button><input type="number" min="1" max="99" value="1" aria-label="Jumlah ' + esc(j.nama) + '"><button type="button" data-q="1" aria-label="Tambah">+</button></div>') +
      '<button class="btn emas kecil" data-aksi="kr-tambah" data-id="' + esc(j.id) + '">' + ik('plus', 'k') + ' Tambah</button></div></div></div>';
  };
  ctx.el.innerHTML = head + (kasir ? '' : chipAnak(ctx)) +
    '<div class="info" style="margin:16px 0">' + ik('wallet') + '<span>' + (kasir ? '<b>Loket Pembayaran TU.</b> Pilih siswa, centang tagihan infak dan/atau tambahkan item (seragam, atribut, buku, kegiatan…). Pembayaran tunai langsung diterima & <b>kwitansi bernomor seri</b> terbit, siap dicetak atau dikirim ke WhatsApp orang tua.' :
      '<b>Pembayaran Mandiri.</b> Pilih tagihan infak dan/atau item yang ingin dibeli, lalu bayar lewat <b>transfer bank/QRIS</b> (unggah bukti) atau pilih <b>Bayar di TU</b>. Kwitansi bernomor seri terbit setelah dikonfirmasi Tata Usaha.') + '</span></div>' +
    '<div class="byr-wrap"><div class="byr-katalog"><div class="byr-alat"><div class="brk-kat">' + [['', 'Semua']].concat(kats.map(function (k) { return [k, k]; })).map(function (x) { return '<button type="button" class="chip-kat' + (x[0] === st.kat ? ' on' : '') + '" data-aksi="kr-kat" data-v="' + esc(x[0]) + '">' + (x[0] ? ik(IKON_KAT[x[0]] || 'layers', 'k') + ' ' : '') + esc(x[1]) + '</button>'; }).join('') + '</div>' +
    '<input type="search" id="byr-cari" class="byr-cari" placeholder="Cari item…" value="' + esc(st.cari) + '" aria-label="Cari item"></div>' +
    (jenis.length ? '<div class="byr-grid">' + jenis.map(kartuItem).join('') + '</div><div class="kosong byr-nihil" hidden>' + ik('search') + '<div>Item tidak ditemukan.</div></div>' : kosong('Belum ada jenis pembayaran aktif. Kepala TU dapat menambahkannya di tab Jenis Pembayaran.', 'layers')) + '</div>' +
    '<aside class="kartu byr-panel" id="byr-kr"></aside></div><div class="byr-bar" id="byr-bar"></div>';
  var saring = function () {
    var q = st.cari.toLowerCase(), n = 0;
    $$('.byr-item', ctx.el).forEach(function (el) { var ok = (!st.kat || el.dataset.k === st.kat) && (!q || el.dataset.n.indexOf(q) >= 0); el.hidden = !ok; if (ok) n++; });
    var z = $('.byr-nihil', ctx.el); if (z) z.hidden = n > 0;
  };
  var gambar = function () {
    var el = $('#byr-kr', ctx.el); if (!el) return;
    var s = siswaInfo(), tg = belum(), total = 0, nTag = 0;
    var itemHtml = st.item.map(function (x, i) { var sub = x.harga * x.qty; total += sub; return '<li><div class="isi-lebar"><b>' + esc(x.nama) + (x.varian ? ' <span class="lencana kecil">' + esc(x.varian) + '</span>' : '') + '</b><small>' + x.qty + ' × ' + F.rp(x.harga) + '</small></div><b>' + F.rp(sub) + '</b><button class="tbl-ikon" title="Hapus" aria-label="Hapus ' + esc(x.nama) + '" data-aksi="kr-buang" data-i="' + i + '">' + ik('x') + '</button></li>'; }).join('');
    var tagHtml = tg.map(function (t) { var on = !!st.ids[t.id]; if (on) { total += +t.jumlah || 0; nTag++; } return '<label class="byr-tg' + (on ? ' on' : '') + '"><input type="checkbox" data-tg="' + esc(t.id) + '"' + (on ? ' checked' : '') + '><span class="isi-lebar">' + esc(t.nama_tagihan) + '<small>' + (t.status === 'Terlambat' ? '<b class="teks-merah">Terlambat</b> · ' : '') + 'jatuh tempo ' + F.tgl(t.jatuh_tempo) + '</small></span><b>' + F.rp(t.jumlah) + '</b></label>'; }).join('');
    var n = st.item.length + nTag, siap = n && st.NIS;
    el.innerHTML = '<div class="kartu-kepala"><h3>' + ik('wallet') + ' Keranjang Pembayaran</h3>' + (n ? '<button class="btn kecil hantu" data-aksi="kr-kosong">Kosongkan</button>' : '') + '</div>' +
      (kasir ? '<div class="bidang byr-siswa"><label for="kr-siswa">Siswa</label><select id="kr-siswa"><option value="">— Pilih siswa —</option>' + opsiSiswa(o.siswa).map(function (x) { return '<option value="' + esc(x[0]) + '"' + (String(x[0]) === String(st.NIS) ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join('') + '</select></div>' + (st.NIS ? '<div class="mini redup" style="margin:-4px 0 8px">Orang tua: ' + esc(s.nama_ortu || '–') + (s.no_wa_ortu ? ' · WA ' + esc(s.no_wa_ortu) : '') + '</div>' : '') :
        '<div class="sbk-ringkas">' + avatar(s.nama) + '<div><b>' + esc(s.nama || '') + '</b><small>' + esc(s._kelas || '') + (s.NIS ? ' · NIS ' + esc(s.NIS) : '') + '</small></div></div>') +
      (st.NIS ? (tg.length ? '<div class="byr-sub">Tagihan infak belum dibayar</div><div class="byr-tgs">' + tagHtml + '</div>' : '<div class="mini redup byr-sub">Tidak ada tagihan infak yang belum dibayar.</div>') : '') +
      '<div class="byr-sub">Item pembelian</div>' + (itemHtml ? '<ul class="byr-kr">' + itemHtml + '</ul>' : '<div class="mini redup">Pilih item dari katalog — seragam, atribut, buku, kegiatan, dll.</div>') +
      '<div class="byr-total"><span>Total</span><b>' + F.rp(total) + '</b></div>' +
      '<button class="btn emas byr-lebar" data-aksi="kr-bayar"' + (siap ? '' : ' disabled') + '>' + ik(kasir ? 'receipt' : 'send', 'k') + ' ' + (kasir ? 'Bayar & Terbitkan Kwitansi' : 'Lanjut Pembayaran') + '</button>' +
      (kasir ? '<button class="btn hantu byr-lebar" style="margin-top:8px" data-aksi="kw-cek">' + ik('search', 'k') + ' Cek nomor seri kwitansi</button>' : '<p class="mini redup" style="margin:10px 0 0">Transfer bank/QRIS: unggah bukti — kwitansi terbit setelah dikonfirmasi TU. <b>Bayar di TU</b>: pesan item sekarang, bayar tunai di loket.</p>');
    st._total = total; st._n = n;
    var bar = $('#byr-bar', ctx.el); if (bar) { bar.hidden = !n; bar.innerHTML = '<span><b>' + n + '</b> item · <b>' + F.rp(total) + '</b></span><button class="btn emas kecil" data-aksi="kr-lihat">Keranjang ' + ik('arrowR', 'k') + '</button>'; }
  };
  gambar(); saring();
  ctx.on('input', '#byr-cari', function (e, i) { st.cari = i.value; saring(); });
  ctx.aksi('kr-kat', function (d, b) { st.kat = d.v; $$('[data-aksi="kr-kat"]', ctx.el).forEach(function (x) { x.classList.toggle('on', x === b); }); saring(); });
  ctx.on('change', '#kr-siswa', function (e, s) { st.NIS = s.value; st.ids = {}; gambar(); });
  ctx.on('change', '[data-tg]', function (e, c) { st.ids[c.dataset.tg] = c.checked; gambar(); });
  ctx.on('click', '.byr-qty button', function (e, b) { var i = b.parentNode.querySelector('input'); i.value = Math.max(1, Math.min(99, (+i.value || 1) + +b.dataset.q)); });
  ctx.aksi('kr-tambah', function (d, b) {
    var j = jenis.filter(function (x) { return x.id === d.id; })[0], kartuEl = b.closest('.byr-item'), sv = $('.byr-var', kartuEl), qi = $('.byr-qty input', kartuEl);
    if (!j) return;
    if (sv && !sv.value) { sv.focus(); sv.classList.add('galat'); return UI.toast('Pilih ukuran/varian ' + j.nama + ' terlebih dahulu.', 'info'); }
    var varian = sv ? sv.value : '', qty = j.sifat === 'Iuran' ? 1 : Math.max(1, Math.min(99, +(qi && qi.value) || 1));
    var ada = st.item.filter(function (x) { return x.id === j.id && x.varian === varian; })[0];
    if (ada) { if (j.sifat === 'Iuran') return UI.toast(j.nama + ' sudah ada di keranjang.', 'info'); ada.qty = Math.min(99, ada.qty + qty); }
    else st.item.push({ id: j.id, nama: j.nama, harga: +j.nominal || 0, qty: qty, varian: varian, satuan: j.satuan || 'pcs' });
    if (sv) sv.classList.remove('galat'); if (qi) qi.value = 1;
    gambar(); UI.toast(j.nama + (varian ? ' (' + varian + ')' : '') + ' × ' + qty + ' ditambahkan.', 'sukses');
  });
  ctx.aksi('kr-buang', function (d) { st.item.splice(+d.i, 1); gambar(); });
  ctx.aksi('kr-kosong', function () { st.item = []; st.ids = {}; gambar(); });
  ctx.aksi('kr-lihat', function () { $('#byr-kr', ctx.el).scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  ctx.aksi('kw-cek', function () { Infak.cekKwitansi(); });
  if (!kasir) ctx.aksi('anak', function (d) { Router.ke('infak', { tab: 'mandiri', NIS: d.nis }); });
  ctx.aksi('kr-bayar', function () {
    var s = siswaInfo(), total = st._total, ids = Object.keys(st.ids).filter(function (k) { return st.ids[k]; }), tg = belum();
    if (!st.NIS) return UI.toast('Pilih siswa terlebih dahulu.', 'info');
    if (!st._n) return UI.toast('Keranjang masih kosong.', 'info');
    var payload = { NIS: st.NIS, item: st.item.map(function (x) { return { id_jenis: x.id, qty: x.qty, varian: x.varian }; }), ids: ids };
    var baris = st.item.map(function (x) { return [x.nama + (x.varian ? ' (' + x.varian + ')' : '') + (x.qty > 1 ? ' × ' + x.qty : ''), x.harga * x.qty]; })
      .concat(tg.filter(function (t) { return st.ids[t.id]; }).map(function (t) { return [t.nama_tagihan, +t.jumlah || 0]; }));
    var ringkas = '<div class="byr-ringkas"><div class="baris antara"><b>' + esc(s.nama || '') + '</b><span class="mini redup">' + esc(s._kelas || s.kelas || '') + ' · NIS ' + esc(st.NIS) + '</span></div>' +
      baris.map(function (x) { return '<div class="baris antara kecil"><span>' + esc(x[0]) + '</span><b>' + F.rp(x[1]) + '</b></div>'; }).join('') + '<div class="baris antara byr-ringkas-t"><b>Total</b><b>' + F.rp(total) + '</b></div></div>';
    var selesai = function (h) { st.item = []; st.ids = {}; Router.muatUlang(); return h; };
    if (kasir) return UI.formModal({ judul: 'Terima Pembayaran · ' + (s.nama || st.NIS), lebar: 'lebar', tombol: 'Terima & Terbitkan Kwitansi', sukses: false, atas: ringkas,
      nilai: { metode: 'Tunai', pembayar: s.nama_ortu || '', diterima: total },
      bidang: [{ k: 'metode', label: 'Metode', tipe: 'pilih', kosong: false, opsi: ['Tunai', 'Transfer', 'QRIS'] }, { k: 'pembayar', label: 'Diterima dari', ph: 'Nama orang tua / siswa' },
        { k: 'diterima', label: 'Uang diterima (Rp)', tipe: 'angka', min: 0, bantu: '<span id="kr-kembali"></span>' }, { k: 'no_referensi', label: 'No. referensi (transfer/QRIS)', ph: 'opsional' },
        { k: 'catatan', label: 'Catatan', tipe: 'area', baris: 2 }],
      saatBuka: function (m, frm) { var i = $('[name="diterima"]', frm), f = function () { var k = (+i.value || 0) - total; $('#kr-kembali', frm).innerHTML = k > 0 ? 'Kembalian: <b>' + F.rp(k) + '</b>' : k < 0 ? '<span class="teks-merah">Kurang ' + F.rp(-k) + '</span>' : 'Uang pas'; }; i.addEventListener('input', f); f(); },
      simpan: function (x) {
        var kembali = (+x.diterima || 0) - total; if (x.metode === 'Tunai' && kembali < 0) throw new ApiError('VALIDATION', 'Uang diterima kurang dari total.', { diterima: 'Kurang ' + F.rp(-kembali) });
        delete x.diterima;
        return TS('infak.beli', Object.assign({}, payload, x, { jumlah: total }), ctx).then(function (h) { h.kembali = x.metode === 'Tunai' ? kembali : 0; return h; });
      },
      setelah: function (h) { selesai(h); if (h.no_kwitansi) Infak.hasilKwitansi(h.no_kwitansi, { kembali: h.kembali }); else UI.toast(h.pesan || 'Tersimpan.', 'sukses'); } });
    UI.formModal({ judul: 'Pembayaran Mandiri', lebar: 'lebar', tombol: 'Kirim Pembayaran', sukses: false,
      atas: ringkas + (rekening ? '<div class="info" style="margin-bottom:12px">' + ik('building') + '<span>Transfer ke <b>' + esc(rekening) + '</b> sejumlah <b>' + F.rp(total) + '</b>, lalu unggah foto bukti transfer.</span></div>' : ''),
      nilai: { metode: 'Transfer', tanggal_bayar: F.hariIni() },
      bidang: [{ k: 'metode', label: 'Cara bayar', tipe: 'pilih', kosong: false, opsi: [['Transfer', 'Transfer bank'], ['QRIS', 'QRIS'], ['Bayar di TU', 'Bayar tunai di loket TU (pesan item dulu)']] }, { k: 'tanggal_bayar', label: 'Tanggal transfer', tipe: 'tanggal' },
        { k: 'no_referensi', label: 'No. referensi / berita transfer', ph: 'opsional' }, { k: '_berkas', label: 'Foto bukti transfer', tipe: 'berkas', terima: 'image/*,application/pdf', ph: 'Foto/tangkapan layar bukti, maks. 8 MB' }, { k: 'catatan', label: 'Catatan untuk TU', tipe: 'area', baris: 2 }],
      saatBuka: function (m, frm) { var sel = $('[name="metode"]', frm), f = function () { var tu = sel.value === 'Bayar di TU'; ['tanggal_bayar', 'no_referensi', '_berkas'].forEach(function (k) { var b = $('[data-k="' + k + '"]', frm); if (b) b.style.display = tu ? 'none' : ''; }); }; sel.addEventListener('change', f); f(); },
      simpan: function (x) {
        if (x.metode === 'Bayar di TU') { if (!payload.item.length) throw new ApiError('VALIDATION', 'Tagihan infak dapat dibayar tunai langsung di loket TU tanpa memesan.'); payload.ids = []; delete x._berkas; }
        else if (!x._berkas) throw new ApiError('VALIDATION', 'Unggah foto bukti transfer.', { _berkas: 'Wajib' });
        return TS('infak.beli', Object.assign({}, payload, x, { jumlah: total }), ctx);
      },
      setelah: function (h) { selesai(h); UI.konfirmasi(esc(h.pesan || 'Terkirim.'), { judul: 'Pembayaran Tercatat', ok: 'Lihat Tagihan & Riwayat' }).then(function (y) { if (y) Router.ke('infak', ctx.q.NIS ? { NIS: ctx.q.NIS } : {}); }); } });
  });
}

/* ---------- Konfirmasi transfer: respon ke orang tua/siswa, kwitansi langsung terbit & kirim WA ---------- */
function InfakKonfirmasi(ctx, head, k, kelola) {
  var tunggu = k.menunggu || [], riw = k.riwayat || [], hari = F.hariIni(), nTot = tunggu.reduce(function (a, g) { return a + (+g.dibayar || 0); }, 0);
  var terimaHari = riw.filter(function (g) { return g.status === 'Terverifikasi' && String(g.pada).slice(0, 10) === hari; }), tolak = riw.filter(function (g) { return g.status === 'Ditolak'; }).length;
  var waTanya = function (g) { return waLink(g.hp, "Assalamu'alaikum Bapak/Ibu " + (g.ortu || g.pembayar || '') + ', kami dari Tata Usaha ' + Sesi.setting('NAMA_SEKOLAH', '') + ' sedang memeriksa pembayaran ' + F.rp(g.dibayar) + ' untuk ' + g.nama + ' (' + g.item.join(', ') + '). '); };
  ctx.el.innerHTML = head + '<div class="info" style="margin:16px 0">' + ik('info') + '<span>Pembayaran <b>transfer bank/QRIS</b> dari orang tua & siswa masuk ke sini. Periksa bukti, lalu <b>Terima</b> — kwitansi bernomor seri langsung terbit & dapat dikirim ke WhatsApp — atau <b>Tolak</b> dengan respon/alasan. Satu bukti dapat melunasi beberapa tagihan sekaligus.</span></div>' +
    '<div class="grid g4" style="margin-bottom:18px">' + kpi({ t: 'Menunggu Konfirmasi', n: tunggu.length, k: F.rp(nTot), ikon: 'clock', warna: 'emas' }) + kpi({ t: 'Diterima Hari Ini', n: terimaHari.length, k: F.rp(terimaHari.reduce(function (a, g) { return a + (+g.dibayar || 0); }, 0)), ikon: 'checkCircle', warna: 'hijau' }) +
    kpi({ t: 'Ditolak', n: tolak, k: 'dari ' + riw.length + ' respon terakhir', ikon: 'xCircle', warna: 'merah' }) +
    '<div class="kartu kpi kw-cek-kartu"><div class="isi-lebar"><div class="t">Cek Keaslian</div><div class="k">Periksa nomor seri kwitansi (KW-…) atau kode QR.</div><button class="btn emas kecil" data-aksi="kw-cek" style="margin-top:8px">' + ik('search', 'k') + ' Cek Nomor Seri</button></div><span class="ik-kotak emas">' + ik('shieldCheck') + '</span></div></div>' +
    kartu('Menunggu Konfirmasi', tunggu.length ? '<div class="grid g2 tumpuk">' + tunggu.map(function (g) {
      var kurang = g.dibayar < g.tagihan;
      return '<div class="konf-kartu"><div class="baris antara"><div class="sel-orang">' + avatar(g.nama) + '<div><b>' + esc(g.nama) + '</b><small>' + esc(g.kelas) + ' · NIS ' + esc(g.NIS) + '</small></div></div>' + lencana('Menunggu', 'emas') + '</div>' +
        '<div class="konf-item">' + g.item.map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('') + '</div>' +
        '<table class="t"><tr><td class="redup">Total tagihan</td><td class="kanan">' + F.rp(g.tagihan) + '</td></tr><tr><td class="redup">Dibayar</td><td class="kanan"><b style="font-size:17px;color:' + (kurang ? 'var(--merah)' : 'var(--hijau-teks)') + '">' + F.rp(g.dibayar) + '</b>' + (kurang ? '<div class="mini teks-merah">kurang ' + F.rp(g.tagihan - g.dibayar) + '</div>' : '') + '</td></tr>' +
        '<tr><td class="redup">Metode</td><td class="kanan">' + esc(g.metode) + (g.no_referensi ? ' · ' + esc(g.no_referensi) : '') + '</td></tr><tr><td class="redup">Pembayar</td><td class="kanan">' + esc(g.pembayar || g.ortu || '–') + ' · ' + F.tgl(g.tanggal) + '</td></tr>' + (g.catatan ? '<tr><td class="redup">Catatan</td><td class="kanan">' + esc(g.catatan) + '</td></tr>' : '') + '</table>' +
        '<div class="baris konf-aksi">' + (g.bukti_id ? '<button class="btn kecil" data-bukti="' + esc(g.bukti_id) + '">' + ik('image', 'k') + ' Lihat Bukti</button>' : '<span class="mini redup">Tanpa berkas bukti</span>') + (g.hp ? '<a class="tbl-ikon" title="Hubungi via WhatsApp" target="_blank" rel="noopener" href="' + esc(waTanya(g)) + '">' + ik('whatsapp') + '</a>' : '') +
        (kelola ? '<span style="flex:1"></span><button class="btn kecil hantu teks-merah" data-tolak="' + esc(g.grup) + '">' + ik('xCircle', 'k') + ' Tolak</button><button class="btn kecil hijau" data-terima="' + esc(g.grup) + '">' + ik('checkCircle', 'k') + ' Terima</button>' : '') + '</div></div>';
    }).join('') + '</div>' : kosong('Tidak ada pembayaran yang menunggu konfirmasi.', 'checkCircle'), { ikon: 'clock', kanan: tunggu.length ? lencana(tunggu.length + ' bukti', 'emas') : '' }) + '<div style="height:18px"></div><div id="t-konf"></div>';
  Tabel.buat($('#t-konf', ctx.el), {
    judul: 'Riwayat Respon Konfirmasi', ikon: 'clock', data: riw.map(function (g) { g._st = g.status === 'Terverifikasi' ? 'Diterima' : g.status; g._item = g.item.join(', '); return g; }), st: ctx.st.konf = ctx.st.konf || {}, cari: 'Cari nama / nomor kwitansi…', cariJuga: ['no_kwitansi', 'NIS', '_item'], urutAwal: ['pada', -1],
    ekspor: { nama: 'Riwayat Konfirmasi Pembayaran', sub: 'Transfer/QRIS' },
    kolom: [{ k: 'pada', label: 'Direspon', fmt: function (v) { return F.tgl(String(v).slice(0, 10)) + '<div class="mini redup">' + esc(String(v).slice(11, 16)) + '</div>'; } }, { k: 'nama', label: 'Siswa', fmt: function (v, r) { return '<b>' + esc(v) + '</b><div class="mini redup">' + esc(r.kelas) + '</div>'; } },
      { k: '_item', label: 'Pembayaran', fmt: function (v) { return '<span class="potong" style="max-width:240px">' + esc(v) + '</span>'; } }, { k: 'dibayar', label: 'Jumlah', angka: true, fmt: function (v) { return '<b>' + F.rp(v) + '</b>'; } },
      { k: '_st', label: 'Respon', fmt: function (v, r) { return lencana(v, v === 'Diterima' ? 'hijau' : 'merah') + (r.status === 'Ditolak' && r.catatan ? '<div class="mini redup potong" style="max-width:200px" title="' + esc(r.catatan) + '">' + esc(r.catatan) + '</div>' : ''); } },
      { k: 'no_kwitansi', label: 'No. Kwitansi', fmt: function (v) { return v ? '<span class="mono kecil">' + esc(v) + '</span>' : '–'; } }, { k: 'oleh', label: 'Oleh' }],
    filter: [{ k: '_st', label: 'Respon' }, { k: 'metode', label: 'Metode' }],
    aksi: function (r) {
      var wa = r.hp ? waLink(r.hp, r.status === 'Ditolak' ? Infak.pesanTolak(r) : Infak.pesanWA(r, appUrl() + '#/verifikasi?kw=' + r.kode)) : '';
      return (r.no_kwitansi ? '<button class="tbl-ikon" title="Cetak kwitansi" data-kwno="' + esc(r.no_kwitansi) + '">' + ik('print') + '</button>' : '') + (wa ? '<a class="tbl-ikon" title="Kirim ke WhatsApp" target="_blank" rel="noopener" href="' + esc(wa) + '">' + ik('whatsapp') + '</a>' : '');
    },
    kosong: 'Belum ada riwayat respon konfirmasi.', ikonKosong: 'clock'
  });
  ctx.aksi('kw-cek', function () { Infak.cekKwitansi(); });
  ctx.on('click', '[data-kwno]', function (e, b) { Infak.kwitansi({ no_kwitansi: b.dataset.kwno }); });
  ctx.on('click', '[data-bukti]', function (e, b) { Berkas.lihat(b.dataset.bukti, 'Bukti pembayaran'); });
  ctx.on('click', '[data-terima]', function (e, b) {
    var g = tunggu.filter(function (x) { return x.grup === b.dataset.terima; })[0] || {};
    UI.konfirmasi('Terima pembayaran <b>' + F.rp(g.dibayar) + '</b> dari ' + esc(g.pembayar || g.ortu || g.nama) + '? Semua tagihan pada bukti ini menjadi <b>Lunas</b> dan kwitansi bernomor seri terbit.', { judul: 'Terima Pembayaran', ok: 'Terima & Terbitkan Kwitansi', input: { label: 'Respon untuk orang tua/siswa (opsional)', area: true, placeholder: 'mis. Terima kasih, pembayaran sudah kami terima.' } }).then(function (v) {
      if (v === false) return;
      UI.sibuk(b, TS('infak.verifikasi', { grup: g.grup, keputusan: 'Terima', catatan: v || '' }, ctx)).then(function (h) { Router.muatUlang(); Infak.hasilKwitansi(h.no_kwitansi); }, UI.galat);
    });
  });
  ctx.on('click', '[data-tolak]', function (e, b) {
    var g = tunggu.filter(function (x) { return x.grup === b.dataset.tolak; })[0] || {};
    UI.konfirmasi('Semua tagihan pada bukti ini kembali ke status <b>Belum Bayar</b> dan orang tua/siswa menerima respon Anda.', { judul: 'Tolak Bukti Pembayaran', bahaya: true, ok: 'Tolak & Kirim Respon', input: { label: 'Respon / alasan penolakan', wajib: true, area: true, placeholder: 'mis. nominal tidak sesuai / bukti tidak terbaca' } }).then(function (v) {
      if (!v) return;
      TS('infak.verifikasi', { grup: g.grup, keputusan: 'Tolak', catatan: v }, ctx).then(function () {
        Router.muatUlang();
        if (!g.hp) return UI.toast('Bukti ditolak. Respon dikirim lewat notifikasi aplikasi.', 'sukses');
        UI.konfirmasi('Bukti ditolak dan respon tercatat. Kirim juga respon ini langsung ke WhatsApp ' + esc(g.ortu || g.pembayar || 'orang tua') + '?', { judul: 'Bukti Ditolak', ok: 'Kirim ke WhatsApp' }).then(function (y) { if (y) window.open(waLink(g.hp, Infak.pesanTolak(Object.assign({}, g, { catatan: v }))), '_blank', 'noopener'); });
      }, UI.galat);
    });
  });
}

function InfakPotongan(ctx, head, rows, siswa, kelola) {
  ctx.el.innerHTML = head + '<div class="info" style="margin:16px 0">' + ik('heart') + '<span>Potongan berlaku otomatis saat tagihan <b>diterbitkan</b> (tidak mengubah tagihan yang sudah terbit — gunakan Ubah Nominal). Riwayat nominal asal & potongan tersimpan untuk audit.</span></div><div id="t-pot"></div>';
  Sumber.tabel($('#t-pot', ctx.el), ctx, rows, {
    r: 'potongan', judul: 'Potongan & Beasiswa', ikon: 'heart', tulis: kelola, satuan: 'Potongan', labelHapus: 'alasan', tombolTambah: 'Tambah Potongan',
    kolom: [{ k: '_nama', label: 'Siswa', fmt: function (v, r) { return selSiswa(v, r); } }, { k: 'tipe', label: 'Tipe' },
      { k: 'nilai', label: 'Nilai', angka: true, fmt: function (v, r) { return r.tipe === 'Gratis' ? '<b>100%</b>' : r.tipe === 'Persen' ? '<b>' + esc(v) + '%</b>' : '<b>' + F.rp(v) + '</b>'; } },
      { k: 'berlaku', label: 'Berlaku' }, { k: 'mulai', label: 'Periode', fmt: function (v, r) { return esc((v ? F.bulan(v) : 'awal') + ' – ' + (r.sampai ? F.bulan(r.sampai) : 'seterusnya')); } },
      { k: 'alasan', label: 'Alasan' }, { k: 'aktif', label: 'Aktif', fmt: function (v) { return lencana(v === 'TIDAK' ? 'Nonaktif' : 'Aktif', v === 'TIDAK' ? '' : 'hijau'); } }],
    filter: [{ k: 'tipe', label: 'Tipe' }, { k: '_kelas', label: 'Kelas' }],
    nilaiBaru: { tipe: 'Persen', berlaku: 'Bulanan', aktif: 'YA', mulai: F.hariIni().slice(0, 7) },
    bidang: [{ k: 'NIS', label: 'Siswa', tipe: 'pilih', wajib: true, penuh: true, opsi: opsiSiswa(siswa) }, { k: 'tipe', label: 'Tipe', tipe: 'pilih', kosong: false, opsi: [['Persen', 'Persen (%)'], ['Nominal', 'Nominal (Rp)'], ['Gratis', 'Gratis (bebas)']] },
      { k: 'nilai', label: 'Nilai', tipe: 'angka', min: 0, bantu: 'Persen: 1–100 · Nominal: rupiah · Gratis: kosongkan' }, { k: 'berlaku', label: 'Berlaku untuk', tipe: 'pilih', kosong: false, opsi: [['Semua', 'Semua tagihan'], ['Bulanan', 'Tagihan bulanan'], ['Sekali', 'Tagihan sekali bayar']] },
      { k: 'aktif', label: 'Status', tipe: 'pilih', kosong: false, opsi: [['YA', 'Aktif'], ['TIDAK', 'Nonaktif']] }, { k: 'mulai', label: 'Mulai bulan', tipe: 'bulan' }, { k: 'sampai', label: 'Sampai bulan (opsional)', tipe: 'bulan' },
      { k: 'alasan', label: 'Alasan (mis. beasiswa yatim, saudara kandung)', wajib: true, penuh: true }]
  });
}

/* ---------- tampilan orang tua / siswa ---------- */
function InfakOrtu(ctx, d, head) {
  var nis = nisSaya(ctx.q), ortu = Sesi.punya('OT');
  var tag = d.tagihan.filter(function (t) { return !nis || String(t.NIS) === nis; }), riw = d.riwayat.filter(function (g) { return !nis || !g.NIS || String(g.NIS) === nis; });
  var belum = tag.filter(Infak.bisaBayar), tung = belum.reduce(function (a, t) { return a + (+t.jumlah || 0); }, 0), telat = belum.filter(function (t) { return t.status === 'Terlambat'; }).length;
  var tunggu = tag.filter(function (t) { return t.status === 'Menunggu Verifikasi'; }).length, pilih = ctx.st.pilihTgh = ctx.st.pilihTgh || {};
  ctx.el.innerHTML = (head || '') + chipAnak(ctx) + '<div class="grid g84 tumpuk" style="margin-bottom:18px"><div class="hero"><div class="isi-lebar"><div class="lencana-peran">' + ik('wallet', 'k') + ' ' + esc(d.label || 'Infak') + ' ' + esc(Sesi.setting('NAMA_SEKOLAH', '')) + '</div>' +
    '<div style="opacity:.8;margin-top:12px">Total belum dibayar</div><div style="font:700 34px/1.2 var(--f-judul);color:var(--emas-1)">' + F.rp(tung) + '</div><div style="opacity:.85">' + belum.length + ' tagihan' + (telat ? ' · <b>' + telat + ' lewat jatuh tempo</b>' : '') + (tunggu ? ' · ' + tunggu + ' menunggu verifikasi' : '') + '</div>' +
    (ortu && belum.length ? '<div class="hero-aksi"><button class="btn emas" data-aksi="bayar-semua">' + ik('send', 'k') + ' Bayar Semua (' + F.rp(tung) + ')</button></div>' : '') + '</div></div>' +
    kartu('Rekening Pembayaran', d.rekening ? '<div class="mono" style="font-size:15px;font-weight:700;margin-bottom:10px">' + esc(d.rekening) + '</div><button class="btn kecil" data-aksi="salin-rek">' + ik('clipboard', 'k') + ' Salin</button><p class="mini redup" style="margin-top:10px">Setelah transfer, unggah bukti di aplikasi. Kwitansi ber-QR terbit setelah diverifikasi bendahara.</p>' : kosong('Hubungi TU untuk info pembayaran.', 'info'), { ikon: 'building' }) + '</div>' +
    kartu('Tagihan', tag.length ? tag.map(function (t) {
      var bisa = ortu && Infak.bisaBayar(t);
      return '<div class="item-daftar">' + (bisa ? '<input type="checkbox" data-tgh="' + esc(t.id) + '"' + (pilih[t.id] ? ' checked' : '') + ' style="width:20px;height:20px">' : '<span class="ik-kotak ' + (t.status === 'Lunas' ? '' : 'emas') + '">' + ik(t.status === 'Lunas' ? 'checkCircle' : 'receipt') + '</span>') +
        '<div class="isi-lebar"><b>' + esc(t.nama_tagihan) + '</b><div class="mini redup">' + (t.status === 'Lunas' ? 'Lunas ' + F.tgl(t.tanggal_lunas) : 'Jatuh tempo ' + F.tgl(t.jatuh_tempo)) + (+t.potongan ? ' · potongan ' + F.rp(t.potongan) + ' (' + esc(t.alasan_potongan) + ')' : '') + '</div></div>' +
        '<div class="kanan"><b>' + F.rp(t.jumlah) + '</b><div>' + lencana(t.status, Infak.warna(t.status)) + '</div></div>' + (t.status === 'Lunas' ? '<button class="tbl-ikon" title="Kwitansi" data-kw="' + esc(t.id) + '">' + ik('print') + '</button>' : '') + '</div>';
    }).join('') : kosong('Belum ada tagihan.', 'receipt'), { ikon: 'receipt', kanan: ortu && belum.length ? '<button class="btn emas kecil" data-aksi="bayar-pilih">' + ik('wallet', 'k') + ' Bayar terpilih</button>' : '' }) +
    '<div class="mt">' + kartu('Riwayat Pembayaran', riw.length ? riw.map(function (g) {
      return '<div class="item-daftar"><span class="ik-kotak ' + (g.status === 'Ditolak' ? 'merah' : g.status === 'Menunggu' ? 'emas' : '') + '">' + ik(g.status === 'Terverifikasi' ? 'checkCircle' : g.status === 'Ditolak' ? 'xCircle' : 'clock') + '</span><div class="isi-lebar"><b>' + F.rp(g.total) + '</b> <span class="mini redup">· ' + esc(g.metode) + ' · ' + F.tgl(g.tanggal) + '</span><div class="mini">' + esc((g.item || []).join(', ')) + '</div>' +
        (g.status === 'Ditolak' && g.catatan ? '<div class="mini" style="color:var(--merah)">Alasan: ' + esc(g.catatan) + '</div>' : '') + '</div>' + lencana(g.status, Infak.warna(g.status)) + (g.no_kwitansi ? '<button class="btn kecil" data-kwno="' + esc(g.no_kwitansi) + '">' + ik('print', 'k') + ' Kwitansi</button>' : '') + '</div>';
    }).join('') : kosong('Belum ada pembayaran.', 'clock'), { ikon: 'clock' }) + '</div>';
  ctx.on('change', '[data-tgh]', function (e, c) { pilih[c.dataset.tgh] = c.checked; });
  ctx.on('click', '[data-kw]', function (e, b) { Infak.kwitansi({ id_tagihan: b.dataset.kw }); });
  ctx.on('click', '[data-kwno]', function (e, b) { Infak.kwitansi({ no_kwitansi: b.dataset.kwno }); });
  ctx.aksi('salin-rek', function () { salinTeks(String(d.rekening).replace(/^\D*?(\d[\d\s-]{5,}\d).*$/, '$1').replace(/\D/g, '') || d.rekening); });
  var bayar = function (daftar) {
    if (!daftar.length) return UI.toast('Centang tagihan yang ingin dibayar.', 'info');
    if (daftar.some(function (t) { return t.NIS !== daftar[0].NIS; })) return UI.toast('Satu bukti untuk tagihan satu anak. Pilih anak terlebih dahulu.', 'galat');
    Infak.formBayar(ctx, daftar, false, d.rekening);
  };
  ctx.aksi('bayar-semua', function () { bayar(belum); });
  ctx.aksi('bayar-pilih', function () { bayar(belum.filter(function (t) { return pilih[t.id]; })); });
}

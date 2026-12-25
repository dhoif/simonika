/* =====================================================================
 * SIMONIKA — Administrasi: Data Pegawai, Kelas & Mapel, Ulang Tahun,
 * Notifikasi WA & CRM, Akun & Audit, Konfigurasi Sistem, Reset Tahunan
 * ===================================================================== */
function lihatJson(v) { if (!v) return '<span class="redup">–</span>'; try { var o = typeof v === 'string' ? JSON.parse(v) : v; return '<pre class="mono mini" style="white-space:pre-wrap;margin:0;max-height:220px;overflow:auto">' + esc(JSON.stringify(o, null, 2)) + '</pre>'; } catch (e) { return esc(v); } }
function tampilSandi(judul, username, sandi) {
  var m = UI.modal({ judul: judul, lebar: 'sempit', isi: '<div class="info" style="margin-bottom:12px;border-color:var(--emas)">' + ik('alert') + '<span>Sandi ini <b>hanya tampil sekali</b>. Sampaikan langsung ke pemilik akun; pengguna wajib menggantinya saat login.</span></div><table class="t"><tr><td class="redup">Username</td><td class="mono"><b>' + esc(username) + '</b></td></tr><tr><td class="redup">Sandi awal</td><td class="mono" style="font-size:18px"><b>' + esc(sandi) + '</b></td></tr></table>',
    kaki: '<button class="btn" id="sd-salin">' + ik('clipboard') + ' Salin</button><button class="btn emas" data-tutup>Selesai</button>' });
  $('#sd-salin', m.el).onclick = function () { salinTeks('Username: ' + username + '\nSandi: ' + sandi); };
}
function opsiPegawai(rows, kat) { return (rows || []).filter(function (p) { return (!p.status || p.status === 'aktif') && (!kat || kat.indexOf(p.kategori) >= 0); }).map(function (p) { return [p.NIP, p.nama + ' · ' + (p.jabatan || p.kategori)]; }); }

/* =====================================================================
 * DATA GURU & TENDIK
 * ===================================================================== */
Router.daftar('data-pegawai', {
  judul: 'Data Guru & Tendik', kerangka: 'tabel',
  sub: function () { return 'Master pegawai · dasar akun, presensi, SKP & penugasan mengajar'; },
  muat: function () { return [['res.list', { r: 'pegawai' }]]; },
  render: function (ctx) {
    return muatData(ctx).then(function (h) {
      if (ctx.basi()) return;
      var rows = h[0], kelola = Sesi.punya('SA'), n = {}; rows.forEach(function (r) { if (!r.status || r.status === 'aktif') n[r.kategori] = (n[r.kategori] || 0) + 1; });
      ctx.el.innerHTML = '<div class="grid g4" style="margin-bottom:18px">' + kpi({ t: 'Guru', n: n.Guru || 0, ikon: 'book' }) + kpi({ t: 'Guru BK', n: n.BK || 0, ikon: 'heart', warna: 'ungu' }) + kpi({ t: 'Tata Usaha', n: n.TU || 0, ikon: 'clipboard', warna: 'biru' }) + kpi({ t: 'Pimpinan', n: n.Pimpinan || 0, ikon: 'award', warna: 'emas' }) + '</div>' + (!kelola && Sesi.punya('TU') ? '<div class="info" style="margin-bottom:14px">' + ik('lock') + '<span>Penambahan, perubahan & penghapusan data guru dan tendik hanya dilakukan <b>Super Admin</b>. Tata Usaha dapat melihat dan mengekspor daftar.</span></div>' : '') + '<div id="t-pgw"></div>';
      Sumber.tabel($('#t-pgw', ctx.el), ctx, rows, {
        r: 'pegawai', judul: 'Daftar Pegawai', ikon: 'idcard', tulis: kelola, satuan: 'Pegawai', labelHapus: 'nama', tombolTambah: 'Tambah Pegawai', hapus: Sesi.punya('SA'), lebarForm: 'lebar', urutAwal: ['nama', 1],
        cari: 'Cari nama, NIP, jabatan…', cariJuga: ['NIP', 'NUPTK', 'jabatan'],
        kolom: [{ k: 'nama', label: 'Pegawai', fmt: function (v, r) { return '<div class="sel-orang">' + avatar(v, r.foto_id) + '<div><b>' + esc(v) + '</b><small>NIP ' + esc(r.NIP) + (r.NUPTK ? ' · NUPTK ' + esc(r.NUPTK) : '') + '</small></div></div>'; } },
          { k: 'jabatan', label: 'Jabatan' }, { k: 'kategori', label: 'Kategori', fmt: function (v) { return lencana(v, v === 'Pimpinan' ? 'emas' : v === 'BK' ? 'ungu' : v === 'TU' ? 'biru' : ''); } },
          { k: 'no_wa', label: 'Kontak', fmt: function (v, r) { return (v ? '<a target="_blank" rel="noopener" href="' + esc(waLink(v)) + '">' + ik('whatsapp', 'k') + ' ' + esc(v) + '</a>' : '<span class="redup">–</span>') + (r.email ? '<div class="mini redup">' + esc(r.email) + '</div>' : ''); } },
          { k: 'status', label: 'Status', fmt: function (v) { return lencana(v || 'aktif'); } }],
        filter: [{ k: 'kategori', label: 'Kategori' }, { k: 'status', label: 'Status' }],
        ekspor: { nama: 'Data Pegawai' }, nilaiBaru: { kategori: 'Guru', jenis_kelamin: 'L', status: 'aktif' },
        alat: (Sesi.punya('SA TU KS') ? '<button class="btn kecil" data-aksi="kartu-pgw">' + ik('idcard', 'k') + ' Cetak Kartu Pegawai</button>' : '') + (Sesi.punya('SA') ? '<button class="btn kecil" data-aksi="akun-pgw">' + ik('key', 'k') + ' Buat Akun Pegawai</button>' : ''),
        aksiLain: Sesi.punya('SA TU KS') ? function (r) { return '<button class="tbl-ikon" title="Cetak kartu identitas" data-kartu-pgw="' + esc(r.NIP) + '">' + ik('idcard') + '</button>'; } : null,
        bidang: function (r) {
          return [{ k: 'NIP', label: 'NIP / NIY', wajib: true, baca: !!r.id, bantu: r.id ? 'NIP tidak dapat diubah' : 'Juga dipakai sebagai username akun' }, { k: 'NUPTK', label: 'NUPTK' }, { k: 'nama', label: 'Nama lengkap & gelar', wajib: true, penuh: true },
            { k: 'jabatan', label: 'Jabatan', penuh: true, daftar: ['Kepala Sekolah', 'Wakasek Kurikulum', 'Wakasek Kesiswaan', 'Wakasek Sarpras', 'Wakasek Humas', 'Wakasek Keagamaan', 'Pengawas Sekolah', 'Ketua Yayasan', 'Guru Matematika', 'Guru PAI', 'Guru BK', 'Guru Kesiswaan', 'Kepala TU', 'Staf TU', 'Bendahara'],
              bantu: 'Peran akun mengikuti jabatan: <b>Kepala Sekolah</b> → Kepala Sekolah · <b>Wakasek …</b> → Wakil Kepala Sekolah + bidangnya · <b>Pengawas</b> → Pengawas · <b>Ketua/Pengurus Yayasan</b> → Yayasan. Pimpinan yang juga mengajar tetap mendapat peran Guru (isi jabatan mis. <i>Wakasek Kesiswaan / Guru PJOK</i> atau isi Penugasan Mengajar).' },
            { k: 'kategori', label: 'Kategori', tipe: 'pilih', kosong: false, opsi: ['Guru', 'BK', 'TU', 'Pimpinan'] }, { k: 'jenis_kelamin', label: 'Jenis kelamin', tipe: 'pilih', kosong: false, opsi: [['L', 'Laki-laki'], ['P', 'Perempuan']] },
            { k: 'tempat_lahir', label: 'Tempat lahir', ph: 'mis. Ciamis' }, { k: 'tgl_lahir', label: 'Tanggal lahir', tipe: 'tanggal', bantu: 'Untuk kalender ulang tahun' }, { k: 'tmt', label: 'TMT (mulai mengabdi)', tipe: 'tanggal', bantu: 'Untuk menghitung lama pengabdian' }, { k: 'status_kepegawaian', label: 'Status kepegawaian', daftar: ['PNS DPK', 'PPPK', 'GTY', 'PTY', 'GTT', 'PTT', 'Honorer'] }, { k: 'no_wa', label: 'No. WhatsApp', tipe: 'hp', ph: '08xxxxxxxxxx' }, { k: 'email', label: 'Email', tipe: 'email' },
            { k: 'status', label: 'Status', tipe: 'pilih', kosong: false, opsi: [['aktif', 'Aktif'], ['nonaktif', 'Nonaktif / pindah']] }];
        },
        berkas: { label: 'Foto (opsional)', terima: 'image/*', kolom: 'foto_id', opsi: { maksPx: 600 } },
        sukses: false, setelahSimpan: function (r) { UI.toast('Tersimpan.' + (r && r._peranAkun ? ' Peran akun disesuaikan: ' + r._peranAkun + ' (wajib masuk ulang).' : ''), 'sukses'); Router.muatUlang(); }
      });
      ctx.aksi('kartu-pgw', function (x, b) { KartuID.cetakDari({ jenis: 'pegawai' }, 'Kartu Pegawai', b); });
      ctx.on('click', '[data-kartu-pgw]', function (e, b) { KartuID.cetakDari({ jenis: 'pegawai', NIP: b.dataset.kartuPgw }, 'Kartu Pegawai ' + b.dataset.kartuPgw, b); });
      ctx.aksi('akun-pgw', function (x, b) {
        UI.konfirmasi('Buat akun untuk semua pegawai aktif yang belum punya akun (username = NIP, sandi acak, wajib ganti saat login pertama)?', { judul: 'Buat Akun Pegawai', ok: 'Buat Akun' }).then(function (y) {
          if (y) UI.sibuk(b, TS('akun.buatMassal', { jenis: 'pegawai' }, ctx)).then(function (r) {
            if (!r.dibuat) return UI.toast('Semua pegawai sudah memiliki akun.', 'info');
            var baris = r.akun.map(function (a) { return [a.nama, a.username, a.sandi]; });
            var m = UI.modal({ judul: r.dibuat + ' akun dibuat', lebar: 'lebar', isi: '<div class="info" style="margin-bottom:12px">' + ik('alert') + '<span>Sandi tidak dapat dilihat lagi setelah jendela ditutup.</span></div><table class="t"><thead><tr><th>Nama</th><th>Username</th><th>Sandi</th></tr></thead><tbody>' + baris.map(function (b2) { return '<tr><td>' + esc(b2[0]) + '</td><td class="mono">' + esc(b2[1]) + '</td><td class="mono">' + esc(b2[2]) + '</td></tr>'; }).join('') + '</tbody></table>',
              kaki: '<button class="btn" id="pg-xl">' + ik('excel') + ' Unduh Excel</button><button class="btn emas" data-tutup>Selesai</button>' });
            $('#pg-xl', m.el).onclick = function () { XLSX.unduh('Akun Pegawai', [{ nama: 'Akun', baris: [['Nama', 'Username', 'Sandi Awal']].concat(baris) }]); };
          }, UI.galat);
        });
      });
    });
  }
});

/* tab khusus Super Admin dijaga: URL lama dari sesi lain tidak memicu FORBIDDEN */
function tabKM(q) { var t = q.tab || 'kelas'; return t === 'ortu' && !Sesi.punya('SA') ? 'kelas' : t; }
function tabNtf(q) { var t = q.tab || 'antrean'; return t === 'matriks' && !Sesi.punya('SA') ? 'antrean' : t; }
/* =====================================================================
 * DATA KELAS, MAPEL, PENUGASAN MENGAJAR, RELASI ORANG TUA
 * ===================================================================== */
Router.daftar('kelas-mapel', {
  judul: 'Data Kelas & Mapel', kerangka: 'tabel',
  sub: function () { return 'Rombel, mata pelajaran, penugasan mengajar & relasi orang tua'; },
  muat: function (q) {
    var t = tabKM(q);
    if (t === 'mapel') return [['res.list', { r: 'mapel' }]];
    if (t === 'penugasan') return [['res.list', { r: 'penugasan' }], ['res.list', { r: 'pegawai' }], ['res.list', { r: 'mapel' }], ['res.list', { r: 'kelas' }]];
    if (t === 'ortu') return [['res.list', { r: 'ortu-link' }], ['res.list', { r: 'akun' }], ['res.list', { r: 'siswa' }]];
    return [['res.list', { r: 'kelas' }], ['res.list', { r: 'pegawai' }]];
  },
  render: function (ctx) {
    return muatData(ctx).then(function (h) {
      if (ctx.basi()) return;
      var tab = tabKM(ctx.q), tulis = Sesi.kurikulum();
      var tabs = [['kelas', 'Kelas', 'layers'], ['mapel', 'Mata Pelajaran', 'book'], ['penugasan', 'Penugasan Mengajar', 'users']].concat(Sesi.punya('SA') ? [['ortu', 'Relasi Orang Tua', 'link']] : []);
      ctx.el.innerHTML = UI.tab(tabs, tab) + '<div id="t-km" class="mt"></div>';
      ctx.aksi('tab', function (d) { Router.ke('kelas-mapel', d.v === 'kelas' ? {} : { tab: d.v }); });
      var w = $('#t-km', ctx.el);
      if (tab === 'kelas') Sumber.tabel(w, ctx, h[0], {
        r: 'kelas', judul: 'Rombongan Belajar', ikon: 'layers', tulis: tulis, satuan: 'Kelas', labelHapus: 'nama', tombolTambah: 'Tambah Kelas', hapus: function (r) { return !r._jumlah; },
        kolom: [{ k: 'nama', label: 'Kelas', fmt: function (v) { return '<b>' + esc(v) + '</b>'; } }, { k: 'tingkat', label: 'Tingkat' }, { k: 'jurusan', label: 'Jurusan' }, { k: '_wali', label: 'Wali Kelas' }, { k: '_jumlah', label: 'Siswa Aktif', angka: true }, { k: 'tahun_ajaran', label: 'TA' }],
        filter: [{ k: 'tingkat', label: 'Tingkat' }], nilaiBaru: { tingkat: 'X', tahun_ajaran: Sesi.setting('TA_AKTIF', '') },
        bidang: [{ k: 'nama', label: 'Nama kelas', wajib: true, ph: 'mis. X-1' }, { k: 'tingkat', label: 'Tingkat', tipe: 'pilih', kosong: false, opsi: ['X', 'XI', 'XII'] }, { k: 'jurusan', label: 'Jurusan / peminatan', daftar: ['Umum', 'MIPA', 'IPS', 'MIPA/IPS'] },
          { k: 'wali_kelas', label: 'Wali kelas', tipe: 'pilih', opsi: opsiPegawai(h[1], ['Guru', 'BK', 'Pimpinan']) }, { k: 'tahun_ajaran', label: 'Tahun ajaran' }]
      });
      else if (tab === 'mapel') Sumber.tabel(w, ctx, h[0], {
        r: 'mapel', judul: 'Mata Pelajaran', ikon: 'book', tulis: tulis, satuan: 'Mapel', labelHapus: 'nama', tombolTambah: 'Tambah Mapel',
        kolom: [{ k: 'nama', label: 'Mata Pelajaran', fmt: function (v, r) { return '<b>' + esc(v) + '</b><div class="mini redup mono">' + esc(r.id) + '</div>'; } }, { k: 'kelompok', label: 'Kelompok' }, { k: 'kkm', label: 'KKM', angka: true }],
        filter: [{ k: 'kelompok', label: 'Kelompok' }], nilaiBaru: { kkm: 75 },
        bidang: [{ k: 'nama', label: 'Nama mapel', wajib: true, penuh: true }, { k: 'kelompok', label: 'Kelompok', tipe: 'pilih', opsi: ['Umum', 'Peminatan', 'Muatan Lokal', 'Keagamaan', 'Ekstrakurikuler'] }, { k: 'kkm', label: 'KKM', tipe: 'angka', min: 0, max: 100 }]
      });
      else if (tab === 'penugasan') {
        var jam = {}; h[0].forEach(function (p) { jam[p._guru] = (jam[p._guru] || 0) + (+p.jam_per_minggu || 0); });
        Sumber.tabel(w, ctx, h[0], {
          r: 'penugasan', judul: 'Penugasan Mengajar ' + Sesi.setting('TA_AKTIF', ''), ikon: 'users', tulis: tulis, satuan: 'Penugasan', labelHapus: '_mapel', tombolTambah: 'Tambah Penugasan',
          kolom: [{ k: '_guru', label: 'Guru', fmt: function (v, r) { return '<b>' + esc(v) + '</b><div class="mini redup">' + (jam[v] || 0) + ' JP/minggu total</div>'; } }, { k: '_mapel', label: 'Mapel' }, { k: '_kelas', label: 'Kelas' }, { k: 'jam_per_minggu', label: 'JP/Minggu', angka: true }, { k: 'tahun_ajaran', label: 'TA' }],
          filter: [{ k: '_guru', label: 'Guru' }, { k: '_kelas', label: 'Kelas' }, { k: '_mapel', label: 'Mapel' }], nilaiBaru: { jam_per_minggu: 2 },
          bidang: [{ k: 'NIP', label: 'Guru', tipe: 'pilih', wajib: true, penuh: true, opsi: opsiPegawai(h[1], ['Guru', 'BK', 'Pimpinan']) }, { k: 'id_mapel', label: 'Mata pelajaran', tipe: 'pilih', wajib: true, opsi: opsiDari(h[2], 'id', 'nama') },
            { k: 'id_kelas', label: 'Kelas', tipe: 'pilih', wajib: true, opsi: opsiDari(h[3], 'id', 'nama') }, { k: 'jam_per_minggu', label: 'Jam pelajaran per minggu', tipe: 'angka', min: 1, max: 12 }]
        });
      } else {
        var ortu = h[1].filter(function (u) { return String(u.role).split(',').indexOf('OT') >= 0; });
        Sumber.tabel(w, ctx, h[0], {
          r: 'ortu-link', judul: 'Relasi Akun Orang Tua ↔ Siswa', ikon: 'link', tulis: true, satuan: 'Relasi', labelHapus: '_ortu', tombolTambah: 'Hubungkan',
          kolom: [{ k: '_ortu', label: 'Akun Orang Tua' }, { k: '_nama', label: 'Siswa', fmt: function (v, r) { return selSiswa(v, r); } }, { k: 'hubungan', label: 'Hubungan' }],
          filter: [{ k: '_kelas', label: 'Kelas' }, { k: 'hubungan', label: 'Hubungan' }], nilaiBaru: { hubungan: 'Orang Tua' },
          bidang: [{ k: 'id_user_ortu', label: 'Akun orang tua', tipe: 'pilih', wajib: true, penuh: true, opsi: ortu.map(function (u) { return [u.id, u.nama + ' (' + u.username + ')']; }) }, { k: 'NIS', label: 'Siswa', tipe: 'pilih', wajib: true, penuh: true, opsi: opsiSiswa(h[2]) },
            { k: 'hubungan', label: 'Hubungan', tipe: 'pilih', kosong: false, opsi: ['Orang Tua', 'Ayah', 'Ibu', 'Wali'] }]
        });
      }
    });
  }
});

/* =====================================================================
 * ULANG TAHUN (BIRTHDAY) — ucapan WA via antrean
 * ===================================================================== */
var TEMPLAT_ULTAH = "Assalamu'alaikum warahmatullahi wabarakatuh.\nSelamat milad untuk {nama} 🎉\nSemoga Allah SWT melimpahkan keberkahan umur, kesehatan, ilmu yang bermanfaat, dan menjadikan pribadi yang semakin bertakwa. Aamiin.\n— Keluarga Besar {institusi}";
/* ---------- KALENDER ULANG TAHUN (Guru & Tendik / Peserta Didik) ----------
 * Variabel untaian: {sapaan} {nama} {ke} {usia} {abdi} {sekolah} {kelas} {ortu} {cita} {tempat} */
var UNTAIAN = {
  Pegawai: {
    doa: [
      "Assalamu'alaikum warahmatullahi wabarakatuh.\n\nBarakallahu fii umrik, {sapaan} {nama} 🤲\nDi usia yang ke-{ke} ini, semoga Allah SWT melimpahkan keberkahan umur, kesehatan yang sempurna, rezeki yang halal lagi berkah, serta menjadikan setiap ilmu yang {sapaan} ajarkan sebagai amal jariyah yang terus mengalir pahalanya.\n\nAamiin ya Rabbal 'alamin.\n— Keluarga Besar {sekolah}",
      "Bismillahirrahmanirrahim.\nSelamat milad ke-{ke}, {sapaan} {nama} 🌙\n\nAllahumma thawwil 'umurahu fii tha'atik — Ya Allah, panjangkanlah umurnya dalam ketaatan kepada-Mu, lapangkan rezekinya, sehatkan jasmani dan ruhaninya, serta kumpulkan beliau bersama keluarga tercinta di surga-Mu kelak.\n\nAllahumma baarik. 🤲\n— {sekolah}",
      "Barakallahu laka wa baraka 'alaika, {sapaan} {nama}.\n\nSemoga bertambahnya usia menjadi tanda bertambahnya iman, ilmu, dan amal shalih. Semoga Allah menjaga {sapaan} dalam kebaikan, memudahkan setiap urusan, dan membalas setiap tetes lelah mendidik dengan pahala yang berlipat. 🌿\n\nSelamat milad ke-{ke}.\n— Keluarga Besar {sekolah}",
      "Assalamu'alaikum, {sapaan} {nama} 😊\n\nDi hari milad ke-{ke} ini, kami panjatkan doa: semoga Allah SWT memberkahi sisa umur {sapaan}, menjadikan hati senantiasa tenang, keluarga sakinah mawaddah wa rahmah, dan setiap langkah bernilai ibadah.\n\nRabbana atina fid-dunya hasanah wa fil-akhirati hasanah. Aamiin. 🤲\n— {sekolah}"
    ],
    puisi: [
      "Selamat milad, {sapaan} {nama} 🌷\n\nWaktu berjalan menitipkan usia,\ndi setiap langkah ada cahaya yang {sapaan} jaga.\nPada lembar ke-{ke} kehidupan ini,\nsemoga bahagia tumbuh seperti doa yang tak pernah henti.\n\nTerima kasih telah menjadi pelita di {sekolah}. 🤍",
      "Ada yang tak pernah lelah menyalakan lentera,\nmenuntun langkah-langkah kecil menuju cita.\nItulah {sapaan} {nama} — di usia ke-{ke} ini,\nsemoga hidup senantiasa dipeluk ridha Ilahi. 🌙\n\nSelamat milad, salam hangat dari keluarga besar {sekolah}.",
      "Usia bukan sekadar hitungan tahun,\nia adalah jejak sabar dan ikhlas yang tertuang.\nSelamat milad ke-{ke}, {sapaan} {nama},\nsemoga setiap hari menjadi taman yang berbunga. 🌸\n\nDengan cinta dan doa,\n— Keluarga Besar {sekolah}",
      "Di antara riuh kelas dan tumpukan tugas,\nada hati yang terus memberi tanpa batas.\nHari ini kami ingin berkata dengan jujur:\nterima kasih, {sapaan} {nama}, semoga hidupmu selalu mujur. ✨\n\nSelamat milad ke-{ke}!\n— {sekolah}"
    ],
    apresiasi: [
      "Selamat ulang tahun ke-{ke}, {sapaan} {nama}! 🎉\n\nTerima kasih atas dedikasi {abdi} mengabdi di {sekolah}. Ketulusan, kesabaran, dan kerja keras {sapaan} menjadi inspirasi bagi kami semua.\nSemoga sehat selalu, bahagia bersama keluarga, dan terus berkarya. 🙏\n\n— Kepala Sekolah & Keluarga Besar {sekolah}",
      "Happy milad ke-{ke}, {sapaan} {nama}! 🎂\n\n{abdi_kalimat} Kami bangga dan bersyukur memiliki rekan kerja yang amanah dan penuh semangat seperti {sapaan}.\nSemoga tahun ini membawa lebih banyak keberkahan, prestasi, dan kebahagiaan. 🌟\n\n— Keluarga Besar {sekolah}",
      "Assalamu'alaikum, {sapaan} {nama}.\n\nAtas nama keluarga besar {sekolah}, kami mengucapkan selamat milad ke-{ke}. Terima kasih untuk setiap senyum, ilmu, dan pengorbanan yang {sapaan} berikan untuk sekolah dan anak-anak kita. 💚\nSemoga Allah membalas dengan sebaik-baik balasan.\n\nSalam hormat,\n— {sekolah}"
    ]
  },
  Siswa: {
    doa: [
      "Assalamu'alaikum warahmatullahi wabarakatuh, {ortu}.\n\nKeluarga besar {sekolah} mengucapkan selamat milad ke-{ke} untuk Ananda {nama} (Kelas {kelas}) 🎉\nSemoga Allah SWT menjadikan Ananda anak yang shalih/shalihah, cerdas, berbakti kepada orang tua, sehat selalu, dan dimudahkan meraih cita-citanya. Aamiin. 🤲\n\n— Wali Kelas & Keluarga Besar {sekolah}",
      "Barakallahu fii umrik, Ananda {nama} 🌙\n\nDi usia ke-{ke}, semoga Allah menambahkan iman, ilmu, dan akhlak mulia; menjaga Ananda dari keburukan; serta menjadikan Ananda penyejuk hati Ayah dan Bunda.\n\nAllahumma baarik. 🤲\n— {sekolah}",
      "Bismillah. Selamat milad, Ananda {nama}! 🎂\n\nRabbi habli minas-shalihin — semoga Ananda tumbuh menjadi generasi Qur'ani yang shalih/shalihah, rajin belajar, dan bermanfaat bagi umat. Semoga cita-cita menjadi {cita} dimudahkan Allah. Aamiin.\n\n— Keluarga Besar {sekolah}"
    ],
    puisi: [
      "Selamat milad, Ananda {nama} 🌷\n\nUsiamu kini genap {ke},\nlangkahmu kian mantap menuju cita.\nTeruslah belajar dengan hati yang riang,\nsemoga hidupmu selalu dalam lindungan Sang Penyayang. 🌙\n\nDengan sayang,\n— Guru-guru {sekolah}",
      "Bintang kecil di kelas {kelas},\nhari ini usiamu bertambah satu.\nSemoga ilmu menjadi sayapmu,\ndan akhlak mulia menjadi mahkotamu. ✨\n\nSelamat milad ke-{ke}, Ananda {nama}!\n— {sekolah}",
      "Hari ini mentari tersenyum lebih hangat,\nkarena Ananda {nama} berulang tahun ke-{ke}.\nTetaplah semangat, jangan lelah berbuat baik,\nkami selalu bangga dan mendoakanmu. 🌻\n\n— Keluarga Besar {sekolah}"
    ],
    apresiasi: [
      "Selamat ulang tahun ke-{ke}, Ananda {nama}! 🎉\n\nTerima kasih telah menjadi bagian dari keluarga besar {sekolah} selama {abdi}. Teruslah menjadi pribadi yang disiplin, sopan, dan berprestasi. Kami bangga padamu! 🌟\n\n— Wali Kelas {kelas}",
      "{ortu}, selamat! Ananda {nama} hari ini genap {ke} tahun 🎂\n\nSemoga Ananda semakin dewasa dalam bersikap, makin semangat belajar, dan menjadi kebanggaan keluarga serta sekolah. Terima kasih atas kepercayaan Ayah/Bunda kepada {sekolah}. 🙏",
      "Happy birthday, {nama}! 🎈\n\nSemoga di usia ke-{ke} ini kamu makin rajin, makin shalih/shalihah, dan makin dekat dengan impian menjadi {cita}. Tetap semangat belajar ya!\n\n— Guru-gurumu di {sekolah}"
    ]
  }
};
var Ultah = {
  KAT: [['doa', 'Doa Islami', 'masjid'], ['puisi', 'Puisi Kalbu', 'star'], ['apresiasi', 'Apresiasi', 'heart']],
  tb: function (o) { return !o ? '' : o.th + ' Tahun ' + o.bln + ' Bulan'; },
  tglBulan: function (s) { var m = String(s || '').match(/^\d{4}-(\d{2})-(\d{2})/); return m ? +m[2] + ' ' + BULAN[+m[1] - 1] : '–'; },
  sapaan: function (x) { return x.jk === 'P' ? 'Ibu' : x.jk === 'L' ? 'Bapak' : 'Bapak/Ibu'; },
  isi: function (t, x) {
    var sek = Sesi.setting('NAMA_SEKOLAH', '') || (Cetak.sekolah() || {}).nama || 'sekolah kita', abdi = x.abdi ? (x.abdi.th ? x.abdi.th + ' tahun ' : '') + (x.abdi.bln ? x.abdi.bln + ' bulan' : '') : '';
    var v = { sapaan: this.sapaan(x), nama: x.nama, ke: x.ke, usia: this.tb(x.usia), abdi: abdi ? 'selama ' + abdi.trim() : 'selama ini', sekolah: sek, kelas: x.kelas || '', ortu: !x.ortu ? 'Bapak/Ibu' : /^(bpk|bapak|ibu|ayah|bunda|hj?|drs?)\.?\s/i.test(x.ortu) ? x.ortu : 'Bapak/Ibu ' + x.ortu, cita: (x.cita || 'orang yang bermanfaat').toLowerCase(), tempat: x.tempat_lahir || '',
      abdi_kalimat: abdi ? 'Sudah ' + abdi.trim() + ' ' + this.sapaan(x) + ' membersamai perjalanan ' + sek + '.' : 'Terima kasih atas pengabdian ' + this.sapaan(x) + ' selama ini.' };
    return String(t).replace(/\{(\w+)\}/g, function (m, k) { return v[k] != null ? v[k] : m; });
  },
  /* untaian berbeda per orang (indeks diputar) agar kiriman massal tidak seragam */
  pilihan: function (x, kat, i) { var d = UNTAIAN[x.jenis === 'Siswa' ? 'Siswa' : 'Pegawai'][kat]; return d[((i % d.length) + d.length) % d.length]; },
  sisaLabel: function (x) { return x.hari === 0 ? 'Hari Ini!' : x.hari === 1 ? 'Besok' : x.hari + ' Hari Lagi'; },
  kartu: function (x, i, urutan) {
    var siswa = x.jenis === 'Siswa', dekat = urutan < 3 || x.hari === 0, tag = [];
    if (siswa) { tag.push(['hijau', 'Kelas ' + x.kelas]); if (x.program) tag.push(['', x.program]); }
    else { tag.push(['hijau', x.peran || x.kategori]); if (x.status_kep) tag.push(['', x.status_kep]); }
    var baris = [['cake', 'Tanggal Milad', this.tglBulan(x.tgl_lahir) + (x.tempat_lahir ? ' (' + x.tempat_lahir + ')' : '')],
      ['clock', 'Usia Saat Ini', x.hari === 0 ? '<b>Genap ' + x.ke + ' Tahun</b> <small>(Tepat Hari Ini)</small>' : esc(this.tb(x.usia)) + ' <small>(Menuju Ke-' + x.ke + ' Thn)</small>', 1]];
    if (siswa) baris.push(['graduation', 'Lama Belajar', x.abdi ? esc(this.tb(x.abdi)) + ' <small>(masuk ' + esc(x.tahun_masuk) + ')</small>' : '<span class="redup">tahun masuk belum diisi</span>', 1], ['users', 'Orang Tua / Wali', esc(x.ortu || '–')]);
    else baris.push(['heart', 'Pengabdian (TMT)', x.abdi ? esc(this.tb(x.abdi)) : '<span class="redup">TMT belum diisi</span>', 1]);
    baris.push(['whatsapp', siswa ? 'WhatsApp Orang Tua' : 'WhatsApp Aktif', x.hp ? esc(x.hp) : '<span class="redup">belum diisi</span>', 1]);
    return '<article class="ut-kartu' + (dekat ? ' dekat' : '') + (x.hari === 0 ? ' hariini' : '') + '">' +
      '<div class="ut-atas"><span class="ut-urut">Urutan Terdekat #' + (urutan + 1) + '</span><span class="ut-sisa">' + ik(x.hari === 0 ? 'cake' : dekat ? 'cake' : 'clock', 'k') + ' ' + this.sisaLabel(x) + '</span></div>' +
      '<div class="ut-profil"><span class="ut-foto">' + (x.foto ? '<img loading="lazy" src="' + esc(Drive.gambar(x.foto, 200)) + '" alt="" onerror="this.remove()">' : '') + esc(F.inisial(x.nama)) + '<i>' + ik('cake', 'k') + '</i></span>' +
      '<div class="ut-identitas"><div class="ut-tag">' + tag.map(function (t) { return '<span class="' + t[0] + '">' + esc(t[1]) + '</span>'; }).join('') + '</div><h4 title="' + esc(x.nama) + '">' + esc(x.nama) + '</h4><small>' + esc(siswa ? 'NIS ' + x.id + (x.cita ? ' · Cita-cita: ' + x.cita : '') : x.jabatan) + '</small></div></div>' +
      '<dl class="ut-info">' + baris.map(function (b) { return '<div><dt>' + ik(b[0], 'k') + ' ' + b[1] + ':</dt><dd>' + (b[3] ? b[2] : esc(b[2])) + '</dd></div>'; }).join('') + '</dl>' +
      '<div class="ut-templat">' + this.KAT.map(function (k) { return '<button type="button" class="' + k[0] + '" data-tpl="' + k[0] + '" data-x="' + i + '">' + ik(k[2], 'k') + ' ' + k[1] + '</button>'; }).join('') + '</div>' +
      '<button type="button" class="ut-kirim" data-tpl="doa" data-x="' + i + '">' + ik('whatsapp', 'k') + ' Kirim Ucapan Humanis & Menyentuh Hati</button></article>';
  },
  saring: function (list, st, hari) {
    var u = st.urut || 'dekat', cari = String(st.cari || '').toLowerCase(), bln = hari.slice(5, 7), a = list.filter(function (x) {
      if (cari && x.nama.toLowerCase().indexOf(cari) < 0 && String(x.id).indexOf(cari) < 0) return false;
      if (st.kelas && x.id_kelas !== st.kelas) return false;
      if (u === '30') return x.hari <= 30;
      if (u === 'bulan') return x.tgl_lahir.slice(5, 7) === bln;
      if (/^m\d\d$/.test(u)) return x.tgl_lahir.slice(5, 7) === u.slice(1);
      return true;
    });
    if (u === 'nama') a.sort(function (x, y) { return x.nama < y.nama ? -1 : 1; });
    else if (u === 'usia') a.sort(function (x, y) { return x.tgl_lahir < y.tgl_lahir ? -1 : 1; });
    else if (u === 'abdi') a.sort(function (x, y) { return ((y.abdi ? y.abdi.th * 12 + y.abdi.bln : -1) - (x.abdi ? x.abdi.th * 12 + x.abdi.bln : -1)); });
    else if (/^m\d\d$/.test(u)) a.sort(function (x, y) { return x.tgl_lahir.slice(8) < y.tgl_lahir.slice(8) ? -1 : 1; });
    return a;
  },
  modal: function (ctx, x, kat, nomor) {
    var self = this, siswa = x.jenis === 'Siswa', idx = nomor || 0;
    var tujuan = [];
    if (x.hp) tujuan.push(['ortu', siswa ? 'WA Orang Tua (' + x.hp + ')' : 'WhatsApp ' + x.hp, x.hp]);
    if (siswa && x.hp_siswa) tujuan.push(['siswa', 'WA Ananda (' + x.hp_siswa + ')', x.hp_siswa]);
    var m = UI.modal({ judul: 'Untaian Ucapan · ' + x.nama, lebar: 'lebar', isi:
      '<div class="ut-m-kat">' + self.KAT.map(function (k) { return '<button type="button" class="' + k[0] + (k[0] === kat ? ' on' : '') + '" data-mkat="' + k[0] + '">' + ik(k[2], 'k') + ' ' + k[1] + '</button>'; }).join('') + '</div>' +
      '<div class="ut-m-var" id="ut-var"></div><label class="ut-m-lbl">Pesan (boleh diubah sebelum dikirim)</label><textarea class="masukan" id="ut-teks" rows="10"></textarea>' +
      '<div class="ut-m-aksi">' + (tujuan.length ? tujuan.map(function (t) { return '<a class="btn hijau" target="_blank" rel="noopener" data-wa="' + t[0] + '" href="#">' + ik('whatsapp', 'k') + ' Kirim ke ' + esc(t[1]) + '</a>'; }).join('') : '<span class="mini redup">Nomor WhatsApp belum diisi di data ' + (siswa ? 'siswa' : 'pegawai') + '.</span>') +
      '<button type="button" class="btn" data-acak>' + ik('refresh', 'k') + ' Untaian lain</button>' + (x.hp ? '<button type="button" class="btn emas" data-antre>' + ik('send', 'k') + ' Masukkan Antrean WA Otomatis</button>' : '') + '</div>' });
    var el = m.el || document.querySelector('.modal:last-of-type') || document.body, q = function (s) { return el.querySelector(s); };
    var gambar = function () {
      var d = UNTAIAN[siswa ? 'Siswa' : 'Pegawai'][kat];
      q('#ut-var').innerHTML = d.map(function (t, i) { return '<button type="button" class="ut-m-v' + (i === idx % d.length ? ' on' : '') + '" data-v="' + i + '"><b>Untaian ' + (i + 1) + '</b><span>' + esc(self.isi(t, x).replace(/\s+/g, ' ').slice(0, 120)) + '…</span></button>'; }).join('');
      q('#ut-teks').value = self.isi(d[idx % d.length], x); perbarui();
    };
    var perbarui = function () { tujuan.forEach(function (t) { var a = q('[data-wa="' + t[0] + '"]'); if (a) a.href = waLink(t[2], q('#ut-teks').value); }); };
    el.addEventListener('click', function (e) {
      var b = e.target.closest('[data-mkat],[data-v],[data-acak],[data-antre]'); if (!b) return;
      if (b.dataset.mkat) { kat = b.dataset.mkat; idx = 0; Array.prototype.forEach.call(el.querySelectorAll('[data-mkat]'), function (z) { z.classList.toggle('on', z === b); }); gambar(); }
      else if (b.dataset.v != null) { idx = +b.dataset.v; gambar(); }
      else if (b.hasAttribute('data-acak')) { idx++; gambar(); }
      else if (b.hasAttribute('data-antre')) UI.sibuk(b, TS('ultah.kirim', { daftar: [{ jenis: x.jenis, id: x.id, pesan: q('#ut-teks').value }] }, ctx)).then(function (r) { UI.toast(r.pesan, r.jumlah ? 'sukses' : 'info'); if (m.tutup) m.tutup(); }, UI.galat);
    });
    q('#ut-teks').addEventListener('input', perbarui);
    gambar();
  },
  render: function (ctx) {
    var self = this;
    return muatData(ctx).then(function (h) {
      if (ctx.basi()) return;
      var d = h[0], st = ctx.st[d.jenis] = ctx.st[d.jenis] || {}, siswa = d.jenis === 'Siswa', S = d.stat, t0 = S.terdekat, satuan = siswa ? 'Siswa' : 'Pegawai';
      st.urut = st.urut || 'dekat'; st.batas = st.batas || 24;
      var tab = '<div class="ab-tab">' + UI.tab([['guru', 'Guru & Tendik', 'users'], ['siswa', 'Peserta Didik', 'graduation']], siswa ? 'siswa' : 'guru') + '</div>';
      ctx.aksi('tab', function (v) { Router.ke('birthday', v.v === 'siswa' ? { tab: 'siswa' } : {}); });
      var kelas = {}; if (siswa) d.list.forEach(function (x) { kelas[x.id_kelas] = x.kelas; });
      var urutOpsi = [['dekat', 'Urutan Terdekat (Semua Bulan)'], ['30', 'Milad 30 Hari ke Depan'], ['bulan', 'Milad Bulan Berjalan'], ['nama', 'Abjad Nama (A–Z)'], ['usia', 'Usia Tertua']].concat(siswa ? [] : [['abdi', 'Pengabdian Terlama']]).concat(BULAN.map(function (b, i) { return ['m' + ('0' + (i + 1)).slice(-2), 'Bulan ' + b]; }));
      ctx.el.innerHTML = tab + '<section class="ut-hero"><div class="ut-hero-isi"><div class="ut-pil"><span class="emas">Apresiasi Kekeluargaan & Humanis</span><span>Diurutkan dari Milad Terdekat</span></div>' +
        '<h2>' + ik('cake') + ' Kalender Ulang Tahun (Birthday) ' + (siswa ? 'Peserta Didik' : 'Guru & Tendik') + '</h2><p>' + (siswa ? 'Seluruh peserta didik aktif' : 'Daftar pendidik & tenaga kependidikan') + ' disusun otomatis dari waktu ulang tahun paling dekat hingga paling lama, lengkap dengan untaian doa & apresiasi yang menyentuh hati.</p></div>' +
        '<div class="ut-hero-kanan"><select class="ut-pilih" id="ut-urut" aria-label="Urutan">' + urutOpsi.map(function (o) { return '<option value="' + o[0] + '">' + o[1] + '</option>'; }).join('') + '</select>' +
        (S.hariIni ? '<button type="button" class="btn emas" data-aksi="massal">' + ik('send', 'k') + ' Kirim Massal Hari Ini (' + S.hariIni + ')</button>' : '') + '</div></section>' +
        '<div class="ut-kpi">' +
        '<div class="ut-k merah"><div><small>Ulang Tahun Paling Dekat</small><b class="nama">' + (t0 ? esc(t0.nama) : '–') + '</b><em>' + ik('clock', 'k') + ' ' + (t0 ? self.sisaLabel(t0) + ' (' + self.tglBulan(t0.milad) + ')' : 'Belum ada data') + '</em></div><span>' + ik('cake') + '</span></div>' +
        '<div class="ut-k hijau"><div><small>Milad dalam 30 Hari ke Depan</small><b>' + S.n30 + ' <i>' + satuan + '</i></b><em>Siap dikirim doa & apresiasi WA</em></div><span>' + ik('calendar') + '</span></div>' +
        '<div class="ut-k emas"><div><small>Milad Bulan Berjalan Ini</small><b>' + S.bulanIni + ' <i>' + satuan + '</i></b><em>' + BULAN[+d.hari.slice(5, 7) - 1] + ' · Keluarga Besar Sekolah</em></div><span>' + ik('award') + '</span></div>' +
        '<div class="ut-k hijau-tua"><div><small>' + (siswa ? 'Total Peserta Didik' : 'Total Keluarga Pendidik & TU') + '</small><b>' + S.total + ' <i>' + (siswa ? 'Generasi Qur\'ani' : 'Insan Mulia') + '</i></b><em>Tersusun dari terdekat s/d terlama</em></div><span>' + ik('heart') + '</span></div></div>' +
        (d.tanpaTanggal ? '<div class="info" style="margin:0 0 14px">' + ik('info') + '<span><b>' + d.tanpaTanggal + ' ' + satuan.toLowerCase() + '</b> belum punya tanggal lahir sehingga tidak tampil' + (d.tanpaNama.length ? ': ' + esc(d.tanpaNama.slice(0, 5).join(', ')) + (d.tanpaTanggal > 5 ? ', …' : '') : '') + '. Lengkapi di menu ' + (siswa ? 'Data Siswa' : 'Data Guru & Tendik') + '.</span></div>' : '') +
        '<div class="ut-alat"><input class="ut-cari" id="ut-cari" type="search" placeholder="Cari nama' + (siswa ? ' / NIS' : '') + '…" aria-label="Cari">' +
        (siswa ? '<select class="ut-pilih" id="ut-kelas" aria-label="Kelas"><option value="">Semua kelas</option>' + Object.keys(kelas).sort().map(function (k) { return '<option value="' + esc(k) + '">' + esc(kelas[k]) + '</option>'; }).join('') + '</select>' : '') +
        '<span class="mini redup" id="ut-n"></span></div><div class="ut-grid" id="ut-grid"></div><div class="ut-lagi" id="ut-lagi"></div>';
      $('#ut-urut', ctx.el).value = st.urut; $('#ut-cari', ctx.el).value = st.cari || ''; if ($('#ut-kelas', ctx.el)) $('#ut-kelas', ctx.el).value = st.kelas || '';
      var tampil = [];
      var gambar = function () {
        tampil = self.saring(d.list, st, d.hari);
        var dekatUrut = {}; d.list.forEach(function (x, i) { dekatUrut[x.jenis + x.id] = i; });
        $('#ut-grid', ctx.el).innerHTML = tampil.length ? tampil.slice(0, st.batas).map(function (x, i) { return self.kartu(x, i, dekatUrut[x.jenis + x.id]); }).join('') : kosong('Tidak ada ' + satuan.toLowerCase() + ' yang cocok.', 'cake');
        $('#ut-n', ctx.el).textContent = tampil.length + ' ' + satuan.toLowerCase() + ' ditampilkan';
        $('#ut-lagi', ctx.el).innerHTML = tampil.length > st.batas ? '<button type="button" class="btn" data-aksi="lagi">' + ik('chevD', 'k') + ' Tampilkan ' + Math.min(24, tampil.length - st.batas) + ' lagi (sisa ' + (tampil.length - st.batas) + ')</button>' : '';
      };
      gambar();
      $('#ut-urut', ctx.el).onchange = function (e) { st.urut = e.target.value; st.batas = 24; gambar(); };
      $('#ut-cari', ctx.el).oninput = debounce(function (e) { st.cari = e.target.value; st.batas = 24; gambar(); }, 200);
      if ($('#ut-kelas', ctx.el)) $('#ut-kelas', ctx.el).onchange = function (e) { st.kelas = e.target.value; st.batas = 24; gambar(); };
      ctx.aksi('lagi', function () { st.batas += 24; gambar(); });
      ctx.on('click', '[data-tpl]', function (e, b) { var x = tampil[+b.dataset.x]; if (x) self.modal(ctx, x, b.dataset.tpl, d.list.indexOf(x)); });
      ctx.aksi('massal', function () {
        var hariIni = d.list.filter(function (x) { return x.hari === 0 && x.hp; });
        if (!hariIni.length) return UI.toast('Belum ada nomor WA untuk yang berulang tahun hari ini.', 'info');
        var daftar = hariIni.map(function (x, i) { return { jenis: x.jenis, id: x.id, pesan: self.isi(self.pilihan(x, self.KAT[i % 3][0], i), x) }; });
        UI.konfirmasi('Kirim ucapan ke <b>' + daftar.length + ' ' + satuan.toLowerCase() + '</b> yang berulang tahun hari ini? Untaian dipilih bergantian (doa, puisi, apresiasi) sehingga tiap pesan berbeda, lalu dikirim bertahap lewat antrean WA.', { ok: 'Kirim ke Antrean' }).then(function (y) {
          if (y) TS('ultah.kirim', { daftar: daftar }, ctx).then(function (r) { UI.toast(r.pesan, r.jumlah ? 'sukses' : 'info'); }, UI.galat);
        });
      });
    });
  }
};
Router.daftar('birthday', {
  judul: 'Ulang Tahun', kerangka: 'kartu',
  sub: function (q) { return q.tab === 'siswa' ? 'Kalender milad peserta didik · ucapan ke WhatsApp orang tua' : 'Kalender milad guru & tendik · usia, pengabdian & untaian doa'; },
  muat: function (q) { return [['ultah.kalender', { jenis: q.tab === 'siswa' ? 'Siswa' : 'Pegawai' }]]; },
  render: function (ctx) { return Ultah.render(ctx); }
});

/* =====================================================================
 * NOTIFIKASI WA & CRM KONTAK
 * ===================================================================== */
var Notif = {
  warna: function (s) { return s === 'Terkirim' ? 'hijau' : s === 'Gagal' ? 'merah' : s === 'Antri' || s === 'Berjalan' ? 'emas' : ''; },
  antrean: function (ctx, el, d) {
    var st = d.stat, sa = Sesi.punya('SA');
    el.innerHTML = (!d.waAktif || !d.tokenAda ? '<div class="info" style="margin-bottom:16px;border-color:var(--emas)">' + ik('alert') + '<span>' + (!d.tokenAda ? 'Token Fonnte belum diisi. ' : '') + (!d.waAktif ? 'Saklar WhatsApp masih <b>TIDAK</b> — pesan tidak dikirim. ' : '') + (sa ? 'Atur di <a href="#/pengaturan">Konfigurasi Sistem</a>.' : 'Hubungi Super Admin.') + '</span></div>' : '') +
      '<div class="grid g4" style="margin-bottom:18px">' + kpi({ t: 'Antri', n: st.antri, ikon: 'clock', warna: 'emas' }) + kpi({ t: 'Terkirim', n: st.terkirim, ikon: 'checkCircle' }) + kpi({ t: 'Gagal', n: st.gagal, ikon: 'xCircle', warna: 'merah' }) + kpi({ t: 'Dibatalkan', n: st.batal, ikon: 'x', warna: 'biru' }) + '</div><div id="t-ant"></div>';
    Tabel.buat($('#t-ant', el), {
      judul: 'Antrean Notifikasi (300 terbaru)', ikon: 'chat', data: d.rows, st: ctx.st.ant = ctx.st.ant || {}, cari: 'Cari penerima / isi…', cariJuga: ['pesan', 'event'], urutAwal: ['dibuat', -1], ekspor: { nama: 'Antrean Notifikasi' },
      kolom: [{ k: 'dibuat', label: 'Dibuat', fmt: function (v) { return F.tglJam(v); } }, { k: 'kanal', label: 'Kanal', fmt: function (v) { return v === 'WA' ? ik('whatsapp', 'k') + ' WA' : ik('mail', 'k') + ' Email'; } },
        { k: 'nama_penerima', label: 'Penerima', fmt: function (v, r) { return '<b>' + esc(v || '-') + '</b><div class="mini redup mono">' + esc(r.tujuan) + '</div>'; } }, { k: 'event', label: 'Kejadian' },
        { k: 'pesan', label: 'Pesan', fmt: function (v) { return '<div class="mini potong" style="max-width:300px">' + esc(v) + '</div>'; } },
        { k: 'status', label: 'Status', fmt: function (v, r) { return lencana(v, Notif.warna(v)) + (r.percobaan ? '<div class="mini redup">' + r.percobaan + '× coba</div>' : ''); } }],
      filter: [{ k: 'status', label: 'Status' }, { k: 'kanal', label: 'Kanal' }, { k: 'event', label: 'Kejadian' }],
      alat: '<button class="btn kecil" data-aksi="kuras">' + ik('send', 'k') + ' Proses Sekarang</button>' + (sa ? '<button class="btn kecil" data-aksi="ulang">' + ik('refresh', 'k') + ' Ulangi yang Gagal</button><button class="btn kecil emas" data-aksi="uji">' + ik('whatsapp', 'k') + ' Kirim Uji</button>' : ''),
      klik: function (r) { UI.modal({ judul: 'Notifikasi ' + r.id, isi: '<table class="t">' + [['Kanal', r.kanal], ['Tujuan', r.tujuan], ['Penerima', r.nama_penerima], ['Subjek', r.subjek], ['Kejadian', r.event], ['Status', r.status], ['Dibuat', F.tglJam(r.dibuat)], ['Dikirim', r.dikirim ? F.tglJam(r.dikirim) : '-'], ['Respon gateway', r.respon]].map(function (x) { return '<tr><td class="redup" style="width:28%">' + x[0] + '</td><td>' + esc(x[1] || '–') + '</td></tr>'; }).join('') + '</table><div class="mini redup" style="margin:12px 0 4px">Isi pesan</div><div style="white-space:pre-wrap;background:var(--hijau-lembut);padding:12px;border-radius:12px">' + esc(r.pesan) + '</div>' }); },
      kosong: 'Antrean kosong.', ikonKosong: 'chat'
    });
    ctx.aksi('kuras', function (x, b) { UI.sibuk(b, API.panggil('notif.kuras', {})).then(function (r) { UI.toast('Diproses: ' + ((r && r.dikirim) || 0) + ' pesan.', 'sukses'); Data.hapusSemua(); Router.muatUlang(); }, UI.galat); });
    ctx.aksi('ulang', function (x, b) { UI.sibuk(b, TS('notif.ulang', {}, ctx)).then(function (r) { UI.toast(r.jumlah + ' pesan gagal dimasukkan ulang ke antrean.', 'sukses'); Router.muatUlang(); }, UI.galat); });
    ctx.aksi('uji', function () { UI.formModal({ judul: 'Kirim Pesan Uji', tombol: 'Kirim', sukses: false, bidang: [{ k: 'hp', label: 'Nomor WhatsApp tujuan', tipe: 'hp', wajib: true, ph: '08xxxxxxxxxx' }], simpan: function (d) { return TS('notif.uji', d, ctx); }, setelah: function (r) { UI.toast(r.pesan, 'sukses'); Router.muatUlang(); } }); });
  },
  matriks: function (ctx, el, rows) {
    el.innerHTML = '<div class="info" style="margin-bottom:16px">' + ik('info') + '<span>Lapis 2 dari dua lapis saklar: matriks per kejadian. Lapis 1 (saklar utama WA/Email) ada di Konfigurasi Sistem. Variabel: <span class="mono">{nama} {siswa} {kelas} {institusi} {link}</span> dan variabel khusus tiap kejadian.</span></div>' +
      rows.map(function (r, i) {
        return '<div class="kartu" style="margin-bottom:12px"><div class="baris antara"><div><b>' + esc(r.label) + '</b><div class="mini redup mono">' + esc(r.event) + '</div></div><div class="baris"><label class="centang"><input type="checkbox" data-mx="' + i + '" data-f="wa"' + (r.wa ? ' checked' : '') + '> ' + ik('whatsapp', 'k') + ' WA</label><label class="centang"><input type="checkbox" data-mx="' + i + '" data-f="email"' + (r.email ? ' checked' : '') + '> ' + ik('mail', 'k') + ' Email</label></div></div>' +
          '<textarea class="masukan mono" data-mx="' + i + '" data-f="pesan" rows="4" style="margin-top:10px;width:100%;font-size:12.5px">' + esc(r.pesan) + '</textarea></div>';
      }).join('') + '<div class="baris" style="justify-content:flex-end"><button class="btn emas" data-aksi="simpan-mx">' + ik('check', 'k') + ' Simpan Matriks</button></div>';
    ctx.aksi('simpan-mx', function (x, b) {
      var daftar = rows.map(function (r, i) { var g = function (f) { return $('[data-mx="' + i + '"][data-f="' + f + '"]', el); }; return { event: r.event, wa: g('wa').checked, email: g('email').checked, pesan: g('pesan').value }; });
      UI.sibuk(b, TS('notif.simpanMatriks', { daftar: daftar }, ctx)).then(function () { UI.toast('Matriks notifikasi tersimpan.', 'sukses'); Router.muatUlang(); }, UI.galat);
    });
  },
  blast: function (ctx, el, rows) {
    el.innerHTML = '<div class="info" style="margin-bottom:16px">' + ik('shield') + '<span>Blast dikirim ber-batch (10/20/50) dengan jeda acak antar pesan untuk melindungi nomor dari pemblokiran. Kontak <b>opt-out</b> dan nomor tidak terdaftar WA otomatis dilewati.</span></div><div id="t-bl"></div>';
    Tabel.buat($('#t-bl', el), {
      judul: 'Riwayat Blast WA', ikon: 'megaphone', data: rows, st: ctx.st.blast = ctx.st.blast || {}, urutAwal: ['tanggal', -1],
      kolom: [{ k: 'tanggal', label: 'Tanggal', fmt: function (v) { return F.tglJam(v); } }, { k: 'judul', label: 'Judul', fmt: function (v, r) { return '<b>' + esc(v) + '</b><div class="mini redup potong" style="max-width:280px">' + esc(r.pesan) + '</div>'; } },
        { k: 'total', label: 'Progres', fmt: function (v, r) { var p = v ? Math.round((r.terkirim + r.gagal) / v * 100) : 0; return '<div style="min-width:140px"><div class="mini">' + r.terkirim + ' terkirim · ' + r.gagal + ' gagal · ' + r.antri + ' antri</div>' + Grafik.progres(p) + '</div>'; } },
        { k: 'ukuran_batch', label: 'Batch', fmt: function (v, r) { return esc(v) + ' / ' + esc(r.jeda_detik) + ' dtk'; } }, { k: 'status', label: 'Status', fmt: function (v) { return lencana(v, Notif.warna(v)); } }, { k: 'oleh', label: 'Oleh' }],
      alat: '<button class="btn emas kecil" data-aksi="blast-baru">' + ik('plus', 'k') + ' Blast Baru</button>',
      aksi: function (r) { return r.status === 'Berjalan' && r.antri ? '<button class="btn kecil hantu" style="color:var(--merah)" data-henti="' + esc(r.id) + '">' + ik('x', 'k') + ' Hentikan</button>' : ''; },
      kosong: 'Belum ada blast.', ikonKosong: 'megaphone'
    });
    ctx.on('click', '[data-henti]', function (e, b) { UI.konfirmasi('Hentikan blast ini? Pesan yang masih antri dibatalkan.', { bahaya: true, ok: 'Hentikan' }).then(function (y) { if (y) TS('blast.hentikan', { id: b.dataset.henti }, ctx).then(function (r) { UI.toast(r.dibatalkan + ' pesan dibatalkan.', 'sukses'); Router.muatUlang(); }, UI.galat); }); });
    ctx.aksi('blast-baru', function () {
      UI.formModal({ judul: 'Blast WhatsApp Baru', tombol: 'Pratinjau Penerima', sukses: false, lebar: 'lebar', nilai: { segmen: 'Orang Tua', ukuran_batch: Sesi.setting('BLAST_BATCH', '20'), jeda_detik: Sesi.setting('BLAST_JEDA', '5') },
        bidang: [{ k: 'judul', label: 'Judul (internal)', wajib: true, penuh: true }, { k: 'segmen', label: 'Sasaran segmen', tipe: 'pilih', kosong: false, opsi: ['Semua', 'Orang Tua', 'Pegawai', 'Lainnya'] }, { k: 'tag', label: 'Tag (opsional)', ph: 'mis. kelas:X-1' },
          { k: 'ukuran_batch', label: 'Ukuran batch', tipe: 'pilih', kosong: false, opsi: ['10', '20', '50'] }, { k: 'jeda_detik', label: 'Jeda antar pesan (detik, 3–15)', tipe: 'angka', min: 3, max: 15 },
          { k: 'pesan', label: 'Pesan', tipe: 'area', baris: 6, wajib: true, bantu: '{nama} = nama kontak, {institusi} = nama sekolah' }],
        simpan: function (d) {
          var p = { judul: d.judul, pesan: d.pesan, sasaran: { segmen: d.segmen, tag: d.tag }, ukuran_batch: +d.ukuran_batch, jeda_detik: d.jeda_detik };
          return API.panggil('blast.pratinjau', { sasaran: p.sasaran }).then(function (r) {
            if (!r.jumlah) throw new ApiError('VALIDATION', 'Tidak ada penerima pada sasaran ini. Sinkronkan kontak CRM terlebih dahulu.');
            return UI.konfirmasi('Kirim ke <b>' + r.jumlah + ' kontak</b> (contoh: ' + r.contoh.map(function (c) { return esc(c.nama); }).join(', ') + '). Estimasi selesai ±' + Math.ceil(r.jumlah * (+d.jeda_detik || 5) / 60) + ' menit.', { judul: 'Konfirmasi Blast', ok: 'Mulai Blast' }).then(function (y) {
              if (!y) return false;
              return TS('blast.buat', p, ctx).then(function (h) { UI.toast(h.pesan, 'sukses'); return h; });
            });
          });
        } });
    });
  },
  crm: function (ctx, el, rows) {
    var st = { wa: 0, tidak: 0, opt: 0 }; rows.forEach(function (k) { if (k.status_wa === 'Terdaftar') st.wa++; if (k.status_wa === 'Tidak Terdaftar') st.tidak++; if (k.opt_out === 'YA') st.opt++; });
    el.innerHTML = '<div class="grid g4" style="margin-bottom:18px">' + kpi({ t: 'Total Kontak', n: rows.length, ikon: 'users' }) + kpi({ t: 'Terdaftar WA', n: st.wa, ikon: 'whatsapp', warna: 'biru' }) + kpi({ t: 'Tidak Terdaftar', n: st.tidak, ikon: 'xCircle', warna: 'merah' }) + kpi({ t: 'Opt-out', n: st.opt, ikon: 'lock', warna: 'emas' }) + '</div><div id="t-crm"></div>';
    var kelola = Sesi.punya('SA TU');
    Sumber.tabel($('#t-crm', el), ctx, rows, {
      r: 'crm', judul: 'CRM Kontak', ikon: 'users', tulis: kelola, satuan: 'Kontak', labelHapus: 'nama', tombolTambah: 'Kontak Manual', cari: 'Cari nama / nomor / tag…', cariJuga: ['no_wa', 'tag', 'email'],
      kolom: [{ k: 'nama', label: 'Nama', fmt: function (v, r) { return '<b>' + esc(v) + '</b><div class="mini redup">' + esc(r.sumber || '') + '</div>'; } }, { k: 'no_wa', label: 'WhatsApp', fmt: function (v, r) { return esc(v || '–') + (r.status_wa ? '<div>' + lencana(r.status_wa, r.status_wa === 'Terdaftar' ? 'hijau' : 'merah') + '</div>' : ''); } },
        { k: 'segmen', label: 'Segmen' }, { k: 'tag', label: 'Tag', fmt: function (v) { return String(v || '').split(',').filter(Boolean).map(function (t) { return '<span class="lencana">' + esc(t) + '</span>'; }).join(' '); } },
        { k: 'opt_out', label: 'Opt-out', fmt: function (v) { return v === 'YA' ? lencana('Opt-out', 'merah') : ''; } }, { k: 'terakhir_dihubungi', label: 'Terakhir Dihubungi', fmt: function (v) { return v ? F.relatif(v) : '<span class="redup">–</span>'; } }],
      filter: [{ k: 'segmen', label: 'Segmen' }, { k: 'status_wa', label: 'Status WA' }, { k: 'opt_out', label: 'Opt-out' }],
      alat: kelola ? '<button class="btn kecil" data-aksi="sinkron-crm">' + ik('sync', 'k') + ' Sinkron dari Data Siswa & Pegawai</button><button class="btn kecil" data-aksi="cek-wa">' + ik('whatsapp', 'k') + ' Cek Nomor WA</button>' : '',
      nilaiBaru: { segmen: 'Lainnya' },
      bidang: [{ k: 'nama', label: 'Nama', wajib: true, penuh: true }, { k: 'no_wa', label: 'No. WhatsApp', tipe: 'hp' }, { k: 'email', label: 'Email', tipe: 'email' }, { k: 'segmen', label: 'Segmen', tipe: 'pilih', kosong: false, opsi: ['Orang Tua', 'Pegawai', 'Alumni', 'Mitra', 'Lainnya'] },
        { k: 'tag', label: 'Tag (pisahkan koma)', ph: 'mis. komite,donatur' }, { k: 'catatan', label: 'Catatan', tipe: 'area', baris: 2 }, { k: 'opt_out', label: 'Preferensi', tipe: 'centang', teks: 'Opt-out — jangan kirimi blast', penuh: true }],
      klik: function (k) { Notif.kontak(ctx, k); }
    });
    ctx.aksi('sinkron-crm', function (x, b) { UI.sibuk(b, TS('crm.sinkron', {}, ctx)).then(function (r) { UI.toast('Sinkron: ' + r.tambah + ' kontak baru, ' + r.ubah + ' diperbarui.', 'sukses'); Router.muatUlang(); }, UI.galat); });
    ctx.aksi('cek-wa', function (x, b) { UI.sibuk(b, API.panggil('crm.cekWA', {})).then(function (r) { UI.toast(r.dicek ? r.dicek + ' nomor dicek: ' + r.terdaftar + ' terdaftar, ' + r.tidak + ' tidak.' : 'Semua nomor sudah dicek.', 'sukses'); Data.hapusSemua(); Router.muatUlang(); }, UI.galat); });
  },
  kontak: function (ctx, k) {
    Q('crm.interaksi', { id: k.id }).then(function (it) {
      var m = UI.modal({ judul: k.nama, lebar: 'lebar', isi: '<table class="t" style="margin-bottom:14px">' + [['WhatsApp', (k.no_wa || '–') + (k.status_wa ? ' (' + k.status_wa + ')' : '')], ['Email', k.email], ['Segmen', k.segmen], ['Tag', k.tag], ['Sumber', k.sumber], ['Catatan', k.catatan]].map(function (x) { return '<tr><td class="redup" style="width:26%">' + x[0] + '</td><td>' + esc(x[1] || '–') + '</td></tr>'; }).join('') + '</table>' +
        '<h4 style="margin:0 0 8px">Riwayat Interaksi</h4>' + (it.length ? '<div class="garis-waktu">' + it.map(function (i) { return '<div><b>' + esc(i.kanal) + ' · ' + esc(i.arah) + '</b><div class="kecil">' + esc(i.ringkasan) + '</div><div class="mini redup">' + esc(i.oleh) + ' · ' + F.tglJam(i.tanggal) + '</div></div>'; }).join('') + '</div>' : kosong('Belum ada interaksi tercatat.', 'chat')),
        kaki: (k.no_wa ? '<a class="btn" target="_blank" rel="noopener" href="' + esc(waLink(k.no_wa)) + '">' + ik('whatsapp') + ' Buka WA</a>' : '') + '<button class="btn emas" id="ct-int">' + ik('plus') + ' Catat Interaksi</button>' });
      $('#ct-int', m.el).onclick = function () {
        UI.formModal({ judul: 'Catat Interaksi · ' + k.nama, sukses: 'Interaksi tercatat.', nilai: { kanal: 'Telepon', arah: 'Keluar' },
          bidang: [{ k: 'kanal', label: 'Kanal', tipe: 'pilih', kosong: false, opsi: ['Telepon', 'WhatsApp', 'Kunjungan', 'Email', 'Rapat'] }, { k: 'arah', label: 'Arah', tipe: 'pilih', kosong: false, opsi: ['Keluar', 'Masuk'] }, { k: 'ringkasan', label: 'Ringkasan', tipe: 'area', baris: 3, wajib: true }],
          simpan: function (d) { return T('crm.catatInteraksi', Object.assign({ id_kontak: k.id }, d), { sesudah: [['crm.interaksi', { id: k.id }]] }); },
          setelah: function () { m.tutup(); Notif.kontak(ctx, k); } });
      };
    }, UI.galat);
  }
};

Router.daftar('notifikasi', {
  judul: 'Notifikasi WA & CRM', kerangka: 'tabel',
  sub: function () { return 'Antrean non-blocking · matriks kejadian · blast ber-batch · CRM kontak'; },
  muat: function (q) {
    var t = tabNtf(q);
    if (t === 'matriks') return [['notif.matriks', {}]];
    if (t === 'blast') return [['blast.list', {}]];
    if (t === 'crm') return [['res.list', { r: 'crm' }]];
    return [['notif.antrean', {}]];
  },
  render: function (ctx) {
    return muatData(ctx).then(function (h) {
      if (ctx.basi()) return;
      var tab = tabNtf(ctx.q);
      ctx.el.innerHTML = UI.tab([['antrean', 'Antrean', 'clock'], ['blast', 'Blast WA', 'megaphone'], ['crm', 'CRM Kontak', 'users']].concat(Sesi.punya('SA') ? [['matriks', 'Matriks Kejadian', 'gear']] : []), tab) + '<div id="isi-ntf" class="mt"></div>';
      ctx.aksi('tab', function (d) { Router.ke('notifikasi', d.v === 'antrean' ? {} : { tab: d.v }); });
      var el = $('#isi-ntf', ctx.el);
      if (tab === 'matriks') Notif.matriks(ctx, el, h[0]); else if (tab === 'blast') Notif.blast(ctx, el, h[0]); else if (tab === 'crm') Notif.crm(ctx, el, h[0]); else Notif.antrean(ctx, el, h[0]);
    });
  }
});

/* =====================================================================
 * MANAJEMEN AKUN & AUDIT LOG (Super Admin)
 * ===================================================================== */
/* ---------- peran akun: label ramah & sinkron dari Data Guru & Tendik (v1.5.1) ---------- */
var OPSI_SUB_AKUN = [['GURU', 'Guru mapel'], ['WALI', 'Wali kelas'], ['BK', 'Guru BK'], ['KESISWAAN', 'Kesiswaan'], ['KURIKULUM', 'Bidang Kurikulum'], ['SARPRAS', 'Bidang Sarpras'], ['HUMAS', 'Bidang Humas'], ['ISMUBA', 'Bidang Keagamaan'], ['KTU', 'Kepala TU'], ['BENDAHARA', 'Bendahara TU']];
var NAMA_BIDANG_WK = { KURIKULUM: 'Kurikulum', KESISWAAN: 'Kesiswaan', SARPRAS: 'Sarpras', HUMAS: 'Humas', ISMUBA: 'Keagamaan' }, NAMA_TUGAS_GR = { GURU: 'Mapel', WALI: 'Wali Kelas', BK: 'BK', KESISWAAN: 'Kesiswaan' };
function kodeDaftar(s) { return String(s || '').toUpperCase().split(/[\s,;]+/).filter(Boolean); }
function labelSatuPeran(p, ss) {
  if (p === 'WK') { var b = ss.filter(function (k) { return NAMA_BIDANG_WK[k]; }); return 'Wakasek ' + (b.length ? b.map(function (k) { return NAMA_BIDANG_WK[k]; }).join(' & ') : 'Kurikulum'); }
  if (p === 'GR') { var g = ss.filter(function (k) { return NAMA_TUGAS_GR[k]; }); return 'Guru' + (g.length ? ' (' + g.map(function (k) { return NAMA_TUGAS_GR[k]; }).join(', ') + ')' : ''); }
  if (p === 'TU') { var t = ss.filter(function (k) { return k === 'KTU' || k === 'BENDAHARA'; }); return t.length ? t.map(function (k) { return k === 'KTU' ? 'Kepala TU' : 'Bendahara'; }).join(' & ') : 'Staf TU'; }
  return (CC_PERAN[p] || { label: p }).label;
}
function teksPeranAkun(role, sub) { var ss = kodeDaftar(sub); return kodeDaftar(role).map(function (p) { return labelSatuPeran(p, ss); }).join(' + ') || '–'; }
function chipPeranAkun(role, sub) {
  var ss = kodeDaftar(sub), rs = kodeDaftar(role); if (!rs.length) return '<span class="redup">–</span>';
  return rs.map(function (p) { return '<span class="lencana ' + (p === 'SA' ? 'merah' : ['KS', 'WK', 'KY', 'PP'].indexOf(p) >= 0 ? 'emas' : p === 'TU' ? 'biru' : '') + '" title="' + esc(p) + '">' + esc(labelSatuPeran(p, ss)) + '</span>'; }).join(' ');
}
var SinkronPeran = {
  buka: function (ctx, b) {
    UI.sibuk(b, T('akun.sinkronPeran', {})).then(function (p) {
      var isi = !p.ubah.length ? '<div class="info">' + ik('checkCircle') + '<span>Semua akun pegawai sudah sesuai jabatan & kategori di <b>Data Guru & Tendik</b>.</span></div>' :
        '<p class="kecil" style="margin-top:0">Peran <b>' + p.ubah.length + ' akun</b> akan disesuaikan dengan jabatan & kategori di <b>Data Guru & Tendik</b> (serta penugasan mengajar dan wali kelas). Pengguna yang berubah perannya harus <b>masuk ulang</b>.</p>' +
        '<div class="tabel-bungkus"><table class="t responsif"><thead><tr><th>Akun</th><th>Jabatan</th><th>Peran sekarang</th><th>Menjadi</th></tr></thead><tbody>' + p.ubah.map(function (u) {
          return '<tr><td data-l="Akun"><div><b>' + esc(u.nama) + '</b><div class="mini redup mono">' + esc(u.username) + '</div></div></td><td data-l="Jabatan"><div>' + esc(u.jabatan || '–') + '<div class="mini redup">' + esc(u.kategori || '') + '</div></div></td><td data-l="Peran sekarang"><div>' + chipPeranAkun(u.role_lama, u.sub_lama) + '</div></td><td data-l="Menjadi"><div>' + chipPeranAkun(u.role, u.sub) + (u.catatan ? '<div class="mini redup">' + esc(u.catatan) + '</div>' : '') + '</div></td></tr>';
        }).join('') + '</tbody></table></div>';
      if (p.cek && p.cek.length) isi += '<h4 style="margin:16px 0 6px">Perlu dicek manual</h4><ul class="kecil" style="margin:0;padding-left:20px">' + p.cek.map(function (c) { return '<li><b>' + esc(c.nama) + '</b> — ' + esc(c.catatan) + '</li>'; }).join('') + '</ul>';
      if (p.tanpaAkun) isi += '<p class="mini redup" style="margin-top:12px">' + p.tanpaAkun + ' pegawai aktif belum punya akun. Buat lewat <b>Data Guru & Tendik → Buat Akun Pegawai</b> (peran langsung mengikuti jabatan).</p>';
      isi += '<p class="mini redup" style="margin-top:12px">Akun Super Admin, siswa, dan orang tua tidak diubah. Pengawas/Yayasan yang tidak tercatat di Data Guru & Tendik: atur perannya lewat tombol Ubah pada akun.</p>';
      var m = UI.modal({ judul: 'Sinkronkan Peran dari Data Pegawai', lebar: 'lebar', isi: isi, kaki: '<button class="btn" data-tutup>Tutup</button>' + (p.ubah.length ? '<button class="btn emas" id="sp-ok">' + ik('check') + ' Terapkan ' + p.ubah.length + ' Perubahan</button>' : '') });
      var ok = $('#sp-ok', m.el);
      if (ok) ok.onclick = function () { UI.sibuk(ok, TS('akun.sinkronPeran', { terapkan: true }, ctx)).then(function (r) { m.tutup(); UI.toast(r.diubah + ' akun disesuaikan. Pengguna terkait perlu masuk ulang.', 'sukses'); Router.muatUlang(); }, UI.galat); };
    }, UI.galat);
  }
};

Router.daftar('akun', {
  judul: 'Manajemen Akun & Audit', kerangka: 'tabel',
  sub: function () { return 'Akun pengguna, reset sandi, impersonate, jejak audit & riwayat login'; },
  muat: function (q) { var t = q.tab || 'akun'; return t === 'audit' ? [['audit.list', { batas: 500 }]] : t === 'login' ? [['login.list', { batas: 300 }]] : [['res.list', { r: 'akun' }]]; },
  render: function (ctx) {
    return muatData(ctx).then(function (h) {
      if (ctx.basi()) return;
      var tab = ctx.q.tab || 'akun', rows = h[0];
      ctx.el.innerHTML = UI.tab([['akun', 'Akun', 'key'], ['audit', 'Audit Log', 'shieldCheck'], ['login', 'Riwayat Login', 'clock']], tab) + '<div id="isi-akun" class="mt"></div>';
      ctx.aksi('tab', function (d) { Router.ke('akun', d.v === 'akun' ? {} : { tab: d.v }); });
      var el = $('#isi-akun', ctx.el);
      if (tab === 'audit') {
        Tabel.buat(el, { judul: 'Audit Log (500 terbaru)', ikon: 'shieldCheck', data: rows, st: ctx.st.aud = ctx.st.aud || {}, cari: 'Cari pengguna, aksi, objek…', cariJuga: ['objek'], urutAwal: ['waktu', -1], ekspor: { nama: 'Audit Log' }, perHalaman: 25,
          kolom: [{ k: 'waktu', label: 'Waktu', fmt: function (v) { return F.tglJam(v); } }, { k: 'user', label: 'Pengguna', fmt: function (v, r) { return '<b>' + esc(v) + '</b> <span class="lencana">' + esc(r.peran) + '</span>'; } }, { k: 'aksi', label: 'Aksi', fmt: function (v) { return '<span class="mono kecil">' + esc(v) + '</span>'; } }, { k: 'objek', label: 'Objek' }],
          filter: [{ k: 'aksi', label: 'Aksi' }, { k: 'peran', label: 'Peran' }],
          klik: function (r) { UI.modal({ judul: r.aksi, lebar: 'lebar', isi: '<table class="t">' + [['Waktu', F.tglJam(r.waktu)], ['Pengguna', r.user + ' (' + r.peran + ')'], ['Objek', r.objek], ['Perangkat', r.ip_ua]].map(function (x) { return '<tr><td class="redup" style="width:24%">' + x[0] + '</td><td>' + esc(x[1] || '–') + '</td></tr>'; }).join('') + '<tr><td class="redup">Sebelum</td><td>' + lihatJson(r.sebelum) + '</td></tr><tr><td class="redup">Sesudah</td><td>' + lihatJson(r.sesudah) + '</td></tr></table>' }); } });
        return;
      }
      if (tab === 'login') {
        var gagal = rows.filter(function (r) { return r.hasil !== 'OK'; }).length;
        el.innerHTML = '<div class="grid g3" style="margin-bottom:18px">' + kpi({ t: 'Login tercatat', n: rows.length, ikon: 'clock' }) + kpi({ t: 'Berhasil', n: rows.length - gagal, ikon: 'checkCircle', warna: 'biru' }) + kpi({ t: 'Gagal', n: gagal, ikon: 'alert', warna: gagal ? 'merah' : '' }) + '</div><div id="t-lg"></div>';
        Tabel.buat($('#t-lg', el), { judul: 'Riwayat Login', ikon: 'clock', data: rows, st: ctx.st.lg = ctx.st.lg || {}, urutAwal: ['waktu', -1], ekspor: { nama: 'Riwayat Login' }, perHalaman: 25,
          kolom: [{ k: 'waktu', label: 'Waktu', fmt: function (v) { return F.tglJam(v); } }, { k: 'user', label: 'Username', fmt: function (v) { return '<span class="mono">' + esc(v) + '</span>'; } }, { k: 'peran', label: 'Peran' }, { k: 'hasil', label: 'Hasil', fmt: function (v) { return lencana(v, v === 'OK' ? 'hijau' : 'merah'); } }, { k: 'ua', label: 'Perangkat', fmt: function (v) { return '<div class="mini redup potong" style="max-width:260px">' + esc(v) + '</div>'; } }],
          filter: [{ k: 'hasil', label: 'Hasil' }, { k: 'peran', label: 'Peran' }] });
        return;
      }
      var n = {}; rows.forEach(function (r) { String(r.role).split(',').forEach(function (p) { n[p] = (n[p] || 0) + 1; }); });
      var opsiPeran = Object.keys(CC_PERAN).map(function (k) { return [k, CC_PERAN[k].label]; }), perluSinkron = rows.filter(function (r) { return r._saran; });
      el.innerHTML = '<div class="grid g4" style="margin-bottom:18px">' + kpi({ t: 'Total Akun', n: rows.length, k: rows.filter(function (r) { return r.status !== 'aktif'; }).length + ' nonaktif', ikon: 'key' }) + kpi({ t: 'Pegawai', n: ['SA', 'KS', 'WK', 'KY', 'PP', 'GR', 'TU'].reduce(function (a, k) { return a + (n[k] || 0); }, 0), ikon: 'idcard', warna: 'biru' }) +
        kpi({ t: 'Siswa', n: n.SW || 0, ikon: 'users', warna: 'emas' }) + kpi({ t: 'Orang Tua', n: n.OT || 0, ikon: 'heart', warna: 'ungu' }) + '</div>' +
        (perluSinkron.length ? '<div class="info" style="margin-bottom:16px;border-color:var(--emas)">' + ik('alert') + '<span><b>' + perluSinkron.length + ' akun pegawai</b> belum sesuai jabatannya di Data Guru & Tendik (mis. Kepala Sekolah / Pengawas / Yayasan / Wakasek masih berperan Guru). <a href="#" data-aksi="sinkron-peran">Sinkronkan peran sekarang →</a></span></div>' : '') +
        '<div id="t-akun"></div>';
      var bidang = function (r) {
        return [{ k: 'username', label: 'Username', wajib: true, bantu: 'Huruf kecil tanpa spasi; NIP untuk pegawai, NIS untuk siswa' }, { k: 'nama', label: 'Nama tampilan', wajib: true },
          { k: 'role', label: 'Peran (boleh lebih dari satu)', tipe: 'multi', wajib: true, penuh: true, opsi: opsiPeran, bantu: 'Centang semua peran yang dirangkap, mis. <b>Wakil Kepala Sekolah</b> + <b>Guru</b>. Peran pimpinan menjadi peran aktif saat masuk; peran lain dipilih lewat <i>Akses Akun → Ganti peran aktif</i>.' + (r && r._saran ? '<div class="chip-saran" style="margin-top:6px">Sesuai Data Guru & Tendik: ' + esc(teksPeranAkun(r._saran, r._saranSub)) + '</div>' : '') },
          { k: 'sub_role', label: 'Tugas guru, bidang wakasek & tugas TU', tipe: 'multi', penuh: true, opsi: OPSI_SUB_AKUN, bantu: 'Guru: Guru mapel / Wali kelas / BK / Kesiswaan. Wakasek: centang bidangnya (tanpa bidang = Kurikulum). <b>Kesiswaan</b> + Wakil Kepala Sekolah = Wakasek Kesiswaan. Tata Usaha: <b>Kepala TU</b> mengatur jenis pembayaran & Berkas Surat; <b>Bendahara</b> melayani kasir; tanpa centang = Staf TU.' },
          { k: 'ref_id', label: 'Referensi data', ph: 'NIP pegawai / NIS siswa', bantu: 'Menghubungkan akun dengan data induk' }, { k: 'status', label: 'Status', tipe: 'pilih', kosong: false, opsi: [['aktif', 'Aktif'], ['nonaktif', 'Nonaktif (sesi dicabut)']] }];
      };
      Sumber.tabel($('#t-akun', el), ctx, rows, {
        r: 'akun', judul: 'Akun Pengguna', ikon: 'key', tulis: true, satuan: 'Akun', alat: '<button class="btn kecil" data-aksi="sinkron-peran">' + ik('sync', 'k') + ' Sinkronkan Peran dari Data Pegawai</button>', labelHapus: 'username', tombolTambah: 'Tambah Akun', cari: 'Cari username / nama…', cariJuga: ['username', 'ref_id'], urutAwal: ['nama', 1],
        hapus: function (r) { return r.id !== Sesi.me.id; },
        kolom: [{ k: 'nama', label: 'Pengguna', fmt: function (v, r) { return '<div class="sel-orang">' + avatar(v) + '<div><b>' + esc(v) + '</b><small class="mono">' + esc(r.username) + '</small></div></div>'; } },
          { k: 'role', label: 'Peran', fmt: function (v, r) { return chipPeranAkun(v, r.sub_role) + (r._jabatan ? '<div class="mini redup">' + esc(r._jabatan) + '</div>' : '') + (r._saran ? '<div><span class="chip-saran" title="Klik Sinkronkan Peran untuk menyesuaikan">Sesuai jabatan: ' + esc(teksPeranAkun(r._saran, r._saranSub)) + '</span></div>' : ''); } },
          { k: 'last_login', label: 'Login Terakhir', fmt: function (v) { return v ? F.relatif(v) : '<span class="redup">belum pernah</span>'; } },
          { k: 'status', label: 'Status', fmt: function (v, r) { return lencana(v || 'aktif') + (r.wajib_ganti === 'YA' ? '<div class="mini" style="color:var(--emas-teks)">wajib ganti sandi</div>' : ''); } }],
        filter: [{ k: 'role', label: 'Peran' }, { k: 'status', label: 'Status' }], ekspor: { nama: 'Daftar Akun' },
        nilaiBaru: { role: 'GR', status: 'aktif' }, bidang: bidang,
        tambah: function () {
          UI.formModal({ judul: 'Tambah Akun', bidang: bidang({}), nilai: { role: 'GR', status: 'aktif' }, sukses: false,
            simpan: function (d) { return TS('res.save', { r: 'akun', row: d }, ctx); },
            setelah: function (r) { Router.muatUlang(); tampilSandi('Akun dibuat', r.username || '', r._sandiAwal || '(lihat audit)'); } });
        },
        aksiLain: function (r) { return '<button class="tbl-ikon" title="Cetak kartu identitas" data-kartu-akun="' + esc(r.id) + '">' + ik('idcard') + '</button>' + (r.id === Sesi.me.id ? '' : '<button class="tbl-ikon" title="Reset sandi" data-reset="' + esc(r.id) + '">' + ik('lock') + '</button>') + (String(r.role).indexOf('SA') < 0 && r.status === 'aktif' && !Sesi.me.imp ? '<button class="tbl-ikon" title="Masuk sebagai (impersonate)" data-imp="' + esc(r.id) + '">' + ik('swap') + '</button>' : ''); }
      });
      var cari = function (id) { return rows.find(function (x) { return x.id === id; }); };
      ctx.aksi('sinkron-peran', function (x, b) { SinkronPeran.buka(ctx, b); });
      ctx.on('click', '[data-kartu-akun]', function (e, b) { KartuID.cetakDari({ jenis: 'akun', id: b.dataset.kartuAkun }, 'Kartu Identitas', b); });
      ctx.on('click', '[data-reset]', function (e, b) {
        var r = cari(b.dataset.reset);
        UI.konfirmasi('Reset sandi <b>' + esc(r.nama) + '</b> (' + esc(r.username) + ')? Semua sesi aktif akun ini dicabut.', { ok: 'Reset Sandi', bahaya: true }).then(function (y) {
          if (y) UI.sibuk(b, T('akun.resetSandi', { id: r.id })).then(function (s) { tampilSandi('Sandi baru', s.username, s.sandi); }, UI.galat);
        });
      });
      ctx.on('click', '[data-imp]', function (e, b) {
        var r = cari(b.dataset.imp);
        UI.konfirmasi('Masuk sebagai <b>' + esc(r.nama) + '</b> untuk membantu/menguji tampilannya? Semua tindakan tercatat di audit atas nama Anda.', { ok: 'Masuk Sebagai' }).then(function (y) {
          if (y) UI.sibuk(b, T('auth.impersonate', { userId: r.id, role: String(r.role).split(',')[0] })).then(function (t) { return Sesi.gantiToken(t.token, 'Impersonate: ' + r.nama); }, UI.galat);
        });
      });
    });
  }
});

/* =====================================================================
 * KONFIGURASI SISTEM (Super Admin)
 * ===================================================================== */
var GRUP_CFG = [['Sekolah & Tahun Ajaran', 'building', /^(NAMA_SEKOLAH|TA_AKTIF|SEMESTER|APP_URL)$/], ['Presensi & Geofence', 'pin', /^(JAM_|RADIUS|TOLERANSI|WAJIB_QR|QR_SESI)/], ['Kedisiplinan', 'alert', /^(BATAS_POIN|POIN_SP)/],
  ['Infak & Pembayaran', 'wallet', /^INFAK_/], ['Notifikasi & Blast', 'chat', /^(NOTIF_|BLAST_|WA_WALI)/]];
Router.daftar('pengaturan', {
  judul: 'Konfigurasi Sistem', kerangka: 'kartu',
  sub: function () { return 'Pengaturan aplikasi, integrasi WhatsApp, master poin & hikmah, info sistem'; },
  muat: function (q) { var t = q.tab || 'umum'; if (t === 'ai') return [['ai.list', {}], ['ai.katalog', {}]]; return t === 'poin' ? [['res.list', { r: 'jenis-pelanggaran' }]] : t === 'hikmah' ? [['res.list', { r: 'hikmah' }]] : t === 'sistem' ? [['sistem.info', {}]] : t === 'logo' ? [['logo.ambil', {}]] : [['cfg.get', {}]]; },
  render: function (ctx) {
    return muatData(ctx).then(function (h) {
      if (ctx.basi()) return;
      var tab = ctx.q.tab || 'umum';
      ctx.el.innerHTML = UI.tab([['umum', 'Umum & Integrasi', 'gear'], ['poin', 'Jenis Pelanggaran', 'alert'], ['hikmah', 'Hadits & Hikmah', 'moon'], ['logo', 'Logo & Ikon', 'image'], ['ai', 'Penyedia AI', 'bulb'], ['sistem', 'Info Sistem', 'layers']], tab) + '<div id="isi-cfg" class="mt"></div>';
      ctx.aksi('tab', function (d) { Router.ke('pengaturan', d.v === 'umum' ? {} : { tab: d.v }); });
      var el = $('#isi-cfg', ctx.el);
      if (tab === 'poin') return Disiplin.tabelJenis(el, ctx, h[0]);
      if (tab === 'hikmah') return Sumber.tabel(el, ctx, h[0], {
        r: 'hikmah', judul: 'Hadits, Ayat & Hikmah (carousel dashboard)', ikon: 'moon', tulis: true, satuan: 'Hikmah', labelHapus: 'sumber', tombolTambah: 'Tambah', urutAwal: ['urutan', 1],
        kolom: [{ k: 'urutan', label: '#', angka: true }, { k: 'terjemah', label: 'Isi', fmt: function (v, r) { return (r.teks_arab ? '<div class="arab" dir="rtl" style="font-size:18px">' + esc(r.teks_arab) + '</div>' : '') + '<div class="kecil">"' + esc(v) + '"</div><div class="mini redup">' + esc(r.sumber || '') + '</div>'; } }, { k: 'kategori', label: 'Kategori' }, { k: 'sasaran', label: 'Sasaran' }, { k: 'aktif', label: 'Aktif', fmt: function (v) { return lencana(v === 'TIDAK' ? 'Nonaktif' : 'Aktif', v === 'TIDAK' ? '' : 'hijau'); } }],
        filter: [{ k: 'kategori', label: 'Kategori' }, { k: 'sasaran', label: 'Sasaran' }], nilaiBaru: { kategori: 'Hadits', sasaran: 'SEMUA', aktif: 'YA', urutan: h[0].length + 1 }, lebarForm: 'lebar',
        bidang: [{ k: 'kategori', label: 'Kategori', tipe: 'pilih', kosong: false, opsi: ['Hadits', 'Ayat', 'Kata Mutiara', 'Doa'] }, { k: 'sumber', label: 'Sumber', ph: 'mis. HR. Bukhari / QS. Al-Mujadilah: 11' }, { k: 'teks_arab', label: 'Teks Arab (opsional)', tipe: 'area', baris: 2 },
          { k: 'terjemah', label: 'Terjemah', tipe: 'area', baris: 2, wajib: true }, { k: 'hikmah', label: 'Hikmah / refleksi', tipe: 'area', baris: 2 }, { k: 'sasaran', label: 'Sasaran', tipe: 'pilih', kosong: false, opsi: ['SEMUA', 'PEGAWAI', 'SISWA', 'ORTU'] },
          { k: 'urutan', label: 'Urutan', tipe: 'angka' }, { k: 'aktif', label: 'Status', tipe: 'pilih', kosong: false, opsi: [['YA', 'Aktif'], ['TIDAK', 'Nonaktif']] }]
      });
      if (tab === 'logo') return PanelLogo.tampil(el, ctx, h[0]);
      if (tab === 'ai') return PanelAI.pasang(el, ctx);   /* v1.8 */
      if (tab === 'sistem') {
        var s = h[0], db = s.database || {};
        el.innerHTML = '<div class="grid g4" style="margin-bottom:18px">' + kpi({ t: 'Versi Backend', n: esc(s.versi || '-'), k: esc(s.zonaWaktu || ''), ikon: 'layers' }) + kpi({ t: 'Kuota Email Sisa', n: s.kuotaEmail != null ? s.kuotaEmail : '-', k: 'per hari (MailApp)', ikon: 'mail', warna: 'biru' }) +
          kpi({ t: 'Script Properties', n: (s.propsKunci || 0) + ' kunci', k: (s.propsKB || 0) + ' KB dari ±500 KB', ikon: 'lock', warna: 'emas' }) + kpi({ t: 'Keep-warm', n: esc(s.keepWarm || '-'), k: 'pemicu 1 menit', ikon: 'refresh', warna: 'ungu' }) + '</div>' +
          '<div class="grid g2 tumpuk">' + kartu('Spreadsheet Database', Object.keys(db).map(function (k) { return '<div class="item-daftar"><span class="ik-kotak">' + ik('excel') + '</span><div class="isi-lebar"><b>DB_' + esc(k) + '</b><div class="mini redup mono potong">' + esc(db[k]) + '</div></div>' + (/^[\w-]{25,}$/.test(db[k]) ? '<a class="btn kecil" target="_blank" rel="noopener" href="https://docs.google.com/spreadsheets/d/' + esc(db[k]) + '/edit">Buka</a>' : '') + '</div>'; }).join('') +
            (s.drive ? '<div class="item-daftar"><span class="ik-kotak emas">' + ik('folder') + '</span><div class="isi-lebar"><b>Folder Drive</b><div class="mini redup mono">' + esc(s.drive) + '</div></div>' + (/^[\w-]{20,}$/.test(s.drive) ? '<a class="btn kecil" target="_blank" rel="noopener" href="https://drive.google.com/drive/folders/' + esc(s.drive) + '">Buka</a>' : '') + '</div>' : ''), { ikon: 'layers' }) +
          kartu('Pemicu Terpasang', (s.pemicu || []).length ? (s.pemicu || []).map(function (p) { return '<div class="item-daftar"><span class="ik-kotak biru">' + ik('clock') + '</span><div class="isi-lebar">' + esc(p) + '</div></div>'; }).join('') : kosong('Belum ada pemicu. Jalankan setupAppEnvironment() di editor Apps Script.', 'alert'), { ikon: 'clock' }) + '</div>' +
          '<div class="mt"></div><div id="t-tbl"></div>';
        Tabel.buat($('#t-tbl', el), { judul: 'Tabel Data', ikon: 'list', data: s.tabel || [], kunci: 'tabel', st: ctx.st.tbl = ctx.st.tbl || {}, perHalaman: 50, urutAwal: ['db', 1], ekspor: { nama: 'Info Tabel' },
          kolom: [{ k: 'tabel', label: 'Tabel', fmt: function (v) { return '<span class="mono">' + esc(v) + '</span>'; } }, { k: 'db', label: 'Database' }, { k: 'baris', label: 'Baris', angka: true, fmt: function (v) { return F.angka(v); } }, { k: 'log', label: 'Jenis', fmt: function (v) { return v ? lencana('Log (append-only)', 'biru') : ''; } }],
          filter: [{ k: 'db', label: 'Database' }] });
        return;
      }
      /* ---- umum & integrasi ---- */
      var d = h[0], cfg = d.config, tok = (d.rahasia || {}).FONNTE_TOKEN || {}, dipakai = {};
      var bidangCfg = function (c) {
        var ya = /^(YA|TIDAK)$/.test(c.nilai) || /^(WAJIB_QR_LOKASI|NOTIF_WA_AKTIF|NOTIF_EMAIL_AKTIF|NOTIF_ALPA_ORTU)$/.test(c.kunci);
        return ya ? { k: c.kunci, label: c.keterangan, tipe: 'pilih', kosong: false, opsi: [['YA', 'YA — aktif'], ['TIDAK', 'TIDAK — nonaktif']], bantu: c.kunci } :
          { k: c.kunci, label: c.keterangan, tipe: /^JAM_(DHUHA|DHUHUR|ASHAR|PULANG)_SISWA$/.test(c.kunci) ? 'teks' : /^JAM_/.test(c.kunci) ? 'jam' : c.kunci === 'NOTIF_MATRIKS' ? 'area' : c.kunci === 'SEMESTER' ? 'pilih' : 'teks', opsi: c.kunci === 'SEMESTER' ? ['Ganjil', 'Genap'] : null, kosong: false, baris: 3, bantu: /^JAM_(DHUHA|DHUHUR|ASHAR|PULANG)_SISWA$/.test(c.kunci) ? c.kunci + ' · format mulai-batas, mis. 06:30-09:30' : c.kunci, penuh: /APP_URL|REKENING|NAMA_SEKOLAH|MATRIKS/.test(c.kunci) };
      };
      var grupHtml = GRUP_CFG.map(function (g) {
        var isi = cfg.filter(function (c) { return g[2].test(c.kunci) && c.kunci !== 'NOTIF_MATRIKS'; }); isi.forEach(function (c) { dipakai[c.kunci] = 1; });
        return isi.length ? kartu(g[0], UI.form(isi.map(bidangCfg), d.nilai || cfg.reduce(function (a, c) { a[c.kunci] = c.nilai; return a; }, {})), { ikon: g[1], kelas: 'mb' }) : '';
      }).join('');
      var lain = cfg.filter(function (c) { return !dipakai[c.kunci] && c.kunci !== 'NOTIF_MATRIKS'; });
      el.innerHTML = '<div class="grid g84 tumpuk"><form id="f-cfg" novalidate>' + grupHtml + (lain.length ? kartu('Lainnya', UI.form(lain.map(bidangCfg), cfg.reduce(function (a, c) { a[c.kunci] = c.nilai; return a; }, {})), { ikon: 'gear', kelas: 'mb' }) : '') +
        '<div class="baris" style="justify-content:flex-end;position:sticky;bottom:12px"><button class="btn emas" data-aksi="simpan-cfg">' + ik('check', 'k') + ' Simpan Konfigurasi</button></div></form>' +
        '<div>' + kartu('Token WhatsApp (Fonnte)', '<div class="baris antara" style="margin-bottom:10px"><span>Status</span>' + (tok.ada ? '<span class="lencana hijau">' + ik('lock', 'k') + ' Tersimpan</span>' : '<span class="lencana merah">Belum diisi</span>') + '</div>' + (tok.ada ? '<div class="mono kecil" style="margin-bottom:10px">' + esc(tok.samaran) + '</div>' : '') +
          '<div class="bidang"><label for="tok-baru">Token baru</label><input type="password" id="tok-baru" autocomplete="new-password" placeholder="Tempel token dari dasbor Fonnte"></div><div class="baris" style="margin-top:10px"><button class="btn emas kecil" data-aksi="simpan-tok">' + ik('lock', 'k') + ' Simpan ke Script Properties</button>' + (tok.ada ? '<button class="btn hantu kecil" style="color:var(--merah)" data-aksi="hapus-tok">' + ik('trash', 'k') + ' Hapus</button>' : '') + '</div>' +
          '<p class="mini redup" style="margin-top:12px">' + ik('shield', 'k') + ' Token disimpan di <b>Script Properties</b> server, tidak pernah di spreadsheet, kode, maupun peramban. Hanya versi tersamar yang ditampilkan.</p>', { ikon: 'whatsapp', kelas: 'mb' }) +
        kartu('Sinkron & Cache', '<p class="kecil">Gunakan setelah mengedit data langsung di Google Sheets agar perubahan segera terbaca (tanpa menunggu cache ≤ 1 jam).</p><button class="btn kecil" data-aksi="sinkron">' + ik('sync', 'k') + ' Sinkron Spreadsheet Sekarang</button>', { ikon: 'sync', kelas: 'mb' }) +
        kartu('Rahasia Lain', '<p class="kecil redup">SESSION_SECRET, QR_SECRET, ENKRIPSI_KEY, ID spreadsheet & folder dibuat otomatis oleh <span class="mono">setupAppEnvironment()</span> dan hanya dapat diubah dari editor Apps Script (Project Settings → Script Properties).</p>', { ikon: 'key' }) + '</div></div>';
      var f = $('#f-cfg', el);
      ctx.aksi('simpan-cfg', function (x, b) {
        var baru = UI.bacaForm(f), ubah = {};
        cfg.forEach(function (c) { if (baru[c.kunci] !== undefined && String(baru[c.kunci]) !== String(c.nilai)) ubah[c.kunci] = baru[c.kunci]; });
        if (!Object.keys(ubah).length) return UI.toast('Tidak ada perubahan.', 'info');
        UI.sibuk(b, TS('cfg.simpan', { nilai: ubah }, ctx)).then(function () { UI.toast(Object.keys(ubah).length + ' pengaturan tersimpan.', 'sukses'); Sesi.muatBoot && Sesi.muatBoot().then(function () { Shell.gambarMenu(); }, function () { }); Router.muatUlang(); }, function (er) { UI.tampilGalat(f, er); });
      });
      var simpanTok = function (b, nilai, pesan) { UI.sibuk(b, TS('rahasia.simpan', { kunci: 'FONNTE_TOKEN', nilai: nilai }, ctx)).then(function () { UI.toast(pesan, 'sukses'); Router.muatUlang(); }, UI.galat); };
      ctx.aksi('simpan-tok', function (x, b) { var v = $('#tok-baru', el).value.trim(); if (!v) return UI.toast('Tempel token terlebih dahulu.', 'info'); simpanTok(b, v, 'Token tersimpan aman di Script Properties.'); });
      ctx.aksi('hapus-tok', function (x, b) { UI.konfirmasi('Hapus token Fonnte? Notifikasi WA berhenti terkirim.', { bahaya: true, ok: 'Hapus Token' }).then(function (y) { if (y) simpanTok(b, '__HAPUS__', 'Token dihapus.'); }); });
      ctx.aksi('sinkron', function (x, b) { Shell.sinkron(b); });
    });
  }
});

/* ---------- v1.8 Penyedia AI (skill setup-ai-api): komponen AiSetup + adaptor API/UI SIMONIKA ---------- */
var PanelAI = {
  /* AiSetup mengharapkan balasan { success, data, message }; server SIMONIKA membalas data = { data, pesan } */
  api: function (aksi, data, op) {
    var baca = aksi === 'ai.list' || aksi === 'ai.katalog';
    var pr = baca ? Q(aksi, data || {})   /* SWR: sesudah tulis cache otomatis diambil baru */ : T(aksi, data || {}, { batasMs: 90000 });
    return pr.then(function (d) { return { success: true, data: d ? d.data : null, message: d ? d.pesan || '' : '' }; },
      function (er) { return { success: false, data: null, message: (er && er.message) || 'Gagal.' }; });
  },
  pasang: function (el, ctx) {
    el.innerHTML = '<div class="info" style="margin-bottom:14px">' + ik('camera') + '<span>Penyedia AI dipakai untuk <b>membaca KTP, Kartu Keluarga, dan Ijazah</b> di menu <a href="#/data-siswa">Data Siswa</a> (tombol <b>+ Siswa</b> / ubah siswa → <b>Foto Dokumen</b>). ' +
      'Model harus bisa membaca gambar (📷). Dokumen berisi data pribadi siswa: pilih penyedia yang kebijakan datanya sesuai sekolah — paket gratis dapat memakai data untuk pelatihan model.</span></div><div id="panel-ai"></div>';
    AiSetup.pasang($('#panel-ai', el), {
      api: PanelAI.api,
      toast: function (pesan, jenis) { UI.toast(pesan, jenis === 'ok' ? 'sukses' : jenis === 'bad' ? 'galat' : 'info'); },
      konfirmasi: function (html, op) { op = op || {}; return UI.konfirmasi(html, { bahaya: !!op.bahaya, ok: op.ok }); },
      panel: function (o) { var m = UI.modal({ judul: o.judul, isi: o.isi, kaki: o.kaki }); return { el: m.el, tutup: function () { m.tutup(); } }; },
      ikon: function (n) { return { naik: ik('chevU', 'k'), turun: ik('chevD', 'k'), uji: ik('checkCircle', 'k'), ubah: ik('edit', 'k'), hapus: ik('trash', 'k'), tambah: ik('plus', 'k'), muat: ik('refresh', 'k'), tautan: ik('link', 'k'), info: ik('info') }[n] || ''; }
    });
  }
};

/* ---------- Logo & ikon aplikasi (Super Admin) ---------- */
var PanelLogo = {
  WARNA: [['#0F3D2E', 'Hijau'], ['#0A2E22', 'Hijau tua'], ['#FFFFFF', 'Putih'], ['#FBF8EF', 'Krem'], ['#F2A81D', 'Emas'], ['#1A5FB4', 'Biru']],
  tampil: function (el, ctx, r) {
    r = r || {};
    var st = { data: r.data || '', latar: r.latar || Logo.LATAR, penuh: r.penuh || 'Y', baru: false, ubah: false, ada: !!r.ada };
    var awal = { latar: st.latar, penuh: st.penuh, data: st.data };
    var namaApp = 'SIMONIKA';
    el.innerHTML = '<div class="grid g84 tumpuk" style="align-items:start">' +
      kartu('Logo & Ikon Aplikasi', '<p class="kecil redup" style="margin-top:0">Logo aplikasi dipakai untuk <b>ikon pintasan saat aplikasi dipasang</b> di HP/laptop, ikon tab peramban, menu samping, dan halaman masuk. Kop surat & kartu ID memakai <b>Logo Sekolah</b> dari <a href="#/profil-lembaga">Profil Lembaga</a> (bila belum diunggah, memakai logo ini).</p>' +
        (r.besar ? '<div class="info emas" style="margin-bottom:12px">' + ik('alert') + '<span>Logo lama terlalu besar untuk dijadikan ikon. Unggah ulang logo (PNG ± 512 px).</span></div>' : '') +
        (r.hilang ? '<div class="info merah" style="margin-bottom:12px">' + ik('alert') + '<span>Berkas logo di Drive tidak ditemukan. Unggah ulang logo.</span></div>' : '') +
        '<label class="unggah logo-unggah" id="logo-unggah">' + ik('upload') + '<div><b id="logo-unggah-teks">' + (st.data ? 'Ganti logo' : 'Unggah logo') + '</b><div class="mini">Klik atau seret gambar ke sini · PNG transparan, persegi, min. 512 × 512 px disarankan</div></div><input type="file" id="logo-berkas" accept="image/png,image/jpeg,image/webp,image/svg+xml"></label>' +
        '<div id="logo-peringatan"></div>' +
        '<div class="bidang" style="margin-top:16px"><label>Warna latar ikon</label><div class="baris logo-warna">' + PanelLogo.WARNA.map(function (w) { return '<button type="button" class="logo-swatch" data-latar="' + w[0] + '" title="' + w[1] + '" style="background:' + w[0] + '"></button>'; }).join('') +
        '<label class="logo-swatch lain" title="Warna lain">' + ik('plus', 'k') + '<input type="color" id="logo-latar" value="' + esc(st.latar) + '"></label><span class="mono kecil" id="logo-latar-teks">' + esc(st.latar) + '</span></div></div>' +
        '<label class="centang" style="margin-top:14px"><input type="checkbox" id="logo-penuh"' + (st.penuh !== 'N' ? ' checked' : '') + '> Tampilkan logo di atas latar warna (disarankan untuk logo transparan)</label>' +
        '<div class="mini redup" style="margin:4px 0 0 26px">Matikan bila gambar Anda sudah berbentuk ikon lengkap. Ikon Android & iPhone selalu memakai latar.</div>' +
        '<div class="baris" style="margin-top:20px;flex-wrap:wrap">' +
        '<button class="btn emas" id="logo-simpan" disabled>' + ik('check', 'k') + ' Simpan & terapkan</button>' +
        '<button class="btn hantu" id="logo-batal" disabled>Batalkan perubahan</button>' +
        (st.ada ? '<button class="btn merah" id="logo-hapus" style="margin-left:auto">' + ik('trash', 'k') + ' Hapus logo</button>' : '') + '</div>', { ikon: 'image' }) +
      '<div>' + kartu('Pratinjau', '<div class="pratinjau-ikon" id="logo-pratinjau"></div>', { ikon: 'eye' }) +
      kartu('Di HP yang sudah memasang aplikasi', '<ul class="cara-baca" style="margin-top:0"><li><b>Android (Chrome)</b>: ikon diperbarui otomatis saat aplikasi dibuka, biasanya dalam 1 hari. Bila diminta, setujui pembaruan ikon.</li><li><b>iPhone/iPad</b>: hapus ikon lama dari layar utama, lalu pasang ulang lewat Safari → Bagikan → Tambahkan ke Layar Utama.</li><li><b>Laptop (Chrome/Edge)</b>: ikon berganti setelah aplikasi dibuka ulang.</li></ul>', { ikon: 'phone', kelas: 'mt' }) +
      kartu('Ikon permanen di GitHub (opsional)', '<p class="kecil" style="margin-top:0">Agar perangkat yang belum pernah membuka aplikasi langsung mendapat logo ini, unduh ketiga ikon lalu ganti berkas dengan nama sama di folder <span class="mono">img/</span> repositori GitHub Pages.</p><div class="baris" style="flex-wrap:wrap">' +
        [['i192', 'ikon-192.png'], ['i512', 'ikon-512.png'], ['m512', 'ikon-maskable-512.png']].map(function (x) { return '<button class="btn kecil" data-unduh="' + x[0] + '" data-nama="' + x[1] + '">' + ik('download', 'k') + ' ' + x[1] + '</button>'; }).join('') + '</div>', { ikon: 'folder', kelas: 'mt' }) + '</div></div>';
    var w = function (sel) { return $(sel, el); };
    var tandai = function () {
      st.ubah = st.baru || st.latar !== awal.latar || st.penuh !== awal.penuh;
      w('#logo-simpan').disabled = !st.ubah || !st.data; w('#logo-batal').disabled = !st.ubah;
      $$('.logo-swatch[data-latar]', el).forEach(function (b) { b.classList.toggle('on', b.dataset.latar.toUpperCase() === st.latar.toUpperCase()); });
      w('#logo-latar-teks').textContent = st.latar.toUpperCase(); w('#logo-latar').value = st.latar;
      PanelLogo.pratinjau(w('#logo-pratinjau'), st, namaApp);
    };
    tandai();
    w('#logo-berkas').onchange = function () {
      var f = this.files[0]; this.value = ''; if (!f) return;
      var tx = w('#logo-unggah-teks'); tx.textContent = 'Memproses…';
      Logo.normalisasi(f).then(function (n) {
        st.data = n.data; st.baru = true; tx.textContent = f.name;
        w('#logo-peringatan').innerHTML = n.kecil ? '<div class="info emas" style="margin-top:10px">' + ik('alert') + '<span>Resolusi gambar kecil (' + n.lebar + ' × ' + n.tinggi + ' px). Ikon bisa terlihat buram; gunakan gambar minimal 512 px bila ada.</span></div>' :
          Math.abs(n.lebar - n.tinggi) / Math.max(n.lebar, n.tinggi) > 0.15 ? '<div class="info" style="margin-top:10px">' + ik('info') + '<span>Gambar tidak persegi (' + n.lebar + ' × ' + n.tinggi + ' px); logo diletakkan di tengah ikon.</span></div>' : '';
        tandai();
      }, function (er) { tx.textContent = st.data ? 'Ganti logo' : 'Unggah logo'; UI.toast(er.message, 'galat'); });
    };
    $$('.logo-swatch[data-latar]', el).forEach(function (b) { b.onclick = function () { st.latar = b.dataset.latar; tandai(); }; });
    w('#logo-latar').oninput = function () { st.latar = this.value.toUpperCase(); tandai(); };
    w('#logo-penuh').onchange = function () { st.penuh = this.checked ? 'Y' : 'N'; tandai(); };
    w('#logo-batal').onclick = function () { st.data = awal.data; st.latar = awal.latar; st.penuh = awal.penuh; st.baru = false; w('#logo-penuh').checked = st.penuh !== 'N'; w('#logo-peringatan').innerHTML = ''; w('#logo-unggah-teks').textContent = st.data ? 'Ganti logo' : 'Unggah logo'; tandai(); };
    w('#logo-simpan').onclick = function () {
      var b = this, kirim = { latar: st.latar, penuh: st.penuh };
      if (st.baru) kirim.berkas = { data: st.data, nama: 'logo.png', mime: 'image/png' };
      UI.sibuk(b, TS('logo.simpan', kirim, ctx).then(function (info) {
        return Logo.pasang({ v: info.v, latar: info.latar, penuh: info.penuh, data: st.data }).then(function () { return info; });
      })).then(function () {
        UI.toast('Logo diterapkan. Perangkat lain memperbarui ikonnya saat membuka aplikasi.', 'sukses');
        Sesi.muatBoot().catch(function () { });
        Router.muatUlang();
      }, function (er) { UI.galat(er); });
    };
    var hp = w('#logo-hapus'); if (hp) hp.onclick = function () {
      UI.konfirmasi('Hapus logo dan kembali ke <b>ikon bawaan SIMONIKA</b>? Ikon pintasan, favicon, menu, dan kop cetak kembali ke tampilan awal di semua perangkat.', { bahaya: true, ok: 'Hapus Logo', judul: 'Hapus Logo' }).then(function (y) {
        if (!y) return;
        UI.sibuk(hp, TS('logo.hapus', {}, ctx).then(function (info) { return Logo.reset(info.v); })).then(function () { UI.toast('Logo dihapus. Aplikasi memakai ikon bawaan.', 'sukses'); Sesi.muatBoot().catch(function () { }); Router.muatUlang(); }, UI.galat);
      });
    };
    ctx.on('click', '[data-unduh]', function (e, b) {
      var k = b.dataset.unduh, nama = b.dataset.nama;
      (st.data ? Logo.buat(st).then(function (x) { var a = document.createElement('a'); a.href = x[k]; a.download = nama; document.body.appendChild(a); a.click(); a.remove(); }) : Logo.unduh(k, nama)).catch(function (er) { UI.toast(er.message || 'Gagal mengunduh.', 'galat'); });
    });
  },
  _seq: 0,
  pratinjau: function (wadah, st, nama) {
    var seq = ++PanelLogo._seq;
    var gambar = function (x) {
      if (seq !== PanelLogo._seq) return;
      wadah.innerHTML = '<div class="pi-layar"><div class="pi-grid">' +
        '<figure><img class="pi-any" src="' + x.i512 + '" alt=""><figcaption>' + esc(nama) + '</figcaption></figure>' +
        '<figure><img class="pi-mask" src="' + x.m512 + '" alt=""><figcaption>Android</figcaption></figure>' +
        '<figure><img class="pi-ios" src="' + x.apple + '" alt=""><figcaption>iPhone</figcaption></figure></div></div>' +
        '<div class="pi-tab"><span class="pi-tab-isi"><img src="' + x.fav + '" alt="">' + esc(nama) + ' Terpadu</span><span class="pi-tab-x">×</span></div>' +
        '<div class="mini redup" style="margin-top:8px">' + (st.data ? (st.ubah ? ik('info', 'k') + ' Pratinjau — belum disimpan.' : ik('checkCircle', 'k') + ' Logo yang sedang berlaku.') : ik('info', 'k') + ' Belum ada logo: aplikasi memakai ikon bawaan.') + '</div>';
    };
    if (!st.data) return gambar({ i512: './img/ikon-512.png', m512: './img/ikon-maskable-512.png', apple: './img/ikon-192.png', fav: './img/ikon-192.png' });
    Logo.buat(st).then(gambar, function () { wadah.innerHTML = kosong('Pratinjau tidak dapat dibuat.', 'alert'); });
  }
};

/* =====================================================================
 * RESET DATA TAHUNAN (Super Admin) — backup → arsip → naik kelas
 * ===================================================================== */
Router.daftar('reset', {
  judul: 'Reset Data Tahunan', kerangka: 'kartu',
  sub: function () { return 'Pergantian tahun ajaran: backup otomatis, arsip transaksi, kenaikan kelas'; },
  muat: function () { return [['reset.pratinjau', {}], ['res.list', { r: 'kelas' }]]; },
  render: function (ctx) {
    return muatData(ctx).then(function (h) {
      if (ctx.basi()) return;
      var d = h[0], kelas = h[1], total = d.arsip.reduce(function (a, x) { return a + x.baris; }, 0);
      ctx.el.innerHTML = '<div class="info" style="margin-bottom:18px;border-color:var(--merah)">' + ik('alert') + '<span><b>Tindakan besar & tidak dapat dibatalkan dari aplikasi.</b> Sistem membuat salinan cadangan seluruh spreadsheet lebih dulu, lalu memindahkan data transaksi ke tab arsip, menaikkan kelas siswa, dan mengganti tahun ajaran aktif. Data master (siswa, pegawai, akun) tetap.</span></div>' +
        '<div class="grid g4" style="margin-bottom:18px">' + kpi({ t: 'Tahun Ajaran', n: esc(d.ta), k: '→ ' + esc(d.taBaru), ikon: 'calendar' }) + kpi({ t: 'Naik Kelas', n: d.naik, ikon: 'arrowR', warna: 'biru' }) + kpi({ t: 'Lulus', n: d.lulus, ikon: 'graduation', warna: 'emas' }) + kpi({ t: 'Baris Diarsipkan', n: F.angka(total), ikon: 'folder', warna: 'ungu' }) + '</div>' +
        '<div class="grid g2 tumpuk">' + kartu('Peta Kenaikan Kelas', '<table class="t"><thead><tr><th>Dari</th><th>Ke</th></tr></thead><tbody>' + d.peta.map(function (p) {
          return '<tr><td><b>' + esc(p.dari) + '</b></td><td><select class="masukan" data-peta="' + esc(p.id) + '" style="min-width:160px"><option value="LULUS"' + (p.ke === 'LULUS' ? ' selected' : '') + '>LULUS</option>' + kelas.map(function (k) { return '<option value="' + esc(k.id) + '"' + (k.nama === p.ke ? ' selected' : '') + '>' + esc(k.nama) + '</option>'; }).join('') + '<option value=""' + (/atur manual/.test(p.ke) ? ' selected' : '') + '>— tetap (tidak dipindah)</option></select></td></tr>';
        }).join('') + '</tbody></table>' + (d.kelasTanpaTujuan.length ? '<p class="mini" style="color:var(--merah)">Kelas tanpa tujuan otomatis: ' + esc(d.kelasTanpaTujuan.join(', ')) + '. Atur manual di atas.</p>' : ''), { ikon: 'layers' }) +
        kartu('Tabel yang Diarsipkan & Dikosongkan', d.arsip.map(function (a) { return '<div class="baris antara" style="padding:6px 0;border-bottom:1px solid var(--garis)"><span class="mono kecil">' + esc(a.tabel) + '</span><b>' + F.angka(a.baris) + '</b></div>'; }).join(''), { ikon: 'folder' }) + '</div>' +
        '<div class="kartu mt"><div class="kartu-kepala"><h3>' + ik('lock') + ' Konfirmasi</h3></div><div class="form"><div class="bidang"><label for="rs-ta">Tahun ajaran baru</label><input id="rs-ta" value="' + esc(d.taBaru) + '" placeholder="2027/2028"></div>' +
        '<div class="bidang"><label for="rs-k">Ketik persis: <span class="mono">' + esc(d.konfirmasi) + '</span></label><input id="rs-k" autocomplete="off" placeholder="' + esc(d.konfirmasi) + '"></div></div>' +
        '<div class="baris" style="justify-content:flex-end;margin-top:12px"><button class="btn merah" data-aksi="reset" disabled id="rs-btn">' + ik('refresh', 'k') + ' Backup & Reset Sekarang</button></div></div>';
      var inp = $('#rs-k', ctx.el), btn = $('#rs-btn', ctx.el);
      inp.oninput = function () { btn.disabled = inp.value.trim() !== d.konfirmasi; };
      ctx.aksi('reset', function (x, b) {
        var peta = {}; $$('[data-peta]', ctx.el).forEach(function (s) { peta[s.dataset.peta] = s.value; });
        UI.konfirmasi('Lanjutkan reset tahun ajaran <b>' + esc(d.ta) + '</b> → <b>' + esc($('#rs-ta', ctx.el).value) + '</b>? Proses dapat memakan waktu hingga 1 menit.', { judul: 'Konfirmasi Terakhir', bahaya: true, ok: 'Ya, Reset' }).then(function (y) {
          if (!y) return;
          UI.sibuk(b, T('reset.jalankan', { konfirmasi: inp.value.trim(), taBaru: $('#rs-ta', ctx.el).value.trim(), peta: peta })).then(function (r) {
            Data.hapusSemua();
            UI.modal({ judul: 'Reset Selesai', isi: '<p>' + esc(r.pesan) + '</p><table class="t"><tr><td class="redup">Cadangan</td><td class="mono kecil">' + esc(typeof r.backup === 'object' ? JSON.stringify(r.backup) : r.backup) + '</td></tr><tr><td class="redup">Arsip</td><td class="mono kecil">' + esc(typeof r.arsip === 'object' ? JSON.stringify(r.arsip) : r.arsip) + '</td></tr></table>' });
            Sesi.muatBoot().then(function () { Shell.gambarMenu(); Router.ke('dashboard'); }, function () { });
          }, UI.galat);
        });
      });
    });
  }
});

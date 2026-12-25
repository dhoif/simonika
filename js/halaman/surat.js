/* =====================================================================
 * SIMONIKA v1.6 — BERKASKU › BERKAS SURAT (Tata Usaha)
 * Galeri 14 template surat → form isian → simpan (nomor agenda otomatis)
 * → cetak/PDF dengan kop, titimangsa & tanda tangan. Arsip dapat dicetak ulang,
 * diubah, atau dipakai lagi sebagai dasar surat baru.
 * ===================================================================== */
var SuratTU = {
  kat: null,
  def: function (id) { return ((this.kat && this.kat.jenis) || []).filter(function (j) { return j.id === id; })[0] || { id: id, label: id, sub: [] }; },
  json: function (s) { try { return typeof s === 'object' && s ? s : JSON.parse(s || '{}'); } catch (e) { return {}; } },
  baris: function (t) { return String(t || '').split(/\n+/).map(function (x) { return x.replace(/^\s*(\d+[.)]|[-•*]|[a-z][.)])\s*/i, '').trim(); }).filter(Boolean); },
  kolom: function (t) { return String(t || '').split(/\s*(?:\||—| – | - )\s*/); },
  hari: function (t) { var x = new Date(String(t).slice(0, 10) + 'T00:00:00Z'); return isNaN(x) ? '' : ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', "Jum'at", 'Sabtu'][x.getUTCDay()]; },
  tglPanjang: function (t) { return t ? SuratTU.hari(t) + ', ' + F.tgl(t, true) : '…………………………'; },
  rentang: function (a, b) { return !a ? '…………………………' : !b || b === a ? SuratTU.tglPanjang(a) : SuratTU.tglPanjang(a) + ' s.d. ' + SuratTU.tglPanjang(b); },

  /* ---------- tampilan sub-menu Berkas Surat ---------- */
  render: function (ctx, kat, arsip, head) {
    var K = this; K.kat = kat;
    var bln = F.hariIni().slice(0, 7), nBln = arsip.filter(function (r) { return String(r.tanggal).slice(0, 7) === bln; }).length, tulis = kat.bolehTulis;
    var kartuJenis = function (j) {
      return '<div class="sbk-kartu stu-kartu"><span class="sbk-ik">' + ik(j.ikon) + '</span><div class="isi-lebar"><b>' + esc(j.label) + '</b><p>' + esc(j.ket) + '</p>' +
        (j.nomor === false ? '<span class="mini redup">' + (j.kop === false ? 'Tanpa kop & nomor surat sekolah' : 'Tanpa nomor surat') + '</span>' : '<span class="mini redup mono">…/' + esc(j.kode) + '/' + esc((kat.berikut || '').split('/').slice(2).join('/')) + '</span>') +
        (j.jumlah ? ' <span class="lencana kecil">' + j.jumlah + ' arsip</span>' : '') + '</div>' +
        (tulis ? '<button class="btn emas kecil" data-aksi="stu-baru" data-j="' + esc(j.id) + '">' + ik('plus', 'k') + ' Buat</button>' : '') + '</div>';
    };
    var grup = function (g) { return '<h3 class="stu-grup">' + ik(g === 'resmi' ? 'building' : 'graduation', 'k') + ' ' + esc(kat.grup[g]) + '</h3><div class="sbk-grid">' + kat.jenis.filter(function (j) { return j.grup === g; }).map(kartuJenis).join('') + '</div>'; };
    ctx.el.innerHTML = head +
      '<div class="info brk-info">' + ik('file') + '<span><b>Berkas Surat Tata Usaha.</b> Pilih template, lengkapi isian, lalu <b>Simpan &amp; Cetak</b>. Kop sekolah, nomor agenda surat keluar, titimangsa, dan tanda tangan Kepala Sekolah terisi otomatis' +
      (tulis ? '. Semua surat tersimpan di arsip di bawah dan dapat dicetak ulang atau dipakai lagi.' : '. Anda dapat melihat & mencetak arsip; pembuatan surat dilakukan oleh Tata Usaha.') + '</span></div>' +
      '<div class="grid g3" style="margin:14px 0 6px">' + kpi({ t: 'Surat tahun ini', n: F.angka(kat.tahunIni), k: 'nomor agenda berurutan', ikon: 'file' }) + kpi({ t: 'Bulan ini', n: F.angka(nBln), k: F.bulan(bln), ikon: 'calendar', warna: 'biru' }) +
      kpi({ t: 'Nomor berikutnya', n: '<span class="mono" style="font-size:.62em">' + esc(kat.berikut || '–') + '</span>', k: 'dibuat otomatis saat disimpan', ikon: 'list', warna: 'emas' }) + '</div>' +
      grup('resmi') + grup('siswa') + '<div style="height:16px"></div><div id="t-stu"></div>';
    Sumber.tabel($('#t-stu', ctx.el), ctx, arsip, {
      r: 'surat-tu', judul: 'Arsip Surat Keluar', ikon: 'folder', tulis: tulis, satuan: 'Surat', labelHapus: 'perihal', tombolTambah: 'Buat Surat', urutAwal: ['dibuat', -1], cariJuga: ['nomor', 'perihal', '_untuk', 'tujuan'],
      tambah: function () { K.pilihJenis(ctx); }, ubah: function () { return false; }, hapus: function (r) { return r._hapus; },
      ekspor: { nama: 'Arsip Surat Keluar', sub: 'Buku agenda surat keluar' },
      kolom: [{ k: 'tanggal', label: 'Tanggal', fmt: function (v) { return F.tgl(v); } }, { k: 'nomor', label: 'Nomor', fmt: function (v) { return v ? '<span class="mono kecil">' + esc(v) + '</span>' : '<span class="mini redup">tanpa nomor</span>'; } },
        { k: '_label', label: 'Jenis', fmt: function (v, r) { return '<b>' + esc(v) + '</b>' + (r.sub ? '<div class="mini redup">' + esc(r.sub) + '</div>' : ''); } },
        { k: 'perihal', label: 'Perihal', fmt: function (v) { return '<span class="potong" style="max-width:300px">' + esc(v) + '</span>'; } }, { k: '_untuk', label: 'Untuk / Tujuan' }, { k: 'dibuat_oleh', label: 'Dibuat oleh' }],
      filter: [{ k: '_label', label: 'Jenis' }, { k: '_grup', label: 'Kelompok' }],
      aksiLain: function (r) {
        return '<button class="tbl-ikon" title="Cetak / PDF" data-aksi="stu-cetak" data-id="' + esc(r.id) + '">' + ik('print') + '</button>' +
          (tulis && r.jenis !== 'supervisi' ? '<button class="tbl-ikon" title="Pakai lagi (surat baru)" data-aksi="stu-salin" data-id="' + esc(r.id) + '">' + ik('salin') + '</button>' : '') +
          (r._ubah ? '<button class="tbl-ikon" title="Ubah isian" data-aksi="stu-ubah" data-id="' + esc(r.id) + '">' + ik('edit') + '</button>' : '');
      },
      klik: function (r) { K.cetak(r); }
    });
    var cari = function (id) { return arsip.filter(function (r) { return r.id === id; })[0]; };
    ctx.aksi('stu-baru', function (d) { K.buat(ctx, d.j); });
    ctx.aksi('stu-cetak', function (d) { K.cetak(cari(d.id)); });
    ctx.aksi('stu-ubah', function (d) { var r = cari(d.id); K.buat(ctx, r.jenis, r); });
    ctx.aksi('stu-salin', function (d) { var r = cari(d.id); K.buat(ctx, r.jenis, null, r); });
  },
  pilihJenis: function (ctx) {
    var K = this, m = UI.modal({ judul: 'Pilih Template Surat', lebar: 'lebar', isi: ['resmi', 'siswa'].map(function (g) {
      return '<h4 class="stu-grup" style="margin-top:4px">' + esc(K.kat.grup[g]) + '</h4><div class="sbk-pilih">' + K.kat.jenis.filter(function (j) { return j.grup === g; }).map(function (j) { return '<button class="sbk-opsi" data-j="' + esc(j.id) + '"><span class="sbk-ik">' + ik(j.ikon) + '</span><span><b>' + esc(j.label) + '</b><small>' + esc(j.ket) + '</small></span></button>'; }).join('') + '</div>';
    }).join('') });
    $$('[data-j]', m.el).forEach(function (b) { b.onclick = function () { m.tutup(); K.buat(ctx, b.dataset.j); }; });
  },

  /* ---------- form isian per template ---------- */
  sumber: function () { return Promise.all([Q('res.list', { r: 'siswa' }), Q('res.list', { r: 'pegawai' })]); },
  opsiPeg: function (peg) { return (peg || []).filter(function (g) { return (g.status || 'aktif') === 'aktif'; }).map(function (g) { return [g.NIP, g.nama + (g.jabatan ? ' · ' + g.jabatan : '')]; }); },
  form: function (j, sub, siswa, peg) {
    var K = this, besok = (function () { var t = new Date(F.hariIni() + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + (t.getUTCDay() === 6 ? 2 : 1)); return t.toISOString().slice(0, 10); })();
    var pSiswa = { k: 'NIS', label: 'Siswa', tipe: 'pilih', wajib: true, penuh: true, opsi: opsiSiswa(siswa) };
    var pPeg = function (k, label, wajib) { return { k: k, label: label, tipe: 'pilih', wajib: wajib !== false, penuh: true, opsi: K.opsiPeg(peg) }; };
    var tujuan = { k: 'tujuan', label: 'Kepada Yth.', penuh: true, ph: 'mis. Bapak/Ibu Guru & Karyawan' };
    var tglMulai = { k: 'tgl_mulai', label: 'Tanggal mulai', tipe: 'tanggal', wajib: true }, tglSelesai = { k: 'tgl_selesai', label: 'Tanggal selesai', tipe: 'tanggal' };
    var ttd2 = [{ k: 'ttd2_jabatan', label: 'Penanda tangan kedua (opsional) — jabatan', ph: 'mis. Ketua Panitia / Ketua OSIS' }, { k: 'ttd2_nama', label: 'Nama penanda tangan kedua' }];
    var B = {
      sk: { bidang: [{ k: 'tentang', label: 'Tentang', wajib: true, penuh: true, ph: 'mis. Pembentukan Panitia Penilaian Akhir Semester' },
          { k: 'menimbang', label: 'Menimbang (satu butir per baris)', tipe: 'area', baris: 3, wajib: true }, { k: 'mengingat', label: 'Mengingat (satu butir per baris)', tipe: 'area', baris: 3, wajib: true },
          { k: 'menetapkan', label: 'Menetapkan — diktum KESATU, KEDUA, … (satu per baris)', tipe: 'area', baris: 4, wajib: true },
          { k: 'lampiran', label: sub === 'Pembagian Tugas Mengajar' ? 'Lampiran: Nama | Mata pelajaran | Kelas | Jam/minggu (satu baris per guru)' : sub === 'Aturan Internal' ? 'Lampiran aturan (opsional, satu butir per baris)' : 'Lampiran susunan panitia: Nama | Jabatan dalam panitia (satu per baris)', tipe: 'area', baris: 5 },
          { k: 'tembusan', label: 'Tembusan (satu per baris)', tipe: 'area', baris: 2 }],
        nilai: { tentang: sub === 'Pembagian Tugas Mengajar' ? 'Pembagian Tugas Mengajar Guru Semester ' + (Sesi.setting('SEMESTER', '') || '') + ' Tahun Pelajaran ' + Sesi.setting('TA_AKTIF', '') : sub === 'Aturan Internal' ? 'Tata Tertib Pendidik dan Tenaga Kependidikan' : 'Pembentukan Panitia ',
          menimbang: 'bahwa untuk kelancaran kegiatan perlu dibentuk/ditetapkan ' + (sub === 'Penetapan Panitia' ? 'panitia pelaksana' : 'ketentuan') + ';\nbahwa nama-nama yang tercantum dalam lampiran dipandang cakap dan mampu melaksanakan tugas;\nbahwa untuk itu perlu ditetapkan dengan Keputusan Kepala Sekolah.',
          mengingat: 'Undang-Undang Nomor 20 Tahun 2003 tentang Sistem Pendidikan Nasional;\nKetentuan yayasan tentang penyelenggaraan pendidikan;\nProgram kerja ' + Sesi.setting('NAMA_SEKOLAH', 'sekolah') + ' Tahun Pelajaran ' + Sesi.setting('TA_AKTIF', '') + '.',
          menetapkan: 'Menetapkan nama-nama sebagaimana tercantum dalam lampiran keputusan ini.\nMereka yang ditetapkan bertanggung jawab kepada Kepala Sekolah dan melaksanakan tugas dengan penuh amanah.\nKeputusan ini berlaku sejak tanggal ditetapkan dengan ketentuan akan ditinjau kembali apabila terdapat kekeliruan.',
          lampiran: sub === 'Pembagian Tugas Mengajar' ? (peg || []).filter(function (g) { return g.kategori === 'Guru' || g.kategori === 'BK'; }).slice(0, 8).map(function (g) { return g.nama + ' | ' + (g.jabatan || '').replace(/^Guru\s*/i, '') + ' | | '; }).join('\n') : sub === 'Aturan Internal' ? '' : 'Kepala Sekolah | Penanggung Jawab\n | Ketua\n | Sekretaris\n | Bendahara\n | Anggota',
          tembusan: 'Ketua Yayasan\nArsip' } },
      tugas: { bidang: [{ k: 'petugas', label: 'Pegawai yang ditugaskan', tipe: 'multi', wajib: true, opsi: K.opsiPeg(peg) }, { k: 'dasar', label: 'Dasar penugasan (opsional)', tipe: 'area', baris: 2 },
          { k: 'kegiatan', label: 'Untuk / maksud kegiatan', tipe: 'area', baris: 2, wajib: true }, { k: 'tempat', label: 'Tempat tujuan', wajib: true, penuh: true }, tglMulai, tglSelesai, { k: 'jam', label: 'Pukul (opsional)', ph: 'mis. 08.00 WIB – selesai' }].concat(sub === 'Surat Perintah Perjalanan Dinas (SPPD)' ? [
          { k: 'berangkat', label: 'Tempat berangkat' }, { k: 'angkutan', label: 'Alat angkutan', ph: 'mis. Kendaraan dinas / umum' }, { k: 'biaya', label: 'Pembebanan anggaran', ph: 'mis. Dana BOS / Kas sekolah' }, { k: 'keterangan', label: 'Keterangan lain', tipe: 'area', baris: 2 }] : []),
        nilai: { tgl_mulai: besok, tgl_selesai: besok, berangkat: Cetak.sekolah().kota, angkutan: 'Kendaraan umum', biaya: 'Anggaran sekolah' } },
      undangan: { bidang: [tujuan, { k: 'pembuka', label: 'Kalimat pembuka', tipe: 'area', baris: 2 }, { k: 'hari_tgl', label: 'Hari / tanggal', tipe: 'tanggal', wajib: true }, { k: 'jam', label: 'Pukul', wajib: true },
          { k: 'tempat', label: 'Tempat', wajib: true, penuh: true }, { k: 'acara', label: 'Acara (satu per baris)', tipe: 'area', baris: 3, wajib: true }, { k: 'lampiran', label: 'Lampiran', ph: '-' }, { k: 'catatan', label: 'Catatan (mis. pakaian/membawa)', penuh: true }].concat(ttd2),
        nilai: { tujuan: sub === 'Undangan Orang Tua/Wali' ? 'Bapak/Ibu Orang Tua/Wali Peserta Didik' : sub === 'Kegiatan OSIS' ? 'Pengurus OSIS & Perwakilan Kelas' : 'Bapak/Ibu Guru & Karyawan', hari_tgl: besok, jam: sub === 'Undangan Orang Tua/Wali' ? '08.00 WIB – selesai' : '13.00 WIB – selesai',
          tempat: sub === 'Undangan Orang Tua/Wali' ? 'Aula ' + Sesi.setting('NAMA_SEKOLAH', 'Sekolah') : 'Ruang Guru', lampiran: '-', ttd2_jabatan: sub === 'Kegiatan OSIS' ? 'Ketua OSIS' : '',
          pembuka: 'Dengan memohon rahmat Allah SWT, kami mengundang Bapak/Ibu untuk hadir pada ' + (sub === 'Undangan Orang Tua/Wali' ? 'pertemuan orang tua/wali peserta didik' : sub === 'Kegiatan OSIS' ? 'kegiatan OSIS' : 'rapat dinas guru dan karyawan') + ' yang insya Allah akan dilaksanakan pada:' } },
      edaran: { bidang: [tujuan, { k: 'isi', label: 'Isi pemberitahuan / edaran', tipe: 'area', baris: 3, wajib: true }, { k: 'poin', label: 'Butir-butir ketentuan (satu per baris)', tipe: 'area', baris: 4 }, { k: 'penutup', label: 'Penutup', tipe: 'area', baris: 2 }],
        nilai: { tujuan: 'Bapak/Ibu Orang Tua/Wali Peserta Didik, Guru & Karyawan', penutup: 'Demikian pemberitahuan ini kami sampaikan. Atas perhatian dan kerja sama Bapak/Ibu kami ucapkan terima kasih.',
          isi: sub === 'Jadwal Ujian' ? 'Bersama ini kami sampaikan bahwa Asesmen/Penilaian Akhir Semester akan dilaksanakan dengan ketentuan sebagai berikut:' : sub === 'Libur Sekolah' ? 'Bersama ini kami beritahukan bahwa kegiatan belajar mengajar diliburkan dengan ketentuan sebagai berikut:' : 'Dalam rangka peningkatan mutu layanan pendidikan, bersama ini kami sampaikan kebijakan baru sebagai berikut:',
          poin: sub === 'Jadwal Ujian' ? 'Pelaksanaan: …\nPeserta wajib hadir 15 menit sebelum ujian dimulai\nPeserta telah menyelesaikan administrasi sekolah' : sub === 'Libur Sekolah' ? 'Libur mulai tanggal: …\nMasuk kembali tanggal: …\nSelama libur, peserta didik tetap menjaga ibadah dan belajar di rumah' : '' } },
      permohonan: { bidang: [tujuan, { k: 'lampiran', label: 'Lampiran', ph: '-' }, { k: 'latar', label: 'Latar belakang / pengantar', tipe: 'area', baris: 3, wajib: true }, { k: 'kegiatan', label: 'Nama kegiatan', penuh: true },
          { k: 'hari_tgl', label: 'Hari / tanggal', tipe: 'tanggal' }, { k: 'jam', label: 'Pukul' }, { k: 'tempat', label: 'Tempat', penuh: true }, { k: 'mohon', label: 'Hal yang dimohon', tipe: 'area', baris: 2, wajib: true }],
        nilai: { lampiran: '1 (satu) berkas', tujuan: sub === 'Permohonan Narasumber' ? 'Bapak/Ibu …' : sub === 'Kerja Sama Instansi' ? 'Pimpinan …' : 'Kepala …',
          latar: 'Dalam rangka ' + (sub === 'Kerja Sama Instansi' ? 'meningkatkan mutu layanan pendidikan dan memperluas jejaring' : 'melaksanakan program kerja sekolah Tahun Pelajaran ' + Sesi.setting('TA_AKTIF', '')) + ', ' + Sesi.setting('NAMA_SEKOLAH', 'sekolah kami') + ' bermaksud menyelenggarakan kegiatan sebagaimana tersebut di bawah ini.',
          mohon: sub === 'Permohonan Narasumber' ? 'Sehubungan dengan hal tersebut, kami mohon kesediaan Bapak/Ibu menjadi narasumber pada kegiatan dimaksud.' : sub === 'Kerja Sama Instansi' ? 'Sehubungan dengan hal tersebut, kami mengajukan permohonan kerja sama dengan instansi yang Bapak/Ibu pimpin.' : 'Sehubungan dengan hal tersebut, kami mohon izin pelaksanaan kegiatan dimaksud.' } },
      peminjaman: { bidang: [tujuan, { k: 'peminjam', label: 'Nama peminjam / unit', wajib: true }, { k: 'penanggung', label: 'Penanggung jawab', wajib: true }, { k: 'barang', label: 'Ruang/barang yang dipinjam: Nama | Jumlah | Keterangan (satu per baris)', tipe: 'area', baris: 3, wajib: true },
          { k: 'keperluan', label: 'Keperluan', tipe: 'area', baris: 2, wajib: true }, tglMulai, tglSelesai, { k: 'jam', label: 'Pukul' }],
        nilai: { tujuan: 'Wakil Kepala Sekolah Bidang Sarana Prasarana', barang: sub === 'Aula' ? 'Aula sekolah | 1 ruang | beserta sound system' : sub === 'Proyektor' ? 'Proyektor (LCD) | 1 unit | beserta kabel HDMI' : sub === 'Alat Praktik' ? 'Alat praktik … | … | ' : 'Ruang kelas … | 1 ruang | ', tgl_mulai: besok, tgl_selesai: besok, jam: '07.30 – 12.00 WIB' } },
      pengantar: sub === 'Surat Balasan' ? { bidang: [tujuan, { k: 'rujukan', label: 'Rujukan surat masuk (nomor & tanggal)', wajib: true, penuh: true }, { k: 'hal_rujukan', label: 'Perihal surat masuk', penuh: true }, { k: 'isi', label: 'Isi balasan', tipe: 'area', baris: 4, wajib: true }, { k: 'penanda', label: 'Ditandatangani', tipe: 'pilih', kosong: false, opsi: [['ks', 'Kepala Sekolah'], ['ktu', 'Kepala Tata Usaha']] }],
          nilai: { isi: 'Menindaklanjuti surat Bapak/Ibu tersebut, dengan ini kami sampaikan bahwa …', penanda: 'ks' } } :
        { bidang: [tujuan, { k: 'berkas', label: 'Daftar berkas: Naskah/berkas | Banyaknya | Keterangan (satu per baris)', tipe: 'area', baris: 4, wajib: true }, { k: 'penanda', label: 'Ditandatangani', tipe: 'pilih', kosong: false, opsi: [['ktu', 'Kepala Tata Usaha'], ['ks', 'Kepala Sekolah']] }],
          nilai: { berkas: 'Data rekap peserta didik | 1 berkas | Disampaikan dengan hormat\nSalinan SK pembagian tugas | 1 berkas | Untuk dimaklumi', penanda: 'ktu' } },
      mandat: sub === 'Perjanjian Kerja' ? { bidang: [pPeg('NIP', 'Pihak kedua (pegawai/honorer) — pilih dari data, atau isi nama di bawah', false), { k: 'nama_lain', label: 'Nama pihak kedua (bila belum ada di data pegawai)' }, { k: 'alamat', label: 'Alamat pihak kedua', penuh: true },
          { k: 'tugas', label: 'Jabatan / tugas', wajib: true, penuh: true }, tglMulai, tglSelesai, { k: 'honor', label: 'Honor per bulan (Rp)', tipe: 'angka', min: 0 }, { k: 'kewajiban', label: 'Kewajiban pihak kedua (satu per baris)', tipe: 'area', baris: 4 }, { k: 'lain', label: 'Ketentuan lain (opsional)', tipe: 'area', baris: 2 }],
          nilai: { tgl_mulai: F.hariIni(), tgl_selesai: (function () { var t = new Date(F.hariIni() + 'T00:00:00Z'); t.setUTCFullYear(t.getUTCFullYear() + 1); t.setUTCDate(t.getUTCDate() - 1); return t.toISOString().slice(0, 10); })(),
            kewajiban: 'Melaksanakan tugas sesuai uraian tugas yang diberikan sekolah\nMematuhi tata tertib & jam kerja sekolah\nMenjaga nama baik sekolah dan yayasan\nMenyerahkan laporan kerja setiap akhir bulan' } } :
        { bidang: [pPeg('NIP', 'Penerima mandat'), { k: 'wewenang', label: 'Wewenang yang dilimpahkan (satu per baris)', tipe: 'area', baris: 3, wajib: true }, tglMulai, tglSelesai, { k: 'catatan', label: 'Catatan (opsional)', tipe: 'area', baris: 2 }],
          nilai: { tgl_mulai: F.hariIni() } },
      laporan: { bidang: [{ k: 'judul', label: 'Nama kegiatan / laporan', wajib: true, penuh: true }, { k: 'waktu', label: 'Waktu pelaksanaan', tipe: 'tanggal' }, { k: 'tempat', label: 'Tempat' }, { k: 'latar', label: 'I. Pendahuluan / dasar', tipe: 'area', baris: 3 },
          { k: 'hasil', label: 'II. Pelaksanaan & hasil', tipe: 'area', baris: 4, wajib: true }, { k: 'anggaran', label: 'III. Rincian anggaran/keuangan: Uraian | Jumlah (Rp) (satu per baris, opsional)', tipe: 'area', baris: 4 }, { k: 'penutup', label: 'IV. Penutup / saran', tipe: 'area', baris: 2 }, { k: 'penyusun', label: 'Penyusun laporan', penuh: true }],
        nilai: { judul: sub === 'Administrasi SPP/DSP' ? 'Laporan Penerimaan Infak/SPP & DSP Bulan ' + F.bulan(F.hariIni().slice(0, 7)) : sub === 'Laporan Pertanggungjawaban Anggaran' ? 'Laporan Pertanggungjawaban Penggunaan Anggaran Kegiatan …' : 'Laporan Pelaksanaan Kegiatan …', waktu: F.hariIni(), penyusun: Sesi.me.nama,
          anggaran: sub === 'Laporan Kegiatan' ? '' : 'Saldo awal | 0\nPenerimaan | 0\nPengeluaran | 0', penutup: 'Demikian laporan ini kami susun sebagai bahan evaluasi dan pertanggungjawaban.' } },
      keterangan: { bidang: [pSiswa, { k: 'keperluan', label: 'Keperluan', penuh: true, wajib: sub !== 'Pindah Sekolah' }].concat(sub === 'Pindah Sekolah' ? [{ k: 'sekolah_tujuan', label: 'Sekolah tujuan', wajib: true, penuh: true }, { k: 'alasan', label: 'Alasan pindah', penuh: true }] : []),
        nilai: { keperluan: sub === 'Siswa Aktif' ? 'Persyaratan administrasi (beasiswa/BPJS/tunjangan orang tua)' : sub === 'Berkelakuan Baik' ? 'Persyaratan pendaftaran …' : '', alasan: 'Mengikuti kepindahan orang tua' } },
      dispensasi: { bidang: [pSiswa, { k: 'tambahan', label: 'Peserta lain (opsional): Nama | Kelas (satu per baris)', tipe: 'area', baris: 3 }, { k: 'kegiatan', label: 'Nama kegiatan', wajib: true, penuh: true }, { k: 'tempat', label: 'Tempat', penuh: true }, tglMulai, tglSelesai, { k: 'jam', label: 'Jam pelajaran yang ditinggalkan', ph: 'mis. jam ke-1 s.d. selesai' }, { k: 'pendamping', label: 'Guru pendamping' }],
        nilai: { tgl_mulai: besok, tgl_selesai: besok, jam: 'jam ke-1 s.d. selesai' } },
      rekomendasi: { bidang: [pSiswa, { k: 'tujuan', label: 'Ditujukan kepada', penuh: true, ph: 'mis. Panitia Seleksi Beasiswa …' }, { k: 'program', label: 'Program / kegiatan', wajib: true, penuh: true }, { k: 'prestasi', label: 'Prestasi & keunggulan siswa (satu per baris)', tipe: 'area', baris: 3 }, { k: 'pertimbangan', label: 'Pertimbangan sekolah', tipe: 'area', baris: 2 }],
        nilai: { program: sub === 'Beasiswa' ? 'Program Beasiswa …' : sub === 'Olimpiade' ? 'Olimpiade Sains Nasional (OSN) bidang …' : 'Kegiatan …', pertimbangan: 'Yang bersangkutan berakhlak baik, aktif dalam kegiatan sekolah, dan memiliki prestasi akademik yang baik, sehingga kami merekomendasikan untuk mengikuti program tersebut.' } },
      pernyataan: { bidang: [pSiswa, { k: 'oleh', label: 'Yang menyatakan', tipe: 'pilih', kosong: false, opsi: [['siswa', 'Siswa'], ['ortu', 'Orang tua / wali']] }, { k: 'kegiatan', label: sub === 'Izin Orang Tua' ? 'Kegiatan yang diizinkan' : 'Terkait (opsional)', penuh: true }, { k: 'isi', label: 'Isi pernyataan (satu butir per baris)', tipe: 'area', baris: 4, wajib: true }],
        nilai: { oleh: sub === 'Komitmen Tata Tertib' ? 'siswa' : 'ortu', isi: sub === 'Komitmen Tata Tertib' ? 'Mematuhi seluruh tata tertib sekolah\nHadir tepat waktu dan berpakaian sesuai ketentuan\nMenjaga adab, ibadah, dan nama baik sekolah\nBersedia menerima sanksi sesuai ketentuan bila melanggar' :
          sub === 'Izin Orang Tua' ? 'Mengizinkan anak kami mengikuti kegiatan tersebut\nBertanggung jawab atas kesehatan dan keperluan pribadi anak\nTidak menuntut pihak sekolah atas hal-hal di luar kendali panitia' : 'Data dan berkas yang kami serahkan adalah benar\nBersedia melengkapi kekurangan administrasi sesuai batas waktu' } },
      izin: { bidang: [{ k: 'NIS', label: 'Siswa (kosongkan untuk mencetak blanko)', tipe: 'pilih', penuh: true, opsi: opsiSiswa(siswa) }, tglMulai, tglSelesai, { k: 'alasan', label: 'Keterangan', tipe: 'area', baris: 2 }, { k: 'nama_ortu', label: 'Nama orang tua/wali (bila berbeda dari data)' }],
        nilai: { tgl_mulai: F.hariIni(), tgl_selesai: F.hariIni(), alasan: sub === 'Sakit' ? 'sakit sehingga perlu beristirahat di rumah' : 'ada keperluan keluarga yang tidak dapat ditinggalkan' } }
    };
    return B[j] || { bidang: [{ k: 'isi', label: 'Isi surat', tipe: 'area', baris: 6, wajib: true }], nilai: {} };
  },
  buat: function (ctx, jenis, lama, dasar) {
    var K = this, d = K.def(jenis), sumberData = lama || dasar;
    var lanjut = function (sub) {
      K.sumber().then(function (h) {
        var f = K.form(jenis, sub, h[0], h[1]), data = sumberData ? K.json(sumberData.data) : {};
        if (sumberData && sumberData.NIS) data.NIS = sumberData.NIS;
        var nilai = Object.assign({ tanggal: lama ? lama.tanggal : F.hariIni(), perihal: sumberData ? sumberData.perihal : '', tujuan: sumberData ? sumberData.tujuan : '' }, f.nilai, data);
        if (!sumberData) nilai.perihal = '';
        UI.formModal({ judul: (lama ? 'Ubah ' : '') + d.label + (sub ? ' · ' + sub : ''), lebar: 'lebar', tombol: 'Simpan & Cetak', sukses: false,
          atas: '<div class="sbk-ringkas stu-ringkas"><span class="sbk-ik">' + ik(d.ikon || 'file') + '</span><div><b>' + esc(d.label) + '</b><small>' + esc(d.ket || '') + (d.nomor === false ? ' · tanpa nomor surat' : lama ? ' · Nomor: ' + esc(lama.nomor) : ' · nomor agenda dibuat otomatis') + '</small></div></div>',
          bidang: [{ k: 'tanggal', label: 'Tanggal surat', tipe: 'tanggal', wajib: true }, { k: 'perihal', label: 'Perihal (kosongkan = otomatis)', penuh: true }].concat(f.bidang),
          nilai: nilai,
          simpan: function (x) {
            var row = { jenis: jenis, sub: sub || '', tanggal: x.tanggal, perihal: x.perihal || '', tujuan: x.tujuan || '', NIS: x.NIS || '', NIP: x.NIP || (x.petugas ? String(x.petugas).split(/\s+/)[0] : '') };
            ['tanggal', 'perihal'].forEach(function (k) { delete x[k]; });
            row.data = JSON.stringify(x); if (lama) row.id = lama.id;
            if (!row.perihal) row.perihal = K.perihalOtomatis(jenis, sub, x, h[0], h[1]);
            return T('res.save', { r: 'surat-tu', row: row });
          },
          setelah: function (row) { UI.toast((row.nomor ? 'Surat ' + row.nomor : 'Surat') + ' tersimpan di arsip.', 'sukses'); K.cetak(row, h); Router.muatUlang(); } });
      }, UI.galat);
    };
    var sub0 = lama ? lama.sub : dasar ? dasar.sub : '';
    if (sub0 || !(d.sub || []).length) return lanjut(sub0);
    UI.formModal({ judul: d.label, lebar: 'sempit', tombol: 'Lanjut', sukses: false, atas: '<p class="kecil redup" style="margin:0 0 10px">' + esc(d.ket) + '</p>',
      bidang: [{ k: 'sub', label: 'Keperluan surat', tipe: 'pilih', kosong: false, penuh: true, opsi: d.sub }], nilai: { sub: d.sub[0] },
      simpan: function (x) { return x.sub; }, setelah: function (s) { lanjut(s); } });
  },
  perihalOtomatis: function (jenis, sub, x, siswa, peg) {
    var s = (siswa || []).filter(function (r) { return r.NIS === x.NIS; })[0], g = (peg || []).filter(function (r) { return r.NIP === x.NIP; })[0], d = this.def(jenis);
    var t = { sk: 'Keputusan tentang ' + (x.tentang || ''), undangan: 'Undangan ' + String(sub).replace(/^Undangan\s+/i, ''), edaran: (sub === 'Kebijakan Baru' ? 'Edaran ' : 'Pemberitahuan ') + sub, permohonan: sub + (x.kegiatan ? ' — ' + x.kegiatan : ''), peminjaman: 'Peminjaman ' + sub,
      pengantar: sub + (x.tujuan ? ' kepada ' + x.tujuan : ''), laporan: x.judul || sub, tugas: sub + (x.kegiatan ? ' — ' + String(x.kegiatan).split('\n')[0] : '') }[jenis];
    return (t || (d.label + (sub ? ' — ' + sub : '') + (s ? ' — ' + s.nama : g ? ' — ' + g.nama : x.nama_lain ? ' — ' + x.nama_lain : ''))).slice(0, 280);
  },

  /* ---------- cetak ---------- */
  cetak: function (row, h) {
    var K = this; if (!row) return;
    if (row.jenis === 'supervisi') return Supervisi.cetakSK({ surat: row.id });
    (h ? Promise.resolve(h) : K.sumber()).then(function (h) { K.cetakIsi(row, h[0], h[1]); }, UI.galat);
  },
  cetakIsi: function (row, siswa, peg) {
    var K = this, d = K.json(row.data), sk = Cetak.sekolah(), def = K.def(row.jenis), sub = row.sub || '';
    var s = (siswa || []).filter(function (r) { return r.NIS === row.NIS; })[0] || null, mp = {}; (peg || []).forEach(function (g) { mp[g.NIP] = g; });
    var info = function (k, v) { return '<div>' + k + '</div><div>:</div><div>' + v + '</div>'; }, p_ = function (t) { return '<p class="sbk-p">' + t + '</p>'; };
    var br = function (t) { return esc(t || '').replace(/\n/g, '<br>'); }, ol = function (arr, cls) { return arr.length ? '<ol class="stu-ol ' + (cls || '') + '">' + arr.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol>' : ''; };
    var ks = { jabatan: 'Kepala ' + sk.nama, nama: sk.kepala_sekolah, nip: sk.nip_kepala };
    var ktu = { jabatan: 'Kepala Tata Usaha', nama: (K.kat && K.kat.kepalaTU && K.kat.kepalaTU.nama) || '', nip: (K.kat && K.kat.kepalaTU && K.kat.kepalaTU.nip) || '' };
    var kelasS = s ? (s._kelas || s.kelas || '') : '';
    var idSiswa = function () { return '<div class="dok-isian">' + info('Nama', '<b>' + esc(s ? s.nama : '') + '</b>') + info('NIS / NISN', esc(s ? s.NIS + (s.NISN ? ' / ' + s.NISN : '') : '')) + info('Tempat, tanggal lahir', esc(s ? (s.tempat_lahir || '–') + ', ' + (s.tgl_lahir ? F.tgl(s.tgl_lahir, true) : '–') : '')) + info('Kelas', esc(kelasS)) + info('Nama orang tua/wali', esc(s ? s.nama_ortu || '–' : '')) + info('Alamat', esc(s ? s.alamat || '–' : '')) + '</div>'; };
    var kepala = function (lampiran) { return '<div class="stu-kepala"><div class="dok-isian">' + info('Nomor', esc(row.nomor || '–')) + info('Lampiran', esc(lampiran || '–')) + info('Perihal', '<b>' + esc(row.perihal) + '</b>') + '</div></div>'; };
    var kepada = function (t) { return '<p style="margin-top:4mm">Kepada Yth.<br><b>' + br(t || row.tujuan || '…') + '</b><br>di Tempat</p>'; };
    var salam = p_("<i>Assalamu'alaikum warahmatullahi wabarakatuh,</i>"), salamTutup = p_("<i>Wassalamu'alaikum warahmatullahi wabarakatuh.</i>");
    var ttdKS = function (lain) { return Cetak.ttd({ tanggal: row.tanggal, tempat: sk.kota, baris: [lain ? [lain, ks] : { blok: [ks], rata: 'kanan' }] }); };
    var tabel = function (head, rows, lebar) { return '<table class="sbk-t stu-t"><thead><tr><th style="width:8mm">No</th>' + head.map(function (x, i) { return '<th' + (lebar && lebar[i] ? ' style="width:' + lebar[i] + '"' : '') + '>' + esc(x) + '</th>'; }).join('') + '</tr></thead><tbody>' + (rows.length ? rows.map(function (r, i) { return '<tr><td class="tengah">' + (i + 1) + '</td>' + head.map(function (x, j) { return '<td>' + esc(r[j] || '') + '</td>'; }).join('') + '</tr>'; }).join('') : '<tr><td colspan="' + (head.length + 1) + '" class="tengah redup">–</td></tr>') + '</tbody></table>'; };
    var lajur = function (t, n) { return K.baris(t).map(function (b) { var c = K.kolom(b); while (c.length < n) c.push(''); return c; }); };
    var isi = '', judul = def.label + (sub ? ' — ' + sub : ''), kop = def.kop !== false, lampiranHal = '';
    var J = row.jenis;
    if (J === 'sk') {
      var diktum = ['KESATU', 'KEDUA', 'KETIGA', 'KEEMPAT', 'KELIMA', 'KEENAM', 'KETUJUH', 'KEDELAPAN'], tm = K.baris(d.menimbang), ig = K.baris(d.mengingat), mt = K.baris(d.menetapkan);
      isi = '<div class="dok-judul"><h3>KEPUTUSAN KEPALA ' + esc(String(sk.nama).toUpperCase()) + '</h3><div class="dok-no">Nomor: ' + esc(row.nomor) + '</div><div class="dok-sub" style="margin-top:2mm">TENTANG</div><h3 style="margin-top:1mm">' + esc(String(d.tentang || '').toUpperCase()) + '</h3></div>' +
        '<p class="tengah"><b>KEPALA ' + esc(String(sk.nama).toUpperCase()) + ',</b></p>' +
        '<table class="stu-diktum"><tr><td>Menimbang</td><td>:</td><td><ol type="a">' + tm.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol></td></tr>' +
        '<tr><td>Mengingat</td><td>:</td><td><ol>' + ig.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol></td></tr></table>' +
        '<p class="tengah" style="margin:3mm 0"><b>M E M U T U S K A N</b></p><table class="stu-diktum"><tr><td>Menetapkan</td><td>:</td><td><b>KEPUTUSAN KEPALA ' + esc(String(sk.nama).toUpperCase()) + ' TENTANG ' + esc(String(d.tentang || '').toUpperCase()) + '</b></td></tr>' +
        mt.map(function (x, i) { return '<tr><td>' + (diktum[i] || 'KE-' + (i + 1)) + '</td><td>:</td><td>' + esc(x) + '</td></tr>'; }).join('') + '</table>' +
        '<div class="stu-tetap"><div class="dok-isian">' + info('Ditetapkan di', esc(sk.kota)) + info('Pada tanggal', esc(F.tgl(row.tanggal, true))) + '</div></div>' + Cetak.ttd({ tanggal: false, baris: [{ blok: [ks], rata: 'kanan' }] }) +
        (K.baris(d.tembusan).length ? '<div class="stu-tembusan"><b>Tembusan:</b>' + ol(K.baris(d.tembusan)) + '</div>' : '');
      if (K.baris(d.lampiran).length) {
        var tugasAjar = sub === 'Pembagian Tugas Mengajar', aturan = sub === 'Aturan Internal';
        lampiranHal = '<div class="stu-lampiran"><div class="dok-isian kecil">' + info('Lampiran', 'Keputusan Kepala ' + esc(sk.nama)) + info('Nomor', esc(row.nomor)) + info('Tanggal', esc(F.tgl(row.tanggal, true))) + info('Tentang', esc(d.tentang)) + '</div>' +
          '<h4 class="tengah" style="margin:4mm 0 2mm">' + (tugasAjar ? 'PEMBAGIAN TUGAS MENGAJAR' : aturan ? 'KETENTUAN' : 'SUSUNAN PANITIA') + '</h4>' +
          (aturan ? ol(K.baris(d.lampiran)) : tugasAjar ? tabel(['Nama Guru', 'Mata Pelajaran', 'Kelas', 'Jam/Minggu'], lajur(d.lampiran, 4), ['', '', '', '22mm']) : tabel(['Nama', 'Jabatan dalam Panitia'], lajur(d.lampiran, 2))) +
          Cetak.ttd({ tanggal: false, baris: [{ blok: [ks], rata: 'kanan' }] }) + '</div>';
      }
    } else if (J === 'tugas') {
      var ptg = String(d.petugas || '').split(/\s+/).filter(Boolean).map(function (n) { var g = mp[n] || {}; return [g.nama || n, Cetak.nip(g.NIP || n), g.jabatan || '']; });
      if (sub === 'Surat Perintah Perjalanan Dinas (SPPD)') {
        var lama = d.tgl_selesai ? Math.max(1, Math.round((new Date(d.tgl_selesai) - new Date(d.tgl_mulai)) / 864e5) + 1) : 1;
        isi = Cetak.judul('SURAT PERINTAH PERJALANAN DINAS (SPPD)', row.nomor) +
          '<table class="sbk-t stu-sppd"><tbody>' + [['Pejabat yang memberi perintah', 'Kepala ' + sk.nama], ['Nama pegawai yang diperintah', ptg.map(function (x) { return x[0]; }).join(', ')], ['NIP / Jabatan', ptg.map(function (x) { return x[1] + (x[2] ? ' · ' + x[2] : ''); }).join('\n')],
            ['Maksud perjalanan dinas', d.kegiatan], ['Alat angkutan', d.angkutan], ['Tempat berangkat', d.berangkat], ['Tempat tujuan', d.tempat], ['Lama perjalanan', lama + ' (' + Infak.terbilang(lama).replace(/ rupiah$/, '') + ') hari'],
            ['Tanggal berangkat', F.tgl(d.tgl_mulai, true)], ['Tanggal kembali', F.tgl(d.tgl_selesai || d.tgl_mulai, true)], ['Pembebanan anggaran', d.biaya], ['Keterangan lain', d.keterangan || '-']]
            .map(function (x, i) { return '<tr><td class="tengah" style="width:8mm">' + (i + 1) + '</td><td style="width:58mm">' + esc(x[0]) + '</td><td>' + br(x[1] || '-') + '</td></tr>'; }).join('') + '</tbody></table>' + ttdKS() +
          '<div class="stu-potong"><b>LEMBAR PENGESAHAN</b> (diisi di tempat tujuan)<table class="sbk-t" style="margin-top:2mm"><tr><td style="width:50%">Tiba di: ……………………<br>Pada tanggal: ……………………<br><br><br>( …………………………… )</td><td>Berangkat dari: ……………………<br>Pada tanggal: ……………………<br><br><br>( …………………………… )</td></tr></table></div>';
      } else {
        isi = Cetak.judul('SURAT TUGAS', row.nomor) + (d.dasar ? '<table class="stu-diktum"><tr><td>Dasar</td><td>:</td><td>' + ol(K.baris(d.dasar)) + '</td></tr></table>' : '') +
          p_('Yang bertanda tangan di bawah ini, Kepala ' + esc(sk.nama) + ', dengan ini <b>menugaskan</b> kepada:') + tabel(['Nama', 'NIP / NBM', 'Jabatan'], ptg) +
          p_('Untuk ' + br(d.kegiatan).replace(/^\w/, function (c) { return c.toLowerCase(); }) + ', yang dilaksanakan pada:') +
          '<div class="dok-isian">' + info('Hari, tanggal', esc(K.rentang(d.tgl_mulai, d.tgl_selesai))) + (d.jam ? info('Pukul', esc(d.jam)) : '') + info('Tempat', esc(d.tempat || '')) + '</div>' +
          p_('Demikian surat tugas ini dibuat untuk dilaksanakan dengan penuh tanggung jawab dan amanah. Setelah selesai, yang bersangkutan menyampaikan laporan kepada Kepala Sekolah.') + ttdKS();
      }
    } else if (J === 'undangan') {
      var t2 = d.ttd2_jabatan ? { jabatan: d.ttd2_jabatan, nama: d.ttd2_nama } : null;
      isi = kepala(d.lampiran) + kepada(d.tujuan) + salam + p_(esc(d.pembuka || 'Dengan hormat, kami mengundang Bapak/Ibu untuk hadir pada:')) +
        '<div class="dok-isian">' + info('Hari, tanggal', esc(K.tglPanjang(d.hari_tgl))) + info('Pukul', esc(d.jam || '')) + info('Tempat', esc(d.tempat || '')) + info('Acara', K.baris(d.acara).length > 1 ? ol(K.baris(d.acara)) : esc(d.acara || '')) + '</div>' +
        (d.catatan ? p_('<i>Catatan: ' + esc(d.catatan) + '</i>') : '') + p_('Mengingat pentingnya acara tersebut, kami mohon Bapak/Ibu hadir tepat waktu. Atas perhatian dan kehadirannya kami ucapkan terima kasih. <i>Jazakumullah khairan katsiran.</i>') + salamTutup + ttdKS(t2);
    } else if (J === 'edaran') {
      var ttlE = sub === 'Kebijakan Baru' ? 'SURAT EDARAN' : 'PEMBERITAHUAN';
      isi = Cetak.judul(ttlE, row.nomor, 'tentang ' + (row.perihal || sub)) + kepada(d.tujuan) + salam + p_(br(d.isi)) + ol(K.baris(d.poin)) + p_(br(d.penutup)) + salamTutup + ttdKS();
    } else if (J === 'permohonan') {
      isi = kepala(d.lampiran) + kepada(d.tujuan) + salam + p_(br(d.latar)) +
        (d.kegiatan || d.hari_tgl || d.tempat ? '<div class="dok-isian">' + (d.kegiatan ? info('Kegiatan', '<b>' + esc(d.kegiatan) + '</b>') : '') + (d.hari_tgl ? info('Hari, tanggal', esc(K.tglPanjang(d.hari_tgl))) : '') + (d.jam ? info('Pukul', esc(d.jam)) : '') + (d.tempat ? info('Tempat', esc(d.tempat)) : '') + '</div>' : '') +
        p_(br(d.mohon)) + p_('Demikian permohonan ini kami sampaikan. Atas perhatian dan perkenan Bapak/Ibu kami ucapkan terima kasih.') + salamTutup + ttdKS();
    } else if (J === 'peminjaman') {
      isi = kepala('') + kepada(d.tujuan) + salam + p_('Dengan hormat, yang bertanda tangan di bawah ini:') + '<div class="dok-isian">' + info('Nama / unit', '<b>' + esc(d.peminjam) + '</b>') + info('Penanggung jawab', esc(d.penanggung)) + '</div>' +
        p_('bermaksud meminjam ruang/barang milik sekolah sebagai berikut:') + tabel(['Ruang / barang', 'Jumlah', 'Keterangan'], lajur(d.barang, 3), ['', '28mm', '']) +
        '<div class="dok-isian">' + info('Keperluan', esc(d.keperluan)) + info('Waktu', esc(K.rentang(d.tgl_mulai, d.tgl_selesai)) + (d.jam ? ', pukul ' + esc(d.jam) : '')) + '</div>' +
        p_('Kami bertanggung jawab menjaga, merawat, dan mengembalikan ruang/barang tersebut dalam keadaan baik dan tepat waktu. Apabila terjadi kerusakan atau kehilangan, kami bersedia mengganti sesuai ketentuan sekolah.') + salamTutup +
        Cetak.ttd({ tanggal: row.tanggal, tempat: sk.kota, baris: [[{ atas: 'Menyetujui,', jabatan: d.tujuan || 'Wakasek Sarana Prasarana' }, { jabatan: 'Peminjam', nama: d.penanggung }], { blok: [Object.assign({ atas: 'Mengetahui,' }, ks)], rata: 'tengah' }] }) +
        '<div class="stu-potong"><b>CATATAN PENGEMBALIAN</b><div class="dok-isian" style="margin-top:2mm">' + info('Dikembalikan tanggal', '……………………………') + info('Kondisi', 'Baik / Rusak ringan / Rusak berat *') + info('Diterima oleh', '……………………………') + '</div></div>';
    } else if (J === 'pengantar') {
      var pen = d.penanda === 'ktu' ? ktu : ks;
      if (sub === 'Surat Balasan') {
        isi = kepala('') + kepada(d.tujuan) + salam + p_('Menunjuk surat Bapak/Ibu nomor <b>' + esc(d.rujukan) + '</b>' + (d.hal_rujukan ? ' perihal <i>' + esc(d.hal_rujukan) + '</i>' : '') + ', bersama ini kami sampaikan hal-hal sebagai berikut.') + p_(br(d.isi)) +
          p_('Demikian surat balasan ini kami sampaikan. Atas perhatian dan kerja sama Bapak/Ibu kami ucapkan terima kasih.') + salamTutup + Cetak.ttd({ tanggal: row.tanggal, tempat: sk.kota, baris: [{ blok: [pen], rata: 'kanan' }] });
      } else {
        isi = Cetak.judul('SURAT PENGANTAR', row.nomor) + kepada(d.tujuan) + tabel(['Naskah / berkas yang dikirim', 'Banyaknya', 'Keterangan'], lajur(d.berkas, 3), ['', '26mm', '52mm']) +
          Cetak.ttd({ tanggal: row.tanggal, tempat: sk.kota, baris: [[{ jabatan: 'Diterima tanggal …………………', atas: 'Penerima,' }, pen]] });
      }
    } else if (J === 'mandat') {
      var pg = mp[d.NIP] || {};
      if (sub === 'Perjanjian Kerja') {
        var nama2 = pg.nama || d.nama_lain || '…………………………', kw = K.baris(d.kewajiban);
        var pasal = function (n, j, isiP) { return '<h4 class="tengah stu-pasal">Pasal ' + n + '<br>' + esc(j) + '</h4>' + isiP; };
        isi = Cetak.judul('SURAT PERJANJIAN KERJA', row.nomor) + p_('Pada hari ini <b>' + esc(K.tglPanjang(row.tanggal)) + '</b>, kami yang bertanda tangan di bawah ini:') +
          '<table class="stu-diktum stu-pihak"><tr><td>I.</td><td colspan="2"><div class="dok-isian">' + info('Nama', '<b>' + esc(ks.nama || '…') + '</b>') + info('Jabatan', 'Kepala ' + esc(sk.nama)) + '</div>selanjutnya disebut <b>PIHAK PERTAMA</b>.</td></tr>' +
          '<tr><td>II.</td><td colspan="2"><div class="dok-isian">' + info('Nama', '<b>' + esc(nama2) + '</b>') + (pg.NIP ? info('NIP/NBM', esc(pg.NIP)) : '') + info('Alamat', esc(d.alamat || '–')) + '</div>selanjutnya disebut <b>PIHAK KEDUA</b>.</td></tr></table>' +
          p_('Kedua belah pihak sepakat mengikatkan diri dalam perjanjian kerja dengan ketentuan sebagai berikut:') +
          pasal(1, 'Tugas', p_('PIHAK PERTAMA memberikan tugas kepada PIHAK KEDUA sebagai <b>' + esc(d.tugas) + '</b> di ' + esc(sk.nama) + '.')) +
          pasal(2, 'Jangka Waktu', p_('Perjanjian ini berlaku ' + esc(K.rentang(d.tgl_mulai, d.tgl_selesai)) + ' dan dapat diperpanjang atas kesepakatan kedua belah pihak.')) +
          pasal(3, 'Hak', p_('PIHAK KEDUA berhak menerima honorarium sebesar <b>' + F.rp(+d.honor || 0) + '</b> (' + esc(Infak.terbilang(+d.honor || 0)) + ') per bulan sesuai kemampuan keuangan sekolah.')) +
          pasal(4, 'Kewajiban', ol(kw)) + pasal(5, 'Pemutusan Perjanjian', p_('Perjanjian dapat diakhiri sebelum waktunya apabila salah satu pihak melanggar ketentuan, dengan pemberitahuan tertulis paling lambat 30 (tiga puluh) hari sebelumnya.')) +
          (d.lain ? pasal(6, 'Ketentuan Lain', p_(br(d.lain))) : '') + pasal(d.lain ? 7 : 6, 'Penutup', p_('Perjanjian ini dibuat rangkap 2 (dua), masing-masing bermeterai cukup dan mempunyai kekuatan hukum yang sama.')) +
          Cetak.ttd({ tanggal: row.tanggal, tempat: sk.kota, baris: [[{ jabatan: 'PIHAK KEDUA', nama: nama2, nip: pg.NIP || '', cap: '<span class="stu-meterai">Meterai<br>10.000</span>' }, Object.assign({}, ks, { jabatan: 'PIHAK PERTAMA' })]] });
      } else {
        isi = Cetak.judul('SURAT MANDAT', row.nomor) + p_('Yang bertanda tangan di bawah ini:') + '<div class="dok-isian">' + info('Nama', '<b>' + esc(ks.nama || '…') + '</b>') + info('Jabatan', 'Kepala ' + esc(sk.nama)) + '</div>' +
          p_('dengan ini memberikan <b>mandat</b> kepada:') + '<div class="dok-isian">' + info('Nama', '<b>' + esc(pg.nama || '') + '</b>') + info('NIP/NBM', esc(pg.NIP || '–')) + info('Jabatan', esc(pg.jabatan || '–')) + '</div>' +
          p_('untuk dan atas nama Kepala Sekolah melaksanakan kewenangan sebagai berikut:') + ol(K.baris(d.wewenang)) + p_('Mandat ini berlaku ' + esc(K.rentang(d.tgl_mulai, d.tgl_selesai)) + '. ' + br(d.catatan || '')) +
          p_('Demikian surat mandat ini dibuat untuk dipergunakan sebagaimana mestinya dan dilaksanakan dengan penuh tanggung jawab.') +
          Cetak.ttd({ tanggal: row.tanggal, tempat: sk.kota, baris: [[{ jabatan: 'Penerima Mandat', nama: pg.nama, nip: pg.NIP }, Object.assign({ atas: 'Pemberi Mandat,' }, ks)]] });
      }
    } else if (J === 'laporan') {
      var ang = lajur(d.anggaran, 2), tot = 0; ang.forEach(function (x) { tot += +String(x[1]).replace(/[^\d-]/g, '') || 0; });
      isi = Cetak.judul(String(d.judul || judul).toUpperCase(), row.nomor) + '<div class="dok-isian">' + (d.waktu ? info('Waktu', esc(K.tglPanjang(d.waktu))) : '') + (d.tempat ? info('Tempat', esc(d.tempat)) : '') + '</div>' +
        (d.latar ? '<h4 class="stu-bab">I. PENDAHULUAN</h4>' + p_(br(d.latar)) : '') + '<h4 class="stu-bab">' + (d.latar ? 'II' : 'I') + '. PELAKSANAAN &amp; HASIL</h4>' + p_(br(d.hasil)) +
        (ang.length ? '<h4 class="stu-bab">' + (d.latar ? 'III' : 'II') + '. RINCIAN ANGGARAN</h4><table class="sbk-t stu-t"><thead><tr><th style="width:8mm">No</th><th>Uraian</th><th class="kanan" style="width:40mm">Jumlah</th></tr></thead><tbody>' +
          ang.map(function (x, i) { return '<tr><td class="tengah">' + (i + 1) + '</td><td>' + esc(x[0]) + '</td><td class="kanan">' + F.rp(+String(x[1]).replace(/[^\d-]/g, '') || 0) + '</td></tr>'; }).join('') + (sub === 'Laporan Kegiatan' ? '<tr><td></td><td><b>Jumlah</b></td><td class="kanan"><b>' + F.rp(tot) + '</b></td></tr>' : '') + '</tbody></table>' : '') +
        (d.penutup ? '<h4 class="stu-bab">PENUTUP</h4>' + p_(br(d.penutup)) : '') +
        Cetak.ttd({ tanggal: row.tanggal, tempat: sk.kota, baris: [[Object.assign({ atas: 'Mengetahui,' }, ks), { jabatan: 'Penyusun', nama: d.penyusun }]] });
    } else if (J === 'keterangan') {
      var kalimat = sub === 'Pindah Sekolah' ? 'adalah benar peserta didik ' + esc(sk.nama) + ' yang <b>mengajukan pindah</b> ke <b>' + esc(d.sekolah_tujuan || '…') + '</b>' + (d.alasan ? ' dengan alasan ' + esc(d.alasan) : '') + '. Sekolah tidak berkeberatan atas kepindahan tersebut dan seluruh administrasi yang bersangkutan telah diselesaikan.' :
        sub === 'Berkelakuan Baik' ? 'adalah benar peserta didik ' + esc(sk.nama) + ' yang selama menjadi peserta didik <b>berkelakuan baik</b>, tidak pernah terlibat dalam pelanggaran berat tata tertib sekolah, dan tidak terlibat penyalahgunaan narkoba maupun tindak kriminal.' :
        'adalah benar <b>peserta didik aktif</b> ' + esc(sk.nama) + ' pada Tahun Pelajaran ' + esc(Sesi.setting('TA_AKTIF', '')) + ' di kelas ' + esc(kelasS) + '.';
      isi = Cetak.judul('SURAT KETERANGAN', row.nomor, sub ? sub.toUpperCase() : '') + p_('Yang bertanda tangan di bawah ini, Kepala ' + esc(sk.nama) + ', menerangkan bahwa:') + idSiswa() + p_(kalimat) +
        (d.keperluan ? p_('Surat keterangan ini dibuat untuk keperluan <b>' + esc(d.keperluan) + '</b>.') : '') + p_('Demikian surat keterangan ini dibuat dengan sebenarnya untuk dipergunakan sebagaimana mestinya.') + ttdKS();
    } else if (J === 'dispensasi') {
      var peserta = (s ? [[s.nama, kelasS]] : []).concat(lajur(d.tambahan, 2));
      isi = Cetak.judul('SURAT DISPENSASI', row.nomor) + kepada('Bapak/Ibu Guru Mata Pelajaran\n' + esc(sk.nama)) + salam +
        p_('Dengan hormat, sehubungan dengan kegiatan <b>' + esc(d.kegiatan) + '</b>' + (sub ? ' (' + esc(sub.toLowerCase()) + ')' : '') + ', kami mohon Bapak/Ibu berkenan memberikan <b>dispensasi</b> kepada peserta didik berikut:') +
        tabel(['Nama', 'Kelas'], peserta, ['', '30mm']) + p_('untuk tidak mengikuti kegiatan pembelajaran pada:') +
        '<div class="dok-isian">' + info('Hari, tanggal', esc(K.rentang(d.tgl_mulai, d.tgl_selesai))) + (d.jam ? info('Jam pelajaran', esc(d.jam)) : '') + (d.tempat ? info('Tempat kegiatan', esc(d.tempat)) : '') + (d.pendamping ? info('Guru pendamping', esc(d.pendamping)) : '') + '</div>' +
        p_('Peserta didik tersebut wajib mengejar ketertinggalan materi dan tugas. Atas perhatian dan kerja sama Bapak/Ibu kami ucapkan terima kasih.') + salamTutup + ttdKS();
    } else if (J === 'rekomendasi') {
      isi = Cetak.judul('SURAT REKOMENDASI', row.nomor) + (d.tujuan ? kepada(d.tujuan) : '') + p_('Yang bertanda tangan di bawah ini, Kepala ' + esc(sk.nama) + ', dengan ini memberikan <b>rekomendasi</b> kepada:') + idSiswa() +
        p_('untuk mengikuti <b>' + esc(d.program) + '</b>.') + (K.baris(d.prestasi).length ? p_('Adapun prestasi dan keunggulan yang bersangkutan antara lain:') + ol(K.baris(d.prestasi)) : '') + p_(br(d.pertimbangan)) +
        p_('Demikian surat rekomendasi ini dibuat dengan sebenarnya untuk dipergunakan sebagaimana mestinya.') + ttdKS();
    } else if (J === 'pernyataan') {
      var ortu = d.oleh === 'ortu', namaP = ortu ? (s && s.nama_ortu) || '……………………………' : (s && s.nama) || '……………………………';
      isi = Cetak.judul('SURAT PERNYATAAN', '', sub ? sub.toUpperCase() : '') + p_('Yang bertanda tangan di bawah ini:') +
        '<div class="dok-isian">' + info('Nama', '<b>' + esc(namaP) + '</b>') + (ortu ? info('Orang tua/wali dari', esc(s ? s.nama : '…')) : '') + info('Kelas / NIS', esc(kelasS + ' / ' + (s ? s.NIS : ''))) + info('Alamat', esc(s ? s.alamat || '……………………………' : '')) + '</div>' +
        p_('dengan ini menyatakan' + (d.kegiatan ? ' terkait <b>' + esc(d.kegiatan) + '</b>' : '') + ' bahwa ' + (ortu ? 'kami' : 'saya') + ':') + ol(K.baris(d.isi)) +
        p_('Demikian surat pernyataan ini ' + (ortu ? 'kami' : 'saya') + ' buat dengan penuh kesadaran dan tanpa paksaan dari pihak mana pun.') +
        Cetak.ttd({ tanggal: row.tanggal, tempat: sk.kota, baris: [[Object.assign({ atas: 'Mengetahui,' }, ks), { jabatan: 'Yang Menyatakan', nama: namaP, cap: '<span class="stu-meterai">Meterai<br>10.000</span>' }]] });
    } else if (J === 'izin') {
      var wali = s ? 'Wali Kelas ' + kelasS : 'Wali Kelas ……………', namaO = d.nama_ortu || (s && s.nama_ortu) || '';
      isi = '<p class="kanan" style="margin-top:2mm">' + esc(sk.kota) + ', ' + esc(F.tgl(row.tanggal, true)) + '</p><p style="margin-top:4mm">Kepada Yth.<br>Bapak/Ibu <b>' + esc(wali) + '</b><br>' + esc(sk.nama) + '<br>di Tempat</p>' +
        '<p class="tengah" style="margin:5mm 0 3mm"><b><u>SURAT IZIN TIDAK MASUK SEKOLAH</u></b></p>' + salam + p_('Dengan hormat, saya yang bertanda tangan di bawah ini orang tua/wali dari:') +
        '<div class="dok-isian">' + info('Nama', '<b>' + esc(s ? s.nama : '……………………………………') + '</b>') + info('Kelas', esc(kelasS || '……………')) + info('NIS', esc(s ? s.NIS : '……………')) + '</div>' +
        p_('memberitahukan bahwa anak kami tidak dapat mengikuti kegiatan belajar pada <b>' + esc(K.rentang(d.tgl_mulai, d.tgl_selesai)) + '</b> dikarenakan <b>' + esc(d.alasan || (sub === 'Sakit' ? 'sakit' : 'keperluan keluarga')) + '</b>.') +
        p_('Demikian surat izin ini kami sampaikan. Atas perhatian dan izin Bapak/Ibu kami ucapkan terima kasih.') + salamTutup +
        Cetak.ttd({ tanggal: false, baris: [{ blok: [{ atas: 'Hormat kami,', jabatan: 'Orang Tua / Wali', nama: namaO }], rata: 'kanan' }] });
    } else {
      isi = Cetak.judul(String(def.label).toUpperCase(), row.nomor) + p_(br(d.isi || '')) + ttdKS();
    }
    Cetak.buka(judul + (row.nomor ? ' ' + row.nomor : ''), (kop ? Cetak.kop() : '') + isi + (lampiranHal ? '<div class="stu-halbaru"></div>' + Cetak.kop() + lampiranHal : '') + (kop ? Cetak.kaki() : ''), { gaya: Konseling.gaya + SuratTU.gaya });
  },
  gaya: '.stu-ol{margin:1mm 0 2.4mm 5mm;padding-left:4mm}.stu-ol li{margin:.8mm 0}.stu-kepala{margin:3mm 0 1mm}.stu-diktum{border:0;margin:1mm 0 2mm}.stu-diktum td{border:0!important;background:none!important;padding:1mm 1.5mm;font-size:10.5pt;vertical-align:top}' +
    '.stu-diktum td:first-child{width:26mm;white-space:nowrap}.stu-diktum td:nth-child(2){width:3mm}.stu-diktum ol{margin:0;padding-left:5mm}.stu-diktum li{margin:.6mm 0}.stu-pihak td:first-child{width:7mm}.stu-diktum .dok-isian{margin:0 0 1mm}.stu-tetap{margin:4mm 0 0 auto;width:86mm}.stu-tetap .dok-isian{grid-template-columns:28mm 3mm minmax(0,1fr);margin-left:0}.stu-kepala .dok-isian{margin-left:0;grid-template-columns:24mm 3mm minmax(0,1fr)}.dok-isian .stu-ol{margin:0;padding-left:4.5mm}.dok-isian .stu-ol li:first-child{margin-top:0}.stu-tembusan{margin-top:6mm;font-size:9.5pt}' +
    '.stu-tembusan ol{margin:1mm 0 0 4mm;padding-left:4mm}.stu-halbaru{page-break-before:always;break-before:page}.stu-lampiran .dok-isian{font-size:9.5pt;margin-left:auto;width:110mm}.stu-t td{font-size:10pt}.stu-sppd td{font-size:10pt;padding:1.6mm 2mm}' +
    '.stu-potong{border-top:1.2px dashed #9ca3af;margin-top:7mm;padding-top:3mm;font-size:9.5pt}.stu-pasal{margin:3mm 0 1mm;font-size:10.5pt}.stu-bab{margin:3.5mm 0 1mm;font-size:10.5pt;color:#092c22}' +
    '.stu-meterai{display:inline-block;border:1px dashed #9ca3af;color:#6b7280;font-size:7.5pt;line-height:1.2;padding:2mm 3mm;margin-top:1mm}'
};

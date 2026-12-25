/* =====================================================================
 * SIMONIKA — Kesiswaan: Data Siswa, Kedisiplinan & SP, Anti-Bullying,
 * Konseling BK, Al-Qur'anku
 * ===================================================================== */
var KATEGORI_BULLY = ['Verbal (ejekan/hinaan)', 'Fisik', 'Sosial (pengucilan)', 'Siber (media sosial/chat)', 'Seksual', 'Pemalakan', 'Lainnya'];

/* NIS milik akun siswa / anak terpilih (orang tua) */
function nisSaya(q) {
  var me = Sesi.me || {};
  if (me.role === 'SW') return String(me.nis || me.ref || '');
  if (me.role === 'OT') return String((q && q.NIS) || ((me.anak || [])[0] || {}).nis || '');
  return String((q && q.NIS) || '');
}
/* chip pilih anak untuk orang tua dengan > 1 anak; klik → Router.ke(id, {NIS}) */
function chipAnak(ctx) {
  var a = (Sesi.me || {}).anak || [], nis = nisSaya(ctx.q);
  if (Sesi.me.role !== 'OT' || a.length < 2) return '';
  ctx.aksi('anak', function (d) { Router.ke(ctx.id, { NIS: d.nis }); });
  return '<div class="baris" style="margin-bottom:14px">' + a.map(function (x) { return '<button class="chip' + (String(x.nis) === nis ? ' on' : '') + '" data-aksi="anak" data-nis="' + esc(x.nis) + '">' + esc(x.nama) + ' · ' + esc(x.kelas || '') + '</button>'; }).join('') + '</div>';
}
/* tulis + baca ulang data halaman + data tambahan (mis. detail di modal) dalam 1 panggilan */
function TSplus(aksi, p, ctx, extra) {
  var def = ctx && Halaman[ctx.id], s = (def && def.muat ? def.muat(ctx.q) : []).concat(extra || []).slice(0, 6);
  return T(aksi, p, s.length ? { sesudah: s } : {});
}
/* event klik terdelegasi untuk elemen modal (ctx.on hanya untuk isi halaman) */
function klikDi(akar, sel, fn) { akar.addEventListener('click', function (e) { var b = e.target.closest(sel); if (b && akar.contains(b)) fn(e, b); }); }
function opsiSiswa(rows) { return (rows || []).filter(function (s) { return !s.status || s.status === 'aktif'; }).map(function (s) { return [s.NIS, s.nama + ' · ' + (s._kelas || s.kelas) + ' · ' + s.NIS]; }); }
function selSiswa(v, r) { return '<div class="sel-orang">' + avatar(v || r._nama || r.nama, r.foto || r.foto_id) + '<div><b>' + esc(v || r._nama || r.nama) + '</b><small>' + esc((r._kelas || r.kelas || '') + ' · ' + (r.NIS || '')) + '</small></div></div>'; }
function tglExcel(v) { if (typeof v === 'number' && v > 20000 && v < 80000) return new Date(Date.UTC(1899, 11, 30) + v * 864e5).toISOString().slice(0, 10); var m = String(v || '').match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/); return m ? m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2) : String(v || '').trim(); }

/* =====================================================================
 * DATA SISWA
 * ===================================================================== */
/* =====================================================================
 * v1.8 PINDAI KTP / KK / IJAZAH (AI) — panel di atas form Data Siswa (Super Admin)
 * Foto dokumen → siswa.pindaiDokumen → kolom form terisi sebagai SARAN (disorot kuning, wajib dicek).
 * Kolom yang sudah berisi tidak ditimpa diam-diam (tombol "Pakai"); NIS siswa lama tidak pernah diubah.
 * Bila AI gagal / belum diatur, form manual tetap terbuka seperti biasa.
 * ===================================================================== */
var PindaiDokumen = {
  LABEL: [['nama', 'Nama lengkap'], ['NIS', 'NIS'], ['NISN', 'NISN'], ['jenis_kelamin', 'Jenis kelamin'], ['tempat_lahir', 'Tempat lahir'], ['tgl_lahir', 'Tanggal lahir'], ['alamat', 'Alamat'], ['nama_ortu', 'Nama orang tua / wali']],
  JENIS: [['OTOMATIS', 'Otomatis'], ['KTP', 'KTP'], ['KK', 'Kartu Keluarga'], ['IJAZAH', 'Ijazah']],
  semua: function (sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); },
  html: function () {
    return '<div class="aip" data-aip><div class="aip-kepala"><span class="aip-ikon">' + ik('camera') + '</span><div class="aip-teks"><b>Isi otomatis dari KTP, KK, atau Ijazah</b>' +
      '<small>AI membaca nama, tempat &amp; tanggal lahir, NIS/NISN, alamat, dan nama orang tua dari foto dokumen, lalu mengisi form di bawah. Periksa kembali sebelum menyimpan.</small></div></div>' +
      '<div class="aip-alat"><div class="aip-jenis" role="group" aria-label="Jenis dokumen">' + PindaiDokumen.JENIS.map(function (j, i) { return '<button type="button" data-aip-jenis="' + j[0] + '" class="' + (i ? '' : 'on') + '" aria-pressed="' + (i ? 'false' : 'true') + '">' + esc(j[1]) + '</button>'; }).join('') + '</div>' +
      '<div class="aip-tombol"><button type="button" class="btn emas kecil" data-aip-ambil="kamera">' + ik('camera', 'k') + ' Foto Dokumen</button><button type="button" class="btn kecil" data-aip-ambil="berkas">' + ik('upload', 'k') + ' Pilih Gambar</button></div></div>' +
      '<div class="aip-hasil" data-aip-hasil hidden></div></div>';
  },
  pasang: function (m, frm, row) {
    var w = $('[data-aip]', m.el); if (!w) return;
    var hasil = $('[data-aip-hasil]', w), jenis = 'OTOMATIS', data = null, baru = !row;
    w.addEventListener('click', function (e) {
      var j = e.target.closest('[data-aip-jenis]');
      if (j) { jenis = j.dataset.aipJenis; PindaiDokumen.semua('[data-aip-jenis]', w).forEach(function (b) { b.classList.toggle('on', b === j); b.setAttribute('aria-pressed', b === j ? 'true' : 'false'); }); return; }
      var a = e.target.closest('[data-aip-ambil]'); if (a) return pilih(a.dataset.aipAmbil === 'kamera');
      var p = e.target.closest('[data-aip-pakai]'); if (p && data) { isi(p.dataset.aipPakai, data.isian[p.dataset.aipPakai], true); gambar(); }
    });
    hasil.addEventListener('change', function (e) {
      var s = e.target.closest('[data-aip-anggota]'); if (!s || !data) return;
      var o = data.anggota[+s.value]; if (!o) return;
      ['nama', 'jenis_kelamin', 'tempat_lahir', 'tgl_lahir'].forEach(function (k) { data.isian[k] = o[k] || ''; isi(k, data.isian[k], true); });
      if (o.nama_ayah || o.nama_ibu) { data.isian.nama_ortu = o.nama_ayah || o.nama_ibu; isi('nama_ortu', data.isian.nama_ortu, true); }
      data.pilihan = +s.value; gambar();
    });
    frm.addEventListener('input', function (e) { if (e.isTrusted) { var b = e.target.closest('.bidang'); if (b) b.classList.remove('ai-isi'); } });
    function pilih(kamera) {
      var inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/jpeg,image/png,image/webp,image/*'; if (kamera) inp.setAttribute('capture', 'environment');
      inp.style.display = 'none'; document.body.appendChild(inp);
      var lepas = function () { if (inp.parentNode) inp.parentNode.removeChild(inp); };
      inp.onchange = function () { var f = inp.files && inp.files[0]; lepas(); if (f) baca(f); };
      inp.click(); setTimeout(lepas, 300000);
    }
    function baca(f) {
      if (!/^image\//.test(f.type)) return UI.toast('Pilih foto/gambar dokumen (JPG/PNG). Untuk PDF, ambil tangkapan layar halamannya.', 'info');
      hasil.hidden = false; hasil.innerHTML = '<div class="aip-proses"><span class="putar"></span><span>Menyiapkan foto…</span></div>';
      Berkas.baca(f, { maksPx: 1800, kualitas: 0.86 }).then(function (b) {
        hasil.innerHTML = '<div class="aip-proses"><img class="aip-pratinjau" alt="Pratinjau dokumen" src="' + b.data + '"><span class="putar"></span><span>AI sedang membaca dokumen… (±5–20 detik)</span></div>';
        var nama = frm.elements.nama ? frm.elements.nama.value.trim() : '';
        return T('siswa.pindaiDokumen', { gambar: b.data, jenis: jenis, petunjuk: nama }, { batasMs: 120000 }).then(function (d) { data = d; terapkan(); }, galat);
      }, galat);
    }
    function galat(er) {
      var belum = er && er.code === 'AI_BELUM_DIATUR';
      hasil.hidden = false;
      hasil.innerHTML = '<div class="aip-galat">' + ik('alert') + '<div><b>' + (belum ? 'Penyedia AI belum diatur' : 'Dokumen belum terbaca') + '</b><p>' + esc((er && er.message) || 'Terjadi kesalahan.') + '</p>' +
        '<p class="mini">Form di bawah tetap bisa diisi manual.' + (belum && Sesi.punya('SA') ? ' <a href="#/pengaturan?tab=ai" data-tutup>Atur Penyedia AI →</a>' : ' Coba foto ulang: dokumen rata, terang, tidak silau, seluruh halaman terlihat.') + '</p></div></div>';
    }
    function isi(k, v, paksa) {
      var el = frm.elements[k]; if (!el || !v || el.readOnly) return false;
      if (!paksa && el.value.trim() && el.value.trim() !== v && !(baru && k === 'jenis_kelamin')) return false;
      el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true }));
      var b = el.closest('.bidang'); if (b) b.classList.add('ai-isi');
      return true;
    }
    function terapkan() { PindaiDokumen.LABEL.forEach(function (x) { isi(x[0], data.isian[x[0]], false); }); gambar(); }
    function gambar() {
      var n = 0, jk = { L: 'Laki-laki', P: 'Perempuan' }, ny = data.keyakinan || {};
      var baris = PindaiDokumen.LABEL.map(function (x) {
        var k = x[0], v = data.isian[k], el = frm.elements[k], cur = el ? el.value.trim() : '', tampil = k === 'jenis_kelamin' ? jk[v] || v : k === 'tgl_lahir' && v ? F.tgl(v) : v;
        var st = !v || !el ? 'kosong' : cur === v ? 'terisi' : el.readOnly ? 'kunci' : 'beda';
        if (st === 'terisi') n++;
        var ragu = v && ny[k] != null && ny[k] < 0.6;
        return '<li class="aip-baris st-' + st + '"><span class="aip-label">' + esc(x[1]) + '</span><span class="aip-nilai">' + (v ? esc(tampil) : '<i>tidak terbaca</i>') + (ragu ? ' <span class="lencana emas">periksa</span>' : '') + '</span>' +
          '<span class="aip-st">' + (st === 'terisi' ? ik('check', 'k') + ' terisi' : st === 'beda' ? '<button type="button" class="btn kecil" data-aip-pakai="' + k + '">Pakai</button>' : st === 'kunci' ? 'tidak diubah' : '–') + '</span></li>';
      }).join('');
      var ang = data.anggota && data.anggota.length > 1 ? '<div class="bidang aip-anggota"><label for="aip-ang">Anggota keluarga di KK — pilih siswa yang dimaksud</label><select id="aip-ang" data-aip-anggota>' +
        data.anggota.map(function (a, i) { return '<option value="' + i + '"' + (data.pilihan === i || (data.pilihan == null && a.nama === data.isian.nama) ? ' selected' : '') + '>' + esc(a.nama + (a.hubungan ? ' · ' + a.hubungan : '') + (a.tgl_lahir ? ' · ' + F.tgl(a.tgl_lahir) : '')) + '</option>'; }).join('') + '</select></div>' : '';
      var nmJenis = { KTP: 'KTP', KK: 'Kartu Keluarga', IJAZAH: 'Ijazah', LAIN: 'dokumen' }[data.jenis] || 'dokumen';
      hasil.hidden = false;
      hasil.innerHTML = '<div class="aip-ringkas ' + (n ? 'ok' : 'nol') + '">' + ik(n ? 'checkCircle' : 'info', 'k') + '<span><b>' + n + ' kolom terisi</b> dari ' + esc(nmJenis) + ' · ' + esc(data.penyedia || '') + (data.ms ? ' · ' + (data.ms / 1000).toFixed(1).replace('.', ',') + ' dtk' : '') + '</span></div>' + ang +
        '<ul class="aip-daftar">' + baris + '</ul>' + (data.catatan ? '<p class="mini redup">Catatan AI: ' + esc(data.catatan) + '</p>' : '') +
        '<p class="aip-catatan">' + ik('shield', 'k') + '<span>Hasil AI adalah <b>saran</b>. Cocokkan dengan dokumen asli sebelum menekan Simpan. Kolom yang sudah berisi tidak ditimpa kecuali Anda menekan <b>Pakai</b>. Foto tidak disimpan di server.</span></p>';
    }
  }
};

var DataSiswa = {
  ALIAS: { nis: 'NIS', nisn: 'NISN', nama: 'nama', nama_lengkap: 'nama', nama_siswa: 'nama', jenis_kelamin: 'jenis_kelamin', jk: 'jenis_kelamin', l_p: 'jenis_kelamin', lp: 'jenis_kelamin', kelas: 'kelas', rombel: 'kelas',
    tempat_lahir: 'tempat_lahir', tanggal_lahir: 'tgl_lahir', tgl_lahir: 'tgl_lahir', nama_ortu: 'nama_ortu', nama_orang_tua: 'nama_ortu', nama_wali: 'nama_ortu', orang_tua: 'nama_ortu',
    no_wa_ortu: 'no_wa_ortu', wa_ortu: 'no_wa_ortu', no_hp_ortu: 'no_wa_ortu', hp_ortu: 'no_wa_ortu', no_wa: 'no_wa_ortu', email_ortu: 'email_ortu', email: 'email_ortu', alamat: 'alamat',
    program: 'program', peminatan: 'program', program_peminatan: 'program', cita_cita: 'cita_cita', cita: 'cita_cita', no_wa_siswa: 'no_wa', wa_siswa: 'no_wa', no_hp_siswa: 'no_wa', hp_siswa: 'no_wa' },
  KEPALA: ['NIS', 'NISN', 'Nama', 'Jenis Kelamin', 'Kelas', 'Program', 'Tempat Lahir', 'Tanggal Lahir', 'Nama Ortu', 'No WA Ortu', 'Email Ortu', 'No WA Siswa', 'Cita-cita', 'Alamat'],
  normal: function (obj) {
    var o = {}, A = this.ALIAS;
    Object.keys(obj).forEach(function (k) { var kk = A[String(k).toLowerCase().trim().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')]; if (kk) o[kk] = kk === 'tgl_lahir' ? tglExcel(obj[k]) : String(obj[k] == null ? '' : obj[k]).trim(); });
    return o;
  },
  templat: function (kelas) {
    XLSX.unduh('Templat Impor Siswa', [{ nama: 'Siswa', baris: [this.KEPALA, ['2610099', '0081234567', 'Contoh Nama Siswa', 'L', (kelas[0] || {}).nama || 'X-1', 'IPA', 'Sumedang', '2010-05-17', 'Bpk. Contoh', '081234567890', '', '085712345678', 'Dokter', 'Kec. Sumedang']] },
      { nama: 'Petunjuk', baris: [['Kolom wajib: NIS, Nama, Kelas (nama kelas persis seperti di aplikasi).'], ['Jenis Kelamin: L atau P. Tanggal: yyyy-mm-dd atau dd/mm/yyyy.'], ['Program: IPA / IPS / Bahasa (kosongkan bila mengikuti jurusan kelas). No WA Siswa & Cita-cita boleh kosong.'], ['NIS yang sudah ada akan DIPERBARUI (bukan dobel). Impor aman diulang.'], ['Kelas tersedia: ' + kelas.map(function (k) { return k.nama; }).join(', ')]] }]);
  },
  impor: function (ctx) {
    var inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.xlsx,.xls,.csv';
    inp.onchange = function () {
      if (!inp.files[0]) return;
      UI.toast('Membaca berkas…');
      XLSX.baca(inp.files[0]).then(function (baris) {
        var rows = XLSX.keObjek(baris).map(function (r) { return DataSiswa.normal(r); }).filter(function (r) { return r.NIS || r.nama; });
        if (!rows.length) throw new ApiError('VALIDATION', 'Tidak ada baris data. Gunakan templat impor.');
        return T('siswa.impor', { rows: rows, dryRun: true }).then(function (h) { DataSiswa.pratinjau(ctx, rows, h); });
      }).catch(UI.galat);
    };
    inp.click();
  },
  pratinjau: function (ctx, rows, h) {
    var m = UI.modal({ judul: 'Pratinjau Impor (' + rows.length + ' baris)', lebar: 'lebar',
      isi: '<div class="info" style="margin-bottom:14px">' + ik('info') + '<span>Mode pindai — belum ada data yang ditulis. Periksa ringkasan lalu klik <b>Terapkan</b>.</span></div>' +
        '<div class="grid g3" style="margin-bottom:14px">' + kpi({ t: 'Akan ditambah', n: h.tambah, ikon: 'plus' }) + kpi({ t: 'Akan diperbarui', n: h.ubah, ikon: 'edit', warna: 'biru' }) + kpi({ t: 'Dilewati / sama', n: h.lewati, ikon: 'check', warna: 'emas' }) + '</div>' +
        (h.galat.length ? kartu('Baris bermasalah (' + h.galat.length + ')', '<div class="mini" style="max-height:200px;overflow:auto;color:var(--merah)">' + h.galat.map(esc).join('<br>') + '</div>', { ikon: 'alert' }) : '') +
        '<div class="tabel-bungkus" style="max-height:260px;overflow:auto;margin-top:12px"><table class="t"><thead><tr><th>NIS</th><th>Nama</th><th>Kelas</th><th>L/P</th><th>WA Ortu</th></tr></thead><tbody>' + rows.slice(0, 50).map(function (r) { return '<tr><td>' + esc(r.NIS) + '</td><td>' + esc(r.nama) + '</td><td>' + esc(r.kelas) + '</td><td>' + esc(r.jenis_kelamin || '') + '</td><td>' + esc(r.no_wa_ortu || '') + '</td></tr>'; }).join('') + '</tbody></table></div>' + (rows.length > 50 ? '<div class="mini redup">… dan ' + (rows.length - 50) + ' baris lainnya</div>' : ''),
      kaki: '<button class="btn" data-tutup>Batal</button><button class="btn emas" id="imp-ok"' + (h.tambah + h.ubah ? '' : ' disabled') + '>' + ik('check') + ' Terapkan ' + (h.tambah + h.ubah) + ' perubahan</button>' });
    $('#imp-ok', m.el).onclick = function () {
      UI.sibuk(this, TS('siswa.impor', { rows: rows }, ctx)).then(function (r) { m.tutup(); UI.toast('Impor selesai: ' + r.tambah + ' ditambah, ' + r.ubah + ' diperbarui.', 'sukses'); Router.muatUlang(); }, UI.galat);
    };
  },
  /* kartu (gambar 2): pelajar ber-QR presensi atau kartu orang tua/wali — per siswa atau massal per kelas */
  kartu: function (kelas, nis, jenis, tombol, o) {
    o = o || {};
    if (nis) return KartuID.cetakDari({ jenis: jenis || 'siswa', NIS: nis }, (jenis === 'ortu' ? 'Kartu Orang Tua ' : 'Kartu Pelajar ') + nis, tombol);
    var opsi = [['siswa', 'Kartu Tanda Pelajar & Presensi'], ['ortu', 'Kartu Orang Tua / Wali']];
    if (o.induk) opsi.unshift(['induk', 'Buku Induk Data Siswa (tabel sesuai filter)']);
    UI.formModal({ judul: o.induk ? 'Cetak' : 'Cetak Kartu Identitas', tombol: 'Cetak', sukses: false, setelah: function () { },
      nilai: { jenis: opsi[0][0], kelas: o.kelas || '' },
      atas: '<div class="info" style="margin-bottom:12px">' + ik('idcard') + '<span>' + (o.induk ? 'Buku Induk dicetak lanskap A4 lengkap dengan kop & tanda tangan Kepala Sekolah. ' : '') + 'Kartu berukuran ID-1 (85,6 × 54 mm), 8 kartu per A4 dengan garis potong. Kartu pelajar memuat QR presensi; kartu orang tua memuat QR verifikasi keaslian.</span></div>',
      bidang: [{ k: 'jenis', label: 'Yang dicetak', tipe: 'pilih', kosong: false, opsi: opsi },
        { k: 'kelas', label: 'Kelas (untuk kartu)', tipe: 'pilih', kosong: 'Semua kelas', opsi: opsiDari(kelas, 'id', 'nama') }],
      simpan: function (d) { if (d.jenis === 'induk') { o.induk(); return Promise.resolve(); } return Q('kartu.data', { jenis: d.jenis, kelas: d.kelas }, { paksa: true }).then(function (k) { if (!k.length) throw new ApiError('NOT_FOUND', 'Tidak ada data untuk dicetak.'); KartuID.cetak(k, (d.jenis === 'ortu' ? 'Kartu Orang Tua' : 'Kartu Pelajar') + (d.kelas ? ' ' + d.kelas : '')); }); } });
  },
  mutasi: function (ctx, r) {
    UI.formModal({ judul: 'Mutasi / Kelulusan · ' + r.nama, sukses: 'Status siswa diperbarui.',
      atas: '<div class="info" style="margin-bottom:12px">' + ik('info') + '<span>Siswa yang dimutasi/lulus tidak lagi muncul di presensi & tagihan, dan akun siswanya dinonaktifkan. Data riwayat tetap tersimpan.</span></div>',
      nilai: { jenis: r.status === 'aktif' || !r.status ? 'Mutasi Keluar' : 'Aktif Kembali', tanggal: F.hariIni() },
      bidang: [{ k: 'jenis', label: 'Jenis', tipe: 'pilih', kosong: false, opsi: ['Mutasi Keluar', 'Lulus', 'Aktif Kembali'] }, { k: 'tanggal', label: 'Tanggal', tipe: 'tanggal', wajib: true }, { k: 'keterangan', label: 'Keterangan (sekolah tujuan, no. surat, dsb.)', tipe: 'area', baris: 2 }],
      simpan: function (d) { return TS('siswa.mutasi', Object.assign({ NIS: r.NIS }, d), ctx); } });
  },
  akunMassal: function (ctx, kelas) {
    UI.formModal({ judul: 'Buat Akun Massal', tombol: 'Buat Akun', sukses: false,
      atas: '<div class="info" style="margin-bottom:12px">' + ik('key') + '<span>Akun dibuat untuk siswa aktif yang belum punya akun. Username siswa = NIS, orang tua = <span class="mono">ortu</span>+NIS. Sandi acak hanya ditampilkan sekali — unduh/cetak setelah dibuat. Pengguna wajib mengganti sandi saat login pertama.</span></div>',
      bidang: [{ k: 'jenis', label: 'Jenis akun', tipe: 'pilih', kosong: false, opsi: [['siswa', 'Siswa'], ['ortu', 'Orang tua / wali']] }, { k: 'kelas', label: 'Kelas', tipe: 'pilih', kosong: 'Semua kelas', opsi: opsiDari(kelas, 'id', 'nama') }],
      simpan: function (d) { return TS('akun.buatMassal', d, ctx); },
      setelah: function (h) {
        Router.muatUlang();
        if (!h.dibuat) return UI.toast('Semua siswa pada pilihan ini sudah memiliki akun.', 'info');
        var baris = h.akun.map(function (a) { return [a.nama, a.username, a.sandi, a.peran]; });
        var m = UI.modal({ judul: h.dibuat + ' akun dibuat', lebar: 'lebar', isi: '<div class="info" style="margin-bottom:12px;border-color:var(--emas)">' + ik('alert') + '<span>Sandi berikut <b>tidak dapat dilihat lagi</b> setelah jendela ini ditutup.</span></div><div class="tabel-bungkus" style="max-height:340px;overflow:auto"><table class="t"><thead><tr><th>Nama</th><th>Username</th><th>Sandi awal</th></tr></thead><tbody>' + baris.map(function (b) { return '<tr><td>' + esc(b[0]) + '</td><td class="mono">' + esc(b[1]) + '</td><td class="mono">' + esc(b[2]) + '</td></tr>'; }).join('') + '</tbody></table></div>',
          kaki: '<button class="btn" id="ak-xl">' + ik('excel') + ' Unduh Excel</button><button class="btn" id="ak-cetak">' + ik('print') + ' Cetak</button><button class="btn emas" data-tutup>Selesai</button>' });
        $('#ak-xl', m.el).onclick = function () { XLSX.unduh('Akun Baru ' + F.hariIni(), [{ nama: 'Akun', baris: [['Nama', 'Username', 'Sandi Awal', 'Peran']].concat(baris) }]); };
        $('#ak-cetak', m.el).onclick = function () { Cetak.tabel('Daftar Akun Baru', ['Nama', 'Username', 'Sandi Awal'], baris.map(function (b) { return b.slice(0, 3); }), 'Rahasia — bagikan ke masing-masing pengguna.'); };
      } });
  },
  detail: function (ctx, r, kelola) {
    var u = BukuInduk.umur(r.tgl_lahir), kartu = Sesi.punya('SA TU');   /* TU: kartu & ganti QR; data induk (mutasi) hanya Super Admin */
    var baris = [['NIS / NISN', r.NIS + (r.NISN ? ' / ' + r.NISN : '')], ['Kelas', r._kelas + (r._program ? ' • ' + r._program : '')], ['Jenis kelamin', r.jenis_kelamin === 'P' ? 'Perempuan' : 'Laki-laki'], ['Tempat, tgl lahir', [r.tempat_lahir, r.tgl_lahir ? F.tgl(r.tgl_lahir, true) : ''].filter(Boolean).join(', ') + (u ? ' (' + u + ')' : '')], ['Tahun masuk', r.tahun_masuk], ['Cita-cita', r.cita_cita], ['WA siswa', r.no_wa], ['Orang tua / wali', r.nama_ortu], ['WA orang tua', r.no_wa_ortu], ['Email orang tua', r.email_ortu], ['Alamat', r.alamat], ['Status', r.status || 'aktif'], ['Keterangan', r.keterangan]];
    var m = UI.modal({ judul: r.nama, lebar: 'lebar',
      isi: '<div class="baris" style="gap:16px;align-items:flex-start">' + avatar(r.nama, r.foto_id, 'besar') + '<table class="t" style="flex:1;min-width:260px">' + baris.map(function (x) { return '<tr><td class="redup" style="width:34%">' + x[0] + '</td><td>' + esc(x[1] || '–') + '</td></tr>'; }).join('') + '</table></div>',
      kaki: '<button class="btn" id="ds-hadir">' + ik('calendar') + ' Presensi</button><button class="btn" id="ds-dis">' + ik('alert') + ' Kedisiplinan</button>' + (r.no_wa_ortu ? '<a class="btn" target="_blank" rel="noopener" href="' + esc(waLink(r.no_wa_ortu, 'Assalamu\'alaikum Bapak/Ibu ' + (r.nama_ortu || '') + ', ')) + '">' + ik('whatsapp') + ' WA Ortu</a>' : '') + (kartu ? '<button class="btn" id="ds-kartu">' + ik('idcard') + ' Kartu Pelajar</button><button class="btn" id="ds-kartu-ot">' + ik('users') + ' Kartu Ortu</button>' : '') + (kelola ? '<button class="btn" id="ds-mutasi">' + ik('swap') + ' Mutasi / Lulus</button>' : '') + (kartu ? '<button class="btn" id="ds-qr">' + ik('refresh') + ' Ganti QR Kartu</button>' : '') });
    if (kartu) {
      $('#ds-kartu', m.el).onclick = function () { DataSiswa.kartu(null, r.NIS, 'siswa', this); };
      $('#ds-kartu-ot', m.el).onclick = function () { DataSiswa.kartu(null, r.NIS, 'ortu', this); };
    }
    if (kelola) $('#ds-mutasi', m.el).onclick = function () { m.tutup(); DataSiswa.mutasi(ctx, r); };
    $('#ds-hadir', m.el).onclick = function () { m.tutup(); PresensiSiswa.detail(r.NIS, r.nama); };
    $('#ds-dis', m.el).onclick = function () { m.tutup(); Disiplin.detail(r.NIS, ctx); };
    if (kartu) $('#ds-qr', m.el).onclick = function () {
      var b = this; UI.konfirmasi('QR kartu lama <b>' + esc(r.nama) + '</b> tidak berlaku lagi setelah diganti (mis. kartu hilang). Lanjutkan?', { ok: 'Ganti QR' }).then(function (y) {
        if (y) UI.sibuk(b, T('siswa.gantiQr', { NIS: r.NIS })).then(function () { UI.toast('QR diganti. Cetak ulang kartu siswa.', 'sukses'); }, UI.galat);
      });
    };
  }
};

/* ---------- Buku Induk Data Siswa (gambar 3): tabel bertema hijau-emas, toolbar di luar tabel ---------- */
var BukuInduk = {
  umur: function (tgl) {
    var m = String(tgl || '').match(/^(\d{4})-(\d{2})-(\d{2})/); if (!m) return '';
    var h = F.hariIni().split('-').map(Number), th = h[0] - +m[1], bl = h[1] - +m[2];
    if (h[2] < +m[3]) bl--;
    if (bl < 0) { th--; bl += 12; }
    return th < 0 ? '' : th + ' Tahun ' + bl + ' Bulan';
  },
  wa62: function (hp) { return String(hp || '').replace(/\D/g, '').replace(/^0/, '62'); },
  jk: function (v) { return v === 'P' ? 'Perempuan' : 'Laki-laki'; },
  kelas: function (r) { return 'Kelas ' + String(r._kelas || r.kelas || '').replace(/[-_]+/g, ' ') + (r._program ? ' • ' + r._program : ''); },
  ttl: function (r) { return [r.tempat_lahir, r.tgl_lahir].filter(Boolean).join(', '); },
  wa: function (r) { return r.no_wa ? { no: r.no_wa, ortu: false } : r.no_wa_ortu ? { no: r.no_wa_ortu, ortu: true } : null; },
  aktif: function (r) { return !r.status || r.status === 'aktif'; },
  /* kolom tabel layar */
  kolom: function (kelola) {
    var B = this;
    return [
      { k: 'nama', label: 'Foto & Nama Lengkap', kelas: 'bi-k-nama', lebar: '240px', fmt: function (v, r) {
        return '<div class="bi-siswa"><span class="bi-foto">' + (r.foto_id ? '<img src="' + esc(Drive.gambar(r.foto_id, 120)) + '" alt="" loading="lazy">' : ik('graduation')) + '</span>' +
          '<div class="bi-tumpuk"><b class="bi-nama">' + esc(v) + '</b><span class="bi-pil hijau">' + esc(B.kelas(r)) + '</span>' + (B.aktif(r) ? '' : '<span class="bi-pil merah">' + esc(r.status) + '</span>') + '</div></div>'; } },
      { k: 'jenis_kelamin', label: 'JK & Program', lebar: '125px', fmt: function (v, r) { return '<div class="bi-tumpuk"><b>' + B.jk(v) + '</b><span class="bi-pil emas">Program: ' + esc(r._program || '–') + '</span></div>'; } },
      { k: 'NIS', label: 'NIS & NISN', lebar: '160px', fmt: function (v, r) { return '<div class="bi-tumpuk bi-mono"><b>NIS: ' + esc(v) + '</b><span class="redup">NISN: ' + esc(r.NISN || '–') + '</span></div>'; } },
      { k: 'tgl_lahir', label: 'TTL & Umur', lebar: '180px', kelas: 'bi-k-ttl', fmt: function (v, r) { var u = B.umur(v); return '<div class="bi-tumpuk"><b>' + esc(B.ttl(r) || '–') + '</b>' + (u ? '<span class="bi-umur">Umur: ' + u + '</span>' : '') + '</div>'; } },
      { k: 'nama_ortu', label: 'Orang Tua / Wali', lebar: '145px', fmt: function (v) { return '<b class="bi-ortu">' + esc(v || '–') + '</b>'; } },
      { k: 'cita_cita', label: 'Cita-cita', lebar: '115px', fmt: function (v) { return v ? '<span class="bi-pil cita">' + esc(v) + '</span>' : '<span class="redup">–</span>'; } },
      { k: 'alamat', label: 'Alamat & No. WA', lebar: '205px', fmt: function (v, r) {
        var w = B.wa(r);
        return '<div class="bi-tumpuk"><span class="bi-alamat">' + esc(v || '–') + '</span>' + (w ? '<a class="bi-wa" target="_blank" rel="noopener" href="' + esc(waLink(w.no)) + '" title="' + (w.ortu ? 'WA orang tua' : 'WA siswa') + '">' + ik('whatsapp') + B.wa62(w.no) + (w.ortu ? '<small>ortu</small>' : '') + '</a>' : '<span class="bi-wa bi-kosong">WA belum diisi</span>') + '</div>'; } },
      kelola ? { k: '_akun', label: 'Akun Login (User & Pass)', lebar: '195px', urut: false, cari: false, fmt: function (a, r) { return B.akun(a, r); } } : null
    ];
  },
  /* sandi tersimpan sebagai hash (tidak bisa ditampilkan) → tampil tersamar; Super Admin bisa reset (sandi baru tampil sekali) */
  akun: function (a, r) {
    var sa = Sesi.punya('SA');
    if (!a) return '<div class="bi-akun bi-kosong"><div><span>User:</span> <b>–</b></div><div><span>Pass:</span> <b>belum dibuat</b></div>' + (sa && this.aktif(r) ? '<button class="bi-akun-btn" data-buat-akun="' + esc(r.NIS) + '" title="Buat akun login siswa ini">' + ik('plus') + '</button>' : '') + '</div>';
    var tag = a.status !== 'aktif' ? '<i class="bi-tag merah">nonaktif</i>' : a.baru ? '<i class="bi-tag">awal</i>' : '';
    return '<div class="bi-akun"><div><span>User:</span> <b>' + esc(a.username) + '</b></div><div><span>Pass:</span> <b class="pw">••••••</b>' + tag + '</div>' + (sa ? '<button class="bi-akun-btn" data-reset-akun="' + esc(r.NIS) + '" title="Reset sandi (sandi baru tampil sekali)">' + ik('key') + '</button>' : '') + '</div>';
  },
  aksi: function (r) {
    var sa = Sesi.punya('SA'), a = r._akun, bisaMasuk = sa && a && a.status === 'aktif' && !Sesi.me.imp;
    return '<div class="bi-aksi"><button class="bi-edit" data-ubah-siswa="' + esc(r.id) + '">' + ik('edit') + ' Edit</button>' +
      (sa ? '<button class="bi-ik bi-masuk" data-masuk-siswa="' + esc(r.NIS) + '"' + (bisaMasuk ? ' title="Akses akun siswa ini (impersonate)"' : ' disabled title="' + (a ? 'Akun nonaktif / sedang mode akses akun' : 'Siswa belum punya akun login') + '"') + '>' + ik('masuk') + '</button>' +
        '<button class="bi-ik bi-hapus" data-hapus-siswa="' + esc(r.id) + '" title="Hapus data siswa">' + ik('trash') + '</button>' : '') + '</div>';
  },
  /* cetak / simpan PDF Buku Induk: kop, tabel ringkas, tanda tangan Kepala Sekolah */
  cetak: function (rows, sub) {
    var B = this, s = Cetak.sekolah();
    var isi = '<table class="bi-cetak"><thead><tr><th style="width:7mm">No</th><th>Nama Lengkap</th><th style="width:10mm">L/P</th><th>NIS / NISN</th><th>Tempat, Tgl Lahir</th><th>Orang Tua / Wali</th><th>Cita-cita</th><th>Alamat &amp; No. WA</th></tr></thead><tbody>' +
      rows.map(function (r, i) {
        var w = B.wa(r), u = B.umur(r.tgl_lahir);
        return '<tr><td class="tengah">' + (i + 1) + '</td><td><b>' + esc(r.nama) + '</b><div class="mini">' + esc(B.kelas(r)) + '</div></td><td class="tengah">' + esc(r.jenis_kelamin || 'L') + '</td>' +
          '<td class="mono">' + esc(r.NIS) + '<div class="mini">' + esc(r.NISN || '–') + '</div></td><td>' + esc(B.ttl(r) || '–') + (u ? '<div class="mini">' + u + '</div>' : '') + '</td>' +
          '<td>' + esc(r.nama_ortu || '–') + '</td><td>' + esc(r.cita_cita || '–') + '</td><td>' + esc(r.alamat || '–') + (w ? '<div class="mini">WA ' + (w.ortu ? 'ortu ' : '') + B.wa62(w.no) + '</div>' : '') + '</td></tr>';
      }).join('') + '</tbody></table>';
    Cetak.buka('Buku Induk Data Siswa', Cetak.kop() + Cetak.judul('BUKU INDUK DATA PESERTA DIDIK', '', sub) + isi +
      Cetak.ttd({ baris: [{ blok: [{ jabatan: 'Kepala ' + s.nama, nama: s.kepala_sekolah, nip: s.nip_kepala }], rata: 'kanan' }] }) + Cetak.kaki(),
      { lanskap: true, gaya: '.bi-cetak{font-size:8.6pt}.bi-cetak th{font-size:7.8pt;padding:5px 6px}.bi-cetak td{padding:4px 6px;vertical-align:top}.bi-cetak .mini{font-size:7.4pt;color:#52665e}.bi-cetak .mono{font-family:Consolas,monospace;font-size:8pt}.bi-cetak tr{break-inside:avoid;page-break-inside:avoid}' });
  },
  excel: function (rows, nama) {
    var B = this;
    XLSX.unduh(nama + ' ' + F.hariIni() + '.xlsx', [{ nama: 'Siswa', baris: [['NIS', 'NISN', 'Nama', 'Jenis Kelamin', 'Kelas', 'Program', 'Tempat Lahir', 'Tanggal Lahir', 'Umur', 'Nama Ortu', 'No WA Ortu', 'Email Ortu', 'No WA Siswa', 'Cita-cita', 'Alamat', 'Status', 'Username Akun']].concat(rows.map(function (r) {
      return [r.NIS, r.NISN || '', r.nama, r.jenis_kelamin || '', r._kelas || r.kelas, r._program || '', r.tempat_lahir || '', r.tgl_lahir || '', B.umur(r.tgl_lahir), r.nama_ortu || '', r.no_wa_ortu || '', r.email_ortu || '', r.no_wa || '', r.cita_cita || '', r.alamat || '', r.status || 'aktif', (r._akun || {}).username || ''];
    })) }]);
  }
};

Router.daftar('data-siswa', {
  judul: 'Data Siswa', kerangka: 'tabel',
  sub: function () { return 'Buku induk peserta didik · kartu pelajar ber-QR · impor Excel'; },
  muat: function () { return [['res.list', { r: 'siswa' }], ['res.list', { r: 'kelas' }]]; },
  render: function (ctx) {
    return muatData(ctx).then(function (h) {
      if (ctx.basi()) return;
      var rows = h[0], kelas = h[1], kelola = Sesi.punya('SA'), kartuTU = Sesi.punya('SA TU'), sa = Sesi.punya('SA'), B = BukuInduk;   /* v1.6: tambah/ubah/hapus/impor/mutasi hanya Super Admin; TU tetap mencetak kartu */
      var st = ctx.st.bi = ctx.st.bi || { kelas: '' }, ts = ctx.st.siswa = ctx.st.siswa || {};
      var aktif = rows.filter(B.aktif), arsip = rows.length - aktif.length, hit = {};
      aktif.forEach(function (r) { hit[r.kelas] = (hit[r.kelas] || 0) + 1; });
      var opsiKelas = '<option value="">Semua Kelas (' + aktif.length + ')</option>' + kelas.map(function (k) { return '<option value="' + esc(k.id) + '"' + (st.kelas === k.id ? ' selected' : '') + '>' + esc(k.nama) + ' (' + (hit[k.id] || 0) + ')</option>'; }).join('') +
        (arsip ? '<optgroup label="Arsip"><option value="__arsip"' + (st.kelas === '__arsip' ? ' selected' : '') + '>Mutasi / Lulus (' + arsip + ')</option></optgroup>' : '');
      ctx.el.innerHTML = '<section class="bi-hal"><div class="bi-kepala"><span class="bi-badge">Database Utuh Peserta Didik</span><h2 class="bi-judul">Tabel Buku Induk Data Siswa' + (kelola ? ' (Kelola, Edit &amp; Hapus)' : '') + '</h2></div>' + (!kelola && kartuTU ? '<div class="info" style="margin:0 0 12px">' + ik('lock') + '<span>Penambahan, perubahan, impor, mutasi & penghapusan data siswa hanya dilakukan <b>Super Admin</b>. Tata Usaha tetap dapat melihat serta mencetak buku induk & kartu pelajar.</span></div>' : '') +
        '<div class="bi-alat"><label class="bi-cari">' + ik('search') + '<input type="search" placeholder="Cari nama, NIS, NISN..." value="' + esc(ts.q || '') + '" aria-label="Cari siswa"></label>' +
        '<select class="bi-pilih" aria-label="Filter kelas">' + opsiKelas + '</select>' +
        '<button class="bi-btn pdf" data-aksi="pdf" title="Simpan Buku Induk sebagai PDF">' + ik('pdf') + ' Save PDF</button>' +
        '<button class="bi-btn cetak" data-aksi="cetak" title="' + (kartuTU ? 'Cetak Buku Induk / kartu pelajar / kartu orang tua' : 'Cetak Buku Induk') + '">' + ik('print') + ' Cetak</button>' +
        (kelola ? '<button class="bi-btn tambah" data-aksi="tambah">' + ik('userPlus') + ' + Siswa</button><button class="bi-btn templat" data-aksi="templat" title="Unduh templat Excel impor">' + ik('excel') + ' Template</button><button class="bi-btn impor" data-aksi="impor" title="Impor data siswa dari Excel">' + ik('file') + ' Impor</button>' : '') +
        '<button class="bi-btn lain" data-aksi="lain" title="Alat lainnya" aria-label="Alat lainnya">' + ik('more') + '</button></div>' +
        '<div id="t-siswa"></div></section>';
      var cfg = { r: 'siswa', satuan: 'Siswa', labelHapus: 'nama', lebarForm: 'lebar', nilaiBaru: { jenis_kelamin: 'L', tahun_masuk: new Date().getFullYear(), kelas: st.kelas && st.kelas !== '__arsip' ? st.kelas : '' },
        bidang: function (r) {
          return [{ k: 'NIS', label: 'NIS', wajib: true, baca: !!r.id, bantu: r.id ? 'NIS tidak dapat diubah' : '' }, { k: 'NISN', label: 'NISN' }, { k: 'nama', label: 'Nama lengkap', wajib: true, penuh: true },
            { k: 'jenis_kelamin', label: 'Jenis kelamin', tipe: 'pilih', kosong: false, opsi: [['L', 'Laki-laki'], ['P', 'Perempuan']] }, { k: 'kelas', label: 'Kelas', tipe: 'pilih', wajib: true, opsi: opsiDari(kelas, 'id', 'nama') },
            { k: 'program', label: 'Program / peminatan', daftar: ['IPA', 'IPS', 'Bahasa', 'Keagamaan'], ph: 'Kosong = ikuti jurusan kelas' }, { k: 'cita_cita', label: 'Cita-cita', daftar: ['Dokter', 'Guru', 'Polisi', 'TNI', 'Perawat', 'Insinyur', 'Pengusaha', 'Ustadz/Ustadzah', 'Programmer', 'Bidan'] },
            { k: 'tempat_lahir', label: 'Tempat lahir' }, { k: 'tgl_lahir', label: 'Tanggal lahir', tipe: 'tanggal' }, { k: 'tahun_masuk', label: 'Tahun masuk', tipe: 'angka' }, { k: 'no_wa', label: 'No. WA siswa', tipe: 'hp', ph: '08xxxxxxxxxx' },
            { k: 'nama_ortu', label: 'Nama orang tua / wali' }, { k: 'no_wa_ortu', label: 'No. WA orang tua', tipe: 'hp', ph: '08xxxxxxxxxx', bantu: 'Dipakai untuk notifikasi presensi, SP & infak' }, { k: 'email_ortu', label: 'Email orang tua', tipe: 'email' },
            { k: 'alamat', label: 'Alamat', tipe: 'area', baris: 2 }, { k: 'keterangan', label: 'Keterangan', penuh: true }];
        },
        berkas: { label: 'Foto siswa (opsional)', terima: 'image/*', kolom: 'foto_id', opsi: { maksPx: 600 } },
        atasForm: kelola ? PindaiDokumen.html() : '', saatBukaForm: kelola ? function (m, frm, row) { PindaiDokumen.pasang(m, frm, row); } : null };   /* v1.8 pindai KTP/KK/Ijazah (AI) */
      var t = Tabel.buat($('#t-siswa', ctx.el), {
        kelasK: 'tabel-induk' + (kelola ? ' bi-kelola' : ''), tanpaAlat: true, nomor: true, labelAksi: kelola ? 'Aksi Admin' : '', perHalaman: 20,
        kolom: B.kolom(kelola), data: rows, st: ts, urutAwal: ['nama', 1], cariJuga: ['NISN', 'nama_ortu', '_kelas'],
        saring: function (r) { return st.kelas === '__arsip' ? !B.aktif(r) : B.aktif(r) && (!st.kelas || r.kelas === st.kelas); },
        kosong: 'Belum ada data siswa. Tambahkan lewat tombol + Siswa atau Impor Excel.', ikonKosong: 'graduation',
        aksi: kelola ? function (r) { return B.aksi(r); } : null,
        klik: function (r) { DataSiswa.detail(ctx, r, kelola, kelas); }
      });
      var cari = function (k, v) { return rows.find(function (x) { return String(x[k]) === String(v); }); };
      var tampil = function () { return t.tersaring(); };
      var labelSaring = function () { var k = kelas.find(function (x) { return x.id === st.kelas; }); return st.kelas === '__arsip' ? 'Arsip mutasi / lulus' : k ? 'Kelas ' + k.nama : 'Semua kelas'; };
      var inp = $('.bi-cari input', ctx.el), cariT = debounce(function () { t.cari(inp.value); }, 160);
      inp.addEventListener('input', cariT);
      $('.bi-pilih', ctx.el).addEventListener('change', function (e) { st.kelas = e.target.value; cfg.nilaiBaru.kelas = st.kelas && st.kelas !== '__arsip' ? st.kelas : ''; t.ulang(); });
      ctx.aksi('pdf', function () { var r = tampil(); if (!r.length) return UI.toast('Tidak ada data pada pilihan ini.', 'info'); UI.toast('Pilih tujuan "Simpan sebagai PDF" pada jendela cetak.', 'info'); B.cetak(r, labelSaring() + ' · TA ' + Sesi.setting('TA_AKTIF', '')); });
      ctx.aksi('cetak', function () { if (!kartuTU) return B.cetak(tampil(), labelSaring() + ' · TA ' + Sesi.setting('TA_AKTIF', '')); DataSiswa.kartu(kelas, null, null, null, { induk: function () { B.cetak(tampil(), labelSaring() + ' · TA ' + Sesi.setting('TA_AKTIF', '')); }, kelas: st.kelas === '__arsip' ? '' : st.kelas }); });
      ctx.aksi('tambah', function () { Sumber.form(ctx, cfg, null); });
      ctx.aksi('impor', function () { DataSiswa.impor(ctx); });
      ctx.aksi('templat', function () { DataSiswa.templat(kelas); });
      ctx.aksi('lain', function () {
        var m = UI.modal({ judul: 'Alat Data Siswa', lebar: 'sempit', isi: '<div class="bi-menu">' +
          '<button data-m="xlsx">' + ik('excel') + '<span><b>Unduh Excel</b><small>' + esc(labelSaring()) + ' · ' + tampil().length + ' siswa</small></span></button>' +
          (sa ? '<button data-m="akun">' + ik('key') + '<span><b>Buat akun massal</b><small>Siswa / orang tua yang belum punya akun</small></span></button>' : '') +
          (kartuTU ? '<button data-m="kartu">' + ik('idcard') + '<span><b>Cetak kartu</b><small>Kartu pelajar ber-QR atau kartu orang tua</small></span></button>' : '') + '</div>' });
        klikDi(m.el, '[data-m]', function (e, b) {
          m.tutup();
          if (b.dataset.m === 'xlsx') B.excel(tampil(), 'Data Siswa');
          else if (b.dataset.m === 'akun') DataSiswa.akunMassal(ctx, kelas);
          else DataSiswa.kartu(kelas, null, null, null, { kelas: st.kelas === '__arsip' ? '' : st.kelas });
        });
      });
      ctx.on('click', '[data-ubah-siswa]', function (e, b) { Sumber.form(ctx, cfg, cari('id', b.dataset.ubahSiswa)); });
      ctx.on('click', '[data-hapus-siswa]', function (e, b) { Sumber.hapus(ctx, cfg, cari('id', b.dataset.hapusSiswa)); });
      ctx.on('click', '[data-masuk-siswa]', function (e, b) {
        var r = cari('NIS', b.dataset.masukSiswa); if (!r || !r._akun) return;
        UI.konfirmasi('Masuk sebagai <b>' + esc(r.nama) + '</b> (' + esc(r._akun.username) + ') untuk membantu/menguji tampilannya? Semua tindakan tercatat di audit atas nama Anda.', { ok: 'Akses Akun' }).then(function (y) {
          if (y) UI.sibuk(b, T('auth.impersonate', { userId: r._akun.id, role: 'SW' })).then(function (x) { return Sesi.gantiToken(x.token, 'Akses akun: ' + r.nama); }, UI.galat);
        });
      });
      ctx.on('click', '[data-reset-akun]', function (e, b) {
        var r = cari('NIS', b.dataset.resetAkun); if (!r || !r._akun) return;
        UI.konfirmasi('Sandi tersimpan terenkripsi sehingga tidak dapat ditampilkan. Buat sandi baru untuk <b>' + esc(r.nama) + '</b> (' + esc(r._akun.username) + ')? Sesi login aktif akun ini dicabut.', { ok: 'Reset Sandi', bahaya: true }).then(function (y) {
          if (y) UI.sibuk(b, TS('akun.resetSandi', { id: r._akun.id }, ctx)).then(function (s) { Router.muatUlang(); tampilSandi('Sandi baru · ' + r.nama, s.username, s.sandi); }, UI.galat);
        });
      });
      ctx.on('click', '[data-buat-akun]', function (e, b) {
        var r = cari('NIS', b.dataset.buatAkun); if (!r) return;
        UI.sibuk(b, TS('akun.buatMassal', { jenis: 'siswa', NIS: r.NIS }, ctx)).then(function (x) {
          Router.muatUlang();
          var a = (x.akun || [])[0]; if (a) tampilSandi('Akun dibuat · ' + r.nama, a.username, a.sandi); else UI.toast('Username ' + String(r.NIS).toLowerCase() + ' sudah dipakai akun lain.', 'info');
        }, UI.galat);
      });
    });
  }
});

/* =====================================================================
 * KEDISIPLINAN & SURAT PERJANJIAN (SP)
 * ===================================================================== */
var Disiplin = {
  kesiswaan: function () { return Sesi.punya('SA') || Sesi.sub('KESISWAAN') || Sesi.sub('BK'); },
  /* kelola jenis & poin + hapus/batalkan catatan: Super Admin, BK, Wakasek/Guru Kesiswaan */
  kelola: function () { return Sesi.punya('SA') || (Sesi.punya('GR WK') && (Sesi.sub('KESISWAAN') || Sesi.sub('BK'))); },
  bolehHapus: function () { return Disiplin.kelola(); },
  geser: function (tgl, n) { var d = new Date(tgl + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); },
  tab: function (aktif) {
    return UI.tab([['siswa', 'Poin Siswa', 'alert'], ['telat', 'Terlambat Sepekan', 'clock'], ['jenis', 'Jenis & Poin', 'list']], aktif, 'tab');
  },
  /* tabel jenis & poin (dipakai halaman Kedisiplinan dan Konfigurasi Sistem) */
  tabelJenis: function (el, ctx, rows) {
    var kelola = Disiplin.kelola(), warna = function (v) { return v === 'Berat' ? 'merah' : v === 'Sedang' ? 'emas' : ''; };
    var atas = '<div class="info" style="margin-bottom:12px">' + ik('info') + '<span>' + (kelola ? 'Anda dapat menambah, mengubah, dan menghapus jenis pelanggaran beserta poinnya. ' : 'Daftar ini dikelola Super Admin, BK, dan Wakasek Kesiswaan. ') +
      'Perubahan poin berlaku untuk catatan berikutnya; riwayat lama tetap memakai poin saat dicatat. Jenis yang sudah dipakai tidak dapat dihapus, cukup <b>dinonaktifkan</b>.</span></div>';
    el.innerHTML = atas + '<div id="t-jenis"></div>';
    return Sumber.tabel($('#t-jenis', el), ctx, rows, {
      r: 'jenis-pelanggaran', judul: 'Jenis Pelanggaran & Poin', ikon: 'alert', tulis: kelola, satuan: 'Jenis Pelanggaran', labelHapus: 'nama', tombolTambah: 'Tambah Jenis',
      ubah: function (r) { return r._ubah; }, hapus: function (r) { return r._hapus; },
      kolom: [{ k: 'nama', label: 'Pelanggaran', fmt: function (v, r) { return '<b>' + esc(v) + '</b>' + (r._otomatis ? ' <span class="lencana biru">' + ik('clock', 'k') + ' Otomatis</span>' : '') + '<div class="mini redup">' + (r._otomatis ? 'Diberikan sistem bila terlambat ' + esc(Sesi.setting('TELAT_PEKAN_BATAS', 3)) + '× sepekan' : r._dipakai ? 'Dipakai ' + r._dipakai + ' catatan' : 'Belum dipakai') + '</div>'; } },
        { k: 'kategori', label: 'Kategori', fmt: function (v) { return lencana(v, warna(v)); } }, { k: 'poin', label: 'Poin', angka: true, fmt: function (v) { return '<b class="dis-poin">+' + esc(v) + '</b>'; } },
        { k: 'aktif', label: 'Status', fmt: function (v) { return lencana(v === 'TIDAK' ? 'Nonaktif' : 'Aktif', v === 'TIDAK' ? '' : 'hijau'); } }],
      filter: [{ k: 'kategori', label: 'Kategori', opsi: ['Ringan', 'Sedang', 'Berat'] }, { k: 'aktif', label: 'Status', opsi: [['YA', 'Aktif'], ['TIDAK', 'Nonaktif']] }], nilaiBaru: { kategori: 'Ringan', poin: 5, aktif: 'YA' },
      bidang: function (row) {
        var b = [{ k: 'nama', label: 'Nama pelanggaran', wajib: true, penuh: true }, { k: 'kategori', label: 'Kategori', tipe: 'pilih', kosong: false, opsi: ['Ringan', 'Sedang', 'Berat'] },
          { k: 'poin', label: 'Poin (1–100)', tipe: 'angka', wajib: true, min: 1, max: 100 }, { k: 'aktif', label: 'Status', tipe: 'pilih', kosong: false, opsi: [['YA', 'Aktif'], ['TIDAK', 'Nonaktif']] }];
        if (row && row._otomatis) b.unshift({ k: '_info', tipe: 'html', html: '<div class="info" style="margin-bottom:4px">' + ik('clock') + '<span>Jenis ini dipakai sistem: siswa yang terlambat datang <b>' + esc(Sesi.setting('TELAT_PEKAN_BATAS', 3)) + '×</b> dalam sepekan (Senin–Minggu) otomatis mendapat poin di bawah ini. Pilih <b>Nonaktif</b> untuk mematikan poin otomatis. Ambang jumlah terlambat diatur Super Admin di Konfigurasi (TELAT_PEKAN_BATAS).</span></div>' });
        return b;
      },
      kosong: 'Belum ada jenis pelanggaran.'
    });
  },
  /* tab Terlambat Sepekan: rekap keterlambatan & poin otomatis */
  telat: function (ctx, d) {
    var lbl = function (t) { return F.tgl(t); }, hariP = function (t) { return F.hari(t).slice(0, 3); };
    var nav = '<div class="dis-pekan"><button class="btn kecil hantu" data-aksi="pekan" data-v="' + Disiplin.geser(d.senin, -7) + '">' + ik('kiri', 'k') + ' Pekan sebelumnya</button>' +
      '<div class="dis-pekan-lbl"><b>' + (d.ini ? 'Pekan ini' : 'Pekan') + '</b><span>' + lbl(d.senin) + ' – ' + lbl(d.minggu) + '</span></div>' +
      (d.ini ? '<span></span>' : '<button class="btn kecil hantu" data-aksi="pekan" data-v="' + Disiplin.geser(d.senin, 7) + '">Pekan berikutnya ' + ik('kanan', 'k') + '</button>') + '</div>';
    var aturan = '<div class="info dis-aturan' + (d.aktif ? '' : ' mati') + '">' + ik('clock') + '<span><b>Poin otomatis keterlambatan.</b> Siswa yang terlambat datang <b>' + d.batas + '×</b> dalam sepekan (Senin–Minggu) otomatis mendapat <b>' + d.poin + ' poin</b> ("' + esc(d.nama_jenis) + '"), sekali per pekan, dan orang tua menerima pemberitahuan WA. ' +
      'Poin tercatat saat scan gerbang ke-' + d.batas + ' dan diperiksa ulang setiap malam.' + (d.aktif ? '' : ' <b class="teks-merah">Saat ini nonaktif</b> — aktifkan di tab Jenis & Poin.') + '</span></div>';
    var st = d.stat;
    ctx.el.innerHTML = Disiplin.tab('telat') + aturan + nav +
      '<div class="grid g4" style="margin:14px 0 18px">' + kpi({ t: 'Siswa Terlambat', n: st.siswa, k: st.kejadian + ' kali keterlambatan', ikon: 'clock' }) +
      kpi({ t: 'Kena Poin Otomatis', n: st.kena, k: '+' + d.poin + ' poin per siswa', ikon: 'alert', warna: 'merah' }) + kpi({ t: 'Tinggal 1× Lagi', n: st.hampir, k: 'perlu diingatkan', ikon: 'bell', warna: 'emas' }) +
      kpi({ t: 'Ambang Sepekan', n: d.batas + '×', k: 'Senin – Minggu', ikon: 'target', warna: 'biru' }) + '</div><div id="t-tlt"></div>';
    Tabel.buat($('#t-tlt', ctx.el), {
      judul: 'Keterlambatan ' + (d.ini ? 'Pekan Ini' : lbl(d.senin) + ' – ' + lbl(d.minggu)), ikon: 'clock', data: d.rows, kunci: 'NIS', st: ctx.st.tlt = ctx.st.tlt || {}, cari: 'Cari nama / NIS…', cariJuga: ['NIS'],
      ekspor: { nama: 'Keterlambatan ' + d.senin, sub: lbl(d.senin) + ' – ' + lbl(d.minggu) }, urutAwal: ['jumlah', -1],
      kolom: [{ k: 'nama', label: 'Siswa', fmt: function (v, r) { return selSiswa(v, r); } }, { k: 'kelas', label: 'Kelas' },
        { k: 'jumlah', label: 'Terlambat', angka: true, fmt: function (v) { var s = ''; for (var i = 0; i < Math.max(d.batas, v); i++) s += '<i class="' + (i < v ? 'on' : '') + '"></i>'; return '<div class="tlt-titik' + (v >= d.batas ? ' penuh' : '') + '">' + s + '<b>' + v + '×</b></div>'; }, ekspor: function (r) { return r.jumlah; } },
        { k: 'tanggal', label: 'Tanggal', fmt: function (v) { return '<div class="tlt-hari">' + v.map(function (t) { return '<span title="' + esc(F.tgl(t, true)) + '">' + esc(hariP(t)) + ' <small>' + esc(t.slice(8)) + '</small></span>'; }).join('') + '</div>'; }, ekspor: function (r) { return r.tanggal.join(', '); } },
        { k: 'diberi', label: 'Status', fmt: function (v, r) { return r.batal ? lencana('Poin dibatalkan', '') : v ? lencana('+' + r.poin_diberi + ' poin', 'merah') : r.jumlah >= d.batas ? lencana(d.aktif ? 'Menunggu pemeriksaan' : 'Poin otomatis nonaktif', 'emas') : r.jumlah === d.batas - 1 ? lencana('1× lagi', 'emas') : lencana('Dipantau', ''); },
          ekspor: function (r) { return r.batal ? 'Dibatalkan' : r.diberi ? '+' + r.poin_diberi + ' poin' : r.jumlah + '/' + d.batas; } }],
      filter: [{ k: 'kelas', label: 'Kelas' }],
      alat: d.kelola ? '<button class="btn emas kecil" data-aksi="cek-telat">' + ik('sync', 'k') + ' Periksa & beri poin</button>' : '',
      klik: function (r) { Disiplin.detail(r.NIS, ctx); },
      kosong: d.ini ? 'Belum ada siswa yang terlambat pekan ini. Alhamdulillah!' : 'Tidak ada keterlambatan pada pekan ini.', ikonKosong: 'checkCircle'
    });
    ctx.aksi('pekan', function (x) { var q = { tab: 'telat' }; if (x.v) q.senin = x.v; Router.ke('disiplin', q); });
    ctx.aksi('cek-telat', function () {
      TS('disiplin.cekTelat', { senin: d.senin }, ctx).then(function (h) { UI.toast(h.pesan, h.hasil.length ? 'sukses' : 'info'); }, UI.galat);
    });
  },
  bar: function (poin, batas) { var p = Math.min(100, Math.round(poin / (batas || 25) * 100)); return '<div class="progres ' + (p >= 100 ? 'merah' : p >= 60 ? 'emas' : '') + '" style="min-width:90px"><i style="width:' + p + '%"></i></div>'; },
  warnaKat: function (k) { return k === 'Berat' ? 'merah' : k === 'Sedang' ? 'emas' : ''; },
  isi: function (d, staf) {
    var s = d.siswa, batas = d.batas || 25, p = Math.round(d.poin / batas * 100), lv = p >= 100 ? ['Melewati batas', 'merah'] : p >= 60 ? ['Mendekati batas', 'emas'] : ['Aman', 'hijau'];
    var sp = (d.sp || []).map(function (x) {
      var akt = '';
      if (staf && Disiplin.kesiswaan() && ['Usulan', 'Dikembalikan'].indexOf(x.status) >= 0) akt += '<button class="btn kecil emas" data-sp-ajukan="' + x.tingkat + '">' + ik('send', 'k') + ' Ajukan ke Kepsek</button>';
      if (staf && Sesi.punya('SA KS') && x.status === 'Diajukan') akt += '<button class="btn kecil hijau" data-sp-putus="' + esc(x.id) + '">' + ik('checkCircle', 'k') + ' Putuskan</button>';
      if (x.status === 'Terbit' || (staf && Disiplin.kesiswaan())) akt += '<button class="btn kecil" data-sp-cetak="' + esc(x.id) + '">' + ik('print', 'k') + (x.status === 'Terbit' ? ' Cetak SP' : ' Draf') + '</button>';
      return '<div class="item-daftar"><span class="ik-kotak ' + (x.tingkat >= 3 ? 'merah' : 'emas') + '"><b>SP' + esc(x.tingkat) + '</b></span><div class="isi-lebar"><b>Surat Perjanjian ' + esc(x.tingkat) + '</b> ' + lencana(x.status) +
        '<div class="mini redup">' + (x.nomor ? 'No. ' + esc(x.nomor) + ' · ' : '') + F.tgl(x.tgl_setuju || x.tanggal) + ' · ' + esc(x.total_poin) + ' poin · diusulkan ' + esc(x.pengusul || '-') + (x.penyetuju ? ' · disetujui ' + esc(x.penyetuju) : '') + '</div>' +
        '<div class="mini">' + esc(x.alasan || '') + '</div>' + (x.catatan ? '<div class="mini" style="color:var(--emas-teks)">' + ik('chat', 'k') + ' ' + esc(x.catatan) + '</div>' : '') + '</div><div class="baris">' + akt + '</div></div>';
    }).join('');
    var riw = (d.riwayat || []).map(function (x) {
      var oto = /^TLT-/.test(x.id);
      return '<div class="item-daftar' + (oto && /^DIBATALKAN/.test(x.catatan || '') ? ' dis-batal' : '') + '"><span class="ik-kotak ' + (oto ? 'biru' : Disiplin.warnaKat(x.kategori)) + '">' + ik(oto ? 'clock' : 'alert') + '</span><div class="isi-lebar"><b>' + esc(x.nama) + '</b> <span class="lencana ' + Disiplin.warnaKat(x.kategori) + '">' + esc(x.kategori || '-') + '</span>' + (oto ? ' <span class="lencana biru">Otomatis</span>' : '') +
        '<div class="mini redup">' + F.hari(x.tanggal) + ', ' + F.tgl(x.tanggal) + ' · dicatat ' + esc(x.pencatat || '-') + '</div>' + (x.catatan ? '<div class="mini">' + esc(x.catatan) + '</div>' : '') + '</div>' +
        '<div class="baris nowrap"><b style="color:var(--merah)">+' + esc(x.poin) + '</b>' + (x.bukti_id ? '<button class="tbl-ikon" title="Bukti" data-bukti="' + esc(x.bukti_id) + '">' + ik('image') + '</button>' : '') + (staf && Disiplin.bolehHapus() && !(/^TLT-/.test(x.id) && /^DIBATALKAN/.test(x.catatan || '')) ? '<button class="tbl-ikon" title="' + (/^TLT-/.test(x.id) ? 'Batalkan poin otomatis' : 'Hapus') + '" style="color:var(--merah)" data-plg-hapus="' + esc(x.id) + '"' + (/^TLT-/.test(x.id) ? ' data-otomatis="1"' : '') + '>' + ik(/^TLT-/.test(x.id) ? 'x' : 'trash') + '</button>' : '') + '</div></div>';
    }).join('');
    return '<div class="kartu" style="margin-bottom:16px"><div class="baris antara" style="gap:16px"><div class="sel-orang">' + avatar(s.nama, s.foto, 'sedang') + '<div><b style="font-size:17px">' + esc(s.nama) + '</b><small>NIS ' + esc(s.NIS) + ' · ' + esc(s.kelas) + (s.ortu ? ' · Wali: ' + esc(s.ortu) : '') + '</small></div></div>' +
      '<div style="min-width:220px;flex:1;max-width:340px"><div class="baris antara"><span class="mini redup">Akumulasi poin</span><span class="lencana ' + lv[1] + '">' + lv[0] + '</span></div><div style="font:700 28px/1.2 var(--f-judul)">' + esc(d.poin) + ' <span class="kecil redup">/ ' + batas + ' poin</span></div>' + Disiplin.bar(d.poin, batas) + '</div></div>' +
      (staf ? '<div class="baris" style="margin-top:14px">' + ((Sesi.punya('SA GR') || Sesi.kesiswaan()) ? '<button class="btn emas kecil" data-catat-ini>' + ik('plus', 'k') + ' Catat Pelanggaran</button>' : '') + (Disiplin.kesiswaan() ? '<button class="btn kecil" data-sp-ajukan="">' + ik('send', 'k') + ' Ajukan SP</button>' : '') + '</div>' : '') + '</div>' +
      kartu('Surat Perjanjian (SP)', sp || kosong('Belum ada Surat Perjanjian.', 'shieldCheck'), { ikon: 'file' }) +
      '<div style="margin-top:16px">' + kartu('Riwayat Pelanggaran (' + (d.riwayat || []).length + ')', riw || kosong('Tidak ada catatan pelanggaran. Alhamdulillah!', 'checkCircle'), { ikon: 'clock' }) + '</div>';
  },
  /* pasang aksi pada isi detail; on(sel, fn) = pemasang event (halaman/modal) */
  pasang: function (on, d, ctx, selesai) {
    var nis = d.siswa.NIS, ekstra = [['disiplin.detail', { NIS: nis }]];
    var lanjut = function (pesan) { return function () { UI.toast(pesan, 'sukses'); selesai(); }; };
    on('[data-bukti]', function (e, b) { Berkas.lihat(b.dataset.bukti, 'Bukti pelanggaran'); });
    on('[data-sp-cetak]', function (e, b) { Disiplin.cetak(b.dataset.spCetak); });
    on('[data-catat-ini]', function () { Disiplin.formCatat(ctx, [nis], ekstra, selesai); });
    on('[data-plg-hapus]', function (e, b) {
      var oto = !!b.dataset.otomatis;
      UI.konfirmasi(oto ? 'Batalkan poin otomatis keterlambatan ini (mis. ada dispensasi/surat orang tua)? Catatan tetap disimpan dengan 0 poin agar tidak diberikan ulang, dan tindakan tercatat di audit.' : 'Hapus catatan pelanggaran ini? Poin siswa dihitung ulang dan tindakan tercatat di audit.',
        { judul: oto ? 'Batalkan Poin Otomatis' : 'Hapus Pelanggaran', bahaya: true, ok: oto ? 'Batalkan Poin' : 'Hapus', input: { label: oto ? 'Alasan pembatalan' : 'Alasan penghapusan', wajib: true } }).then(function (v) {
        if (v) TSplus('disiplin.hapus', { id: b.dataset.plgHapus, alasan: v }, ctx, ekstra).then(lanjut(oto ? 'Poin otomatis dibatalkan.' : 'Catatan dihapus.'), UI.galat);
      });
    });
    on('[data-sp-ajukan]', function (e, b) {
      var lvl = +b.dataset.spAjukan || Math.max(1, Math.min(3, d.poin >= (d.batas || 25) * 3 ? 3 : d.poin >= (d.batas || 25) * 2 ? 2 : 1));
      UI.formModal({ judul: 'Ajukan Surat Perjanjian · ' + d.siswa.nama, tombol: 'Ajukan', sukses: false, nilai: { tingkat: String(lvl) },
        atas: '<div class="info" style="margin-bottom:12px">' + ik('info') + '<span>SP diajukan ke Kepala Sekolah untuk disetujui. Setelah terbit, orang tua menerima notifikasi WA berisi tautan verifikasi.</span></div>',
        bidang: [{ k: 'tingkat', label: 'Tingkat', tipe: 'pilih', kosong: false, opsi: [['1', 'SP 1'], ['2', 'SP 2'], ['3', 'SP 3']] }, { k: 'alasan', label: 'Alasan / pertimbangan', tipe: 'area', baris: 3, ph: 'Akumulasi poin ' + d.poin + '. …' }],
        simpan: function (f) { return TSplus('sp.ajukan', { NIS: nis, tingkat: +f.tingkat, alasan: f.alasan }, ctx, ekstra); },
        setelah: function (h) { UI.toast(h.pesan, 'sukses'); selesai(); } });
    });
    on('[data-sp-putus]', function (e, b) {
      var sp = d.sp.find(function (x) { return x.id === b.dataset.spPutus; });
      UI.formModal({ judul: 'Keputusan SP ' + sp.tingkat + ' · ' + d.siswa.nama, tombol: 'Simpan Keputusan', sukses: false, nilai: { keputusan: 'Terbit' },
        atas: '<table class="t" style="margin-bottom:12px"><tr><td class="redup">Total poin</td><td><b>' + esc(sp.total_poin) + '</b></td></tr><tr><td class="redup">Alasan</td><td>' + esc(sp.alasan) + '</td></tr><tr><td class="redup">Diusulkan</td><td>' + esc(sp.pengusul) + ' · ' + F.tgl(sp.tanggal) + '</td></tr></table>',
        bidang: [{ k: 'keputusan', label: 'Keputusan', tipe: 'pilih', kosong: false, opsi: [['Terbit', 'Setujui & terbitkan SP (nomor + QR verifikasi)'], ['Dikembalikan', 'Kembalikan ke Kesiswaan']] }, { k: 'catatan', label: 'Catatan', tipe: 'area', baris: 2, bantu: 'Wajib diisi bila dikembalikan' }],
        simpan: function (f) { return TSplus('sp.putuskan', { id: sp.id, keputusan: f.keputusan, catatan: f.catatan }, ctx, ekstra); },
        setelah: function (h) { UI.toast(h.status === 'Terbit' ? 'SP terbit: ' + h.nomor + '. Notifikasi orang tua masuk antrean.' : 'SP dikembalikan.', 'sukses'); selesai(); } });
    });
  },
  detail: function (nis, ctx) {
    Q('disiplin.detail', { NIS: nis }).then(function (d) {
      var m = UI.modal({ judul: 'Kedisiplinan · ' + d.siswa.nama, lebar: 'lebar', isi: Disiplin.isi(d, true) });
      Disiplin.pasang(function (sel, fn) { klikDi(m.el, sel, fn); }, d, ctx, function () { m.tutup(); Router.muatUlang(); Disiplin.detail(nis, ctx); });
    }, UI.galat);
  },
  formCatat: function (ctx, nisAwal, ekstra, selesai) {
    Promise.all([Q('res.list', { r: 'siswa' }), Q('res.list', { r: 'jenis-pelanggaran' })]).then(function (h) {
      var siswa = h[0].filter(function (s) { return !s.status || s.status === 'aktif'; }), jenis = h[1].filter(function (j) { return !/^(tidak|n|no)$/i.test(j.aktif); }), pilih = {}, kelasL = {};
      (nisAwal || []).forEach(function (n) { pilih[n] = 1; });
      siswa.forEach(function (s) { kelasL[s._kelas || s.kelas] = 1; });
      var urutKat = { Ringan: 1, Sedang: 2, Berat: 3 };
      jenis.sort(function (a, b) { return (urutKat[a.kategori] || 9) - (urutKat[b.kategori] || 9) || CC_urutNama(a, b); });
      var html = '<label class="lbl-bidang">Siswa <span class="wajib">*</span> <span class="mini redup">(boleh lebih dari satu, mis. pelanggaran bersama)</span></label>' +
        '<div class="baris" style="margin:6px 0"><select id="cs-kelas" class="masukan" style="max-width:150px"><option value="">Semua kelas</option>' + Object.keys(kelasL).sort().map(function (k) { return '<option>' + esc(k) + '</option>'; }).join('') + '</select><input id="cs-cari" class="masukan" placeholder="Cari nama / NIS…" style="flex:1;min-width:140px"></div>' +
        '<div id="cs-dipilih" class="baris" style="margin-bottom:6px;min-height:8px"></div><div id="cs-daftar" style="max-height:210px;overflow:auto;border:1px solid var(--garis);border-radius:10px;padding:2px 12px"></div>';
      UI.formModal({ judul: 'Catat Pelanggaran', tombol: 'Simpan & Hitung Poin', sukses: false, lebar: 'lebar', nilai: { tanggal: F.hariIni() },
        bidang: [{ k: '_siswa', tipe: 'html', html: html },
          { k: 'id_jenis', label: 'Jenis pelanggaran', tipe: 'pilih', wajib: true, penuh: true, opsi: jenis.map(function (j) { return [j.id, '[' + j.kategori + '] ' + j.nama + ' (+' + j.poin + ' poin)']; }) },
          { k: 'tanggal', label: 'Tanggal kejadian', tipe: 'tanggal', wajib: true }, { k: 'catatan', label: 'Kronologi singkat', tipe: 'area', baris: 2 },
          { k: '_berkas', label: 'Foto bukti (opsional)', tipe: 'berkas', terima: 'image/*,application/pdf', ph: 'Foto/PDF bukti, maks. 8 MB' }],
        saatBuka: function (m) {
          var daftar = $('#cs-daftar', m.el), dipilih = $('#cs-dipilih', m.el), fK = $('#cs-kelas', m.el), fC = $('#cs-cari', m.el);
          var gambar = function () {
            var k = fK.value, c = fC.value.trim().toLowerCase(), cocok = siswa.filter(function (s) { return (!k || (s._kelas || s.kelas) === k) && (!c || (s.nama + ' ' + s.NIS).toLowerCase().indexOf(c) >= 0); });
            daftar.innerHTML = cocok.slice(0, 80).map(function (s) { return '<label class="centang" style="display:flex;padding:7px 0;border-bottom:1px solid var(--garis)"><input type="checkbox" data-pilih-nis="' + esc(s.NIS) + '"' + (pilih[s.NIS] ? ' checked' : '') + '> <span><b>' + esc(s.nama) + '</b> <span class="mini redup">' + esc((s._kelas || s.kelas) + ' · ' + s.NIS) + '</span></span></label>'; }).join('') + (cocok.length > 80 ? '<div class="mini redup" style="padding:6px 0">… persempit dengan filter kelas/cari</div>' : '') + (cocok.length ? '' : '<div class="mini redup" style="padding:8px 0">Tidak ada siswa cocok.</div>');
            var ps = Object.keys(pilih).filter(function (n) { return pilih[n]; });
            dipilih.innerHTML = ps.map(function (n) { var s = siswa.find(function (x) { return x.NIS === n; }) || { nama: n }; return '<span class="chip on" data-lepas="' + esc(n) + '">' + esc(s.nama) + ' ' + ik('x', 'k') + '</span>'; }).join('');
          };
          daftar.addEventListener('change', function (e) { var c = e.target.closest('[data-pilih-nis]'); if (c) { pilih[c.dataset.pilihNis] = c.checked ? 1 : 0; gambar(); } });
          dipilih.addEventListener('click', function (e) { var c = e.target.closest('[data-lepas]'); if (c) { pilih[c.dataset.lepas] = 0; gambar(); } });
          fK.onchange = gambar; fC.oninput = debounce(gambar, 150); gambar();
        },
        simpan: function (f) {
          var nis = Object.keys(pilih).filter(function (n) { return pilih[n]; });
          if (!nis.length) throw new ApiError('VALIDATION', 'Pilih minimal satu siswa.');
          f.NIS = nis;
          return ekstra ? TSplus('disiplin.catat', f, ctx, ekstra) : TS('disiplin.catat', f, ctx);
        },
        setelah: function (h) {
          UI.toast(h.pesan, 'sukses');
          var lewat = (h.hasil || []).filter(function (x) { return x.total >= +Sesi.setting('POIN_SP1', 25); });
          if (lewat.length) UI.toast(lewat.map(function (x) { return x.nama + ' (' + x.total + ' poin)'; }).join(', ') + ' mencapai ambang SP — usulan SP dibuat otomatis.', 'info');
          if (selesai) selesai(); else Router.muatUlang();
        } });
    }, UI.galat);
  },
  jenisModal: function (jenis) {
    var g = {}; jenis.forEach(function (j) { (g[j.kategori] = g[j.kategori] || []).push(j); });
    UI.modal({ judul: 'Daftar Poin Pelanggaran', lebar: 'lebar', isi: '<div class="info" style="margin-bottom:12px">' + ik('info') + '<span>Ambang SP: SP1 ' + esc(Sesi.setting('POIN_SP1', 25)) + ' · SP2 ' + esc(Sesi.setting('POIN_SP2', 50)) + ' · SP3 ' + esc(Sesi.setting('POIN_SP3', 75)) + ' poin. Daftar dikelola Super Admin, BK, dan Wakasek Kesiswaan (tab Jenis & Poin).</span></div>' +
      ['Ringan', 'Sedang', 'Berat'].concat(Object.keys(g).filter(function (k) { return ['Ringan', 'Sedang', 'Berat'].indexOf(k) < 0; })).filter(function (k) { return g[k]; }).map(function (k) {
        return '<h4 style="margin:12px 0 6px">' + lencana(k, Disiplin.warnaKat(k)) + '</h4>' + g[k].filter(function (j) { return j.aktif !== 'TIDAK' && !j._belumAda; }).map(function (j) { return '<div class="baris antara" style="padding:6px 0;border-bottom:1px solid var(--garis)"><span>' + esc(j.nama) + (j._otomatis ? ' <span class="lencana biru">Otomatis</span>' : '') + '</span><b>' + esc(j.poin) + ' poin</b></div>'; }).join('');
      }).join('') });
  },
  cetak: function (id) {
    Q('sp.cetak', { id: id }).then(function (c) {
      var sp = c.sp, s = c.siswa, p = c.profil || {}, url = c.verifikasi ? appUrl() + '#/verifikasi?sp=' + c.verifikasi : '';
      var lbl = ['', 'PERTAMA (SP-1)', 'KEDUA (SP-2)', 'KETIGA (SP-3)'][+sp.tingkat] || '';
      var info = function (k, v) { return '<div>' + k + '</div><div>:</div><div>' + v + '</div>'; }, kosong = '';
      var sk = Cetak.sekolah(p);
      var html = Cetak.kop(p) + Cetak.judul('SURAT PERJANJIAN ' + lbl, sp.nomor || '— (draf, belum terbit)') +
        '<p>Yang bertanda tangan di bawah ini:</p>' +
        '<div class="dok-isian">' + info('Nama siswa', '<b>' + esc(s.nama) + '</b>') + info('NIS', esc(s.NIS)) + info('Kelas', esc(s.kelas)) + info('Orang tua / wali', esc(s.ortu || '-')) + info('Alamat', esc(s.alamat || '-')) + '</div>' +
        '<p style="text-align:justify">Berdasarkan catatan kedisiplinan, saya telah mengumpulkan <b>' + esc(sp.total_poin) + ' poin</b> pelanggaran tata tertib sekolah. ' + esc(sp.alasan || '') + ' dengan rincian:</p>' +
        '<table><thead><tr><th style="width:28px">No</th><th style="width:110px">Tanggal</th><th>Pelanggaran</th><th style="width:56px" class="kanan">Poin</th></tr></thead><tbody>' + (c.pelanggaran || []).map(function (x, i) { return '<tr><td class="tengah">' + (i + 1) + '</td><td>' + esc(F.tgl(x.tanggal)) + '</td><td>' + esc(x.nama || '-') + '</td><td class="kanan">' + esc(x.poin) + '</td></tr>'; }).join('') + '</tbody></table>' +
        '<p style="text-align:justify">Dengan ini saya <b>berjanji</b> tidak akan mengulangi pelanggaran tersebut dan akan menaati tata tertib ' + esc(sk.nama) + '. Apabila saya melanggar perjanjian ini, saya bersedia menerima pembinaan dan sanksi sesuai ketentuan yang berlaku' + (+sp.tingkat >= 3 ? ', termasuk dikembalikan kepada orang tua/wali' : '') + '.</p>' +
        '<p style="text-align:justify">Orang tua/wali turut menyetujui dan berkomitmen membina putra/putrinya bersama sekolah. Surat perjanjian ini dibuat dengan sadar tanpa paksaan dari pihak mana pun.</p>' +
        (sp.catatan ? '<p><i>Catatan Kepala Sekolah: ' + esc(sp.catatan) + '</i></p>' : '') +
        Cetak.ttd({ tanggal: sp.tgl_setuju || sp.tanggal, tempat: sk.kota, baris: [
          [{ atas: 'Mengetahui,', jabatan: 'Orang Tua / Wali', nama: s.ortu || kosong }, { jabatan: 'Siswa yang berjanji,', nama: s.nama, nip: 'NIS ' + s.NIS, nipLabel: '', cap: '<span class="mini" style="border:1px dashed #9ca3af;padding:2px 6px;border-radius:4px">materai bila perlu</span>' }],
          [{ jabatan: 'Wali Kelas', nama: c.wali || kosong, nip: c.wali_nip }, { atas: 'Mengetahui,', jabatan: 'Kepala ' + sk.nama, nama: sp.penyetuju || sk.kepala_sekolah || kosong, nip: sk.nip_kepala }]
        ] }) +
        (url ? Cetak.verif(url, '<b>Surat elektronik SIMONIKA Terpadu</b><br>Diterbitkan setelah disetujui Kepala Sekolah. Pindai QR untuk memeriksa keaslian surat.<br><span style="font-family:monospace;font-size:8pt;word-break:break-all">' + esc(url) + '</span>') : '<p class="mini" style="margin-top:20px;color:#c5221f"><b>DRAF</b> — belum disetujui Kepala Sekolah, tidak berlaku sebagai surat resmi.</p>');
      Cetak.buka('SP ' + sp.tingkat + ' - ' + s.nama, html);
    }, UI.galat);
  }
};
function CC_urutNama(a, b) { return String(a.nama) < String(b.nama) ? -1 : 1; }

Router.daftar('disiplin', {
  judul: 'Kedisiplinan & SP', kerangka: 'tabel',
  sub: function () { return 'Poin pelanggaran · Surat Perjanjian (SP) 1–3 berjenjang · notifikasi orang tua'; },
  muat: function (q) {
    var r = Sesi.me ? Sesi.me.role : '';
    if (r === 'SW' || r === 'OT') { var n = nisSaya(q); return n ? [['disiplin.detail', { NIS: n }]] : []; }
    if (q.tab === 'jenis') return [['res.list', { r: 'jenis-pelanggaran' }]];
    if (q.tab === 'telat') return [['disiplin.telat', q.senin ? { senin: q.senin } : {}]];
    return [['disiplin.list', q.status ? { status: q.status } : {}], ['res.list', { r: 'jenis-pelanggaran' }]];
  },
  render: function (ctx) {
    return muatData(ctx).then(function (h) {
      if (ctx.basi()) return;
      if (Sesi.punya('SW OT')) {
        if (!h[0]) { ctx.el.innerHTML = kosong('Akun belum terhubung dengan data siswa.', 'users'); return; }
        ctx.el.innerHTML = chipAnak(ctx) + '<div class="info" style="margin-bottom:16px">' + ik('heart') + '<span>Catatan ini untuk pembinaan, bukan hukuman. Batas poin ' + esc(h[0].batas || 25) + '; Surat Perjanjian terbit bila poin mencapai ambang dan disetujui Kepala Sekolah.</span></div>' + Disiplin.isi(h[0], false);
        Disiplin.pasang(function (sel, fn) { ctx.on('click', sel, fn); }, h[0], ctx, Router.muatUlang);
        return;
      }
      ctx.aksi('tab', function (x) { Router.ke('disiplin', x.v === 'siswa' ? {} : { tab: x.v }); });
      if (ctx.q.tab === 'jenis') { Disiplin.tabelJenis(ctx.el, ctx, h[0]); ctx.el.insertAdjacentHTML('afterbegin', Disiplin.tab('jenis')); return; }
      if (ctx.q.tab === 'telat') return Disiplin.telat(ctx, h[0]);
      var d = h[0], jenis = h[1], st = d.stat, status = ctx.q.status || '';
      var antre = d.rows.filter(function (r) { return (r.sp_status === 'Usulan' && Disiplin.kesiswaan()) || (r.sp_status === 'Diajukan' && Sesi.punya('SA KS')); });
      ctx.el.innerHTML = Disiplin.tab('siswa') + '<div class="grid g4" style="margin-bottom:18px">' + kpi({ t: 'Pelanggaran Bulan Ini', n: st.bulanIni, ikon: 'alert' }) + kpi({ t: 'Mendekati Batas', n: st.mendekati, k: '≥ 60% dari ' + d.batas + ' poin', ikon: 'target', warna: 'emas' }) +
        kpi({ t: 'Menunggu Persetujuan', n: st.menunggu, k: st.usulan + ' usulan otomatis', ikon: 'clock', warna: 'biru' }) + kpi({ t: 'SP Terbit (tahun ini)', n: st.terbit, ikon: 'file', warna: 'merah' }) + '</div>' +
        (antre.length ? kartu(Sesi.punya('SA KS') ? 'Antrean Keputusan SP' : 'Usulan SP Otomatis', antre.map(function (r) {
          return '<div class="item-daftar">' + avatar(r.nama, r.foto) + '<div class="isi-lebar"><b>' + esc(r.nama) + '</b> <span class="lencana merah">' + esc(r.sp) + '</span> ' + lencana(r.sp_status) + '<div class="mini redup">' + esc(r.kelas) + ' · ' + r.poin + ' poin</div></div><button class="btn kecil ' + (r.sp_status === 'Diajukan' ? 'hijau' : 'emas') + '" data-nis="' + esc(r.NIS) + '">' + (r.sp_status === 'Diajukan' ? 'Putuskan' : 'Tinjau & ajukan') + '</button></div>';
        }).join(''), { ikon: 'send', kelas: 'mb' }) : '') +
        '<div class="baris" style="margin:4px 0 12px">' + [['', 'Tercatat'], ['dekat', 'Mendekati batas'], ['sp', 'Memiliki SP']].map(function (x) { return '<button class="chip' + (status === x[0] ? ' on' : '') + '" data-aksi="status" data-v="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div><div id="t-dis"></div>';
      Tabel.buat($('#t-dis', ctx.el), {
        judul: 'Poin Kedisiplinan Siswa', ikon: 'alert', data: d.rows, kunci: 'NIS', st: ctx.st.dis = ctx.st.dis || {}, cari: 'Cari nama / NIS…', cariJuga: ['NIS'],
        ekspor: { nama: 'Poin Kedisiplinan', sub: 'Batas ' + d.batas + ' poin' }, urutAwal: ['poin', -1],
        kolom: [{ k: 'nama', label: 'Siswa', fmt: function (v, r) { return selSiswa(v, r); } }, { k: 'kelas', label: 'Kelas' },
          { k: 'poin', label: 'Poin', angka: true, fmt: function (v) { return '<div style="min-width:120px"><b>' + v + '</b> <span class="mini redup">/ ' + d.batas + '</span>' + Disiplin.bar(v, d.batas) + '</div>'; } },
          { k: 'sp', label: 'SP', fmt: function (v, r) { return v ? '<span class="lencana merah">' + esc(v) + '</span> ' + lencana(r.sp_status) : '<span class="redup">–</span>'; } }],
        filter: [{ k: 'kelas', label: 'Kelas' }, { k: 'sp_status', label: 'Status SP' }],
        alat: '<button class="btn kecil hantu" data-aksi="jenis">' + ik('list', 'k') + ' Daftar Poin</button>' + ((Sesi.punya('SA GR') || Sesi.kesiswaan()) ? '<button class="btn emas kecil" data-aksi="catat">' + ik('plus', 'k') + ' Catat Pelanggaran</button>' : ''),
        aksi: (Sesi.punya('SA GR') || Sesi.kesiswaan()) ? function (r) { return '<button class="tbl-ikon" title="Catat pelanggaran" data-catat="' + esc(r.NIS) + '">' + ik('plus') + '</button>'; } : null,
        klik: function (r) { Disiplin.detail(r.NIS, ctx); },
        kosong: status ? 'Tidak ada siswa pada kategori ini.' : 'Belum ada catatan pelanggaran. Alhamdulillah!', ikonKosong: 'checkCircle'
      });
      ctx.aksi('status', function (x) { Router.ke('disiplin', x.v ? { status: x.v } : {}); });
      ctx.aksi('catat', function () { Disiplin.formCatat(ctx, []); });
      ctx.aksi('jenis', function () { Disiplin.jenisModal(jenis); });
      ctx.on('click', '[data-catat]', function (e, b) { e.stopPropagation(); Disiplin.formCatat(ctx, [b.dataset.catat]); });
      ctx.on('click', '[data-nis]', function (e, b) { Disiplin.detail(b.dataset.nis, ctx); });
      if (ctx.q.NIS) Disiplin.detail(ctx.q.NIS, ctx);
    });
  }
});

/* =====================================================================
 * ANTI-BULLYING (pelapor anonim tidak pernah disimpan)
 * ===================================================================== */
var Bully = {
  STATUS: ['Investigasi', 'Diproses', 'Ditangani', 'Selesai'],
  warna: function (s) { return s === 'Baru' ? 'merah' : s === 'Selesai' ? 'hijau' : s === 'Menunggu Persetujuan KS' ? 'ungu' : 'emas'; },
  lapor: function (ctx) {
    UI.formModal({ judul: 'Laporkan Perundungan', tombol: 'Kirim Laporan', sukses: false, lebar: 'lebar', nilai: { anonim: 'Y', waktu_kejadian: F.hariIni() },
      atas: '<div class="info" style="margin-bottom:12px;border-color:var(--hijau)">' + ik('shield') + '<span><b>Kamu aman.</b> Bila "Kirim secara anonim" dicentang, identitasmu <b>tidak disimpan sama sekali</b> — bahkan admin tidak dapat melihatnya. Simpan kode tiket untuk memantau laporan.</span></div>',
      bidang: [{ k: 'kategori', label: 'Jenis perundungan', tipe: 'pilih', wajib: true, opsi: KATEGORI_BULLY }, { k: 'lokasi_kejadian', label: 'Lokasi kejadian', wajib: true, daftar: ['Kelas', 'Kantin', 'Toilet', 'Lapangan', 'Masjid/Mushola', 'Gerbang sekolah', 'Grup WhatsApp', 'Media sosial', 'Luar sekolah'] },
        { k: 'waktu_kejadian', label: 'Tanggal kejadian', tipe: 'tanggal' }, { k: 'terlapor', label: 'Terlapor (opsional)', ph: 'Nama/kelas bila tahu' },
        { k: 'kronologi', label: 'Ceritakan kejadiannya', tipe: 'area', baris: 5, wajib: true, ph: 'Apa yang terjadi, siapa saja yang terlibat, sudah berapa kali…', bantu: 'Minimal 20 karakter' },
        { k: '_berkas', label: 'Bukti (opsional)', tipe: 'berkas', terima: 'image/*,application/pdf', ph: 'Tangkapan layar/foto, maks. 8 MB' },
        { k: 'anonim', label: 'Privasi', tipe: 'centang', teks: 'Kirim secara anonim (disarankan)', penuh: true }],
      simpan: function (d) { d.anonim = d.anonim === 'Y'; return TS('bully.lapor', d, ctx); },
      setelah: function (h) {
        Router.muatUlang();
        var m = UI.modal({ judul: 'Laporan Terkirim', lebar: 'sempit', isi: '<div class="tengah"><div style="color:var(--hijau-naik);transform:scale(2.2);margin:14px 0 20px">' + ik('checkCircle') + '</div><p>Terima kasih sudah berani melapor. Tim BK akan menindaklanjuti maksimal 3 hari kerja.</p><div class="mini redup">Kode tiket kamu</div><div class="mono" style="font-size:26px;font-weight:700;letter-spacing:.08em;margin:6px 0 12px">' + esc(h.kode_tiket) + '</div><p class="mini redup">Catat/simpan kode ini. Kode tidak dapat ditampilkan ulang untuk laporan anonim.</p></div>',
          kaki: '<button class="btn" id="tk-salin">' + ik('clipboard') + ' Salin Kode</button><button class="btn emas" data-tutup>Selesai</button>' });
        $('#tk-salin', m.el).onclick = function () { salinTeks(h.kode_tiket); };
      } });
  },
  cek: function (kode) {
    kode = String(kode || '').trim().toUpperCase(); if (!kode) return;
    API.panggil('bully.cek', { kode: kode }).then(function (r) {
      var langkah = ['Baru', 'Investigasi', 'Ditangani', 'Selesai'], i = Math.max(0, langkah.indexOf(r.status === 'Diproses' ? 'Investigasi' : r.status === 'Menunggu Persetujuan KS' ? 'Ditangani' : r.status));
      UI.modal({ judul: 'Status Tiket ' + r.kode_tiket, isi: '<table class="t" style="margin-bottom:14px"><tr><td class="redup">Kategori</td><td>' + esc(r.kategori) + '</td></tr><tr><td class="redup">Dilaporkan</td><td>' + F.tgl(r.tanggal, true) + '</td></tr><tr><td class="redup">Status</td><td>' + lencana(r.status, Bully.warna(r.status)) + '</td></tr><tr><td class="redup">Tindak lanjut</td><td>' + r.tindakLanjut + ' kali · diperbarui ' + F.relatif(r.diperbarui) + '</td></tr></table>' +
        '<div class="garis-waktu">' + langkah.map(function (l, j) { return '<div style="opacity:' + (j <= i ? 1 : .4) + '"><b>' + (j <= i ? '✓ ' : '') + esc(l) + '</b></div>'; }).join('') + '</div>' });
    }, UI.galat);
  },
  detail: function (kode, ctx) {
    Q('bully.detail', { kode: kode }).then(function (d) {
      var l = d.laporan, ekstra = [['bully.detail', { kode: kode }]], selesai = function (pesan) { return function () { m.tutup(); UI.toast(pesan, 'sukses'); Router.muatUlang(); Bully.detail(kode, ctx); }; };
      var info = [['Kategori', l.kategori], ['Tanggal lapor', F.tgl(l.tanggal, true)], ['Kejadian', (l.waktu_kejadian ? F.tgl(l.waktu_kejadian, true) : '-') + ' · ' + (l.lokasi_kejadian || '-')], ['Terlapor', l.terlapor || '-'], ['Pelapor', l.pelapor], ['Tingkat', l.tingkat || 'belum dinilai'], ['Penanggung jawab', l.penanggung_jawab || '-']];
      var m = UI.modal({ judul: 'Laporan ' + l.kode_tiket, lebar: 'lebar',
        isi: '<div class="baris antara" style="margin-bottom:12px">' + lencana(l.status, Bully.warna(l.status)) + (l.anonim === 'Y' ? '<span class="lencana">' + ik('lock', 'k') + ' Anonim — identitas tidak disimpan</span>' : '') + '</div>' +
          '<div class="grid g2 tumpuk"><table class="t">' + info.map(function (x) { return '<tr><td class="redup" style="width:38%">' + x[0] + '</td><td>' + esc(x[1]) + '</td></tr>'; }).join('') + '</table>' +
          '<div><div class="mini redup" style="margin-bottom:4px">Kronologi</div><div style="white-space:pre-wrap;background:var(--latar-2,#f6f8f7);padding:12px;border-radius:10px">' + esc(l.kronologi) + '</div>' + (l.bukti_id ? '<button class="btn kecil" style="margin-top:10px" id="bl-bukti">' + ik('image', 'k') + ' Lihat bukti</button>' : '') + '</div></div>' +
          '<h4 style="margin:18px 0 8px">Tindak Lanjut</h4>' + (d.tindak.length ? '<div class="garis-waktu">' + d.tindak.map(function (t) { return '<div><b>' + esc(t.tindakan) + '</b>' + (t.hasil ? '<div class="kecil">Hasil: ' + esc(t.hasil) + '</div>' : '') + '<div class="mini redup">' + esc(t.penanggung_jawab) + ' · ' + F.tglJam(t.tanggal) + '</div></div>'; }).join('') + '</div>' : kosong('Belum ada tindak lanjut.', 'clock')) +
          (d.persetujuan.length ? '<h4 style="margin:18px 0 8px">Persetujuan Kepala Sekolah</h4>' + d.persetujuan.map(function (p) { return '<div class="item-daftar">' + lencana(p.keputusan) + '<div class="isi-lebar">' + esc(p.catatan || '-') + '<div class="mini redup">' + F.tglJam(p.tanggal) + '</div></div></div>'; }).join('') : ''),
        kaki: (l.anonim !== 'Y' ? '<button class="btn hantu" id="bl-ungkap">' + ik('eye') + ' Buka identitas pelapor</button>' : '') + (l.status === 'Menunggu Persetujuan KS' && Sesi.punya('SA KS') ? '<button class="btn hijau" id="bl-setuju">' + ik('checkCircle') + ' Persetujuan</button>' : '') + (l.status !== 'Selesai' ? '<button class="btn emas" id="bl-tindak">' + ik('edit') + ' Tindak Lanjut</button>' : '<button class="btn" data-tutup>Tutup</button>') });
      if (l.bukti_id) $('#bl-bukti', m.el).onclick = function () { Berkas.lihat(l.bukti_id, 'Bukti laporan'); };
      var bt = $('#bl-tindak', m.el); if (bt) bt.onclick = function () {
        UI.formModal({ judul: 'Tindak Lanjut ' + l.kode_tiket, tombol: 'Simpan', sukses: false, nilai: { tingkat: l.tingkat || 'Sedang', status: l.status === 'Baru' ? 'Investigasi' : l.status === 'Menunggu Persetujuan KS' ? 'Ditangani' : l.status },
          atas: '<div class="info" style="margin-bottom:12px">' + ik('info') + '<span>Kasus <b>Berat</b> yang ditandai Selesai oleh BK/Kesiswaan menunggu persetujuan Kepala Sekolah. Semua akses tercatat di audit.</span></div>',
          bidang: [{ k: 'tingkat', label: 'Tingkat', tipe: 'pilih', kosong: false, opsi: ['Ringan', 'Sedang', 'Berat'] }, { k: 'status', label: 'Status', tipe: 'pilih', kosong: false, opsi: Bully.STATUS }, { k: 'tindakan', label: 'Tindakan yang dilakukan', tipe: 'area', baris: 3, wajib: true }, { k: 'hasil', label: 'Hasil / perkembangan', tipe: 'area', baris: 2 }],
          simpan: function (f) { return TSplus('bully.tindak', Object.assign({ kode: l.kode_tiket }, f), ctx, ekstra); },
          setelah: function (h) { selesai(h.status === 'Menunggu Persetujuan KS' ? 'Tersimpan — menunggu persetujuan Kepala Sekolah.' : 'Tindak lanjut tersimpan.')(); } });
      };
      var bs = $('#bl-setuju', m.el); if (bs) bs.onclick = function () {
        UI.formModal({ judul: 'Persetujuan Penyelesaian ' + l.kode_tiket, tombol: 'Simpan', sukses: false, nilai: { keputusan: 'Disetujui' },
          bidang: [{ k: 'keputusan', label: 'Keputusan', tipe: 'pilih', kosong: false, opsi: [['Disetujui', 'Setujui — kasus selesai'], ['Ditolak', 'Tolak — lanjutkan investigasi']] }, { k: 'catatan', label: 'Catatan', tipe: 'area', baris: 2 }],
          simpan: function (f) { return TSplus('bully.setujui', Object.assign({ kode: l.kode_tiket }, f), ctx, ekstra); },
          setelah: function () { selesai('Keputusan tersimpan.')(); } });
      };
      var bu = $('#bl-ungkap', m.el); if (bu) bu.onclick = function () {
        UI.konfirmasi('Identitas pelapor dibuka hanya untuk keperluan penanganan & perlindungan. Tindakan ini <b>tercatat di audit</b> beserta alasannya.', { judul: 'Buka Identitas Pelapor', ok: 'Buka', bahaya: true, input: { label: 'Alasan', wajib: true, area: true } }).then(function (v) {
          if (v) T('bully.ungkap', { kode: l.kode_tiket, alasan: v }).then(function (s) { UI.modal({ judul: 'Identitas Pelapor', lebar: 'sempit', isi: '<table class="t"><tr><td class="redup">Nama</td><td><b>' + esc(s.nama) + '</b></td></tr><tr><td class="redup">Kelas</td><td>' + esc(s.kelas) + '</td></tr><tr><td class="redup">NIS</td><td>' + esc(s.NIS) + '</td></tr></table><p class="mini redup" style="margin-top:10px">Jaga kerahasiaan pelapor.</p>' }); }, UI.galat);
        });
      };
    }, UI.galat);
  }
};

Router.daftar('bullying', {
  judul: 'Anti-Bullying', kerangka: 'tabel',
  sub: function () { return Sesi.punya('SW') ? 'Ruang aman melapor · anonim & rahasia' : 'Penanganan laporan perundungan · akses tercatat di audit'; },
  muat: function (q) { if (Sesi.me && Sesi.me.role === 'SW') return [['bully.saya', {}]]; return [['bully.list', q.status ? { status: q.status } : {}]]; },
  render: function (ctx) {
    return muatData(ctx).then(function (h) {
      if (ctx.basi()) return;
      if (Sesi.punya('SW')) {
        var saya = h[0];
        ctx.el.innerHTML = '<div class="hero" style="margin-bottom:18px"><div class="isi-lebar"><div class="lencana-peran">' + ik('shield', 'k') + ' Ruang Aman</div><h2 style="margin:10px 0 6px">Kamu tidak sendiri.</h2><p style="max-width:560px;opacity:.9">Laporkan perundungan yang kamu alami atau lihat. Laporan anonim <b>tidak menyimpan identitasmu</b> sama sekali. Tim BK menindaklanjuti dengan rahasia.</p>' +
          '<div class="hero-aksi"><button class="btn emas" data-aksi="lapor">' + ik('megaphone', 'k') + ' Laporkan Sekarang</button></div></div></div>' +
          '<div class="grid g2 tumpuk">' + kartu('Cek Status Tiket', '<p class="kecil redup">Masukkan kode tiket yang kamu terima saat melapor.</p><form id="f-cek" class="baris nowrap"><input id="kode-tiket" placeholder="TKT-XXXXXXXX" class="masukan mono" style="flex:1;min-width:0;text-transform:uppercase" autocomplete="off"><button class="btn emas">' + ik('search', 'k') + ' Cek</button></form>', { ikon: 'search' }) +
          kartu('Laporan Saya (tidak anonim)', saya.length ? saya.map(function (r) { return '<div class="item-daftar klik" data-aksi="cek" data-kode="' + esc(r.kode_tiket) + '" style="cursor:pointer"><span class="ik-kotak">' + ik('shield') + '</span><div class="isi-lebar"><b class="mono">' + esc(r.kode_tiket) + '</b><div class="mini redup">' + esc(r.kategori) + ' · ' + F.tgl(r.tanggal) + '</div></div>' + lencana(r.status, Bully.warna(r.status)) + '</div>'; }).join('') : kosong('Laporan anonim tidak tampil di sini — gunakan kode tiket.', 'lock'), { ikon: 'list' }) + '</div>' +
          '<div class="kartu" style="margin-top:18px"><div class="kartu-kepala"><h3>' + ik('heart') + ' Butuh bicara sekarang?</h3></div><p class="kecil">Datangi ruang BK pada jam sekolah, atau sampaikan ke wali kelas/guru yang kamu percaya. Dalam keadaan darurat, segera hubungi orang dewasa terdekat.</p></div>';
        ctx.aksi('lapor', function () { Bully.lapor(ctx); });
        ctx.aksi('cek', function (d) { Bully.cek(d.kode); });
        $('#f-cek', ctx.el).addEventListener('submit', function (e) { e.preventDefault(); Bully.cek($('#kode-tiket', ctx.el).value); });
        return;
      }
      var d = h[0], st = d.stat, status = ctx.q.status || '';
      ctx.el.innerHTML = (st.lewat3 ? '<div class="info" style="margin-bottom:16px;border-color:var(--merah)">' + ik('alert') + '<span><b>' + st.lewat3 + ' laporan baru</b> belum ditindaklanjuti lebih dari 3 hari. Segera tangani.</span></div>' : '') +
        '<div class="grid g4" style="margin-bottom:18px">' + kpi({ t: 'Laporan Baru', n: st.baru, ikon: 'bell', warna: st.baru ? 'merah' : '' }) + kpi({ t: 'Dalam Proses', n: st.proses, ikon: 'refresh', warna: 'emas' }) + kpi({ t: 'Menunggu Kepsek', n: st.menunggu, ikon: 'clock', warna: 'ungu' }) + kpi({ t: 'Selesai', n: st.selesai, ikon: 'checkCircle', warna: 'biru' }) + '</div>' +
        '<div class="baris" style="margin-bottom:12px">' + [['', 'Semua'], ['Baru', 'Baru'], ['Investigasi', 'Investigasi'], ['Ditangani', 'Ditangani'], ['Menunggu Persetujuan KS', 'Menunggu Kepsek'], ['Selesai', 'Selesai']].map(function (x) { return '<button class="chip' + (status === x[0] ? ' on' : '') + '" data-aksi="status" data-v="' + esc(x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div><div id="t-bully"></div>';
      Tabel.buat($('#t-bully', ctx.el), {
        judul: 'Laporan Perundungan', ikon: 'shield', data: d.rows, kunci: 'kode_tiket', st: ctx.st.bl = ctx.st.bl || {}, cari: 'Cari kode, kategori, lokasi…', cariJuga: ['kronologi', 'lokasi_kejadian'], urutAwal: ['tanggal', -1],
        ekspor: { nama: 'Laporan Bullying', sub: 'RAHASIA' },
        kolom: [{ k: 'kode_tiket', label: 'Tiket', fmt: function (v) { return '<b class="mono">' + esc(v) + '</b>'; } }, { k: 'tanggal', label: 'Tanggal', fmt: function (v) { return F.tgl(v); } },
          { k: 'kategori', label: 'Kategori' }, { k: 'lokasi_kejadian', label: 'Lokasi' }, { k: 'tingkat', label: 'Tingkat', fmt: function (v) { return v ? lencana(v, v === 'Berat' ? 'merah' : v === 'Sedang' ? 'emas' : '') : '<span class="redup">–</span>'; } },
          { k: 'pelapor', label: 'Pelapor', fmt: function (v) { return v === 'Anonim' ? '<span class="lencana">' + ik('lock', 'k') + ' Anonim</span>' : '<span class="mini">Teridentifikasi</span>'; } },
          { k: 'status', label: 'Status', fmt: function (v) { return lencana(v, Bully.warna(v)); } }, { k: 'penanggung_jawab', label: 'PJ', fmt: function (v) { return esc(v || '–'); } }],
        filter: [{ k: 'kategori', label: 'Kategori' }, { k: 'tingkat', label: 'Tingkat' }],
        klik: function (r) { Bully.detail(r.kode_tiket, ctx); }, kosong: 'Tidak ada laporan.', ikonKosong: 'shieldCheck'
      });
      ctx.aksi('status', function (x) { Router.ke('bullying', x.v ? { status: x.v } : {}); });
    });
  }
});

/* =====================================================================
 * KONSELING BK (v1.5): konsultasi daring siswa & orang tua ↔ Guru BK,
 * sesi konseling, home visit, pemantapan bakat-minat, kumpulan format
 * surat BK (bernomor & tercetak) dan catatan perkembangan
 * ===================================================================== */
var Konseling = {
  WARNA: { Baru: 'biru', Diproses: 'emas', Dijadwalkan: 'ungu', Selesai: 'hijau', Ditolak: 'merah', Dibatalkan: 'merah' },
  JURUSAN: ['IPA', 'IPS', 'Bahasa', 'Belum menentukan'],
  JALUR: ['SNBP', 'SNBT', 'Seleksi Mandiri PTN', 'PTKIN / UIN', 'PTS', 'Sekolah Kedinasan', 'Kerja', 'Wirausaha', 'Pesantren / Mondok', 'Belum menentukan'],
  SURAT: [
    ['panggilan', 'Surat Panggilan Orang Tua/Wali', 'mail', 'Undangan resmi agar orang tua/wali hadir ke sekolah: hari, jam, tempat, dan keperluan.'],
    ['ba-hv', 'Berita Acara Home Visit', 'home', 'Dirakit otomatis dari catatan kunjungan rumah: tujuan, pihak yang ditemui, hasil, dan kesepakatan.'],
    ['sp', 'Surat Peringatan (SP 1, 2, 3)', 'alert', 'Peringatan berjenjang kepada siswa & orang tua, lengkap dengan akumulasi poin dan riwayat pelanggaran.'],
    ['jurusan-xi', 'Pemilihan Jurusan Kelas X ke XI', 'layers', 'Formulir peminatan IPA/IPS/Bahasa, hasil asesmen minat, rekomendasi BK, dan persetujuan orang tua.'],
    ['jurusan-kuliah', 'Rencana Jurusan Kuliah', 'graduation', 'Lembar rencana studi lanjut: 3 pilihan kampus & prodi, jalur seleksi, dan rekomendasi BK.'],
    ['perjanjian', 'Surat Perjanjian Siswa', 'clipboard', 'Pernyataan dan janji siswa yang disaksikan orang tua, Guru BK, dan wali kelas.']
  ],
  st: function (s) { return lencana(s, Konseling.WARNA[s] || ''); },
  json: function (s) { try { return JSON.parse(s || '{}') || {}; } catch (e) { return {}; } },
  bk: function () { return bolehTulis('SA GR', ['BK']); },
  label: function (j) { var x = Konseling.SURAT.filter(function (s) { return s[0] === j; })[0]; return x ? x[1] : j; },
  ulang: function () { Router.render('konseling', Router.q, { diam: true }); },
  segarBadge: function () { API.panggil('auth.boot', {}, { diam: true }).then(function (b) { Sesi.terapkanBoot(b); Shell.gambarMenu(); }, function () { }); },
  tabs: function (rl) {
    var b = ((Sesi.boot || {}).badge || {}).konseling || null;
    if (rl === 'SW') return [['konsultasi', 'Konsultasi Saya', 'chat', b, 'merah'], ['bakat', 'Bakat & Minat', 'star']];
    if (rl === 'OT') return [['konsultasi', 'Konsultasi', 'chat', b, 'merah'], ['catatan', 'Catatan & Kunjungan', 'heart'], ['bakat', 'Bakat & Minat', 'star']];
    return [['konsultasi', 'Konsultasi Masuk', 'chat', b, 'merah'], ['sesi', 'Sesi Konseling', 'clipboard'], ['homevisit', 'Home Visit', 'home'], ['bakat', 'Bakat & Minat', 'star'], ['berkas', 'Kumpulan Berkas', 'folder'], ['catatan', 'Catatan Perkembangan', 'heart']];
  },

  /* ---------- daftar konsultasi (staf & pengaju) ---------- */
  daftar: function (rows, pengaju) {
    if (!rows.length) return kosong(pengaju ? 'Belum ada konsultasi. Tekan "Ajukan Konsultasi" untuk mulai bercerita kepada Guru BK.' : 'Belum ada konsultasi pada pilihan ini.', 'chat');
    return '<div class="ksn-daftar">' + rows.map(function (r) {
      var asal = r.dari === 'OT' ? 'Orang tua (' + esc(r.nama_pengaju) + ')' : 'Siswa';
      var cuplik = r.terakhir ? '<span class="ksn-cuplik">' + (r.terakhir_oleh === 'BK' ? '<b>BK:</b> ' : r.terakhir_oleh === 'SISTEM' ? ik('info', 'k') + ' ' : '') + esc(r.terakhir) + '</span>'
        : r.rahasia ? '<span class="ksn-cuplik redup">' + ik('lock', 'k') + ' Isi percakapan hanya untuk Guru BK & pengaju</span>' : '';
      return '<button type="button" class="ksn-item' + (r._baru ? ' baru' : '') + '" data-aksi="buka-ksn" data-id="' + esc(r.id) + '">' +
        '<span class="ksn-ik ' + (r.dari === 'OT' ? 'ot' : 'sw') + '">' + ik(r.dari === 'OT' ? 'users' : 'user') + '</span>' +
        '<span class="ksn-isi"><span class="ksn-atas"><b>' + esc(r.topik) + '</b>' + (r._baru ? '<i class="ksn-titik" title="Ada pesan baru"></i>' : '') + '</span>' +
        '<span class="mini redup">' + (pengaju ? esc(r.kategori) + ' · ' + esc(r._nama) + (r.BK ? ' · ' + esc(r.BK) : '') : esc(r._nama) + ' · ' + esc(r._kelas) + ' · ' + asal + ' · ' + esc(r.kategori)) + '</span>' + cuplik +
        (r.status === 'Dijadwalkan' && r.jadwal ? '<span class="ksn-jadwal">' + ik('calendar', 'k') + ' ' + esc(F.tgl(r.jadwal, true)) + ', ' + esc(F.jam(r.jadwal)) + ' · ' + esc(r.tempat) + '</span>' : '') + '</span>' +
        '<span class="ksn-kanan">' + Konseling.st(r.status) + '<span class="mini redup">' + F.relatif(r.diperbarui) + '</span>' + (r.jumlah ? '<span class="mini redup">' + ik('chat', 'k') + ' ' + r.jumlah + '</span>' : '') + '</span></button>';
    }).join('') + '</div>';
  },
  t_konsultasi: function (ctx, h, head) {
    var K = this, d = h[0], st = d.stat, f = ctx.st.ksnF || '';
    var rows = d.rows.filter(function (r) { return !f || (f === 'aktif' ? ['Baru', 'Diproses', 'Dijadwalkan'].indexOf(r.status) >= 0 : r.status === f); });
    var chip = [['', 'Semua'], ['aktif', 'Berjalan'], ['Baru', 'Baru'], ['Diproses', 'Diproses'], ['Dijadwalkan', 'Terjadwal'], ['Selesai', 'Selesai'], ['Ditolak', 'Ditolak'], ['Dibatalkan', 'Dibatalkan']];
    ctx.el.innerHTML = head + '<div class="grid g4" style="margin:16px 0 18px">' +
      kpi({ t: 'Konsultasi Baru', n: st.baru, ikon: 'chat', k: st.belumDibaca + ' menunggu tanggapan' }) + kpi({ t: 'Sedang Berjalan', n: st.aktif, ikon: 'refresh', warna: 'emas', k: 'baru, diproses & terjadwal' }) +
      kpi({ t: 'Pertemuan Terjadwal', n: st.dijadwalkan, ikon: 'calendar', warna: 'ungu' }) + kpi({ t: 'Selesai', n: st.selesai, ikon: 'checkCircle', warna: 'biru', k: st.bulanIni + ' masuk bulan ini' }) + '</div>' +
      (d.bk ? '<div class="info" style="margin-bottom:14px">' + ik('lock') + '<span>Siswa dan orang tua mengajukan konsultasi dari akun masing-masing. Balas, jadwalkan pertemuan, lalu tutup konsultasi; bila perlu, catat sebagai <b>Sesi Konseling</b>. Isi percakapan tidak dikirim lewat WhatsApp.</span></div>'
        : '<div class="info" style="margin-bottom:14px">' + ik('lock') + '<span>Isi percakapan bersifat rahasia antara Guru BK dan siswa/orang tua. Anda melihat ringkasan dan status layanan saja.</span></div>') +
      kartu('Konsultasi dari Siswa & Orang Tua', '<div class="baris chip-baris">' + chip.map(function (x) { return '<button class="chip' + (x[0] === f ? ' on' : '') + '" data-aksi="ksn-f" data-v="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>' + K.daftar(rows, false), { ikon: 'chat' });
    ctx.aksi('ksn-f', function (x) { ctx.st.ksnF = x.v; K.ulang(); });
    ctx.aksi('buka-ksn', function (x) { if (!d.bk) return UI.toast('Isi percakapan hanya dapat dibuka Guru BK dan pengaju.'); K.buka(x.id); });
  },

  /* ---------- ruang obrolan ---------- */
  buka: function (id) {
    var K = this, ubah = false;
    var m = UI.modal({ judul: 'Konsultasi', lebar: 'lebar', tanpaFokus: true, isi: '<div class="ksn-muat"><span class="putar"></span> Memuat percakapan…</div>',
      saatTutup: function () { if (ubah) { Router.muatUlang(); K.segarBadge(); } } });
    var muat = function (paksa) {
      return Q('konsul.detail', { id: id }, paksa ? { paksa: true } : {}).then(function (d) { if (m.el.parentNode) K.obrolan(m, d, function () { ubah = true; muat(true); }); return d; }, function (er) { m.tutup(); UI.galat(er); });
    };
    muat().then(function (d) { if (d && d._baru) { ubah = true; T('konsul.dibaca', { id: id }, { diam: true }).catch(function () { }); } });
  },
  obrolan: function (m, d, segar) {
    var K = this, saya = d.milik ? 'PENGAJU' : 'BK', tutup = !d.bisaBalas;
    $('.modal-kepala h3', m.el).textContent = d.topik;
    var info = '<div class="ksn-info"><div class="sel-orang">' + avatar(d._nama) + '<div><b>' + esc(d._nama) + '</b><small>' + esc(d._kelas) + ' · ' + (d.dari === 'OT' ? 'diajukan orang tua: ' + esc(d.nama_pengaju) : 'diajukan siswa') + ' · ' + esc(F.tglJam(d.dibuat)) + '</small></div></div>' +
      '<div class="ksn-tag">' + K.st(d.status) + '<span class="lencana">' + esc(d.kategori) + '</span><span class="lencana">' + ik('chat', 'k') + ' ' + esc(d.preferensi || '-') + '</span>' + (d.waktu_usul ? '<span class="lencana">' + ik('clock', 'k') + ' ' + esc(d.waktu_usul) + '</span>' : '') + (d.BK ? '<span class="lencana hijau">' + ik('user', 'k') + ' ' + esc(d.BK) + '</span>' : '') + '</div></div>' +
      (d.status === 'Dijadwalkan' && d.jadwal ? '<div class="ksn-temu">' + ik('calendar') + '<span>Pertemuan: <b>' + esc(F.tgl(d.jadwal, true)) + ', pukul ' + esc(F.jam(d.jadwal)) + '</b> · ' + esc(d.tempat) + '</span></div>' : '');
    var utas = d.pesan.map(function (p) {
      if (p.oleh === 'SISTEM') return '<div class="ksn-sistem"><span>' + esc(p.isi).replace(/\n/g, '<br>') + '<small>' + esc(p.nama) + ' · ' + esc(F.tglJam(p.waktu)) + '</small></span></div>';
      var milik = p.oleh === saya;
      return '<div class="ksn-pesan ' + (milik ? 'saya' : 'lawan') + '"><div class="ksn-gel">' + (milik ? '' : '<b class="ksn-nama">' + esc(p.nama) + (p.oleh === 'BK' ? ' · Guru BK' : '') + '</b>') +
        '<div class="ksn-teks">' + esc(p.isi) + '</div><small>' + esc(F.tglJam(p.waktu)) + '</small></div></div>';
    }).join('');
    var tulis = tutup ? '<div class="info" style="margin-top:12px">' + ik('lock') + '<span>Konsultasi ini sudah ditutup (' + esc(d.status) + ')' + (d.id_konseling ? ' dan tercatat di Sesi Konseling' : '') + '. ' + (d.milik ? 'Ajukan konsultasi baru bila masih memerlukan bantuan.' : '') + '</span></div>'
      : '<form class="ksn-tulis" novalidate><textarea name="isi" rows="2" maxlength="1500" placeholder="' + (d.milik ? 'Tulis pesan untuk Guru BK…' : 'Tulis tanggapan untuk ' + (d.dari === 'OT' ? 'orang tua' : 'siswa') + '…') + '"></textarea><button class="btn emas" type="submit" data-kirim>' + ik('send', 'k') + ' Kirim</button></form>' +
        '<div class="ksn-alat">' + (d.bk ? '<button class="btn kecil" data-k="jadwal">' + ik('calendar', 'k') + ' Jadwalkan Pertemuan</button><button class="btn kecil" data-k="tutup">' + ik('checkCircle', 'k') + ' Tutup Konsultasi</button>' : '') +
        (d.milik ? '<button class="btn kecil" data-k="batal">' + ik('x', 'k') + ' Batalkan Konsultasi</button>' : '') + '<span class="mini redup">Ctrl + Enter untuk mengirim</span></div>';
    m.isi.innerHTML = info + '<div class="ksn-utas">' + utas + '</div>' + tulis;
    var u = $('.ksn-utas', m.isi); u.scrollTop = u.scrollHeight;
    var frm = $('.ksn-tulis', m.isi);
    if (frm) {
      var ta = $('textarea', frm), kirim = function (e) {
        if (e) e.preventDefault();
        var isi = ta.value.trim(); if (!isi) return ta.focus();
        UI.sibuk($('[data-kirim]', frm), T('konsul.balas', { id: d.id, isi: isi })).then(segar, UI.galat);
      };
      frm.addEventListener('submit', kirim);
      ta.addEventListener('keydown', function (e) { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) kirim(e); });
      if (window.innerWidth > 720) setTimeout(function () { ta.focus(); }, 60);
    }
    $$('[data-k]', m.isi).forEach(function (b) {
      b.onclick = function () {
        var k = b.dataset.k;
        if (k === 'batal') return UI.konfirmasi('Batalkan konsultasi <b>' + esc(d.topik) + '</b>?', { bahaya: true, ok: 'Batalkan' }).then(function (y) { if (y) T('konsul.tutup', { id: d.id, status: 'Dibatalkan' }).then(segar, UI.galat); });
        if (k === 'jadwal') {
          var besok = F.hariIni(); var t = new Date(besok + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + 1);
          return UI.formModal({ judul: 'Jadwalkan Pertemuan', lebar: 'sempit', tombol: 'Kirim Jadwal', sukses: 'Jadwal dikirim ke pengaju.', setelah: segar,
            nilai: { jadwal: t.toISOString().slice(0, 10) + 'T09:00', tempat: d.preferensi === 'Kunjungan rumah' ? 'Rumah siswa (home visit)' : 'Ruang BK' },
            bidang: [{ k: 'jadwal', label: 'Tanggal & jam', tipe: 'waktu', wajib: true, penuh: true }, { k: 'tempat', label: 'Tempat / media', wajib: true, penuh: true, daftar: ['Ruang BK', 'Google Meet (tautan menyusul)', 'Telepon / WhatsApp', 'Rumah siswa (home visit)'] },
              { k: 'catatan', label: 'Pesan untuk pengaju (opsional)', tipe: 'area', baris: 2 }],
            simpan: function (x) { return T('konsul.jadwal', Object.assign({ id: d.id }, x)); } });
        }
        if (k === 'tutup') return UI.formModal({ judul: 'Tutup Konsultasi', lebar: 'sempit', tombol: 'Tutup Konsultasi', sukses: 'Konsultasi ditutup.', setelah: segar, nilai: { status: 'Selesai', catat_sesi: 'Y' },
          bidang: [{ k: 'status', label: 'Status akhir', tipe: 'pilih', kosong: false, penuh: true, opsi: [['Selesai', 'Selesai — kebutuhan terpenuhi'], ['Ditolak', 'Tidak dapat dilanjutkan / dialihkan']] },
            { k: 'catatan', label: 'Ringkasan / arahan untuk pengaju', tipe: 'area', baris: 3, bantu: 'Ditampilkan kepada pengaju. Wajib bila status Ditolak.' }, { k: 'tindak_lanjut', label: 'Rencana tindak lanjut (internal BK)', tipe: 'area', baris: 2 },
            { k: 'catat_sesi', label: 'Arsip', tipe: 'centang', teks: 'Catat sebagai Sesi Konseling (bila Selesai)', penuh: true }],
          simpan: function (x) { return T('konsul.tutup', { id: d.id, status: x.status, catatan: x.catatan, tindak_lanjut: x.tindak_lanjut, catat_sesi: x.catat_sesi === 'Y' }); } });
      };
    });
  },

  /* ---------- halaman siswa & orang tua ---------- */
  ajukan: function (ctx, d) {
    var me = Sesi.me, anak = d.anak || [], ot = me.role === 'OT';
    UI.formModal({ judul: 'Ajukan Konsultasi ke Guru BK', tombol: 'Kirim ke Guru BK', sukses: 'Konsultasi terkirim. Guru BK akan menanggapi melalui aplikasi.',
      atas: '<div class="info" style="margin-bottom:12px">' + ik('lock') + '<span>Percakapan hanya dapat dibaca ' + (ot ? 'Bapak/Ibu' : 'kamu') + ' dan Guru BK' + (d.konselor && d.konselor.length ? ' (' + esc(d.konselor.join(', ')) + ')' : '') + '. Notifikasi WhatsApp hanya memberi tahu ada tanggapan, tanpa isi pesan.</span></div>',
      nilai: { preferensi: d.preferensi[0], NIS: (anak[0] || {}).NIS },
      bidang: [].concat(ot && anak.length > 1 ? [{ k: 'NIS', label: 'Putra/putri', tipe: 'pilih', wajib: true, kosong: false, penuh: true, opsi: anak.map(function (a) { return [a.NIS, a.nama + ' · ' + a.kelas]; }) }] : [],
        [{ k: 'kategori', label: 'Kategori', tipe: 'pilih', wajib: true, opsi: d.kategori }, { k: 'preferensi', label: 'Cara konsultasi', tipe: 'pilih', kosong: false, opsi: d.preferensi },
          { k: 'topik', label: 'Topik singkat', wajib: true, penuh: true, ph: ot ? 'mis. Anak sulit diatur jam belajarnya' : 'mis. Sulit fokus belajar',
            daftar: ot ? ['Pendampingan belajar di rumah', 'Perilaku & kedisiplinan', 'Pergaulan anak', 'Pilihan jurusan / studi lanjut', 'Kesehatan mental anak'] : ['Sulit fokus belajar', 'Masalah dengan teman', 'Masalah keluarga', 'Bingung memilih jurusan', 'Merasa cemas / tertekan'] },
          { k: 'pesan', label: 'Ceritakan keperluan', tipe: 'area', baris: 5, wajib: true, ph: 'Tuliskan dengan bahasa sendiri, minimal 10 karakter.' },
          { k: 'waktu_usul', label: 'Waktu yang memungkinkan (opsional)', penuh: true, ph: 'mis. Jam istirahat / setelah pukul 13.00' }]),
      simpan: function (x) { return TS('konsul.ajukan', x, ctx); } });
  },
  hvItem: function (r) {
    return '<div class="item-daftar" style="align-items:flex-start"><span class="ik-kotak">' + ik('home') + '</span><div class="isi-lebar"><b>' + esc(F.tgl(r.tanggal, true)) + (r.jam ? ', pukul ' + esc(r.jam) : '') + '</b> ' + lencana(r.status, r.status === 'Selesai' ? 'hijau' : r.status === 'Dibatalkan' ? 'merah' : 'ungu') +
      '<div class="kecil" style="margin-top:4px">' + esc(r.tujuan) + '</div><div class="mini redup" style="margin-top:2px">' + esc(r._nama || '') + ' · Petugas: ' + esc(r.petugas || 'Guru BK') + '</div>' +
      (r.kesepakatan ? '<div class="kecil" style="margin-top:6px;white-space:pre-wrap"><b>Kesepakatan:</b> ' + esc(r.kesepakatan) + '</div>' : '') + '</div></div>';
  },
  halPengaju: function (ctx, h, tab, head) {
    var K = this, rl = Sesi.me.role;
    if (tab === 'bakat') return K.bakatPengaju(ctx, h[0], head);
    if (tab === 'catatan' && rl === 'OT') {
      var nis = nisSaya(ctx.q), cat = h[0].filter(function (r) { return !nis || String(r.NIS) === nis; }), hv = h[1].filter(function (r) { return !nis || String(r.NIS) === nis; });
      ctx.el.innerHTML = head + '<div style="height:14px"></div>' + chipAnak(ctx) + '<div class="info" style="margin-bottom:16px">' + ik('heart') + '<span>Catatan berikut dibagikan Guru BK untuk mendukung pendampingan Ananda di rumah.</span></div>' +
        '<div class="grid g2-1">' + kartu('Catatan Pendampingan', cat.length ? cat.map(function (r) { return '<div class="item-daftar" style="align-items:flex-start"><span class="ik-kotak">' + ik('heart') + '</span><div class="isi-lebar"><b>' + esc(r.kategori) + '</b> <span class="mini redup">· ' + F.tgl(r.tanggal, true) + '</span><div class="kecil" style="margin-top:4px;white-space:pre-wrap">' + esc(r.catatan) + '</div><div class="mini redup" style="margin-top:4px">' + esc(r.BK || 'Guru BK') + '</div></div></div>'; }).join('') : kosong('Belum ada catatan dari Guru BK.', 'heart'), { ikon: 'heart' }) +
        kartu('Kunjungan Rumah (Home Visit)', hv.length ? hv.map(K.hvItem).join('') : kosong('Belum ada kunjungan rumah.', 'home'), { ikon: 'home' }) + '</div>';
      return;
    }
    var d = h[0], rencana = rl === 'OT' ? (h[1] || []).filter(function (r) { return r.status === 'Direncanakan'; }) : [];
    ctx.el.innerHTML = head + '<div class="ksn-sambut"><span class="ksn-sambut-ik">' + ik('heart') + '</span><div class="isi-lebar"><h3>' + (rl === 'OT' ? 'Konsultasi dengan Guru BK' : 'Ruang Cerita & Konsultasi BK') + '</h3><p>' +
      (rl === 'OT' ? 'Bapak/Ibu dapat berkonsultasi tentang belajar, perilaku, pergaulan, maupun rencana studi Ananda. Guru BK menanggapi melalui aplikasi dan dapat menjadwalkan pertemuan.' : 'Ceritakan apa pun yang kamu rasakan: belajar, teman, keluarga, atau rencana masa depan. Hanya kamu dan Guru BK yang dapat membaca percakapan ini.') + '</p>' +
      (d.konselor.length ? '<div class="mini">' + ik('user', 'k') + ' Guru BK: ' + esc(d.konselor.join(' · ')) + '</div>' : '') + '</div><button class="btn emas" data-aksi="ajukan">' + ik('plus', 'k') + ' Ajukan Konsultasi</button></div>' +
      (rencana.length ? kartu('Rencana Kunjungan Rumah', rencana.map(K.hvItem).join(''), { ikon: 'home', kelas: 'ksn-hv' }) : '') +
      kartu('Riwayat Konsultasi', K.daftar(d.rows, true), { ikon: 'chat', kanan: d.stat.belumDibaca ? '<span class="lencana merah">' + d.stat.belumDibaca + ' tanggapan baru</span>' : '' });
    ctx.aksi('ajukan', function () { K.ajukan(ctx, d); });
    ctx.aksi('buka-ksn', function (x) { K.buka(x.id); });
  },
  BIDANG_BM: function (bk, siswa) {
    var K = Konseling;
    return [].concat(bk ? [{ k: 'NIS', label: 'Siswa', tipe: 'pilih', wajib: true, penuh: true, opsi: opsiSiswa(siswa) }] : [],
      [{ k: 'bakat', label: 'Bakat / kemampuan menonjol', ph: 'mis. Logika & matematika, menulis', daftar: ['Logika & matematika', 'Menulis & bahasa', 'Olahraga', 'Seni musik', 'Seni rupa & desain', 'Kepemimpinan & organisasi', 'Tahfidz & dakwah', 'Teknologi & komputer'] },
        { k: 'minat', label: 'Minat bidang', ph: 'mis. Sains & teknologi', daftar: ['Sains & teknologi', 'Sosial & ekonomi', 'Kesehatan', 'Bahasa & sastra', 'Bisnis & wirausaha', 'Agama Islam', 'Seni & kreatif'] },
        { k: 'mapel_unggul', label: 'Mata pelajaran unggulan', ph: 'mis. Matematika, Bahasa Inggris' }, { k: 'ekskul', label: 'Ekstrakurikuler', ph: 'mis. KIR, Tapak Suci' },
        { k: 'prestasi', label: 'Prestasi', penuh: true, ph: 'mis. Juara 2 OSN Matematika tingkat kabupaten' }, { k: 'cita_cita', label: 'Cita-cita' },
        { k: 'rencana_jurusan', label: 'Rencana jurusan kelas XI', tipe: 'pilih', opsi: K.JURUSAN, bantu: 'Untuk siswa kelas X yang akan naik ke kelas XI.' },
        { k: 'rencana_kuliah', label: 'Rencana kuliah (prodi — kampus)', ph: 'mis. Teknik Informatika — ITB' }, { k: 'jalur_lanjut', label: 'Jalur studi lanjut / setelah lulus', tipe: 'pilih', opsi: K.JALUR }],
      bk ? [{ k: 'hasil_tes', label: 'Hasil asesmen / tes minat', penuh: true, ph: 'mis. Minat RIASEC: Investigative – Realistic' }, { k: 'rekomendasi_bk', label: 'Rekomendasi Guru BK', tipe: 'area', baris: 3, bantu: 'Mengisi rekomendasi menandai angket sebagai Direkomendasikan.' }] : []);
  },
  kartuBM: function (r) {
    var baris = [['Bakat', r.bakat], ['Minat', r.minat], ['Mapel unggulan', r.mapel_unggul], ['Ekstrakurikuler', r.ekskul], ['Prestasi', r.prestasi], ['Cita-cita', r.cita_cita], ['Rencana jurusan XI', r.rencana_jurusan], ['Rencana kuliah', r.rencana_kuliah], ['Jalur studi lanjut', r.jalur_lanjut], ['Hasil asesmen', r.hasil_tes]];
    return '<div class="bm-kartu"><div class="baris antara" style="margin-bottom:10px"><div><b>' + esc(r._nama) + '</b><div class="mini redup">' + esc(r._kelas) + ' · Tahun ajaran ' + esc(r.tahun_ajaran) + '</div></div>' + lencana(r.status, r.status === 'Direkomendasikan' ? 'hijau' : 'emas') + '</div>' +
      '<table class="t bm-t">' + baris.filter(function (x) { return x[1]; }).map(function (x) { return '<tr><td class="redup" style="width:36%">' + x[0] + '</td><td>' + esc(x[1]) + '</td></tr>'; }).join('') + '</table>' +
      (r.rekomendasi_bk ? '<div class="bm-rek">' + ik('award') + '<div><b>Rekomendasi Guru BK</b><div style="white-space:pre-wrap">' + esc(r.rekomendasi_bk) + '</div><div class="mini redup">' + esc(r.BK || '') + '</div></div></div>' : '') + '</div>';
  },
  bakatPengaju: function (ctx, rows, head) {
    var K = this, sw = Sesi.me.role === 'SW', r = rows[0];
    ctx.el.innerHTML = head + '<div style="height:16px"></div>' + (sw ? '<div class="info" style="margin-bottom:14px">' + ik('star') + '<span>Isi angket bakat & minat agar Guru BK dapat membantu memilih <b>jurusan kelas XI</b> dan merencanakan <b>studi lanjut / kuliah</b>. Angket dapat diubah sampai Guru BK memberi rekomendasi.</span></div>' : '') +
      (rows.length ? '<div class="grid g2">' + rows.map(function (x) { return kartu('', K.kartuBM(x) + (sw && x.status !== 'Direkomendasikan' ? '<div style="margin-top:12px"><button class="btn emas kecil" data-aksi="bm-ubah" data-id="' + esc(x.id) + '">' + ik('edit', 'k') + ' Perbarui Angket</button></div>' : '')); }).join('') + '</div>'
        : kartu('', kosong(sw ? 'Kamu belum mengisi angket bakat & minat.' : 'Guru BK belum mencatat bakat & minat Ananda.', 'star') + (sw ? '<div class="tengah" style="margin-top:12px"><button class="btn emas" data-aksi="bm-isi">' + ik('plus', 'k') + ' Isi Angket Bakat & Minat</button></div>' : '')));
    var form = function (row) {
      UI.formModal({ judul: row ? 'Perbarui Angket Bakat & Minat' : 'Angket Bakat & Minat', bidang: K.BIDANG_BM(false), nilai: row || { cita_cita: '' }, tombol: 'Simpan Angket', sukses: 'Angket tersimpan.',
        simpan: function (x) { if (row) x.id = row.id; return TS('res.save', { r: 'bakat-minat', row: x }, ctx); } });
    };
    ctx.aksi('bm-isi', function () { form(null); });
    ctx.aksi('bm-ubah', function (x) { form(rows.filter(function (y) { return y.id === x.id; })[0]); });
    return r;
  },

  /* ---------- tab staf: sesi, home visit, bakat-minat, berkas, catatan ---------- */
  t_sesi: function (ctx, h, head) {
    var rows = h[0], siswa = h[1], bln = F.hariIni().slice(0, 7), unik = {};
    rows.forEach(function (r) { unik[r.NIS] = 1; });
    ctx.el.innerHTML = head + '<div class="grid g4" style="margin:16px 0 18px">' + kpi({ t: 'Sesi Bulan Ini', n: rows.filter(function (r) { return String(r.tanggal).slice(0, 7) === bln; }).length, ikon: 'chat' }) +
      kpi({ t: 'Sedang Berjalan', n: rows.filter(function (r) { return r.status !== 'Selesai'; }).length, ikon: 'refresh', warna: 'emas' }) + kpi({ t: 'Selesai', n: rows.filter(function (r) { return r.status === 'Selesai'; }).length, ikon: 'checkCircle', warna: 'biru' }) +
      kpi({ t: 'Siswa Didampingi', n: Object.keys(unik).length, ikon: 'users', warna: 'ungu' }) + '</div><div id="t-ksl"></div>';
    Sumber.tabel($('#t-ksl', ctx.el), ctx, rows, {
      r: 'konseling', judul: 'Sesi Konseling', ikon: 'chat', tulis: Konseling.bk(), satuan: 'Sesi Konseling', labelHapus: 'topik', tombolTambah: 'Catat Sesi', urutAwal: ['tanggal', -1], cariJuga: ['uraian', 'NIS'],
      kolom: [{ k: 'tanggal', label: 'Tanggal', fmt: function (v) { return F.tgl(v); } }, { k: '_nama', label: 'Siswa', fmt: function (v, r) { return selSiswa(v, r); } }, { k: 'topik', label: 'Topik', fmt: function (v, r) { return '<b>' + esc(v) + '</b><div class="mini redup potong" style="max-width:280px">' + esc(r.uraian || '') + '</div>'; } },
        { k: 'tindak_lanjut', label: 'Tindak Lanjut' }, { k: 'status', label: 'Status', fmt: function (v) { return lencana(v || 'Berjalan', v === 'Selesai' ? 'hijau' : 'emas'); } }, { k: 'BK', label: 'Konselor' }],
      filter: [{ k: 'status', label: 'Status' }, { k: '_kelas', label: 'Kelas' }],
      nilaiBaru: { tanggal: F.hariIni(), status: 'Berjalan' },
      bidang: [{ k: 'NIS', label: 'Siswa', tipe: 'pilih', wajib: true, penuh: true, opsi: opsiSiswa(siswa) }, { k: 'tanggal', label: 'Tanggal', tipe: 'tanggal', wajib: true }, { k: 'status', label: 'Status', tipe: 'pilih', kosong: false, opsi: ['Berjalan', 'Proses', 'Selesai'] },
        { k: 'topik', label: 'Topik', wajib: true, penuh: true, daftar: ['Motivasi belajar', 'Konflik teman sebaya', 'Manajemen waktu', 'Masalah keluarga', 'Perencanaan karier/studi lanjut', 'Kedisiplinan', 'Kesehatan mental'] },
        { k: 'uraian', label: 'Uraian sesi', tipe: 'area', baris: 4 }, { k: 'tindak_lanjut', label: 'Rencana tindak lanjut', tipe: 'area', baris: 2 }],
      klik: function (r) { UI.modal({ judul: 'Konseling · ' + r._nama, isi: '<table class="t">' + [['Tanggal', F.tgl(r.tanggal, true)], ['Kelas', r._kelas], ['Topik', r.topik], ['Uraian', r.uraian], ['Tindak lanjut', r.tindak_lanjut], ['Status', r.status], ['Konselor', r.BK]].map(function (x) { return '<tr><td class="redup" style="width:28%">' + x[0] + '</td><td style="white-space:pre-wrap">' + esc(x[1] || '–') + '</td></tr>'; }).join('') + '</table>' }); }
    });
  },
  t_catatan: function (ctx, h, head) {
    ctx.el.innerHTML = head + '<div class="info" style="margin:16px 0">' + ik('info') + '<span>Catatan bertanda <b>Tampil ke orang tua</b> dapat dibaca orang tua di aplikasi. Catatan lain hanya untuk BK, Kepala Sekolah, dan admin.</span></div><div id="t-cbk"></div>';
    Sumber.tabel($('#t-cbk', ctx.el), ctx, h[0], {
      r: 'catatan-bk', judul: 'Catatan Perkembangan Siswa', ikon: 'heart', tulis: Konseling.bk(), satuan: 'Catatan', labelHapus: 'kategori', tombolTambah: 'Tambah Catatan', urutAwal: ['tanggal', -1], cariJuga: ['catatan', 'NIS'],
      kolom: [{ k: 'tanggal', label: 'Tanggal', fmt: function (v) { return F.tgl(v); } }, { k: '_nama', label: 'Siswa', fmt: function (v, r) { return selSiswa(v, r); } }, { k: 'kategori', label: 'Kategori' }, { k: 'catatan', label: 'Catatan', fmt: function (v) { return '<div class="potong" style="max-width:340px">' + esc(v) + '</div>'; } },
        { k: 'tampil_ke_ortu', label: 'Orang Tua', fmt: function (v) { return v === 'Y' ? '<span class="lencana hijau">' + ik('eye', 'k') + ' Tampil</span>' : '<span class="lencana">' + ik('lock', 'k') + ' Internal</span>'; } }, { k: 'BK', label: 'BK' }],
      filter: [{ k: 'kategori', label: 'Kategori' }, { k: '_kelas', label: 'Kelas' }],
      nilaiBaru: { tanggal: F.hariIni(), tampil_ke_ortu: 'N' },
      bidang: [{ k: 'NIS', label: 'Siswa', tipe: 'pilih', wajib: true, penuh: true, opsi: opsiSiswa(h[1]) }, { k: 'tanggal', label: 'Tanggal', tipe: 'tanggal', wajib: true }, { k: 'kategori', label: 'Kategori', tipe: 'pilih', wajib: true, opsi: ['Belajar', 'Sosial', 'Pribadi', 'Karier', 'Keluarga', 'Ibadah & Akhlak'] },
        { k: 'catatan', label: 'Catatan', tipe: 'area', baris: 4, wajib: true }, { k: 'tampil_ke_ortu', label: 'Visibilitas', tipe: 'centang', teks: 'Tampilkan ke orang tua', penuh: true }]
    });
  },
  t_homevisit: function (ctx, h, head) {
    var K = this, rows = h[0], siswa = h[1], bln = F.hariIni().slice(0, 7), hari = F.hariIni();
    var akan = rows.filter(function (r) { return r.status === 'Direncanakan' && r.tanggal >= hari; }).sort(function (a, b) { return a.tanggal < b.tanggal ? -1 : 1; });
    ctx.el.innerHTML = head + '<div class="grid g4" style="margin:16px 0 18px">' + kpi({ t: 'Kunjungan Terencana', n: akan.length, ikon: 'calendar', warna: 'ungu', k: akan[0] ? 'terdekat ' + F.tgl(akan[0].tanggal) : 'belum ada jadwal' }) +
      kpi({ t: 'Selesai Bulan Ini', n: rows.filter(function (r) { return r.status === 'Selesai' && String(r.tanggal).slice(0, 7) === bln; }).length, ikon: 'checkCircle', warna: 'biru' }) +
      kpi({ t: 'Total Kunjungan', n: rows.filter(function (r) { return r.status === 'Selesai'; }).length, ikon: 'home' }) + kpi({ t: 'Siswa Dikunjungi', n: Object.keys(rows.reduce(function (a, r) { if (r.status === 'Selesai') a[r.NIS] = 1; return a; }, {})).length, ikon: 'users', warna: 'emas' }) + '</div>' +
      '<div class="info" style="margin-bottom:14px">' + ik('info') + '<span>Saat kunjungan disimpan dengan status <b>Direncanakan</b>, orang tua menerima pemberitahuan WhatsApp (bila saklar WA aktif) dan dapat melihat jadwalnya di aplikasi. Setelah kunjungan, ubah status menjadi <b>Selesai</b> lalu cetak <b>Berita Acara</b>.</span></div><div id="t-hv"></div>';
    Sumber.tabel($('#t-hv', ctx.el), ctx, rows, {
      r: 'home-visit', judul: 'Home Visit (Kunjungan Rumah)', ikon: 'home', tulis: K.bk(), satuan: 'Home Visit', labelHapus: 'tujuan', tombolTambah: 'Rencanakan Kunjungan', urutAwal: ['tanggal', -1], cariJuga: ['tujuan', 'hasil', 'NIS'],
      hapus: function (r) { return r.status !== 'Selesai' || Sesi.punya('SA'); },
      kolom: [{ k: 'tanggal', label: 'Jadwal', fmt: function (v, r) { return '<b>' + F.tgl(v) + '</b><div class="mini redup">' + esc(r.jam || '–') + '</div>'; } }, { k: '_nama', label: 'Siswa', fmt: function (v, r) { return selSiswa(v, r); } },
        { k: 'tujuan', label: 'Tujuan', fmt: function (v, r) { return '<div class="potong" style="max-width:300px">' + esc(v) + '</div>' + (r.yang_ditemui ? '<div class="mini redup">Ditemui: ' + esc(r.yang_ditemui) + (r.hubungan ? ' (' + esc(r.hubungan) + ')' : '') + '</div>' : ''); } },
        { k: 'petugas', label: 'Petugas' }, { k: 'status', label: 'Status', fmt: function (v) { return lencana(v, v === 'Selesai' ? 'hijau' : v === 'Dibatalkan' ? 'merah' : 'ungu'); } }],
      filter: [{ k: 'status', label: 'Status' }, { k: '_kelas', label: 'Kelas' }],
      aksiLain: function (r) { return r.status === 'Selesai' ? '<button class="tbl-ikon" title="Cetak Berita Acara" data-aksi="ba-hv" data-id="' + esc(r.id) + '">' + ik('print') + '</button>' : ''; },
      nilaiBaru: { tanggal: hari, jam: '13:30', status: 'Direncanakan' },
      bidang: [{ k: 'NIS', label: 'Siswa', tipe: 'pilih', wajib: true, penuh: true, opsi: opsiSiswa(siswa) }, { k: 'tanggal', label: 'Tanggal kunjungan', tipe: 'tanggal', wajib: true }, { k: 'jam', label: 'Jam', tipe: 'jam' },
        { k: 'status', label: 'Status', tipe: 'pilih', kosong: false, opsi: ['Direncanakan', 'Selesai', 'Dibatalkan'] },
        { k: 'tujuan', label: 'Tujuan kunjungan', wajib: true, penuh: true, daftar: ['Menindaklanjuti ketidakhadiran siswa', 'Silaturahmi & pendampingan belajar', 'Pembinaan kedisiplinan', 'Pendampingan masalah keluarga', 'Pendampingan rencana jurusan / studi lanjut'] },
        { k: 'alamat', label: 'Alamat', penuh: true, bantu: 'Kosongkan untuk memakai alamat di data siswa.' },
        { k: 'petugas', label: 'Petugas', ph: 'Nama Guru BK / pendamping' }, { k: 'yang_ditemui', label: 'Pihak yang ditemui' }, { k: 'hubungan', label: 'Hubungan dengan siswa', daftar: ['Ayah', 'Ibu', 'Wali', 'Kakek / Nenek', 'Kakak', 'Lainnya'] },
        { k: 'hasil', label: 'Hasil kunjungan', tipe: 'area', baris: 3, bantu: 'Wajib diisi saat status Selesai.' }, { k: 'kesepakatan', label: 'Kesepakatan dengan orang tua', tipe: 'area', baris: 2, bantu: 'Ditampilkan kepada orang tua setelah kunjungan Selesai.' },
        { k: 'tindak_lanjut', label: 'Rencana tindak lanjut', tipe: 'area', baris: 2 }, { k: 'dokumentasi', label: 'Tautan dokumentasi (opsional)', tipe: 'url', penuh: true, ph: 'https://drive.google.com/…', bantu: 'Simpan foto kegiatan di Google Drive, lalu tempel tautannya.' }],
      klik: function (r) {
        var m = UI.modal({ judul: 'Home Visit · ' + r._nama, isi: '<table class="t">' + [['Jadwal', F.tgl(r.tanggal, true) + (r.jam ? ', pukul ' + r.jam : '')], ['Kelas', r._kelas], ['Orang tua', r._ortu], ['Alamat', r.alamat], ['Tujuan', r.tujuan], ['Petugas', r.petugas], ['Ditemui', r.yang_ditemui ? r.yang_ditemui + (r.hubungan ? ' (' + r.hubungan + ')' : '') : ''], ['Hasil', r.hasil], ['Kesepakatan', r.kesepakatan], ['Tindak lanjut', r.tindak_lanjut], ['Status', r.status]]
          .map(function (x) { return '<tr><td class="redup" style="width:26%">' + x[0] + '</td><td style="white-space:pre-wrap">' + esc(x[1] || '–') + '</td></tr>'; }).join('') + '</table>' +
          (r.dokumentasi ? '<p style="margin-top:10px"><a class="btn kecil" href="' + esc(r.dokumentasi) + '" target="_blank" rel="noopener">' + ik('link', 'k') + ' Buka dokumentasi</a></p>' : ''),
          kaki: r.status === 'Selesai' ? '<button class="btn emas" data-ba>' + ik('print', 'k') + ' Cetak Berita Acara</button>' : '' });
        var b = $('[data-ba]', m.el); if (b) b.onclick = function () { m.tutup(); K.suratBA(r); };
      }
    });
    ctx.aksi('ba-hv', function (x) { K.suratBA(rows.filter(function (r) { return r.id === x.id; })[0]); });
  },
  bar: function (judul, hit, total) {
    var ks = Object.keys(hit).sort(function (a, b) { return hit[b] - hit[a]; });
    return '<div class="bm-dist"><div class="mini redup" style="margin-bottom:8px">' + esc(judul) + '</div>' + (ks.length ? ks.map(function (k) { var p = total ? Math.round(hit[k] / total * 100) : 0;
      return '<div class="bm-baris"><span class="bm-lbl">' + esc(k) + '</span><span class="bm-jalur"><i style="width:' + p + '%"></i></span><span class="bm-n">' + hit[k] + '</span></div>'; }).join('') : '<div class="mini redup">Belum ada data.</div>') + '</div>';
  },
  t_bakat: function (ctx, h, head) {
    var K = this, rows = h[0], siswa = h[1], jur = {}, jal = {}, x = rows.filter(function (r) { return /^X$/i.test(String(r._tingkat)); });
    x.forEach(function (r) { var k = r.rencana_jurusan || 'Belum mengisi'; jur[k] = (jur[k] || 0) + 1; });
    rows.forEach(function (r) { if (r.jalur_lanjut) jal[r.jalur_lanjut] = (jal[r.jalur_lanjut] || 0) + 1; });
    var tunggu = rows.filter(function (r) { return r.status === 'Diisi Siswa'; }).length;
    ctx.el.innerHTML = head + '<div class="grid g4" style="margin:16px 0 18px">' + kpi({ t: 'Angket Masuk', n: rows.length, ikon: 'clipboard', k: 'tahun ajaran berjalan & sebelumnya' }) +
      kpi({ t: 'Menunggu Rekomendasi', n: tunggu, ikon: 'clock', warna: tunggu ? 'emas' : '', k: 'diisi siswa' }) + kpi({ t: 'Direkomendasikan', n: rows.filter(function (r) { return r.status === 'Direkomendasikan'; }).length, ikon: 'award', warna: 'biru' }) +
      kpi({ t: 'Kelas X (penjurusan)', n: x.length, ikon: 'layers', warna: 'ungu', k: 'calon kelas XI' }) + '</div>' +
      kartu('Peta Minat Studi', '<div class="grid g2">' + K.bar('Rencana jurusan kelas XI (siswa kelas X)', jur, x.length) + K.bar('Jalur studi lanjut / setelah lulus', jal, rows.length) + '</div>', { ikon: 'chart' }) + '<div style="height:16px"></div><div id="t-bm"></div>';
    Sumber.tabel($('#t-bm', ctx.el), ctx, rows, {
      r: 'bakat-minat', judul: 'Pemantapan Bakat & Minat', ikon: 'star', tulis: K.bk(), satuan: 'Bakat & Minat', labelHapus: '_nama', tombolTambah: 'Catat Bakat & Minat', urutAwal: ['diperbarui', -1], cariJuga: ['bakat', 'minat', 'cita_cita', 'rencana_kuliah'],
      kolom: [{ k: '_nama', label: 'Siswa', fmt: function (v, r) { return selSiswa(v, r); } }, { k: 'bakat', label: 'Bakat & Minat', fmt: function (v, r) { return esc(v || '–') + '<div class="mini redup">' + esc(r.minat || '') + '</div>'; } },
        { k: 'rencana_jurusan', label: 'Jurusan XI', fmt: function (v) { return v ? lencana(v, v === 'IPA' ? 'hijau' : v === 'IPS' ? 'biru' : v === 'Bahasa' ? 'ungu' : '') : '<span class="redup">–</span>'; } },
        { k: 'rencana_kuliah', label: 'Rencana Kuliah', fmt: function (v, r) { return esc(v || '–') + '<div class="mini redup">' + esc(r.jalur_lanjut || '') + '</div>'; } },
        { k: 'status', label: 'Status', fmt: function (v) { return lencana(v, v === 'Direkomendasikan' ? 'hijau' : 'emas'); } }],
      filter: [{ k: '_kelas', label: 'Kelas' }, { k: 'rencana_jurusan', label: 'Jurusan XI' }, { k: 'status', label: 'Status' }],
      aksiLain: function (r) { return (/^X$/i.test(String(r._tingkat)) ? '<button class="tbl-ikon" title="Formulir pemilihan jurusan XI" data-aksi="srt" data-j="jurusan-xi" data-nis="' + esc(r.NIS) + '">' + ik('layers') + '</button>' : '') + '<button class="tbl-ikon" title="Lembar rencana jurusan kuliah" data-aksi="srt" data-j="jurusan-kuliah" data-nis="' + esc(r.NIS) + '">' + ik('graduation') + '</button>'; },
      bidang: function (row) { var b = K.BIDANG_BM(true, siswa); if (row && row.id) b[0] = Object.assign({}, b[0], { kosong: false, opsi: [[row.NIS, row._nama + ' · ' + row._kelas]] }); return b; },
      klik: function (r) { UI.modal({ judul: 'Bakat & Minat · ' + r._nama, isi: K.kartuBM(r) }); }
    });
    ctx.aksi('srt', function (d) { K.buatSurat(d.j, { NIS: d.nis }); });
  },
  t_berkas: function (ctx, h, head) {
    var K = this, rows = h[0], sumber = { siswa: h[1], hv: h[2] }, bk = K.bk();
    ctx.el.innerHTML = head + '<div class="info" style="margin:16px 0">' + ik('info') + '<span>Pilih format, pilih siswa, lalu lengkapi isian. Data siswa, wali kelas, poin, riwayat home visit, dan angket bakat-minat <b>terisi otomatis</b>. Nomor surat dibuat otomatis dan tersimpan di arsip untuk dicetak ulang.</span></div>' +
      '<div class="sbk-grid">' + K.SURAT.map(function (s) {
        return '<div class="sbk-kartu"><span class="sbk-ik">' + ik(s[2]) + '</span><div class="isi-lebar"><b>' + esc(s[1]) + '</b><p>' + esc(s[3]) + '</p></div>' + (bk ? '<button class="btn emas kecil" data-aksi="srt-baru" data-j="' + s[0] + '">' + ik('plus', 'k') + ' Buat</button>' : '') + '</div>';
      }).join('') + '</div><div style="height:16px"></div><div id="t-sbk"></div>';
    Sumber.tabel($('#t-sbk', ctx.el), ctx, rows, {
      r: 'surat-bk', judul: 'Arsip Surat BK', ikon: 'folder', tulis: bk, satuan: 'Surat', labelHapus: 'nomor', tombolTambah: 'Buat Surat', urutAwal: ['dibuat', -1], cariJuga: ['nomor', 'perihal', 'NIS'],
      tambah: function () { K.pilihJenis(sumber); }, ubah: function () { return false; },
      kolom: [{ k: 'tanggal', label: 'Tanggal', fmt: function (v) { return F.tgl(v); } }, { k: 'nomor', label: 'Nomor', fmt: function (v) { return '<span class="mono kecil">' + esc(v) + '</span>'; } },
        { k: '_label', label: 'Jenis Surat' }, { k: '_nama', label: 'Siswa', fmt: function (v, r) { return selSiswa(v, r); } }, { k: 'dibuat_oleh', label: 'Dibuat oleh' }],
      filter: [{ k: '_label', label: 'Jenis' }, { k: '_kelas', label: 'Kelas' }],
      aksiLain: function (r) { return '<button class="tbl-ikon" title="Cetak" data-aksi="srt-cetak" data-id="' + esc(r.id) + '">' + ik('print') + '</button>' + (bk ? '<button class="tbl-ikon" title="Ubah isian" data-aksi="srt-ubah" data-id="' + esc(r.id) + '">' + ik('edit') + '</button>' : ''); },
      klik: function (r) { K.cetakArsip(r); }
    });
    var cari = function (id) { return rows.filter(function (r) { return r.id === id; })[0]; };
    ctx.aksi('srt-baru', function (d) { K.buatSurat(d.j, {}, sumber); });
    ctx.aksi('srt-cetak', function (d) { K.cetakArsip(cari(d.id)); });
    ctx.aksi('srt-ubah', function (d) { var r = cari(d.id); K.buatSurat(r.jenis, { NIS: r.NIS }, sumber, r); });
  },

  /* ---------- kumpulan surat: alur buat → simpan (bernomor) → cetak ---------- */
  pilihJenis: function (sumber) {
    var K = this, m = UI.modal({ judul: 'Pilih Format Surat', isi: '<div class="sbk-pilih">' + K.SURAT.map(function (s) { return '<button class="sbk-opsi" data-j="' + s[0] + '"><span class="sbk-ik">' + ik(s[2]) + '</span><span><b>' + esc(s[1]) + '</b><small>' + esc(s[3]) + '</small></span></button>'; }).join('') + '</div>' });
    $$('[data-j]', m.el).forEach(function (b) { b.onclick = function () { m.tutup(); K.buatSurat(b.dataset.j, {}, sumber); }; });
  },
  suratBA: function (hv) {
    var K = this;
    if (!hv) return;
    Q('res.list', { r: 'surat-bk' }).then(function (arsip) {
      var ada = arsip.filter(function (s) { return s.jenis === 'ba-hv' && (K.json(s.data).id_hv === hv.id); })[0];
      if (ada) return K.cetakArsip(ada);
      K.buatSurat('ba-hv', { NIS: hv.NIS, id_hv: hv.id }, { hv: [hv] });
    }, UI.galat);
  },
  buatSurat: function (jenis, awal, sumber, lama) {
    var K = this; awal = awal || {}; sumber = sumber || {};
    var lanjut = function (nis, idHv) {
      Q('bk.profil', { NIS: nis }).then(function (p) {
        var data = lama ? K.json(lama.data) : {}, hv = null;
        if (jenis === 'ba-hv') { idHv = idHv || data.id_hv; hv = (sumber.hv || []).concat(p.homevisit || []).filter(function (x) { return x.id === idHv; })[0] || null; if (!hv) return UI.toast('Data home visit tidak ditemukan.', 'galat'); }
        var f = K.formSurat(jenis, p, data, hv), judul = (lama ? 'Ubah ' : '') + K.label(jenis) + ' · ' + p.siswa.nama;
        UI.formModal({ judul: judul, lebar: 'lebar', bidang: [{ k: 'tanggal', label: 'Tanggal surat', tipe: 'tanggal', wajib: true }].concat(f.bidang), nilai: Object.assign({ tanggal: lama ? lama.tanggal : F.hariIni() }, f.nilai, data),
          atas: '<div class="sbk-ringkas">' + avatar(p.siswa.nama) + '<div><b>' + esc(p.siswa.nama) + '</b><small>' + esc(p.siswa.kelas) + ' · NIS ' + esc(p.siswa.NIS) + ' · Orang tua: ' + esc(p.siswa.nama_ortu || '–') + (p.poin ? ' · ' + p.poin + ' poin' : '') + '</small></div></div>' + (lama ? '<div class="mini redup" style="margin:-4px 0 10px">Nomor tetap: <b>' + esc(lama.nomor) + '</b></div>' : ''),
          tombol: 'Simpan & Cetak', sukses: false,
          simpan: function (x) {
            var tgl = x.tanggal; delete x.tanggal; if (hv) x.id_hv = hv.id;
            var row = { jenis: jenis, NIS: nis, tanggal: tgl, data: JSON.stringify(Object.assign({}, x, hv ? { hv: K.ringkasHV(hv) } : {})) }; if (lama) row.id = lama.id;
            return T('res.save', { r: 'surat-bk', row: row });
          },
          setelah: function (row) { UI.toast('Surat ' + row.nomor + ' tersimpan di arsip.', 'sukses'); K.cetakSurat(row, p); if (Router.saatIni === 'konseling') Router.muatUlang(); } });
      }, UI.galat);
    };
    if (awal.NIS) return lanjut(awal.NIS, awal.id_hv);
    if (jenis === 'ba-hv') {
      var hvs = (sumber.hv || []).filter(function (r) { return r.status === 'Selesai'; });
      if (!hvs.length) return UI.toast('Belum ada home visit berstatus Selesai. Catat hasil kunjungan di tab Home Visit terlebih dahulu.', 'galat');
      return UI.formModal({ judul: K.label(jenis), lebar: 'sempit', tombol: 'Lanjut', sukses: false, bidang: [{ k: 'id_hv', label: 'Pilih kunjungan', tipe: 'pilih', wajib: true, penuh: true, opsi: hvs.map(function (r) { return [r.id, F.tgl(r.tanggal) + ' · ' + r._nama + ' · ' + r.tujuan]; }) }],
        simpan: function (x) { return x.id_hv; }, setelah: function (id) { var r = hvs.filter(function (y) { return y.id === id; })[0]; lanjut(r.NIS, r.id); } });
    }
    UI.formModal({ judul: K.label(jenis), lebar: 'sempit', tombol: 'Lanjut', sukses: false, bidang: [{ k: 'NIS', label: 'Siswa', tipe: 'pilih', wajib: true, penuh: true, opsi: opsiSiswa(sumber.siswa || []) }],
      simpan: function (x) { return x.NIS; }, setelah: function (nis) { lanjut(nis); } });
  },
  ringkasHV: function (r) { var o = {}; ['tanggal', 'jam', 'alamat', 'tujuan', 'petugas', 'yang_ditemui', 'hubungan', 'hasil', 'kesepakatan', 'tindak_lanjut'].forEach(function (k) { o[k] = r[k] || ''; }); return o; },
  formSurat: function (jenis, p, data, hv) {
    var s = p.siswa, bm = p.bakat || {}, t0 = new Date(F.hariIni() + 'T00:00:00Z'); t0.setUTCDate(t0.getUTCDate() + (t0.getUTCDay() === 6 ? 2 : 1)); var besok = t0.toISOString().slice(0, 10);
    var tk = p.poin >= 75 ? 3 : p.poin >= 50 ? 2 : 1;
    var pel = (p.pelanggaran || []).slice(0, 8).map(function (x) { return '- ' + F.tgl(x.tanggal) + ': ' + x.nama + ' (' + x.poin + ' poin)'; }).join('\n');
    var B = {
      panggilan: { bidang: [{ k: 'tanggal_hadir', label: 'Hari/tanggal kehadiran', tipe: 'tanggal', wajib: true }, { k: 'jam', label: 'Pukul', tipe: 'jam', wajib: true }, { k: 'tempat', label: 'Tempat', wajib: true, penuh: true },
          { k: 'keperluan', label: 'Keperluan', tipe: 'area', baris: 2, wajib: true }, { k: 'menghadap', label: 'Menghadap', penuh: true }],
        nilai: { tanggal_hadir: besok, jam: '09:00', tempat: 'Ruang Bimbingan dan Konseling', keperluan: 'Membicarakan perkembangan belajar dan perilaku Ananda di sekolah', menghadap: p.petugas.nama + ' (Guru BK)' } },
      'ba-hv': { bidang: [{ tipe: 'html', k: '_hv', html: hv ? '<div class="sbk-hv"><b>' + esc(F.tgl(hv.tanggal, true)) + (hv.jam ? ', pukul ' + esc(hv.jam) : '') + '</b> · ' + esc(hv.tujuan) + '<div class="mini redup">Ditemui: ' + esc(hv.yang_ditemui || '–') + ' · Hasil: ' + esc(String(hv.hasil || '').slice(0, 140)) + '…</div></div>' : '' },
          { k: 'pendamping', label: 'Petugas pendamping (opsional)', penuh: true, ph: 'mis. Wali kelas' }, { k: 'catatan', label: 'Catatan tambahan (opsional)', tipe: 'area', baris: 2 }],
        nilai: { pendamping: p.wali.nama ? p.wali.nama + ' (Wali Kelas)' : '' } },
      sp: { bidang: [{ k: 'tingkat', label: 'Tingkat peringatan', tipe: 'pilih', kosong: false, opsi: [['1', 'SP 1 — Peringatan pertama'], ['2', 'SP 2 — Peringatan kedua'], ['3', 'SP 3 — Peringatan terakhir']] }, { k: 'poin', label: 'Akumulasi poin', tipe: 'angka', min: 0 },
          { k: 'pelanggaran', label: 'Pelanggaran yang dilakukan', tipe: 'area', baris: 5, wajib: true, bantu: 'Terisi otomatis dari catatan kedisiplinan; dapat disunting.' },
          { k: 'ketentuan', label: 'Ketentuan / pembinaan', tipe: 'area', baris: 3, wajib: true }, { k: 'hadir_ortu', label: 'Orang tua', tipe: 'centang', teks: 'Orang tua/wali diminta hadir ke sekolah', penuh: true }],
        nilai: { tingkat: String(tk), poin: p.poin, pelanggaran: pel || '- ', hadir_ortu: tk >= 2 ? 'Y' : 'N',
          ketentuan: ['', 'Siswa wajib mengikuti pembinaan Guru BK dan tidak mengulangi pelanggaran.', 'Siswa wajib mengikuti pembinaan intensif bersama orang tua, Guru BK, dan wali kelas, serta menandatangani surat perjanjian.', 'Apabila siswa kembali melanggar, sekolah dapat mengembalikan siswa kepada orang tua/wali sesuai tata tertib sekolah.'][tk] } },
      'jurusan-xi': { bidang: [{ k: 'pilihan_1', label: 'Pilihan jurusan 1', tipe: 'pilih', wajib: true, opsi: ['IPA', 'IPS', 'Bahasa'] }, { k: 'pilihan_2', label: 'Pilihan jurusan 2', tipe: 'pilih', opsi: ['IPA', 'IPS', 'Bahasa'] },
          { k: 'nilai', label: 'Capaian nilai pendukung', penuh: true, ph: 'mis. Rata-rata rapor 85; Matematika 88, Biologi 86' }, { k: 'alasan', label: 'Alasan memilih', tipe: 'area', baris: 2, wajib: true },
          { k: 'hasil_tes', label: 'Hasil asesmen minat', penuh: true }, { k: 'rekomendasi', label: 'Rekomendasi Guru BK', tipe: 'area', baris: 2 },
          { k: 'keputusan', label: 'Jurusan yang direkomendasikan', tipe: 'pilih', opsi: ['IPA', 'IPS', 'Bahasa'] }],
        nilai: { pilihan_1: ['IPA', 'IPS', 'Bahasa'].indexOf(bm.rencana_jurusan) >= 0 ? bm.rencana_jurusan : (s.program || ''), pilihan_2: '', alasan: bm.minat ? 'Sesuai minat pada bidang ' + bm.minat + (bm.cita_cita || s.cita_cita ? ' dan cita-cita menjadi ' + (bm.cita_cita || s.cita_cita) : '') + '.' : '',
          hasil_tes: bm.hasil_tes || '', rekomendasi: bm.rekomendasi_bk || '', keputusan: ['IPA', 'IPS', 'Bahasa'].indexOf(bm.rencana_jurusan) >= 0 ? bm.rencana_jurusan : '' } },
      'jurusan-kuliah': { bidang: [{ k: 'kampus_1', label: 'Pilihan 1 — Perguruan tinggi', wajib: true }, { k: 'prodi_1', label: 'Pilihan 1 — Program studi', wajib: true }, { k: 'kampus_2', label: 'Pilihan 2 — Perguruan tinggi' }, { k: 'prodi_2', label: 'Pilihan 2 — Program studi' },
          { k: 'kampus_3', label: 'Pilihan 3 — Perguruan tinggi' }, { k: 'prodi_3', label: 'Pilihan 3 — Program studi' }, { k: 'jalur', label: 'Jalur seleksi', tipe: 'pilih', opsi: Konseling.JALUR },
          { k: 'dukungan', label: 'Dukungan orang tua', tipe: 'pilih', opsi: ['Mendukung penuh', 'Mendukung dengan catatan', 'Perlu dibicarakan kembali'] }, { k: 'alasan', label: 'Alasan & pertimbangan', tipe: 'area', baris: 2 },
          { k: 'rekomendasi', label: 'Rekomendasi Guru BK', tipe: 'area', baris: 2 }],
        nilai: (function () { var rk = String(bm.rencana_kuliah || '').split(/\s+[—-]\s+/); return { prodi_1: rk[0] || '', kampus_1: rk[1] || '', jalur: bm.jalur_lanjut || '', dukungan: 'Mendukung penuh', alasan: bm.minat ? 'Minat pada ' + bm.minat + '; mapel unggulan ' + (bm.mapel_unggul || '-') + '.' : '', rekomendasi: bm.rekomendasi_bk || '' }; })() },
      perjanjian: { bidang: [{ k: 'masalah', label: 'Latar belakang / permasalahan', tipe: 'area', baris: 2, wajib: true }, { k: 'janji', label: 'Isi janji (satu janji per baris)', tipe: 'area', baris: 4, wajib: true },
          { k: 'konsekuensi', label: 'Konsekuensi bila melanggar', tipe: 'area', baris: 2, wajib: true }, { k: 'saksi', label: 'Saksi', penuh: true }],
        nilai: { masalah: pel ? 'telah melakukan pelanggaran tata tertib sekolah dengan akumulasi ' + p.poin + ' poin' : 'permasalahan yang telah dibahas bersama Guru BK',
          janji: 'Tidak akan mengulangi pelanggaran tata tertib sekolah.\nMengikuti kegiatan belajar dengan tertib dan tepat waktu.\nBersedia mengikuti pembinaan dari Guru BK dan wali kelas.',
          konsekuensi: 'Saya bersedia menerima sanksi sesuai tata tertib sekolah, termasuk dikembalikan kepada orang tua/wali.', saksi: p.wali.nama ? p.wali.nama + ' (Wali Kelas)' : '' } }
    };
    return B[jenis];
  },
  cetakArsip: function (row) {
    var K = this; if (!row) return;
    Q('bk.profil', { NIS: row.NIS }).then(function (p) { K.cetakSurat(row, p); }, UI.galat);
  },
  cetakSurat: function (row, p) {
    var d = Konseling.json(row.data), s = p.siswa, sk = Cetak.sekolah(), K = Konseling;
    var info = function (k, v) { return '<div>' + k + '</div><div>:</div><div>' + v + '</div>'; };
    var idSiswa = '<div class="dok-isian">' + info('Nama', '<b>' + esc(s.nama) + '</b>') + info('Kelas', esc(s.kelas)) + info('NIS / NISN', esc(s.NIS) + (s.NISN ? ' / ' + esc(s.NISN) : '')) + '</div>';
    var hari = function (t) { var x = new Date(String(t).slice(0, 10) + 'T00:00:00Z'); return isNaN(x) ? '' : ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', "Jum'at", 'Sabtu'][x.getUTCDay()]; };
    var p_ = function (t) { return '<p class="sbk-p">' + t + '</p>'; }, br = function (t) { return esc(t || '').replace(/\n/g, '<br>'); };
    var ks = { jabatan: 'Kepala ' + sk.nama, nama: sk.kepala_sekolah, nip: sk.nip_kepala, atas: 'Mengetahui,' };
    var bk = { jabatan: 'Guru Bimbingan dan Konseling', nama: p.petugas.nama, nip: p.petugas.nip };
    var wali = { jabatan: 'Wali Kelas', nama: p.wali.nama, nip: p.wali.nip };
    var ortu = { jabatan: 'Orang Tua / Wali', nama: s.nama_ortu };
    var siswaT = { jabatan: 'Siswa', nama: s.nama, nip: 'NIS ' + s.NIS, nipLabel: '' };
    var isi = '', judul = K.label(row.jenis);
    if (row.jenis === 'panggilan') {
      isi = '<div class="dok-isian sbk-surat">' + info('Nomor', esc(row.nomor)) + info('Lampiran', '–') + info('Perihal', '<b>' + esc(row.perihal || 'Panggilan Orang Tua/Wali') + '</b>') + '</div>' +
        '<p style="margin-top:4mm">Kepada Yth.<br>Bapak/Ibu Orang Tua/Wali dari:</p>' + idSiswa + '<p>di Tempat</p>' +
        p_("<i>Assalamu'alaikum warahmatullahi wabarakatuh,</i>") + p_('Dengan hormat, sehubungan dengan ' + esc(String(d.keperluan || '').replace(/^\w/, function (c) { return c.toLowerCase(); })) + ', kami mengharap kehadiran Bapak/Ibu di sekolah pada:') +
        '<div class="dok-isian">' + info('Hari, tanggal', esc(hari(d.tanggal_hadir) + ', ' + F.tgl(d.tanggal_hadir, true))) + info('Pukul', esc(d.jam || '') + ' WIB – selesai') + info('Tempat', esc(d.tempat || '')) + info('Menghadap', esc(d.menghadap || '')) + '</div>' +
        p_('Mengingat pentingnya acara tersebut, kami mohon Bapak/Ibu dapat hadir tepat waktu. Atas perhatian dan kerja samanya kami ucapkan terima kasih.') + p_("<i>Wassalamu'alaikum warahmatullahi wabarakatuh.</i>") +
        Cetak.ttd({ tanggal: row.tanggal, tempat: sk.kota, baris: [[ks, bk]] }) +
        '<div class="sbk-potong"><b>TANDA TERIMA SURAT PANGGILAN</b> · ' + esc(row.nomor) + '<div class="dok-isian" style="margin-top:6px">' + info('Nama siswa', esc(s.nama) + ' (' + esc(s.kelas) + ')') + info('Diterima oleh', '..............................................') + info('Tanggal / paraf', '..............................................') + '</div></div>';
      return Cetak.buka(judul + ' - ' + s.nama, Cetak.kop() + isi + Cetak.kaki(), { gaya: K.gaya });
    }
    if (row.jenis === 'ba-hv') {
      var hv = d.hv || (p.homevisit || []).filter(function (x) { return x.id === d.id_hv; })[0] || {};
      isi = Cetak.judul('BERITA ACARA KUNJUNGAN RUMAH (HOME VISIT)', row.nomor) +
        p_('Pada hari ini <b>' + esc(hari(hv.tanggal)) + '</b>, tanggal <b>' + esc(F.tgl(hv.tanggal, true)) + '</b>' + (hv.jam ? ' pukul <b>' + esc(hv.jam) + ' WIB</b>' : '') + ', kami yang bertanda tangan di bawah ini telah melaksanakan kunjungan rumah (home visit) terhadap peserta didik:') +
        '<div class="dok-isian">' + info('Nama', '<b>' + esc(s.nama) + '</b>') + info('Kelas / NIS', esc(s.kelas) + ' / ' + esc(s.NIS)) + info('Orang tua / wali', esc(s.nama_ortu || '–')) + info('Alamat', esc(hv.alamat || s.alamat || '–')) + info('Petugas', esc(hv.petugas || p.petugas.nama) + (d.pendamping ? ', ' + esc(d.pendamping) : '')) + '</div>' +
        p_('dengan uraian sebagai berikut:') +
        '<table class="sbk-t"><tbody>' + [['Tujuan kunjungan', hv.tujuan], ['Pihak yang ditemui', (hv.yang_ditemui || '–') + (hv.hubungan ? ' (' + hv.hubungan + ')' : '')], ['Hasil kunjungan', hv.hasil], ['Kesepakatan', hv.kesepakatan], ['Rencana tindak lanjut', hv.tindak_lanjut]].concat(d.catatan ? [['Catatan', d.catatan]] : [])
          .map(function (x, i) { return '<tr><td style="width:6mm" class="tengah">' + (i + 1) + '</td><td style="width:42mm"><b>' + x[0] + '</b></td><td>' + br(x[1] || '–') + '</td></tr>'; }).join('') + '</tbody></table>' +
        p_('Demikian berita acara ini dibuat dengan sebenarnya untuk dipergunakan sebagaimana mestinya.') +
        Cetak.ttd({ tanggal: row.tanggal, tempat: sk.kota, baris: [[{ jabatan: 'Pihak yang ditemui', nama: hv.yang_ditemui || s.nama_ortu }, Object.assign({}, bk, { jabatan: 'Petugas / Guru BK', nama: hv.petugas || p.petugas.nama })], { blok: [ks], rata: 'tengah' }] });
    } else if (row.jenis === 'sp') {
      var t = +d.tingkat || 1, lbl = ['', 'PERTAMA (SP-1)', 'KEDUA (SP-2)', 'KETIGA (SP-3)'][t];
      isi = Cetak.judul('SURAT PERINGATAN ' + lbl, row.nomor) + p_('Kepala ' + esc(sk.nama) + ' melalui Guru Bimbingan dan Konseling memberikan peringatan kepada peserta didik:') + idSiswa +
        p_('Berdasarkan catatan kedisiplinan, peserta didik tersebut telah melanggar tata tertib sekolah' + (d.poin ? ' dengan akumulasi <b>' + esc(d.poin) + ' poin</b>' : '') + ', antara lain:') +
        '<div class="sbk-kotak">' + br(d.pelanggaran) + '</div>' +
        p_('Sehubungan dengan hal tersebut, sekolah memberikan <b>Surat Peringatan ' + (t === 3 ? 'Ketiga (terakhir)' : t === 2 ? 'Kedua' : 'Pertama') + '</b> dengan ketentuan:') + '<div class="sbk-kotak">' + br(d.ketentuan) + '</div>' +
        (d.hadir_ortu === 'Y' ? p_('Orang tua/wali dimohon hadir ke sekolah untuk membicarakan pembinaan bersama Guru BK dan wali kelas.') : '') +
        p_('Demikian surat peringatan ini disampaikan agar menjadi perhatian dan dipatuhi. Atas kerja sama Bapak/Ibu kami ucapkan terima kasih.') +
        Cetak.ttd({ tanggal: row.tanggal, tempat: sk.kota, baris: [[wali, bk], [Object.assign({ atas: 'Diterima oleh,' }, ortu), siswaT], { blok: [ks], rata: 'tengah' }] });
    } else if (row.jenis === 'jurusan-xi') {
      isi = Cetak.judul('FORMULIR PEMILIHAN JURUSAN / PEMINATAN KELAS XI', row.nomor, 'Tahun Ajaran ' + Sesi.setting('TA_AKTIF', '')) + p_('Data peserta didik:') +
        '<div class="dok-isian">' + info('Nama', '<b>' + esc(s.nama) + '</b>') + info('Kelas / NIS', esc(s.kelas) + ' / ' + esc(s.NIS)) + info('Tempat, tgl lahir', esc(s.ttl || '–')) + info('Orang tua / wali', esc(s.nama_ortu || '–')) + info('Cita-cita', esc((p.bakat || {}).cita_cita || s.cita_cita || '–')) + '</div>' +
        '<table class="sbk-t"><tbody>' + [['Pilihan jurusan 1', d.pilihan_1], ['Pilihan jurusan 2', d.pilihan_2], ['Bakat & minat', [(p.bakat || {}).bakat, (p.bakat || {}).minat].filter(Boolean).join(' · ')], ['Capaian nilai pendukung', d.nilai], ['Alasan memilih', d.alasan], ['Hasil asesmen minat', d.hasil_tes], ['Rekomendasi Guru BK', d.rekomendasi], ['Jurusan yang direkomendasikan', d.keputusan]]
          .map(function (x) { return '<tr><td style="width:52mm"><b>' + x[0] + '</b></td><td>' + br(x[1] || '–') + '</td></tr>'; }).join('') + '</tbody></table>' +
        '<p class="sbk-p" style="margin-top:3mm"><b>Pernyataan orang tua/wali:</b> Kami telah membaca dan menyetujui pilihan jurusan putra/putri kami sebagaimana tersebut di atas, serta mendukung proses belajarnya di jurusan tersebut.</p>' +
        Cetak.ttd({ tanggal: row.tanggal, tempat: sk.kota, baris: [[ortu, siswaT], [wali, bk], { blok: [ks], rata: 'tengah' }] });
    } else if (row.jenis === 'jurusan-kuliah') {
      isi = Cetak.judul('LEMBAR RENCANA STUDI LANJUT & PILIHAN JURUSAN KULIAH', row.nomor) + idSiswa +
        '<table class="sbk-t"><thead><tr><th style="width:12mm">No</th><th>Perguruan Tinggi</th><th>Program Studi</th></tr></thead><tbody>' + [1, 2, 3].map(function (i) { return '<tr><td class="tengah">' + i + '</td><td>' + esc(d['kampus_' + i] || '–') + '</td><td>' + esc(d['prodi_' + i] || '–') + '</td></tr>'; }).join('') + '</tbody></table>' +
        '<div class="dok-isian" style="margin-top:3mm">' + info('Jalur seleksi', esc(d.jalur || '–')) + info('Dukungan orang tua', esc(d.dukungan || '–')) + info('Bakat & minat', esc([(p.bakat || {}).bakat, (p.bakat || {}).minat].filter(Boolean).join(' · ') || '–')) + '</div>' +
        '<table class="sbk-t"><tbody>' + [['Alasan & pertimbangan', d.alasan], ['Rekomendasi Guru BK', d.rekomendasi]].map(function (x) { return '<tr><td style="width:52mm"><b>' + x[0] + '</b></td><td>' + br(x[1] || '–') + '</td></tr>'; }).join('') + '</tbody></table>' +
        Cetak.ttd({ tanggal: row.tanggal, tempat: sk.kota, baris: [[ortu, siswaT], [wali, bk], { blok: [ks], rata: 'tengah' }] });
    } else if (row.jenis === 'perjanjian') {
      var janji = String(d.janji || '').split(/\n+/).map(function (x) { return x.replace(/^\s*(\d+[.)]|[-•])\s*/, '').trim(); }).filter(Boolean);
      isi = Cetak.judul('SURAT PERJANJIAN', row.nomor) + p_('Yang bertanda tangan di bawah ini:') +
        '<div class="dok-isian">' + info('Nama', '<b>' + esc(s.nama) + '</b>') + info('Kelas / NIS', esc(s.kelas) + ' / ' + esc(s.NIS)) + info('Alamat', esc(s.alamat || '–')) + info('Orang tua / wali', esc(s.nama_ortu || '–')) + '</div>' +
        p_('Sehubungan dengan ' + esc(d.masalah || '') + ', dengan ini saya menyatakan dan <b>berjanji</b>:') +
        '<ol class="sbk-janji">' + janji.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol>' +
        p_('Apabila saya melanggar perjanjian ini, ' + esc(String(d.konsekuensi || '').replace(/^saya\s+/i, 'saya ')) ) +
        p_('Surat perjanjian ini saya buat dengan sadar tanpa paksaan dari pihak mana pun, disaksikan oleh orang tua/wali dan pihak sekolah.') +
        Cetak.ttd({ tanggal: row.tanggal, tempat: sk.kota, baris: [[ortu, Object.assign({}, siswaT, { jabatan: 'Siswa yang berjanji,', cap: '<span class="mini" style="border:1px dashed #9ca3af;padding:2px 6px;border-radius:4px">materai bila perlu</span>' })],
          [bk, d.saksi ? { jabatan: 'Saksi', nama: String(d.saksi).replace(/\s*\(.*\)\s*$/, '') } : wali], { blok: [ks], rata: 'tengah' }] });
    }
    Cetak.buka(judul + ' - ' + s.nama, Cetak.kop() + isi + Cetak.kaki(), { gaya: K.gaya });
  },
  gaya: '.sbk-p{text-align:justify;margin:2.4mm 0}.sbk-surat{margin-bottom:2mm}.sbk-kotak{border:1px solid #cdd9d2;border-radius:4px;padding:2.4mm 3mm;margin:1.6mm 0 2.4mm;font-size:10pt}.sbk-t{margin:2mm 0 3mm}.sbk-t td{font-size:10pt}' +
    '.sbk-janji{margin:1mm 0 2.4mm 5mm;padding-left:4mm}.sbk-janji li{margin:1mm 0}.sbk-potong{border-top:1.2px dashed #9ca3af;margin-top:8mm;padding-top:3mm;font-size:9.5pt}.sbk-potong .dok-isian{font-size:9.5pt}'
};

Router.daftar('konseling', {
  judul: 'Konseling BK', kerangka: 'tabel',
  sub: function () { var r = Sesi.me ? Sesi.me.role : ''; return r === 'OT' ? 'Konsultasi dengan Guru BK, catatan pendampingan & kunjungan rumah' : r === 'SW' ? 'Ruang cerita & konsultasi dengan Guru BK' : 'Konsultasi siswa & orang tua · sesi konseling · home visit · bakat-minat · kumpulan surat'; },
  muat: function (q) {
    var rl = Sesi.me ? Sesi.me.role : '', tab = q.tab || 'konsultasi', sis = ['res.list', { r: 'siswa' }];
    if (rl === 'SW') return tab === 'bakat' ? [['res.list', { r: 'bakat-minat' }]] : [['konsul.list', {}]];
    if (rl === 'OT') return tab === 'bakat' ? [['res.list', { r: 'bakat-minat' }]] : tab === 'catatan' ? [['res.list', { r: 'catatan-bk' }], ['res.list', { r: 'home-visit' }]] : [['konsul.list', {}], ['res.list', { r: 'home-visit' }]];
    return ({ sesi: [['res.list', { r: 'konseling' }], sis], homevisit: [['res.list', { r: 'home-visit' }], sis], bakat: [['res.list', { r: 'bakat-minat' }], sis],
      berkas: [['res.list', { r: 'surat-bk' }], sis, ['res.list', { r: 'home-visit' }]], catatan: [['res.list', { r: 'catatan-bk' }], sis] })[tab] || [['konsul.list', {}]];
  },
  render: function (ctx) {
    return muatData(ctx).then(function (h) {
      if (ctx.basi()) return;
      var K = Konseling, rl = Sesi.me.role, daftar = K.tabs(rl), tab = ctx.q.tab || 'konsultasi';
      if (!daftar.some(function (t) { return t[0] === tab; })) tab = 'konsultasi';
      var head = UI.tab(daftar, tab);
      ctx.aksi('tab', function (d) { var q = d.v === 'konsultasi' ? {} : { tab: d.v }; if (ctx.q.NIS) q.NIS = ctx.q.NIS; Router.ke('konseling', q); });
      if (rl === 'SW' || rl === 'OT') return K.halPengaju(ctx, h, tab, head);
      K['t_' + tab](ctx, h, head);
    });
  }
});

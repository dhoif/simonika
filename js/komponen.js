/* =====================================================================
 * SIMONIKA Terpadu — komponen: Tabel, Grafik SVG, XLSX, Cetak, QR, Pemindai
 * Semua buatan sendiri (tanpa CDN). jsQR dimuat hanya bila BarcodeDetector tidak ada.
 * ===================================================================== */

/* ---------- TABEL: cari · filter · urut · halaman · pilih · ekspor Excel/PDF ---------- */
var Tabel = {
  buat: function (wadah, o) {
    if (!wadah) return;
    var st = o.st || {}; st.q = st.q || ''; st.hal = st.hal || 1; st.f = st.f || {};
    if (st.urut === undefined && o.urutAwal) { st.urut = o.urutAwal[0]; st.arah = o.urutAwal[1] || 1; }
    var kunci = o.kunci || 'id', per = o.perHalaman || 15, pilih = o.pilih ? (st.pilih = st.pilih || {}) : null;
    var kolom = o.kolom.filter(function (c) { return c && c.layar !== false; });   // layar:false = kolom khusus ekspor
    var opsiF = (o.filter || []).map(function (f) {
      var ops = f.opsi || Array.from(new Set(o.data.map(function (r) { return r[f.k]; }).filter(function (v) { return v !== '' && v != null; }))).sort();
      return { k: f.k, label: f.label, opsi: ops.map(function (x) { return Array.isArray(x) ? x : [x, x]; }) };
    });
    wadah.className = 'kartu rapat'; wadah.classList.add('tabel-k'); if (o.kelasK) o.kelasK.split(' ').forEach(function (k) { if (k) wadah.classList.add(k); });
    wadah.innerHTML = (o.judul ? '<div class="kartu-kepala" style="padding-bottom:14px;margin:0">' + '<h3>' + (o.ikon ? ik(o.ikon) : '') + esc(o.judul) + '</h3>' + (o.kananJudul || '') + '</div>' : '') +
      (o.tanpaAlat ? '' : '<div class="tabel-alat">' + (o.cari === false ? '' : '<div class="cari">' + ik('search', 'k') + '<input class="masukan" data-t="q" placeholder="' + esc(o.cari || 'Cari…') + '" value="' + esc(st.q) + '"></div>') +
      opsiF.map(function (f) { return '<select class="masukan" data-t="f" data-k="' + esc(f.k) + '" style="width:auto;min-width:130px"><option value="">' + esc(f.label) + ': Semua</option>' + f.opsi.map(function (x) { return '<option value="' + esc(x[0]) + '"' + (String(st.f[f.k] || '') === String(x[0]) ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join('') + '</select>'; }).join('') +
      '<div class="baris" style="margin-left:auto;gap:6px">' + (o.alat || '') + (o.ekspor ? '<button class="btn kecil" data-t="xlsx" title="Unduh Excel">' + ik('excel', 'k') + ' Excel</button><button class="btn kecil" data-t="pdf" title="Cetak / simpan PDF">' + ik('print', 'k') + ' PDF</button>' : '') + '</div></div>') +
      '<div class="tabel-bungkus"><table class="t' + (o.responsif === false ? '' : ' responsif') + '"><thead></thead><tbody></tbody></table></div><div class="tabel-kaki"></div>';
    var thead = $('thead', wadah), tbody = $('tbody', wadah), kaki = $('.tabel-kaki', wadah);
    function nilaiTeks(r, c) { var v = c.ekspor ? c.ekspor(r) : r[c.k]; return v == null ? '' : String(v); }
    function tersaring() {
      var q = st.q.toLowerCase().trim(), rows = o.data.filter(function (r) {
        if (o.saring && !o.saring(r, st)) return false;
        for (var k in st.f) if (st.f[k] !== '' && st.f[k] != null && String(r[k]) !== String(st.f[k])) return false;
        if (!q) return true;
        return kolom.some(function (c) { return c.cari !== false && nilaiTeks(r, c).toLowerCase().indexOf(q) >= 0; }) || (o.cariJuga || []).some(function (k) { return String(r[k] || '').toLowerCase().indexOf(q) >= 0; });
      });
      if (st.urut) {
        var c = kolom.find(function (x) { return x.k === st.urut; }) || { k: st.urut };
        rows = rows.slice().sort(function (a, b) {
          var x = c.nilaiUrut ? c.nilaiUrut(a) : a[c.k], y = c.nilaiUrut ? c.nilaiUrut(b) : b[c.k];
          var nx = parseFloat(x), ny = parseFloat(y);
          if (!isNaN(nx) && !isNaN(ny) && String(nx) === String(x).trim() && String(ny) === String(y).trim()) return (nx - ny) * st.arah;
          return String(x == null ? '' : x).localeCompare(String(y == null ? '' : y), 'id', { numeric: true }) * st.arah;
        });
      }
      return rows;
    }
    function gambar() {
      var rows = tersaring(), total = rows.length, jHal = Math.max(1, Math.ceil(total / per));
      if (st.hal > jHal) st.hal = jHal;
      var awal = (st.hal - 1) * per, tampil = rows.slice(awal, awal + per);
      thead.innerHTML = '<tr>' + (pilih ? '<th style="width:36px"><input type="checkbox" data-t="semua" aria-label="Pilih semua"></th>' : '') + (o.nomor ? '<th class="no">No</th>' : '') + kolom.map(function (c) {
        var u = c.urut !== false;
        return '<th class="' + (u ? 'urut ' : '') + (c.angka ? 'angka ' : '') + (st.urut === c.k ? (st.arah > 0 ? 'naik' : 'turun') : '') + '"' + (u ? ' data-urut="' + esc(c.k) + '"' : '') + (c.lebar ? ' style="width:' + c.lebar + '"' : '') + '>' + esc(c.label) + (u ? '<span class="panah">' + (st.urut === c.k ? (st.arah > 0 ? '▲' : '▼') : '↕') + '</span>' : '') + '</th>';
      }).join('') + (o.aksi ? '<th class="aksi">' + esc(o.labelAksi || '') + '</th>' : '') + '</tr>';
      tbody.innerHTML = tampil.length ? tampil.map(function (r, i) {
        var id = r[kunci];
        return '<tr data-i="' + (awal + i) + '"' + (o.klik ? ' class="klik"' : '') + '>' + (pilih ? '<td data-l="Pilih"><input type="checkbox" data-t="pilih" data-id="' + esc(id) + '"' + (pilih[id] ? ' checked' : '') + '></td>' : '') + (o.nomor ? '<td class="no" data-l="No">' + (awal + i + 1) + '</td>' : '') +
          kolom.map(function (c) { var v = r[c.k]; return '<td data-l="' + esc(c.label) + '" class="' + (c.angka ? 'angka ' : '') + (c.kelas || '') + '">' + (c.fmt ? c.fmt(v, r) : esc(v == null || v === '' ? '–' : v)) + '</td>'; }).join('') +
          (o.aksi ? '<td class="aksi">' + o.aksi(r) + '</td>' : '') + '</tr>';
      }).join('') : '<tr><td colspan="' + (kolom.length + (o.aksi ? 1 : 0) + (pilih ? 1 : 0) + (o.nomor ? 1 : 0)) + '" style="display:table-cell">' + kosong(st.q || Object.keys(st.f).some(function (k) { return st.f[k]; }) ? 'Tidak ada data yang cocok dengan pencarian/filter.' : (o.kosong || 'Belum ada data.'), o.ikonKosong) + '</td></tr>';
      var nPilih = pilih ? Object.keys(pilih).filter(function (k) { return pilih[k]; }).length : 0;
      kaki.innerHTML = '<span>' + (total ? 'Menampilkan ' + (awal + 1) + '–' + Math.min(total, awal + per) + ' dari ' + F.angka(total) : '0 data') + (nPilih ? ' · <b>' + nPilih + ' dipilih</b>' : '') + '</span>' + (jHal > 1 ? '<div class="halaman-nav">' + navHal(jHal) + '</div>' : '');
      wadah._tampil = rows;
      if (o.saatPilih) o.saatPilih(Object.keys(pilih || {}).filter(function (k) { return pilih[k]; }));
    }
    function navHal(j) {
      var h = st.hal, b = ['<button data-hal="' + (h - 1) + '"' + (h <= 1 ? ' disabled' : '') + '>‹</button>'], tampil = {};
      [1, 2, h - 1, h, h + 1, j - 1, j].forEach(function (x) { if (x >= 1 && x <= j) tampil[x] = 1; });
      var prev = 0; Object.keys(tampil).map(Number).sort(function (a, c) { return a - c; }).forEach(function (x) { if (x - prev > 1) b.push('<button disabled>…</button>'); b.push('<button data-hal="' + x + '" class="' + (x === h ? 'on' : '') + '">' + x + '</button>'); prev = x; });
      b.push('<button data-hal="' + (h + 1) + '"' + (h >= j ? ' disabled' : '') + '>›</button>'); return b.join('');
    }
    var cariT = debounce(function (v) { st.q = v; st.hal = 1; gambar(); }, 160);
    wadah.addEventListener('input', function (e) { if (e.target.dataset.t === 'q') cariT(e.target.value); });
    wadah.addEventListener('change', function (e) {
      var t = e.target;
      if (t.dataset.t === 'f') { st.f[t.dataset.k] = t.value; st.hal = 1; gambar(); }
      else if (t.dataset.t === 'pilih') { pilih[t.dataset.id] = t.checked; gambar(); }
      else if (t.dataset.t === 'semua') { tersaring().forEach(function (r) { pilih[r[kunci]] = t.checked; }); gambar(); }
    });
    wadah.addEventListener('click', function (e) {
      var th = e.target.closest('th[data-urut]'), hal = e.target.closest('[data-hal]'), tr = e.target.closest('tbody tr[data-i]'), x = e.target.closest('[data-t]');
      if (th) { var k = th.dataset.urut; st.arah = st.urut === k ? -st.arah : 1; st.urut = k; gambar(); return; }
      if (hal && !hal.disabled) { st.hal = +hal.dataset.hal; gambar(); wadah.scrollIntoView({ block: 'nearest' }); return; }
      if (x && x.dataset.t === 'xlsx') { Tabel.eksporXlsx(o, tersaring()); return; }
      if (x && x.dataset.t === 'pdf') { Tabel.eksporPdf(o, tersaring()); return; }
      if (tr && o.klik && !e.target.closest('button,a,input,select,label')) o.klik(wadah._tampil[+tr.dataset.i], e);
    });
    gambar();
    return { gambar: gambar, tersaring: tersaring, cari: function (v) { st.q = v || ''; st.hal = 1; gambar(); }, ulang: function () { st.hal = 1; gambar(); }, terpilih: function () { return Object.keys(pilih || {}).filter(function (k) { return pilih[k]; }); }, bersihkanPilihan: function () { Object.keys(pilih || {}).forEach(function (k) { delete pilih[k]; }); gambar(); }, data: function (d) { o.data = d; gambar(); } };
  },
  baris: function (o, rows) { var kol = o.kolom.filter(function (c) { return c && c.ekspor !== false; }); return [kol.map(function (c) { return c.label; })].concat(rows.map(function (r) { return kol.map(function (c) { var v = typeof c.ekspor === 'function' ? c.ekspor(r) : r[c.k]; return v == null ? '' : v; }); })); },
  eksporXlsx: function (o, rows) { var nama = (o.ekspor && o.ekspor.nama) || o.judul || 'Data'; XLSX.unduh(nama + ' ' + F.hariIni() + '.xlsx', [{ nama: nama.slice(0, 30), baris: Tabel.baris(o, rows) }]); },
  eksporPdf: function (o, rows) { var b = Tabel.baris(o, rows); Cetak.tabel((o.ekspor && o.ekspor.nama) || o.judul || 'Data', b[0], b.slice(1), (o.ekspor && o.ekspor.sub) || ''); }
};

/* ---------- GRAFIK SVG ---------- */
var WARNA = ['var(--grafik-1)', '#F2A81D', '#1a5fb4', '#c5221f', '#6b3fa0', '#2e8b57', '#e39a0e', '#5f8f80'];
var Grafik = {
  batang: function (data, o) {
    o = o || {}; var W = 600, H = o.tinggi || 220, pl = 34, pb = 34, pt = 18, n = data.length || 1;
    var maks = o.maks || Math.max.apply(null, data.map(function (d) { return +d.v || 0; }).concat([1]));
    var lebar = (W - pl - 10) / n, bw = Math.min(46, lebar * 0.62), s = '<svg class="grafik" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.judul || 'Grafik batang') + '">';
    for (var g = 0; g <= 4; g++) { var y = pt + (H - pt - pb) * g / 4; s += '<line class="grid-g" x1="' + pl + '" x2="' + W + '" y1="' + y + '" y2="' + y + '"/><text x="' + (pl - 6) + '" y="' + (y + 4) + '" text-anchor="end">' + Math.round(maks * (1 - g / 4)) + '</text>'; }
    data.forEach(function (d, i) {
      var v = +d.v || 0, h = (H - pt - pb) * v / maks, x = pl + lebar * i + (lebar - bw) / 2, y = H - pb - h;
      s += '<rect x="' + x + '" y="' + y + '" width="' + bw + '" height="' + Math.max(0, h) + '" rx="6" fill="' + (d.w || o.warna || WARNA[0]) + '"><title>' + esc(d.l) + ': ' + esc(o.fmt ? o.fmt(v) : v) + '</title></rect>';
      if (o.nilai !== false) s += '<text class="nilai" x="' + (x + bw / 2) + '" y="' + (y - 5) + '" text-anchor="middle">' + esc(o.fmt ? o.fmt(v) : v) + '</text>';
      s += '<text x="' + (x + bw / 2) + '" y="' + (H - pb + 16) + '" text-anchor="middle">' + esc(String(d.l).slice(0, 10)) + '</text>';
    });
    return s + '</svg>';
  },
  horizontal: function (data, o) {
    o = o || {}; var maks = o.maks || Math.max.apply(null, data.map(function (d) { return +d.v || 0; }).concat([1]));
    return '<div class="kolom" style="gap:10px">' + data.map(function (d, i) { var p = Math.max(0, Math.min(100, (+d.v || 0) / maks * 100)); return '<div><div class="baris antara kecil"><span class="potong" style="max-width:70%">' + esc(d.l) + '</span><b>' + esc(o.fmt ? o.fmt(d.v) : d.v) + '</b></div><div class="progres" style="margin-top:4px"><i style="width:' + p + '%;background:' + (d.w || o.warna || 'var(--grafik-1)') + '"></i></div></div>'; }).join('') + '</div>';
  },
  garis: function (label, seri, o) {
    o = o || {}; var W = 600, H = o.tinggi || 220, pl = 34, pb = 30, pt = 14, n = Math.max(1, label.length - 1);
    var maks = o.maks || Math.max.apply(null, [].concat.apply([1], seri.map(function (s) { return s.data.map(Number); })));
    var X = function (i) { return pl + (W - pl - 14) * i / n; }, Y = function (v) { return H - pb - (H - pt - pb) * (+v || 0) / maks; };
    var s = '<svg class="grafik" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.judul || 'Grafik garis') + '">';
    for (var g = 0; g <= 4; g++) { var y = pt + (H - pt - pb) * g / 4; s += '<line class="grid-g" x1="' + pl + '" x2="' + W + '" y1="' + y + '" y2="' + y + '"/><text x="' + (pl - 6) + '" y="' + (y + 4) + '" text-anchor="end">' + Math.round(maks * (1 - g / 4)) + '</text>'; }
    var lompat = Math.ceil(label.length / 10);
    label.forEach(function (l, i) { if (i % lompat === 0) s += '<text x="' + X(i) + '" y="' + (H - 8) + '" text-anchor="middle">' + esc(l) + '</text>'; });
    seri.forEach(function (sr, si) {
      var w = sr.warna || WARNA[si], pts = sr.data.map(function (v, i) { return X(i) + ',' + Y(v); }).join(' ');
      if (o.isi !== false && si === 0) s += '<polygon points="' + X(0) + ',' + (H - pb) + ' ' + pts + ' ' + X(sr.data.length - 1) + ',' + (H - pb) + '" fill="' + w + '" opacity=".1"/>';
      s += '<polyline points="' + pts + '" fill="none" stroke="' + w + '" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>';
      sr.data.forEach(function (v, i) { s += '<circle cx="' + X(i) + '" cy="' + Y(v) + '" r="3.5" fill="' + w + '"><title>' + esc(label[i]) + ' · ' + esc(sr.nama) + ': ' + v + '</title></circle>'; });
    });
    return s + '</svg>' + (seri.length > 1 ? Grafik.legenda(seri.map(function (sr, i) { return { l: sr.nama, w: sr.warna || WARNA[i] }; })) : '');
  },
  donat: function (data, o) {
    o = o || {}; var total = data.reduce(function (a, d) { return a + (+d.v || 0); }, 0) || 1, r = 52, c = 2 * Math.PI * r, sudah = 0;
    var s = '<div class="baris donat" style="gap:18px"><svg viewBox="0 0 140 140" style="width:' + (o.ukuran || 140) + 'px;flex:none" role="img" aria-label="' + esc(o.judul || 'Grafik donat') + '"><circle cx="70" cy="70" r="' + r + '" fill="none" stroke="var(--garis)" stroke-width="18"/>';
    data.forEach(function (d, i) { var p = (+d.v || 0) / total; if (!p) return; s += '<circle cx="70" cy="70" r="' + r + '" fill="none" stroke="' + (d.w || WARNA[i % WARNA.length]) + '" stroke-width="18" stroke-dasharray="' + (p * c) + ' ' + c + '" stroke-dashoffset="' + (-sudah * c) + '" transform="rotate(-90 70 70)"><title>' + esc(d.l) + ': ' + d.v + '</title></circle>'; sudah += p; });
    s += '<text x="70" y="68" text-anchor="middle" style="font:700 22px var(--f-judul);fill:var(--teks)">' + esc(o.tengah != null ? o.tengah : total) + '</text><text x="70" y="88" text-anchor="middle" style="font:600 11px var(--f-ui);fill:var(--teks-2)">' + esc(o.sub || 'total') + '</text></svg>';
    return s + '<div class="kolom" style="gap:6px;font-size:13px">' + data.map(function (d, i) { return '<div><i style="display:inline-block;width:10px;height:10px;border-radius:3px;background:' + (d.w || WARNA[i % WARNA.length]) + ';margin-right:8px"></i>' + esc(d.l) + ' · <b>' + esc(d.v) + '</b></div>'; }).join('') + '</div></div>';
  },
  cincin: function (persen, o) {
    o = o || {}; var u = o.ukuran || 84, r = u / 2 - 7, c = 2 * Math.PI * r, p = Math.max(0, Math.min(100, +persen || 0));
    return '<span class="cincin" style="width:' + u + 'px;height:' + u + 'px"><svg width="' + u + '" height="' + u + '"><circle cx="' + u / 2 + '" cy="' + u / 2 + '" r="' + r + '" fill="none" stroke="var(--garis)" stroke-width="8"/><circle cx="' + u / 2 + '" cy="' + u / 2 + '" r="' + r + '" fill="none" stroke="' + (o.warna || (p >= 80 ? 'var(--grafik-1)' : p >= 60 ? '#F2A81D' : '#c5221f')) + '" stroke-width="8" stroke-linecap="round" stroke-dasharray="' + (p / 100 * c) + ' ' + c + '" transform="rotate(-90 ' + u / 2 + ' ' + u / 2 + ')"/></svg><b style="font-size:' + Math.round(u / 4.6) + 'px">' + Math.round(p) + '%</b></span>';
  },
  progres: function (p, kls) { p = Math.max(0, Math.min(100, +p || 0)); return '<div class="progres ' + (kls || (p >= 100 ? 'merah' : '')) + '"><i style="width:' + p + '%"></i></div>'; },
  legenda: function (d) { return '<div class="legenda">' + d.map(function (x) { return '<span><i style="background:' + x.w + '"></i>' + esc(x.l) + '</span>'; }).join('') + '</div>'; }
};

/* ---------- XLSX: tulis (zip simpan, tanpa pustaka) & baca (DecompressionStream) ---------- */
var XLSX = (function () {
  var CRC = (function () { var t = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(b) { var c = 0xFFFFFFFF; for (var i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  var enc = new TextEncoder();
  function zip(files) {
    var lokal = [], pusat = [], off = 0;
    files.forEach(function (f) {
      var nama = enc.encode(f.nama), data = enc.encode(f.isi), crc = crc32(data);
      var h = new DataView(new ArrayBuffer(30)); h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(8, 0, true); h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, nama.length, true);
      lokal.push(new Uint8Array(h.buffer), nama, data);
      var c = new DataView(new ArrayBuffer(46)); c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true); c.setUint16(28, nama.length, true); c.setUint32(42, off, true);
      pusat.push(new Uint8Array(c.buffer), nama);
      off += 30 + nama.length + data.length;
    });
    var ukPusat = pusat.reduce(function (a, b) { return a + b.length; }, 0), e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, ukPusat, true); e.setUint32(16, off, true);
    return new Blob(lokal.concat(pusat, [new Uint8Array(e.buffer)]), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }
  function x(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ''); }
  function kolomHuruf(i) { var s = ''; i++; while (i) { var m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }
  function lembar(baris) {
    var lebar = (baris[0] || []).map(function (_, j) { return Math.min(60, Math.max(8, baris.slice(0, 200).reduce(function (m, r) { return Math.max(m, String(r[j] == null ? '' : r[j]).length + 2); }, 0))); });
    var s = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>' +
      lebar.map(function (w, j) { return '<col min="' + (j + 1) + '" max="' + (j + 1) + '" width="' + w + '" customWidth="1"/>'; }).join('') + '</cols><sheetData>';
    baris.forEach(function (r, i) {
      s += '<row r="' + (i + 1) + '">' + r.map(function (v, j) {
        var ref = kolomHuruf(j) + (i + 1), st = i === 0 ? ' s="1"' : '';
        if (typeof v === 'number' && isFinite(v)) return '<c r="' + ref + '"' + st + '><v>' + v + '</v></c>';
        return '<c r="' + ref + '" t="inlineStr"' + st + '><is><t xml:space="preserve">' + x(v == null ? '' : v) + '</t></is></c>';
      }).join('') + '</row>';
    });
    return s + '</sheetData>' + (baris.length > 1 ? '<autoFilter ref="A1:' + kolomHuruf(Math.max(0, (baris[0] || []).length - 1)) + baris.length + '"/>' : '') + '</worksheet>';
  }
  function unduh(namaBerkas, lembaran) {
    var f = [
      { nama: '[Content_Types].xml', isi: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' + lembaran.map(function (_, i) { return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'; }).join('') + '</Types>' },
      { nama: '_rels/.rels', isi: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' },
      { nama: 'xl/workbook.xml', isi: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' + lembaran.map(function (l, i) { return '<sheet name="' + x(String(l.nama || 'Data').replace(/[\\\/?*\[\]:]/g, ' ').slice(0, 31)) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; }).join('') + '</sheets></workbook>' },
      { nama: 'xl/_rels/workbook.xml.rels', isi: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + lembaran.map(function (_, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join('') + '<Relationship Id="rIdS" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>' },
      { nama: 'xl/styles.xml', isi: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF0F3D2E"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf/><xf fontId="1" fillId="2" applyFont="1" applyFill="1"/></cellXfs></styleSheet>' }
    ].concat(lembaran.map(function (l, i) { return { nama: 'xl/worksheets/sheet' + (i + 1) + '.xml', isi: lembar(l.baris) }; }));
    var a = document.createElement('a'); a.href = URL.createObjectURL(zip(f)); a.download = namaBerkas; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }
  /* ---- baca .xlsx / .csv → array baris (baris pertama = header) ---- */
  function inflate(data) {
    if (!window.DecompressionStream) return Promise.reject(new Error('Peramban tidak mendukung baca .xlsx. Simpan sebagai CSV lalu unggah.'));
    var ds = new DecompressionStream('deflate-raw'), w = ds.writable.getWriter(); w.write(data); w.close();
    return new Response(ds.readable).arrayBuffer().then(function (b) { return new Uint8Array(b); });
  }
  function bukaZip(buf) {
    var u = new Uint8Array(buf), dv = new DataView(buf), e = -1;
    for (var i = u.length - 22; i >= Math.max(0, u.length - 70000); i--) if (dv.getUint32(i, true) === 0x06054b50) { e = i; break; }
    if (e < 0) throw new Error('Berkas bukan .xlsx yang valid.');
    var n = dv.getUint16(e + 10, true), p = dv.getUint32(e + 16, true), daftar = {};
    for (var k = 0; k < n; k++) {
      var metode = dv.getUint16(p + 10, true), uk = dv.getUint32(p + 20, true), pn = dv.getUint16(p + 28, true), pe = dv.getUint16(p + 30, true), pk = dv.getUint16(p + 32, true), lo = dv.getUint32(p + 42, true);
      var nama = new TextDecoder().decode(u.subarray(p + 46, p + 46 + pn)), awal = lo + 30 + dv.getUint16(lo + 26, true) + dv.getUint16(lo + 28, true);
      daftar[nama] = { metode: metode, data: u.subarray(awal, awal + uk) };
      p += 46 + pn + pe + pk;
    }
    return daftar;
  }
  function teks(z, nama) { var f = z[nama]; if (!f) return Promise.resolve(''); return (f.metode === 8 ? inflate(f.data) : Promise.resolve(f.data)).then(function (b) { return new TextDecoder().decode(b); }); }
  function xmlTeks(n) { return n ? n.textContent : ''; }
  function baca(file) {
    if (/\.csv$/i.test(file.name) || file.type === 'text/csv') return file.text().then(csv);
    return file.arrayBuffer().then(function (buf) {
      var z = bukaZip(buf);
      return Promise.all([teks(z, 'xl/sharedStrings.xml'), teks(z, 'xl/workbook.xml'), teks(z, 'xl/_rels/workbook.xml.rels')]).then(function (h) {
        var P = new DOMParser(), ss = h[0] ? Array.prototype.map.call(P.parseFromString(h[0], 'application/xml').getElementsByTagName('si'), function (si) { return Array.prototype.map.call(si.getElementsByTagName('t'), xmlTeks).join(''); }) : [];
        var wb = P.parseFromString(h[1], 'application/xml'), s1 = wb.getElementsByTagName('sheet')[0], rid = s1 && (s1.getAttribute('r:id') || s1.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id'));
        var target = 'worksheets/sheet1.xml';
        if (rid && h[2]) Array.prototype.forEach.call(P.parseFromString(h[2], 'application/xml').getElementsByTagName('Relationship'), function (r) { if (r.getAttribute('Id') === rid) target = r.getAttribute('Target'); });
        return teks(z, 'xl/' + target.replace(/^\/?xl\//, '').replace(/^\//, '')).then(function (xs) {
          var doc = P.parseFromString(xs, 'application/xml'), out = [];
          Array.prototype.forEach.call(doc.getElementsByTagName('row'), function (row) {
            var r = [], ri = +row.getAttribute('r') - 1;
            Array.prototype.forEach.call(row.getElementsByTagName('c'), function (c) {
              var ref = c.getAttribute('r') || '', huruf = ref.replace(/\d+/g, ''), j = 0;
              for (var q = 0; q < huruf.length; q++) j = j * 26 + (huruf.charCodeAt(q) - 64); j--;
              var t = c.getAttribute('t'), v = xmlTeks(c.getElementsByTagName('v')[0]);
              r[j < 0 ? r.length : j] = t === 's' ? ss[+v] : t === 'inlineStr' ? Array.prototype.map.call(c.getElementsByTagName('t'), xmlTeks).join('') : t === 'b' ? (v === '1') : v;
            });
            out[ri >= 0 ? ri : out.length] = r;
          });
          return Array.prototype.map.call(out, function (r) { return Array.prototype.map.call(r || [], function (v) { return v == null ? '' : v; }); }).filter(function (r) { return r && r.some(function (v) { return String(v).trim() !== ''; }); });
        });
      });
    });
  }
  function csv(t) {
    var pem = (t.split('\n')[0].match(/;/g) || []).length > (t.split('\n')[0].match(/,/g) || []).length ? ';' : ',', rows = [], r = [], s = '', q = false;
    for (var i = 0; i < t.length; i++) {
      var c = t[i];
      if (q) { if (c === '"' && t[i + 1] === '"') { s += '"'; i++; } else if (c === '"') q = false; else s += c; }
      else if (c === '"') q = true; else if (c === pem) { r.push(s); s = ''; } else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; r.push(s); rows.push(r); r = []; s = ''; } else s += c;
    }
    if (s || r.length) { r.push(s); rows.push(r); }
    return rows.filter(function (x) { return x.some(function (v) { return String(v).trim() !== ''; }); });
  }
  function keObjek(rows) { var h = (rows[0] || []).map(function (x) { return String(x).trim(); }); return rows.slice(1).map(function (r) { var o = {}; h.forEach(function (k, i) { if (k) o[k] = r[i] == null ? '' : r[i]; }); return o; }); }
  function serialKeTanggal(v) { if (/^\d{5}(\.\d+)?$/.test(String(v))) { var d = new Date(Math.round((+v - 25569) * 86400e3)); return d.toISOString().slice(0, 10); } return v; }
  return { unduh: unduh, baca: baca, keObjek: keObjek, serialKeTanggal: serialKeTanggal };
})();

/* ---------- QR (vendor/qrcode.js) → SVG ---------- */
var QR = {
  svg: function (teks, o) {
    o = o || {};
    try {
      var q = qrcode(0, o.ec || 'M'); q.addData(String(teks)); q.make();
      var n = q.getModuleCount(), m = o.margin == null ? 2 : o.margin, d = '';
      for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (q.isDark(r, c)) d += 'M' + (c + m) + ' ' + (r + m) + 'h1v1h-1z';
      return '<svg viewBox="0 0 ' + (n + 2 * m) + ' ' + (n + 2 * m) + '" shape-rendering="crispEdges" role="img" aria-label="Kode QR"><rect width="100%" height="100%" fill="#fff"/><path d="' + d + '" fill="' + (o.warna || 'var(--teks)') + '"/></svg>';
    } catch (e) { return '<svg viewBox="0 0 10 10"><text x="1" y="6" font-size="2">QR galat</text></svg>'; }
  }
};

/* ---------- CETAK (jendela cetak → "Simpan sebagai PDF") ---------- */
var Cetak = {
  /* gaya dasar jendela cetak; kop (.kop2), tanda tangan (.ttd2) & kartu (.kid) ada di css/style.css agar layar = cetak */
  gaya: '@page{size:A4;margin:14mm 16mm}:root{--grafik-1:#154d3b;--teks:#11172a;--garis:#dfe7e2}html,body{background:#fff!important}body{font:10.5pt/1.5 "Source Sans 3",Arial,sans-serif;color:#11172a;margin:0;padding:0!important;display:block!important;min-height:0!important}h1,h2,h3,h4{margin:0;color:#092c22}' +
    'table{width:100%;border-collapse:collapse;font-size:9.5pt}th,td{border:1px solid #cdd9d2;padding:4px 7px;text-align:left;vertical-align:top}th{background:#092c22;color:#f4c135;font:700 8.5pt Arial,sans-serif;text-transform:uppercase;letter-spacing:.05em}tbody tr:nth-child(even) td{background:#f6faf8}' +
    '.kanan{text-align:right}.tengah{text-align:center}.qr svg{width:92px;height:92px}.mini{font-size:9pt;color:#4b5563}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}',
  /* buka jendela cetak; o = { lanskap, gaya, kartu } */
  buka: function (judul, isi, o) {
    o = o || {};
    var f = document.createElement('iframe'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'; document.body.appendChild(f);
    var d = f.contentDocument; d.open();
    d.write('<!doctype html><html lang="id"><head><meta charset="utf-8"><title>' + esc(judul) + '</title><base href="' + location.href.replace(/#.*$/, '') + '"><link rel="stylesheet" href="css/style.css"><style>' + Cetak.gaya + (o.lanskap ? '@page{size:A4 landscape;margin:10mm 12mm}' : '') + (o.gaya || '') + '</style></head><body class="lembar-cetak' + (o.kartu ? ' cetak-kartu' : '') + '">' + isi + '</body></html>');
    d.close();
    var t0 = Date.now(), selesai = false;
    var cetak = function () { if (selesai) return; selesai = true; try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { UI.galat(e); } setTimeout(function () { f.remove(); }, 60000); };
    (function tunggu() {                                    // tunggu logo/foto & font termuat (maks. 5 dtk) agar tidak tercetak kosong
      var belum = [].slice.call(d.images || []).some(function (i) { return !i.complete; }), font = !d.fonts || d.fonts.status === 'loaded';
      var css = [].slice.call(d.styleSheets || []).length >= 2;
      if ((belum || !font || !css) && Date.now() - t0 < 5000) return setTimeout(tunggu, 120);
      setTimeout(cetak, 180);
    })();
  },
  /* identitas sekolah = boot + profil dari server (bila ada) + bawaan kop */
  sekolah: function (p) {
    var o = {};
    [(Sesi.boot && Sesi.boot.sekolah) || {}, p || {}].forEach(function (x) { Object.keys(x).forEach(function (k) { if (x[k] != null && x[k] !== '') o[k] = x[k]; }); });
    o.nama = o.nama || Sesi.setting('NAMA_SEKOLAH', MEREK.sekolah);
    o.logo = o.logo || o.logo_id || '';
    o.logo_kop = o.logo_kop || o.logo_kop_id || '';                 // v1.7: logo sekolah khusus kop surat & kartu
    o.kop_induk = o.kop_induk || '';
    o.kop_cabang = o.kop_cabang || '';
    o.kota = o.kota_ttd || o.kota || 'Kota Anda';
    return o;
  },
  logoSrc: function (s, sz) {
    if (s.logo_kop) return Drive.gambar(s.logo_kop, sz || 400);
    if (s.logo) return Drive.gambar(s.logo, sz || 400);
    if (window.Logo && Logo.ada() && !(Logo.data && Logo.data.penuh === 'Y')) return Logo.data.i192;
    return '';
  },
  /* lambang cadangan bila sekolah belum mengunggah logo */
  lambang: function () { return '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="29" fill="#fff" stroke="#154d3b" stroke-width="3"/><circle cx="32" cy="32" r="23" fill="none" stroke="#f4c135" stroke-width="1.6" stroke-dasharray="2.4 2.2"/><g transform="translate(17 16) scale(1.25)" fill="none" stroke="#154d3b" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.5c-.7 1.4-2 2.3-2 3.8a2 2 0 0 0 4 0c0-1.5-1.3-2.4-2-3.8zM5 21v-6a7 7 0 0 1 14 0v6M2 21h20M9.5 21v-3a2.5 2.5 0 0 1 5 0v3M3.5 21v-8M20.5 21v-8"/></g></svg>'; },
  /* KOP SURAT (gambar 1): logo kiri · 4 baris rata tengah halaman · garis ganda hijau-emas */
  kop: function (p) {
    var s = Cetak.sekolah(p), src = Cetak.logoSrc(s);
    var kontak = [s.telepon ? 'Telp. ' + s.telepon : '', s.email ? 'Email: ' + s.email : '', s.website ? s.website : '', s.npsn ? 'NPSN ' + s.npsn : '', s.akreditasi ? 'Terakreditasi ' + s.akreditasi : ''].filter(Boolean);
    return '<header class="kop2"><div class="kop2-logo">' + (src ? '<img src="' + esc(src) + '" alt="Logo ' + esc(s.nama) + '">' : Cetak.lambang()) + '</div>' +
      '<div class="kop2-teks"><div class="k1">' + esc(String(s.kop_induk).toUpperCase()) + '</div><div class="k2">' + esc(String(s.kop_cabang).toUpperCase()) + '</div>' +
      '<div class="k3">' + esc(String(s.nama).toUpperCase()) + '</div>' + (s.alamat ? '<div class="k4">' + esc(s.alamat) + '</div>' : '') + (kontak.length ? '<div class="k5">' + esc(kontak.join('  ·  ')) + '</div>' : '') + '</div>' +
      '<div class="kop2-ruang" aria-hidden="true"></div></header><div class="kop2-garis" aria-hidden="true"></div>';
  },
  /* judul surat rata tengah + nomor */
  judul: function (teks, nomor, sub) {
    return '<div class="dok-judul"><h3>' + esc(teks) + '</h3>' + (nomor ? '<div class="dok-no">Nomor: ' + esc(nomor) + '</div>' : '') + (sub ? '<div class="dok-sub">' + esc(sub) + '</div>' : '') + '</div>';
  },
  nip: function (n, label) {
    n = String(n == null ? '' : n).trim(); if (!n) return '';
    if (/^(NIP|NBM|NIY|NUPTK|NIK|NIS)\b/i.test(n)) return n;
    return (label || (/^\d{18}$/.test(n.replace(/\s/g, '')) ? 'NIP' : 'NBM')) + '. ' + n;
  },
  titimangsa: function (tgl, tempat) { return (tempat || Cetak.sekolah().kota) + ', ' + F.tgl(tgl || F.hariIni(), true); },
  /* BLOK TANDA TANGAN — o = { tanggal, tempat, baris: [ [blok, blok], [blok] | {blok:[..], rata:'kanan'|'kiri'|'tengah'} ] }
     blok = { atas: 'Mengetahui,' | [..], jabatan, nama, nip, nipLabel, titimangsa: true, cap: html } */
  ttd: function (o) {
    o = o || {};
    var rows = (o.baris || []).map(function (r) { return Array.isArray(r) ? { blok: r } : r; });
    var adaTm = rows.some(function (r) { return r.blok.some(function (b) { return b && b.titimangsa; }); });
    if (!adaTm && o.tanggal !== false && rows.length) { var r0 = rows[0].blok; r0[r0.length - 1] = Object.assign({ titimangsa: true }, r0[r0.length - 1]); }
    var tm = Cetak.titimangsa(o.tanggal, o.tempat);
    return '<section class="ttd2">' + rows.map(function (r) {
      var isi = r.blok.map(function (b) {
        b = b || {}; var atas = [].concat(b.titimangsa ? [esc(tm)] : []).concat([].concat(b.atas || []));
        return { atas: atas, b: b };
      });
      return '<div class="tt-baris tt-k' + isi.length + (r.rata ? ' tt-' + r.rata : '') + '">' + isi.map(function (x) {
        var b = x.b, nip = Cetak.nip(b.nip, b.nipLabel);
        return '<div class="tt-blok"><div class="tt-atas">' + x.atas.map(function (t) { return '<span>' + t + '</span>'; }).join('') + '</div>' +
          '<div class="tt-jab">' + esc(b.jabatan || '') + '</div><div class="tt-ruang">' + (b.cap || '') + '</div>' +
          (b.nama ? '<div class="tt-nama">' + esc(b.nama) + '</div>' : '<div class="tt-nama tt-kosong"></div>') +
          '<div class="tt-nip">' + (nip ? esc(nip) : '&nbsp;') + '</div></div>';
      }).join('') + '</div>';
    }).join('') + '</section>';
  },
  /* kotak verifikasi QR (SP, kwitansi) */
  verif: function (url, teksHtml) { return '<div class="dok-verif"><div class="qr">' + QR.svg(url, { margin: 1, warna: '#092c22' }) + '</div><div>' + teksHtml + '</div></div>'; },
  kaki: function (teks) { return '<div class="dok-kaki">' + esc(teks || ('Dicetak dari SIMONIKA Terpadu · ' + F.tglJam(new Date(Date.now() + 7 * 3600e3).toISOString().replace('T', ' ')) + ' WIB' + ((Sesi.me || {}).nama ? ' · oleh ' + Sesi.me.nama : ''))) + '</div>'; },
  /* tabel umum (Excel/PDF dari Tabel) — o = { ttd: {...} | true, lanskap } */
  tabel: function (judul, kepala, baris, sub, o) {
    o = o || {}; var s = Cetak.sekolah();
    var ttd = o.ttd === true ? { baris: [{ blok: [{ jabatan: 'Kepala ' + s.nama, nama: s.kepala_sekolah, nip: s.nip_kepala }], rata: 'kanan' }] } : o.ttd;
    Cetak.buka(judul, Cetak.kop() + Cetak.judul(judul, '', sub || '') +
      '<table><thead><tr><th style="width:28px">No</th>' + kepala.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + baris.map(function (r, i) { return '<tr><td class="tengah">' + (i + 1) + '</td>' + r.map(function (v) { return '<td>' + esc(v) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>' +
      (ttd ? Cetak.ttd(ttd) : '') + Cetak.kaki(), { lanskap: o.lanskap || kepala.length > 7 });
  },
  kartuSiswa: function (daftar) { return KartuID.cetak(daftar.map(function (s) { return Object.assign({ jenis: 'siswa' }, s); })); }
};

/* ---------- KARTU IDENTITAS (gambar 2): tampilan layar = cetak CR80 85,6 × 54 mm ---------- */
var KartuID = {
  ikonFoto: { siswa: 'graduation', pegawai: 'user', ortu: 'users', pengguna: 'user' },
  qrTeks: function (c) { return c.kode ? appUrl() + '#/verifikasi?kid=' + c.kode : c.qr; },
  html: function (c, o) {
    o = o || {}; var s = Cetak.sekolah(), src = Cetak.logoSrc(s, 200);
    var foto = c.foto ? '<img src="' + esc(Drive.gambar(c.foto, 300)) + '" alt="Foto ' + esc(c.nama) + '">' : ikSvg(KartuID.ikonFoto[c.jenis] || 'user', 'width:42%;height:auto') + '<b>FOTO</b>';
    var alamat = String(s.alamat || '').replace(/\b(Kel|Kec)\.?\s+/g, '');
    return '<div class="kid-bingkai"><article class="kid kid-' + esc(c.jenis) + '" aria-label="' + esc(c.judul + ' ' + c.nama) + '">' +
      '<header class="kid-kepala"><div class="kid-logo">' + (src ? '<img src="' + esc(src) + '" alt="">' : Cetak.lambang()) + '</div><div class="kid-kop"><div class="kid-judul">' + esc(c.judul) + '</div><div class="kid-sekolah">' + esc(String(s.nama).toUpperCase()) + '</div><div class="kid-alamat">' + esc(alamat) + '</div></div></header>' +
      '<div class="kid-badan"><div class="kid-nama"><span>' + esc(c.nama) + '</span></div>' +
      '<div class="kid-kiri"><div class="kid-foto">' + foto + '</div><div class="kid-badge">' + esc(c.badge || '') + '</div></div>' +
      '<dl class="kid-data">' + (c.baris || []).map(function (b) { var v = b[1] == null || b[1] === '' ? '-' : String(b[1]), k = (b[2] ? 'kid-' + b[2] : '') + (v.length > 14 && !/\s/.test(v) ? ' kid-rapat' : ''); return '<dt>' + esc(b[0]) + '</dt><dd' + (k ? ' class="' + esc(k.trim()) + '"' : '') + '><i>:</i> <span>' + esc(v) + '</span></dd>'; }).join('') + '</dl>' +
      '<div class="kid-kanan"><div class="kid-qr">' + QR.svg(KartuID.qrTeks(c), { margin: 0, warna: '#000', ec: c.kode ? 'L' : 'M' }) + '</div><div class="kid-qrlbl">' + esc(c.qrLabel || 'Scan') + '</div></div></div>' +
      '<footer class="kid-kaki"><span>' + esc(c.kakiKiri || '') + '</span><span>' + esc(c.kakiKanan || '') + '</span></footer></article></div>';
  },
  cetak: function (daftar, judul) {
    if (!daftar || !daftar.length) return UI.toast('Tidak ada kartu untuk dicetak.', 'peringatan');
    Cetak.buka(judul || 'Kartu Identitas', '<div class="kid-lembar">' + daftar.map(function (c) { return KartuID.html(c); }).join('') + '</div>', { kartu: true, gaya: '@page{size:A4;margin:10mm 12mm}' });
  },
  /* p = { jenis: saya|siswa|ortu|pegawai|akun, kelas, NIS, NIP, id } */
  cetakDari: function (p, judul, tombol) {
    var pr = Q('kartu.data', p, { paksa: true }).then(function (d) { KartuID.cetak(d, judul); return d; });
    return tombol ? UI.sibuk(tombol, pr).catch(UI.galat) : pr.catch(UI.galat);
  }
};

/* ---------- PEMINDAI QR: BarcodeDetector → jsQR (dimuat lambat) ---------- */
var Pemindai = {
  buka: function (o) {
    var aliran = null, berhenti = false, terakhir = { k: '', t: 0 }, detektor = null, kanvas = document.createElement('canvas'), sibuk = false;
    var m = UI.modal({ judul: o.judul || 'Pindai QR', isi: '<div class="pemindai"><video playsinline muted></video><div class="bingkai"></div><div class="garis-pindai"></div></div>' +
      '<p class="tengah redup kecil" style="margin:12px 0 8px">' + esc(o.petunjuk || 'Arahkan kamera ke kode QR.') + '</p><div id="hasil-pindai"></div>' +
      '<details style="margin-top:10px"><summary class="kecil redup" style="cursor:pointer">Kamera bermasalah? Ketik kode manual</summary><div class="baris" style="margin-top:8px"><input class="masukan isi-lebar" id="kode-manual" placeholder="' + esc(o.contoh || 'Kode QR / NIS') + '"><button class="btn" id="kirim-manual">Kirim</button></div></details>',
      saatTutup: function () { berhenti = true; if (aliran) aliran.getTracks().forEach(function (t) { t.stop(); }); if (o.saatTutup) o.saatTutup(); } });
    var video = $('video', m.el), hasil = $('#hasil-pindai', m.el);
    function tampil(ok, pesan, sub) { hasil.innerHTML = '<div class="hasil-scan ' + (ok ? 'ok' : 'gagal') + '">' + ik(ok ? 'checkCircle' : 'xCircle') + '<div class="tebal" style="margin-top:6px">' + esc(pesan) + '</div>' + (sub ? '<div class="kecil">' + esc(sub) + '</div>' : '') + '</div>'; if (navigator.vibrate) navigator.vibrate(ok ? 60 : [80, 60, 80]); }
    function proses(kode) {
      if (sibuk || !kode) return; var now = Date.now();
      if (kode === terakhir.k && now - terakhir.t < 3000) return; terakhir = { k: kode, t: now }; sibuk = true;
      hasil.innerHTML = '<div class="tengah" style="padding:12px"><span class="putar"></span></div>';
      Promise.resolve(o.saatKode(kode)).then(function (r) { r = r || {}; tampil(r.ok !== false, r.pesan || 'Berhasil', r.sub); if (r.tutup) setTimeout(function () { m.tutup(); }, 1200); },
        function (er) { tampil(false, er.message || 'Gagal'); }).then(function () { sibuk = false; });
    }
    $('#kirim-manual', m.el).onclick = function () { var v = $('#kode-manual', m.el).value.trim(); if (v) { terakhir.k = ''; proses(v); } };
    function putaran() {
      if (berhenti) return;
      if (video.readyState >= 2 && !sibuk) {
        if (detektor) detektor.detect(video).then(function (b) { if (b[0]) proses(b[0].rawValue); }).catch(function () { }).then(function () { setTimeout(putaran, 180); });
        else if (window.jsQR) {
          var w = Math.min(640, video.videoWidth), h = Math.round(video.videoHeight * w / video.videoWidth); kanvas.width = w; kanvas.height = h;
          var g = kanvas.getContext('2d', { willReadFrequently: true }); g.drawImage(video, 0, 0, w, h);
          var r = jsQR(g.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: 'dontInvert' }); if (r && r.data) proses(r.data);
          setTimeout(putaran, 220);
        } else setTimeout(putaran, 300);
      } else setTimeout(putaran, 200);
    }
    var siapDetektor = ('BarcodeDetector' in window) ? BarcodeDetector.getSupportedFormats().then(function (f) { if (f.indexOf('qr_code') >= 0) detektor = new BarcodeDetector({ formats: ['qr_code'] }); }).catch(function () { }) : Promise.resolve();
    siapDetektor.then(function () { if (!detektor && !window.jsQR) return muatSkrip('vendor/jsQR.js'); }).catch(function () { });
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { hasil.innerHTML = '<div class="info emas">' + ik('info') + '<span>Kamera tidak tersedia di peramban ini (butuh HTTPS). Gunakan input manual di bawah.</span></div>'; $('details', m.el).open = true; return m; }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } }, audio: false }).then(function (s) {
      if (berhenti) { s.getTracks().forEach(function (t) { t.stop(); }); return; }
      aliran = s; video.srcObject = s; video.play().catch(function () { }); putaran();
    }, function () { hasil.innerHTML = '<div class="info merah">' + ik('camera') + '<span>Izin kamera ditolak / tidak ada kamera. Gunakan input manual.</span></div>'; $('details', m.el).open = true; });
    return m;
  }
};

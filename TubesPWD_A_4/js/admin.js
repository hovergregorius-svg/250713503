// Dashboard admin
(function () {
  var root = $('konten'), judul = $('page-title');
  var BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  var ST_ORDER = ['Diterima', 'Diproses', 'Siap Diambil', 'Sudah Diambil'];
  var ST_AJ = ['Menunggu Konfirmasi', 'Dikonfirmasi', 'Kurir Menuju', 'Dijemput', 'Tiba di Outlet', 'Diantar', 'Dibatalkan'];

  // akses API 
  function cek(st, j, cb) {
    if (st === 401) { location.replace('login.xhtml?peran=admin'); return; }
    if (!j || j.error) { alert((j && j.error) || 'Terjadi kesalahan.'); return; }
    cb(j);
  }
  function A(a, params, cb) {
    var q = 'admin_api.php?a=' + a;
    for (var k in params) q += '&' + k + '=' + encodeURIComponent(params[k]);
    getJSON(q, function (st, j) { cek(st, j, cb); });
  }
  function P(a, data, cb) {
    data.a = a;
    postJSON('admin_api.php', data, function (st, j) { cek(st, j, cb); });
  }

  // komponen kecil 
  function inp(type, ph, val) {
    var i = E('input'); i.setAttribute('type', type || 'text');
    if (ph) i.setAttribute('placeholder', ph);
    if (val !== undefined) i.value = val;
    return i;
  }
  function sel(opts, val) {
    var s = E('select');
    opts.forEach(function (o) { var p = E('option', '', o[1]); p.setAttribute('value', o[0]); s.appendChild(p); });
    if (val !== undefined && val !== null) s.value = val;
    return s;
  }
  function btn(label, cls, fn) { var b = E('button', 'btn ' + cls, label); b.setAttribute('type', 'button'); b.onclick = fn; return b; }
  function lnk(label, cls, fn) { var b = E('button', 'lnk ' + cls, label); b.setAttribute('type', 'button'); b.onclick = fn; return b; }
  function two(a, b) { var d = E('div'); add(d, E('b', '', a), E('div', 'mini', b || '')); return d; }
  function lab(text, el) { var d = E('div'); add(d, E('label', '', text), el); return d; }
  function head(eyebrow, title, sub, right) {
    var h = E('div', 'ahead'), l = E('div');
    add(l, E('span', 'eyebrow', eyebrow), E('h1', '', title), E('p', 'muted', sub));
    add(h, l, right || null);
    return h;
  }
  function table(heads, rows) {
    var t = E('table'), tr = E('tr');
    heads.forEach(function (h) { tr.appendChild(E('th', '', h)); });
    t.appendChild(tr);
    rows.forEach(function (r) {
      var row = E('tr');
      r.forEach(function (c) { var td = E('td'); add(td, c); row.appendChild(td); });
      t.appendChild(row);
    });
    return t;
  }
  function setBadge(n) { var b = $('badge-aj'); b.textContent = n; b.style.display = n ? 'inline' : 'none'; }
  function esc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  function badge(aktif) { return E('span', 'badge' + (aktif ? '' : ' off'), aktif ? 'Aktif' : 'Nonaktif'); }

  // Kartu form generik (tambah / ubah)
  function formCard(title, fields, vals, save, cancel) {
    var card = E('div', 'card form-card'), grid = E('div', 'grid2'), inputs = {};
    add(card, E('h3', '', title));
    fields.forEach(function (f) {
      var w = E('div', f.full ? 'full' : ''), i;
      if (f.type === 'select') i = sel(f.opts);
      else if (f.type === 'textarea') { i = E('textarea'); i.setAttribute('rows', '3'); }
      else if (f.type === 'check') { i = E('input'); i.setAttribute('type', 'checkbox'); }
      else i = inp(f.type || 'text');
      var v = vals[f.k];
      if (f.type === 'check') { i.checked = (v === undefined) ? true : Number(v) === 1; var lb = E('label', 'chk'); add(lb, i, ' ' + f.label); w.appendChild(lb); }
      else { if (v !== undefined && v !== null) i.value = v; add(w, E('label', '', f.label), i); }
      inputs[f.k] = i; grid.appendChild(w);
    });
    var bar = E('div', 'bar');
    add(bar, btn('Simpan', 'navy', function () {
      var d = {};
      fields.forEach(function (f) { var i = inputs[f.k]; d[f.k] = f.type === 'check' ? (i.checked ? 1 : 0) : i.value; });
      save(d);
    }), btn('Batal', 'ghost', cancel));
    add(card, grid, bar);
    return card;
  }

  //daftar + cari + tambah/ubah/hapus
  function crud(c) {
    clear(root);
    var rows = [], holder = E('div'), box = E('div', 'card'), tb = E('div', 'toolbar'), area = E('div', 'scroll');
    var search = inp('text', c.placeholder || 'Cari...');
    add(tb, search);
    add(box, tb, area);
    add(root, head(c.eyebrow, c.title, c.sub, btn('+ ' + c.add, 'gold', function () { buka({}); })), holder, box);
    function buka(v) {
      clear(holder);
      var vals = v.id ? v : (c.defaults || {});
      holder.appendChild(formCard((v.id ? 'Ubah ' : 'Tambah ') + c.noun, c.fields(), vals, function (d) {
        d.id = v.id || 0;
        P(c.save, d, function () { clear(holder); load(); });
      }, function () { clear(holder); }));
    }
    function load() { A(c.list, { q: search.value }, function (j) { rows = j.data; gambar(); }); }
    function gambar() {
      clear(area);
      var heads = c.cols.map(function (x) { return x[0]; }); heads.push('Aksi');
      var body = rows.map(function (r) {
        var cells = c.cols.map(function (x) { return x[1](r); });
        cells.push(add(E('div', 'acts'),
          lnk('Edit', 'blue', function () { buka(r); }),
          lnk('Hapus', 'red', function () { if (confirm('Hapus data ini?')) P(c.del, { id: r.id }, load); })));
        return cells;
      });
      area.appendChild(table(heads, body));
      if (!rows.length) area.appendChild(E('p', 'muted pad', 'Belum ada data.'));
    }
    search.onkeyup = load;
    load();
  }

  //Dashboard 
  function dashboard() {
    clear(root);
    add(root, head('RINGKASAN HARI INI', 'Dashboard', 'Ringkasan operasional berdasarkan data LaundryKita terbaru.',
      E('span', 'muted', new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))));
    A('dashboard', {}, function (j) {
      var s = j.stat, g = E('div', 'g3');
      [['Total Pelanggan', s.pelanggan, '👥'], ['Laundry Diproses', s.diproses, '🔄'], ['Siap Diambil', s.siap, '🛍️'],
       ['Pendapatan Bulan Ini', rp(s.pendapatan), '💵'], ['Pengeluaran Bulan Ini', rp(s.pengeluaran), '💼'],
       ['Laba Bulan Ini', (s.laba < 0 ? '-' : '') + rp(Math.abs(s.laba)), '📈']].forEach(function (x) {
        var d = E('div', 'stat'), l = E('div');
        add(l, E('span', '', x[0]), E('b', '', String(x[1])));
        add(d, l, E('i', '', x[2])); g.appendChild(d);
      });
      add(root, g);

      var tr = E('div', 'card scroll');
      add(tr, E('h3', '', 'Transaksi Terbaru'), E('p', 'sub', '5 transaksi terbaru.'));
      add(tr, table(['Nota', 'Pelanggan', 'Status', 'Pembayaran', 'Total'], j.terbaru.map(function (o) {
        return [E('b', '', o.nota), o.pelanggan, o.status, Number(o.dibayar) >= Number(o.total) ? 'Lunas' : 'Belum Bayar', rp(o.total)];
      })));
      if (!j.terbaru.length) add(tr, E('p', 'muted pad', 'Belum ada transaksi.'));

      var max = 1;
      j.chart.forEach(function (c) { max = Math.max(max, c.pendapatan, c.pengeluaran); });
      var ch = E('div', 'chart'), lb = E('div', 'clab');
      j.chart.forEach(function (c) {
        var gr = E('div', 'cg'), bars = E('div', 'cbars'), a = E('div', 'cb a'), b = E('div', 'cb b');
        a.style.height = Math.round(c.pendapatan / max * 100) + '%'; a.setAttribute('title', 'Pendapatan ' + rp(c.pendapatan));
        b.style.height = Math.round(c.pengeluaran / max * 100) + '%'; b.setAttribute('title', 'Pengeluaran ' + rp(c.pengeluaran));
        add(bars, a, b); gr.appendChild(bars); ch.appendChild(gr);
        lb.appendChild(E('span', '', BLN[Number(c.bulan.substring(5)) - 1]));
      });
      var cc = E('div', 'card');
      add(cc, E('h3', '', 'Pendapatan vs Pengeluaran'), E('p', 'sub', '6 bulan terakhir. Biru = pendapatan, kuning = pengeluaran.'), ch, lb);
      var r1 = E('div', 'g2'); add(r1, tr, cc); add(root, r1);

      var al = j.alert, ab = E('div', 'card alertbox');
      add(ab, E('h3', '', 'Peringatan Operasional'), E('p', 'sub', 'Perlu tindak lanjut staf.'));
      [['Order lewat estimasi', 'Periksa proses produksi', al.lewat], ['Siap diambil > 3 hari', 'Hubungi pelanggan', al.siap3],
       ['Piutang (belum lunas)', rp(al.piutang) + ' (' + al.piutang_n + ' transaksi)', al.piutang_n]].forEach(function (x) {
        var r = E('div', 'alrt'), l = E('div'); add(l, E('b', '', x[0]), E('div', 'mini', x[1]));
        l.firstChild.style.color = 'inherit'; l.firstChild.style.fontSize = '15px';
        add(r, l, E('b', '', String(x[2]))); ab.appendChild(r);
      });
      var tl = E('div', 'card');
      add(tl, E('h3', '', 'Layanan Terlaris Bulan Ini'), E('p', 'sub', 'Peringkat berdasarkan jumlah unit.'));
      j.terlaris.forEach(function (t, i) {
        var r = E('div', 'top'), l = E('div'), rr = E('div'); rr.style.textAlign = 'right';
        add(l, E('b', '', (i + 1) + '. ' + t.nama)); add(rr, E('b', '', Number(t.unit) + ' unit'), E('div', 'mini', rp(t.omzet)));
        add(r, l, rr); tl.appendChild(r);
      });
      if (!j.terlaris.length) add(tl, E('p', 'muted', 'Belum ada data bulan ini.'));
      var r2 = E('div', 'g3'); r2.style.gridTemplateColumns = '1fr 1fr'; add(r2, ab, tl); add(root, r2);
    });
  }

  //Pelanggan, Kategori, Layanan 
  function pelanggan() {
    crud({
      eyebrow: 'MASTER DATA', title: 'Pelanggan', sub: 'Kelola data dan riwayat pelanggan LaundryKita.', add: 'Tambah Pelanggan', noun: 'Pelanggan',
      placeholder: 'Cari nama, telepon, atau email...', list: 'customers', save: 'customer_save', del: 'customer_delete',
      cols: [['Pelanggan', function (r) { return two(r.nama, r.email || '-'); }], ['Telepon', function (r) { return r.telepon || '-'; }],
             ['Alamat', function (r) { return r.alamat || '-'; }], ['Order', function (r) { return String(r.orders); }]],
      fields: function () { return [{ k: 'nama', label: 'Nama' }, { k: 'telepon', label: 'Telepon' }, { k: 'email', label: 'Email' }, { k: 'alamat', label: 'Alamat', type: 'textarea', full: true }]; }
    });
  }
  function kategori() {
    crud({
      eyebrow: 'MASTER DATA', title: 'Kategori Layanan', sub: 'Kelola pengelompokan layanan LaundryKita.', add: 'Tambah Kategori', noun: 'Kategori',
      placeholder: 'Cari kategori...', list: 'categories', save: 'category_save', del: 'category_delete',
      cols: [['Nama Kategori', function (r) { return E('b', '', r.nama); }], ['Jumlah Layanan', function (r) { return r.jumlah + ' layanan'; }], ['Status', function (r) { return badge(Number(r.aktif) === 1); }]],
      fields: function () { return [{ k: 'nama', label: 'Nama kategori' }, { k: 'aktif', label: 'Kategori aktif', type: 'check' }]; }
    });
  }
  function layanan() {
    A('categories', {}, function (j) {
      var cats = [['', '- Tanpa kategori -']].concat(j.data.map(function (c) { return [c.id, c.nama]; }));
      crud({
        eyebrow: 'MASTER DATA', title: 'Layanan', sub: 'Atur harga, durasi, satuan, dan status layanan.', add: 'Tambah Layanan', noun: 'Layanan',
        placeholder: 'Cari layanan atau kategori...', list: 'services', save: 'service_save', del: 'service_delete', defaults: { durasi_jam: 24 },
        cols: [['Layanan', function (r) { return two(r.nama, r.deskripsi); }], ['Kategori', function (r) { return r.kategori || '-'; }], ['Satuan', function (r) { return r.satuan; }],
               ['Harga', function (r) { return E('b', '', rp(r.harga)); }], ['Durasi', function (r) { return r.durasi_jam + ' jam'; }], ['Status', function (r) { return badge(Number(r.aktif) === 1); }]],
        fields: function () {
          return [{ k: 'nama', label: 'Nama layanan' }, { k: 'category_id', label: 'Kategori', type: 'select', opts: cats },
                  { k: 'deskripsi', label: 'Deskripsi', type: 'textarea', full: true },
                  { k: 'satuan', label: 'Satuan', type: 'select', opts: [['kg', 'kg'], ['pcs', 'pcs'], ['meter', 'meter'], ['pasang', 'pasang']] },
                  { k: 'harga', label: 'Harga (Rp)', type: 'number' }, { k: 'durasi_jam', label: 'Durasi (jam)', type: 'number' },
                  { k: 'aktif', label: 'Layanan aktif', type: 'check' }];
        }
      });
    });
  }

  //Transaksi laundry
  function cetakNota(o) {
    var w = window.open('', '_blank', 'width=420,height=640');
    if (!w) { alert('Izinkan pop-up untuk mencetak nota.'); return; }
    var s = '<html><head><title>Nota ' + o.nota + '</title><style>body{font-family:monospace;padding:16px}td{padding:2px 6px}</style></head><body><h3>LaundryKita</h3><p>' +
      o.nota + '<br>' + o.tanggal + '<br>' + esc(o.pelanggan) + '</p><table>';
    o.items.forEach(function (i) { s += '<tr><td>' + esc(i.nama) + ' x' + Number(i.qty) + '</td><td align="right">' + rp(i.subtotal) + '</td></tr>'; });
    s += '<tr><td>Diskon</td><td align="right">' + rp(o.diskon) + '</td></tr><tr><td><b>Total</b></td><td align="right"><b>' + rp(o.total) +
      '</b></td></tr><tr><td>Dibayar</td><td align="right">' + rp(o.dibayar) + '</td></tr></table><p>Terima kasih.</p></body></html>';
    w.document.write(s); w.document.close(); w.print();
  }
  function transaksi() {
    clear(root);
    var holder = E('div'), box = E('div', 'card scroll');
    var fq = inp('text', 'Cari nota, nama, telepon'), fd = inp('date');
    var fs = sel([['', 'Semua status order']].concat(ST_ORDER.map(function (s) { return [s, s]; })));
    var fb = sel([['', 'Semua status bayar'], ['lunas', 'Lunas'], ['belum', 'Belum Bayar']]);
    var bar = E('div', 'filters');
    add(bar, fq, fd, fs, fb, btn('Reset Filter', 'ghost', function () { fq.value = ''; fd.value = ''; fs.value = ''; fb.value = ''; load(); }));
    add(root, head('OPERASIONAL', 'Transaksi Laundry', 'Kelola penerimaan, proses, pembayaran, dan pengambilan laundry.', btn('+ Transaksi Baru', 'gold', formBaru)), holder, bar, box);
    fq.onkeyup = load; fd.onchange = load; fs.onchange = load; fb.onchange = load;

    function load() { A('orders', { q: fq.value, date: fd.value, status: fs.value, bayar: fb.value }, function (j) { gambar(j.data); }); }
    function gambar(data) {
      clear(box);
      var rows = data.map(function (o) {
        var lunas = Number(o.dibayar) >= Number(o.total);
        var st = sel(ST_ORDER.map(function (s) { return [s, s]; }), o.status); st.className = 'small-sel';
        st.onchange = function () { P('order_status', { id: o.id, status: st.value }, function () {}); };
        var by = E('div'); add(by, E('b', '', lunas ? 'Lunas' : 'Belum Bayar'), E('div', 'mini', rp(o.dibayar) + '/' + rp(o.total)));
        var act = E('div', 'acts');
        if (!lunas) act.appendChild(lnk('Bayar', 'gold', function () {
          var v = prompt('Jumlah pembayaran (Rp):', Number(o.total) - Number(o.dibayar));
          if (v) P('order_pay', { id: o.id, jumlah: v }, load);
        }));
        add(act, lnk('Nota', 'blue', function () { cetakNota(o); }),
          lnk('Hapus', 'red', function () { if (confirm('Hapus transaksi ' + o.nota + '?')) P('order_delete', { id: o.id }, load); }));
        return [E('b', '', o.nota), two(o.pelanggan, o.telepon), o.tanggal, st, by, E('b', '', rp(o.total)), act];
      });
      box.appendChild(table(['Nota', 'Pelanggan', 'Tanggal', 'Status', 'Bayar', 'Total', 'Aksi'], rows));
      if (!data.length) box.appendChild(E('p', 'muted pad', 'Belum ada transaksi.'));
    }

    function formBaru() {
      A('order_form', {}, function (j) {
        clear(holder);
        var H = {}; j.services.forEach(function (s) { H[s.id] = Number(s.harga); });
        var card = E('div', 'card form-card');
        var cs = sel([['', 'Pilih pelanggan']].concat(j.customers.map(function (c) { return [c.id, c.nama + (c.telepon ? ' · ' + c.telepon : '')]; })));
        var chk = E('input'); chk.setAttribute('type', 'checkbox');
        var nb = E('div', 'grid2'), nn = inp('text', 'Nama pelanggan baru'), nt = inp('text', 'Nomor telepon');
        nb.style.display = 'none'; add(nb, nn, nt);
        chk.onchange = function () { nb.style.display = chk.checked ? 'grid' : 'none'; cs.disabled = chk.checked; };
        add(card, E('h3', '', 'Transaksi Baru'), lab('Pelanggan', cs), add(E('label', 'chk'), chk, ' Tambah pelanggan baru langsung'), nb, E('label', '', 'Item Layanan'));

        var itemsBox = E('div'), list = [];
        var fdis = inp('number', '0', '0'), fp = inp('number', '0', '0'), fm = sel([['Tunai', 'Tunai'], ['Transfer', 'Transfer']]), fu = inp('number', '0', '0');
        var fc = E('textarea'); fc.setAttribute('placeholder', 'Catatan transaksi'); fc.setAttribute('rows', '2');
        var tSub = E('span'), tDis = E('span'), tTot = E('b'), tKem = E('span', 'mini');
        function hitung() {
          var sub = 0; list.forEach(function (o) { sub += (H[o.ss.value] || 0) * (parseFloat(o.q.value) || 0); });
          var dis = Math.min(Number(fdis.value) || 0, sub), tot = sub - dis, bayar = Math.min(Number(fp.value) || 0, tot);
          tSub.textContent = rp(sub); tDis.textContent = rp(dis); tTot.textContent = rp(tot);
          tKem.textContent = 'Kembalian ' + rp(Math.max((Number(fu.value) || 0) - bayar, 0));
        }
        function tambah() {
          var r = E('div', 'item-row');
          var ss = sel([['', 'Pilih layanan']].concat(j.services.map(function (s) { return [s.id, s.nama + ' - ' + rp(s.harga) + '/' + s.satuan]; })));
          var q = inp('number', 'Qty', '1'); q.setAttribute('step', '0.5'); q.setAttribute('min', '0');
          var o = { ss: ss, q: q };
          add(r, ss, q, btn('×', 'soft-red', function () { list = list.filter(function (z) { return z !== o; }); itemsBox.removeChild(r); hitung(); }));
          ss.onchange = hitung; q.oninput = hitung; list.push(o); itemsBox.appendChild(r);
        }
        var g4 = E('div', 'filters'); add(g4, lab('Diskon', fdis), lab('Pembayaran Awal', fp), lab('Metode', fm), lab('Uang Diterima', fu));
        [fdis, fp, fu].forEach(function (i) { i.oninput = hitung; });
        var sum = E('div', 'sum'), kiri = E('div');
        add(kiri, add(E('div'), 'Subtotal: ', tSub), add(E('div'), 'Diskon: ', tDis), add(E('div'), 'Total: ', tTot), tKem);
        add(sum, kiri, btn('Simpan Transaksi', 'gold', function () {
          var items = list.map(function (o) { return { service_id: o.ss.value, qty: o.q.value }; });
          var d = { customer_id: cs.value, items: JSON.stringify(items), diskon: fdis.value || 0, bayar: fp.value || 0, metode: fm.value, catatan: fc.value };
          if (chk.checked) { d.new_nama = nn.value; d.new_telepon = nt.value; }
          P('order_save', d, function (r) { clear(holder); alert('Transaksi tersimpan. Nota ' + r.nota); load(); });
        }));
        add(card, itemsBox, lnk('+ Tambah item', 'blue', tambah), g4, fc, sum, add(E('div', 'bar'), btn('Tutup', 'ghost', function () { clear(holder); })));
        tambah(); hitung();
        holder.appendChild(card);
      });
    }
    load();
  }

  //Antar jemput
  function antarjemput() {
    clear(root);
    var sf = sel([['', 'Semua status']].concat(ST_AJ.map(function (s) { return [s, s]; })));
    var stats = E('div', 'g3'), cards = E('div');
    add(root, head('TRANSAKSI', 'Antar Jemput', 'Konfirmasi permintaan, tugaskan kurir, dan buat transaksi laundry.', sf), stats, cards);
    sf.onchange = load;
    function load() {
      A('pickups', { status: sf.value }, function (j) {
        clear(stats); clear(cards);
        [['Permintaan Baru', j.baru], ['Sedang Berjalan', j.jalan], ['Total Permintaan', j.total]].forEach(function (x) {
          var d = E('div', 'stat'), l = E('div'); add(l, E('span', '', x[0]), E('b', '', String(x[1]))); d.appendChild(l); stats.appendChild(d);
        });
        setBadge(j.baru);
        j.data.forEach(function (p) { cards.appendChild(kartu(p)); });
        if (!j.data.length) cards.appendChild(E('p', 'muted', 'Belum ada permintaan antar jemput.'));
      });
    }
    function kartu(p) {
      var c = E('div', 'pk'), t = E('div', 'otop'), kiri = E('div'), kanan = E('div');
      kanan.style.textAlign = 'right';
      add(kiri, add(E('div'), E('b', '', p.kode), ' ', E('span', 'badge warn', p.status), ' ', E('span', 'badge blue', p.jenis)),
        E('div', '', p.pelanggan + ' · ' + p.telepon), E('div', 'mini', p.alamat + ' · ' + p.tanggal + ', ' + String(p.jam).substring(0, 5)));
      add(kanan, E('b', '', (p.layanan || '-') + ' · ±' + Number(p.jumlah) + ' ' + (p.satuan || '')), E('div', 'mini', 'Biaya antar jemput ' + rp(p.biaya)));
      add(t, kiri, kanan);
      var kr = inp('text', 'Nama kurir', p.kurir || ''), ss = sel(ST_AJ.map(function (s) { return [s, s]; }), p.status);
      function simpan() { P('pickup_update', { id: p.id, kurir: kr.value, status: ss.value }, load); }
      kr.onchange = simpan; ss.onchange = simpan;
      var aksi = p.order_id ? E('span', 'badge', 'Nota ' + p.nota) : btn('Buat Transaksi', 'navy', function () {
        P('pickup_to_order', { id: p.id }, function (r) { alert('Transaksi dibuat. Nota ' + r.nota); load(); });
      });
      var row = E('div', 'row'); add(row, lab('Nama kurir', kr), lab('Status proses', ss), aksi);
      var info = E('div', 'info');
      add(info, p.lat ? 'Patokan/lokasi: ' + Number(p.lat) + ', ' + Number(p.lng) : 'Patokan/lokasi: -');
      if (p.catatan) add(info, E('br'), 'Catatan: ' + p.catatan);
      add(c, t, row, info);
      return c;
    }
    load();
  }

  //Pengeluaran 
  function pengeluaran() {
    clear(root);
    var today = new Date().toISOString().substring(0, 10), ago = new Date(Date.now() - 30 * 864e5).toISOString().substring(0, 10);
    A('expenses', { from: ago, to: today }, function (j0) {
      var cats = j0.kategori, editId = 0, rows = [];
      var fk = sel(cats.map(function (c) { return [c, c]; })), fket = inp('text', 'Keterangan'), fj = inp('number', 'Nominal Pengeluaran'), ftg = inp('date', '', today);
      var sb = btn('Tambah Pengeluaran', 'gold', function () {
        P('expense_save', { id: editId, kategori: fk.value, keterangan: fket.value, jumlah: fj.value, tanggal: ftg.value }, function () {
          editId = 0; fket.value = ''; fj.value = ''; sb.textContent = 'Tambah Pengeluaran'; load();
        });
      });
      var form = E('div', 'card form-card'), fr = E('div', 'filters');
      add(fr, fk, fket, fj, ftg); add(form, fr, sb);
      var d1 = inp('date', '', ago), d2 = inp('date', '', today), dk = sel([['', 'Semua']].concat(cats.map(function (c) { return [c, c]; })));
      var flt = E('div', 'card'), fr2 = E('div', 'filters'), tiles = E('div', 'filters'), area = E('div', 'card scroll');
      add(fr2, d1, d2, dk); add(flt, fr2, tiles);
      add(root, head('KEUANGAN', 'Pengeluaran', 'Kelola biaya operasional dan pantau total per kategori.'), form, flt, area);
      d1.onchange = load; d2.onchange = load; dk.onchange = load;

      function load() {
        A('expenses', { from: d1.value, to: d2.value, kat: dk.value }, function (j) { rows = j.data; gambar(); });
      }
      function gambar() {
        var total = 0, per = {};
        rows.forEach(function (r) { total += Number(r.jumlah); per[r.kategori] = (per[r.kategori] || 0) + Number(r.jumlah); });
        clear(tiles);
        var t0 = E('div', 'stat'); t0.style.background = '#0b1f4b'; t0.style.color = '#fff';
        var l0 = E('div'); add(l0, E('span', '', 'Total Terfilter'), E('b', '', rp(total))); l0.firstChild.style.color = '#cfd9f3'; l0.lastChild.style.color = '#fff'; t0.appendChild(l0); tiles.appendChild(t0);
        for (var k in per) { var t = E('div', 'stat'), l = E('div'); add(l, E('span', '', k), E('b', '', rp(per[k]))); l.lastChild.style.fontSize = '20px'; t.appendChild(l); tiles.appendChild(t); }
        clear(area);
        area.appendChild(table(['Tanggal', 'Kategori', 'Keterangan', 'Jumlah', 'Aksi'], rows.map(function (r) {
          return [r.tanggal, E('b', '', r.kategori), r.keterangan || '-', rp(r.jumlah), add(E('div', 'acts'),
            lnk('Ubah', 'blue', function () { editId = r.id; fk.value = r.kategori; fket.value = r.keterangan || ''; fj.value = r.jumlah; ftg.value = r.tanggal; sb.textContent = 'Simpan Perubahan'; window.scrollTo(0, 0); }),
            lnk('Hapus', 'red', function () { if (confirm('Hapus pengeluaran ini?')) P('expense_delete', { id: r.id }, load); }))];
        })));
        if (!rows.length) area.appendChild(E('p', 'muted pad', 'Belum ada pengeluaran pada rentang ini.'));
      }
      load();
    });
  }

  //routing 
  var ROUTES = {
    'dashboard': ['Dashboard', dashboard], 'pelanggan': ['Pelanggan', pelanggan], 'kategori': ['Kategori Layanan', kategori],
    'layanan': ['Layanan', layanan], 'transaksi': ['Transaksi Laundry', transaksi], 'antar-jemput': ['Antar Jemput', antarjemput], 'pengeluaran': ['Pengeluaran', pengeluaran]
  };
  function route() {
    var k = location.hash.slice(1);
    if (!ROUTES[k]) k = 'dashboard';
    judul.textContent = ROUTES[k][0];
    var as = document.querySelectorAll('.side nav a');
    for (var i = 0; i < as.length; i++) as[i].className = as[i].getAttribute('href') === '#' + k ? 'on' : '';
    window.scrollTo(0, 0);
    ROUTES[k][1]();
  }
  window.pageInit = function (me, done) {
    window.addEventListener('hashchange', route);
    route();
    A('pickups', {}, function (j) { setBadge(j.baru); });
    done();
  };
})();

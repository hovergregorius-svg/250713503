// Cek status: antar jemput (5 langkah) dan transaksi laundry (4 langkah)
var LANGKAH_AJ = ['Permintaan Dibuat', 'Kurir Menuju', 'Dijemput', 'Tiba di Outlet', 'Diantar'];
var SELESAI_AJ = { 'Menunggu Konfirmasi': 1, 'Dikonfirmasi': 1, 'Kurir Menuju': 2, 'Dijemput': 3, 'Tiba di Outlet': 4, 'Diantar': 5, 'Dibatalkan': 0 };
var LANGKAH_LD = ['Diterima', 'Diproses', 'Siap Diambil', 'Sudah Diambil'];
var DATA = null;

function fakta(label, nilai) { var d = E('div'); add(d, E('small', '', label), E('b', '', nilai)); return d; }
function satuanLabel(s) { return { kg: 'Kiloan', pcs: 'Satuan', meter: 'Meter', pasang: 'Pasang' }[s] || s || ''; }

function gambar() {
  var q = $('cari').value.toLowerCase(), aj = $('list-aj'), ld = $('list-ld');
  clear(aj); clear(ld);
  var pk = DATA.pickups.filter(function (p) { return (p.kode + ' ' + (p.nota || '')).toLowerCase().indexOf(q) !== -1; });
  var od = DATA.orders.filter(function (o) { return o.nota.toLowerCase().indexOf(q) !== -1; });
  $('n-aj').textContent = pk.length + ' permintaan';
  $('n-ld').textContent = od.length + ' transaksi';
  pk.forEach(function (p) {
    var c = E('div', 'ocard'), t = E('div', 'otop'), kiri = E('div');
    add(kiri, E('b', '', p.kode), E('div', 'muted', p.jenis + ' · ' + (p.layanan || '-') + ' · ±' + Number(p.jumlah) + ' ' + satuanLabel(p.satuan)));
    add(t, kiri, E('span', 'status', p.status));
    add(c, t);
    if (p.status !== 'Dibatalkan') add(c, stepper(LANGKAH_AJ, SELESAI_AJ[p.status]));
    var f = E('div', 'facts');
    add(f, fakta('Jadwal', p.tanggal + ', ' + String(p.jam).substring(0, 5)), fakta('Kurir', p.kurir || 'Belum ditugaskan'), fakta('Biaya', rp(p.biaya)));
    add(c, f);
    if (p.nota) add(c, E('p', 'mini', 'Transaksi laundry: ' + p.nota));
    aj.appendChild(c);
  });
  od.forEach(function (o) {
    var lunas = Number(o.dibayar) >= Number(o.total);
    var c = E('div', 'ocard'), t = E('div', 'otop'), kiri = E('div');
    add(kiri, E('b', '', o.nota), E('div', 'muted', o.ringkas || ''));
    add(t, kiri, E('span', 'status blue', o.status));
    add(c, t, stepper(LANGKAH_LD, LANGKAH_LD.indexOf(o.status) + 1));
    var f = E('div', 'facts');
    add(f, fakta('Estimasi selesai', o.est_selesai), fakta('Status bayar', lunas ? 'Lunas' : 'Belum Bayar'), fakta('Total', rp(o.total)));
    add(c, f);
    ld.appendChild(c);
  });
  if (!pk.length) add(aj, E('p', 'muted', 'Belum ada permintaan antar jemput.'));
  if (!od.length) add(ld, E('p', 'muted', 'Belum ada transaksi laundry.'));
}

window.pageInit = function (me, done) {
  $('sapa').textContent = 'Halo, ' + me.user.nama + '. Pantau transaksi dan antar jemput Anda.';
  getJSON('status_data.php', function (st, j) {
    if (!j || j.error) return;
    DATA = j;
    var aktif = j.pickups.filter(function (p) { return p.status !== 'Diantar' && p.status !== 'Dibatalkan'; }).length
      + j.orders.filter(function (o) { return o.status !== 'Sudah Diambil'; }).length;
    $('aktif').textContent = aktif + ' pesanan aktif';
    gambar();
    done();
  });
};

// Profil pelanggan + riwayat transaksi
window.pageInit = function (me, done) {
  getJSON('profil_data.php', function (st, j) {
    if (!j || !j.data) return;
    var u = j.data;
    fillForm(u);
    $('p-nama').textContent = u.nama;
    $('p-meta').textContent = (u.email || '') + ' · LaundryKita';
    var ph = $('avatar-ph'), img = $('avatar');
    if (u.foto) { img.setAttribute('src', 'images/profil/' + u.foto); img.style.display = 'block'; ph.style.display = 'none'; }
    else { ph.textContent = u.nama.split(' ').slice(0, 2).map(function (x) { return x.charAt(0).toUpperCase(); }).join(''); }
    done();
  });
  getJSON('status_data.php', function (st, j) {
    if (!j || j.error) return;
    var rows = [];
    j.pickups.forEach(function (p) { rows.push([p.kode, p.jenis, p.tanggal, p.status, rp(p.biaya)]); });
    j.orders.forEach(function (o) { rows.push([o.nota, (o.ringkas || '').split(' × ')[0], o.tanggal, o.status, rp(o.total)]); });
    rows.sort(function (a, b) { return a[2] < b[2] ? 1 : -1; });
    var tb = $('riwayat');
    rows.forEach(function (r) {
      var tr = E('tr');
      add(tr, add(E('td'), E('b', '', r[0])), E('td', '', r[1]), E('td', '', r[2]), add(E('td'), E('span', 'status blue', r[3])), add(E('td'), E('b', '', r[4])));
      tb.appendChild(tr);
    });
    if (!rows.length) { var tr = E('tr'); var td = E('td', 'muted', 'Belum ada transaksi.'); td.setAttribute('colspan', '5'); tr.appendChild(td); tb.appendChild(tr); }
  });
};

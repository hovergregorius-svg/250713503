// Beranda: layanan & harga diambil dari database
var IKON = [['bed', '🛏️'], ['karpet', '🧺'], ['sepatu', '👟'], ['express', '⚡'], ['setrika', '👕'], ['kering', '💨']];
function ikon(nama) {
  var n = nama.toLowerCase();
  for (var i = 0; i < IKON.length; i++) if (n.indexOf(IKON[i][0]) !== -1) return IKON[i][1];
  return '🧺';
}
getJSON('public_data.php', function (st, j) {
  if (!j) return;
  var l = $('list-layanan'), h = $('list-harga');
  j.services.forEach(function (s) {
    var c = E('div', 'svc');
    add(c, add(E('div', 'ic'), ikon(s.nama)), E('h3', '', s.nama), E('div', 'tag', s.kategori || 'Layanan'), E('p', '', s.deskripsi || ''));
    l.appendChild(c);
    var p = E('div', 'price');
    add(p, E('div', 'name', s.nama), E('div', 'tag', s.kategori || 'Layanan'), E('div', 'amt', rp(s.harga)), E('div', 'est', '/ ' + s.satuan), E('hr'), E('div', 'est', 'Estimasi ' + s.durasi_jam + ' jam'));
    h.appendChild(p);
  });
  if (!j.services.length) add(l, E('p', 'muted', 'Layanan belum tersedia.'));
});

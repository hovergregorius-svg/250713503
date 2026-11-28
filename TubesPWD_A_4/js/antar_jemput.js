//isi otomatis data pelanggan, lokasi dari GPS, peta
function petaKe(lat, lng) {
  $('peta').setAttribute('src', 'https://maps.google.com/maps?q=' + lat + ',' + lng + '&z=16&output=embed');
}
function isiKoordinat(lat, lng, alamat) {
  $('lat').value = lat; $('lng').value = lng;
  if (alamat) { $('alamat').value = alamat; $('cari').value = alamat; }
  petaKe(lat, lng);
}
function lokasiSaya() {
  var m = $('geo-msg');
  if (!navigator.geolocation) { m.textContent = 'Browser tidak mendukung lokasi.'; m.className = 'hint bad'; return; }
  m.textContent = 'Mencari lokasi...'; m.className = 'hint';
  navigator.geolocation.getCurrentPosition(function (p) {
    var lat = p.coords.latitude.toFixed(7), lng = p.coords.longitude.toFixed(7);
    var x = new XMLHttpRequest();
    x.open('GET', 'https://nominatim.openstreetmap.org/reverse?format=jsonv2&accept-language=id&lat=' + lat + '&lon=' + lng, true);
    function cadangan() { isiKoordinat(lat, lng, lat + ', ' + lng); m.textContent = 'Koordinat terisi. Lengkapi alamat secara manual.'; m.className = 'hint good'; }
    x.onreadystatechange = function () {
      if (x.readyState !== 4) return;
      try { isiKoordinat(lat, lng, JSON.parse(x.responseText).display_name); m.textContent = 'Lokasi terisi. Periksa dan perbaiki bila perlu.'; m.className = 'hint good'; }
      catch (e) { cadangan(); }
    };
    x.send();
  }, function () { m.textContent = 'Izin lokasi ditolak. Isi alamat atau koordinat secara manual.'; m.className = 'hint bad'; }, { enableHighAccuracy: true, timeout: 10000 });
}
function cariAlamat() {
  var v = $('cari').value.replace(/^\s+|\s+$/g, ''), m = $('geo-msg');
  if (!v) return;
  var k = /^(-?\d+(\.\d+)?)\s*,\s*(-?\d+(\.\d+)?)$/.exec(v);
  if (k) { isiKoordinat(k[1], k[3], ''); return; }
  var x = new XMLHttpRequest();
  x.open('GET', 'https://nominatim.openstreetmap.org/search?format=json&limit=1&accept-language=id&q=' + encodeURIComponent(v), true);
  x.onreadystatechange = function () {
    if (x.readyState !== 4) return;
    try { var r = JSON.parse(x.responseText)[0]; isiKoordinat(r.lat, r.lon, r.display_name); m.textContent = 'Lokasi ditemukan.'; m.className = 'hint good'; }
    catch (e) { m.textContent = 'Lokasi tidak ditemukan. Coba kata kunci lain.'; m.className = 'hint bad'; }
  };
  x.send();
}

window.pageInit = function (me, done) {
  $('sapa').textContent = 'Halo, ' + me.user.nama + '. Isi data penjemputan dan tim LaundryKita akan datang sesuai jadwal pilihan Anda.';
  $('nama').value = me.user.nama;
  $('email').value = me.user.email || '';
  petaKe('-7.7788', '110.4122');
  var d = new Date(); d.setDate(d.getDate() + 1);
  $('tanggal').setAttribute('min', new Date().toISOString().substring(0, 10));
  getJSON('profil_data.php', function (st, p) {
    if (p && p.data) { $('telepon').value = p.data.telepon || ''; if (p.data.alamat) $('alamat').value = p.data.alamat; }
    getJSON('public_data.php', function (st2, j) {
      var s = $('service_id');
      var o0 = E('option', '', 'Pilih layanan'); o0.setAttribute('value', ''); s.appendChild(o0);
      j.services.forEach(function (x) { var o = E('option', '', x.nama + ' — ' + rp(x.harga) + '/' + x.satuan); o.setAttribute('value', x.id); s.appendChild(o); });
      done();
    });
  });
};

// Tab Pelanggan / Admin pada halaman login
function setPeran(p) {
  $('peran').value = p;
  $('tab-pelanggan').className = 'tab' + (p === 'pelanggan' ? ' on' : '');
  $('tab-admin').className = 'tab' + (p === 'admin' ? ' on' : '');
  $('email').setAttribute('placeholder', p === 'admin' ? 'Email admin' : 'Email pelanggan');
  $('btn-login').textContent = p === 'admin' ? 'Masuk ke Dashboard' : 'Masuk ke Halaman Utama';
  $('daftar').style.display = p === 'admin' ? 'none' : 'block';
}
setPeran(/[?&]peran=admin/.test(location.search) ? 'admin' : 'pelanggan');

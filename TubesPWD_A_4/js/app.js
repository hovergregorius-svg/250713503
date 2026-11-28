// Fungsi bersama semua halaman XHTML
function $(id) { return document.getElementById(id); }
function rp(n) { return 'Rp ' + Math.round(Number(n) || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
function E(tag, cls, text) {
  var e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined && text !== null) e.textContent = text;
  return e;
}
function add(p) {
  for (var i = 1; i < arguments.length; i++) {
    var c = arguments[i];
    if (c === null || c === undefined) continue;
    p.appendChild(typeof c === 'object' ? c : document.createTextNode(c));
  }
  return p;
}
function clear(n) { while (n.firstChild) n.removeChild(n.firstChild); }
function getJSON(url, cb) {
  var x = new XMLHttpRequest();
  x.open('GET', url, true);
  x.onreadystatechange = function () {
    if (x.readyState !== 4) return;
    var j = null; try { j = JSON.parse(x.responseText); } catch (e) {}
    cb(x.status, j);
  };
  x.send();
}
function postJSON(url, data, cb) {
  var f = new FormData();
  for (var k in data) f.append(k, data[k]);
  f.append('csrf', window.CSRF || '');
  var x = new XMLHttpRequest();
  x.open('POST', url, true);
  x.onreadystatechange = function () {
    if (x.readyState !== 4) return;
    var j = null; try { j = JSON.parse(x.responseText); } catch (e) {}
    cb(x.status, j);
  };
  x.send(f);
}
function fillForm(d) {
  if (!d) return;
  for (var k in d) {
    var el = document.getElementsByName(k)[0];
    if (el && el.type !== 'file' && el.type !== 'password' && d[k] !== null) el.value = d[k];
  }
}
function togglePw(id, btn) {
  var i = $(id), show = i.getAttribute('type') === 'password';
  i.setAttribute('type', show ? 'text' : 'password');
  btn.textContent = show ? 'Sembunyi' : 'Lihat';
}
// Stepper status: steps = daftar label, done = jumlah langkah selesai
function stepper(steps, done) {
  var w = E('div', 'stepper');
  steps.forEach(function (s, i) {
    var p = E('div', 'sp' + (i < done ? ' done' : ''));
    add(p, E('div', 'c', i < done ? '✓' : String(i + 1)), E('div', '', s));
    w.appendChild(p);
  });
  return w;
}

(function () {
  // Cek ketersediaan email saat registrasi
  var timer = null;
  window.cekEmail = function () {
    clearTimeout(timer);
    timer = setTimeout(function () {
      var v = $('email').value.replace(/^\s+|\s+$/g, ''), m = $('email-msg');
      if (!m) return;
      if (v === '') { m.textContent = ''; return; }
      getJSON('check_user.php?value=' + encodeURIComponent(v), function (st, j) {
        if (!j) return;
        m.textContent = j.message;
        m.className = 'hint ' + (j.available ? 'good' : 'bad');
        $('email').setAttribute('data-taken', j.available ? '0' : '1');
      });
    }, 350);
  };
  window.cekDaftar = function () {
    if ($('email').getAttribute('data-taken') === '1') { alert('Email sudah dipakai. Gunakan email lain.'); return false; }
    var f = $('form-daftar');
    if (f.password.value.length < 6) { alert('Password minimal 6 karakter.'); return false; }
    if (f.password.value !== f.password2.value) { alert('Konfirmasi password tidak cocok.'); return false; }
    return true;
  };

  // Penjaga login, token CSRF, pesan flash, isian lama form
  function mulai() {
  getJSON('me.php', function (st, me) {
    if (!me) return;
    var c = document.body.className, u = me.user, admin = !!(u && u.role === 'admin');
    window.CSRF = me.csrf;
    if (/guard-guest/.test(c) && u) { location.replace(admin ? 'admin.xhtml' : 'index.xhtml'); return; }
    if (/guard-customer/.test(c) && !(u && u.role === 'pelanggan')) { location.replace('login.xhtml'); return; }
    if (/guard-admin/.test(c) && !admin) { location.replace('login.xhtml?peran=admin'); return; }
    document.body.className += u ? (admin ? ' is-admin' : ' is-user') : ' is-guest';

    var tk = document.getElementsByName('csrf');
    for (var i = 0; i < tk.length; i++) tk[i].value = me.csrf;
    var fl = $('flash');
    if (fl && me.flash) {
      fl.textContent = me.flash[0];
      fl.className = 'flash ' + (me.flash[1] === 'ok' ? 'f-ok' : 'f-err');
      fl.style.display = 'block';
    }
    function selesai() { fillForm(me.old); }
    if (window.pageInit) window.pageInit(me, selesai); else selesai();
  });
  }
  // Tunggu semua skrip halaman termuat (pageInit) sebelum memulai
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mulai); else mulai();
})();

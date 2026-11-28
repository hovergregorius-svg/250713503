<?php
// Login pelanggan (dari database) atau admin (akun di config.php)
require 'config.php';
if ($_SERVER['REQUEST_METHOD'] !== 'POST') redirect('login.xhtml');
csrf_check();
$peran = ($_POST['peran'] ?? '') === 'admin' ? 'admin' : 'pelanggan';
$email = trim($_POST['email'] ?? '');
$pw = $_POST['password'] ?? '';
$back = 'login.xhtml?peran=' . $peran;

if ($peran === 'admin') {
    if (strcasecmp($email, ADMIN_EMAIL) === 0 && hash_equals(ADMIN_PASS, $pw)) {
        session_regenerate_id(true);
        $_SESSION['user'] = ['id' => 0, 'nama' => 'Admin LaundryKita', 'email' => ADMIN_EMAIL, 'role' => 'admin'];
        redirect('admin.xhtml');
    }
    fail($back, 'Email atau password admin salah.', ['email' => $email]);
}

$s = $pdo->prepare('SELECT id, nama, email, password FROM users WHERE email = ? AND password IS NOT NULL LIMIT 1');
$s->execute([$email]);
$u = $s->fetch();
if ($u && password_verify($pw, $u['password'])) {
    session_regenerate_id(true);
    $_SESSION['user'] = ['id' => (int)$u['id'], 'nama' => $u['nama'], 'email' => $u['email'], 'role' => 'pelanggan'];
    redirect('index.xhtml');
}
fail($back, 'Email atau password salah.', ['email' => $email]);

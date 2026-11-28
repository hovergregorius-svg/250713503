<?php
// Registrasi pelanggan (password dienkripsi dengan password_hash)
require 'config.php';
if ($_SERVER['REQUEST_METHOD'] !== 'POST') redirect('register.xhtml');
csrf_check();
$v = [];
foreach (['nama', 'email', 'telepon'] as $k) $v[$k] = trim($_POST[$k] ?? '');
$pw = $_POST['password'] ?? '';
$pw2 = $_POST['password2'] ?? '';
$err = [];

if ($v['nama'] === '') $err[] = 'Nama wajib diisi.';
if (!filter_var($v['email'], FILTER_VALIDATE_EMAIL)) $err[] = 'Format email tidak valid.';
if (!preg_match('/^[0-9+\-\s]{8,20}$/', $v['telepon'])) $err[] = 'Nomor telepon tidak valid.';
if (strlen($pw) < 6) $err[] = 'Password minimal 6 karakter.';
if ($pw !== $pw2) $err[] = 'Konfirmasi password tidak cocok.';
if (!$err) {
    $s = $pdo->prepare('SELECT COUNT(*) FROM users WHERE email = ?');
    $s->execute([$v['email']]);
    if ($s->fetchColumn() > 0 || strcasecmp($v['email'], ADMIN_EMAIL) === 0) $err[] = 'Email sudah dipakai.';
}
if ($err) fail('register.xhtml', $err, $v);

$pdo->prepare('INSERT INTO users (nama, email, telepon, password) VALUES (?,?,?,?)')
    ->execute([$v['nama'], $v['email'], $v['telepon'], password_hash($pw, PASSWORD_DEFAULT)]);
flash('Registrasi berhasil. Silakan masuk.');
redirect('login.xhtml');

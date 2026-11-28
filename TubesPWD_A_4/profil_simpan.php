<?php
// Update profil pelanggan: data diri, foto profil (images/profil/), ganti password
require 'config.php';
if (role() !== 'pelanggan') redirect('login.xhtml');
if ($_SERVER['REQUEST_METHOD'] !== 'POST') redirect('profil.xhtml');
csrf_check();
$uid = (int)$_SESSION['user']['id'];
$s = $pdo->prepare('SELECT foto FROM users WHERE id = ?');
$s->execute([$uid]);
$foto = $s->fetchColumn();

$d = [];
foreach (['nama', 'email', 'telepon', 'alamat'] as $k) $d[$k] = trim($_POST[$k] ?? '');
$pwBaru = $_POST['password'] ?? '';
$err = [];

if ($d['nama'] === '') $err[] = 'Nama wajib diisi.';
if (!filter_var($d['email'], FILTER_VALIDATE_EMAIL)) $err[] = 'Format email tidak valid.';
if ($d['telepon'] !== '' && !preg_match('/^[0-9+\-\s]{8,20}$/', $d['telepon'])) $err[] = 'Nomor telepon tidak valid.';
if ($pwBaru !== '' && strlen($pwBaru) < 6) $err[] = 'Password baru minimal 6 karakter.';
$c = $pdo->prepare('SELECT COUNT(*) FROM users WHERE email = ? AND id <> ?');
$c->execute([$d['email'], $uid]);
if ($c->fetchColumn() > 0 || strcasecmp($d['email'], ADMIN_EMAIL) === 0) $err[] = 'Email sudah dipakai pengguna lain.';

$dir = __DIR__ . '/images/profil/';
if (!empty($_FILES['foto']['name'])) {
    $f = $_FILES['foto'];
    if ($f['error'] !== UPLOAD_ERR_OK) {
        $err[] = 'Upload foto gagal.';
    } elseif ($f['size'] > 2 * 1024 * 1024) {
        $err[] = 'Ukuran foto maksimal 2 MB.';
    } else {
        $mime = (new finfo(FILEINFO_MIME_TYPE))->file($f['tmp_name']);
        $ext = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'][$mime] ?? null;
        if (!$ext) {
            $err[] = 'Format foto harus JPG, PNG, atau WebP.';
        } else {
            if (!is_dir($dir)) mkdir($dir, 0755, true);
            $name = bin2hex(random_bytes(8)) . '.' . $ext;
            if (move_uploaded_file($f['tmp_name'], $dir . $name)) {
                if ($foto && is_file($dir . $foto)) unlink($dir . $foto);
                $foto = $name;
            } else {
                $err[] = 'Foto tidak bisa disimpan. Periksa izin folder images/profil.';
            }
        }
    }
}
if ($err) fail('profil.xhtml', $err, $d);

$pdo->prepare('UPDATE users SET nama=?, email=?, telepon=?, alamat=?, foto=? WHERE id=?')
    ->execute([$d['nama'], $d['email'], $d['telepon'], $d['alamat'], $foto, $uid]);
if ($pwBaru !== '') {
    $pdo->prepare('UPDATE users SET password=? WHERE id=?')->execute([password_hash($pwBaru, PASSWORD_DEFAULT), $uid]);
}
$_SESSION['user']['nama'] = $d['nama'];
$_SESSION['user']['email'] = $d['email'];
flash('Profil berhasil diperbarui.');
redirect('profil.xhtml');

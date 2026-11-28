<?php
// Konfigurasi, koneksi database, dan fungsi bantu
session_start();

define('DB_HOST', 'localhost');
define('DB_NAME', 'laundrykita');
define('DB_USER', 'root');
define('DB_PASS', '');

// Akun admin dibuat langsung di kode
define('ADMIN_EMAIL', 'kel4@gmail.com');
define('ADMIN_PASS', 'kel4asep');

define('BIAYA_ANTAR_JEMPUT', 10000);
const EXP_CATS = ['Deterjen/Pewangi', 'Plastik', 'Listrik', 'Air', 'Gas', 'Gaji', 'Sewa', 'Perawatan Mesin', 'Lain-lain'];

try {
    $pdo = new PDO('mysql:host=' . DB_HOST . ';dbname=' . DB_NAME . ';charset=utf8mb4', DB_USER, DB_PASS, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);
} catch (PDOException $ex) {
    exit('Koneksi database gagal. Periksa pengaturan di config.php dan pastikan database sudah diimpor.');
}

function e($s) { return htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8'); }
function redirect($url) { header('Location: ' . $url); exit; }
function role() { return $_SESSION['user']['role'] ?? ''; }

function json_out($d, $code = 200) {
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($d, JSON_UNESCAPED_UNICODE);
    exit;
}
// Untuk endpoint JSON: pastikan peran sesuai
function need($r) {
    if (role() !== $r) json_out(['error' => empty($_SESSION['user']) ? 'login' : 'akses'], 401);
}

function csrf_token() {
    if (empty($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(16));
    return $_SESSION['csrf'];
}
function csrf_check($json = false) {
    if (!hash_equals($_SESSION['csrf'] ?? '', $_POST['csrf'] ?? '')) {
        if ($json) json_out(['error' => 'Token keamanan tidak valid. Muat ulang halaman.'], 400);
        http_response_code(400);
        exit('Token keamanan tidak valid. Muat ulang halaman.');
    }
}

function flash($msg = null, $type = 'ok') {
    if ($msg !== null) { $_SESSION['flash'] = [$msg, $type]; return null; }
    $f = $_SESSION['flash'] ?? null;
    unset($_SESSION['flash']);
    return $f;
}
// Kembali ke form XHTML dengan pesan error + isian lama (password tidak disimpan)
function fail($url, $err, $old = []) {
    flash(implode(' ', (array)$err), 'err');
    unset($old['password'], $old['password2'], $old['csrf']);
    $_SESSION['old'] = $old;
    redirect($url);
}

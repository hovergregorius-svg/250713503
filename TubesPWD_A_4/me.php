<?php
// Info sesi untuk halaman XHTML: pengguna, token CSRF, pesan flash, isian lama form
require 'config.php';
$old = $_SESSION['old'] ?? null;
unset($_SESSION['old']);
json_out(['user' => $_SESSION['user'] ?? null, 'csrf' => csrf_token(), 'flash' => flash(), 'old' => $old]);

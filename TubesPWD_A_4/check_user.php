<?php
//cek ketersediaan email
require 'config.php';
$v = trim($_GET['value'] ?? '');
if ($v === '') json_out(['available' => false, 'message' => 'Email kosong.']);
$me = (int)($_SESSION['user']['id'] ?? 0);
$s = $pdo->prepare('SELECT COUNT(*) FROM users WHERE email = ? AND id <> ?');
$s->execute([$v, $me]);
$ada = $s->fetchColumn() > 0 || strcasecmp($v, ADMIN_EMAIL) === 0;
json_out(['available' => !$ada, 'message' => $ada ? 'Email sudah dipakai.' : 'Email tersedia.']);

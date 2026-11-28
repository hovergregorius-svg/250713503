<?php
require 'config.php';
need('pelanggan');
$s = $pdo->prepare('SELECT nama, email, telepon, alamat, foto FROM users WHERE id = ?');
$s->execute([(int)$_SESSION['user']['id']]);
json_out(['data' => $s->fetch()]);

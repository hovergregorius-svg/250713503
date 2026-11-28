<?php
// Data layanan & harga untuk halaman utama (tanpa login)
require 'config.php';
$r = $pdo->query('SELECT s.id, s.nama, s.deskripsi, s.satuan, s.harga, s.durasi_jam, c.nama AS kategori
    FROM services s LEFT JOIN categories c ON c.id = s.category_id
    WHERE s.aktif = 1 AND (c.id IS NULL OR c.aktif = 1) ORDER BY s.id')->fetchAll();
json_out(['services' => $r]);

<?php
// Status antar jemput dan transaksi laundry milik pelanggan yang login
require 'config.php';
need('pelanggan');
$uid = (int)$_SESSION['user']['id'];

$p = $pdo->prepare('SELECT p.kode, p.jenis, p.status, p.tanggal, p.jam, p.kurir, p.biaya, p.jumlah, s.nama AS layanan, s.satuan, o.nota
    FROM pickups p LEFT JOIN services s ON s.id = p.service_id LEFT JOIN orders o ON o.id = p.order_id
    WHERE p.customer_id = ? ORDER BY p.id DESC');
$p->execute([$uid]);

$o = $pdo->prepare("SELECT o.nota, o.tanggal, o.status, o.est_selesai, o.total, o.dibayar,
    (SELECT GROUP_CONCAT(CONCAT(i.nama, ' × ', TRIM(TRAILING '.' FROM TRIM(TRAILING '0' FROM CAST(i.qty AS CHAR)))) SEPARATOR ', ')
       FROM order_items i WHERE i.order_id = o.id) AS ringkas
    FROM orders o WHERE o.customer_id = ? ORDER BY o.id DESC");
$o->execute([$uid]);

json_out(['pickups' => $p->fetchAll(), 'orders' => $o->fetchAll()]);

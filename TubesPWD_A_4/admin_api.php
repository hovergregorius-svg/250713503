<?php
// API admin (JSON): semua modul dashboard admin. GET = ambil data, POST = ubah data (wajib token CSRF)
require 'config.php';
need('admin');
$a = $_GET['a'] ?? $_POST['a'] ?? '';
if ($_SERVER['REQUEST_METHOD'] === 'POST') csrf_check(true);

function q($sql, $p = []) { global $pdo; $s = $pdo->prepare($sql); $s->execute($p); return $s; }
function rows($sql, $p = []) { return q($sql, $p)->fetchAll(); }
function one($sql, $p = []) { return q($sql, $p)->fetch(); }
function val($sql, $p = []) { $r = q($sql, $p)->fetch(PDO::FETCH_NUM); return $r ? $r[0] : 0; }
function pint($k) { return (int)($_POST[$k] ?? 0); }
function ptxt($k) { return trim($_POST[$k] ?? ''); }
function err($m) { json_out(['error' => $m], 400); }
function ok($x = []) { json_out(['ok' => 1] + $x); }

// Membuat transaksi + item (dipakai form transaksi dan "Buat Transaksi" dari antar jemput)
function buat_order($pdo, $cid, $items, $diskon, $bayar, $metode, $catatan) {
    $sub = 0; $jam = 24;
    foreach ($items as $it) { $sub += $it['subtotal']; $jam = max($jam, (int)$it['durasi']); }
    $diskon = max(0, min($diskon, $sub));
    $total = $sub - $diskon;
    $bayar = max(0, min($bayar, $total));
    $pdo->beginTransaction();
    $pdo->prepare('INSERT INTO orders (nota, customer_id, tanggal, subtotal, diskon, total, dibayar, metode, catatan, est_selesai)
        VALUES (?,?,CURDATE(),?,?,?,?,?,?,DATE_ADD(NOW(), INTERVAL ? HOUR))')
        ->execute([uniqid('T'), $cid, $sub, $diskon, $total, $bayar, $metode, $catatan, $jam]);
    $id = (int)$pdo->lastInsertId();
    $nota = sprintf('LDY-%s-%03d', date('ym'), $id);
    $pdo->prepare('UPDATE orders SET nota = ? WHERE id = ?')->execute([$nota, $id]);
    $ins = $pdo->prepare('INSERT INTO order_items (order_id, service_id, nama, qty, harga, subtotal) VALUES (?,?,?,?,?,?)');
    foreach ($items as $it) $ins->execute([$id, $it['service_id'], $it['nama'], $it['qty'], $it['harga'], $it['subtotal']]);
    $pdo->commit();
    return [$id, $nota, $total];
}

switch ($a) {

case 'dashboard':
    $bln = date('Y-m');
    $inc = "SELECT COALESCE(SUM(LEAST(dibayar, total)), 0) FROM orders WHERE DATE_FORMAT(tanggal, '%Y-%m') = ?";
    $exp = "SELECT COALESCE(SUM(jumlah), 0) FROM expenses WHERE DATE_FORMAT(tanggal, '%Y-%m') = ?";
    $pendapatan = (int)val($inc, [$bln]);
    $pengeluaran = (int)val($exp, [$bln]);
    $chart = [];
    for ($i = 5; $i >= 0; $i--) {
        $d = new DateTime('first day of this month');
        $d->modify("-$i month");
        $m = $d->format('Y-m');
        $chart[] = ['bulan' => $m, 'pendapatan' => (int)val($inc, [$m]), 'pengeluaran' => (int)val($exp, [$m])];
    }
    json_out([
        'stat' => [
            'pelanggan' => (int)val('SELECT COUNT(*) FROM users'),
            'diproses' => (int)val("SELECT COUNT(*) FROM orders WHERE status IN ('Diterima','Diproses')"),
            'siap' => (int)val("SELECT COUNT(*) FROM orders WHERE status = 'Siap Diambil'"),
            'pendapatan' => $pendapatan, 'pengeluaran' => $pengeluaran, 'laba' => $pendapatan - $pengeluaran,
        ],
        'terbaru' => rows('SELECT o.nota, u.nama AS pelanggan, o.status, o.total, o.dibayar FROM orders o JOIN users u ON u.id = o.customer_id ORDER BY o.id DESC LIMIT 5'),
        'chart' => $chart,
        'alert' => [
            'lewat' => (int)val("SELECT COUNT(*) FROM orders WHERE status IN ('Diterima','Diproses') AND est_selesai < NOW()"),
            'siap3' => (int)val("SELECT COUNT(*) FROM orders WHERE status = 'Siap Diambil' AND tanggal < DATE_SUB(CURDATE(), INTERVAL 3 DAY)"),
            'piutang_n' => (int)val('SELECT COUNT(*) FROM orders WHERE dibayar < total'),
            'piutang' => (int)val('SELECT COALESCE(SUM(total - dibayar), 0) FROM orders WHERE dibayar < total'),
        ],
        'terlaris' => rows("SELECT i.nama, SUM(i.qty) AS unit, SUM(i.subtotal) AS omzet FROM order_items i JOIN orders o ON o.id = i.order_id
            WHERE i.service_id IS NOT NULL AND DATE_FORMAT(o.tanggal, '%Y-%m') = ? GROUP BY i.nama ORDER BY unit DESC LIMIT 5", [$bln]),
    ]);

//Pelanggan
case 'customers':
    $k = '%' . trim($_GET['q'] ?? '') . '%';
    json_out(['data' => rows('SELECT u.id, u.nama, u.email, u.telepon, u.alamat, (SELECT COUNT(*) FROM orders o WHERE o.customer_id = u.id) AS orders
        FROM users u WHERE u.nama LIKE ? OR u.telepon LIKE ? OR u.email LIKE ? ORDER BY u.id DESC', [$k, $k, $k])]);
case 'customer_save':
    $id = pint('id'); $nama = ptxt('nama'); $tel = ptxt('telepon'); $em = ptxt('email'); $alm = ptxt('alamat');
    if ($nama === '') err('Nama wajib diisi.');
    if ($tel !== '' && !preg_match('/^[0-9+\-\s]{8,20}$/', $tel)) err('Nomor telepon tidak valid.');
    if ($em !== '' && !filter_var($em, FILTER_VALIDATE_EMAIL)) err('Format email tidak valid.');
    if ($em !== '' && val('SELECT COUNT(*) FROM users WHERE email = ? AND id <> ?', [$em, $id]) > 0) err('Email sudah dipakai.');
    $em = $em === '' ? null : $em;
    if ($id) q('UPDATE users SET nama=?, telepon=?, email=?, alamat=? WHERE id=?', [$nama, $tel, $em, $alm, $id]);
    else q('INSERT INTO users (nama, telepon, email, alamat) VALUES (?,?,?,?)', [$nama, $tel, $em, $alm]);
    ok();
case 'customer_delete':
    q('DELETE FROM users WHERE id = ?', [pint('id')]);
    ok();

//Kategori layanan
case 'categories':
    json_out(['data' => rows('SELECT c.id, c.nama, c.aktif, (SELECT COUNT(*) FROM services s WHERE s.category_id = c.id) AS jumlah FROM categories c ORDER BY c.id')]);
case 'category_save':
    $id = pint('id'); $nama = ptxt('nama'); $akt = pint('aktif') ? 1 : 0;
    if ($nama === '') err('Nama kategori wajib diisi.');
    if ($id) q('UPDATE categories SET nama=?, aktif=? WHERE id=?', [$nama, $akt, $id]);
    else q('INSERT INTO categories (nama, aktif) VALUES (?,?)', [$nama, $akt]);
    ok();
case 'category_delete':
    q('DELETE FROM categories WHERE id = ?', [pint('id')]);
    ok();

//Layanan
case 'services':
    $k = '%' . trim($_GET['q'] ?? '') . '%';
    json_out(['data' => rows('SELECT s.*, c.nama AS kategori FROM services s LEFT JOIN categories c ON c.id = s.category_id
        WHERE s.nama LIKE ? OR c.nama LIKE ? ORDER BY s.id', [$k, $k])]);
case 'service_save':
    $id = pint('id'); $nama = ptxt('nama'); $cat = pint('category_id') ?: null; $des = ptxt('deskripsi');
    $sat = in_array($_POST['satuan'] ?? '', ['kg', 'pcs', 'meter', 'pasang'], true) ? $_POST['satuan'] : 'kg';
    $harga = pint('harga'); $dur = pint('durasi_jam'); $akt = pint('aktif') ? 1 : 0;
    if ($nama === '') err('Nama layanan wajib diisi.');
    if ($harga <= 0) err('Harga harus lebih dari 0.');
    if ($dur <= 0) err('Durasi harus lebih dari 0 jam.');
    if ($id) q('UPDATE services SET category_id=?, nama=?, deskripsi=?, satuan=?, harga=?, durasi_jam=?, aktif=? WHERE id=?', [$cat, $nama, $des, $sat, $harga, $dur, $akt, $id]);
    else q('INSERT INTO services (category_id, nama, deskripsi, satuan, harga, durasi_jam, aktif) VALUES (?,?,?,?,?,?,?)', [$cat, $nama, $des, $sat, $harga, $dur, $akt]);
    ok();
case 'service_delete':
    q('DELETE FROM services WHERE id = ?', [pint('id')]);
    ok();

//Transaksi laundry
case 'orders':
    $w = ['1=1']; $p = [];
    $k = trim($_GET['q'] ?? '');
    if ($k !== '') { $w[] = '(o.nota LIKE ? OR u.nama LIKE ? OR u.telepon LIKE ?)'; array_push($p, "%$k%", "%$k%", "%$k%"); }
    if (($_GET['date'] ?? '') !== '') { $w[] = 'o.tanggal = ?'; $p[] = $_GET['date']; }
    if (($_GET['status'] ?? '') !== '') { $w[] = 'o.status = ?'; $p[] = $_GET['status']; }
    if (($_GET['bayar'] ?? '') === 'lunas') $w[] = 'o.dibayar >= o.total';
    if (($_GET['bayar'] ?? '') === 'belum') $w[] = 'o.dibayar < o.total';
    $r = rows('SELECT o.*, u.nama AS pelanggan, u.telepon FROM orders o JOIN users u ON u.id = o.customer_id WHERE ' . implode(' AND ', $w) . ' ORDER BY o.id DESC', $p);
    foreach ($r as $i => $o) $r[$i]['items'] = rows('SELECT nama, qty, harga, subtotal FROM order_items WHERE order_id = ?', [$o['id']]);
    json_out(['data' => $r]);
case 'order_form':
    json_out([
        'customers' => rows('SELECT id, nama, telepon FROM users ORDER BY nama'),
        'services' => rows('SELECT id, nama, harga, satuan FROM services WHERE aktif = 1 ORDER BY nama'),
    ]);
case 'order_save':
    $cid = pint('customer_id');
    if (ptxt('new_nama') !== '') {
        q('INSERT INTO users (nama, telepon) VALUES (?,?)', [ptxt('new_nama'), ptxt('new_telepon')]);
        $cid = (int)$pdo->lastInsertId();
    } elseif (!$cid || !one('SELECT id FROM users WHERE id = ?', [$cid])) err('Pilih pelanggan.');
    $raw = json_decode($_POST['items'] ?? '[]', true);
    $items = [];
    foreach ((array)$raw as $r) {
        $sid = (int)($r['service_id'] ?? 0); $qty = (float)($r['qty'] ?? 0);
        if (!$sid || $qty <= 0) continue;
        $s = one('SELECT * FROM services WHERE id = ?', [$sid]);
        if ($s) $items[] = ['service_id' => $sid, 'nama' => $s['nama'], 'qty' => $qty, 'harga' => (int)$s['harga'], 'subtotal' => (int)round($qty * $s['harga']), 'durasi' => (int)$s['durasi_jam']];
    }
    if (!$items) err('Tambahkan minimal satu item layanan.');
    $metode = ($_POST['metode'] ?? '') === 'Transfer' ? 'Transfer' : 'Tunai';
    [$id, $nota, $total] = buat_order($pdo, $cid, $items, pint('diskon'), pint('bayar'), $metode, ptxt('catatan'));
    ok(['nota' => $nota, 'total' => $total]);
case 'order_status':
    $st = $_POST['status'] ?? '';
    if (!in_array($st, ['Diterima', 'Diproses', 'Siap Diambil', 'Sudah Diambil'], true)) err('Status tidak valid.');
    q('UPDATE orders SET status = ? WHERE id = ?', [$st, pint('id')]);
    ok();
case 'order_pay':
    if (pint('jumlah') <= 0) err('Jumlah pembayaran harus lebih dari 0.');
    q('UPDATE orders SET dibayar = LEAST(total, dibayar + ?) WHERE id = ?', [pint('jumlah'), pint('id')]);
    ok();
case 'order_delete':
    q('DELETE FROM orders WHERE id = ?', [pint('id')]);
    ok();

//Antar jemput
case 'pickups':
    $w = '1=1'; $p = [];
    if (($_GET['status'] ?? '') !== '') { $w = 'p.status = ?'; $p[] = $_GET['status']; }
    json_out([
        'data' => rows('SELECT p.*, u.nama AS pelanggan, s.nama AS layanan, s.satuan, o.nota FROM pickups p JOIN users u ON u.id = p.customer_id
            LEFT JOIN services s ON s.id = p.service_id LEFT JOIN orders o ON o.id = p.order_id WHERE ' . $w . ' ORDER BY p.id DESC', $p),
        'baru' => (int)val("SELECT COUNT(*) FROM pickups WHERE status = 'Menunggu Konfirmasi'"),
        'jalan' => (int)val("SELECT COUNT(*) FROM pickups WHERE status IN ('Dikonfirmasi','Kurir Menuju','Dijemput','Tiba di Outlet')"),
        'total' => (int)val('SELECT COUNT(*) FROM pickups'),
    ]);
case 'pickup_update':
    $st = $_POST['status'] ?? '';
    if (!in_array($st, ['Menunggu Konfirmasi', 'Dikonfirmasi', 'Kurir Menuju', 'Dijemput', 'Tiba di Outlet', 'Diantar', 'Dibatalkan'], true)) err('Status tidak valid.');
    q('UPDATE pickups SET kurir = ?, status = ? WHERE id = ?', [ptxt('kurir'), $st, pint('id')]);
    ok();
case 'pickup_to_order':
    $pk = one('SELECT * FROM pickups WHERE id = ?', [pint('id')]);
    if (!$pk) err('Permintaan tidak ditemukan.');
    if ($pk['order_id']) err('Transaksi untuk permintaan ini sudah dibuat.');
    $items = [];
    $s = one('SELECT * FROM services WHERE id = ?', [(int)$pk['service_id']]);
    if ($s) $items[] = ['service_id' => (int)$s['id'], 'nama' => $s['nama'], 'qty' => (float)$pk['jumlah'], 'harga' => (int)$s['harga'], 'subtotal' => (int)round($pk['jumlah'] * $s['harga']), 'durasi' => (int)$s['durasi_jam']];
    $items[] = ['service_id' => null, 'nama' => 'Biaya antar jemput', 'qty' => 1, 'harga' => (int)$pk['biaya'], 'subtotal' => (int)$pk['biaya'], 'durasi' => 0];
    [$id, $nota] = buat_order($pdo, (int)$pk['customer_id'], $items, 0, 0, 'Tunai', 'Dari ' . $pk['kode']);
    q("UPDATE pickups SET order_id = ?, status = 'Tiba di Outlet' WHERE id = ?", [$id, (int)$pk['id']]);
    ok(['nota' => $nota]);

//Pengeluaran
case 'expenses':
    $from = $_GET['from'] ?? date('Y-m-d', strtotime('-30 days')); $to = $_GET['to'] ?? date('Y-m-d');
    $w = 'tanggal BETWEEN ? AND ?'; $p = [$from, $to];
    if (($_GET['kat'] ?? '') !== '') { $w .= ' AND kategori = ?'; $p[] = $_GET['kat']; }
    json_out(['data' => rows("SELECT * FROM expenses WHERE $w ORDER BY tanggal DESC, id DESC", $p), 'kategori' => EXP_CATS]);
case 'expense_save':
    $id = pint('id'); $kat = $_POST['kategori'] ?? ''; $tgl = ptxt('tanggal');
    if (!in_array($kat, EXP_CATS, true)) err('Pilih kategori pengeluaran.');
    if (pint('jumlah') <= 0) err('Jumlah harus lebih dari 0.');
    if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $tgl)) err('Tanggal tidak valid.');
    if ($id) q('UPDATE expenses SET tanggal=?, kategori=?, keterangan=?, jumlah=? WHERE id=?', [$tgl, $kat, ptxt('keterangan'), pint('jumlah'), $id]);
    else q('INSERT INTO expenses (tanggal, kategori, keterangan, jumlah) VALUES (?,?,?,?)', [$tgl, $kat, ptxt('keterangan'), pint('jumlah')]);
    ok();
case 'expense_delete':
    q('DELETE FROM expenses WHERE id = ?', [pint('id')]);
    ok();

default:
    err('Aksi tidak dikenal.');
}

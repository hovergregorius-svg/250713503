<?php
// Pelanggan membuat permintaan antar jemput
require 'config.php';
if (role() !== 'pelanggan') redirect('login.xhtml');
if ($_SERVER['REQUEST_METHOD'] !== 'POST') redirect('antar_jemput.xhtml');
csrf_check();
$uid = (int)$_SESSION['user']['id'];
$d = [];
foreach (['jenis', 'service_id', 'jumlah', 'alamat', 'lat', 'lng', 'telepon', 'email', 'tanggal', 'jam', 'catatan'] as $k) $d[$k] = trim($_POST[$k] ?? '');
$d['jumlah'] = str_replace(',', '.', $d['jumlah']);
$err = [];

if (!in_array($d['jenis'], ['Jemput dan Antar', 'Jemput Saja', 'Antar Saja'], true)) $err[] = 'Pilih jenis antar jemput.';
$sv = $pdo->prepare('SELECT id FROM services WHERE id = ? AND aktif = 1');
$sv->execute([(int)$d['service_id']]);
if (!$sv->fetch()) $err[] = 'Pilih layanan.';
if (!is_numeric($d['jumlah']) || $d['jumlah'] <= 0 || $d['jumlah'] > 100) $err[] = 'Perkiraan berat/jumlah harus 0,1 - 100.';
if ($d['alamat'] === '') $err[] = 'Alamat lengkap wajib diisi.';
if (!preg_match('/^[0-9+\-\s]{8,20}$/', $d['telepon'])) $err[] = 'Nomor HP tidak valid.';
if (!filter_var($d['email'], FILTER_VALIDATE_EMAIL)) $err[] = 'Email tidak valid.';
if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $d['tanggal']) || $d['tanggal'] < date('Y-m-d')) $err[] = 'Tanggal jemput tidak valid.';
if (!preg_match('/^\d{2}:\d{2}$/', $d['jam']) || $d['jam'] < '08:00' || $d['jam'] > '20:00') $err[] = 'Jam jemput harus antara 08.00 dan 20.00.';
$lat = $lng = null;
if (is_numeric($d['lat']) && is_numeric($d['lng']) && abs($d['lat']) <= 90 && abs($d['lng']) <= 180) { $lat = (float)$d['lat']; $lng = (float)$d['lng']; }
if ($err) fail('antar_jemput.xhtml', $err, $d);

$pdo->prepare('INSERT INTO pickups (kode, customer_id, jenis, service_id, jumlah, alamat, lat, lng, telepon, email, tanggal, jam, catatan, biaya)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
    ->execute([uniqid('T'), $uid, $d['jenis'], (int)$d['service_id'], (float)$d['jumlah'], $d['alamat'], $lat, $lng, $d['telepon'], $d['email'], $d['tanggal'], $d['jam'], $d['catatan'], BIAYA_ANTAR_JEMPUT]);
$id = (int)$pdo->lastInsertId();
$kode = sprintf('AJ-%s-%03d', date('ym'), $id);
$pdo->prepare('UPDATE pickups SET kode = ? WHERE id = ?')->execute([$kode, $id]);
flash('Permintaan antar jemput terkirim dengan kode ' . $kode . '. Pantau statusnya di halaman ini.');
redirect('cek_status.xhtml');

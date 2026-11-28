CREATE DATABASE IF NOT EXISTS laundrykita CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE laundrykita;

-- Hanya pelanggan. Akun admin dibuat langsung di config.php
CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nama VARCHAR(100) NOT NULL,
  email VARCHAR(120) DEFAULT NULL UNIQUE,
  telepon VARCHAR(20) DEFAULT NULL,
  alamat TEXT DEFAULT NULL,
  foto VARCHAR(100) DEFAULT NULL,
  password VARCHAR(255) DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nama VARCHAR(60) NOT NULL,
  aktif TINYINT(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB;

CREATE TABLE services (
  id INT AUTO_INCREMENT PRIMARY KEY,
  category_id INT DEFAULT NULL,
  nama VARCHAR(80) NOT NULL,
  deskripsi VARCHAR(255) DEFAULT NULL,
  satuan ENUM('kg','pcs','meter','pasang') NOT NULL DEFAULT 'kg',
  harga INT NOT NULL,
  durasi_jam INT NOT NULL DEFAULT 24,
  aktif TINYINT(1) NOT NULL DEFAULT 1,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nota VARCHAR(24) NOT NULL UNIQUE,
  customer_id INT NOT NULL,
  tanggal DATE NOT NULL,
  status ENUM('Diterima','Diproses','Siap Diambil','Sudah Diambil') NOT NULL DEFAULT 'Diterima',
  subtotal INT NOT NULL,
  diskon INT NOT NULL DEFAULT 0,
  total INT NOT NULL,
  dibayar INT NOT NULL DEFAULT 0,
  metode ENUM('Tunai','Transfer') NOT NULL DEFAULT 'Tunai',
  catatan VARCHAR(255) DEFAULT NULL,
  est_selesai DATETIME NOT NULL,
  FOREIGN KEY (customer_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE order_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  service_id INT DEFAULT NULL,
  nama VARCHAR(80) NOT NULL,
  qty DECIMAL(8,2) NOT NULL,
  harga INT NOT NULL,
  subtotal INT NOT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE pickups (
  id INT AUTO_INCREMENT PRIMARY KEY,
  kode VARCHAR(24) NOT NULL UNIQUE,
  customer_id INT NOT NULL,
  jenis ENUM('Jemput dan Antar','Jemput Saja','Antar Saja') NOT NULL,
  service_id INT DEFAULT NULL,
  jumlah DECIMAL(8,2) NOT NULL,
  alamat TEXT NOT NULL,
  lat DECIMAL(10,7) DEFAULT NULL,
  lng DECIMAL(10,7) DEFAULT NULL,
  telepon VARCHAR(20) NOT NULL,
  email VARCHAR(120) NOT NULL,
  tanggal DATE NOT NULL,
  jam TIME NOT NULL,
  catatan VARCHAR(255) DEFAULT NULL,
  kurir VARCHAR(60) DEFAULT NULL,
  status ENUM('Menunggu Konfirmasi','Dikonfirmasi','Kurir Menuju','Dijemput','Tiba di Outlet','Diantar','Dibatalkan') NOT NULL DEFAULT 'Menunggu Konfirmasi',
  biaya INT NOT NULL DEFAULT 10000,
  order_id INT DEFAULT NULL,
  FOREIGN KEY (customer_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE SET NULL,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE expenses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tanggal DATE NOT NULL,
  kategori VARCHAR(40) NOT NULL,
  keterangan VARCHAR(150) DEFAULT NULL,
  jumlah INT NOT NULL
) ENGINE=InnoDB;

INSERT INTO categories (nama) VALUES ('Laundry Kiloan'),('Perlengkapan Rumah'),('Layanan Express'),('Perawatan Sepatu');
INSERT INTO services (category_id, nama, deskripsi, satuan, harga, durasi_jam) VALUES
(2,'Cuci Bed Cover','Bed cover bersih, lembut, dan wangi untuk tidur yang lebih nyaman.','pcs',25000,48),
(1,'Cuci + Setrika','Paket lengkap cuci, kering, dan setrika untuk pakaian harian.','kg',7000,48),
(3,'Cuci + Setrika Express','Paket cepat selesai untuk kebutuhan pakaian yang mendesak.','kg',12000,6),
(2,'Cuci Karpet','Pencucian karpet menyeluruh agar bebas debu, noda, dan bau.','meter',15000,72),
(1,'Cuci Kering','Pakaian dicuci dan dikeringkan, siap disetrika di rumah.','kg',5000,24),
(4,'Cuci Sepatu','Perawatan sepatu sesuai material agar bersih tanpa merusak.','pasang',45000,72);

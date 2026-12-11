import { useEffect, useMemo, useState } from 'react';
import { getRedirectResult, onAuthStateChanged, reload, signOut } from 'firebase/auth';
import { auth } from './lib/firebase.js';
import { difficultySettings, PRACTICE_LIVES } from './game-settings.js';
import { ArrowLeft, ArrowRight, Check, ChevronDown, Clock3, Code2, Cpu, Gem, Heart, House, Lightbulb, Menu, Monitor, Play, RotateCcw, Trophy, X } from 'lucide-react';
import AuthForm from './components/AuthForm.jsx';
import PasswordResetForm from './components/PasswordResetForm.jsx';
import ExamView from './components/ExamView.jsx';
import ExamResult from './components/ExamResult.jsx';
import { apiRequest } from './lib/api.js';
import { loadGameStats, resetGameStats as resetAccountGameStats, saveGameScore } from './lib/game-stats.js';
import { modes } from './modes.js';

const quizSets = {
  quiz: {
    title: 'Kuis teknologi', category: 'DASAR TEKNOLOGI', color: 'blue',
    questions: [
      { q: 'Apa fungsi utama RAM pada komputer?', options: ['Menyimpan data secara permanen', 'Menyimpan data sementara saat komputer bekerja', 'Menghubungkan komputer ke internet', 'Mengatur tegangan listrik'], answer: 1, explain: 'RAM menyimpan data sementara yang sedang dipakai prosesor. Isinya akan hilang saat komputer dimatikan.' },
      { q: 'Apa kepanjangan dari URL?', options: ['Universal Resource Link', 'Uniform Resource Locator', 'Unified Routing Language', 'User Reference Location'], answer: 1, explain: 'URL adalah alamat unik untuk menemukan sumber daya di internet.' },
      { q: 'Perangkat mana yang meneruskan paket data antarjaringan?', options: ['Router', 'Keyboard', 'Monitor', 'Scanner'], answer: 0, explain: 'Router meneruskan paket data di antara jaringan yang berbeda.' },
      { q: 'Manakah contoh sistem operasi?', options: ['Python', 'HTML', 'Linux', 'Figma'], answer: 2, explain: 'Linux adalah sistem operasi yang mengelola perangkat keras dan aplikasi komputer.' },
      { q: 'Apa kegunaan utama HTML?', options: ['Menyusun struktur halaman web', 'Mengelola basis data', 'Mengenkripsi jaringan', 'Mengedit foto'], answer: 0, explain: 'HTML memberi struktur dan makna pada konten halaman web.' },
      { q: 'Komponen komputer yang menjalankan instruksi program adalah…', options: ['CPU', 'SSD', 'Speaker', 'Webcam'], answer: 0, explain: 'CPU memproses instruksi dan operasi utama pada komputer.' },
      { q: 'Manakah perangkat penyimpanan yang tetap menyimpan data tanpa daya?', options: ['RAM', 'Cache', 'SSD', 'Register'], answer: 2, explain: 'SSD menyimpan data secara permanen meski komputer dimatikan.' },
      { q: 'Apa fungsi DNS saat membuka situs web?', options: ['Mengubah nama domain menjadi alamat IP', 'Mempercepat kipas komputer', 'Menghapus virus otomatis', 'Menyimpan kata sandi di browser'], answer: 0, explain: 'DNS mencari alamat IP yang sesuai dengan nama domain.' },
      { q: 'Manakah contoh peramban web?', options: ['Firefox', 'Ubuntu', 'PostgreSQL', 'Figma'], answer: 0, explain: 'Firefox adalah aplikasi untuk membuka dan menjelajahi halaman web.' },
      { q: 'Apa kepanjangan dari HTTP?', options: ['HyperText Transfer Protocol', 'High Transfer Text Program', 'Host Tracking Terminal Process', 'Hyperlink Tool Transfer Package'], answer: 0, explain: 'HTTP adalah protokol untuk pertukaran data antara browser dan server web.' },
      { q: 'Perangkat yang mengubah sinyal digital menjadi tampilan visual adalah…', options: ['Monitor', 'Mikrofon', 'Router', 'Touchpad'], answer: 0, explain: 'Monitor menampilkan keluaran visual dari komputer.' },
      { q: 'Apa tujuan membuat salinan cadangan (backup) data?', options: ['Memulihkan data jika data asli hilang', 'Membuat layar lebih terang', 'Menambah kecepatan internet', 'Mengganti sistem operasi'], answer: 0, explain: 'Backup menyediakan salinan data yang bisa dipulihkan saat data asli rusak atau hilang.' },
      { q: 'Manakah kata sandi yang paling kuat?', options: ['password123', 'namasaya', 'Kopi!Langit7Biru', '12345678'], answer: 2, explain: 'Kata sandi panjang dengan campuran huruf, angka, dan simbol lebih sulit ditebak.' },
      { q: 'Apa fungsi utama kartu grafis (GPU)?', options: ['Memproses tampilan grafis dan video', 'Menyimpan berkas jangka panjang', 'Mengatur koneksi Wi-Fi', 'Mencetak dokumen'], answer: 0, explain: 'GPU memproses dan merender gambar, video, serta grafis 3D.' },
      { q: 'Manakah contoh perangkat input?', options: ['Keyboard', 'Proyektor', 'Speaker', 'Monitor'], answer: 0, explain: 'Keyboard mengirim masukan berupa teks dan perintah ke komputer.' },
      { q: 'Apa kepanjangan dari Wi-Fi?', options: ['Wireless Fidelity', 'Wide File Finder', 'Wired Fiber', 'Web Interface Format'], answer: 0, explain: 'Wi-Fi adalah teknologi jaringan nirkabel yang menghubungkan perangkat ke jaringan.' },
      { q: 'Apa fungsi firewall pada jaringan?', options: ['Menyaring lalu lintas jaringan berdasarkan aturan keamanan', 'Menambah kapasitas RAM', 'Mencadangkan foto', 'Mengubah dokumen menjadi PDF'], answer: 0, explain: 'Firewall memantau dan menyaring lalu lintas jaringan untuk membantu melindungi perangkat.' },
      { q: 'Satuan umum untuk mengukur kapasitas penyimpanan adalah…', options: ['Gigabyte', 'Hertz', 'Volt', 'Watt'], answer: 0, explain: 'Gigabyte (GB) adalah satuan untuk mengukur jumlah data yang dapat disimpan.' },
      { q: 'Apa arti perangkat lunak sumber terbuka (open source)?', options: ['Kode sumbernya tersedia untuk dipelajari dan dikembangkan', 'Hanya bisa dipakai tanpa internet', 'Tidak dapat diperbarui', 'Selalu berbayar mahal'], answer: 0, explain: 'Perangkat lunak open source menyediakan kode sumber dengan lisensi yang mengizinkan penggunaan dan pengembangan.' },
      { q: 'Manakah contoh layanan penyimpanan awan?', options: ['Google Drive', 'Notepad', 'Kalkulator', 'Paint'], answer: 0, explain: 'Google Drive menyimpan berkas di server yang dapat diakses melalui internet.' },
      { q: 'Apa yang dimaksud dengan phishing?', options: ['Upaya menipu untuk mencuri informasi sensitif', 'Proses mempercepat prosesor', 'Cara membersihkan layar', 'Metode mengompres gambar'], answer: 0, explain: 'Phishing menggunakan pesan atau situs palsu untuk memancing data seperti kata sandi.' },
      { q: 'Ekstensi berkas .jpg biasanya digunakan untuk…', options: ['Gambar', 'Audio', 'Program yang dapat dijalankan', 'Arsip terkompresi'], answer: 0, explain: 'JPG adalah format berkas gambar yang umum digunakan untuk foto.' },
      { q: 'Apa fungsi sistem operasi pada perangkat?', options: ['Mengelola perangkat keras dan menjalankan aplikasi', 'Menyediakan listrik dari stopkontak', 'Membuat jaringan internet global', 'Mengganti semua berkas menjadi gambar'], answer: 0, explain: 'Sistem operasi mengelola sumber daya perangkat dan menyediakan layanan bagi aplikasi.' },
      { q: 'Apa fungsi port USB pada komputer?', options: ['Menghubungkan perangkat tambahan dan memindahkan data', 'Mendinginkan prosesor dengan air', 'Mengubah teks menjadi suara otomatis', 'Mengatur ukuran layar'], answer: 0, explain: 'Port USB menghubungkan perangkat seperti mouse dan flash drive, serta dapat digunakan untuk transfer data.' },
      { q: 'Teknologi apa yang memungkinkan situs web menyesuaikan tampilannya dengan ukuran layar?', options: ['Desain responsif', 'Defragmentasi', 'Enkripsi simetris', 'Kompresi audio'], answer: 0, explain: 'Desain responsif menyesuaikan tata letak halaman dengan ukuran dan jenis layar.' },
    ],
  },
  algorithm: {
    title: 'Tantangan algoritma', category: 'LOGIKA & KODE', color: 'pink',
    questions: [
      { q: 'Apa output kode berikut?', code: 'angka = 5\nif angka > 3:\n    print("Benar")\nelse:\n    print("Salah")', options: ['Benar', 'Salah', '5', 'Tidak ada output'], answer: 0, explain: 'Nilai 5 lebih besar dari 3, maka kondisi if terpenuhi dan program mencetak “Benar”.' },
      { q: 'Berapa hasil dari 3 * 4 + 2?', options: ['18', '14', '20', '24'], answer: 1, explain: 'Perkalian dikerjakan lebih dulu: 3 × 4 = 12, lalu ditambah 2 menjadi 14.' },
      { q: 'Operator logika AND menghasilkan true saat…', options: ['Salah satu kondisi benar', 'Semua kondisi benar', 'Semua kondisi salah', 'Tidak ada kondisi'], answer: 1, explain: 'AND bernilai true jika semua kondisi yang diuji bernilai true.' },
      { q: 'Struktur apa yang mengulang instruksi selama kondisi terpenuhi?', options: ['IF', 'PRINT', 'WHILE', 'RETURN'], answer: 2, explain: 'Perulangan WHILE menjalankan instruksi selama kondisi bernilai true.' },
      { q: 'Variabel digunakan untuk…', options: ['Menyimpan nilai yang dapat dipakai program', 'Menghapus sistem operasi', 'Menghubungkan kabel', 'Menggambar flowchart otomatis'], answer: 0, explain: 'Variabel adalah nama untuk menyimpan nilai yang digunakan saat program berjalan.' },
      { q: 'Berapa hasil dari 10 % 3?', options: ['0', '1', '3', '3,3'], answer: 1, explain: 'Operator % menghasilkan sisa pembagian. Sisa 10 dibagi 3 adalah 1.' },
      { q: 'Apa output dari kode berikut?', code: 'for i in range(3):\n    print(i)', options: ['1, 2, 3', '0, 1, 2', '0, 1, 2, 3', '3'], answer: 1, explain: 'range(3) menghasilkan angka 0, 1, dan 2.' },
      { q: 'Tipe data yang menyimpan nilai benar atau salah disebut…', options: ['String', 'Boolean', 'Float', 'Array'], answer: 1, explain: 'Boolean hanya memiliki dua nilai: true atau false.' },
      { q: 'Apa output dari ekspresi 2 ** 3?', options: ['6', '8', '9', '5'], answer: 1, explain: 'Operator ** berarti pangkat. 2 pangkat 3 sama dengan 8.' },
      { q: 'Struktur data untuk menyimpan beberapa nilai dalam urutan tertentu disebut…', options: ['List', 'Boolean', 'Fungsi', 'Komentar'], answer: 0, explain: 'List menyimpan sekumpulan nilai yang tersusun dan dapat diakses berdasarkan indeks.' },
      { q: 'Apa kegunaan fungsi dalam program?', options: ['Mengelompokkan instruksi agar dapat digunakan kembali', 'Menghapus semua variabel', 'Mengganti perangkat keras', 'Mematikan komputer otomatis'], answer: 0, explain: 'Fungsi mengemas instruksi untuk dipanggil kembali saat dibutuhkan.' },
      { q: 'Jika x = 4, berapa nilai x setelah x = x + 3?', options: ['1', '4', '7', '12'], answer: 2, explain: 'Nilai awal x ditambah 3, sehingga nilai barunya adalah 7.' },
      { q: 'Berapa hasil dari 8 // 3?', options: ['2', '2,67', '3', '5'], answer: 0, explain: 'Operator // membagi lalu membulatkan ke bawah. 8 dibagi 3 menghasilkan 2.' },
      { q: 'Apa output dari kode berikut?', code: 'nama = "Ayu"\nprint("Halo", nama)', options: ['Halo Ayu', 'nama Ayu', 'Halo nama', 'Ayu Halo'], answer: 0, explain: 'print menampilkan teks Halo diikuti nilai variabel nama, yaitu Ayu.' },
      { q: 'Indeks pertama pada list Python biasanya bernilai…', options: ['0', '1', '-1', 'Tidak memiliki indeks'], answer: 0, explain: 'Indeks list Python dimulai dari 0, sehingga elemen pertama berada di indeks 0.' },
      { q: 'Apa hasil dari perbandingan 5 == 5?', options: ['True', 'False', '5', 'Error'], answer: 0, explain: 'Operator == membandingkan kesamaan nilai. Kedua nilai sama, jadi hasilnya True.' },
      { q: 'Perintah apa yang menghentikan perulangan lebih awal?', options: ['break', 'continue', 'print', 'input'], answer: 0, explain: 'break langsung menghentikan perulangan yang sedang berjalan.' },
      { q: 'Apa hasil dari len("kode")?', options: ['4', '3', '5', 'kode'], answer: 0, explain: 'len menghitung jumlah karakter. Kata kode memiliki empat karakter.' },
      { q: 'Apa output dari kode berikut?', code: 'nilai = 7\nif nilai % 2 == 0:\n    print("Genap")\nelse:\n    print("Ganjil")', options: ['Ganjil', 'Genap', '7', 'Tidak ada output'], answer: 0, explain: '7 % 2 menghasilkan 1, jadi kondisi genap salah dan program mencetak Ganjil.' },
      { q: 'Simbol yang umum digunakan untuk memulai komentar satu baris di Python adalah…', options: ['#', '//', '<!--', '**'], answer: 0, explain: 'Tanda # menandai komentar satu baris di Python.' },
      { q: 'Manakah nilai yang termasuk tipe data string?', options: ['"Halo"', '42', '3.14', 'True'], answer: 0, explain: 'String adalah teks, biasanya ditulis di antara tanda kutip.' },
      { q: 'Apa output dari kode berikut?', code: 'angka = [2, 4, 6]\nprint(angka[1])', options: ['4', '2', '6', '[2, 4, 6]'], answer: 0, explain: 'Indeks 1 menunjuk elemen kedua pada list, yaitu 4.' },
      { q: 'Operator mana yang berarti “tidak sama dengan” di Python?', options: ['!=', '==', '>=', '='], answer: 0, explain: 'Operator != membandingkan dua nilai dan bernilai true jika keduanya berbeda.' },
      { q: 'Apa kegunaan perintah return di dalam fungsi?', options: ['Mengirimkan hasil dari fungsi', 'Mengulang fungsi tanpa henti', 'Menghapus fungsi', 'Menampilkan komentar'], answer: 0, explain: 'return mengakhiri pemanggilan fungsi dan dapat mengirimkan nilai hasil.' },
      { q: 'Apa output dari kode berikut?', code: 'total = 0\nfor angka in [1, 2, 3]:\n    total += angka\nprint(total)', options: ['6', '3', '123', '0'], answer: 0, explain: 'Perulangan menjumlahkan 1, 2, dan 3 ke variabel total, sehingga hasilnya 6.' },
    ],
  },
  word: {
    title: 'Tebak istilah', category: 'KATA TEKNOLOGI', color: 'yellow',
    questions: [
      { q: 'Bahasa pemrograman yang populer untuk pemula dan pengembangan web. Tebak istilah 6 huruf.', wordAnswer: 'PYTHON', options: ['PYTHON', 'SERVER', 'BROWSER', 'ROUTER'], answer: 0, explain: 'Python dikenal dengan sintaks yang mudah dibaca dan digunakan untuk berbagai kebutuhan.' },
      { q: 'Perangkat lunak untuk membuka dan menjelajahi halaman web. Tebak istilah 7 huruf.', wordAnswer: 'BROWSER', options: ['BROWSER', 'NETWORK', 'KEYBOARD', 'MONITOR'], answer: 0, explain: 'Browser seperti Firefox atau Chrome meminta dan menampilkan halaman web.' },
      { q: 'Jaringan global yang menghubungkan banyak komputer. Tebak istilah 8 huruf.', wordAnswer: 'INTERNET', options: ['INTERNET', 'DATABASE', 'BLUETOOTH', 'COMPUTER'], answer: 0, explain: 'Internet adalah jaringan global yang menghubungkan perangkat dan layanan digital.' },
      { q: 'Tempat terpusat untuk menyimpan dan mengelola data. Tebak istilah 8 huruf.', wordAnswer: 'DATABASE', options: ['DATABASE', 'KEYBOARD', 'SOFTWARE', 'MONITOR'], answer: 0, explain: 'Database adalah kumpulan data yang disusun agar mudah diakses dan dikelola.' },
      { q: 'Komputer yang menyediakan layanan atau data untuk perangkat lain. Tebak istilah 6 huruf.', wordAnswer: 'SERVER', options: ['SERVER', 'PYTHON', 'ROUTER', 'PIXEL'], answer: 0, explain: 'Server menyediakan layanan, data, atau sumber daya bagi komputer lain.' },
      { q: 'Program untuk menjelajahi halaman web. Tebak istilah 7 huruf.', wordAnswer: 'BROWSER', options: ['BROWSER', 'DISPLAY', 'NETWORK', 'PROCESS'], answer: 0, explain: 'Browser meminta dan menampilkan halaman web, misalnya Firefox.' },
      { q: 'Sekumpulan instruksi untuk menyelesaikan tugas. Tebak istilah 9 huruf.', wordAnswer: 'ALGORITMA', options: ['ALGORITMA', 'KOMPUTER', 'INTERNET', 'PERANGKAT'], answer: 0, explain: 'Algoritma adalah langkah-langkah terurut untuk menyelesaikan masalah.' },
      { q: 'Alat untuk mengetik huruf dan angka ke komputer. Tebak istilah 8 huruf.', wordAnswer: 'KEYBOARD', options: ['KEYBOARD', 'DATABASE', 'ALGORITMA', 'BLUETOOTH'], answer: 0, explain: 'Keyboard adalah perangkat input untuk memasukkan teks dan perintah.' },
      { q: 'Perangkat yang menghubungkan jaringan dan meneruskan data. Tebak istilah 6 huruf.', wordAnswer: 'ROUTER', options: ['ROUTER', 'SERVER', 'PYTHON', 'BROWSER'], answer: 0, explain: 'Router meneruskan lalu lintas data antarperangkat atau jaringan.' },
      { q: 'Perangkat untuk menampilkan gambar dari komputer. Tebak istilah 7 huruf.', wordAnswer: 'MONITOR', options: ['MONITOR', 'KEYBOARD', 'SOFTWARE', 'DATABASE'], answer: 0, explain: 'Monitor menampilkan gambar dan informasi visual dari komputer.' },
      { q: 'Program yang memberi instruksi pada komputer. Tebak istilah 8 huruf.', wordAnswer: 'SOFTWARE', options: ['SOFTWARE', 'HARDWARE', 'ALGORITMA', 'INTERNET'], answer: 0, explain: 'Software adalah perangkat lunak yang berisi program dan instruksi.' },
      { q: 'Komponen fisik yang dapat disentuh pada komputer. Tebak istilah 8 huruf.', wordAnswer: 'HARDWARE', options: ['HARDWARE', 'SOFTWARE', 'DATABASE', 'BROWSER'], answer: 0, explain: 'Hardware adalah bagian fisik komputer, seperti CPU dan keyboard.' },
      { q: 'Teknologi koneksi nirkabel jarak dekat untuk perangkat. Tebak istilah 9 huruf.', wordAnswer: 'BLUETOOTH', options: ['BLUETOOTH', 'ALGORITMA', 'KEYBOARD', 'MONITOR'], answer: 0, explain: 'Bluetooth menghubungkan perangkat secara nirkabel dalam jarak dekat.' },
      { q: 'Satuan terkecil informasi digital bernilai 0 atau 1. Tebak istilah 3 huruf.', wordAnswer: 'BIT', options: ['BIT', 'RAM', 'CPU', 'USB'], answer: 0, explain: 'Bit adalah satuan data terkecil dan dapat bernilai 0 atau 1.' },
      { q: 'Memori sementara yang dipakai komputer saat bekerja. Tebak istilah 3 huruf.', wordAnswer: 'RAM', options: ['RAM', 'BIT', 'CPU', 'SSD'], answer: 0, explain: 'RAM menyimpan data sementara yang sedang digunakan program.' },
      { q: 'Jalur komunikasi yang mengatur pertukaran data di internet. Tebak istilah 8 huruf.', wordAnswer: 'PROTOKOL', options: ['PROTOKOL', 'KEYBOARD', 'MONITOR', 'SOFTWARE'], answer: 0, explain: 'Protokol menetapkan aturan komunikasi antarperangkat dan layanan.' },
      { q: 'Cara melindungi data dengan mengubahnya menjadi kode. Tebak istilah 9 huruf.', wordAnswer: 'ENKRIPSI', options: ['ENKRIPSI', 'ALGORITMA', 'DATABASE', 'BLUETOOTH'], answer: 0, explain: 'Enkripsi mengubah data agar hanya pihak dengan kunci yang sesuai dapat membacanya.' },
      { q: 'Alamat angka yang mengenali perangkat di jaringan. Tebak istilah 6 huruf.', wordAnswer: 'ALAMAT', options: ['ALAMAT', 'SERVER', 'ROUTER', 'BROWSER'], answer: 0, explain: 'Alamat jaringan membantu mengenali dan menemukan perangkat. Alamat IP adalah contohnya.' },
      { q: 'Layanan untuk menyimpan berkas melalui internet. Tebak istilah 4 huruf.', wordAnswer: 'AWAN', options: ['AWAN', 'BIT', 'KODE', 'DATA'], answer: 0, explain: 'Penyimpanan awan menyimpan berkas pada server yang diakses melalui internet.' },
      { q: 'Kumpulan fakta atau informasi yang dapat diolah. Tebak istilah 4 huruf.', wordAnswer: 'DATA', options: ['DATA', 'AWAN', 'BIT', 'KODE'], answer: 0, explain: 'Data adalah fakta atau informasi yang dapat disimpan dan diolah.' },
      { q: 'Tampilan visual yang tersusun dari titik-titik kecil. Tebak istilah 5 huruf.', wordAnswer: 'PIXEL', options: ['PIXEL', 'SERVER', 'ROUTER', 'PYTHON'], answer: 0, explain: 'Pixel adalah titik terkecil yang menyusun gambar digital pada layar.' },
      { q: 'Sistem untuk menemukan halaman dan informasi di web. Tebak istilah 8 huruf.', wordAnswer: 'PENCARI', options: ['PENCARI', 'KEYBOARD', 'ALGORITMA', 'DATABASE'], answer: 0, explain: 'Mesin pencari membantu menemukan informasi dan halaman web.' },
      { q: 'Kode rahasia untuk membuktikan akses ke akun. Tebak istilah 10 huruf.', wordAnswer: 'KATASANDI', options: ['KATASANDI', 'ALGORITMA', 'BLUETOOTH', 'SOFTWARE'], answer: 0, explain: 'Kata sandi digunakan untuk mengautentikasi akses ke akun atau perangkat.' },
      { q: 'Proses memperbaiki kesalahan dalam program. Tebak istilah 7 huruf.', wordAnswer: 'DEBUG', options: ['DEBUG', 'ROUTER', 'SERVER', 'PIXEL'], answer: 0, explain: 'Debugging adalah proses mencari dan memperbaiki kesalahan pada program.' },
      { q: 'Bagian program yang dapat dipanggil untuk menjalankan tugas tertentu. Tebak istilah 8 huruf.', wordAnswer: 'FUNGSI', options: ['FUNGSI', 'ALGORITMA', 'DATABASE', 'KEYBOARD'], answer: 0, explain: 'Fungsi mengelompokkan instruksi untuk menjalankan tugas tertentu dan dapat dipakai kembali.' },
    ],
  },
};

const seniorQuestions = {
  quiz: [
    { q: 'API menerima 10.000 request/detik. Satu instans mampu memproses 2.500 request/detik. Berapa instans minimum untuk memenuhi beban tanpa cadangan kapasitas?', options: ['2', '3', '4', '5'], answer: 2, explain: '10.000 dibagi 2.500 sama dengan 4 instans. Belum ada kapasitas cadangan.' },
    { q: 'Tabel pesanan berisi jutaan baris. Query sering mencari berdasarkan customer_id. Perubahan paling tepat?', options: ['Tambahkan indeks pada customer_id', 'Ganti semua kolom menjadi TEXT', 'Hapus primary key', 'Urutkan tabel secara manual setiap query'], answer: 0, explain: 'Indeks membantu DB menemukan baris berdasarkan customer_id tanpa memindai seluruh tabel.' },
    { q: 'Dua transaksi membaca saldo 100. Keduanya mengurangi 80 lalu menyimpan hasil. Risiko utama tanpa kontrol konkurensi?', options: ['Lost update', 'Buffer overflow', 'Dead code', 'DNS poisoning'], answer: 0, explain: 'Kedua transaksi dapat menulis saldo 20 sehingga salah satu pengurangan hilang; saldo seharusnya -60 atau transaksi ditolak.' },
    { q: 'Layanan harus tetap berjalan saat satu zona pusat data gagal. Desain paling sesuai?', options: ['Replikasi lintas zona dengan failover', 'Satu server lebih besar', 'Cache browser saja', 'Backup mingguan tanpa replika'], answer: 0, explain: 'Replikasi lintas zona dan failover menjaga layanan tersedia saat satu zona gagal.' },
    { q: 'Password disimpan dalam database. Pendekatan penyimpanan terbaik?', options: ['Hash Argon2/bcrypt dengan salt unik', 'Enkripsi Base64', 'SHA-1 tanpa salt', 'Teks biasa dengan akses admin'], answer: 0, explain: 'Password sebaiknya memakai password-hashing lambat seperti Argon2 atau bcrypt dengan salt unik.' },
    { q: 'Sebuah endpoint menerima URL dari pengguna lalu server mengambil isinya. Kerentanan yang harus dicegah?', options: ['SSRF ke layanan internal', 'XSS tersimpan saja', 'Clickjacking saja', 'Race condition visual'], answer: 0, explain: 'Server-side request forgery dapat membuat server mengakses alamat internal; validasi host dan blok rentang privat.' },
    { q: 'Kapan cache invalidation paling dibutuhkan?', options: ['Saat data sumber berubah dan cache berisiko menyajikan nilai lama', 'Saat CSS di-minify', 'Saat menambah komentar kode', 'Saat CPU sedang idle'], answer: 0, explain: 'Cache harus diperbarui atau dibatalkan ketika sumber berubah agar data basi tidak terus disajikan.' },
    { q: 'API membuat resource baru. Status HTTP yang paling tepat saat berhasil?', options: ['200 OK', '201 Created', '204 No Content', '304 Not Modified'], answer: 1, explain: '201 Created menandakan resource baru berhasil dibuat.' },
    { q: 'Mengapa sistem pembayaran memakai idempotency key?', options: ['Mencegah retry membuat transaksi ganda', 'Mengenkripsi nomor kartu', 'Mempercepat DNS', 'Menghindari validasi input'], answer: 0, explain: 'Kunci idempotensi membuat pengulangan request yang sama tidak menciptakan pembayaran kedua.' },
    { q: 'Koneksi database habis karena setiap request membuka koneksi baru. Perbaikan yang tepat?', options: ['Gunakan connection pool dengan batas dan timeout', 'Naikkan timeout tanpa batas', 'Buat koneksi baru lebih cepat', 'Matikan autentikasi database'], answer: 0, explain: 'Connection pool membatasi koneksi aktif dan menggunakan ulang koneksi yang tersedia.' },
    { q: 'Apa konsekuensi utama memilih konsistensi kuat pada operasi lintas wilayah saat jaringan terpartisi?', options: ['Sebagian operasi dapat ditolak atau menunggu', 'Data selalu menjadi lebih kecil', 'Latensi menjadi nol', 'Tidak perlu replikasi'], answer: 0, explain: 'Sistem dapat mengorbankan ketersediaan operasi tertentu demi menjaga konsistensi.' },
    { q: 'Untuk query `WHERE tenant_id = ? AND created_at > ?`, indeks komposit yang umumnya paling sesuai?', options: ['(tenant_id, created_at)', '(created_at, tenant_id, status, name)', '(name)', '(status, name)'], answer: 0, explain: 'Kolom equality tenant_id diletakkan lebih dulu, lalu rentang created_at.' },
    { q: 'Log layanan menunjukkan p95 normal tetapi p99 melonjak tajam. Ini paling mungkin menandakan…', options: ['Sebagian kecil request mengalami latensi ekstrem', 'Semua request gagal', 'Rata-rata pasti nol', 'Throughput selalu meningkat'], answer: 0, explain: 'p99 mengukur ekor distribusi; lonjakan menandakan pengalaman buruk pada sekitar 1% request teratas.' },
    { q: 'Apa fungsi circuit breaker pada sistem terdistribusi?', options: ['Menghentikan sementara request ke dependensi yang terus gagal', 'Mengenkripsi trafik TLS', 'Mengganti load balancer', 'Mengurutkan pesan berdasarkan alfabet'], answer: 0, explain: 'Circuit breaker mencegah kegagalan berantai dengan menghentikan sementara panggilan ke layanan yang gagal.' },
    { q: 'Service membaca pesan dari queue lalu gagal sebelum mencatat hasil. Strategi konsumen paling tangguh?', options: ['Pemrosesan idempoten dan acknowledgment setelah commit', 'Ack sebelum memproses', 'Hapus queue setiap restart', 'Retry tanpa batas tanpa deduplikasi'], answer: 0, explain: 'Pesan dapat terkirim ulang; idempotensi menghindari efek ganda dan ack setelah commit mencegah kehilangan.' },
    { q: 'Mengapa TLS certificate validation tidak boleh dimatikan di produksi?', options: ['Menghilangkan verifikasi identitas server dan membuka risiko MITM', 'Membuat JSON tidak valid', 'Mencegah kompresi gzip', 'Mengubah metode HTTP'], answer: 0, explain: 'Validasi sertifikat memastikan identitas server; mematikannya memungkinkan koneksi ke penyerang.' },
    { q: 'Sebuah deploy merusak versi baru. Mekanisme rilis yang memudahkan rollback cepat?', options: ['Blue-green deployment', 'Mengedit server langsung tanpa versi', 'Menghapus log sebelum rilis', 'Menggabungkan semua layanan ke satu binary'], answer: 0, explain: 'Blue-green menjaga versi lama tetap siap dan memungkinkan pengalihan trafik kembali.' },
    { q: 'Apa tujuan utama content security policy (CSP)?', options: ['Membatasi sumber konten yang boleh dimuat browser', 'Mengatur skema tabel database', 'Menyimpan session di RAM', 'Mengompresi gambar server'], answer: 0, explain: 'CSP membatasi sumber script, style, dan konten lain untuk mengurangi dampak injeksi.' },
    { q: 'Dalam event sourcing, kondisi terkini suatu entitas biasanya diperoleh dari…', options: ['Rangkaian event yang tersimpan', 'Satu file CSS', 'Cache DNS', 'Log browser pengguna saja'], answer: 0, explain: 'Event sourcing menyimpan perubahan sebagai event; state dapat dibangun ulang dari urutannya.' },
    { q: 'Pekerjaan batch gagal setelah memproses setengah data. Sifat desain yang paling membantu retry aman?', options: ['Idempotensi dan checkpoint', 'Randomisasi urutan tanpa catatan', 'Mengabaikan error', 'Menambah ukuran font log'], answer: 0, explain: 'Checkpoint melanjutkan dari posisi terakhir, sementara idempotensi mencegah pemrosesan ulang menggandakan efek.' },
    { q: 'Apa indikator terbaik untuk mengukur error budget layanan?', options: ['SLO dikurangi tingkat keberhasilan aktual selama periode', 'Jumlah commit Git', 'Ukuran image container', 'Jumlah baris dokumentasi'], answer: 0, explain: 'Error budget adalah bagian kegagalan yang masih diizinkan oleh target SLO dalam periode pengukuran.' },
    { q: 'Mengapa secret tidak boleh dimasukkan ke image container?', options: ['Secret tertanam di layer image dan dapat bocor lewat registry', 'Container tidak mendukung variabel', 'Image jadi tidak bisa dijalankan', 'Secret memperlambat DNS'], answer: 0, explain: 'Layer image dapat diperiksa dan disalin; masukkan secret saat runtime melalui secret manager.' },
    { q: 'Untuk mencegah SQL injection, pilihan utama saat menyusun query?', options: ['Prepared statement dengan parameter', 'Menghapus spasi dari input', 'Mengganti kutip dengan backtick manual', 'Menyembunyikan pesan error saja'], answer: 0, explain: 'Prepared statement memisahkan data pengguna dari struktur SQL.' },
    { q: 'Apa keuntungan utama distributed tracing dengan trace ID lintas layanan?', options: ['Menelusuri satu request melewati banyak service', 'Mengganti enkripsi database', 'Menjamin query selalu cepat', 'Menghilangkan kebutuhan metrik'], answer: 0, explain: 'Trace ID menghubungkan span lintas service sehingga bottleneck request dapat ditelusuri.' },
    { q: 'Sistem memiliki throughput tinggi, tetapi antrean terus bertambah. Interpretasi paling tepat?', options: ['Konsumen memproses lebih lambat daripada laju pesan masuk', 'Sistem pasti punya memori kosong', 'Latency pasti turun', 'Produsen tidak mengirim data'], answer: 0, explain: 'Pertumbuhan backlog berarti laju kedatangan pesan melampaui laju pemrosesan konsumen.' },
  ],
  algorithm: [
    { q: 'Kompleksitas waktu binary search pada array terurut berukuran n adalah…', options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'], answer: 1, explain: 'Setiap langkah membelah ruang pencarian menjadi dua, menghasilkan O(log n).' },
    { q: 'Fungsi rekursif memproses n elemen dan memanggil dirinya sekali untuk n-1. Kompleksitas stack ruangnya?', options: ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'], answer: 2, explain: 'Kedalaman rekursi mencapai n, sehingga stack call memakai O(n) ruang.' },
    { q: 'Apa output kode Python ini?', code: 'a = [1, 2, 3]\nb = a\nb.append(4)\nprint(a)', options: ['[1, 2, 3]', '[1, 2, 3, 4]', '[4]', 'Error'], answer: 1, explain: 'b dan a merujuk list yang sama; append lewat b mengubah list a.' },
    { q: 'Loop bersarang masing-masing berjalan n kali. Kompleksitas waktu dominan?', options: ['O(log n)', 'O(n)', 'O(n log n)', 'O(n²)'], answer: 3, explain: 'Dua loop penuh masing-masing n iterasi menghasilkan n × n operasi.' },
    { q: 'Untuk mencari shortest path pada graf berbobot nonnegatif, algoritma yang tepat?', options: ['Dijkstra', 'DFS standar', 'Bubble sort', 'Kruskal'], answer: 0, explain: 'Dijkstra menghitung jarak terpendek dari sumber pada graf dengan bobot nonnegatif.' },
    { q: 'Struktur data yang cocok untuk memproses elemen berdasarkan prioritas minimum?', options: ['Min-heap', 'Stack LIFO', 'Hash set', 'Linked list tanpa urutan'], answer: 0, explain: 'Min-heap menyediakan akses efisien ke elemen dengan prioritas terkecil.' },
    { q: 'Apa hasil operasi XOR bitwise `12 ^ 10`?', options: ['2', '6', '8', '22'], answer: 1, explain: '12 = 1100 dan 10 = 1010; XOR menghasilkan 0110, yaitu 6.' },
    { q: 'Hash table berukuran 8 memakai `key % 8`. Bucket untuk key 29?', options: ['3', '4', '5', '6'], answer: 2, explain: '29 modulo 8 menghasilkan sisa 5 karena 8 × 3 = 24, lalu 29 − 24 = 5.' },
    { q: 'Untuk mempertahankan urutan item sekaligus lookup rata-rata O(1) berdasarkan key, struktur paling sesuai?', options: ['Ordered map/hash map berurutan', 'Stack saja', 'Binary heap', 'Queue melingkar'], answer: 0, explain: 'Ordered hash map mempertahankan urutan penyisipan dan menyediakan lookup rata-rata konstan.' },
    { q: 'Relasi rekurensi merge sort adalah T(n)=2T(n/2)+O(n). Kompleksitasnya?', options: ['O(log n)', 'O(n)', 'O(n log n)', 'O(n²)'], answer: 2, explain: 'Dua submasalah setengah ukuran ditambah proses merge linear menghasilkan O(n log n).' },
    { q: 'Kapan greedy algorithm memberi solusi optimal untuk masalah optimasi?', options: ['Saat masalah memenuhi greedy-choice property dan optimal substructure', 'Selalu, jika implementasinya singkat', 'Hanya ketika memakai rekursi', 'Jika input sudah di-hash'], answer: 0, explain: 'Greedy perlu bukti bahwa pilihan lokal aman dan submasalah memiliki struktur optimal.' },
    { q: 'Apa output fungsi berikut?', code: 'def f(n):\n    if n <= 1: return n\n    return f(n-1) + f(n-2)\nprint(f(6))', options: ['5', '6', '8', '13'], answer: 2, explain: 'Fibonacci dengan F(0)=0 dan F(1)=1 memberi F(6)=8.' },
    { q: 'Graf terhubung dengan V simpul dan tanpa siklus memiliki berapa sisi?', options: ['V-1', 'V', 'V+1', 'V²'], answer: 0, explain: 'Definisi tree: graf terhubung tanpa siklus memiliki tepat V-1 sisi.' },
    { q: 'Apa yang terjadi jika binary search diterapkan pada array yang tidak terurut?', options: ['Hasilnya tidak dijamin benar', 'Kompleksitas otomatis O(1)', 'Array otomatis diurutkan', 'Selalu menghasilkan indeks pertama'], answer: 0, explain: 'Binary search mengandalkan urutan untuk membuang setengah ruang pencarian; tanpa syarat itu hasil tidak valid.' },
    { q: 'Untuk mendeteksi cycle pada linked list dengan O(1) ruang tambahan, teknik klasiknya?', options: ['Floyd slow/fast pointers', 'Merge sort', 'Prefix sum', 'Binary lifting'], answer: 0, explain: 'Dua pointer dengan kecepatan berbeda akan bertemu jika ada siklus.' },
    { q: 'Sliding window mencari subarray terpanjang dengan jumlah ≤ K pada array nonnegatif. Kompleksitas optimal?', options: ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'], answer: 2, explain: 'Pointer kiri dan kanan masing-masing bergerak maju paling banyak n kali.' },
    { q: 'Apa yang dijamin oleh mutex saat dipakai benar?', options: ['Bagian kritis hanya diakses satu thread pada satu waktu', 'Semua thread berjalan paralel tanpa batas', 'Data otomatis tersimpan permanen', 'Deadlock mustahil terjadi'], answer: 0, explain: 'Mutex memberi mutual exclusion; deadlock masih mungkin jika lock diambil dalam urutan buruk.' },
    { q: 'Topological sort berlaku pada jenis graf apa?', options: ['Directed acyclic graph (DAG)', 'Graf berarah dengan cycle wajib', 'Semua graf tak berarah', 'Hanya tree berbobot negatif'], answer: 0, explain: 'Urutan topologis ada jika dan hanya jika graf berarah tersebut acyclic.' },
    { q: 'Memoization terutama mengoptimalkan rekursi dengan cara…', options: ['Menyimpan hasil submasalah yang sudah dihitung', 'Menghapus base case', 'Mengurutkan input di setiap panggilan', 'Mengganti integer menjadi string'], answer: 0, explain: 'Memoization menghindari perhitungan ulang submasalah yang sama.' },
    { q: 'Apa nilai `x` setelah kode berikut?', code: 'x = 0\nfor i in range(1, 5):\n    x = (x + i) % 3\nprint(x)', options: ['0', '1', '2', '3'], answer: 1, explain: 'Nilai berurutan: 1, 0, 0, 1 setelah operasi modulo 3.' },
    { q: 'Kapan quicksort dapat mencapai kompleksitas terburuk O(n²)?', options: ['Pivot berulang kali menghasilkan partisi sangat timpang', 'Semua partisi selalu seimbang', 'Array kosong', 'Saat memakai stack eksplisit'], answer: 0, explain: 'Partisi 0 dan n-1 berulang menghasilkan kerja kuadratik.' },
    { q: 'Disjoint-set union dengan path compression dan union by rank punya amortized complexity mendekati…', options: ['O(1)', 'O(log n) tepat', 'O(α(n)) per operasi', 'O(n) per operasi'], answer: 2, explain: 'Kompleksitas amortized adalah inverse Ackermann α(n), praktis sangat kecil.' },
    { q: 'Apa output potongan kode?', code: 's = set([1, 1, 2, 3])\nprint(len(s))', options: ['2', '3', '4', 'Error'], answer: 1, explain: 'Set menghapus duplikat, menyisakan 1, 2, dan 3.' },
    { q: 'Untuk mencari semua pasangan angka yang jumlahnya target, pendekatan hash set satu lintasan rata-rata memberi…', options: ['O(n) waktu dan O(n) ruang', 'O(n²) waktu dan O(1) ruang', 'O(log n) waktu tanpa syarat', 'O(1) waktu dan O(1) ruang'], answer: 0, explain: 'Set lookup rata-rata O(1), dilakukan untuk setiap elemen, dengan ruang O(n).' },
    { q: 'Apa trade-off utama algoritma Dijkstra dibanding Bellman-Ford?', options: ['Lebih cepat umumnya, tetapi tidak mendukung bobot negatif', 'Mendukung bobot negatif dan selalu lebih cepat', 'Tidak memerlukan graf', 'Hanya bekerja untuk graf tanpa sisi'], answer: 0, explain: 'Dijkstra efisien untuk bobot nonnegatif; Bellman-Ford dapat menangani bobot negatif dan mendeteksi siklus negatif.' },
  ],
  word: [
    { q: 'Pola desain yang membatasi satu instance kelas dan menyediakan akses global. Tebak istilah 9 huruf.', wordAnswer: 'SINGLETON', options: ['SINGLETON', 'FACTORY', 'ADAPTER', 'OBSERVER'], answer: 0, explain: 'Singleton membatasi kelas ke satu instance, meskipun penggunaannya perlu dipertimbangkan hati-hati.' },
    { q: 'Serangan yang menyisipkan query database melalui input pengguna. Tebak istilah 12 huruf.', wordAnswer: 'SQLINJECTION', options: ['SQLINJECTION', 'CLICKJACKING', 'RANSOMWARE', 'BRUTEFORCE'], answer: 0, explain: 'SQL injection mengeksploitasi input yang digabung langsung ke query SQL.' },
    { q: 'Properti transaksi database: atomicity, consistency, isolation, durability. Tebak istilah 4 huruf.', wordAnswer: 'ACID', options: ['ACID', 'BASE', 'CRUD', 'CAPS'], answer: 0, explain: 'ACID merangkum empat jaminan transaksi relasional.' },
    { q: 'Teknik membagi data database ke beberapa partisi berdasarkan key. Tebak istilah 8 huruf.', wordAnswer: 'SHARDING', options: ['SHARDING', 'CACHING', 'POOLING', 'BRANCHING'], answer: 0, explain: 'Sharding membagi data secara horizontal ke beberapa node.' },
    { q: 'Mekanisme membatasi laju request klien dalam periode tertentu. Tebak istilah 12 huruf.', wordAnswer: 'RATELIMITING', options: ['RATELIMITING', 'LOADBALANCER', 'AUTOSCALING', 'PERSISTENCE'], answer: 0, explain: 'Rate limiting melindungi layanan dengan membatasi jumlah request.' },
    { q: 'Penyimpanan sementara hasil untuk mengurangi akses ke sumber utama. Tebak istilah 5 huruf.', wordAnswer: 'CACHE', options: ['CACHE', 'QUEUE', 'TRACE', 'SCOPE'], answer: 0, explain: 'Cache menyimpan data yang sering diakses agar pengambilan berikutnya lebih cepat.' },
    { q: 'Pola layanan yang memisahkan baca dan tulis menjadi model berbeda. Tebak istilah 4 huruf.', wordAnswer: 'CQRS', options: ['CQRS', 'CRUD', 'REST', 'SOAP'], answer: 0, explain: 'CQRS memisahkan model command untuk perubahan dan query untuk pembacaan.' },
    { q: 'Pola persistensi yang menyimpan perubahan sebagai urutan event. Tebak istilah 13 huruf.', wordAnswer: 'EVENTSOURCING', options: ['EVENTSOURCING', 'DATAMIGRATION', 'SERVICEMESH', 'LOADBALANCING'], answer: 0, explain: 'Event sourcing menyimpan event sebagai catatan utama perubahan state.' },
    { q: 'Mekanisme token web yang membawa klaim dan ditandatangani. Tebak istilah 3 huruf.', wordAnswer: 'JWT', options: ['JWT', 'TLS', 'DNS', 'SQL'], answer: 0, explain: 'JSON Web Token membawa klaim yang dapat diverifikasi melalui signature.' },
    { q: 'Kerentanan saat server dipaksa meminta URL internal dari input pengguna. Tebak istilah 4 huruf.', wordAnswer: 'SSRF', options: ['SSRF', 'XSS', 'CSRF', 'RCE'], answer: 0, explain: 'Server-side request forgery memanfaatkan server untuk mengakses resource yang seharusnya tidak terbuka.' },
    { q: 'Proses mengubah kode sumber menjadi bentuk yang dapat dijalankan mesin. Tebak istilah 9 huruf.', wordAnswer: 'KOMPILASI', options: ['KOMPILASI', 'INTERPRET', 'DEBUGGING', 'SERIALIZE'], answer: 0, explain: 'Kompilasi menerjemahkan program sebelum dijalankan, sesuai model bahasa dan toolchain.' },
    { q: 'Antarmuka untuk mengevaluasi permintaan query dalam bahasa pemrograman. Tebak istilah 5 huruf.', wordAnswer: 'ORM', options: ['ORM', 'API', 'CLI', 'SDK'], answer: 0, explain: 'Object-relational mapping memetakan objek kode ke tabel relasional.' },
    { q: 'Struktur data yang menjaga urutan berdasarkan prioritas tertinggi atau terendah. Tebak istilah 4 huruf.', wordAnswer: 'HEAP', options: ['HEAP', 'STACK', 'TRIE', 'LIST'], answer: 0, explain: 'Heap mendukung akses elemen prioritas ekstrem dengan operasi logaritmik.' },
    { q: 'Pohon pencarian dengan batas selisih tinggi subtree agar operasi tetap logaritmik. Tebak istilah 3 huruf.', wordAnswer: 'AVL', options: ['AVL', 'BFS', 'DFS', 'JIT'], answer: 0, explain: 'AVL adalah self-balancing binary search tree dengan balance factor terbatas.' },
    { q: 'Kompleksitas inverse Ackermann pada struktur disjoint-set biasanya ditulis…', wordAnswer: 'ALPHA', options: ['ALPHA', 'OMEGA', 'SIGMA', 'THETA'], answer: 0, explain: 'α(n), dibaca alpha, adalah inverse Ackermann dan tumbuh sangat lambat.' },
    { q: 'Pola yang mengisolasi pemanggil dari kegagalan layanan jarak jauh dengan membuka/menutup sirkuit. Tebak istilah 14 huruf.', wordAnswer: 'CIRCUITBREAKER', options: ['CIRCUITBREAKER', 'RETRYPOLICY', 'LOADBALANCER', 'MESSAGEBROKER'], answer: 0, explain: 'Circuit breaker menghentikan sementara panggilan setelah ambang kegagalan tercapai.' },
    { q: 'Teknik mengirim update perubahan data ke sistem lain tanpa transaksi terdistribusi. Tebak istilah 6 huruf.', wordAnswer: 'OUTBOX', options: ['OUTBOX', 'SIDECAR', 'PROXY', 'FACADE'], answer: 0, explain: 'Transactional outbox mencatat event dalam transaksi lokal, lalu publisher mengirimkannya.' },
    { q: 'Kemampuan operasi diulang tanpa mengubah hasil akhir setelah eksekusi pertama. Tebak istilah 9 huruf.', wordAnswer: 'IDEMPOTEN', options: ['IDEMPOTEN', 'CONCURRENT', 'ASYNCHRON', 'CONSISTENT'], answer: 0, explain: 'Operasi idempoten dapat diulang dengan efek akhir yang sama.' },
    { q: 'Teknik membagi trafik rilis bertahap ke persentase kecil pengguna. Tebak istilah 9 huruf.', wordAnswer: 'CANARY', options: ['CANARY', 'ROLLBACK', 'BLUEGREEN', 'HOTFIX'], answer: 0, explain: 'Canary release menguji perubahan pada subset trafik sebelum peluncuran penuh.' },
    { q: 'Kumpulan aturan yang menentukan urutan dependensi untuk menghindari deadlock. Tebak istilah 9 huruf.', wordAnswer: 'LOCKORDER', options: ['LOCKORDER', 'SCHEDULER', 'THREADPOOL', 'TIMESLICE'], answer: 0, explain: 'Urutan lock global yang konsisten mengurangi siklus tunggu penyebab deadlock.' },
    { q: 'Metrik persentil ke-99 untuk latensi request biasa disebut…', wordAnswer: 'P99', options: ['P99', 'RTO', 'RPO', 'SLA'], answer: 0, explain: 'p99 menunjukkan ambang latensi yang mencakup 99% request.' },
    { q: 'Graf berarah tanpa siklus yang dapat diurutkan secara topologis disebut…', wordAnswer: 'DAG', options: ['DAG', 'BST', 'AVL', 'BFS'], answer: 0, explain: 'Directed acyclic graph memungkinkan urutan topologis.' },
    { q: 'Mekanisme konsensus terdistribusi yang memilih pemimpin dan mereplikasi log. Tebak istilah 4 huruf.', wordAnswer: 'RAFT', options: ['RAFT', 'GOSSIP', 'PAXOS', 'QUORUM'], answer: 0, explain: 'Raft adalah algoritma konsensus untuk pemilihan leader dan replikasi log.' },
    { q: 'Prinsip keamanan yang memberi tiap komponen izin minimum yang dibutuhkan. Tebak istilah 10 huruf.', wordAnswer: 'LEASTPRIV', options: ['LEASTPRIV', 'ZERO TRUST', 'DEFENSE', 'WHITELIST'], answer: 0, explain: 'Least privilege membatasi hak akses sesuai kebutuhan tugas.' },
    { q: 'Teknik observabilitas yang mengikuti perjalanan satu request lintas service disebut…', wordAnswer: 'TRACING', options: ['TRACING', 'SAMPLING', 'SHARDING', 'HASHING'], answer: 0, explain: 'Distributed tracing menghubungkan span lintas layanan menggunakan trace context.' },
  ],
};

const mediumQuestions = {
  quiz: [
    { q: 'Mengapa indeks database dapat mempercepat pencarian tetapi memperlambat sebagian operasi tulis?', options: ['Indeks perlu diperbarui saat data berubah', 'Indeks menyalin seluruh aplikasi', 'Indeks menghapus validasi', 'Indeks hanya bekerja pada gambar'], answer: 0, explain: 'Insert, update, dan delete perlu memperbarui struktur indeks selain baris data.' },
    { q: 'Apa risiko memakai HTTP untuk mengirim token login?', options: ['Token dapat dibaca pihak yang menyadap jaringan', 'Token berubah menjadi hash otomatis', 'Server kehilangan alamat IP', 'Browser menolak semua cookie'], answer: 0, explain: 'Tanpa TLS, isi request dapat dibaca atau diubah selama transit.' },
    { q: 'Satu service lambat karena query berulang untuk setiap baris hasil. Pola masalah ini dikenal sebagai…', options: ['N+1 query', 'CAP theorem', 'Stack overflow', 'Dead letter'], answer: 0, explain: 'N+1 query menjalankan satu query daftar lalu query tambahan untuk tiap item.' },
    { q: 'Apa manfaat utama pagination pada endpoint daftar data besar?', options: ['Membatasi data dan beban per request', 'Menghilangkan autentikasi', 'Mengubah data menjadi terenkripsi', 'Menjamin urutan acak'], answer: 0, explain: 'Pagination membatasi jumlah data yang dibaca dan dikirim dalam satu request.' },
    { q: 'Jika cache memakai TTL, apa yang terjadi setelah TTL habis?', options: ['Entri dianggap kedaluwarsa dan perlu diambil ulang', 'Data sumber otomatis dihapus', 'Server berhenti', 'Koneksi berubah menjadi UDP'], answer: 0, explain: 'TTL menentukan lama entri dianggap valid sebelum perlu dimuat kembali.' },
    { q: 'Apa keuntungan foreign key pada relasi database?', options: ['Menjaga referensi antar tabel tetap valid', 'Memampatkan semua tabel', 'Mengganti autentikasi', 'Membuat query selalu O(1)'], answer: 0, explain: 'Foreign key menerapkan referential integrity antar tabel.' },
    { q: 'Dalam REST API, metode yang umumnya dipakai untuk memperbarui sebagian field resource adalah…', options: ['PATCH', 'TRACE', 'CONNECT', 'OPTIONS'], answer: 0, explain: 'PATCH menyampaikan perubahan parsial pada resource.' },
    { q: 'Apa fungsi refresh token pada autentikasi?', options: ['Mendapatkan access token baru tanpa login ulang langsung', 'Menyimpan password dalam URL', 'Menghapus sesi semua pengguna', 'Mengganti sertifikat TLS'], answer: 0, explain: 'Refresh token dapat dipakai untuk meminta access token baru sesuai kebijakan sesi.' },
    { q: 'Mengapa konfigurasi aplikasi sebaiknya dipisah dari kode?', options: ['Agar nilai per lingkungan dapat diubah tanpa membangun ulang logika', 'Supaya semua konfigurasi menjadi publik', 'Agar aplikasi tidak perlu diuji', 'Untuk menghilangkan dependency'], answer: 0, explain: 'Pemisahan konfigurasi memudahkan penggunaan nilai berbeda di development, staging, dan production.' },
    { q: 'Apa perbedaan utama antara proses dan thread?', options: ['Proses punya ruang alamat terpisah; thread dalam proses berbagi ruang alamat', 'Thread selalu berjalan di komputer berbeda', 'Proses tidak bisa memiliki memori', 'Tidak ada perbedaan'], answer: 0, explain: 'Thread satu proses berbagi heap, sedangkan proses umumnya memiliki ruang alamat terisolasi.' },
    { q: 'Apa risiko utama mengembalikan pesan error database mentah ke pengguna?', options: ['Membocorkan detail skema atau implementasi', 'Menambah integritas data', 'Mengaktifkan cache otomatis', 'Mengurangi ukuran response'], answer: 0, explain: 'Error mentah bisa mengungkap nama tabel, query, atau konfigurasi internal.' },
    { q: 'Load balancer melakukan health check terutama untuk…', options: ['Menghindari pengiriman trafik ke instance yang tidak sehat', 'Mengenkripsi disk', 'Mengubah format JSON', 'Menghapus log'], answer: 0, explain: 'Health check mendeteksi instance bermasalah agar tidak menerima request baru.' },
    { q: 'Mengapa migrasi skema database perlu dirancang kompatibel saat rolling deployment?', options: ['Versi aplikasi lama dan baru bisa berjalan bersamaan', 'Semua pengguna pasti offline', 'Index tidak dapat dihapus', 'HTTP tidak mendukung database'], answer: 0, explain: 'Rolling deployment dapat menjalankan beberapa versi aplikasi secara bersamaan.' },
    { q: 'Apa peran CDN untuk aset statis?', options: ['Melayani konten dari lokasi yang lebih dekat ke pengguna', 'Mengganti source code aplikasi', 'Menjamin query database benar', 'Menyimpan password akun'], answer: 0, explain: 'CDN mendistribusikan aset melalui edge server yang dekat dengan pengguna.' },
    { q: 'Apa arti prinsip least privilege?', options: ['Akun hanya mendapat izin minimum untuk tugasnya', 'Semua akun memakai administrator', 'Akses tidak perlu dicatat', 'Setiap request harus anonim'], answer: 0, explain: 'Hak akses dibatasi sesuai kebutuhan agar dampak penyalahgunaan berkurang.' },
    { q: 'Di sistem antrean, dead-letter queue biasanya menyimpan…', options: ['Pesan yang gagal diproses berulang kali', 'Semua password pengguna', 'Query yang berhasil', 'File CSS lama'], answer: 0, explain: 'Pesan yang gagal setelah kebijakan retry dapat dipindahkan untuk inspeksi.' },
    { q: 'Mengapa timestamp log sebaiknya menggunakan format dan zona waktu konsisten?', options: ['Memudahkan korelasi kejadian lintas server', 'Membuat CPU lebih cepat', 'Menghapus kebutuhan backup', 'Menjamin log tidak berubah'], answer: 0, explain: 'Waktu konsisten penting untuk mengurutkan dan mencocokkan event dari banyak sistem.' },
    { q: 'Apa kegunaan checksum saat mengunduh berkas?', options: ['Memeriksa apakah isi berkas berubah atau rusak', 'Menyembunyikan nama berkas', 'Mempercepat jaringan secara langsung', 'Mengatur izin pengguna'], answer: 0, explain: 'Checksum dapat dibandingkan untuk mendeteksi perubahan atau kerusakan data.' },
    { q: 'Apa yang dilakukan garbage collector pada runtime yang mendukungnya?', options: ['Mereklamasi objek yang tidak lagi dapat dijangkau', 'Menghapus semua file sementara', 'Memperbaiki bug logika', 'Mengenkripsi heap'], answer: 0, explain: 'Garbage collector menemukan objek yang tak lagi direferensikan dan mengelola memorinya.' },
    { q: 'Apa keuntungan menggunakan container dibanding memasang aplikasi langsung pada host?', options: ['Lingkungan aplikasi lebih terisolasi dan konsisten', 'Container selalu lebih cepat untuk semua beban', 'Container menghilangkan kebutuhan keamanan', 'Container otomatis mereplikasi database'], answer: 0, explain: 'Container mengemas dependensi dan mengisolasi proses dengan konfigurasi yang dapat diulang.' },
    { q: 'Sebuah request berhasil diproses tetapi client timeout lalu mengulanginya. Cara mencegah aksi ganda?', options: ['Gunakan idempotency key', 'Nonaktifkan seluruh log', 'Hapus response body', 'Ubah POST menjadi GET tanpa desain ulang'], answer: 0, explain: 'Idempotency key mengidentifikasi retry sebagai operasi yang sama.' },
    { q: 'Mengapa unit test biasanya tidak mengakses layanan eksternal sungguhan?', options: ['Agar terisolasi, cepat, dan hasilnya konsisten', 'Agar tidak perlu assertion', 'Untuk mengganti production', 'Karena mock selalu lebih benar'], answer: 0, explain: 'Dependensi eksternal dapat lambat dan tidak stabil; unit test mengisolasi unit yang diuji.' },
    { q: 'Apa yang ditunjukkan oleh metrik throughput?', options: ['Jumlah pekerjaan yang selesai per satuan waktu', 'Waktu terlama startup saja', 'Jumlah file di repository', 'Rasio kompresi gambar'], answer: 0, explain: 'Throughput mengukur laju pemrosesan, misalnya request per detik.' },
    { q: 'Apa risiko menggunakan wildcard CORS bersama credentials?', options: ['Browser menolak kombinasi itu dan kebijakan akses menjadi keliru', 'Semua koneksi berubah ke WebSocket', 'Database menjadi read-only', 'Sertifikat TLS kedaluwarsa'], answer: 0, explain: 'Access-Control-Allow-Origin tidak boleh wildcard saat credentials diizinkan; origin perlu dibatasi.' },
    { q: 'Apa tujuan utama integration test?', options: ['Memeriksa kerja sama beberapa komponen', 'Menguji satu fungsi tanpa dependency', 'Mengukur suhu CPU', 'Mengganti code review'], answer: 0, explain: 'Integration test memvalidasi interaksi komponen, misalnya aplikasi dengan database.' },
  ],
  algorithm: [
    { q: 'Berapa kompleksitas mencari nilai maksimum pada array tak terurut berisi n elemen?', options: ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'], answer: 2, explain: 'Dalam kasus umum setiap elemen harus diperiksa sekali.' },
    { q: 'Stack menerima push(A), push(B), pop(), push(C), pop(). Nilai yang keluar berurutan?', options: ['B lalu C', 'A lalu C', 'A lalu B', 'C lalu B'], answer: 0, explain: 'Stack LIFO mengeluarkan B dahulu, lalu setelah C didorong, C.' },
    { q: 'Queue menerima enqueue(4), enqueue(7), dequeue(), enqueue(9). Elemen paling depan?', options: ['4', '7', '9', 'Kosong'], answer: 1, explain: 'Dequeue menghapus 4; elemen depan berikutnya adalah 7.' },
    { q: 'Mengapa binary search memerlukan data terurut?', options: ['Agar hasil perbandingan menentukan setengah ruang yang bisa dibuang', 'Agar setiap elemen unik', 'Agar array selalu berisi genap elemen', 'Untuk menghindari penggunaan indeks'], answer: 0, explain: 'Urutan memberi informasi apakah target berada di kiri atau kanan titik tengah.' },
    { q: 'Apa output `sum([x*x for x in range(4)])`?', options: ['14', '16', '9', '30'], answer: 0, explain: 'Kuadrat 0, 1, 2, 3 adalah 0+1+4+9=14.' },
    { q: 'Hash set paling berguna saat algoritma perlu…', options: ['Memeriksa keanggotaan berulang dengan cepat', 'Mengakses elemen berdasarkan urutan prioritas', 'Menjaga urutan FIFO', 'Mencari shortest path berbobot'], answer: 0, explain: 'Set menyediakan pemeriksaan keanggotaan rata-rata O(1).' },
    { q: 'Apa kompleksitas insertion sort pada array yang sudah hampir terurut?', options: ['O(n)', 'O(log n)', 'O(n log n) selalu', 'O(n²) selalu'], answer: 0, explain: 'Pada input hampir terurut, jumlah pergeseran kecil sehingga insertion sort mendekati linear.' },
    { q: 'Traversal BFS menggunakan struktur data utama berupa…', options: ['Queue', 'Stack saja', 'Heap maksimum', 'Hash map terurut'], answer: 0, explain: 'Queue memastikan node diproses berdasarkan jarak/lapisan.' },
    { q: 'Traversal DFS secara iteratif umumnya memakai…', options: ['Stack', 'Queue prioritas', 'Deque terurut', 'Prefix sum'], answer: 0, explain: 'Stack meniru proses mendalami satu cabang sebelum kembali.' },
    { q: 'Dua loop bersarang, loop dalam berjalan n kali untuk setiap iterasi luar n kali. Kompleksitas?', options: ['O(n)', 'O(log n)', 'O(n²)', 'O(2n)'], answer: 2, explain: 'Jumlah operasi n × n adalah n².' },
    { q: 'Jika binary tree penuh memiliki tinggi h, jumlah node maksimum sebanding dengan…', options: ['2^(h+1)-1', 'h²', '2h', 'log h'], answer: 0, explain: 'Setiap level menggandakan kapasitas; jumlah hingga level h adalah 2^(h+1)-1.' },
    { q: 'Apa output `([1,2,3] + [4])[2]`?', options: ['2', '3', '4', '5'], answer: 1, explain: 'Penggabungan menjadi [1,2,3,4]; indeks 2 bernilai 3.' },
    { q: 'Algoritma merge sort stabil berarti…', options: ['Urutan relatif item berkunci sama tetap dipertahankan', 'Tidak memakai memori tambahan', 'Selalu berjalan O(n)', 'Bisa mengurutkan tanpa perbandingan'], answer: 0, explain: 'Stabilitas mempertahankan urutan awal elemen yang nilainya sama.' },
    { q: 'Apa kondisi yang membuat rekursi berhenti?', options: ['Base case tercapai', 'Variabel lokal dihapus', 'Loop memakai continue', 'Fungsi diimpor ulang'], answer: 0, explain: 'Base case mencegah pemanggilan rekursif berlanjut tanpa akhir.' },
    { q: 'Untuk mencari jumlah subarray secara cepat, prefix sum terutama membantu karena…', options: ['Jumlah rentang dapat dihitung dari dua prefix', 'Array otomatis terurut', 'Semua nilai menjadi unik', 'Memori menjadi O(1)'], answer: 0, explain: 'Rentang i..j dapat dihitung sebagai prefix[j] - prefix[i-1].' },
    { q: 'Apa hasil `7 & 3` pada operasi bitwise AND?', options: ['1', '2', '3', '4'], answer: 2, explain: '7=111 dan 3=011; AND menghasilkan 011, yaitu 3.' },
    { q: 'Apa operasi utama yang efisien pada min-heap?', options: ['Mengambil elemen terkecil', 'Mencari elemen arbitrer dalam O(1)', 'Mengurutkan seluruh data tanpa biaya', 'Menghapus indeks tengah tanpa pencarian'], answer: 0, explain: 'Min-heap menyimpan elemen terkecil di root sehingga dapat diambil cepat.' },
    { q: 'Mengapa dynamic programming bisa mengurangi kerja dibanding rekursi naif?', options: ['Menyimpan hasil submasalah yang berulang', 'Menghapus seluruh submasalah', 'Selalu memakai lebih sedikit memori', 'Mengubah rekursi menjadi sorting'], answer: 0, explain: 'Memoization atau tabulation mencegah penghitungan submasalah yang sama berulang.' },
    { q: 'Pada graf tak berbobot, algoritma apa yang menemukan jumlah sisi minimum dari sumber?', options: ['BFS', 'DFS', 'Selection sort', 'Kruskal'], answer: 0, explain: 'BFS mengunjungi simpul berdasarkan jarak jumlah sisi yang meningkat.' },
    { q: 'Jika fungsi memproses n elemen lalu memanggil dirinya pada n/2, kedalaman rekursinya…', options: ['O(log n)', 'O(n)', 'O(n²)', 'O(1)'], answer: 0, explain: 'Ukuran masalah dibagi dua tiap level, sehingga jumlah level logaritmik.' },
    { q: 'Apa keluaran `sorted([3, 1, 2])[0]`?', options: ['1', '2', '3', '[1,2,3]'], answer: 0, explain: 'Setelah diurutkan menjadi [1,2,3], elemen indeks 0 adalah 1.' },
    { q: 'Pada linked list singly, menghapus node setelah pointer yang sudah diketahui memerlukan waktu…', options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'], answer: 0, explain: 'Pointer next dapat diarahkan melewati node tanpa mencari dari head.' },
    { q: 'Apa tujuan base case pada rekursi factorial?', options: ['Menghasilkan nilai langsung untuk kasus terkecil', 'Mengurutkan hasil secara otomatis', 'Menghindari semua perkalian', 'Membuat kompleksitas selalu O(1)'], answer: 0, explain: 'Misalnya factorial(0)=1 menjadi kondisi berhenti dan dasar hasil.' },
    { q: 'Algoritma Kruskal membangun…', options: ['Minimum spanning tree', 'Shortest path semua pasangan', 'Topological order', 'Suffix array'], answer: 0, explain: 'Kruskal memilih sisi berbobot terkecil yang tidak membentuk siklus.' },
    { q: 'Apa kompleksitas rata-rata lookup pada hash map dengan distribusi hash baik?', options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'], answer: 0, explain: 'Dengan distribusi baik dan faktor load terkendali, lookup rata-rata konstan.' },
  ],
  word: [
    { q: 'Pola yang memakai objek perantara untuk membuat objek tanpa memanggil kelas konkret langsung. Tebak istilah 7 huruf.', wordAnswer: 'FACTORY', options: ['FACTORY', 'SINGLETON', 'ADAPTER', 'OBSERVER'], answer: 0, explain: 'Factory mengabstraksi proses pembuatan objek.' },
    { q: 'Pola yang mengubah antarmuka satu kelas agar cocok dengan antarmuka lain. Tebak istilah 7 huruf.', wordAnswer: 'ADAPTER', options: ['ADAPTER', 'FACTORY', 'COMMAND', 'PROXY'], answer: 0, explain: 'Adapter menerjemahkan satu antarmuka menjadi antarmuka yang diharapkan klien.' },
    { q: 'Pola yang memberi tahu banyak objek saat state objek lain berubah. Tebak istilah 8 huruf.', wordAnswer: 'OBSERVER', options: ['OBSERVER', 'STRATEGY', 'ADAPTER', 'FACTORY'], answer: 0, explain: 'Observer membentuk hubungan publisher dan subscriber.' },
    { q: 'Pola yang membungkus objek untuk menambah perilaku tanpa mengubah kelas aslinya. Tebak istilah 9 huruf.', wordAnswer: 'DECORATOR', options: ['DECORATOR', 'OBSERVER', 'SINGLETON', 'ITERATOR'], answer: 0, explain: 'Decorator menambahkan perilaku secara komposisional.' },
    { q: 'Pola untuk memilih algoritma yang dapat saling dipertukarkan saat runtime. Tebak istilah 8 huruf.', wordAnswer: 'STRATEGY', options: ['STRATEGY', 'FACTORY', 'ADAPTER', 'TEMPLATE'], answer: 0, explain: 'Strategy mengenkapsulasi keluarga algoritma dengan antarmuka yang sama.' },
    { q: 'Catatan perubahan struktur database yang dapat diterapkan bertahap disebut…', wordAnswer: 'MIGRASI', options: ['MIGRASI', 'SEEDING', 'CACHING', 'BUILDING'], answer: 0, explain: 'Migrasi database mengelola perubahan skema secara terkontrol.' },
    { q: 'Pemeriksaan otomatis untuk memastikan perubahan kode tidak merusak fitur lama. Tebak istilah 10 huruf.', wordAnswer: 'REGRESI', options: ['REGRESI', 'REFACTOR', 'DEPLOY', 'LINTING'], answer: 0, explain: 'Regression test memeriksa fitur yang sudah ada setelah perubahan kode.' },
    { q: 'Proses membuat versi rilis tersedia di lingkungan pengguna disebut…', wordAnswer: 'DEPLOY', options: ['DEPLOY', 'COMMIT', 'BRANCH', 'MERGE'], answer: 0, explain: 'Deployment merilis aplikasi ke lingkungan target.' },
    { q: 'Salinan data untuk pemulihan setelah kehilangan atau kerusakan disebut…', wordAnswer: 'BACKUP', options: ['BACKUP', 'CACHE', 'PATCH', 'QUEUE'], answer: 0, explain: 'Backup adalah salinan yang dapat dipakai memulihkan data.' },
    { q: 'Pemisahan aplikasi menjadi layanan kecil yang berkomunikasi melalui jaringan disebut…', wordAnswer: 'MICROSERVICE', options: ['MICROSERVICE', 'MONOLITH', 'MIDDLEWARE', 'FRAMEWORK'], answer: 0, explain: 'Arsitektur microservices membagi aplikasi menjadi layanan yang dapat dikembangkan dan dirilis terpisah.' },
    { q: 'Komponen yang mendistribusikan request ke beberapa server disebut…', wordAnswer: 'LOADBALANCER', options: ['LOADBALANCER', 'DATABASE', 'COMPILER', 'SCHEDULER'], answer: 0, explain: 'Load balancer menyebarkan trafik untuk ketersediaan dan kapasitas.' },
    { q: 'Proses memeriksa identitas pengguna disebut…', wordAnswer: 'AUTENTIKASI', options: ['AUTENTIKASI', 'OTORISASI', 'SERIALISASI', 'KOMPILASI'], answer: 0, explain: 'Autentikasi membuktikan siapa pengguna; otorisasi menentukan haknya.' },
    { q: 'Penentuan tindakan yang boleh dilakukan pengguna disebut…', wordAnswer: 'OTORISASI', options: ['OTORISASI', 'AUTENTIKASI', 'ENKRIPSI', 'REPLIKASI'], answer: 0, explain: 'Otorisasi memeriksa izin setelah identitas diketahui.' },
    { q: 'Proses mengubah data menjadi bentuk yang tidak mudah dibaca tanpa kunci disebut…', wordAnswer: 'ENKRIPSI', options: ['ENKRIPSI', 'HASHING', 'ENCODING', 'PARSING'], answer: 0, explain: 'Enkripsi dapat dibalik oleh pihak yang memiliki kunci dekripsi.' },
    { q: 'Fungsi satu arah untuk menghasilkan sidik digital data disebut…', wordAnswer: 'HASHING', options: ['HASHING', 'ENKRIPSI', 'ENCODING', 'ROUTING'], answer: 0, explain: 'Hashing menghasilkan digest yang tidak dirancang untuk dikembalikan ke input asli.' },
    { q: 'Waktu maksimal suatu layanan dijanjikan tersedia dalam kontrak disebut…', wordAnswer: 'SLA', options: ['SLA', 'SLO', 'SLI', 'RTO'], answer: 0, explain: 'SLA adalah komitmen tingkat layanan, sering mencakup konsekuensi jika target gagal.' },
    { q: 'Target internal tingkat layanan yang ingin dicapai tim disebut…', wordAnswer: 'SLO', options: ['SLO', 'SLA', 'SLI', 'RPO'], answer: 0, explain: 'SLO menetapkan sasaran terukur untuk indikator layanan.' },
    { q: 'Indikator terukur seperti tingkat error dan latensi disebut…', wordAnswer: 'SLI', options: ['SLI', 'SLO', 'SLA', 'RTO'], answer: 0, explain: 'SLI adalah metrik yang merepresentasikan tingkat layanan.' },
    { q: 'Antrean berisi pekerjaan yang menunggu untuk diproses disebut…', wordAnswer: 'QUEUE', options: ['QUEUE', 'STACK', 'HEAP', 'TREE'], answer: 0, explain: 'Queue biasanya memproses elemen dalam urutan FIFO.' },
    { q: 'Urutan instruksi atau perubahan yang disimpan di version control disebut…', wordAnswer: 'COMMIT', options: ['COMMIT', 'DEPLOY', 'RELEASE', 'PACKAGE'], answer: 0, explain: 'Commit mencatat perubahan pada repository.' },
    { q: 'Cabang terpisah untuk mengembangkan perubahan tanpa mengganggu jalur utama disebut…', wordAnswer: 'BRANCH', options: ['BRANCH', 'COMMIT', 'TAG', 'PATCH'], answer: 0, explain: 'Branch memungkinkan pekerjaan paralel sebelum digabungkan.' },
    { q: 'Proses menggabungkan perubahan dari dua cabang disebut…', wordAnswer: 'MERGE', options: ['MERGE', 'REBASE', 'STASH', 'RESET'], answer: 0, explain: 'Merge menggabungkan sejarah perubahan dari branch.' },
    { q: 'Kumpulan langkah otomatis untuk membangun dan menguji kode disebut…', wordAnswer: 'PIPELINE', options: ['PIPELINE', 'DATABASE', 'PROTOCOL', 'RUNTIME'], answer: 0, explain: 'CI pipeline menjalankan build, test, dan pemeriksaan secara otomatis.' },
    { q: 'Penambahan salinan data pada node lain untuk ketahanan disebut…', wordAnswer: 'REPLIKASI', options: ['REPLIKASI', 'SHARDING', 'PARTISI', 'NORMALISASI'], answer: 0, explain: 'Replikasi menyimpan salinan data di node lain untuk ketersediaan atau pembacaan.' },
    { q: 'Pembagian tabel besar menjadi bagian-bagian logis disebut…', wordAnswer: 'PARTISI', options: ['PARTISI', 'REPLIKASI', 'ENKRIPSI', 'SERIALISASI'], answer: 0, explain: 'Partitioning membagi satu tabel menjadi bagian berdasarkan aturan tertentu.' },
  ],
};

const modeDetails = {
  quiz: { text: 'Latihan pengetahuan dasar dunia teknologi.', icon: Cpu, tone: 'mode-blue', tag: 'LATIHAN' },
  algorithm: { text: 'Ujian 25 soal dengan batas waktu 30 menit.', icon: Code2, tone: 'mode-pink', tag: 'UJIAN · 30 MENIT' },
  word: { text: 'Latihan mengenali istilah teknologi dari petunjuk.', icon: Lightbulb, tone: 'mode-yellow', tag: 'LATIHAN' },
};

function shuffle(items) {
  const shuffled = [...items];
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export default function App() {
  const [mode, setMode] = useState('home');
  const [activeMode, setActiveMode] = useState('quiz');
  const [difficulty, setDifficulty] = useState('easy');
  const [roundQuestions, setRoundQuestions] = useState(quizSets.quiz.questions);
  const [scores, setScores] = useState({ best: 0, played: 0 });
  const [scoresReady, setScoresReady] = useState(false);
  const [statsError, setStatsError] = useState('');
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selected, setSelected] = useState(null);
  const [lives, setLives] = useState(PRACTICE_LIVES);
  const [score, setScore] = useState(0);
  const [correctAnswers, setCorrectAnswers] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [feedback, setFeedback] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [resetToken, setResetToken] = useState(new URLSearchParams(window.location.search).get('oobCode'));
  const [exam, setExam] = useState(null);
  const [examError, setExamError] = useState('');
  const setPage = (page) => { setMode(page); setMobileNav(false); };
  const questions = roundQuestions;
  const current = questions[questionIndex];
  const complete = mode === 'result';
  const accuracy = useMemo(() => questions.length ? Math.round((correctAnswers / questions.length) * 100) : 0, [correctAnswers, questions.length]);

  useEffect(() => {
    if (mode !== 'playing' || feedback) return undefined;
    const timer = window.setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [mode, feedback]);

  useEffect(() => {
      if (!auth) { setUser(null); setAuthReady(true); setAuthOpen(true); return undefined; }
      let active = true;
      const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
        if (!firebaseUser) { setUser(null); setAuthOpen(true); setAuthReady(true); return; }
        const fallbackUser = { id: firebaseUser.uid, email: firebaseUser.email, emailVerified: firebaseUser.emailVerified };
        try {
          await reload(firebaseUser);
          const token = await firebaseUser.getIdToken(true);
          const response = await fetch('/api/auth/session', { headers: { authorization: 'Bearer ' + token } });
          if (!(response.headers.get('content-type') || '').includes('application/json')) {
            throw new Error('Server API tidak aktif di alamat ini. Jalankan `npx vercel dev`, lalu buka alamat localhost yang ditampilkan Vercel.');
          }
          if (!response.ok) throw new Error('Session lookup failed');
          const result = await response.json();
          if (active) setUser(result.user || fallbackUser);
        } catch {
          if (active) setUser(fallbackUser);
        } finally {
          if (active) { setAuthReady(true); setAuthOpen(false); }
        }
      });
    getRedirectResult(auth).catch(() => {});
    return () => { active = false; unsubscribe(); };
  }, []);

  useEffect(() => {
    let active = true;
    if (!authReady) return () => { active = false; };
    if (!user) {
      setScores({ best: 0, played: 0 });
      setScoresReady(true);
      setStatsError('');
      return () => { active = false; };
    }
    setScoresReady(false);
    setStatsError('');
    loadGameStats().then((stats) => {
      if (active) setScores(stats);
    }).catch((error) => {
      if (active) setStatsError(error.message);
    }).finally(() => {
      if (active) setScoresReady(true);
    });
    return () => { active = false; };
  }, [authReady, user]);

  function startGame(id) {
    setActiveMode(id); setPage('setup');
  }

  function beginGame() {
    const sourceQuestions = difficulty === 'hard'
      ? seniorQuestions[activeMode]
      : difficulty === 'medium'
        ? mediumQuestions[activeMode]
        : quizSets[activeMode].questions;
    const randomized = shuffle(sourceQuestions).map((question) => {
      const options = shuffle(question.options.map((option, index) => ({ option, correct: index === question.answer })));
      return { ...question, options: options.map(({ option }) => option), answer: options.findIndex(({ correct }) => correct) };
    });
    setRoundQuestions(randomized);
    setQuestionIndex(0); setSelected(null); setLives(difficultySettings[difficulty].lives); setScore(0); setCorrectAnswers(0); setSeconds(0); setFeedback(false); setPage('playing');
  }

  async function beginExam() {
    setExamError('');
    try {
      let result;
      try { result = await apiRequest('/api/exams/attempts', { method: 'POST', body: {} }); }
      catch (error) {
        if (error.status !== 409 || !error.data?.attemptId) throw error;
        result = await apiRequest(`/api/exams/attempt?id=${encodeURIComponent(error.data.attemptId)}`);
      }
      setExam(result);
      setPage('exam');
    } catch (error) { setExamError(error.message); }
  }

  async function finishGame(finalScore = score) {
    try {
      const nextScores = await saveGameScore(finalScore);
      setScores(nextScores);
      setStatsError('');
    } catch (error) {
      setStatsError(error.message);
    }
    setPage('result');
  }

  async function resetGameStats() {
    setStatsError('');
    try {
      const nextScores = await resetAccountGameStats();
      setScores(nextScores);
    } catch (error) { setStatsError(error.message); }
  }

  function answer(index) {
    if (selected !== null) return;
    setSelected(index); setFeedback(true);
    const isCorrect = index === current.answer;
    const nextScore = score + (isCorrect ? difficultySettings[difficulty].points : 0);
    const nextLives = lives - (isCorrect ? 0 : 1);
    if (isCorrect) { setScore(nextScore); setCorrectAnswers((value) => value + 1); }
    else setLives(nextLives);
    window.setTimeout(() => {
      if (nextLives < 1 || questionIndex === questions.length - 1) finishGame(nextScore);
      else { setQuestionIndex((value) => value + 1); setSelected(null); setFeedback(false); }
    }, 1350);
  }

  const goHome = () => setPage('home');
  const formatTime = (value) => `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`;

  if (!authReady) return <main className="auth-loading" aria-live="polite"><p role="status">Memeriksa status akun...</p></main>;
  return <div className="app-shell">
    <header className="topbar">
      <a className="brand" href="#home" onClick={(event) => { event.preventDefault(); goHome(); }} aria-label="TechQuiz beranda"><span className="brand-mark"><span /></span><span>tech<span className="brand-ink">quiz</span><i>.</i></span></a>
      <button className="mobile-menu" aria-label={mobileNav ? 'Tutup menu' : 'Buka menu'} aria-expanded={mobileNav} onClick={() => setMobileNav(!mobileNav)}>{mobileNav ? <X /> : <Menu />}</button>
      <nav className={mobileNav ? 'nav-links nav-open' : 'nav-links'} aria-label="Navigasi utama">
        <button className={mode === 'home' ? 'nav-link active' : 'nav-link'} onClick={goHome}><House size={16} /> Beranda</button>
        <a className="nav-link" href="#modes" onClick={(event) => { event.preventDefault(); goHome(); document.getElementById('modes')?.scrollIntoView({ behavior: 'smooth' }); }}><Play size={16} /> Mode permainan</a>
      </nav>
      <div className="top-actions"><div className="top-score"><Gem size={15} fill="currentColor" /> <span>{scores.best}</span></div>{user ? <button className="profile-button" onClick={async () => { if (auth) await signOut(auth); setUser(null); setAuthOpen(true); }} aria-label="Keluar dari akun"><span className="profile-avatar">{user.email[0].toUpperCase()}</span><span>Keluar</span><ChevronDown size={14} /></button> : <button className="profile-button" onClick={() => setAuthOpen(true)}><span className="profile-avatar">?</span><span>Masuk</span></button>}</div>
    </header>

    <main>
      {mode === 'setup' && activeMode === 'algorithm' && <section className="result-area wrap"><div className="result-card"><button className="back-link" onClick={goHome}><ArrowLeft size={17} /> Kembali</button><p className="eyebrow">UJIAN ALGORITMA</p><h1>Siap mengikuti ujian?</h1><p className="result-sub">25 soal, batas waktu 30 menit, nilai lulus 70/100. Jawaban tidak dapat diubah setelah tersimpan. Hasil tersimpan di akun.</p>{!authReady ? <p role="status">Memeriksa status akun...</p> : !user ? <button className="button-primary" onClick={() => setAuthOpen(true)}>Masuk untuk ujian</button> : !user.emailVerified ? <p role="status">Verifikasi email untuk membuka ujian.</p> : <button className="button-primary" onClick={beginExam}><Play size={17} /> Mulai ujian</button>}{examError && <p role="alert">{examError} <button onClick={beginExam}>Coba lagi</button></p>}</div></section>}
      {mode === 'setup' && activeMode !== 'algorithm' && <section className="result-area wrap"><div className="result-card"><button className="back-link" onClick={goHome}><ArrowLeft size={17} /> Kembali</button><p className="eyebrow">MULAI LATIHAN</p><h1>{quizSets[activeMode].title}</h1><p className="result-sub">Pilih tingkat latihan. Jawaban dan skor latihan disimpan di perangkat ini.</p><div className="difficulty-options">{Object.entries(difficultySettings).map(([id, item]) => <button key={id} className={`button-secondary difficulty-option ${difficulty === id ? 'difficulty-selected' : ''}`} aria-pressed={difficulty === id} onClick={() => setDifficulty(id)}><strong>{item.label} · {item.audience}</strong><span>25 soal · {item.lives} kesempatan · {item.points} poin per jawaban benar</span></button>)}</div><div className="result-actions"><button className="button-primary" onClick={beginGame}><Play size={17} /> Mulai latihan</button></div></div></section>}
      {mode === 'home' && <>
        <section className="hero wrap">
          <div className="hero-copy"><p className="eyebrow"><span className="eyebrow-dot" /> BELAJAR JADI PERMAINAN</p><h1>Asah pikiran.<br /><span>Menangkan</span> tantangan.</h1><p className="hero-description">Jelajahi dunia teknologi lewat kuis singkat, tebak istilah, dan tantangan logika. Main sebentar, pulang bawa ilmu.</p><div className="hero-cta"><button className="button-primary" onClick={() => document.getElementById('modes')?.scrollIntoView({ behavior: 'smooth' })}>Pilih permainan <ArrowRight size={17} /></button><span className="hero-note"><span className="note-dot" /> Gratis dimainkan, langsung mulai</span></div></div>
          <div className="hero-art" aria-label="Pratinjau permainan TechQuiz"><div className="sunburst" /><div className="orbit orbit-one" /><div className="orbit orbit-two" /><span className="float-chip chip-one"><Code2 size={18} /> { }</span><span className="float-chip chip-two"><Gem size={17} /> +100</span><span className="float-chip chip-three">01 / 05</span><div className="quiz-preview"><div className="preview-top"><span className="preview-dot" /> <span>TECH QUIZ</span><span className="preview-count">01 / 05</span></div><div className="preview-question">Apa yang membuat<br />web tetap interaktif?</div><div className="preview-option preview-right"><b>A</b> JavaScript <Check size={15} /></div><div className="preview-option"><b>B</b> Kabel HDMI</div><div className="preview-progress"><span /></div></div><div className="hero-star star-a">✳</div><div className="hero-star star-b">✳</div><div className="hero-sticker">MAIN<br />YUK!</div></div>
        </section>
         <section className="mode-section wrap" id="modes"><div className="section-heading"><div><p className="eyebrow">PILIH ARENA</p><h2>Mau belajar yang mana?</h2></div><p className="section-aside">Pilih latihan atau ujian<br />logika algoritma.</p></div><div className="mode-grid">{modes.map((modeItem, index) => { const item = { ...modeDetails[modeItem.id], ...modeItem }; const Icon = item.icon; return <article className={`mode-card ${item.tone}`} key={item.id}><div className="mode-card-top"><span className="mode-icon"><Icon size={22} /></span><span className="mode-tag">{item.tag}</span></div><h3>{item.name}</h3><p>{item.text}</p><button aria-label={`Buka ${item.name}`} className="mode-play" onClick={() => startGame(item.id)}><span>{modeItem.kind === 'exam' ? 'Lihat ujian' : 'Mulai latihan'}</span><ArrowRight size={17} /></button><span className="mode-index">0{index + 1}</span></article>; })}</div></section>
        <section className="bottom-strip wrap"><div className="strip-intro"><span className="strip-symbol"><Trophy size={21} /></span><div><h3>Rekor permainanmu</h3><p>Setiap ronde adalah kesempatan belajar.</p></div></div><div className="strip-stats"><div><strong>{scoresReady ? scores.best : '…'}</strong><span>skor terbaik</span></div><div><strong>{scoresReady ? scores.played : '…'}</strong><span>ronde selesai</span></div><button className="strip-link" onClick={() => setPage('profile')}>Lihat statistik <ArrowRight size={15} /></button></div>{statsError && <p role="alert">{statsError}</p>}</section>
      </>}

      {mode === 'playing' && current && <section className="play-area wrap"><button className="back-link" onClick={goHome}><ArrowLeft size={17} /> Keluar permainan</button><div className="game-panel"><div className="game-head"><div><p className="eyebrow">{quizSets[activeMode].category}</p><h1>{quizSets[activeMode].title}</h1></div><div className="game-meta"><span><Clock3 size={16} /> {formatTime(seconds)}</span><span className="lives" aria-label={`${lives} nyawa tersisa`}>{Array.from({ length: PRACTICE_LIVES }, (_, i) => <Heart key={i} size={17} fill={i < lives ? 'currentColor' : 'none'} className={i < lives ? '' : 'heart-empty'} />)}</span></div></div><div className="question-progress"><span>Pertanyaan {questionIndex + 1} dari {questions.length}</span><div><i style={{ width: `${((questionIndex + 1) / questions.length) * 100}%` }} /></div></div><div className="question-card"><div className="question-number">{String(questionIndex + 1).padStart(2, '0')}</div>{current.code && <pre className="code-block">{current.code}</pre>}{activeMode === 'word' && <div className="word-hint"><Lightbulb size={17} /> PETUNJUK</div>}<h2>{current.q}</h2>{activeMode === 'word' && <div className="word-tiles" aria-label={`Jawaban terdiri dari ${current.wordAnswer.length} huruf`}>{Array.from(current.wordAnswer).map((_, i) => <span key={i}>?</span>)}</div>}<div className="answer-list">{current.options.map((option, index) => { let state = ''; if (selected !== null && index === current.answer) state = 'answer-correct'; else if (selected === index) state = 'answer-wrong'; return <button key={option} disabled={selected !== null} className={`answer-option ${state}`} onClick={() => answer(index)}><span className="option-letter">{String.fromCharCode(65 + index)}</span><span>{option}</span>{state === 'answer-correct' && <Check className="answer-state-icon" size={18} />}{state === 'answer-wrong' && <X className="answer-state-icon" size={18} />}</button>; })}</div>{selected !== null && <div className={selected === current.answer ? 'explanation explanation-good' : 'explanation explanation-bad'}><strong>{selected === current.answer ? 'Tepat!' : 'Belum tepat.'}</strong> {current.explain}</div>}</div></div></section>}

      {mode === 'exam' && exam && <ExamView exam={exam} onExit={goHome} onComplete={(result) => { setExam({ ...exam, result }); setPage('exam-result'); }} />}
      {mode === 'exam-result' && exam?.result && <ExamResult result={exam.result} onRetry={() => setPage('setup')} onHome={goHome} />}
      {authOpen && <AuthForm onClose={() => setAuthOpen(false)} onAuthenticated={(nextUser) => { setUser(nextUser); setAuthOpen(false); }} />}
      {resetToken && <PasswordResetForm token={new URLSearchParams(window.location.search).get('oobCode') || resetToken} onDone={() => { setResetToken(null); window.history.replaceState({}, '', window.location.pathname); setAuthOpen(true); }} />}
      {complete && <section className="result-area wrap"><div className="result-card"><div className="result-confetti">✳</div><p className="eyebrow">LATIHAN SELESAI</p><h1>{lives > 0 ? 'Keren, kamu berhasil!' : 'Tetap semangat!'}</h1><p className="result-sub">Skor latihan ini tersimpan di perangkatmu.</p><div className="result-score"><Trophy size={26} /><strong>{score}</strong><span>POIN</span></div><div className="result-stats"><div><strong>{Math.round(score / 100)}</strong><span>Benar</span></div><div><strong>{questions.length - Math.round(score / 100)}</strong><span>Belum tepat</span></div><div><strong>{accuracy}%</strong><span>Akurasi</span></div><div><strong>{formatTime(seconds)}</strong><span>Waktu</span></div></div><div className="result-actions"><button className="button-primary" onClick={() => startGame(activeMode)}><RotateCcw size={17} /> Ulangi latihan</button><button className="button-secondary" onClick={goHome}><House size={17} /> Ke beranda</button></div></div></section>}

      {mode === 'profile' && <section className="profile-area wrap"><button className="back-link" onClick={goHome}><ArrowLeft size={17} /> Kembali</button><div className="profile-card"><span className="profile-big">K</span><p className="eyebrow">STATISTIK AKUN</p><h1>Perjalanan belajarmu</h1><p>Skor mengikuti akunmu di semua perangkat.</p><div className="profile-stats"><div><Trophy /><strong>{scoresReady ? scores.best : '…'}</strong><span>Skor terbaik</span></div><div><Play /><strong>{scoresReady ? scores.played : '…'}</strong><span>Ronde selesai</span></div></div><button className="button-secondary" disabled={!scoresReady} onClick={resetGameStats}>Atur ulang statistik</button>{statsError && <p role="alert">{statsError}</p>}</div></section>}
    </main>
    <footer className="footer wrap"><a className="brand footer-brand" href="#home" onClick={(event) => { event.preventDefault(); goHome(); }}><span className="brand-mark"><span /></span><span>tech<span className="brand-ink">quiz</span><i>.</i></span></a><p>Belajar teknologi, satu ronde pada satu waktu.</p><span>BUAT YANG SUKA PIKIR</span></footer>
  </div>;
}

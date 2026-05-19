require('dotenv').config({ quiet: true });
const { sendTelegramMessage } = require('./telegram'); // 👈 Tambahkan ini
const express = require('express');
const cors = require('cors');
const path = require('path');
const mysql = require('mysql2');
const multer = require('multer'); // 👈 Multer di-import di sini
const fs = require('fs');
const session = require('express-session');
const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const sharp = require('sharp'); // 👈 Sharp ditambahkan di sini
const bcrypt = require('bcryptjs'); // 👈 Tambahkan ini untuk enkripsi password

// Pustaka WhatsApp Baileys
const { makeWASocket, useMultiFileAuthState, fetchLatestBaileysVersion } = require('@whiskeysockets/baileys');
const pino = require('pino');
const qrcode = require('qrcode-terminal');

let sock; // Variabel global untuk menyimpan koneksi WA

const app = express();
const PORT = process.env.PORT || 3000;

// 👈 Deklarasi uploadMem HARUS di bawah require('multer')
const uploadMem = multer({ storage: multer.memoryStorage() });

app.use(session({
    secret: 'rahasia_admin_paket_123', 
    resave: false,
    saveUninitialized: false
}));

// =========================================================================
// 🚨 HACK SEMENTARA: BYPASS LOGIN UNTUK TEST HP
// Saat ini dinonaktifkan (dijadikan komentar) agar Login Google normal.
// =========================================================================

/*app.use((req, res, next) => {
    req.session.loggedin = true;
    req.session.email = 'malikusshaleh0@gmail.com';
    req.session.nama = 'Naufal (Test HP)';
    req.session.role = 'superadmin';
    req.session.no_hp = '08988396703';
    req.session.is_approved = true;
    next();
});*/

// =========================================================================

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Fungsi Helper: Pembuat ID 7 Digit Acak & Unik
function generateIdAkun(callback) {
    const randomId = Math.floor(1000000 + Math.random() * 9000000); // Menghasilkan 7 digit
    db.query('SELECT id FROM admin WHERE id = ?', [randomId], (err, results) => {
        if (results.length > 0) {
            generateIdAkun(callback); // Jika bentrok (tidak unik), ulangi lagi
        } else {
            callback(randomId); // Jika unik, kembalikan nilainya
        }
    });
}

const db = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306, // 👈 Tambahkan baris ini
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'manajemen_paket'
});

// =========================================================================
// 1. SETUP PASSPORT (LOGIN GOOGLE SSO)
// =========================================================================
app.use(passport.initialize());

passport.use(new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: "/auth/google/callback" 
},
function(accessToken, refreshToken, profile, cb) {
    const googleId = profile.id;
    const email = profile.emails[0].value;
    const nama_google = profile.displayName;

    db.query('SELECT * FROM admin WHERE email = ?', [email], (err, results) => {
        if (err) return cb(err);

        if (results.length > 0) {
            db.query('UPDATE admin SET google_id = ?, nama_google = ? WHERE email = ?', [googleId, nama_google, email]);
            return cb(null, results[0]);
        } else {
                // Memanggil generator ID untuk akun Google baru
                generateIdAkun((newId) => {
                    const EMAIL_SUPER_ADMIN = process.env.SUPER_ADMIN_EMAIL || 'bayann.yahoo.id@gmail.com'; 
                    let role = 'pending';
                    let is_approved = false;

                    if (email === EMAIL_SUPER_ADMIN) { role = 'superadmin'; is_approved = true; }

                    const sqlInsert = `INSERT INTO admin (id, google_id, nama_google, nama, email, role, is_approved) VALUES (?, ?, ?, ?, ?, ?, ?)`;
                    db.query(sqlInsert, [newId, googleId, nama_google, nama_google, email, role, is_approved], (err, result) => {
                        if (err) return cb(err);
                        const newUser = { id: newId, email: email, role: role, is_approved: is_approved, nama: nama_google, no_hp: null };
                        sendTelegramMessage(`👤 Login Google Baru: ${nama_google} (${email}). ID: ${newId}`, 'SYSTEM');
                        return cb(null, newUser);
                    });
                });
        }
    });
}
));

// =========================================================================
// 2. MIDDLEWARE (KEAMANAN & HAK AKSES)
// =========================================================================
const cekLogin = (req, res, next) => {
    if (!req.session.loggedin) return res.redirect('/login');
    next();
};

const cekAuth = (req, res, next) => {
    if (!req.session.loggedin) return res.redirect('/login');

    db.query('SELECT * FROM admin WHERE email = ?', [req.session.email], (err, results) => {
        if (err || results.length === 0) return res.redirect('/logout');

        const userSekarang = results[0];
        req.session.id_akun = userSekarang.id;
        req.session.nama = userSekarang.nama;
        req.session.role = userSekarang.role;
        req.session.no_hp = userSekarang.no_hp;
        req.session.is_approved = (userSekarang.is_approved == 1);

        if (!userSekarang.no_hp) {
            if (req.path === '/lengkapi-profil') return next();
            return res.redirect('/lengkapi-profil');
        }

        if (!req.session.is_approved) {
            return res.send(`
                <div style="text-align: center; margin-top: 100px; font-family: Arial, sans-serif;">
                    <h1 style="font-size: 50px;">⏳</h1>
                    <h1>Menunggu Persetujuan</h1>
                    <p>Halo <b>${userSekarang.nama}</b>, akun Anda sedang diproses.</p>
                    <p>Status: <span style="color: orange; font-weight: bold;">PENDING</span></p>
                    <br>
                    <a href="/logout" style="padding: 10px 20px; background: #dc3545; color: white; text-decoration: none; border-radius: 5px;">Keluar / Ganti Akun</a>
                </div>
            `);
        }
        next();
    });
};

const cekSuperAdmin = (req, res, next) => {
    if (req.session.role === 'superadmin') next(); 
    else res.status(403).send('<h2>Akses Ditolak!</h2><a href="/">Kembali</a>');
};

// =========================================================================
// 3. ROUTING LOGIN & PROFIL
// =========================================================================
app.get('/login', (req, res) => {
    if (req.session.loggedin) return res.redirect('/');
    res.render('login');
});

// =========================================================================
// ROUTE REGISTRASI MANUAL
// =========================================================================
app.post('/register', async (req, res) => {
    const { nama, email, password } = req.body;

    db.query('SELECT email FROM admin WHERE email = ?', [email], async (err, results) => {
        if (err) return res.status(500).send("Terjadi kesalahan database");
        if (results.length > 0) return res.send('<script>alert("Email sudah terdaftar! Silakan gunakan email lain atau Login."); window.location="/register";</script>');

        // 1. Enkripsi kata sandi (Hanya dideklarasikan SATU KALI)
        const hashedPassword = await bcrypt.hash(password, 10);
        
        // 2. Buat ID 7 Digit Acak
        generateIdAkun((newId) => {
            const role = 'pending'; 
            const is_approved = 0;  

            // 3. Simpan ke database dengan format lengkap (termasuk ID baru)
            db.query('INSERT INTO admin (id, nama, email, password, role, is_approved) VALUES (?, ?, ?, ?, ?, ?)', 
                [newId, nama, email, hashedPassword, role, is_approved], (errInsert) => {
                    if (errInsert) throw errInsert;
                    
                    // 4. Kirim notifikasi ke Telegram dengan menyertakan ID
                    sendTelegramMessage(`👤 Pendaftar Baru: ${nama} (${email}). ID Akun: ${newId}. Menunggu persetujuan Superadmin.`, 'SYSTEM');
                    
                    // 5. Tampilkan pesan sukses di browser
                    res.send(`
                        <div style="text-align: center; margin-top: 100px; font-family: sans-serif;">
                            <h1 style="font-size: 50px;">✅</h1>
                            <h2>Pendaftaran Berhasil!</h2>
                            <p>Akun Anda sedang ditinjau oleh Administrator.</p>
                            <a href="/login" style="padding: 10px 20px; background: #3F72AF; color: white; text-decoration: none; border-radius: 8px;">Kembali ke Login</a>
                        </div>
                    `);
            });
        });
    });
});

app.get('/register', (req, res) => {
    if (req.session.loggedin) return res.redirect('/');
    res.render('register');
});

// =========================================================================
// ROUTE LOGIN MANUAL
// =========================================================================
app.post('/login', (req, res) => {
    const { email, password } = req.body;

    db.query('SELECT * FROM admin WHERE email = ?', [email], async (err, results) => {
        if (err) return res.status(500).send("Database Error");
        
        // Cek apakah email ada
        if (results.length === 0) {
            return res.send('<script>alert("Email tidak ditemukan!"); window.location="/login";</script>');
        }

        const user = results[0];

        // Cek apakah user mendaftar pakai Google (passwordnya NULL)
        if (!user.password) {
            return res.send('<script>alert("Email ini terdaftar menggunakan Google. Silakan klik tombol Lanjutkan dengan Google."); window.location="/login";</script>');
        }

        // Cek kecocokan password
        const passwordMatch = await bcrypt.compare(password, user.password);
        if (!passwordMatch) {
            return res.send('<script>alert("Kata sandi salah!"); window.location="/login";</script>');
        }

        // Jika cocok, set session
        req.session.id_akun = user.id;
        req.session.loggedin = true;
        req.session.email = user.email;
        req.session.nama = user.nama; 
        req.session.role = user.role;
        req.session.no_hp = user.no_hp; 
        req.session.is_approved = (user.is_approved == 1);
        
        res.redirect('/');
    });
});

app.get('/auth/google', passport.authenticate('google', { scope: ['profile', 'email'] }));

app.get('/auth/google/callback', 
    passport.authenticate('google', { failureRedirect: '/login', session: false }),
    function(req, res) {
        req.session.id_akun = req.user.id;
        req.session.loggedin = true;
        req.session.email = req.user.email;
        req.session.nama = req.user.nama; 
        req.session.role = req.user.role;
        req.session.no_hp = req.user.no_hp; 
        req.session.is_approved = (req.user.is_approved == 1 || req.user.is_approved == true);
        res.redirect('/');
    }
);

app.get('/lengkapi-profil', cekLogin, (req, res) => {
    if (req.session.no_hp) return res.redirect('/');
    res.render('lengkapi-profil', { nama: req.session.nama, email: req.session.email });
});

app.post('/lengkapi-profil', cekLogin, (req, res) => {
    const { nama_asli, no_hp } = req.body;
    db.query('UPDATE admin SET nama = ?, no_hp = ? WHERE email = ?', [nama_asli, no_hp, req.session.email], (err) => {
        if (err) throw err;
        req.session.nama = nama_asli;
        req.session.no_hp = no_hp;
        res.redirect('/');
    });
});

app.get('/logout', (req, res) => {
    req.session.destroy(() => res.redirect('/login'));
});

// =========================================================================
// ROUTING PROFIL & KEAMANAN
// =========================================================================
app.get('/profil', cekAuth, (req, res) => {
    res.render('profil', { user: req.session });
});

app.post('/profil', cekAuth, (req, res) => {
    const { nama_baru } = req.body;
    db.query('UPDATE admin SET nama = ? WHERE email = ?', [nama_baru, req.session.email], (err) => {
        if (err) return res.status(500).send("Database error");
        
        req.session.nama = nama_baru; // Update nama di session agar langsung berubah di pojok kanan atas
        res.send('<script>alert("Nama profil berhasil diperbarui!"); window.location="/profil";</script>');
    });
});

app.get('/keamanan', cekAuth, (req, res) => {
    res.render('keamanan', { user: req.session });
});

app.post('/keamanan', cekAuth, async (req, res) => {
    const { old_password, new_password, confirm_password } = req.body;
    
    if (new_password !== confirm_password) {
        return res.send('<script>alert("Konfirmasi kata sandi baru tidak cocok!"); window.location="/keamanan";</script>');
    }

    db.query('SELECT password FROM admin WHERE email = ?', [req.session.email], async (err, results) => {
        if (err) return res.status(500).send("Database error");
        const userDb = results[0];

        // Jika user login menggunakan Google SSO (Password di database = NULL)
        if (!userDb.password) {
            return res.send('<script>alert("Akun ini terhubung dengan Google SSO. Anda tidak menggunakan kata sandi lokal."); window.location="/keamanan";</script>');
        }

        // Cek kecocokan password lama menggunakan Bcrypt
        const isMatch = await bcrypt.compare(old_password, userDb.password);
        if (!isMatch) {
            return res.send('<script>alert("Kata sandi saat ini salah!"); window.location="/keamanan";</script>');
        }

        // Enkripsi password baru dan simpan
        const hashedNew = await bcrypt.hash(new_password, 10);
        db.query('UPDATE admin SET password = ? WHERE email = ?', [hashedNew, req.session.email], (errUpdate) => {
            if (errUpdate) throw errUpdate;
            res.send('<script>alert("Kata sandi berhasil diubah! Silakan login kembali."); window.location="/logout";</script>');
        });
    });
});

// =========================================================================
// 4. ROUTING SUPER ADMIN (KELOLA PENGGUNA)
// =========================================================================
app.get('/kelola-pengguna', cekAuth, cekSuperAdmin, (req, res) => {
    db.query('SELECT * FROM admin ORDER BY created_at DESC', (err, results) => {
        if (err) throw err;
        res.render('superadmin', { users: results, user: req.session });
    });
});

// =========================================================================
// ROUTE UPDATE AKSES (TOGGLE SYSTEM - PRO VERSION)
// =========================================================================
app.post('/update-role/:id', cekAuth, cekSuperAdmin, (req, res) => {
    const id = req.params.id;
    
    // 1. Ambil data user target terlebih dahulu
    db.query('SELECT is_approved, email, nama FROM admin WHERE id = ?', [id], (err, results) => {
        if (err || results.length === 0) return res.redirect('/kelola-pengguna');
        
        const userTarget = results[0];

        // 2. PROTEKSI: Cegah Super Admin menonaktifkan akunnya sendiri secara tidak sengaja
        if (userTarget.email === req.session.email) {
            return res.send('<script>alert("Bahaya! Anda tidak bisa menonaktifkan akun Anda sendiri."); window.location="/kelola-pengguna";</script>');
        }

        // 3. LOGIKA TOGGLE: Balikkan status is_approved (0 jadi 1, 1 jadi 0)
        const newStatus = userTarget.is_approved === 1 ? 0 : 1;
        const newRole = newStatus === 1 ? 'satpam' : 'pending';

        // 4. Update ke Database
        db.query("UPDATE admin SET role = ?, is_approved = ? WHERE id = ?", [newRole, newStatus, id], (errUpdate) => {
            if (errUpdate) throw errUpdate;
            
            const logMsg = newStatus === 1 ? "AKSES DISETUJUI" : "AKSES DICABUT";
            console.log(`🛡️ ${logMsg}: ${userTarget.nama} (${userTarget.email}) oleh ${req.session.nama}`);
            
            // Kirim notifikasi ke Monitoring Telegram
            sendTelegramMessage(`🛡️ ADMIN ACTION: ${logMsg} untuk ${userTarget.nama} (${userTarget.email})`, 'SYSTEM');
            
            res.redirect('/kelola-pengguna');
        });
    });
});

// =========================================================================
// ROUTE HAPUS SATPAM (DENGAN NOTIFIKASI TELEGRAM)
// =========================================================================
app.get('/tolak-satpam/:id', cekAuth, cekSuperAdmin, (req, res) => {
    const id = req.params.id;
    
    // Cari tahu dulu siapa yang akan dihapus
    db.query('SELECT nama, email FROM admin WHERE id = ?', [id], (err, results) => {
        if (err || results.length === 0) return res.redirect('/kelola-pengguna');
        
        const userTarget = results[0];

        // Eksekusi penghapusan
        db.query("DELETE FROM admin WHERE id = ?", [id], (errDel) => {
            if (errDel) throw errDel;
            
            // Catat di Terminal dan kirim ke Telegram
            console.log(`🗑️ AKUN DIHAPUS: ${userTarget.nama} (${userTarget.email})`);
            sendTelegramMessage(`🗑️ ADMIN ACTION: Akun ${userTarget.nama} (${userTarget.email}) telah dihapus permanen oleh ${req.session.nama}.`, 'SYSTEM');
            
            res.redirect('/kelola-pengguna');
        });
    });
});

// =========================================================================
// 5. ROUTING UTAMA & API (PAKET)
// =========================================================================
const bersihkanDataLama = () => {
    const sqlSelectFoto = `SELECT id, foto_masuk, foto_keluar FROM paket WHERE tanggal_keluar <= NOW() - INTERVAL 30 DAY AND status = 'selesai'`;
    
    db.query(sqlSelectFoto, (err, results) => {
        if (err) return;
        if (results.length > 0) {
            results.forEach(row => {
                if (row.foto_masuk && fs.existsSync(path.join(__dirname, 'public/uploads', row.foto_masuk))) {
                    fs.unlinkSync(path.join(__dirname, 'public/uploads', row.foto_masuk));
                }
                if (row.foto_keluar && fs.existsSync(path.join(__dirname, 'public/uploads', row.foto_keluar))) {
                    fs.unlinkSync(path.join(__dirname, 'public/uploads', row.foto_keluar));
                }
                db.query(`UPDATE paket SET foto_masuk = NULL, foto_keluar = NULL WHERE id = ?`, [row.id]);
            });
        }
    });

    const sqlDeleteRiwayat = `DELETE FROM paket WHERE tanggal_masuk <= NOW() - INTERVAL 2 YEAR`;
    db.query(sqlDeleteRiwayat);
};

app.get('/', cekAuth, (req, res) => {
    //BersihkanDataLama(); 
    const sql = `SELECT * FROM paket WHERE DATE(tanggal_masuk) = CURDATE() OR DATE(tanggal_keluar) = CURDATE() OR status = 'belum_diambil' ORDER BY status ASC, tanggal_masuk DESC`;
    db.query(sql, (err, results) => {
        if (err) throw err;
        res.render('index', { paket: results, user: req.session });
    });
});

// =========================================================================
// FUNGSI HELPER: PEMETAH TEKS BERBASIS KARAKTER (WORD WRAPPING)
// =========================================================================
const wrapTextByCharacter = (text, maxCharsPerLine) => {
    // 1. Pecah teks berdasarkan karakter newline yang sudah ada
    const explicitLines = text.split('\n');
    let allWrappedLines = [];

    explicitLines.forEach(explicitLine => {
        if (explicitLine.trim() === '') {
            // Pertahankan baris kosong buatan user
            allWrappedLines.push('');
            return;
        }

        // 2. Terapkan word-wrapping untuk setiap baris eksplisit
        const words = explicitLine.split(' ');
        let currentWrappedLine = '';

        words.forEach(word => {
            if (currentWrappedLine.length + word.length + 1 > maxCharsPerLine) {
                if (currentWrappedLine.length > 0) {
                    allWrappedLines.push(currentWrappedLine.trim());
                    currentWrappedLine = word + ' ';
                } else {
                    // Jika satu kata saja sudah lebih panjang dari maxCharsPerLine
                    // paksa masukkan kata tersebut
                    allWrappedLines.push(word);
                    currentWrappedLine = '';
                }
            } else {
                currentWrappedLine += word + ' ';
            }
        });
        
        if (currentWrappedLine.length > 0) {
            allWrappedLines.push(currentWrappedLine.trim());
        }
    });

    return allWrappedLines.join('\n');
};

// =========================================================================
// FUNGSI UTAMA: GENERATOR WATERMARK BBPMP ALA GPS MAP CAMERA
// =========================================================================
async function prosesWatermark(buffer, tipe, lat, lng) {
    const now = new Date();
    const options = { weekday: 'long', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', timeZoneName: 'short', timeZone: 'Asia/Jakarta' };
    const dateStr = now.toLocaleString('id-ID', options);
    const koordinat = (lat && lng) ? `Lat ${lat}° Long ${lng}°` : "Koordinat tidak terdeteksi";
    
    // Teks tanpa \n agar algoritma Auto-Wrap bekerja maksimal
    let instansi = "BBPMP Provinsi Jawa Tengah";
    let alamat = "Jl. Kyai Mojo, Srondol Kulon, Kec. Banyumanik, Kota Semarang, \nJawa Tengah 50263";

    const image = sharp(buffer);
    const metadata = await image.metadata();
    const width = metadata.width || 1200;
    const height = metadata.height || 1600;

    // 1. Setup Dasar & Lebar Kotak
    const isPortrait = height >= width;
    const boxWidth = Math.floor(width * 0.94);
    const padding = Math.floor(width * 0.04);
    const usableWidth = boxWidth - (padding * 2);

    // 2. Ukuran Font Responsif (Berdasarkan lebar gambar)
    let titleSize = Math.floor(width * 0.035);
    let textSize = Math.floor(width * 0.025);
    let lineSpacing = Math.floor(textSize * 1.5);

    // 3. Patahkan Teks Otomatis (Membuatnya terlihat padat mengisi ruang)
    let maxCharsTitle = Math.floor(usableWidth / (titleSize * 0.6)); 
    let maxCharsText = Math.floor(usableWidth / (textSize * 0.52));

    let instansiWrapped = wrapTextByCharacter(instansi, maxCharsTitle);
    let alamatWrapped = wrapTextByCharacter(alamat, maxCharsText);
    let instansiLines = instansiWrapped.split('\n');
    let alamatLines = alamatWrapped.split('\n');

    // 4. Hitung TINGGI TEKS AKTUAL
    let estimatedTextHeight = 
        (titleSize * 1.2) + // Baris Badge
        (instansiLines.length * titleSize * 1.2) + // Baris Judul
        (alamatLines.length * lineSpacing) + // Baris Alamat
        (lineSpacing * 2.2); // Baris Koordinat + Waktu + Jarak antar elemen

    // 5. Hitung Tinggi Kotak (Kotak Memeluk Teks)
    let boxHeight = estimatedTextHeight + (padding * 2);
    const maxBoxHeight = Math.floor(height * (isPortrait ? 0.25 : 0.33)); // Batas maksimal 1/4 atau 1/3

    // 🛡️ SAFETY: Jika ternyata teksnya super panjang hingga melebihi batas maksimal kotak
    if (boxHeight > maxBoxHeight) {
        // Skalakan font mengecil
        const scale = maxBoxHeight / boxHeight;
        titleSize = Math.floor(titleSize * scale);
        textSize = Math.floor(textSize * scale);
        lineSpacing = Math.floor(textSize * 1.5);

        // Patahkan ulang teks dengan ukuran font yang sudah mengecil
        maxCharsTitle = Math.floor(usableWidth / (titleSize * 0.6)); 
        maxCharsText = Math.floor(usableWidth / (textSize * 0.52));
        instansiWrapped = wrapTextByCharacter(instansi, maxCharsTitle);
        alamatWrapped = wrapTextByCharacter(alamat, maxCharsText);
        instansiLines = instansiWrapped.split('\n');
        alamatLines = alamatWrapped.split('\n');

        // Hitung ulang tinggi kotak
        estimatedTextHeight = (titleSize * 1.2) + (instansiLines.length * titleSize * 1.2) + (alamatLines.length * lineSpacing) + (lineSpacing * 2.2);
        boxHeight = estimatedTextHeight + (padding * 2);
    }

    // 6. Penempatan Koordinat Kotak (Selalu menempel di bawah dengan margin 2%)
    const boxX = Math.floor((width - boxWidth) / 2);
    const boxY = height - boxHeight - Math.floor(height * 0.02);

    // 7. Susun Posisi Teks Baris demi Baris
    let currentY = boxY + padding + titleSize; 
    let textElements = [];

    // -- Badge Status --
    textElements.push(`<text x="${boxX + padding}" y="${currentY}" class="badge">[ BUKTI ${tipe} ]</text>`);
    currentY += titleSize + Math.floor(lineSpacing * 0.2);

    // -- Judul Instansi --
    instansiLines.forEach((line) => {
        textElements.push(`<text x="${boxX + padding}" y="${currentY}" class="title">${line}</text>`);
        currentY += titleSize + Math.floor(lineSpacing * 0.2);
    });
    currentY += Math.floor(lineSpacing * 0.3);

    // -- Alamat --
    alamatLines.forEach((line) => {
        textElements.push(`<text x="${boxX + padding}" y="${currentY}" class="text">${line}</text>`);
        currentY += lineSpacing;
    });
    currentY += Math.floor(lineSpacing * 0.2);

    // -- Koordinat --
    textElements.push(`<text x="${boxX + padding}" y="${currentY}" class="text">${koordinat}</text>`);
    currentY += lineSpacing;

    // -- Waktu --
    textElements.push(`<text x="${boxX + padding}" y="${currentY}" class="text">${dateStr}</text>`);

    // 8. Render ke Gambar
    const svgOverlay = `
    <svg width="${width}" height="${height}">
        <style>
            .box { fill: rgba(0, 0, 0, 0.70); rx: 12px; ry: 12px; }
            .title { fill: #ffffff; font-size: ${titleSize}px; font-family: sans-serif; font-weight: bold; }
            .text { fill: #ffffff; font-size: ${textSize}px; font-family: sans-serif; }
            .badge { fill: #ffcc00; font-size: ${titleSize}px; font-family: sans-serif; font-weight: bold; }
        </style>
        
        <rect x="${boxX}" y="${boxY}" width="${boxWidth}" height="${boxHeight}" class="box" />
        ${textElements.join('\n')}
    </svg>`;

    return await image
        .composite([{ input: Buffer.from(svgOverlay), gravity: 'center' }])
        .webp({ quality: 80 })
        .toBuffer();
}

// Route Terima Paket Baru
app.post('/tambah-paket', cekAuth, uploadMem.single('foto_masuk'), async (req, res) => {
    try {
        const { no_resi, nama_penerima, no_hp, marketplace } = req.body;
        let foto_masuk_path = null;

        if (req.file) {
            // Bersihkan nama penerima (hapus spasi & karakter aneh untuk nama folder)
            const namaAman = nama_penerima.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase();
            
            // Struktur folder baru: arsip_paket/nama_aman/arsip_resi_timestamp/
            const folderName = `arsip_${no_resi}_${Date.now()}`;
            const folder_path = `arsip_paket/${namaAman}/${folderName}`;
            const fullDir = path.join(__dirname, 'public', folder_path);

            if (!fs.existsSync(fullDir)) fs.mkdirSync(fullDir, { recursive: true });

            foto_masuk_path = `${folder_path}/foto_masuk.webp`;
            
            // Terapkan Watermark & Simpan
            const watermarkedBuffer = await prosesWatermark(req.file.buffer, 'MASUK');
            fs.writeFileSync(path.join(__dirname, 'public', foto_masuk_path), watermarkedBuffer);
        }

        db.query(`INSERT INTO paket (no_resi, nama_penerima, no_hp, marketplace, foto_masuk, status, tanggal_masuk, satpam_penerima) VALUES (?, ?, ?, ?, ?, 'belum_diambil', NOW(), ?)`, 
            [no_resi, nama_penerima, no_hp, marketplace, foto_masuk_path, req.session.nama], async (err, result) => {
                if (err) return res.status(500).send("Gagal menyimpan data paket");

                // --- LOGIKA KIRIM WA PAKET MASUK ---
                db.query('SELECT nip FROM penghuni WHERE no_hp = ?', [no_hp], async (errPenghuni, resPenghuni) => {
                    let nip = (resPenghuni && resPenghuni.length > 0) ? resPenghuni[0].nip : '';
                    let teksNip = nip ? `[NIP ${nip}]` : '';

                    if (sock) {
                        try {
                            let formattedNumber = no_hp.replace(/\D/g, '');
                            if (formattedNumber.startsWith('0')) formattedNumber = '62' + formattedNumber.substring(1);
                            formattedNumber = formattedNumber + '@s.whatsapp.net';

                            const pesanTeks = `*NOTIFIKASI PAKET BBPMP JATENG* 📦\n\nHalo *${nama_penerima}*${teksNip},\nPaket Anda dari *${marketplace}* dengan No. Resi *${no_resi}* telah tiba di pos penjagaan.\n\nPetugas Penerima: ${req.session.nama}\n\n_Silakan tunjukkan pesan ini saat mengambil paket._`;

                            // Ambil file yang SUDAH di-watermark untuk dikirim via WA
                            const imgToSend = foto_masuk_path ? fs.readFileSync(path.join(__dirname, 'public', foto_masuk_path)) : null;

                            if (imgToSend) {
                                await sock.sendMessage(formattedNumber, { image: imgToSend, caption: pesanTeks });
                            } else {
                                await sock.sendMessage(formattedNumber, { text: pesanTeks });
                            }
                            console.log(`✅ WA Paket Masuk terkirim ke ${nama_penerima}`);
                            // 👈 TAMBAHKAN INI UNTUK TELEGRAM (SUKSES)
                            sendTelegramMessage(`✅ WA Sukses: ${nama_penerima} (${no_resi})`, 'WA_OK');
                        
                        } catch (waErr) {
                            console.error('❌ Gagal mengirim WA:', waErr);
                            // 👈 TAMBAHKAN INI UNTUK TELEGRAM (GAGAL)
                            sendTelegramMessage(`❌ WA Gagal: ${nama_penerima} | Err: ${waErr.message}`, 'WA_ERR');
                        }
                    }
                });
                res.redirect('/');
        });
    } catch (err) {
        console.error(err);
        res.status(500).send("Error upload gambar");
    }
});

// =========================================================================
// ROUTE AMBIL PAKET (DENGAN WATERMARK & NOTIFIKASI WHATSAPP)
// =========================================================================
app.post('/ambil-paket/:id', cekAuth, uploadMem.single('foto_keluar'), async (req, res) => {
    const id = req.params.id;
    const { latitude, longitude } = req.body;
    
    // Default koordinat BBPMP jika GPS gagal
    const lat = latitude || '-6.954174'; 
    const lng = longitude || '110.458087';

    // 1. TAMBAHAN: Kita panggil 'no_hp' dan 'marketplace' di sini agar bisa dikirim WA
    db.query('SELECT no_resi, foto_masuk, nama_penerima, no_hp, marketplace FROM paket WHERE id = ?', [id], async (err, rows) => {        if (err || rows.length === 0) return res.status(500).send("Data tidak ditemukan");
        
        const resi = rows[0].no_resi;
        const foto_masuk_lama = rows[0].foto_masuk;
        const nama_penerima = rows[0].nama_penerima;
        const no_hp = rows[0].no_hp; // Ambil nomor HP dari database
        const marketplace = rows[0].marketplace; // 👈 Variabel marketplace disimpan di sini
        
        // Tentukan folder penyimpanan
        let folder_path = (foto_masuk_lama && foto_masuk_lama.includes('arsip_paket')) 
                          ? path.dirname(foto_masuk_lama) 
                          : `arsip_paket/arsip_${resi}_${Date.now()}`;
        
        const fullDir = path.join(__dirname, 'public', folder_path);
        if (!fs.existsSync(fullDir)) fs.mkdirSync(fullDir, { recursive: true });

        let foto_keluar_path = null;

        // Proses Watermark Bukti Ambil
        if (req.file) {
            try {
                const bufferOriginal = req.file.buffer; 
                const watermarkedBuffer = await prosesWatermark(bufferOriginal, 'DIAMBIL', lat, lng);
                
                foto_keluar_path = `${folder_path}/foto_keluar.webp`;
                fs.writeFileSync(path.join(__dirname, 'public', foto_keluar_path), watermarkedBuffer);
            } catch (errWatermark) {
                console.error("❌ Gagal watermarking foto keluar:", errWatermark);
            }
        }

        // Update status database menjadi selesai
        const sqlUpdate = `UPDATE paket SET status = 'selesai', tanggal_keluar = NOW(), satpam_penyerah = ?, foto_keluar = ? WHERE id = ?`;
        db.query(sqlUpdate, [req.session.nama, foto_keluar_path, id], (errUpdate) => {
            if (errUpdate) throw errUpdate;
            
            // 2. LOG TERMINAL & TELEGRAM
            console.log(`✅ PAKET DIAMBIL: ${nama_penerima} (Resi: ${resi})`);
            sendTelegramMessage(`✅ PAKET DIAMBIL: Paket milik ${nama_penerima} (Resi: ${resi}) telah diserahkan oleh Satpam ${req.session.nama}.`, 'SYSTEM');
            
            // 3. LOGIKA KIRIM WHATSAPP KE PEMILIK
            if (sock && no_hp) {
                db.query('SELECT nip FROM penghuni WHERE no_hp = ?', [no_hp], async (errPenghuni, resPenghuni) => {
                    let nip = (resPenghuni && resPenghuni.length > 0) ? resPenghuni[0].nip : '';
                    let teksNip = nip ? `[NIP ${nip}]` : '';

                    try {
                        let formattedNumber = no_hp.replace(/\D/g, '');
                        if (formattedNumber.startsWith('0')) formattedNumber = '62' + formattedNumber.substring(1);
                        formattedNumber = formattedNumber + '@s.whatsapp.net';

                        // 👇 PASTIKAN HANYA ADA SATU "const pesanTeks" DI SINI 👇
                        const pesanTeks = `*NOTIFIKASI BUKTI PENGAMBILAN PAKET* \n\nHalo *${nama_penerima}*${teksNip},\nPaket Anda dari *${marketplace}* dengan No. Resi *${resi}* telah *berhasil diambil* dari pos penjagaan.\n\nPetugas Penyerah: ${req.session.nama}\n\nWaktu: ${new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })}\n\n_Terima kasih, semoga harimu menyenangkan!_`;

                        // Ambil file bukti keluar yang baru dibuat untuk dikirim
                        const imgToSend = foto_keluar_path ? fs.readFileSync(path.join(__dirname, 'public', foto_keluar_path)) : null;

                        if (imgToSend) {
                            await sock.sendMessage(formattedNumber, { image: imgToSend, caption: pesanTeks });
                        } else {
                            await sock.sendMessage(formattedNumber, { text: pesanTeks });
                        }
                        
                        console.log(`💬 WA Bukti Ambil berhasil dikirim ke ${nama_penerima}`);
                        sendTelegramMessage(`✅ WA Sukses: Bukti Ambil ke ${nama_penerima} (${resi})`, 'WA_OK');

                    } catch (waErr) {
                        console.error('❌ Gagal mengirim WA Bukti Ambil:', waErr);
                        sendTelegramMessage(`❌ WA Gagal: Bukti Ambil ke ${nama_penerima} | Err: ${waErr.message}`, 'WA_ERR');
                    }
                });
            }
            
            res.redirect('/');
        });
    });
});

// =========================================================================
// ROUTE SUPERADMIN EDIT PAKET (DENGAN WATERMARK PADA FOTO BARU)
// =========================================================================
app.post('/edit-paket/:id', 
    cekAuth, 
    cekSuperAdmin, 
    uploadMem.fields([{ name: 'foto_masuk', maxCount: 1 }, { name: 'foto_keluar', maxCount: 1 }]), 
    async (req, res) => {
        const id = req.params.id;
        const { no_resi, nama_penerima, no_hp, marketplace, latitude, longitude } = req.body;

        // Ambil koordinat dari body, default BBPMP jika kosong
        const lat = latitude || '-6.954174'; 
        const lng = longitude || '110.458087';

        // 1. Ambil data lama dulu untuk mengetahui path folder arsip yang sudah ada
        db.query('SELECT foto_masuk, foto_keluar, no_resi FROM paket WHERE id = ?', [id], async (err, rows) => {
            if (err || rows.length === 0) return res.status(500).send("Data tidak ditemukan");
            
            let foto_masuk_lama = rows[0].foto_masuk;
            let resi_lama = rows[0].no_resi;

            // Tentukan folder penyimpanan (gunakan folder lama jika ada, atau buat folder baru)
            let folder_path = (foto_masuk_lama && foto_masuk_lama.includes('arsip_paket')) 
                              ? path.dirname(foto_masuk_lama) 
                              : `arsip_paket/arsip_${resi_lama}_${Date.now()}`;
                              
            const fullDir = path.join(__dirname, 'public', folder_path);
            if (!fs.existsSync(fullDir)) fs.mkdirSync(fullDir, { recursive: true });

            let sqlParts = ["no_resi=?", "nama_penerima=?", "no_hp=?", "marketplace=?"];
            let params = [no_resi, nama_penerima, no_hp, marketplace];

            // 2. LOGIKA WATERMARK FOTO MASUK (Menggunakan Buffer RAM)
            if (req.files && req.files['foto_masuk']) {
                try {
                    const bufferOriginal = req.files['foto_masuk'][0].buffer; // Ambil langsung dari memori
                    const watermarkedBuffer = await prosesWatermark(bufferOriginal, 'MASUK', lat, lng);
                    
                    const foto_masuk_baru = `${folder_path}/foto_masuk.webp`;
                    
                    // Simpan gambar fisik ke folder public
                    fs.writeFileSync(path.join(__dirname, 'public', foto_masuk_baru), watermarkedBuffer);
                    
                    // Simpan path string ke database
                    sqlParts.push("foto_masuk=?");
                    params.push(foto_masuk_baru);
                } catch (errWatermark) {
                    console.error("❌ Gagal watermarking foto masuk saat edit:", errWatermark);
                }
            }

            // 3. LOGIKA WATERMARK FOTO KELUAR (Menggunakan Buffer RAM)
            if (req.files && req.files['foto_keluar']) {
                try {
                    const bufferOriginal = req.files['foto_keluar'][0].buffer;
                    const watermarkedBuffer = await prosesWatermark(bufferOriginal, 'DIAMBIL', lat, lng);
                    
                    const foto_keluar_baru = `${folder_path}/foto_keluar.webp`;
                    
                    fs.writeFileSync(path.join(__dirname, 'public', foto_keluar_baru), watermarkedBuffer);
                    
                    sqlParts.push("foto_keluar=?");
                    params.push(foto_keluar_baru);
                } catch (errWatermark) {
                    console.error("❌ Gagal watermarking foto keluar saat edit:", errWatermark);
                }
            }

            let sql = `UPDATE paket SET ${sqlParts.join(", ")} WHERE id=?`;
            params.push(id);

            // 4. Eksekusi Update ke MySQL
            db.query(sql, params, (err) => {
                if (err) {
                    console.error("❌ DB Edit Error:", err);
                    return res.status(500).send("Gagal mengupdate data");
                }
                
                // Catat aktivitas di Telegram
                sendTelegramMessage(`✏️ EDIT BY SUPERADMIN: Paket ${no_resi} diperbarui oleh ${req.session.nama}. Foto telah diberi watermark baru.`, 'SYSTEM');
                
                res.redirect('/');
            });
        });
});

app.get('/api/cari-penghuni', cekAuth, (req, res) => {
    db.query('SELECT nama, no_hp FROM penghuni WHERE nama LIKE ? LIMIT 5', [`%${req.query.q}%`], (err, results) => {
        res.json(results || []);
    });
});

app.get('/api/paket', (req, res) => {
    db.query('SELECT * FROM paket', (err, results) => res.json({ status: "success", data: results }));
});

// =========================================================================
// 6. ROUTING RIWAYAT BULANAN
// =========================================================================
app.get('/riwayat', cekAuth, (req, res) => {
    const bulanFilter = req.query.bulan || new Date().toISOString().slice(0, 7);
    const sql = `
        SELECT * FROM paket 
        WHERE DATE_FORMAT(tanggal_masuk, '%Y-%m') = ? 
        ORDER BY tanggal_masuk DESC
    `;
    
    db.query(sql, [bulanFilter], (err, results) => {
        if (err) throw err;
        res.render('riwayat', { 
            paket: results, 
            user: req.session,
            bulanAktif: bulanFilter 
        });
    });
});

// =========================================================================
// 7. KONEKSI WHATSAPP BOT (BAILEYS)
// =========================================================================
async function connectToWhatsApp() {
    console.log('Menyiapkan koneksi ke WhatsApp...');
    const { state, saveCreds } = await useMultiFileAuthState('auth_info_baileys');
    const { version } = await fetchLatestBaileysVersion();

    sock = makeWASocket({
        version,
        auth: state,
        printQRInTerminal: false,
        logger: pino({ level: 'silent' }),
        browser: ['Bot BBPMP Jateng', 'Chrome', '1.0.0'] 
    });

    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('connection.update', (update) => {
        const { connection, lastDisconnect, qr } = update;
        
        if (qr) {
            console.log('\n=========================================');
            console.log('📱 SCAN QR CODE INI DI WHATSAPP HP BOT 📱');
            console.log('=========================================\n');
            qrcode.generate(qr, { small: true });
        }
        
        if (connection === 'close') {
            const shouldReconnect = lastDisconnect.error?.output?.statusCode !== 401;
            console.log('Koneksi WA terputus. Menyambung ulang:', shouldReconnect);
            if (shouldReconnect) connectToWhatsApp();
        } else if (connection === 'open') {
            console.log('\n✅ Bot WhatsApp BBPMP Terhubung dan Siap!');
        }
    });
}

// Tangkap Error Fatal (Crash) agar dikirim ke Telegram sebelum mati
process.on('uncaughtException', (err) => {
    console.error("🔥 FATAL ERROR:", err);
    sendTelegramMessage(`🔥 FATAL CRASH: ${err.message}`, 'CRASH');
    // Matikan server setelah 2 detik agar log sempat terkirim
    setTimeout(() => process.exit(1), 2000); 
});

app.listen(PORT, () => {
    console.log(`Server berjalan di http://localhost:${PORT}`);
    connectToWhatsApp(); // 👈 Panggil fungsi WA saat server start
    // 👈 Notifikasi Telegram saat server baru menyala
    sendTelegramMessage(`🚀 Server Node.js (Manajemen Paket) ONLINE di Port ${PORT}`, 'SYSTEM');
});
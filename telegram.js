require('dotenv').config();
const TelegramBot = require('node-telegram-bot-api');
const fs = require('fs');
const os = require('os');
const path = require('path');

const token = process.env.TELEGRAM_BOT_TOKEN;
const adminChatId = process.env.TELEGRAM_CHAT_ID;
const logFilePath = path.join(__dirname, 'server.log');

let bot = null;

// Inisialisasi Bot jika token tersedia
if (token && adminChatId) {
    bot = new TelegramBot(token, { polling: true });
    console.log('🤖 Telegram Bot Monitoring Aktif!');

    // Handler Command: /status (Monitoring Resource) - DIPERBAIKI KE HTML
    bot.onText(/\/status/, (msg) => {
        if (msg.chat.id.toString() !== adminChatId) return bot.sendMessage(msg.chat.id, "⛔ Akses Ditolak!");

        const uptimeBot = Math.floor(process.uptime());
        const jam = Math.floor(uptimeBot / 3600);
        const menit = Math.floor((uptimeBot % 3600) / 60);
        
        const totalRAM = (os.totalmem() / 1024 / 1024 / 1024).toFixed(2);
        const freeRAM = (os.freemem() / 1024 / 1024 / 1024).toFixed(2);
        const usedRAM = (totalRAM - freeRAM).toFixed(2);
        
        // Menggunakan tag <b> (bold) bawaan HTML agar lebih aman dari karakter aneh
        const pesan = `📊 <b>STATUS SERVER BBPMP</b>\n\n` +
                      `🖥️ <b>OS:</b> ${os.type()} ${os.release()}\n` +
                      `⏱️ <b>Uptime:</b> ${jam} Jam ${menit} Menit\n` +
                      `💾 <b>RAM:</b> ${usedRAM} GB / ${totalRAM} GB\n` +
                      `🟢 <b>Status:</b> ONLINE`;

        // Ubah parse_mode menjadi HTML
        bot.sendMessage(adminChatId, pesan, { parse_mode: "HTML" });
    });

    // Handler Command: /log (Baca 15 baris terakhir)
    bot.onText(/\/log/, (msg) => {
        if (msg.chat.id.toString() !== adminChatId) return;

        if (!fs.existsSync(logFilePath)) return bot.sendMessage(adminChatId, "📁 File log masih kosong.");

        const logData = fs.readFileSync(logFilePath, 'utf-8').trim().split('\n');
        const lastLogs = logData.slice(-15).join('\n'); // Ambil 15 baris terakhir
        
        bot.sendMessage(adminChatId, `📄 *15 LOG TERAKHIR:*\n\n\`\`\`\n${lastLogs}\n\`\`\``, { parse_mode: "Markdown" });
    });

    // Tolak semua pesan dari orang asing
    bot.on('message', (msg) => {
        if (msg.chat.id.toString() !== adminChatId) {
            bot.sendMessage(msg.chat.id, "⛔ Anda tidak memiliki otoritas untuk mengakses bot ini.");
        }
    });
}

// Fungsi utama yang akan di-export ke app.js
const sendTelegramMessage = (message, tipe = 'INFO') => {
    // 1. Tulis ke file server.log
    const timestamp = new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' });
    const logText = `[${timestamp}] [${tipe}] ${message}\n`;
    fs.appendFileSync(logFilePath, logText);

    // 2. Kirim notifikasi ke Telegram Admin
    if (bot && adminChatId) {
        bot.sendMessage(adminChatId, logText);
    }
};

module.exports = { sendTelegramMessage };
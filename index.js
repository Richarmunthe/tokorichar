const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys');
const pino = require('pino');
const http = require('http');

const PORT = process.env.PORT || 8080;
const page = `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Toko Richar - Bot WhatsApp</title>
<style>body{font-family:system-ui,sans-serif;max-width:640px;margin:40px auto;padding:0 16px;color:#222}li{margin:6px 0}</style></head><body>
<h1>Toko Richar</h1><p>Bot WhatsApp siap pakai.</p><h2>Daftar Harga</h2><ul><li>Bot Basic - 20rb / bulan</li><li>Bot Pro - 50rb / bulan</li><li>Bot VIP - 100rb / bulan</li></ul>
<p><a href="https://wa.me/6285774475000?text=Halo%2C%20saya%20mau%20order%20Bot%20WhatsApp%20dari%20Toko%20Richar">Order via WhatsApp</a></p></body></html>`;
http.createServer((req, res) => {
  if (req.url === '/health') { res.writeHead(200); return res.end('ok'); }
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(page);
}).listen(PORT, '0.0.0.0', () => console.log('HTTP listening on ' + PORT));


const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');

const MENU = `Halo kak, selamat datang di Toko Richar 🙏
Mau order yang mana kak?
1. Bot Basic - 20rb / bulan
2. Bot Pro - 50rb / bulan
3. Bot VIP - 100rb / bulan
Ketik angka 1 / 2 / 3 ya kak`;
const PAKET = { '1': 'Bot Basic - 20rb / bulan', '2': 'Bot Pro - 50rb / bulan', '3': 'Bot VIP - 100rb / bulan' };
const DONE = 'Siap kak, orderan kakak dicatat. Tunggu ya, admin kami akan hubungi kakak sebentar lagi 🙏';
const pilihan = new Map();

const client = new Client({
  authStrategy: new LocalAuth({ dataPath: process.env.SESSION_DIR || 'session' }),
  puppeteer: {
    executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || undefined,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--disable-gpu'],
  },
});

client.on('qr', (qr) => { console.log('Scan QR ini di WhatsApp > Perangkat tertaut (nomor 6285774475000):'); qrcode.generate(qr, { small: true }); });
client.on('ready', () => console.log('BOT RICHAR ONLINE!'));
client.on('auth_failure', (m) => { console.error('Auth gagal:', m); process.exit(1); });
client.on('disconnected', (r) => { console.error('Terputus:', r); process.exit(1); });

client.on('message', async (msg) => {
  if (msg.fromMe || msg.isStatus || !msg.from.endsWith('@c.us')) return;
  const cmd = (msg.body || '').trim().toLowerCase();
  if (PAKET[cmd]) {
    pilihan.set(msg.from, cmd);
    return msg.reply(`Kakak pilih ${PAKET[cmd]}. Mau lanjut order kak? Ketik YA`);
  }
  if (cmd === 'ya' && pilihan.has(msg.from)) {
    pilihan.delete(msg.from);
    console.log('ORDER dari', msg.from);
    return msg.reply(DONE);
  }
  return client.sendMessage(msg.from, MENU);
});

client.initialize();

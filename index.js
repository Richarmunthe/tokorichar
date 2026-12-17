const http = require('http');
const QRCode = require('qrcode');
let lastQR = null, botReady = false;

const PORT = process.env.PORT || 8080;
const page = `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Toko Richar - Bot WhatsApp</title>
<style>body{font-family:system-ui,sans-serif;max-width:640px;margin:40px auto;padding:0 16px;color:#222}li{margin:6px 0}</style></head><body>
<h1>Toko Richar</h1><p>Bot WhatsApp siap pakai.</p><h2>Daftar Harga</h2><ul><li>Bot Basic - 20rb / bulan</li><li>Bot Pro - 50rb / bulan</li><li>Bot VIP - 100rb / bulan</li></ul>
<p><a href="https://wa.me/6285774475000?text=Halo%2C%20saya%20mau%20order%20Bot%20WhatsApp%20dari%20Toko%20Richar">Order via WhatsApp</a></p></body></html>`;
http.createServer((req, res) => {
  const path = req.url.split('?')[0];
  if (path === '/qr.png') {
    if (!lastQR) { res.writeHead(404, { 'Content-Type': 'text/plain' }); return res.end('QR belum siap'); }
    return QRCode.toBuffer(lastQR, { type: 'png', width: 400, margin: 2 })
      .then((buf) => { res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'no-store' }); res.end(buf); })
      .catch(() => { res.writeHead(500); res.end('gagal membuat QR'); });
  }
  if (path === '/qr') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    const head = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>QR WhatsApp</title><body style="font-family:system-ui,sans-serif;text-align:center;padding:24px">';
    if (!lastQR) return res.end(head + '<meta http-equiv="refresh" content="5"><p>' + (botReady ? 'Bot sudah online, tidak perlu scan.' : 'QR belum siap, tunggu sebentar...') + '</p>');
    return res.end(head + '<meta http-equiv="refresh" content="20"><h3>Scan di WhatsApp &gt; Perangkat tertaut</h3><img src="/qr.png?t=' + Date.now() + '" width="320" height="320" alt="QR WhatsApp">');
  }
  if (req.url === '/health') { res.writeHead(200); return res.end('ok'); }
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(page);
}).listen(PORT, '0.0.0.0', () => console.log('HTTP listening on ' + PORT));



const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');

process.on('unhandledRejection', (e) => console.error('unhandledRejection:', e));
process.on('uncaughtException', (e) => console.error('uncaughtException:', e));

const MENU = `Halo kak, mau cari yang mana? Santai aja tanya-tanya dulu boleh kok 😊
1. Bot Basic - 20rb / bulan
2. Bot Pro - 50rb / bulan
3. Bot VIP - 100rb / bulan
Tinggal ketik angka 1 / 2 / 3 ya kak, atau tanya apa aja dulu juga gapapa`;
const PAKET = { '1': 'Bot Basic - 20rb / bulan', '2': 'Bot Pro - 50rb / bulan', '3': 'Bot VIP - 100rb / bulan' };
const DONE = 'Siap kak, makasih ya! Orderannya udah gue catat, admin bakal hubungin kakak bentar lagi 🙌';
const pilihan = new Map();

let client = null, restarting = false, failCount = 0, initTimer = null;

function cleanLocks(dir) {
  const fs = require('fs'), path = require('path');
  (function walk(d, depth) {
    let es = []; try { es = fs.readdirSync(d, { withFileTypes: true }); } catch (e) { return; }
    for (const e of es) {
      const p = path.join(d, e.name);
      if (/^Singleton(Lock|Cookie|Socket)$/.test(e.name)) { try { fs.unlinkSync(p); } catch (_) {} }
      else if (e.isDirectory() && depth < 3) walk(p, depth + 1);
    }
  })(dir, 0);
}

function start() {
  const dir = process.env.SESSION_DIR || 'session';
  // Setelah 3x gagal berturut-turut, anggap sesi korup: hapus supaya QR baru muncul
  if (failCount >= 3) {
    console.error('Gagal ' + failCount + 'x berturut-turut, hapus sesi lama agar QR baru muncul');
    try { require('fs').rmSync(dir, { recursive: true, force: true }); } catch (_) {}
    failCount = 0;
  }
  cleanLocks(dir);
  lastQR = null;
  const c = new Client({
    authStrategy: new LocalAuth({ dataPath: dir }),
    authTimeoutMs: 120000,
    webVersionCache: { type: 'remote', remotePath: 'https://raw.githubusercontent.com/wppconnect-team/wa-version/main/html/{version}.html' },
    puppeteer: {
      headless: true,
      protocolTimeout: 240000,
      timeout: 120000,
      executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || undefined,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--no-zygote', '--disable-extensions', '--disable-background-networking', '--mute-audio'],
    },
  });
  client = c;
  const stale = () => client !== c;
  c.on('qr', (qr) => { if (stale()) return; failCount = 0; lastQR = qr; console.log('Scan QR ini (atau buka /qr di web), nomor 6285774475000:'); qrcode.generate(qr, { small: true }); });
  c.on('authenticated', () => { if (!stale()) failCount = 0; });
  c.on('ready', () => { if (stale()) return; botReady = true; lastQR = null; failCount = 0; clearTimeout(initTimer); console.log('BOT RICHAR ONLINE!'); });
  c.on('auth_failure', (m) => { if (stale()) return; console.error('Auth gagal:', m); failCount++; restart(); });
  c.on('disconnected', (r) => { if (stale()) return; console.error('Terputus:', r); restart(); });
  c.on('message', onMessage);
  clearTimeout(initTimer);
  initTimer = setTimeout(() => { if (stale() || botReady) return; console.error('Init melewati 4 menit, restart'); failCount++; restart(); }, 240000);
  // jalan di background, tidak memblok server HTTP
  setImmediate(() => {
    c.initialize().catch((e) => { if (stale()) return; console.error('Init bot gagal:', e && e.message); failCount++; restart(); });
  });
}

function restart() {
  if (restarting) return;
  restarting = true; botReady = false; lastQR = null;
  clearTimeout(initTimer);
  const old = client; client = null;
  Promise.race([
    Promise.resolve().then(() => old && old.destroy()).catch(() => {}),
    new Promise((r) => setTimeout(r, 20000)),
  ]).finally(() => {
    setTimeout(() => { restarting = false; start(); }, 10000);
  });
}

async function onMessage(msg) {
  try {
    if (msg.fromMe || msg.isStatus || !msg.from.endsWith('@c.us')) return;
    const cmd = (msg.body || '').trim().toLowerCase();
    if (PAKET[cmd]) {
      pilihan.set(msg.from, cmd);
      return await msg.reply(`Boleh banget kak, ${PAKET[cmd]} ya! Harganya segitu, tenang aja gak harus langsung beli kok. Kalau udah mantap, ketik YA, gue bantu prosesin sekarang 😊`);
    }
    if (cmd === 'ya' && pilihan.has(msg.from)) {
      pilihan.delete(msg.from);
      console.log('ORDER dari', msg.from);
      return await msg.reply(DONE);
    }
    return await client.sendMessage(msg.from, MENU);
  } catch (e) { console.error('Gagal balas:', e && e.message); }
}

start();

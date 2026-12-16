const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys');
const pino = require('pino');

async function start() {
  const { state, saveCreds } = await useMultiFileAuthState('session');
  const sock = makeWASocket({ logger: pino({ level: 'silent' }), auth: state, printQRInTerminal: true });
  sock.ev.on('creds.update', saveCreds);
  sock.ev.on('connection.update', (u) => {
    if (u.connection === 'open') console.log('BOT RICHAR ONLINE!');
  });

  sock.ev.on('messages.upsert', async (m) => {
    const msg = m.messages[0];
    if (!msg.message || msg.key.fromMe) return;
    const from = msg.key.remoteJid;
    const text = msg.message.conversation || msg.message.extendedTextMessage?.text || '';
    const cmd = text.toLowerCase().trim();

    if (cmd === '!menu' || cmd === 'menu' || cmd === 'hi' || cmd === 'halo') {
      await sock.sendMessage(from, { text: `*BOT RICHAR - TOKO BOT*\n\n!menu - Lihat menu\n!harga - Daftar harga\n!stok - Cek stok\n!order - Cara order\n\nKirim foto + caption !stiker buat jadi stiker!` });
    }
    if (cmd === '!harga') {
      await sock.sendMessage(from, { text: `*DAFTAR HARGA BOT*\n\nBot Basic - 20rb / bulan\nBot Pro - 50rb / bulan\nBot VIP - 100rb / bulan\n\nOrder: ketik !order` });
    }
    if (cmd === '!stok') {
      await sock.sendMessage(from, { text: `*STOK READY!*\n\nBot Basic: READY\nBot Pro: READY\nBot VIP: READY` });
    }
    if (cmd === '!order') {
      await sock.sendMessage(from, { text: `*CARA ORDER*\n\n1. Pilih paket (!harga)\n2. Chat admin\n3. Transfer & bot langsung aktif\n\nAdmin: wa.me/6281234567890` });
    }
    // Stiker
    if (msg.message.imageMessage && text.toLowerCase().includes('!stiker')) {
      await sock.sendMessage(from, { text: 'Foto diterima! Fitur stiker aktif di versi Pro ya bos!' });
    }
  });
}
start();

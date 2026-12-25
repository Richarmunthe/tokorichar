const { default: makeWASocket, useMultiFileAuthState } = require('@whiskeysockets/baileys');
const pino = require('pino');

async function start() {
  const { state, saveCreds } = await useMultiFileAuthState('auth');
  const sock = makeWASocket({ auth: state, logger: pino({ level: 'silent' }), printQRInTerminal: true, browser: ['Toko Richar', 'Chrome', '1.0'] });
  sock.ev.on('creds.update', saveCreds);
  sock.ev.on('connection.update', (u) => {
    if (u.connection === 'open') console.log('BOT RICHAR ONLINE!');
    if (u.connection === 'close') start();
  });
  sock.ev.on('messages.upsert', async ({ messages }) => {
    const m = messages[0];
    if (!m.message || m.key.fromMe) return;
    const text = (m.message.conversation || m.message.extendedTextMessage?.text || '').toLowerCase();
    if (text.includes('halo')) {
      await sock.sendMessage(m.key.remoteJid, { text: 'Halo Bos! Selamat datang di Toko Richar 🙏\n\nHarga Bot WA:\n- Basic 20rb / bulan\n- Pro 50rb / bulan\n- VIP 100rb / bulan\n\nMau yang mana Bos?' });
    }
  });
}
start();

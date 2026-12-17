const { default: makeWASocket, useMultiFileAuthState } = require('@whiskeysockets/baileys');
const express = require('express');
const app = express();
let pairingCode = '';
let sock;

async function start() {
  const { state, saveCreds } = await useMultiFileAuthState('auth');
  sock = makeWASocket({ auth: state, printQRInTerminal: false });
  sock.ev.on('creds.update', saveCreds);
  
  if (!state.creds.registered) {
    const phone = '6285372447508';
    setTimeout(async () => {
      pairingCode = await sock.requestPairingCode(phone);
      console.log('KODE 8 ANGKA LU:', pairingCode);
    }, 3000);
  }
  sock.ev.on('connection.update', (u) => {
    if (u.connection === 'open') console.log('BOT UDAH NYAMBUNG');
  });
}
start();

app.get('/', (req, res) => res.send('Bot jalan. Kode: ' + pairingCode));
app.get('/kode', (req, res) => res.send(pairingCode || 'Belum muncul, tunggu 5 detik terus refresh'));
app.listen(process.env.PORT || 3000);

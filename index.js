const http = require('http');
const QRCode = require('qrcode');
let lastQR = null, botReady = false, pairingCode = null;
const PORT = process.env.PORT || 8080;
const PAIRING_NUMBER = '62853724475008';
const page = '<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Toko Richar</title><style>body{font-family:system-ui,sans-serif;padding:20px;text-align:center}h1{font-size:22px}a{display:inline-block;margin:8px 0;background:#25D366;color:#fff;padding:12px 20px;border-radius:999px;text-decoration:none;font-weight:700}.card{border:1px solid #eee;border-radius:16px;padding:16px;max-width:480px;margin:16px auto}.big{font-size:42px;letter-spacing:8px;font-weight:800}</style></head><body><h1>Toko Richar</h1><p>Bot WhatsApp siap pakai</p><p><a href="https://wa.me/6285774475000?text=Halo%20Toko%20Richar">Chat Admin via WhatsApp</a></p><div class="card"><p><b>Cara 1 - Kode (paling gampang)</b></p><p>Buka <b>/pair</b> untuk liat kode 8 angka, lalu di WhatsApp: Perangkat Tertaut > Tautkan Perangkat > Tautkan dengan nomor telepon saja > masukin kode.</p><p><a href="/pair">Lihat Kode Pairing</a></p></div><div class="card"><p><b>Cara 2 - QR</b></p><p><a href="/qr">Lihat QR</a></p></div></body></html>';
http.createServer((req, res) => {
  const path = req.url.split('?')[0];
  if (path === '/qr.png') {
    if (!lastQR) { res.writeHead(404, {'Content-Type':'text/plain'}); return res.end('QR belum tersedia'); }
    return QRCode.toBuffer(lastQR, {type:'png', width:600, margin:1}).then((buf)=>{res.writeHead(200,{'Content-Type':'image/png'});res.end(buf)}).catch(()=>{res.writeHead(500);res.end('error')});
  }
  if (path === '/qr') {
    if (botReady) { res.writeHead(200,{'Content-Type':'text/html'}); return res.end('<h2 style="font-family:system-ui;text-align:center">Bot sudah terhubung! Tidak perlu scan lagi.</h2>'); }
    if (!lastQR) { res.writeHead(200,{'Content-Type':'text/html'}); return res.end('<h2 style="font-family:system-ui;text-align:center">QR belum tersedia, tunggu 10 detik lalu refresh...</h2>'); }
    res.writeHead(200,{'Content-Type':'text/html'}); return res.end('<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>QR Toko Richar</title><style>body{font-family:system-ui;text-align:center;padding:20px}img{width:min(320px,90vw)}</style></head><body><h2>Scan QR ini secepatnya</h2><p>QR hanya hidup 60 detik. Jangan screenshot.</p><img src="/qr.png"><p><a href="/qr">Refresh QR</a></p></body></html>');
  }
  if (path === '/pair') {
    if (botReady) { res.writeHead(200,{'Content-Type':'text/html'}); return res.end('<h2 style="font-family:system-ui;text-align:center">Bot sudah terhubung!</h2>'); }
    if (!pairingCode) { res.writeHead(200,{'Content-Type':'text/html'}); return res.end('<h2 style="font-family:system-ui;text-align:center">Kode belum tersedia, tunggu 10 detik lalu refresh...</h2><p style="text-align:center"><a href="/pair">Refresh</a></p>'); }
    res.writeHead(200,{'Content-Type':'text/html'}); return res.end('<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>Kode Pairing</title><style>body{font-family:system-ui;text-align:center;padding:20px}.big{font-size:42px;letter-spacing:8px;font-weight:800}</style></head><body><h2>Masukin kode ini di WhatsApp lu</h2><p>WhatsApp > Perangkat Tertaut > Tautkan Perangkat > Tautkan dengan nomor telepon saja</p><div class="big">'+pairingCode+'</div><p>Nomor: '+PAIRING_NUMBER+'</p><p><a href="/pair">Refresh</a></p></body></html>');
  }
  res.writeHead(200,{'Content-Type':'text/html'}); res.end(page);
}).listen(PORT, ()=>console.log('Server jalan di port '+PORT));
const { Client, LocalAuth } = require('whatsapp-web.js');
let client = null, failCount = 0;
function startClient(){
  client = new Client({ authStrategy: new LocalAuth(), puppeteer: { headless:true, args:['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage','--disable-gpu'] } });
  client.on('qr', (qr)=>{ lastQR = qr; console.log('QR baru diterima'); });
  client.on('ready', ()=>{ botReady = true; console.log('Bot siap!'); });
  client.on('auth_failure', (msg)=>{ console.log('Auth gagal:',msg); failCount++; if(failCount>=3){ try{require('child_process').execSync('rm -rf .wwebjs_auth');}catch(e){} failCount=0; } setTimeout(()=>{ try{client.destroy()}catch(e){} startClient(); },5000); });
  client.on('disconnected', (reason)=>{ botReady=false; console.log('Terputus:',reason); setTimeout(startClient,5000); });
  client.on('message', async (msg)=>{
    try{
      const text = (msg.body||'').trim().toLowerCase();
      const from = msg.from;
      if(from.endsWith('@g.us')) return;
      if(text==='halo'||text==='hi'||text==='hello'||text==='p'){ await msg.reply('Halo! Selamat datang di Toko Richar. Ketik *MENU* untuk lihat daftar barang.'); return; }
      if(text==='menu'){ await msg.reply('*MENU TOKO RICHAR*\n1. Barang 1 - Rp -\n2. Barang 2 - Rp -\n\nKetik nama barang untuk tanya harga.'); return; }
    }catch(e){ console.log('Error pesan:',e.message); }
  });
  client.initialize().then(async ()=>{
    try{
      if(!botReady){
        pairingCode = await client.requestPairingCode(PAIRING_NUMBER);
        console.log('Pairing code:',pairingCode);
      }
    }catch(e){ console.log('Gagal minta kode pairing:',e.message); }
  }).catch(e=>console.log('Init error:',e.message));
}
startClient();

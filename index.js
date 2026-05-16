require('dotenv').config();
const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode');
const fs = require('fs');
const path = require('path');
const { handleCommand } = require('./commands');
const { startScheduler } = require('./scheduler');

// Directorios necesarios
const storageDir = path.join(__dirname, 'storage');
if (!fs.existsSync(storageDir)) fs.mkdirSync(storageDir, { recursive: true });

const calendarPath = path.join(storageDir, 'calendar.json');
if (!fs.existsSync(calendarPath)) fs.writeFileSync(calendarPath, JSON.stringify({}, null, 2));

// Cliente de WhatsApp con persistencia de sesión
const client = new Client({
  authStrategy: new LocalAuth({
    dataPath: path.join(__dirname, 'storage', '.wwebjs_auth'),
  }),
  puppeteer: {
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-accelerated-2d-canvas',
      '--no-first-run',
      '--no-zygote',
      '--single-process',
      '--disable-gpu',
    ],
  },
});

// QR: guardar como imagen para poder escanearlo desde servidor remoto
client.on('qr', async (qr) => {
  console.log('\n[BOT] Nuevo QR recibido. Generando imagen...');
  try {
    const qrImagePath = path.join(__dirname, 'qr.png');
    await qrcode.toFile(qrImagePath, qr, { width: 400, margin: 2 });
    console.log(`[BOT] QR guardado en: ${qrImagePath}`);
    console.log('[BOT] Descargá el archivo qr.png con SCP y escanéalo con WhatsApp.');
    console.log('      Comando: scp usuario@ip-servidor:~/whatsapp-bot/qr.png ./qr.png');
  } catch (err) {
    console.error('[BOT] Error generando QR:', err);
  }
});

client.on('authenticated', () => {
  console.log('[BOT] Sesión autenticada correctamente.');
  // Borrar QR si existe (ya no se necesita)
  const qrImagePath = path.join(__dirname, 'qr.png');
  if (fs.existsSync(qrImagePath)) fs.unlinkSync(qrImagePath);
});

client.on('auth_failure', (msg) => {
  console.error('[BOT] Error de autenticación:', msg);
  console.error('[BOT] Borrá la carpeta storage/.wwebjs_auth y reiniciá para generar nuevo QR.');
  process.exit(1);
});

client.on('ready', () => {
  console.log('[BOT] ¡Cliente listo y conectado a WhatsApp!');
  // Iniciar el scheduler de recordatorios
  startScheduler(client);
});

client.on('disconnected', (reason) => {
  console.warn('[BOT] Cliente desconectado:', reason);
  console.warn('[BOT] Intentando reconectar en 10 segundos...');
  setTimeout(() => {
    client.initialize().catch((err) => {
      console.error('[BOT] Error al reconectar:', err);
      process.exit(1);
    });
  }, 10000);
});

// Manejo de mensajes entrantes
client.on('message', async (message) => {
  const body = message.body.trim();

  // Solo procesar comandos que empiecen con "/"
  if (!body.startsWith('/')) return;

  const chatId = message.from;
  const chat = await message.getChat();

  console.log(`[CMD] ${chatId} → ${body}`);

  try {
    const response = await handleCommand(body, chatId);
    if (response) {
      await chat.sendMessage(response);
    }
  } catch (err) {
    console.error('[BOT] Error procesando comando:', err);
    await chat.sendMessage('❌ Ocurrió un error procesando tu comando. Revisá la consola.');
  }
});

// Errores no capturados
process.on('unhandledRejection', (reason) => {
  console.error('[BOT] Promesa rechazada no manejada:', reason);
});

process.on('uncaughtException', (err) => {
  console.error('[BOT] Excepción no capturada:', err);
});

// Inicializar cliente
console.log('[BOT] Iniciando bot de WhatsApp...');
client.initialize().catch((err) => {
  console.error('[BOT] Error crítico al inicializar:', err);
  process.exit(1);
});

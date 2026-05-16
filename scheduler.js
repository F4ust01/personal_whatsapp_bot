const cron = require('node-cron');
const fs = require('fs');
const path = require('path');
const { getTodayString, formatDateDisplay } = require('./utils/date');

const calendarPath = path.join(__dirname, 'storage', 'calendar.json');

/**
 * Lee el calendario desde disco de forma segura.
 * @returns {Object}
 */
function readCalendar() {
  try {
    const raw = fs.readFileSync(calendarPath, 'utf8');
    return JSON.parse(raw);
  } catch (err) {
    console.error('[SCHEDULER] Error leyendo calendar.json:', err);
    return {};
  }
}

/**
 * Inicia el cron job que envía recordatorios diarios a las 08:00.
 * @param {import('whatsapp-web.js').Client} client - Cliente de WhatsApp listo
 */
function startScheduler(client) {
  const chatId = process.env.CHAT_ID;

  if (!chatId) {
    console.warn('[SCHEDULER] ⚠️  CHAT_ID no definido en .env. Los recordatorios automáticos están desactivados.');
    console.warn('[SCHEDULER]    Usá /id en WhatsApp para obtener tu chatId y agregalo al .env');
    return;
  }

  console.log(`[SCHEDULER] Recordatorios activados → enviando a ${chatId} todos los días a las 08:00`);

  // Zona horaria configurable vía .env (default: America/Argentina/Buenos_Aires)
  const timezone = process.env.TIMEZONE || 'America/Argentina/Buenos_Aires';

  // Cron: todos los días a las 08:00
  cron.schedule(
    '0 8 * * *',
    async () => {
      const today = getTodayString();
      const displayDate = formatDateDisplay(today);
      const calendar = readCalendar();

      console.log(`[SCHEDULER] Verificando eventos para hoy: ${today}`);

      if (calendar[today]) {
        const message = `🔔 *Recordatorio* — ${displayDate}\n📌 ${calendar[today]}`;
        try {
          await client.sendMessage(chatId, message);
          console.log(`[SCHEDULER] Recordatorio enviado: "${calendar[today]}"`);
        } catch (err) {
          console.error('[SCHEDULER] Error enviando recordatorio:', err);
        }
      } else {
        console.log('[SCHEDULER] Sin eventos para hoy. No se envía recordatorio.');
      }
    },
    { timezone }
  );

  console.log(`[SCHEDULER] Zona horaria: ${timezone}`);
}

module.exports = { startScheduler };

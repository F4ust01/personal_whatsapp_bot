const cron = require('node-cron');
const fs = require('fs');
const path = require('path');
const { getTodayString, formatDateDisplay } = require('./utils/date');

const calendarPath = path.join(__dirname, 'storage', 'calendar.json');

/**
 * Lee el calendario completo desde disco.
 * Estructura: { chatId: { "YYYY-MM-DD": "texto" } }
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
 * Inicia el cron job que envía recordatorios a las 08:00.
 * Itera sobre TODOS los chats registrados en calendar.json
 * y envía un recordatorio a cada uno que tenga evento hoy.
 * @param {import('whatsapp-web.js').Client} client
 */
function startScheduler(client) {
  const timezone = process.env.TIMEZONE || 'America/Argentina/Buenos_Aires';

  console.log(`[SCHEDULER] Recordatorios activados — todos los días a las 08:00 (${timezone})`);
  console.log('[SCHEDULER] Se enviará a cada chat que tenga evento agendado para el día.');

  cron.schedule(
    '0 8 * * *',
    async () => {
      const today = getTodayString();
      const displayDate = formatDateDisplay(today);
      const calendar = readCalendar();
      const chatIds = Object.keys(calendar);

      if (chatIds.length === 0) {
        console.log('[SCHEDULER] No hay chats registrados en calendar.json. Nada que enviar.');
        return;
      }

      console.log(`[SCHEDULER] Verificando eventos para hoy (${today}) en ${chatIds.length} chat(s)...`);

      let sent = 0;
      let skipped = 0;

      for (const chatId of chatIds) {
        const chatEvents = calendar[chatId];
        if (!chatEvents || !chatEvents[today]) {
          skipped++;
          continue;
        }

        const eventText = chatEvents[today];
        const message = `🔔 *Recordatorio* — ${displayDate}\n📌 ${eventText}`;

        try {
          await client.sendMessage(chatId, message);
          console.log(`[SCHEDULER] ✓ Enviado a ${chatId}: "${eventText}"`);
          sent++;
        } catch (err) {
          console.error(`[SCHEDULER] ✗ Error enviando a ${chatId}:`, err.message || err);
        }

        // Pequeña pausa entre mensajes para no saturar la conexión
        await new Promise((resolve) => setTimeout(resolve, 1500));
      }

      console.log(`[SCHEDULER] Listo — ${sent} recordatorio(s) enviado(s), ${skipped} chat(s) sin evento hoy.`);
    },
    { timezone }
  );
}

module.exports = { startScheduler };
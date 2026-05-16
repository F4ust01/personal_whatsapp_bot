const fs = require('fs');
const path = require('path');
const { getTodayString, getTomorrowString, parseDate, formatDateDisplay } = require('./utils/date');

const calendarPath = path.join(__dirname, 'storage', 'calendar.json');

/**
 * Lee el calendario desde disco.
 * @returns {Object} Objeto con fechas como keys y eventos como valores.
 */
function readCalendar() {
  try {
    const raw = fs.readFileSync(calendarPath, 'utf8');
    return JSON.parse(raw);
  } catch (err) {
    console.error('[COMMANDS] Error leyendo calendar.json:', err);
    return {};
  }
}

/**
 * Escribe el calendario en disco.
 * @param {Object} data
 */
function writeCalendar(data) {
  try {
    fs.writeFileSync(calendarPath, JSON.stringify(data, null, 2), 'utf8');
  } catch (err) {
    console.error('[COMMANDS] Error escribiendo calendar.json:', err);
    throw err;
  }
}

/**
 * Maneja un comando recibido y retorna la respuesta como string.
 * @param {string} body - Texto completo del mensaje (empieza con "/")
 * @param {string} chatId - ID del chat donde se envió el mensaje
 * @returns {Promise<string>} Respuesta a enviar
 */
async function handleCommand(body, chatId) {
  // Separar el comando de los argumentos
  const parts = body.trim().split(/\s+/);
  const command = parts[0].toLowerCase();
  const args = parts.slice(1);

  switch (command) {

    // ─────────────────────────────
    // /ping → responde "Servidor activo"
    // ─────────────────────────────
    case '/ping': {
      return '✅ Servidor activo';
    }

    // ─────────────────────────────
    // /id → devuelve el chatId actual
    // ─────────────────────────────
    case '/id': {
      return `🆔 Chat ID: \`${chatId}\``;
    }

    // ─────────────────────────────
    // /agendar YYYY-MM-DD texto
    // ─────────────────────────────
    case '/agendar': {
      if (args.length < 2) {
        return '⚠️ Uso correcto: `/agendar YYYY-MM-DD descripción del evento`\nEjemplo: `/agendar 2025-07-04 Reunión con el equipo`';
      }

      const dateStr = args[0];
      const eventText = args.slice(1).join(' ');

      if (!parseDate(dateStr)) {
        return `⚠️ Fecha inválida: \`${dateStr}\`\nUsá el formato YYYY-MM-DD (ej: 2025-07-04)`;
      }

      const calendar = readCalendar();
      const isUpdate = Boolean(calendar[dateStr]);
      calendar[dateStr] = eventText;
      writeCalendar(calendar);

      const label = isUpdate ? 'actualizado' : 'guardado';
      const displayDate = formatDateDisplay(dateStr);
      return `📅 Evento ${label} para el *${displayDate}*:\n_${eventText}_`;
    }

    // ─────────────────────────────
    // /eventos hoy | mañana | YYYY-MM-DD
    // ─────────────────────────────
    case '/eventos': {
      if (args.length === 0) {
        return '⚠️ Uso correcto:\n`/eventos hoy`\n`/eventos mañana`\n`/eventos YYYY-MM-DD`';
      }

      let targetDate;
      const query = args.join(' ').toLowerCase().trim();

      if (query === 'hoy') {
        targetDate = getTodayString();
      } else if (query === 'mañana' || query === 'manana') {
        targetDate = getTomorrowString();
      } else {
        // Intentar parsear como fecha YYYY-MM-DD
        if (!parseDate(args[0])) {
          return `⚠️ No entendí la fecha: \`${args[0]}\`\nUsá: \`hoy\`, \`mañana\` o formato \`YYYY-MM-DD\``;
        }
        targetDate = args[0];
      }

      const calendar = readCalendar();
      const displayDate = formatDateDisplay(targetDate);

      if (calendar[targetDate]) {
        return `📅 *${displayDate}*\n➡️ ${calendar[targetDate]}`;
      } else {
        return `📅 *${displayDate}*\n_(Sin eventos agendados)_`;
      }
    }

    // ─────────────────────────────
    // /help → lista todos los comandos
    // ─────────────────────────────
    case '/help': {
      return (
        '📋 *Comandos disponibles:*\n\n' +
        '• `/ping` → Verificar que el servidor está activo\n' +
        '• `/id` → Ver el Chat ID de esta conversación\n' +
        '• `/agendar YYYY-MM-DD texto` → Guardar un evento\n' +
        '  _Ej: `/agendar 2025-07-04 Reunión`_\n' +
        '• `/eventos hoy` → Ver evento de hoy\n' +
        '• `/eventos mañana` → Ver evento de mañana\n' +
        '• `/eventos YYYY-MM-DD` → Ver evento de cualquier fecha\n' +
        '• `/help` → Mostrar esta ayuda\n\n' +
        '💡 _Los recordatorios se envían automáticamente a las 08:00 si hay evento del día._'
      );
    }

    // ─────────────────────────────
    // Comando no reconocido
    // ─────────────────────────────
    default: {
      return `❓ Comando no reconocido: \`${command}\`\nEscribí \`/help\` para ver los comandos disponibles.`;
    }
  }
}

module.exports = { handleCommand };

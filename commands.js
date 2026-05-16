const fs = require('fs');
const path = require('path');
const { getTodayString, getTomorrowString, parseDate, formatDateDisplay } = require('./utils/date');

const calendarPath = path.join(__dirname, 'storage', 'calendar.json');

/**
 * Lee el calendario completo desde disco.
 * Estructura: { chatId: { "YYYY-MM-DD": "texto del evento" } }
 * @returns {Object}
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
 * Escribe el calendario completo en disco.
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
 * Devuelve el sub-calendario de un chat específico (lectura).
 * @param {Object} calendar - Calendario completo
 * @param {string} chatId
 * @returns {Object} - { "YYYY-MM-DD": "texto" }
 */
function getChatCalendar(calendar, chatId) {
  return calendar[chatId] || {};
}

/**
 * Maneja un comando recibido y retorna la respuesta como string.
 * @param {string} body   - Texto completo del mensaje (empieza con "/")
 * @param {string} chatId - ID del chat donde se envió el mensaje
 * @returns {Promise<string>}
 */
async function handleCommand(body, chatId) {
  const parts = body.trim().split(/\s+/);
  const command = parts[0].toLowerCase();
  const args = parts.slice(1);

  switch (command) {

    // ── /ping ──────────────────────────────────────────────────────────────
    case '/ping': {
      return '✅ Servidor activo';
    }

    // ── /id ────────────────────────────────────────────────────────────────
    case '/id': {
      return `🆔 Chat ID: \`${chatId}\``;
    }

    // ── /agendar YYYY-MM-DD texto ──────────────────────────────────────────
    case '/agendar': {
      if (args.length < 2) {
        return (
          '⚠️ Uso correcto: `/agendar YYYY-MM-DD descripción`\n' +
          'Ejemplo: `/agendar 2025-07-04 Reunión con el equipo`'
        );
      }

      const dateStr = args[0];
      const eventText = args.slice(1).join(' ');

      if (!parseDate(dateStr)) {
        return `⚠️ Fecha inválida: \`${dateStr}\`\nUsá el formato YYYY-MM-DD (ej: 2025-07-04)`;
      }

      const calendar = readCalendar();
      if (!calendar[chatId]) calendar[chatId] = {};

      const isUpdate = Boolean(calendar[chatId][dateStr]);
      calendar[chatId][dateStr] = eventText;
      writeCalendar(calendar);

      const label = isUpdate ? 'actualizado' : 'guardado';
      return `📅 Evento ${label} para el *${formatDateDisplay(dateStr)}*:\n_${eventText}_`;
    }

    // ── /borrar YYYY-MM-DD ─────────────────────────────────────────────────
    case '/borrar': {
      if (args.length === 0) {
        return '⚠️ Uso correcto: `/borrar YYYY-MM-DD`\nEjemplo: `/borrar 2025-07-04`';
      }

      const dateStr = args[0];
      if (!parseDate(dateStr)) {
        return `⚠️ Fecha inválida: \`${dateStr}\`\nUsá el formato YYYY-MM-DD`;
      }

      const calendar = readCalendar();
      const chatCal = getChatCalendar(calendar, chatId);

      if (!chatCal[dateStr]) {
        return `📅 No hay evento agendado para \`${dateStr}\` en este chat.`;
      }

      const removedText = chatCal[dateStr];
      delete calendar[chatId][dateStr];
      writeCalendar(calendar);

      return `🗑️ Evento eliminado del *${formatDateDisplay(dateStr)}*:\n_${removedText}_`;
    }

    // ── /eventos hoy | mañana | YYYY-MM-DD | mes YYYY-MM ──────────────────
    case '/eventos': {
      if (args.length === 0) {
        return (
          '⚠️ Uso correcto:\n' +
          '`/eventos hoy`\n' +
          '`/eventos mañana`\n' +
          '`/eventos YYYY-MM-DD`\n' +
          '`/eventos mes YYYY-MM`'
        );
      }

      const calendar = readCalendar();
      const chatCal = getChatCalendar(calendar, chatId);
      const query = args.join(' ').toLowerCase().trim();

      // /eventos mes YYYY-MM
      if (args[0].toLowerCase() === 'mes') {
        const monthStr = args[1];
        if (!monthStr || !/^\d{4}-\d{2}$/.test(monthStr)) {
          return '⚠️ Uso: `/eventos mes YYYY-MM`\nEjemplo: `/eventos mes 2025-07`';
        }

        const monthEvents = Object.entries(chatCal)
          .filter(([date]) => date.startsWith(monthStr))
          .sort(([a], [b]) => a.localeCompare(b));

        if (monthEvents.length === 0) {
          return `📅 Sin eventos para *${monthStr}* en este chat.`;
        }

        const lines = monthEvents.map(
          ([date, text]) => `• *${formatDateDisplay(date)}*\n  ↳ ${text}`
        );
        return `📅 *Eventos de ${monthStr}:*\n\n${lines.join('\n\n')}`;
      }

      // /eventos hoy | mañana | YYYY-MM-DD
      let targetDate;
      if (query === 'hoy') {
        targetDate = getTodayString();
      } else if (query === 'mañana' || query === 'manana') {
        targetDate = getTomorrowString();
      } else {
        if (!parseDate(args[0])) {
          return `⚠️ No entendí la fecha: \`${args[0]}\`\nUsá: \`hoy\`, \`mañana\`, \`YYYY-MM-DD\` o \`mes YYYY-MM\``;
        }
        targetDate = args[0];
      }

      const displayDate = formatDateDisplay(targetDate);
      if (chatCal[targetDate]) {
        return `📅 *${displayDate}*\n➡️ ${chatCal[targetDate]}`;
      } else {
        return `📅 *${displayDate}*\n_(Sin eventos agendados en este chat)_`;
      }
    }

    // ── /miseventos → próximos eventos del chat ────────────────────────────
    case '/miseventos': {
      const calendar = readCalendar();
      const chatCal = getChatCalendar(calendar, chatId);
      const today = getTodayString();

      const upcoming = Object.entries(chatCal)
        .filter(([date]) => date >= today)
        .sort(([a], [b]) => a.localeCompare(b));

      if (upcoming.length === 0) {
        return '📅 No tenés eventos futuros agendados en este chat.';
      }

      const lines = upcoming.map(([date, text]) => {
        const marker = date === today ? ' ← *hoy*' : '';
        return `• *${formatDateDisplay(date)}*${marker}\n  ↳ ${text}`;
      });

      return `📅 *Tus próximos eventos (${upcoming.length}):*\n\n${lines.join('\n\n')}`;
    }

    // ── /help ──────────────────────────────────────────────────────────────
    case '/help': {
      return (
        '📋 *Comandos disponibles:*\n\n' +
        '`/ping` → Verificar que el servidor está activo\n' +
        '`/id` → Ver el Chat ID de esta conversación\n\n' +
        '*📅 Agenda:*\n' +
        '`/agendar YYYY-MM-DD texto` → Guardar un evento\n' +
        '`/borrar YYYY-MM-DD` → Eliminar un evento\n' +
        '`/eventos hoy` → Ver evento de hoy\n' +
        '`/eventos mañana` → Ver evento de mañana\n' +
        '`/eventos YYYY-MM-DD` → Ver evento de cualquier fecha\n' +
        '`/eventos mes YYYY-MM` → Todos los eventos de un mes\n' +
        '`/miseventos` → Todos tus próximos eventos\n' +
        '`/help` → Mostrar esta ayuda\n\n' +
        '💡 _Cada chat tiene su propia agenda independiente._\n' +
        '🔔 _Recordatorios automáticos a las 08:00 si hay evento del día._'
      );
    }

    // ── Comando desconocido ────────────────────────────────────────────────
    default: {
      return `❓ Comando no reconocido: \`${command}\`\nEscribí \`/help\` para ver los disponibles.`;
    }
  }
}

module.exports = { handleCommand };
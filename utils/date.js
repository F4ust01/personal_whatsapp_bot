/**
 * utils/date.js
 * Funciones de manejo de fechas para el bot de WhatsApp.
 * Todas las fechas se manejan en formato YYYY-MM-DD (string).
 */

const DAYS_ES = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MONTHS_ES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];

/**
 * Devuelve la fecha de hoy como string YYYY-MM-DD.
 * Usa la zona horaria local del servidor.
 * @returns {string}
 */
function getTodayString() {
  const now = new Date();
  return toDateString(now);
}

/**
 * Devuelve la fecha de mañana como string YYYY-MM-DD.
 * @returns {string}
 */
function getTomorrowString() {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  return toDateString(tomorrow);
}

/**
 * Convierte un objeto Date a string YYYY-MM-DD respetando hora local.
 * (No usar toISOString() porque convierte a UTC y puede cambiar el día.)
 * @param {Date} date
 * @returns {string}
 */
function toDateString(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Parsea un string YYYY-MM-DD y devuelve un objeto Date o null si es inválido.
 * @param {string} dateStr
 * @returns {Date|null}
 */
function parseDate(dateStr) {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;

  const [year, month, day] = dateStr.split('-').map(Number);

  // Validaciones básicas de rango
  if (month < 1 || month > 12) return null;
  if (day < 1 || day > 31) return null;

  // Crear fecha local (sin conversión UTC)
  const date = new Date(year, month - 1, day);

  // Verificar que el día no haya "desbordado" (ej: 31 de febrero)
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return date;
}

/**
 * Formatea una fecha YYYY-MM-DD como texto legible en español.
 * Ejemplo: "2025-07-04" → "viernes 4 de julio de 2025"
 * @param {string} dateStr
 * @returns {string}
 */
function formatDateDisplay(dateStr) {
  const date = parseDate(dateStr);
  if (!date) return dateStr;

  const dayName = DAYS_ES[date.getDay()];
  const dayNum = date.getDate();
  const monthName = MONTHS_ES[date.getMonth()];
  const year = date.getFullYear();

  return `${dayName} ${dayNum} de ${monthName} de ${year}`;
}

module.exports = {
  getTodayString,
  getTomorrowString,
  toDateString,
  parseDate,
  formatDateDisplay,
};

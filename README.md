# 🤖 WhatsApp Personal Bot

Bot personal de WhatsApp construido con `whatsapp-web.js`. Agenda eventos, consulta el calendario y envía recordatorios diarios automáticos a las 08:00.

---

## 📁 Estructura del proyecto

```
whatsapp-bot/
├── index.js              # Punto de entrada principal
├── commands.js           # Lógica de todos los comandos
├── scheduler.js          # Recordatorios diarios con node-cron
├── ecosystem.config.js   # Configuración de PM2
├── package.json
├── .env.example          # Plantilla de variables de entorno
├── .gitignore
├── utils/
│   └── date.js           # Funciones de manejo de fechas
└── storage/
    ├── calendar.json      # Eventos agendados (editable)
    └── .wwebjs_auth/      # Sesión de WhatsApp (auto-generada)
```

---

## 🚀 Comandos del bot

| Comando | Descripción |
|---|---|
| `/ping` | Responde "Servidor activo" |
| `/id` | Devuelve el chatId del chat actual |
| `/agendar YYYY-MM-DD texto` | Guarda o sobreescribe un evento |
| `/eventos hoy` | Muestra el evento de hoy |
| `/eventos mañana` | Muestra el evento de mañana |
| `/eventos YYYY-MM-DD` | Consulta cualquier fecha |
| `/help` | Lista todos los comandos |

---

## ☁️ Despliegue en Oracle Cloud (Ubuntu 22.04)

### 1. Crear instancia en Oracle Cloud

1. Entrá a [cloud.oracle.com](https://cloud.oracle.com) → **Compute → Instances → Create Instance**
2. Imagen: **Ubuntu 22.04**
3. Shape: `VM.Standard.E2.1.Micro` (Always Free) o mejor
4. Agregá tu clave SSH pública
5. En **Networking**: habilitá IP pública

### 2. Conectarte al servidor

```bash
ssh -i ~/.ssh/tu_clave ubuntu@IP-DEL-SERVIDOR
```

### 3. Instalar dependencias en el servidor

```bash
# Actualizar sistema
sudo apt update && sudo apt upgrade -y

# Instalar Node.js 20 LTS
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# Instalar dependencias de Chromium/Puppeteer
sudo apt install -y \
  gconf-service libasound2 libatk1.0-0 libc6 libcairo2 libcups2 \
  libdbus-1-3 libexpat1 libfontconfig1 libgcc1 libgconf-2-4 \
  libgdk-pixbuf2.0-0 libglib2.0-0 libgtk-3-0 libnspr4 libpango-1.0-0 \
  libpangocairo-1.0-0 libstdc++6 libx11-6 libx11-xcb1 libxcb1 \
  libxcomposite1 libxcursor1 libxdamage1 libxext6 libxfixes3 libxi6 \
  libxrandr2 libxrender1 libxss1 libxtst6 ca-certificates fonts-liberation \
  libappindicator1 libnss3 lsb-release xdg-utils wget chromium-browser

# Instalar PM2 (gestor de procesos, mantiene el bot corriendo 24/7)
sudo npm install -g pm2
```

### 4. Subir el proyecto al servidor

**Opción A — Desde tu máquina local con SCP:**
```bash
# Comprimir el proyecto (sin node_modules ni .env)
zip -r whatsapp-bot.zip whatsapp-bot/ -x "*/node_modules/*" -x "*/.env" -x "*/.wwebjs_auth/*"

# Subir al servidor
scp -i ~/.ssh/tu_clave whatsapp-bot.zip ubuntu@IP-DEL-SERVIDOR:~/
```

**Opción B — Desde GitHub:**
```bash
# En el servidor
git clone https://github.com/tu-usuario/whatsapp-bot.git
```

### 5. Configurar el proyecto

```bash
# En el servidor
cd ~/whatsapp-bot

# Si usaste SCP, descomprimir primero:
# unzip ~/whatsapp-bot.zip && cd whatsapp-bot

# Instalar dependencias de Node
npm install

# Crear el archivo .env
cp .env.example .env
nano .env
```

En el editor (`nano`), completá:
```
CHAT_ID=           # Lo obtenés después de escanear el QR (paso 6)
TIMEZONE=America/Argentina/Buenos_Aires
```
Guardá con `Ctrl+O`, `Enter`, `Ctrl+X`.

### 6. Escanear el QR (primera vez)

El bot genera el QR como imagen `qr.png` porque en un servidor remoto no podés ver la terminal con el QR ASCII.

```bash
# En el servidor, correlo manualmente la primera vez
node index.js
```

Verás en la consola:
```
[BOT] QR guardado en: /home/ubuntu/whatsapp-bot/qr.png
[BOT] Descargá el archivo qr.png con SCP y escanéalo con WhatsApp.
```

**En otra terminal de tu computadora**, descargá el QR:
```bash
scp -i ~/.ssh/tu_clave ubuntu@IP-DEL-SERVIDOR:~/whatsapp-bot/qr.png ~/Desktop/qr.png
```

Abrí `qr.png` en tu computadora y escaneálo desde WhatsApp:
- Abrí WhatsApp en tu teléfono
- Ve a **Dispositivos vinculados → Vincular dispositivo**
- Escaneá el código QR

Una vez escaneado, verás en la consola del servidor:
```
[BOT] Sesión autenticada correctamente.
[BOT] ¡Cliente listo y conectado a WhatsApp!
```

La sesión queda guardada en `storage/.wwebjs_auth/` — **no tenés que volver a escanear el QR** mientras esa carpeta exista.

### 7. Obtener tu CHAT_ID y agregarlo al .env

Una vez que el bot está corriendo, enviále desde tu WhatsApp:
```
/id
```

El bot responderá con algo como:
```
🆔 Chat ID: `5491112345678@c.us`
```

Copiá ese valor, editá el `.env` y pegalo:
```bash
nano .env
# CHAT_ID=5491112345678@c.us
```

### 8. Iniciar con PM2 (24/7)

```bash
# Crear carpeta de logs
mkdir -p logs

# Iniciar con PM2
pm2 start ecosystem.config.js

# Guardar la configuración para que reinicie al rebotar el servidor
pm2 save
pm2 startup   # Seguí las instrucciones que muestra este comando
```

**Comandos útiles de PM2:**
```bash
pm2 status              # Ver estado del bot
pm2 logs whatsapp-bot   # Ver logs en tiempo real
pm2 restart whatsapp-bot # Reiniciar el bot
pm2 stop whatsapp-bot    # Detener el bot
```

---

## 📅 Actualizar calendar.json cada mes

### Opción A — Editar directamente en el servidor

```bash
nano ~/whatsapp-bot/storage/calendar.json
```

Agregá eventos en formato JSON:
```json
{
  "2025-07-04": "Reunión mensual del equipo",
  "2025-07-15": "Vencimiento factura de internet",
  "2025-07-20": "Cumpleaños de mamá"
}
```
Guardá (`Ctrl+O`, `Enter`, `Ctrl+X`). El cambio es inmediato, **no hace falta reiniciar el bot**.

### Opción B — Desde tu máquina local (recomendado)

Editá el archivo en tu computadora y subilo:
```bash
# Subir calendar.json actualizado
scp -i ~/.ssh/tu_clave ./storage/calendar.json ubuntu@IP-DEL-SERVIDOR:~/whatsapp-bot/storage/calendar.json
```

No hace falta reiniciar — el bot lee el archivo cada vez que recibe un comando o cuando se dispara el cron.

### Opción C — Usar el propio bot para agendar

```
/agendar 2025-07-04 Reunión mensual del equipo
/agendar 2025-07-15 Vencimiento factura de internet
```

---

## 🔄 Redeployar una nueva versión del código

```bash
# En el servidor
cd ~/whatsapp-bot

# Si usás Git:
git pull

# Si subís por SCP, subir los archivos modificados y luego:
npm install   # solo si cambiaron las dependencias

# Reiniciar el bot
pm2 restart whatsapp-bot
```

---

## 🔧 Solución de problemas

### El bot no responde después de unos días
La sesión de WhatsApp puede expirar. Borrá la sesión y volvé a escanear:
```bash
pm2 stop whatsapp-bot
rm -rf ~/whatsapp-bot/storage/.wwebjs_auth
pm2 start ecosystem.config.js
# Descargá el nuevo qr.png y escaneálo
```

### Error "no sandbox" o Chromium no arranca
```bash
sudo sysctl -w kernel.unprivileged_userns_clone=1
```

### Ver los logs de errores
```bash
pm2 logs whatsapp-bot --lines 100
cat ~/whatsapp-bot/logs/error.log
```

### El recordatorio no llega a las 08:00
Verificá que el `CHAT_ID` en `.env` sea correcto y que la zona horaria esté bien configurada:
```bash
cat ~/whatsapp-bot/.env
# Verificar zona horaria del servidor:
timedatectl
```

---

## 📝 Notas importantes

- La carpeta `storage/.wwebjs_auth/` contiene tu sesión. **No la compartas ni la subas a Git** (ya está en `.gitignore`).
- El bot solo procesa mensajes que empiecen con `/`.
- Si el servidor se reinicia, PM2 levanta el bot automáticamente.
- `calendar.json` puede tener eventos de múltiples meses al mismo tiempo — el scheduler solo lee el del día actual.

---

## 👥 Funcionamiento multi-chat

### Estructura de `calendar.json`

Cada chat (personal o grupo) tiene su propio calendario independiente:

```json
{
  "5491112345678@c.us": {
    "2025-07-04": "Reunión con el equipo",
    "2025-07-15": "Vencimiento factura"
  },
  "120363XXXXXXXXXX@g.us": {
    "2025-07-04": "Presentación del proyecto",
    "2025-07-20": "Sprint review"
  },
  "5499876543210@c.us": {
    "2025-07-10": "Cumpleaños de mamá"
  }
}
```

- Cada `chatId` es la clave raíz.
- Dentro, los eventos son pares `"YYYY-MM-DD": "descripción"`.
- Los chats se registran automáticamente la primera vez que alguien usa `/agendar`.

### Cómo se envían los recordatorios

El cron de las 08:00 ya **no necesita un `CHAT_ID` fijo** en el `.env`. En cambio, itera todos los chats presentes en `calendar.json` y manda el recordatorio a cada uno que tenga evento ese día. Si un chat no tiene evento hoy, se saltea silenciosamente.

### Agregar un chat nuevo

Simplemente escribile al bot desde ese chat:
```
/agendar 2025-07-04 Mi primer evento
```
El chat queda registrado automáticamente en `calendar.json` y recibirá recordatorios desde el día siguiente.

### Editar `calendar.json` manualmente para múltiples chats

```bash
# En el servidor
nano ~/whatsapp-bot/storage/calendar.json
```

Para obtener el chatId de cualquier chat, enviá `/id` desde ese chat.

### Nuevos comandos disponibles

| Comando | Descripción |
|---|---|
| `/borrar YYYY-MM-DD` | Elimina el evento de esa fecha en el chat actual |
| `/eventos mes YYYY-MM` | Lista todos los eventos del mes en el chat actual |
| `/miseventos` | Lista todos los próximos eventos del chat actual |
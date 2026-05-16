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

## ☁️ Despliegue en Google Cloud (Always Free)

Google Cloud ofrece una VM `e2-micro` **permanentemente gratis** en regiones de EE.UU. Es suficiente para correr el bot 24/7. Necesitás una cuenta de Google y una tarjeta de crédito para registrarte (no te cobra si no superás el free tier).

Registrate en: https://cloud.google.com/free

---

### 1. Crear la VM en Google Cloud

1. Entrá a [console.cloud.google.com](https://console.cloud.google.com)
2. Creá un proyecto nuevo (o usá uno existente)
3. Menú izquierdo → **Compute Engine → VM instances → Create Instance**
4. Configurá:
   - **Name**: `whatsapp-bot` (o el que quieras)
   - **Region**: `us-east1`, `us-central1` o `us-west1` ← ⚠️ solo estas son Always Free
   - **Machine type**: `e2-micro` (1 vCPU compartida, 1 GB RAM) ← el gratuito
   - **Boot disk**: click en *Change* → **Ubuntu 22.04 LTS**, 30 GB (el máximo free)
   - **Firewall**: tildá *Allow HTTP traffic* y *Allow HTTPS traffic*
5. Click en **Create**

Esperá ~1 minuto. Aparecerá tu instancia con una **IP externa**.

---

### 2. Generar y agregar tu clave SSH

Google Cloud maneja las claves SSH desde la consola web.

**En tu computadora local**, generá una clave si no tenés:
```bash
ssh-keygen -t ed25519 -C "whatsapp-bot" -f ~/.ssh/gcloud_bot
# Presioná Enter dos veces (sin passphrase)
```

Copiá el contenido de la clave **pública**:
```bash
# Mac/Linux
cat ~/.ssh/gcloud_bot.pub

# Windows (PowerShell)
Get-Content $env:USERPROFILE\.ssh\gcloud_bot.pub
```

Agregala a Google Cloud:
1. En la consola → **Compute Engine → Metadata → SSH Keys → Edit → Add Item**
2. Pegá el contenido de `gcloud_bot.pub`
3. Click **Save**

---

### 3. Conectarte al servidor

```bash
ssh -i ~/.ssh/gcloud_bot tu_usuario@IP-EXTERNA-DE-LA-VM
```

> `tu_usuario` es el nombre de tu cuenta de Google antes del `@`. Ejemplo: si tu mail es `juan@gmail.com`, el usuario es `juan`.
>
> La IP externa la ves en **Compute Engine → VM instances**.

---

### 4. Instalar dependencias en el servidor

```bash
# Actualizar sistema
sudo apt update && sudo apt upgrade -y

# Instalar Node.js 20 LTS
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# Verificar versión
node -v   # debe ser v20.x.x
npm -v

# Instalar dependencias de Chromium/Puppeteer (necesarias para whatsapp-web.js)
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

---

### 5. Subir el proyecto al servidor

**Opción A — Desde tu máquina local con SCP:**
```bash
# En tu computadora, comprimir el proyecto (sin node_modules ni sesión)
zip -r whatsapp-bot.zip whatsapp-bot/ \
  -x "*/node_modules/*" \
  -x "*/.env" \
  -x "*/.wwebjs_auth/*" \
  -x "*/qr.png"

# Subir al servidor
scp -i ~/.ssh/gcloud_bot whatsapp-bot.zip tu_usuario@IP-EXTERNA:~/
```

**Opción B — Desde GitHub (recomendado si usás Git):**
```bash
# En el servidor
git clone https://github.com/tu-usuario/whatsapp-bot.git
```

---

### 6. Configurar el proyecto

```bash
# En el servidor
cd ~
unzip whatsapp-bot.zip    # solo si usaste SCP
cd whatsapp-bot

# Instalar dependencias de Node
npm install

# Crear el archivo .env a partir del ejemplo
cp .env.example .env
nano .env
```

En el editor, configurá la zona horaria:
```
TIMEZONE=America/Argentina/Buenos_Aires
```
Guardá con `Ctrl+O` → `Enter` → `Ctrl+X`.

---

### 7. Escanear el QR (primera vez)

El bot guarda el QR como imagen `qr.png` porque desde un servidor remoto no podés ver el QR ASCII en la terminal.

```bash
# En el servidor, correlo manualmente la primera vez
node index.js
```

Verás en la consola:
```
[BOT] QR guardado en: /home/tu_usuario/whatsapp-bot/qr.png
[BOT] Descargá el archivo qr.png con SCP y escanéalo con WhatsApp.
      Comando: scp usuario@ip-servidor:~/whatsapp-bot/qr.png ./qr.png
```

**Abrí otra terminal en tu computadora** y descargá la imagen:
```bash
scp -i ~/.ssh/gcloud_bot tu_usuario@IP-EXTERNA:~/whatsapp-bot/qr.png ~/Desktop/qr.png
```

Abrí `qr.png` y escaneálo con WhatsApp:
- WhatsApp → **Dispositivos vinculados → Vincular dispositivo**
- Apuntá la cámara al QR

Una vez escaneado, la consola del servidor mostrará:
```
[BOT] Sesión autenticada correctamente.
[BOT] ¡Cliente listo y conectado a WhatsApp!
```

La sesión queda persistida en `storage/.wwebjs_auth/` — **no tenés que repetir este paso** salvo que la sesión expire o borres esa carpeta.

Podés detener el proceso con `Ctrl+C` y pasar al siguiente paso.

---

### 8. Iniciar con PM2 (24/7)

```bash
# Crear carpeta de logs
mkdir -p ~/whatsapp-bot/logs

# Iniciar el bot con PM2
cd ~/whatsapp-bot
pm2 start ecosystem.config.js

# Verificar que esté corriendo
pm2 status

# Guardar para que PM2 arranque automáticamente si el servidor se reinicia
pm2 save
pm2 startup
# ⚠️ Ese último comando imprime un comando con sudo que debés copiar y ejecutar
```

**Comandos útiles de PM2:**
```bash
pm2 status                  # Ver estado del bot
pm2 logs whatsapp-bot       # Ver logs en tiempo real (Ctrl+C para salir)
pm2 logs whatsapp-bot --lines 50  # Ver las últimas 50 líneas
pm2 restart whatsapp-bot    # Reiniciar el bot
pm2 stop whatsapp-bot       # Detener el bot
pm2 delete whatsapp-bot     # Eliminar de PM2
```

---

### 9. Configurar IP estática (opcional pero recomendado)

Por defecto, la IP externa de la VM puede cambiar si se reinicia. Para fijarla:

1. Consola de Google Cloud → **VPC Network → IP addresses → Reserve external static address**
2. Asociala a tu VM
3. Actualizá el comando SSH con la nueva IP fija

> Nota: las IPs estáticas son **gratuitas mientras estén asignadas a una VM en uso**. Si la VM está apagada y tenés una IP estática reservada, Google cobra una tarifa mínima.

---

### 10. Abrir el firewall para SSH (si no podés conectarte)

Si en algún momento perdés acceso SSH, verificá las reglas de firewall:

1. Consola → **VPC Network → Firewall → Create Firewall Rule**
2. Name: `allow-ssh`
3. Direction: Ingress, Action: Allow
4. Targets: All instances
5. Source IP ranges: `0.0.0.0/0`
6. Protocols and ports: TCP `22`
7. **Create**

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
scp -i ~/.ssh/gcloud_bot ./storage/calendar.json tu_usuario@IP-EXTERNA:~/whatsapp-bot/storage/calendar.json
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
Verificá que la zona horaria esté bien configurada:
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

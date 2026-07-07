# Mi Progreso ♡

App personal de seguimiento de cambio físico: peso, calorías, macros, entrenamiento, pasos, sueño, agua, período, medidas corporales, InBody y fotos de progreso — con feedback crítico de IA (Claude) bajo demanda.

Es una **PWA** (Progressive Web App): una página web que se instala como una app en tu iPhone, sin pasar por la App Store. Todo tu historial se guarda **en tu propio dispositivo** (IndexedDB del navegador); nada se sube a ningún servidor, excepto el resumen que vos pedís enviar a la IA para el feedback.

## 1. Publicarla en GitHub Pages (gratis)

1. Creá un repositorio nuevo en GitHub (puede ser privado o público), por ejemplo `mi-progreso`.
2. Subí **todos los archivos de esta carpeta** tal cual están (`index.html`, `styles.css`, `manifest.json`, `sw.js`, `utils.js`, `db.js`, `charts.js`, `pdfParse.js`, `ai.js`, `main.js`, la carpeta `icons/`).
   - Más fácil desde la web de GitHub: "Add file" → "Upload files" → arrastrá todo.
3. Andá a **Settings → Pages** del repositorio.
4. En "Source" elegí la rama `main` y la carpeta `/ (root)`. Guardá.
5. Esperá 1-2 minutos. GitHub te va a dar una URL tipo:
   `https://tu-usuario.github.io/mi-progreso/`

Esa URL es tu app, para siempre, gratis.

## 2. Instalarla en tu iPhone

1. Abrí esa URL en **Safari** (tiene que ser Safari, no Chrome, para que funcione "Agregar a inicio" con todas las capacidades de PWA).
2. Tocá el botón de compartir (el cuadradito con la flecha hacia arriba).
3. Elegí **"Agregar a pantalla de inicio"**.
4. Listo: te queda un ícono en tu pantalla de inicio que abre la app a pantalla completa, sin barra de navegador.

## 3. Configurar tu reto

La primera vez que abrís la app te va a pedir:
- Tu objetivo (ej: "Bajar 4kg de grasa manteniendo masa muscular")
- Fecha de inicio y duración en semanas (ej: 12 semanas = 3 meses)
- Peso inicial y meta en kg

Con eso arma el anillo de progreso (tiempo transcurrido del reto + avance hacia tu meta de peso).

## 4. Feedback crítico con IA

En **Ajustes** vas a poder cargar tu **API Key de Anthropic** (la conseguís en [console.anthropic.com](https://console.anthropic.com), sección API Keys). Se guarda solo en tu teléfono.

Con eso activo, en la vista "Hoy" vas a tener un botón **"✨ Pedir feedback crítico a la IA"**. Podés elegir si querés que analice la última semana o el reto completo. La IA va a mirar tus registros (calorías, macros, entrenamiento, pasos, sueño, peso, medidas) y te va a dar una devolución honesta, no solo elogios, con recomendaciones concretas.

Costo aproximado: cada consulta usa el modelo Claude y cuesta centavos de dólar (según tu plan de la API). No hay suscripción de la app en sí, solo lo que consumas de la API.

> Nota técnica: la app llama directo a `api.anthropic.com` desde el navegador con el header `anthropic-dangerous-direct-browser-access`. Esto es lo esperado para apps 100% cliente sin backend propio. Si en el futuro Anthropic bloquea esta modalidad por CORS, la alternativa es agregar una función serverless (ej. Cloudflare Worker o Vercel Function) de 10 líneas que reenvíe la solicitud — avisame si llegás a ese punto y te la armo.

## 5. Cargar tu InBody

En **Progreso → Cargar PDF de InBody**, subís el PDF que te da la balanza. La app intenta leer automáticamente peso, % de grasa, masa muscular y agua corporal usando reconocimiento de texto del PDF. Si no logra leer algún dato (por ejemplo si el PDF es una imagen escaneada), te deja completarlo a mano antes de guardar. El PDF original también queda guardado en tu historial.

## 6. Fotos de progreso

En **Fotos**, la app arma automáticamente una fila por cada semana del reto, con 3 espacios: Frente, Perfil, Espalda — igual que tu planilla original. Tocás el "+" para sacar o subir una foto.

## 7. Respaldo de tus datos

Como todo se guarda en el navegador de tu teléfono, es importante hacer backup de vez en cuando:

- **Ajustes → Exportar backup**: descarga un archivo `.json` con TODO tu historial (registros diarios, medidas, citas, fotos e InBody incluidos).
- **Ajustes → Importar backup**: para restaurar ese archivo en este u otro dispositivo.

Guardá ese archivo en iCloud Drive, Google Drive o donde prefieras. Sin ese backup, si borrás el navegador o cambiás de teléfono, perdés el historial.

## Estructura de archivos

```
index.html      → estructura de la app (shell)
styles.css      → diseño visual
manifest.json   → configuración de instalación como PWA
sw.js           → cacheo offline básico
utils.js        → helpers de fecha y formato
db.js           → capa de guardado local (IndexedDB)
charts.js       → gráficos de línea en canvas
pdfParse.js     → lectura automática de PDFs de InBody
ai.js           → integración con la API de Claude
main.js         → toda la lógica de pantallas y eventos
icons/          → íconos de la app
```

## Personalizarla

Todo el código es plano (HTML/CSS/JS sin frameworks ni paso de build), así que podés pedirme cambios puntuales — agregar un campo, cambiar colores, agregar un nuevo tipo de métrica — y los aplico directo sobre estos archivos.

# Corte

App web instalable que escribe guiones y edita vídeos sola. El vídeo se procesa en el dispositivo de cada persona. El servidor solo entrega la app y habla con Claude.

## Probarla en tu ordenador
Necesitas Node 22 o superior.

    npm install
    ant auth login   # or set ANTHROPIC_API_KEY, ant CLI: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart
    npm start

Abre http://localhost:3000. En local no pide código. Sin acceso a Claude funciona solo la edición básica.

## Ponerla en internet
Sirve cualquier alojamiento que acepte Docker o Node, con HTTPS. Variables:

| Variable | Para qué |
|---|---|
| `ANTHROPIC_API_KEY` | La clave de la IA. Solo vive en el servidor |
| `CLIENTES` | Quién puede entrar: `ana:codigo,luis:codigo`. Crea códigos con `npm run codigo` |
| `HOST` | `0.0.0.0` en internet (el Dockerfile ya lo pone) |
| `YOUTUBE_API_KEY` | Opcional y gratis. Con ella Corte lee los títulos y las visitas reales de los canales de YouTube |
| `CODIGO_DEMO` | Una sola contraseña para probar, de 12 caracteres o más. Sirve en lugar de `CLIENTES` |
| `LIMITE_DIA` | Tope de peticiones de IA al día entre todos. Sin límite si no lo pones |
| `LIMITE_HORA` | Peticiones de IA por cliente y hora. 60 si no lo pones |
| `MODELO` | Modelo de Claude, si quieres otro |
| `DATOS` | Carpeta donde se apunta el consumo |

Para quitar a alguien, bórralo de `CLIENTES` y reinicia.

`npm run uso` muestra lo que ha gastado cada cliente por mes en tokens y búsquedas. No se guarda lo que escriben.

## Demo en Render
`render.yaml` ya lo configura todo. Con el proyecto en un repositorio de GitHub: en Render, New, Blueprint, eliges el repositorio y rellenas `CODIGO_DEMO`. Así funciona gratis con la edición básica. Para guiones, tendencias y «Mi canal», añade después `ANTHROPIC_API_KEY` en Environment. En el plan gratuito la web se duerme si nadie la usa y tarda un poco en despertar; el consumo queda en los registros de Render.

## Partes
- `site/`: la app. `plan.js` decide los cortes, `engine.js` monta el vídeo, `ai.js` tiene las instrucciones para Claude.
- `web/`: lo propio de la versión instalable (acceso, sin conexión, fuentes).
- `servidor.mjs`: el servidor.
- `librerias.mjs`: al instalar, descarga la librería que transcribe la voz.
- `test/`: pruebas. `npm test` ejecuta las de lógica. Las de navegador necesitan un vídeo con voz en `test/es.mp4`, que no se incluye.

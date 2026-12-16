# Rezá conmigo

Cada madrugada se graban los rezos de hoy y de los dos días siguientes, y se publica la página. Quien recibe el link solo tiene que abrirlo.

## Puesta en marcha
1. **Settings > Pages > Source: GitHub Actions**.
2. Pestaña **Actions > Generar audios y publicar > Run workflow**.
3. Cuando queda en verde, la página está en `https://parquelectro-negocio.github.io/reza-conmigo/`.

## Las voces
- **Sin claves**: usa voces libres (Piper). No hace falta ninguna cuenta.
- **Con Azure** (opcional, más natural): en **Settings > Secrets and variables > Actions** cargá `AZURE_KEY` y `AZURE_REGION` (por ejemplo `eastus`), de un recurso Speech con plan **Free F0**. Nunca pongas la clave en un archivo.

## En el auto
1. Abrí la página en Chrome, menú de tres puntos > **Agregar a la pantalla principal > Instalar**.
2. En Opciones, activá **Empezar a rezar apenas se abre**.
3. "Hey Google, abrí Rezá conmigo". Para frenar y seguir: "Hey Google, pausá" y "Hey Google, seguí".

## Cambios (en config.json)
- `rezos`: laudes, tercia, sexta, nona, visperas, completas, oficio, evangelio.
- `acentos`: "ar" (Argentina) y "es" (España). Cada acento suma consumo.
- `voces` (Azure) y `voces_libres` (Piper): la primera lee; la segunda responde.
- `velocidad`: "-6%" es un poco más lenta que lo normal.

## Si algo falla
En **Actions**, abrí la última corrida y mirá el paso en rojo.
- **401**: la clave o la región están mal.
- **403**: Azure no autoriza o se terminó el cupo gratis del mes.
- **Error en configure-pages o deploy**: falta elegir GitHub Actions en Settings > Pages.

Si un rezo no está grabado, la app lo lee con la voz del teléfono.

## Antes de compartirla
Los textos son una traducción con derechos. Para uso propio no hay problema; para difundirla, pedí autorización a la Conferencia Episcopal.

# Headway

Prototipo funcional de Headway (TP Grupo 6): frontend en React + un backend mínimo con datos mockeados en memoria. No hay base de datos ni integraciones reales con Linear o GitHub.

## Cómo correrlo

```bash
npm install
npm run dev        # http://localhost:5173 (frontend + API mock en un solo proceso)
```

Versión "de producción" (build + un server Express que sirve todo en un puerto):

```bash
npm run build
npm start          # http://localhost:3000
```

Los datos viven en memoria: **reiniciar el server deja todo como al principio** (útil antes de la demo). El borrador de una review se guarda en el `localStorage` del navegador.

Login: cualquier email y contraseña, o los botones de Google / GitHub.

**Temas:** Oscuro, Mixto (el del Figma: menú oscuro con tarjetas claras, es el default) y Claro. Se cambian con el botón al lado del logo (o arriba a la derecha en el login) y la elección queda guardada en el navegador. Todos los colores salen de variables en `src/styles.css`: cada tema redefine las mismas variables y, en Mixto, las tarjetas claras redefinen la paleta clara solo dentro de ellas.

## Qué hay

| Ruta | Pantalla |
| --- | --- |
| `/login`, `/onboarding` | Inicio de sesión y conexión de Linear + GitHub |
| `/mi-trabajo` | Tickets del sprint (Libre / Bloqueado / Choca), tus PRs y quién está editando qué |
| `/tickets/:id` | Detalle del ticket con la info de Linear, choques, cadena de bloqueo y "Empezar" |
| `/sprint` | ¿Cómo va el sprint? (avance, burndown, proyección), tablero por persona, aviso automático |
| `/pull-requests` | Tus PRs arriba, pestañas Para revisar / Mis PRs / Todas, filtros |
| `/pull-requests/:id` | **Revisión por requisito**: diff + criterios del ticket de Linear |
| `/arbol` | Árbol en vivo de ramas con leyenda y detalle |
| `/conectores` | Estado de Linear y GitHub |

### Revisión por requisito (`/pull-requests/56`)

1. Seleccioná líneas del diff (click, arrastrar o Shift+click).
2. Elegí qué requisito del ticket toca ese código.
3. Marcá **Cumple**, **Necesita cambios** o **No cumple** y dejá un comentario.

También podés marcar un requisito sin vincular código. Al final del panel elegís **Aprobar** (solo si todos cumplen), **Pedir cambios** o **Rechazar** y la envías. El autor ve el resultado por requisito en su PR (por ejemplo, `/pull-requests/57`).

## Guion para la demo en vivo

1. **¿En qué trabajo hoy?** Mi trabajo → 2 tickets libres; abrir TP6-40 (choca con Juan y Sofi en `Header.tsx`) → "Tomar otro ticket libre" → Empezar.
2. **¿Cómo vamos?** Sprint → 27%, "En riesgo", proyección de ~17 pts sin cerrar → tocar "Martin" para desplegar → aviso de TP6-38 bloqueado → "Reasignar a Sofi".
3. **¿Ya revisaron lo de ayer?** Pull Requests → Tus PRs: #57, Ana pidió cambios (2 de 4 cumplen) → abrir y ver qué líneas no cumplen.
4. **Revisar #56** por requisito → marcar 2 fragmentos → Pedir cambios → enviar.

## Presentación final

Slides 12–14 del tramo "Presentación - Final" del Figma, en `presentacion/`:

| Slide | Archivo |
| --- | --- |
| 12 · Demo en vivo | [`presentacion/slides/12-demo-en-vivo.png`](presentacion/slides/12-demo-en-vivo.png) |
| 13 · Insights y cambios post pruebas de usuario | [`presentacion/slides/13-insights-y-cambios.png`](presentacion/slides/13-insights-y-cambios.png) |
| 14 · Antes y después de cada cambio | [`presentacion/slides/14-antes-y-despues.png`](presentacion/slides/14-antes-y-despues.png) |

En el Figma están armadas como frames editables (12 · Demo en vivo, 13 · Insights y cambios, 14 · Antes y después) a continuación de la 11; estos PNG (3840×2160) son la referencia. La fuente es `presentacion/slides.html`: se abre en el navegador y usa las capturas de `presentacion/capturas/` (`antes/` son recortes del Figma, `after-*.png` son pantallas de la app y `thumbs/` son las miniaturas del antes y después).

![Demo en vivo](presentacion/slides/12-demo-en-vivo.png)
![Insights y cambios](presentacion/slides/13-insights-y-cambios.png)
![Antes y después](presentacion/slides/14-antes-y-despues.png)

## Estructura

```
presentacion/    slides 12–14 de la presentación final (PNG + HTML fuente + capturas)
server/data.ts   datos mock (equipo, tickets de Linear, PRs con diffs, ramas)
server/app.ts    API Express (montada dentro de Vite en dev)
server/index.ts  server de producción
src/pages/       una página por ruta
src/components/  layout, sidebar y piezas compartidas
src/types.ts     tipos compartidos front/back
```

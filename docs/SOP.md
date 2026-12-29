# SOP: DB Coach

## SOP-1: Agregar o corregir contenido de football
El coach pide, Claude edita.

1. El coach describe el cambio en la conversación con Claude (desde v1.1.0 también puede pegar el resumen del modo "Verificar"). Si tiene un documento o PDF con su sistema, va a `docs/source/`.
2. Claude edita `src/data/` siguiendo [CONTENT-GUIDE.md](CONTENT-GUIDE.md).
3. Claude corre `npm test` y `npm run dev` y lo revisa visualmente.
4. Rama → commit → PR → merge a `main` → deploy automático.

Los cambios se agrupan en lotes semanales o mensuales. Una corrección urgente puede salir sola como parche.

## SOP-2: Desarrollo
- Ramas: `release/X.Y.Z` agrupa el trabajo de una versión; dentro de ella, o para cambios sueltos, `feat/…` (funcionalidad), `fix/…` (bug), `content/…` (datos de football). No se trabaja directo en `main`.
  La única excepción fue el commit inicial de v1.0.0, que creó `main`.
- Cada versión y cada ronda de correcciones vive en su propia rama. Ninguna se borra ni se reescribe, y una versión aprobada ya no recibe cambios.
- Cada versión: `npm run lint` y `npm test` en verde, `npm run build` sin errores, `npm run test:e2e` en verde (usa el Chrome instalado) y captura de pantalla si cambia algo visual.
- `src/engine/` no importa React. Los componentes no contienen reglas de football.

## SOP-3: Release y verificación
1. Subir la versión en `package.json` según SemVer:
   - PARCHE (1.1.**1**): corrección de contenido o bug.
   - MENOR (1.**2**.0): funcionalidad nueva.
   - MAYOR (**2**.0.0): cambio que rompe lo anterior.
2. Agregar la entrada en `CHANGELOG.md`.
3. Merge a `main` → `git tag vX.Y.Z` → `git push --tags` → crear el GitHub Release con las notas del changelog.
4. GitHub Actions corre lint, tests y build en `main` y en cada `release/`. Solo `main` publica en Pages (unos 2 minutos).
5. Checklist en iPad: abrir la URL, revisar la versión en el pie de página, probar cada tab y control.

### Prueba en el iPad antes de publicar
1. `npm run build` y luego `npm run preview -- --host`. Nunca el servidor de desarrollo.
2. Abrir en el iPad la dirección `Network` que muestra, en la misma red wifi.
3. Apagarlo al terminar.

No se publica en un día de sesión.

### Regresar a una versión anterior
Se crea una rama nueva con el contenido de la versión elegida, el coach la prueba y se publica. Lo más nuevo sigue en su rama.

Desde la v1.4.0 la app instalada trabaja con una copia guardada, así que regresar a una versión anterior a ella lleva un paso más:
1. La rama sale de la versión **actual**. De la vieja se toman solo `src/` e `index.html`; las pruebas de `e2e/` que no apliquen se quitan.
2. Se conservan `src/app/offline.ts` y su llamada en `src/main.tsx`, `vite.config.ts`, `.github/`, `.gitignore`, `package.json` y el lockfile.
3. La versión lleva su propio número, por ejemplo `1.3.1-regreso.1`.

Así el iPad cambia de versión al cerrar y abrir, sigue funcionando sin internet y no pierde nada de lo guardado.

### Plan de versiones
| Versión | Contenido |
|---|---|
| v1.0.0 | Setup, deploy y primer caso: 4-3-4 + Cover 3 vs 2x2 |
| v1.1.0 | 6 frentes × 5 covers, 6 formaciones, arrastrar defensores, modo Verificar |
| v1.2.0 | Comparar: dos campos lado a lado, una cosa a la vez, con los cambios resaltados |
| v1.3.0 | Whiteboard: formaciones arrastrables, 12 rutas, motion, lápiz y overlay de la defensa |
| v1.3.1 | Correcciones, recordar lo último, rutas a la mano, filtros en Verificar |
| v1.4.0 | Presentar, Quiz, uso sin internet y respaldo |
| v1.4.1 | Icono de la app |
| v1.5.0 | Cover 1, variantes de Cover 3, ajustes a Trips y Bunch, ficha del DB |
| v1.6.0 | Biblioteca de jugadas, plan de sesión e imagen para compartir |
| v1.7.0 | Disfraz y lectura de rutas |
| v2.0.0 | Animación |
| x.y.z | Rondas de correcciones, cada una en su rama |

## SOP-4: Uso en práctica
- **Antes, con internet:** cierra y abre la app, y revisa abajo la versión y que diga "Lista sin internet". De vez en cuando exporta un Respaldo.
- **Antes:** revisa la combinación que vas a enseñar (y, desde v1.3.0, prepara jugadas en el whiteboard).
- **En la sesión:** iPad conectado a la TV (AirPlay o HDMI), en horizontal.
- **Flujo de enseñanza:**
  1. Entra a **Presentar**: la respuesta empieza oculta.
  2. Pregunta al DB qué cover cree que es y cuál es su responsabilidad.
  3. Toca **Snap** para revelar zonas y drops.
  4. Toca a un defensor: su ficha dice qué ve, su leverage, su ayuda y su error común.
  5. Arrastra a un defensor fuera de su zona: ¿qué ventana se abrió?
  6. Cambia el hash y repite: ¿qué se movió y por qué? En Coberturas, elige Trips o Bunch y compara **Base** con **Con ajuste**.
  7. Cierra con el **Quiz**.

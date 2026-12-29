# CLAUDE.md: DB Coach

Contexto para cualquier sesión nueva de Claude en este repo. Léelo completo antes de tocar código.

## Qué es
App web para que Samuel, coach de Defensive Backs de high school, enseñe a corners y safeties a leer, identificar y ajustar coberturas. Elige un **frente** y un **cover**, y la app dibuja la alineación, las zonas y las asignaciones, estilo videojuego, ajustadas a la formación ofensiva y al hash. Se usa en un iPad conectado a una TV, frente a los jugadores.

- App: https://samuelmtz1.github.io/db-coach-app/
- Repo: https://github.com/samuelmtz1/db-coach-app

## Cómo trabajar con Samuel
- Habla en **español**. La UI va en español, con la **terminología de football en inglés** (Cover 3, Deep 1/3, Hook/Curl, Mike, Will...).
- **Claude es el gatekeeper del contenido**: Samuel describe correcciones de football en la conversación y Claude edita `src/data/`. Nunca le pidas que edite archivos TypeScript.
- Cuando falte información de football, propón la versión estándar y deja que él corrija. Su sistema (documento o PDF) va a `docs/source/`, que vive solo en la Mac (git lo ignora).
- **El repo es público y lleva solo contenido estándar.** En cada corrección de football pregunta si es estándar o de su equipo; lo propio no se sube. Tampoco nombres ni datos de jugadores.
- Los cambios se agrupan en lotes semanales o mensuales; una corrección urgente puede salir como parche.
- Antes de mover algo grande, pregunta. Cada milestone termina con una revisión suya en iPad/TV.

## Estado actual
- **v1.0.0 publicada** (2026-10-30): tab Coberturas con 4-3-4 + Cover 3 (Sky) vs Shotgun 2x2, selector de hash, toggle pre/post-snap y panel de responsabilidad.
- **Revisión de Samuel a v1.0.0:** aprobó el menú (espaciado, colores, tipografía), el campo, el pre/post-snap y los cambios de hash.
- **v1.0.1 publicada** (2026-10-30): `CLAUDE.md` y ramas `release/`. Merge en `main` vía PR #1 (sin tag).
- **v1.1.0 publicada** (2026-10-31): 30 combinaciones, 6 formaciones, arrastrar con Reset y tab Verificar. Merge en `main` (`10bcb41`), tag `v1.1.0` puesto el 2026-11-10. Convenciones estándar elegidas sin el PDF: ver `docs/CONTENT-GUIDE.md`, sección "Convenciones de esta versión".
- **v1.2.0 publicada** (2026-11-10): tab Comparar. Rama `release/1.2.0`, merge en `main` y tag `v1.2.0`. Samuel pidió saltar la revisión de Verificar por ahora e ir a Comparar y Whiteboard.
- **v1.3.0 publicada** (2026-11-10): tab Whiteboard. Rama `release/1.3.0`, merge en `main` y tag `v1.3.0`.
- **v1.3.1 publicada** (2026-12-28): correcciones. Rama `release/1.3.1`, merge en `main` y tag `v1.3.1`.
- **v1.4.0 aprobada** (2026-12-28): mover a cualquier jugador, Presentar, Quiz, sin internet y respaldo. Guardada en `release/1.4.0`; se publica dentro de la v1.4.1.
- **v1.4.1 publicada** (2026-12-28): la v1.4.0 más el icono que eligió Samuel (letras "DB" amarillas, `public/icono-*.png`). Rama `release/1.4.1`, merge en `main` y tag `v1.4.1`.
- **v1.5.0 construida, sin publicar** (2026-12-28): Cover 1, variantes de Cover 3, 9 ajustes, ficha del DB y 3 formaciones. Rama `release/1.5.0`, en pausa para la prueba de Samuel.
- **Plan de 6 versiones (decisión de Samuel, 2026-12-27):** cada una se construye completa, con una pausa para que la pruebe. Cada versión y cada ronda de correcciones vive en su propia rama; ninguna se borra ni se reescribe. No se publica en un día de sesión.
- **Ramas (decisión de Samuel, 2026-11-10):** cada versión tiene su rama `release/X.Y.Z` y se hace merge a `main` cuando termina de construirse; la siguiente versión sale de `main`.
- **Pendiente de Samuel:**
  - Instalar la v1.4.1 en el iPad y probarla sin internet.
  - Los ajustes de seguridad de GitHub (guía en su Mac, fuera del repo).
  - Probar la v1.5.0 y decir si se publica.
  - Revisar en Verificar los 8 covers de 4-3-4 y los 9 ajustes. El resto de las 48 combinaciones puede esperar.
  - Su documento o PDF con frentes y covers, si lo consigue. No bloquea nada: entra como parches 1.1.x.

## Roadmap (SemVer, una versión menor por milestone)
| Versión | Contenido | Estado |
|---|---|---|
| v1.0.0 | Setup, deploy, 4-3-4 + Cover 3 vs 2x2 | ✅ |
| v1.0.1 | CLAUDE.md, convención de ramas `release/` | ✅ |
| v1.1.0 | 6 frentes × 5 covers, 6 formaciones, arrastrar defensores con override y reset, modo **Verificar** | ✅ |
| v1.2.0 | **Comparar**: dos campos lado a lado con los cambios de rol resaltados (`engine/diff.ts`) | ✅ |
| v1.3.0 | **Whiteboard** | ✅ |
| v1.3.1 | Correcciones: Cover 2 y Cover 0, nombres legibles, campo fijo, recordar lo último, rutas en el panel, filtros en Verificar | ✅ |
| v1.4.0 | Mover a cualquier jugador, Presentar, ocultar respuesta, Quiz, sin internet, respaldo | ✅ |
| v1.4.1 | Icono de la app | ✅ |
| v1.5.0 | Cover 1, variantes de Cover 3, ajustes a Trips y Bunch, ficha del DB, Ace, Trips con TE y Stack | Construida |
| v1.6.0 | Biblioteca de jugadas, plan de sesión, imagen para compartir | |
| v1.7.0 | Disfraz y rotación, quién cubre cada ruta, quarters con pattern match | |
| v2.0.0 | Animación snap → rutas → drops. Cambiar el correo de los commits al noreply (decisión de Samuel, 2026-12-28) | |

Las correcciones de Samuel desde Verificar salen como `release/X.Y.Z` propias.

**v1.1.0: decisiones cerradas (2026-10-30)**
- **Fuente:** se cargan las 30 combinaciones con la versión **estándar** de football, sin esperar el PDF. Samuel las revisa en el modo Verificar y sus correcciones salen como parches 1.1.x.
- **Criterio de lanzamiento:** v1.1.0 sale cuando el contenido está cargado, los tests pasan y la app se ve bien en iPad. **No** se espera a que Samuel revise las 30 combinaciones.
- **Frentes:** 4-3-4, 3-4-4, 4-2-5, 3-3-5, 3-5-3, 5-3-3.
- **Nickel** (4-2-5 y 3-3-5): del lado de la **strength**, sobre el slot fuerte.
- **Híbrido** (3-5-3 y 5-3-3): el **OLB del lado de la strength** (Spur/Bandit) toma el rol del DB faltante en Cover 2, 4 y 6, con `hybrid: true`. En Cover 3 sigue como LB en el curl/flat.
- **Covers** (solo la versión base):
  - **Cover 0:** CBs en man sobre los #1. El defensor más cercano a cada uno cubre en man al #2 strong, al #2 weak y al RB. FS sobre el #3 si existe. Todos los demás hacen blitz o rush. Sin safety profundo.
  - **Cover 2:** zona. CBs en el flat, safeties en las dos mitades profundas, LBs en hook/curl y hole.
  - **Cover 3:** Sky (como v1.0.0).
  - **Cover 4:** quarters. Los 4 DBs en cuartos profundos, sin pattern match.
  - **Cover 6:** quarters hacia la **strength**, Cover 2 (half + CB en el flat) hacia el lado débil.
  - Tampa 2, Sky/Buzz/Cloud y pattern match quedan para la fase 2.
- **Formaciones:**
  - **Shotgun 2x2:** la de v1.0.0.
  - **Shotgun 3x1:** 3 receptores abiertos con splits normales.
  - **Trips:** 3 receptores más pegados, con el slot reducido.
  - **Bunch:** 3 receptores apiñados.
  - **Pro/I-Form:** TE, FB y RB en I, QB bajo center.
  - **Empty 3x2:** 5 receptores, sin RB.
- **Arrastrar jugadores:** desde la v1.4.0, ofensa y defensa, antes y después del snap; el rol (zona o man) no cambia. Post-snap, un defensor fuera de su zona abre una ventana. Los cambios se borran solos al cambiar frente, cover, formación o hash, y también con el botón **Reset**.
- **Modo Verificar** (`src/features/verify/`):
  - Una tabla por frente + cover con los 11 defensores: rol, zona y profundidad.
  - Se verifica contra **Shotgun 2x2 con balón al centro**; la nota guarda qué formación estaba viendo.
  - Cada fila se marca ✔ OK o ✘ Corregir, con nota. El estado se guarda en el dispositivo (`localStorage`).
  - Botón "Copiar resumen" genera texto para pegar en el chat.

**v1.2.0, Comparar (decisiones 2026-11-10):**
- Se compara **una cosa a la vez**: Cover, Formación, Frente o Hash. Lo demás es igual en los dos campos (selectores "A y B").
- Halo blanco = cambia; lo que no cambia se atenúa (botón "Resaltar cambios"). Lista "Qué cambia" debajo de los campos.
- Pre/post-snap, barra espaciadora y selección compartidos entre los dos campos. Sin arrastre.

**v1.3.0, Whiteboard (construido 2026-11-10):**
- Más uso en vivo que preparado.
- Plantillas de formación y jugadores ofensivos arrastrables.
- Menú con 12 rutas: slant, out, go, fade, post, curl, flat, wheel, screen, checkdown, dig, comeback. También se pueden dibujar punto por punto.
- Toggle de línea **sólida / punteada** para el motion y un **círculo punteado** para la posición antes del snap.
- Lápiz libre, borrador, deshacer/rehacer.
- Overlay de frente + cover que se recalcula al mover receptores. Toggle para mostrar u ocultar la defensa.
- Solo formación + concepto de ruta, sin profundidades exactas.
- Decisiones de la construcción: la pizarra actual **se guarda sola** en el dispositivo (decisión de Samuel); la biblioteca con varias jugadas llega en v1.6.0. Herramientas: Mover, Ruta a mano, Lápiz, Borrador. "Marcar pre-snap" deja el círculo punteado y la línea punteada del motion sigue al jugador. El estilo sólida/punteada aplica a lo siguiente que dibujes y a la ruta del jugador elegido. Elegir una plantilla borra rutas y motion; cambiar el hash recorre todo con el balón. Un elegible dentro de la caja y detrás de la línea cuenta como back.

**v1.4.0, decisiones (2026-12-28):**
- **Ventana:** zona con contorno blanco punteado, sin relleno, y "Ventana abierta: zona (defensor)". Se abre si el defensor sale de su zona y queda a 3 yd o más de su lugar.
- **Respuesta oculta:** anillo neutro para todos, incluido el híbrido. Presentar empieza oculto y se vuelve a ocultar con cada cover nuevo.
- **Quiz:** se marca lo que contestó el grupo, en voz alta; sin nombres de jugadores. Si dos covers se ven iguales en pre-snap (2 yd o menos), valen los dos.
- **Versión nueva:** se activa al cerrar y abrir. Sin botón de actualizar, y sin aviso en Presentar ni Quiz.
- **Respaldo:** Agregar conserva las marcas de este iPad si chocan y no toca la Pizarra; Reemplazar pregunta antes.

**v1.5.0, decisiones (2026-12-28; las marcadas con * las tomó Claude y faltan de confirmar):**
- **Cover 3 a secas ya no existe en los datos:** son `cover-3-sky`, `cover-3-buzz` y `cover-3-cloud`. Lo guardado con `cover-3` se lee como Buzz en 4-2-5 y 3-3-5, y como Sky en los demás.
- **Ajuste:** abre en Base*, y el de Trips vale también para 3x1, Trips con TE y Empty*. Se recuerda; si la formación no tiene ajuste se ve en Base y dice por qué. Tabla en `docs/CONTENT-GUIDE.md`.
- **Cover 1*:** CBs por fuera; en 5-3-3 rushean 5 y nadie queda en el hole.
- **Ficha:** se abre al tocar, nunca al arrastrar ni con la respuesta oculta. En Coberturas toma el lugar del panel; en vertical va bajo el campo.
- **Quiz:** Cover 1, Buzz y Cloud empiezan apagados; se pregunta "Cover 3" y la variante es opcional.

**Fuera de alcance por ahora:** shifts, substituciones (Samuel los simula con líneas punteadas), Tampa 2, login/nube, analítica, datos de jugadores y rediseño para teléfono.

## Stack y comandos
Vite 8 + React 19 + TypeScript + Tailwind 4 + Zustand + Vitest. Sin backend. Fuentes autohospedadas con `@fontsource`.

```bash
export PATH="$HOME/.local/node/bin:$PATH"   # Node NO está en el PATH por defecto (ver Entorno)
npm run dev       # desarrollo
npm test          # tests del motor y del guardado (Vitest)
npm run build     # tsc -b + vite build → dist/
npx eslint .      # lint
npm run test:e2e  # pruebas en Chrome sobre dist/ (primero build)
npm run preview   # sirve dist/ en /db-coach-app/
```

## Layout
```
CLAUDE.md, README.md, CHANGELOG.md
docs/SOP.md             procedimientos: contenido, desarrollo, release, uso en práctica
docs/ARCHITECTURE.md    capas y coordenadas
docs/CONTENT-GUIDE.md   cómo editar frentes/covers/formaciones (atajos de roles.ts)
docs/source/            documentos/PDFs del coach (solo en la Mac, git los ignora)
docs/adr/               decisiones de fondo; GLOSSARY.md tiene el vocabulario
.github/workflows/deploy.yml   main y release/** → lint + test + build; solo main publica en GitHub Pages
src/
  app/                  App.tsx (header, tabs por URL), Footer.tsx, offline.ts (estado sin internet), InstallDialog.tsx, ErrorBoundary.tsx, StorageNotice.tsx (avisos de guardado)
  features/coverage-lab/  CoverageLab.tsx (controles + estados), Diagram.tsx (capas del campo), openInWhiteboard.ts
  features/present/     PresentPage.tsx (pantalla completa), useWakeLock.ts
  features/quiz/        QuizPage.tsx, QuizSetupForm.tsx, QuizQuestion.tsx, QuizSummary.tsx, pool.ts (situaciones), answers.ts
  features/backup/      backup.ts (exportar, revisar, aplicar), BackupDialog.tsx, saveFile.ts
  features/compare/     ComparePage.tsx (situación, dos campos, lista Qué cambia), compare.ts (dimensiones y opciones)
  features/whiteboard/  Whiteboard.tsx (herramientas, configuración, menú de rutas), BoardCanvas.tsx (campo, arrastre, lápiz, borrador)
  features/shared/      situation.ts (única definición de situación) y solve.ts: situación → alignDefense → SolveResult (con aviso si falta la combinación); CoverOptions, AdjustOption y DbCard (cover, ajuste y ficha, iguales en todos los tabs)
  features/verify/      VerifyMode.tsx (matriz, diagrama, lista), checklist.ts (+ test): tabla, progreso, resumen
  components/field/     Field.tsx (campo SVG), Players.tsx, Overlays.tsx (zonas, flechas, man), DefenseLayer.tsx (la defensa, igual en todos los campos), useFieldGestures.ts (tocar, arrastrar, dibujar, teclado), useSketch.ts y Strokes.tsx (lápiz temporal), Legend.tsx
  components/ui/        buttons.ts (clases de botones), Dialog.tsx y ConfirmDialog.tsx, CheckGroup.tsx (elegir varios), OptionGroup.tsx (botones tipo radio, 44px mínimo), SegmentedSwitch.tsx (parte de un panel), SelectField.tsx, SnapToggle.tsx, FieldHeading.tsx (título de alto fijo), useSnapShortcut.ts, useMediaQuery.ts
  engine/               lógica pura, sin React
    types.ts            todos los tipos (AlignRule, Role, Assignment, DefenseSnapshot...)
    geometry.ts         medidas del campo, hashes NFHS, OL_SPACING, técnicas
    strength.ts         placeOffense, detectStrength, findReceiver
    zones.ts            resolveZone: elipses + punto de drop
    labels.ts           dónde va el nombre de cada zona sin tapar a nadie (+ test)
    moves.ts            límites al mover jugadores y ventanas (+ test)
    conceal.ts, focus.ts  respuesta oculta y Enfocar (view.test.ts)
    quiz.ts             buildQuestions: preguntas con semilla (+ test)
    diff.ts             diffSnapshots: qué cambia entre dos defensas (+ test)
    board.ts            whiteboard: resolveBoardOffense (quién es back), routeOffsets, borrador (+ test)
    adjust.ts           classifyShape (Trips, Bunch, Empty) y applyAdjustment (+ test)
    align.ts            alignDefense() / alignAgainst(): el corazón del motor (alineación, separate(), overrides, man con fallback)
    align.test.ts       tests: 48 combinaciones × 9 formaciones × 3 hashes
  data/                 contenido de football (lo que más se edita)
    fronts/             un archivo por frente + index.ts (los no listos van con available:false)
    coverages/index.ts  catálogo de covers, familias y variantes
    adjustments/        los 9 ajustes a Trips y Bunch, por responsabilidad
    cards.ts            fichas del DB por tipo de responsabilidad (+ test)
    formations/         un archivo por formación + index.ts
    assignments/        un archivo por frente: cover → jugador → { role, align?, hybrid? }; index.ts arma la matriz
    quiz.ts             tipos de pregunta y cuándo dos covers se ven iguales
    routes.ts           las 12 rutas del whiteboard ([dx, y], versión backfield)
    roles.ts            atajos: zone(), man(target, ...fallback), RUSH, BLITZ, tech(), apex(), onReceiver(), overBall(), onHash()
    positions.ts        etiquetas editables (short dentro del círculo, name en el panel)
    theme.ts            colores de zonas/roles/campo
  storage/              savedState(): lee y guarda en localStorage sin fallar ni perder el original (+ test y ejemplos por versión)
  store/fieldStore.ts   Zustand + persist: Coberturas ('db-coach:lab') y Presentar ('db-coach:present'); solo se guarda la situación
  store/quizStore.ts    Zustand + persist ('db-coach:quiz'): configuración y Quiz a medias
  store/compareStore.ts Zustand + persist ('db-coach:compare'): qué cambia, situación base, A, B, fase, seleccionado
  store/boardStore.ts   Zustand + persist (localStorage 'db-coach:whiteboard:v2'): pizarra, historial deshacer/rehacer, herramientas
  store/verifyStore.ts  Zustand + persist (localStorage 'db-coach:verify:v2'): marcas y notas de Verificar; los filtros no se guardan
e2e/                    pruebas en Chrome con servidor propio (fixtures.ts): campo, ajustes y ficha, quiz, respaldo, sin internet, accesibilidad
```

## Reglas de arquitectura
- **El contenido de football son datos.** Agregar un frente, un cover o una formación = editar `src/data/`, sin tocar componentes.
- `src/engine/` no importa React, y los componentes no contienen reglas de football.
- Flujo: `data/` → `alignDefense(front, coverageId, assignments, formation, hash)` → `DefenseSnapshot` → SVG.
- **Coordenadas en yardas:**
  - `x` va de 0 (sideline izquierdo) a 53.3, `y` desde la LOS (positivo hacia la defensa). En SVG, `sy(y) = -y`.
  - Vista estilo videojuego: campo vertical, ofensiva abajo.
- Las asignaciones usan **lados relativos** `'S'`/`'W'`, nunca izquierda/derecha. Strength = lado con más receptores; si empatan, el field; con balón al centro, la derecha.
- Receptores: `S1`/`S2`/`S3`/`W1`... de afuera hacia adentro, más `RB`. Si falta un receptor, la alineación cae al apex de su lado.
- Zonas profundas ancladas al campo (tercios, mitades, cuartos); zonas de abajo ancladas al sideline o al balón. El drop del curl/flat se recorre en el boundary.
- `OL_SPACING = 2.1` exagera la línea a propósito para que los círculos no se encimen. Las formaciones usan `OL_SPACING` para la OL.
- **Respaldo:** `SCHEMA_VERSION` (`features/backup/backup.ts`) sube en cada versión que cambie el formato o agregue covers, frentes o formaciones.
- **Sin internet:** nunca `skipWaiting` ni `selfDestroying`. Regresar a una versión anterior a la 1.4.0 tiene pasos propios en `docs/SOP.md`.
- **Guardado:** todo pasa por `src/storage/`. No cambies el formato de una llave publicada ni subas su `version`: un formato nuevo usa una llave nueva y deja la anterior intacta. Nunca `localStorage.clear()`. Cada versión agrega su ejemplo en `src/storage/__fixtures__/`.
- Ninguna acción cambia el alto de lo que está arriba del campo.
- Si un frente + cover no tiene asignaciones, se lanza `MissingAssignmentError` y la UI muestra un aviso en vez del diagrama.
- Todo cover nuevo necesita los 11 jugadores del frente; el test recorre las 48 combinaciones contra las 9 formaciones en los 3 hashes y falla si dos defensores quedan encimados.

## Diseño (antislop en modo DURING)
Los skills `antislop`, `antislop-layoutmobile`, `frontend-design`, `web-interface-guidelines` y `webapp-testing` se aplican mientras se construye. Cada release se entrega con su reporte PASS/FAIL del Delivery Gate.
- **Design Read:** herramienta de enseñanza para DBs de high school en TV/iPad, lenguaje de transmisión deportiva / videojuego. Diales: ENERGY 2 / RHYTHM 1 / MOTION 2. El movimiento solo se usa para mostrar el recorrido pre → post snap y se apaga con `prefers-reduced-motion`.
- **Tema oscuro fijo**, a propósito: en la TV la atención va al campo y no deslumbra.
- **Colores** (tokens en `src/index.css`):
  - Fondo `#0d1117`, paneles `#161b22` / `#1f2630`, bordes `#2d3540`, texto `#e6edf3`, texto secundario `#9ba6b4`.
  - Acento `#ffd23f`: selección y botones activos.
- **Tipografía:** Barlow Condensed (títulos, etiquetas, campo; estilo gráfico de transmisión) y Barlow (texto).
- **Colores de responsabilidad** (`data/theme.ts`): Deep `#2f80ed`, Hook/Curl `#a259ff`, Flat y Curl/Flat `#ffd23f`, Man `#ff4d4d`, Rush `#c9d1d9`, Blitz `#ff8a00`.
  - El anillo del defensor usa el color de su responsabilidad: es el motivo de identidad de la app.
  - **Híbrido** (decisión de Samuel para v1.1.0): letra en **rojo** y el borde del propio círculo **punteado**, en el color de su responsabilidad. Sustituye al anillo blanco extra de v1.0.0. La leyenda debe reflejarlo.
- **No hay logo:** "DB Coach" va como texto. El icono de la pantalla de inicio son las letras "DB" amarillas (decisión de Samuel, 2026-12-28) y no se usa dentro de la app. No crees logos, íconos ni imágenes sin preguntar.
- Botones de 44px mínimo, foco visible, controles navegables con teclado. La barra espaciadora alterna el snap.
- Controles que aún no existen: se ven deshabilitados con la nota de la versión en que llegan. Nada de botones muertos.

## Versiones, ramas y release
- **SemVer desde 1.0.0.** La versión está en `package.json` y se muestra en el footer vía `__APP_VERSION__`.
- **Ramas:**
  - `release/X.Y.Z` agrupa el trabajo de una versión.
  - Dentro, o para cambios sueltos: `feat/…`, `fix/…`, `content/…`.
  - Nunca trabajes directo en `main`.
- **Release:**
  1. Subir la versión en `package.json`.
  2. Agregar la entrada en `CHANGELOG.md` (en español, formato Keep a Changelog).
  3. Merge a `main`, que dispara el deploy automático.
  4. `git tag -a vX.Y.Z` y `git push origin vX.Y.Z`.
  5. Samuel crea el GitHub Release desde la web, porque no hay `gh`.
- Commits en español, con la línea de atribución que indique el system reminder.
- **Verificación antes de entregar:**
  - Correr `npm test`, `npm run build`, `npm run test:e2e`, `npx eslint .` y `npm audit`.
  - Paquetes nuevos: versión exacta, con más de 7 días de publicada (`npm install --ignore-scripts --before=AAAA-MM-DD`) y revisando el lockfile.
  - Correr `npm run preview` y revisar con Playwright usando Chrome: iPad horizontal 1180×820 y vertical, teléfono 390×844, escritorio.
  - Comprobar que no haya overflow horizontal ni errores de consola.
  - Hacer click-through de cada control.

## Entorno (Mac de Samuel)
- La ruta del proyecto tiene `:` ("APPS : WEB") y eso rompe el PATH que arma `npx`/`npm run` para `node_modules/.bin`. Si un binario "no se encuentra", llámalo directo: `node node_modules/vitest/vitest.mjs run`, `node node_modules/typescript/bin/tsc -b`, `node node_modules/eslint/bin/eslint.js .`, `node node_modules/vite/bin/vite.js build|preview`.
- macOS 13 Intel: Homebrew no funciona aquí (Tier 3). **Node 22** está instalado desde nodejs.org en `~/.local/node` y **no está en el PATH** de los shells no interactivos: antepón `export PATH="$HOME/.local/node/bin:$PATH"`.
- No hay `gh`. `git push` funciona con la credencial de GitHub de VS Code. GitHub Pages ya está activado con el source "GitHub Actions".
- Verificación visual: instala `playwright-core` en el scratchpad (no en el proyecto) y lánzalo con `chromium.launch({ channel: 'chrome' })`.

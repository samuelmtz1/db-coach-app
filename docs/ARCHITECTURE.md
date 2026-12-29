# Arquitectura

Principio: **el contenido de football son datos, no código.**

```
src/data/  ──►  src/engine/alignDefense()  ──►  src/components/field/  (SVG)
 (qué)            (cómo, función pura)            (dibujo)
```

| Carpeta | Qué contiene |
|---|---|
| `src/data/` | Frentes, covers, formaciones, asignaciones, nombres de posiciones, colores. Es lo que más se edita. |
| `src/engine/` | Lógica pura y con tests: geometría del campo, strength, zonas, alineación. No importa React. |
| `src/components/field/` | El campo y sus piezas en SVG (jugadores, zonas, flechas, leyenda). |
| `src/components/ui/` | Controles reutilizables. |
| `src/features/` | Un folder por tab (`coverage-lab/`, `compare/`, `whiteboard/`, `quiz/`, `verify/`), más `present/` y `backup/`. `shared/solve.ts` une datos y motor para una situación. |
| `src/store/` | Estado de la app (Zustand). |
| `src/storage/` | Todo lo que se lee y se guarda en el dispositivo pasa por aquí. |
| `src/app/` | Layout, header y navegación. |

## Coordenadas
Todo se mide en yardas.
- `x`: 0 = sideline izquierdo, 53.3 = sideline derecho (vista con la ofensiva abajo).
- `y`: 0 = LOS, positivo hacia la defensa.

Los hashes de high school están a 17.78 yd (53'4") de cada sideline. La línea ofensiva se dibuja más abierta que la real (`OL_SPACING`) para que los círculos no se encimen.

## Flujo de `alignDefense`
1. `placeOffense`: ubica a la ofensiva según el hash.
2. `detectStrength`: lado con más receptores (si empatan, el lado del field) y numeración #1, #2, #3 de afuera hacia adentro.
3. Para cada defensor del frente: toma su asignación del cover y calcula la alineación pre-snap (`AlignRule`), con su etiqueta en palabras (`alignLabel`).
4. `separate`: si dos alineaciones caen encimadas (Bunch, Trips), las abre lo justo (`MIN_GAP`).
5. Aplica los `moves.pre` (jugadores arrastrados antes del snap): cambian `pre`, no el rol. `auto` guarda la posición de regla. Si se mueve a la ofensa, la defensa se alinea contra la nueva colocación.
   Con un ajuste, `applyAdjustment` (`adjust.ts`) cambia aquí a quienes toca: alineación, zona recorrida, línea de ayuda y nota. `classifyShape` reconoce Trips, Bunch y Empty por la posición de los receptores, así que también funciona en Whiteboard.
6. Destino post-snap: zona, man, rush o blitz. Un man sin receptor prueba su `fallback` y, si no hay nadie, hace blitz.
7. Aplica los `moves.post`: `spot` es dónde terminó cada quien. Si un defensor queda fuera de su zona y a 3 yd o más de su lugar, `window` marca la zona abierta (`moves.ts`, `leavesWindow`).

## Whiteboard (`engine/board.ts`)
- La ofensiva del pizarrón son puntos libres. `resolveBoardOffense` decide quién es back: un elegible dentro de la caja (balón ± tackle + 1.5 yd) y a 2.5 yd o más detrás de la LOS. Con eso, `alignAgainst(front, cover, assignments, offense, ball)` alinea la defensa igual que en Coberturas (hay un test que lo compara).
- Rutas del menú: `data/routes.ts`. `routeOffsets` las convierte en offsets desde el jugador: `dx` positivo = hacia su sideline; `y` desde la LOS (`from: 'los'`) o desde el jugador (`from: 'start'`, screens).
- Nada arriba del campo puede cambiar de alto mientras se arrastra (la línea de strength va debajo): si el campo se recorre a media jugada, el dedo cae en otra yarda.

## Respuesta oculta, Enfocar y Quiz
- `engine/conceal.ts`: `concealSnapshot` quita del snapshot todo lo que delata el cover. La pantalla dibuja ese objeto, así que no hay nada que esconder con estilos.
- `engine/focus.ts`: qué parte del campo se ve y a quién se atenúa.
- `engine/quiz.ts`: `buildQuestions(pool, config, seed)`. La misma semilla da la misma serie, por eso solo se guardan la semilla y las marcas. Cada situación se usa una vez. `data/quiz.ts` dice cuántas yardas separan a dos covers que "se ven iguales".
- `components/field/useFieldGestures.ts`: un solo lugar para tocar, arrastrar, dibujar y mover con teclado, en los campos que lo usan.

## Nombres de zona (`engine/labels.ts`)
`placeZoneLabels(snap)` busca, dentro de cada zona, el lugar libre más cercano a su parte de arriba. `labels.test.ts` lo revisa con los anchos reales de Barlow Condensed en todas las situaciones. `components/field/DefenseLayer.tsx` dibuja la defensa en los 4 tabs y pone los nombres hasta arriba.

## Comparar (`engine/diff.ts`)
`diffSnapshots(a, b)` cruza las dos defensas por id de jugador (los ids son iguales en todos los frentes). Estado de cada defensor, en este orden de prioridad:
- `role`: cambia `roleLabel` (o si es híbrido).
- `align`: cambia `alignLabel` o la profundidad en 1 yd o más.
- `moved`: misma regla, pero la alineación de regla se recorre `MOVE_STEP` (1.5 yd) o más medida desde el balón. Así un cambio de hash no marca a la DL, que se mueve con el balón.
- `onlyA` / `onlyB`: el jugador existe solo en un frente.
- `same`.

## Estado
- `store/fieldStore.ts`: Coberturas (`db-coach:lab`) y Presentar (`db-coach:present`), con el mismo código. Se guarda solo la situación; fase, selección, movimientos y respuesta oculta no.
- `store/quizStore.ts`: tab Quiz (`db-coach:quiz`). Configuración y Quiz a medias, que solo sigue en la misma versión de la app.
- `store/compareStore.ts`: tab Comparar. Se guardan qué cambia, A, B y la situación (`db-coach:compare`); fase y selección no.
- `store/boardStore.ts`: tab Whiteboard. `doc` (formación, hash, jugadores, rutas, trazos; `schemaVersion: 1`) con historial `past`/`future` para deshacer. `commit` = un paso; `beginGesture` + `live` = arrastres y trazos (un paso por gesto). Se guardan `doc` y `ui` en `localStorage` (`db-coach:whiteboard:v2`); el historial no.
- `store/verifyStore.ts`: tab Verificar. Se guarda en `localStorage` (`db-coach:verify:v2`) con `persist` de Zustand. Los ajustes usan la llave `ajuste|<id>`.
  Cada marca guarda un `snapshot` (rol | alineación | profundidad); si el contenido cambia, la marca queda como "cambió, revísalo otra vez".
- `features/verify/checklist.ts`: lógica pura de Verificar (tabla, progreso, resumen), con tests.

## Guardado (`src/storage/`)
- `savedState(clean, label?)` es el almacenamiento de cada store: limpia lo que lee y nunca lanza errores. Un id desconocido abre el valor inicial.
- Si algo no se puede leer, copia el original a `<llave>:original` (`-2`, `-3`...) antes de escribir. Si la copia no cabe, no escribe encima.
- `app/StorageNotice.tsx` avisa si no se puede guardar o si algo no se pudo leer. `app/ErrorBoundary.tsx` muestra una salida si una pantalla falla.
- Regla: no se cambia el formato de una llave publicada ni se sube su `version`. Un formato nuevo usa una llave nueva y deja la anterior intacta, para que una versión vieja siga abriendo lo suyo.
- `COPIED_FROM`: Pizarra y Verificar pasaron a llaves `:v2` en la v1.5.0, porque "Cover 3" se dividió en variantes. La primera vez se copia lo de la llave vieja, que nunca se vuelve a escribir. Coberturas, Comparar y Quiz siguen en su llave: solo cambian ids, y un id viejo se traduce al leer.
- `replaceStored` escribe varias llaves de una pieza (importar un respaldo): guarda lo anterior en `db-coach:importing` y, si falla o se cierra la app, lo regresa.
- `followOtherWindows`: con dos ventanas abiertas, la que quedó atrás carga lo nuevo antes de guardar (Pizarra y Verificar).
- `eraseAll` borra solo las llaves de esta app y sus copias.
- `__fixtures__/` tiene un ejemplo de lo que guardó cada versión; los tests los abren todos.

## Respaldo (`features/backup/`)
Un JSON con la Pizarra y lo de Verificar. `readBackup` es estricto: si algo no cuadra, rechaza el archivo completo. `SCHEMA_VERSION` sube en cada versión que cambie el formato o agregue ids (covers, frentes, formaciones).

## Sin internet
`vite-plugin-pwa` genera `sw.js` con la lista de archivos. `registerType: 'prompt'` y ningún botón: la versión nueva se activa cuando se cierran todas las ventanas. `app/offline.ts` lleva el estado que muestra el pie. Nunca usar `selfDestroying` ni `skipWaiting`: recargan la app abierta o la dejan sin uso sin internet.

## Pruebas en Chrome (`e2e/`)
Corren sobre `dist/` con un servidor propio que se puede apagar o "publicar" otra versión a media prueba. Todas fallan si hay un error en consola o una petición a otro dominio.

## Protección de la página
`vite.config.ts` agrega al build la política de contenido (solo se carga lo del propio dominio) y `licencias.txt`.

## Tabs
`app/App.tsx` lee el tab de la URL (`#coberturas`, `#comparar`, `#whiteboard`, `#quiz`, `#verificar`; `#presentar` va sin tabs).

Versión de la app: `package.json` → `__APP_VERSION__` (definido en `vite.config.ts`) → pie de página.

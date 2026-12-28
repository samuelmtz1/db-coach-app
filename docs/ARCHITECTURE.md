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
| `src/features/` | Un folder por tab (`coverage-lab/`, `compare/`, `whiteboard/`, `verify/`). `shared/solve.ts` une datos y motor para una situación. |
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
5. Aplica los `overrides` (defensores arrastrados a mano): cambian `pre`, no el rol. `auto` guarda la posición de regla.
6. Destino post-snap: zona, man, rush o blitz. Un man sin receptor prueba su `fallback` y, si no hay nadie, hace blitz.

## Whiteboard (`engine/board.ts`)
- La ofensiva del pizarrón son puntos libres. `resolveBoardOffense` decide quién es back: un elegible dentro de la caja (balón ± tackle + 1.5 yd) y a 2.5 yd o más detrás de la LOS. Con eso, `alignAgainst(front, cover, assignments, offense, ball)` alinea la defensa igual que en Coberturas (hay un test que lo compara).
- Rutas del menú: `data/routes.ts`. `routeOffsets` las convierte en offsets desde el jugador: `dx` positivo = hacia su sideline; `y` desde la LOS (`from: 'los'`) o desde el jugador (`from: 'start'`, screens).
- Nada arriba del campo puede cambiar de alto mientras se arrastra (la línea de strength va debajo): si el campo se recorre a media jugada, el dedo cae en otra yarda.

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
- `store/labStore.ts`: tab Coberturas. Se guarda solo la situación (`db-coach:lab`); fase, selección y overrides no.
- `store/compareStore.ts`: tab Comparar. Se guardan qué cambia, A, B y la situación (`db-coach:compare`); fase y selección no.
- `store/boardStore.ts`: tab Whiteboard. `doc` (formación, hash, jugadores, rutas, trazos; `schemaVersion: 1`) con historial `past`/`future` para deshacer. `commit` = un paso; `beginGesture` + `live` = arrastres y trazos (un paso por gesto). Se guardan `doc` y `ui` en `localStorage` (`db-coach:whiteboard`, versión 1); el historial no.
- `store/verifyStore.ts`: tab Verificar. Se guarda en `localStorage` (`db-coach:verify`, versión 1) con `persist` de Zustand.
  Cada marca guarda un `snapshot` (rol | alineación | profundidad); si el contenido cambia, la marca queda como "cambió, revísalo otra vez".
- `features/verify/checklist.ts`: lógica pura de Verificar (tabla, progreso, resumen), con tests.

## Guardado (`src/storage/`)
- `savedState(clean, label?)` es el almacenamiento de cada store: limpia lo que lee y nunca lanza errores. Un id desconocido abre el valor inicial.
- Si algo no se puede leer, copia el original a `<llave>:original` (`-2`, `-3`...) antes de escribir. Si la copia no cabe, no escribe encima.
- `app/StorageNotice.tsx` avisa si no se puede guardar o si algo no se pudo leer. `app/ErrorBoundary.tsx` muestra una salida si una pantalla falla.
- Regla: no se cambia el formato de una llave publicada ni se sube su `version`. Un formato nuevo usa una llave nueva y deja la anterior intacta, para que una versión vieja siga abriendo lo suyo.
- `__fixtures__/` tiene un ejemplo de lo que guardó cada versión; los tests los abren todos.

## Protección de la página
`vite.config.ts` agrega al build la política de contenido (solo se carga lo del propio dominio) y `licencias.txt`.

## Tabs
`app/App.tsx` lee el tab de la URL (`#coberturas`, `#comparar`, `#whiteboard`, `#verificar`).

Versión de la app: `package.json` → `__APP_VERSION__` (definido en `vite.config.ts`) → pie de página.

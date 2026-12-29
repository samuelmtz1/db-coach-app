# Changelog

Todas las versiones siguen [SemVer](https://semver.org/lang/es/): `MAYOR.MENOR.PARCHE`.
- **PARCHE**: correcciones de contenido o bugs.
- **MENOR**: funcionalidad nueva compatible (tab, frente, cover, formación).
- **MAYOR**: cambios que rompen lo anterior (p. ej. formato de jugadas guardadas).

## [1.5.0] - Sin publicar
### Agregado
- **Cover 1** en los 6 frentes: man con el FS solo en el centro profundo. Quien se queda sin hombre ayuda en el hole.
- **Variantes de Cover 3**: Sky, Buzz y Cloud. Con Cover 1, de 30 combinaciones a 48.
- **Ajustes** a Trips (también 3x1, Trips con TE y Empty) y a Bunch: 9, uno por cover o grupo de covers. Se prenden con **Base / Con ajuste** en Coberturas y Whiteboard, y dicen en una línea qué cambia. Si no hay ajuste, dicen por qué.
- **Ficha del DB**: al tocar a un defensor se ve qué ve (ojos), leverage, ayuda y error común. En Presentar sale en la esquina contraria al defensor. No aparece con la respuesta oculta.
- Tres formaciones: **Ace 2x2**, **Trips con TE** y **Stack 2x2**.
- Comparar: **Ajuste**, para ver Base contra Con ajuste.
- Verificar: los 9 ajustes se revisan aparte, una sola vez para los 6 frentes.
- Quiz: opción de pedir la variante de Cover 3. Cover 1, Buzz y Cloud empiezan apagados.
### Cambiado
- Coberturas: el panel se divide en **Defensa** y **Ofensiva** para que todo quepa sin bajar la página.
- La Cover 3 de 4-2-5 y 3-3-5 ahora se llama **Buzz**, que es lo que ya dibujaba. La alineación es la misma y tus marcas de Verificar se conservan.
- Lo guardado en Whiteboard y Verificar pasa a llaves nuevas. Las anteriores quedan intactas, por si se regresa a la v1.4.1.
- Un respaldo hecho en esta versión no se puede importar en una anterior. Los anteriores sí se importan aquí.

## [1.4.1] - 2026-12-28
### Agregado
- Icono de la app para la pantalla de inicio: letras "DB" amarillas sobre el fondo oscuro.

## [1.4.0] - 2026-12-28
### Agregado
- **Mover a cualquier jugador**, de la ofensa o la defensa, en pre-snap y en post-snap (Coberturas, Presentar y Whiteboard). Si en post-snap un defensor queda fuera de su zona, la zona se marca como **ventana abierta** y dice de quién era.
- **Presentar**: el campo a pantalla completa, con letra de TV. Anterior, Siguiente, Al azar, Snap, Enfocar y Lápiz; flechas y barra espaciadora en teclado. Pide al iPad que no apague la pantalla.
- **Ocultar respuesta** (Coberturas y Presentar): sin colores ni nombre del cover hasta el snap. El híbrido se ve como los demás.
- **Quiz** para el grupo: "¿Qué cover es?", "¿Cuál es tu zona o tu hombre?" y "¿Quién está mal alineado?". Las respuestas salen del motor, ninguna situación se repite y, si dos covers se ven iguales en pre-snap, valen los dos. Reloj y marcador por equipos opcionales. Al final, lista de lo que falló con enlace a Coberturas.
- **Enfocar**: solo el lado strong, solo el weak o solo los DBs.
- **Lado de la formación**: 3x1, Trips, Bunch, Pro / I-Form y Empty hacia la izquierda o la derecha.
- **Lápiz** temporal sobre Coberturas, Comparar y Presentar: los trazos se borran al cambiar de situación.
- **Abrir en Whiteboard** desde Coberturas, con lo que hayas movido.
- **Usar sin internet**: la app se guarda en el dispositivo y se puede instalar en el iPad. Una versión nueva espera a que cierres la app.
- **Respaldo** en el pie: exportar, importar (agregar marcas o reemplazar todo) y borrar lo guardado.
### Corregido
- Cover 2, 4 y 6: los safeties, y el híbrido que hace su trabajo en 3-5-3 y 5-3-3, se ajustan a la formación y al hash. Antes se paraban siempre en el mismo lugar. En Verificar, sus marcas aparecen como "cambió".
- Con la app abierta en dos ventanas, la que quedó atrás carga lo nuevo en lugar de guardar encima.
- El lector de pantalla dice las letras del círculo (FS, CB) además del nombre.
### Cambiado
- Pruebas en Chrome de toda la app, con revisión de accesibilidad. En GitHub también corren con el motor de Safari.

## [1.3.1] - 2026-12-28
### Corregido
- **Cover 2:** con el balón en un hash, un safety quedaba encima del Mike en post-snap. Los safeties caen a 15 yd y 2 yd por fuera del hash; el Mike, a 11 yd en el hole.
- **Cover 0:** cubre hasta 4 receptores de un lado (y Empty 5x0) con defensores que antes hacían blitz.
- Los nombres de zona ya no quedan debajo de un jugador ni encima de otro nombre.
- Las líneas de man, blitz y rush llevan borde oscuro para leerse en la TV. La leyenda usa los mismos trazos y agrega Drop.
- El campo ya no cambia de lugar al cambiar frente, cover, formación, hash o snap, ni al mover a un defensor.
- Un toque con un poco de deslizamiento selecciona en lugar de mover. Un segundo dedo o la palma ya no interrumpe lo que haces.
- Si no hay espacio para guardar o el navegador no lo permite, la app sigue funcionando y avisa. Antes fallaba.
### Agregado
- Coberturas y Comparar recuerdan lo último que viste.
- Whiteboard: al tocar a un receptor o a un back, sus 12 rutas aparecen en el panel. **Listo** regresa a la configuración.
- Verificar: filtros **Solo LB y DB** y **Solo 4-3-4**, encendidos al abrir (de 330 renglones a 35). El resumen incluye todas las marcas.
- Coberturas: el campo dice qué defensores moviste a mano, hasta que toques **Reset**.
- Si algo guardado está dañado, se abre lo que sí se puede leer y queda una copia del original.
- Licencias de las dependencias en el pie de página.
### Cambiado
- La página no puede cargar ni mandar nada a otro dominio.
- Cada rama `release/` pasa lint, tests y build en GitHub antes de llegar a `main`.
- Dependencias de desarrollo al día (12 avisos de seguridad resueltos; ninguno estaba en la app publicada).

## [1.3.0] - 2026-11-10
### Agregado
- Tab **Whiteboard** para usar en vivo:
  - Plantillas de las 6 formaciones y jugadores ofensivos que se arrastran (dedo, mouse o flechas del teclado).
  - Menú de 12 rutas para el jugador elegido: Slant, Out, Go, Fade, Post, Curl, Flat, Wheel, Screen, Checkdown, Dig y Comeback. Abren hacia el sideline del receptor y la ruta sigue al jugador si lo mueves. Flat, Wheel, Screen y Checkdown tienen versión para el RB.
  - **Ruta a mano**: rutas punto por punto.
  - Línea **sólida / punteada**. **Marcar pre-snap** deja un círculo punteado y una línea punteada marca el motion hasta donde arrastres al jugador.
  - **Lápiz** libre en blanco, amarillo o rojo, **Borrador**, **Deshacer / Rehacer** (⌘Z, ⇧⌘Z) y **Borrar dibujos**.
  - Overlay de la defensa (frente + cover, pre-snap y post-snap) que se recalcula al mover receptores: si el RB se abre, cuenta como receptor y la strength cambia. Botón para mostrarla u ocultarla.
  - La pizarra se guarda sola en el dispositivo (`db-coach:whiteboard`, `schemaVersion` 1).
### Cambiado
- Los 4 tabs ya están activos: Coberturas, Comparar, Whiteboard, Verificar.
- Motor: `alignAgainst()` alinea la defensa contra una ofensiva ya colocada; `alignDefense()` la usa por dentro.

## [1.2.0] - 2026-11-10
### Agregado
- Tab **Comparar**: dos campos lado a lado. Eliges qué cambia (Cover, Formación, Frente o Hash) y todo lo demás es igual en los dos.
- Los defensores que cambian llevan un halo blanco y el resto se atenúa con sus zonas y flechas. Botón **Resaltar cambios** para apagarlo.
- Lista **Qué cambia**: por defensor, responsabilidad y alineación en A y en B. Distingue "cambia responsabilidad", "cambia alineación", "misma regla, otro lugar" y "solo en A / B" (p. ej. el Nickel al comparar 4-3-4 con 4-2-5).
- Tocar un defensor lo selecciona en los dos campos y en la lista. Pre-snap / Post-snap y la barra espaciadora controlan los dos campos a la vez.
- Botón **Invertir A ⇄ B**.
### Cambiado
- El orden de los tabs: Coberturas, Comparar, Verificar.

## [1.1.0] - 2026-10-31
### Agregado
- Los 6 frentes (4-3-4, 3-4-4, 4-2-5, 3-3-5, 3-5-3, 5-3-3) con los 5 covers base (0, 2, 3, 4, 6): 30 combinaciones cargadas con la versión estándar, para revisar en el modo Verificar.
- Nickel del lado de la strength, sobre el slot fuerte (4-2-5 y 3-3-5).
- Híbridos: en 3-5-3 y 5-3-3, el OLB strong (Spur / Bandit) hace el trabajo del safety que falta en Cover 2, 4 y 6.
- 5 formaciones nuevas: Shotgun 3x1, Trips, Bunch, Pro / I-Form (TE, FB y RB) y Empty 3x2.
- Arrastrar defensores en pre-snap (dedo, mouse o flechas del teclado). El rol no cambia; una silueta marca la alineación de regla. Botón **Reset**, y los movimientos se borran solos al cambiar frente, cover, formación o hash.
- Tab **Verificar**: matriz de las 30 combinaciones, lista de los 11 defensores con rol, alineación y profundidad (Shotgun 2x2, balón al centro), marcas ✔ OK / ✘ Corregir con nota, diagrama de la combinación y botón **Copiar resumen** para pegar en el chat. Se guarda en el dispositivo.
- Cada defensor muestra su regla de alineación en palabras ("Apex strong", "Sobre el #1 weak, 1 yd por fuera").
### Cambiado
- Híbrido: letra en rojo y borde del círculo punteado en el color de su responsabilidad (antes, anillo blanco extra).
- Cover 0: si el receptor de un defensor no existe en la formación, toma su alterno (p. ej. el Will toma al FB en I-Form) o se suma al blitz.
- El apex ignora a un TE pegado y se ancla entre el TE y el #1.
- Si dos alineaciones caen encimadas (Bunch, Trips), el motor las separa lo justo para que no se tapen los círculos.
- Los tabs usan la URL (`#coberturas`, `#verificar`): recargar abre el mismo tab.

## [1.0.1] - 2026-10-30
### Agregado
- `CLAUDE.md`: overview, layout, decisiones, roadmap y entorno del proyecto, para continuar en sesiones nuevas sin perder contexto.
### Cambiado
- SOP: ramas `release/X.Y.Z` para agrupar el trabajo de cada versión.

## [1.0.0] - 2026-10-30
### Agregado
- Campo vertical estilo transmisión: hashes de high school (NFHS), números, LOS.
- Motor de alineación: detección de strength, numeración de receptores (#1, #2, #3), alineación por técnica, apex, receptor, balón y hash.
- Zonas Deep 1/3, 1/2, 1/4, Flat, Curl/Flat, Hook/Curl y Hole, ancladas al campo o al balón.
- Tab Coberturas con 4-3-4 + Cover 3 (Sky) vs Shotgun 2x2.
- Selector de hash (izquierdo, centro, derecho): la defensa se reajusta sola.
- Toggle Pre-snap / Post-snap con recorrido de cada defensor a su zona. Barra espaciadora como atajo.
- Panel de responsabilidad al tocar un defensor.
- Deploy automático a GitHub Pages.

[1.1.0]: https://github.com/samuelmtz1/db-coach-app/releases/tag/v1.1.0
[1.0.1]: https://github.com/samuelmtz1/db-coach-app/releases/tag/v1.0.1
[1.0.0]: https://github.com/samuelmtz1/db-coach-app/releases/tag/v1.0.0

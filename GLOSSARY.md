# DB Coach

Herramienta con la que Samuel enseña a corners y safeties de high school a leer, identificar y ajustar coberturas, desde un iPad conectado a una TV.

## Language

### Lo que se ve en el campo

**Situación**:
La combinación de **Frente**, **Cover**, **Formación** y hash que define un diagrama.
_Avoid_: Jugada, escenario

**Frente**:
Los 11 defensores por línea, linebackers y backs (por ejemplo 4-3-4), con su alineación base.
_Avoid_: Defensa, esquema

**Cover**:
La cobertura que asigna una **Responsabilidad** a cada defensor. Los nombres quedan en inglés (Cover 3, Cover 6).
_Avoid_: Cobertura (en etiquetas de la interfaz)

**Combinación**:
Un **Frente** con un **Cover**, sin **Formación** ni hash. Es la unidad que Samuel revisa en Verificar.
_Avoid_: Situación

**Formación**:
Dónde se alinean los jugadores ofensivos.
_Avoid_: Set, ofensiva

**Strength**:
El lado con más receptores. Si empatan, el lado del field; con el balón al centro, la derecha. Define strong y weak.
_Avoid_: Lado fuerte

**Alineación**:
Dónde se para un defensor en pre-snap.
_Avoid_: Posición (que es el puesto: CB, FS, Mike)

**Responsabilidad**:
Lo que hace un defensor en post-snap: una zona, un hombre, rush o blitz.
_Avoid_: Rol, asignación (en la interfaz)

**Drop**:
El recorrido de un defensor de su **Alineación** al punto donde juega su zona.

**Híbrido**:
Un linebacker que toma la **Responsabilidad** de un back en frentes con 3 DBs.

**Familia**:
Los covers que comparten número: Cover 3 agrupa Sky, Buzz y Cloud. Los demás son una familia de uno.
_Avoid_: Tipo de cover

**Variante**:
Cada forma de jugar una **Familia**: Sky, Buzz o Cloud.
_Avoid_: Subcover, versión (que es de la app)

**Ajuste**:
Lo que cambia de un **Cover** contra Trips o Bunch. Sin él, el cover se ve en **Base**.
_Avoid_: Variante, check

**Base**:
Un **Cover** como se juega contra 2x2, sin **Ajuste**.

**Poach**:
**Ajuste** en que el safety weak toma al #3 strong si corre vertical.

**In/out**:
**Ajuste** contra Bunch en que dos defensores se reparten al que sale y al que entra.

**Ficha**:
Lo que se le explica a un defensor: ojos, leverage, ayuda y error común.
_Avoid_: Panel, tarjeta

### Variantes de Cover 3

Se distinguen por quién juega el curl/flat o el flat del lado strong.

**Sky**:
El SS, o el **Híbrido** que hace su trabajo, toma el curl/flat strong.

**Buzz**:
El SS baja al hook/curl strong y un linebacker o el Nickel toma el curl/flat strong.
_Avoid_: Sky (así se llamaba, por error, en 4-2-5 y 3-3-5 hasta la v1.4.1)

**Cloud**:
El CB strong toma el flat y un safety cubre su tercio profundo.

### La sesión

**Sesión**:
El rato en que Samuel enseña a sus DBs con el iPad conectado a la TV.
_Avoid_: Práctica, clase

**Quiz**:
Preguntas que el grupo contesta en voz alta y Samuel marca en la pantalla; la respuesta se revela en el campo.
_Avoid_: Examen, test

### Lo que se guarda

**Pizarra**:
El dibujo abierto en Whiteboard, con jugadores, rutas, motion y trazos.
_Avoid_: Whiteboard (cuando se habla del dibujo y no del tab)

**Jugada**:
Una **Pizarra** guardada con nombre.
_Avoid_: Situación

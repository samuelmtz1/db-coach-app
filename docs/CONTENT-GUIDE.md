# Guía de contenido

Cómo agregar o corregir frentes, covers y formaciones. Todo vive en `src/data/`.

## Lados: strong y weak
Las asignaciones usan `'S'` (strong) y `'W'` (weak), no izquierda/derecha. El motor decide qué lado es cuál según la formación, así una sola asignación sirve para cualquier formación y hash.

## Receptores
`S1` = #1 del lado strong (el más abierto), `S2` = #2 (hasta `S5`), `W1` = #1 weak, `RB` = el corredor, `FB` = el segundo back (I-Form).

## Reglas de alineación (`src/data/roles.ts`)
| Atajo | Significado | Ejemplo |
|---|---|---|
| `tech(t, lado, prof)` | Técnica sobre la OL | `tech(5, 'S')` = 5-tech strong |
| `onReceiver(rec, leverage, prof)` | Sobre un receptor; leverage + = por fuera | `onReceiver('S1', 1, 7)` |
| `apex(lado, prof)` | Entre el #2 y el último hombre de la línea | `apex('S', 7)` |
| `overBall(dx, prof, lado?)` | Relativo al balón | `overBall(0, 13)` |
| `onHash(lado, dx, prof)` | Relativo al hash; dx + = hacia el sideline | `onHash('W', 0, 12)` |

## Roles
| Atajo | Significado |
|---|---|
| `zone('deepThird', 'S')` | Zona. Tipos: `deepThird`, `deepHalf`, `deepQuarter` (+ `'outside'`/`'inside'`), `flat`, `curlFlat`, `hookCurl`, `hole`, `deepMiddle`. Lado: `'S'`, `'W'` o `'M'` (medio). |
| `man('S2')` | Man sobre ese receptor. Si no existe en la formación, hace blitz. |
| `man('W2', 'FB', 'S4')` | Man sobre el #2 weak; si no hay, sobre el FB; si tampoco, sobre el #4 strong; si no hay nadie, blitz. Se alinea sobre quien termine cubriendo. |
| `manOrHole('S2')` | Igual que `man`, pero si no hay a quién cubrir ayuda en el hole (Cover 1). |
| `RUSH` | Rush |
| `BLITZ` | Blitz |

## Ejemplo: corregir un jugador
"En 4-3-4 Cover 3, el SS debe alinearse a 8 yardas":

```ts
// src/data/assignments/4-3-4.ts
SS: { role: zone('curlFlat', 'S'), align: apex('S', 8) },
```

## Agregar un cover a un frente
En `src/data/assignments/<frente>.ts` (un archivo por frente) agrega una entrada con **los 11 jugadores** del frente:

```ts
'4-3-4': {
  'cover-3-sky': { ... },
  'cover-2': {
    DE_S: { role: RUSH },
    // ...los 11
  },
},
```

y marca el cover como `available: true` en `src/data/coverages/index.ts`. Si falta un jugador, la app muestra un aviso en lugar del diagrama, y `npm test` lo detecta.

## Familias y variantes (`src/data/coverages/index.ts`)
Un cover con `family` y `variant` es una variante: hoy, Cover 3 Sky, Buzz y Cloud. El selector muestra la familia y, debajo, la variante. `usualCover3(frente)` dice cuál se abre al tocar C3: Buzz en 4-2-5 y 3-3-5, Sky en los demás.

## Ajustes a Trips y Bunch (`src/data/adjustments/index.ts`)
Se escriben una vez, por responsabilidad, y sirven para los 6 frentes. Cada regla:
- `who`: a quién busca (`{ type: 'hole', side: 'M' }`, `{ man: 'S2' }`). Usa al primero que exista en ese frente.
- `align`: dónde se para ahora, con los mismos atajos de `roles.ts`.
- `toward: { rec, pull }`: recorre su zona hacia un receptor. `pull` es la fracción del camino.
- `help`: la línea punteada y su texto en el campo.
- `note`: lo que se lee en la ficha y en Verificar.

| Cover | Trips, 3x1, Trips con TE y Empty | Bunch |
|---|---|---|
| 0 y 1 | Sin cambio | In/out: el de la punta tiene dueño fijo; los otros dos se reparten al que salga y al que entre |
| 2 | El Mike corre con el #3 vertical | CB en el flat por fuera; el safety se abre |
| 3 | Los underneath se recorren hacia el #3 | CB con más colchón y overhang por fuera (en Cloud, el safety con colchón y el CB por fuera) |
| 4 | Poach del safety weak al #3 vertical | Los dos cuartos strong, más hondos |
| 6 | Poach del safety weak al #3 vertical | Los dos cuartos strong, más hondos |

## Fichas (`src/data/cards.ts`)
Una por tipo de responsabilidad, no por jugador: ojos, leverage, ayuda y error común.

## Jugadores híbridos (frentes con 3 DBs)
Agrega `hybrid: true` a la asignación del LB que toma un rol de DB. Se dibuja con la letra en rojo y el borde del círculo punteado.
Hoy: Spur (3-5-3) y Bandit (5-3-3) en Cover 2, 4 y 6, y en Cover 3 Buzz y Cloud.

## Formaciones
Un archivo por formación en `src/data/formations/`. Posición de cada jugador (`x`):
| Regla | Significado |
|---|---|
| `{ from: 'ball', dx }` | A `dx` yardas del balón (+ = derecha). OL, QB, backs, TE, y receptores pegados (Trips, Bunch). |
| `{ from: 'sideline', side, d }` | A `d` yardas del sideline. Receptores abiertos. |
| `{ from: 'slot', side, outside, at? }` | Entre el receptor `outside` y el tackle. `at` = fracción desde el receptor (0.5 si falta). |

Se escriben con los 3 receptores (o el TE) a la derecha; el botón **Lado de la formación** las voltea. `symmetric: true` marca las que son iguales de los dos lados (2x2).

## Convenciones de esta versión (estándar, pendientes de revisar con el coach)
- 4º rusher: Jack en 3-4-4 (en Cover 3 se invierte: Sam rushea y Jack cae al curl/flat weak), Sam en 3-3-5, Jack en 3-5-3. En 5-3-3 rushean los 5 DL.
- Cover 3 Sky: el SS (o el híbrido) toma el curl/flat strong. Buzz: el SS (o el híbrido) baja al hook/curl strong y el curl/flat strong lo toma el Nickel, el Sam o, en 5-3-3, el Mike. Cloud: el CB strong toma el flat y el SS (o el híbrido) cubre su tercio.
- Cover 1: CBs sobre los #1 a 5 yd y por fuera. El #2 strong lo toma el SS / Nickel / Spur / Bandit; el #3 strong, el Sam (el SS en 4-2-5 y 3-3-5, el Mike en 5-3-3); el RB, el Mike; el #2 weak, el Will. FS a 13 yd en el centro. Rushean 4; en 5-3-3, 5 y nadie queda en el hole.
- El ajuste abre en Base: el coach lo prende.
- Cover 0: el #2 strong lo toma el SS / Nickel / Spur / Bandit; el #2 weak, el Will (Jack en 3-5-3, con el FB y luego el #4 strong como alternos); el #1 weak, su CB (con el #5 strong como alterno); el RB, el Mike; el #3 strong, el FS. El resto, blitz.
- Safeties de Cover 2, 4 y 6 (y el híbrido que hace su trabajo), desde la v1.4.0: se alinean sobre el #2 de su lado, 1 yd por fuera y a 12 yd en una mitad, 1 yd por dentro y a 10 yd en un cuarto. Sin #2, entre el #1 y la línea. Después del snap caen derecho, sin salirse de su zona: a 15 yd en Cover 2 y a 13 en los cuartos. El Mike de Cover 2, a 11 yd en el hole.

## Rutas del whiteboard (`src/data/routes.ts`)
Cada ruta es una lista de puntos `[dx, y]`:
- `dx`: yardas hacia el sideline del receptor (negativo = hacia adentro).
- `y`: con `from: 'los'`, profundidad desde la LOS (un Out a 10 cruza a 10 yd venga de donde venga). Con `from: 'start'`, yardas desde donde está el jugador (screens).
- `backfield`: versión opcional para un RB/FB.

Ejemplo, un Out más corto: `{ id: 'out', name: 'Out', from: 'los', points: [[0, 6], [7, 6]] }`. Son conceptos: no se muestran profundidades en el campo.

## Renombrar posiciones
`src/data/positions.ts`: `short` es lo que se ve dentro del círculo y `name` lo que se ve en el panel.

## Quiz
`src/data/quiz.ts`: `SAME_LOOK_YARDS` dice cuánto pueden cambiar los LBs y DBs entre dos covers para que en pre-snap cuenten como iguales.

## Limitaciones conocidas (v1.5.0)
- Los ajustes no leen rutas (sin pattern match): las líneas de ayuda dicen con quién se ayuda, no quién ganó.
- Un receptor cuenta como pegado (TE) si está a menos de 1.25 espacios de OL por fuera del tackle.

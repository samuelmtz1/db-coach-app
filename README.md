# DB Coach

> **English summary:** DB Coach teaches cornerbacks and safeties to read and adjust to coverages. Choose a front, a coverage and an offensive formation to see alignments, zones and assignments. I use it to teach my players. I built it with Claude Code: I defined the product and the football rules and reviewed the results. [Open the app](https://samuelmtz1.github.io/db-coach-app/). The interface is in Spanish.

Herramienta para enseñar a corners y safeties a leer, identificar y ajustar coberturas.
Eliges un frente, un cover y una formación ofensiva, y ves la alineación, las zonas y las asignaciones, estilo videojuego.

**App:** https://samuelmtz1.github.io/db-coach-app/

## Qué hay hoy (v1.5.0)
- Tab **Coberturas**: 6 frentes × 8 covers (con Sky, Buzz y Cloud) contra 9 formaciones, con balón en hash izquierdo, centro o hash derecho.
- **Con ajuste**: cómo cambia la defensa contra Trips o Bunch.
- Toggle **Pre-snap / Post-snap** (también con la barra espaciadora en teclado).
- Toca un defensor para ver su ficha: ojos, leverage, ayuda y error común. Arrastra a cualquier jugador antes o después del snap: si un defensor deja su zona, se marca la ventana. **Reset** regresa todo.
- **Ocultar respuesta**, **Enfocar**, **Lápiz** y **Presentar** (pantalla completa para la TV).
- Tab **Comparar**: dos campos lado a lado con los cambios resaltados.
- Tab **Whiteboard**: formaciones que se arrastran, 12 rutas, motion, lápiz y la defensa encima.
- Tab **Quiz**: preguntas para el grupo que salen del motor, con reloj y marcador opcionales.
- Tab **Verificar**: revisa las combinaciones defensor por defensor y copia un resumen para pedir correcciones.

Se instala en el iPad y funciona sin internet. Sin cuentas, servidor ni analítica: lo que se guarda vive en el dispositivo, y **Respaldo** lo exporta a un archivo.

Lo que viene está en [CHANGELOG.md](CHANGELOG.md) y en el plan de versiones de [docs/SOP.md](docs/SOP.md).

## Correr en local
Requiere Node 22.

```bash
npm ci --ignore-scripts
npm run dev      # servidor de desarrollo
npm test         # tests del motor y del guardado
npm run lint     # revisión de código
npm run build    # build de producción en dist/
npm run test:e2e # pruebas en Chrome, sobre dist/
```

## Documentación
- [CLAUDE.md](CLAUDE.md): contexto completo del proyecto para sesiones de Claude.
- [docs/SOP.md](docs/SOP.md): procedimientos de contenido, desarrollo, release y uso en práctica.
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): cómo está organizado el código.
- [docs/CONTENT-GUIDE.md](docs/CONTENT-GUIDE.md): cómo agregar o corregir frentes, covers y formaciones.
- [GLOSSARY.md](GLOSSARY.md) y [docs/adr/](docs/adr/): vocabulario y decisiones de fondo.

## Licencia
Este repositorio no lleva licencia de código abierto: el código se puede leer, pero no hay permiso para reutilizarlo. Las licencias de las dependencias y de la tipografía Barlow se publican con la app, en `licencias.txt` (enlace en el pie de página).

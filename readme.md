# Find That Song

Reproductor de música, favoritos y juego para adivinar canciones, desarrollado con JavaScript vanilla y Vite.

## Demo

- Demo en vivo: <https://vjuanestevez.github.io/6_FindThatTune/>
- Desarrollo local: <http://localhost:5182/> al ejecutar `pnpm dev`.

## Features

- Inicio con artistas y discos en tendencia obtenidos de los feeds RSS de iTunes.
- Buscador de álbumes y canciones con filtros por listado (Top, Novedades, Artistas en tendencia y Clásicos por década), género y década.
- Resultados en tarjetas o en lista, con paginación.
- Reproductor inferior persistente con reproducción, pausa, canción anterior y siguiente, barra de progreso y cola de reproducción.
- Vista de reproductor con tres estilos visuales: vinilo, cassette y álbum.
- Previews de audio de iTunes, con caché para evitar peticiones repetidas.
- Favoritos de álbumes y canciones persistidos en el navegador, con filtros por género y tipo.
- Modal de artista con discografía completa, ordenación por nombre o año y vista de tarjetas o lista.
- Juego «Adivina la canción»: rondas configurables, cuatro opciones, modo por género o por artista, duración del fragmento y reproducción repetible.
- Clasificación local con partidas jugadas, aciertos, precisión, mejor racha e historial de rondas.
- Ocho temas visuales: violeta, esmeralda, océano, claro, ámbar, rosa, noche y monocromo.
- Ajuste de columnas del grid, independiente para escritorio y móvil.
- Navegación con drawer, transiciones de vista y soporte de teclado.
- Aplicación web instalable (PWA) con manifest, iconos y service worker.

## Tech Stack

- HTML5 semántico.
- CSS nativo con nesting, variables CSS y medidas `rem`.
- JavaScript vanilla mediante módulos ESM.
- Vite.
- API de iTunes: RSS de charts, búsqueda y lookup de previews y discografías.
- `localStorage` para favoritos, tema, columnas y clasificación del juego.
- `Audio` para la reproducción de previews.
- PWA: manifest, service worker y botón de instalación.
- pnpm, oxlint, stylelint y oxfmt para el flujo de trabajo.

## Architecture

```
src/
├─ index.html              Vistas estáticas, reproductor, diálogos y ajustes
├─ main.js                 Punto de entrada e inicialización de módulos
├─ styles.css              Estilos globales, temas y componentes
├─ modules/
│  ├─ navigation.js        Cambio de vista y estado activo del menú
│  ├─ albums.js            Cliente de iTunes y normalización de datos
│  ├─ album-slider.js      Carrusel de artistas en tendencia
│  ├─ album-card.js        Tarjetas y filas de álbumes y canciones
│  ├─ search.js            Buscador de la cabecera
│  ├─ search-view.js       Filtros, paginación y resultados
│  ├─ player.js            Reproductor global y cola
│  ├─ player-view.js       Escenario de vinilo, cassette y álbum
│  ├─ favorites.js         Estado persistente de favoritos
│  ├─ favorites-view.js    Listado filtrado de favoritos
│  ├─ artist-modal.js      Discografía del artista
│  ├─ game.js              Lógica, estadísticas y clasificación del juego
│  ├─ genres.js            Catálogo y selectores de género
│  ├─ theme.js             Temas visuales
│  ├─ grid-columns.js      Columnas responsive guardadas
│  ├─ drawer.js            Menú lateral
│  ├─ marquee.js           Texto desplazado para títulos largos
│  └─ pwa.js               Registro del service worker e instalación
└─ public/                 Manifest, iconos y service worker
```

La interfaz es una sola página con vistas que se muestran y ocultan desde `navigation.js`. Los módulos de datos (`albums.js`, `player.js`, `favorites.js`, `game.js`) mantienen su propio estado y notifican a las vistas mediante suscripciones o eventos. Las previews y las pistas de un álbum se cachean en memoria por identificador de iTunes.

## Accessibility

- Enlace para saltar al contenido y landmarks semánticos.
- Navegación con `aria-current="page"` en la vista activa.
- Diálogos nativos (`<dialog>`) para ajustes, discografía, clasificación y confirmaciones.
- Mensajes de estado con `role="status"` y regiones `aria-live`.
- Controles de reproducción con etiquetas accesibles y estado `aria-label` dinámico.
- Formularios con etiquetas visibles o texto oculto, y foco visible.
- Soporte de `prefers-reduced-motion` en transiciones y animaciones.
- Contraste WCAG AA en los ocho temas y alternancia entre vista de tarjetas y lista.

## Testing

No hay pruebas automatizadas en el repositorio. Las comprobaciones disponibles son:

```bash
pnpm check   # oxlint + stylelint + comprobación de formato
pnpm fix     # corrige lint y formato
```

La verificación manual cubre la búsqueda y paginación, la reproducción y la cola, el cambio de canción, los favoritos, la discografía de un artista, una partida completa en cada modo, el cambio de tema y la instalación como PWA.

## Performance

- Paginación de resultados para no renderizar listados completos.
- Caché en memoria de previews y pistas de álbum.
- Imágenes de portada con `loading="lazy"` y `decoding="async"` en los listados.
- Previews cortas en lugar de audio completo, con peticiones solo al reproducir.
- Service worker con caché del app shell y de los recursos estáticos.
- Transiciones de vista nativas cuando el navegador las soporta.
- Sin frameworks ni dependencias de runtime.

## Installation

Requiere Node.js y pnpm.

```bash
pnpm install
pnpm dev
```

La app se sirve en <http://localhost:5182/>.

```bash
pnpm build     # genera dist/
pnpm deploy    # compila y publica dist/ en GitHub Pages
```

No necesita claves de API: utiliza los endpoints públicos de iTunes.

## Future improvements

- Reproducción de canciones completas mediante una API con licencia.
- Descarga offline de favoritos y listas.
- Más modos de juego: año, álbum, portada o fragmento inverso.
- Clasificación global o compartida.
- Atajos de teclado para el reproductor.
- Pruebas unitarias de la lógica del juego y de la normalización de iTunes.
- Internacionalización de la interfaz y de los filtros.

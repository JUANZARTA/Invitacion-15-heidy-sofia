# Invitación XV · Heidy Sofía

HTML/CSS/JS estático. Se publica en GitHub Pages.

## Animaciones al hacer scroll

Archivos: `js/animaciones.js` y `css/animaciones.css`. Usan GSAP 3.12.5 + ScrollTrigger desde cdnjs (con `defer` e integridad SRI). Scroll nativo, sin Lenis.

- Portada: nombre letra por letra, destello que cruza el nombre, fecha, separador que se dibuja, cuenta regresiva que entra y pétalos escasos (7 en escritorio, 4 en celular).
- Frase, padrinos y pie: textos que suben con desvanecimiento; ornamentos que se dibujan.
- Cuenta regresiva: cifras que entran con rebote y giro corto al cambiar cada número.
- Detalles: tarjetas con rotación mínima; el icono se dibuja trazo a trazo.
- Galería: fotos escalonadas con escala y cortina (clip-path).
- Itinerario: línea que se dibuja con el scroll; puntos y filas que entran por los lados.
- Confirmar: botones escalonados, anillo de pulso suave en "Confirmar por WhatsApp" y destellos al tocarlo.

Reglas: solo transform/opacity (blur únicamente en títulos de escritorio), `once: true`, `will-change` solo durante la animación. Con `prefers-reduced-motion` o si el CDN falla, no se activa nada y todo se ve completo (el estado oculto lo pone el script con la clase `anim-on` en `<html>`).

## Escenas (segunda capa de animación)

Archivos: `js/escenas.js` y `css/escenas.css` (las arranca `animaciones.js`, así que comparten la red de seguridad: si algo falla se deshace todo).

- **Apertura**: pantalla con un sobre en SVG/CSS (menta), nombre de la festejada y "Toca para abrir". Solapa que gira en 3D, carta que sube, ráfaga de confeti y zoom hacia la portada. El toque es el gesto que ya usa `main.js` para sonar la música (no se duplica la lógica). Mientras está activa el scroll está bloqueado y el resto de la página en `inert`; Enter/Espacio abren. El botón se habilita al terminar de cargar para que `main.js` ya esté escuchando.
- **Escena fijada** (pin + scrub en la portada): el nombre queda fijo, la foto se oscurece hacia un fondo salvia/menta y van entrando la frase (primeras palabras del mensaje real), la fecha, la hora y el lugar de la celebración (se leen del HTML, no están escritos en el JS). Solo si la portada cabe en la pantalla (alto >= 800 px en escritorio, >= 700 px en celular/tablet) y sin dispositivo de gama baja; en celular el recorrido es más corto.
- **Parallax**: flores, hojas y destellos SVG detrás de cada sección (4 en escritorio, 2 en celular, 1 en gama baja), solo `transform`, con la cuenta atada al scroll.
- **Flip**: cada dígito de la cuenta regresiva grande (`#cr-*`) se voltea como un tablero. No reescribe la cuenta: observa el texto que ya cambia `main.js`.
- **Confeti**: canvas propio (72 partículas en escritorio, 48 en celular, 24 en gama baja) al abrir el sobre y al tocar "Confirmar por WhatsApp" (el enlace no se bloquea). Se destruye al terminar.
- **Transiciones**: títulos que se revelan por palabras con desenfoque leve (el texto real queda en un `.sr-only`), separadores florales que se dibujan entre secciones y fotos de la galería con profundidad suave (`translate`/`scale` individuales).

Al girar el celular o cambiar el tamaño, `ScrollTrigger.refresh()` se recalcula y los bloques con `gsap.matchMedia` se reconstruyen. Solo se refresca si cambia el ancho (la barra de URL del celular no dispara nada).

Si JS/GSAP no cargan en 4.5 s, un vigilante en el `<head>` quita la pantalla de apertura. Con `prefers-reduced-motion` no se muestra apertura ni nada de esto.

## Desactivar

Todo: primera línea de `js/animaciones.js`:

```js
const ANIMACIONES_ACTIVAS = false;
```

Por bloque: constantes al inicio de `js/escenas.js` (pon `false` para apagar solo ese bloque):

```js
const APERTURA     = true;   // sobre de apertura
const ESCENAS      = true;   // portada fijada con scroll
const PARALLAX     = true;   // capas decorativas
const FLIP         = true;   // cuenta regresiva tipo tablero
const CONFETI      = true;   // confeti en canvas (si se apaga vuelven los destellos de GSAP en el botón)
const TRANSICIONES = true;   // títulos por palabras, separadores, galería con profundidad
```

## Reutilizar en otra invitación

1. Copia `js/animaciones.js`, `js/escenas.js`, `css/animaciones.css` y `css/escenas.css`.
2. En `index.html`: enlaza los dos CSS después de `styles.css`; copia el bloque `#intro` (sobre), los símbolos `i-flower`/`i-leaf` del sprite y el script del vigilante del `<head>`; agrega los `<script defer>` en este orden: `escenas.js`, gsap, ScrollTrigger, `animaciones.js`.
3. Usa los mismos nombres de clases (`.section-header`, `.orn`, `.gold-bar`, `.event-card`, `.gallery-item`, `.timeline > .tl-item`, `.hero-name` con `data-xv`, `.btn-pink`, `#cr-days...`) o ajusta los selectores en las funciones por sección (`hero`, `frase`, `padres`, `cuenta`, `detalles`, `galeria`, `itinerario`, `ola`, `confirmar`, `pie`). Las funciones cuyo bloque no exista simplemente se omiten.
4. Los colores salen de las variables de `:root` (`--mint`, `--champagne`, etc.).

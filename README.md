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

## Desactivar

Primera línea de `js/animaciones.js`:

```js
const ANIMACIONES_ACTIVAS = false;
```

## Reutilizar en otra invitación

1. Copia `js/animaciones.js` y `css/animaciones.css`.
2. En `index.html`: enlaza el CSS después de `styles.css` y agrega los 3 `<script defer>` (gsap, ScrollTrigger, animaciones.js) al final del body.
3. Usa los mismos nombres de clases (`.section-header`, `.orn`, `.gold-bar`, `.event-card`, `.gallery-item`, `.timeline > .tl-item`, `.hero-name` con `data-xv`, `.btn-pink`, `#cr-days...`) o ajusta los selectores en las funciones por sección (`hero`, `frase`, `padres`, `cuenta`, `detalles`, `galeria`, `itinerario`, `ola`, `confirmar`, `pie`). Las funciones cuyo bloque no exista simplemente se omiten.
4. Los colores salen de las variables de `:root` (`--mint`, `--champagne`, etc.).

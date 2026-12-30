// Gestos de desplazamiento para el carrusel 3D de álbumes.
// El viewport no usa scroll nativo (el track se mueve con transform),
// así que la rueda del ratón/trackpad y el arrastre con el dedo se
// sintetizan aquí siguiendo el patrón de album-slider.js.

const WHEEL_THRESHOLD = 120;
const WHEEL_COOLDOWN = 450;
const SWIPE_THRESHOLD = 48;

export const attachCarouselGestures = ({ viewport, step, count, getActive, signal }) => {
  let accumulatedDelta = 0;
  let lastStepAt = 0;
  let dragStartX = null;
  let swipeOccurred = false;

  // Salto solo si hay tarjeta en esa dirección; en los extremos el
  // gesto se libera para que la página conserve su scroll.
  const canStep = (direction) => {
    const active = getActive();
    return direction > 0 ? active < count - 1 : active > 0;
  };

  const stepOnce = (direction) => {
    if (!canStep(direction)) {
      return;
    }
    step(getActive() + direction);
    accumulatedDelta = 0;
    lastStepAt = performance.now();
  };

  viewport.addEventListener(
    "wheel",
    (event) => {
      const delta =
        Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;

      if (delta === 0) {
        return;
      }

      accumulatedDelta += delta;
      const direction = accumulatedDelta > 0 ? 1 : -1;

      if (!canStep(direction)) {
        // Extremo alcanzado: no secuestramos el scroll de la página.
        accumulatedDelta = 0;
        return;
      }

      event.preventDefault();

      // Enfriamiento entre pasos: la inercia del trackpad no debe
      // encadenar saltos más rápidos que la transición del carrusel.
      if (performance.now() - lastStepAt < WHEEL_COOLDOWN) {
        accumulatedDelta = 0;
        return;
      }

      if (Math.abs(accumulatedDelta) >= WHEEL_THRESHOLD) {
        stepOnce(direction);
      }
    },
    { passive: false, signal }
  );

  viewport.addEventListener(
    "pointerdown",
    (event) => {
      if (event.pointerType === "mouse" && event.button !== 0) {
        return;
      }
      dragStartX = event.clientX;
      swipeOccurred = false;
      viewport.classList.add("is-dragging");
    },
    { signal }
  );

  viewport.addEventListener(
    "pointermove",
    (event) => {
      if (dragStartX === null) {
        return;
      }
      const deltaX = event.clientX - dragStartX;
      if (Math.abs(deltaX) < SWIPE_THRESHOLD) {
        return;
      }
      // Un solo salto por gesto: el resto de la arrastre se ignora.
      dragStartX = null;
      swipeOccurred = true;
      stepOnce(deltaX < 0 ? 1 : -1);
    },
    { signal }
  );

  const endDrag = () => {
    dragStartX = null;
    viewport.classList.remove("is-dragging");
  };

  viewport.addEventListener("pointerup", endDrag, { signal });
  viewport.addEventListener("pointercancel", endDrag, { signal });

  // Tras un swipe, el click que dispara el navegador no debe activar
  // otra tarjeta. Se registra en fase de captura en el viewport para
  // que se ejecute antes que el handler de cada tarjeta.
  viewport.addEventListener(
    "click",
    (event) => {
      if (!swipeOccurred) {
        return;
      }
      swipeOccurred = false;
      event.preventDefault();
      event.stopPropagation();
    },
    { capture: true, signal }
  );

  // El arrastre no debe iniciar el arrastre nativo de las portadas.
  viewport.addEventListener("dragstart", (event) => event.preventDefault(), { signal });
};

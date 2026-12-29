const OFFSET_PROPERTY = "--marquee-offset";
const registered = new Set();
const pending = new Set();
let readFrame = 0;

const writeMeasurements = (measurements) => {
  measurements.forEach(([element, overflow]) => {
    const hasOverflow = overflow > 1;
    element.classList.toggle("has-overflow", hasOverflow);
    if (hasOverflow) {
      element.style.setProperty(OFFSET_PROPERTY, `${overflow}px`);
    } else {
      element.style.removeProperty(OFFSET_PROPERTY);
    }
  });
};

const readMeasurements = () => {
  readFrame = 0;
  const elements = [...pending];
  pending.clear();

  // Las lecturas se diferencian al siguiente frame de animacion para no
  // forzar una redistribucion sincrona tras cambios previos en el DOM.
  requestAnimationFrame(() => {
    const measurements = [];
    elements.forEach((element) => {
      if (!element.isConnected) {
        registered.delete(element);
        return;
      }
      const text = element.querySelector(".marquee__text");
      if (!text) {
        return;
      }
      measurements.push([element, Math.ceil(text.scrollWidth - element.clientWidth)]);
    });

    // Las escrituras se realizan en un frame posterior a las lecturas.
    requestAnimationFrame(() => writeMeasurements(measurements));
  });
};

const schedule = (element) => {
  pending.add(element);
  if (readFrame === 0) {
    readFrame = requestAnimationFrame(readMeasurements);
  }
};

export const refreshMarquee = (element) => {
  if (element) {
    schedule(element);
  }
};

export const setMarqueeText = (element, value) => {
  if (!element) {
    return;
  }

  let text = element.querySelector(".marquee__text");
  if (!text) {
    text = document.createElement("span");
    text.className = "marquee__text";
    element.replaceChildren(text);
  }

  text.textContent = value ?? "";
  registered.add(element);
  schedule(element);
};

export const initMarquee = () => {
  const refreshAll = () => {
    registered.forEach((element) => {
      if (element.isConnected) {
        pending.add(element);
      } else {
        registered.delete(element);
      }
    });
    if (readFrame === 0) {
      readFrame = requestAnimationFrame(readMeasurements);
    }
  };

  window.addEventListener("resize", refreshAll);
  document.addEventListener("viewchange", refreshAll);
};

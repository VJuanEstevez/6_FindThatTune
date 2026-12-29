const OFFSET_PROPERTY = "--marquee-offset";
const registered = new Set();
const pending = new Set();
let frame = 0;

const flush = () => {
  frame = 0;
  const elements = [...pending];
  pending.clear();

  // Primera fase: solo lecturas de layout (una unica redistribucion por lote).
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

  // Segunda fase: solo escrituras de estilo/clase.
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

const schedule = (element) => {
  pending.add(element);
  if (frame === 0) {
    frame = requestAnimationFrame(flush);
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
    if (frame === 0) {
      frame = requestAnimationFrame(flush);
    }
  };

  window.addEventListener("resize", refreshAll);
  document.addEventListener("viewchange", refreshAll);
};

import { attachCarouselGestures } from "./carousel-gestures.js";

const create = (tag, className, text) => {
  const element = document.createElement(tag);
  if (className) {
    element.className = className;
  }
  if (text !== undefined) {
    element.textContent = text;
  }
  return element;
};

const createIcon = (paths) => {
  const wrapper = document.createElement("span");
  wrapper.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${paths}</svg>`;
  return wrapper.firstElementChild;
};

export const renderCarousel = (container, items, createCard, { initialIndex = 0, onActiveChange } = {}) => {
  container._carouselAbort?.abort();
  const abortController = new AbortController();
  container._carouselAbort = abortController;
  const { signal } = abortController;

  container.replaceChildren();

  if (!items || items.length === 0) {
    const status = create("p", "album-slider__status", "No hay resultados para estos filtros.");
    status.setAttribute("role", "status");
    container.append(status);
    return;
  }

  const wrapper = create("div", "album-carousel");
  const viewport = create("div", "album-carousel__viewport");
  const track = create("div", "album-carousel__track");
  const cards = items.map((item, index) => {
    const card = createCard(item, items);
    card.classList.add("album-carousel__card");
    card.dataset.carouselIndex = String(index);
    track.append(card);
    return card;
  });
  viewport.append(track);

  const prevButton = create("button", "album-carousel__button");
  prevButton.type = "button";
  prevButton.setAttribute("aria-label", "Anterior");
  prevButton.append(createIcon('<path d="m15 18-6-6 6-6" />'));

  const nextButton = create("button", "album-carousel__button");
  nextButton.type = "button";
  nextButton.setAttribute("aria-label", "Siguiente");
  nextButton.append(createIcon('<path d="m9 18 6-6-6-6" />'));

  const controls = create("div", "album-carousel__controls");
  controls.append(prevButton, nextButton);

  wrapper.append(viewport, controls);
  container.append(wrapper);

  let active = Math.min(Math.max(initialIndex, 0), cards.length - 1);

  const layout = () => {
    // Lecturas de layout antes de cualquier escritura para evitar redistribuciones forzadas.
    const activeCard = cards[active];
    const centerOffset = activeCard
      ? viewport.clientWidth / 2 - (activeCard.offsetLeft + activeCard.offsetWidth / 2)
      : 0;

    cards.forEach((card, index) => {
      const offset = index - active;
      const absolute = Math.abs(offset);
      const rotateY = absolute === 0 ? 0 : Math.sign(offset) * 38;
      const scale = absolute === 0 ? 1 : 0.84;
      card.style.transform = `perspective(1000px) rotateY(${rotateY}deg) scale(${scale})`;
      card.style.opacity = absolute > 2 ? "0" : absolute === 0 ? "1" : "0.55";
      card.classList.toggle("is-active", index === active);
    });

    if (activeCard) {
      track.style.transform = `translateX(${centerOffset}px)`;
    }
  };

  const setActive = (index) => {
    active = (index + cards.length) % cards.length;
    layout();
    onActiveChange?.(active);
  };

  cards.forEach((card, index) => {
    card.addEventListener(
      "click",
      (event) => {
        if (index !== active) {
          event.preventDefault();
          event.stopPropagation();
          setActive(index);
        }
      },
      true,
    );
  });

  attachCarouselGestures({
    viewport,
    step: setActive,
    count: cards.length,
    getActive: () => active,
    signal,
  });

  prevButton.addEventListener("click", () => setActive(active - 1), { signal });
  nextButton.addEventListener("click", () => setActive(active + 1), { signal });
  window.addEventListener("resize", layout, { signal });

  const resizeObserver = new ResizeObserver(layout);
  resizeObserver.observe(viewport);
  signal.addEventListener("abort", () => resizeObserver.disconnect(), { once: true });

  layout();
};
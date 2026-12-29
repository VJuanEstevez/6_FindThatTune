import { fetchTrendingArtists } from "./itunes-feed.js";
import { playTrack, openArtist } from "./lazy-media.js";
import { createFavoriteButton, syncFavoriteButtons } from "./album-card.js";
import { subscribeFavorites } from "./favorites.js";
import { setMarqueeText } from "./marquee.js";
import { ambientArtwork, setArtwork } from "./artwork.js";

const FEATURE_SIZES = "(max-width: 48rem) 14rem, 17rem";

const AUTOPLAY_DELAY = 5500;

const slider = document.querySelector("[data-album-slider]");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

let albums = [];
let currentIndex = 0;
let timerId = null;
let accumulatedWheelX = 0;
let lastWheelStepAt = 0;
let swipeStartX = null;
let suppressClick = false;
let isPaused = false;
let track = null;
let slides = [];
let dots = [];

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

const createSlide = (album, index, queue) => {
  const slide = create("li", "album-slide");
  const card = create("article", "album-card ambient-blur");

  const cover = document.createElement("button");
  cover.type = "button";
  cover.className = "album-cover-frame album-cover-frame--feature album-cover-frame--play";
  cover.setAttribute("aria-label", `Reproducir ${album.title}`);
  const coverImage = document.createElement("img");
  coverImage.className = "album-cover-frame__image";
  setArtwork(coverImage, album.artwork, FEATURE_SIZES);
  coverImage.alt = "";
  coverImage.width = 600;
  coverImage.height = 600;
  if (index === 0) {
    coverImage.loading = "eager";
    coverImage.setAttribute("fetchpriority", "high");
  } else {
    coverImage.loading = "lazy";
  }
  coverImage.decoding = "async";
  cover.append(coverImage);
  cover.addEventListener("click", () => playTrack(album, queue));

  const artistButton = create("button", "artist-link marquee marquee--on-hover");
  setMarqueeText(artistButton, album.artist);
  artistButton.type = "button";
  artistButton.addEventListener("click", (event) => {
    event.stopPropagation();
    openArtist(album.artist, album.artistId);
  });

  const body = create("div", "album-card__body");
  const slideTitle = create("h3", "album-card__title marquee marquee--on-hover");
  setMarqueeText(slideTitle, album.title);
  body.append(slideTitle, artistButton);

  const meta = create("dl", "album-card__meta");
  const genre = document.createElement("div");
  genre.append(create("dt", "", "Género"), create("dd", "", album.genre));
  const release = document.createElement("div");
  release.append(create("dt", "", "Lanzamiento"), create("dd", "", album.releaseDate));
  meta.append(genre, release);
  body.append(meta);

  card.append(cover, body, createFavoriteButton(album));

  slide.append(card);
  return slide;
};

const createArrow = (direction) => {
  const button = create("button", "album-slider__arrow");
  button.type = "button";
  button.setAttribute("aria-label", direction === "prev" ? "Disco anterior" : "Disco siguiente");
  button.append(
    createIcon(direction === "prev" ? '<path d="m15 18-6-6 6-6" />' : '<path d="m9 18 6-6-6-6" />')
  );
  button.addEventListener("click", () => {
    goTo(currentIndex + (direction === "prev" ? -1 : 1));
    resetAutoplay();
  });
  return button;
};

const createDot = (album, index) => {
  const dot = create("button", "album-slider__dot");
  dot.type = "button";
  dot.setAttribute("aria-label", `Ver disco ${album.rank}: ${album.title}`);
  dot.addEventListener("click", () => {
    goTo(index);
    resetAutoplay();
  });
  return dot;
};

const goTo = (index) => {
  if (albums.length === 0) {
    return;
  }

  currentIndex = (index + albums.length) % albums.length;
  if (track) {
    track.style.transform = `translateX(-${currentIndex * 100}%)`;
  }

  slides.forEach((slide, slideIndex) => {
    const isActive = slideIndex === currentIndex;
    slide.inert = !isActive;
    const card = slide.querySelector(".album-card");
    if (!card) {
      return;
    }
    if (isActive) {
      const ambient = ambientArtwork(albums[currentIndex].artwork);
      card.style.setProperty("--ambient-image", `url("${ambient}")`);
    } else {
      card.style.removeProperty("--ambient-image");
    }
  });
  dots.forEach((dot, dotIndex) => {
    const isActive = dotIndex === currentIndex;
    dot.classList.toggle("is-active", isActive);
    if (isActive) {
      dot.setAttribute("aria-current", "true");
    } else {
      dot.removeAttribute("aria-current");
    }
  });
};

const stopAutoplay = () => {
  if (timerId !== null) {
    window.clearInterval(timerId);
    timerId = null;
  }
};

const syncAutoplay = () => {
  const shouldPlay = !isPaused && !document.hidden && !reducedMotion.matches && albums.length > 1;
  if (shouldPlay && timerId === null) {
    timerId = window.setInterval(() => goTo(currentIndex + 1), AUTOPLAY_DELAY);
  } else if (!shouldPlay) {
    stopAutoplay();
  }
};

const resetAutoplay = () => {
  stopAutoplay();
  syncAutoplay();
};

const setPaused = (paused) => {
  isPaused = paused;
  syncAutoplay();
};

const showStatus = (message, withRetry = false) => {
  track = null;
  slides = [];
  dots = [];

  const status = create("p", "album-slider__status", message);
  status.setAttribute("role", "status");

  if (withRetry) {
    const retry = create("button", "album-slider__retry", "Reintentar");
    retry.type = "button";
    retry.addEventListener("click", loadAlbums);
    status.append(retry);
  }

  slider.replaceChildren(status);
};

const render = () => {
  track = create("ul", "album-slider__track");
  slides = albums.map(createSlide);
  track.append(...slides);

  dots = albums.map(createDot);
  const dotsContainer = create("div", "album-slider__dots");
  dotsContainer.append(...dots);

  const controls = create("div", "album-slider__controls");
  controls.append(createArrow("prev"), dotsContainer, createArrow("next"));

  const viewport = create("div", "album-slider__viewport");
  viewport.append(track);

  // Desplazamiento con scroll horizontal (trackpad / rueda con Shift)
  viewport.addEventListener(
    "wheel",
    (event) => {
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) {
        return;
      }
      event.preventDefault();
      // Enfriamiento entre pasos: la inercia del trackpad no debe
      // encadenar saltos más rápido que la transición del slider
      const now = performance.now();
      if (now - lastWheelStepAt < 900) {
        accumulatedWheelX = 0;
        return;
      }
      accumulatedWheelX += event.deltaX;
      if (Math.abs(accumulatedWheelX) < 160) {
        return;
      }
      goTo(currentIndex + (accumulatedWheelX > 0 ? 1 : -1));
      accumulatedWheelX = 0;
      lastWheelStepAt = now;
      resetAutoplay();
    },
    { passive: false },
  );

  // Swipe táctil horizontal sobre el viewport
  viewport.addEventListener("pointerdown", (event) => {
    swipeStartX = event.clientX;
  });
  viewport.addEventListener("pointercancel", () => {
    swipeStartX = null;
  });
  viewport.addEventListener("pointerup", (event) => {
    if (swipeStartX === null) {
      return;
    }
    const deltaX = event.clientX - swipeStartX;
    swipeStartX = null;
    if (Math.abs(deltaX) < 40) {
      return;
    }
    suppressClick = true;
    goTo(currentIndex + (deltaX < 0 ? 1 : -1));
    resetAutoplay();
  });
  // Tras un swipe, el click de la tarjeta no debe reproducirla
  viewport.addEventListener(
    "click",
    (event) => {
      if (!suppressClick) {
        return;
      }
      suppressClick = false;
      event.preventDefault();
      event.stopPropagation();
    },
    true,
  );
  slider.replaceChildren(viewport, controls);
  goTo(0);
};

const loadAlbums = async () => {
  stopAutoplay();
  showStatus("Cargando discos...");

  try {
    albums = await fetchTrendingArtists(15);
    render();
    syncAutoplay();
  } catch {
    albums = [];
    showStatus(
      "No se pudieron cargar los discos. Comprueba tu conexión e inténtalo de nuevo.",
      true
    );
  }
};

export const initAlbumSlider = () => {
  if (!slider) {
    return;
  }

  slider.addEventListener("pointerenter", () => setPaused(true));
  slider.addEventListener("pointerleave", () => setPaused(false));
  slider.addEventListener("focusin", () => setPaused(true));
  slider.addEventListener("focusout", (event) => {
    if (!slider.contains(event.relatedTarget)) {
      setPaused(false);
    }
  });

  subscribeFavorites(() => syncFavoriteButtons(slider));

  document.addEventListener("visibilitychange", syncAutoplay);
  reducedMotion.addEventListener("change", syncAutoplay);

  loadAlbums();
};

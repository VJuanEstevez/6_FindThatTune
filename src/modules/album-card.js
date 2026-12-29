import { getItemId, isFavorite, toggleFavorite } from "./favorites.js";
import { playTrack } from "./player.js";
import { openArtist } from "./artist-modal.js";
import { setMarqueeText } from "./marquee.js";
import { setArtwork } from "./artwork.js";

const TILE_SIZES =
  "(max-width: 36rem) calc(100vw - 4rem), (max-width: 48rem) calc(50vw - 3rem), (max-width: 80rem) 30vw, 17rem";
export const CAROUSEL_TILE_SIZES = "(max-width: 26rem) 68vw, 17rem";
const ROW_SIZE = "2.75rem";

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

const createCover = (item, variant, queue, sizes) => {
  const frame = document.createElement("button");
  frame.type = "button";
  frame.className = `album-cover-frame album-cover-frame--${variant} album-cover-frame--play`;
  frame.setAttribute("aria-label", `Reproducir ${item.title}`);

  const image = document.createElement("img");
  image.className = "album-cover-frame__image";
  setArtwork(image, item.artwork, sizes);
  image.alt = "";
  image.width = 600;
  image.height = 600;
  image.loading = "lazy";
  image.decoding = "async";

  frame.append(image);
  frame.addEventListener("click", (event) => {
    event.stopPropagation();
    playTrack(item, queue);
  });
  return frame;
};

const createMarqueeHeading = (className, text) => {
  const element = create("h3", `${className} marquee marquee--on-hover`);
  setMarqueeText(element, text);
  return element;
};

const createArtistButton = (item) => {
  const button = create("button", "artist-link marquee marquee--on-hover");
  setMarqueeText(button, item.artist);
  button.type = "button";
  button.addEventListener("click", (event) => {
    event.stopPropagation();
    openArtist(item.artist, item.artistId);
  });
  return button;
};

const syncFavoriteButton = (button, item) => {
  const active = isFavorite(item);
  button.classList.toggle("is-active", active);
  button.setAttribute("aria-pressed", String(active));
  button.setAttribute(
    "aria-label",
    `${active ? "Quitar de favoritos" : "Añadir a favoritos"}: ${item.title}`
  );
};

export const createFavoriteButton = (item) => {
  const button = create("button", "favorite-button");
  button.type = "button";
  button.append(
    createIcon(
      '<path d="M20.8 5.6a5.3 5.3 0 0 0-7.5 0L12 6.9l-1.3-1.3a5.3 5.3 0 0 0-7.5 7.5l1.3 1.3L12 22l7.5-7.6 1.3-1.3a5.3 5.3 0 0 0 0-7.5Z" />'
    )
  );
  syncFavoriteButton(button, item);

  button.dataset.favoriteId = getItemId(item);
  button.dataset.favoriteTitle = item.title;
  button.addEventListener("click", (event) => {
    event.stopPropagation();
    toggleFavorite(item);
  });
  return button;
};

export const syncFavoriteButtons = (root = document) => {
  root.querySelectorAll(".favorite-button").forEach((button) => {
    syncFavoriteButton(button, {
      href: button.dataset.favoriteId,
      title: button.dataset.favoriteTitle,
    });
  });
};

export const createTile = (item, queue = [item], sizes = TILE_SIZES) => {
  const tile = create("article", "album-tile");
  const body = create("div", "album-tile__body");
  body.append(createMarqueeHeading("album-tile__title", item.title), createArtistButton(item));
  tile.append(createCover(item, "tile", queue, sizes), body, createFavoriteButton(item));
  return tile;
};

export const createRow = (item, queue = [item]) => {
  const row = create("li", "track-row");
  const info = create("div", "track-row__info");
  info.append(createMarqueeHeading("track-row__title", item.title), createArtistButton(item));
  row.append(
    createCover(item, "row", queue, ROW_SIZE),
    info,
    create("span", "track-row__genre", item.genre),
    createFavoriteButton(item)
  );
  return row;
};

import { setArtwork } from "./artwork.js";

let popover = null;
let hideTimer = null;

const ensurePopover = () => {
  if (popover?.isConnected) {
    return popover;
  }

  popover = document.createElement("div");
  popover.className = "favorite-popover";
  popover.setAttribute("popover", "auto");
  popover.setAttribute("aria-label", "Aviso de favoritos");

  const cover = document.createElement("img");
  cover.className = "favorite-popover__cover";
  cover.alt = "";
  cover.width = 56;
  cover.height = 56;

  const info = document.createElement("div");
  info.className = "favorite-popover__info";
  const heading = document.createElement("p");
  heading.className = "favorite-popover__heading";
  heading.textContent = "Añadido a favoritos";
  const track = document.createElement("p");
  track.className = "favorite-popover__track";
  info.append(heading, track);

  const close = document.createElement("button");
  close.type = "button";
  close.className = "favorite-popover__close";
  close.setAttribute("aria-label", "Cerrar aviso");
  close.innerHTML =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6 6 18" /></svg>';
  close.addEventListener("click", () => hideFavoritePopover());

  popover.append(cover, info, close);
  popover.dataset.cover = "";
  document.body.append(popover);
  return popover;
};

export const hideFavoritePopover = () => {
  window.clearTimeout(hideTimer);
  if (popover?.matches(":popover-open")) {
    popover.hidePopover();
  }
};

export const showFavoriteAddedPopover = (item) => {
  if (!item?.title) {
    return;
  }

  const el = ensurePopover();
  const cover = el.querySelector(".favorite-popover__cover");
  const track = el.querySelector(".favorite-popover__track");
  if (item.artwork) {
    setArtwork(cover, item.artwork, "3.5rem");
  }
  track.textContent = item.artist ? `${item.title} — ${item.artist}` : item.title;

  window.clearTimeout(hideTimer);
  if (!el.matches(":popover-open")) {
    el.showPopover();
  } else {
    el.hidePopover();
    el.showPopover();
  }
  hideTimer = window.setTimeout(hideFavoritePopover, 2800);
};

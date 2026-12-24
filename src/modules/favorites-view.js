import { createTile, createRow } from "./album-card.js";
import { renderCarousel } from "./album-carousel.js";
import { getFavorites, subscribeFavorites } from "./favorites.js";
import { canonicalizeGenre, isExcludedGenre } from "./genres.js";
import { shareFavorites } from "./share.js";

const grid = document.querySelector("[data-favorites-grid]");
const genreSelect = document.querySelector("[data-favorites-genre]");
const typeSelect = document.querySelector("[data-favorites-type]");
const viewInputs = document.querySelectorAll('input[name="favorites-view-mode"]');
const shareButton = document.querySelector("[data-favorites-share]");

const state = { genre: "all", type: "albums", mode: "cards" };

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

const createStatus = (message) => {
  const status = create("p", "album-slider__status", message);
  status.setAttribute("role", "status");
  return status;
};

const itemsByType = () => getFavorites().filter((item) => (item.type ?? "albums") === state.type);

const filteredItems = () => {
  const items = itemsByType();
  if (state.genre === "all") {
    return items;
  }
  return items.filter((item) => canonicalizeGenre(item.genre) === state.genre);
};

const populateGenres = () => {
  const genres = [
    ...new Set(
      itemsByType()
        .map((item) => canonicalizeGenre(item.genre))
        .filter(Boolean)
        .filter((genre) => !isExcludedGenre(genre))
    ),
  ].sort((a, b) => a.localeCompare(b, "es"));

  const allOption = create("option", "", "Todos los géneros");
  allOption.value = "all";
  const group = create("optgroup");
  group.label = "Géneros";
  group.append(allOption);
  genres.forEach((genre) => {
    const option = create("option", "", genre);
    option.value = genre;
    group.append(option);
  });
  genreSelect.replaceChildren(group);

  state.genre = genres.includes(state.genre) ? state.genre : "all";
  genreSelect.value = state.genre;
};

const syncShareButton = () => {
  if (!shareButton) {
    return;
  }
  const count = getFavorites().length;
  shareButton.disabled = count === 0;
  shareButton.setAttribute(
    "aria-label",
    count === 1
      ? "Compartir lista de favoritos (1 elemento)"
      : `Compartir lista de favoritos (${count} elementos)`
  );
};

const render = () => {
  populateGenres();
  syncShareButton();

  const items = filteredItems();
  if (items.length === 0) {
    const message =
      getFavorites().length === 0
        ? "Aún no has guardado nada. Pulsa el corazón de una tarjeta para añadirla a favoritos."
        : "No hay favoritos para estos filtros.";
    grid.replaceChildren(createStatus(message));
    return;
  }

  if (state.mode === "carousel") {
    renderCarousel(grid, items, (item, queue) => createTile(item, queue));
    return;
  }

  if (state.mode === "list") {
    const list = create("ul", "track-list");
    list.append(...items.map((item) => createRow(item, items)));
    grid.replaceChildren(list);
  } else {
    grid.replaceChildren(...items.map((item) => createTile(item, items)));
  }
};

export const initFavoritesView = () => {
  if (!grid || !genreSelect || !typeSelect) {
    return;
  }

  typeSelect.addEventListener("change", () => {
    state.type = typeSelect.value;
    state.genre = "all";
    render();
  });

  genreSelect.addEventListener("change", () => {
    state.genre = genreSelect.value;
    render();
  });

  viewInputs.forEach((input) => {
    input.addEventListener("change", () => {
      if (!input.checked) {
        return;
      }
      state.mode = input.value;
      grid.classList.toggle("album-grid--list", state.mode === "list");
      grid.classList.toggle("album-grid--carousel", state.mode === "carousel");
      render();
    });
  });

  shareButton?.addEventListener("click", () => shareFavorites(getFavorites()));

  subscribeFavorites(render);
  render();
};

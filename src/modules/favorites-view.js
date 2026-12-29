import { CAROUSEL_TILE_SIZES, createTile, createRow } from "./album-card.js";
import { renderCarousel } from "./album-carousel.js";
import { getFavorites, subscribeFavorites } from "./favorites.js";
import { canonicalizeGenre, isExcludedGenre } from "./genre-rules.js";
import { initSearchForm } from "./search-form.js";

const grid = document.querySelector("[data-favorites-grid]");
const genreSelect = document.querySelector("[data-favorites-genre]");
const typeSelect = document.querySelector("[data-favorites-type]");
const viewInputs = document.querySelectorAll('input[name="favorites-view-mode"]');

const state = { genre: "all", type: "albums", mode: "cards", query: "" };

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

const normalize = (value) =>
  (value ?? "")
    .toLocaleLowerCase("es")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

const matchesQuery = (item) => {
  const needle = normalize(state.query);
  if (!needle) {
    return true;
  }
  return [item.title, item.artist, item.genre].some((field) =>
    normalize(field).includes(needle)
  );
};

const filteredItems = () => {
  const items = itemsByType().filter(matchesQuery);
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

const render = () => {
  populateGenres();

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
    renderCarousel(grid, items, (item, queue) => createTile(item, queue, CAROUSEL_TILE_SIZES));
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

  const searchInput = initSearchForm('[data-search-form="favorites"]');
  searchInput?.addEventListener("input", () => {
    state.query = searchInput.value.trim();
    render();
  });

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

  subscribeFavorites(render);
  render();
};

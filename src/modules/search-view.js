import {
  DECADES,
  fetchNewAlbums,
  fetchNewSongs,
  fetchTrendingArtists,
  fetchTrendingSongArtists,
  genreMatches,
  getReleaseYear,
  searchByGenre,
  searchCatalog,
} from "./albums.js";
import {
  CAROUSEL_TILE_SIZES,
  createTile,
  createRow,
  syncFavoriteButtons,
} from "./album-card.js";
import { renderCarousel } from "./album-carousel.js";
import { subscribeFavorites } from "./favorites.js";
import { addGenres, fillGenreSelect, subscribeGenres } from "./genres.js";

const PAGE_SIZE = 12;

const grid = document.querySelector("[data-album-grid]");
const pagination = document.querySelector("[data-album-pagination]");
const genreSelect = document.querySelector("[data-genre-select]");
const entitySelect = document.querySelector("[data-entity-select]");
const decadeSelect = document.querySelector("[data-decade-select]");
const viewInputs = document.querySelectorAll('input[name="view-mode"]');

const LIST_OPTIONS = [["trending", "Tendencias"]];

const state = {
  selection: "list:trending",
  entity: "albums",
  category: "trending",
  decade: "all",
  genre: "all",
  mode: "cards",
  query: "",
};

let items = [];
let currentPage = 1;
let loaded = false;
let loadRequest = 0;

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

const buildListingGroup = () => {
  const group = document.createElement("optgroup");
  group.label = "Listado";
  LIST_OPTIONS.forEach(([value, label]) => {
    const option = document.createElement("option");
    option.value = `list:${value}`;
    option.textContent = label;
    group.append(option);
  });
  return group;
};

const filteredItems = () => {
  const range = DECADES[state.decade];
  return items.filter((item) => {
    if (state.genre !== "all" && !genreMatches(state.genre, item.genre)) {
      return false;
    }
    if (range) {
      const year = getReleaseYear(item);
      if (!year || year < range[0] || year > range[1]) {
        return false;
      }
    }
    return true;
  });
};

const getPageCount = () => Math.ceil(filteredItems().length / PAGE_SIZE);

const createPageButton = (page) => {
  const button = create("button", "album-pagination__page", String(page));
  button.type = "button";
  button.setAttribute("aria-label", `Ir a la página ${page}`);

  if (page === currentPage) {
    button.classList.add("is-active");
    button.setAttribute("aria-current", "page");
  }

  button.addEventListener("click", () => changePage(page));
  return button;
};

const createArrowButton = (direction) => {
  const previous = direction === "prev";
  const button = create("button", "album-pagination__arrow");
  button.type = "button";
  button.setAttribute("aria-label", previous ? "Página anterior" : "Página siguiente");
  button.disabled = previous ? currentPage === 1 : currentPage === getPageCount();
  button.append(
    createIcon(previous ? '<path d="m15 18-6-6 6-6" />' : '<path d="m9 18 6-6-6-6" />')
  );
  button.addEventListener("click", () => changePage(currentPage + (previous ? -1 : 1)));
  return button;
};

const renderPagination = () => {
  const pageCount = getPageCount();
  pagination.hidden = pageCount <= 1;

  const buttons = [createArrowButton("prev")];
  for (let page = 1; page <= pageCount; page += 1) {
    buttons.push(createPageButton(page));
  }
  buttons.push(createArrowButton("next"));

  pagination.replaceChildren(...buttons);
};

const showStatus = (message) => {
  pagination.hidden = true;
  const status = create("p", "album-slider__status", message);
  status.setAttribute("role", "status");
  grid.replaceChildren(status);
};

const renderPage = () => {
  const items = filteredItems();
  if (items.length === 0) {
    showStatus("No hay resultados para estos filtros.");
    return;
  }

  if (state.mode === "carousel") {
    pagination.hidden = true;
    renderCarousel(grid, items, (item, queue) => createTile(item, queue, CAROUSEL_TILE_SIZES), {
      initialIndex: (currentPage - 1) * PAGE_SIZE,
      onActiveChange: (index) => {
        currentPage = Math.floor(index / PAGE_SIZE) + 1;
      },
    });
    syncFavoriteButtons(grid);
    return;
  }

  const start = (currentPage - 1) * PAGE_SIZE;
  const visibleItems = items.slice(start, start + PAGE_SIZE);

  if (state.mode === "list") {
    const list = create("ul", "track-list");
    list.append(...visibleItems.map((item) => createRow(item, visibleItems)));
    grid.replaceChildren(list);
  } else {
    grid.replaceChildren(...visibleItems.map((item) => createTile(item, visibleItems)));
  }

  renderPagination();
};

const changePage = (page) => {
  currentPage = Math.min(Math.max(page, 1), getPageCount());
  renderPage();
  grid.scrollIntoView({ block: "start" });
};

const populateGenres = () => {
  addGenres(items.map((item) => item.genre));
};

const showLoadError = () => {
  pagination.hidden = true;
  const status = create(
    "p",
    "album-slider__status",
    "No se pudieron cargar los discos. Comprueba tu conexión e inténtalo de nuevo."
  );
  status.setAttribute("role", "status");
  const retry = create("button", "album-slider__retry", "Reintentar");
  retry.type = "button";
  retry.addEventListener("click", loadResults);
  status.append(retry);
  grid.replaceChildren(status);
};

const mergeTrending = async (fetchArtists, fetchNews) => {
  const [artistsResult, newsResult] = await Promise.allSettled([fetchArtists(), fetchNews()]);
  const artists = artistsResult.status === "fulfilled" ? artistsResult.value : [];
  const news = newsResult.status === "fulfilled" ? newsResult.value : [];

  if (artists.length === 0 && news.length === 0) {
    throw new Error("Sin resultados");
  }

  const seen = new Set();
  return [...artists, ...news].filter((item) => {
    if (seen.has(item.id)) {
      return false;
    }
    seen.add(item.id);
    return true;
  });
};

const LIST_FETCHERS = {
  albums: {
    trending: () => mergeTrending(() => fetchTrendingArtists(100), () => fetchNewAlbums(100)),
  },
  songs: {
    trending: () =>
      mergeTrending(() => fetchTrendingSongArtists(100), () => fetchNewSongs(100)),
  },
};

const loadResults = async () => {
  const requestId = ++loadRequest;
  showStatus("Cargando discos...");

  try {
    const catalog = state.query
      ? await searchCatalog(state.query, state.entity)
      : state.genre !== "all"
        ? await searchByGenre(state.genre, state.entity)
        : await LIST_FETCHERS[state.entity][state.category]();

    if (requestId !== loadRequest) {
      return;
    }

    items = catalog;
    currentPage = 1;
    populateGenres();
    renderPage();
    loaded = true;
  } catch {
    items = [];
    showLoadError();
  }
};

export const setSearchQuery = (query) => {
  state.query = query.trim();
  state.genre = "all";
  state.selection = "all";
  genreSelect.value = "all";
  loadResults();
};

export const clearSearchQuery = () => {
  if (!state.query) {
    return;
  }
  state.query = "";
  loadResults();
};

export const initSearchView = () => {
  if (!grid || !pagination || !genreSelect) {
    return;
  }

  state.selection = fillGenreSelect(genreSelect, state.selection, [buildListingGroup()]);

  entitySelect?.addEventListener("change", () => {
    state.entity = entitySelect.value;
    loadResults();
  });

  decadeSelect?.addEventListener("change", () => {
    state.decade = decadeSelect.value;
    loadResults();
  });

  genreSelect.addEventListener("change", () => {
    const value = genreSelect.value;
    state.selection = value;
    state.query = "";

    if (value.startsWith("list:")) {
      state.category = value.slice(5);
      state.genre = "all";
    } else {
      state.genre = value;
    }

    loadResults();
  });

  viewInputs.forEach((input) => {
    input.addEventListener("change", () => {
      if (!input.checked) {
        return;
      }
      state.mode = input.value;
      grid.classList.toggle("album-grid--list", state.mode === "list");
      grid.classList.toggle("album-grid--carousel", state.mode === "carousel");
      renderPage();
    });
  });

  subscribeFavorites(() => {
    if (loaded) {
      syncFavoriteButtons(grid);
    }
  });

  subscribeGenres(() => {
    state.selection = fillGenreSelect(genreSelect, state.selection, [buildListingGroup()]);
  });

  const loadIfActive = () => {
    if (!loaded && !state.query && document.body.dataset.view === "search") {
      loadResults();
    }
  };

  document.addEventListener("viewchange", (event) => {
    if (event.detail.view === "search") {
      loadIfActive();
    }
  });

  loadIfActive();
};

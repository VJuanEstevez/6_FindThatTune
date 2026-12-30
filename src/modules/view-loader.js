import { ensureMedia } from "./lazy-media.js";

const loaded = new Map();

const once = (key, loader) => {
  return () => {
    if (!loaded.has(key)) {
      const pending = loader().catch((error) => {
        loaded.delete(key);
        throw error;
      });
      loaded.set(key, pending);
    }
    return loaded.get(key);
  };
};

const initSearchForms = once("search-forms", async () => {
  const { initSearch } = await import("./search.js");
  initSearch();
});

const initSearchView = once("search-view", async () => {
  const { initSearchView: init } = await import("./search-view.js");
  init();
});

const loadSearch = once("search", async () => {
  const [genres] = await Promise.all([
    import("./genres.js"),
    initSearchView(),
    initSearchForms(),
  ]);
  genres.loadGenres();
});

const loadFavorites = once("favorites", async () => {
  const { initFavoritesView } = await import("./favorites-view.js");
  initFavoritesView();
});

const loadPlayer = once("player", async () => {
  const [view] = await Promise.all([import("./player-view.js"), ensureMedia()]);
  view.initPlayerView();
});

const loadGame = once("game", async () => {
  const [game, genres] = await Promise.all([
    import("./game.js"),
    import("./genres.js"),
    ensureMedia(),
    loadPlayer(),
  ]);
  genres.loadGenres();
  game.initGame();
});

const VIEW_LOADERS = {
  search: loadSearch,
  favorites: loadFavorites,
  player: loadPlayer,
  game: loadGame,
};

export const loadView = (viewName) => {
  const loader = VIEW_LOADERS[viewName];
  if (!loader) {
    return Promise.resolve();
  }
  return loader().catch((error) => {
    console.error(`No se pudo cargar la vista "${viewName}".`, error);
  });
};

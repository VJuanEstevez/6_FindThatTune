import { showView } from "./navigation.js";
import { clearSearchQuery, setSearchQuery } from "./search-view.js";
import { fetchTrendingSongs } from "./albums.js";
import { getGenres } from "./genres.js";
import { initGhostAutocomplete } from "./ghost-autocomplete.js";
import { initSearchForm } from "./search-form.js";

const DEBOUNCE_DELAY = 350;

export const initSearch = () => {
  const catalogInput = initSearchForm('[data-search-form="catalog"]');

  if (!catalogInput) {
    return;
  }

  let timer = null;
  let artists = [];
  let artistsRequested = false;

  const loadArtists = () => {
    if (artistsRequested) {
      return;
    }
    artistsRequested = true;
    fetchTrendingSongs()
      .then((songs) => {
        artists = [...new Set(songs.map((song) => song.artist).filter(Boolean))];
      })
      .catch(() => {});
  };

  catalogInput.addEventListener("focus", loadArtists);
  catalogInput.addEventListener("input", loadArtists);
  document.addEventListener("viewchange", (event) => {
    if (event.detail.view === "search") {
      loadArtists();
    }
  });

  initGhostAutocomplete(catalogInput, () => [...new Set([...artists, ...getGenres()])]);

  catalogInput.addEventListener("input", () => {
    window.clearTimeout(timer);
    const query = catalogInput.value.trim();

    if (!query) {
      clearSearchQuery();
      return;
    }

    timer = window.setTimeout(() => {
      showView("search");
      setSearchQuery(query);
    }, DEBOUNCE_DELAY);
  });

  if (document.body.dataset.view === "search") {
    loadArtists();
  }
};

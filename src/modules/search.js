import { showView } from "./navigation.js";
import { clearSearchQuery, setSearchQuery } from "./search-view.js";
import { fetchTrendingSongs } from "./albums.js";
import { getGenres } from "./genres.js";
import { initGhostAutocomplete } from "./ghost-autocomplete.js";

const DEBOUNCE_DELAY = 350;

export const initSearch = () => {
  const form = document.querySelector(".search-form");
  const input = document.querySelector(".search-form__input");
  const voiceButton = document.querySelector("[data-voice-search]");

  if (!form || !input) {
    return;
  }

  if (voiceButton) {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      voiceButton.hidden = true;
    } else {
      const recognition = new SpeechRecognition();
      recognition.lang = "es-ES";
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      let listening = false;

      voiceButton.addEventListener("click", () => {
        if (listening) {
          recognition.stop();
          return;
        }
        try {
          recognition.start();
        } catch {
          // Ignora si ya está activa.
        }
      });

      recognition.addEventListener("start", () => {
        listening = true;
        voiceButton.classList.add("is-listening");
      });

      recognition.addEventListener("end", () => {
        listening = false;
        voiceButton.classList.remove("is-listening");
      });

      recognition.addEventListener("result", (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript;
        if (transcript) {
          input.value = transcript;
          input.dispatchEvent(new Event("input", { bubbles: true }));
        }
      });

      recognition.addEventListener("error", () => {
        listening = false;
        voiceButton.classList.remove("is-listening");
      });
    }
  }

  let timer = null;
  let artists = [];

  fetchTrendingSongs()
    .then((songs) => {
      artists = [...new Set(songs.map((song) => song.artist).filter(Boolean))];
    })
    .catch(() => {});

  initGhostAutocomplete(input, () => [...new Set([...artists, ...getGenres()])]);
  form.addEventListener("submit", (event) => event.preventDefault());

  input.addEventListener("input", () => {
    window.clearTimeout(timer);
    const query = input.value.trim();

    if (!query) {
      clearSearchQuery();
      return;
    }

    timer = window.setTimeout(() => {
      showView("search");
      setSearchQuery(query);
    }, DEBOUNCE_DELAY);
  });
};

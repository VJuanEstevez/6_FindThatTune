import { getItemId } from "./favorites.js";
import { openArtist } from "./artist-modal.js";
import { showView } from "./navigation.js";
import { setMarqueeText } from "./marquee.js";
import { setArtwork } from "./artwork.js";

const player = document.querySelector("[data-player]");
const cover = document.querySelector("[data-player-cover]");
const title = document.querySelector("[data-player-title]");
const artist = document.querySelector("[data-player-artist]");
const progress = document.querySelector("[data-player-progress]");
const toggleButton = document.querySelector("[data-player-toggle]");
const prevButton = document.querySelector("[data-player-prev]");
const nextButton = document.querySelector("[data-player-next]");

const audio = new Audio();
const previewCache = new Map();
const albumTracksCache = new Map();

let queue = [];
let currentIndex = 0;
let currentItem = null;
let currentAlbum = null;
let playRequest = 0;
const listeners = new Set();

const notify = () => listeners.forEach((listener) => listener());

const getAlbumTracks = async (album) => {
  const key = getItemId(album);
  if (albumTracksCache.has(key)) {
    return albumTracksCache.get(key);
  }

  const response = await fetch(
    `https://itunes.apple.com/lookup?id=${encodeURIComponent(key)}&country=es&entity=song`
  );
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  const data = await response.json();
  const tracks = (data.results ?? [])
    .filter((result) => result.wrapperType === "track" && result.previewUrl)
    .map((result, index) => ({
      id: result.trackId,
      type: "songs",
      rank: Number(result.trackNumber) || index + 1,
      title: result.trackName,
      album: album.title,
      albumId: album.id,
      artist: result.artistName ?? album.artist,
      artistId: result.artistId ?? album.artistId,
      artwork: album.artwork ?? result.artworkUrl100,
      genre: result.primaryGenreName ?? album.genre,
      releaseDate: result.releaseDate?.slice(0, 4) ?? album.releaseDate,
      href: result.trackViewUrl ?? "#",
    }));

  albumTracksCache.set(key, tracks);
  return tracks;
};

const getPreviewUrl = async (item) => {
  const key = getItemId(item);
  if (previewCache.has(key)) {
    return previewCache.get(key);
  }

  const id = encodeURIComponent(key);
  const response = await fetch(`https://itunes.apple.com/lookup?id=${id}&country=es&entity=song`);
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  const data = await response.json();
  const url = data.results?.find((result) => result.previewUrl)?.previewUrl ?? null;
  previewCache.set(key, url);
  return url;
};

const setPlaying = (playing) => {
  player?.classList.toggle("is-playing", playing);
  toggleButton?.setAttribute("aria-label", playing ? "Pausar" : "Reproducir");
  notify();
};

const updateInfo = (item) => {
  setMarqueeText(title, item.title);
  artist.textContent = item.artist;
  setArtwork(cover, item.artwork, "3.5rem");
  cover.alt = `Portada de ${item.title}`;
  progress.value = "0";
  notify();
};

const loadAndPlay = async () => {
  if (!currentItem) {
    return;
  }

  const requestId = ++playRequest;
  audio.pause();
  setPlaying(false);
  setMarqueeText(title, currentItem.title);

  try {
    const url = await getPreviewUrl(currentItem);
    if (requestId !== playRequest) {
      return;
    }
    if (!url) {
      artist.textContent = "Preview no disponible";
      return;
    }

    audio.src = url;
    await audio.play();
    if (requestId === playRequest) {
      setPlaying(true);
    }
  } catch {
    if (requestId === playRequest) {
      artist.textContent = "No se pudo reproducir";
    }
  }
};

const albumFromTrack = (item) =>
  item?.album
    ? {
        id: item.albumId ?? `album:${getItemId(item)}`,
        type: "albums",
        title: item.album,
        artist: item.artist,
        artistId: item.artistId,
        artwork: item.artwork,
        genre: item.genre,
        releaseDate: item.releaseDate,
        href: item.href ?? "#",
      }
    : null;

export const playTrack = async (item, items = []) => {
  if (!item) {
    return;
  }

  currentAlbum = item.type === "albums" ? item : albumFromTrack(item);
  let nextQueue = items.length > 0 ? items : [item];
  let target = item;

  if (item.type === "albums") {
    try {
      const tracks = await getAlbumTracks(item);
      if (tracks.length > 0) {
        nextQueue = tracks;
        target = tracks[0];
      }
    } catch {
      // Si no hay pistas, se mantiene el álbum como elemento reproducible.
    }
  }

  queue = nextQueue;
  const foundIndex = queue.findIndex((entry) => getItemId(entry) === getItemId(target));
  currentIndex = foundIndex >= 0 ? foundIndex : 0;
  currentItem = queue[currentIndex];
  updateInfo(currentItem);
  loadAndPlay();
};

const step = (direction) => {
  if (queue.length === 0) {
    return;
  }

  currentIndex = (currentIndex + direction + queue.length) % queue.length;
  currentItem = queue[currentIndex];
  updateInfo(currentItem);
  loadAndPlay();
};

export const getCurrentTrack = () => currentItem;

export const getCurrentAlbum = () => currentAlbum;

export const isPlaying = () => !audio.paused;

export const subscribePlayer = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const togglePlayback = () => {
  if (!audio.src) {
    return;
  }
  if (audio.paused) {
    audio.play();
  } else {
    audio.pause();
  }
};

export const skipTrack = (direction) => step(direction);

export const pausePlayback = () => {
  if (!audio.paused) {
    audio.pause();
  }
};

export const getQueue = () => ({ items: queue, currentIndex });

export const playQueueIndex = (index) => {
  if (!queue.length || index < 0 || index >= queue.length) {
    return;
  }

  currentIndex = index;
  currentItem = queue[index];
  updateInfo(currentItem);
  loadAndPlay();
};

export const initPlayer = () => {
  if (!player || !audio) {
    return;
  }

  toggleButton.addEventListener("click", togglePlayback);
  prevButton.addEventListener("click", () => step(-1));
  nextButton.addEventListener("click", () => step(1));

  player.addEventListener("click", (event) => {
    if (event.target.closest("button, input, .player__info")) {
      return;
    }
    document.body.dataset.playerDeckType = "album";
    showView("player");
    document.dispatchEvent(new CustomEvent("playeropen", { detail: { type: "album" } }));
  });

  progress.addEventListener("input", () => {
    if (Number.isFinite(audio.duration)) {
      audio.currentTime = (Number(progress.value) / 100) * audio.duration;
    }
  });

  audio.addEventListener("timeupdate", () => {
    if (Number.isFinite(audio.duration) && audio.duration > 0) {
      progress.value = String((audio.currentTime / audio.duration) * 100);
    }
  });

  audio.addEventListener("play", () => setPlaying(true));
  audio.addEventListener("pause", () => setPlaying(false));
  audio.addEventListener("ended", () => step(1));

  const syncVisibility = (viewName) => {
    player.hidden = viewName === "player";
  };

  document.addEventListener("viewchange", (event) => {
    syncVisibility(event.detail.view);
  });

  syncVisibility(document.body.dataset.view ?? "");

  artist.addEventListener("click", () => {
    if (currentItem) {
      openArtist(currentItem.artist, currentItem.artistId);
    }
  });

  document.addEventListener("artisttrackchange", (event) => {
    playTrack(event.detail.item, event.detail.queue);
  });
};

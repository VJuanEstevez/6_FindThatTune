const FEEDS = {
  albums: "https://itunes.apple.com/es/rss/topalbums/limit=50/json",
  songs: "https://itunes.apple.com/es/rss/topsongs/limit=50/json",
};

const CHART_FEEDS = {
  albums: "topalbums",
  songs: "topsongs",
};

const pendingFeeds = { albums: null, songs: null };
const chartCache = new Map();
const genreChartCache = new Map();

const getLabel = (node) => node?.label ?? "";

const normalizeArtwork = (url) => url.replace(/\/\d+x\d+bb\.(?:png|jpg)$/i, "/600x600bb.jpg");

const getHref = (entry) => {
  const link = entry.link;
  const attributes = Array.isArray(link) ? link[0]?.attributes : link?.attributes;
  return attributes?.href ?? "#";
};

const getPreviewUrl = (entry) => {
  const links = Array.isArray(entry.link) ? entry.link : [entry.link];
  return (
    links.find((link) => link?.attributes?.["im:assetType"] === "preview")?.attributes?.href ?? ""
  );
};

const getArtistId = (entry) => {
  const href = entry["im:artist"]?.attributes?.href ?? "";
  return href.match(/\/artist\/[^/?]+\/(\d+)/)?.[1] ?? null;
};

const toItem = (entry, index, type) => {
  const images = entry["im:image"];
  const releaseDate = entry["im:releaseDate"];
  const href = getHref(entry);
  return {
    id: entry.id?.attributes?.["im:id"] ?? href,
    type,
    rank: index + 1,
    title: getLabel(entry["im:name"]),
    album: getLabel(entry["im:collection"]?.["im:name"]),
    albumId: entry["im:collection"]?.attributes?.["im:id"] ?? null,
    artist: getLabel(entry["im:artist"]),
    artistId: getArtistId(entry),
    artwork: normalizeArtwork(getLabel(Array.isArray(images) ? images.at(-1) : null)),
    genre: getLabel(entry.category?.attributes),
    releaseDate: getLabel(releaseDate?.attributes ?? releaseDate),
    href,
    previewUrl: getPreviewUrl(entry),
  };
};

const fetchFeed = (type) => {
  if (!pendingFeeds[type]) {
    pendingFeeds[type] = (async () => {
      const response = await fetch(FEEDS[type]);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();
      const entries = data?.feed?.entry;
      if (!Array.isArray(entries) || entries.length === 0) {
        throw new Error("Feed vacío");
      }

      return entries.map((entry, index) => toItem(entry, index, type));
    })().catch((error) => {
      pendingFeeds[type] = null;
      throw error;
    });
  }

  return pendingFeeds[type];
};

export const fetchTrendingAlbums = () => fetchFeed("albums");
export const fetchTrendingSongs = () => fetchFeed("songs");

export const fetchChart = (type, limit) => {
  const key = `${type}:${limit}`;
  if (!chartCache.has(key)) {
    chartCache.set(
      key,
      (async () => {
        const response = await fetch(
          `https://itunes.apple.com/es/rss/${CHART_FEEDS[type]}/limit=${limit}/json`
        );
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        const data = await response.json();
        const entries = data?.feed?.entry;
        if (!Array.isArray(entries) || entries.length === 0) {
          throw new Error("Feed vacío");
        }
        return entries.map((entry, index) => toItem(entry, index, type));
      })().catch((error) => {
        chartCache.delete(key);
        throw error;
      })
    );
  }
  return chartCache.get(key);
};

export const fetchGenreChart = (type, genreId) => {
  const key = `genre:${type}:${genreId}`;
  if (!genreChartCache.has(key)) {
    genreChartCache.set(
      key,
      (async () => {
        const response = await fetch(
          `https://itunes.apple.com/es/rss/${CHART_FEEDS[type]}/limit=100/genre=${genreId}/json`
        );
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        const data = await response.json();
        const entries = data?.feed?.entry;
        if (!Array.isArray(entries) || entries.length === 0) {
          throw new Error("Feed vacío");
        }
        return entries.map((entry, index) => toItem(entry, index, type));
      })().catch((error) => {
        genreChartCache.delete(key);
        throw error;
      })
    );
  }
  return genreChartCache.get(key);
};

const artistKey = (item) => (item.artistId ?? item.artist ?? "").trim().toLocaleLowerCase("es");

const selectTrendingArtists = async (type, limit) => {
  // El feed responde más rápido con límites bajos; 2x basta para deduplicar artistas.
  const chartLimit = Math.min(200, Math.max(limit * 2, 30));
  const chart = await fetchChart(type, chartLimit);
  const seen = new Set();
  const selected = [];

  for (const item of chart) {
    const key = artistKey(item);
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    selected.push(item);
    if (selected.length >= limit) {
      break;
    }
  }

  if (selected.length < limit) {
    const ids = new Set(selected.map((item) => item.id));
    for (const item of chart) {
      if (ids.has(item.id)) {
        continue;
      }
      ids.add(item.id);
      selected.push(item);
      if (selected.length >= limit) {
        break;
      }
    }
  }

  return selected;
};

export const fetchTrendingArtists = (limit = 15) => selectTrendingArtists("albums", limit);
export const fetchTrendingSongArtists = (limit = 100) => selectTrendingArtists("songs", limit);

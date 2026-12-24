export const EXTRA_GENRES = ["Trance", "Punk", "Emo", "Heavy Metal", "Gothic"];

const FEEDS = {
  albums: "https://itunes.apple.com/es/rss/topalbums/limit=50/json",
  songs: "https://itunes.apple.com/es/rss/topsongs/limit=50/json",
};

const pendingFeeds = { albums: null, songs: null };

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

const chartCache = new Map();
const CHART_FEEDS = {
  albums: "topalbums",
  songs: "topsongs",
};

const fetchChart = (type, limit) => {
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

export const fetchAlbumChart = (limit = 50) => fetchChart("albums", limit);
export const fetchSongChart = (limit = 50) => fetchChart("songs", limit);

/* IDs de género de los charts RSS de iTunes (verificados por su etiqueta en es). */
const GENRE_IDS = {
  Blues: 2,
  Comedia: 3,
  "Música para niños": 4,
  "Clásica": 5,
  Country: 6,
  "Electrónica": 7,
  Festividades: 8,
  "Ópera": 9,
  Cantautores: 10,
  Jazz: 11,
  "Música latina": 12,
  "New Age": 13,
  Pop: 14,
  "R&B/Soul": 15,
  House: 17,
  "Hip-hop/Rap": 18,
  Flamenco: 19,
  Gothic: 20,
  Rock: 21,
  Reggae: 24,
  "Easy listening": 25,
  "J-pop": 27,
  "K-Pop": 51,
  Instrumental: 53,
};

const genreChartCache = new Map();

const fetchGenreChart = (type, genreId) => {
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

const getTime = (value = "") => {
  const iso = value.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (iso) {
    return Date.UTC(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));
  }
  const local = value.match(/(\d{2})\/(\d{2})\/(\d{4})/);
  if (local) {
    return Date.UTC(Number(local[3]), Number(local[2]) - 1, Number(local[1]));
  }
  const year = value.match(/\b(19|20)\d{2}\b/);
  return year ? Date.UTC(Number(year[0]), 0, 1) : 0;
};

const getYear = (item) => {
  const year = (item.releaseDate ?? "").match(/\b(19|20)\d{2}\b/);
  return year ? Number(year[0]) : 0;
};

export const getReleaseYear = getYear;

const artistKey = (item) => (item.artistId ?? item.artist ?? "").trim().toLocaleLowerCase("es");

const selectTrendingArtists = async (type, limit) => {
  const chart = await fetchChart(type, 200);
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

const newest = async (type, limit) => {
  const earliestYear = new Date().getFullYear() - 1;
  return [...(await fetchChart(type, 200))]
    .filter((item) => getYear(item) >= earliestYear)
    .sort((a, b) => getTime(b.releaseDate) - getTime(a.releaseDate))
    .slice(0, limit);
};

export const fetchNewAlbums = (limit = 100) => newest("albums", limit);
export const fetchNewSongs = (limit = 100) => newest("songs", limit);

export const DECADES = {
  "70s": [1970, 1979],
  "80s": [1980, 1989],
  "90s": [1990, 1999],
  "2000s": [2000, 2009],
};

const classics = async (type, decade, limit) => {
  const chart = await fetchChart(type, 200);
  const range = DECADES[decade];

  const collection = chart.filter((item) => {
    const year = getYear(item);
    if (!year) {
      return false;
    }
    return range ? year >= range[0] && year <= range[1] : year <= 2009;
  });

  return collection.sort((a, b) => getTime(a.releaseDate) - getTime(b.releaseDate)).slice(0, limit);
};

export const fetchClassicAlbums = (decade = "all", limit = 100) =>
  classics("albums", decade, limit);
export const fetchClassicSongs = (decade = "all", limit = 100) => classics("songs", decade, limit);

const searchCache = new Map();

const toCatalogItem = (result, index, type) => {
  const isAlbum = type === "albums";
  return {
    id: isAlbum ? result.collectionId : result.trackId,
    type,
    rank: index + 1,
    title: isAlbum ? result.collectionName : result.trackName,
    album: result.collectionName ?? "",
    albumId: result.collectionId ?? null,
    artist: result.artistName ?? "",
    artistId: result.artistId ?? null,
    artwork: result.artworkUrl100?.replace(/\/\d+x\d+bb/, "/600x600bb.jpg") ?? "",
    genre: result.primaryGenreName ?? "",
    releaseDate: result.releaseDate?.slice(0, 4) ?? "",
    href: isAlbum ? result.collectionViewUrl : (result.trackViewUrl ?? "#"),
    previewUrl: result.previewUrl ?? "",
  };
};

export const searchCatalog = (term, type) => {
  const key = `${type}:${term.toLowerCase()}`;
  if (!searchCache.has(key)) {
    searchCache.set(
      key,
      (async () => {
        const entity = type === "albums" ? "album" : "song";
        const url = `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&entity=${entity}&limit=200&country=es`;
        const response = await fetch(url);
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        const data = await response.json();
        const items = (data.results ?? [])
          .filter((result) => (type === "albums" ? result.collectionName : result.trackName))
          .map((result, index) => toCatalogItem(result, index, type));

        if (items.length === 0) {
          throw new Error("Sin resultados");
        }

        return items;
      })().catch((error) => {
        searchCache.delete(key);
        throw error;
      })
    );
  }

  return searchCache.get(key);
};

const GENRE_RESULTS_LIMIT = 120;

/* Géneros equivalentes en el catálogo de iTunes ES. */
const GENRE_ALIASES = {
  Gothic: ["Gothic", "Rock gótico"],
  "Heavy Metal": ["Heavy Metal", "Metal"],
  Metal: ["Metal", "Heavy Metal"],
  "Rock español": ["Rock español", "Alternativa y rock en español"],
};

export const genreMatches = (genre, itemGenre) =>
  (GENRE_ALIASES[genre] ?? [genre]).includes(itemGenre);

/* Bandas curadas que deben aparecer en su género aunque iTunes las etiquete en otro. */
const CURATED_BANDS = {
  Punk: [
    "NOFX",
    "Pennywise",
    "Lagwagon",
    "Me First and the Gimme Gimmes",
    "Rancid",
    "Bad Religion",
    "Strung Out",
    "Propagandhi",
    "Face to Face",
    "Millencolin",
    "Satanic Surfers",
    "No Use for a Name",
    "AFI",
    "The Offspring",
  ],
  "Rock español": [
    "Soziedad Alkoholika",
    "Los Suaves",
    "Barricada",
    "Extremoduro",
    "Platero y Tú",
    "Leño",
    "Rosendo",
    "Obús",
    "Medina Azahara",
    "Marea",
    "Kortatu",
    "La Polla Records",
    "Eskorbuto",
    "Narco",
    "Fito & Fitipaldis",
    "M Clan",
    "Héroes del Silencio",
    "Tequila",
    "Asfalto",
    "Burning",
  ],
  Gothic: [
    "The Cure",
    "Siouxsie and the Banshees",
    "Bauhaus",
    "The Sisters of Mercy",
    "Fields of the Nephilim",
    "Christian Death",
    "Dead Can Dance",
    "Cocteau Twins",
    "Type O Negative",
    "HIM",
    "Lacuna Coil",
    "Joy Division",
    "The Damned",
    "London After Midnight",
  ],
};

/* Hasta 120 resultados exactos del género: chart RSS del género + búsqueda, sin duplicados. */
export const searchByGenre = async (genre, type) => {
  const accepted = new Set(GENRE_ALIASES[genre] ?? [genre]);
  const genreId = GENRE_IDS[genre];
  const searchTerms =
    genre === "Heavy Metal"
      ? ["Heavy Metal", "Metal"]
      : genre === "Metal"
        ? ["Metal"]
        : genre === "Rock español"
          ? ["Rock español", "Alternativa y rock en español"]
          : [genre];
  const bandSearches = CURATED_BANDS[genre] ?? [];
  const excludeSpanishPop = genre === "Pop";

  const results = await Promise.allSettled([
    genreId ? fetchGenreChart(type, genreId) : Promise.resolve([]),
    ...searchTerms.map((term) => searchCatalog(term, type)),
    ...bandSearches.map((band) => searchCatalog(band, type)),
    ...(excludeSpanishPop ? [searchCatalog("Pop en español", type)] : []),
  ]);

  const fulfilled = (index) =>
    results[index]?.status === "fulfilled" ? results[index].value : [];
  const chartItems = fulfilled(0);
  const termItems = results.slice(1, 1 + searchTerms.length).flatMap((_, i) => fulfilled(1 + i));
  const bandResults = bandSearches.map((band, i) => ({
    band,
    items: fulfilled(1 + searchTerms.length + i),
  }));
  const excludedIds = new Set(
    excludeSpanishPop ? fulfilled(results.length - 1).map((item) => item.id) : []
  );

  const seen = new Set();
  const merged = [];
  const pushItem = (item) => {
    if (!seen.has(item.id) && !excludedIds.has(item.id)) {
      seen.add(item.id);
      merged.push(item);
    }
  };
  [...chartItems, ...termItems].forEach((item) => {
    if (accepted.has(item.genre)) {
      pushItem({ ...item, genre });
    }
  });
  bandResults.forEach(({ band, items }) => {
    const bandName = normalizeText(band);
    items.forEach((item) => {
      if (normalizeText(item.artist).includes(bandName)) {
        pushItem({ ...item, genre });
      }
    });
  });

  if (merged.length === 0) {
    throw new Error("Sin resultados");
  }

  return merged.slice(0, GENRE_RESULTS_LIMIT);
};

const normalizeText = (value) =>
  (value ?? "")
    .toLocaleLowerCase("es")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

export const searchArtistSongs = async (name) => {
  const key = `artist:${normalizeText(name)}`;
  if (!searchCache.has(key)) {
    searchCache.set(
      key,
      (async () => {
        const url = `https://itunes.apple.com/search?term=${encodeURIComponent(name)}&entity=song&limit=200&country=es`;
        const response = await fetch(url);
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        const data = await response.json();
        const term = normalizeText(name);
        const items = (data.results ?? [])
          .filter((result) => result.trackName && normalizeText(result.artistName).includes(term))
          .map((result, index) => toCatalogItem(result, index, "songs"));

        if (items.length === 0) {
          throw new Error("Sin resultados");
        }
        return items;
      })().catch((error) => {
        searchCache.delete(key);
        throw error;
      })
    );
  }
  return searchCache.get(key);
};

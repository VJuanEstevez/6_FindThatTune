export const EXTRA_GENRES = ["Trance", "Punk", "Emo", "Heavy Metal", "Gothic"];

const EXCLUDED_GENRES = new Set([
  "afro house",
  "contemporanea para adultos",
  "crossover clasico",
  "disco",
  "emo",
  "musica original",
  "gospel y musica cristiana",
  "navidad",
  "navidad pop",
  "navidad tradicional",
  "pop vocal",
  "rai del magreb",
  "rock gotico",
  "urbano latino",
  "vocal",
]);

const normalizeGenre = (value) =>
  (value ?? "")
    .toLocaleLowerCase("es")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[-/:]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");

export const isExcludedGenre = (genre) => EXCLUDED_GENRES.has(normalizeGenre(genre));

/* Géneros que se muestran unificados bajo un único nombre en los selects. */
const CANONICAL_GENRES = {
  "alternativa y rock en espanol": "Rock español",
};

export const canonicalizeGenre = (genre) =>
  CANONICAL_GENRES[normalizeGenre(genre)] ?? genre;

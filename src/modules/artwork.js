const SIZE_PATTERN = /\/\d+x\d+bb\.(?:jpe?g|png|webp)$/i;
const CANDIDATE_SIZES = [100, 200, 300, 400, 500, 600];
const FALLBACK_SIZE = 600;
const AMBIENT_SIZE = 60;

const variantAt = (url, size, extension) =>
  url.replace(SIZE_PATTERN, `/${size}x${size}bb.${extension}`);

export const artworkAt = (url, size) => {
  if (!url) {
    return "";
  }
  if (!SIZE_PATTERN.test(url)) {
    return url;
  }
  return variantAt(url, size, "webp");
};

/* Los fondos ambientales se desenfocan: 60px en JPEG pesa menos que en WebP. */
export const ambientArtwork = (url) => {
  if (!url) {
    return "";
  }
  if (!SIZE_PATTERN.test(url)) {
    return url;
  }
  return variantAt(url, AMBIENT_SIZE, "jpg");
};

const fallbackArtwork = (url) => {
  if (!url) {
    return "";
  }
  if (!SIZE_PATTERN.test(url)) {
    return url;
  }
  return variantAt(url, FALLBACK_SIZE, "jpg");
};

export const artworkSrcSet = (url) => {
  if (!url || !SIZE_PATTERN.test(url)) {
    return "";
  }
  return CANDIDATE_SIZES.map((size) => `${artworkAt(url, size)} ${size}w`).join(", ");
};

export const setArtwork = (image, url, sizes) => {
  if (!image || !url) {
    return;
  }

  const srcset = artworkSrcSet(url);
  image.src = fallbackArtwork(url);
  if (srcset) {
    image.srcset = srcset;
    image.sizes = sizes;
  } else {
    image.removeAttribute("srcset");
    image.removeAttribute("sizes");
  }
};

const SIZE_PATTERN = /\/\d+x\d+bb\.(?:jpe?g|png|webp)$/i;
const CANDIDATE_SIZES = [100, 200, 300, 400, 600];

export const artworkAt = (url, size) => {
  if (!url) {
    return "";
  }
  const value = url;
  if (!SIZE_PATTERN.test(value)) {
    return value;
  }
  return value.replace(SIZE_PATTERN, `/${size}x${size}bb.jpg`);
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
  image.src = artworkAt(url, 600);
  if (srcset) {
    image.srcset = srcset;
    image.sizes = sizes;
  } else {
    image.removeAttribute("srcset");
    image.removeAttribute("sizes");
  }
};

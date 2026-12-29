let mediaPromise = null;

export const ensureMedia = () => {
  if (!mediaPromise) {
    mediaPromise = Promise.all([import("./artist-modal.js"), import("./player.js")])
      .then(([modal, player]) => {
        modal.initArtistModal();
        player.initPlayer();
        return { playTrack: player.playTrack, openArtist: modal.openArtist };
      })
      .catch((error) => {
        mediaPromise = null;
        throw error;
      });
  }
  return mediaPromise;
};

export const playTrack = async (item, items = []) => {
  const media = await ensureMedia();
  return media.playTrack(item, items);
};

export const openArtist = async (name, id = null) => {
  const media = await ensureMedia();
  return media.openArtist(name, id);
};

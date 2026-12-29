import { initNavigation } from "./modules/navigation.js";
import { initTheme } from "./modules/theme.js";
import { initAlbumSlider } from "./modules/album-slider.js";
import { initGridColumns } from "./modules/grid-columns.js";
import { initMarquee } from "./modules/marquee.js";
import { initFavorites } from "./modules/favorites.js";
import { initPwa } from "./modules/pwa.js";
import { initOnboarding } from "./modules/onboarding.js";
import { loadView } from "./modules/view-loader.js";

initFavorites();
initMarquee();
initNavigation();
initTheme();
initAlbumSlider();
initGridColumns();
initPwa();
initOnboarding();

// Las vistas secundarias se cargan bajo demanda al navegar a ellas.
document.addEventListener("viewchange", (event) => {
  loadView(event.detail.view);
});

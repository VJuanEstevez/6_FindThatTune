const INSTALL_BUTTON = "[data-install-button]";
const CACHE_PREFIX = "find-that-song-";
const DEV_CLEANUP_KEY = "find-that-song-sw-dev-cleanup";

export function initPwa() {
  registerServiceWorker();
  initInstallButton();
}

async function cleanupDevServiceWorker() {
  try {
    const registrations = await navigator.serviceWorker.getRegistrations();
    await Promise.all(registrations.map((registration) => registration.unregister()));

    if ("caches" in window) {
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((key) => key.startsWith(CACHE_PREFIX)).map((key) => caches.delete(key))
      );
    }

    /* Si un SW antiguo seguia controlando la pagina, recargar una vez para recuperar el CSS. */
    if (navigator.serviceWorker.controller && !sessionStorage.getItem(DEV_CLEANUP_KEY)) {
      sessionStorage.setItem(DEV_CLEANUP_KEY, "1");
      window.location.reload();
      return;
    }

    if (!navigator.serviceWorker.controller) {
      sessionStorage.removeItem(DEV_CLEANUP_KEY);
    }
  } catch {
    // En desarrollo la app funciona igual sin service worker.
  }
}

function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;

  /* En desarrollo Vite transforma el CSS/JS: no se registra SW para no cachear respuestas de HMR. */
  if (!import.meta.env.PROD) {
    cleanupDevServiceWorker();
    return;
  }

  /* Relativa a la base del documento: funciona en raíz y en subruta. */
  const swUrl = new URL("sw.js", document.baseURI).href;
  navigator.serviceWorker.register(swUrl).catch(() => {
    // Sin service worker la app sigue funcionando (por ejemplo, fuera de HTTPS).
  });
}

function initInstallButton() {
  const buttons = document.querySelectorAll(INSTALL_BUTTON);
  if (!buttons.length) return;
  let deferredPrompt = null;

  const setButtonsHidden = (hidden) => {
    buttons.forEach((button) => {
      button.hidden = hidden;
    });
  };

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredPrompt = event;
    setButtonsHidden(false);
  });

  buttons.forEach((button) => {
    button.addEventListener("click", async () => {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      deferredPrompt = null;
      setButtonsHidden(true);
    });
  });

  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    setButtonsHidden(true);
  });
}

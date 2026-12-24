const SHARE_ICON =
  '<circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><path d="m8.59 13.51 6.83 3.98M15.41 6.51l-6.82 3.98" />';

let toast = null;
let toastTimer = null;

const showToast = (message) => {
  if (!toast || !toast.isConnected) {
    toast = document.createElement("p");
    toast.className = "share-toast";
    toast.setAttribute("role", "status");
    document.body.append(toast);
  }
  toast.textContent = message;
  toast.classList.add("is-visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast?.classList.remove("is-visible"), 2500);
};

const buildPayload = (item) => {
  const url = item?.href?.startsWith("http") ? item.href : window.location.href;
  const text = item?.artist ? `${item.title} — ${item.artist}` : item?.title;
  return { title: item?.title ?? "", text, url };
};

const copyText = async (value) => {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(value);
    return;
  }
  const textarea = document.createElement("textarea");
  textarea.value = value;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.append(textarea);
  textarea.select();
  document.execCommand("copy");
  textarea.remove();
};

const sharePayload = async (payload, copiedMessage = "Enlace copiado") => {
  if (navigator.share) {
    try {
      await navigator.share(payload);
      return;
    } catch (error) {
      if (error?.name === "AbortError") {
        return;
      }
    }
  }

  try {
    await copyText(`${payload.text}\n${payload.url}`);
    showToast(copiedMessage);
  } catch {
    showToast("No se pudo copiar el enlace");
  }
};

export const shareItem = async (item) => {
  if (!item?.title) {
    return;
  }
  await sharePayload(buildPayload(item));
};

export const shareFavorites = async (items) => {
  if (!items?.length) {
    return;
  }

  const lines = items.map((item) =>
    item.artist ? `${item.title} — ${item.artist}` : item.title
  );
  await sharePayload(
    {
      title: "Mis favoritos — Find That Song",
      text: `Mis favoritos en Find That Song (${items.length}):\n${lines.join("\n")}`,
      url: window.location.href,
    },
    "Lista copiada"
  );
};

export const createShareButton = (item, className = "share-button") => {
  const button = document.createElement("button");
  button.type = "button";
  button.className = className;
  button.setAttribute("aria-label", `Compartir ${item.title} de ${item.artist ?? ""}`);
  button.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${SHARE_ICON}</svg>`;
  button.addEventListener("click", (event) => {
    event.stopPropagation();
    event.preventDefault();
    shareItem(item);
  });
  return button;
};

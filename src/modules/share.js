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

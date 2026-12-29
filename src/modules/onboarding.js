const STORAGE_KEY = "find-that-song-onboarding-seen";

const readSeen = () => {
  try {
    return localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
};

const markSeen = () => {
  try {
    localStorage.setItem(STORAGE_KEY, "1");
  } catch {
    // Sin acceso a localStorage el onboarding se mostrará de nuevo en la próxima visita.
  }
};

export const initOnboarding = () => {
  const dialog = document.querySelector("#onboarding-dialog");
  if (!dialog) {
    return;
  }

  const steps = [...dialog.querySelectorAll("[data-onboarding-step]")];
  const prevButton = dialog.querySelector("[data-onboarding-prev]");
  const nextButton = dialog.querySelector("[data-onboarding-next]");
  const skipButton = dialog.querySelector("[data-onboarding-skip]");
  const progress = dialog.querySelector("[data-onboarding-progress]");
  const dots = [...dialog.querySelectorAll("[data-onboarding-dot]")];

  if (steps.length === 0) {
    return;
  }

  let current = 0;

  const renderStep = () => {
    steps.forEach((step, index) => {
      step.hidden = index !== current;
    });

    const title = steps[current].querySelector(".onboarding-step__title");
    const text = steps[current].querySelector(".onboarding-step__text");
    if (title?.id) {
      dialog.setAttribute("aria-labelledby", title.id);
    }
    if (text?.id) {
      dialog.setAttribute("aria-describedby", text.id);
    }

    if (progress) {
      progress.textContent = `Paso ${current + 1} de ${steps.length}`;
    }
    dots.forEach((dot, index) => {
      dot.classList.toggle("is-active", index === current);
    });
    if (prevButton) {
      prevButton.hidden = current === 0;
    }
    if (nextButton) {
      nextButton.textContent = current === steps.length - 1 ? "Empezar" : "Siguiente";
    }
  };

  const open = () => {
    current = 0;
    renderStep();
    if (!dialog.open) {
      dialog.showModal();
    }
  };

  nextButton?.addEventListener("click", () => {
    if (current >= steps.length - 1) {
      dialog.close();
      return;
    }
    current += 1;
    renderStep();
  });

  prevButton?.addEventListener("click", () => {
    if (current > 0) {
      current -= 1;
      renderStep();
    }
  });

  skipButton?.addEventListener("click", () => dialog.close());

  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) {
      dialog.close();
    }
  });

  dialog.addEventListener("close", () => {
    markSeen();
    window.requestAnimationFrame(() => {
      const active = document.activeElement;
      const isUnavailable =
        !active ||
        active === document.body ||
        !active.isConnected ||
        active.closest("[hidden]") !== null ||
        active.closest("dialog:not([open])") !== null;
      if (isUnavailable) {
        document.querySelector("#main-content")?.focus();
      }
    });
  });

  document.querySelectorAll("[data-onboarding-open]").forEach((button) => {
    button.addEventListener("click", () => {
      const parentDialog = button.closest("dialog");
      if (parentDialog?.open) {
        parentDialog.close();
      }
      open();
    });
  });

  if (!readSeen()) {
    open();
  }
};

const links = document.querySelectorAll(".nav-link, .tab-bar__link");
const views = document.querySelectorAll("main [data-view]");

const setActiveView = (viewName) => {
  links.forEach((link) => {
    const isActive = link.dataset.view === viewName;
    link.classList.toggle("is-active", isActive);

    if (isActive) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  });
};

const setView = (viewName) => {
  const applyView = () => {
    views.forEach((view) => {
      view.hidden = view.dataset.view !== viewName;
    });
    document.body.dataset.view = viewName;
    document.dispatchEvent(new CustomEvent("viewchange", { detail: { view: viewName } }));
  };

  if (document.startViewTransition) {
    document.startViewTransition(applyView);
  } else {
    applyView();
  }
};

export const showView = (viewName) => {
  const link = [...links].find((item) => item.dataset.view === viewName);
  if (link) {
    setActiveView(viewName);
  }
  setView(viewName);
};

export const initNavigation = () => {
  document.querySelectorAll("[data-home-link]").forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      showView("home");
    });
  });

  links.forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      setActiveView(link.dataset.view ?? "");

      if (link.dataset.view) {
        setView(link.dataset.view);
      }
    });
  });
};

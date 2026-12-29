const initVoiceSearch = (voiceButton, input) => {
  if (!voiceButton || !input) {
    return;
  }

  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    voiceButton.hidden = true;
    return;
  }

  const recognition = new SpeechRecognition();
  recognition.lang = "es-ES";
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  let listening = false;

  voiceButton.addEventListener("click", () => {
    if (listening) {
      recognition.stop();
      return;
    }
    try {
      recognition.start();
    } catch {
      // Ignora si ya está activa.
    }
  });

  recognition.addEventListener("start", () => {
    listening = true;
    voiceButton.classList.add("is-listening");
  });

  recognition.addEventListener("end", () => {
    listening = false;
    voiceButton.classList.remove("is-listening");
  });

  recognition.addEventListener("result", (event) => {
    const transcript = event.results?.[0]?.[0]?.transcript;
    if (transcript) {
      input.value = transcript;
      input.dispatchEvent(new Event("input", { bubbles: true }));
    }
  });

  recognition.addEventListener("error", () => {
    listening = false;
    voiceButton.classList.remove("is-listening");
  });
};

export const initSearchForm = (formSelector) => {
  const form = document.querySelector(formSelector);
  const input = form?.querySelector(".search-form__input");
  const voiceButton = form?.querySelector("[data-voice-search]");

  if (form && input) {
    form.addEventListener("submit", (event) => event.preventDefault());
    initVoiceSearch(voiceButton, input);
  }

  return input ?? null;
};

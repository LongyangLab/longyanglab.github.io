const languageLink = document.getElementById("language");
const isHome = document.body.dataset.page === "home";

function startNewsCarousel(carousel) {
  const slides = Array.from(carousel.querySelectorAll(".news-slide"));
  const controls = carousel.querySelector(".slide-controls");
  if (!controls) return;
  const play = controls.querySelector("[data-play]");
  const count = controls.querySelector(".slide-count");
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let paused = motion.matches;
  let current = 0;
  let timer;

  function show(step) {
    slides[current].inert = true;
    current = (current + step + slides.length) % slides.length;
    slides[current].inert = false;
    count.textContent = (current + 1) + " / " + slides.length;
  }

  function schedule() {
    clearInterval(timer);
    if (!paused && !document.hidden && !carousel.matches(":hover, :focus-within")) {
      timer = setInterval(() => show(1), 2000);
    }
  }

  function setPaused(value) {
    paused = value;
    play.textContent = paused ? "▶" : "Ⅱ";
    play.setAttribute("aria-label", paused ? play.dataset.playLabel : play.dataset.pauseLabel);
    schedule();
  }

  controls.querySelector("[data-previous]").addEventListener("click", () => show(-1));
  controls.querySelector("[data-next]").addEventListener("click", () => show(1));
  play.addEventListener("click", () => setPaused(!paused));
  carousel.addEventListener("mouseenter", schedule);
  carousel.addEventListener("mouseleave", schedule);
  carousel.addEventListener("focusin", schedule);
  carousel.addEventListener("focusout", () => requestAnimationFrame(schedule));
  document.addEventListener("visibilitychange", schedule);
  motion.addEventListener("change", () => setPaused(motion.matches));
  controls.hidden = false;
  setPaused(paused);
}

if (isHome) {
  const carousel = document.querySelector(".news-carousel");
  if (carousel) startNewsCarousel(carousel);
  const sections = Array.from(document.querySelectorAll("main section[id]"));
  function updateLanguageLink() {
    const offset = parseFloat(getComputedStyle(sections[0]).scrollMarginTop) + 2;
    const anchor = sections.find(section => "#" + section.id === location.hash);
    let current = sections.filter(section => section.getBoundingClientRect().top <= offset).pop();
    if (anchor && anchor.getBoundingClientRect().top >= offset - 4 &&
        anchor.getBoundingClientRect().top < window.innerHeight) {
      current = anchor;
    } else if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) {
      current = sections[sections.length - 1];
    }
    languageLink.hash = current && current.id !== "home" ? current.id : "";
  }
  window.addEventListener("scroll", updateLanguageLink, { passive: true });
  window.addEventListener("hashchange", updateLanguageLink);
  window.addEventListener("pageshow", updateLanguageLink);
  languageLink.addEventListener("focus", updateLanguageLink);
} else {
  function restoreEntry() {
    const entry = document.getElementById(location.hash.slice(1));
    languageLink.hash = entry ? location.hash : "";
    if (!entry) return;
    const details = entry.closest("details") || entry.querySelector(":scope > .member-info > details");
    if (details) details.open = true;
  }
  for (const details of document.querySelectorAll("main details")) {
    details.addEventListener("toggle", () => {
      const entry = details.closest("[id]");
      if (details.open) {
        languageLink.hash = entry.id;
      } else if (languageLink.hash === "#" + entry.id) {
        languageLink.hash = "";
      }
    });
  }
  window.addEventListener("hashchange", restoreEntry);
  restoreEntry();
}

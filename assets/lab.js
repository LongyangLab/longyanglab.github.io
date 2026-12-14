const languageLink = document.getElementById("language");
const isHome = document.body.dataset.page === "home";

function setupPageContents() {
  const panel = document.getElementById("page-toc");
  const targets = Array.from(document.querySelectorAll("main section[id], main [data-toc-label]"));
  if (!panel || !targets.length) return;
  const list = panel.querySelector("ul");
  const wide = window.matchMedia("(min-width: 1200px)");
  const links = targets.map(target => {
    const link = document.createElement("a");
    link.href = "#" + target.id;
    link.textContent = target.dataset.tocLabel || target.querySelector("h2").textContent;
    const item = document.createElement("li");
    item.append(link);
    list.append(item);
    link.addEventListener("click", () => {
      if (!wide.matches) {
        panel.open = false;
        target.tabIndex = -1;
        target.focus({ preventScroll: true });
      }
    });
    return link;
  });

  let active = -1;
  function highlight() {
    let index = 0;
    const headerBottom = document.querySelector("header").getBoundingClientRect().bottom;
    for (let i = 0; i < targets.length; i++) {
      const offset = parseFloat(getComputedStyle(targets[i]).scrollMarginTop) || 0;
      if (targets[i].getBoundingClientRect().top > Math.max(offset, headerBottom) + 3) break;
      index = i;
    }
    if (window.scrollY > 0 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
      const anchor = targets.findIndex(target => "#" + target.id === location.hash && target.getBoundingClientRect().top >= headerBottom - 1);
      index = anchor >= 0 ? anchor : targets.length - 1;
    }
    if (active === index) return;
    if (active >= 0) links[active].removeAttribute("aria-current");
    links[index].setAttribute("aria-current", "location");
    active = index;
  }

  panel.hidden = false;
  panel.open = wide.matches;
  wide.addEventListener("change", () => { panel.open = wide.matches; });
  panel.addEventListener("keydown", event => {
    if (event.key === "Escape" && panel.open) {
      panel.open = false;
      panel.querySelector("summary").focus();
    }
  });
  window.addEventListener("scroll", highlight, { passive: true });
  window.addEventListener("resize", highlight);
  window.addEventListener("hashchange", highlight);
  window.addEventListener("pageshow", highlight);
  highlight();
}

setupPageContents();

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

  const pages = document.createElement("div");
  pages.className = "slide-pages";
  controls.prepend(pages);
  const markers = slides.map((slide, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("aria-label", slide.querySelector("strong").textContent);
    button.setAttribute("aria-current", String(index === current));
    button.addEventListener("click", () => show(index - current));
    pages.append(button);
    return button;
  });
  function show(step) {
    if (!step) return;
    markers[current].setAttribute("aria-current", "false");
    slides[current].inert = true;
    current = (current + step + slides.length) % slides.length;
    slides[current].inert = false;
    markers[current].setAttribute("aria-current", "true");
    count.textContent = (current + 1) + " / " + slides.length;
    schedule();
  }

  function schedule() {
    clearTimeout(timer);
    if (!paused && !document.hidden && !carousel.querySelector(".news-slide:focus") &&
        !(window.matchMedia("(hover: hover)").matches && carousel.matches(":hover"))) {
      timer = setTimeout(() => show(1), 7000);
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

if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      reveal.unobserve(entry.target);
      if (!entry.target.closest(":target")) entry.target.classList.add("enter-section");
    }
  });
  document.querySelectorAll('body[data-page="home"] main section:not(.hero), .archive .directory-section > h2, .news-year').forEach(element => {
    if (element.getBoundingClientRect().top >= window.innerHeight) reveal.observe(element);
  });
}

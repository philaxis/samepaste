// Paint the poster and system fallback before the local variable font slices start loading.
requestAnimationFrame(() => requestAnimationFrame(() => {
  document.getElementById("home-fonts").media = "all";
}));

const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const mobile = matchMedia("(max-width: 768px)");
const connection = navigator.connection;
const posterOnly = () => reduced.matches || connection?.saveData;

const flow = document.querySelector(".flow-toggle");
flow.hidden = false;
flow.addEventListener("click", () => {
  const paused = flow.getAttribute("aria-pressed") === "false";
  flow.setAttribute("aria-pressed", String(paused));
  flow.textContent = paused ? flow.dataset.play : flow.dataset.pause;
});

const scenes = document.querySelectorAll("[data-scene-view]");
const requested = new URLSearchParams(location.search).get("scene");
const first = Array.from(scenes).find(scene => scene.dataset.sceneView === requested);
window.spFirstScene = first?.dataset.sceneView || "address";
if (first) first.scrollIntoView({ block: "center" });

for (const video of document.querySelectorAll("video[data-movie]")) {
  const controls = video.nextElementSibling;
  const toggle = controls.querySelector("[data-toggle]");
  let visible = false;
  let userPaused = false;

  function syncButton() {
    toggle.setAttribute("aria-label", video.paused ? toggle.dataset.playLabel : toggle.dataset.pauseLabel);
    toggle.textContent = video.paused ? toggle.dataset.play : toggle.dataset.pause;
  }
  function play() {
    if (posterOnly()) return;
    if (!video.hasAttribute("src")) {
      video.src = mobile.matches ? video.dataset.movie.replace(/\.mp4$/, "-mo.mp4") : video.dataset.movie;
    }
    video.play().catch(syncButton);
  }
  function update() {
    if (visible && !userPaused) play();
    else video.pause();
  }
  function preferenceChanged() {
    controls.hidden = posterOnly();
    if (controls.hidden && video.hasAttribute("src")) {
      video.removeAttribute("src");
      video.load();
    }
    update();
    syncButton();
  }
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  });
  // Let the poster paint before competing for bandwidth with the film.
  function observeAfterPaint() {
    requestAnimationFrame(() => requestAnimationFrame(() => observer.observe(video)));
  }
  if (document.readyState === "complete") observeAfterPaint();
  else window.addEventListener("load", observeAfterPaint, { once: true });
  reduced.addEventListener("change", preferenceChanged);
  connection?.addEventListener("change", preferenceChanged);
  preferenceChanged();

  toggle.addEventListener("click", () => {
    userPaused = !video.paused;
    if (userPaused) video.pause();
    else play();
  });
  controls.querySelector("[data-replay]").addEventListener("click", () => {
    userPaused = false;
    video.currentTime = 0;
    play();
  });
  for (const event of ["play", "pause", "ended"]) video.addEventListener(event, syncButton);
}

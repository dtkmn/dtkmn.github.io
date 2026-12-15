import { playTape } from "@/lib/mixtape";

const room = document.querySelector<HTMLElement>(".room")!;
const panorama = room.querySelector<HTMLElement>(".panorama")!;
const scene = room.querySelector<HTMLElement>(".scene")!;
const command = room.querySelector<HTMLInputElement>("#command")!;
const views = Array.from(room.querySelectorAll<HTMLButtonElement>("[data-look]"));
const status = room.querySelector<HTMLElement>(".room-status")!;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const middle = Number(views[1].dataset.look);
let view = middle;

function panTo(fraction: number, animate = true) {
  const left = fraction * scene.clientWidth - panorama.clientWidth / 2;
  const top = scene.clientHeight * .36 - panorama.clientHeight / 2;
  panorama.scrollTo({left, top, behavior: animate && !reduced.matches ? "smooth" : "instant"});
}
views.forEach(button => button.onclick = () => panTo(Number(button.dataset.look)));
panorama.addEventListener("scroll", () => {
  const extent = scene.clientWidth - panorama.clientWidth;
  const centre = scene.clientWidth * middle - panorama.clientWidth / 2;
  const left = panorama.scrollLeft;
  const nearest = extent <= 0 ? middle : left < centre / 2 ? 0 : left > (centre + extent) / 2 ? 1 : middle;
  if (nearest === view) return;
  view = nearest;
  for (const button of views) {
    if (Number(button.dataset.look) === view) button.setAttribute("aria-current", "true");
    else button.removeAttribute("aria-current");
  }
});
const resize = new ResizeObserver(() => panTo(view, false));
resize.observe(scene);
resize.observe(panorama);
panTo(middle, false);

// Give the window one small reveal without moving either navigation bar.
function hintAtWindow() {
  const phone = matchMedia("(max-width: 600px) and (orientation: portrait)");
  if (!phone.matches || reduced.matches || panorama.clientWidth === 0) return;
  try {
    const key = "dtkmn-room-pan";
    if (localStorage.getItem(key)) return;
    localStorage.setItem(key, "seen");
  } catch {
    // Skip the hint if we can't keep it from repeating.
    return;
  }

  const controller = new AbortController();
  const { signal } = controller;
  const stop = () => controller.abort();
  // Leave the scene exactly under the visitor's finger when they take over.
  for (const event of ["pointerdown", "wheel", "keydown", "focusin", "click", "pagehide", "resize"]) {
    window.addEventListener(event, stop, { capture: true, passive: true, signal });
  }
  reduced.addEventListener("change", stop, { signal });

  function begin() {
    if (document.hidden) {
      document.addEventListener("visibilitychange", begin, { once: true, signal });
      return;
    }
    document.addEventListener("visibilitychange", stop, { signal });
    const start = panorama.scrollLeft;
    const width = panorama.clientWidth;
    const distance = Math.min(32, width * .07, start * .2);
    if (distance < 1 || Math.abs(start - (scene.clientWidth * middle - width / 2)) > 1) return stop();

    // The small first-visit pan falls between stops. Restore snapping on any exit.
    panorama.classList.add("hinting");
    signal.addEventListener("abort", () => panorama.classList.remove("hinting"), { once: true });
    const glance = performance.now() + 450;
    const ease = (t: number) => (1 - Math.cos(Math.PI * t)) / 2;
    let last = start;
    function step(now: number) {
      if (signal.aborted) return;
      if (Math.abs(panorama.scrollLeft - last) > 1) return stop();
      const elapsed = now - glance;
      if (elapsed >= 0) {
        const progress = elapsed < 600 ? ease(elapsed / 600)
          : elapsed < 720 ? 1 : 1 - ease(Math.min(1, (elapsed - 720) / 800));
        last = start - distance * progress;
        panorama.scrollLeft = last;
      }
      if (elapsed < 1520) requestAnimationFrame(step);
      else stop();
    }
    requestAnimationFrame(step);
  }
  if (document.readyState === "complete") begin();
  else window.addEventListener("load", begin, { once: true, signal });
}
hintAtWindow();

// Keep a partly visible object usable while its label crosses the edge of the room.
const edges = new IntersectionObserver(entries => {
  for (const entry of entries) {
    entry.target.classList.toggle("cropped", entry.intersectionRatio < .99);
  }
}, { root: panorama, rootMargin: "-3px", threshold: .99 });
scene.querySelectorAll(".hint").forEach(hint => edges.observe(hint));
scene.addEventListener("focusin", event => {
  if (event.target instanceof HTMLElement && event.target.matches(".object:focus-visible")) {
    event.target.scrollIntoView({block: "center", inline: "center", behavior: "instant"});
  }
});

const explore = document.querySelector<HTMLButtonElement>(".mast .explore")!;
function setHints(visible: boolean) {
  scene.classList.toggle("exploring", visible);
  explore.setAttribute("aria-pressed", String(visible));
  explore.title = visible ? "Hide hints (?)" : "Show hints (?)";
  explore.querySelector(".key")!.textContent = visible ? "×" : "?";
  status.textContent = visible ? "Object labels on. Press Escape to hide." : "Object labels off.";
}
explore.hidden = false;
explore.addEventListener("click", () => setHints(!scene.classList.contains("exploring")));

const toggle = document.querySelector<HTMLButtonElement>("[data-theme-toggle]")!;
room.querySelectorAll<HTMLButtonElement>("[data-lamp]").forEach(button => {
  button.onclick = () => toggle.click();
});

const record = room.querySelector<HTMLElement>(".tape-label")!;
const deck = room.querySelector<HTMLButtonElement>(".tape")!;
const playCommand = room.querySelector<HTMLButtonElement>(".commands [data-music]")!;
let stop: (() => void) | undefined;
let loading = false;
function setTape(playing: boolean) {
  const label = playing ? "Stop" : "Play";
  deck.setAttribute("aria-label", label + " tape · Harbour Static");
  deck.querySelector(".hint")!.textContent = label + " tape";
  playCommand.firstChild!.textContent = label.toLowerCase();
  record.hidden = !playing;
  status.textContent = playing ? "Now playing Harbour Static." : "Tape stopped.";
}
async function music() {
  if (loading) return;
  if (stop) return stop();
  loading = true;
  try {
    stop = await playTape(() => {
      stop = undefined;
      setTape(false);
    });
    setTape(true);
  } catch {
    status.textContent = "Unable to start audio.";
    deck.setAttribute("aria-label", "Retry tape · Harbour Static");
    deck.querySelector(".hint")!.textContent = "Retry tape";
  } finally {
    loading = false;
  }
}
deck.onclick = playCommand.onclick = music;

const cup = room.querySelector<HTMLAnchorElement>("[data-reading]")!;
const links: string[] = JSON.parse(cup.dataset.reading!);
function chooseReading() {
  const choices = links.filter(path => path !== cup.pathname);
  if (choices.length) cup.href = choices[Math.floor(Math.random()*choices.length)];
}
chooseReading();
window.addEventListener("pageshow", event => { if (event.persisted) chooseReading(); });

let timeout: number | undefined;
let current = "home";
const panels = Array.from(room.querySelectorAll<HTMLElement>("[data-panel]"));
function show(id: string, mode: "open" | "automatic" | "error" = "open") {
  const screen = panels.find(panel => panel.dataset.panel === id);
  if (!screen) return;
  window.clearTimeout(timeout);
  // A timed screen change can finish after the visitor has moved on.
  const follow = mode !== "automatic" || (
    view === middle && !document.hidden &&
    panels.some(panel => !panel.hidden && panel.contains(document.activeElement))
  );
  current = id;
  if (mode !== "automatic") panTo(middle);
  scene.classList.toggle("paused", ["rain","code","output"].includes(id));
  for (const panel of panels) panel.hidden = panel !== screen;
  room.querySelector<HTMLElement>("#help-title")!.textContent = mode === "error" ? "Try a command" : "C:\\>HELP";
  if (follow) {
    status.textContent = screen.getAttribute("aria-label") ?? "Back at the prompt.";
    screen.querySelector<HTMLElement>(".launch, .open-book")?.focus({preventScroll:true});
  }
  if (id === "boot") timeout = window.setTimeout(() => show("home", "automatic"), 2200);
  if (id === "rain") timeout = window.setTimeout(() => show("code", "automatic"), 3400);
}
room.querySelectorAll<HTMLButtonElement>("[data-go]").forEach(button => {
  button.onclick = () => show(button.dataset.go!);
});
window.addEventListener("keydown", event => {
  if (event.defaultPrevented || event.isComposing || event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
  if (event.key === "?") {
    if (event.target instanceof HTMLElement && (event.target.isContentEditable || event.target.matches("input,textarea,select"))) return;
    event.preventDefault();
    explore.click();
    return;
  }
  if (event.key !== "Escape") return;
  if (scene.classList.contains("exploring")) return setHints(false);
  if (current !== "home") show("home");
  else { command.value = ""; command.blur(); panTo(middle); }
});

command.form!.addEventListener("submit", event => {
  event.preventDefault();
  const text = command.value.toLowerCase().trim();
  command.value = "";
  if (!text) return;
  command.blur();
  switch (text) {
    case "help": case "?": show("help"); break;
    case "whoami": case "rain": show("rain"); break;
    case "1999": case "whoami.c": show("code"); break;
    case "run": show("output"); break;
    case "hello friend": case "hello, friend": case "hello, friend.": show("friend"); break;
    case "about": location.assign("/about/"); break;
    case "write": case "notebook": location.assign("/notebook/"); break;
    case "writing": case "articles": location.assign("/articles/"); break;
    case "projects": case "ls": case "dir": location.assign("/projects/"); break;
    case "coffee": cup.click(); break;
    case "play": if (!stop) void music(); break;
    case "stop": stop?.(); break;
    case "lamp": toggle.click(); break;
    case "night": case "day":
      if ((text === "night") !== (document.documentElement.dataset.theme === "dark")) toggle.click();
      break;
    case "clear": case "cls": show("home"); break;
    default: show("help", "error");
  }
});

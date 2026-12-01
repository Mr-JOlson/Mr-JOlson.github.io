import { geometryReport } from "./helix.js";
import { DEFINITIONS, MODULES, audit } from "./content.js";
import { renderDiagram } from "./diagram.js";

const $ = (id) => document.getElementById(id);

const state = {
  module: "dna",
  frame: 0,
  playing: false,
  speed: 1,
  timer: 0,
  view: "side",
};

const errors = [];
window.addEventListener("error", (event) => errors.push(event.message));
window.addEventListener("unhandledrejection", (event) => errors.push(String(event.reason)));

const title = $("frame-title");
const notice = $("notice");
const diagram = $("diagram");
const view3d = $("view-3d");
const view2d = $("view-2d");
const transport2d = $("transport-2d");
const transport3d = $("transport-3d");
const playButton = $("play");
const frameSlider = $("frame-slider");
const morphSlider = $("morph");
const defineTerm = $("define-term");
const defineBody = $("define-body");

let dna = null;

function openDef(id) {
  const text = DEFINITIONS[id];
  defineTerm.textContent = id.replaceAll("-", " ");
  defineBody.textContent = text || "No definition is written for this label.";
  defineBody.dataset.def = id;
}

function framesOf(moduleId) {
  const found = MODULES.find((item) => item.id === moduleId);
  return found && found.frames ? found.frames : null;
}

function dnaNotice() {
  if (!dna) {
    return "This browser did not start WebGL, so the helix cannot be drawn here. Replication, transcription, and translation still run.";
  }
  if (state.view === "end") {
    return "You are looking down the helix axis. The wider opening between the backbones is the major groove. The narrower opening is the minor groove.";
  }
  const morph = dna ? dna.morph : 1;
  if (morph < 0.2) {
    return "Ladder view. The rungs are base pairs. The coding strand runs 5′ to 3′ upward. The template strand runs the other way.";
  }
  if (morph < 0.75) {
    return "The ladder is twisting into a right-handed helix. About 10.5 base pairs make one full turn, and each step rises 0.34 nm.";
  }
  return "B-form DNA, about 2 nm across. A pairs with T (two hydrogen bonds) and G pairs with C (three). Drag to turn it. Tap a label to read it.";
}

function stopPlay() {
  state.playing = false;
  window.clearInterval(state.timer);
  playButton.textContent = "Play";
  playButton.setAttribute("aria-pressed", "false");
}

function render() {
  const frames = framesOf(state.module);
  const isDna = state.module === "dna";
  view3d.hidden = !isDna;
  view2d.hidden = isDna;
  transport3d.hidden = !isDna;
  transport2d.hidden = isDna;
  document.querySelectorAll("[data-module]").forEach((button) => {
    const on = button.dataset.module === state.module;
    button.setAttribute("aria-selected", on ? "true" : "false");
    button.tabIndex = on ? 0 : -1;
  });

  if (isDna) {
    if (dna) dna.start();
    title.textContent = state.view === "end" ? "End-on view" : "B-form DNA";
    notice.textContent = dnaNotice();
    return;
  }

  if (dna) dna.stop();
  const frame = frames[state.frame];
  title.textContent = frame.title;
  notice.textContent = frame.notice;
  frameSlider.max = String(frames.length - 1);
  frameSlider.value = String(state.frame);
  frameSlider.setAttribute("aria-valuemin", "1");
  frameSlider.setAttribute("aria-valuemax", String(frames.length));
  frameSlider.setAttribute("aria-valuenow", String(state.frame + 1));
  frameSlider.setAttribute("aria-valuetext", "Frame " + (state.frame + 1) + " of " + frames.length + ": " + frame.title);
  $("frame-count").textContent = (state.frame + 1) + " / " + frames.length;
  renderDiagram(diagram, state.module, frame, openDef);
}

function show(moduleId, frameIndex) {
  if (moduleId !== state.module) stopPlay();
  state.module = moduleId;
  const frames = framesOf(moduleId);
  state.frame = frames ? Math.max(0, Math.min(frames.length - 1, frameIndex || 0)) : 0;
  if (location.hash !== "#selftest") {
    const suffix = moduleId === "dna" ? (state.view === "end" ? "/end" : "") : "/" + state.frame;
    history.replaceState(null, "", "#" + moduleId + suffix);
  }
  render();
}

function step(delta) {
  const frames = framesOf(state.module);
  if (!frames) return;
  const next = state.frame + delta;
  if (next < 0 || next >= frames.length) {
    stopPlay();
    if (next >= frames.length) state.frame = frames.length - 1;
    render();
    return;
  }
  state.frame = next;
  render();
  if (location.hash !== "#selftest") {
    history.replaceState(null, "", "#" + state.module + "/" + state.frame);
  }
}

function play() {
  if (state.playing) {
    stopPlay();
    return;
  }
  const frames = framesOf(state.module);
  if (!frames) return;
  if (state.frame >= frames.length - 1) state.frame = 0;
  state.playing = true;
  playButton.textContent = "Pause";
  playButton.setAttribute("aria-pressed", "true");
  const ms = Math.round(1600 / state.speed);
  state.timer = window.setInterval(() => step(1), ms);
  render();
}

function bind() {
  document.querySelectorAll("[data-module]").forEach((button) => {
    button.addEventListener("click", () => show(button.dataset.module, 0));
  });
  const tabs = [...document.querySelectorAll("[data-module]")];
  $("tabs").addEventListener("keydown", (event) => {
    const index = tabs.findIndex((button) => button.dataset.module === state.module);
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      const dir = event.key === "ArrowRight" ? 1 : -1;
      const next = tabs[(index + dir + tabs.length) % tabs.length];
      next.focus();
      show(next.dataset.module, 0);
    }
  });

  $("prev").addEventListener("click", () => {
    stopPlay();
    step(-1);
  });
  $("next").addEventListener("click", () => {
    stopPlay();
    step(1);
  });
  playButton.addEventListener("click", play);
  $("reset").addEventListener("click", () => {
    stopPlay();
    state.frame = 0;
    render();
  });
  frameSlider.addEventListener("input", () => {
    stopPlay();
    state.frame = Number(frameSlider.value);
    render();
  });
  document.querySelectorAll("[data-speed]").forEach((button) => {
    button.addEventListener("click", () => {
      state.speed = Number(button.dataset.speed);
      document.querySelectorAll("[data-speed]").forEach((other) => {
        other.setAttribute("aria-pressed", other === button ? "true" : "false");
      });
      if (state.playing) {
        stopPlay();
        play();
      }
    });
  });

  $("reset-view").addEventListener("click", () => {
    if (!dna) return;
    state.view = "side";
    morphSlider.value = "100";
    dna.reset();
    render();
  });
  $("zoom-in").addEventListener("click", () => dna && dna.zoom(0.8));
  $("zoom-out").addEventListener("click", () => dna && dna.zoom(1.25));
  $("view-side").addEventListener("click", () => {
    if (!dna) return;
    state.view = "side";
    dna.sideView();
    render();
  });
  $("view-end").addEventListener("click", () => {
    if (!dna) return;
    state.view = "end";
    morphSlider.value = "100";
    dna.endView();
    render();
  });
  morphSlider.addEventListener("input", () => {
    if (!dna) return;
    state.view = "side";
    dna.setMorph(Number(morphSlider.value) / 100);
    notice.textContent = dnaNotice();
    title.textContent = dna.morph < 0.2 ? "Ladder" : "B-form DNA";
  });

  document.addEventListener("keydown", (event) => {
    const tag = event.target.tagName;
    if (tag === "INPUT" || tag === "BUTTON" || event.target.closest(".hot, .tag")) return;
    if (state.module === "dna") return;
    if (event.key === "ArrowRight") {
      event.preventDefault();
      stopPlay();
      step(1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      stopPlay();
      step(-1);
    } else if (event.key === " ") {
      event.preventDefault();
      play();
    }
  });
}

function readHash() {
  const raw = location.hash.replace("#", "");
  if (!raw || raw === "selftest") return;
  const [moduleId, rest] = raw.split("/");
  if (!MODULES.some((item) => item.id === moduleId)) return;
  if (moduleId === "dna" && rest === "end") state.view = "end";
  show(moduleId, Number(rest) || 0);
  if (moduleId === "dna" && state.view === "end" && dna) {
    morphSlider.value = "100";
    dna.endView();
    render();
  }
}

async function selfTest() {
  const out = $("selftest-out");
  const report = [];
  const geometry = geometryReport();
  const content = audit();
  report.push("geometry:" + (geometry.join("|") || "ok"));
  report.push("audit:" + (content.join("|") || "ok"));
  report.push("errors-before:" + (errors.join("|") || "none"));

  show("replication", 0);
  const firstTitle = title.textContent;
  const hot = diagram.querySelector(".hot");
  if (!hot) report.push("missing-label");
  else hot.dispatchEvent(new Event("click"));
  report.push("def:" + (defineBody.dataset.def || "none"));
  step(1);
  report.push("advanced:" + (title.textContent !== firstTitle));
  report.push("svg:" + diagram.childElementCount);

  show("transcription", 5);
  report.push("tx:" + title.textContent);
  show("translation", 6);
  report.push("tl:" + title.textContent);
  show("dna", 0);
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  const canvas = view3d.querySelector("canvas");
  report.push("canvas:" + (canvas && canvas.width > 0 ? canvas.width + "x" + canvas.height : "missing"));
  report.push("errors-after:" + (errors.join("|") || "none"));
  const ok = geometry.length === 0 && content.length === 0 && errors.length === 0 && hot && canvas && canvas.width > 0;
  out.textContent = (ok ? "PASS" : "FAIL") + "\n" + report.join("\n");
  document.title = ok ? "selftest pass" : "selftest fail";
}

async function boot() {
  bind();
  try {
    const { mountDna } = await import("./dna3d.js");
    dna = mountDna(view3d, openDef);
  } catch (error) {
    dna = null;
    errors.push(error.message || String(error));
    view3d.replaceChildren();
    const note = document.createElement("p");
    note.className = "webgl-error";
    note.textContent = "This browser did not start WebGL, so the helix cannot be drawn. Replication, transcription, and translation still run.";
    view3d.appendChild(note);
  }
  const hash = location.hash.replace("#", "");
  if (hash === "selftest") {
    show("dna", 0);
    selfTest();
    return;
  }
  if (!hash) show("dna", 0);
  else readHash();
}

boot();

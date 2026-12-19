import {
  LESSONS,
  PLAY_ORDER,
  SCENES,
  SCENE_KEYS,
  TARGET_J,
  closerNote,
  formatJoules,
  formatPercent,
  formatTrimmed,
  project,
  sceneProjections,
} from "./model.mjs";

const STORAGE_KEY = "pe-course-v1";
const FIELD_IDS = SCENE_KEYS;

const BLURBS = {
  grav: "Position above the floor. U_g = m g h.",
  elastic: "Spring shape. U_s = ½ k x². The sign of x does not change it.",
  wasteLift: "Friction through the lift. W = f h. This work leaves as heat.",
  wasteSpring: "Friction through the displacement. W = f |x|. This work leaves as heat.",
};

const fields = Object.fromEntries(FIELD_IDS.map((id) => [id, document.getElementById(id)]));
const radios = [...document.querySelectorAll('input[name="scene"]')];
const customPill = document.getElementById("custom-pill");
const fieldError = document.getElementById("field-error");
const mix = document.getElementById("mix");
const lessons = document.getElementById("lessons");
const accounts = document.getElementById("accounts");
const sceneBody = document.querySelector("#scene-table tbody");

function readStored() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeStored(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function readFields() {
  return Object.fromEntries(FIELD_IDS.map((id) => [id, fields[id].value]));
}

function writeFields(counts) {
  for (const id of FIELD_IDS) fields[id].value = String(counts[id]);
}

function invalidNotes(raw) {
  const notes = [];
  for (const id of FIELD_IDS) {
    const value = String(raw[id] ?? "").trim();
    if (value === "") continue;
    const numeric = Number(value.replace(/[$,]/g, ""));
    if (!Number.isFinite(numeric)) {
      notes.push(id);
      continue;
    }
    if (id !== "displacement" && numeric < 0) notes.push(id);
  }
  return notes;
}

let checklist = LESSONS.map((item) => ({ ...item }));

function renderLessons() {
  lessons.replaceChildren();
  for (const item of checklist) {
    const li = document.createElement("li");
    const label = document.createElement("label");
    const input = document.createElement("input");
    input.type = "checkbox";
    input.checked = item.done;
    input.addEventListener("change", () => {
      item.done = input.checked;
      persist();
      renderSummary(project(readFields()));
    });
    const text = document.createElement("span");
    const title = document.createElement("strong");
    title.textContent = item.text;
    const meta = document.createElement("span");
    meta.textContent = item.meta;
    text.append(title, meta);
    label.append(input, text);
    li.append(label);
    lessons.append(li);
  }
}

function renderMix(result) {
  const max = Math.max(...result.lines.map((line) => line.amount), 1);
  mix.replaceChildren();
  for (const line of result.lines) {
    const row = document.createElement("div");
    row.className = "mix-row";
    const name = document.createElement("span");
    name.textContent = line.label;
    const track = document.createElement("div");
    track.className = "bar";
    const fill = document.createElement("i");
    fill.style.width = `${(line.amount / max) * 100}%`;
    if (line.kind === "wasted") fill.className = "wasted";
    track.append(fill);
    const amount = document.createElement("strong");
    amount.textContent = formatJoules(line.amount);
    row.append(name, track, amount);
    mix.append(row);
  }
}

function renderAccounts(result) {
  accounts.replaceChildren();
  for (const line of result.lines) {
    const li = document.createElement("li");
    const copy = document.createElement("div");
    const title = document.createElement("h3");
    title.textContent = line.label;
    const detail = document.createElement("p");
    detail.textContent = BLURBS[line.key];
    copy.append(title, detail);
    const tag = document.createElement("span");
    tag.className = "tag";
    if (line.amount === 0) {
      tag.classList.add("tag-zero");
      tag.textContent = "Zero";
    } else if (line.kind === "wasted") {
      tag.classList.add("tag-wait");
      tag.textContent = "Wasted";
    } else {
      tag.classList.add("tag-ready");
      tag.textContent = "Stored";
    }
    li.append(copy, tag);
    accounts.append(li);
  }
}

function renderSceneTable(active) {
  sceneBody.replaceChildren();
  for (const row of sceneProjections()) {
    const tr = document.createElement("tr");
    tr.tabIndex = 0;
    tr.setAttribute("aria-current", row.key === active ? "true" : "false");
    const cells = [
      row.label,
      formatJoules(row.grav),
      formatJoules(row.elastic),
      formatJoules(row.wasted),
      formatJoules(row.workIn),
      formatJoules(row.stored),
      formatJoules(row.gap),
    ];
    for (const value of cells) {
      const td = document.createElement("td");
      td.textContent = value;
      tr.append(td);
    }
    const load = () => applyScene(row.key);
    tr.addEventListener("click", load);
    tr.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        load();
      }
    });
    sceneBody.append(tr);
  }
}

function renderBench(counts) {
  const rise = Math.min(counts.height, 5) / 5;
  const mass = document.getElementById("mass-block");
  mass.style.bottom = `calc(8px + ${rise} * (100% - 52px))`;
  const coil = document.getElementById("spring-coil");
  const extent = Math.min(Math.abs(counts.displacement), 1);
  coil.style.width = counts.displacement === 0 ? "2px" : `${Math.max(8, extent * 100)}%`;
  const direction =
    counts.displacement < 0 ? "compressed" : counts.displacement > 0 ? "extended" : "at its natural length";
  document.getElementById("bench-caption").textContent =
    `The mass is ${formatTrimmed(counts.height)} m above the floor. The spring is ${direction}, |x| = ${formatTrimmed(Math.abs(counts.displacement))} m. The drawing caps the lift at 5 m and the coil at 1 m.`;
}

function renderFormula(result) {
  const counts = result.counts;
  document.getElementById("eq-grav").textContent =
    `U_g = (${formatTrimmed(counts.mass)} kg)(${formatTrimmed(counts.gravity)} m/s²)(${formatTrimmed(counts.height)} m) = ${formatJoules(result.grav)}`;
  document.getElementById("eq-elastic").textContent =
    `U_s = ½ (${formatTrimmed(counts.springK)} N/m)(${formatTrimmed(counts.displacement)} m)² = ${formatJoules(result.elastic)}`;
  document.getElementById("eq-waste").textContent =
    `Wasted entry = (${formatTrimmed(counts.liftFriction)} N)(${formatTrimmed(counts.height)} m) + (${formatTrimmed(counts.springFriction)} N)(${formatTrimmed(Math.abs(counts.displacement))} m) = ${formatJoules(result.wasted)}`;
}

function renderSummary(result) {
  document.getElementById("kpi-stored").textContent = formatJoules(result.stored);
  document.getElementById("kpi-wasted").textContent = formatJoules(result.wasted);
  document.getElementById("kpi-wasted").classList.toggle("waste", result.wasted > 0);
  document.getElementById("kpi-gap").textContent = formatJoules(result.gap);
  document.getElementById("kpi-scene").textContent =
    result.scene === "custom" ? "Custom scene" : `${SCENES[result.scene].label} scene`;
  document.getElementById("kpi-fraction").textContent =
    result.efficiency == null
      ? "No work has entered"
      : result.wasted === 0
        ? "All of the work in is stored"
        : `${formatPercent(result.efficiency)} of the work in is stored`;
  const open = checklist.filter((item) => !item.done).length;
  document.getElementById("kpi-lessons").textContent = String(open);
  document.getElementById("kpi-lessons-note").textContent =
    open === 1 ? "1 lesson still open" : `${open} lessons still open`;
  document.getElementById("meter-fill").style.width = `${result.progress * 100}%`;
  const mark = result.milestoneCleared
    ? "The 20 J mark is cleared."
    : `${formatJoules(result.milestoneShort)} still to the 20 J mark.`;
  document.getElementById("meter-caption").textContent =
    `${formatJoules(result.stored)} stored of ${formatJoules(TARGET_J)}. ${mark} Wasted entry stays off this bar.`;
  document.getElementById("closer").textContent = closerNote(result);
  document.getElementById("work-line").textContent =
    result.efficiency == null
      ? "No work has entered this scene."
      : `Work in ${formatJoules(result.workIn)}. Storage fraction ${formatPercent(result.efficiency)}.`;
  for (const radio of radios) radio.checked = radio.value === result.scene;
  customPill.hidden = result.scene !== "custom";
  renderMix(result);
  renderAccounts(result);
  renderSceneTable(result.scene);
  renderBench(result.counts);
  renderFormula(result);
}

function persist() {
  writeStored({ counts: readFields(), lessons: checklist });
}

function paint() {
  const raw = readFields();
  const bad = invalidNotes(raw);
  fieldError.textContent = bad.length
    ? "A negative entry other than displacement counts as zero. A non-numeric entry counts as zero."
    : "";
  for (const id of FIELD_IDS) {
    fields[id].setAttribute("aria-invalid", bad.includes(id) ? "true" : "false");
  }
  const result = project(raw);
  renderSummary(result);
  persist();
}

function applyScene(key) {
  haltPlay();
  writeFields(SCENES[key].counts);
  paint();
  document.getElementById("scene").scrollIntoView({ block: "nearest" });
}

const stored = readStored();
if (stored && stored.counts) writeFields(project(stored.counts).counts);
else writeFields(SCENES.wasted.counts);

if (stored && Array.isArray(stored.lessons)) {
  const byId = new Map(stored.lessons.map((item) => [item.id, item]));
  checklist = LESSONS.map((item) => {
    const saved = byId.get(item.id);
    return saved && typeof saved.done === "boolean" ? { ...item, done: saved.done } : { ...item };
  });
}

renderLessons();
paint();

for (const input of Object.values(fields)) {
  input.addEventListener("input", () => {
    haltPlay();
    playStatus.textContent = "";
    paint();
  });
}
for (const radio of radios) {
  radio.addEventListener("change", () => {
    if (radio.checked) applyScene(radio.value);
  });
}

const playButton = document.getElementById("play-scenes");
const playStatus = document.getElementById("play-status");
const PLAY_STEP_MS = 1400;
let playTimer = null;
let playIndex = 0;

function haltPlay() {
  if (playTimer != null) clearTimeout(playTimer);
  playTimer = null;
  playButton.textContent = "Play the three scenes";
  playButton.setAttribute("aria-pressed", "false");
}

function stepPlay() {
  const key = PLAY_ORDER[playIndex];
  writeFields(SCENES[key].counts);
  paint();
  playIndex += 1;
  if (playIndex >= PLAY_ORDER.length) {
    haltPlay();
    playStatus.textContent = `Finished on ${SCENES[key].label}.`;
    return;
  }
  playStatus.textContent = `Showing ${SCENES[key].label}. ${playIndex} of ${PLAY_ORDER.length}.`;
  playTimer = setTimeout(stepPlay, PLAY_STEP_MS);
}

function startPlay() {
  if (playButton.getAttribute("aria-pressed") === "true") {
    haltPlay();
    playStatus.textContent = "Stopped.";
    return;
  }
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduceMotion) {
    const key = PLAY_ORDER[PLAY_ORDER.length - 1];
    writeFields(SCENES[key].counts);
    paint();
    haltPlay();
    playStatus.textContent = `Finished on ${SCENES[key].label}.`;
    return;
  }
  playIndex = 0;
  playButton.textContent = "Stop";
  playButton.setAttribute("aria-pressed", "true");
  playStatus.textContent = "Playing Clean lift, then Wasted entry, then Full store.";
  stepPlay();
}

playButton.addEventListener("click", startPlay);

document.getElementById("reset-scene").addEventListener("click", () => {
  haltPlay();
  playStatus.textContent = "";
  applyScene("wasted");
});
document.getElementById("reset-lessons").addEventListener("click", () => {
  haltPlay();
  checklist = LESSONS.map((item) => ({ ...item }));
  renderLessons();
  paint();
});

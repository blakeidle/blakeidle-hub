/**
 * Course model for gravitational PE, elastic PE, and wasted entry.
 *
 * Gravitational PE is zero at the floor: U_g = m g h.
 * Elastic PE is for a Hooke's-law spring: U_s = ½ k x².
 * The lift and the stretch are slow enough that kinetic energy stays
 * negligible, so the work that enters is either stored or wasted.
 * Wasted entry is friction work, f s. It leaves as heat.
 * Nothing here contacts a network.
 */

export const TARGET_J = 100;
export const MILESTONE_J = 20;

/** @type {const} */
export const SCENE_KEYS = [
  "mass",
  "height",
  "gravity",
  "liftFriction",
  "springK",
  "displacement",
  "springFriction",
];

/** Course order for the play control: clean lift, then wasted entry, then full store. */
export const PLAY_ORDER = ["clean", "wasted", "full"];

export const SCENES = {
  clean: {
    label: "Clean lift",
    counts: {
      mass: 2,
      height: 2,
      gravity: 9.8,
      liftFriction: 0,
      springK: 0,
      displacement: 0,
      springFriction: 0,
    },
  },
  wasted: {
    label: "Wasted entry",
    counts: {
      mass: 2,
      height: 2,
      gravity: 9.8,
      liftFriction: 4.5,
      springK: 320,
      displacement: 0.25,
      springFriction: 6,
    },
  },
  full: {
    label: "Full store",
    counts: {
      mass: 5,
      height: 2,
      gravity: 9.8,
      liftFriction: 0,
      springK: 100,
      displacement: 0.2,
      springFriction: 0,
    },
  },
};

export const LESSONS = [
  {
    id: "zero",
    text: "Use the floor as zero for gravitational PE",
    done: true,
    meta: "Given for this course. h is height above the floor.",
  },
  {
    id: "grav",
    text: "Compute U_g = m g h on the clean lift",
    done: false,
    meta: "Clean lift stores 39.20 J and wastes nothing.",
  },
  {
    id: "spring",
    text: "Compute U_s = ½ k x²",
    done: false,
    meta: "The sign of x does not change the store. The square does.",
  },
  {
    id: "waste",
    text: "Name the wasted entry on the wasted-entry scene",
    done: false,
    meta: "Friction work leaves as heat and stays off the stored-PE bar.",
  },
  {
    id: "ledger",
    text: "Add the ledger: work in equals stored PE plus wasted entry",
    done: false,
    meta: "Slow lift, slow stretch: kinetic energy stays negligible.",
  },
  {
    id: "target",
    text: "Load Full store and confirm 100 J stored",
    done: false,
    meta: "The meter fills when stored PE reaches 100 J.",
  },
];

function finiteNumber(value) {
  if (typeof value === "number") return value;
  if (typeof value === "string") {
    const trimmed = value.trim().replace(/[$,]/g, "");
    if (trimmed === "") return Number.NaN;
    return Number(trimmed);
  }
  return Number.NaN;
}

function roundPlaces(value, places) {
  const factor = 10 ** places;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

/** Energies are reported to the hundredth of a joule. */
export function roundJoules(amount) {
  return roundPlaces(amount, 2);
}

/** Non-negative scene quantities. Invalid or negative input becomes 0. */
export function sanitizeQuantity(value) {
  const n = finiteNumber(value);
  if (!Number.isFinite(n) || n < 0) return 0;
  return roundPlaces(n, 4);
}

/** Displacement keeps its sign. Blank or non-numeric input becomes 0. */
export function sanitizeDisplacement(value) {
  const n = finiteNumber(value);
  if (!Number.isFinite(n)) return 0;
  return roundPlaces(n, 4);
}

export function emptyCounts() {
  return {
    mass: 0,
    height: 0,
    gravity: 0,
    liftFriction: 0,
    springK: 0,
    displacement: 0,
    springFriction: 0,
  };
}

export function sanitizeCounts(raw) {
  const source = raw && typeof raw === "object" ? raw : {};
  return {
    mass: sanitizeQuantity(source.mass),
    height: sanitizeQuantity(source.height),
    gravity: sanitizeQuantity(source.gravity),
    liftFriction: sanitizeQuantity(source.liftFriction),
    springK: sanitizeQuantity(source.springK),
    displacement: sanitizeDisplacement(source.displacement),
    springFriction: sanitizeQuantity(source.springFriction),
  };
}

export function sameCounts(a, b) {
  return SCENE_KEYS.every((key) => a[key] === b[key]);
}

/** @returns {"clean" | "wasted" | "full" | "custom"} */
export function matchScene(counts) {
  const clean = sanitizeCounts(counts);
  for (const key of Object.keys(SCENES)) {
    if (sameCounts(clean, SCENES[key].counts)) return key;
  }
  return "custom";
}

/**
 * @param {Record<string, unknown>} raw
 */
export function project(raw) {
  const counts = sanitizeCounts(raw);
  const grav = roundJoules(counts.mass * counts.gravity * counts.height);
  const elastic = roundJoules(0.5 * counts.springK * counts.displacement ** 2);
  const wasteLift = roundJoules(counts.liftFriction * counts.height);
  const wasteSpring = roundJoules(counts.springFriction * Math.abs(counts.displacement));
  const stored = roundJoules(grav + elastic);
  const wasted = roundJoules(wasteLift + wasteSpring);
  const workIn = roundJoules(stored + wasted);
  const gap = roundJoules(Math.max(0, TARGET_J - stored));
  const weight = counts.mass * counts.gravity;
  const extraHeight = gap === 0 ? 0 : weight === 0 ? null : gap / weight;
  const extraExtension =
    gap === 0
      ? 0
      : counts.springK === 0
        ? null
        : Math.max(
            0,
            Math.sqrt(counts.displacement ** 2 + (2 * gap) / counts.springK) -
              Math.abs(counts.displacement),
          );
  const lines = [
    { key: "grav", label: "Gravitational PE", amount: grav, kind: "stored" },
    { key: "elastic", label: "Elastic PE", amount: elastic, kind: "stored" },
    { key: "wasteLift", label: "Wasted on the lift", amount: wasteLift, kind: "wasted" },
    { key: "wasteSpring", label: "Wasted on the spring", amount: wasteSpring, kind: "wasted" },
  ];
  return {
    counts,
    grav,
    elastic,
    wasteLift,
    wasteSpring,
    stored,
    wasted,
    workIn,
    efficiency: workIn === 0 ? null : stored / workIn,
    lines,
    gap,
    progress: Math.min(1, stored / TARGET_J),
    milestoneCleared: stored >= MILESTONE_J,
    milestoneShort: roundJoules(Math.max(0, MILESTONE_J - stored)),
    scene: matchScene(counts),
    extraHeight,
    extraExtension,
  };
}

export function sceneProjections() {
  return Object.entries(SCENES).map(([key, scene]) => ({
    key,
    label: scene.label,
    ...project(scene.counts),
  }));
}

const joules = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const measure = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const trimmed = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 4,
});

const percent = new Intl.NumberFormat("en-US", {
  style: "percent",
  maximumFractionDigits: 1,
});

export function formatJoules(amount) {
  return `${joules.format(roundJoules(amount))} J`;
}

export function formatMeasure(amount, unit) {
  return `${measure.format(amount)} ${unit}`;
}

export function formatTrimmed(amount) {
  return trimmed.format(amount);
}

export function formatPercent(ratio) {
  if (ratio == null) return "—";
  return percent.format(ratio);
}

export function closerNote(result) {
  if (result.gap === 0) {
    return "100 J of potential energy is stored in this scene.";
  }
  const options = [];
  if (result.extraHeight != null) {
    options.push(`${formatMeasure(result.extraHeight, "m")} more lift at this mass and g`);
  }
  if (result.extraExtension != null) {
    options.push(`${formatMeasure(result.extraExtension, "m")} more spring displacement at this k`);
  }
  const storedLine = `Still ${formatJoules(result.gap)} short of the 100 J store.`;
  const frictionLine = "Friction changes wasted entry and leaves stored PE as it is.";
  if (options.length === 0) {
    return `${storedLine} Set a mass and g, or a spring constant, to store the rest. ${frictionLine}`;
  }
  const how = options.length === 2 ? `${options[0]}, or ${options[1]},` : options[0];
  const sentence = `${how.charAt(0).toUpperCase()}${how.slice(1)} would store it.`;
  return `${storedLine} ${sentence} ${frictionLine}`;
}

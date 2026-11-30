// B-form geometry shared by the 3D model and the tests.
// Units are nanometers. The helix axis is +y. Index 0 is the 5' end of the coding strand.

export const BP_PER_TURN = 10.5;
export const RISE_NM = 0.34;
export const RADIUS_NM = 1.0;
export const DIAMETER_NM = 2.0;
// Short arc between the two backbones at one base pair. The long way around is the major groove.
export const MINOR_ARC = (127 * Math.PI) / 180;

// One gene, used in every module. Coding strand, 5' → 3'.
// ATG CCA TTT GGT TAA → Met–Pro–Phe–Gly, then stop.
export const CODING = "ATGCCATTTGGTTAA";

// DNA past the coding sequence, drawn in transcription only.
// This is the terminator. It is not part of the gene and not the stop codon.
export const DOWNSTREAM = "GCG";

const COMPLEMENT = { A: "T", T: "A", G: "C", C: "G" };

export function complement(base) {
  const paired = COMPLEMENT[base];
  if (!paired) throw new Error("Not a DNA base: " + base);
  return paired;
}

export function hBonds(base) {
  return base === "G" || base === "C" ? 3 : 2;
}

// Template written 3' → 5' left to right, so it sits under the coding strand.
export function templateLeftToRight(seq = CODING) {
  return [...seq].map(complement).join("");
}

export function nucleotidePosition(index, strand, morph) {
  const m = Math.min(1, Math.max(0, morph));
  const twist = index * ((2 * Math.PI) / BP_PER_TURN) * m;
  const separation = Math.PI + (MINOR_ARC - Math.PI) * m;
  const theta = strand === 1 ? twist : twist + separation;
  const y = (index - (CODING.length - 1) / 2) * RISE_NM;
  return {
    x: RADIUS_NM * Math.cos(theta),
    y,
    z: -RADIUS_NM * Math.sin(theta),
    theta,
  };
}

export function pairAt(index, seq = CODING) {
  const a = seq[index];
  const b = complement(a);
  return { coding: a, template: b, bonds: hBonds(a) };
}

function hypot2(x, z) {
  return Math.hypot(x, z);
}

// Returns a list of problems. An empty list means the geometry matches the spec.
export function geometryReport() {
  const errors = [];
  const n = CODING.length;
  if (n < 12 || n > 16) errors.push("sequence length " + n);

  const p0 = nucleotidePosition(0, 1, 1);
  const p1 = nucleotidePosition(1, 1, 1);
  const rise = p1.y - p0.y;
  if (Math.abs(rise - RISE_NM) > 1e-9) errors.push("rise " + rise);

  const radius = hypot2(p0.x, p0.z);
  if (Math.abs(radius - RADIUS_NM) > 1e-9) errors.push("radius " + radius);
  if (Math.abs(DIAMETER_NM - 2 * RADIUS_NM) > 1e-9) errors.push("diameter");

  const dTheta = Math.atan2(
    p0.x * p1.z - p0.z * p1.x,
    p0.x * p1.x + p0.z * p1.z
  );
  // z uses −sin, so the signed angle in the xz plane is the twist step.
  const step = (2 * Math.PI) / BP_PER_TURN;
  if (Math.abs(Math.abs(dTheta) - step) > 1e-6) errors.push("twist step " + dTheta);

  // Right-handed: as y increases, tangent · (up × radial) > 0.
  const radial = { x: p0.x, y: 0, z: p0.z };
  const tangent = { x: p1.x - p0.x, y: p1.y - p0.y, z: p1.z - p0.z };
  const cx = radial.z;
  const cy = 0;
  const cz = -radial.x;
  const handed = cx * tangent.x + cy * tangent.y + cz * tangent.z;
  if (handed <= 0) errors.push("helix is not right-handed");

  // One turn is 10.5 steps, so index 0 and the angle after 10.5 steps coincide.
  const afterTurn = (10.5 * 2 * Math.PI) / BP_PER_TURN;
  if (Math.abs(afterTurn - 2 * Math.PI) > 1e-9) errors.push("bp per turn");

  const a = nucleotidePosition(7, 1, 1);
  const b = nucleotidePosition(7, 2, 1);
  let minor = Math.abs(b.theta - a.theta) % (2 * Math.PI);
  if (minor > Math.PI) minor = 2 * Math.PI - minor;
  const major = 2 * Math.PI - minor;
  if (!(minor < major - 0.2)) errors.push("grooves are not asymmetric");
  if (Math.abs(minor - MINOR_ARC) > 1e-6) errors.push("minor arc " + minor);

  // Ladder: no twist, strands opposite.
  const l1 = nucleotidePosition(0, 1, 0);
  const l2 = nucleotidePosition(4, 1, 0);
  const l3 = nucleotidePosition(0, 2, 0);
  if (Math.abs(l1.x - l2.x) > 1e-9 || Math.abs(l1.z - l2.z) > 1e-9) {
    errors.push("ladder is still twisted");
  }
  const sep = Math.hypot(l1.x - l3.x, l1.z - l3.z);
  if (Math.abs(sep - 2) > 1e-6) errors.push("ladder separation " + sep);

  // Antiparallel ends. Coding 5' is the low end. Template 5' is the high end.
  const coding5 = nucleotidePosition(0, 1, 1);
  const coding3 = nucleotidePosition(n - 1, 1, 1);
  const template3 = nucleotidePosition(0, 2, 1);
  const template5 = nucleotidePosition(n - 1, 2, 1);
  if (!(coding5.y < coding3.y)) errors.push("coding strand direction");
  if (!(template5.y > template3.y)) errors.push("template strand direction");

  for (let i = 0; i < n; i++) {
    const pair = pairAt(i);
    if (complement(pair.coding) !== pair.template) errors.push("pair " + i);
    const expect = pair.coding === "A" || pair.coding === "T" ? 2 : 3;
    if (pair.bonds !== expect) errors.push("bonds " + i);
  }

  if (templateLeftToRight() !== "TACGGTAAACCAATT") errors.push("template sequence");
  return errors;
}

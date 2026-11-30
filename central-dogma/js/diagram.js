// Frame-by-frame pictures for replication, transcription, and translation.
// The same 15-base gene is drawn left to right in every module.

import { CODING, DOWNSTREAM, complement, hBonds, templateLeftToRight } from "./helix.js";
import { BASE_DEF, COLOR, CODONS, aminoDef } from "./content.js";

const SVG = "http://www.w3.org/2000/svg";
const GENE_X = 168;
const SLOT = 56;

function el(name, attrs) {
  const node = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attrs)) {
    if (value != null) node.setAttribute(key, value);
  }
  return node;
}

function gx(index) {
  return GENE_X + index * SLOT;
}

function add(parent, name, attrs) {
  const node = el(name, attrs);
  parent.appendChild(node);
  return node;
}

function tag(parent, x, y, text, defId, openDef) {
  const width = Math.max(48, text.length * 8.1 + 18);
  const height = 28;
  const group = el("g", {
    class: "hot",
    tabindex: "0",
    role: "button",
    "aria-label": text,
    transform: "translate(" + (x - width / 2) + " " + (y - height / 2) + ")",
  });
  group.appendChild(el("rect", {
    width, height, rx: 7, fill: "#fff", stroke: "#000", "stroke-width": 1.6,
  }));
  const label = el("text", {
    x: width / 2,
    y: height / 2 + 1,
    "text-anchor": "middle",
    "dominant-baseline": "middle",
    fill: "#000",
    "font-size": "15",
    "font-weight": "700",
  });
  label.textContent = text;
  group.appendChild(label);
  const fire = (event) => {
    event.preventDefault();
    event.stopPropagation();
    openDef(defId);
  };
  group.addEventListener("click", fire);
  group.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") fire(event);
  });
  parent.appendChild(group);
}

function halo(parent, x, y, w, h) {
  add(parent, "rect", {
    x: x - w / 2,
    y: y - h / 2,
    width: w,
    height: h,
    rx: 14,
    fill: "none",
    stroke: "#000",
    "stroke-width": 2.4,
    "stroke-dasharray": "7 5",
  });
}

function baseBody(parent, x, y, letter, opts = {}) {
  const fill = opts.fill || COLOR[letter] || COLOR.phosphate;
  const width = opts.w || 40;
  const height = opts.h || 28;
  add(parent, "rect", {
    x: x - width / 2,
    y: y - height / 2,
    width,
    height,
    rx: 6,
    fill,
    stroke: opts.stroke || "#111827",
    "stroke-width": 1,
  });
  const text = add(parent, "text", {
    x,
    y: y + 1,
    "text-anchor": "middle",
    "dominant-baseline": "middle",
    fill: opts.ink || "#000",
    stroke: "#fff",
    "stroke-width": 3.5,
    "paint-order": "stroke",
    "font-size": "16",
    "font-weight": "700",
  });
  text.textContent = letter;
}

function segment(parent, x1, y1, x2, y2, color) {
  add(parent, "line", {
    x1, y1, x2, y2,
    stroke: color,
    "stroke-width": 8,
    "stroke-linecap": "round",
  });
}

function backbone(parent, x1, x2, y, color) {
  segment(parent, x1, y, x2, y, color);
}

function endMark(parent, x, y, text, defId, openDef) {
  tag(parent, x, y, text, defId, openDef);
}

function legend(parent, letters, openDef) {
  let x = 150;
  for (const letter of letters) {
    baseBody(parent, x, 612, letter, { w: 26, h: 22 });
    const name = BASE_DEF[letter];
    const width = Math.max(48, name.length * 8.1 + 18);
    tag(parent, x + 18 + width / 2, 612, name, name, openDef);
    x += 30 + width + 18;
  }
}

function hbondMarks(parent, x, y1, y2, bonds) {
  const span = y2 - y1;
  const mid = (y1 + y2) / 2;
  const gap = 7;
  for (let i = 0; i < bonds; i++) {
    const offset = (i - (bonds - 1) / 2) * gap;
    add(parent, "line", {
      x1: x + offset,
      x2: x + offset,
      y1: mid - span * 0.18,
      y2: mid + span * 0.18,
      stroke: COLOR.hbond,
      "stroke-width": 3,
      "stroke-linecap": "round",
    });
  }
}

function enzyme(parent, x, y, w, h, fill, label, defId, openDef, labelDy, labelDx) {
  add(parent, "rect", {
    x: x - w / 2,
    y: y - h / 2,
    width: w,
    height: h,
    rx: 16,
    fill,
    stroke: "#111827",
    "stroke-width": 1.5,
    opacity: fill === "#fff" ? 1 : 0.94,
  });
  tag(parent, x + (labelDx || 0), y + (labelDy == null ? h / 2 + 18 : labelDy), label, defId, openDef);
}

function arrowHead(parent, x, y, dir, color) {
  const s = dir === "right" ? 1 : -1;
  add(parent, "polygon", {
    points: [
      [x, y],
      [x - 12 * s, y - 7],
      [x - 12 * s, y + 7],
    ].map((p) => p.join(",")).join(" "),
    fill: color,
  });
}

const TEMPLATE = templateLeftToRight();
const TX_LENGTH = CODING.length + DOWNSTREAM.length;

function dnaCoding(index) {
  return index < CODING.length ? CODING[index] : DOWNSTREAM[index - CODING.length];
}

function dnaTemplate(index) {
  return complement(dnaCoding(index));
}

function drawReplication(svg, frame, openDef) {
  if (frame.product) {
    drawProducts(svg, openDef);
    legend(svg, ["A", "T", "G", "C"], openDef);
    return;
  }

  const fork = frame.fork ?? 15;
  const synthesizing = Boolean(frame.leading || (frame.fragments && frame.fragments.length) || frame.laggingContinuous);
  const opennessAt = (i) => {
    // fork 15 with no new strands is the intact helix. The same fork value after
    // synthesis means this window is fully open because the fork has moved on.
    if (fork >= CODING.length) return synthesizing ? 1 : 0;
    return i < fork ? 1 : 0;
  };

  const lanesFor = (openness) => {
    const top = 268 + (156 - 268) * openness;
    const bot = 392 + (468 - 392) * openness;
    return { top, bot, lead: top + 50, lag: bot - 50 };
  };

  // Parent strands, base by base, so the fork can be partly open.
  for (let i = 0; i < CODING.length; i++) {
    const open = opennessAt(i);
    const lanes = lanesFor(open);
    const x = gx(i);
    const topLetter = TEMPLATE[i];
    const botLetter = CODING[i];
    if (i > 0) {
      const prev = lanesFor(opennessAt(i - 1));
      segment(svg, gx(i - 1), prev.top - 20, x, lanes.top - 20, COLOR.phosphate);
      segment(svg, gx(i - 1), prev.bot + 20, x, lanes.bot + 20, COLOR.phosphate);
    }
    baseBody(svg, x, lanes.top, topLetter);
    baseBody(svg, x, lanes.bot, botLetter);
    if (open < 0.35) hbondMarks(svg, x, lanes.top, lanes.bot, hBonds(topLetter));
  }

  const leftLanes = lanesFor(opennessAt(0));
  const rightLanes = lanesFor(opennessAt(CODING.length - 1));
  endMark(svg, gx(0) - 62, leftLanes.top, "3′", "three-prime", openDef);
  endMark(svg, gx(CODING.length - 1) + 58, rightLanes.top, "5′", "five-prime", openDef);
  endMark(svg, gx(0) - 62, leftLanes.bot, "5′", "five-prime", openDef);
  endMark(svg, gx(CODING.length - 1) + 58, rightLanes.bot, "3′", "three-prime", openDef);
  if (frame.focus === "pairs" || frame.focus === "origin") {
    tag(svg, gx(11), leftLanes.top - 46, "template", "template-strand", openDef);
    tag(svg, gx(7), leftLanes.bot + 52, "coding strand", "coding-strand", openDef);
  }

  if (frame.origin) {
    halo(svg, (gx(0) + gx(2)) / 2, lanesFor(0).top - 8, SLOT * 3.2, 150);
    tag(svg, (gx(0) + gx(2)) / 2, lanesFor(0).bot + 56, "origin", "origin", openDef);
  }

  if (frame.focus === "pairs") {
    halo(svg, gx(2), (lanesFor(0).top + lanesFor(0).bot) / 2, 70, 170);
    tag(svg, gx(2) + 78, (lanesFor(0).top + lanesFor(0).bot) / 2, "G–C, 3 bonds", "hydrogen-bond", openDef);
    tag(svg, gx(0), lanesFor(0).top - 46, "A–T, 2 bonds", "base-pair", openDef);
    tag(svg, gx(8), lanesFor(0).top - 46, "backbone", "backbone", openDef);
  }

  drawNewStrand(svg, frame, lanesFor, opennessAt, openDef);

  if (frame.helicase) {
    const boundary = Math.max(1, Math.min(fork, CODING.length));
    const left = lanesFor(opennessAt(boundary - 1));
    const right = lanesFor(opennessAt(Math.min(boundary, CODING.length - 1)));
    const x = fork >= CODING.length ? gx(CODING.length - 1) + 36 : (gx(boundary - 1) + gx(Math.min(boundary, CODING.length - 1))) / 2;
    const y = (left.top + left.bot + right.top + right.bot) / 4;
    // Label sits in the open fork, left of the enzyme. Below the box it covered the next base.
    enzyme(svg, x, y, 74, 86, COLOR.helicase, "helicase", "helicase", openDef, 0, -86);
    if (frame.focus === "helicase") halo(svg, x, y - 10, 120, 130);
  }

  if (frame.ssb) {
    for (const index of [1, 3]) {
      if (index < fork) {
        const lanes = lanesFor(1);
        add(svg, "circle", { cx: gx(index), cy: lanes.top - 28, r: 9, fill: "#fff", stroke: COLOR.phosphate, "stroke-width": 3 });
        add(svg, "circle", { cx: gx(index), cy: lanes.bot + 28, r: 9, fill: "#fff", stroke: COLOR.phosphate, "stroke-width": 3 });
      }
    }
    tag(svg, gx(1), lanesFor(1).top - 52, "SSB", "ssb", openDef);
    if (frame.focus === "ssb") halo(svg, gx(2), lanesFor(1).top - 28, 160, 50);
  }

  if (frame.primase) {
    const at = Math.max(0, Math.min(fork, CODING.length) - 1);
    const lanes = lanesFor(opennessAt(at));
    // Primase lays primers on the lagging-strand template, the bottom strand.
    enzyme(svg, gx(at) - 10, lanes.bot + 62, 70, 32, "#fff", "primase", "primase", openDef);
  }

  if (frame.ligase) {
    const x = (gx(8) + gx(9)) / 2;
    const y = lanesFor(1).lag;
    enzyme(svg, x, y + 62, 78, 34, "#fff", "ligase", "ligase", openDef);
    if (frame.focus === "ligase") halo(svg, x, y, 80, 70);
  }

  legend(svg, ["A", "T", "G", "C", "U"], openDef);
}

function drawNewStrand(svg, frame, lanesFor, opennessAt, openDef) {
  const lead = frame.leading;
  if (lead && lead.to > 0) {
    const y = lanesFor(1).lead;
    const primerUntil = lead.primerUntil || 0;
    if (primerUntil > 0) backbone(svg, gx(0), gx(primerUntil - 1), y, COLOR.U);
    if (lead.to > primerUntil) {
      const start = primerUntil === 0 ? 0 : primerUntil;
      backbone(svg, gx(start), gx(lead.to - 1), y, COLOR.phosphate);
    }
    for (let i = 0; i < lead.to; i++) {
      const letter = i < primerUntil ? (CODING[i] === "T" ? "U" : CODING[i]) : CODING[i];
      baseBody(svg, gx(i), y - 26, letter);
    }
    endMark(svg, gx(0) - 48, y - 26, "5′", "five-prime", openDef);
    arrowHead(svg, gx(lead.to - 1) + 28, y - 26, "right", COLOR.dnaPol);
    if (lead.pol) {
      // Above the new strand, clear of the parent bases. The label sits on top of the box.
      enzyme(svg, gx(lead.to - 1), y - 92, 92, 36, COLOR.dnaPol, "DNA polymerase", "dna-polymerase", openDef, -(36 / 2 + 18));
    }
    if (frame.focus === "leading") {
      halo(svg, (gx(0) + gx(lead.to - 1)) / 2, y - 30, SLOT * lead.to + 20, 80);
      tag(svg, (gx(0) + gx(lead.to - 1)) / 2, y + 28, "leading strand", "leading-strand", openDef);
    }
    if (frame.focus === "primer" && primerUntil > 0) {
      halo(svg, (gx(0) + gx(primerUntil - 1)) / 2, y - 26, SLOT * primerUntil + 24, 60);
      tag(svg, gx(0), y + 24, "RNA primer", "primer", openDef);
    }
  }

  const fragments = frame.fragments || [];
  const yLag = lanesFor(1).lag;
  if (frame.laggingContinuous) {
    backbone(svg, gx(0), gx(CODING.length - 1), yLag, COLOR.phosphate);
    for (let i = 0; i < CODING.length; i++) baseBody(svg, gx(i), yLag + 26, TEMPLATE[i]);
    endMark(svg, gx(CODING.length - 1) + 46, yLag + 26, "5′", "five-prime", openDef);
    endMark(svg, gx(0) - 46, yLag + 26, "3′", "three-prime", openDef);
    tag(svg, gx(7), yLag + 62, "lagging strand", "lagging-strand", openDef);
    return;
  }

  for (const frag of fragments) {
    const primerStart = frag.five - (frag.primerLen || 0) + 1;
    if (frag.primerLen > 0) backbone(svg, gx(primerStart), gx(frag.five), yLag, COLOR.U);
    if (frag.three < primerStart) backbone(svg, gx(frag.three), gx(Math.max(frag.three, primerStart - 1)), yLag, COLOR.phosphate);
    if (!frag.primerLen) backbone(svg, gx(frag.three), gx(frag.five), yLag, COLOR.phosphate);
    for (let i = frag.three; i <= frag.five; i++) {
      const dnaLetter = TEMPLATE[i];
      const letter = i >= primerStart && frag.primerLen ? (dnaLetter === "T" ? "U" : dnaLetter) : dnaLetter;
      baseBody(svg, gx(i), yLag + 26, letter);
    }
    // Above the 5′ base. yLag - 14 sat on the helicase label when the primer is still at the fork.
    endMark(svg, gx(frag.five), yLag - 6, "5′", "five-prime", openDef);
    arrowHead(svg, gx(frag.three) - 24, yLag + 26, "left", COLOR.dnaPol);
    if (frag.pol) {
      // Below the parent backbone. yLag + 78 put the box on that line.
      enzyme(svg, gx(frag.three), yLag + 112, 92, 36, COLOR.dnaPol, "DNA polymerase", "dna-polymerase", openDef);
    }
  }

  if (frame.focus === "lagging" && fragments.length) {
    const frag = fragments[fragments.length - 1];
    halo(svg, (gx(frag.three) + gx(frag.five)) / 2, yLag + 20, SLOT * (frag.five - frag.three + 1) + 30, 90);
    tag(svg, (gx(frag.three) + gx(frag.five)) / 2, yLag - 24, "lagging strand", "lagging-strand", openDef);
  }
  if (frame.focus === "okazaki" && fragments.length) {
    const frag = fragments[fragments.length - 1];
    halo(svg, (gx(frag.three) + gx(frag.five)) / 2, yLag + 20, SLOT * (frag.five - frag.three + 1) + 36, 90);
    tag(svg, (gx(frag.three) + gx(frag.five)) / 2, yLag - 28, "Okazaki fragment", "okazaki", openDef);
  }
  if (frame.focus === "primer") {
    for (const frag of fragments) {
      if (frag.primerLen) {
        // Left of the primer, above its bases, clear of the fork and the template letters.
        tag(svg, gx(frag.three) - 48, yLag - 14, "RNA primer", "primer", openDef);
      }
    }
  }
  if (frame.focus === "nick" && fragments.length > 1) {
    const x = (gx(fragments[0].five) + gx(fragments[1].three)) / 2;
    halo(svg, x, yLag, 54, 70);
    tag(svg, x, yLag - 36, "nick", "nick", openDef);
  }
}

function drawProducts(svg, openDef) {
  const rows = [
    { y: 210, parent: TEMPLATE, child: CODING, parentSide: "top", parentEndL: "3′", parentEndR: "5′", childEndL: "5′", childEndR: "3′" },
    { y: 430, parent: CODING, child: TEMPLATE, parentSide: "bottom", parentEndL: "5′", parentEndR: "3′", childEndL: "3′", childEndR: "5′" },
  ];
  rows.forEach((row) => {
    backbone(svg, gx(0), gx(CODING.length - 1), row.y - 34, COLOR.phosphate);
    backbone(svg, gx(0), gx(CODING.length - 1), row.y + 34, COLOR.dnaPol);
    for (let i = 0; i < CODING.length; i++) {
      baseBody(svg, gx(i), row.y - 16, row.parent[i], { h: 24, w: 36 });
      baseBody(svg, gx(i), row.y + 16, row.child[i], { h: 24, w: 36 });
      hbondMarks(svg, gx(i), row.y - 16, row.y + 16, hBonds(row.parent[i]));
    }
    endMark(svg, gx(0) - 48, row.y - 20, row.parentEndL, row.parentEndL === "5′" ? "five-prime" : "three-prime", openDef);
    endMark(svg, gx(CODING.length - 1) + 48, row.y - 20, row.parentEndR, row.parentEndR === "5′" ? "five-prime" : "three-prime", openDef);
  });
  tag(svg, gx(3), 128, "parent", "backbone", openDef);
  tag(svg, gx(11), 300, "new", "leading-strand", openDef);
  tag(svg, gx(3), 348, "parent", "backbone", openDef);
  tag(svg, gx(11), 512, "new", "lagging-strand", openDef);
  tag(svg, gx(7), 562, "one parent strand in each helix", "semiconservative", openDef);
}

function transcriptionLanes(openAt) {
  return (index) => {
    const open = openAt(index);
    const codingY = 268 + (168 - 268) * open;
    const templateY = 392 + (456 - 392) * open;
    return { codingY, templateY };
  };
}

function rnaLetter(index) {
  const dna = dnaCoding(index);
  return dna === "T" ? "U" : dna;
}

// Inside the bubble the RNA sits on the template. Upstream of the bubble, and after
// release, the 5' end runs above the coding strand. It is not paired with that strand.
const RNA_TAIL_Y = 136;
const RNA_HYBRID_GAP = 52;

function drawTranscriptRna(svg, frame, lane, openDef) {
  const n = frame.rna;
  if (n <= 0) return;
  const bubble = frame.bubble;
  const positions = [];
  for (let i = 0; i < n; i++) {
    const inBubble = Boolean(bubble) && i >= bubble[0] && i <= bubble[1];
    if (inBubble) {
      const templateY = lane(i).templateY;
      positions.push({ x: gx(i), y: templateY - RNA_HYBRID_GAP, paired: true, templateY });
    } else {
      positions.push({ x: gx(i), y: RNA_TAIL_Y, paired: false });
    }
  }

  for (let i = 1; i < n; i++) {
    const a = positions[i - 1];
    const b = positions[i];
    const y1 = a.y - 18;
    const y2 = b.y - 18;
    // White understroke so the tail reads as passing in front of the DNA backbone.
    add(svg, "line", {
      x1: a.x, y1, x2: b.x, y2,
      stroke: "#fff",
      "stroke-width": 14,
      "stroke-linecap": "round",
    });
    segment(svg, a.x, y1, b.x, y2, COLOR.U);
  }

  for (let i = 0; i < n; i++) {
    const p = positions[i];
    baseBody(svg, p.x, p.y, rnaLetter(i));
    if (p.paired) hbondMarks(svg, p.x, p.y, p.templateY, hBonds(dnaCoding(i)));
  }

  const first = positions[0];
  const last = positions[n - 1];
  endMark(svg, first.x - 42, first.y, "5′", "five-prime", openDef);
  if (!frame.released) arrowHead(svg, last.x + 28, last.y, "right", COLOR.rnaPol);
  else endMark(svg, last.x + 42, last.y, "3′", "three-prime", openDef);

  if (frame.focus === "rna" || frame.focus === "release") {
    const anchor = positions[Math.min(1, n - 1)];
    halo(svg, anchor.x, anchor.y, 150, 64);
    tag(
      svg,
      anchor.x + 78,
      anchor.y - 40,
      frame.released ? "released RNA" : "RNA transcript",
      frame.released ? "mrna" : "uracil",
      openDef
    );
  }
  if (frame.focus === "direction") {
    tag(svg, gx(Math.min(4, n - 1)), RNA_TAIL_Y - 46, "RNA grows 5′ → 3′", "rna-polymerase", openDef);
  }
}

function drawTranscription(svg, frame, openDef) {
  if (frame.product) {
    drawTranscriptProduct(svg, openDef);
    legend(svg, ["A", "T", "G", "C", "U"], openDef);
    return;
  }

  const bubble = frame.bubble;
  const openAt = (i) => (bubble && i >= bubble[0] && i <= bubble[1] ? 1 : 0);
  const lane = transcriptionLanes(openAt);

  // Short of the coding strand's 5′ tag. A wider box ran into that tag.
  add(svg, "rect", {
    x: 8, y: 214, width: 92, height: 150, rx: 12,
    fill: "#fff", stroke: "#000", "stroke-width": 1.5,
  });
  tag(svg, 54, 289, "promoter", "promoter", openDef);
  if (frame.focus === "promoter") halo(svg, 54, 289, 108, 170);

  for (let i = 0; i < TX_LENGTH; i++) {
    const { codingY, templateY } = lane(i);
    const x = gx(i);
    if (i > 0) {
      const prev = lane(i - 1);
      segment(svg, gx(i - 1), prev.codingY - 18, x, codingY - 18, COLOR.phosphate);
      segment(svg, gx(i - 1), prev.templateY + 18, x, templateY + 18, COLOR.phosphate);
    }
    baseBody(svg, x, codingY, dnaCoding(i));
    baseBody(svg, x, templateY, dnaTemplate(i));
    if (!bubble || i < bubble[0] || i > bubble[1]) {
      hbondMarks(svg, x, codingY, templateY, hBonds(dnaCoding(i)));
    }
  }

  endMark(svg, gx(0) - 28, lane(0).codingY - 36, "5′", "five-prime", openDef);
  endMark(svg, gx(TX_LENGTH - 1) + 40, lane(TX_LENGTH - 1).codingY - 36, "3′", "three-prime", openDef);
  endMark(svg, gx(0) - 36, lane(0).templateY + 36, "3′", "three-prime", openDef);
  endMark(svg, gx(TX_LENGTH - 1) + 40, lane(TX_LENGTH - 1).templateY + 36, "5′", "five-prime", openDef);

  if (frame.focus === "strands") {
    tag(svg, gx(4), 118, "coding strand", "coding-strand", openDef);
    tag(svg, gx(10), 530, "template strand", "template-strand", openDef);
    halo(svg, gx(7), 330, 820, 360);
  } else {
    tag(svg, gx(2), frame.rna > 0 ? 68 : 112, "coding", "coding-strand", openDef);
    tag(svg, gx(12), 548, "template", "template-strand", openDef);
  }

  drawTranscriptRna(svg, frame, lane, openDef);

  if (frame.pol === "promoter") {
    enzyme(svg, 78, 168, 100, 42, COLOR.rnaPol, "RNA polymerase", "rna-polymerase", openDef, -(42 / 2 + 16));
  } else if (typeof frame.pol === "number") {
    const y = (lane(frame.pol).codingY + lane(frame.pol).templateY) / 2;
    // Label sits above the enzyme so it does not cover the RNA-template hybrid.
    enzyme(svg, gx(frame.pol), y, 108, 78, COLOR.rnaPol, "RNA polymerase", "rna-polymerase", openDef, -(78 / 2 + 20));
    if (frame.focus === "bubble") halo(svg, gx(frame.pol), y, 200, 200);
    if (frame.focus === "direction") {
      tag(svg, gx(frame.pol) + 20, lane(frame.pol).templateY + 58, "reads 3′ → 5′", "template-strand", openDef);
    }
  }

  if (frame.focus === "match") {
    const rnaY = lane(7).templateY - RNA_HYBRID_GAP;
    halo(svg, gx(7), lane(7).codingY, SLOT * 3 + 16, 70);
    halo(svg, gx(7), rnaY, SLOT * 3 + 16, 70);
    tag(svg, gx(7), 40, "TTT on DNA, UUU on RNA", "coding-strand", openDef);
  }
  if (frame.focus === "reclose") {
    halo(svg, gx(4), 320, SLOT * 8, 200);
    tag(svg, gx(4), 560, "DNA re-paired", "backbone", openDef);
  }
  if (frame.focus === "terminator") {
    const termMid = (gx(CODING.length) + gx(TX_LENGTH - 1)) / 2;
    // Wide enough that the polymerase label sits inside the outline, not on it.
    const haloLeft = gx(CODING.length) - 24;
    const haloRight = (typeof frame.pol === "number" ? gx(frame.pol) : termMid) + 86;
    halo(
      svg,
      (haloLeft + haloRight) / 2,
      (lane(CODING.length).codingY + lane(CODING.length).templateY) / 2,
      haloRight - haloLeft,
      300
    );
    tag(svg, termMid, lane(CODING.length).codingY - 48, "terminator", "terminator", openDef);
    tag(svg, gx(13), lane(13).codingY - 48, "stop codon", "stop-codon", openDef);
  }

  legend(svg, ["A", "T", "G", "C", "U"], openDef);
}

function drawTranscriptProduct(svg, openDef) {
  const codingY = 390;
  const templateY = 470;
  backbone(svg, gx(0), gx(TX_LENGTH - 1), codingY - 16, COLOR.phosphate);
  backbone(svg, gx(0), gx(TX_LENGTH - 1), templateY + 16, COLOR.phosphate);
  for (let i = 0; i < TX_LENGTH; i++) {
    baseBody(svg, gx(i), codingY, dnaCoding(i));
    baseBody(svg, gx(i), templateY, dnaTemplate(i));
    hbondMarks(svg, gx(i), codingY, templateY, hBonds(dnaCoding(i)));
  }
  tag(svg, gx(7), 530, "DNA gene, unchanged", "coding-strand", openDef);

  const y = 168;
  const mrnaEnd = TX_LENGTH - 1;
  backbone(svg, gx(0), gx(mrnaEnd), y, COLOR.U);
  for (let i = 0; i < TX_LENGTH; i++) {
    baseBody(svg, gx(i), y - 26, rnaLetter(i));
  }
  endMark(svg, gx(0) - 44, y - 26, "5′", "five-prime", openDef);
  endMark(svg, gx(mrnaEnd) + 52, y - 26, "3′", "three-prime", openDef);
  tag(svg, gx(7), y + 56, "mRNA", "mrna", openDef);
  tag(svg, gx(2), y - 90, "ribose backbone", "ribose", openDef);
  tag(svg, (gx(CODING.length) + gx(mrnaEnd)) / 2, y - 90, "ignored after UAA", "stop-codon", openDef);
  // Around the strand and its end marks, outside the three labels.
  halo(svg, 650, 152, 1124, 88);
}

function codonX(index) {
  return 150 + index * 190;
}

function drawTranslation(svg, frame, openDef) {
  // The same transcript as transcription, including the terminator tail.
  // Those three bases are grey because the ribosome does not read them.
  const uaaRight = codonX(CODONS.length - 1) + 36;
  const tailPitch = 20;
  const tailLetters = [...DOWNSTREAM].map((base) => (base === "T" ? "U" : base));
  const tailX0 = uaaRight + 44;
  const tailEnd = tailX0 + (tailLetters.length - 1) * tailPitch;
  backbone(svg, 70, uaaRight, 470, COLOR.U);
  backbone(svg, uaaRight, tailEnd, 470, "#D1D5DB");
  endMark(svg, 48, 470, "5′", "five-prime", openDef);
  endMark(svg, tailEnd + 40, 470, "3′", "three-prime", openDef);
  CODONS.forEach((codon, index) => {
    const x = codonX(index);
    codon.codon.split("").forEach((letter, k) => {
      baseBody(svg, x + (k - 1) * 36, 448, letter, { w: 32, h: 26 });
    });
    const caption = codon.aa ? codon.aa : "stop";
    const def = codon.aa ? "codon" : "stop-codon";
    if (frame.focus === "start" && index === 0) {
      halo(svg, x, 430, 130, 86);
    }
    tag(svg, x, 488, caption, index === 0 ? "start-codon" : def, openDef);
  });
  tailLetters.forEach((letter, k) => {
    baseBody(svg, tailX0 + k * tailPitch, 448, letter, {
      w: 20,
      h: 22,
      fill: "#E5E7EB",
      ink: "#6B7280",
      stroke: "#9CA3AF",
    });
  });
  tag(svg, (tailX0 + tailEnd) / 2, 508, "not read", "mrna", openDef);
  // Left of the ribosome. At x=78 the label sat on the large subunit's left edge.
  tag(svg, 28, 400, "mRNA", "mrna", openDef);

  if (frame.subunit === "small" || frame.subunit === "both" || frame.subunit === "apart") {
    let barX = 280 - 70;
    let barW = 250;
    let labelX = 280 + 55;
    if (frame.subunit === "both") {
      const p = frame.pIndex ?? 0;
      // Same span as the large subunit, so the bar reaches the E site when there is one.
      barX = codonX(Math.max(0, p - (frame.eTrna ? 1 : 0))) - 80;
      const barRight = codonX(p + 1) + 62;
      barW = barRight - barX;
      labelX = barX + barW / 2;
    } else if (frame.subunit === "small") {
      const x = codonX(frame.pIndex ?? 0);
      barX = x - 70;
      barW = 250;
      labelX = x + 55;
    }
    add(svg, "rect", {
      x: barX, y: 528, width: barW, height: 44, rx: 22,
      fill: COLOR.ribosome, opacity: 0.9,
    });
    tag(svg, labelX, 550, "small subunit", "small-subunit", openDef);
    if (frame.focus === "small") halo(svg, codonX(frame.pIndex ?? 0) + 40, 490, 280, 120);
  }

  if (frame.subunit === "both") {
    drawRibosome(svg, frame, openDef);
  }

  if (frame.initiator) {
    drawTrna(svg, codonX(0), "Met", "UAC", true, openDef);
    tag(svg, codonX(0), 150, "initiator tRNA", "trna", openDef);
    if (frame.focus === "trna") halo(svg, codonX(0), 280, 120, 340);
  }

  if (frame.subunit === "apart") {
    add(svg, "rect", {
      x: 620, y: 180, width: 280, height: 120, rx: 40,
      fill: COLOR.ribosome, opacity: 0.55,
    });
    tag(svg, 760, 230, "subunits separated", "ribosome", openDef);
    drawChain(svg, 430, 210, frame.chain, false, openDef);
    tag(svg, 300, 150, "polypeptide", "polypeptide", openDef);
    halo(svg, 300, 200, 280, 90);
  }

  legend(svg, ["A", "U", "G", "C"], openDef);
}

function drawRibosome(svg, frame, openDef) {
  const p = frame.pIndex ?? 0;
  const left = codonX(Math.max(0, p - (frame.eTrna ? 1 : 0))) - 80;
  const right = codonX(p + 1) + 62;
  add(svg, "rect", {
    x: left,
    y: 168,
    width: right - left,
    height: 280,
    rx: 48,
    fill: COLOR.ribosome,
    opacity: 0.28,
    stroke: COLOR.ribosome,
    "stroke-width": 3,
  });
  const sites = [
    frame.eTrna ? { id: "E", index: p - 1, def: "e-site" } : null,
    { id: "P", index: p, def: "p-site" },
    { id: "A", index: p + 1, def: "a-site" },
  ].filter(Boolean);
  for (const site of sites) {
    if (site.index < 0 || site.index >= CODONS.length) continue;
    // Above the ribosome, clear of the chain label that sits over the tRNA.
    tag(svg, codonX(site.index), 146, site.id + " site", site.def, openDef);
  }
  if (frame.focus === "sites") halo(svg, (left + right) / 2, 309, right - left + 20, 282);

  if (frame.chain && frame.chainOn === "P") {
    drawTrna(svg, codonX(p), frame.chain[frame.chain.length - 1], CODONS[p].pair, false, openDef);
    drawChain(svg, codonX(p) - 10, 230, frame.chain, true, openDef);
  } else if (frame.pEmpty) {
    drawTrna(svg, codonX(p), null, CODONS[p].pair, false, openDef);
    tag(svg, codonX(p) - 70, 250, "empty tRNA", "trna", openDef);
  } else if (!frame.aTrna || !frame.aTrna.holdingChain) {
    drawTrna(svg, codonX(p), frame.chain ? frame.chain[frame.chain.length - 1] : "Met", CODONS[p].pair, true, openDef);
  }

  if (frame.eTrna && p - 1 >= 0) {
    drawTrna(svg, codonX(p - 1), null, CODONS[p - 1].pair, false, openDef);
  }

  if (frame.aTrna && p + 1 < CODONS.length) {
    drawTrna(
      svg,
      codonX(p + 1),
      frame.aTrna.holdingChain ? frame.chain[frame.chain.length - 1] : frame.aTrna.aa,
      frame.aTrna.pair,
      !frame.aTrna.holdingChain,
      openDef
    );
    if (frame.aTrna.holdingChain) drawChain(svg, codonX(p + 1) - 10, 230, frame.chain, true, openDef);
    if (frame.focus === "asite") halo(svg, codonX(p + 1), 320, 130, 280);
  }

  if (frame.factor) {
    enzyme(svg, codonX(p + 1), 300, 86, 70, "#fff", "release factor", "release-factor", openDef);
    if (frame.focus === "stop") halo(svg, codonX(p + 1), 360, 110, 200);
  }

  if (frame.focus === "bond") {
    const x = frame.chainOn === "A" ? codonX(p + 1) : codonX(p);
    halo(svg, x - 40, 220, 220, 80);
    tag(svg, x - 40, 104, "peptide bond", "peptide-bond", openDef);
  }
  if (frame.focus === "move") {
    halo(svg, codonX(p), 320, 420, 300);
    tag(svg, codonX(p), 104, "translocation", "translocation", openDef);
  }
  if (frame.focus === "exit" && !frame.eTrna) {
    tag(svg, codonX(Math.max(0, p - 1)) - 20, 104, "tRNA has left", "e-site", openDef);
  }
}

function drawTrna(svg, x, aa, pairLetters, showAa, openDef) {
  add(svg, "path", {
    d: "M " + x + " 250 C " + (x + 36) + " 250 " + (x + 30) + " 390 " + x + " 430",
    fill: "none",
    stroke: COLOR.trna,
    "stroke-width": 8,
    "stroke-linecap": "round",
  });
  if (pairLetters) {
    pairLetters.split("").forEach((letter, k) => {
      baseBody(svg, x + (k - 1) * 28, 416, letter, { w: 24, h: 20 });
    });
  }
  if (showAa && aa) {
    add(svg, "circle", { cx: x, cy: 228, r: 20, fill: COLOR.amino, stroke: "#111827", "stroke-width": 1.4 });
    const text = add(svg, "text", {
      x, y: 229, "text-anchor": "middle", "dominant-baseline": "middle",
      fill: "#000", "font-size": "12", "font-weight": "700",
    });
    text.textContent = aa;
    tag(svg, x + 62, 228, aa, aminoDef(aa), openDef);
  }
}

function drawChain(svg, anchorX, anchorY, chain, attached, openDef) {
  if (!chain || !chain.length) return;
  chain.forEach((aa, index) => {
    const fromEnd = chain.length - 1 - index;
    const x = anchorX - fromEnd * 58;
    const y = anchorY;
    if (index > 0) {
      const prevFromEnd = chain.length - index;
      add(svg, "line", {
        x1: anchorX - prevFromEnd * 58 + 22,
        x2: x - 22,
        y1: y,
        y2: y,
        stroke: "#111827",
        "stroke-width": 2,
      });
    }
    add(svg, "circle", { cx: x, cy: y, r: 20, fill: COLOR.amino, stroke: "#111827", "stroke-width": 1.4 });
    const text = add(svg, "text", {
      x, y: y + 1, "text-anchor": "middle", "dominant-baseline": "middle",
      fill: "#000", "font-size": "12", "font-weight": "700",
    });
    text.textContent = aa;
    if (index === chain.length - 1) tag(svg, x, y - 32, attached ? "chain on tRNA" : "free chain", "polypeptide", openDef);
  });
}

export function renderDiagram(svg, moduleId, frame, openDef) {
  while (svg.firstChild) svg.removeChild(svg.firstChild);
  svg.setAttribute("aria-label", frame.title);
  // Transcription draws the terminator past the 15-base gene, so that picture is wider.
  svg.setAttribute("viewBox", moduleId === "transcription" ? "0 0 1220 640" : "0 0 1100 640");
  if (moduleId === "replication") drawReplication(svg, frame, openDef);
  else if (moduleId === "transcription") drawTranscription(svg, frame, openDef);
  else if (moduleId === "translation") drawTranslation(svg, frame, openDef);
}

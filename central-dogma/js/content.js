// Frame lists and definitions. Geometry lives in helix.js.
// Replication, transcription, and translation all use the same 15-base gene.

import { CODING, DOWNSTREAM, templateLeftToRight } from "./helix.js";

export const COLOR = {
  A: "#EF4444",
  T: "#3B82F6",
  G: "#EAB308",
  C: "#22C55E",
  U: "#F97316",
  sugar: "#E5E7EB",
  phosphate: "#4B5563",
  hbond: "#93C5FD",
  rnaPol: "#A855F7",
  dnaPol: "#14B8A6",
  helicase: "#6366F1",
  ribosome: "#64748B",
  trna: "#F59E0B",
  amino: "#D1D5DB",
  label: "#000000",
  bg: "#F9FAFB",
};

export const BASE_DEF = {
  A: "adenine",
  T: "thymine",
  G: "guanine",
  C: "cytosine",
  U: "uracil",
};

export const CODONS = [
  { codon: "AUG", aa: "Met", anti: "CAU", pair: "UAC", name: "methionine" },
  { codon: "CCA", aa: "Pro", anti: "UGG", pair: "GGU", name: "proline" },
  { codon: "UUU", aa: "Phe", anti: "AAA", pair: "AAA", name: "phenylalanine" },
  { codon: "GGU", aa: "Gly", anti: "ACC", pair: "CCA", name: "glycine" },
  { codon: "UAA", aa: null, anti: null, pair: null, name: "stop" },
];

export const DEFINITIONS = {
  adenine: "Adenine (A) is a base. In DNA it pairs with thymine through two hydrogen bonds. In RNA it pairs with uracil.",
  thymine: "Thymine (T) is a DNA base. It pairs with adenine through two hydrogen bonds. RNA uses uracil in its place.",
  guanine: "Guanine (G) is a base. It pairs with cytosine through three hydrogen bonds.",
  cytosine: "Cytosine (C) is a base. It pairs with guanine through three hydrogen bonds.",
  uracil: "Uracil (U) replaces thymine in RNA. It pairs with adenine.",
  deoxyribose: "Deoxyribose is the sugar in DNA. It connects to a base and to phosphate groups, forming the backbone.",
  ribose: "Ribose is the sugar in RNA. It is the DNA sugar plus one oxygen. Primers and the transcript both use ribose.",
  phosphate: "A phosphate group links sugars into the backbone. The 5′ end of a strand is the end with a free phosphate.",
  backbone: "The backbone is the repeating sugar-phosphate chain. The bases stick inward and do the pairing.",
  "hydrogen-bond": "Hydrogen bonds hold the two bases of a pair together. A–T has two. G–C has three. They are weak enough for the helix to be opened.",
  "major-groove": "The major groove is the wider gap between the backbones. Proteins that read a DNA sequence usually bind here.",
  "minor-groove": "The minor groove is the narrower gap between the backbones. End-on, it is the shorter arc from one strand to the other.",
  "five-prime": "The 5′ end is the end of a strand with a free phosphate on the sugar’s 5′ carbon. Strands are read and built with a direction.",
  "three-prime": "The 3′ end is the end with a free hydroxyl on the sugar’s 3′ carbon. Polymerases can only add a nucleotide onto a 3′ end.",
  "base-pair": "A base pair is two bases held by hydrogen bonds. A pairs with T (or U in RNA). G pairs with C.",
  helicase: "Helicase unwinds the double helix at the replication fork and breaks the hydrogen bonds between the bases.",
  ssb: "Single-strand binding proteins hold the unwound strands apart so they do not pair back together before they are copied.",
  primase: "Primase builds a short RNA primer. DNA polymerase cannot start a strand; it can only extend a primer.",
  "dna-polymerase": "DNA polymerase adds DNA nucleotides onto a 3′ end. The new strand grows 5′ → 3′.",
  primer: "A primer is a short RNA strand that gives DNA polymerase a 3′ end to extend. The primer is later replaced with DNA.",
  "leading-strand": "The leading strand is made continuously, in the same direction the fork is opening. It still grows 5′ → 3′.",
  "lagging-strand": "The lagging strand is made in short pieces. Its template faces the other way, and polymerase can still build only 5′ → 3′.",
  okazaki: "An Okazaki fragment is one short piece of the lagging strand. It starts at an RNA primer and grows back toward the previous fragment.",
  ligase: "DNA ligase seals the nick left after a primer is replaced. It joins two DNA pieces into one strand.",
  origin: "The origin is the place where replication starts. Proteins recognize that sequence and open the helix there.",
  nick: "A nick is a break in one backbone where two fragments meet but are not yet joined. Ligase seals it.",
  semiconservative: "Semi-conservative means each new double helix keeps one parent strand and one newly made strand.",
  promoter: "The promoter is the DNA sequence where RNA polymerase binds. It sets the start site and which strand is the template.",
  "rna-polymerase": "RNA polymerase builds an RNA strand from the DNA template. It moves 3′ → 5′ along the template. The RNA grows 5′ → 3′.",
  "template-strand": "The template strand is the DNA strand RNA polymerase reads, 3′ → 5′. The RNA is complementary to this strand.",
  "coding-strand": "The coding strand is not the strand being read. Its sequence matches the RNA, with T where the RNA has U.",
  terminator: "A terminator is a DNA sequence past the end of the coding sequence. It tells RNA polymerase to stop and release the transcript. It is not the stop codon. TAA is copied into the mRNA as UAA, and that codon tells the ribosome to stop later.",
  mrna: "Messenger RNA carries the gene’s sequence from DNA to the ribosome. This transcript is 5′-AUG CCA UUU GGU UAA GCG-3′. The ribosome reads AUG, CCA, UUU, GGU, and UAA, and ignores everything after UAA.",
  codon: "A codon is three mRNA nucleotides read as one unit. This gene’s codons are AUG, CCA, UUU, GGU, and the stop codon UAA.",
  anticodon: "The anticodon is three tRNA nucleotides that pair with a codon. The pairing is antiparallel, so the anticodon written 5′ → 3′ looks reversed under the codon.",
  trna: "Transfer RNA carries one amino acid and an anticodon. If the anticodon matches the codon, that amino acid is added.",
  ribosome: "The ribosome is the machine that reads mRNA and builds the polypeptide. It has a large subunit and a small subunit.",
  "small-subunit": "The small ribosomal subunit binds the mRNA and finds the start codon AUG.",
  "large-subunit": "The large ribosomal subunit completes the ribosome. The A, P, and E sites are in the assembled ribosome.",
  "a-site": "The A site holds the next charged tRNA. The peptide bond attaches the growing chain to the amino acid here.",
  "p-site": "The P site holds the tRNA with the growing polypeptide, before the chain is passed to the A site.",
  "e-site": "The E site is the exit. An empty tRNA leaves from here after translocation.",
  "peptide-bond": "A peptide bond joins two amino acids. The chain that was on the P-site tRNA is attached to the amino acid on the A-site tRNA.",
  translocation: "Translocation moves the ribosome three nucleotides toward the 3′ end of the mRNA. The tRNAs shift from A to P and from P to E.",
  "start-codon": "AUG is the start codon. It sets the reading frame and codes for methionine.",
  "stop-codon": "UAA is a stop codon. No tRNA matches it. The ribosome releases the polypeptide instead of adding an amino acid.",
  "release-factor": "A release factor binds a stop codon in the A site. It triggers release of the finished polypeptide.",
  polypeptide: "A polypeptide is the chain of amino acids. This gene makes Met–Pro–Phe–Gly, then hits the stop codon.",
  methionine: "Methionine (Met) is the amino acid brought by the initiator tRNA. AUG codes for it.",
  proline: "Proline (Pro) is the second amino acid of this chain. CCA codes for it.",
  phenylalanine: "Phenylalanine (Phe) is the third amino acid. UUU codes for it.",
  glycine: "Glycine (Gly) is the fourth amino acid. GGU codes for it.",
};

export const replication = [
  {
    title: "The parent double helix",
    notice: "The two strands run in opposite directions. A pairs with T through two hydrogen bonds. G pairs with C through three. This is the gene every module uses.",
    focus: "pairs",
    fork: 15,
  },
  {
    title: "The origin",
    notice: "Replication starts at an origin, a sequence the cell’s proteins recognize. It does not start at a random base.",
    focus: "origin",
    fork: 15,
    origin: true,
  },
  {
    title: "Helicase opens the helix",
    notice: "Helicase unwinds the helix and breaks the hydrogen bonds. Ahead of it, to the right, the parent strands are still paired. We follow this one fork.",
    focus: "helicase",
    fork: 5,
    helicase: true,
  },
  {
    title: "The strands are held apart",
    notice: "Single-strand binding proteins keep the unwound strands from zipping back together. Primase is in place to start a primer.",
    focus: "ssb",
    fork: 7,
    helicase: true,
    ssb: true,
    primase: true,
  },
  {
    title: "Primers give polymerase a start",
    notice: "DNA polymerase can only add onto a 3′ end. Primase builds a short RNA primer on each template. The primers are orange because they are RNA, with U instead of T.",
    focus: "primer",
    fork: 9,
    helicase: true,
    primase: true,
    leading: { to: 2, primerUntil: 2, pol: false },
    fragments: [{ five: 8, three: 7, primerLen: 2, pol: false }],
  },
  {
    title: "The leading strand is continuous",
    notice: "On the leading strand, polymerase follows the fork. The new strand grows 5′ → 3′, which is left to right on this template.",
    focus: "leading",
    fork: 9,
    helicase: true,
    leading: { to: 8, primerUntil: 2, pol: true },
    fragments: [{ five: 8, three: 7, primerLen: 2, pol: false }],
  },
  {
    title: "The lagging strand grows backward",
    notice: "The other template faces the opposite way. Polymerase still builds only 5′ → 3′, so this strand grows away from the fork, back toward the left.",
    focus: "lagging",
    fork: 11,
    helicase: true,
    leading: { to: 10, primerUntil: 2, pol: true },
    fragments: [{ five: 8, three: 4, primerLen: 2, pol: true }],
  },
  {
    title: "One Okazaki fragment",
    notice: "This Okazaki fragment started at its RNA primer, nearer the fork, and grows left until it reaches the previous fragment.",
    focus: "okazaki",
    fork: 12,
    helicase: true,
    leading: { to: 11, primerUntil: 2, pol: true },
    fragments: [{ five: 8, three: 3, primerLen: 2, pol: false }],
  },
  {
    title: "A second Okazaki fragment",
    notice: "The fork has opened more DNA, so primase set a new primer closer to the fork. The newest fragment is the one on the right.",
    focus: "okazaki",
    fork: 15,
    helicase: true,
    primase: true,
    leading: { to: 14, primerUntil: 2, pol: true },
    fragments: [
      { five: 8, three: 2, primerLen: 2, pol: false },
      { five: 14, three: 9, primerLen: 2, pol: true },
    ],
  },
  {
    title: "The primers are replaced",
    notice: "The RNA primers have been removed and the gaps filled with DNA. A nick remains where two lagging-strand pieces meet.",
    focus: "nick",
    fork: 15,
    leading: { to: 15, primerUntil: 0, pol: false },
    fragments: [
      { five: 8, three: 0, primerLen: 0, pol: false },
      { five: 14, three: 9, primerLen: 0, pol: false },
    ],
  },
  {
    title: "Ligase seals the nick",
    notice: "DNA ligase joins the fragments. Both new strands are now continuous, and both were built 5′ → 3′.",
    focus: "ligase",
    fork: 15,
    ligase: true,
    leading: { to: 15, primerUntil: 0, pol: false },
    laggingContinuous: true,
  },
  {
    title: "Two helices, each half old",
    notice: "Each daughter helix has one parent strand and one new strand. The parent cell does not hand either daughter a fully new double helix. This is semi-conservative replication.",
    focus: "product",
    product: true,
  },
];

export const transcription = [
  {
    title: "A gene, two jobs",
    notice: "The coding strand reads like the RNA that will be made, except T stands where RNA will have U. The template strand is the one polymerase will read.",
    focus: "strands",
    pol: null,
    bubble: null,
    rna: 0,
  },
  {
    title: "Promoter recognition",
    notice: "RNA polymerase binds the promoter. That choice sets where transcription starts and which strand is the template.",
    focus: "promoter",
    pol: "promoter",
    bubble: null,
    rna: 0,
  },
  {
    title: "A short bubble opens",
    notice: "The polymerase unwinds only a few base pairs. Bases outside that bubble stay paired. The gene is not peeled apart from end to end.",
    focus: "bubble",
    pol: 1,
    bubble: [0, 2],
    rna: 0,
  },
  {
    title: "The first RNA nucleotides",
    notice: "RNA is built 5′ → 3′. Where the template has A, the RNA receives U, not T. The first three letters are A, U, G.",
    focus: "rna",
    pol: 2,
    bubble: [0, 3],
    rna: 3,
  },
  {
    title: "Elongation",
    notice: "The polymerase moves 3′ → 5′ along the template, left to right here. The RNA grows in the same direction, adding to its 3′ end, so it is built 5′ → 3′, antiparallel to the template.",
    focus: "direction",
    pol: 6,
    bubble: [5, 7],
    rna: 7,
  },
  {
    title: "The coding strand matches the RNA",
    notice: "Look at TTT on the coding strand and UUU on the RNA. The coding strand was not read. It matches the message, with T where RNA has U.",
    focus: "match",
    pol: 8,
    bubble: [6, 8],
    rna: 9,
  },
  {
    title: "The helix closes behind the enzyme",
    notice: "DNA pairs again after the polymerase passes. The gene is a template, not a raw material that gets used up.",
    focus: "reclose",
    pol: 11,
    bubble: [10, 12],
    rna: 12,
  },
  {
    title: "The terminator",
    notice: "A terminator sequence, past the end of the coding sequence, tells RNA polymerase to stop. It is not the same as the stop codon. The polymerase copies it too, so the mRNA is 5′-AUG CCA UUU GGU UAA GCG-3′. UAA tells the ribosome to stop later. The ribosome ignores everything after UAA.",
    focus: "terminator",
    pol: 17,
    bubble: [12, 17],
    rna: 18,
  },
  {
    title: "The transcript is released",
    notice: "The RNA leaves the polymerase, and the polymerase leaves the DNA. The helix is closed again. The transcript runs through the terminator. The ribosome ignores everything after UAA.",
    focus: "release",
    pol: null,
    bubble: null,
    rna: 18,
    released: true,
  },
  {
    title: "The gene is still there",
    notice: "The DNA gene is unchanged and can be transcribed again. The mRNA is 5′-AUG CCA UUU GGU UAA GCG-3′. The ribosome reads AUG, CCA, UUU, GGU, and UAA, and ignores everything after UAA.",
    focus: "product",
    pol: null,
    bubble: null,
    rna: 18,
    released: true,
    product: true,
  },
];

export const translation = [
  {
    title: "The message is read in threes",
    notice: "The ribosome will read this mRNA in codons. AUG is the start codon. It sets the frame: AUG, CCA, UUU, GGU, UAA.",
    focus: "start",
    subunit: "none",
  },
  {
    title: "The small subunit finds AUG",
    notice: "The small ribosomal subunit binds the mRNA and settles on the start codon AUG.",
    focus: "small",
    subunit: "small",
  },
  {
    title: "The initiator tRNA",
    notice: "The initiator tRNA carries methionine. Its anticodon, written 5′-CAU-3′, pairs antiparallel with AUG, so under the codon it reads UAC.",
    focus: "trna",
    subunit: "small",
    initiator: true,
  },
  {
    title: "The ribosome assembles",
    notice: "The large subunit closes over the small one. The initiator tRNA sits in the P site. The A site is open over the next codon, CCA.",
    focus: "sites",
    subunit: "both",
    pIndex: 0,
    chain: ["Met"],
    chainOn: "P",
  },
  {
    title: "A tRNA enters the A site",
    notice: "A tRNA with anticodon 5′-UGG-3′ matches CCA and brings proline. Only a matching anticodon stays.",
    focus: "asite",
    subunit: "both",
    pIndex: 0,
    chain: ["Met"],
    chainOn: "P",
    aTrna: { aa: "Pro", anti: "UGG", pair: "GGU" },
  },
  {
    title: "The first peptide bond",
    notice: "Methionine is joined to proline. The growing chain is now attached to the tRNA in the A site. The tRNA in the P site is empty.",
    focus: "bond",
    subunit: "both",
    pIndex: 0,
    chain: ["Met", "Pro"],
    chainOn: "A",
    aTrna: { aa: "Pro", anti: "UGG", pair: "GGU", holdingChain: true },
    pEmpty: true,
  },
  {
    title: "The ribosome translocates",
    notice: "The ribosome shifts three nucleotides toward the 3′ end. The chain moves into the P site. The empty tRNA moves into the E site. UUU is now in the A site.",
    focus: "move",
    subunit: "both",
    pIndex: 1,
    chain: ["Met", "Pro"],
    chainOn: "P",
    eTrna: true,
  },
  {
    title: "The empty tRNA leaves",
    notice: "The spent tRNA exits the E site and can be reused. Phenylalanine’s tRNA enters the A site. Its anticodon is 5′-AAA-3′.",
    focus: "exit",
    subunit: "both",
    pIndex: 1,
    chain: ["Met", "Pro"],
    chainOn: "P",
    aTrna: { aa: "Phe", anti: "AAA", pair: "AAA" },
  },
  {
    title: "The chain grows by one",
    notice: "Another peptide bond adds phenylalanine. The polypeptide is now Met–Pro–Phe, attached to the A-site tRNA.",
    focus: "bond",
    subunit: "both",
    pIndex: 1,
    chain: ["Met", "Pro", "Phe"],
    chainOn: "A",
    aTrna: { aa: "Phe", anti: "AAA", pair: "AAA", holdingChain: true },
    pEmpty: true,
  },
  {
    title: "Translocation again",
    notice: "The ribosome steps to the next codon. The chain hangs off the P-site tRNA. The A site now shows GGU, the codon for glycine.",
    focus: "move",
    subunit: "both",
    pIndex: 2,
    chain: ["Met", "Pro", "Phe"],
    chainOn: "P",
    eTrna: true,
  },
  {
    title: "Glycine’s tRNA arrives",
    notice: "A tRNA with anticodon 5′-ACC-3′ matches GGU and brings glycine into the A site.",
    focus: "asite",
    subunit: "both",
    pIndex: 2,
    chain: ["Met", "Pro", "Phe"],
    chainOn: "P",
    aTrna: { aa: "Gly", anti: "ACC", pair: "CCA" },
  },
  {
    title: "Four amino acids",
    notice: "The peptide bond adds glycine. The chain is Met–Pro–Phe–Gly. It is still held by a tRNA, not yet a free protein.",
    focus: "bond",
    subunit: "both",
    pIndex: 2,
    chain: ["Met", "Pro", "Phe", "Gly"],
    chainOn: "A",
    aTrna: { aa: "Gly", anti: "ACC", pair: "CCA", holdingChain: true },
    pEmpty: true,
  },
  {
    title: "The stop codon",
    notice: "After another step, the A site holds UAA. No tRNA matches a stop codon. A release factor binds instead. The chain is still attached at the P site.",
    focus: "stop",
    subunit: "both",
    pIndex: 3,
    chain: ["Met", "Pro", "Phe", "Gly"],
    chainOn: "P",
    eTrna: true,
    factor: true,
  },
  {
    title: "The polypeptide is released",
    notice: "The chain lets go of the last tRNA. The ribosomal subunits separate. The mRNA is intact and can be translated again. The product is Met–Pro–Phe–Gly.",
    focus: "release",
    subunit: "apart",
    chain: ["Met", "Pro", "Phe", "Gly"],
    chainOn: "free",
  },
];

export const MODULES = [
  { id: "dna", label: "DNA model", frames: null },
  { id: "replication", label: "Replication", frames: replication },
  { id: "transcription", label: "Transcription", frames: transcription },
  { id: "translation", label: "Translation", frames: translation },
];

const AA_NAME = {
  Met: "methionine",
  Pro: "proline",
  Phe: "phenylalanine",
  Gly: "glycine",
};

export function aminoDef(aa) {
  return AA_NAME[aa];
}

function rnaComplement(base) {
  return { A: "U", U: "A", G: "C", C: "G" }[base];
}

export function audit() {
  const errors = [];
  const expected = {
    A: "#EF4444",
    T: "#3B82F6",
    G: "#EAB308",
    C: "#22C55E",
    U: "#F97316",
    sugar: "#E5E7EB",
    phosphate: "#4B5563",
    hbond: "#93C5FD",
    rnaPol: "#A855F7",
    dnaPol: "#14B8A6",
    helicase: "#6366F1",
    ribosome: "#64748B",
    trna: "#F59E0B",
    amino: "#D1D5DB",
    label: "#000000",
    bg: "#F9FAFB",
  };
  for (const [key, hex] of Object.entries(expected)) {
    if (COLOR[key] !== hex) errors.push("color " + key);
  }

  if (replication.length < 8 || replication.length > 15) errors.push("replication count");
  if (transcription.length < 8 || transcription.length > 15) errors.push("transcription count");
  if (translation.length < 8 || translation.length > 15) errors.push("translation count");

  const template = templateLeftToRight(CODING);
  if (template.length !== CODING.length) errors.push("template length");

  for (const frame of replication) {
    if (!frame.title || !frame.notice) errors.push("replication frame text");
    if (frame.product) continue;
    const fork = frame.fork;
    if (frame.leading) {
      const lead = frame.leading;
      if (lead.to < 0 || lead.to > CODING.length) errors.push("leading range " + frame.title);
      if (lead.primerUntil > lead.to) errors.push("primer longer than leading " + frame.title);
      if (fork < CODING.length && lead.to > fork) errors.push("leading past fork " + frame.title);
    }
    let covered = new Set();
    for (const frag of frame.fragments || []) {
      if (frag.three > frag.five) errors.push("fragment backwards " + frame.title);
      if (frag.five > CODING.length - 1 || frag.three < 0) errors.push("fragment range " + frame.title);
      if (fork < CODING.length && frag.five >= fork) errors.push("fragment past fork " + frame.title);
      if ((frag.primerLen || 0) > frag.five - frag.three + 1) errors.push("primerLen " + frame.title);
      for (let i = frag.three; i <= frag.five; i++) {
        if (covered.has(i)) errors.push("fragments overlap " + frame.title);
        covered.add(i);
      }
    }
  }

  // A primer's 5' end stays put. Only the 3' end grows, toward the previous fragment.
  let seenFive = [];
  let seenThree = [];
  for (const frame of replication) {
    (frame.fragments || []).forEach((frag, index) => {
      if (seenFive[index] == null) {
        seenFive[index] = frag.five;
        seenThree[index] = frag.three;
        return;
      }
      if (frag.five !== seenFive[index]) errors.push("fragment 5' moved " + frame.title);
      if (frag.three > seenThree[index]) errors.push("fragment 3' end retreated " + frame.title);
      seenThree[index] = frag.three;
    });
  }

  const dnaLength = CODING.length + DOWNSTREAM.length;
  for (const frame of transcription) {
    if (!frame.title || !frame.notice) errors.push("transcription frame text");
    if (frame.rna < 0 || frame.rna > dnaLength) errors.push("rna length " + frame.title);
    if (typeof frame.pol === "number" && (frame.pol < 0 || frame.pol >= dnaLength)) {
      errors.push("pol index " + frame.title);
    }
    if (frame.bubble) {
      const [a, b] = frame.bubble;
      if (a < 0 || b >= dnaLength || a > b) errors.push("bubble " + frame.title);
    }
    // The terminator sits downstream of the coding sequence, so the polymerase may
    // stand on it after the coding sequence has already been copied.
    if (frame.focus !== "terminator" && typeof frame.pol === "number" && frame.rna > 0 && frame.pol > frame.rna) {
      errors.push("polymerase ahead of its RNA " + frame.title);
    }
  }

  for (const codon of CODONS) {
    if (!codon.anti) continue;
    const reversed = [...codon.anti].reverse().join("");
    if (reversed !== codon.pair) errors.push("pair letters " + codon.codon);
    for (let i = 0; i < 3; i++) {
      if (rnaComplement(codon.codon[i]) !== codon.pair[i]) errors.push("anticodon " + codon.codon);
    }
  }

  const made = ["Met", "Pro", "Phe", "Gly"];
  for (const frame of translation) {
    if (!frame.title || !frame.notice) errors.push("translation frame text");
    if (frame.chain) {
      for (let i = 0; i < frame.chain.length; i++) {
        if (frame.chain[i] !== made[i]) errors.push("chain " + frame.title);
      }
    }
    if (frame.aTrna) {
      const codon = CODONS[(frame.pIndex ?? 0) + 1];
      if (!codon || frame.aTrna.anti !== codon.anti) errors.push("A-site tRNA " + frame.title);
    }
  }

  const last = translation[translation.length - 1];
  if (!last.chain || last.chain.join("-") !== "Met-Pro-Phe-Gly") errors.push("final protein");
  if (CODING.replaceAll("T", "U") !== CODONS.map((c) => c.codon).join("")) errors.push("mRNA matches gene");

  return errors;
}

// B-form double helix. Positions come from helix.js so the tests and the picture agree.

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { CSS2DObject, CSS2DRenderer } from "three/addons/renderers/CSS2DRenderer.js";
import { CODING, hBonds, nucleotidePosition, pairAt } from "./helix.js";
import { COLOR } from "./content.js";

const UP = new THREE.Vector3(0, 1, 0);

function basic(hex) {
  return new THREE.MeshBasicMaterial({ color: hex });
}

function cylinderBetween(mesh, a, b) {
  const delta = new THREE.Vector3().subVectors(b, a);
  const length = delta.length();
  mesh.scale.set(1, length, 1);
  mesh.position.copy(a).add(b).multiplyScalar(0.5);
  if (length > 1e-6) {
    mesh.quaternion.setFromUnitVectors(UP, delta.multiplyScalar(1 / length));
  }
  mesh.visible = length > 1e-4;
}

function letterSprite(letter) {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(64, 64, 56, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = "#111827";
  ctx.stroke();
  ctx.fillStyle = "#000000";
  ctx.font = "700 72px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(letter, 64, 68);
  const material = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), depthTest: true });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(0.26, 0.26, 1);
  return sprite;
}

function tagButton(text, defId, openDef) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "tag";
  button.textContent = text;
  button.addEventListener("click", (event) => {
    event.stopPropagation();
    openDef(defId);
  });
  return button;
}

function pointOn(index, strand, morph, radius) {
  const p = nucleotidePosition(index, strand, morph);
  const scale = radius / 1;
  return new THREE.Vector3(p.x * scale, p.y, p.z * scale);
}

export function mountDna(container, openDef) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.05, 100);
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setClearColor(COLOR.bg);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  container.appendChild(renderer.domElement);

  const labels = new CSS2DRenderer();
  labels.domElement.style.position = "absolute";
  labels.domElement.style.inset = "0";
  labels.domElement.style.pointerEvents = "none";
  container.appendChild(labels.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.target.set(0, 0, 0);
  controls.minDistance = 3;
  controls.maxDistance = 22;

  const root = new THREE.Group();
  scene.add(root);

  const n = CODING.length;
  const phosphates = [];
  const sugars = [];
  const bases = [];
  const links = [];
  const bonds = [];
  const letters = [];
  const phosphateGeo = new THREE.SphereGeometry(0.1, 18, 14);
  const sugarGeo = new THREE.SphereGeometry(0.085, 16, 12);
  const linkGeo = new THREE.CylinderGeometry(0.035, 0.035, 1, 8);
  const bondGeo = new THREE.CylinderGeometry(0.028, 0.028, 1, 6);

  for (let strand = 1; strand <= 2; strand++) {
    for (let i = 0; i < n; i++) {
      const pair = pairAt(i);
      const letter = strand === 1 ? pair.coding : pair.template;
      const phosphate = new THREE.Mesh(phosphateGeo, basic(COLOR.phosphate));
      const sugar = new THREE.Mesh(sugarGeo, basic(COLOR.sugar));
      const sugarRim = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12), basic("#111827"));
      sugarRim.scale.setScalar(1);
      sugar.add(sugarRim);
      sugarRim.renderOrder = -1;
      const baseLen = 0.5;
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.16, baseLen), basic(COLOR[letter]));
      base.userData.defId = { A: "adenine", T: "thymine", G: "guanine", C: "cytosine" }[letter];
      const sprite = letterSprite(letter);
      root.add(phosphate, sugar, base, sprite);
      phosphates.push({ mesh: phosphate, strand, index: i });
      sugars.push({ mesh: sugar, strand, index: i });
      bases.push({ mesh: base, strand, index: i, letter });
      letters.push({ sprite, strand, index: i });

      const radial = new THREE.Mesh(linkGeo, basic(COLOR.phosphate));
      root.add(radial);
      links.push({ mesh: radial, strand, index: i, kind: "radial" });
      if (i < n - 1) {
        const step = new THREE.Mesh(linkGeo, basic(COLOR.phosphate));
        root.add(step);
        links.push({ mesh: step, strand, index: i, kind: "step" });
      }
    }
  }

  for (let i = 0; i < n; i++) {
    const count = hBonds(pairAt(i).coding);
    for (let b = 0; b < 3; b++) {
      const mesh = new THREE.Mesh(bondGeo, basic(COLOR.hbond));
      mesh.visible = b < count;
      root.add(mesh);
      bonds.push({ mesh, index: i, slot: b, count });
    }
  }

  function makeLabel(text, defId) {
    const object = new CSS2DObject(tagButton(text, defId, openDef));
    root.add(object);
    return object;
  }

  const labelCoding5 = makeLabel("5′ coding", "five-prime");
  const labelCoding3 = makeLabel("3′ coding", "three-prime");
  const labelTemplate3 = makeLabel("3′ template", "three-prime");
  const labelTemplate5 = makeLabel("5′ template", "five-prime");
  const labelMajor = makeLabel("major groove", "major-groove");
  const labelMinor = makeLabel("minor groove", "minor-groove");
  const labelBackbone = makeLabel("backbone", "backbone");
  const labelBonds = makeLabel("hydrogen bonds", "hydrogen-bond");
  const baseLabels = {};
  for (let i = 0; i < n; i++) {
    const letter = CODING[i];
    const id = { A: "adenine", T: "thymine", G: "guanine", C: "cytosine" }[letter];
    if (!baseLabels[id]) baseLabels[id] = { object: makeLabel(id, id), index: i };
  }

  let morph = 1;
  let running = false;
  let facing = "side";

  function layout() {
    const phosphateR = 1;
    const sugarR = 0.84;
    const baseOuter = 0.7;
    const baseInner = 0.18;
    const midR = (baseOuter + baseInner) / 2;

    for (const item of phosphates) item.mesh.position.copy(pointOn(item.index, item.strand, morph, phosphateR));
    for (const item of sugars) item.mesh.position.copy(pointOn(item.index, item.strand, morph, sugarR));
    for (const item of bases) {
      const pos = pointOn(item.index, item.strand, morph, midR);
      item.mesh.position.copy(pos);
      item.mesh.lookAt(0, pos.y, 0);
    }
    for (const item of letters) {
      item.sprite.position.copy(pointOn(item.index, item.strand, morph, 0.62));
    }
    for (const link of links) {
      if (link.kind === "radial") {
        cylinderBetween(
          link.mesh,
          pointOn(link.index, link.strand, morph, phosphateR),
          pointOn(link.index, link.strand, morph, sugarR)
        );
      } else {
        cylinderBetween(
          link.mesh,
          pointOn(link.index, link.strand, morph, sugarR),
          pointOn(link.index + 1, link.strand, morph, phosphateR)
        );
      }
    }

    for (const bond of bonds) {
      bond.mesh.visible = bond.slot < bond.count;
      if (!bond.mesh.visible) continue;
      const a = pointOn(bond.index, 1, morph, baseInner + 0.04);
      const c = pointOn(bond.index, 2, morph, baseInner + 0.04);
      const mid = a.clone().add(c).multiplyScalar(0.5);
      const across = new THREE.Vector3().subVectors(c, a);
      const side = new THREE.Vector3().crossVectors(across, UP);
      if (side.lengthSq() < 1e-8) side.set(0, 0, 1);
      side.normalize().multiplyScalar((bond.slot - (bond.count - 1) / 2) * 0.08);
      const start = a.clone().add(side);
      const end = c.clone().add(side);
      cylinderBetween(bond.mesh, start, end);
    }

    const endOn = facing === "end";
    for (const item of letters) item.sprite.visible = !endOn;

    const placeOut = (object, index, strand, extraY) => {
      const p = pointOn(index, strand, morph, 2.05);
      object.position.set(p.x, p.y + extraY, p.z);
      object.visible = !endOn;
    };
    placeOut(labelCoding5, 0, 1, -0.28);
    placeOut(labelCoding3, n - 1, 1, 0.28);
    placeOut(labelTemplate3, 0, 2, -0.28);
    placeOut(labelTemplate5, n - 1, 2, 0.28);

    labelBackbone.visible = !endOn;
    labelBackbone.position.set(-2.35, 0.15, 0);
    labelBonds.visible = !endOn;
    const gc = CODING.indexOf("G");
    labelBonds.position.set(-2.35, nucleotidePosition(gc, 1, morph).y, 0);

    const names = ["adenine", "thymine", "guanine", "cytosine"];
    names.forEach((id, i) => {
      const object = baseLabels[id].object;
      object.visible = !endOn;
      object.position.set(2.45, 0.7 - i * 0.42, 0);
    });

    const showGrooves = morph > 0.72;
    labelMajor.visible = showGrooves;
    labelMinor.visible = showGrooves;
    if (showGrooves) {
      const s1 = nucleotidePosition(7, 1, morph);
      const s2 = nucleotidePosition(7, 2, morph);
      const minorTheta = (s1.theta + s2.theta) / 2;
      const majorTheta = minorTheta + Math.PI;
      const y = endOn ? 0.15 : nucleotidePosition(7, 1, morph).y;
      const radius = endOn ? 2.35 : 2.05;
      const at = (theta) => new THREE.Vector3(Math.cos(theta) * radius, y, -Math.sin(theta) * radius);
      labelMinor.position.copy(at(minorTheta));
      labelMajor.position.copy(at(majorTheta));
    }
  }

  function resize() {
    const width = container.clientWidth || 600;
    const height = container.clientHeight || 480;
    camera.aspect = width / Math.max(height, 1);
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    labels.setSize(width, height);
  }

  function sideView() {
    facing = "side";
    camera.up.set(0, 1, 0);
    camera.position.set(5.4, 2.6, 11.2);
    controls.target.set(0, 0, 0);
    controls.update();
    layout();
  }

  function endView() {
    facing = "end";
    morph = 1;
    camera.up.set(0, 0, -1);
    camera.position.set(0.15, 11.5, 0.15);
    controls.target.set(0, 0, 0);
    controls.update();
    layout();
  }

  function zoom(factor) {
    const offset = camera.position.clone().sub(controls.target);
    const next = offset.length() * factor;
    const clamped = Math.min(controls.maxDistance, Math.max(controls.minDistance, next));
    offset.setLength(clamped);
    camera.position.copy(controls.target).add(offset);
  }

  sideView();
  layout();
  resize();

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let down = null;
  renderer.domElement.addEventListener("pointerdown", (event) => {
    down = { x: event.clientX, y: event.clientY };
  });
  renderer.domElement.addEventListener("pointerup", (event) => {
    if (!down) return;
    const dx = event.clientX - down.x;
    const dy = event.clientY - down.y;
    down = null;
    if (dx * dx + dy * dy > 16) return;
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(root.children, true);
    for (const hit of hits) {
      let node = hit.object;
      while (node && !node.userData.defId) node = node.parent;
      if (node && node.userData.defId) {
        openDef(node.userData.defId);
        break;
      }
    }
  });

  const observer = new ResizeObserver(resize);
  observer.observe(container);

  function frame() {
    if (!running) return;
    controls.update();
    renderer.render(scene, camera);
    labels.render(scene, camera);
    requestAnimationFrame(frame);
  }

  return {
    start() {
      if (running) return;
      running = true;
      resize();
      frame();
    },
    stop() {
      running = false;
    },
    setMorph(value) {
      morph = value;
      layout();
    },
    get morph() {
      return morph;
    },
    sideView,
    endView,
    zoom,
    reset() {
      morph = 1;
      sideView();
      layout();
    },
    resize,
    // Exposed for the self-test. The handedness check itself lives in helix.js.
    renderer,
  };
}

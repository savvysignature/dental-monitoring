import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import type { ToothRecord } from "@/lib/teeth";
import { loadTeeth } from "@/lib/teeth-model";

export type Look = "realistic" | "solid" | "mesh";
export type Camera = "front" | "right" | "left" | "upper" | "lower";
export type CrownStage = "broken" | "prepared" | "fitted";
type Teeth = Record<number, ToothRecord>;

const OPEN = 0.36; // radians, about 40 mm at the front teeth
const looks: Look[] = ["realistic", "solid", "mesh"];
const cameras: Record<Camera, [number, number, number]> = {
  front: [0, 14, 168], right: [-146, 12, 88], left: [146, 12, 88], upper: [0, -168, 34], lower: [0, 168, 34],
};

/** Enamel, gum and bone share one shader so every look can be switched without reloading. */
function makeMaterial(kind: "tooth" | "gum" | "bone" | "crown", shared: Record<string, THREE.IUniform>) {
  const material = new THREE.MeshPhysicalMaterial({
    color: { tooth: "#f1e7d6", gum: "#c9696c", bone: "#dfe6ee", crown: "#f6f1e8" }[kind],
    roughness: { tooth: 0.3, gum: 0.5, bone: 0.7, crown: 0.16 }[kind],
    clearcoat: { tooth: 0.55, gum: 0.22, bone: 0, crown: 1 }[kind],
    clearcoatRoughness: 0.22,
    side: kind === "tooth" ? THREE.FrontSide : THREE.DoubleSide,
  });
  const own = { uTint: { value: new THREE.Color("#1b62bf") }, uTintAmount: { value: 0 }, uKind: { value: { tooth: 0, gum: 1, bone: 2, crown: 3 }[kind] } };
  material.userData = own;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared, own);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>
        attribute vec4 _bake; attribute vec4 _contact; attribute float broken;
        varying vec4 vBake; varying vec4 vContact; varying vec3 vSpot; varying vec3 vFace; varying float vBroken;`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        vBake = _bake; vContact = _contact; vSpot = position; vFace = normal; vBroken = broken;`);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>
        uniform float uLook, uContacts, uTintAmount, uRoots; uniform int uKind; uniform vec4 uBite; uniform vec3 uTint;
        varying vec4 vBake; varying vec4 vContact; varying vec3 vSpot; varying vec3 vFace; varying float vBroken;
        float gridLine(float v) { float w = fwidth(v); return (1.0 - smoothstep(w * 0.6, w * 1.5, abs(fract(v - 0.5) - 0.5))) * (1.0 - smoothstep(0.25, 0.6, w)); }
        float meshLines() {
          vec3 f = abs(normalize(vFace)); vec3 p = vSpot / 1.5;
          return max(gridLine(p.x) * step(f.x, 0.8), max(gridLine(p.y) * step(f.y, 0.8), gridLine(p.z) * step(f.z, 0.8)));
        }`)
      .replace("#include <color_fragment>", `#include <color_fragment>
        if (uKind == 0 && uRoots < 0.5 && vBake.y < 0.24) discard; // root tips reach past the gums
        if (uKind == 0) {
          diffuseColor.rgb = mix(uRoots > 0.5 ? vec3(0.90, 0.80, 0.60) : vec3(0.72, 0.55, 0.32), diffuseColor.rgb, smoothstep(0.42, 0.72, vBake.y));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.80, 0.84, 0.87), 0.55 * smoothstep(0.9, 1.0, vBake.y));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.70, 0.42, 0.16), 0.8 * vBroken);
        }
        if (uLook > 0.5) diffuseColor.rgb = uKind == 1 ? vec3(0.66, 0.82, 0.98) : vec3(0.88, 0.94, 1.0);
        if (uKind != 2) diffuseColor.rgb *= mix(uLook > 0.5 ? vec3(0.48, 0.64, 0.90) : vec3(0.46, 0.27, 0.22), vec3(1.0), smoothstep(0.0, 0.85, max(vBake.x, uKind == 0 ? uRoots * 0.62 : 0.0))); // roots were shaded inside the gum
        float gap = dot(vContact, uBite);
        float touch = uKind == 0 ? 1.0 - smoothstep(0.06, 0.4, gap) : 0.0;
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.10, 0.55, 0.95), vec3(0.02, 0.10, 0.62), smoothstep(0.4, 1.0, touch)), touch * uContacts);
        diffuseColor.rgb = mix(diffuseColor.rgb, uTint, uTintAmount);
        if (uLook > 1.5) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.05, 0.30, 0.82), meshLines() * 0.8);`);
  };
  material.customProgramCacheKey = () => "mouth";
  return material;
}

/** Middle of the part of a tooth between two baked heights: 0 is the root, 0.5 the gum line, 1 the biting edge. */
function centre(p: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, bake: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, from: number, to: number) {
  const sum = new THREE.Vector3(), v = new THREE.Vector3();
  let n = 0;
  for (let i = 0; i < p.count; i++) if (bake.getY(i) >= from && bake.getY(i) <= to) { sum.add(v.fromBufferAttribute(p, i)); n++; }
  return sum.divideScalar(n || 1);
}

type Part = { mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial>; whole: Float32Array; anchor: THREE.Vector3; out: THREE.Vector3; neck: THREE.Vector3; axis: THREE.Vector3; lower: boolean };

export async function createMouth(host: HTMLElement, pinFor: (fdi: number) => HTMLElement | null, onPick: (fdi: number) => void, signal: AbortSignal) {
  const { parts: shapes, hinge, bites } = await loadTeeth();
  if (signal.aborted) return null;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); // sharp enough, at about half the work of 2
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  host.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = pmrem.fromScene(new RoomEnvironment(), 0.03);
  scene.environment = room.texture;
  scene.environmentIntensity = 0.5;
  const light = (colour: string, power: number, at: [number, number, number]) => {
    const l = new THREE.DirectionalLight(colour, power);
    l.position.set(...at);
    scene.add(l);
    return l;
  };
  const key = light("#fff6ea", 2.3, [-55, 90, 120]);
  light("#cfe4ff", 0.8, [110, 10, 60]);
  light("#9fccff", 1.6, [30, 60, -120]);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.normalBias = 0.25;
  key.shadow.bias = -0.0004;
  key.shadow.radius = 5;
  Object.assign(key.shadow.camera, { left: -50, right: 50, top: 55, bottom: -55, near: 40, far: 280 });

  const view = new THREE.PerspectiveCamera(26, 1, 10, 900);
  const controls = new OrbitControls(view, renderer.domElement);
  controls.enableDamping = !still;
  controls.enablePan = false;
  controls.target.set(0, 1, 0);

  const shared = { uLook: { value: 0 }, uContacts: { value: 0 }, uRoots: { value: 0 }, uBite: { value: new THREE.Vector4(1, 0, 0, 0) } };

  // hinge (open and close) > shift (jaw position) > tilt about the molars > the lower parts themselves
  const jaw = new THREE.Group(), shift = new THREE.Group(), tilt = new THREE.Group(), lowerParts = new THREE.Group(), upperParts = new THREE.Group();
  jaw.position.set(...hinge);
  lowerParts.position.z = 15;
  jaw.add(shift.add(tilt.add(lowerParts)));
  scene.add(upperParts, jaw);

  const parts = new Map<number, Part>();
  const gums: THREE.Mesh[] = [], bones: THREE.Mesh[] = [];
  const materials: THREE.MeshPhysicalMaterial[] = [];
  for (const [name, shape] of shapes) {
    const geometry = shape.clone(), fdi = Number(name), kind = fdi ? "tooth" : name.startsWith("gum") ? "gum" : "bone";
    const lower = name.includes("lower") || fdi >= 30;
    const count = geometry.attributes.position.count;
    geometry.setAttribute("broken", new THREE.BufferAttribute(new Float32Array(count), 1));
    const material = makeMaterial(kind, shared);
    materials.push(material);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = kind !== "bone";
    mesh.receiveShadow = true;
    (lower ? lowerParts : upperParts).add(mesh);
    if (kind === "gum") gums.push(mesh);
    if (kind === "bone") { bones.push(mesh); mesh.visible = false; material.transparent = true; material.opacity = 0.22; material.depthWrite = false; mesh.renderOrder = 2; }
    if (!fdi) continue;
    mesh.userData.fdi = fdi;
    const p = geometry.attributes.position, bake = geometry.attributes._bake;
    const middle = centre(p, bake, 0.7, 1), neck = centre(p, bake, 0.47, 0.55);
    const out = new THREE.Vector3(middle.x, 0, middle.z + 8).normalize();
    parts.set(fdi, { mesh, whole: Float32Array.from(p.array), anchor: middle.clone().addScaledVector(out, 4), out, neck, axis: centre(p, bake, 0.75, 1).sub(neck).normalize(), lower });
  }

  // ---- Broken tooth and crown -------------------------------------------------------------
  let crown: { fdi: number; mesh: THREE.Mesh; shapes: Record<"broken" | "prepared", Float32Array>; material: THREE.MeshPhysicalMaterial } | null = null;

  function buildCrown(fdi: number) {
    const { mesh, whole, lower, out, neck, axis } = parts.get(fdi)!;
    const bake = mesh.geometry.attributes._bake, count = bake.count;
    const point = (i: number) => new THREE.Vector3(whole[i * 3], whole[i * 3 + 1], whole[i * 3 + 2]);
    const side = new THREE.Vector3(out.z, 0, -out.x); // along the arch, so one corner is lost more than the other
    const cut = axis.clone().multiplyScalar(0.8).addScaledVector(side, 0.55).normalize();
    const cutAt = neck.clone().addScaledVector(axis, 4.6);
    const broken = Float32Array.from(whole), prepared = Float32Array.from(whole), exposed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const p = point(i);
      const rough = 0.35 * Math.sin(p.x * 2.3 + p.z * 1.1) + 0.25 * Math.sin(p.z * 3.7 - p.x) + 0.15 * Math.sin(p.x * 7.1 + p.z * 5.3);
      const past = p.clone().sub(cutAt).dot(cut) + rough;
      if (past > 0) { p.addScaledVector(cut, -past).toArray(broken, i * 3); exposed[i] = 1; }
      const q = point(i), along = q.clone().sub(neck).dot(axis);
      const k = THREE.MathUtils.smoothstep(bake.getY(i), 0.4, 0.5);
      const spine = neck.clone().addScaledVector(axis, along);
      spine.clone().addScaledVector(axis, -0.24 * Math.max(along, 0) * k).add(q.sub(spine).multiplyScalar(1 - 0.3 * k)).toArray(prepared, i * 3);
    }
    (mesh.geometry.attributes.broken.array as Float32Array).set(exposed);
    mesh.geometry.attributes.broken.needsUpdate = true;

    const index = mesh.geometry.index!, kept: number[] = [];
    for (let i = 0; i < index.count; i += 3) {
      const t = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
      if (t.every((v) => bake.getY(v) > 0.4)) kept.push(...t);
    }
    const shell = new THREE.BufferGeometry();
    shell.setAttribute("position", new THREE.BufferAttribute(Float32Array.from(whole), 3));
    shell.setAttribute("_bake", bake);
    shell.setAttribute("_contact", mesh.geometry.attributes._contact);
    shell.setAttribute("broken", new THREE.BufferAttribute(new Float32Array(count), 1));
    shell.setIndex(kept);
    shell.computeVertexNormals();
    const material = makeMaterial("crown", shared);
    const cap = new THREE.Mesh(shell, material);
    cap.castShadow = cap.receiveShadow = true;
    cap.visible = false;
    cap.userData.away = axis.clone().multiplyScalar(17).addScaledVector(out, 5);
    cap.userData.fdi = fdi;
    (lower ? lowerParts : upperParts).add(cap);
    crown = { fdi, mesh: cap, shapes: { broken, prepared }, material };
  }

  function dropCrown() {
    if (!crown) return;
    const { mesh, whole } = parts.get(crown.fdi)!;
    setShape(mesh, whole);
    (mesh.geometry.attributes.broken.array as Float32Array).fill(0);
    mesh.geometry.attributes.broken.needsUpdate = true;
    crown.mesh.removeFromParent();
    crown.mesh.geometry.dispose();
    crown.material.dispose();
    crown = null;
  }

  function setShape(mesh: THREE.Mesh, from: Float32Array, to = from, t = 0) {
    const a = mesh.geometry.attributes.position.array as Float32Array;
    for (let i = 0; i < a.length; i++) a[i] = from[i] + (to[i] - from[i]) * t;
    mesh.geometry.attributes.position.needsUpdate = true;
    mesh.geometry.computeVertexNormals();
    mesh.geometry.computeBoundingSphere();
  }

  // ---- Movement ---------------------------------------------------------------------------
  const goal = { open: 0, back: bites[0].back, side: bites[0].side, tip: bites[0].tip, close: bites[0].close, contacts: 0, shape: 0, cap: 1 };
  const now = { ...goal };
  let showContacts = false, arch: "both" | "upper" | "lower" = "both", flight: { from: THREE.Vector3; to: THREE.Vector3; aim: THREE.Vector3; aimFrom: THREE.Vector3; t: number } | null = null;
  let lastShape = -1, frame = 0, awakeUntil = 0, last = 0, selected = 0, teeth: Teeth = {};

  const wake = (ms = 1600) => {
    awakeUntil = Math.max(awakeUntil, performance.now() + ms);
    if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); }
  };

  function pose(p: typeof now) {
    jaw.rotation.x = p.open + p.close;
    shift.position.set(p.side - hinge[0], -hinge[1], -p.back - hinge[2]);
    tilt.position.z = -15;
    tilt.rotation.x = p.tip;
  }

  function tick(time: number) {
    const dt = Math.min((time - last) / 1000, 0.05);
    last = time;
    const ease = (k: keyof typeof goal, speed: number) => {
      now[k] = still ? goal[k] : THREE.MathUtils.damp(now[k], goal[k], speed, dt);
      if (Math.abs(now[k] - goal[k]) < 0.0004) now[k] = goal[k];
    };
    (["back", "side", "tip", "close"] as const).forEach((k) => ease(k, 6));
    ease("open", goal.open ? 4.5 : 7);
    // Bite marks appear only once the teeth have met.
    goal.contacts = showContacts && now.open < 0.004 && Math.abs(now.side - goal.side) + Math.abs(now.back - goal.back) < 0.05 ? 1 : 0;
    if (arch !== "both" && showContacts) goal.contacts = 1;
    ease("contacts", goal.contacts ? 5 : 14);
    ease("shape", 5);
    if (goal.cap === 1 || now.shape > 0.97) ease("cap", 3.6);

    pose(now);
    shared.uContacts.value = now.contacts;

    if (crown) {
      const { mesh } = parts.get(crown.fdi)!;
      if (now.shape !== lastShape) {
        setShape(mesh, crown.shapes.broken, crown.shapes.prepared, now.shape);
        const exposed = mesh.geometry.attributes.broken.array as Float32Array;
        for (let i = 0; i < exposed.length; i++) if (exposed[i] > 0) exposed[i] = Math.max(0.001, 1 - now.shape * 0.75);
        mesh.geometry.attributes.broken.needsUpdate = true;
        lastShape = now.shape;
      }
      crown.mesh.visible = mesh.visible && now.cap < 0.995;
      crown.mesh.position.copy(crown.mesh.userData.away).multiplyScalar(now.cap);
    }

    if (flight) {
      flight.t = still ? 1 : Math.min(1, flight.t + dt / 0.9);
      const e = 1 - (1 - flight.t) ** 3;
      // Swing round the mouth at a steady distance, never through it.
      controls.target.lerpVectors(flight.aimFrom, flight.aim, e);
      const a = new THREE.Spherical().setFromVector3(flight.from), b = new THREE.Spherical().setFromVector3(flight.to);
      const turn = Math.atan2(Math.sin(b.theta - a.theta), Math.cos(b.theta - a.theta));
      view.position.setFromSpherical(new THREE.Spherical(a.radius + (b.radius - a.radius) * e, a.phi + (b.phi - a.phi) * e, a.theta + turn * e)).add(controls.target);
      if (flight.t === 1) flight = null;
    }
    controls.update();
    renderer.render(scene, view);
    placePins();
    // Slow computers need longer than the timer allows, so a movement always runs to its end.
    const moving = (Object.keys(goal) as (keyof typeof goal)[]).some((k) => now[k] !== goal[k]);
    frame = time < awakeUntil || flight || moving ? requestAnimationFrame(tick) : 0;
  }

  function placePins() {
    const { clientWidth: w, clientHeight: h } = host;
    for (const [fdi, part] of parts) {
      const pin = pinFor(fdi);
      if (!pin) continue;
      const at = part.mesh.localToWorld(part.anchor.clone());
      const facing = view.position.clone().sub(at).normalize().dot(part.out) + Math.abs(view.position.y - at.y) / 400;
      at.project(view);
      pin.style.transform = `translate(${((at.x + 1) / 2) * w}px, ${((1 - at.y) / 2) * h}px)`;
      pin.classList.toggle("behind", facing < 0.05 || !(part.lower ? jaw : upperParts).visible);
    }
  }

  function paint() {
    for (const [fdi, { mesh }] of parts) {
      const status = teeth[fdi]?.status, tint = mesh.material.userData as { uTint: THREE.IUniform<THREE.Color>; uTintAmount: THREE.IUniform<number> };
      const flagged = status === "attention" || status === "broken";
      tint.uTint.value.set(flagged ? "#d92b48" : "#2f7df6");
      tint.uTintAmount.value = fdi === selected ? 0.42 : flagged && status !== "broken" ? 0.26 : 0;
    }
    wake();
  }

  /** Draws one still picture without disturbing what is on screen. */
  function shoot(width: number, height: number, camera: THREE.Camera, prepare: () => () => void, backdrop?: string) {
    const size = renderer.getSize(new THREE.Vector2()), ratio = renderer.getPixelRatio();
    pose({ ...goal, open: 0 });
    const restore = prepare();
    const contacts = shared.uContacts.value;
    shared.uContacts.value = 0;
    renderer.setPixelRatio(1);
    renderer.setSize(width, height, false);
    renderer.render(scene, camera);
    const canvas = document.createElement("canvas");
    Object.assign(canvas, { width, height });
    const pen = canvas.getContext("2d")!;
    if (backdrop) { pen.fillStyle = backdrop; pen.fillRect(0, 0, width, height); }
    pen.drawImage(renderer.domElement, 0, 0);
    restore();
    shared.uContacts.value = contacts;
    pose(now);
    renderer.setPixelRatio(ratio);
    renderer.setSize(size.x, size.y);
    renderer.render(scene, view);
    placePins();
    return canvas.toDataURL("image/webp", 0.82);
  }

  function distance() {
    // Narrow screens need the camera further back to fit the whole arch.
    return Math.max(1, 1.25 / view.aspect);
  }
  function fly(to: THREE.Vector3, aim = new THREE.Vector3()) {
    controls.minDistance = 60;
    controls.maxDistance = 420;
    flight = { from: view.position.clone().sub(controls.target), to: to.multiplyScalar(distance()), aim, aimFrom: controls.target.clone(), t: 0 };
    wake();
  }

  const resize = new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = host;
    if (!w || !h) return;
    renderer.setSize(w, h);
    view.aspect = w / h;
    view.updateProjectionMatrix();
    wake(200);
  });
  view.aspect = (host.clientWidth || 1) / (host.clientHeight || 1);
  view.position.set(...cameras.front).applyAxisAngle(new THREE.Vector3(0, 1, 0), -0.42).multiplyScalar(distance()).add(controls.target);
  resize.observe(host);

  let down = [0, 0];
  const press = (e: PointerEvent) => { down = [e.clientX, e.clientY]; };
  const release = (e: PointerEvent) => {
    if (Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return;
    const box = renderer.domElement.getBoundingClientRect();
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2), view);
    const hit = ray.intersectObjects([...parts.values()].map((p) => p.mesh).filter((m) => m.visible && m.parent!.visible && (m.parent !== lowerParts || jaw.visible)), false)[0];
    if (hit) onPick(hit.object.userData.fdi);
  };
  renderer.domElement.addEventListener("pointerdown", press);
  renderer.domElement.addEventListener("pointerup", release);
  controls.addEventListener("change", () => wake(300));
  controls.addEventListener("start", () => { flight = null; wake(); });
  wake();

  return {
    bites,
    setTeeth(next: Teeth) {
      dropCrown();
      teeth = next;
      selected = 0;
      for (const [fdi, { mesh, neck, axis, out: outward }] of parts) {
        const record = teeth[fdi];
        mesh.visible = record?.status !== "missing";
        // Crowded teeth are turned about their own length and moved in or out of line.
        const { turn = 0, out = 0 } = record?.move ?? {};
        mesh.quaternion.setFromAxisAngle(axis, turn);
        mesh.position.copy(neck).sub(neck.clone().applyAxisAngle(axis, turn)).addScaledVector(outward, out);
        // Shown broken at once, because still pictures are taken before the first frame.
        // shortcut: one broken or crowned tooth in a mouth, make "crown" a list when a patient needs more.
        if (!crown && (record?.status === "broken" || record?.status === "crown")) {
          buildCrown(fdi);
          setShape(mesh, crown!.shapes[record.status === "crown" ? "prepared" : "broken"]);
          crown!.mesh.visible = record.status === "crown";
        }
      }
      const fitted = crown !== null && teeth[(crown as { fdi: number }).fdi]?.status === "crown";
      lastShape = -1;
      now.shape = goal.shape = fitted ? 1 : 0;
      now.cap = goal.cap = fitted ? 0 : 1;
      paint();
    },
    select(fdi: number) { selected = fdi; paint(); },
    look(fdi: number) {
      const part = parts.get(fdi);
      if (part) fly(part.out.clone().multiplyScalar(105).setY(part.lower ? 22 : -8), new THREE.Vector3(part.anchor.x * 0.6, 2, part.anchor.z * 0.4));
    },
    /** A picture of the whole mouth. "photo" gives a close clinical photo with no coloured marks, and says where each visible tooth is. */
    picture(name: Camera, width: number, height: number, photo = false) {
      const camera = new THREE.PerspectiveCamera(26, width / height, 10, 900);
      const biting = name === "upper" || name === "lower";
      const near = biting ? (photo ? 0.8 : 0.92) : photo ? 0.6 : 0.84;
      camera.position.set(...cameras[name]).multiplyScalar(near * Math.max(1, 1.25 / camera.aspect));
      const side = photo && !biting && name !== "front" ? (name === "left" ? 5 : -5) : 0;
      camera.lookAt(side, photo && !biting ? -1.5 : 1, biting ? 4 : photo ? 4 : 0);
      const url = shoot(width, height, camera, () => {
        const was = [upperParts.visible, jaw.visible, shared.uLook.value];
        upperParts.visible = name !== "lower";
        jaw.visible = name !== "upper";
        shared.uLook.value = 0;
        const tints = [...parts.values()].map(({ mesh }) => (mesh.material.userData as { uTintAmount: THREE.IUniform<number> }).uTintAmount);
        const amounts = tints.map((t) => t.value);
        if (photo) tints.forEach((t) => { t.value = 0; });
        return () => {
          [upperParts.visible, jaw.visible] = was as boolean[];
          shared.uLook.value = was[2] as number;
          tints.forEach((t, i) => { t.value = amounts[i]; });
        };
      }, photo ? "#2a1013" : undefined);
      camera.updateMatrixWorld();
      pose({ ...goal, open: 0 });
      scene.updateMatrixWorld();
      const teeth = [...parts].flatMap(([fdi, part]) => {
        if (!part.mesh.visible || (biting && (name === "lower") !== part.lower)) return [];
        const at = part.mesh.localToWorld(part.anchor.clone().addScaledVector(part.out, biting ? -4 : 0));
        if (!biting && camera.position.clone().sub(at).normalize().dot(part.out) < 0.3) return [];
        at.project(camera);
        return Math.abs(at.x) < 0.94 && Math.abs(at.y) < 0.94 ? [{ fdi, x: (at.x + 1) / 2, y: (1 - at.y) / 2 }] : [];
      });
      pose(now);
      return { url, teeth };
    },
    /** One tooth seen from the outside, root included. All share one scale and sit on the same gum line. */
    toothPicture(fdi: number) {
      const { mesh, neck, out, lower } = parts.get(fdi)!, rows = 31, columns = 13.5;
      const middle = new THREE.Box3().setFromObject(mesh).getCenter(new THREE.Vector3()).setY(mesh.localToWorld(neck.clone()).y + (lower ? -4.5 : 4.5));
      const camera = new THREE.OrthographicCamera(-columns / 2, columns / 2, rows / 2, -rows / 2, 1, 200);
      camera.position.copy(middle).addScaledVector(out, 80);
      camera.lookAt(middle);
      return shoot(Math.round(columns * 14), Math.round(rows * 14), camera, () => {
        const all = [...parts.values()].map((p) => p.mesh as THREE.Mesh).concat(gums, bones), was = all.map((m) => m.visible), sides = [upperParts.visible, jaw.visible];
        const tint = (mesh.material.userData as { uTintAmount: THREE.IUniform<number> }).uTintAmount, amount = tint.value, roots = shared.uRoots.value;
        all.forEach((m) => { m.visible = m === mesh; });
        upperParts.visible = jaw.visible = true;
        shared.uRoots.value = 1;
        tint.value = 0;
        return () => { all.forEach((m, i) => { m.visible = was[i]; }); [upperParts.visible, jaw.visible] = sides; shared.uRoots.value = roots; tint.value = amount; };
      });
    },
    zoom(by: number) {
      const away = view.position.clone().sub(controls.target);
      flight = { from: away.clone(), to: away.clone().setLength(THREE.MathUtils.clamp(away.length() * by, 60, 420)), aim: controls.target.clone(), aimFrom: controls.target.clone(), t: 0 };
      wake();
    },
    setLook(look: Look) { shared.uLook.value = looks.indexOf(look); wake(); },
    setOpen(open: boolean) { goal.open = open ? OPEN : 0; wake(2600); },
    setBite(i: number) {
      const { back, side, tip, close } = bites[i];
      Object.assign(goal, { back, side, tip, close });
      shared.uBite.value.set(+(i === 0), +(i === 1), +(i === 2), +(i === 3));
      wake(2600);
    },
    setContacts(on: boolean) { showContacts = on; wake(2600); },
    setSeeThrough(on: boolean) {
      shared.uRoots.value = Number(on);
      for (const gum of gums) Object.assign(gum.material as THREE.Material, { transparent: on, opacity: on ? 0.28 : 1, depthWrite: !on, needsUpdate: true });
      for (const gum of gums) gum.castShadow = !on;
      for (const bone of bones) bone.visible = on;
      wake();
    },
    setCrown(stage: CrownStage) { goal.shape = stage === "broken" ? 0 : 1; goal.cap = stage === "fitted" ? 0 : 1; wake(3200); },
    setCamera(name: Camera) {
      arch = name === "upper" || name === "lower" ? name : "both";
      upperParts.visible = arch !== "lower";
      jaw.visible = arch !== "upper";
      fly(new THREE.Vector3(...cameras[name]), arch === "both" ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(0, 0, 7));
    },
    dispose() {
      cancelAnimationFrame(frame);
      frame = -1;
      dropCrown();
      resize.disconnect();
      controls.dispose();
      for (const m of [...parts.values()].map((p) => p.mesh).concat(gums as never, bones as never)) m.geometry.dispose();
      materials.forEach((m) => m.dispose());
      room.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
export type Mouth = NonNullable<Awaited<ReturnType<typeof createMouth>>>;

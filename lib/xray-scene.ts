import * as THREE from "three";
import type { Patient } from "@/data/patients";
import { loadTeeth } from "@/lib/teeth-model";

export type XrayView = "panoramic" | "right" | "left" | "front";
export type Xray = { url: string; width: number; height: number; /** mm across one image width */ mm: number; teeth: { fdi: number; x: number; y: number }[] };

// What each film covers, in mm: across the unrolled arch, then height.
const films: Record<XrayView, [number, number, number, number]> = {
  panoramic: [-94, 94, -40, 46], right: [-60, -24, -13, 14], left: [24, 60, -13, 14], front: [-15, 15, -9, 29],
};

/** Unrolls the arch like a panoramic machine: a half circle at the front, straight sides behind. */
const unroll = `
  vec3 unroll(vec3 p) {
    vec3 q;
    if (p.z > 0.0) q = vec3(atan(p.x, p.z) * 25.0, p.y, length(p.xz));
    else q = vec3((p.x < 0.0 ? -1.0 : 1.0) * (39.27 - p.z), p.y, abs(p.x));
    q.y += q.x * q.x * 0.0013;
    return q;
  }`;
function unrolled(p: THREE.Vector3) {
  const x = p.z > 0 ? Math.atan2(p.x, p.z) * 25 : Math.sign(p.x) * (39.27 - p.z);
  return { x, y: p.y + x * x * 0.0013 };
}

let renderer: THREE.WebGLRenderer | null = null;
const done = new Map<string, Promise<Xray>>();

/** Moves each point of a shape. Only positions matter for an X-ray. */
function reshape(from: THREE.BufferGeometry, move: (p: THREE.Vector3, normal: THREE.Vector3, height: number) => void) {
  const { position, normal, _bake } = from.attributes, out = new Float32Array(position.count * 3);
  const p = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i); n.fromBufferAttribute(normal, i);
    move(p, n, _bake ? _bake.getY(i) : 0);
    p.toArray(out, i * 3);
  }
  const g = new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(out, 3));
  g.setIndex(from.index);
  return g;
}

function noise(width: number, height: number, cell: number) {
  const w = Math.ceil(width / cell) + 2, h = Math.ceil(height / cell) + 2;
  let seed = 7;
  const grid = Float32Array.from({ length: w * h }, () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; });
  return (x: number, y: number) => {
    const gx = x / cell, gy = y / cell, x0 = Math.floor(gx), y0 = Math.floor(gy), k = y0 * w + x0;
    const fx = gx - x0, fy = gy - y0, a = grid[k] + (grid[k + 1] - grid[k]) * fx, b = grid[k + w] + (grid[k + w + 1] - grid[k + w]) * fx;
    return a + (b - a) * fy;
  };
}

/** Draws a sample X-ray by adding up how much bone and tooth lies along each ray. */
export function drawXray(patient: Patient, view: XrayView): Promise<Xray> {
  const key = `${patient.id}-${view}`;
  let film = done.get(key);
  if (!film) {
    film = loadTeeth().then(({ parts }) => expose(parts, patient, view));
    film.catch(() => done.delete(key));
    done.set(key, film);
  }
  return film;
}

function expose(parts: Map<string, THREE.BufferGeometry>, patient: Patient, view: XrayView): Xray {
  const [x0, x1, y0, y1] = films[view];
  const width = view === "front" ? 1000 : 1800, height = Math.round((width * (y1 - y0)) / (x1 - x0));
  const scene = new THREE.Scene(), used: (THREE.BufferGeometry | THREE.Material)[] = [];
  // Channels: red is bone, green is tooth, blue is metal.
  const add = (geometry: THREE.BufferGeometry, density: [number, number, number], palate = false) => {
    const material = new THREE.ShaderMaterial({
      side: THREE.DoubleSide, depthTest: false, depthWrite: false, transparent: true,
      blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor,
      uniforms: { film: { value: new THREE.Vector4(x0, x1, y0, y1) }, density: { value: new THREE.Vector3(...density) }, inside: { value: palate ? 17 : 0 } },
      vertexShader: `uniform vec4 film; uniform float inside; varying float vDepth; ${unroll}
        void main() { vec3 q = unroll(position); vDepth = max(q.z, inside) - 25.0;
          gl_Position = vec4((q.x - film.x) / (film.y - film.x) * 2.0 - 1.0, (q.y - film.z) / (film.w - film.z) * 2.0 - 1.0, 0.0, 1.0); }`,
      // Back surface minus front surface is the thickness crossed. The palate lies inside the arch, where unrolling tears it, so it is flattened to no thickness.
      fragmentShader: `uniform vec3 density; varying float vDepth;
        void main() { gl_FragColor = vec4(density * vDepth * (gl_FrontFacing ? -1.0 : 1.0), 0.0); }`,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    scene.add(mesh);
    used.push(material, geometry);
  };

  const GAP = 2.2; // the patient bites on a peg, so the arches sit slightly apart
  for (const name of ["bone-upper-right", "bone-upper-left", "bone-lower"]) {
    const drop = name === "bone-lower" ? GAP : 0, bone = parts.get(name)!;
    add(reshape(bone, (p) => { p.y -= drop; }), [1, 0, 0], !drop);
    // A lighter middle leaves a bright hard edge, as real jawbone has.
    add(reshape(bone, (p, n) => { p.addScaledVector(n, -1.7); p.y -= drop; }), [-0.55, 0, 0], !drop);
  }

  const teeth: Xray["teeth"] = [], brackets: THREE.Vector3[][] = [[], []];
  const braces = patient.treatment === "Fixed braces";
  const list = [...parts].filter(([name]) => Number(name)).map(([name, geometry]) => ({ fdi: Number(name), geometry, tilt: 0 }));
  for (const [fdi, record] of Object.entries(patient.teeth)) {
    if (record.status === "impacted") list.push({ fdi: Number(fdi), geometry: parts.get(String(Number(fdi) - 1))!, tilt: 0.95 });
  }
  for (const { fdi, geometry, tilt } of list) {
    const record = patient.teeth[fdi], n = fdi % 10, lower = fdi >= 30;
    if (record?.status === "missing") continue;
    const middle = (from: number, to: number) => {
      const sum = new THREE.Vector3(), v = new THREE.Vector3(); let count = 0;
      const { position, _bake } = geometry.attributes;
      for (let i = 0; i < position.count; i++) if (_bake.getY(i) >= from && _bake.getY(i) <= to) { sum.add(v.fromBufferAttribute(position, i)); count++; }
      return sum.divideScalar(count || 1);
    };
    const neck = middle(0.47, 0.55), crown = middle(0.75, 1), axis = crown.clone().sub(neck).normalize(), towards = lower ? 1 : -1;
    // The break slopes along the arch, so it shows on back teeth as well as front ones.
    const outward = new THREE.Vector3(crown.x, 0, crown.z + 8).normalize();
    const place = (p: THREE.Vector3) => {
      if (tilt) { p.sub(neck).applyAxisAngle(new THREE.Vector3(1, 0, 0), tilt).add(neck); p.z -= 11; p.y -= 4.5; }
      if (record?.status === "broken") { const limit = neck.y + towards * ((n > 5 ? 2.4 : 4.4) + ((p.x - neck.x) * outward.z - (p.z - neck.z) * outward.x) * 0.5); p.y = lower ? Math.min(p.y, limit) : Math.max(p.y, limit); }
      if (lower) p.y -= GAP;
      return p;
    };
    // Enamel outside, softer dentine inside, then the pulp as a dark canal.
    add(reshape(geometry, (p) => { place(p); }), [0, 1.75, 0]);
    add(reshape(geometry, (p, normal, h) => { p.addScaledVector(normal, -(0.12 + 1.05 * THREE.MathUtils.smoothstep(h, 0.5, 0.62))); place(p); }), [0, -0.75, 0]);
    add(reshape(geometry, (p) => {
      const along = p.clone().sub(neck).dot(axis), spine = neck.clone().addScaledVector(axis, along);
      const kept = n > 5 ? THREE.MathUtils.clamp(along * 0.3, -2, 1.6) : along > 0 ? along * 0.4 : along * 0.86;
      p.sub(spine).multiplyScalar(n > 5 ? 0.42 : 0.2).add(neck.clone().addScaledVector(axis, kept));
      place(p);
    }), [0, -0.8, 0]);
    // A crown stops nearly all the rays, so it shows as a bright cap down to the gum.
    if (record?.status === "crown") add(reshape(geometry, (p, normal) => { p.addScaledVector(axis, -Math.min(p.clone().sub(neck).dot(axis), 0)).addScaledVector(normal, 0.15); place(p); }), [0, 2.2, 0]);
    if (record?.status === "filling") {
      const filling = new THREE.SphereGeometry(1, 16, 12).scale(2.5, 1.5, 2.2).translate(...place(crown.clone().addScaledVector(axis, 1.6)).toArray());
      add(filling, [0, 2.6, 0]);
    }
    const at = unrolled(place(neck.clone().addScaledVector(axis, 2)));
    teeth.push({ fdi, x: (at.x - x0) / (x1 - x0), y: (y1 - at.y) / (y1 - y0) });
    if (braces && n < 7) {
      const out = new THREE.Vector3(crown.x, 0, crown.z + 8).normalize(), spot = place(crown.clone().addScaledVector(out, 4.5));
      const loose = record?.label === "Loose bracket";
      const box = new THREE.BoxGeometry(2.7, 3, 1.6).rotateZ(loose ? 0.6 : 0).rotateY(Math.atan2(out.x, out.z)).translate(spot.x, spot.y + (loose ? -1.6 : 0), spot.z);
      add(box, [0, 0, 1]);
      brackets[Number(lower)].push(spot);
    }
  }
  for (const row of brackets) if (row.length > 2) add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(row.sort((a, b) => unrolled(a).x - unrolled(b).x)), 160, 0.35, 8), [0, 0, 1.6]);

  renderer ??= new THREE.WebGLRenderer();
  const target = new THREE.WebGLRenderTarget(width, height, { type: THREE.HalfFloatType, depthBuffer: false });
  renderer.setRenderTarget(target);
  renderer.setClearColor(0, 0);
  renderer.clear();
  renderer.render(scene, new THREE.Camera());
  const half = new Uint16Array(width * height * 4);
  renderer.readRenderTargetPixels(target, 0, 0, width, height, half);
  renderer.setRenderTarget(null);
  target.dispose();
  used.forEach((u) => u.dispose());

  const canvas = document.createElement("canvas");
  Object.assign(canvas, { width, height });
  const pen = canvas.getContext("2d")!, picture = pen.createImageData(width, height);
  const scale = width / (x1 - x0), grainA = noise(width, height, scale * 0.55), grainB = noise(width, height, scale * 1.5), cloud = noise(width, height, scale * 14);
  let seed = 11;
  const read = THREE.DataUtils.fromHalfFloat;
  for (let row = 0; row < height; row++) for (let col = 0; col < width; col++) {
    const from = ((height - 1 - row) * width + col) * 4, to = (row * width + col) * 4;
    const [bone, tooth, metal] = [0, 1, 2].map((c) => Math.min(40, Math.abs(read(half[from + c]))));
    const x = x0 + col / scale, y = y1 - row / scale;
    const mesh = 0.62 + 0.42 * grainA(col, row) + 0.34 * grainB(col, row);
    const flesh = 0.1 + 0.16 * cloud(col, row) + (view === "panoramic" ? 0.2 * Math.exp(-((x / 13) ** 2)) + 0.1 * Math.exp(-(((y - 4) / 26) ** 2)) : 0.08);
    const stopped = flesh + bone * 0.062 * mesh + tooth * 0.098 + metal * 1.6;
    seed = (seed * 16807) % 2147483647;
    const shade = 255 * (1 - Math.exp(-stopped * 0.95)) + (seed / 2147483647 - 0.5) * 9;
    picture.data.set([shade * 0.97, shade * 0.99, shade * 1.02, 255], to);
  }
  pen.putImageData(picture, 0, 0);
  return { url: canvas.toDataURL("image/webp", 0.8), width, height, mm: x1 - x0, teeth: teeth.filter((t) => t.x > 0.02 && t.x < 0.98 && t.y > 0.02 && t.y < 0.98) };
}

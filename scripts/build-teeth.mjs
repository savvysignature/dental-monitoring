// Turns the BodyParts3D STL files into public/models/teeth.glb.
// Usage: node scripts/build-teeth.mjs <folder with FMA*.stl>
// Then make it small enough for the web (4.1 MB to 0.7 MB), in this order:
//   npx @gltf-transform/cli simplify <in> <out> --ratio 0.45 --error 0.0006
//   npx @gltf-transform/cli meshopt <in> <out> --level high
// Bakes two things the viewer needs: soft shading, and how far apart the bite surfaces are.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const source = process.argv[2];
if (!source) throw new Error("Pass the folder that holds the FMA*.stl files");

const teeth = {
  11: 55681, 12: 55680, 13: 55798, 14: 55689, 15: 55688, 16: 55698, 17: 55697,
  21: 55682, 22: 55683, 23: 55799, 24: 55690, 25: 55691, 26: 55699, 27: 55700,
  31: 57143, 32: 57141, 33: 55687, 34: 55693, 35: 55692, 36: 55704, 37: 55703,
  41: 57142, 42: 57140, 43: 55686, 44: 55694, 45: 55695, 46: 55705, 47: 55706,
};
const others = { "gum-upper": 59763, "gum-lower": 59764, "bone-upper-right": 53649, "bone-upper-left": 53650, "bone-lower": 52748 };
// Typical crown heights in mm, central incisor to second molar.
const crowns = { upper: [10.5, 9, 10, 8.5, 8.5, 7.5, 7], lower: [9, 9.5, 11, 8.5, 8, 7.5, 7] };

function load(name, fma) {
  const b = readFileSync(join(source, `FMA${fma}.stl`));
  const n = b.readUInt32LE(80);
  if (b.length !== 84 + 50 * n) throw new Error(`FMA${fma}.stl is damaged`);
  const seen = new Map(), pos = [], index = [];
  for (let t = 0; t < n; t++) {
    const tri = [0, 1, 2].map((v) => {
      const o = 84 + 50 * t + 12 + 12 * v;
      const [x, y, z] = [0, 4, 8].map((k) => b.readFloatLE(o + k));
      const key = `${x.toFixed(3)},${y.toFixed(3)},${z.toFixed(3)}`;
      if (!seen.has(key)) {
        seen.set(key, pos.length / 3);
        // Scan axes are left, back, up. The viewer uses left, up, forward.
        pos.push(x, z - 1467, -y - 160);
      }
      return seen.get(key);
    });
    if (new Set(tri).size === 3) index.push(...tri);
  }
  const lower = name.includes("lower") || Number(name) >= 30;
  return { name, pos: Float32Array.from(pos), index, lower, tooth: Number(name) > 0 };
}

const meshes = [...Object.entries(teeth), ...Object.entries(others)].map(([name, fma]) => load(name, fma));

function raster(list, project, size, cell, keepMax) {
  const map = new Float32Array(size * size).fill(keepMax ? -Infinity : Infinity);
  for (const m of list) {
    const p = m.projected ?? project(m.pos);
    for (let i = 0; i < m.index.length; i += 3) {
      const [a, b, c] = [m.index[i] * 3, m.index[i + 1] * 3, m.index[i + 2] * 3];
      const [ax, ay, bx, by, cx, cy] = [p[a], p[a + 1], p[b], p[b + 1], p[c], p[c + 1]].map((v) => v / cell + size / 2);
      const area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
      if (Math.abs(area) < 1e-9) continue;
      for (let y = Math.max(0, Math.ceil(Math.min(ay, by, cy))); y <= Math.min(size - 1, Math.max(ay, by, cy)); y++)
        for (let x = Math.max(0, Math.ceil(Math.min(ax, bx, cx))); x <= Math.min(size - 1, Math.max(ax, bx, cx)); x++) {
          const u = ((bx - x) * (cy - y) - (cx - x) * (by - y)) / area;
          const v = ((cx - x) * (ay - y) - (ax - x) * (cy - y)) / area;
          if (u < 0 || v < 0 || u + v > 1) continue;
          const d = u * p[a + 2] + v * p[b + 2] + (1 - u - v) * p[c + 2];
          const k = y * size + x;
          if (keepMax ? d > map[k] : d < map[k]) map[k] = d;
        }
    }
  }
  return map;
}

// Soft shading: share of the sky each point can see past its own jaw.
for (const lower of [false, true]) {
  const list = meshes.filter((m) => m.lower === lower && !m.name.startsWith("bone"));
  for (const m of list) {
    m.normal = new Float32Array(m.pos.length);
    m.sky = new Float32Array(m.pos.length / 3);
    m.total = new Float32Array(m.pos.length / 3);
    const { pos: p, normal: n } = m;
    for (let i = 0; i < m.index.length; i += 3) {
      const [a, b, c] = [m.index[i] * 3, m.index[i + 1] * 3, m.index[i + 2] * 3];
      const u = [0, 1, 2].map((k) => p[b + k] - p[a + k]), v = [0, 1, 2].map((k) => p[c + k] - p[a + k]);
      const f = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      for (const q of [a, b, c]) for (let k = 0; k < 3; k++) n[q + k] += f[k];
    }
    for (let i = 0; i < n.length; i += 3) {
      const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1;
      for (let k = 0; k < 3; k++) n[i + k] /= l;
    }
  }
  const directions = 96;
  for (let d = 0; d < directions; d++) {
    const h = 1 - (2 * d + 1) / directions, r = Math.sqrt(1 - h * h), a = d * 2.399963;
    const w = [r * Math.cos(a), h, r * Math.sin(a)];
    const s = Math.hypot(w[0], w[2]) || 1, u = [w[2] / s, 0, -w[0] / s];
    const v = [w[1] * u[2], w[2] * u[0] - w[0] * u[2], -w[1] * u[0]];
    const dot = (p, i, q) => p[i] * q[0] + p[i + 1] * q[1] + p[i + 2] * q[2];
    for (const m of list) {
      m.projected = new Float32Array(m.pos.length);
      for (let i = 0; i < m.pos.length; i += 3) m.projected.set([dot(m.pos, i, u), dot(m.pos, i, v), dot(m.pos, i, w)], i);
    }
    const map = raster(list, null, 512, 0.25, true);
    for (const m of list) for (let i = 0; i < m.pos.length; i += 3) {
      const facing = dot(m.normal, i, w);
      if (facing <= 0) continue;
      m.total[i / 3] += facing;
      const x = Math.round(m.projected[i] / 0.25 + 256), y = Math.round(m.projected[i + 1] / 0.25 + 256);
      if (map[y * 512 + x] < m.projected[i + 2] + 0.6) m.sky[i / 3] += facing;
    }
  }
  for (const m of list) delete m.projected;
}

// The jaw turns about the tops of the two condyles at the back of the lower jawbone.
const bone = meshes.find((m) => m.name === "bone-lower").pos;
let hinge = [0, -Infinity, 0];
for (let i = 0; i < bone.length; i += 3) if (bone[i + 2] < -48 && bone[i + 1] > hinge[1]) hinge = [0, bone[i + 1], bone[i + 2]];
hinge[1] -= 5;

function moveJaw(p, { back = 0, side = 0, tip = 0, close = 0 }, [, hy, hz]) {
  const out = new Float32Array(p.length);
  // "tip" turns the arch about its molars, which lifts the front teeth out of contact.
  const [ct, st, cc, sc] = [Math.cos(tip), Math.sin(tip), Math.cos(close), Math.sin(close)];
  for (let i = 0; i < p.length; i += 3) {
    let y = p[i + 1], z = p[i + 2] + 15;
    [y, z] = [y * ct - z * st, y * st + z * ct - 15 - back];
    y -= hy; z -= hz;
    out.set([p[i] + side, y * cc - z * sc + hy, y * sc + z * cc + hz], i);
  }
  return out;
}

const cell = 0.2, size = 512;
const flat = (p) => { const q = new Float32Array(p.length); for (let i = 0; i < p.length; i += 3) q.set([p[i], p[i + 2], p[i + 1]], i); return q; };
const upper = meshes.filter((m) => m.tooth && !m.lower), lowerTeeth = meshes.filter((m) => m.tooth && m.lower);
const ceiling = raster(upper, flat, size, cell, false);
const floorAt = (bite) => raster(lowerTeeth.map((m) => ({ ...m, pos: moveJaw(m.pos, bite, hinge) })), flat, size, cell, true);
// Overlap that all but the closest 60 cells clear, so one stray point cannot hold the bite open.
const overlap = (floor) => { const g = []; for (let k = 0; k < floor.length; k++) { const d = ceiling[k] - floor[k]; if (Number.isFinite(d)) g.push(d); } return g.sort((a, b) => a - b)[60]; };

const press = -0.15; // mm of give when teeth are clenched

// The source teeth rest slightly apart. A smaller angle is a more closed jaw: find where they first meet.
function shut(bite) {
  let [lo, hi] = [-0.25, 0.25];
  for (let i = 0; i < 12; i++) { const mid = (lo + hi) / 2; if (overlap(floorAt({ ...bite, close: mid })) > press) hi = mid; else lo = mid; }
  return { ...bite, close: (lo + hi) / 2 };
}
function touchingTeeth(bite) {
  const floor = floorAt(bite);
  return upper.filter((m) => {
    let points = 0;
    for (let i = 0; i < m.pos.length; i += 3) {
      const k = Math.round(m.pos[i + 2] / cell + size / 2) * size + Math.round(m.pos[i] / cell + size / 2);
      if (Math.abs(ceiling[k] - m.pos[i + 1]) < 0.5 && ceiling[k] - floor[k] < 0.2) points++;
    }
    return points >= 3;
  }).map((m) => Number(m.name));
}
// Best natural fit: the small jaw adjustment that brings the most teeth together.
let natural, most = -1;
for (let tip = -0.06; tip <= 0.021; tip += 0.01) for (let back = -2; back <= 2; back += 1) {
  const bite = shut({ back, side: 0, tip }), count = touchingTeeth(bite).length;
  if (count > most) [natural, most] = [bite, count];
}
const bites = [
  natural,
  shut({ ...natural, back: natural.back + 5 }),
  shut({ ...natural, tip: natural.tip + 0.1 }),
  shut({ ...natural, side: 6 }),
].map((bite) => ({ ...bite, touching: touchingTeeth(bite) }));

const range = 2; // mm, stored as 0 to 255
for (const m of [...upper, ...lowerTeeth]) m.contact = new Uint8Array((m.pos.length / 3) * 4).fill(255);
bites.forEach((bite, b) => {
  const floor = floorAt(bite);
  for (const m of [...upper, ...lowerTeeth]) {
    const p = m.lower ? moveJaw(m.pos, bite, hinge) : m.pos;
    for (let i = 0; i < p.length; i += 3) {
      const k = Math.round(p[i + 2] / cell + size / 2) * size + Math.round(p[i] / cell + size / 2);
      const own = m.lower ? floor[k] : ceiling[k], gap = ceiling[k] - floor[k];
      if (!Number.isFinite(gap) || Math.abs(own - p[i + 1]) > 0.5) continue;
      m.contact[(i / 3) * 4 + b] = Math.max(0, Math.min(255, (Math.max(gap, 0) / range) * 255));
    }
  }
});

const chunks = [], views = [], accessors = [];
let offset = 0;
function add(array, type, componentType, target, extra = {}) {
  const bytes = Buffer.from(array.buffer, array.byteOffset, array.byteLength);
  const padded = Buffer.concat([bytes, Buffer.alloc((4 - (bytes.length % 4)) % 4)]);
  views.push({ buffer: 0, byteOffset: offset, byteLength: bytes.length, target });
  chunks.push(padded); offset += padded.length;
  accessors.push({ bufferView: views.length - 1, componentType, type, count: array.length / { SCALAR: 1, VEC3: 3, VEC4: 4 }[type], ...extra });
  return accessors.length - 1;
}
const gltfMeshes = meshes.map((m) => {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  m.pos.forEach((v, i) => { min[i % 3] = Math.min(min[i % 3], v); max[i % 3] = Math.max(max[i % 3], v); });
  const attributes = { POSITION: add(m.pos, "VEC3", 5126, 34962, { min, max }) };
  if (m.sky) {
    const n = Number(m.name) % 10, crown = m.tooth ? crowns[m.lower ? "lower" : "upper"][n - 1] : 1;
    const bake = new Uint8Array((m.pos.length / 3) * 4);
    m.sky.forEach((s, i) => {
      const y = m.pos[i * 3 + 1], fromTip = m.lower ? max[1] - y : y - min[1];
      // First value: visible sky. Second: 255 at the biting edge, 128 at the gum line, 0 at the root.
      bake[i * 4] = Math.round((255 * s) / (m.total[i] || 1));
      bake[i * 4 + 1] = Math.max(0, Math.min(255, 255 - (127 * fromTip) / crown));
    });
    attributes._BAKE = add(bake, "VEC4", 5121, 34962, { normalized: true });
  }
  if (m.contact) attributes._CONTACT = add(m.contact, "VEC4", 5121, 34962, { normalized: true });
  return { name: m.name, primitives: [{ attributes, indices: add(Uint16Array.from(m.index), "SCALAR", 5123, 34963) }] };
});
const json = Buffer.from(JSON.stringify({
  asset: { version: "2.0", copyright: "BodyParts3D, © The Database Center for Life Science, CC BY-SA 2.1 JP. Adapted: merged, re-oriented, shading and bite contacts added." },
  scene: 0, scenes: [{ nodes: gltfMeshes.map((_, i) => i), extras: { hinge, bites } }],
  nodes: gltfMeshes.map((m, i) => ({ name: m.name, mesh: i })), meshes: gltfMeshes, accessors, bufferViews: views, buffers: [{ byteLength: offset }],
}));
const jsonPad = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 0x20)]);
const head = (length, type) => { const b = Buffer.alloc(8); b.writeUInt32LE(length, 0); b.writeUInt32LE(type, 4); return b; };
const bin = Buffer.concat(chunks), top = Buffer.alloc(12);
top.writeUInt32LE(0x46546c67, 0); top.writeUInt32LE(2, 4); top.writeUInt32LE(28 + jsonPad.length + bin.length, 8);
const glb = Buffer.concat([top, head(jsonPad.length, 0x4e4f534a), jsonPad, head(bin.length, 0x004e4942), bin]);
writeFileSync("public/models/teeth.glb", glb);
console.log("hinge", hinge, JSON.stringify(bites, null, 1));
console.log("wrote", (glb.length / 1e6).toFixed(2), "MB");

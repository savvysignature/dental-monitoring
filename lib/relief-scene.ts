import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { STLLoader } from "three/addons/loaders/STLLoader.js";
import { heights } from "@/lib/relief";

export type Source = { kind: "photo"; image: HTMLImageElement } | { kind: "stl"; data: ArrayBuffer };

/** Shows a photo as a 3D relief, or a real STL scan, building up from a grid. */
export function createRelief(host: HTMLElement, source: Source) {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let geometry: THREE.BufferGeometry, texture: THREE.Texture | null = null;

  if (source.kind === "photo") {
    const { naturalWidth: w, naturalHeight: h } = source.image;
    const columns = w >= h ? 340 : Math.round((340 * w) / h), rows = Math.round((columns * h) / w);
    const canvas = document.createElement("canvas");
    Object.assign(canvas, { width: columns, height: rows });
    const pen = canvas.getContext("2d", { willReadFrequently: true })!;
    pen.drawImage(source.image, 0, 0, columns, rows);
    const { height, solid } = heights(pen.getImageData(0, 0, columns, rows).data, columns, rows);
    geometry = new THREE.PlaneGeometry(100, (100 * rows) / columns, columns - 1, rows - 1);
    geometry.setAttribute("lift", new THREE.BufferAttribute(height, 1));
    geometry.setAttribute("solid", new THREE.BufferAttribute(solid, 1));
    texture = new THREE.Texture(source.image);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    texture.needsUpdate = true;
  } else {
    geometry = new STLLoader().parse(source.data);
    const points = geometry.attributes.position?.count ?? 0;
    geometry.computeBoundingSphere();
    const sphere = geometry.boundingSphere!;
    if (!points || !(sphere.radius > 0)) { geometry.dispose(); throw new Error("The STL file holds no shape"); }
    geometry.translate(-sphere.center.x, -sphere.center.y, -sphere.center.z).scale(46 / sphere.radius, 46 / sphere.radius, 46 / sphere.radius);
    // Scanner files usually point the teeth along Z, so stand them up.
    geometry.rotateX(-Math.PI / 2);
    geometry.setAttribute("lift", new THREE.BufferAttribute(new Float32Array(points), 1));
    geometry.setAttribute("solid", new THREE.BufferAttribute(new Float32Array(points).fill(1), 1));
  }

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  host.prepend(renderer.domElement);
  const scene = new THREE.Scene(), pmrem = new THREE.PMREMGenerator(renderer), room = pmrem.fromScene(new RoomEnvironment(), 0.03);
  scene.environment = room.texture;
  scene.environmentIntensity = source.kind === "photo" ? 0.42 : 0.5;
  const key = new THREE.DirectionalLight("#fff6ea", source.kind === "photo" ? 1.25 : 2);
  key.position.set(-60, 70, 90);
  scene.add(key);

  const uniforms = { uDepth: { value: 15 }, uRise: { value: 0 }, uPaint: { value: 0 }, uMesh: { value: 0 }, uPlain: { value: 0 } };
  const material = new THREE.MeshPhysicalMaterial({ color: source.kind === "photo" ? "#ffffff" : "#efe6d6", map: texture, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.3, side: THREE.DoubleSide });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float lift; attribute float solid; uniform float uDepth, uRise; varying float vSolid; varying vec3 vSpot;")
      .replace("#include <begin_vertex>", "vec3 transformed = position; transformed.z += lift * uDepth * uRise; vSolid = solid; vSpot = position;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>
        uniform float uPaint, uMesh, uPlain; varying float vSolid; varying vec3 vSpot;
        float gridLine(float v) { float w = fwidth(v); return 1.0 - smoothstep(w * 0.6, w * 1.5, abs(fract(v - 0.5) - 0.5)); }`)
      .replace("#include <color_fragment>", `#include <color_fragment>
        if (vSolid < 0.5) discard;
        float side = (vSpot.x + 50.0) / 100.0;
        float painted = step(side, uPaint);
        float line = max(gridLine(vSpot.x / 1.6), gridLine(vSpot.y / 1.6));
        vec3 plain = vec3(0.84, 0.92, 1.0);
        vec3 wire = mix(plain, vec3(0.05, 0.30, 0.82), line * 0.85);
        diffuseColor.rgb = mix(wire, uMesh > 0.5 ? wire : (uPlain > 0.5 ? plain : diffuseColor.rgb), painted);
        diffuseColor.rgb += vec3(0.25, 0.6, 1.0) * exp(-abs(side - uPaint) * 60.0) * step(uPaint, 0.999) * 1.6;`)
      // The surface is lifted in the shader, so take its slope from the lifted position.
      .replace("#include <normal_fragment_begin>", source.kind === "photo"
        ? "vec3 normal = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))); if (dot(normal, normalize(vViewPosition)) < 0.0) normal = -normal; vec3 nonPerturbedNormal = normal; float faceDirection = 1.0;"
        : "#include <normal_fragment_begin>");
  };
  const mesh = new THREE.Mesh(geometry, material);
  scene.add(mesh);

  const view = new THREE.PerspectiveCamera(30, 1, 1, 900);
  view.position.set(-54, 24, 142);
  const controls = new OrbitControls(view, renderer.domElement);
  controls.enablePan = false;
  controls.enableDamping = !still;
  controls.minDistance = 70;
  controls.maxDistance = 420;
  if (source.kind === "photo") Object.assign(controls, { minAzimuthAngle: -0.85, maxAzimuthAngle: 0.85, minPolarAngle: 0.6, maxPolarAngle: 2.4 });

  let frame = 0, started = 0, awake = 0;
  const wake = (ms = 900) => { awake = Math.max(awake, performance.now() + ms); if (!frame) frame = requestAnimationFrame(tick); };
  function tick(time: number) {
    started ||= time;
    const t = still ? 9 : (time - started) / 1000;
    uniforms.uRise.value = 1 - (1 - Math.min(1, t / 1.6)) ** 3;
    uniforms.uPaint.value = Math.max(0, Math.min(1.01, (t - 1.1) / 1.5));
    controls.update();
    renderer.render(scene, view);
    frame = t < 2.8 || time < awake ? requestAnimationFrame(tick) : 0;
  }
  const resize = new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = host;
    if (!w || !h) return;
    renderer.setSize(w, h);
    view.aspect = w / h;
    view.zoom = Math.min(1, view.aspect / 1.3);
    view.updateProjectionMatrix();
    wake(100);
  });
  resize.observe(host);
  controls.addEventListener("change", () => wake(300));
  controls.addEventListener("start", () => wake());

  return {
    setDepth(mm: number) { uniforms.uDepth.value = mm; wake(100); },
    setSurface(name: "photo" | "mesh" | "solid") { uniforms.uMesh.value = +(name === "mesh"); uniforms.uPlain.value = +(name === "solid"); wake(100); },
    dispose() {
      cancelAnimationFrame(frame);
      frame = -1;
      resize.disconnect(); controls.dispose(); geometry.dispose(); material.dispose(); texture?.dispose(); room.dispose(); pmrem.dispose(); renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
export type Relief = ReturnType<typeof createRelief>;

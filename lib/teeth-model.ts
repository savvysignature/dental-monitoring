import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

export type Bite = { back: number; side: number; tip: number; close: number; touching: number[] };
export type TeethModel = { parts: Map<string, THREE.BufferGeometry>; hinge: [number, number, number]; bites: Bite[] };

let loading: Promise<TeethModel> | null = null;

/** Loads the model once for the whole visit. Take a clone() of a part before changing it. */
export function loadTeeth() {
  loading ??= new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync("/models/teeth.glb").then((gltf) => {
    const parts: TeethModel["parts"] = new Map();
    for (const mesh of gltf.scene.children as THREE.Mesh[]) {
      // The file stores small whole numbers to save space. Turn them back into millimetres.
      const { position, _bake, _contact } = mesh.geometry.attributes, count = position.count, points = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) points.set([position.getX(i), position.getY(i), position.getZ(i)], i * 3);
      const bytes = (from?: THREE.BufferAttribute | THREE.InterleavedBufferAttribute) => {
        const out = new Uint8Array(count * 4).fill(255);
        if (from) for (let i = 0; i < count; i++) out.set([from.getX(i) * 255, from.getY(i) * 255, from.getZ(i) * 255, from.getW(i) * 255], i * 4);
        return new THREE.BufferAttribute(out, 4, true);
      };
      const shape = new THREE.BufferGeometry();
      shape.setAttribute("position", new THREE.BufferAttribute(points, 3));
      shape.setAttribute("_bake", bytes(_bake));
      shape.setAttribute("_contact", bytes(_contact));
      shape.setIndex(mesh.geometry.index);
      mesh.updateMatrix();
      shape.applyMatrix4(mesh.matrix);
      shape.computeVertexNormals();
      parts.set(mesh.name, shape);
    }
    return { parts, ...(gltf.scene.userData as Pick<TeethModel, "hinge" | "bites">) };
  });
  loading.catch(() => { loading = null; });
  return loading;
}

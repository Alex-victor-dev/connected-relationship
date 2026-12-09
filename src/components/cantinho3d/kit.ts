import * as THREE from 'three';

/** Shared geometry/material factory: identical shapes and colours reuse one GPU resource (mobile friendly) and are freed together. */
export type Kit = ReturnType<typeof makeKit>;
export function makeKit(materials: Map<number, THREE.MeshStandardMaterial>) {
  const geos = new Map<string, THREE.BufferGeometry>(), extra = new Set<{ dispose: () => void }>();
  const geo = <G extends THREE.BufferGeometry>(key: string, make: () => G): G => { let g = geos.get(key) as G | undefined; if (!g) { g = make(); geos.set(key, g); } return g; };
  const mat = (color: number) => { let m = materials.get(color); if (!m) { m = new THREE.MeshStandardMaterial({ color, roughness: 0.8 }); materials.set(color, m); } return m; };
  const add = (m: THREE.Mesh, x: number, y: number, z: number, parent: THREE.Object3D, shadow = true) => { m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m; };
  return {
    mat,
    /** Resource owned by one scene (custom material, texture) that must be freed with it. */
    own<T extends { dispose: () => void }>(r: T): T { extra.add(r); return r; },
    box: (color: number, w: number, h: number, d: number, x: number, y: number, z: number, parent: THREE.Object3D) =>
      add(new THREE.Mesh(geo(`b${w}|${h}|${d}`, () => new THREE.BoxGeometry(w, h, d)), mat(color)), x, y, z, parent),
    sphere: (color: number, r: number, x: number, y: number, z: number, parent: THREE.Object3D) =>
      add(new THREE.Mesh(geo(`s${r}`, () => new THREE.IcosahedronGeometry(r, 1)), mat(color)), x, y, z, parent),
    cyl: (color: number, rt: number, rb: number, h: number, x: number, y: number, z: number, parent: THREE.Object3D, seg = 20) =>
      add(new THREE.Mesh(geo(`c${rt}|${rb}|${h}|${seg}`, () => new THREE.CylinderGeometry(rt, rb, h, seg)), mat(color)), x, y, z, parent),
    cone: (color: number, r: number, h: number, x: number, y: number, z: number, parent: THREE.Object3D, seg = 16) =>
      add(new THREE.Mesh(geo(`k${r}|${h}|${seg}`, () => new THREE.ConeGeometry(r, h, seg)), mat(color)), x, y, z, parent),
    geo,
    dispose() { geos.forEach(g => g.dispose()); geos.clear(); extra.forEach(r => r.dispose()); extra.clear(); },
  };
}

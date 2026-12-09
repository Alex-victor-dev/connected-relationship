import * as THREE from 'three';
import type { Scene3D } from '@/lib/room3d';
import type { Kit } from './kit';

/** Structure only (floor, walls, sky, pools, stairs, doors) — the part the future Construir mode will edit. */
function floorTiles(kit: Kit, scene: THREE.Scene, a: number, b: number) {
  for (let i = 0; i < 8; i++) { const tile = kit.box(i % 2 ? a : b, 1, 0.2, 8, -3.5 + i, -0.1, 0, scene); tile.castShadow = false; tile.userData['surface'] = 'floor'; }
}
function water(kit: Kit, scene: THREE.Scene, w: number, d: number, x: number, z: number) {
  const m = new THREE.Mesh(kit.geo(`water${w}|${d}`, () => new THREE.BoxGeometry(w, 0.05, d)), kit.own(new THREE.MeshStandardMaterial({ color: 0x3fc4e8, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.85 })));
  m.position.set(x, 0.28, z); scene.add(m);
}

export function buildShell(k: Scene3D, scene: THREE.Scene, kit: Kit, sun: THREE.DirectionalLight) {
  const wall = (...args: Parameters<Kit['box']>) => { const mesh = kit.box(...args); mesh.userData['surface'] = 'wall'; return mesh; };
  const sky = (c: number, sunC: number, sunI: number) => { scene.background = new THREE.Color(c); sun.color.setHex(sunC); sun.intensity = sunI; };
  if (k === 'quarto') {
    sky(0xf4e6d4, 0xffc98a, 2.2); floorTiles(kit, scene, 0xe2c49a, 0xd9b88a);
    wall(0xf7efe4, 8, 3, 0.25, 0, 1.5, -4.1, scene); wall(0xf0e4d4, 0.25, 3, 8, -4.1, 1.5, 0, scene); kit.box(0xb98b5e, 8, 0.2, 0.3, 0, 0.1, -3.95, scene);
    kit.box(0x9fd3ff, 0.1, 1.2, 1.8, -3.95, 1.8, -0.5, scene); kit.box(0xffffff, 0.14, 0.08, 1.9, -3.93, 1.8, -0.5, scene);
    const glow = new THREE.SpotLight(0xffd59a, 25, 10, 0.6, 0.6); glow.position.set(-3.8, 2.4, -0.5); glow.target.position.set(0, 0, 0.5); scene.add(glow, glow.target);
    return;
  }
  if (k === 'varanda') {
    sky(0x1d2347, 0x9fb2ff, 0.9); scene.add(new THREE.AmbientLight(0x8090ff, 0.4)); floorTiles(kit, scene, 0x8c6a4f, 0x7b5c44);
    for (let i = -3.8; i <= 3.8; i += 0.6) { kit.box(0xd9c2a3, 0.08, 0.9, 0.08, i, 0.45, 3.95, scene); kit.box(0xd9c2a3, 0.08, 0.9, 0.08, 3.95, 0.45, i, scene); }
    kit.box(0xd9c2a3, 8, 0.08, 0.1, 0, 0.9, 3.95, scene); kit.box(0xd9c2a3, 0.1, 0.08, 8, 3.95, 0.9, 0, scene); wall(0x3a2f5a, 8, 3, 0.25, 0, 1.5, -4.1, scene);
    const moon = new THREE.Mesh(kit.geo('moon', () => new THREE.SphereGeometry(0.6, 24, 16)), kit.own(new THREE.MeshStandardMaterial({ color: 0xfff6d0, emissive: 0xfff0b0, emissiveIntensity: 1 }))); moon.position.set(-2, 5.5, -6); scene.add(moon);
    const moonLight = new THREE.PointLight(0xfff0c0, 8, 12); moonLight.position.set(0.6, 1.4, 0.6); scene.add(moonLight);
    const starGeo = kit.geo('star', () => new THREE.SphereGeometry(0.04, 6, 6)), starMat = kit.own(new THREE.MeshBasicMaterial({ color: 0xffffff }));
    for (let i = 0; i < 40; i++) { const st = new THREE.Mesh(starGeo, starMat); st.position.set(-7 + (i * 37 % 140) / 10, 4 + (i * 13 % 30) / 10, -6 - (i % 5)); scene.add(st); }
    return;
  }
  if (k === 'quintal') {
    sky(0xbfe6ff, 0xfff1c9, 2.4); floorTiles(kit, scene, 0x7cc46a, 0x72b862);
    for (let i = -3.8; i <= 3.8; i += 0.5) kit.box(0xf4f1ea, 0.12, 0.8, 0.06, i, 0.4, -4, scene);
    kit.box(0xf4f1ea, 8, 0.06, 0.06, 0, 0.7, -4, scene);
    kit.box(0xe6e1d6, 2.8, 0.35, 2.2, 2.2, 0.17, 1.5, scene); water(kit, scene, 2.5, 1.9, 2.2, 1.5);
    return;
  }
  if (k === 'mansao') {
    sky(0xa9e2ff, 0xfff1c9, 2.6); floorTiles(kit, scene, 0xe8d8bd, 0xdecaa9);
    wall(0xfafafa, 8, 3.2, 0.8, 0, 1.6, -3.5, scene); kit.box(0x34404f, 8.2, 0.2, 1.1, 0, 3.25, -3.5, scene);
    [-3, -1.8, 1.8, 3].forEach(x => kit.box(0x8fd6ff, 0.9, 1.4, 0.05, x, 1.7, -3.08, scene));
    kit.box(0x7a5236, 1.2, 2.1, 0.06, 0, 1.05, -3.08, scene); kit.box(0xf2c94c, 0.06, 0.06, 0.06, 0.4, 1.05, -3.04, scene);
    kit.box(0xf4f1ea, 4.0, 0.3, 2.8, 0, 0.15, -0.2, scene); water(kit, scene, 3.6, 2.4, 0, -0.2);
    const ring = new THREE.Mesh(kit.geo('ring', () => new THREE.TorusGeometry(0.3, 0.1, 10, 20)), kit.mat(0xff6b8a)); ring.rotation.x = Math.PI / 2; ring.position.set(-0.8, 0.34, 0.2); scene.add(ring);
    return;
  }
  sky(0xefe6da, 0xffd9a8, 1.8); floorTiles(kit, scene, 0xcfd6dc, 0xc3cbd2);
  wall(0xf7f3ee, 8, 3.4, 0.25, 0, 1.7, -4.1, scene); wall(0xece4da, 0.25, 3.4, 8, -4.1, 1.7, 0, scene);
  for (let i = 0; i < 8; i++) { kit.box(0xb98b5e, 1.2, 0.3, 0.34, -3.25, 0.15 + i * 0.3, -1.4 - i * 0.32, scene); if (i > 0) kit.box(0x6b4a33, 0.05, 0.8, 0.05, -2.65, 0.7 + i * 0.3, -1.4 - i * 0.32, scene); }
  kit.box(0x6b4a33, 0.07, 0.07, 2.5, -2.65, 2.15, -2.5, scene).rotation.x = -0.75;
  kit.box(0x7a5236, 1.6, 2.4, 0.1, 0, 1.2, 3.95, scene); kit.box(0x9fe4ff, 1.2, 1.6, 0.04, 0, 1.4, 3.9, scene);
}

import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { AvatarLook } from '@/lib/avatars';
import { avatarPalette, findPath, hairShape, JUMP_SPEED, RUN_SPEED, SCENES_3D, scenesFor, zoneAt, type Scene3D, type Zone3D, slide, stickSpeed, stepUp, surfaceAt, swimY, verticalStep, waterAt, WALK_SPEED, type P2, followStep, liveVisible, LIVE_SEND_MS, LIVE_STALE_MS, type LivePose } from '@/lib/room3d';
import { supabase } from '@/integrations/supabase/client';

type Avatar = { group: THREE.Group; armL: THREE.Object3D; armR: THREE.Object3D; legL: THREE.Object3D; legR: THREE.Object3D };

function mat(cache: Map<number, THREE.MeshStandardMaterial>, color: number) {
  let m = cache.get(color);
  if (!m) { m = new THREE.MeshStandardMaterial({ color, roughness: 0.8 }); cache.set(color, m); }
  return m;
}

function box(cache: Map<number, THREE.MeshStandardMaterial>, color: number, w: number, h: number, d: number, x: number, y: number, z: number, parent: THREE.Object3D) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(cache, color));
  mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh;
}

/** Articulated avatar: separate head, hair, torso, arms and legs, each pivoting from its joint. */
function buildAvatar(cache: Map<number, THREE.MeshStandardMaterial>, look: AvatarLook): Avatar {
  const p = avatarPalette(look);
  const g = new THREE.Group();
  const limb = (color: number, x: number, y: number, len: number, w: number) => {
    const pivot = new THREE.Group(); pivot.position.set(x, y, 0); g.add(pivot);
    box(cache, color, w, len, w, 0, -len / 2, 0, pivot); return pivot;
  };
  const legL = limb(p.pants, -0.12, 0.55, 0.55, 0.18), legR = limb(p.pants, 0.12, 0.55, 0.55, 0.18);
  box(cache, p.shirt, 0.5, 0.55, 0.3, 0, 0.82, 0, g);
  const armL = limb(p.shirt, -0.33, 1.05, 0.5, 0.14), armR = limb(p.shirt, 0.33, 1.05, 0.5, 0.14);
  box(cache, p.skin, 0.12, 0.1, 0.12, 0, 0.48, 0, armL); box(cache, p.skin, 0.12, 0.1, 0.12, 0, 0.48, 0, armR);
  [armL, armR].forEach(a => { const hand = a.children[1]; if (hand) hand.position.y = -0.53; });
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 20, 16), mat(cache, p.skin)); head.position.y = 1.38; head.castShadow = true; g.add(head);
  const [hw, hh, hd] = hairShape(look);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.27, 20, 16, 0, Math.PI * 2, 0, Math.PI / 2), mat(cache, p.hair));
  hair.scale.set(hw, hh, hd); hair.position.set(0, 1.4, -0.02); g.add(hair);
  if (look.hair === 'long' || look.hair === 'wavy') box(cache, p.hair, 0.5, 0.45, 0.12, 0, 1.2, -0.2, g);
  if (look.hair === 'bun') { const bun = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), mat(cache, p.hair)); bun.position.set(0, 1.62, -0.15); g.add(bun); }
  const eye = mat(cache, 0x1f1b24);
  [-0.09, 0.09].forEach(x => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), eye); e.position.set(x, 1.4, 0.24); g.add(e); });
  return { group: g, armL, armR, legL, legR };
}

type Cache = Map<number, THREE.MeshStandardMaterial>;
function floorTiles(cache: Cache, scene: THREE.Scene, a: number, b: number) {
  for (let i = 0; i < 8; i++) { const m = box(cache, i % 2 ? a : b, 1, 0.2, 8, -3.5 + i, -0.1, 0, scene); m.castShadow = false; }
}
function water(scene: THREE.Scene, w: number, d: number, x: number, z: number) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, d), new THREE.MeshStandardMaterial({ color: 0x3fc4e8, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.85 }));
  m.position.set(x, 0.28, z); scene.add(m);
}
function sphere(cache: Cache, color: number, r: number, x: number, y: number, z: number, scene: THREE.Object3D) {
  const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mat(cache, color)); m.position.set(x, y, z); m.castShadow = true; scene.add(m); return m;
}

/** Builds only the active area. Geometry mirrors the solids in SCENES_3D. */
function buildScene(k: Scene3D, scene: THREE.Scene, cache: Cache, sun: THREE.DirectionalLight, lampLight: THREE.PointLight): { shade: THREE.Mesh<THREE.ConeGeometry, THREE.MeshStandardMaterial> | null } {
  const sky = (c: number, sunC: number, sunI: number) => { scene.background = new THREE.Color(c); sun.color.setHex(sunC); sun.intensity = sunI; };
  if (k === 'quarto') {
    sky(0xf4e6d4, 0xffc98a, 2.2); scene.add(lampLight);
    floorTiles(cache, scene, 0xe2c49a, 0xd9b88a);
    box(cache, 0xf7efe4, 8, 3, 0.25, 0, 1.5, -4.1, scene); box(cache, 0xf0e4d4, 0.25, 3, 8, -4.1, 1.5, 0, scene);
    box(cache, 0xb98b5e, 8, 0.2, 0.3, 0, 0.1, -3.95, scene);
    box(cache, 0x9fd3ff, 0.1, 1.2, 1.8, -3.95, 1.8, -0.5, scene); box(cache, 0xffffff, 0.14, 0.08, 1.9, -3.93, 1.8, -0.5, scene);
    const glow = new THREE.SpotLight(0xffd59a, 25, 10, 0.6, 0.6); glow.position.set(-3.8, 2.4, -0.5); glow.target.position.set(0, 0, 0.5); scene.add(glow, glow.target);
    const rug = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 0.04, 40), mat(cache, 0xe9a48a)); rug.position.set(0.4, 0.02, 0.6); rug.receiveShadow = true; scene.add(rug);
    const sofa = new THREE.Group(); sofa.position.set(0.4, 0, -2.6); scene.add(sofa);
    box(cache, 0xc0603e, 2.6, 0.45, 1, 0, 0.32, 0, sofa); box(cache, 0xb2553a, 2.6, 0.8, 0.3, 0, 0.75, -0.4, sofa);
    box(cache, 0xb2553a, 0.3, 0.65, 1, -1.3, 0.45, 0, sofa); box(cache, 0xb2553a, 0.3, 0.65, 1, 1.3, 0.45, 0, sofa);
    box(cache, 0xd47452, 1.1, 0.14, 0.85, -0.58, 0.6, 0.05, sofa); box(cache, 0xd47452, 1.1, 0.14, 0.85, 0.58, 0.6, 0.05, sofa);
    box(cache, 0x5b4636, 0.08, 1.9, 0.08, 3, 0.95, -3, scene);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.4, 20, 1, true), new THREE.MeshStandardMaterial({ color: 0xfff0d0, emissive: 0xffb057, emissiveIntensity: 0.6, side: THREE.DoubleSide })); shade.position.set(3, 2.05, -3); scene.add(shade);
    box(cache, 0xb5653a, 0.5, 0.5, 0.5, -3.2, 0.25, -3.2, scene); sphere(cache, 0x4f9a5a, 0.55, -3.2, 0.95, -3.2, scene);
    // Bed with pillows and blanket, desk with laptop.
    box(cache, 0x8a6244, 1.8, 0.3, 2.7, -2.95, 0.15, 1.95, scene); box(cache, 0xfaf3ea, 1.7, 0.25, 2.6, -2.95, 0.42, 1.95, scene);
    box(cache, 0xd98aa0, 1.72, 0.06, 1.5, -2.85, 0.56, 2.5, scene); box(cache, 0x8a6244, 0.2, 1.1, 2.7, -3.75, 0.55, 1.95, scene);
    box(cache, 0xffffff, 0.45, 0.15, 0.7, -3.4, 0.6, 1.4, scene); box(cache, 0xffffff, 0.45, 0.15, 0.7, -3.4, 0.6, 2.5, scene);
    box(cache, 0xa77b52, 1.3, 0.08, 1.6, 3.25, 0.78, 2, scene); [[2.7, 1.3], [3.8, 1.3], [2.7, 2.7], [3.8, 2.7]].forEach(([x, z]) => box(cache, 0x6b4a33, 0.08, 0.76, 0.08, x!, 0.38, z!, scene));
    box(cache, 0x2b2f3a, 0.5, 0.03, 0.4, 3.2, 0.84, 2, scene); box(cache, 0x7fb3ff, 0.03, 0.35, 0.45, 3.42, 1.0, 2, scene);
    return { shade };
  }
  if (k === 'varanda') {
    sky(0x1d2347, 0x9fb2ff, 0.9); scene.add(new THREE.AmbientLight(0x8090ff, 0.4));
    floorTiles(cache, scene, 0x8c6a4f, 0x7b5c44);
    for (let i = -3.8; i <= 3.8; i += 0.6) { box(cache, 0xd9c2a3, 0.08, 0.9, 0.08, i, 0.45, 3.95, scene); box(cache, 0xd9c2a3, 0.08, 0.9, 0.08, 3.95, 0.45, i, scene); }
    box(cache, 0xd9c2a3, 8, 0.08, 0.1, 0, 0.9, 3.95, scene); box(cache, 0xd9c2a3, 0.1, 0.08, 8, 3.95, 0.9, 0, scene);
    box(cache, 0x3a2f5a, 8, 3, 0.25, 0, 1.5, -4.1, scene);
    const moon = new THREE.Mesh(new THREE.SphereGeometry(0.6, 24, 16), new THREE.MeshStandardMaterial({ color: 0xfff6d0, emissive: 0xfff0b0, emissiveIntensity: 1 })); moon.position.set(-2, 5.5, -6); scene.add(moon);
    const moonLight = new THREE.PointLight(0xfff0c0, 8, 12); moonLight.position.set(0.6, 1.4, 0.6); scene.add(moonLight);
    for (let i = 0; i < 40; i++) { const st = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffffff })); st.position.set(-7 + (i * 37 % 140) / 10, 4 + (i * 13 % 30) / 10, -6 - (i % 5)); scene.add(st); }
    // Hammock between two posts, telescope, moon table with candles, garden.
    box(cache, 0x6b4a33, 0.15, 1.6, 0.15, -3.3, 0.8, -2.8, scene); box(cache, 0x6b4a33, 0.15, 1.6, 0.15, -0.9, 0.8, -2.8, scene);
    box(cache, 0xe8a85a, 2.3, 0.12, 0.8, -2.1, 0.62, -2.8, scene); box(cache, 0xd46a5a, 2.3, 0.04, 0.82, -2.1, 0.7, -2.8, scene);
    box(cache, 0x444a66, 0.08, 1.2, 0.08, 2.75, 0.6, -2.55, scene); const tube = box(cache, 0xc0c7e0, 0.18, 0.18, 0.9, 2.75, 1.3, -2.55, scene); tube.rotation.x = -0.6;
    const table = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.06, 24), mat(cache, 0xf2ead8)); table.position.set(0.6, 0.74, 0.6); scene.add(table); box(cache, 0x8c7a66, 0.08, 0.72, 0.08, 0.6, 0.36, 0.6, scene);
    box(cache, 0xfff0c0, 0.06, 0.16, 0.06, 0.45, 0.85, 0.55, scene); box(cache, 0xfff0c0, 0.06, 0.16, 0.06, 0.75, 0.85, 0.7, scene);
    box(cache, 0x6b4a33, 1.3, 0.45, 1.5, -3.25, 0.22, 3.15, scene); [[-3.5, 2.8], [-3.0, 3.3], [-3.4, 3.5]].forEach(([x, z], i) => sphere(cache, [0x5fae6a, 0xe86a8a, 0xf2c94c][i]!, 0.25, x!, 0.6, z!, scene));
    return { shade: null };
  }
  if (k === 'quintal') {
    sky(0xbfe6ff, 0xfff1c9, 2.4);
    floorTiles(cache, scene, 0x7cc46a, 0x72b862);
    for (let i = -3.8; i <= 3.8; i += 0.5) box(cache, 0xf4f1ea, 0.12, 0.8, 0.06, i, 0.4, -4, scene);
    box(cache, 0xf4f1ea, 8, 0.06, 0.06, 0, 0.7, -4, scene);
    box(cache, 0x3a3a3a, 1.1, 0.8, 0.7, -3.1, 0.4, -3.2, scene); box(cache, 0x777777, 1.0, 0.05, 0.6, -3.1, 0.82, -3.2, scene); box(cache, 0xe85d3a, 0.8, 0.04, 0.4, -3.1, 0.86, -3.2, scene);
    box(cache, 0x8a6244, 0.1, 2, 0.1, -0.7, 1, -3.05, scene); box(cache, 0x8a6244, 0.1, 2, 0.1, 0.5, 1, -3.05, scene); box(cache, 0x8a6244, 1.3, 0.1, 0.1, -0.1, 2, -3.05, scene);
    box(cache, 0xe8a85a, 0.7, 0.06, 0.35, -0.1, 0.55, -2.5, scene); box(cache, 0x555555, 0.02, 1.4, 0.02, -0.35, 1.3, -2.8, scene); box(cache, 0x555555, 0.02, 1.4, 0.02, 0.15, 1.3, -2.8, scene);
    box(cache, 0xe6e1d6, 2.8, 0.35, 2.2, 2.2, 0.17, 1.5, scene); water(scene, 2.5, 1.9, 2.2, 1.5);
    box(cache, 0xd98a5a, 1.0, 0.9, 1.0, 3.15, 0.45, -3.15, scene); const roof = new THREE.Mesh(new THREE.ConeGeometry(0.85, 0.5, 4), mat(cache, 0xb0503a)); roof.position.set(3.15, 1.15, -3.15); roof.rotation.y = Math.PI / 4; scene.add(roof);
    box(cache, 0x2b2f3a, 0.4, 0.5, 0.05, 3.15, 0.3, -2.64, scene);
    sphere(cache, 0x4f9a5a, 0.8, -3.2, 1.5, 2.8, scene); box(cache, 0x6b4a33, 0.2, 1.2, 0.2, -3.2, 0.6, 2.8, scene);
    return { shade: null };
  }
  if (k === 'mansao') {
    sky(0xa9e2ff, 0xfff1c9, 2.6);
    floorTiles(cache, scene, 0xe8d8bd, 0xdecaa9);
    box(cache, 0xfafafa, 8, 3.2, 0.8, 0, 1.6, -3.5, scene); box(cache, 0x34404f, 8.2, 0.2, 1.1, 0, 3.25, -3.5, scene);
    [-3, -1.8, 1.8, 3].forEach(x => box(cache, 0x8fd6ff, 0.9, 1.4, 0.05, x, 1.7, -3.08, scene));
    box(cache, 0x7a5236, 1.2, 2.1, 0.06, 0, 1.05, -3.08, scene); box(cache, 0xf2c94c, 0.06, 0.06, 0.06, 0.4, 1.05, -3.04, scene);
    box(cache, 0xf4f1ea, 4.0, 0.3, 2.8, 0, 0.15, -0.2, scene); water(scene, 3.6, 2.4, 0, -0.2);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.1, 10, 20), mat(cache, 0xff6b8a)); ring.rotation.x = Math.PI / 2; ring.position.set(-0.8, 0.34, 0.2); scene.add(ring);
    [0.1, 2.5].forEach(z => { box(cache, 0xffffff, 0.7, 0.12, 1.8, -3.35, 0.4, z, scene); box(cache, 0xffffff, 0.7, 0.5, 0.12, -3.35, 0.6, z - 0.85, scene); box(cache, 0x6b6b6b, 0.6, 0.35, 0.08, -3.35, 0.17, z, scene); });
    const pole = box(cache, 0xdddddd, 0.06, 2.2, 0.06, -3.6, 1.1, 1.3, scene); pole.castShadow = false;
    const umb = new THREE.Mesh(new THREE.ConeGeometry(1.1, 0.4, 16), mat(cache, 0xf28c5a)); umb.position.set(-3.6, 2.3, 1.3); scene.add(umb);
    box(cache, 0x8a6244, 0.8, 1.1, 2.6, 3.5, 0.55, 1.7, scene); box(cache, 0xf2ead8, 0.9, 0.06, 2.7, 3.5, 1.12, 1.7, scene);
    box(cache, 0xff8fb0, 0.1, 0.2, 0.1, 3.3, 1.25, 1.2, scene); box(cache, 0xffd36b, 0.1, 0.2, 0.1, 3.3, 1.25, 2.1, scene);
    return { shade: null };
  }
  // Inside the mansion: big living room with TV, stairs and kitchen island.
  sky(0xefe6da, 0xffd9a8, 1.8); scene.add(lampLight); lampLight.position.set(0, 2.6, -1.2);
  floorTiles(cache, scene, 0xcfd6dc, 0xc3cbd2);
  box(cache, 0xf7f3ee, 8, 3.4, 0.25, 0, 1.7, -4.1, scene); box(cache, 0xece4da, 0.25, 3.4, 8, -4.1, 1.7, 0, scene);
  box(cache, 0x6b7a8f, 4.1, 0.45, 0.9, 0, 0.32, -3.0, scene); box(cache, 0x5b687b, 4.1, 0.85, 0.3, 0, 0.75, -3.55, scene);
  [-1.4, 0, 1.4].forEach(x => box(cache, 0x8091a8, 1.25, 0.14, 0.75, x, 0.6, -2.95, scene));
  const rug = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.03, 2.4), mat(cache, 0xe9d7b8)); rug.position.set(0, 0.02, -1.2); scene.add(rug);
  box(cache, 0x3a2f28, 1.6, 0.42, 0.7, 0, 0.22, -1.25, scene); sphere(cache, 0xf2c94c, 0.12, 0.3, 0.55, -1.25, scene);
  box(cache, 0x2b2f3a, 0.5, 0.6, 4.6, 3.6, 0.3, 0, scene); box(cache, 0x111318, 0.08, 1.3, 2.6, 3.4, 1.4, 0, scene); box(cache, 0x3a6fb0, 0.02, 1.15, 2.45, 3.35, 1.4, 0, scene);
  for (let i = 0; i < 8; i++) { box(cache, 0xb98b5e, 1.2, 0.3, 0.34, -3.25, 0.15 + i * 0.3, -1.4 - i * 0.32, scene); if (i > 0) box(cache, 0x6b4a33, 0.05, 0.8, 0.05, -2.65, 0.7 + i * 0.3, -1.4 - i * 0.32, scene); }
  const rail = box(cache, 0x6b4a33, 0.07, 0.07, 2.5, -2.65, 2.15, -2.5, scene); rail.rotation.x = -0.75;
  box(cache, 0xfafafa, 1.0, 0.9, 1.5, -3.35, 0.45, 1.8, scene); box(cache, 0x2f2f2f, 1.1, 0.06, 1.6, -3.35, 0.92, 1.8, scene);
  box(cache, 0x7a5236, 1.6, 2.4, 0.1, 0, 1.2, 3.95, scene); box(cache, 0x9fe4ff, 1.2, 1.6, 0.04, 0, 1.4, 3.9, scene);
  box(cache, 0xb5653a, 0.5, 0.5, 0.5, 2.8, 0.25, 3.3, scene); sphere(cache, 0x4f9a5a, 0.5, 2.8, 0.9, 3.3, scene);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.35, 20, 1, true), new THREE.MeshStandardMaterial({ color: 0xfff0d0, emissive: 0xffb057, emissiveIntensity: 0.6, side: THREE.DoubleSide })); shade.position.set(0, 2.9, -1.2); scene.add(shade);
  return { shade };
}

export default function Cantinho3D({ myLook, partnerLook, showPartner, owned, onFail, rel, meId, partnerName }: { myLook: AvatarLook; partnerLook: AvatarLook; showPartner: boolean; owned: string[]; onFail: () => void; rel?: string; meId?: string; partnerName?: string }) {
  const host = useRef<HTMLDivElement>(null);
  // Live sync: one private channel per couple; poses are broadcast only, never stored.
  const remote = useRef<LivePose | null>(null);
  const sendRef = useRef<(p: LivePose) => void>(() => {});
  const [partnerWhere, setPartnerWhere] = useState<Scene3D | null>(null);
  useEffect(() => {
    if (!rel || !meId || !showPartner) return;
    const ch = supabase.channel(`room3d:${rel}`, { config: { private: true, broadcast: { self: false } } });
    ch.on('broadcast', { event: 'pose' }, ({ payload }) => {
      const p = payload as LivePose & { id?: string }; if (p.id === meId) return;
      remote.current = { ...p, at: Date.now() };
      setPartnerWhere(w => w === p.scene ? w : p.scene);
    }).on('broadcast', { event: 'bye' }, () => { remote.current = null; setPartnerWhere(null); }).subscribe();
    let ready = true;
    sendRef.current = p => { if (ready) void ch.send({ type: 'broadcast', event: 'pose', payload: { ...p, id: meId } }); };
    const stale = setInterval(() => { if (remote.current && Date.now() - remote.current.at > LIVE_STALE_MS) { remote.current = null; setPartnerWhere(null); } }, 2000);
    return () => { ready = false; clearInterval(stale); void ch.send({ type: 'broadcast', event: 'bye', payload: {} }); sendRef.current = () => {}; void supabase.removeChannel(ch); };
  }, [rel, meId, showPartner]);
  const allowed = scenesFor(owned);
  const [scene3d, setScene3d] = useState<Scene3D>('quarto');
  const ownedRef = useRef(owned); ownedRef.current = owned;
  const goTo = useCallback((k: Scene3D) => { if (scenesFor(ownedRef.current).includes(k)) setScene3d(k); }, []);
  const stick = useRef({ x: 0, z: 0 });
  const recenter = useRef<() => void>(() => {});
  const jumpReq = useRef(false);
  const interactReq = useRef(false);
  const [near, setNear] = useState<Zone3D | null>(null);
  const [sitting, setSitting] = useState(false);
  const [swimming, setSwimming] = useState(false);
  const [lampOn, setLampOn] = useState(true);
  const [touch, setTouch] = useState(false);
  const [showStick, setShowStick] = useState(true);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  useEffect(() => { setTouch(window.matchMedia('(pointer: coarse)').matches); }, []);
  useEffect(() => {
    const el = host.current; if (!el) return;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true }); } catch { onFail(); return; }
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    el.appendChild(renderer.domElement);
    setNear(null); setSitting(false); setSwimming(false);
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0xf4e6d4);
    const cache = new Map<number, THREE.MeshStandardMaterial>();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
    let angle = Math.PI / 4, zoom = 6.2;

    scene.add(new THREE.HemisphereLight(0xfff4e0, 0x8a6a50, 1.1));
    const sun = new THREE.DirectionalLight(0xffc98a, 2.2); sun.position.set(-6, 9, 3); sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7 }); scene.add(sun);
    const lampLight = new THREE.PointLight(0xffb057, 6, 6); lampLight.position.set(3, 2.2, -3);
    const { shade } = buildScene(scene3d, scene, cache, sun, lampLight);
    const obs = SCENES_3D[scene3d].obstacles;

    const me = buildAvatar(cache, myLook); scene.add(me.group);
    let pos: P2 = { ...SCENES_3D[scene3d].spawn }, facing = Math.PI / 4 + 0.5, path: P2[] = [], phase = 0, speedNow = 0;
    let y = 0, vy = 0, squash = 0, seated = false, lying = false, swim = false, hop = 0, seatY = 0, standAt: P2 = pos, lamp = true, lastNear: string | null = null, acc = 0;
    const partner = showPartner ? buildAvatar(cache, partnerLook) : null;
    if (partner) { partner.group.position.set(pos.x + 1.1, 0, pos.z - 0.2); partner.group.rotation.y = Math.PI / 4 - 0.6; scene.add(partner.group); }
    me.group.rotation.order = 'YXZ'; if (partner) partner.group.rotation.order = 'YXZ';
    let pp = { x: pos.x + 1.1, z: pos.z - 0.2, y: 0, f: Math.PI / 4 - 0.6 }, pPhase = 0, lastSent = 0, lastKey = '';
    // Splash: a small reusable pool of droplets.
    const dropGeo = new THREE.SphereGeometry(0.05, 6, 5), dropMat = new THREE.MeshBasicMaterial({ color: 0xe8f8ff, transparent: true, opacity: 0.9 });
    const drops = Array.from({ length: 16 }, () => { const m = new THREE.Mesh(dropGeo, dropMat); m.visible = false; scene.add(m); return { m, vx: 0, vy: 0, vz: 0, life: 0 }; });
    const splash = (at: P2, power: number) => { if (reduce) return; drops.forEach((d, i) => { const a = (i / drops.length) * Math.PI * 2; d.m.position.set(at.x, 0.3, at.z); d.vx = Math.cos(a) * (0.6 + Math.random()) * power; d.vz = Math.sin(a) * (0.6 + Math.random()) * power; d.vy = (2 + Math.random() * 2) * power; d.life = 0.8; d.m.visible = true; }); };
    const marker = new THREE.Mesh(new THREE.RingGeometry(0.15, 0.22, 24), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 }));
    marker.rotation.x = -Math.PI / 2; marker.visible = false; scene.add(marker);

    const focus = new THREE.Vector3(pos.x, 0.6, pos.z);
    const placeCamera = () => { camera.position.set(focus.x + Math.sin(angle) * 14, 11, focus.z + Math.cos(angle) * 14); camera.lookAt(focus); };
    const resize = () => {
      const w = el.clientWidth, h = el.clientHeight; renderer.setSize(w, h);
      const a = w / h; camera.left = -zoom * a; camera.right = zoom * a; camera.top = zoom; camera.bottom = -zoom; camera.updateProjectionMatrix();
    };
    resize(); placeCamera();
    const ro = new ResizeObserver(resize); ro.observe(el);
    recenter.current = () => { angle = Math.PI / 4; zoom = 6.2; resize(); };

    // Gestures on the canvas: tap = walk there, one-finger drag = rotate, two-finger pinch = zoom.
    const pointers = new Map<number, { x: number; y: number; sx: number; sy: number }>();
    let pinch = 0;
    const ray = new THREE.Raycaster(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
    const down = (e: PointerEvent) => { renderer.domElement.setPointerCapture(e.pointerId); pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY }); if (pointers.size === 2) { const [a, b] = [...pointers.values()]; pinch = Math.hypot(a!.x - b!.x, a!.y - b!.y); } };
    const move = (e: PointerEvent) => {
      const pt = pointers.get(e.pointerId); if (!pt) return;
      if (pointers.size === 1) { angle -= (e.clientX - pt.x) * 0.008; angle = Math.max(-0.2, Math.min(Math.PI / 2 + 0.2, angle)); }
      pt.x = e.clientX; pt.y = e.clientY;
      if (pointers.size === 2) { const [a, b] = [...pointers.values()]; const d = Math.hypot(a!.x - b!.x, a!.y - b!.y); if (pinch) { zoom = Math.max(3, Math.min(9, zoom * pinch / d)); resize(); } pinch = d; }
    };
    const up = (e: PointerEvent) => {
      const pt = pointers.get(e.pointerId); pointers.delete(e.pointerId); if (pointers.size < 2) pinch = 0;
      if (!pt || e.type === 'pointercancel' || Math.hypot(e.clientX - pt.sx, e.clientY - pt.sy) > 8) return;
      const r = renderer.domElement.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
      if (ray.ray.intersectPlane(ground, hit)) { path = findPath(pos, { x: hit.x, z: hit.z }, obs); const last = path[path.length - 1]; if (last) { marker.position.set(last.x, 0.03, last.z); marker.visible = true; } }
    };
    const wheel = (e: WheelEvent) => { e.preventDefault(); zoom = Math.max(3, Math.min(9, zoom * (e.deltaY > 0 ? 1.1 : 0.9))); resize(); };
    const cv = renderer.domElement; cv.style.touchAction = 'none';
    cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('wheel', wheel, { passive: false });

    // Keyboard: WASD / arrows, Shift to run. Keys are released when the tab loses focus.
    const keys = new Set<string>();
    const kd = (e: KeyboardEvent) => { const k = e.key.toLowerCase(); if (k === ' ') { e.preventDefault(); jumpReq.current = true; return; } if (k === 'e') { interactReq.current = true; return; } if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift'].includes(k)) { if (k.startsWith('arrow')) e.preventDefault(); keys.add(k); } };
    const ku = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());
    const blur = () => { keys.clear(); stick.current = { x: 0, z: 0 }; };
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku); window.addEventListener('blur', blur);

    const clock = new THREE.Clock(); let raf = 0; const GRAV_DROP = 9;
    const tick = () => {
      const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
      // Direct input in camera space (joystick or keys) cancels any tap path.
      let ix = stick.current.x, iz = stick.current.z;
      if (keys.has('a') || keys.has('arrowleft')) ix -= 1; if (keys.has('d') || keys.has('arrowright')) ix += 1;
      if (keys.has('w') || keys.has('arrowup')) iz -= 1; if (keys.has('s') || keys.has('arrowdown')) iz += 1;
      const mag = Math.min(1, Math.hypot(ix, iz));
      let speed = 0, running = false, dir = { x: 0, z: 0 };
      if (mag > 0.15) {
        path = []; marker.visible = false;
        const keyRun = keys.has('shift') && (keys.size > 1);
        ({ speed, running } = keyRun ? { speed: RUN_SPEED, running: true } : stickSpeed(stick.current.x || stick.current.z ? mag : 0.5));
        const c = Math.cos(angle), s = Math.sin(angle);
        dir = { x: (ix * c + iz * s) / mag, z: (-ix * s + iz * c) / mag };
      } else if (path.length) {
        const next = path[0]!; const dx = next.x - pos.x, dz = next.z - pos.z, d = Math.hypot(dx, dz);
        if (d < 0.08) { path.shift(); if (!path.length) marker.visible = false; }
        else { speed = path.length > 6 ? RUN_SPEED : WALK_SPEED; running = speed === RUN_SPEED; dir = { x: dx / d, z: dz / d }; }
      }
      // Sitting: any movement stands up; jump also stands up.
      const standUp = () => { seated = false; lying = false; setSitting(false); pos = standAt; y = surfaceAt(standAt, 5, obs)?.h ?? 0; vy = 0; };
      if (seated && (speed || jumpReq.current)) standUp();
      const nf = seated ? null : zoneAt(scene3d, pos);
      if (interactReq.current) {
        interactReq.current = false;
        if (seated) standUp();
        else if (nf?.action === 'sit' && nf.seat && y < 0.05) { standAt = pos; seated = true; setSitting(true); path = []; marker.visible = false; pos = { ...nf.seat }; seatY = (surfaceAt(pos, 5, obs)?.h ?? 0.45) - 0.45; facing = Math.abs(nf.seat.z) > Math.abs(nf.seat.x) ? (nf.seat.z < 0 ? 0 : Math.PI) : (nf.seat.x < 0 ? Math.PI / 2 : -Math.PI / 2); vy = 0; }
        else if (nf?.action === 'lie' && nf.seat && vy === 0) { standAt = pos; seated = true; lying = true; setSitting(true); path = []; marker.visible = false; pos = { ...nf.seat }; seatY = (surfaceAt(pos, 5, obs)?.h ?? 0.5) + 0.15; facing = nf.facing ?? 0; }
        else if (nf?.action === 'lamp' && shade) { lamp = !lamp; setLampOn(lamp); lampLight.intensity = lamp ? 6 : 0; shade.material.emissiveIntensity = lamp ? 0.6 : 0; }
        else if (nf?.action === 'door_in') goTo('mansao_dentro');
        else if (nf?.action === 'door_out') goTo('mansao');
      }
      if ((nf?.key ?? null) !== lastNear) { lastNear = nf?.key ?? null; setNear(nf); }
      if (jumpReq.current && swim) { jumpReq.current = false; hop = 1; splash(pos, 0.6); }
      if (jumpReq.current) { jumpReq.current = false; const s0 = surfaceAt(pos, y, obs); if (!seated && Math.abs(y - (s0 ? s0.h : 0)) < 0.03 && vy === 0) vy = JUMP_SPEED; }
      // Fixed-step vertical physics; less horizontal control in the air.
      const pool = seated ? null : waterAt(pos, obs);
      if (!seated && !swim) { acc += dt; while (acc >= 1 / 120) { const v0 = vy; const st = verticalStep(pos, y, vy, 1 / 120, obs); if (st.bounced || (st.landed && v0 < -4)) squash = 1; y = st.y; vy = st.vy; acc -= 1 / 120; if (pool && vy === 0 && y <= pool.h) { swim = true; setSwimming(true); splash(pos, Math.min(1.6, Math.max(0.5, -v0 / 4))); break; } } }
      if (swim && !pool) { swim = false; setSwimming(false); y = surfaceAt(pos, 0.3, obs)?.h ?? 0; vy = 0; acc = 0; }
      if (swim && pool) { y += (swimY(pool) - y) * Math.min(1, dt * 5); hop = Math.max(0, hop - dt * 2.5); speed *= 0.55; running = false; }
      if (!seated && !swim && vy === 0) y = stepUp(pos, y, obs);
      drops.forEach(d => { if (d.life <= 0) return; d.life -= dt; d.vy -= GRAV_DROP * dt; d.m.position.x += d.vx * dt; d.m.position.y += d.vy * dt; d.m.position.z += d.vz * dt; if (d.life <= 0 || d.m.position.y < 0.2) { d.life = 0; d.m.visible = false; } });
      squash = Math.max(0, squash - dt * 4);
      if (vy !== 0 || y > 0.05) speed *= vy !== 0 ? 0.8 : 1;
      if (speed) {
        const before = pos; pos = slide(pos, dir.x * speed * dt, dir.z * speed * dt, y, obs);
        if (pos === before && path.length) { path = []; marker.visible = false; }
        const target = Math.atan2(dir.x, dir.z); let diff = target - facing; diff = Math.atan2(Math.sin(diff), Math.cos(diff)); facing += diff * Math.min(1, dt * 12);
      }
      speedNow += (speed - speedNow) * Math.min(1, dt * 10);
      // Walk vs run: different cadence and swing amplitude.
      phase += dt * (running ? 13 : 8) * (speedNow > 0.05 ? 1 : 0);
      const swing = reduce ? 0 : Math.min(1, speedNow / WALK_SPEED) * (running ? 0.9 : 0.55);
      me.legL.rotation.x = Math.sin(phase) * swing; me.legR.rotation.x = -Math.sin(phase) * swing;
      me.armL.rotation.x = -Math.sin(phase) * swing * 0.9 + (speedNow < 0.05 && !reduce ? Math.sin(t * 2) * 0.08 : 0); me.armR.rotation.x = Math.sin(phase) * swing * 0.9;
      const air = vy !== 0;
      if (air) { me.armL.rotation.x = me.armR.rotation.x = -2.6; me.legL.rotation.x = 0.3; me.legR.rotation.x = -0.3; }
      if (seated && !lying) { me.legL.rotation.x = me.legR.rotation.x = -1.45; me.armL.rotation.x = me.armR.rotation.x = -0.35; }
      if (lying) { me.legL.rotation.x = me.legR.rotation.x = 0; me.armL.rotation.x = 0.15; me.armR.rotation.x = -2.9 + (reduce ? 0 : Math.sin(t * 1.2) * 0.05); }
      if (swim) { const k = reduce ? 0 : t * (speedNow > 0.1 ? 6 : 2.5); me.armL.rotation.x = -2.0 + Math.sin(k) * 0.7; me.armR.rotation.x = -2.0 + Math.sin(k + Math.PI) * 0.7; me.legL.rotation.x = Math.sin(k * 1.6) * 0.35; me.legR.rotation.x = -Math.sin(k * 1.6) * 0.35; }
      const bob = swim ? (reduce ? 0 : Math.sin(t * 2.5) * 0.04) + Math.sin(hop * Math.PI) * 0.35 : seated || air || reduce ? 0 : Math.abs(Math.sin(phase)) * (running ? 0.08 : 0.03);
      // Lying: body flat on its back, head toward the zone's facing; pos is the body centre.
      const lx = lying ? Math.sin(facing) * 0.7 : 0, lz = lying ? Math.cos(facing) * 0.7 : 0;
      me.group.position.set(pos.x + lx, (seated ? seatY : y) + bob, pos.z + lz); me.group.rotation.y = facing; me.group.rotation.x = lying ? -Math.PI / 2 : swim && speedNow > 0.1 ? 0.35 : 0;
      me.group.scale.set(1 + squash * 0.12, 1 - squash * 0.18, 1 + squash * 0.12);
      // Send my pose ~10x/s while it changes, plus a 1s heartbeat; follow the partner's latest pose.
      const now = Date.now(), st: LivePose['st'] = lying ? 'lie' : seated ? 'sit' : swim ? 'swim' : 'stand';
      const mine: LivePose = { scene: scene3d, x: +(seated ? pos.x + lx : pos.x).toFixed(2), z: +(seated ? pos.z + lz : pos.z).toFixed(2), y: +(seated ? seatY : y).toFixed(2), f: +facing.toFixed(2), s: +speedNow.toFixed(2), st, at: now };
      const key = `${mine.scene}${mine.x}${mine.z}${mine.y}${mine.f}${st}`;
      if (now - lastSent > (key !== lastKey ? LIVE_SEND_MS : 1000)) { lastSent = now; lastKey = key; sendRef.current(mine); }
      if (partner) {
        const rp = remote.current;
        if (rp) {
          partner.group.visible = liveVisible(rp, scene3d, now);
          pp = followStep(pp, rp, dt);
          const sw = reduce ? 0 : Math.min(1, rp.s / WALK_SPEED) * 0.6; pPhase += dt * 8 * (rp.s > 0.05 ? 1 : 0);
          partner.legL.rotation.x = Math.sin(pPhase) * sw; partner.legR.rotation.x = -Math.sin(pPhase) * sw; partner.armL.rotation.x = -Math.sin(pPhase) * sw; partner.armR.rotation.x = Math.sin(pPhase) * sw;
          if (rp.st === 'sit') { partner.legL.rotation.x = partner.legR.rotation.x = -1.45; partner.armL.rotation.x = partner.armR.rotation.x = -0.35; }
          if (rp.st === 'lie') { partner.legL.rotation.x = partner.legR.rotation.x = 0; partner.armR.rotation.x = -2.9; }
          if (rp.st === 'swim') { const k = reduce ? 0 : t * 4; partner.armL.rotation.x = -2 + Math.sin(k) * 0.7; partner.armR.rotation.x = -2 + Math.sin(k + Math.PI) * 0.7; }
          partner.group.position.set(pp.x, pp.y + (rp.st === 'swim' && !reduce ? Math.sin(t * 2.5) * 0.04 : 0), pp.z); partner.group.rotation.y = pp.f; partner.group.rotation.x = rp.st === 'lie' ? -Math.PI / 2 : 0;
        } else if (!reduce) { partner.group.visible = true; const s2 = Math.sin(t * 2 + 1); partner.armL.rotation.x = s2 * 0.1; partner.armR.rotation.x = -s2 * 0.1; }
      }
      if (marker.visible && !reduce) marker.scale.setScalar(1 + Math.sin(t * 6) * 0.15);
      focus.lerp(new THREE.Vector3(pos.x * 0.6, 0.6, pos.z * 0.6), reduce ? 1 : Math.min(1, dt * 4)); placeCamera();
      renderer.render(scene, camera); raf = requestAnimationFrame(tick);
    };
    tick();
    const onVis = () => { cancelAnimationFrame(raf); blur(); if (!document.hidden) { clock.getDelta(); tick(); } };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); window.removeEventListener('blur', blur);
      scene.traverse(o => { if (o instanceof THREE.Mesh) o.geometry.dispose(); });
      const cached = new Set<THREE.Material>(cache.values()); scene.traverse(o => { if (o instanceof THREE.Mesh && !cached.has(o.material as THREE.Material)) (o.material as THREE.Material).dispose(); }); cache.forEach(m => m.dispose()); marker.material.dispose(); renderer.dispose(); cv.remove();
    };
  }, [myLook, partnerLook, showPartner, onFail, scene3d, goTo]);

  // Virtual joystick (own pointer, so it never fights the camera gestures).
  const base = useRef<HTMLDivElement>(null);
  const stickId = useRef<number | null>(null);
  const setFrom = (e: React.PointerEvent) => {
    const r = base.current?.getBoundingClientRect(); if (!r) return;
    const R = r.width / 2; let x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R; const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; }
    stick.current = { x, z: y }; setKnob({ x: x * R * 0.6, y: y * R * 0.6 });
  };
  const release = () => { stickId.current = null; stick.current = { x: 0, z: 0 }; setKnob({ x: 0, y: 0 }); };
  const locked = (Object.keys(SCENES_3D) as Scene3D[]).filter(k => k !== 'mansao_dentro' && !allowed.includes(k));
  return <div className="cantinho-3d-wrap">
    <div className="c3d-areas" role="tablist" aria-label="Cômodos do Cantinho 3D">
      {(Object.keys(SCENES_3D) as Scene3D[]).filter(k => k !== 'mansao_dentro').map(k => {
        const on = scene3d === k || (k === 'mansao' && scene3d === 'mansao_dentro'); const lock = locked.includes(k);
        return <button key={k} type="button" role="tab" aria-selected={on} disabled={lock} onClick={() => goTo(k)} title={lock ? 'Comprem na lojinha do casal para liberar' : undefined}>{lock ? '🔒 ' : ''}{SCENES_3D[k].label}</button>;
      })}
    </div>
    <div ref={host} className="cantinho-3d" role="img" aria-label="Sala do casal em 3D. Toque no chão para andar, arraste para girar e use dois dedos para aproximar. No computador use W, A, S, D, Shift para correr, Espaço para pular e E para interagir." />
    <div className="c3d-tools">
      <button type="button" onClick={() => recenter.current()}>🎯 Recentralizar</button>
      {touch && <button type="button" onClick={() => { release(); setShowStick(v => !v); }}>{showStick ? '🙈 Ocultar controle' : '🕹️ Mostrar controle'}</button>}
    </div>
    <div className="c3d-actions">
      {showPartner && <span className="c3d-near" aria-live="polite">{partnerWhere ? (partnerWhere === scene3d || (partnerWhere === 'mansao_dentro' && scene3d === 'mansao_dentro') ? `💞 ${partnerName ?? 'Seu par'} está aqui com você, ao vivo` : `📍 ${partnerName ?? 'Seu par'} está em ${SCENES_3D[partnerWhere].label}`) : `💤 ${partnerName ?? 'Seu par'} não está no 3D agora`}</span>}
      {swimming && <span className="c3d-near">🏊 Nadando — ande até a borda para sair</span>}
      {near?.action === 'look' && !sitting && !swimming && <span className="c3d-near">{near.label}</span>}
      {(sitting || (near && near.action !== 'look')) && <button type="button" onClick={() => { interactReq.current = true; }}>
        {sitting ? '🧍 Levantar' : near?.action === 'lamp' ? (lampOn ? '💡 Apagar luminária' : '💡 Acender luminária') : near?.label}
      </button>}
      <button type="button" className="c3d-jump" onClick={() => { jumpReq.current = true; }} aria-label="Pular">⬆️ Pular</button>
    </div>
    {touch && showStick && <div ref={base} className="c3d-stick" aria-label="Controle de movimento"
      onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); stickId.current = e.pointerId; setFrom(e); }}
      onPointerMove={e => { if (stickId.current === e.pointerId) setFrom(e); }}
      onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}>
      <span style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }} />
    </div>}
  </div>;
}

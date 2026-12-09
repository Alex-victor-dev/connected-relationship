import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { AvatarLook } from '@/lib/avatars';
import { avatarPalette, hairShape } from '@/lib/room3d';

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

export default function Cantinho3D({ myLook, partnerLook, showPartner, onFail }: { myLook: AvatarLook; partnerLook: AvatarLook; showPartner: boolean; onFail: () => void }) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = host.current; if (!el) return;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true }); } catch { onFail(); return; }
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    el.appendChild(renderer.domElement);
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0xf4e6d4);
    const cache = new Map<number, THREE.MeshStandardMaterial>();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
    let angle = Math.PI / 4, zoom = 6.2;
    const placeCamera = () => { camera.position.set(Math.sin(angle) * 14, 11, Math.cos(angle) * 14); camera.lookAt(0, 0.6, 0); };

    scene.add(new THREE.HemisphereLight(0xfff4e0, 0x8a6a50, 1.1));
    const sun = new THREE.DirectionalLight(0xffc98a, 2.2); sun.position.set(-6, 9, 3); sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7 }); scene.add(sun);
    const lampLight = new THREE.PointLight(0xffb057, 6, 6); lampLight.position.set(3, 2.2, -3); scene.add(lampLight);

    // Room: light wood floor with planks, two cut walls, window with warm light.
    const floor = new THREE.Group(); scene.add(floor);
    for (let i = 0; i < 8; i++) { const m = box(cache, i % 2 ? 0xe2c49a : 0xd9b88a, 1, 0.2, 8, -3.5 + i, -0.1, 0, floor); m.castShadow = false; }
    box(cache, 0xf7efe4, 8, 3, 0.25, 0, 1.5, -4.1, scene);
    box(cache, 0xf0e4d4, 0.25, 3, 8, -4.1, 1.5, 0, scene);
    box(cache, 0xb98b5e, 8, 0.2, 0.3, 0, 0.1, -3.95, scene);
    box(cache, 0x9fd3ff, 0.1, 1.2, 1.8, -3.95, 1.8, -0.5, scene);
    box(cache, 0xffffff, 0.14, 0.08, 1.9, -3.93, 1.8, -0.5, scene);
    const glow = new THREE.SpotLight(0xffd59a, 25, 10, 0.6, 0.6); glow.position.set(-3.8, 2.4, -0.5); glow.target.position.set(0, 0, 0.5); scene.add(glow, glow.target);
    // Rug, terracotta two-seat sofa, lamp, plant.
    const rug = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 0.04, 40), mat(cache, 0xe9a48a)); rug.position.set(0.4, 0.02, 0.6); rug.receiveShadow = true; scene.add(rug);
    const sofa = new THREE.Group(); sofa.position.set(0.4, 0, -2.6); scene.add(sofa);
    box(cache, 0xc0603e, 2.6, 0.45, 1, 0, 0.32, 0, sofa); box(cache, 0xb2553a, 2.6, 0.8, 0.3, 0, 0.75, -0.4, sofa);
    box(cache, 0xb2553a, 0.3, 0.65, 1, -1.3, 0.45, 0, sofa); box(cache, 0xb2553a, 0.3, 0.65, 1, 1.3, 0.45, 0, sofa);
    box(cache, 0xd47452, 1.1, 0.14, 0.85, -0.58, 0.6, 0.05, sofa); box(cache, 0xd47452, 1.1, 0.14, 0.85, 0.58, 0.6, 0.05, sofa);
    box(cache, 0x5b4636, 0.08, 1.9, 0.08, 3, 0.95, -3, scene);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.4, 20, 1, true), new THREE.MeshStandardMaterial({ color: 0xfff0d0, emissive: 0xffb057, emissiveIntensity: 0.6, side: THREE.DoubleSide })); shade.position.set(3, 2.05, -3); scene.add(shade);
    box(cache, 0xb5653a, 0.5, 0.5, 0.5, -3.2, 0.25, -3.2, scene);
    const leaves = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 0), mat(cache, 0x4f9a5a)); leaves.position.set(-3.2, 0.95, -3.2); leaves.castShadow = true; scene.add(leaves);

    const me = buildAvatar(cache, myLook); me.group.position.set(-0.4, 0, 0.8); me.group.rotation.y = Math.PI / 4 + 0.5; scene.add(me.group);
    const partner = showPartner ? buildAvatar(cache, partnerLook) : null;
    if (partner) { partner.group.position.set(1.2, 0, 0.6); partner.group.rotation.y = Math.PI / 4 - 0.6; scene.add(partner.group); }

    const resize = () => {
      const w = el.clientWidth, h = el.clientHeight; renderer.setSize(w, h);
      const a = w / h; camera.left = -zoom * a; camera.right = zoom * a; camera.top = zoom; camera.bottom = -zoom; camera.updateProjectionMatrix();
    };
    resize(); placeCamera();
    const ro = new ResizeObserver(resize); ro.observe(el);

    // Drag to rotate the camera; never blocks page scroll in the vertical direction.
    let dragX: number | null = null;
    const down = (e: PointerEvent) => { dragX = e.clientX; };
    const move = (e: PointerEvent) => { if (dragX === null) return; angle -= (e.clientX - dragX) * 0.008; angle = Math.max(-0.2, Math.min(Math.PI / 2 + 0.2, angle)); dragX = e.clientX; placeCamera(); };
    const up = () => { dragX = null; };
    renderer.domElement.addEventListener('pointerdown', down); window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    renderer.domElement.style.touchAction = 'pan-y';

    const clock = new THREE.Clock(); let raf = 0;
    const tick = () => {
      const t = clock.getElapsedTime();
      [me, partner].forEach((a, i) => { if (!a) return; const s = reduce ? 0 : Math.sin(t * 2 + i); a.armL.rotation.x = s * 0.12; a.armR.rotation.x = -s * 0.12; a.group.position.y = reduce ? 0 : Math.abs(s) * 0.015; });
      renderer.render(scene, camera); raf = requestAnimationFrame(tick);
    };
    tick();
    const onVis = () => { cancelAnimationFrame(raf); if (!document.hidden) tick(); };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
      scene.traverse(o => { if (o instanceof THREE.Mesh) o.geometry.dispose(); });
      cache.forEach(m => m.dispose()); shade.material.dispose(); renderer.dispose(); renderer.domElement.remove();
    };
  }, [myLook, partnerLook, showPartner, onFail]);
  return <div ref={host} className="cantinho-3d" role="img" aria-label="Sala do casal em 3D com sofá, tapete, luminária, planta e janela. Arraste para girar." />;
}

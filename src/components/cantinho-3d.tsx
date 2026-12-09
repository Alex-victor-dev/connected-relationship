import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { AvatarLook } from '@/lib/avatars';
import { avatarPalette, findPath, hairShape, JUMP_SPEED, nearbyFurniture, RUN_SPEED, slide, stickSpeed, surfaceAt, verticalStep, WALK_SPEED, type P2 } from '@/lib/room3d';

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
  const stick = useRef({ x: 0, z: 0 });
  const recenter = useRef<() => void>(() => {});
  const jumpReq = useRef(false);
  const interactReq = useRef(false);
  const [near, setNear] = useState<'sofa' | 'lamp' | null>(null);
  const [sitting, setSitting] = useState(false);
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
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0xf4e6d4);
    const cache = new Map<number, THREE.MeshStandardMaterial>();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
    let angle = Math.PI / 4, zoom = 6.2;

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

    const me = buildAvatar(cache, myLook); scene.add(me.group);
    let pos: P2 = { x: -0.4, z: 0.8 }, facing = Math.PI / 4 + 0.5, path: P2[] = [], phase = 0, speedNow = 0;
    let y = 0, vy = 0, squash = 0, seated = false, lamp = true, lastNear: string | null = null, acc = 0;
    const partner = showPartner ? buildAvatar(cache, partnerLook) : null;
    if (partner) { partner.group.position.set(1.2, 0, 0.6); partner.group.rotation.y = Math.PI / 4 - 0.6; scene.add(partner.group); }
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
      if (ray.ray.intersectPlane(ground, hit)) { path = findPath(pos, { x: hit.x, z: hit.z }); const last = path[path.length - 1]; if (last) { marker.position.set(last.x, 0.03, last.z); marker.visible = true; } }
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

    const clock = new THREE.Clock(); let raf = 0;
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
      if (seated && (speed || jumpReq.current)) { seated = false; setSitting(false); pos = { x: pos.x, z: -1.85 }; y = 0; }
      const nf = nearbyFurniture(pos);
      if (interactReq.current) {
        interactReq.current = false;
        if (seated) { seated = false; setSitting(false); pos = { x: pos.x, z: -1.85 }; y = 0; }
        else if (nf === 'sofa' && y < 0.05) { seated = true; setSitting(true); path = []; marker.visible = false; pos = { x: Math.max(-0.5, Math.min(1.3, pos.x)), z: -2.45 }; facing = 0; vy = 0; }
        else if (nf === 'lamp') { lamp = !lamp; setLampOn(lamp); lampLight.intensity = lamp ? 6 : 0; shade.material.emissiveIntensity = lamp ? 0.6 : 0; }
      }
      if (nf !== lastNear) { lastNear = nf; setNear(nf); }
      if (jumpReq.current) { jumpReq.current = false; const s0 = surfaceAt(pos, y); if (!seated && Math.abs(y - (s0 ? s0.h : 0)) < 0.03 && vy === 0) vy = JUMP_SPEED; }
      // Fixed-step vertical physics; less horizontal control in the air.
      if (!seated) { acc += dt; while (acc >= 1 / 120) { const st = verticalStep(pos, y, vy, 1 / 120); if (st.bounced || st.landed) squash = 1; y = st.y; vy = st.vy; acc -= 1 / 120; } }
      squash = Math.max(0, squash - dt * 4);
      if (vy !== 0 || y > 0.05) speed *= vy !== 0 ? 0.8 : 1;
      if (speed) {
        const before = pos; pos = slide(pos, dir.x * speed * dt, dir.z * speed * dt, y);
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
      if (seated) { me.legL.rotation.x = me.legR.rotation.x = -1.45; me.armL.rotation.x = me.armR.rotation.x = -0.35; }
      const bob = seated || air || reduce ? 0 : Math.abs(Math.sin(phase)) * (running ? 0.08 : 0.03);
      me.group.position.set(pos.x, (seated ? 0.62 - 0.45 : y) + bob, pos.z); me.group.rotation.y = facing;
      me.group.scale.set(1 + squash * 0.12, 1 - squash * 0.18, 1 + squash * 0.12);
      if (partner && !reduce) { const s2 = Math.sin(t * 2 + 1); partner.armL.rotation.x = s2 * 0.1; partner.armR.rotation.x = -s2 * 0.1; }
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
      cache.forEach(m => m.dispose()); shade.material.dispose(); marker.material.dispose(); renderer.dispose(); cv.remove();
    };
  }, [myLook, partnerLook, showPartner, onFail]);

  // Virtual joystick (own pointer, so it never fights the camera gestures).
  const base = useRef<HTMLDivElement>(null);
  const stickId = useRef<number | null>(null);
  const setFrom = (e: React.PointerEvent) => {
    const r = base.current?.getBoundingClientRect(); if (!r) return;
    const R = r.width / 2; let x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R; const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; }
    stick.current = { x, z: y }; setKnob({ x: x * R * 0.6, y: y * R * 0.6 });
  };
  const release = () => { stickId.current = null; stick.current = { x: 0, z: 0 }; setKnob({ x: 0, y: 0 }); };
  return <div className="cantinho-3d-wrap">
    <div ref={host} className="cantinho-3d" role="img" aria-label="Sala do casal em 3D. Toque no chão para andar, arraste para girar e use dois dedos para aproximar. No computador use W, A, S, D, Shift para correr, Espaço para pular e E para interagir." />
    <div className="c3d-tools">
      <button type="button" onClick={() => recenter.current()}>🎯 Recentralizar</button>
      {touch && <button type="button" onClick={() => { release(); setShowStick(v => !v); }}>{showStick ? '🙈 Ocultar controle' : '🕹️ Mostrar controle'}</button>}
    </div>
    <div className="c3d-actions">
      {(near || sitting) && <button type="button" onClick={() => { interactReq.current = true; }}>
        {sitting ? '🧍 Levantar' : near === 'sofa' ? '🛋️ Sentar no sofá' : lampOn ? '💡 Apagar luminária' : '💡 Acender luminária'}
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

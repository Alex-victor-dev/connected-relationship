import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { AvatarLook } from '@/lib/avatars';
import { avatarPalette, findPath, hairShape, JUMP_SPEED, RUN_SPEED, SCENES_3D, sceneWorld, scenesFor, zoneAt, type Scene3D, type Zone3D, slide, stickSpeed, stepUp, surfaceAt, swimY, verticalStep, waterAt, WALK_SPEED, type P2, followStep, liveVisible, LIVE_SEND_MS, LIVE_STALE_MS, type LivePose } from '@/lib/room3d';
import { supabase } from '@/integrations/supabase/client';
import { FURNITURE } from '@/lib/furniture/catalog';
import { furnitureTransform } from '@/lib/furniture/transform';
import { rawLayoutFor } from '@/lib/furniture/layout';
import { canAffordUpgrade, nextUpgrade, resaleRefund } from '@/lib/furniture/economy';
import { editPlacement, furnitureInUse, type PlacementError } from '@/lib/furniture/editor';
import { arrivals, homeOf, transferSaves } from '@/lib/furniture/transfer';
import { layoutPositions, layoutChanged, localLayoutKey, mergePositions, readLocalLayout, writeLocalLayout } from '@/lib/furniture/local-layout';
import type { FurnitureInstance } from '@/lib/furniture/types';
import { makeKit } from '@/components/cantinho3d/kit';
import { buildShell } from '@/components/cantinho3d/shell-models';
import { surfaceMaterials } from '@/components/cantinho3d/surface-materials';
import { DEFAULT_FINISHES, type Finish, type Surface, type SurfaceChoices } from '@/lib/furniture/surfaces';
import { SurfacePicker } from '@/components/cantinho3d/surface-picker';
import { buildFurniture, setLamp } from '@/components/cantinho3d/furniture-models';
import { Button } from '@/components/ui/button';
import { Archive, Gamepad2, Hammer, Paintbrush, Grid3x3, Redo2, RotateCw, Save, Undo2, X } from 'lucide-react';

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

export default function Cantinho3D({ sharedFinishes = {}, onSaveFinishes, shared = {}, onSaveShared, onSharedChanged, myLook, partnerLook, showPartner, owned, onFail, rel, meId, partnerName, framePhoto = null, vip = false, levels = {}, balance = 0, onUpgrade, resales = [], paidCosts = {}, onSell, onAnswerSale }: { sharedFinishes?: Record<string, Partial<SurfaceChoices>>; onSaveFinishes?: (scene: string, choices: Partial<SurfaceChoices>) => Promise<void>; shared?: Record<string, { positions: { id: string; x: number; z: number; rotation: number; stored?: boolean }[]; version: number }>; onSaveShared?: (scene: Scene3D, positions: { id: string; x: number; z: number; rotation: number; stored?: boolean }[], expected: number) => Promise<number>; onSharedChanged?: () => void; paidCosts?: Record<string, number>; resales?: { id: string; item_key: string; refund: number; proposed_by: string }[]; onSell?: (item: string) => Promise<void>; onAnswerSale?: (id: string, accept: boolean) => Promise<void>; levels?: Record<string, number>; balance?: number; onUpgrade?: (instanceId: string, level: number) => Promise<void>; myLook: AvatarLook; partnerLook: AvatarLook; showPartner: boolean; owned: string[]; onFail: () => void; rel?: string; meId?: string; partnerName?: string; framePhoto?: string | null; vip?: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<'play' | 'decorate' | 'build'>('play');
  const modeRef = useRef<'play' | 'decorate' | 'build'>('play');
  const [selected, setSelected] = useState<{ id: string; label: string; defKey: string; level: number; variant: string } | null>(null);
  const [placementError, setPlacementError] = useState<PlacementError | null>(null);
  const finishes = useRef<Partial<Record<Scene3D, Partial<SurfaceChoices>>>>({});
  const [finishRevision, setFinishRevision] = useState(0);
  const finishesKey = JSON.stringify(sharedFinishes);
  useEffect(() => { for (const [k, v] of Object.entries(sharedFinishes)) finishes.current[k as Scene3D] = v; applyFinish.current(finishes.current[scene3d] ?? {}); setFinishRevision(r => r + 1); }, [finishesKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const applyFinish = useRef<(choices: Partial<SurfaceChoices>) => void>(() => {});
  const drafts = useRef(new Map<string, FurnitureInstance[]>());
  const confirmed = useRef(new Map<string, FurnitureInstance[]>());
  const [dirty, setDirty] = useState(false);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const saveLayout = useRef<() => void>(() => {});
  const cancelLayout = useRef<() => void>(() => {});
  const rotateSelected = useRef<(turn?: number) => void>(() => {});
  const snapRef = useRef(true); const [snap, setSnap] = useState(true);
  const undoRef = useRef<() => void>(() => {}); const redoRef = useRef<() => void>(() => {});
  const [history, setHistory] = useState({ undo: 0, redo: 0 });
  const storeSelected = useRef<() => void>(() => {});
  const recolorSelected = useRef<(variant: string) => void>(() => {});
  const placeStored = useRef<(id: string) => void>(() => {});
  const transferSelected = useRef<(to: Scene3D) => void>(() => {});
  const [storedList, setStoredList] = useState<{ id: string; label: string }[]>([]);
  const [storeNote, setStoreNote] = useState<string | null>(null);
  const clearSelection = useRef<() => void>(() => {});
  const stopMovement = useRef<() => void>(() => {});
  const changeMode = (next: 'play' | 'decorate' | 'build') => {
    if (next !== 'decorate') cancelLayout.current();
    modeRef.current = next; setMode(next); clearSelection.current(); stopMovement.current();
    stick.current = { x: 0, z: 0 }; setKnob({ x: 0, y: 0 });
    jumpReq.current = false; interactReq.current = false;
  };
  // Live sync: one private channel per couple; poses are broadcast only, never stored.
  const remote = useRef<LivePose | null>(null);
  const notifyLayout = useRef<() => void>(() => {});
  const sharedChangedRef = useRef<() => void>(() => {}); sharedChangedRef.current = onSharedChanged ?? (() => {});
  const sharedRef = useRef(shared); sharedRef.current = shared;
  const saveSharedRef = useRef(onSaveShared); saveSharedRef.current = onSaveShared;
  const sendRef = useRef<(p: LivePose) => void>(() => {});
  const [partnerWhere, setPartnerWhere] = useState<Scene3D | null>(null);
  useEffect(() => {
    if (!rel || !meId || !showPartner) return;
    const ch = supabase.channel(`room3d:${rel}`, { config: { private: true, broadcast: { self: false } } });
    ch.on('broadcast', { event: 'pose' }, ({ payload }) => {
      const p = payload as LivePose & { id?: string }; if (p.id === meId) return;
      remote.current = { ...p, at: Date.now() };
      setPartnerWhere(w => w === p.scene ? w : p.scene);
    })
    .on('broadcast', { event: 'layout' }, () => { sharedChangedRef.current(); }).on('broadcast', { event: 'bye' }, () => { remote.current = null; setPartnerWhere(null); }).subscribe();
    let ready = true;
    notifyLayout.current = () => { if (ready) void ch.send({ type: 'broadcast', event: 'layout', payload: {} }); };
    sendRef.current = p => { if (ready) void ch.send({ type: 'broadcast', event: 'pose', payload: { ...p, id: meId } }); };
    const stale = setInterval(() => { if (remote.current && Date.now() - remote.current.at > LIVE_STALE_MS) { remote.current = null; setPartnerWhere(null); } }, 2000);
    return () => { ready = false; clearInterval(stale); void ch.send({ type: 'broadcast', event: 'bye', payload: {} }); sendRef.current = () => {}; notifyLayout.current = () => {}; void supabase.removeChannel(ch); };
  }, [rel, meId, showPartner]);
  const allowed = scenesFor(owned);
  const ownedKey = [...owned].sort().join(',');
  const levelsKey = JSON.stringify(Object.entries(levels).sort());
  const [upgradeStatus, setUpgradeStatus] = useState<{ busy: boolean; message: string | null }>({ busy: false, message: null });
  const frameRef = useRef(framePhoto); frameRef.current = framePhoto; const hasFrame = !!framePhoto;
  const [scene3d, setScene3d] = useState<Scene3D>('quarto');
  const sharedVersion = shared[scene3d]?.version ?? 0;
  const ownedRef = useRef(owned); ownedRef.current = owned;
  const goTo = useCallback((k: Scene3D) => { if (scenesFor(ownedRef.current).includes(k)) { cancelLayout.current(); setScene3d(k); } }, []);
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
    // World = shell (structure) + furniture instances; physics and zones come from the same instances.
    const kit = makeKit(cache);
    buildShell(scene3d, scene, kit, sun);
    const surfaces = surfaceMaterials(scene, el);
    applyFinish.current = choices => surfaces.apply(choices);
    surfaces.apply(finishes.current[scene3d] ?? {});
    const draftKey = meId && rel ? localLayoutKey(meId, rel, scene3d) : null;
    const ownedList = ownedKey ? ownedKey.split(',') : []; const levelMap = Object.fromEntries(JSON.parse(levelsKey) as [string, number][]);
    const homeLayout = (k: Scene3D) => rawLayoutFor(k, ownedList, levelMap);
    const initial = [...homeLayout(scene3d), ...arrivals(scene3d, sharedRef.current, homeLayout, SCENES_3D[scene3d].spawn)];
    const cloud = sharedRef.current[scene3d];
    let version = cloud?.version ?? 0;
    let stored = cloud ? mergePositions(initial, cloud.positions) : draftKey ? confirmed.current.get(draftKey) : undefined;
    if (!stored) {
      try { stored = draftKey ? readLocalLayout(window.localStorage, draftKey, initial) : initial; }
      catch { stored = initial; }
    }
    let baseline = mergePositions(initial, stored);
    if (draftKey) confirmed.current.set(draftKey, baseline);
    const previous = draftKey ? drafts.current.get(draftKey) : undefined;
    let raw = mergePositions(initial, previous ?? baseline);
    const listStored = (list: FurnitureInstance[]) => setStoredList(list.filter(i => i.stored && !i.movedTo).map(i => { const d = FURNITURE[i.defKey]; return { id: i.id, label: d ? `${d.emoji} ${d.label}` : i.defKey }; }));
    listStored(raw); setStoreNote(null);
    setDirty(layoutChanged(raw, baseline)); setSaveStatus(null);
    let world = sceneWorld(scene3d, [], raw);
    const furniture = new Map<string, THREE.Group>();
    for (const inst of world.instances) { const def = FURNITURE[inst.defKey]; if (def) { const g = buildFurniture(inst, def, kit, frameRef.current, vip); g.visible = !inst.stored; g.userData['variant'] = inst.variant; furniture.set(inst.id, g); scene.add(g); } }
    const selection = new THREE.BoxHelper(new THREE.Object3D());
    const selectionColor = getComputedStyle(el).getPropertyValue('--c3d-selection').trim();
    const invalidColor = getComputedStyle(el).getPropertyValue('--destructive').trim();
    selection.material.color.set(selectionColor);
    selection.material.depthTest = false; selection.renderOrder = 10; selection.visible = false; scene.add(selection);
    clearSelection.current = () => { selection.visible = false; setSelected(null); };
    clearSelection.current();
    let obs = world.obstacles, zones = world.zones;
    const lampsOn = new Map<string, boolean>();

    const me = buildAvatar(cache, myLook); scene.add(me.group);
    let pos: P2 = { ...SCENES_3D[scene3d].spawn }, facing = Math.PI / 4 + 0.5, path: P2[] = [], phase = 0, speedNow = 0;
    let y = 0, vy = 0, squash = 0, seated = false, lying = false, swim = false, hop = 0, seatY = 0, standAt: P2 = pos, lastNear: string | null = null, acc = 0;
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
    const pan = new THREE.Vector3();
    // Move the view over the floor by a screen delta (pixels); content follows the fingers.
    const panBy = (dx: number, dy: number) => { const k = (2 * zoom) / Math.max(1, el.clientHeight); const c = Math.cos(angle), s = Math.sin(angle);
      pan.x += (-dx * c - dy * 1.6 * s) * k; pan.z += (dx * s - dy * 1.6 * c) * k; pan.x = Math.max(-12, Math.min(12, pan.x)); pan.z = Math.max(-12, Math.min(12, pan.z)); };
    recenter.current = () => { angle = Math.PI / 4; zoom = 6.2; pan.set(0, 0, 0); resize(); };

    // Decorate: drag furniture; empty-space drag rotates the camera; pinch always zooms.
    const pointers = new Map<number, { x: number; y: number; sx: number; sy: number }>();
    let pinch = 0, mid: { x: number; y: number } | null = null;
    const ray = new THREE.Raycaster(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
    let selectedId: string | null = null;
    let drag: { pointer: number; id: string; before: FurnitureInstance[]; plane: THREE.Plane; offset: P2; invalid: boolean } | null = null;
    const updateWorld = (placements: FurnitureInstance[]) => {
      raw = placements; listStored(raw); setStoreNote(null); if (draftKey) drafts.current.set(draftKey, raw); world = sceneWorld(scene3d, [], raw);
      setDirty(layoutChanged(raw, baseline)); setSaveStatus(null);
      obs = world.obstacles; zones = world.zones;
      for (const i of world.instances) { const old = furniture.get(i.id), d = FURNITURE[i.defKey];
        if (old && d && (old.userData['variant'] ?? 'original') !== i.variant) { scene.remove(old); const n = buildFurniture(i, d, kit, frameRef.current, vip); n.userData['variant'] = i.variant; furniture.set(i.id, n); scene.add(n); } }
      for (const i of world.instances) { const g = furniture.get(i.id); if (g) { g.position.set(i.x, i.y, i.z); g.rotation.y = i.rotation; g.visible = !i.stored; const def = FURNITURE[i.defKey]; if (def) g.scale.setScalar(furnitureTransform(i, def).scale); } }
      path = []; marker.visible = false; lastNear = null; setNear(null);
      scene.updateMatrixWorld(true);
      const g = selectedId ? furniture.get(selectedId) : undefined; if (g) selection.setFromObject(g);
    };
    const showError = (error: PlacementError | null) => { setPlacementError(error); selection.material.color.set(error ? invalidColor : selectionColor); };
    const cancelDrag = () => { if (drag) { const before = drag.before; drag = null; updateWorld(before); } };
    clearSelection.current = () => { cancelDrag(); selectedId = null; selection.visible = false; setSelected(null); showError(null); };
    cancelLayout.current = () => { clearSelection.current(); updateWorld(mergePositions(initial, baseline)); };
    saveLayout.current = () => {
      cancelDrag();
      if (!draftKey) { setSaveStatus('Não foi possível identificar sua conta.'); return; }
      const snapshot = [...raw], save = saveSharedRef.current;
      const done = (msg: string) => {
        try { writeLocalLayout(window.localStorage, draftKey, snapshot); } catch { /* Storage can be blocked by the device. */ }
        baseline = snapshot; confirmed.current.set(draftKey, baseline); setDirty(layoutChanged(raw, baseline));
        clearSelection.current(); setSaveStatus(msg);
      };
      if (!save) { done('Arrumação salva neste aparelho.'); return; }
      setSaveStatus('Salvando…');
      save(scene3d, layoutPositions(snapshot), version)
        .then(v => { version = v; done('Arrumação salva para vocês dois.'); notifyLayout.current(); })
        .catch((e: Error) => { if (e.message === 'stale') { sharedChangedRef.current(); setSaveStatus('Seu par mudou a arrumação agora há pouco. Carregamos a versão dele; salve de novo para manter a sua.'); } else setSaveStatus(e.message); });
    };
    const rayAt = (e: PointerEvent) => {
      const r = renderer.domElement.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
    };
    const pick = (e: PointerEvent) => {
      rayAt(e); scene.updateMatrixWorld(true);
      let object: THREE.Object3D | null = ray.intersectObjects([...furniture.values()].filter(g => g.visible), true)[0]?.object ?? null;
      while (object && typeof object.userData['instanceId'] !== 'string') object = object.parent;
      const id: unknown = object?.userData['instanceId'];
      return typeof id === 'string' ? world.instances.find(i => i.id === id) : undefined;
    };
    const people = (): LivePose[] => {
      const rp = remote.current;
      return [{ scene: scene3d, x: me.group.position.x, z: me.group.position.z, y: seated ? seatY : y, f: facing, s: 0, st: lying ? 'lie' : seated ? 'sit' : swim ? 'swim' : 'stand', at: Date.now() },
        ...(rp && liveVisible(rp, scene3d, Date.now()) ? [rp] : [])];
    };
    const past: FurnitureInstance[][] = [], future: FurnitureInstance[][] = [];
    const syncHistory = () => setHistory({ undo: past.length, redo: future.length });
    const remember = (before: FurnitureInstance[]) => { past.push(before); if (past.length > 50) past.shift(); future.length = 0; syncHistory(); };
    const commit = (next: FurnitureInstance[]) => { remember(raw); updateWorld(next); };
    undoRef.current = () => { cancelDrag(); const prev = past.pop(); if (!prev) return; future.push(raw); clearSelection.current(); updateWorld(prev); syncHistory(); };
    redoRef.current = () => { cancelDrag(); const next = future.pop(); if (!next) return; past.push(raw); clearSelection.current(); updateWorld(next); syncHistory(); };
    syncHistory();
    const edit = (id: string, change: P2 | 'rotate', record = false, turn?: number) => {
      const before = raw;
      const result = editPlacement(raw, id, change, people(), turn); showError(result.error);
      if (result.error) return false;
      updateWorld(result.placements); if (record) remember(before); return true;
    };
    recolorSelected.current = variant => {
      cancelDrag(); if (!selectedId || modeRef.current !== 'decorate') return;
      const id = selectedId; commit(raw.map(i => i.id === id ? { ...i, variant } : i)); setSelected(cur => cur && cur.id === id ? { ...cur, variant } : cur);
    };
    storeSelected.current = () => {
      cancelDrag(); if (!selectedId || modeRef.current !== 'decorate') return;
      const id = selectedId;
      if (raw.some(i => i.parentId === id && !i.stored)) { setPlacementError('support'); setStoreNote('Tire primeiro o que está apoiado neste móvel.'); return; }
      if (furnitureInUse(world.instances.find(i => i.id === id)!, people())) { showError('occupied'); return; }
      clearSelection.current(); commit(raw.map(i => i.id === id ? { ...i, stored: true } : i));
    };
    transferSelected.current = to => {
      cancelDrag(); if (!selectedId || modeRef.current !== 'decorate') return;
      const id = selectedId; const home = homeOf(id); const save = saveSharedRef.current;
      if (!home || !save) { setStoreNote('Para levar a outro cômodo, entre com a conta do casal.'); return; }
      if (layoutChanged(raw, baseline)) { setStoreNote('Salve ou cancele a arrumação antes de levar para outro cômodo.'); return; }
      if (raw.some(i => i.parentId === id && !i.stored)) { setPlacementError('support'); setStoreNote('Tire primeiro o que está apoiado neste móvel.'); return; }
      const inst = world.instances.find(i => i.id === id)!;
      if (furnitureInUse(inst, people())) { showError('occupied'); return; }
      const pos = (k: Scene3D) => k === scene3d ? layoutPositions(raw) : sharedRef.current[k]?.positions ?? layoutPositions(homeLayout(k));
      const saves = transferSaves(inst, home, to, pos(home), pos(to), SCENES_3D[to].spawn);
      setStoreNote('Levando…');
      void (async () => {
        try { for (const sv of saves) await save(sv.scene, sv.positions, sharedRef.current[sv.scene]?.version ?? (sv.scene === scene3d ? version : 0)); }
        catch (e) { setStoreNote(e instanceof Error && e.message === 'stale' ? 'Seu par mudou a arrumação agora há pouco. Tente de novo.' : 'Não foi possível levar agora. Tente de novo.'); sharedChangedRef.current(); return; }
        clearSelection.current(); setStoreNote(`Levado para ${SCENES_3D[to].label}. Está no inventário de lá.`); notifyLayout.current(); sharedChangedRef.current();
      })();
    };
    placeStored.current = id => { cancelDrag(); commit(raw.map(i => i.id === id ? { ...i, stored: false } : i)); };
    rotateSelected.current = turn => { cancelDrag(); if (selectedId && modeRef.current === 'decorate') edit(selectedId, 'rotate', true, turn); };
    const down = (e: PointerEvent) => {
      renderer.domElement.setPointerCapture(e.pointerId); pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY });
      if (pointers.size === 2) { cancelDrag(); showError(null); const [a, b] = [...pointers.values()]; if (a && b) { pinch = Math.hypot(a.x - b.x, a.y - b.y); mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; } return; }
      if (e.button === 1 || e.button === 2) return;
      if (modeRef.current !== 'decorate' || pointers.size !== 1) return;
      const inst = pick(e), def = inst && FURNITURE[inst.defKey];
      if (!inst || !def) { clearSelection.current(); return; }
      selectedId = inst.id; const g = furniture.get(inst.id); if (g) selection.setFromObject(g);
      selection.visible = true; setSelected({ id: inst.id, label: `${def.emoji} ${def.label}`, defKey: inst.defKey, level: inst.level, variant: inst.variant }); setUpgradeStatus({ busy: false, message: null }); showError(null);
      const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -inst.y);
      if (ray.ray.intersectPlane(plane, hit)) drag = { pointer: e.pointerId, id: inst.id, before: raw, plane, offset: { x: inst.x - hit.x, z: inst.z - hit.z }, invalid: false };
    };
    const move = (e: PointerEvent) => {
      const pt = pointers.get(e.pointerId); if (!pt) return;
      if (pointers.size === 1 && drag?.pointer === e.pointerId) {
        if (Math.hypot(e.clientX - pt.sx, e.clientY - pt.sy) > 8) {
          rayAt(e); if (ray.ray.intersectPlane(drag.plane, hit)) { const g = (v: number) => snapRef.current ? Math.round(v / 0.25) * 0.25 : v; drag.invalid = !edit(drag.id, { x: g(hit.x + drag.offset.x), z: g(hit.z + drag.offset.z) }); }
        }
      } else if (pointers.size === 1 && (e.buttons & 6)) { panBy(e.clientX - pt.x, e.clientY - pt.y);
      } else if (pointers.size === 1) { angle -= (e.clientX - pt.x) * 0.008; angle = Math.max(-0.2, Math.min(Math.PI / 2 + 0.2, angle)); }
      pt.x = e.clientX; pt.y = e.clientY;
      if (pointers.size === 2) { const [a, b] = [...pointers.values()]; if (a && b) { const d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch && d > 0) { zoom = Math.max(1.8, Math.min(14, zoom * pinch / d)); resize(); } pinch = d; const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; if (mid) panBy(m.x - mid.x, m.y - mid.y); mid = m; } }
    };
    const up = (e: PointerEvent) => {
      const pt = pointers.get(e.pointerId); pointers.delete(e.pointerId); if (pointers.size < 2) { pinch = 0; mid = null; }
      if (drag?.pointer === e.pointerId) {
        if (e.type === 'pointercancel' || drag.invalid || editPlacement(raw, drag.id, { x: world.instances.find(i => i.id === drag?.id)?.x ?? 0, z: world.instances.find(i => i.id === drag?.id)?.z ?? 0 }, people()).error) cancelDrag();
        else if (raw !== drag.before) remember(drag.before);
        drag = null; return;
      }
      if (modeRef.current !== 'play') return;
      if (!pt || e.type === 'pointercancel' || Math.hypot(e.clientX - pt.sx, e.clientY - pt.sy) > 8) return;
      const r = renderer.domElement.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
      if (ray.ray.intersectPlane(ground, hit)) { path = findPath(pos, { x: hit.x, z: hit.z }, obs); const last = path[path.length - 1]; if (last) { marker.position.set(last.x, 0.03, last.z); marker.visible = true; } }
    };
    const wheel = (e: WheelEvent) => { e.preventDefault(); zoom = Math.max(1.8, Math.min(14, zoom * Math.exp(Math.max(-0.3, Math.min(0.3, e.deltaY * 0.0015))))); resize(); };
    const noMenu = (e: Event) => e.preventDefault();
    const cv = renderer.domElement; cv.style.touchAction = 'none';
    cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('wheel', wheel, { passive: false }); cv.addEventListener('contextmenu', noMenu);

    // Keyboard: WASD / arrows, Shift to run. Keys are released when the tab loses focus.
    const keys = new Set<string>();
    const kd = (e: KeyboardEvent) => { if (modeRef.current !== 'play') { if (e.key === 'Escape') clearSelection.current(); return; } const k = e.key.toLowerCase(); if (k === ' ') { e.preventDefault(); jumpReq.current = true; return; } if (k === 'e') { interactReq.current = true; return; } if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift'].includes(k)) { if (k.startsWith('arrow')) e.preventDefault(); keys.add(k); } };
    const ku = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());
    const blur = () => { keys.clear(); stick.current = { x: 0, z: 0 }; cancelDrag(); pointers.clear(); };
    stopMovement.current = () => { blur(); path = []; marker.visible = false; speedNow = 0; };
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku); window.addEventListener('blur', blur);

    if (import.meta.env.DEV) Object.assign(window, { __cantinhoEditor: {
      state: () => ({ raw, instances: world.instances, obstacles: obs, zones, selectedId, finishes: finishes.current[scene3d] ?? {}, avatar: { x: pos.x, z: pos.z, y } }),
      project: (id: string) => { const g = furniture.get(id); if (!g) return null; const p = new THREE.Box3().setFromObject(g).getCenter(new THREE.Vector3()).project(camera); const r = cv.getBoundingClientRect(); return { x: r.left + (p.x + 1) * r.width / 2, y: r.top + (1 - p.y) * r.height / 2 }; },
    } });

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
      } else if (path[0]) {
        const next = path[0]; const dx = next.x - pos.x, dz = next.z - pos.z, d = Math.hypot(dx, dz);
        if (d < 0.08) { path.shift(); if (!path.length) marker.visible = false; }
        else { speed = path.length > 6 ? RUN_SPEED : WALK_SPEED; running = speed === RUN_SPEED; dir = { x: dx / d, z: dz / d }; }
      }
      // Sitting: any movement stands up; jump also stands up.
      const standUp = () => { seated = false; lying = false; setSitting(false); pos = standAt; y = surfaceAt(standAt, 5, obs)?.h ?? 0; vy = 0; };
      if (seated && (speed || jumpReq.current)) standUp();
      const nf = seated ? null : zoneAt(scene3d, pos, zones);
      if (interactReq.current) {
        interactReq.current = false;
        if (seated) standUp();
        else if (nf?.action === 'sit' && nf.seat && y < 0.05) { standAt = pos; seated = true; setSitting(true); path = []; marker.visible = false; pos = { ...nf.seat }; seatY = (surfaceAt(pos, 5, obs)?.h ?? 0.45) - 0.45; facing = nf.facing ?? (Math.abs(nf.seat.z) > Math.abs(nf.seat.x) ? (nf.seat.z < 0 ? 0 : Math.PI) : (nf.seat.x < 0 ? Math.PI / 2 : -Math.PI / 2)); vy = 0; }
        else if (nf?.action === 'lie' && nf.seat && vy === 0) { standAt = pos; seated = true; lying = true; setSitting(true); path = []; marker.visible = false; pos = { ...nf.seat }; seatY = (surfaceAt(pos, 5, obs)?.h ?? 0.5) + 0.15; facing = nf.facing ?? 0; }
        else if (nf?.action === 'lamp') { const id = nf.key.slice(0, nf.key.lastIndexOf(':')), on = !(lampsOn.get(id) ?? true); lampsOn.set(id, on); setLampOn(on); const g = scene.getObjectByName(`furniture:${id}`), def = FURNITURE[(g?.userData as { defKey?: string } | undefined)?.defKey ?? '']; setLamp(g, on, def?.light?.intensity ?? 6); }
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
      focus.lerp(new THREE.Vector3((modeRef.current !== 'play' ? 0 : pos.x * 0.6) + pan.x, 0.6, (modeRef.current !== 'play' ? 0 : pos.z * 0.6) + pan.z), reduce ? 1 : Math.min(1, dt * 4)); placeCamera();
      renderer.render(scene, camera); el.dataset['sceneReady'] = 'true'; raf = requestAnimationFrame(tick);
    };
    tick();
    const onVis = () => { cancelAnimationFrame(raf); blur(); if (!document.hidden) { clock.getDelta(); tick(); } };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); window.removeEventListener('blur', blur);
      surfaces.dispose(); applyFinish.current = () => {};
      kit.dispose();
      scene.traverse(o => { if (o instanceof THREE.Mesh) o.geometry.dispose(); });
      const cached = new Set<THREE.Material>(cache.values()); scene.traverse(o => { if (o instanceof THREE.Mesh && !cached.has(o.material as THREE.Material)) (o.material as THREE.Material).dispose(); }); cache.forEach(m => m.dispose()); marker.material.dispose(); renderer.dispose(); cv.remove();
      selection.geometry.dispose(); selection.material.dispose(); clearSelection.current = () => {}; stopMovement.current = () => {}; rotateSelected.current = () => {}; undoRef.current = () => {}; redoRef.current = () => {}; storeSelected.current = () => {}; placeStored.current = () => {}; transferSelected.current = () => {}; saveLayout.current = () => {}; cancelLayout.current = () => {};
      delete el.dataset['sceneReady']; if (import.meta.env.DEV) Reflect.deleteProperty(window, '__cantinhoEditor');
    };
  }, [myLook, partnerLook, showPartner, onFail, scene3d, goTo, ownedKey, hasFrame, vip, rel, meId, levelsKey, sharedVersion]);

  // Virtual joystick (own pointer, so it never fights the camera gestures).
  const base = useRef<HTMLDivElement>(null);
  const stickId = useRef<number | null>(null);
  const setFrom = (e: React.PointerEvent) => {
    const r = base.current?.getBoundingClientRect(); if (!r) return;
    const R = r.width / 2; let x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R; const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; }
    stick.current = { x, z: y }; setKnob({ x: x * R * 0.6, y: y * R * 0.6 });
  };
  const release = () => { stickId.current = null; stick.current = { x: 0, z: 0 }; setKnob({ x: 0, y: 0 }); };
  const changeFinish = (surface: Surface, finish: Finish) => {
    const choices = { ...finishes.current[scene3d], [surface]: finish };
    finishes.current[scene3d] = choices; applyFinish.current(choices); setFinishRevision(revision => revision + 1);
    void onSaveFinishes?.(scene3d, choices).then(() => notifyLayout.current()).catch(() => onFail());
  };
  const locked = (Object.keys(SCENES_3D) as Scene3D[]).filter(k => k !== 'mansao_dentro' && !allowed.includes(k));
  return <div className="cantinho-3d-wrap">
    <div className="mb-3 flex flex-wrap items-center gap-2" role="group" aria-label="Modo do Cantinho 3D">
      <Button type="button" variant={mode === 'play' ? 'default' : 'outline'} aria-pressed={mode === 'play'} onClick={() => changeMode('play')}><Gamepad2 /> Jogar</Button>
      <Button type="button" variant={mode === 'decorate' ? 'default' : 'outline'} aria-pressed={mode === 'decorate'} onClick={() => changeMode('decorate')}><Paintbrush /> Decorar</Button>
      <Button type="button" variant={mode === 'build' ? 'default' : 'outline'} aria-pressed={mode === 'build'} onClick={() => changeMode('build')}><Hammer /> Construir</Button>
      {mode === 'decorate' && <>
        <Button type="button" variant="outline" disabled={!dirty} onClick={() => saveLayout.current()}><Save /> Salvar</Button>
        <Button type="button" variant="ghost" disabled={!dirty} onClick={() => cancelLayout.current()}><X /> Cancelar</Button>
        <Button type="button" variant="outline" size="icon" aria-label="Desfazer" title="Desfazer" disabled={!history.undo} onClick={() => undoRef.current()}><Undo2 /></Button>
        <Button type="button" variant="outline" size="icon" aria-label="Refazer" title="Refazer" disabled={!history.redo} onClick={() => redoRef.current()}><Redo2 /></Button>
        <Button type="button" variant={snap ? 'secondary' : 'outline'} size="icon" aria-label="Alinhar à grade" title="Alinhar à grade" aria-pressed={snap} onClick={() => { snapRef.current = !snap; setSnap(!snap); }}><Grid3x3 /></Button>
      </>}
      {mode === 'decorate' && <div className="min-h-20 w-full min-w-0">
        <div className="flex h-10 min-w-0 items-center gap-2" role="status">{selected && <><span className="min-w-0 flex-1 truncate text-sm text-primary">{selected.label}</span><Button type="button" variant="outline" size="sm" className="shrink-0 px-2" aria-label="Girar móvel 15 graus para a esquerda" title="Girar -15°" onClick={() => rotateSelected.current(-Math.PI / 12)}>−15°</Button><Button type="button" variant="outline" size="sm" className="shrink-0 px-2" aria-label="Girar móvel 15 graus para a direita" title="Girar +15°" onClick={() => rotateSelected.current(Math.PI / 12)}>+15°</Button><Button type="button" variant="outline" size="icon" aria-label="Girar móvel 90 graus" title="Girar móvel 90°" onClick={() => rotateSelected.current()}><RotateCw /></Button><Button type="button" variant="outline" size="icon" aria-label="Guardar no inventário" title="Guardar no inventário" onClick={() => storeSelected.current()}><Archive /></Button><Button type="button" variant="ghost" size="icon" aria-label="Desmarcar móvel" title="Desmarcar móvel" onClick={() => clearSelection.current()}><X /></Button></>}</div>
        {selected && (FURNITURE[selected.defKey]?.variants.length ?? 0) > 1 && <div className="mt-1 flex flex-wrap items-center gap-2" data-testid="furniture-colors"><span className="text-xs text-muted-foreground">Cor:</span>
          {FURNITURE[selected.defKey]!.variants.map(v => <Button key={v.key} type="button" size="sm" variant={selected.variant === v.key ? 'secondary' : 'outline'} aria-pressed={selected.variant === v.key} onClick={() => recolorSelected.current(v.key)}>{v.label}</Button>)}
        </div>}
        {selected && (() => { const def = FURNITURE[selected.defKey]; if (!def || def.levels.length < 2) return null; const { current, next } = nextUpgrade(def, selected.level);
          return <div className="mt-1 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 text-sm" data-testid="furniture-upgrade">
            <span className="min-w-0 truncate">Nível {current.level} · {current.label}{next ? ` → ${next.label}` : ' (máximo)'}</span>
            {next && <Button type="button" size="sm" className="shrink-0" disabled={upgradeStatus.busy || !onUpgrade || !canAffordUpgrade(balance, next.cost)} onClick={async () => {
              setUpgradeStatus({ busy: true, message: null });
              try { await onUpgrade?.(selected.id, next.level); setUpgradeStatus({ busy: false, message: `Aprimorado para ${next.label}!` }); }
              catch (e) { setUpgradeStatus({ busy: false, message: e instanceof Error ? e.message : 'Não foi possível aprimorar.' }); }
            }}>Aprimorar · {next.cost} 🪙</Button>}
            {next && !canAffordUpgrade(balance, next.cost) && <span className="col-span-2 text-muted-foreground">Faltam {next.cost - balance} moedas.</span>}
            {upgradeStatus.message && <span className="col-span-2" role="status">{upgradeStatus.message}</span>}
          </div>; })()}
        {selected?.id.startsWith('purchase:') && (() => { const item = selected.id.split(':')[1] ?? ''; const sale = resales.find(r => r.item_key === item);
          const paid = paidCosts[item] ?? 0;
          const run = async (f: () => Promise<void> | undefined, ok: string) => { setUpgradeStatus({ busy: true, message: null }); try { await f(); setUpgradeStatus({ busy: false, message: ok }); } catch (e) { setUpgradeStatus({ busy: false, message: e instanceof Error ? e.message : 'Algo deu errado.' }); } };
          return <div className="mt-1 flex flex-wrap items-center gap-2 text-sm" data-testid="furniture-resale">
            {!sale && <Button type="button" size="sm" variant="outline" disabled={upgradeStatus.busy || !onSell} onClick={() => run(() => onSell?.(item), `Venda proposta. ${partnerName ?? 'Seu par'} precisa aprovar.`)}>Vender · recebe {resaleRefund(paid)} 🪙</Button>}
            {sale && sale.proposed_by === meId && <span className="text-muted-foreground">Venda por {sale.refund} 🪙 aguardando {partnerName ?? 'seu par'}.</span>}
            {sale && sale.proposed_by !== meId && <><span className="min-w-0">Vender por {sale.refund} 🪙?</span>
              <Button type="button" size="sm" disabled={upgradeStatus.busy} onClick={() => run(() => onAnswerSale?.(sale.id, true), 'Venda aprovada. Moedas devolvidas!')}>Aprovar venda</Button>
              <Button type="button" size="sm" variant="ghost" disabled={upgradeStatus.busy} onClick={() => run(() => onAnswerSale?.(sale.id, false), 'Venda recusada.')}>Recusar</Button></>}
          </div>; })()}
        {storeNote && <span className="block text-sm text-destructive" role="alert">{storeNote}</span>}
        {selected && allowed.length > 1 && <div className="mt-1 flex flex-wrap items-center gap-2" data-testid="furniture-transfer"><span className="text-xs text-muted-foreground">Levar para:</span>{allowed.filter(k => k !== scene3d).map(k => <Button key={k} type="button" size="sm" variant="outline" onClick={() => transferSelected.current(k)}>{SCENES_3D[k].label}</Button>)}</div>}
        <div className="mt-2 rounded-md border p-2" data-testid="inventory-drawer"><p className="text-sm font-medium">Inventário {storedList.length > 0 && `(${storedList.length})`}</p>
          {storedList.length === 0 ? <p className="text-xs text-muted-foreground">Toque num móvel e use o botão de guardar.</p> :
          <div className="mt-1 flex gap-2 overflow-x-auto pb-1">{storedList.map(i => <Button key={i.id} type="button" size="sm" variant="secondary" className="shrink-0" onClick={() => placeStored.current(i.id)}>{i.label} · Colocar</Button>)}</div>}
        </div>
        {placementError && <span className="block text-sm text-destructive" role="alert">{({ occupied: 'Móvel em uso ou espaço ocupado por alguém.', outside: 'O móvel precisa ficar dentro do cômodo.', collision: 'Este espaço está ocupado.', support: 'Mantenha o objeto sobre a superfície de apoio.', wall: 'O quadro precisa continuar alinhado à parede.' })[placementError]}</span>}
        {saveStatus && <span className="block text-sm text-muted-foreground" role="status">{saveStatus}</span>}
      </div>}
    </div>
    <div hidden={mode !== 'build'} className="mb-2 flex flex-wrap items-center gap-2" data-testid="build-pieces"><span className="text-xs text-muted-foreground">Estrutura:</span>
      {(['wall_panel', 'door_arch'] as const).map(k => { const left = storedList.filter(i => i.id.includes(`:${k}:`)); const def = FURNITURE[k]!;
        return <Button key={k} type="button" size="sm" variant="outline" disabled={!left[0]} onClick={() => { const id = left[0]?.id; if (!id) return; changeMode('decorate'); placeStored.current(id); }}>{def.emoji} {def.label} ({left.length})</Button>; })}
      <span className="w-full text-xs text-muted-foreground">Ao colocar, você vai para Decorar para arrastar e girar a peça. Toque em Salvar para valer.</span>
    </div>
    <div hidden={mode !== 'build'}><SurfacePicker choices={{ ...DEFAULT_FINISHES, ...finishes.current[scene3d] }} onChange={changeFinish} /></div>
    <div className="relative">
    <div className="c3d-areas" role="tablist" aria-label="Cômodos do Cantinho 3D">
      {(Object.keys(SCENES_3D) as Scene3D[]).filter(k => k !== 'mansao_dentro').map(k => {
        const on = scene3d === k || (k === 'mansao' && scene3d === 'mansao_dentro'); const lock = locked.includes(k);
        return <button key={k} type="button" role="tab" aria-selected={on} disabled={lock} onClick={() => goTo(k)} title={lock ? 'Comprem na lojinha do casal para liberar' : undefined}>{lock ? '🔒 ' : ''}{SCENES_3D[k].label}</button>;
      })}
    </div>
    <div ref={host} className="cantinho-3d" data-mode={mode} data-finish-revision={finishRevision} data-selected-furniture={selected?.id ?? ''} role="img" aria-label={mode === 'build' ? 'Cantinho 3D em modo Construir' : mode === 'decorate' ? 'Cantinho 3D em modo Decorar' : 'Sala do casal em 3D'} />
    <div className="c3d-tools">
      <button type="button" onClick={() => recenter.current()}>🎯 Recentralizar</button>
      {mode === 'play' && touch && <button type="button" onClick={() => { release(); setShowStick(v => !v); }}>{showStick ? '🙈 Ocultar controle' : '🕹️ Mostrar controle'}</button>}
    </div>
    <div className="c3d-actions">
      {showPartner && <span className="c3d-near" aria-live="polite">{partnerWhere ? (partnerWhere === scene3d || (partnerWhere === 'mansao_dentro' && scene3d === 'mansao_dentro') ? `💞 ${partnerName ?? 'Seu par'} está aqui com você, ao vivo` : `📍 ${partnerName ?? 'Seu par'} está em ${SCENES_3D[partnerWhere].label}`) : `💤 ${partnerName ?? 'Seu par'} não está no 3D agora`}</span>}
      {mode === 'play' && swimming && <span className="c3d-near">🏊 Nadando — ande até a borda para sair</span>}
      {mode === 'play' && near?.action === 'look' && !sitting && !swimming && <span className="c3d-near">{near.label}</span>}
      {mode === 'play' && (sitting || (near && near.action !== 'look')) && <button type="button" onClick={() => { interactReq.current = true; }}>
        {sitting ? '🧍 Levantar' : near?.action === 'lamp' ? (lampOn ? '💡 Apagar luminária' : '💡 Acender luminária') : near?.label}
      </button>}
      {mode === 'play' && <button type="button" className="c3d-jump" onClick={() => { jumpReq.current = true; }} aria-label="Pular">⬆️ Pular</button>}
    </div>
    {mode === 'play' && touch && showStick && <div ref={base} className="c3d-stick" aria-label="Controle de movimento"
      onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); stickId.current = e.pointerId; setFrom(e); }}
      onPointerMove={e => { if (stickId.current === e.pointerId) setFrom(e); }}
      onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}>
      <span style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }} />
    </div>}
    </div>
  </div>;
}

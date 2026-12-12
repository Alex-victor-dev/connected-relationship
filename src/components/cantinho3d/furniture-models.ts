import * as THREE from 'three';
import type { FurnitureDef, FurnitureInstance } from '@/lib/furniture/types';
import { furnitureTransform } from '@/lib/furniture/transform';
import type { Kit } from './kit';

type Ctx = { kit: Kit; g: THREE.Group; c: (k: string, fallback: number) => number; framePhoto: string | null; vipFrame: boolean };
/** Glowing lamp shade with its own material so it can be switched on and off. */
function shade(ctx: Ctx, r: number, h: number, y: number, color: number) {
  const m = ctx.kit.own(new THREE.MeshStandardMaterial({ color, emissive: 0xffb057, emissiveIntensity: 0.6, side: THREE.DoubleSide }));
  const mesh = new THREE.Mesh(ctx.kit.geo(`shade${r}|${h}`, () => new THREE.ConeGeometry(r, h, 20, 1, true)), m); mesh.position.y = y; mesh.name = 'lampShade'; ctx.g.add(mesh); return mesh;
}

/** Render recipes in local space (origin = centre on the floor). Same frame as the catalog colliders. */
const MODELS: Record<string, (ctx: Ctx) => void> = {
  sofa: ({ kit, g, c }) => {
    kit.box(c('body', 0xc0603e), 2.6, 0.45, 1, 0, 0.32, 0, g); kit.box(c('frame', 0xb2553a), 2.6, 0.8, 0.3, 0, 0.75, -0.4, g);
    kit.box(c('frame', 0xb2553a), 0.3, 0.65, 1, -1.3, 0.45, 0, g); kit.box(c('frame', 0xb2553a), 0.3, 0.65, 1, 1.3, 0.45, 0, g);
    kit.box(c('cushion', 0xd47452), 1.1, 0.14, 0.85, -0.58, 0.6, 0.05, g); kit.box(c('cushion', 0xd47452), 1.1, 0.14, 0.85, 0.58, 0.6, 0.05, g);
  },
  sofa_big: ({ kit, g, c }) => {
    kit.box(c('body', 0x6b7a8f), 4.1, 0.45, 0.9, 0, 0.32, 0, g); kit.box(c('frame', 0x5b687b), 4.1, 0.85, 0.3, 0, 0.75, -0.55, g);
    [-1.4, 0, 1.4].forEach(x => kit.box(c('cushion', 0x8091a8), 1.25, 0.14, 0.75, x, 0.6, 0.05, g));
  },
  bed: ({ kit, g, c }) => {
    kit.box(c('frame', 0x8a6244), 1.8, 0.3, 2.7, 0, 0.15, 0, g); kit.box(c('sheet', 0xfaf3ea), 1.7, 0.25, 2.6, 0, 0.42, 0, g);
    kit.box(c('blanket', 0xd98aa0), 1.72, 0.06, 1.5, 0.1, 0.56, 0.55, g); kit.box(c('frame', 0x8a6244), 0.2, 1.1, 2.7, -0.8, 0.55, 0, g);
    kit.box(c('pillow', 0xffffff), 0.45, 0.15, 0.7, -0.45, 0.6, -0.55, g); kit.box(c('pillow', 0xffffff), 0.45, 0.15, 0.7, -0.45, 0.6, 0.55, g);
  },
  desk: ({ kit, g, c }) => {
    kit.box(c('top', 0xa77b52), 1.3, 0.08, 1.6, 0, 0.78, 0, g);
    [[-0.55, -0.7], [0.55, -0.7], [-0.55, 0.7], [0.55, 0.7]].forEach(([x, z]) => kit.box(c('leg', 0x6b4a33), 0.08, 0.76, 0.08, x ?? 0, 0.38, z ?? 0, g));
    kit.box(0x2b2f3a, 0.5, 0.03, 0.4, -0.05, 0.84, 0, g); kit.box(0x7fb3ff, 0.03, 0.35, 0.45, 0.17, 1.0, 0, g);
  },
  floor_lamp: ctx => { ctx.kit.box(ctx.c('pole', 0x5b4636), 0.08, 1.9, 0.08, 0, 0.95, 0, ctx.g); shade(ctx, 0.35, 0.4, 2.05, ctx.c('shade', 0xfff0d0)); },
  ceiling_lamp: ctx => { shade(ctx, 0.5, 0.35, 2.9, ctx.c('shade', 0xfff0d0)); },
  table_lamp: ctx => { ctx.kit.box(ctx.c('stand', 0x8a6244), 0.5, 0.5, 0.5, 0, 0.25, 0, ctx.g); ctx.kit.box(0xc9a27a, 0.05, 0.3, 0.05, 0, 0.65, 0, ctx.g); shade(ctx, 0.2, 0.25, 0.88, ctx.c('shade', 0xffe7b8)); },
  wall_panel: ({ kit, g, c }) => { kit.box(c('wall', 0xf1e4d3), 2, 2.4, 0.16, 0, 1.2, 0, g); kit.box(c('trim', 0xc9b29a), 2.02, 0.12, 0.18, 0, 0.06, 0, g); },
  door_arch: ({ kit, g, c }) => { [-0.775, 0.775].forEach(x => kit.box(c('wall', 0xf1e4d3), 0.45, 2.4, 0.16, x, 1.2, 0, g)); kit.box(c('wall', 0xf1e4d3), 1.1, 0.35, 0.16, 0, 2.225, 0, g); [-0.55, 0.55].forEach(x => kit.box(c('trim', 0x8a6244), 0.06, 2.05, 0.2, x, 1.025, 0, g)); },
  potted_plant: ({ kit, g, c }) => { kit.box(c('pot', 0xb5653a), 0.5, 0.5, 0.5, 0, 0.25, 0, g); kit.sphere(c('leaves', 0x4f9a5a), 0.55, 0, 0.95, 0, g); },
  rug_round: ({ kit, g, c }) => { const m = kit.cyl(c('rug', 0xe9a48a), 1.7, 1.7, 0.04, 0, 0.02, 0, g, 40); m.castShadow = false; },
  rug_rect: ({ kit, g, c }) => { const m = kit.box(c('rug', 0xe9d7b8), 3.6, 0.03, 2.4, 0, 0.02, 0, g); m.castShadow = false; },
  coffee_table: ({ kit, g, c }) => { kit.box(c('wood', 0x3a2f28), 1.6, 0.42, 0.7, 0, 0.22, 0, g); kit.sphere(c('vase', 0xf2c94c), 0.12, 0.3, 0.55, 0, g); },
  tv_rack: ({ kit, g, c }) => { kit.box(c('rack', 0x2b2f3a), 0.5, 0.6, 4.6, 0.1, 0.3, 0, g); kit.box(c('tv', 0x111318), 0.08, 1.3, 2.6, -0.1, 1.4, 0, g); kit.box(c('screen', 0x3a6fb0), 0.02, 1.15, 2.45, -0.15, 1.4, 0, g); },
  kitchen_island: ({ kit, g, c }) => { kit.box(c('body', 0xfafafa), 1.0, 0.9, 1.5, 0, 0.45, 0, g); kit.box(c('top', 0x2f2f2f), 1.1, 0.06, 1.6, 0, 0.92, 0, g); },
  hammock: ({ kit, g, c }) => {
    kit.box(c('post', 0x6b4a33), 0.15, 1.6, 0.15, -1.2, 0.8, 0, g); kit.box(c('post', 0x6b4a33), 0.15, 1.6, 0.15, 1.2, 0.8, 0, g);
    kit.box(c('fabric', 0xe8a85a), 2.3, 0.12, 0.8, 0, 0.62, 0, g); kit.box(c('stripe', 0xd46a5a), 2.3, 0.04, 0.82, 0, 0.7, 0, g);
  },
  telescope: ({ kit, g, c }) => { kit.box(c('stand', 0x444a66), 0.08, 1.2, 0.08, 0, 0.6, 0, g); kit.box(c('tube', 0xc0c7e0), 0.18, 0.18, 0.9, 0, 1.3, 0, g).rotation.x = -0.6; },
  moon_table: ({ kit, g, c }) => {
    kit.cyl(c('top', 0xf2ead8), 0.5, 0.5, 0.06, 0, 0.74, 0, g, 24); kit.box(c('leg', 0x8c7a66), 0.08, 0.72, 0.08, 0, 0.36, 0, g);
    kit.box(c('candle', 0xfff0c0), 0.06, 0.16, 0.06, -0.15, 0.85, -0.05, g); kit.box(c('candle', 0xfff0c0), 0.06, 0.16, 0.06, 0.15, 0.85, 0.1, g);
  },
  garden_bed: ({ kit, g, c }) => { kit.box(c('soil', 0x6b4a33), 1.3, 0.45, 1.5, 0, 0.22, 0, g); [[-0.25, -0.35, 0x5fae6a], [0.25, 0.15, 0xe86a8a], [-0.15, 0.35, 0xf2c94c]].forEach(([x, z, col]) => kit.sphere(col ?? 0, 0.25, x ?? 0, 0.6, z ?? 0, g)); },
  grill: ({ kit, g, c }) => { kit.box(c('body', 0x3a3a3a), 1.1, 0.8, 0.7, 0, 0.4, 0, g); kit.box(0x777777, 1.0, 0.05, 0.6, 0, 0.82, 0, g); kit.box(0xe85d3a, 0.8, 0.04, 0.4, 0, 0.86, 0, g); },
  swing: ({ kit, g, c }) => {
    kit.box(c('wood', 0x8a6244), 0.1, 2, 0.1, -0.6, 1, 0, g); kit.box(c('wood', 0x8a6244), 0.1, 2, 0.1, 0.6, 1, 0, g); kit.box(c('wood', 0x8a6244), 1.3, 0.1, 0.1, 0, 2, 0, g);
    kit.box(c('seat', 0xe8a85a), 0.7, 0.06, 0.35, 0, 0.55, 0.55, g); kit.box(0x555555, 0.02, 1.4, 0.02, -0.25, 1.3, 0.25, g); kit.box(0x555555, 0.02, 1.4, 0.02, 0.25, 1.3, 0.25, g);
  },
  pet_house: ({ kit, g, c }) => { kit.box(c('wall', 0xd98a5a), 1.0, 0.9, 1.0, 0, 0.45, 0, g); kit.cone(c('roof', 0xb0503a), 0.85, 0.5, 0, 1.15, 0, g, 4).rotation.y = Math.PI / 4; kit.box(0x2b2f3a, 0.4, 0.5, 0.05, 0, 0.3, 0.51, g); },
  tree: ({ kit, g, c }) => { kit.sphere(c('leaves', 0x4f9a5a), 0.8, 0, 1.5, 0, g); kit.box(c('trunk', 0x6b4a33), 0.2, 1.2, 0.2, 0, 0.6, 0, g); },
  sunbed: ({ kit, g, c }) => { kit.box(c('cushion', 0xffffff), 0.7, 0.12, 1.8, 0, 0.4, 0, g); kit.box(c('cushion', 0xffffff), 0.7, 0.5, 0.12, 0, 0.6, -0.85, g); kit.box(c('base', 0x6b6b6b), 0.6, 0.35, 0.08, 0, 0.17, 0, g); },
  umbrella: ({ kit, g, c }) => { kit.box(c('pole', 0xdddddd), 0.06, 2.2, 0.06, 0, 1.1, 0, g).castShadow = false; kit.cone(c('top', 0xf28c5a), 1.1, 0.4, 0, 2.3, 0, g); },
  pool_bar: ({ kit, g, c }) => { kit.box(c('wood', 0x8a6244), 0.8, 1.1, 2.6, 0, 0.55, 0, g); kit.box(c('top', 0xf2ead8), 0.9, 0.06, 2.7, 0, 1.12, 0, g); kit.box(0xff8fb0, 0.1, 0.2, 0.1, -0.2, 1.25, -0.5, g); kit.box(0xffd36b, 0.1, 0.2, 0.1, -0.2, 1.25, 0.4, g); },
  flowers: ({ kit, g, c }) => { kit.cyl(c('vase', 0x8fc9e8), 0.09, 0.07, 0.22, 0, 0.11, 0, g, 12); [[0, 0.32, 0], [0.08, 0.28, 0.05], [-0.07, 0.3, -0.04]].forEach(([x, y, z], i) => kit.sphere(i ? 0xffd36b : c('bloom', 0xff7aa8), 0.07, x ?? 0, y ?? 0, z ?? 0, g)); },
  frame: ({ kit, g, c, framePhoto, vipFrame }) => {
    kit.box(vipFrame ? 0xd4a537 : c('frame', 0x8a6244), 1.0, 0.8, 0.05, 0, 0, 0, g);
    const canvas = kit.own(new THREE.MeshStandardMaterial({ color: framePhoto ? 0xffffff : c('canvas', 0xf3d6c8), roughness: 0.6 }));
    if (framePhoto) { const loader = new THREE.TextureLoader(); loader.setCrossOrigin('anonymous'); loader.load(framePhoto, t => {
      t.colorSpace = THREE.SRGBColorSpace; canvas.map = kit.own(t);
      // VIP: crisp at the isometric angle (renderer clamps anisotropy) and self-lit so wall shade never dims the photo.
      if (vipFrame) { t.anisotropy = 16; canvas.emissive.set(0xffffff); canvas.emissiveMap = t; canvas.emissiveIntensity = 0.85; canvas.roughness = 1; }
      canvas.needsUpdate = true; }); }
    const pic = new THREE.Mesh(kit.geo('framePic', () => new THREE.PlaneGeometry(0.86, 0.66)), canvas); pic.position.z = 0.03; g.add(pic);
  },
  guitar: ({ kit, g, c }) => {
    const body = new THREE.Group(); body.rotation.z = 0.12; g.add(body);
    kit.cyl(c('body', 0xc8823a), 0.2, 0.2, 0.1, 0, 0.25, 0, body, 18).rotation.x = Math.PI / 2; kit.cyl(c('body', 0xc8823a), 0.15, 0.15, 0.1, 0, 0.5, 0, body, 18).rotation.x = Math.PI / 2;
    kit.box(c('neck', 0x4a3326), 0.07, 0.55, 0.05, 0, 0.88, 0, body); kit.cyl(0x2b1d16, 0.05, 0.05, 0.11, 0, 0.32, 0.01, body, 12).rotation.x = Math.PI / 2;
  },
  aquarium: ({ kit, g, c }) => {
    kit.box(c('stand', 0x3a2f28), 1.0, 0.7, 0.5, 0, 0.35, 0, g);
    const glass = new THREE.Mesh(kit.geo('aquaGlass', () => new THREE.BoxGeometry(0.96, 0.55, 0.46)), kit.own(new THREE.MeshStandardMaterial({ color: c('water', 0x5fc8e8), transparent: true, opacity: 0.55, roughness: 0.1 })));
    glass.position.y = 0.98; g.add(glass); [[-0.2, 0.95, 0xff8a3d], [0.15, 1.05, 0xffd36b], [0.25, 0.88, 0xff6b8a]].forEach(([x, y, col]) => kit.sphere(col ?? 0, 0.05, x ?? 0, y ?? 0, 0.05, g));
  },
  lanterns: ({ kit, g }) => {
    kit.box(0x4a3a2a, 6, 0.02, 0.02, 0, 0.1, 0, g).castShadow = false;
    const glow = kit.own(new THREE.MeshStandardMaterial({ color: 0xffd08a, emissive: 0xffb057, emissiveIntensity: 1 }));
    for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(kit.geo('lantern', () => new THREE.SphereGeometry(0.11, 10, 8)), glow); m.position.set(-2.7 + i * 0.9, -0.05 - (i % 2) * 0.12, 0); g.add(m); }
  },
  flamingo: ({ kit, g, c }) => { kit.box(0x333333, 0.02, 0.55, 0.02, 0, 0.27, 0, g); kit.sphere(c('body', 0xff7aa0), 0.16, 0, 0.62, 0, g); kit.box(c('body', 0xff7aa0), 0.04, 0.26, 0.04, 0.1, 0.82, 0, g); kit.sphere(c('body', 0xff7aa0), 0.06, 0.12, 0.96, 0.02, g); },
  mushrooms: ({ kit, g, c }) => { [[0, 0, 1], [0.22, 0.15, 0.7], [-0.18, 0.2, 0.6]].forEach(([x, z, s]) => { kit.cyl(c('stem', 0xf4ead8), 0.04 * (s ?? 1), 0.05 * (s ?? 1), 0.2 * (s ?? 1), x ?? 0, 0.1 * (s ?? 1), z ?? 0, g, 10); kit.cone(c('cap', 0xe0453a), 0.13 * (s ?? 1), 0.12 * (s ?? 1), x ?? 0, 0.24 * (s ?? 1), z ?? 0, g, 12); }); },
};

/** One 3D object for an instance, placed by its transform; lights included. Unknown models fall back to a labelled crate. */
export function buildFurniture(inst: FurnitureInstance, def: FurnitureDef, kit: Kit, framePhoto: string | null, vipFrame = false): THREE.Group {
  const g = new THREE.Group(); g.name = `furniture:${inst.id}`; g.userData = { instanceId: inst.id, defKey: def.key };
  const colors = def.variants.find(v => v.key === inst.variant)?.colors ?? def.variants[0]?.colors ?? {};
  const ctx: Ctx = { kit, g, c: (k, fb) => colors[k] ?? fb, framePhoto, vipFrame };
  (MODELS[def.model] ?? (({ kit: k, g: gg }) => { k.box(0xc9b28f, def.size.w, def.size.h, def.size.d, 0, def.size.h / 2, 0, gg); }))(ctx);
  if (def.light) { const l = new THREE.PointLight(def.light.color, def.light.intensity, 6); l.position.y = def.light.y; l.name = 'lampLight'; g.add(l); }
  const { scale } = furnitureTransform(inst, def);
  g.position.set(inst.x, inst.y, inst.z); g.rotation.y = inst.rotation; g.scale.setScalar(scale);
  return g;
}

/** Switches a lamp instance on/off (light + glowing shade). */
export function setLamp(g: THREE.Object3D | undefined, on: boolean, intensity: number) {
  if (!g) return;
  const light = g.getObjectByName('lampLight'); if (light instanceof THREE.PointLight) light.intensity = on ? intensity : 0;
  const s = g.getObjectByName('lampShade'); if (s instanceof THREE.Mesh && s.material instanceof THREE.MeshStandardMaterial) s.material.emissiveIntensity = on ? 0.6 : 0;
}

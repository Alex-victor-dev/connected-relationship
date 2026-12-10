import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { FURNITURE } from '@/lib/furniture/catalog';
import type { FurnitureInstance } from '@/lib/furniture/types';
import { makeKit } from './kit';
import { buildFurniture } from './furniture-models';

/** Turntable preview of one catalog item; owns and frees every GPU resource on unmount. */
export default function FurniturePreview({ defKey }: { defKey: string }) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = host.current, def = FURNITURE[defKey];
    if (!el || !def) return;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    const size = () => { const w = el.clientWidth || 260, h = el.clientHeight || 220; renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); };
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(35, 1, 0.05, 50);
    const materials = new Map<number, THREE.MeshStandardMaterial>(), kit = makeKit(materials);
    scene.add(new THREE.HemisphereLight(0xffffff, 0xb8a58c, 1.6));
    const sun = new THREE.DirectionalLight(0xffffff, 1.4); sun.position.set(2, 4, 3); scene.add(sun);
    const inst: FurnitureInstance = { id: 'preview', version: 1, defKey, scene: 'quarto', x: 0, z: 0, y: 0, rotation: 0, level: 1, variant: def.variants[0]?.key ?? 'default', parentId: null, source: { kind: 'builtin' } };
    const model = buildFurniture(inst, def, kit, null); scene.add(model);
    const box = new THREE.Box3().setFromObject(model), c = box.getCenter(new THREE.Vector3()), r = Math.max(box.getSize(new THREE.Vector3()).length() / 2, 0.2);
    camera.position.set(c.x, c.y + r * 0.8, c.z + r * 3); camera.lookAt(c);
    el.appendChild(renderer.domElement); size();
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0; const tick = () => { if (!still) model.rotation.y += 0.01; renderer.render(scene, camera); raf = requestAnimationFrame(tick); }; tick();
    window.addEventListener('resize', size);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', size); kit.dispose(); materials.forEach(m => m.dispose()); renderer.dispose(); renderer.domElement.remove(); };
  }, [defKey]);
  return <div ref={host} data-testid="furniture-preview" className="h-56 w-full overflow-hidden rounded-lg bg-muted" role="img" aria-label="Prévia 3D girando" />;
}

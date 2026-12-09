import * as THREE from 'three';
import type { Finish, Surface, SurfaceChoices } from '@/lib/furniture/surfaces';

/** Edits only tagged shell materials/UVs, never furniture, transforms or collision data. */
export function surfaceMaterials(scene: THREE.Scene, host: HTMLElement) {
  const meshes: Record<Surface, THREE.Mesh[]> = { floor: [], wall: [] };
  const originals = new Map<THREE.Mesh, { geometry: THREE.BufferGeometry; material: THREE.Material | THREE.Material[] }>();
  const resources = new Map<Surface, { texture: THREE.CanvasTexture; material: THREE.MeshStandardMaterial; key: string }>();
  scene.traverse(object => {
    const surface: unknown = object.userData['surface'];
    if (!(object instanceof THREE.Mesh) || (surface !== 'floor' && surface !== 'wall')) return;
    meshes[surface].push(object);
    originals.set(object, { geometry: object.geometry, material: object.material });
    const geometry = object.geometry.clone();
    const positions = geometry.getAttribute('position'), normals = geometry.getAttribute('normal'), uv = geometry.getAttribute('uv');
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i) + object.position.x, y = positions.getY(i) + object.position.y, z = positions.getZ(i) + object.position.z;
      uv.setXY(i, Math.abs(normals.getX(i)) > 0.5 ? z : x, Math.abs(normals.getY(i)) > 0.5 ? z : y);
    }
    object.geometry = geometry;
  });
  const clear = (surface: Surface) => { const previous = resources.get(surface); if (previous) { previous.texture.dispose(); previous.material.dispose(); resources.delete(surface); } };
  const apply = (surface: Surface, finish: Finish) => {
    const key = `${finish.color}:${finish.pattern}`;
    if (!meshes[surface].length || resources.get(surface)?.key === key) return;
    const css = getComputedStyle(host);
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 128;
    const context = canvas.getContext('2d'); if (!context) return;
    context.fillStyle = css.getPropertyValue(`--finish-${finish.color}`).trim(); context.fillRect(0, 0, 128, 128);
    context.strokeStyle = css.getPropertyValue('--finish-seam').trim(); context.lineWidth = 2;
    context.beginPath();
    if (finish.pattern === 'planks' || finish.pattern === 'panels') {
      for (let x = 0; x < 128; x += finish.pattern === 'planks' ? 32 : 64) { context.moveTo(x, 0); context.lineTo(x, 128); }
      if (finish.pattern === 'planks') { context.moveTo(0, 64); context.lineTo(32, 64); context.moveTo(64, 32); context.lineTo(96, 32); }
    } else if (finish.pattern === 'tiles') {
      for (let i = 0; i < 128; i += 64) { context.moveTo(i, 0); context.lineTo(i, 128); context.moveTo(0, i); context.lineTo(128, i); }
    } else if (finish.pattern === 'brick') {
      for (let y = 0; y < 128; y += 32) {
        context.moveTo(0, y); context.lineTo(128, y);
        for (let x = (y / 32 % 2) * 32; x < 128; x += 64) { context.moveTo(x, y); context.lineTo(x, y + 32); }
      }
    }
    context.stroke();
    const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    const material = new THREE.MeshStandardMaterial({ map: texture, roughness: surface === 'floor' && finish.pattern === 'tiles' ? 0.5 : 0.85 });
    meshes[surface].forEach(mesh => { mesh.material = material; });
    clear(surface); resources.set(surface, { texture, material, key });
  };
  return {
    apply(choices: Partial<SurfaceChoices>) { for (const surface of ['floor', 'wall'] as const) { const finish = choices[surface]; if (finish) apply(surface, finish); } },
    dispose() {
      originals.forEach((original, mesh) => { mesh.geometry.dispose(); mesh.geometry = original.geometry; mesh.material = original.material; });
      clear('floor'); clear('wall'); originals.clear();
    },
  };
}

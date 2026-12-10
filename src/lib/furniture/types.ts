import type { RoomArea } from '@/lib/room';
import type { Action3D, Box2, P2, Scene3D } from '@/lib/room3d';

/** Where an object lives: on the floor under others, as base furniture, on top of a surface, on a wall or hanging from the ceiling. */
export type FurnitureLayer = 'floor' | 'base' | 'surface' | 'wall' | 'ceiling';
export type FurnitureCategory = 'sofa' | 'bed' | 'table' | 'storage' | 'outdoor' | 'decor' | 'light' | 'kitchen' | 'leisure';

/** Collision volume in the object's local frame (origin = object centre on the floor, before rotation). */
export type LocalCollider = Box2 & { h: number; /** Uses the object's elasticity when landed on. */ elastic?: boolean };
/** Something a person can do at the object. area/anchor/facing are local and follow the object when it moves or rotates. */
export type FurnitureInteraction = {
  key: string; label: string; action: Action3D; area: Box2; anchor?: P2; facing?: number;
  /** Both partners can do it together. */ shared?: boolean; romantic?: boolean; minLevel?: number;
};
/** Pose slot for animations (lying, sitting, spooning, kissing, jumping), local to the object. */
export type AnimationAnchor = { key: string; pose: 'lie' | 'sit' | 'spoon' | 'kiss' | 'jump'; x: number; y: number; z: number; facing: number };
export type FurnitureVariant = { key: string; label: string; colors: Readonly<Record<string, number>> };
/** One upgrade step. Higher levels may change looks (scale), capacity, comfort and unlock interactions. */
export type FurnitureLevel = { level: number; label: string; comfort: number; capacity?: number; upgradeCost?: number; scale?: number };

export type FurnitureDef = {
  key: string; label: string; emoji: string; category: FurnitureCategory;
  /** Render recipe key (see components/cantinho3d/furniture-models.ts). */ model: string;
  layer: FurnitureLayer; areas: readonly RoomArea[];
  size: { w: number; d: number; h: number }; weight: number;
  physics: { elasticity: number; rigid: boolean; walkable: boolean; jumpable: boolean };
  /** Height of the top surface other objects can rest on (stacking), if any. */ supportHeight?: number;
  /** Can rest on another object's support surface (vase on a table). */ stackable: boolean;
  capacity: number;
  colliders: readonly LocalCollider[]; interactions: readonly FurnitureInteraction[]; anchors: readonly AnimationAnchor[];
  variants: readonly FurnitureVariant[]; levels: readonly FurnitureLevel[];
  /** Shop link: purchases of shopKey become instances. cost 0 = comes with the house. */
  price: { shopKey?: string; cost: number; resellable: boolean };
  light?: { y: number; intensity: number; color: number };
};

/** Contract of one owned or built-in object placed in the world. Stable id + version for future optimistic saves. */
export type FurnitureInstance = {
  id: string; version: number; defKey: string; scene: Scene3D;
  x: number; z: number; /** Feet height; resolved from the parent's support surface when parentId is set. */ y: number;
  rotation: number; level: number; variant: string; parentId: string | null;
  source: { kind: 'builtin' } | { kind: 'purchase'; itemKey: string; unit: number };
  label?: string;
  /** Kept in the couple's inventory: not drawn, no collisions or interactions. */
  stored?: boolean;
  /** Set on the home-room entry when the piece now lives in another room. */
  movedTo?: Scene3D;
};

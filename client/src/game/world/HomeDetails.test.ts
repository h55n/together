import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { MaterialLibrary } from './MaterialLibrary';
import { dressHome } from './HomeDetails';

describe('home surface dressing', () => {
  it('adds painterly surface accents and preserves the two warm practical lights', () => {
    const materials = new MaterialLibrary();
    const root = new THREE.Group();

    dressHome(root, materials, 0, 0, 0, 11, 9);

    expect(root.getObjectByName('decor:art-frame-east')).toBeInstanceOf(THREE.Mesh);
    expect(root.getObjectByName('decor:art-leaf-east')).toBeInstanceOf(THREE.Mesh);
    expect(root.getObjectByName('decor:table-bowl')).toBeInstanceOf(THREE.Mesh);
    expect(root.getObjectByName('decor:rug-woven-band')).toBeInstanceOf(THREE.Mesh);
    expect(root.children.filter(child => child instanceof THREE.PointLight)).toHaveLength(2);
    expect(root.children.every(child => child instanceof THREE.Mesh || child instanceof THREE.Light)).toBe(true);

    materials.dispose();
  });
});

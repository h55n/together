import * as THREE from 'three';

function grainAt(x: number, y: number): number {
  let hash = Math.imul(x + 3877, 0x27d4eb2d) ^ Math.imul(y + 769, 0x165667b1);
  hash = Math.imul(hash ^ (hash >>> 15), 0x85ebca6b);
  return ((hash ^ (hash >>> 13)) >>> 0) / 0xffffffff;
}

/** Smooth, periodic pigment variation so each repeat meets its neighbours. */
function pigmentAt(u: number, v: number, columns: number, rows: number): number {
  const x = u * columns, y = v * rows;
  const col = Math.floor(x), row = Math.floor(y);
  const sx = THREE.MathUtils.smoothstep(x - col, 0, 1);
  const sy = THREE.MathUtils.smoothstep(y - row, 0, 1);
  const nextCol = (col + 1) % columns, nextRow = (row + 1) % rows;
  return THREE.MathUtils.lerp(
    THREE.MathUtils.lerp(grainAt(col, row), grainAt(nextCol, row), sx),
    THREE.MathUtils.lerp(grainAt(col, nextRow), grainAt(nextCol, nextRow), sx),
    sy,
  ) - 0.5;
}

/** Deterministic painterly tiles generated without external assets. */
export function createSurfaceTexture(kind: 'mineral' | 'plaster' | 'wood' | 'paving' | 'grass' | 'asphalt'): THREE.DataTexture {
  const size = 256;
  const data = new Uint8Array(size * size * 4);
  let seed = 7419;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const noise = seed / 4294967296;
      const ax = x / size * Math.PI * 2, ay = y / size * Math.PI * 2;
      const brush = Math.sin(ax * 3 + Math.sin(ay * 2)) * Math.cos(ay * 4) * 8;
      const wash = pigmentAt(x / size, y / size, 5, 7);
      const stipple = pigmentAt(x / size, y / size, 31, 29);
      const mottling = wash * 20 + stipple * 9;
      let value = 222 + noise * 22 + brush + mottling;
      let red = 1, green = 1, blue = 1;
      if (kind === 'wood') {
        const plank = Math.floor(x / 64);
        const grain = Math.sin(ax * 18 + Math.sin(ay * 3) * 0.5 + wash * 2);
        value = 233 + noise * 5 + (grainAt(plank, 42) - 0.5) * 18 - 12 * grain ** 4 + stipple * 13;
        if (x % 64 === 0) value -= 27;
        if (x % 64 === 1) value += 8;
        blue = .94;
      }
      if (kind === 'plaster') value = 241 + wash * 17 + stipple * 10 + brush * .25 + noise * 5;
      if (kind === 'paving') {
        const row = Math.floor(y / 32), shiftedX = (x + row % 2 * 32) % size;
        value = 230 + wash * 12 + stipple * 11 + noise * 7 + (grainAt(Math.floor(shiftedX / 64), row) - 0.5) * 27;
        if (y % 32 < 2 || shiftedX % 64 < 2) value = 185 + noise * 12;
        else if (y % 32 === 2 || shiftedX % 64 === 2) value += 8;
        blue = .96;
      }
      if (kind === 'grass') {
        const blades = Math.sin(ax * 33 + Math.sin(ay * 19)) * Math.cos(ay * 29) * 9;
        value = 218 + noise * 18 + brush + mottling + blades;
        red = .95; blue = .89;
      }
      if (kind === 'asphalt') {
        value = 225 + noise * 11 + mottling * .7 + (noise > .96 ? -24 : 0);
        red = .96;
      }
      const index = (y * size + x) * 4;
      data[index] = Math.min(255, value * red); data[index + 1] = Math.min(255, value * green); data[index + 2] = Math.min(255, value * blue); data[index + 3] = 255;
    }
  }
  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.repeat.set(kind === 'plaster' ? 3 : 8, kind === 'wood' ? 2 : 8);
  texture.needsUpdate = true;
  return texture;
}

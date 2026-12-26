import { describe, expect, it } from 'vitest';
import { resolveRenderMode } from './renderMode';

describe('render mode', () => {
  it('defaults to the full render path', () => {
    expect(resolveRenderMode('')).toBe('full');
    expect(resolveRenderMode('?renderer=webgl2&worldReview=1')).toBe('full');
  });

  it('a run can skip the renderer entirely', () => {
    expect(resolveRenderMode('?render=none')).toBe('none');
    expect(resolveRenderMode('?renderer=webgl2&render=none')).toBe('none');
    expect(resolveRenderMode('?render=None')).toBe('full');
  });

  it('only light mode is opt-in by name', () => {
    expect(resolveRenderMode('?render=light')).toBe('light');
    expect(resolveRenderMode('?renderer=webgl2&render=light')).toBe('light');
    expect(resolveRenderMode('?render=full')).toBe('full');
    expect(resolveRenderMode('?render=Light')).toBe('full');
  });
});

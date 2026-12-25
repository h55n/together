export type RenderMode = 'full' | 'light';

/**
 * `?render=light` is an explicit opt-in for acceptance runs on software renderers.
 * The full render path stays the default: anything that does not ask for light mode
 * gets exactly the renderer, shadows and post effects it got before.
 */
export function resolveRenderMode(search: string): RenderMode {
  return new URLSearchParams(search).get('render') === 'light' ? 'light' : 'full';
}

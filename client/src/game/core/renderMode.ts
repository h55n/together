export type RenderMode = 'full' | 'light' | 'none';

/**
 * `?render=light` draws at reduced cost and `?render=none` skips the renderer entirely;
 * both are explicit opt-ins for acceptance runs on software renderers.
 * The full render path stays the default: anything that does not ask for light mode
 * gets exactly the renderer, shadows and post effects it got before.
 */
export function resolveRenderMode(search: string): RenderMode {
  const requested = new URLSearchParams(search).get('render');
  if (requested === 'none') return 'none';
  if (requested === 'light') return 'light';
  return 'full';
}

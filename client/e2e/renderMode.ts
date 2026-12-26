import { expect, type Page } from '@playwright/test';

/**
 * Render mode for the browser acceptance runs.
 *
 * The full render path is the default. A run opts into the light path by setting
 * TOGETHER_E2E_LIGHT=1 (CI does this explicitly); the spec then navigates with
 * `?render=none` and asserts the client reports that mode, so a report always says
 * which path produced it. Presence, movement and reconnect assertions are untouched.
 */
export const lightRender = process.env.TOGETHER_E2E_LIGHT === '1';
export const renderMode = lightRender ? 'none' : 'full';
/** What the run actually exercised, for the test annotation and the report. */
export const renderProfile = lightRender
  ? 'headless: no renderer at all (scene, physics and sockets still run), no shadows, no post effects, no near vegetation, residency 3 chunks'
  : 'full: the default scene and render path';

export function worldUrl(): string {
  const params = new URLSearchParams({ renderer: 'webgl2', worldReview: '1' });
  if (lightRender) params.set('render', 'none');
  return `/?${params.toString()}`;
}

export async function expectRenderMode(page: Page): Promise<void> {
  await expect(page.locator('html')).toHaveAttribute('data-render-mode', renderMode);
}

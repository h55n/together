# Together V1 — Verification Record

## Current connected baseline

As of **2026-09-20**, the recovery branch has a fully green connected CI baseline after the production-readiness/auth/network hardening pass:

- Branch: `fix/audit-recovery-2026-09-17`
- Verified HEAD: `5c08f8106ab1fa1914afee3ca1bf59aa9b1ea073`
- GitHub Actions run: `35490206098`
- Result: **SUCCESS**

CI runs on Node 24 and installs the committed dependency graph with:

```bash
corepack enable
pnpm install --frozen-lockfile
```

The exact verified gate is:

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm validate
pnpm validate:repo
pnpm build
pnpm --filter @together/client exec playwright install --with-deps chromium
pnpm test:e2e
```

All steps above passed on the verified HEAD.

## Browser suite: what CI runs and what the real check is

GitHub-hosted runners have no GPU, so the full render path runs the world at about 1 fps and the specs' UI waits time out there: on 27 December a shard of the full suite ran 11 specs in 32 minutes and 9 failed on expectation timeouts, retries included, and the earlier single-job version never finished at all (13 of 37 specs started in 38 minutes before the job's cap).

The repository already has the answer to that: the acceptance profile with no renderer. `TOGETHER_E2E_LIGHT=1` makes a spec navigate with `?render=none`, which builds the scene, runs physics and keeps the sockets through a stub renderer that draws nothing (`client/e2e/renderMode.ts`). CI sets that variable, and the specs in the smoke set navigate through `worldUrl()` so the profile actually reaches them.

CI runs this smoke subset, picked by what a regression in each would cost:

| Spec | What a failure there means |
|---|---|
| `multiplayer-household.spec.ts` | two real browsers no longer share one household and replicate movement; the six-context soak is excluded and stays local |
| `world-motion-polish.spec.ts` | walking, jogging and stopping no longer work, or the world starts logging render errors |
| `world-rental-recovery.spec.ts` | a lost reply to a rental is no longer reconciled after a reload (the checked-out kayak leg is excluded and stays local) |

Two kinds of test stay in the local check because they need frames to be drawn: the ones that assert the rendered image (`world-visible`, the art-review captures, the benchmarks, the weather visuals), and the ones that wait for a proximity prompt to appear as the player stands somewhere (the six-context soak, the checked-out kayak leg, and `world-jobs`). They are excluded rather than weakened to fit CI.

The real check is the full suite, run locally on a machine with a GPU:

```bash
pnpm install --frozen-lockfile
pnpm build
pnpm --filter @together/client exec playwright install --with-deps chromium
pnpm test:e2e
```

Record that run here when it is part of a release check. Bringing the full coverage back into CI means a GPU runner, which is a spend decision rather than a configuration change.

## Container candidate: a gate that had never run

`container-candidate` builds the server and web images without deployment credentials and then checks what the packaged server can actually do. Until 27 December it had never executed. Every run since October stopped in `verify`, and a job that needs `verify` is skipped rather than failed, so the step's correctness was never tested and its silence was read as success.

The first time it ran, it failed on its own working directory, not on the image. The check imported `@together/shared` from `/app`, but pnpm installs the workspace links in `/app/server/node_modules`, so the bare import threw `ERR_MODULE_NOT_FOUND` while the server's own imports resolved normally. It now runs from `/app/server`, which is how the container's `CMD` resolves its packages at startup. Two lessons worth keeping: a skipped job is not a passing job, and a check that has never failed has not been shown to work.

## Browser/runtime evidence

The Playwright gate boots the real client and server with documented local-development auth and runs three Chromium acceptance tests. It enters solo Amaya Bay through the player-facing onboarding flow, waits for a playable engine, rejects browser runtime errors, samples the rendered canvas to reject an empty/flat frame, verifies W changes the live Rapier player position, and verifies V switches first-person → third-person.

It also runs a real two-browser Couple flow through identity, household creation/join, shared property selection, world entry and replicated movement; and a six-browser Friends flow through six-member joining, majority property selection, five remote avatars visible to the host, replicated movement and one client reload/reconnect. The complete browser suite passed 3/3 tests in 4.6 minutes on run `35490206098`.

GitHub's headless runner uses the explicit `?renderer=webgl2` compatibility mode for this E2E because its virtual GPU is not a reliable WebGPU target. Normal application startup remains WebGPU-first and is protected by the `GameCanvas` lifecycle regression suite.

The current browser gate also verifies the recovery of a real StrictMode/Rapier failure: development StrictMode previously started two overlapping asynchronous `GameEngine.create()` calls, which could leave Rapier wrappers pointing at an invalid/disposed WASM world. Engine creation is now serialized, the StrictMode regression passes, and the playable-frame E2E is green. First-playable startup now performs a bounded five-nearest-chunk warmup, one hidden physics settle and renderer prewarm before input/gameplay begins.

## Recovery regressions covered

Automated coverage now includes, among the broader domain suite:

- WebGPU-first normal renderer selection and explicit WebGL2 compatibility selection;
- React StrictMode engine creation ownership/lifecycle;
- authoritative realtime home refresh;
- weather UI reactivity;
- input reset on browser focus loss;
- camera/movement math;
- streamed terrain collider ownership and disposal;
- starter-property/world-geometry clearance;
- shared world-space street/path network and procedural dressing clearance;
- static batching for streamed structural dressing and vegetation;
- ambient NPC instancing and dynamic instance updates;
- first playable browser frame without recorded runtime errors;
- real-browser keyboard movement through Rapier and first-person → third-person camera toggle.

## Historical sandbox-safe verification

The original handoff sandbox could not install the declared Node 24/pnpm dependency graph because registry/DNS access was unavailable. `node tools/verify-sandbox.mjs` existed to provide partial offline evidence there.

That historical limitation is **not** a current repository blocker. Connected GitHub Actions now performs the authoritative clean/frozen install, full TypeScript/lint/test/validation/build gate, and Chromium E2E.

## Connected WebGL2 diagnostic snapshot

The earlier connected baseline run `35433112762` published this first-playable WebGL2 compatibility sample after the bounded warmup. It remains useful diagnostic evidence, but it is not a fresh target-hardware benchmark for the current head:

- FPS: **88.7**
- smoothed CPU frame: **11.3 ms**
- p95 frame: **17.2 ms**
- p99 frame: **18.2 ms**
- frames >33 ms / >50 ms: **0 / 0**
- draw calls: **148**
- triangles: **223,782**
- meshes: **419**
- instanced meshes / instances: **2 / 64**
- active colliders: **107**
- active / visual chunks at sample time: **20 / 9**
- visible-gameplay render max: **5.8 ms**
- visible-gameplay physics max: **0.4 ms**

The hidden warmup itself recorded a 32.2 ms physics settle and 59.3 ms aggregate preload commit maximum; those occur before the loading state is released. This is CI/headless WebGL2 evidence only, not a Medium 1080p target-hardware or WebGPU benchmark.

## Still requiring real-device/manual verification

The green CI baseline does **not** establish release-complete V1. The following remain outside current automated evidence:

- Medium 1080p frame-time, p95/p99, draw-call, triangle and GPU-memory measurements on Iris Xe-class hardware or the final supported-hardware definition;
- real WebGPU browser acceptance across supported desktop browsers/GPUs;
- full WebGPU/WebGL2/browser/controller matrix;
- real-device Couple/Friends latency/loss/long-duration soak beyond the automated two-context Couple and six-context Friends browser acceptance;
- simultaneous-edit/shared-kitchen multiplayer acceptance with real people/devices;
- shared kitchen concurrency with real players;
- production Supabase anonymous auth, persistence/RLS/migrations/private Memory Storage verification against a real hosted project;
- server-issued TURN/STUN voice tests across different networks;
- Quiet Walk, Shared Kitchen, Money, Rain, Moving, Memory and No-HUD PRD acceptance tests;
- Medium 1080p frame-time/draw-call/triangle measurements on an Iris Xe-class machine or equivalent.


## Current world-building pass — 2026-09-22

See [World build status](WORLD_BUILD_2026_09.md) for implemented visuals, actual verification, and outstanding work. This pass is **in progress**; `pnpm verify` and explicit-WebGL2 browser home-exit E2E pass, while finished-reference quality, full route validation, WebGPU hardware stability and optimization are not claimed. Earlier status entries below/above are historical.



For an isolated Windows browser review, start the server with `PORT=3101` and `ALLOW_DEV_AUTH=true`, then start the client with `VITE_SERVER_URL=http://127.0.0.1:3101` and `pnpm --filter @together/client exec vite --config vite.review.config.js`. Run Playwright with `TOGETHER_E2E_URL=http://127.0.0.1:5188/?renderer=webgl2&worldReview=1` against `e2e/world-visible.spec.ts` and `e2e/world-districts.spec.ts`. The `worldReview` hook exists only in a development build; district travel is for visual inspection, not evidence of a traversable route.

## World route checkpoint — 2026-09-23

Full `pnpm verify` passed after the shoreline and route changes (15 lint warnings, no errors). Explicit-WebGL2 Playwright passed `e2e/world-route.spec.ts`: the browser player with Rapier and streamed chunks traversed from the 1BHK via Lantern Street to Bay Steps in accelerated development review mode. The streamed Rapier unit test and Bay stair descent test also pass. Human-paced play and reference-quality art are still outstanding; see [World build status](WORLD_BUILD_2026_09.md).
- final production-art/audio/LOD/compression review.

Do not convert CI success into an FPS or release-quality claim until those measurements and acceptance runs exist.


## 2026-09-20 production-readiness hardening verified on current head

The green current head additionally verifies:

- production Supabase client identity strategy and Bearer-header selection;
- split-origin REST routing through `VITE_SERVER_URL`;
- production-only CORS allow-listing and fail-closed local auth;
- authenticated short-lived TURN credential generation with no browser-bundled shared secret;
- `/healthz`, `/readyz`, request IDs and structured HTTP completion logging;
- production HTTP fixed-window throttling and graceful shutdown wiring;
- 12 ordered SQL migrations, private Memory Storage bucket bootstrap and migration-contract coverage;
- server migration runner build output with advisory locking/checksums;
- 11/11 server test files / 25 tests;
- 28/28 client test files / 80 tests;
- 195 pure verification tests;
- repository integrity reporting 12 ordered migrations and no committed-secret heuristic hit.

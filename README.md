# SURVIVAL GAME

A colorful 3D obstacle-course survival game that runs in the browser on desktop and mobile.
Pick a cute bean character, choose a world, and make it across floating platforms, spinning bars,
swinging buoys, laser fences and crumbling bridges to the finish line.

Built with **React + TypeScript + Vite**, **Three.js** via **React Three Fiber** / **Drei**,
**Rapier** physics (`@react-three/rapier`) and **Zustand** for state. All art, textures, music and
sound effects are generated in code (procedural geometry, canvas textures, Web Audio), so there
are no external asset files.

---

## Quick start

Requirements: **Node.js 18+** (tested with Node 22) and npm.

```bash
npm install
```

```bash
npm run dev
```

Open the printed URL (default http://localhost:5173). The dev server also listens on your LAN
(`--host`), so you can open the "Network" URL on a phone on the same Wi‑Fi to play with touch controls.

Other scripts:

| Command             | What it does                                    |
| ------------------- | ----------------------------------------------- |
| `npm run dev`       | Start the Vite dev server with hot reload        |
| `npm run build`     | Type-check and create a production build in `dist/` |
| `npm run preview`   | Serve the production build locally              |
| `npm run typecheck` | Run the TypeScript compiler only                |

### Install it like an app (iPhone / Android)

The game is a Progressive Web App. Once it is hosted at an HTTPS address:

- **iPhone (Safari):** tap **Share → Add to Home Screen**. It gets its own icon and opens full screen.
- **Android (Chrome):** tap the menu → **Install app** (or **Add to Home screen**).

After the first visit the game also works offline (`public/sw.js` caches its files). The icon,
name and colours are in `public/manifest.webmanifest` and `public/icons/`. The service worker only
runs in production builds (`npm run build` / `npm run preview`), not in `npm run dev`.

---

## How to play

| Action        | Desktop                         | Mobile                                   |
| ------------- | ------------------------------- | ---------------------------------------- |
| Move          | `W A S D` / arrow keys          | Virtual joystick (touch anywhere on the left side) |
| Run           | Hold `Shift`                    | Push the joystick to the edge            |
| Jump          | `Space` (hold for a higher jump)| **JUMP** button                          |
| Dash          | `E` (or `Q`)                    | **DASH** button                          |
| Camera        | Drag with the mouse             | Drag on the right side of the screen     |
| Pause         | `Esc` / `P`                     | Pause button (top right)                 |

Rules:

- Every level starts with **3 lives**. Falling into the water or touching an active laser costs a life.
- You respawn at the last **checkpoint** (green flag) you reached; coins you already collected stay collected.
- At 0 lives it's **Game Over** — retry or return to the menu.
- Reach the checkered finish arch to complete the level and unlock the next one.

### Rewards & stars

| Achievement                       | Coins |
| --------------------------------- | ----- |
| First clear                       | +50   |
| No lives lost (first time)        | +30   |
| Beat the target time (first clear)| +20   |
| Replay clear                      | +10   |
| Each new star on a replay         | +15   |
| Each coin picked up in the level  | +1    |

★ finish · ★★ no lives lost **or** within target time · ★★★ both. Values live in
`src/systems/RewardManager.ts` (`REWARD_CONFIG`). Replays never pay the first-clear bonus again.

Coins unlock extra characters, colours and cosmetics. Cosmetics are visual only — they never change
speed, collider size or jump height.

### Game modes

- **Classic** — complete levels in order (playable).
- **Time Attack** — beat a level before its time limit (playable).
- **Endless**, **Extreme**, **Daily Challenge** — shown as *Coming soon*. Extreme's difficulty
  modifiers already exist in `DifficultyManager.ts`.

### Worlds

**Ocean Adventure** is fully playable with 10 levels. **Jungle, Ice, Lava and Space** each have
their own environment (visible in the World Selection 3D preview), theme colours and gravity, but
are marked *Coming soon* until their levels are authored.

---

## Project structure

```
src/
  App.tsx, main.tsx            App shell, screen routing, audio unlock
  types/game.ts                Shared types (level elements, saves, settings…)
  data/
    worlds.ts                  World definitions (theme colours, gravity, playable flag)
    levels.ts                  Level definitions (section lists + difficulty) — 10 Ocean levels
    obstacles.ts               Default tuning for each obstacle type
    characters.ts              Characters, colours and cosmetic items
    achievements.ts            Achievement definitions
  systems/
    LevelManager.ts            Course builder: turns section lists into positioned elements
    DifficultyManager.ts       Difficulty defaults, fairness limits, mode modifiers
    CollisionManager.ts        Body tags, moving-platform registry, player bridge for obstacles
    RewardManager.ts           Stars and coin rewards
    SaveManager.ts             LocalStorage save with validation/sanitising
    AudioManager.ts            Procedural Web Audio SFX + background music
    runtime.ts                 Mutable per-frame state + effects event bus (no React renders)
    input.ts                   Shared keyboard / joystick / button input state
    debug.ts                   window.__game hook used by automated tests
  store/gameStore.ts           Zustand store: screens, session, progress, settings
  hooks/                       usePlayerControls (keyboard), useGameProgress (UI polling helpers)
  components/
    game/                      GameCanvas, GameScene, Player, CharacterModel, CameraController,
                               Platform, FinishLine, Checkpoint, Coin, Effects, GameLoop, LevelRenderer
    game/obstacles/            MovingPlatform, RotatingBar, SwingingObstacle, DisappearingPlatform,
                               FallingObject, CollapsingBridge, SlipperyPlatform, PushHazard,
                               TimedGate, LaserObstacle
    worlds/                    OceanWorld, JungleWorld, IceWorld, LavaWorld, SpaceWorld, common helpers
    ui/                        MainMenu, ModeSelection, CharacterSelection, WorldSelection,
                               LevelSelection, GameplayHUD, MobileControls, PauseMenu,
                               LevelComplete, GameOver, Settings, RewardsScreen
  styles/global.css            All UI styling (responsive)
```

### Architecture notes

- **Physics**: the player is a dynamic Rapier capsule with locked rotation. Each fixed physics
  step (60 Hz) it ray-casts down for ground detection, applies acceleration-based movement
  relative to the camera, coyote time, jump buffering, variable jump height, air control and dash.
  Obstacles are kinematic or fixed Rapier bodies, so collisions are real physics contacts, not
  distance checks. Hazards use collision events to apply knockback; lasers, jets, coins,
  checkpoints and the finish use sensor colliders.
- **Moving platforms** publish their velocity in `PlatformRegistry`; the player adds the velocity
  of whatever it stands on, so it is carried along.
- **Determinism**: every timed obstacle reads `runtime.clock`, which only advances inside the
  physics step. Pausing physics pauses every obstacle and the timer.
- **Failure handling**: `failAttempt()` in the store only acts while `status === 'playing'` and
  switches to `respawning`, so one fall can never cost two lives. `GameLoop` waits 1.3 s, teleports
  the player to the checkpoint and bumps `resetToken`, which resets disappearing tiles and
  collapsing bridges. The finish trigger is guarded the same way.
- **No re-renders in the game loop**: per-frame values (position, timer, progress) live in
  `systems/runtime.ts`. The HUD polls them at 8–10 Hz.
- **Performance**: shared geometries/materials, a single instanced mesh for all particles, a
  shadow camera that follows the player, device-pixel-ratio caps, and Low/Medium/High graphics
  presets (Low disables shadows and antialiasing and reduces water and decor detail). Rendering
  switches to on-demand while paused.

---

## Extending the game

### Add a level

Levels are data. Add a `LevelDefinition` to `src/data/levels.ts`:

```ts
{
  id: 'ocean-11',
  worldId: 'ocean',
  index: 10,
  name: 'Bonus Bay',
  description: 'Short and spicy.',
  difficulty: { widthScale: 0.9, speedScale: 1.2, targetTime: 40 },
  sections: [
    { kind: 'path', length: 6, width: 6, variant: 'sand', coins: 2 },
    { kind: 'rotators', count: 2, speed: 1.5, pathWidth: 5 },
    { kind: 'checkpoint' },
    { kind: 'lasers', count: 2, period: 3.5 },
    { kind: 'path', length: 4, width: 5 },
  ],
}
```

Available section kinds: `path`, `gap`, `stepping`, `bridge`, `moving` (axis `x`/`y`/`z`), `rotators`,
`swingers`, `disappearing`, `falling`, `collapsing`, `ice`, `push`, `gates`, `lasers`, `checkpoint`.
The start platform, finish platform and finish trigger are added automatically.

Difficulty knobs (`DifficultyConfig`): `widthScale`, `gapScale`, `speedScale`, `spacingScale`,
`safeZoneLength`, `targetTime`, `timeLimit`. `DifficultyManager` clamps them to fair limits
(`FAIRNESS`: max gap 3 units, minimum path width, max speed scale), so a typo can't create an
impossible level.

### Add an obstacle type

1. Add an element interface to `LevelElement` in `src/types/game.ts`.
2. Create `src/components/game/obstacles/MyObstacle.tsx`. Use a Rapier `RigidBody`
   (`kinematicPosition` for moving parts), drive it from `runtime.clock` inside
   `useBeforePhysicsStep`, and react to the player with `isPlayer(payload.other)` in collision/sensor
   events. Use `PlayerBridge.api.knock()` / `.push()` to affect the player and
   `useObstacleReset()` to restore state on respawn.
3. Render it in `LevelRenderer.tsx` and add a section kind for it in `LevelManager.ts`.
4. Put default tuning numbers in `src/data/obstacles.ts`.

### Add a world (e.g. Jungle levels)

1. The environment already exists in `src/components/worlds/JungleWorld.tsx`; adjust decor there.
2. Author its levels in `src/data/levels.ts` (`worldId: 'jungle'`, ids `jungle-1`…) and put them in
   `LEVELS_BY_WORLD.jungle`.
3. Set `playable: true` for the world in `src/data/worlds.ts`.

For a brand-new world, add its id to `WorldId`, a `WorldDef` in `worlds.ts`, an environment
component, and a case in `WorldEnvironment.tsx`.

---

## Save data

Progress is stored in `localStorage` under `survival-game-save`: coins, level records (completed,
stars, best time, flawless), unlocked characters/cosmetics, the current loadout, achievements,
stats and settings. Loading sanitises every field and falls back to defaults, so missing,
outdated or corrupted data never crashes the game. **Settings → Reset progress…** wipes progress
after a confirmation (your audio/graphics settings are kept).

## Testing

The game exposes `window.__game` (store, runtime, level data, teleport) for automated browser
tests. During development it was checked with Playwright scripts that click through
the menus, play levels with real keyboard input (scripted bots that run, jump and time obstacles),
and check falls, respawns, game over, finish detection, rewards, unlocks and persistence after reload.

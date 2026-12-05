/**
 * Default tuning values for each obstacle type. Level sections can override
 * most of them; anything not overridden falls back to these numbers.
 */
export const OBSTACLE_DEFAULTS = {
  rotatingBar: { height: 0.55, thickness: 0.36, knockback: 7 },
  swinging: { length: 4.2, amplitude: 1.05, ballRadius: 0.75, knockback: 9 },
  disappearing: { respawn: 3.5, warnBlinkRate: 10 },
  falling: { warn: 1.4, size: 1.2, dropHeight: 12, knockback: 8 },
  collapsing: { fallSpeed: 9 },
  slippery: { slip: 0.75 },
  push: { activeRatio: 0.5 },
  gate: { openRatio: 0.5, height: 2.6 },
  laser: { height: 2.4, activeRatio: 0.45, warnTime: 0.6 },
  moving: {},
} as const;

/** Human-readable info for documentation / debug overlays. */
export const OBSTACLE_INFO: Record<string, string> = {
  moving: 'Moving platform — travels between two points on a sine curve and carries the player.',
  rotatingBar: 'Rotating bar — sweeps around a pivot; jump over it or slip past the corners.',
  swinging: 'Swinging buoy — a pendulum that knocks the player sideways.',
  disappearing: 'Disappearing tile — sinks a moment after being stepped on, returns later.',
  falling: 'Falling crate — drops from the sky after a red warning ring appears.',
  collapsing: 'Collapsing bridge — planks shake then drop after you step on them.',
  slippery: 'Slippery ice — reduces grip so you slide.',
  push: 'Water jet — pushes the player sideways while active.',
  gate: 'Timed gate — doors open and close on a fixed rhythm.',
  laser: 'Laser fence — blinks before activating; touching it costs a life.',
};

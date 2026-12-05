/**
 * Unified input state shared by keyboard, touch joystick and on-screen
 * buttons. Written by event handlers, read by the player every physics step.
 */
export const input = {
  // keyboard axes
  keys: { forward: false, back: false, left: false, right: false, run: false },
  // virtual joystick (-1..1, y positive = forward)
  stick: { x: 0, y: 0, active: false },
  /** set true on press, consumed by the player controller (jump buffer) */
  jumpPressedAt: -1,
  jumpHeld: false,
  dashPressedAt: -1,
  // camera drag deltas in pixels, consumed by the camera every frame
  look: { dx: 0, dy: 0 },
};

/** Returns the desired move vector in camera space (x = right, y = forward), length <= 1, plus run flag. */
export function readMoveInput(): { x: number; y: number; run: boolean } {
  const k = input.keys;
  let x = (k.right ? 1 : 0) - (k.left ? 1 : 0);
  let y = (k.forward ? 1 : 0) - (k.back ? 1 : 0);
  let run = k.run;
  if (input.stick.active) {
    x += input.stick.x;
    y += input.stick.y;
    // pushing the joystick to the edge counts as running
    if (Math.hypot(input.stick.x, input.stick.y) > 0.85) run = true;
  }
  const len = Math.hypot(x, y);
  if (len > 1) {
    x /= len;
    y /= len;
  }
  return { x, y, run };
}

export function pressJump() {
  input.jumpPressedAt = performance.now();
  input.jumpHeld = true;
}
export function releaseJump() {
  input.jumpHeld = false;
}
export function pressDash() {
  input.dashPressedAt = performance.now();
}

export function clearInput() {
  input.keys.forward = input.keys.back = input.keys.left = input.keys.right = input.keys.run = false;
  input.stick.x = input.stick.y = 0;
  input.stick.active = false;
  input.jumpPressedAt = -1;
  input.jumpHeld = false;
  input.dashPressedAt = -1;
  input.look.dx = input.look.dy = 0;
}

/** Drop buffered one-shot presses (jump/dash) but keep keys/joystick that are still physically held. */
export function clearBufferedActions() {
  input.jumpPressedAt = -1;
  input.dashPressedAt = -1;
  input.look.dx = input.look.dy = 0;
}

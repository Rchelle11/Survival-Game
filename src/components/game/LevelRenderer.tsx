import { memo } from 'react';
import type { BuiltLevel, LevelElement } from '../../types/game';
import { Platform } from './Platform';
import { FinishLine } from './FinishLine';
import { Checkpoint } from './Checkpoint';
import { Coin } from './Coin';
import { MovingPlatform } from './obstacles/MovingPlatform';
import { RotatingBar } from './obstacles/RotatingBar';
import { SwingingObstacle } from './obstacles/SwingingObstacle';
import { DisappearingPlatform } from './obstacles/DisappearingPlatform';
import { FallingObject } from './obstacles/FallingObject';
import { CollapsingBridge } from './obstacles/CollapsingBridge';
import { SlipperyPlatform } from './obstacles/SlipperyPlatform';
import { PushHazard } from './obstacles/PushHazard';
import { TimedGate } from './obstacles/TimedGate';
import { LaserObstacle } from './obstacles/LaserObstacle';

/** Maps level data to components. Add new obstacle types here. */
function renderElement(el: LevelElement) {
  switch (el.type) {
    case 'platform':
      return <Platform key={el.id} pos={el.pos} size={el.size} variant={el.variant} />;
    case 'moving':
      return <MovingPlatform key={el.id} el={el} />;
    case 'rotatingBar':
      return <RotatingBar key={el.id} el={el} />;
    case 'swinging':
      return <SwingingObstacle key={el.id} el={el} />;
    case 'disappearing':
      return <DisappearingPlatform key={el.id} el={el} />;
    case 'falling':
      return <FallingObject key={el.id} el={el} />;
    case 'collapsing':
      return <CollapsingBridge key={el.id} el={el} />;
    case 'slippery':
      return <SlipperyPlatform key={el.id} el={el} />;
    case 'push':
      return <PushHazard key={el.id} el={el} />;
    case 'gate':
      return <TimedGate key={el.id} el={el} />;
    case 'laser':
      return <LaserObstacle key={el.id} el={el} />;
    case 'checkpoint':
      return <Checkpoint key={el.id} pos={el.pos} index={el.index} />;
    case 'coin':
      return <Coin key={el.id} id={el.id} pos={el.pos} />;
    case 'finish':
      return <FinishLine key={el.id} pos={el.pos} size={el.size} />;
  }
}

export const LevelRenderer = memo(function LevelRenderer({ level }: { level: BuiltLevel }) {
  return <>{level.elements.map(renderElement)}</>;
});

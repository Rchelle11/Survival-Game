import type { WorldId } from '../../types/game';
import type { WorldProps } from './common';
import { OceanWorld } from './OceanWorld';
import { JungleWorld } from './JungleWorld';
import { IceWorld } from './IceWorld';
import { LavaWorld } from './LavaWorld';
import { SpaceWorld } from './SpaceWorld';

/** Picks the environment component for a world. Register new worlds here. */
export function WorldEnvironment({ worldId, ...props }: WorldProps & { worldId: WorldId }) {
  switch (worldId) {
    case 'ocean':
      return <OceanWorld {...props} />;
    case 'jungle':
      return <JungleWorld {...props} />;
    case 'ice':
      return <IceWorld {...props} />;
    case 'lava':
      return <LavaWorld {...props} />;
    case 'space':
      return <SpaceWorld {...props} />;
  }
}

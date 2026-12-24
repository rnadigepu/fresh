import { Composition } from 'remotion';
import { FridgeOpen } from './FridgeOpen';

// 6 s, portrait at iPhone proportions (1080 x 1920).
export const Root = () => (
  <Composition id="FridgeOpen" component={FridgeOpen} durationInFrames={180} fps={30} width={1080} height={1920} />
);

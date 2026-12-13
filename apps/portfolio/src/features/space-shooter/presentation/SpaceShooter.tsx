import { observer } from 'mobx-react-lite';

import type { SortieAdapters } from '../application/sortie-view';
import { useSpaceShooterStore } from '../application/useSpaceShooterStore';
import { TouchKeyboardControls } from '../infrastructure/controls/touch-keyboard-controls';
import { GpuSortieView } from '../infrastructure/gpu/gpu-sortie-view';
import { useScreenHistory } from './hooks/useScreenHistory';
import { HangarScreen } from './screens/HangarScreen';
import { MapScreen } from './screens/MapScreen';
import { ResultsScreen } from './screens/ResultsScreen';
import { SortieScreen } from './screens/SortieScreen';

/** Composition root: the canvas renderer and the input source are chosen here. */
const ADAPTERS: SortieAdapters = {
  createView: (canvas, onFailure) => new GpuSortieView(canvas, onFailure),
  createControls: surface => new TouchKeyboardControls(surface),
};

export const SpaceShooter = observer(() => {
  const store = useSpaceShooterStore();
  useScreenHistory(store);
  const { screen } = store;
  return (
    <div className="relative h-full w-full overflow-hidden bg-[#020409] text-text select-none">
      {screen.kind === 'map' && <MapScreen />}
      {screen.kind === 'hangar' && <HangarScreen />}
      {screen.kind === 'sortie' && <SortieScreen adapters={ADAPTERS} />}
      {screen.kind === 'results' && <ResultsScreen screen={screen} />}
    </div>
  );
});

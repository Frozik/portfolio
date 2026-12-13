import { useRootStore } from '../../../app/stores/StoreContext';
import { useRefcountedFeatureStore } from '../../../app/stores/useRefcountedFeatureStore';
import { SpaceShooterStore } from './SpaceShooterStore';

const STORE_KEY = 'space-shooter';

export function useSpaceShooterStore(): SpaceShooterStore {
  const rootStore = useRootStore();
  const store = rootStore.getOrCreateFeatureStore(STORE_KEY, () => new SpaceShooterStore());
  useRefcountedFeatureStore(rootStore, STORE_KEY);
  return store;
}

import { reaction } from 'mobx';
import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import { historyStep, SCREEN_PARAM, screenParamOf } from '../../application/screen-history';
import type { SpaceShooterStore } from '../../application/SpaceShooterStore';

const searchOf = (param: string | undefined): string =>
  param === undefined ? '' : `?${SCREEN_PARAM}=${param}`;

/**
 * Keeps the browser history in step with the game's screens, both ways: a new screen writes its
 * entry, and Back (or Forward) in the browser moves the game. Back from any screen lands on the
 * sector map; Back from the map leaves the game the way the player came in.
 */
export function useScreenHistory(store: SpaceShooterStore): void {
  const navigate = useNavigate();
  const location = useLocation();
  const param = new URLSearchParams(location.search).get(SCREEN_PARAM);
  /** The screen just followed the address, so the address must not be written again. */
  const followingAddress = useRef(false);
  const mounted = useRef(false);

  useEffect(
    () =>
      reaction(
        () => store.screen.kind,
        (to, from) => {
          if (followingAddress.current) {
            followingAddress.current = false;
            return;
          }
          const step = historyStep(from, to);
          const search = searchOf(screenParamOf(to));
          if (step === 'push') {
            void navigate({ search });
          } else if (step === 'replace') {
            void navigate({ search }, { replace: true });
          } else if (step === 'back') {
            void navigate(-1);
          }
        }
      ),
    [store, navigate]
  );

  useEffect(() => {
    const firstVisit = !mounted.current;
    mounted.current = true;
    const kind = store.screen.kind;
    if (param === null) {
      if (kind !== 'map') {
        followingAddress.current = true;
        store.openMap();
      }
      return;
    }
    if (firstVisit || param !== 'hangar') {
      if (param !== screenParamOf(kind)) {
        void navigate({ search: searchOf(screenParamOf(kind)) }, { replace: true });
      }
      return;
    }
    if (kind === 'map') {
      followingAddress.current = true;
      store.openHangar();
    }
  }, [param, store, navigate]);
}

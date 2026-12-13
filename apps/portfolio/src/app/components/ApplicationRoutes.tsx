import { lazy, memo, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import { Welcome } from '../../features/welcome/presentation/Welcome';
import { OverlayLoader } from '../../shared/components/OverlayLoader';
import { useAppAgentTools } from '../hooks/useAppAgentTools';
import { ErrorBoundary } from './ErrorBoundary';
import { LandingLayout } from './LandingLayout';

// The landing is the entry page: importing it statically ships it inside the
// entry script instead of behind a second request that can only start once the
// entry has run. Every other route stays lazy.
const Pendulum = lazy(() =>
  import('../../features/pendulum/presentation/Pendulum').then(m => ({ default: m.Pendulum }))
);
const WebMcp = lazy(() =>
  import('../../features/webmcp/presentation/WebMcp').then(m => ({ default: m.WebMcp }))
);
const Sudoku = lazy(() =>
  import('../../features/sudoku/presentation/Sudoku').then(m => ({ default: m.Sudoku }))
);
const Tanks = lazy(() =>
  import('../../features/tanks/presentation/Tanks').then(m => ({ default: m.Tanks }))
);
const Sun = lazy(() =>
  import('../../features/sun/presentation/Sun').then(m => ({ default: m.Sun }))
);
const Charts = lazy(() =>
  import('../../features/graphics/presentation/Charts').then(m => ({ default: m.Charts }))
);
const Timeseries = lazy(() =>
  import('../../features/timeseries/presentation/Timeseries').then(m => ({
    default: m.Timeseries,
  }))
);
const BinanceView = lazy(() =>
  import('../../features/binance-view/presentation/BinanceView').then(m => ({
    default: m.BinanceView,
  }))
);
const Stereometry = lazy(() =>
  import('../../features/stereometry/presentation/Stereometry').then(m => ({
    default: m.Stereometry,
  }))
);
const StereometryPicker = lazy(() =>
  import('../../features/stereometry/presentation/StereometryPicker').then(m => ({
    default: m.StereometryPicker,
  }))
);
const SpaceGolf = lazy(() =>
  import('../../features/space-golf/presentation/SpaceGolf').then(m => ({
    default: m.SpaceGolf,
  }))
);
const SpaceShooter = lazy(() =>
  import('../../features/space-shooter/presentation/SpaceShooter').then(m => ({
    default: m.SpaceShooter,
  }))
);
const OsmMap = lazy(() =>
  import('../../features/osm-map/presentation/OsmMap').then(m => ({
    default: m.OsmMap,
  }))
);
const SitePlanner = lazy(() =>
  import('../../features/site-planner/presentation/SitePlanner').then(m => ({
    default: m.SitePlanner,
  }))
);
const Controls = lazy(() =>
  import('../../features/controls/presentation/Controls').then(m => ({ default: m.Controls }))
);
const TableDemo = lazy(() =>
  import('../../features/table/presentation/TableDemo').then(m => ({ default: m.TableDemo }))
);
const BugReporterDemo = lazy(() =>
  import('../../features/bug-reporter/presentation/BugReporterDemo').then(m => ({
    default: m.BugReporterDemo,
  }))
);
const Transport = lazy(() =>
  import('../../features/transport/presentation/Transport').then(m => ({ default: m.Transport }))
);
const Vault = lazy(() =>
  import('../../features/vault/presentation/Vault').then(m => ({ default: m.Vault }))
);
const VaultStart = lazy(() =>
  import('../../features/vault/presentation/VaultStart').then(m => ({ default: m.VaultStart }))
);
const VaultWorkspace = lazy(() =>
  import('../../features/vault/presentation/VaultWorkspace').then(m => ({
    default: m.VaultWorkspace,
  }))
);
const Retro = lazy(() =>
  import('../../features/retro/presentation/Retro').then(m => ({ default: m.Retro }))
);
const Lobby = lazy(() =>
  import('../../features/retro/presentation/Lobby').then(m => ({ default: m.Lobby }))
);
const Room = lazy(() =>
  import('../../features/retro/presentation/Room').then(m => ({ default: m.Room }))
);
const Conf = lazy(() =>
  import('../../features/conf/presentation/Conf').then(m => ({ default: m.Conf }))
);
const ConfLobby = lazy(() =>
  import('../../features/conf/presentation/ConfLobby').then(m => ({ default: m.ConfLobby }))
);
const ConfRoom = lazy(() =>
  import('../../features/conf/presentation/ConfRoom').then(m => ({ default: m.ConfRoom }))
);
const ErrorPage = lazy(() => import('./ErrorPage').then(m => ({ default: m.ErrorPage })));
const YandexOauthCallbackPage = lazy(() =>
  import('../../shared/communication/oidc/YandexOauthCallbackPage').then(m => ({
    default: m.YandexOauthCallbackPage,
  }))
);
const InnerRoot = lazy(() => import('./InnerRoot').then(m => ({ default: m.InnerRoot })));
const CommunicationRoot = lazy(() =>
  import('./CommunicationRoot').then(m => ({ default: m.CommunicationRoot }))
);

/**
 * The route tree, shared by the browser (`Application`) and the build-time
 * prerender, which wraps it in a static router instead.
 */
export const ApplicationRoutes = memo(() => {
  useAppAgentTools();

  return (
    <ErrorBoundary>
      <Suspense fallback={<OverlayLoader />}>
        <Routes>
          <Route element={<LandingLayout />}>
            <Route index element={<Welcome />} />
          </Route>
          <Route element={<InnerRoot />}>
            <Route path="pendulum" element={<Pendulum />} />
            <Route path="sudoku/:puzzle?" element={<Sudoku />} />
            <Route path="tanks" element={<Tanks />} />
            <Route path="sun" element={<Sun />} />
            <Route path="graphics" element={<Charts />} />
            <Route path="timeseries" element={<Timeseries />} />
            <Route path="binance/:instrument?" element={<BinanceView />} />
            <Route path="stereometry" element={<StereometryPicker />} />
            <Route path="stereometry/:puzzleId" element={<Stereometry />} />
            <Route path="space-golf" element={<SpaceGolf />} />
            <Route path="space-shooter" element={<SpaceShooter />} />
            <Route path="site-planner" element={<SitePlanner />} />
            <Route path="osm-map" element={<OsmMap />} />
            <Route path="controls" element={<Controls />} />
            <Route path="table" element={<TableDemo />} />
            <Route path="bug-reporter" element={<BugReporterDemo />} />
            <Route path="transport" element={<Transport />} />
            <Route path="webmcp" element={<WebMcp />} />
            <Route path="vault" element={<Vault />}>
              <Route index element={<VaultStart />} />
              <Route path="new" element={<VaultStart />} />
              <Route path="open/*" element={<VaultStart />} />
              <Route path=":vaultId/*" element={<VaultWorkspace />} />
            </Route>
            <Route element={<CommunicationRoot />}>
              <Route path="retro" element={<Retro />}>
                <Route index element={<Lobby />} />
                <Route path=":roomId" element={<Room />} />
              </Route>
              <Route path="conf" element={<Conf />}>
                <Route index element={<ConfLobby />} />
                <Route path=":roomId" element={<ConfRoom />} />
              </Route>
            </Route>
          </Route>
          <Route path="oauth/yandex/callback" element={<YandexOauthCallbackPage />} />
          <Route path="*" element={<ErrorPage />} />
        </Routes>
      </Suspense>
    </ErrorBoundary>
  );
});

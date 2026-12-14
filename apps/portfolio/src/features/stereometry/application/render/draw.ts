import { createGpuContext } from '@frozik/utils/webgpu/createGpuContext';
import { FpsController } from '@frozik/utils/webgpu/fpsController';
import { createMsaaTextureManager } from '@frozik/utils/webgpu/msaaTextureManager';
import { RenderLayerManager } from '@frozik/utils/webgpu/renderLayerManager';
import { startRenderLoop } from '@frozik/utils/webgpu/renderLoop';
import { runGpuApp } from '@frozik/utils/webgpu/runGpuApp';
import { puzzleFramingPoints } from '../../domain/camera-fit';
import {
  computeMvpMatrix,
  computeProjectionMatrix,
  viewportAspect,
} from '../../domain/camera-projection';
import {
  FPS_IDLE,
  FPS_INTERACTION,
  FPS_RESIZE,
  KEY_PAN_VELOCITY,
  KEY_ROTATE_VELOCITY,
  KEY_ZOOM_SCALE,
  MSAA_SAMPLE_COUNT,
} from '../../domain/constants';
import { preparePuzzle } from '../../domain/geometry';
import type { FigureTopology } from '../../domain/topology-types';
import type { CameraInteractionMode, PuzzleDefinition } from '../../domain/types';
import type { OrbitalCameraController } from '../../infrastructure/camera-controller';
import { createOrbitalCameraController } from '../../infrastructure/camera-controller';
import { createClickDetector } from '../../infrastructure/click-detector';
import { createDragToConnectController } from '../../infrastructure/drag-connector';
import { attachKeyBindings } from '../../infrastructure/key-bindings';
import { SceneLayer } from '../../infrastructure/layers/scene-layer';
import { createSceneHitTester } from '../scene-hit-tester';
import type { SceneHistoryState } from '../scene-state-controller';
import { createSceneStateController } from '../scene-state-controller';

export interface IStereometryRunParams {
  readonly canvas: HTMLCanvasElement;
  readonly puzzle: PuzzleDefinition;
  /** The camera asks its owner which gesture a drag means; the mode lives in the store alone. */
  readonly getInteractionMode: () => CameraInteractionMode;
  readonly onFpsUpdate: (fps: number) => void;
  readonly onSolved: VoidFunction;
}

export interface StereometryControls {
  readonly destroy: VoidFunction;
  readonly history: SceneHistoryState;
  readonly undo: VoidFunction;
  readonly redo: VoidFunction;
}

/**
 * Wires the stereometry session together: scene state, hit testing, pointer
 * controllers and the WebGPU render loop. Holds no scene state of its own —
 * it only connects the pieces and owns their teardown.
 */
export function runStereometry(params: IStereometryRunParams): StereometryControls {
  const { canvas, puzzle, getInteractionMode, onFpsUpdate, onSolved } = params;

  let sceneLayerReference: SceneLayer | undefined;

  const { topology: figureTopology } = preparePuzzle(puzzle);
  const camera = createOrbitalCameraController(
    canvas,
    puzzle.camera,
    puzzleFramingPoints(puzzle),
    getInteractionMode
  );
  const fpsController = new FpsController(FPS_IDLE);
  const projection = puzzle.camera?.projection ?? 'perspective';

  const sceneState = createSceneStateController({ puzzle, figureTopology, onSolved });

  const hitTester = createSceneHitTester({
    canvas,
    getTopology: sceneState.getTopology,
    getMvpMatrix: () =>
      computeMvpMatrix(
        computeProjectionMatrix(
          projection,
          viewportAspect(canvas.clientWidth, canvas.clientHeight),
          camera.getDistance()
        ),
        camera.getViewMatrix()
      ),
  });

  function onCanvasClick(screenX: number, screenY: number): void {
    sceneState.setSelection(hitTester.hitTestSelection(screenX, screenY));
  }

  function raiseInteractionFps(): void {
    fpsController.raise(FPS_INTERACTION);
  }

  canvas.addEventListener('pointerdown', raiseInteractionFps);
  canvas.addEventListener('pointermove', raiseInteractionFps);
  canvas.addEventListener('wheel', raiseInteractionFps);

  const cleanupClickDetector = createClickDetector(canvas, onCanvasClick);

  function nudgeCamera(mode: CameraInteractionMode, deltaX: number, deltaY: number): VoidFunction {
    return () => {
      raiseInteractionFps();
      camera.nudge(mode, deltaX, deltaY);
    };
  }

  function zoomCamera(scale: number): VoidFunction {
    return () => {
      raiseInteractionFps();
      camera.zoom(scale);
    };
  }

  const detachKeyBindings = attachKeyBindings([
    { key: 'Delete', run: sceneState.removeSelectedLine },
    { key: 'Backspace', run: sceneState.removeSelectedLine },
    { key: 'ArrowLeft', repeats: true, run: nudgeCamera('pan', -KEY_PAN_VELOCITY, 0) },
    { key: 'ArrowRight', repeats: true, run: nudgeCamera('pan', KEY_PAN_VELOCITY, 0) },
    { key: 'ArrowUp', repeats: true, run: nudgeCamera('pan', 0, -KEY_PAN_VELOCITY) },
    { key: 'ArrowDown', repeats: true, run: nudgeCamera('pan', 0, KEY_PAN_VELOCITY) },
    {
      key: 'ArrowLeft',
      shift: true,
      repeats: true,
      run: nudgeCamera('rotate', -KEY_ROTATE_VELOCITY, 0),
    },
    {
      key: 'ArrowRight',
      shift: true,
      repeats: true,
      run: nudgeCamera('rotate', KEY_ROTATE_VELOCITY, 0),
    },
    { key: 'ArrowUp', shift: true, repeats: true, run: zoomCamera(KEY_ZOOM_SCALE) },
    { key: 'ArrowDown', shift: true, repeats: true, run: zoomCamera(1 / KEY_ZOOM_SCALE) },
  ]);

  const cleanupDragConnector = createDragToConnectController(canvas, {
    performInitialHitTest: hitTester.hitTestDragStart,
    performSnapHitTest: hitTester.hitTestSnapVertex,
    hasActiveSelection: sceneState.hasSelection,
    onDragUpdate: preview => {
      sceneLayerReference?.setDragPreview(preview);
      sceneState.setPreviewLine(sceneLayerReference?.getPreviewLine());
    },
    onLineTap: lineId => sceneState.setSelection({ type: 'line', lineId }),
    onLineDoubleTap: sceneState.toggleLineExtension,
    onVertexTap: sceneState.createParallelLineAtVertex,
    onDragComplete: sceneState.connectVertices,
    onSecondPointer: (pointerId, clientX, clientY) => {
      camera.registerExternalPointer(pointerId, clientX, clientY);
    },
  });

  const stopGpuApp = runGpuApp({
    init: () =>
      initStereometry({ canvas, camera, figureTopology, puzzle, fpsController, onFpsUpdate }),
    onReady: ({ sceneLayer }) => {
      sceneLayerReference = sceneLayer;
      sceneState.attachRenderer(sceneLayer);
    },
    initErrorMessage: 'Failed to initialize stereometry renderer',
  });

  return {
    history: sceneState.history,
    destroy: () => {
      sceneLayerReference = undefined;
      camera.destroy();
      fpsController.dispose();
      canvas.removeEventListener('pointerdown', raiseInteractionFps);
      canvas.removeEventListener('pointermove', raiseInteractionFps);
      canvas.removeEventListener('wheel', raiseInteractionFps);
      cleanupClickDetector();
      detachKeyBindings();
      cleanupDragConnector();
      stopGpuApp();
    },
    undo: sceneState.undo,
    redo: sceneState.redo,
  };
}

async function initStereometry({
  canvas,
  camera,
  figureTopology,
  puzzle,
  fpsController,
  onFpsUpdate,
}: {
  readonly canvas: HTMLCanvasElement;
  readonly camera: OrbitalCameraController;
  readonly figureTopology: FigureTopology;
  readonly puzzle: PuzzleDefinition;
  readonly fpsController: FpsController;
  readonly onFpsUpdate: (fps: number) => void;
}): Promise<{ readonly cleanup: VoidFunction; readonly sceneLayer: SceneLayer }> {
  const context = await createGpuContext(canvas);

  const msaaManager = createMsaaTextureManager(MSAA_SAMPLE_COUNT);
  const sceneCenter = puzzle.camera?.center ?? [0, 0, 0];
  const sceneProjection = puzzle.camera?.projection ?? 'perspective';
  const sceneLayer = new SceneLayer(
    camera,
    msaaManager,
    figureTopology,
    fpsController,
    sceneCenter,
    sceneProjection
  );

  const layerManager = new RenderLayerManager([sceneLayer]);

  layerManager.initAll(context);

  const stopRenderLoop = startRenderLoop({
    canvas,
    context,
    layerManager,
    fpsController,
    onFpsUpdate,
    shouldRender: () => sceneLayer.consumeDirty(),
    onResize: () => fpsController.raise(FPS_RESIZE),
  });

  return {
    cleanup: () => {
      stopRenderLoop();
      layerManager.dispose();
      msaaManager.dispose();
      context.device.destroy();
    },
    sceneLayer,
  };
}

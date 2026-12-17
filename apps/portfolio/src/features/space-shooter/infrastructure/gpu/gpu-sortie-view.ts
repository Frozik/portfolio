import { createGpuContext } from '@frozik/utils/webgpu/createGpuContext';
import { RenderLayerManager } from '@frozik/utils/webgpu/renderLayerManager';
import { runGpuApp } from '@frozik/utils/webgpu/runGpuApp';
import { isNil } from 'lodash-es';

import type { WindowPoint } from '../../application/sortie';
import type { ISortieView } from '../../application/sortie-view';
import type { LevelDefinition } from '../../domain/level/level-definition';
import type { Sight, SimEvent, World } from '../../domain/sim/world';
import { InstanceWriter } from './instance-writer';
import { Looks } from './looks';
import { closeMaterials, loadMaterials } from './materials';
import { SandwormHerd } from './sandworm-herd';
import { SceneWriter } from './scene-writer';
import { SortieLayer } from './sortie-layer';
import { SpriteAtlas } from './sprite-atlas';
import { SpriteDrawer } from './sprite-drawer';
import { SurfaceTextures } from './surface-textures';
import { TerrainDrawer } from './terrain-drawer';
import { ViewUniforms } from './view-uniforms';
import { fitViewport, sightOf, type Viewport, windowPointOf } from './viewport';

const DEFAULT_VIEW = { width: 360, height: 640 } as const;

interface Session {
  readonly device: GPUDevice;
  readonly canvasContext: GPUCanvasContext;
  readonly layers: RenderLayerManager;
  readonly terrain: TerrainDrawer;
  readonly viewUniforms: ViewUniforms;
  readonly scene: SceneWriter;
  readonly sandworms: SandwormHerd;
  readonly cleanup: VoidFunction;
  level: LevelDefinition | undefined;
}

/**
 * Draws a sortie with WebGPU: the ground in one full-window pass, everything else as instanced
 * sprites off one atlas. Per frame it only writes the camera and the instance array.
 */
export class GpuSortieView implements ISortieView {
  private session: Session | undefined;
  private viewport: Viewport = { x: 0, y: 0, width: 1, height: 1, top: 0, worldHeight: 1 };
  private viewSize: { readonly width: number; readonly height: number } = DEFAULT_VIEW;
  private shownRows: Sight | undefined;
  private readonly stop: VoidFunction;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    onFailure: (error: unknown) => void
  ) {
    this.stop = runGpuApp<Session>({
      init: () => this.start(),
      onReady: session => {
        this.session = session;
      },
      initErrorMessage: 'Failed to start the Space Shooter renderer',
      onInitError: onFailure,
    });
  }

  windowPointAt(x: number, y: number): WindowPoint {
    const ratio = window.devicePixelRatio || 1;
    return windowPointOf(this.viewport, this.viewSize.width, x * ratio, y * ratio);
  }

  sight(): Sight | undefined {
    return this.shownRows;
  }

  draw(world: World, events: readonly SimEvent[], dt: number, time: number): void {
    this.viewSize = world.level.view;
    const { session } = this;
    if (isNil(session)) {
      return;
    }
    if (session.level !== world.level) {
      session.terrain.setLevel(world.level);
      session.level = world.level;
    }
    this.fit(world);
    session.sandworms.update(world, dt);
    session.viewUniforms.write(world, this.viewport, time, session.sandworms.all);
    session.scene.write(world, session.sandworms.all, events, dt, time);
    const encoder = session.device.createCommandEncoder();
    const state = {
      time,
      canvasWidth: this.canvas.width,
      canvasHeight: this.canvas.height,
      devicePixelRatio: window.devicePixelRatio,
    };
    session.layers.updateAll(state);
    session.layers.renderAll(
      encoder,
      session.canvasContext.getCurrentTexture().createView(),
      state
    );
    session.device.queue.submit([encoder.finish()]);
  }

  dispose(): void {
    this.stop();
    this.session = undefined;
  }

  private fit(world: World): void {
    const { canvas } = this;
    const ratio = window.devicePixelRatio || 1;
    const width = Math.max(1, Math.round(canvas.clientWidth * ratio));
    const height = Math.max(1, Math.round(canvas.clientHeight * ratio));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    this.viewport = fitViewport(width, height, world.level.view.width, world.level.view.height);
    this.shownRows = sightOf(this.viewport);
  }

  private async start(): Promise<Session> {
    const { device, canvasContext, format } = await createGpuContext(this.canvas);
    try {
      const [surfaces, materials] = await Promise.all([
        SurfaceTextures.load(device),
        loadMaterials(),
      ]);
      const atlas = new SpriteAtlas(device);
      const instances = new InstanceWriter();
      const viewUniforms = new ViewUniforms(device);
      const viewport = (): Viewport => this.viewport;
      const terrain = new TerrainDrawer(device, format, viewUniforms, surfaces);
      const sprites = new SpriteDrawer(device, format, viewUniforms, atlas, instances);
      const layers = new RenderLayerManager([new SortieLayer(terrain, sprites, viewport)]);
      return {
        device,
        canvasContext,
        layers,
        terrain,
        viewUniforms,
        scene: new SceneWriter(instances, new Looks(atlas, materials)),
        sandworms: new SandwormHerd(),
        level: undefined,
        cleanup: () => {
          layers.dispose();
          viewUniforms.dispose();
          atlas.dispose();
          surfaces.dispose();
          closeMaterials(materials);
          device.destroy();
        },
      };
    } catch (error) {
      device.destroy();
      throw error;
    }
  }
}

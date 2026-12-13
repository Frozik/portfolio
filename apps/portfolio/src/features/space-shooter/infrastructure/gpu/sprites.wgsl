struct View {
  cameraX: f32,
  scroll: f32,
  width: f32,
  height: f32,
  fieldWidth: f32,
  time: f32,
  top: f32,
  pad1: f32,
};

@group(0) @binding(0) var<uniform> view: View;
@group(0) @binding(1) var atlas: texture_2d<f32>;
@group(0) @binding(2) var atlasSampler: sampler;

struct Instance {
  @location(0) center: vec2f,
  @location(1) half: vec2f,
  @location(2) rotationMode: vec2f,
  @location(3) uv: vec4f,
  @location(4) color: vec4f,
  @location(5) extra: vec2f,
};

struct Varyings {
  @builtin(position) position: vec4f,
  @location(0) uv: vec2f,
  @location(1) local: vec2f,
  @location(2) color: vec4f,
  @location(3) @interpolate(flat) mode: u32,
  @location(4) @interpolate(flat) extra: vec2f,
  @location(5) @interpolate(flat) rotation: f32,
};

const CORNERS = array<vec2f, 6>(
  vec2f(-1.0, -1.0), vec2f(1.0, -1.0), vec2f(-1.0, 1.0),
  vec2f(-1.0, 1.0), vec2f(1.0, -1.0), vec2f(1.0, 1.0),
);

const MODE_TEXTURE: u32 = 0u;
const MODE_RING: u32 = 1u;
const MODE_ROCK: u32 = 2u;
const MODE_DOT: u32 = 3u;
/** An arc's ends fade out over this share of a turn instead of being cut off. */
const ARC_FADE = 0.04;

@vertex
fn vertexMain(@builtin(vertex_index) index: u32, instance: Instance) -> Varyings {
  let corner = CORNERS[index];
  let local = corner * instance.half;
  let mode = u32(instance.rotationMode.y);
  let turn = select(instance.rotationMode.x, 0.0, mode == MODE_RING);
  let c = cos(turn);
  let s = sin(turn);
  let world = instance.center + vec2f(local.x * c - local.y * s, local.x * s + local.y * c);
  var out: Varyings;
  out.position = vec4f(
    (world.x - view.cameraX) / view.width * 2.0 - 1.0,
    1.0 - (world.y - view.top) / view.height * 2.0,
    0.0,
    1.0,
  );
  out.uv = mix(instance.uv.xy, instance.uv.zw, corner * 0.5 + 0.5);
  out.local = local;
  out.color = instance.color;
  out.mode = mode;
  out.extra = instance.extra;
  out.rotation = instance.rotationMode.x;
  return out;
}

/** The lump shading of a rock, lit from the top left whichever way the rock has turned. */
fn rockShade(base: vec4f, local: vec2f, turn: f32, radius: f32) -> vec4f {
  let c = cos(turn);
  let s = sin(turn);
  let p = vec2f(local.x * c - local.y * s, local.x * s + local.y * c) / radius;
  let t = clamp((length(p + vec2f(0.45, 0.45)) - 0.1) / 1.45, 0.0, 1.0);
  let highlight = 0.16 * (1.0 - smoothstep(0.0, 0.5, t));
  let darkness = mix(0.12, 0.8, smoothstep(0.5, 1.0, t)) * smoothstep(0.0, 0.5, t);
  let lit = base.rgb * (1.0 - darkness) + vec3f(1.0, 0.94, 0.86) * highlight * base.a;
  return vec4f(lit, base.a);
}

@fragment
fn fragmentMain(in: Varyings) -> @location(0) vec4f {
  let tint = in.color.rgb;
  let alpha = in.color.a;
  let base = textureSample(atlas, atlasSampler, in.uv);
  switch in.mode {
    case MODE_RING: {
      let radius = in.extra.x;
      let thickness = in.extra.y;
      let edge = (length(in.local) - radius) / thickness;
      let glow = exp(-edge * edge) + 0.35 * exp(-edge * edge * 0.12);
      let sweep = in.rotation;
      let around = fract(atan2(in.local.x, -in.local.y) / 6.2831853 + 2.0 - in.uv.x);
      let fade = min(ARC_FADE, sweep * 0.5);
      let ends = smoothstep(0.0, fade, around) * (1.0 - smoothstep(sweep - fade, sweep, around));
      let shown = select(1.0, ends, sweep < 1.0);
      return vec4f(tint, 1.0) * glow * alpha * shown;
    }
    case MODE_DOT: {
      let reach = length(in.local) / in.extra.x;
      let a = 1.0 - smoothstep(0.55, 1.0, reach);
      return vec4f(tint, 1.0) * a * alpha;
    }
    case MODE_ROCK: {
      let flash = 1.0 + 0.8 * in.extra.x;
      let shaded = rockShade(base, in.local, in.rotation, in.extra.y);
      return vec4f(shaded.rgb * flash, shaded.a) * alpha;
    }
    default: {
      let flash = 1.0 + 1.4 * in.extra.x;
      return vec4f(base.rgb * tint * flash, base.a) * alpha;
    }
  }
}

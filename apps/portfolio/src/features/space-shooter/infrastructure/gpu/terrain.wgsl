struct View {
  cameraX: f32,
  scroll: f32,
  width: f32,
  height: f32,
  fieldWidth: f32,
  time: f32,
  top: f32,
  pad1: f32,
  /** Per wave: (x, y, radius, width), then (arc angle, arc half-width, strength, unused). */
  lenses: array<vec4f, 12>,
  /** Per buried worm: (head, middle), then (tail, height, radius); height 0 — no worm. */
  burrows: array<vec4f, 8>,
};

struct Segment {
  start: f32,
  end: f32,
  layer: f32,
  flags: f32,
  tile: f32,
  tintR: f32,
  tintG: f32,
  tintB: f32,
};

struct Terrain {
  count: u32,
  glowLayer: u32,
  pad0: u32,
  pad1: u32,
  segments: array<Segment, 12>,
};

@group(0) @binding(0) var<uniform> view: View;
@group(0) @binding(1) var<uniform> terrain: Terrain;
@group(0) @binding(2) var surfaces: texture_2d_array<f32>;
@group(0) @binding(3) var surfaceSampler: sampler;

const FLAG_SURFACE: u32 = 1u;
const FLAG_GLOW: u32 = 2u;
const FLAG_CONVEYOR: u32 = 4u;
const FLAG_NEBULA: u32 = 8u;
const FLAG_VOID: u32 = 16u;

const SPACE = vec3f(0.012, 0.024, 0.047);
const BLEND = 200.0;
const CHUNK = 160.0;
const STARS_SIDEWAYS = 0.2;

struct Varyings {
  @builtin(position) position: vec4f,
  @location(0) uv: vec2f,
};

@vertex
fn vertexMain(@builtin(vertex_index) index: u32) -> Varyings {
  let corners = array<vec2f, 3>(vec2f(-1.0, -1.0), vec2f(3.0, -1.0), vec2f(-1.0, 3.0));
  let corner = corners[index];
  var out: Varyings;
  out.position = vec4f(corner, 0.0, 1.0);
  out.uv = vec2f(corner.x * 0.5 + 0.5, 0.5 - corner.y * 0.5);
  return out;
}

fn pcg(value: u32) -> u32 {
  let state = value * 747796405u + 2891336453u;
  let word = ((state >> ((state >> 28u) + 4u)) ^ state) * 277803737u;
  return (word >> 22u) ^ word;
}

/** Hashes the bits of the point: mobile GPUs lose `sin` precision on large arguments, which tore the noise into blocks. */
fn hash(p: vec2f) -> f32 {
  let bits = bitcast<vec2u>(p);
  return f32(pcg(bits.x ^ pcg(bits.y)) >> 8u) / 16777216.0;
}

fn hash2(p: vec2f) -> vec2f {
  return vec2f(hash(p), hash(p + vec2f(19.19, 7.31)));
}

fn noise(p: vec2f) -> f32 {
  let cell = floor(p);
  let f = fract(p);
  let u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(cell), hash(cell + vec2f(1.0, 0.0)), u.x),
    mix(hash(cell + vec2f(0.0, 1.0)), hash(cell + vec2f(1.0, 1.0)), u.x),
    u.y,
  );
}

/** One layer of stars: a random star per cell, drifting at `parallax` of the track speed. */
fn starLayer(x: f32, y: f32, parallax: f32, cell: f32, density: f32, salt: f32) -> f32 {
  let p = vec2f(x - view.cameraX * (1.0 - STARS_SIDEWAYS), y - view.scroll * parallax) / cell;
  let id = floor(p) + vec2f(salt, salt * 3.0);
  if (hash(id) > density) {
    return 0.0;
  }
  let spot = hash2(id + vec2f(5.3, 1.7)) * 0.8 + vec2f(0.1);
  let depth = hash(id + vec2f(2.1, 9.4));
  let distance = length(fract(p) - spot) * cell;
  let size = 0.5 + depth * 0.8;
  return (0.25 + 0.6 * depth) * (1.0 - smoothstep(size * 0.4, size, distance));
}

fn segmentAt(distance: f32) -> u32 {
  var found = 0u;
  for (var index = 0u; index < terrain.count; index++) {
    if (distance >= terrain.segments[index].start) {
      found = index;
    }
  }
  return found;
}

fn conveyorX(index: f32) -> f32 {
  return view.fieldWidth * (0.28 + 0.44 * hash(vec2f(index * 17.0 + 3.0, 1.0)));
}

/** The outpost's conveyor belt, its moving treads and a lamp per stretch of ground. */
fn outpost(base: vec3f, x: f32, distance: f32) -> vec3f {
  let index = floor(distance / CHUNK);
  let share = fract(distance / CHUNK);
  let lower = conveyorX(index);
  let upper = conveyorX(index + 1.0);
  let path = mix(lower, upper, share * share * (3.0 - 2.0 * share));
  let away = abs(x - path);
  var color = base;
  color = mix(color, vec3f(0.35, 0.384, 0.42), 1.0 - smoothstep(8.0, 8.8, away));
  color = mix(color, vec3f(0.114, 0.13, 0.145), 1.0 - smoothstep(5.6, 6.4, away));
  let tread = fract((distance + view.time * 30.0) / 9.0) < 0.22;
  if (tread && away < 5.6) {
    color = vec3f(0.21, 0.24, 0.267);
  }
  let lamp = vec2f(hash(vec2f(index, 4.0)) * view.fieldWidth, (index + hash(vec2f(index, 8.0))) * CHUNK);
  let lampDistance = length(vec2f(x, distance) - lamp);
  color += vec3f(1.0, 0.7, 0.28) * 0.22 * exp(-lampDistance * lampDistance / 260.0);
  return color;
}

fn nebula(x: f32, distance: f32) -> vec3f {
  let p = vec2f(x, distance) * 0.006;
  let n = noise(p) * 0.6 + noise(p * 2.1 + vec2f(3.1, 1.7)) * 0.3 + noise(p * 4.3) * 0.1;
  let hue = noise(p * 0.7 + vec2f(9.0, 2.0));
  let violet = vec3f(0.706, 0.549, 1.0);
  let teal = vec3f(0.184, 0.722, 0.784);
  let rose = vec3f(1.0, 0.31, 0.659);
  let tint = mix(mix(violet, teal, smoothstep(0.3, 0.6, hue)), rose, smoothstep(0.65, 0.9, hue));
  return tint * smoothstep(0.45, 0.85, n) * 0.22;
}

/** What one territory paints at a point: its colour and how much it covers (0 — open space). */
fn territory(index: u32, x: f32, distance: f32) -> vec4f {
  let segment = terrain.segments[index];
  let flags = u32(segment.flags);
  if ((flags & FLAG_NEBULA) != 0u) {
    return vec4f(nebula(x, distance), 0.0);
  }
  if ((flags & FLAG_SURFACE) == 0u) {
    return vec4f(0.0);
  }
  let uv = vec2f(x, -distance) / segment.tile;
  let tint = vec3f(segment.tintR, segment.tintG, segment.tintB);
  var color = textureSampleLevel(surfaces, surfaceSampler, uv, i32(segment.layer), 0.0).rgb * tint;
  if ((flags & FLAG_GLOW) != 0u) {
    let glow = textureSampleLevel(surfaces, surfaceSampler, uv, i32(terrain.glowLayer), 0.0);
    color += glow.rgb * glow.a * (0.6 + 0.25 * sin(view.time * 1.7));
  }
  if ((flags & FLAG_CONVEYOR) != 0u) {
    color = outpost(color, x, distance);
  }
  return vec4f(color, 1.0);
}

const LENS_COUNT: u32 = 6u;
const LENS_SPREAD = 2.5;
const LENS_PULL = 26.0;

/**
 * Where the waves bend a point of the view to, like light passing a heavy mass: across each
 * front the picture is pushed one way on the outside and the other on the inside, so it reads as
 * a shear in space rather than a stroke of paint.
 */
fn lensed(p: vec2f) -> vec2f {
  var q = p;
  for (var index = 0u; index < LENS_COUNT; index++) {
    let front = view.lenses[index * 2u];
    let shape = view.lenses[index * 2u + 1u];
    if (shape.z <= 0.0 || front.z <= 0.0) {
      continue;
    }
    let v = p - front.xy;
    let d = max(length(v), 0.001);
    let edge = (d - front.z) / (front.w * LENS_SPREAD);
    let angle = atan2(v.x, v.y);
    let off = abs(atan2(sin(angle - shape.x), cos(angle - shape.x)));
    let band = exp(-edge * edge) * (1.0 - smoothstep(shape.y - 0.1, shape.y + 0.15, off)) * shape.z;
    q += v / d * edge * band * LENS_PULL;
  }
  return q;
}

const HOLE_SPACING = 1400.0;
const HOLE_RADIUS = 34.0;
const HOLE_RING = vec3f(1.0, 0.62, 0.3);

/** The black hole nearest a track distance in the anomaly: its x and track distance. */
fn holeNear(distance: f32) -> vec2f {
  let index = floor(distance / HOLE_SPACING + 0.5);
  return vec2f(view.fieldWidth * (0.2 + 0.6 * hash(vec2f(index, 31.0))), index * HOLE_SPACING);
}

fn isVoid(distance: f32) -> bool {
  return (u32(terrain.segments[segmentAt(distance)].flags) & FLAG_VOID) != 0u;
}

/**
 * Light bent round a black hole: the sky behind is seen pushed out from it, so stars crowd into
 * a ring at its edge — what the eye reads as a heavy mass.
 */
fn holeLens(p: vec2f) -> vec2f {
  let distance = view.scroll - p.y;
  if (!isVoid(distance)) {
    return p;
  }
  let hole = holeNear(distance);
  let away = vec2f(p.x - hole.x, distance - hole.y);
  let reach = max(length(away), 1.0);
  let seen = away / reach * (reach - HOLE_RADIUS * HOLE_RADIUS * 1.4 / reach);
  return vec2f(hole.x + seen.x, view.scroll - (hole.y + seen.y));
}

/** The hole itself over the bent sky: a black disk in a thin, hot ring of infalling matter. */
fn holeShade(color: vec3f, p: vec2f) -> vec3f {
  let distance = view.scroll - p.y;
  if (!isVoid(distance)) {
    return color;
  }
  let hole = holeNear(distance);
  let reach = length(vec2f(p.x - hole.x, distance - hole.y));
  let edge = (reach - HOLE_RADIUS) / 4.0;
  let dark = smoothstep(HOLE_RADIUS * 0.8, HOLE_RADIUS * 0.95, reach);
  return color * dark + HOLE_RING * exp(-edge * edge) * 0.9;
}

const BURROW_COUNT: u32 = 4u;
/** A buried worm's ridge tapers from its head to its tail. */
const BURROW_TAIL_TAPER = 0.75;
/** How far the slopes of a ridge push the sand's ripples aside, and how much the light picks them out. */
const BURROW_PUSH = 60.0;
const BURROW_LIGHT = 3.2;
const BURROW_STEP = 1.5;
/** Light falls from the top left: slopes that face it brighten, the far ones darken. */
const BURROW_SUN = vec2f(0.7071, 0.7071);

fn toSegment(p: vec2f, a: vec2f, b: vec2f) -> f32 {
  let ab = b - a;
  let t = clamp(dot(p - a, ab) / max(dot(ab, ab), 0.0001), 0.0, 1.0);
  return length(p - a - ab * t);
}

/** How high the dunes stand over the buried worms at a point; below zero, a pit. */
fn burrowHeight(p: vec2f) -> f32 {
  var height = 0.0;
  for (var index = 0u; index < BURROW_COUNT; index++) {
    let front = view.burrows[index * 2u];
    let back = view.burrows[index * 2u + 1u];
    if (back.z == 0.0) {
      continue;
    }
    let near = min(
      toSegment(p, front.xy, front.zw) / back.w,
      toSegment(p, front.zw, back.xy) / (back.w * BURROW_TAIL_TAPER),
    );
    height += back.z * exp(-near * near);
  }
  return height;
}

fn anyBurrow() -> bool {
  for (var index = 0u; index < BURROW_COUNT; index++) {
    if (view.burrows[index * 2u + 1u].z != 0.0) {
      return true;
    }
  }
  return false;
}

/** The slope of the dunes over the buried worms, as the rise per field unit across x and y. */
fn burrowSlope(p: vec2f) -> vec2f {
  let dx = vec2f(BURROW_STEP, 0.0);
  let dy = vec2f(0.0, BURROW_STEP);
  return vec2f(
    burrowHeight(p + dx) - burrowHeight(p - dx),
    burrowHeight(p + dy) - burrowHeight(p - dy),
  ) / (2.0 * BURROW_STEP);
}

@fragment
fn fragmentMain(in: Varyings) -> @location(0) vec4f {
  let p = vec2f(view.cameraX + in.uv.x * view.width, view.top + in.uv.y * view.height);
  var bent = holeLens(lensed(p));
  var light = 1.0;
  if (anyBurrow()) {
    let slope = burrowSlope(bent);
    bent -= slope * BURROW_PUSH;
    light = clamp(1.0 + dot(slope, BURROW_SUN) * BURROW_LIGHT, 0.6, 1.4);
  }
  return vec4f(holeShade(scene(bent.x, bent.y), p) * light, 1.0);
}

/** The view at a point of the field: the territory under it, or space and stars. */
fn scene(x: f32, y: f32) -> vec3f {
  let distance = view.scroll - y;

  let index = segmentAt(distance);
  var lower = index;
  var upper = index;
  var share = 0.0;
  let segment = terrain.segments[index];
  if (index + 1u < terrain.count && segment.end - distance < BLEND * 0.5) {
    upper = index + 1u;
    share = (distance - segment.end + BLEND * 0.5) / BLEND;
  } else if (index > 0u && distance - segment.start < BLEND * 0.5) {
    lower = index - 1u;
    share = (distance - segment.start + BLEND * 0.5) / BLEND;
  }
  share = share * share * (3.0 - 2.0 * share);
  let below = territory(lower, x, distance);
  if (lower == upper && below.a >= 1.0) {
    return below.rgb;
  }
  var color = SPACE;
  color += vec3f(0.62, 0.71, 0.87) * starLayer(x, y, 0.15, 26.0, 0.55, 11.0);
  color += vec3f(1.0) * starLayer(x, y, 0.35, 40.0, 0.4, 12.0);
  if (lower == upper) {
    return color + below.rgb;
  }
  let above = territory(upper, x, distance);
  let belowCover = select(below.a * (1.0 - share), below.a, above.a > 0.0);
  color = mix(color, below.rgb, belowCover);
  color += below.rgb * (1.0 - below.a) * (1.0 - share);
  color = mix(color, above.rgb, above.a * share);
  color += above.rgb * (1.0 - above.a) * share;
  return color;
}

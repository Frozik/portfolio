/**
 * Exercise-book grid behind the scene: screen-space square cells anchored at the
 * viewport centre, so the paper stays still while the solid turns over it.
 * Drawn first, without depth, so it never takes part in occlusion.
 */

override gridRed: f32;
override gridGreen: f32;
override gridBlue: f32;
override gridAlpha: f32;
/** Cell side in CSS pixels */
override gridCellSize: f32;
/** Line thickness in CSS pixels */
override gridLineWidth: f32;

/** Half a pixel either side of the edge: the antialiasing ramp of a grid line */
const GRID_EDGE_SOFTNESS: f32 = 0.5;

@vertex
fn vs(@builtin(vertex_index) vertexIndex: u32) -> @builtin(position) vec4<f32> {
    let corners = array<vec2<f32>, 3>(vec2(-1.0, -3.0), vec2(-1.0, 1.0), vec2(3.0, 1.0));
    return vec4<f32>(corners[vertexIndex], 0.0, 1.0);
}

@fragment
fn fs(@builtin(position) fragmentPosition: vec4<f32>) -> @location(0) vec4<f32> {
    let cell = cssToGpuPixels(gridCellSize);
    let fromCentre = fragmentPosition.xy - uniforms.viewport * 0.5;
    let toLine = abs(fract(fromCentre / cell + 0.5) - 0.5) * cell;
    let halfWidth = cssToGpuPixels(gridLineWidth) * 0.5;
    let coverage = 1.0 - smoothstep(
        halfWidth - GRID_EDGE_SOFTNESS,
        halfWidth + GRID_EDGE_SOFTNESS,
        min(toLine.x, toLine.y)
    );
    return vec4<f32>(gridRed, gridGreen, gridBlue, gridAlpha * coverage);
}

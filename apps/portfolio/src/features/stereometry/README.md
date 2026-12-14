# Stereometry

A 3D construction workbench for stereometry puzzles with per-fragment occlusion of construction lines.

Live: [https://frozik.github.io/portfolio/stereometry](https://frozik.github.io/portfolio/stereometry) · Part of the [portfolio](../../../../../README.md) monorepo; code lives in `apps/portfolio/src/features/stereometry/`.

Interactive 3D construction tool for stereometry puzzles — a digital
geometry workbench rendered with WebGPU. Pick a figure, draw
construction lines, find intersection points, and explore cross-sections
of solids.

**Construction:**
- Drag from one vertex to another to draw a construction line; the
  target vertex highlights when your line snaps to it
- Double-click any edge to extend it into an infinite construction
  line that cuts across the figure
- Drag a line onto a vertex to drop a parallel line through that
  point; a quick tap selects the line, and a tap on a vertex then drops
  the parallel too
- Double-click a line, or select it and press Delete or Backspace, to
  delete it; duplicate lines are ignored automatically
- Intersection points appear wherever two lines cross and become
  first-class snap targets for new lines
- Full undo / redo history, kept in the browser history: every move is an
  entry of the level's own URL, so the back gesture undoes and forward redoes.
  Leaving a level closes it — stepping back into it later skips straight past
  all of its moves, and a reload restarts the level

**Visuals:**
- Parts of a line occluded by the solid render dashed; visible
  stretches stay solid — decided per-fragment, so the effect stays
  correct from every camera angle
- Vertex markers render as filled or stroked circles and are
  occlusion-tested against both the figure's faces and any lines
  passing through them
- Elements farther from the camera fade smoothly toward transparency,
  giving a sense of depth without needing a grid
- Selection, hover, and "inside the figure" states flow through a
  CSS-like style cascade — adding a new state (e.g. `marked`) is a
  one-line change
- Orthographic or perspective projection with 4× MSAA anti-aliasing
- A barely visible square grid behind the scene, like exercise-book paper
  on a dark page — screen-space, so it stays still while the solid turns

**Interactions:**
- Drag to rotate the camera, Shift+drag to pan, scroll or pinch to
  zoom — with inertia on all three; on a keyboard the arrows pan,
  Shift+←/→ rotates and Shift+↑/↓ zooms, with the same glide
- The starting zoom fits the canvas: the camera backs off until the solid,
  the given elements and the answer all fit the viewport's actual shape, so
  a portrait phone shows the whole drawing; it keeps refitting on resize or
  rotation until the player zooms by hand
- Unified pointer handling works identically on mouse, touch, and
  stylus; no duplicate events on mobile

**Puzzles:**

Thirty-seven levels in five blocks: **projection** (project points and figures
onto a base and use the projections), **point** (where a line meets a plane),
**line** (a trace, or where two planes meet), **section** (the polygon a plane
through given points cuts out) and **section with a condition** (parallel or
perpendicular to something given). Many tasks follow the chapters of XSection.
Inside a block no level needs fewer moves than the one before — the count is
the length of the shortest known construction, and the picker shows it as a
difficulty scale.
Every level is built with the same three gestures — draw a line between two
points, extend an edge, drop a parallel — and the answer is checked against
the exact geometry, so a construction that merely looks right does not pass.

| # | Block | Puzzle | Moves | What you build |
| --- | --- | --- | --- | --- |
| 1 | Projection | Segment projection | 3 | A segment joins a point on an edge of the top base of the prism with a point on a lateral face. Build its projection onto the bottom base along the lateral edges. |
| 2 | Projection | Oblique prism | 4 | Two points lie on opposite lateral faces of an oblique prism. Find where the line through them meets the plane of the base, projecting along the lateral edges. |
| 3 | Projection | Inner projection | 5 | Two points lie on lateral faces of a pentagonal prism, each drawn with its projection onto the bottom base; the third lies on a lateral edge. Find where the plane through the three points crosses the lateral edge of the higher face point's face that neighbours the third point's edge. |
| 4 | Projection | Central projection | 6 | A triangle is drawn across three lateral faces of a square pyramid. Build its central projection from the apex onto the base. |
| 5 | Projection | Projected quadrilateral | 8 | A quadrilateral is drawn on the lateral faces of a pentagonal pyramid. Build its central projection from the apex onto the base. |
| 6 | Point | Line meets the base | 3 | One marked point lies on a lateral edge of the cube, the other on an edge of the top face. Find the point where the line through them meets the plane of the base. |
| 7 | Point | Diagonal plane | 4 | The marked points lie on two opposite lateral edges of a square pyramid. Find where the line through them pierces the plane of the other two lateral edges. |
| 8 | Point | Line and plane in a cube | 5 | Three marked points on edges of the top and bottom faces of a cube define a plane. Find where the given segment between two lateral edges pierces it. |
| 9 | Point | Skew edges | 6 | A segment joins two opposite edges of a tetrahedron, and three marked points define a plane. Find where the segment pierces that plane. |
| 10 | Point | Segment through a plane | 10 | Three marked points define a plane in a hexagonal prism. Find where the given segment between two lateral edges pierces it. |
| 11 | Line | Two solids, one line | 3 | A cube and a triangular prism stand on the same plane, with a point marking one face of each. Build the line along which the planes of those two faces meet. |
| 12 | Line | Trace in a cube | 4 | Three points on edges of a cube define a plane. Build the line along which it meets the plane of the base. |
| 13 | Line | Trace of a plane | 5 | Three points on the lateral edges of a square pyramid define a plane. Build the line along which that plane meets the plane of the base. |
| 14 | Line | Trace in an oblique prism | 5 | Three points on edges of a oblique triangular prism define a plane. Build the line along which it meets the plane of the base. |
| 15 | Line | Plane intersection | 6 | A pentagonal prism and four segments forming two pairs of intersecting segments. Each pair spans a plane. Build the line where the two planes meet. |
| 16 | Line | Trace in a cube | 6 | Three points on edges of a cube define a plane. Build the line along which it meets the plane of the base. |
| 17 | Line | Trace in a pentagonal prism | 9 | Three points on edges of a pentagonal prism define a plane. Build the line along which it meets the plane of the base. |
| 18 | Section | Diagonal section | 3 | Build the section of the hexagonal prism through the lateral edge carrying the marked point and through the point on the top base. |
| 19 | Section | Cube section | 4 | Three points lie on three lateral edges of a cube. Build the section cut by the plane through them. |
| 20 | Section | Octahedron section | 5 | Three points are marked on the edges of a regular octahedron. Build the section cut by the plane through them. |
| 21 | Section | Prism section | 6 | Three points are marked on the edges of a regular hexagonal prism. Build the section cut by the plane through them. |
| 22 | Section | Frustum | 6 | Three points are marked on the edges of a pentagonal frustum. Build the section cut by the plane through them. |
| 23 | Section | Point on a face | 7 | One point lies on a lateral face of a pentagonal prism and is drawn with its projection onto the bottom base; two more lie on lateral edges. Build the section through the three points. |
| 24 | Section | Square pyramid | 7 | Three points are marked on the edges of a square pyramid. Build the section cut by the plane through them. |
| 25 | Section | Hexagon in a cube | 7 | Three points lie on three edges of a cube. The plane through them crosses all six faces — build the whole section. |
| 26 | Section | Pentagonal pyramid | 7 | Three points are marked on the edges of a pentagonal pyramid. Build the section cut by the plane through them. |
| 27 | Section | Hexagonal prism | 8 | Three points are marked on the edges of a hexagonal prism. Build the section cut by the plane through them. |
| 28 | Section | Hexagon in a prism | 9 | Three points are marked on the edges of a pentagonal prism. Build the section cut by the plane through them. |
| 29 | Section | Heptagon | 11 | Three points are marked on the edges of a pentagonal frustum. The plane through them crosses all seven faces — build the whole section. |
| 30 | Condition | Perpendicular section | 5 | The drawn diagonal of the cube lies in the diagonal section through two opposite lateral edges. Build the section through the marked point perpendicular to that diagonal section. |
| 31 | Condition | Pyramid section | 6 | Build the section of the pyramid through the marked point, parallel to both given segments. |
| 32 | Condition | Parallel to a plane | 6 | Two segments sharing an endpoint span a plane. Build the section of the triangular prism through the marked point, parallel to that plane. |
| 33 | Condition | Parallel to a skew line | 7 | Build the section of the triangular prism through the segment that joins two lateral edges, parallel to the other given segment — the two are skew. |
| 34 | Condition | Section parallel to a plane | 7 | Two segments sharing an endpoint span a plane. Build the section of the cuboid cut by the plane through the marked point parallel to that one. |
| 35 | Condition | Parallel to a plane | 8 | Two segments sharing an endpoint span a plane. Build the section of the cube through the marked point, parallel to that plane. |
| 36 | Condition | Parallel to a plane | 10 | Two segments sharing an endpoint span a plane. Build the section of the octahedron through the marked point, parallel to that plane. |
| 37 | Condition | Parallel to a plane | 12 | Two segments sharing an endpoint span a plane. Build the section of the oblique pyramid through the marked point, parallel to that plane. |

**Level picker:** the levels sit on the same exercise-book grid as the scene,
grouped by block with a solved/total count per block and overall. A card shows
only the task until the level is solved, then the answer; solved levels are
remembered in the browser (`localStorage`).

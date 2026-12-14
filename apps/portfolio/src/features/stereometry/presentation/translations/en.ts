import { selectPluralForm } from '@frozik/utils/i18n/plural';
export const stereometryTranslationsEn = {
  toolbar: {
    undo: 'Undo',
    redo: 'Redo',
    rotate: 'Rotate',
    pan: 'Pan',
    help: 'Help',
    puzzle: 'Puzzle',
    close: 'Close',
  },
  nav: {
    backToPuzzlesLabel: 'Back to puzzles',
  },
  puzzles: {
    puzzle_1: {
      shortName: 'Segment projection',
      name: 'Projection of a segment onto the base',
      description:
        'A segment joins a point on an edge of the top base of the prism with a point on a lateral face. Build its projection onto the bottom base along the lateral edges.',
    },
    puzzle_2: {
      shortName: 'Oblique prism',
      name: 'Where a line meets the base of an oblique prism',
      description:
        'Two points lie on opposite lateral faces of an oblique prism. Find where the line through them meets the plane of the base, projecting along the lateral edges.',
    },
    puzzle_3: {
      shortName: 'Inner projection',
      name: 'Where a cutting plane crosses a lateral edge',
      description:
        "Two points lie on lateral faces of a pentagonal prism, each drawn with its projection onto the bottom base; the third lies on a lateral edge. Find where the plane through the three points crosses the lateral edge of the higher face point's face that neighbours the third point's edge.",
    },
    puzzle_4: {
      shortName: 'Central projection',
      name: 'Central projection of a triangle',
      description:
        'A triangle is drawn across three lateral faces of a square pyramid. Build its central projection from the apex onto the base.',
    },
    puzzle_5: {
      shortName: 'Projected quadrilateral',
      name: 'Central projection of a quadrilateral',
      description:
        'A quadrilateral is drawn on the lateral faces of a pentagonal pyramid. Build its central projection from the apex onto the base.',
    },
    puzzle_6: {
      shortName: 'Line meets the base',
      name: 'Where a line meets the base plane',
      description:
        'One marked point lies on a lateral edge of the cube, the other on an edge of the top face. Find the point where the line through them meets the plane of the base.',
    },
    puzzle_7: {
      shortName: 'Diagonal plane',
      name: 'Where a line pierces a diagonal plane',
      description:
        'The marked points lie on two opposite lateral edges of a square pyramid. Find where the line through them pierces the plane of the other two lateral edges.',
    },
    puzzle_8: {
      shortName: 'Line and plane in a cube',
      name: 'Where a segment pierces a cutting plane',
      description:
        'Three marked points on edges of the top and bottom faces of a cube define a plane. Find where the given segment between two lateral edges pierces it.',
    },
    puzzle_9: {
      shortName: 'Skew edges',
      name: 'Where a segment between skew edges pierces a plane',
      description:
        'A segment joins two opposite edges of a tetrahedron, and three marked points define a plane. Find where the segment pierces that plane.',
    },
    puzzle_10: {
      shortName: 'Segment through a plane',
      name: 'Where a segment between lateral edges pierces a plane',
      description:
        'Three marked points define a plane in a hexagonal prism. Find where the given segment between two lateral edges pierces it.',
    },
    puzzle_11: {
      shortName: 'Two solids, one line',
      name: 'Line where two face planes meet',
      description:
        'A cube and a triangular prism stand on the same plane, with a point marking one face of each. Build the line along which the planes of those two faces meet.',
    },
    puzzle_12: {
      shortName: 'Trace in a cube',
      name: 'Trace of a cutting plane in a cube',
      description:
        'Three points on edges of a cube define a plane. Build the line along which it meets the plane of the base.',
    },
    puzzle_13: {
      shortName: 'Trace of a plane',
      name: 'Trace of the cutting plane on the base',
      description:
        'Three points on the lateral edges of a square pyramid define a plane. Build the line along which that plane meets the plane of the base.',
    },
    puzzle_14: {
      shortName: 'Trace in an oblique prism',
      name: 'Trace of a cutting plane in a oblique triangular prism',
      description:
        'Three points on edges of a oblique triangular prism define a plane. Build the line along which it meets the plane of the base.',
    },
    puzzle_15: {
      shortName: 'Plane intersection',
      name: 'Intersection line of two planes',
      description:
        'A pentagonal prism and four segments forming two pairs of intersecting segments. Each pair spans a plane. Build the line where the two planes meet.',
    },
    puzzle_16: {
      shortName: 'Trace in a cube',
      name: 'Trace of a cutting plane on the base of a cube',
      description:
        'Three points on edges of a cube define a plane. Build the line along which it meets the plane of the base.',
    },
    puzzle_17: {
      shortName: 'Trace in a pentagonal prism',
      name: 'Trace of a cutting plane in a pentagonal prism',
      description:
        'Three points on edges of a pentagonal prism define a plane. Build the line along which it meets the plane of the base.',
    },
    puzzle_18: {
      shortName: 'Diagonal section',
      name: 'Section through a lateral edge',
      description:
        'Build the section of the hexagonal prism through the lateral edge carrying the marked point and through the point on the top base.',
    },
    puzzle_19: {
      shortName: 'Cube section',
      name: 'Section through three lateral edges',
      description:
        'Three points lie on three lateral edges of a cube. Build the section cut by the plane through them.',
    },
    puzzle_20: {
      shortName: 'Octahedron section',
      name: 'Pentagonal section of an octahedron',
      description:
        'Three points are marked on the edges of a regular octahedron. Build the section cut by the plane through them.',
    },
    puzzle_21: {
      shortName: 'Prism section',
      name: 'Pentagonal section of a hexagonal prism',
      description:
        'Three points are marked on the edges of a regular hexagonal prism. Build the section cut by the plane through them.',
    },
    puzzle_22: {
      shortName: 'Frustum',
      name: 'Section of a pentagonal frustum',
      description:
        'Three points are marked on the edges of a pentagonal frustum. Build the section cut by the plane through them.',
    },
    puzzle_23: {
      shortName: 'Point on a face',
      name: 'Section through a point on a lateral face',
      description:
        'One point lies on a lateral face of a pentagonal prism and is drawn with its projection onto the bottom base; two more lie on lateral edges. Build the section through the three points.',
    },
    puzzle_24: {
      shortName: 'Square pyramid',
      name: 'Section of a square pyramid',
      description:
        'Three points are marked on the edges of a square pyramid. Build the section cut by the plane through them.',
    },
    puzzle_25: {
      shortName: 'Hexagon in a cube',
      name: 'Hexagonal section of a cube',
      description:
        'Three points lie on three edges of a cube. The plane through them crosses all six faces — build the whole section.',
    },
    puzzle_26: {
      shortName: 'Pentagonal pyramid',
      name: 'Section of a pentagonal pyramid',
      description:
        'Three points are marked on the edges of a pentagonal pyramid. Build the section cut by the plane through them.',
    },
    puzzle_27: {
      shortName: 'Hexagonal prism',
      name: 'Section of a hexagonal prism',
      description:
        'Three points are marked on the edges of a hexagonal prism. Build the section cut by the plane through them.',
    },
    puzzle_28: {
      shortName: 'Hexagon in a prism',
      name: 'Hexagonal section of a pentagonal prism',
      description:
        'Three points are marked on the edges of a pentagonal prism. Build the section cut by the plane through them.',
    },
    puzzle_29: {
      shortName: 'Heptagon',
      name: 'Heptagonal section of a frustum',
      description:
        'Three points are marked on the edges of a pentagonal frustum. The plane through them crosses all seven faces — build the whole section.',
    },
    puzzle_30: {
      shortName: 'Perpendicular section',
      name: 'Section perpendicular to a diagonal section',
      description:
        'The drawn diagonal of the cube lies in the diagonal section through two opposite lateral edges. Build the section through the marked point perpendicular to that diagonal section.',
    },
    puzzle_31: {
      shortName: 'Pyramid section',
      name: 'Section of a pentagonal pyramid',
      description:
        'Build the section of the pyramid through the marked point, parallel to both given segments.',
    },
    puzzle_32: {
      shortName: 'Parallel to a plane',
      name: 'Section parallel to a given plane',
      description:
        'Two segments sharing an endpoint span a plane. Build the section of the triangular prism through the marked point, parallel to that plane.',
    },
    puzzle_33: {
      shortName: 'Parallel to a skew line',
      name: 'Section through a segment, parallel to a skew one',
      description:
        'Build the section of the triangular prism through the segment that joins two lateral edges, parallel to the other given segment — the two are skew.',
    },
    puzzle_34: {
      shortName: 'Section parallel to a plane',
      name: 'Section parallel to a given plane',
      description:
        'Two segments sharing an endpoint span a plane. Build the section of the cuboid cut by the plane through the marked point parallel to that one.',
    },
    puzzle_35: {
      shortName: 'Parallel to a plane',
      name: 'Section parallel to a given plane',
      description:
        'Two segments sharing an endpoint span a plane. Build the section of the cube through the marked point, parallel to that plane.',
    },
    puzzle_36: {
      shortName: 'Parallel to a plane',
      name: 'Section parallel to a given plane',
      description:
        'Two segments sharing an endpoint span a plane. Build the section of the octahedron through the marked point, parallel to that plane.',
    },
    puzzle_37: {
      shortName: 'Parallel to a plane',
      name: 'Section parallel to a given plane',
      description:
        'Two segments sharing an endpoint span a plane. Build the section of the oblique pyramid through the marked point, parallel to that plane.',
    },
  },
  picker: {
    title: 'Stereometry',
    subtitle:
      'Three gestures — connect two points, extend an edge, drop a parallel. Every answer is checked against the exact geometry.',
    progress: (solved: number, total: number): string => `${solved} of ${total} solved`,
    solved: 'Solved',
    moves: (moves: number): string =>
      `${moves} ${selectPluralForm('en', moves, { one: 'move', other: 'moves' })}`,
    difficulty: (moves: number): string =>
      `Shortest solution: ${moves} ${selectPluralForm('en', moves, { one: 'move', other: 'moves' })}`,
  },
  blocks: {
    projection: {
      title: 'Projection',
      hint: 'Project onto a base, and let projections find the rest',
    },
    point: { title: 'Point', hint: 'Where a line meets a plane' },
    line: { title: 'Line', hint: 'Traces, and lines where two planes meet' },
    section: { title: 'Section', hint: 'The polygon a plane through given points cuts out' },
    condition: {
      title: 'Section with a condition',
      hint: 'Parallel or perpendicular to what is given',
    },
  },

  solutionImageAlt: 'Expected solution illustration',
  help: {
    title: 'Stereometry',
    description:
      'Interactive 3D geometry game — construct auxiliary lines, find intersection points of lines and faces, and build cross-sections of solids.',
    controls: {
      drag: 'rotate the camera',
      shiftDrag: 'pan the view',
      scrollPinch: 'zoom in and out',
      clickEdge: 'select it',
      doubleClickEdge: 'extend edge into an infinite line (or remove it)',
      doubleClickLine: 'remove the line',
      deleteKey: 'remove the selected line',
      arrowKeys: 'move the figure',
      shiftArrowKeys: '← / → rotate the figure, ↑ / ↓ zoom in and out',
      dragVertex: 'draw a construction line between two points',
      selectEdgeTapVertex: 'draw a parallel line through that vertex',
      dragLineVertex: 'draw a parallel line through the vertex it is dropped on',
    },
    controlLabels: {
      drag: 'Drag',
      shiftDrag: 'Shift+Drag',
      scrollPinch: 'Scroll / Pinch',
      clickEdge: 'Click edge/line',
      doubleClickEdge: 'Double-click edge',
      doubleClickLine: 'Double-click line',
      deleteKey: 'Delete or Backspace',
      arrowKeys: 'Arrows',
      shiftArrowKeys: 'Shift + arrows',
      dragVertex: 'Drag vertex \u2192 vertex',
      selectEdgeTapVertex: 'Select edge/line + tap vertex',
      dragLineVertex: 'Drag line \u2192 vertex',
    },
    intersectionHint: 'Intersection points appear automatically where lines cross.',
  },
} as const;

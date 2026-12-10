/**
 * Shared map coordinates.
 *
 * WORLD space = pixels of `assets/floor2.png` (1549 x 837). Both floors live in it, so switching
 * floors keeps the camera in the same place. Nodes, beacons, hazards and routes are stored as
 * NORMALIZED 0..1 values in a 4:3 frame with the plan image letterboxed inside; use the helpers
 * below to convert instead of doing the math inline.
 */

/** Plan image size per floor, plus where that image sits in WORLD space. */
const PLANS = {
  1: { width: 826, height: 543, scale: 0.4533, offsetX: 114, offsetY: 68.5 },
  2: { width: 1549, height: 837, scale: 1, offsetX: 0, offsetY: 0 },
};

/** Normalized frame is 4:3, so one unit of y is shorter than one unit of x. */
const FRAME_ASPECT = 3 / 4;

/**
 * Feet per world unit. Estimated from the main gym court: 216 units long, assumed to be 84 ft.
 * Replace with a measured value when one is available.
 */
const FEET_PER_UNIT = 84 / 216;

function plan(floor) {
  return PLANS[floor] || PLANS[2];
}

function letterbox(p) {
  return (p.width * FRAME_ASPECT - p.height) / 2;
}

/** Plan-image pixel -> world. */
function planToWorld(floor, [px, py]) {
  const p = plan(floor);
  return [(px - p.offsetX) / p.scale, (py - p.offsetY) / p.scale];
}

/** Normalized {x, y} -> world {x, y}. */
function normToWorld(floor, { x, y }) {
  const p = plan(floor);
  const [wx, wy] = planToWorld(floor, [x * p.width, y * p.width * FRAME_ASPECT - letterbox(p)]);
  return { x: wx, y: wy };
}

/** World {x, y} -> normalized {x, y}. */
function worldToNorm(floor, { x, y }) {
  const p = plan(floor);
  const px = x * p.scale + p.offsetX;
  const py = y * p.scale + p.offsetY;
  return { x: px / p.width, y: (py + letterbox(p)) / (p.width * FRAME_ASPECT) };
}

/** Plan-image pixel -> normalized {x, y}. */
function planToNorm(floor, [px, py]) {
  const p = plan(floor);
  return { x: px / p.width, y: (py + letterbox(p)) / (p.width * FRAME_ASPECT) };
}

/** Normalized length (measured along x) -> world length. */
function normLengthToWorld(floor, length) {
  const p = plan(floor);
  return (length * p.width) / p.scale;
}

/** World length -> normalized length (measured along x). */
function worldLengthToNorm(floor, length) {
  const p = plan(floor);
  return (length * p.scale) / p.width;
}

/** True-to-scale distance between normalized points, in units of x. */
function normDistance(a, b) {
  return Math.hypot(a.x - b.x, (a.y - b.y) * FRAME_ASPECT);
}

/** `points` is [[x, y], ...]. */
function pointInPolygon({ x, y }, points) {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i, i += 1) {
    const [xi, yi] = points[i];
    const [xj, yj] = points[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function polygonArea(points) {
  let sum = 0;
  for (let i = 0, j = points.length - 1; i < points.length; j = i, i += 1) {
    sum += points[j][0] * points[i][1] - points[i][0] * points[j][1];
  }
  return sum / 2;
}

function polygonCentroid(points) {
  const area = polygonArea(points);
  let x = 0;
  let y = 0;
  for (let i = 0, j = points.length - 1; i < points.length; j = i, i += 1) {
    const cross = points[j][0] * points[i][1] - points[i][0] * points[j][1];
    x += (points[j][0] + points[i][0]) * cross;
    y += (points[j][1] + points[i][1]) * cross;
  }
  return { x: x / (6 * area), y: y / (6 * area) };
}

function boundsOf(points) {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  return { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
}

module.exports = {
  FRAME_ASPECT,
  FEET_PER_UNIT,
  planToWorld,
  planToNorm,
  normToWorld,
  worldToNorm,
  normLengthToWorld,
  worldLengthToNorm,
  normDistance,
  pointInPolygon,
  polygonArea,
  polygonCentroid,
  boundsOf,
};

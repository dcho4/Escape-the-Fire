const { worldLengthToNorm } = require("./mapGeometry");

/** Hazard size in world units: about 8 ft, the same real-world size on every floor. */
const HAZARD_RADIUS = 20;

function makeId() {
  return `fz_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

/** `x`, `y`, `radius` are normalized; the circle drawn on the map is exactly what blocks routes. */
function createFireZone({ floor, x, y }) {
  return { id: makeId(), floor, x, y, radius: worldLengthToNorm(floor, HAZARD_RADIUS) };
}

module.exports = { createFireZone, HAZARD_RADIUS };

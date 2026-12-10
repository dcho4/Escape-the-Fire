/** Which room is a point in? Uses the real room polygons from `floorShapes.js`. */

const { getNodesForFloor, getNodeById } = require("./floorNodes");
const { findRoomAtNorm } = require("./floorShapes");
const { normDistance } = require("./mapGeometry");

/** Node of the room containing a normalized point, or null in hallways and outdoors. */
function getRoomNodeAt(location, floor) {
  if (!location) return null;
  const shape = findRoomAtNorm(floor, location);
  return shape?.nodeId ? getNodeById(shape.nodeId) : null;
}

/** Short phrase for where a hazard is, e.g. "In Classroom 1" or "Hallway near Games". */
function describeHazardLocation({ floor, x, y }) {
  const room = getRoomNodeAt({ x, y }, floor);
  if (room) return `In ${room.label}`;
  let best = null;
  let bestD = Infinity;
  for (const n of getNodesForFloor(floor)) {
    if (n.type === "hall") continue;
    const d = normDistance(n, { x, y });
    if (d < bestD) {
      bestD = d;
      best = n;
    }
  }
  return best ? `Near ${best.label}` : "On the map";
}

module.exports = { getRoomNodeAt, describeHazardLocation };

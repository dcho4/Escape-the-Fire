/**
 * Evacuation route candidates: the best path from the user to each exit, built from the walk
 * graph in `floorNodes.js` + `floorGraph.js`. `pathfinding.getSafestRoute` picks the winner.
 */

const { shortestPath, getEdgePoints } = require("./floorGraph");
const { getNodesForFloor, getNodeById } = require("./floorNodes");
const { getRoomNodeAt } = require("./roomHighlight");
const { routeIsValid } = require("./pathfinding");
const { normDistance } = require("./mapGeometry");

/**
 * `priority` only breaks ties between equally long paths (lower wins).
 * Stairs lead to another floor, so they are used only when no exit on this floor is reachable.
 */
const GOALS = {
  1: [
    { goalId: "f1_exit_1", priority: 0 },
    { goalId: "f1_exit_2", priority: 1 },
    { goalId: "f1_exit_3", priority: 2 },
    { goalId: "f1_stairs_e2", priority: 999, kind: "stairs" },
  ],
  2: [
    { goalId: "f2_exit_1", priority: 0 },
    { goalId: "f2_exit_2", priority: 1 },
    { goalId: "f2_exit_7", priority: 2 },
    { goalId: "f2_exit_3", priority: 3 },
    { goalId: "f2_exit_4", priority: 4 },
    { goalId: "f2_exit_6", priority: 5 },
    { goalId: "f2_exit_north_private", priority: 6 },
    { goalId: "f2_exit_bb_n", priority: 7 },
    { goalId: "f2_stairs_e2", priority: 999, kind: "stairs" },
  ],
};

const SNAP_MERGE_EPS = 0.002;

/** Graph node to start from: the room the user is inside, else the nearest node that isn't an exit. */
function pickGraphRoutingStartId(location, floor) {
  const room = getRoomNodeAt(location, floor);
  if (room) return room.id;
  let bestId = null;
  let bestD = Infinity;
  for (const n of getNodesForFloor(floor)) {
    if (n.type === "exit") continue;
    const d = normDistance(location, n);
    if (d < bestD) {
      bestD = d;
      bestId = n.id;
    }
  }
  return bestId;
}

function pathIdsToPoints(floor, pathIds) {
  const points = [];
  for (let i = 1; i < pathIds.length; i += 1) {
    const edge = getEdgePoints(floor, pathIds[i - 1], pathIds[i]);
    points.push(...(i === 1 ? edge : edge.slice(1)));
  }
  return points;
}

/**
 * @param {number} floor
 * @param {{ x: number, y: number } | null} location normalized
 * @param {Array<{ floor: number, x: number, y: number, radius: number }>} [fireZones]
 */
function getEvacuationRoutesForFloor(floor, location, fireZones = []) {
  if (!location) return [];
  const startId = pickGraphRoutingStartId(location, floor);
  if (!startId) return [];

  const hazards = fireZones.filter((z) => z.floor === floor);
  const isEdgeBlocked = hazards.length
    ? (e) => !routeIsValid(getEdgePoints(floor, e.from, e.to), hazards)
    : undefined;

  const routes = [];
  for (const { goalId, priority, kind } of GOALS[floor] || []) {
    const pathIds = shortestPath(floor, startId, goalId, isEdgeBlocked);
    if (!pathIds || pathIds.length < 2) continue;
    const points = pathIdsToPoints(floor, pathIds);
    const start = { x: location.x, y: location.y };
    const rest = normDistance(start, points[0]) > SNAP_MERGE_EPS ? points : points.slice(1);
    routes.push({ id: goalId, priority, kind, points: [start, ...rest] });
  }
  return routes;
}

/** Name of the exit (or stairs) a route leads to. Route ids are goal node ids. */
function getRouteDestination(routeId) {
  return getNodeById(routeId);
}

module.exports = { getEvacuationRoutesForFloor, pickGraphRoutingStartId, getRouteDestination };

/**
 * Plans the way out: the best path to each exit comes from the walk graph in `floorNodes.js` +
 * `floorGraph.js`, `pathfinding.getSafestRoute` picks the winner, and stairs link the two floors.
 */

const { shortestPath, getEdgePoints } = require("./floorGraph");
const { getNodesForFloor, getNodeById } = require("./floorNodes");
const { getRoomNodeAt } = require("./roomHighlight");
const { getSafestRoute, routeIsValid } = require("./pathfinding");
const { normDistance } = require("./mapGeometry");

/** Exits per floor. Order only breaks ties between equally long paths (earlier wins). */
const EXITS = {
  1: ["f1_exit_1", "f1_exit_2", "f1_exit_3"],
  2: [
    "f2_exit_1",
    "f2_exit_2",
    "f2_exit_7",
    "f2_exit_3",
    "f2_exit_4",
    "f2_exit_6",
    "f2_exit_north_private",
    "f2_exit_bb_n",
  ],
};

/** Stairs per floor. Each node's `meta.linkedStairsId` is the landing on the other floor. */
const STAIRS = { 1: ["f1_stairs_e2"], 2: ["f2_stairs_e2"] };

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
 * Shortest route that avoids every fire, from a point to the best of `goalIds` on the same floor.
 * @param {{ floor: number, x: number, y: number }} start normalized
 * @param {string[]} goalIds
 * @param {Array<{ floor: number, x: number, y: number, radius: number }>} fireZones
 * @returns {{ id: string, floor: number, points: { x: number, y: number }[], distance: number } | null}
 */
function findRoute(start, goalIds, fireZones) {
  const { floor } = start;
  const startId = pickGraphRoutingStartId(start, floor);
  if (!startId) return null;

  const hazards = fireZones.filter((z) => z.floor === floor);
  const isEdgeBlocked = hazards.length
    ? (e) => !routeIsValid(getEdgePoints(floor, e.from, e.to), hazards)
    : undefined;

  const location = { x: start.x, y: start.y };
  const routes = [];
  goalIds.forEach((goalId, priority) => {
    // Already standing there, e.g. on the stair landing.
    if (goalId === startId) {
      routes.push({ id: goalId, priority, points: [location, getNodeById(goalId)] });
      return;
    }
    const pathIds = shortestPath(floor, startId, goalId, isEdgeBlocked);
    if (!pathIds) return;
    const points = pathIdsToPoints(floor, pathIds);
    const rest = normDistance(location, points[0]) > SNAP_MERGE_EPS ? points : points.slice(1);
    routes.push({ id: goalId, priority, points: [location, ...rest] });
  });
  const best = getSafestRoute({ location, routes, fireZones, floor });
  return best && { ...best, floor };
}

/**
 * The way out, as one leg per floor.
 *
 * An exit on the current floor always wins. The stairs are a last resort: they are used only when
 * every exit on this floor is blocked, and only if the other floor has a clear exit to reach.
 *
 * @param {{ floor: number, x: number, y: number }} start normalized
 * @param {Array<{ floor: number, x: number, y: number, radius: number }>} [fireZones]
 * @returns one leg, two legs (to the stairs, then landing to exit), or null when nothing is clear
 */
function planEvacuation(start, fireZones = []) {
  const direct = findRoute(start, EXITS[start.floor], fireZones);
  if (direct) return [direct];

  for (const stairsId of STAIRS[start.floor]) {
    const toStairs = findRoute(start, [stairsId], fireZones);
    if (!toStairs) continue;
    const landing = getNodeById(getNodeById(stairsId).meta.linkedStairsId);
    const onward = findRoute(landing, EXITS[landing.floor], fireZones);
    if (onward) return [toStairs, onward];
  }
  return null;
}

module.exports = { planEvacuation, EXITS, STAIRS };

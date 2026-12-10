/**
 * Sanity check for the map data. Run with `npm run check:map` after editing nodes or shapes.
 *  1. Every room node sits inside its own room polygon.
 *  2. No walking edge crosses a wall anywhere except at a doorway.
 *  3. Every room can reach an exit on its own floor, without the stairs.
 *  4. With every exit on one floor on fire, every room with an indoor path to the stairs
 *     gets out that way. With both floors blocked, no route is offered.
 */
const { getNodesForFloor, getNodeById } = require("../utils/floorNodes");
const { getEdgesForFloor, getEdgePoints, shortestPath } = require("../utils/floorGraph");
const { getFloorShapes, findRoomAtNorm, getRoomByNodeId } = require("../utils/floorShapes");
const { planEvacuation, EXITS, STAIRS } = require("../utils/evacuationRoutes");
const { createFireZone } = require("../utils/fireZones");
const { normToWorld } = require("../utils/mapGeometry");

const NOT_WALLED = new Set(["commons", "outdoor"]);
const DOOR_TOLERANCE = 2.5;
const problems = [];

function crossing([x1, y1, x2, y2], [x3, y3, x4, y4]) {
  const d = (x2 - x1) * (y4 - y3) - (y2 - y1) * (x4 - x3);
  if (Math.abs(d) < 1e-9) return null;
  const t = ((x3 - x1) * (y4 - y3) - (y3 - y1) * (x4 - x3)) / d;
  const u = ((x3 - x1) * (y2 - y1) - (y3 - y1) * (x2 - x1)) / d;
  if (t < 0 || t > 1 || u < 0 || u > 1) return null;
  return [x1 + t * (x2 - x1), y1 + t * (y2 - y1)];
}

function distToSegment([px, py], [x1, y1, x2, y2]) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(px - x1 - t * dx, py - y1 - t * dy);
}

const sides = (pts) => pts.map((p, i) => [...p, ...pts[(i + 1) % pts.length]]);

for (const floor of [1, 2]) {
  const shapes = getFloorShapes(floor);
  const walls = [
    ...sides(shapes.outline),
    ...shapes.walls,
    ...shapes.rooms.filter((r) => !NOT_WALLED.has(r.type)).flatMap((r) => sides(r.points)),
  ];

  for (const n of getNodesForFloor(floor)) {
    const shape = getRoomByNodeId(floor, n.id);
    if (n.type === "room" && !shape) problems.push(`${n.id} has no room shape`);
    if (shape && findRoomAtNorm(floor, n) !== shape) problems.push(`${n.id} is outside its own room`);
    if (n.type === "room" && planEvacuation(n)?.length !== 1) problems.push(`${n.id} cannot reach an exit on its floor`);
  }

  for (const r of shapes.rooms) {
    if (r.nodeId && !getNodeById(r.nodeId)) problems.push(`shape ${r.id} links to missing node ${r.nodeId}`);
  }

  for (const e of getEdgesForFloor(floor)) {
    const pts = getEdgePoints(floor, e.from, e.to).map((p) => normToWorld(floor, p));
    for (let i = 1; i < pts.length; i += 1) {
      const step = [pts[i - 1].x, pts[i - 1].y, pts[i].x, pts[i].y];
      for (const w of walls) {
        const hit = crossing(step, w);
        if (hit && !shapes.openings.some((o) => distToSegment(hit, o) < DOOR_TOLERANCE)) {
          problems.push(`${e.from} > ${e.to} crosses a wall at ${hit.map(Math.round).join(", ")} (world)`);
        }
      }
    }
  }
}

const firesAtExits = (floor) => EXITS[floor].map((id) => createFireZone(getNodeById(id)));

for (const floor of [1, 2]) {
  const other = floor === 1 ? 2 : 1;
  for (const id of STAIRS[floor]) {
    const landing = getNodeById(getNodeById(id).meta.linkedStairsId);
    if (landing?.floor !== other || landing.meta.linkedStairsId !== id) problems.push(`${id} is not linked both ways`);
  }
  for (const n of getNodesForFloor(floor)) {
    const isOutdoors = getRoomByNodeId(floor, n.id)?.type === "outdoor";
    // North Room opens only to the outside, so there is no indoor path from it to the stairs.
    const hasStairs = STAIRS[floor].some((id) => shortestPath(floor, n.id, id));
    if (!["room", "stairs"].includes(n.type) || isOutdoors || !hasStairs) continue;
    const legs = planEvacuation(n, firesAtExits(floor));
    if (legs?.length !== 2 || !STAIRS[floor].includes(legs[0].id) || !EXITS[other].includes(legs[1].id)) {
      problems.push(`${n.id} does not fall back to the stairs when floor ${floor} exits are blocked`);
    }
    if (planEvacuation(n, [...firesAtExits(1), ...firesAtExits(2)])) problems.push(`${n.id} gets a route with every exit blocked`);
  }
}

const unique = [...new Set(problems)];
unique.forEach((p) => console.log(`x ${p}`));
console.log(unique.length ? `${unique.length} problem(s)` : "Map OK");
process.exit(unique.length ? 1 : 0);

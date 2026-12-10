/**
 * Walkable graph: edges between node ids, doorway waypoints, shortest path.
 *
 * WHERE TO CONNECT NODES FOR PATHFINDING:
 * ---------------------------------------------------------------------------
 * • Floors 1 & 2: edges are built from `FLOOR_*_ACCESSIBLE_NODE_IDS` in `floorNodes.js`.
 *   Do not duplicate those pairs here.
 * • Optional `weight` on an edge overrides geometric length.
 */

const { getNodesForFloor, getNodeById } = require("./floorNodes");
const { planToNorm, normDistance } = require("./mapGeometry");

/**
 * Doorways. A straight line between two nodes often cuts through a wall, so these edges bend
 * through the points listed here (plan-image pixels, same as `floorShapes.js`).
 * Key is "from>to"; the reverse direction is handled automatically.
 */
const EDGE_WAYPOINTS = {
  1: {
    "f1_room_1>f1_hall_w_core": [[397, 253]],
    "f1_room_2>f1_hall_w_core": [[380, 253]],
    "f1_room_3>f1_hall_w_core": [[380, 241]],
    "f1_room_4>f1_hall_w_core": [[397, 241]],
    "f1_room_w_n>f1_hall_w_bridge": [[330.5, 267]],
    "f1_room_move_1>f1_hall_mid": [[467.5, 277]],
    "f1_room_move_1>f1_room_move_2": [[441.5, 245]],
    "f1_room_move_1>f1_room_move_3": [[466.5, 245]],
    "f1_room_move_2>f1_room_move_3": [[460, 240]],
    "f1_room_move_3>f1_hall_move_e": [[487, 245]],
    "f1_room_move_4>f1_hall_move_e": [[493, 245]],
    "f1_room_tiny_1>f1_room_move_4": [[523, 225]],
    "f1_room_tiny_2>f1_room_move_4": [[523, 241.5]],
    "f1_room_move_e_upper>f1_hall_move_e": [[485, 249.5]],
    "f1_room_move_e_lower>f1_hall_move_e": [[485, 256.5]],
    "f1_room_plain_3>f1_hall_e": [[479, 277]],
    "f1_room_misc>f1_hall_e_pre": [[521, 265], [518.5, 268]],
    "f1_hall_e_pre>f1_hall_e": [[517.5, 277]],
    "f1_stairs_e2>f1_hall_e": [[503, 293]],
  },
  2: {
    "f2_room_6_game>f2_hall_w1": [[498, 421]],
    "f2_room_classroom_1>f2_hall_w1": [[505.5, 447]],
    "f2_room_classroom_2>f2_hall_w1": [[529, 447]],
    "f2_room_classroom_2>f2_room_youth": [[529, 447]],
    "f2_room_classroom_3>f2_hall_w2": [[632.5, 447]],
    "f2_room_classroom_4>f2_hall_w3": [[657.5, 447]],
    "f2_room_classroom_5>f2_hall_w2": [[630, 411]],
    "f2_hall_w_exit_w1>f2_room_youth": [[532, 396]],
    "f2_hall_w_exit_w2>f2_room_youth": [[611, 398]],
    "f2_hall_w_exit_w2>f2_hall_w2": [[613, 418]],
    "f2_room_cafe_3>f2_hall_w4": [[724.5, 403], [724.5, 412]],
    "f2_room_cafe_3>f2_room_cafe": [[732, 396]],
    "f2_room_cafe>f2_hall_w5": [[804, 411]],
    "f2_hall_e2>f2_stairs_e2": [[877, 441]],
    "f2_hall_e2>f2_hall_e3": [[928, 418]],
    "f2_room_offices>f2_hall_n2": [[926, 242], [935, 259]],
    "f2_room_basketball>f2_hall_test": [[828, 255.6]],
    "f2_hall_ec_mid>f2_room_basketball_court_2": [[1051.5, 352.4]],
    "f2_hall_ec_mid>f2_hall_e_courts_teens": [[1040, 384]],
    "f2_room_ne_n3>f2_hall_n3": [[995, 381]],
    "f2_room_e_courts_w>f2_hall_e_courts_teens": [[1042.5, 419.5]],
    "f2_room_e_courts_s>f2_room_teens": [[1089.5, 457.5]],
    "f2_room_s_courts_n>f2_hall_s_courts": [[1156.5, 508.8]],
    "f2_hall_s_courts>f2_room_basketball_court_2": [[1208, 475.7]],
  },
};

/**
 * Points walked along one edge, both end nodes included (normalized).
 * @returns {{ x: number, y: number }[]}
 */
function getEdgePoints(floor, fromId, toId) {
  const a = getNodeById(fromId);
  const b = getNodeById(toId);
  const table = EDGE_WAYPOINTS[floor] || {};
  const forward = table[`${fromId}>${toId}`];
  const reverse = table[`${toId}>${fromId}`];
  const via = forward || (reverse ? [...reverse].reverse() : []);
  return [{ x: a.x, y: a.y }, ...via.map((p) => planToNorm(floor, p)), { x: b.x, y: b.y }];
}

/**
 * @typedef {Object} GraphEdge
 * @property {string} from
 * @property {string} to
 * @property {number} [weight]
 * @property {boolean} [bidirectional] default true
 */

/** @type {Record<number, GraphEdge[]>} */
const EDGES_BY_FLOOR = {};

/**
 * Undirected edges from each node’s `accessibleNodeIds` (see `FLOOR_*_ACCESSIBLE_NODE_IDS`).
 * @param {number} floor
 * @returns {GraphEdge[]}
 */
function buildEdgesFromAccessibility(floor) {
  const nodes = getNodesForFloor(floor);
  const seen = new Set();
  /** @type {GraphEdge[]} */
  const edges = [];
  for (const n of nodes) {
    const ids = n.accessibleNodeIds;
    if (!Array.isArray(ids)) continue;
    for (const tid of ids) {
      const a = n.id < tid ? n.id : tid;
      const b = n.id < tid ? tid : n.id;
      const k = `${a}\0${b}`;
      if (seen.has(k)) continue;
      seen.add(k);
      edges.push({ from: n.id, to: tid, bidirectional: true });
    }
  }
  return edges;
}

function getEdgesForFloor(floor) {
  if (floor === 1 || floor === 2) return buildEdgesFromAccessibility(floor);
  return EDGES_BY_FLOOR[floor] ? [...EDGES_BY_FLOOR[floor]] : [];
}

/** Walking distance along an edge, doorways included. */
function getEdgeLength(floor, fromId, toId) {
  const pts = getEdgePoints(floor, fromId, toId);
  let total = 0;
  for (let i = 1; i < pts.length; i += 1) total += normDistance(pts[i - 1], pts[i]);
  return total;
}

/**
 * Weighted adjacency for pathfinding (edge length in map space).
 * @param {number} floor
 * @param {(edge: GraphEdge) => boolean} [isEdgeBlocked] skip edges a hazard is sitting on
 * @returns {Record<string, { to: string, weight: number }[]>}
 */
function buildWeightedAdjacencyList(floor, isEdgeBlocked) {
  const edges = getEdgesForFloor(floor).filter((e) => !isEdgeBlocked || !isEdgeBlocked(e));
  /** @type {Record<string, { to: string, weight: number }[]>} */
  const adj = {};
  for (const e of edges) {
    const w = e.weight != null ? e.weight : getEdgeLength(floor, e.from, e.to);
    const bothWays = e.bidirectional !== false;
    if (!adj[e.from]) adj[e.from] = [];
    adj[e.from].push({ to: e.to, weight: w });
    if (bothWays) {
      if (!adj[e.to]) adj[e.to] = [];
      adj[e.to].push({ to: e.from, weight: w });
    }
  }
  return adj;
}

/**
 * Shortest path between graph nodes (Dijkstra). Returns ordered node ids or null.
 * @param {number} floor
 * @param {string} startId
 * @param {string} goalId
 * @param {(edge: GraphEdge) => boolean} [isEdgeBlocked]
 * @returns {string[] | null}
 */
function shortestPath(floor, startId, goalId, isEdgeBlocked) {
  const nodes = getNodesForFloor(floor);
  const nodeIds = nodes.map((n) => n.id);
  if (!nodeIds.includes(startId) || !nodeIds.includes(goalId)) return null;

  const adj = buildWeightedAdjacencyList(floor, isEdgeBlocked);
  const INF = Number.POSITIVE_INFINITY;
  /** @type {Record<string, number>} */
  const dist = {};
  /** @type {Record<string, string | undefined>} */
  const prev = {};
  for (const id of nodeIds) dist[id] = INF;
  dist[startId] = 0;

  const visited = new Set();
  while (true) {
    let u = null;
    let best = INF;
    for (const id of nodeIds) {
      if (!visited.has(id) && dist[id] < best) {
        best = dist[id];
        u = id;
      }
    }
    if (u === null || best === INF) break;
    if (u === goalId) break;
    visited.add(u);
    for (const { to, weight } of adj[u] || []) {
      const nd = dist[u] + weight;
      if (nd < dist[to]) {
        dist[to] = nd;
        prev[to] = u;
      }
    }
  }

  if (dist[goalId] === INF) return null;

  const path = [];
  let cur = goalId;
  while (true) {
    path.push(cur);
    if (cur === startId) break;
    const p = prev[cur];
    if (p === undefined) return null;
    cur = p;
  }
  path.reverse();
  return path;
}

module.exports = {
  EDGES_BY_FLOOR,
  buildEdgesFromAccessibility,
  getEdgesForFloor,
  buildWeightedAdjacencyList,
  getEdgePoints,
  getEdgeLength,
  shortestPath,
};

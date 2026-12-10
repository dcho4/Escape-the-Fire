/** One floor drawn from `utils/floorShapes.js`: footprint, rooms, walls, doorways. World coordinates. */
const React = require("react");
const { G, Path, Polygon } = require("react-native-svg");
const { getFloorShapes } = require("../utils/floorShapes");
const { mapColors: c, roomStyles } = require("../theme");
const { CourtLines, pts } = require("./SiteLayer");

const GYM_LINES = [[1153, 239], [1323, 372], [1244, 472], [1074, 339]];
const OUTDOOR_LINES = [[1376, 397], [1245, 567], [1345, 644], [1477, 475]];
const SMALL_GYM_LINES = [[751, 190], [873, 170], [884, 237], [762, 257]];

const toPath = (segments) => segments.map(([x1, y1, x2, y2]) => `M${x1} ${y1}L${x2} ${y2}`).join("");

/** Parallel treads across the narrow direction of a stairwell. */
function stairTreads({ bounds: b }) {
  const segments = [];
  const along = b.maxX - b.minX;
  for (let x = b.minX + 6; x < b.minX + along - 3; x += 6) segments.push([x, b.minY + 4, x, b.maxY - 4]);
  return toPath(segments);
}

const FloorLayer = React.memo(function FloorLayer({ floor }) {
  const { outline, rooms, interiorDoors, exteriorDoors, walls } = getFloorShapes(floor);
  const upper = floor === 1 ? getFloorShapes(2) : null;
  const walled = rooms.filter((r) => r.type !== "outdoor" && r.type !== "commons");
  return (
    <G>
      {upper ? <Polygon points={pts(upper.outline)} fill={c.upperLevel} stroke="#d3d6da" strokeWidth={1.5} /> : null}
      {rooms
        .filter((r) => r.type === "outdoor")
        .map((r) => (
          <G key={r.id}>
            <Polygon points={pts(r.points)} fill={roomStyles.outdoor.fill} />
            <CourtLines corners={OUTDOOR_LINES} stroke="#ffffff" />
          </G>
        ))}
      <Polygon points={pts(outline.map(([x, y]) => [x + 3, y + 4]))} fill="#3c4043" opacity={0.12} />
      <Polygon points={pts(outline)} fill={c.hall} />
      {rooms
        .filter((r) => r.type !== "outdoor")
        .map((r) => (
          <Polygon key={r.id} points={pts(r.points)} fill={roomStyles[r.type].fill} />
        ))}
      {rooms
        .filter((r) => r.type === "stairs")
        .map((r) => (
          <Path key={r.id} d={stairTreads(r)} stroke="#b4bbc4" strokeWidth={1.2} />
        ))}
      {floor === 2 ? (
        <G>
          <CourtLines corners={GYM_LINES} stroke="#c3b8ea" />
          <CourtLines corners={SMALL_GYM_LINES} stroke="#c3b8ea" width={1.1} />
        </G>
      ) : null}
      {walled.map((r) => (
        <Polygon key={r.id} points={pts(r.points)} fill="none" stroke={c.wall} strokeWidth={1.5} strokeLinejoin="round" />
      ))}
      <Path d={toPath(walls)} stroke={c.wall} strokeWidth={1.2} strokeLinecap="round" />
      <Polygon points={pts(outline)} fill="none" stroke={c.outerWall} strokeWidth={2.6} strokeLinejoin="round" />
      <Path d={toPath(interiorDoors)} stroke={c.hall} strokeWidth={2} />
      <Path d={toPath(exteriorDoors)} stroke={c.hall} strokeWidth={3} />
    </G>
  );
});

module.exports = FloorLayer;

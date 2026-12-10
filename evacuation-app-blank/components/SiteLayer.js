/**
 * Everything outside the building: woods, lawns, roads, parking, paths, trees.
 * Hand-simplified from the site plan; world coordinates (see `utils/mapGeometry.js`).
 * Decorative only. Nothing here affects routing.
 */
const React = require("react");
const { G, Path, Polygon, Circle, Rect } = require("react-native-svg");
const { mapColors: c } = require("../theme");

const pts = (list) => list.map((p) => p.join(",")).join(" ");

/** Smooth curve through points (Catmull-Rom converted to Beziers). */
function smooth(list, closed = false) {
  const n = list.length;
  const at = (i) => (closed ? list[(i + n) % n] : list[Math.max(0, Math.min(n - 1, i))]);
  let d = `M${at(0)}`;
  for (let i = 0; i < (closed ? n : n - 1); i += 1) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${c1} ${c2} ${p2}`;
  }
  return closed ? `${d}Z` : d;
}

const WOODS = smooth(
  [[-420, 700], [-180, 640], [120, 590], [480, 594], [800, 590], [935, 512], [1035, 512], [1180, 628],
   [1320, 735], [1420, 800], [1400, 1100], [1300, 1500], [400, 1700], [-500, 1500], [-620, 1000]],
  true
);
const LAWN = smooth(
  [[-690, 0], [-520, 40], [-330, 150], [-130, 290], [20, 215], [200, 205], [350, 245], [420, 238], [428, 336],
   [428, 445], [235, 445], [170, 580], [-60, 625], [-300, 645], [-560, 620], [-760, 540], [-860, 330], [-800, 110]],
  true
);
const FRONT_LAWN = smooth([[365, 285], [430, 278], [488, 292], [490, 332], [365, 332]], true);

const ROADS = [
  { w: 84, d: smooth([[-1500, 260], [-1180, 120], [-980, -130], [-700, -160], [-560, -70], [-280, 120], [-110, 190], [60, 150], [330, 160], [560, 130], [800, 50], [980, -40], [1130, -150], [1190, -420], [1210, -1500]]) },
  { w: 60, d: smooth([[990, -48], [1180, -40], [1400, 90], [1640, 250], [1760, 420], [1700, 620], [1500, 780], [1440, 1000], [1430, 1500]]) },
  { w: 46, d: smooth([[-1060, 60], [-1080, 380], [-960, 620], [-700, 760], [-420, 900], [-300, 1120]]) },
];
const PARKING = [
  [[1085, 98], [1190, 6], [1600, 290], [1520, 420], [1370, 345]],
  [[-650, -80], [-600, -150], [-60, 160], [-90, 240], [-160, 250]],
];
const PATHS = [
  { w: 16, d: smooth([[0, 262], [120, 252], [250, 258], [400, 240], [520, 215], [700, 155], [900, 70], [985, 20]]) },
  { w: 12, d: "M352 250V470" },
  { w: 12, d: "M362 481H452" },
  { w: 12, d: "M548 296L582 210" },
  { w: 14, d: "M1002 130L1022 270" },
  { w: 14, d: "M1040 80L1385 345" },
];
const TRAILS = [
  smooth([[372, 572], [385, 635], [424, 690], [432, 760], [430, 830], [360, 940], [180, 1090], [-20, 1230]]),
  smooth([[432, 828], [520, 808], [640, 735], [760, 682], [880, 670], [1000, 704], [1110, 732], [1190, 708], [1232, 662]]),
];

const ENTRY_PLAZA = [[490, 300], [690, 296], [676, 236], [735, 244], [760, 300], [800, 300], [800, 336], [490, 336]];
const NE_PLAZA = [[976, 274], [1018, 268], [1060, 240], [1085, 200], [1130, 175], [1060, 290], [991, 308]];
const WEST_PLAZA = [[235, 439], [380, 439], [380, 510], [862, 510], [862, 578], [168, 578], [180, 520]];
const EAST_PLAZA = [[931, 438], [1361, 371], [1507, 482], [1322, 722], [1040, 507], [931, 507]];

const GARDENS = [
  { fill: c.lawn, p: [[482, 518], [597, 518], [597, 566], [482, 566]] },
  { fill: c.lawn, p: [[613, 518], [688, 518], [688, 566], [613, 566]] },
  { fill: c.sand, p: [[688, 518], [806, 518], [806, 566], [688, 566]] },
  { fill: c.sand, p: [[1232, 582], [1333, 661], [1313, 683], [1214, 606]] },
  { fill: c.woods, p: [[362, 278], [428, 300], [428, 441], [362, 441]] },
  { fill: c.woods, p: [[381, 490], [452, 490], [452, 566], [381, 566]] },
  { fill: c.woods, p: [[680, 165], [735, 152], [982, 132], [1005, 132], [1018, 268], [976, 274], [1001, 248], [982, 138], [739, 181], [752, 250], [700, 254]] },
  { fill: c.woods, p: [[969, 316], [991, 307], [1050, 296], [1145, 186], [1375, 362], [1361, 371], [1145, 202], [1022, 359]] },
];
const ROUND_LAWNS = [
  smooth([[570, 215], [620, 188], [668, 205], [680, 262], [650, 298], [560, 298]], true),
  smooth([[490, 235], [552, 206], [530, 292], [488, 288]], true),
];

const SOCCER = [[-640, 85], [-211, 287], [-362, 581], [-791, 364]];
const BOWL = [[257, 450], [366, 450], [366, 568], [257, 568]];

const TREES = [
  [35, 408, 40], [64, 293, 40], [159, 352, 40], [226, 277, 40], [304, 306, 38], [283, 388, 40], [130, 463, 40],
  [130, 540, 40], [205, 420, 42], [47, 234, 27], [130, 220, 27], [216, 221, 25], [296, 240, 25], [454, 248, 36],
  [640, 199, 38], [425, 298, 22], [220, 482, 24], [920, 86, 29], [1004, 107, 38], [1053, 221, 30], [1014, 6, 34],
  [1045, 165, 15], [1080, 154, 15], [1299, 256, 36], [1368, 181, 36], [1403, 388, 34], [1483, 450, 34],
  [918, 544, 30], [981, 550, 30], [1034, 575, 30], [1081, 577, 30], [1020, 526, 26], [1176, 667, 30], [1239, 686, 26],
  [1287, 731, 28], [1358, 742, 28], [1400, 688, 28], [1442, 633, 28], [1484, 580, 28], [1527, 525, 28],
  [886, 567, 15], [926, 580, 15], [951, 615, 16], [990, 598, 16], [1101, 621, 15], [1149, 619, 15], [1091, 670, 15], [1122, 660, 15],
  [744, 159, 14], [784, 153, 14], [825, 147, 14], [865, 143, 14],
  [463, 600, 15], [514, 600, 15], [565, 600, 15], [616, 600, 15], [667, 600, 15], [718, 600, 15], [769, 600, 15], [820, 600, 15],
  [336, 308, 14], [336, 361, 14], [336, 411, 14], [373, 308, 13], [373, 361, 13], [373, 411, 13],
  [-60, 420, 38], [-150, 560, 30], [-230, 560, 30], [-680, 40, 32], [-560, 20, 36], [-470, 70, 36], [-300, 160, 36], [-180, 240, 36],
];

/** Court lines for a rectangle given as 4 corners; corners[0]-[1] is a long side. */
function CourtLines({ corners, stroke, width = 1.4 }) {
  const [a, b, d2, d] = corners;
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const wid = Math.hypot(d[0] - a[0], d[1] - a[1]);
  const ux = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
  const uy = [(d[0] - a[0]) / wid, (d[1] - a[1]) / wid];
  const at = (x, y) => [a[0] + ux[0] * x + uy[0] * y, a[1] + ux[1] * x + uy[1] * y].map((v) => v.toFixed(1));
  const clockwise = ux[0] * uy[1] - ux[1] * uy[0] > 0;
  const flag = (v) => (clockwise ? v : 1 - v);
  const keyW = wid * 0.28;
  const keyL = len * 0.2;
  const r = keyW / 2;
  const arc = wid * 0.4;
  const mid = wid / 2;
  const end = (x, s) =>
    `M${at(x, mid - r)}L${at(x + s * keyL, mid - r)}A${r} ${r} 0 0 ${flag(s > 0 ? 1 : 0)} ${at(x + s * keyL, mid + r)}L${at(x, mid + r)}` +
    `M${at(x, mid - arc)}L${at(x + s * len * 0.07, mid - arc)}A${arc} ${arc} 0 0 ${flag(s > 0 ? 1 : 0)} ${at(x + s * len * 0.07, mid + arc)}L${at(x, mid + arc)}`;
  const [cx, cy] = at(len / 2, mid);
  return (
    <G>
      <Polygon points={pts([a, b, d2, d])} fill="none" stroke={stroke} strokeWidth={width} />
      <Path
        d={`M${at(len / 2, 0)}L${at(len / 2, wid)}${end(0, 1)}${end(len, -1)}`}
        fill="none"
        stroke={stroke}
        strokeWidth={width}
      />
      <Circle cx={cx} cy={cy} r={r} fill="none" stroke={stroke} strokeWidth={width} />
    </G>
  );
}

const SiteLayer = React.memo(function SiteLayer() {
  return (
    <G>
      <Rect x={-6000} y={-6000} width={13000} height={13000} fill={c.ground} />
      <Path d={WOODS} fill={c.woods} />
      <Path d={LAWN} fill={c.lawn} />
      {ROADS.map((r) => (
        <Path key={`e${r.w}`} d={r.d} fill="none" stroke={c.roadEdge} strokeWidth={r.w + 5} strokeLinecap="round" />
      ))}
      {PARKING.map((p, i) => (
        <Polygon key={i} points={pts(p)} fill={c.parking} stroke={c.roadEdge} strokeWidth={2.5} strokeLinejoin="round" />
      ))}
      {ROADS.map((r) => (
        <Path key={r.w} d={r.d} fill="none" stroke={c.road} strokeWidth={r.w} strokeLinecap="round" />
      ))}
      {TRAILS.map((d) => (
        <Path key={d} d={d} fill="none" stroke={c.trail} strokeWidth={8} strokeLinecap="round" />
      ))}
      <Path d={FRONT_LAWN} fill={c.lawn} />
      {ROUND_LAWNS.map((d) => (
        <Path key={d} d={d} fill={c.lawn} />
      ))}
      {[ENTRY_PLAZA, NE_PLAZA, WEST_PLAZA, EAST_PLAZA].map((p, i) => (
        <Polygon key={i} points={pts(p)} fill={c.plaza} />
      ))}
      {PATHS.map((p) => (
        <Path key={p.d} d={p.d} fill="none" stroke={c.plaza} strokeWidth={p.w} strokeLinecap="round" strokeLinejoin="round" />
      ))}
      {GARDENS.map((g, i) => (
        <Polygon key={i} points={pts(g.p)} fill={g.fill} />
      ))}
      <Polygon points={pts(SOCCER)} fill={c.field} stroke="#e5f4e0" strokeWidth={4} />
      <Path d="M-425.5 186L-576.5 472.5" stroke="#e5f4e0" strokeWidth={3} />
      <Circle cx={-501} cy={329} r={52} fill="none" stroke="#e5f4e0" strokeWidth={3} />
      <Polygon points={pts(BOWL)} fill="#d5dadf" stroke="#ffffff" strokeWidth={2} />
      <Path d="M257 486H294A23 23 0 0 1 294 532H257M257 460H272A49 49 0 0 1 272 558H257" fill="none" stroke="#ffffff" strokeWidth={1.6} />
      {TREES.map(([x, y, r]) => (
        <Circle key={`${x},${y}`} cx={x} cy={y} r={r} fill={c.tree} opacity={0.5} />
      ))}
    </G>
  );
});

module.exports = { SiteLayer, CourtLines, pts };

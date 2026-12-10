/**
 * Vector floor plans: every room is its own polygon.
 *
 * HOW TO EDIT
 * ---------------------------------------------------------------------------
 * Points are pixel positions in that floor's plan image (`assets/floor1.png`, `assets/floor2.png`).
 * Open the PNG in any editor that shows the cursor position and copy the numbers.
 *
 * - `outline`   building footprint; anything inside it without a room reads as hallway
 * - `rooms`     `nodeId` links a room to `floorNodes.js` (name, routing). No nodeId = background only
 * - `openings`  doors and open edges, drawn as gaps in the walls: [x1, y1, x2, y2]
 * - `walls`     extra interior partitions: [x1, y1, x2, y2]
 *
 * Run `npm run check:map` after editing. It fails if a walking route crosses a wall.
 */

const { planToWorld, pointInPolygon, polygonArea, polygonCentroid, boundsOf, normToWorld } = require("./mapGeometry");

const rect = (x1, y1, x2, y2) => [[x1, y1], [x2, y1], [x2, y2], [x1, y2]];

const FLOOR_1 = {
  outline: [[308, 220], [536, 220], [536, 297], [318, 297], [318, 267], [308, 267]],
  rooms: [
    { id: "west", nodeId: "f1_room_w_n", type: "neutral", points: rect(308, 220, 341, 267) },
    { id: "squash3", nodeId: "f1_room_3", type: "sport", points: rect(341, 220, 380, 247) },
    { id: "squash2", nodeId: "f1_room_2", type: "sport", points: rect(341, 247, 380, 272) },
    { id: "squash4", nodeId: "f1_room_4", type: "sport", points: rect(397, 220, 437, 247) },
    { id: "squash1", nodeId: "f1_room_1", type: "sport", points: rect(397, 247, 437, 272) },
    { id: "move2", nodeId: "f1_room_move_2", type: "neutral", points: rect(437, 220, 460, 245) },
    { id: "move3", nodeId: "f1_room_move_3", type: "neutral", points: rect(460, 220, 490, 245) },
    { id: "move4", nodeId: "f1_room_move_4", type: "neutral", points: rect(490, 220, 523, 245) },
    { id: "tiny1", nodeId: "f1_room_tiny_1", type: "neutral", points: rect(523, 220, 536, 233) },
    { id: "tiny2", nodeId: "f1_room_tiny_2", type: "neutral", points: rect(523, 233, 536, 245) },
    { id: "move1", nodeId: "f1_room_move_1", type: "youth", points: rect(437, 245, 471, 277) },
    { id: "small1", nodeId: "f1_room_move_e_upper", type: "neutral", points: rect(471, 245, 485, 253) },
    { id: "small2", nodeId: "f1_room_move_e_lower", type: "neutral", points: rect(471, 253, 485, 262) },
    { id: "office", nodeId: "f1_room_plain_3", type: "office", points: rect(471, 262, 485, 277) },
    {
      id: "wc",
      type: "restroom",
      points: [[496, 245], [521, 245], [521, 262], [516, 262], [516, 274], [496, 274]],
    },
    { id: "east", nodeId: "f1_room_misc", type: "neutral", points: rect(521, 245, 536, 268) },
    { id: "elevator", type: "elevator", points: rect(523, 268, 536, 277) },
    { id: "service", type: "service", points: rect(527, 277, 536, 289) },
    { id: "stairs", nodeId: "f1_stairs_e2", type: "stairs", points: rect(503, 289, 536, 297) },
  ],
  openings: [
    [328, 267, 333, 267],
    [380, 238, 380, 244], [380, 250, 380, 256], [397, 238, 397, 244], [397, 250, 397, 256],
    [439, 245, 444, 245], [464, 245, 469, 245], [460, 237, 460, 243],
    [485, 245, 489, 245], [491, 245, 495, 245],
    [523, 222, 523, 228], [523, 239, 523, 244],
    [465, 277, 470, 277], [438, 277, 443, 277],
    [485, 247, 485, 252], [485, 254, 485, 259], [476, 277, 482, 277],
    [496, 263, 496, 272], [516, 263, 516, 272],
    [521, 262.5, 521, 267.5],
    [523, 270, 523, 275],
    [503, 290, 503, 296],
    // Exits
    [384, 297, 396, 297], [487, 297, 500, 297], [325, 297, 338, 297],
  ],
  walls: [
    [341, 267, 341, 280], [341, 292, 341, 297], [351, 272, 351, 279], [351, 292, 351, 297],
    [437, 277, 437, 281], [437, 292, 437, 297],
    [496, 253, 521, 253], [501, 253, 501, 262], [506, 253, 506, 262], [511, 253, 511, 262],
  ],
};

const FLOOR_2 = {
  outline: [
    [428, 336], [538, 336], [538, 319], [597, 319], [597, 336], [778, 336], [778, 288], [757, 292],
    [752, 268], [739, 181], [982, 138], [1001, 248], [973, 254], [976, 275], [986, 273], [991, 307],
    [969, 311], [969, 316], [1022, 359], [1037, 341], [1145, 202], [1361, 371], [1252, 510],
    [1180, 602], [947, 420], [931, 440], [931, 507], [452, 507], [452, 441], [428, 441],
  ],
  rooms: [
    {
      id: "games",
      nodeId: "f2_room_6_game",
      type: "youth",
      points: [[428, 336], [508, 336], [508, 352], [498, 352], [498, 441], [428, 441]],
    },
    { id: "closet_w1", type: "service", points: rect(508, 336, 521, 352) },
    { id: "closet_w2", type: "service", points: rect(498, 352, 521, 376) },
    { id: "closet_w3", type: "service", points: rect(498, 376, 521, 391) },
    { id: "stairs_w", type: "stairs", points: rect(538, 319, 597, 346) },
    { id: "wc_w", type: "restroom", points: rect(537, 346, 604, 366) },
    {
      id: "youth",
      nodeId: "f2_room_youth",
      type: "commons",
      points: [[498, 391], [621, 391], [621, 441], [498, 441]],
    },
    {
      id: "class1",
      nodeId: "f2_room_classroom_1",
      type: "youth",
      points: [[452, 441], [498, 441], [498, 447], [516, 447], [516, 507], [452, 507]],
    },
    {
      id: "class2",
      nodeId: "f2_room_classroom_2",
      type: "youth",
      points: [[516, 447], [536, 447], [536, 441], [580, 441], [580, 507], [516, 507]],
    },
    {
      id: "class3",
      nodeId: "f2_room_classroom_3",
      type: "youth",
      points: [[580, 441], [625, 441], [625, 447], [645, 447], [645, 507], [580, 507]],
    },
    {
      id: "class4",
      nodeId: "f2_room_classroom_4",
      type: "youth",
      points: [[645, 447], [664, 447], [664, 441], [710, 441], [710, 507], [645, 507]],
    },
    {
      id: "class5",
      nodeId: "f2_room_classroom_5",
      type: "youth",
      points: [[621, 336], [683, 336], [683, 408], [641, 408], [641, 411], [621, 411]],
    },
    {
      id: "cafe3",
      nodeId: "f2_room_cafe_3",
      type: "cafe",
      points: [[683, 336], [732, 336], [732, 403], [716, 403], [716, 408], [683, 408]],
    },
    {
      id: "cafe",
      nodeId: "f2_room_cafe",
      type: "cafe",
      points: [[732, 336], [778, 336], [778, 319], [839, 319], [839, 411], [732, 411]],
    },
    { id: "cafe_counter", type: "service", points: rect(732, 402, 782, 411) },
    { id: "cafe2", nodeId: "f2_room_cafe_2", type: "cafe", points: rect(710, 441, 868, 507) },
    {
      id: "stairs_e",
      nodeId: "f2_stairs_e2",
      type: "stairs",
      points: [[868, 441], [902, 441], [902, 462], [931, 462], [931, 507], [868, 507]],
    },
    { id: "elevator", type: "elevator", points: rect(902, 441, 931, 462) },
    { id: "stairs_n", type: "stairs", points: rect(868, 319, 929, 346) },
    { id: "service_n", type: "service", points: rect(868, 346, 929, 372) },
    { id: "closet_n", type: "service", points: [[929, 320], [968, 350], [954, 367], [929, 347]] },
    { id: "wc_e", type: "restroom", points: [[868, 372], [939, 372], [939, 388], [921, 411], [868, 411]] },
    {
      id: "basketball",
      nodeId: "f2_room_basketball",
      type: "sport",
      points: [[739, 181], [878, 158], [893, 245], [752, 268]],
    },
    { id: "storage_n", type: "service", points: [[878, 158], [902, 154], [912, 206], [887, 210]] },
    {
      id: "north",
      nodeId: "f2_room_north_private",
      type: "neutral",
      points: [[752, 268], [780, 263.5], [784, 287], [757, 292]],
    },
    { id: "north_b", type: "service", points: [[780, 263.5], [807, 259], [812, 282], [784, 287]] },
    {
      id: "offices",
      nodeId: "f2_room_offices",
      type: "office",
      points: [[902, 154], [982, 138], [1001, 248], [973, 254], [970, 235], [919, 243], [893, 245], [887, 210], [912, 206]],
      labelAt: [942, 206],
    },
    { id: "office_s", type: "office", points: [[884, 249], [919, 243], [923, 262], [887, 269]] },
    { id: "wc_office", type: "restroom", points: [[860, 252], [880, 249], [884, 269], [864, 273]] },
    { id: "wc_office_e", type: "restroom", points: [[945, 240], [970, 235], [973, 254], [948, 258]] },
    { id: "desk", type: "service", points: [[870, 277], [921, 268], [923, 283], [873, 292]] },
    {
      id: "gym",
      nodeId: "f2_room_basketball_court_2",
      type: "sport",
      points: [[1037, 341], [1145, 202], [1361, 371], [1252, 510]],
    },
    { id: "gym_storage", type: "service", points: [[1063, 362], [1119, 406], [1107, 421], [1052, 379]] },
    { id: "wc_teens", type: "restroom", points: [[1129, 414], [1202, 471], [1188, 487], [1118, 429]] },
    {
      id: "teen1",
      nodeId: "f2_room_ne_n3",
      type: "teens",
      points: [[984, 372], [999, 384], [1004, 380], [1035, 403], [1030, 409], [1033, 412], [993, 456], [947, 420]],
    },
    {
      id: "teen2",
      nodeId: "f2_room_e_courts_w",
      type: "teens",
      points: [[1033, 412], [1047, 423], [1052, 416], [1085, 442], [1080, 450], [1045, 496], [993, 456]],
    },
    {
      id: "teen3",
      nodeId: "f2_room_e_courts_s",
      type: "teens",
      points: [[1080, 450], [1094, 461], [1099, 455], [1126, 476], [1087, 529], [1045, 496]],
    },
    {
      id: "teen4",
      nodeId: "f2_room_s_courts_n",
      type: "teens",
      points: [[1126, 476], [1155, 498], [1150, 504], [1165, 515], [1129, 562], [1087, 529]],
    },
    {
      id: "teen_lounge",
      nodeId: "f2_hall_s_courts",
      type: "teens",
      points: [[1165, 515], [1202, 471], [1252, 510], [1200, 575], [1148, 537]],
    },
    { id: "teen_nook1", type: "teens", points: [[1148, 537], [1175, 556], [1154, 581], [1129, 562]] },
    { id: "teen_nook2", type: "teens", points: [[1175, 556], [1200, 575], [1180, 602], [1154, 581]] },
  ],
  openings: [
    // West wing
    [498, 413, 498, 430], [501, 447, 510, 447], [524, 447, 534, 447], [628, 447, 637, 447], [653, 447, 662, 447],
    [499, 441, 535, 441], [626, 441, 663, 441], [624, 411, 636, 411],
    [521, 353, 521, 360], [521, 377, 521, 384], [538, 323, 538, 331],
    [541, 366, 566, 366], [498, 392, 498, 396],
    // Cafe
    [719, 403, 730, 403], [732, 391, 732, 401], [793, 411, 816, 411], [839, 357, 839, 376], [819, 319, 828, 319],
    [712, 441, 866, 441],
    // Stair core and restrooms
    [872, 441, 882, 441], [911, 441, 923, 441], [868, 324, 868, 330], [868, 365, 868, 371],
    [868, 389, 868, 402], [937, 391, 923, 408],
    // North block
    [818, 257.2, 838, 254], [782, 263.1, 790, 261.8], [921, 242.7, 931, 241.1], [808, 264, 809.5, 271],
    [888, 209.8, 898, 208.2], [921, 252, 922.4, 259],
    // Teens wing and gym
    [1043, 345.7, 1060, 359.1], [1204, 472.6, 1212, 478.8], [1071, 368.3, 1079, 374.6],
    [991, 377.6, 999, 384], [1038, 415.9, 1047, 423], [1085, 453.9, 1094, 461], [1152, 505.5, 1161, 512.1],
    [1167, 512.6, 1187, 488.8], [1151, 539.1, 1157, 543.3], [1191, 568.2, 1198, 573.5],
    [1124, 434, 1131, 439.8], [1145, 451.4, 1152, 457.2], [1166, 468.8, 1173, 474.6],
    // Exits
    [778, 294, 778, 314], [986.6, 277, 990.4, 303], [609, 336, 618, 336],
    [748.5, 246, 751, 261], [753.2, 274, 755.6, 285],
    [1342, 395.2, 1354, 379.9], [1258, 502.3, 1270, 487], [1233, 534.9, 1226, 544.1],
  ],
  walls: [
    [538, 391, 605, 391],
    [570, 346, 570, 366], [581, 346, 581, 366], [592, 346, 592, 366],
    [883, 372, 883, 386], [899, 372, 899, 386], [916, 372, 916, 388],
    // Private offices
    [928, 149, 932, 170], [956, 143.5, 959, 167], [943, 169, 959, 166], [905, 175, 921, 171],
    [960, 176, 988, 171], [962, 187, 967, 212], [964, 198, 992, 194], [967, 221, 996, 217],
    // Teens restrooms
    [1150, 430.4, 1136, 444], [1166, 443, 1153, 458], [1180, 454, 1166, 469],
  ],
};

/** Outdoor court: tappable, but not part of the building. */
const OUTDOOR_COURT = {
  id: "outdoor_court",
  nodeId: "f2_room_basketball_court_3",
  type: "outdoor",
  points: [[1376, 397], [1477, 475], [1345, 644], [1245, 567]],
};

function distanceToOutline(outline, px, py) {
  return Math.min(
    ...outline.map(([x1, y1], i) => {
      const [x2, y2] = outline[(i + 1) % outline.length];
      const dx = x2 - x1;
      const dy = y2 - y1;
      const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy)));
      return Math.hypot(px - x1 - t * dx, py - y1 - t * dy);
    })
  );
}

function toWorldFloor(floor, raw) {
  const pt = (p) => planToWorld(floor, p);
  const seg = ([x1, y1, x2, y2]) => [...pt([x1, y1]), ...pt([x2, y2])];
  const outline = raw.outline.map(pt);
  const openings = raw.openings.map(seg);
  const isExterior = ([x1, y1, x2, y2]) => distanceToOutline(outline, (x1 + x2) / 2, (y1 + y2) / 2) < 3;
  return {
    outline,
    openings,
    exteriorDoors: openings.filter(isExterior),
    interiorDoors: openings.filter((o) => !isExterior(o)),
    walls: raw.walls.map(seg),
    rooms: raw.rooms.map((r) => {
      const points = r.points.map(pt);
      const at = r.labelAt ? pt(r.labelAt) : null;
      return {
        ...r,
        floor,
        points,
        area: Math.abs(polygonArea(points)),
        bounds: boundsOf(points),
        center: at ? { x: at[0], y: at[1] } : polygonCentroid(points),
      };
    }),
  };
}

const SHAPES = {
  1: toWorldFloor(1, FLOOR_1),
  2: toWorldFloor(2, { ...FLOOR_2, rooms: [...FLOOR_2.rooms, OUTDOOR_COURT] }),
};

function getFloorShapes(floor) {
  return SHAPES[floor];
}

/** Room polygon under a world point (smallest wins when shapes overlap). */
function findRoomAt(floor, worldPoint) {
  return (
    SHAPES[floor].rooms
      .filter((r) => pointInPolygon(worldPoint, r.points))
      .sort((a, b) => a.area - b.area)[0] || null
  );
}

function findRoomAtNorm(floor, normPoint) {
  return findRoomAt(floor, normToWorld(floor, normPoint));
}

function getRoomByNodeId(floor, nodeId) {
  return SHAPES[floor].rooms.find((r) => r.nodeId === nodeId) || null;
}

module.exports = { getFloorShapes, findRoomAt, findRoomAtNorm, getRoomByNodeId };

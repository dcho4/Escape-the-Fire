/**
 * Interactive indoor map: pan, pinch, scroll-wheel and double-tap zoom.
 *
 * Runs on plain PanResponder + react-native-svg (no Reanimated worklets, which crashed Expo Go on
 * iPhone), so iOS, Android and web share one code path.
 *
 * The plan is drawn in world coordinates under one transform. Labels, pins, route and user dot are
 * drawn in screen pixels on top so they stay the same size at every zoom level.
 */
const React = require("react");
const { View, PanResponder, Platform, StyleSheet } = require("react-native");
const Svg = require("react-native-svg").default;
const { Circle, G, Line, Path, Polygon, Polyline, Rect, Text: SvgText } = require("react-native-svg");

const FloorLayer = require("./FloorLayer");
const { SiteLayer, pts } = require("./SiteLayer");
const { ICON_PATHS } = require("./Icon");
const { FireZone, FirePin, FireAim } = require("./FireMarker");
const { getFloorShapes, findRoomAt } = require("../utils/floorShapes");
const { getNodesForFloor, getNodeById } = require("../utils/floorNodes");
const { getEdgesForFloor, getEdgePoints } = require("../utils/floorGraph");
const { HAZARD_RADIUS } = require("../utils/fireZones");
const { normToWorld, worldToNorm, normLengthToWorld, boundsOf } = require("../utils/mapGeometry");
const { colors, fonts, mapColors, roomStyles } = require("../theme");

const MIN_ZOOM = 0.2;
const MAX_ZOOM = 6;
/** The camera center stays inside this box (world units). */
const PAN_LIMITS = { minX: -300, maxX: 1600, minY: 0, maxY: 850 };
const TAP_SLOP = 8;
const DOUBLE_TAP_MS = 280;

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

function clampCamera(cam) {
  return {
    x: clamp(cam.x, PAN_LIMITS.minX, PAN_LIMITS.maxX),
    y: clamp(cam.y, PAN_LIMITS.minY, PAN_LIMITS.maxY),
    k: clamp(cam.k, MIN_ZOOM, MAX_ZOOM),
  };
}

/** Camera that fits world `points` ([[x, y], ...]) inside the area not covered by UI. */
function fitCamera(points, size, inset, maxZoom) {
  const b = boundsOf(points);
  const w = Math.max(60, size.w - inset.left - inset.right);
  const h = Math.max(60, size.h - inset.top - inset.bottom);
  const k = clamp(Math.min(w / Math.max(1, b.maxX - b.minX), h / Math.max(1, b.maxY - b.minY)), MIN_ZOOM, maxZoom);
  return clampCamera({
    k,
    x: (b.minX + b.maxX) / 2 - (inset.left - inset.right) / 2 / k,
    y: (b.minY + b.maxY) / 2 - (inset.top - inset.bottom) / 2 / k,
  });
}

const LABEL_SIZE = 12;
const LINE_HEIGHT = 14;
const textWidth = (s) => s.length * LABEL_SIZE * 0.56;

/** Split a label over two lines when that makes it noticeably narrower. */
function wrapLabel(label) {
  const words = label.split(" ");
  if (label.length < 10 || words.length < 2) return [label];
  let best = [label];
  let bestLen = label.length;
  for (let i = 1; i < words.length; i += 1) {
    const lines = [words.slice(0, i).join(" "), words.slice(i).join(" ")];
    const len = Math.max(lines[0].length, lines[1].length);
    if (len < bestLen) {
      best = lines;
      bestLen = len;
    }
  }
  return best;
}

const overlaps = (a, b) => a.x1 < b.x2 && a.x2 > b.x1 && a.y1 < b.y2 && a.y2 > b.y1;

/** Place room names largest-room first, skipping any that don't fit or would collide. */
function layoutLabels(floor, toScreen, k, size, obstacles, activeId) {
  const placed = [...obstacles];
  const labels = [];
  const rooms = getFloorShapes(floor)
    .rooms.filter((r) => r.nodeId && r.type !== "stairs")
    .sort((a, b) => (b.nodeId === activeId) - (a.nodeId === activeId) || b.area - a.area);
  for (const r of rooms) {
    const c = toScreen(r.center);
    if (c.x < -80 || c.y < -40 || c.x > size.w + 80 || c.y > size.h + 40) continue;
    const roomW = (r.bounds.maxX - r.bounds.minX) * k;
    const roomH = (r.bounds.maxY - r.bounds.minY) * k;
    const name = getNodeById(r.nodeId).label;
    const lines = textWidth(name) <= roomW * 0.9 ? [name] : wrapLabel(name);
    const w = Math.max(...lines.map(textWidth));
    const h = lines.length * LINE_HEIGHT;
    if (r.nodeId !== activeId && (w > roomW * 1.02 || h > roomH)) continue;
    const shift = h / 2 + 14;
    for (const dy of [0, shift, -shift]) {
      if (dy && Math.abs(dy) + h / 2 > roomH / 2) continue;
      const box = { x1: c.x - w / 2, x2: c.x + w / 2, y1: c.y + dy - h / 2, y2: c.y + dy + h / 2 };
      if (placed.some((p) => overlaps(p, box))) continue;
      placed.push(box);
      labels.push({ id: r.id, lines, x: c.x, y: c.y + dy, color: roomStyles[r.type].label });
      break;
    }
  }
  return labels;
}

function MapIcon({ name, x, y, size, color }) {
  const s = size / 24;
  return (
    <G transform={`translate(${x - size / 2} ${y - size / 2}) scale(${s})`}>
      <Path d={ICON_PATHS[name]} fill={color} />
    </G>
  );
}

function Label({ lines, x, y, color, size = LABEL_SIZE, font = fonts.semibold }) {
  const top = y - ((lines.length - 1) * LINE_HEIGHT) / 2 + size * 0.35;
  const common = { textAnchor: "middle", fontSize: size, fontFamily: font };
  return (
    <G>
      {lines.map((line, i) => (
        <G key={line}>
          <SvgText {...common} x={x} y={top + i * LINE_HEIGHT} fill="#fff" stroke="#fff" strokeWidth={3} strokeLinejoin="round" opacity={0.85}>
            {line}
          </SvgText>
          <SvgText {...common} x={x} y={top + i * LINE_HEIGHT} fill={color}>
            {line}
          </SvgText>
        </G>
      ))}
    </G>
  );
}

const MapView = React.forwardRef(function MapView(
  {
    floor,
    userLocation,
    legs,
    selectedNodeId,
    fireZones = [],
    /** Show the fire area at the mouse, or mid-map on touch screens, until a spot is tapped. */
    aiming = false,
    draftFire = null,
    selectedFireId,
    devMode = false,
    devMarkers = [],
    inset,
    onPressMap,
  },
  ref
) {
  const hostRef = React.useRef(null);
  const [size, setSize] = React.useState({ w: 0, h: 0 });
  const [camera, setCameraState] = React.useState(null);

  // Gesture handlers are created once, so everything they read lives in this ref.
  const live = React.useRef({});
  Object.assign(live.current, { size, inset, onPressMap, floor, fireZones });
  const frame = React.useRef(0);
  const pendingFit = React.useRef(null);

  const setCamera = React.useCallback((cam) => {
    live.current.camera = clampCamera(cam);
    setCameraState(live.current.camera);
  }, []);

  const animateTo = React.useCallback(
    (target) => {
      cancelAnimationFrame(frame.current);
      const from = live.current.camera;
      if (!from) {
        setCamera(target);
        return;
      }
      const start = Date.now();
      const step = () => {
        const t = Math.min(1, (Date.now() - start) / 380);
        const e = 1 - (1 - t) ** 3;
        setCamera({
          x: from.x + (target.x - from.x) * e,
          y: from.y + (target.y - from.y) * e,
          k: from.k * (target.k / from.k) ** e,
        });
        if (t < 1) frame.current = requestAnimationFrame(step);
      };
      step();
    },
    [setCamera]
  );

  /** Zoom by `factor`, keeping the world point under the screen point fixed. */
  const zoomAround = React.useCallback((sx, sy, factor, animated) => {
    const { camera: cam, size: s } = live.current;
    if (!cam) return;
    const k = clamp(cam.k * factor, MIN_ZOOM, MAX_ZOOM);
    const dx = sx - s.w / 2;
    const dy = sy - s.h / 2;
    const next = { k, x: cam.x + dx / cam.k - dx / k, y: cam.y + dy / cam.k - dy / k };
    if (animated) animateTo(clampCamera(next));
    else setCamera(next);
  }, [animateTo, setCamera]);

  React.useImperativeHandle(
    ref,
    () => ({
      /** Frame normalized points. Each carries its own `floor`, so a trip can span both. */
      fit(points, { maxZoom = 2.4 } = {}) {
        const world = points.map((p) => normToWorld(p.floor, p)).map((p) => [p.x, p.y]);
        if (!live.current.size.w) {
          pendingFit.current = { world, maxZoom };
          return;
        }
        animateTo(fitCamera(world, live.current.size, live.current.inset, maxZoom));
      },
      fitBuilding(floorId) {
        animateTo(fitCamera(getFloorShapes(floorId).outline, live.current.size, live.current.inset, 2.4));
      },
    }),
    [animateTo]
  );

  function onLayout(e) {
    const { width: w, height: h } = e.nativeEvent.layout;
    const next = { w, h };
    live.current.size = next;
    setSize(next);
    if (!live.current.camera && w && h) {
      const fit = pendingFit.current || { world: getFloorShapes(floor).outline, maxZoom: 2.4 };
      setCamera(fitCamera(fit.world, next, inset, fit.maxZoom));
    }
  }

  const pan = React.useMemo(() => {
    let g = null;
    let lastTap = 0;
    const touchesOf = (e) => {
      const t = e.nativeEvent.touches;
      return t && t.length ? t : [e.nativeEvent];
    };
    const measure = (touches) => {
      const a = touches[0];
      const b = touches[1];
      if (!b) return { count: 1, x: a.pageX, y: a.pageY, spread: 0 };
      return {
        count: 2,
        x: (a.pageX + b.pageX) / 2,
        y: (a.pageY + b.pageY) / 2,
        spread: Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY),
      };
    };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        cancelAnimationFrame(frame.current);
        const ne = e.nativeEvent;
        g = {
          prev: measure(touchesOf(e)),
          moved: 0,
          tapX: ne.locationX,
          tapY: ne.locationY,
          originX: ne.pageX - ne.locationX,
          originY: ne.pageY - ne.locationY,
        };
      },
      onPanResponderMove: (e) => {
        const cam = live.current.camera;
        if (!g || !cam) return;
        const now = measure(touchesOf(e));
        // A finger was added or lifted: restart from here instead of jumping.
        if (now.count !== g.prev.count) {
          g.prev = now;
          g.moved = Infinity;
          return;
        }
        const dx = now.x - g.prev.x;
        const dy = now.y - g.prev.y;
        g.moved += Math.hypot(dx, dy);
        if (now.count === 1 && g.moved < TAP_SLOP) {
          g.prev = now;
          return;
        }
        setCamera({ ...cam, x: cam.x - dx / cam.k, y: cam.y - dy / cam.k });
        if (now.count === 2 && g.prev.spread > 0) {
          zoomAround(now.x - g.originX, now.y - g.originY, now.spread / g.prev.spread, false);
        }
        g.prev = now;
      },
      onPanResponderRelease: () => {
        const cam = live.current.camera;
        if (!g || !cam || g.moved >= TAP_SLOP) return;
        const { size: s, floor: f, onPressMap: press, fireZones: fires } = live.current;
        const now = Date.now();
        if (now - lastTap < DOUBLE_TAP_MS) {
          lastTap = 0;
          zoomAround(g.tapX, g.tapY, 2, true);
          return;
        }
        lastTap = now;
        const world = { x: cam.x + (g.tapX - s.w / 2) / cam.k, y: cam.y + (g.tapY - s.h / 2) / cam.k };
        const room = findRoomAt(f, world);
        const fire = fires.find((z) => {
          if (z.floor !== f) return false;
          const p = normToWorld(f, z);
          const dx = (world.x - p.x) * cam.k;
          const dy = (world.y - p.y) * cam.k;
          return Math.abs(dx) < 22 && dy > -52 && dy < 8;
        });
        press?.({ floor: f, point: worldToNorm(f, world), nodeId: room?.nodeId || null, fireId: fire?.id || null });
      },
    });
  }, [setCamera, zoomAround]);

  React.useEffect(() => {
    if (Platform.OS !== "web") return undefined;
    const el = hostRef.current;
    const onWheel = (e) => {
      e.preventDefault();
      cancelAnimationFrame(frame.current);
      const box = el.getBoundingClientRect();
      const delta = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
      zoomAround(e.clientX - box.left, e.clientY - box.top, Math.exp(-clamp(delta, -120, 120) * (e.ctrlKey ? 0.01 : 0.002)), false);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoomAround]);

  const [mouse, setMouse] = React.useState(null);
  React.useEffect(() => {
    if (Platform.OS !== "web" || !aiming) return undefined;
    const el = hostRef.current;
    const onMove = (e) => {
      if (e.pointerType !== "mouse") return;
      const box = el.getBoundingClientRect();
      setMouse({ x: e.clientX - box.left, y: e.clientY - box.top });
    };
    const onLeave = () => setMouse(null);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    return () => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      setMouse(null);
    };
  }, [aiming]);
  const aim = aiming
    ? mouse || { x: (inset.left + size.w - inset.right) / 2, y: (inset.top + size.h - inset.bottom) / 2 }
    : null;

  React.useEffect(() => () => cancelAnimationFrame(frame.current), []);

  return (
    <View ref={hostRef} style={[styles.host, aiming && styles.aiming]} onLayout={onLayout} {...pan.panHandlers} accessibilityLabel={`Map of floor ${floor}`}>
      {camera && size.w ? (
        <View style={[StyleSheet.absoluteFill, styles.noTouch]}>
          <Svg width={size.w} height={size.h}>
            <MapContent
              {...{ floor, camera, size, userLocation, legs, selectedNodeId, fireZones, aim, draftFire, selectedFireId, devMode, devMarkers }}
            />
          </Svg>
        </View>
      ) : null}
    </View>
  );
});

/**
 * Split a trip into the leg on the floor being viewed and, for a stairs trip, the leg on the other
 * floor. Both floors share world coordinates, so the two lines meet at the stairs.
 */
function layoutTrip(legs, floor, toScreen) {
  const here = legs?.find((l) => l.floor === floor);
  if (!here) return { routePoints: null, destinationId: null, beyond: null };
  const screen = (l) => l.points.map((p) => toScreen(normToWorld(l.floor, p)));
  const routePoints = screen(here);
  const other = legs.find((l) => l !== here);
  if (!other) return { routePoints, destinationId: here.id, beyond: null };
  const isNext = legs.indexOf(other) > legs.indexOf(here);
  const points = isNext ? [routePoints[routePoints.length - 1], ...screen(other)] : [...screen(other), routePoints[0]];
  return { routePoints, destinationId: here.id, beyond: { points, isNext, floor: other.floor, goalId: other.id } };
}

/** Far end of the leg on the other floor: the exit it leads to, or where the person is now. */
function BeyondEnd({ points, isNext, floor, goalId }) {
  const { x, y } = isNext ? points[points.length - 1] : points[0];
  return (
    <G>
      <Circle cx={x} cy={y} r={isNext ? 13 : 8} fill="#ffffff" stroke={isNext ? colors.green : colors.blue} strokeWidth={2.5} />
      {isNext ? <MapIcon name="run" x={x} y={y} size={17} color={colors.green} /> : null}
      <Label
        lines={[isNext ? `${getNodeById(goalId).label}, floor ${floor}` : `You, floor ${floor}`]}
        x={x}
        y={y + 24}
        size={13}
        font={fonts.bold}
        color={isNext ? colors.green : colors.blue}
      />
    </G>
  );
}

function MapContent({
  floor, camera, size, userLocation, legs, selectedNodeId, fireZones, aim, draftFire,
  selectedFireId, devMode, devMarkers,
}) {
  const { x: cx, y: cy, k } = camera;
  const tx = size.w / 2 - cx * k;
  const ty = size.h / 2 - cy * k;
  const toScreen = (p) => ({ x: p.x * k + tx, y: p.y * k + ty });
  const normToScreen = (p) => toScreen(normToWorld(floor, p));

  const { rooms } = getFloorShapes(floor);
  const userRoom = userLocation ? findRoomAt(floor, normToWorld(floor, userLocation)) : null;
  const selectedRoom = selectedNodeId ? rooms.find((r) => r.nodeId === selectedNodeId) : null;
  const userPoint = userLocation ? normToScreen(userLocation) : null;
  const lineOf = (points) => points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const { routePoints, destinationId, beyond } = layoutTrip(legs, floor, toScreen);
  const routeString = routePoints && lineOf(routePoints);
  const hazards = [...fireZones, ...(draftFire ? [{ ...draftFire, draft: true }] : [])].filter((z) => z.floor === floor);
  const zoneRadius = (z) => normLengthToWorld(floor, z.radius) * k;

  // Keep the destination's name off the route line: label goes on the far side of the pin.
  const last = routePoints?.slice(-2);
  const labelAbove = last && !beyond ? last[1].y < last[0].y : false;

  const pinScale = clamp(k / 1.1, 0.6, 1);
  const pins = getNodesForFloor(floor)
    .filter((n) => n.type === "exit" || n.type === "stairs")
    .map((n) => ({ node: n, ...normToScreen(n), active: n.id === destinationId }))
    .sort((a, b) => a.active - b.active);

  const obstacles = pins.map((p) => ({ x1: p.x - 12, x2: p.x + 12, y1: p.y - 12, y2: p.y + 12 }));
  for (const z of hazards) {
    const p = normToScreen(z);
    obstacles.push({ x1: p.x - 20, x2: p.x + 20, y1: p.y - 50, y2: p.y + 3 });
  }
  if (userPoint) {
    obstacles.push({ x1: userPoint.x - 11, x2: userPoint.x + 11, y1: userPoint.y - 11, y2: userPoint.y + 11 });
  }
  // Keep names off the route line.
  for (const line of [routePoints, beyond?.points]) {
    for (let i = 1; line && i < line.length; i += 1) {
      const [a, b] = [line[i - 1], line[i]];
      const steps = Math.max(1, Math.min(200, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 8)));
      for (let s = 0; s <= steps; s += 1) {
        const x = a.x + ((b.x - a.x) * s) / steps;
        const y = a.y + ((b.y - a.y) * s) / steps;
        obstacles.push({ x1: x - 5, x2: x + 5, y1: y - 5, y2: y + 5 });
      }
    }
  }
  const labels = layoutLabels(floor, toScreen, k, size, obstacles, selectedNodeId || userRoom?.nodeId);

  return (
    <G>
      <G transform={`translate(${tx} ${ty}) scale(${k})`}>
        <SiteLayer />
        <FloorLayer floor={floor} />
        {userRoom && userRoom !== selectedRoom ? (
          <Polygon points={pts(userRoom.points)} fill={colors.blue} fillOpacity={0.1} stroke={colors.blue} strokeOpacity={0.55} strokeWidth={1.6} />
        ) : null}
        {selectedRoom ? (
          <Polygon points={pts(selectedRoom.points)} fill={colors.blue} fillOpacity={0.2} stroke={colors.blue} strokeWidth={2.4} strokeLinejoin="round" />
        ) : null}
      </G>

      {k > 0.75
        ? rooms
            .filter((r) => !r.nodeId && ["restroom", "elevator"].includes(r.type))
            .map((r) => {
              const p = toScreen(r.center);
              return r.type === "restroom" ? (
                <Label key={r.id} lines={["WC"]} x={p.x} y={p.y} size={10} color={roomStyles.restroom.label} />
              ) : (
                <MapIcon key={r.id} name={r.type} x={p.x} y={p.y} size={14} color="#71818a" />
              );
            })
        : null}

      {beyond ? (
        <G>
          <Polyline points={lineOf(beyond.points)} fill="none" stroke="#ffffff" strokeWidth={9} strokeLinejoin="round" strokeLinecap="round" />
          <Polyline points={lineOf(beyond.points)} fill="none" stroke={colors.green} strokeWidth={4.5} strokeDasharray="2 9" strokeLinejoin="round" strokeLinecap="round" />
        </G>
      ) : null}
      {routeString ? (
        <G>
          <Polyline points={routeString} fill="none" stroke="#ffffff" strokeWidth={11} strokeLinejoin="round" strokeLinecap="round" />
          <Polyline points={routeString} fill="none" stroke="#075a37" strokeWidth={8} strokeLinejoin="round" strokeLinecap="round" />
          <Polyline points={routeString} fill="none" stroke="#17a568" strokeWidth={5} strokeLinejoin="round" strokeLinecap="round" />
        </G>
      ) : null}

      {hazards.map((z) => (
        <FireZone key={z.id} id={`zone_${z.id.replace(/\W/g, "")}`} {...normToScreen(z)} r={zoneRadius(z)} draft={z.draft} />
      ))}

      {labels.map((l) => (
        <Label key={l.id} {...l} />
      ))}

      {pins.map(({ node, x, y, active }) => {
        const r = active ? 14 : 10 * pinScale;
        const isExit = node.type === "exit";
        const name = active && !isExit && beyond ? `Stairs to floor ${beyond.floor}` : node.label;
        return (
          <G key={node.id}>
            <Circle cx={x} cy={y} r={r} fill={isExit ? colors.green : colors.textMuted} stroke="#ffffff" strokeWidth={2} />
            <MapIcon name={isExit ? "run" : "stairs"} x={x} y={y} size={r * 1.4} color="#ffffff" />
            {active || k > 1.5 ? (
              <Label lines={[name]} x={x} y={active && labelAbove ? y - r - 10 : y + r + 10} size={active ? 13 : 11} font={fonts.bold} color={isExit ? colors.green : colors.textMuted} />
            ) : null}
          </G>
        );
      })}

      {beyond ? <BeyondEnd {...beyond} /> : null}

      {userPoint ? (
        <G>
          <Circle cx={userPoint.x} cy={userPoint.y} r={20} fill={colors.blue} opacity={0.16} />
          <Circle cx={userPoint.x} cy={userPoint.y} r={9} fill="#ffffff" />
          <Circle cx={userPoint.x} cy={userPoint.y} r={6.5} fill={colors.blue} />
        </G>
      ) : null}

      {hazards.map((z) => (
        <FirePin key={z.id} {...normToScreen(z)} scale={z.draft || z.id === selectedFireId ? 1.15 : 0.9} draft={z.draft} />
      ))}

      {aim ? <FireAim {...aim} r={HAZARD_RADIUS * k} /> : null}

      {devMode ? <DevOverlay floor={floor} normToScreen={normToScreen} markers={devMarkers} showNames={k > 1.2} /> : null}
    </G>
  );
}

const NODE_COLORS = { exit: "#188038", stairs: "#e37400", hall: "#5f6368", room: "#1a73e8" };

/** Walk graph and node ids, for editing the map data. */
function DevOverlay({ floor, normToScreen, markers, showNames }) {
  return (
    <G>
      {getEdgesForFloor(floor).map((e) => {
        const p = getEdgePoints(floor, e.from, e.to).map(normToScreen);
        return <Polyline key={`${e.from}>${e.to}`} points={p.map((q) => `${q.x},${q.y}`).join(" ")} fill="none" stroke="#d01884" strokeWidth={1.2} />;
      })}
      {getNodesForFloor(floor).map((n) => {
        const p = normToScreen(n);
        return (
          <G key={n.id}>
            <Circle cx={p.x} cy={p.y} r={4} fill={NODE_COLORS[n.type]} stroke="#ffffff" strokeWidth={1} />
            {showNames ? (
              <SvgText x={p.x + 6} y={p.y - 5} fontSize={9} fontFamily={fonts.regular} fill={colors.ink}>
                {n.id}
              </SvgText>
            ) : null}
          </G>
        );
      })}
      {markers.map((m) => {
        const p = normToScreen(m);
        return (
          <G key={m.id}>
            <Line x1={p.x - 7} x2={p.x + 7} y1={p.y} y2={p.y} stroke="#17262e" strokeWidth={1.5} />
            <Line x1={p.x} x2={p.x} y1={p.y - 7} y2={p.y + 7} stroke="#17262e" strokeWidth={1.5} />
            <Rect x={p.x - 2.5} y={p.y - 2.5} width={5} height={5} fill="#fbbc04" />
          </G>
        );
      })}
    </G>
  );
}

const styles = StyleSheet.create({
  host: {
    ...StyleSheet.absoluteFillObject,
    overflow: "hidden",
    backgroundColor: mapColors.ground,
    ...Platform.select({ web: { cursor: "grab", touchAction: "none", userSelect: "none" }, default: {} }),
  },
  aiming: Platform.select({ web: { cursor: "crosshair" }, default: {} }),
  noTouch: { pointerEvents: "none" },
});

module.exports = MapView;

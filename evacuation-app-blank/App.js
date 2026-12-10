/**
 * Escape the Fire: indoor evacuation map.
 *
 * - Map data: `utils/floorShapes.js` (rooms, walls, doors), `utils/floorNodes.js` (names, walk graph),
 *   `utils/floorGraph.js` (doorway waypoints). Run `npm run check:map` after editing.
 * - Routing: `utils/evacuationRoutes.js` + `utils/pathfinding.js`.
 * - Look and feel: `theme.js`.
 */
const React = require("react");
const { StyleSheet, View, useWindowDimensions } = require("react-native");
const { useSafeAreaInsets } = require("react-native-safe-area-context");
const { StatusBar } = require("expo-status-bar");
const { useFonts } = require("expo-font");
const Overpass_400Regular = require("./assets/fonts/Overpass_400Regular.ttf");
const Overpass_600SemiBold = require("./assets/fonts/Overpass_600SemiBold.ttf");
const Overpass_700Bold = require("./assets/fonts/Overpass_700Bold.ttf");

const MapView = require("./components/MapView");
const MapControls = require("./components/MapControls");
const MenuSheet = require("./components/MenuSheet");
const SearchBar = require("./components/SearchBar");
const VisitorPanel = require("./components/VisitorPanel");
const { AdminBar, AdminPanel } = require("./components/AdminPanel");
const { startBleScanning } = require("./services/bleScanner");
const { planEvacuation } = require("./utils/evacuationRoutes");
const { createFireZone } = require("./utils/fireZones");
const { estimateLocationFromRssi } = require("./utils/locationEstimator");
const { getNodeById } = require("./utils/floorNodes");
const { getRoomByNodeId } = require("./utils/floorShapes");
const { getRoomNodeAt, describeHazardLocation } = require("./utils/roomHighlight");
const { normLengthToWorld, FEET_PER_UNIT } = require("./utils/mapGeometry");
const { colors, mapColors, roomStyles, shadow } = require("./theme");

const FLOOR_IDS = [2, 1];
/** Shown until the person picks a room or turns on beacons. */
const DEFAULT_START = "f2_room_classroom_2";
const WIDE_LAYOUT = 820;
const SIDE_PANEL = 372;
const TIMING_SAMPLES = 5;

const now = () => globalThis.performance?.now?.() ?? Date.now();

module.exports = function App() {
  const [fontsLoaded, fontError] = useFonts({ Overpass_400Regular, Overpass_600SemiBold, Overpass_700Bold });
  return fontsLoaded || fontError ? <EvacuationApp /> : <View style={styles.screen} />;
};

function EvacuationApp() {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  // Side panel on desktop and tablets, and on phones held sideways.
  const wide = width >= WIDE_LAYOUT || (width >= 600 && width > height);
  const sidePanel = width >= WIDE_LAYOUT ? SIDE_PANEL : 300;
  const mapRef = React.useRef(null);

  const [floor, setFloor] = React.useState(2);
  const [admin, setAdmin] = React.useState(false);
  const [menuOpen, setMenuOpen] = React.useState(false);
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [panelHeight, setPanelHeight] = React.useState(0);
  const [selectedNodeId, setSelectedNodeId] = React.useState(null);

  // Where the person is: a room they picked, or the beacon estimate on the floor being viewed.
  const [startNodeId, setStartNodeId] = React.useState(DEFAULT_START);
  const [ble, setBleState] = React.useState({ enabled: false, mock: true, follow: true });
  const [bleEstimated, setBleEstimated] = React.useState(null);

  const [fires, setFires] = React.useState([]);
  const [placing, setPlacing] = React.useState(false);
  const [draftFire, setDraftFire] = React.useState(null);
  const [selectedFireId, setSelectedFireId] = React.useState(null);

  const [devMode, setDevMode] = React.useState(false);
  const [devMarkers, setDevMarkers] = React.useState([]);
  const [timingSamples, setTimingSamples] = React.useState([]);
  const confirmedAt = React.useRef(null);

  React.useEffect(() => {
    setBleEstimated(null);
    if (!ble.enabled) return undefined;
    return startBleScanning({
      floor,
      useMock: ble.mock,
      onRssiByBeaconId: (rssi) => {
        const at = estimateLocationFromRssi(rssi, floor);
        setBleEstimated(at && { floor, x: at.x, y: at.y });
      },
    });
  }, [ble.enabled, ble.mock, floor]);

  const you = React.useMemo(() => {
    if (ble.enabled && bleEstimated) return bleEstimated;
    const n = getNodeById(startNodeId);
    return { floor: n.floor, x: n.x, y: n.y };
  }, [ble.enabled, bleEstimated, startNodeId]);

  const { legs, computeMs } = React.useMemo(() => {
    const t0 = now();
    const plan = planEvacuation(you, fires);
    return { legs: plan, computeMs: now() - t0 };
  }, [you, fires]);

  React.useEffect(() => {
    if (confirmedAt.current === null) return;
    const e2eMs = now() - confirmedAt.current;
    confirmedAt.current = null;
    setTimingSamples((prev) => [{ computeMs, e2eMs }, ...prev].slice(0, TIMING_SAMPLES));
  }, [fires, computeMs]);

  const trip = React.useMemo(() => {
    const room = getRoomNodeAt(you, you.floor);
    const base = { floor: you.floor, from: room?.label || "your location" };
    if (room && getRoomByNodeId(you.floor, room.id).type === "outdoor") return { ...base, status: "outside" };
    if (!legs) return { ...base, status: "blocked" };
    const feet = legs.reduce((sum, leg) => sum + normLengthToWorld(leg.floor, leg.distance) * FEET_PER_UNIT, 0);
    const destination = getNodeById(legs[legs.length - 1].id).label;
    if (legs.length === 1) return { ...base, status: "exit", destination, feet };
    const landing = getNodeById(getNodeById(legs[0].id).meta.linkedStairsId);
    return { ...base, status: "stairs", destination, feet, nextFloor: landing.floor, landingId: landing.id };
  }, [you, legs]);

  const hasRoute = trip.status === "exit" || trip.status === "stairs";
  const tripOnFloor = hasRoute && legs.some((l) => l.floor === floor);
  const tripKey = hasRoute ? legs.map((l) => l.id).join(">") : null;
  const inset = wide
    ? { left: sidePanel + 48, right: 90, top: 48, bottom: 48 }
    : { left: 30, right: 74, top: insets.top + 96, bottom: panelHeight + 48 };

  /** Frames the whole trip, including the part on the other floor. */
  function showRoute() {
    const points = hasRoute ? legs.flatMap((l) => l.points.map((p) => ({ ...p, floor: l.floor }))) : [you];
    mapRef.current?.fit(points, { maxZoom: wide ? 2.6 : 1.9 });
  }

  // Reframe when the trip changes: new start, new exit, or the first time the panel has a size.
  const ready = panelHeight > 0;
  React.useEffect(() => {
    if (!ready || admin || (floor !== you.floor && !tripOnFloor) || (ble.enabled && !ble.follow)) return;
    showRoute();
  }, [ready, wide, floor, you, tripKey, admin]);

  function closeDetails() {
    setSelectedNodeId(null);
    setSelectedFireId(null);
  }

  function changeMode(toAdmin) {
    setAdmin(toAdmin);
    setMenuOpen(false);
    setSearchOpen(false);
    setPlacing(false);
    setDraftFire(null);
    closeDetails();
  }

  function pickRoom(node) {
    setSearchOpen(false);
    setSelectedFireId(null);
    setSelectedNodeId(node.id);
    setFloor(node.floor);
    mapRef.current?.fit([node], { maxZoom: 1.8 });
  }

  function startFrom(nodeId) {
    setBleState((b) => ({ ...b, enabled: false }));
    setStartNodeId(nodeId);
    setFloor(getNodeById(nodeId).floor);
    closeDetails();
  }

  function onPressMap({ floor: f, point, nodeId, fireId }) {
    setSearchOpen(false);
    if (devMode) {
      setDevMarkers((prev) => [...prev, { id: `${Date.now()}`, floor: f, ...point }]);
      return;
    }
    if (admin) {
      if (placing) {
        const draft = createFireZone({ floor: f, ...point });
        setDraftFire(draft);
        // Close enough to judge the area before confirming.
        mapRef.current?.fit([draft], { maxZoom: 1.8 });
      } else setSelectedFireId(fireId);
      return;
    }
    const isRoom = nodeId && getNodeById(nodeId).type === "room";
    setSelectedFireId(fireId);
    setSelectedNodeId(!fireId && isRoom ? nodeId : null);
  }

  function cancelPlacing() {
    setPlacing(false);
    setDraftFire(null);
  }

  function confirmFire() {
    confirmedAt.current = now();
    setFires((prev) => [...prev, { ...draftFire, reportedAt: Date.now() }]);
    cancelPlacing();
  }

  function selectFire(fire) {
    setSelectedFireId(fire?.id || null);
    if (!fire) return;
    setFloor(fire.floor);
    mapRef.current?.fit([fire], { maxZoom: 1.8 });
  }

  function clearFire(id) {
    setFires((prev) => prev.filter((f) => f.id !== id));
    setSelectedFireId(null);
  }

  const describe = (z) =>
    z && {
      ...z,
      where: describeHazardLocation(z),
      time: z.reportedAt ? new Date(z.reportedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) : "",
    };
  const fireList = fires.map(describe);
  const selectedFire = fireList.find((f) => f.id === selectedFireId) || null;
  const selectedNode = selectedNodeId ? getNodeById(selectedNodeId) : null;
  const place = selectedNode && {
    label: selectedNode.label,
    floor: selectedNode.floor,
    kind: roomStyles[getRoomByNodeId(selectedNode.floor, selectedNode.id).type].name,
    isStart: !ble.enabled && selectedNode.id === startNodeId,
  };
  const lastMarker = devMarkers[devMarkers.length - 1];

  const topBar = admin ? (
    <AdminBar onExit={() => changeMode(false)} />
  ) : (
    <SearchBar open={searchOpen} onOpenChange={setSearchOpen} onPick={pickRoom} onMenu={() => setMenuOpen(true)} />
  );

  const panel = (
    <View
      onLayout={(e) => setPanelHeight(Math.round(e.nativeEvent.layout.height))}
      style={[
        styles.panel,
        wide ? styles.panelWide : [styles.panelNarrow, { paddingBottom: insets.bottom + 18 }],
        admin && styles.panelAdmin,
      ]}
    >
      {admin ? (
        <AdminPanel
          fires={fireList}
          placing={placing}
          draft={describe(draftFire)}
          selectedFire={selectedFire}
          onReport={() => setPlacing(true)}
          onCancel={cancelPlacing}
          onConfirm={confirmFire}
          onSelect={selectFire}
          onClear={clearFire}
          onClearAll={() => setFires([])}
        />
      ) : (
        <VisitorPanel
          trip={trip}
          floor={floor}
          place={place}
          fire={selectedFire}
          fireCount={fires.length}
          onStartHere={() => startFrom(selectedNodeId)}
          onClose={closeDetails}
          onChangeStart={() => setSearchOpen(true)}
          onFloor={setFloor}
          onArriveFloor={() => startFrom(trip.landingId)}
        />
      )}
    </View>
  );

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      <MapView
        ref={mapRef}
        floor={floor}
        userLocation={floor === you.floor ? you : null}
        legs={hasRoute ? legs : null}
        selectedNodeId={selectedNodeId}
        fireZones={fires}
        aiming={placing && !draftFire}
        draftFire={draftFire}
        selectedFireId={selectedFireId}
        devMode={devMode}
        devMarkers={devMarkers.filter((m) => m.floor === floor)}
        inset={inset}
        onPressMap={onPressMap}
      />
      {admin ? <View style={styles.adminFrame} /> : null}

      <MapControls
        floors={FLOOR_IDS}
        floor={floor}
        userFloor={you.floor}
        fireFloors={new Set(fires.map((f) => f.floor))}
        onFloor={setFloor}
        onFit={() => mapRef.current?.fitBuilding(floor)}
        onLocate={() => {
          setFloor(you.floor);
          showRoute();
        }}
        style={{ bottom: wide ? 24 : panelHeight + 14 }}
      />

      {wide ? (
        <View style={[styles.side, { left: insets.left + 16, width: sidePanel }]}>
          {topBar}
          {searchOpen ? null : panel}
        </View>
      ) : (
        <>
          {panel}
          <View style={[styles.top, { top: insets.top + 12 }]}>{topBar}</View>
        </>
      )}

      {menuOpen ? (
        <MenuSheet
          wide={wide}
          insets={insets}
          onClose={() => setMenuOpen(false)}
          onAdmin={() => changeMode(true)}
          dev={devMode}
          setDev={setDevMode}
          ble={ble}
          setBle={(patch) => setBleState((b) => ({ ...b, ...patch }))}
          lastDevCoord={
            lastMarker ? `x: ${lastMarker.x.toFixed(4)}, y: ${lastMarker.y.toFixed(4)} (floor ${lastMarker.floor})` : null
          }
          onClearPins={() => setDevMarkers([])}
          timing={{ last: computeMs, samples: timingSamples }}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, overflow: "hidden", backgroundColor: mapColors.ground },
  top: { position: "absolute", left: 12, right: 12 },
  side: { position: "absolute", top: 16, gap: 12 },
  panel: { backgroundColor: colors.surface, padding: 18, ...shadow },
  panelWide: { borderRadius: 18 },
  panelNarrow: { position: "absolute", left: 0, right: 0, bottom: 0, borderTopLeftRadius: 22, borderTopRightRadius: 22 },
  panelAdmin: { backgroundColor: colors.ink },
  adminFrame: { ...StyleSheet.absoluteFillObject, borderWidth: 4, borderColor: colors.amber, pointerEvents: "none" },
});

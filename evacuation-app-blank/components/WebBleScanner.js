/** Developer tool: list nearby BLE advertisements in the browser and match them to a beacon registry. */
const React = require("react");
const { Platform, StyleSheet, TextInput, View } = require("react-native");
const { Button, Txt } = require("./ui");
const { colors, fonts } = require("../theme");

function joinServiceUuids(serviceUuids) {
  if (!Array.isArray(serviceUuids) || serviceUuids.length === 0) return "none";
  return serviceUuids.join(", ");
}

function normalizeBeaconRegistryPayload(payload) {
  const raw = Array.isArray(payload) ? payload : Array.isArray(payload?.beacons) ? payload.beacons : [];
  return raw
    .map((item, idx) => {
      const id = String(item?.beaconId || item?.id || item?.uuid || item?.mac || item?.name || `beacon-${idx}`);
      const uuid = item?.uuid ? String(item.uuid).toLowerCase() : null;
      const name = item?.name ? String(item.name) : null;
      return {
        id,
        uuid,
        name,
        label: item?.label ? String(item.label) : id,
        floor: typeof item?.floor === "number" ? item.floor : null,
        x: typeof item?.x === "number" ? item.x : null,
        y: typeof item?.y === "number" ? item.y : null,
        major: item?.major ?? null,
        minor: item?.minor ?? null,
        source: item,
      };
    })
    .filter((b) => b.id);
}

function findBeaconMatch(device, registry) {
  if (!device || !Array.isArray(registry) || registry.length === 0) return null;
  const id = String(device.id || "").toLowerCase();
  const name = String(device.name || "").toLowerCase();
  const uuids = Array.isArray(device.serviceUuids) ? device.serviceUuids.map((u) => String(u).toLowerCase()) : [];
  return (
    registry.find((b) => {
      const bid = String(b.id || "").toLowerCase();
      if (!bid) return false;
      return id.includes(bid) || name.includes(bid);
    }) ||
    registry.find((b) => b.uuid && uuids.includes(b.uuid)) ||
    null
  );
}

function WebBleScanner() {
  const [webBleScanActive, setWebBleScanActive] = React.useState(false);
  const [webBleError, setWebBleError] = React.useState("");
  const [webBleDevices, setWebBleDevices] = React.useState([]);
  const [webBeaconRegistryUrl, setWebBeaconRegistryUrl] = React.useState(
    "https://example.com/beacons.json"
  );
  const [webBeaconRegistry, setWebBeaconRegistry] = React.useState([]);
  const [webBeaconRegistryError, setWebBeaconRegistryError] = React.useState("");
  const [webBeaconRegistryLoading, setWebBeaconRegistryLoading] = React.useState(false);
  const webBleScanRef = React.useRef(null);
  const webBleListenerRef = React.useRef(null);

  const stopWebBleScan = React.useCallback(() => {
    const nav = globalThis.navigator;
    if (nav && nav.bluetooth && webBleListenerRef.current) {
      nav.bluetooth.removeEventListener("advertisementreceived", webBleListenerRef.current);
    }
    if (webBleScanRef.current && typeof webBleScanRef.current.stop === "function") {
      try {
        webBleScanRef.current.stop();
      } catch (_) {
        // ignore
      }
    }
    webBleScanRef.current = null;
    webBleListenerRef.current = null;
    setWebBleScanActive(false);
  }, []);

  React.useEffect(() => {
    return () => {
      stopWebBleScan();
    };
  }, [stopWebBleScan]);

  async function startWebBleScan() {
    if (Platform.OS !== "web") return;
    const nav = globalThis.navigator;
    if (!nav || !nav.bluetooth || typeof nav.bluetooth.requestLEScan !== "function") {
      setWebBleError("Web Bluetooth scan is unavailable. Use Chrome/Edge over HTTPS or localhost.");
      return;
    }

    setWebBleError("");
    setWebBleDevices([]);

    try {
      const scan = await nav.bluetooth.requestLEScan({
        acceptAllAdvertisements: true,
        keepRepeatedDevices: true,
      });

      webBleScanRef.current = scan;
      const onAdvertisement = (event) => {
        const id = String(event?.device?.id || "unknown-device");
        const name = String(event?.device?.name || "Unnamed");
        const rssi = typeof event?.rssi === "number" ? event.rssi : null;
        const txPower = typeof event?.txPower === "number" ? event.txPower : null;
        const serviceUuids = Array.isArray(event?.uuids) ? event.uuids : [];
        const seenAt = new Date().toLocaleTimeString();

        setWebBleDevices((prev) => {
          const next = [...prev];
          const idx = next.findIndex((d) => d.id === id);
          const entry = {
            id,
            name,
            rssi,
            txPower,
            serviceUuids,
            seenAt,
          };
          if (idx >= 0) {
            next[idx] = entry;
          } else {
            next.unshift(entry);
          }
          return next.slice(0, 30);
        });
      };

      webBleListenerRef.current = onAdvertisement;
      nav.bluetooth.addEventListener("advertisementreceived", onAdvertisement);
      setWebBleScanActive(true);
    } catch (e) {
      setWebBleError(String(e?.message || e || "Failed to start BLE scan on web."));
      stopWebBleScan();
    }
  }

  async function loadWebBeaconRegistry() {
    if (Platform.OS !== "web") return;
    const url = String(webBeaconRegistryUrl || "").trim();
    if (!url) {
      setWebBeaconRegistryError("Enter a URL that returns beacon JSON.");
      return;
    }
    setWebBeaconRegistryLoading(true);
    setWebBeaconRegistryError("");
    try {
      const res = await fetch(url);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} ${res.statusText || ""}`.trim());
      }
      const payload = await res.json();
      const normalized = normalizeBeaconRegistryPayload(payload);
      if (!normalized.length) {
        throw new Error("No beacons found. Expected an array or { beacons: [...] }.");
      }
      setWebBeaconRegistry(normalized);
    } catch (e) {
      setWebBeaconRegistry([]);
      setWebBeaconRegistryError(String(e?.message || e || "Failed to fetch beacon registry."));
    } finally {
      setWebBeaconRegistryLoading(false);
    }
  }

  return (
    <View style={styles.wrap}>
      <View>
        <Txt variant="strong">Browser beacon scanner</Txt>
        <Txt variant="small">Lists nearby Bluetooth beacons so you can look up their IDs during setup.</Txt>
      </View>
      <TextInput
        value={webBeaconRegistryUrl}
        onChangeText={setWebBeaconRegistryUrl}
        style={styles.input}
        autoCapitalize="none"
        autoCorrect={false}
        accessibilityLabel="Beacon registry URL"
      />
      <Button
        label={webBeaconRegistryLoading ? "Loading..." : "Load beacon registry"}
        onPress={loadWebBeaconRegistry}
        disabled={webBeaconRegistryLoading}
      />
      {webBeaconRegistryError ? (
        <Txt variant="small" style={styles.error}>
          {webBeaconRegistryError}
        </Txt>
      ) : null}
      {webBeaconRegistry.length ? <Txt variant="small">{webBeaconRegistry.length} beacons loaded</Txt> : null}
      <Button
        label={webBleScanActive ? "Stop scanning" : "Start scanning"}
        onPress={webBleScanActive ? stopWebBleScan : startWebBleScan}
      />
      {webBleError ? (
        <Txt variant="small" style={styles.error}>
          {webBleError}
        </Txt>
      ) : null}
      {webBleDevices.map((d) => {
        const match = findBeaconMatch(d, webBeaconRegistry);
        return (
          <View key={d.id} style={styles.device}>
            <Txt variant="strong" numberOfLines={1}>
              {d.name}
            </Txt>
            <Txt variant="small">ID {d.id}</Txt>
            <Txt variant="small">
              Signal {d.rssi ?? "unknown"} dBm, TX {d.txPower ?? "unknown"}, seen {d.seenAt}
            </Txt>
            <Txt variant="small">UUIDs: {joinServiceUuids(d.serviceUuids)}</Txt>
            {match ? (
              <Txt variant="small" style={styles.match}>
                Matches {match.label}
                {match.floor !== null ? `, floor ${match.floor}` : ""}
                {match.x !== null && match.y !== null ? ` (${match.x.toFixed(3)}, ${match.y.toFixed(3)})` : ""}
              </Txt>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 10, paddingTop: 14 },
  input: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  device: { padding: 12, borderRadius: 10, backgroundColor: colors.surfaceMuted },
  error: { color: colors.red },
  match: { color: colors.green },
});

module.exports = WebBleScanner;

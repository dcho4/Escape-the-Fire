/** Menu: switch to admin, plus the Bluetooth and developer tools. */
const React = require("react");
const { Platform, Pressable, ScrollView, StyleSheet, Switch, View } = require("react-native");
const { Button, IconButton, Txt } = require("./ui");
const WebBleScanner = require("./WebBleScanner");
const { colors, shadow } = require("../theme");

function Toggle({ label, hint, value, onChange, disabled }) {
  return (
    <View style={[styles.toggle, disabled && { opacity: 0.45 }]}>
      <View style={styles.grow}>
        <Txt variant="strong">{label}</Txt>
        {hint ? <Txt variant="small">{hint}</Txt> : null}
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        disabled={disabled}
        accessibilityLabel={label}
        trackColor={{ false: "#c5ced2", true: colors.green }}
        thumbColor="#ffffff"
        {...(Platform.OS === "web" ? { activeThumbColor: "#ffffff" } : {})}
      />
    </View>
  );
}

function MenuSheet({ wide, insets, onClose, onAdmin, dev, setDev, ble, setBle, lastDevCoord, onClearPins, timing }) {
  const avg = (key) => (timing.samples.reduce((a, s) => a + s[key], 0) / timing.samples.length).toFixed(1);
  return (
    <View style={StyleSheet.absoluteFill}>
      <Pressable
        style={[StyleSheet.absoluteFill, styles.scrim]}
        onPress={onClose}
        accessibilityLabel="Dismiss menu"
        accessibilityRole="button"
      />
      <View style={[styles.sheet, wide ? styles.sheetWide : styles.sheetNarrow]}>
        <View style={styles.header}>
          <Txt variant="title" style={styles.grow}>
            Escape the Fire
          </Txt>
          <IconButton icon="close" label="Close menu" onPress={onClose} />
        </View>
        <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}>
          <View style={styles.admin}>
            <Txt variant="heading">Building staff</Txt>
            <Txt variant="small">Report a fire or mark one as cleared. The exit route updates around it.</Txt>
            <Button label="Switch to admin" tone="ink" onPress={onAdmin} style={styles.adminButton} />
          </View>

          <Txt variant="heading" style={styles.section}>
            Bluetooth location
          </Txt>
          <Toggle label="Use beacons" hint="Find your location from nearby beacons" value={ble.enabled} onChange={(v) => setBle({ enabled: v })} />
          <Toggle label="Simulate signals" hint="Test without real beacons" value={ble.mock} onChange={(v) => setBle({ mock: v })} disabled={!ble.enabled} />
          <Toggle label="Follow me" hint="Keep the map on your location" value={ble.follow} onChange={(v) => setBle({ follow: v })} disabled={!ble.enabled} />

          <Txt variant="heading" style={styles.section}>
            Developer
          </Txt>
          <Toggle label="Edit map data" hint="Show the walking graph. Tap the map to read coordinates" value={dev} onChange={setDev} />
          {dev && lastDevCoord ? (
            <View style={styles.coord}>
              <Txt variant="strong" selectable>
                {lastDevCoord}
              </Txt>
              <Button label="Clear pins" onPress={onClearPins} />
            </View>
          ) : null}
          <View style={styles.timing}>
            <Txt variant="strong">Reroute speed</Txt>
            <Txt variant="small">Last route took {timing.last.toFixed(1)} ms to compute.</Txt>
            {timing.samples.length ? (
              <Txt variant="small">
                Average of last {timing.samples.length} fire reports: {avg("computeMs")} ms to compute, {avg("e2eMs")} ms from confirm to
                updated map.
              </Txt>
            ) : null}
          </View>
          {Platform.OS === "web" ? <WebBleScanner /> : null}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  scrim: { backgroundColor: "rgba(23,38,46,.45)" },
  sheet: { position: "absolute", backgroundColor: colors.surface, paddingHorizontal: 20, paddingTop: 10, ...shadow },
  sheetNarrow: { left: 0, right: 0, bottom: 0, maxHeight: "88%", borderTopLeftRadius: 22, borderTopRightRadius: 22 },
  sheetWide: { left: 0, top: 0, bottom: 0, width: 396 },
  header: { flexDirection: "row", alignItems: "center", minHeight: 56, marginRight: -10 },
  grow: { flex: 1 },
  admin: { padding: 16, borderRadius: 14, backgroundColor: colors.surfaceMuted },
  adminButton: { marginTop: 12 },
  section: { marginTop: 22, marginBottom: 2 },
  toggle: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  coord: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 10 },
  timing: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.border },
});

module.exports = MenuSheet;

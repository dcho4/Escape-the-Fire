/**
 * Admin view: report and clear fires. Placing a fire always takes three deliberate steps
 * (Report a fire, tap the map, Confirm fire) so a stray tap can never create one.
 */
const React = require("react");
const { Pressable, ScrollView, StyleSheet, View } = require("react-native");
const { Button, Txt } = require("./ui");
const { Icon } = require("./Icon");
const { colors, shadow } = require("../theme");

function AdminBar({ onExit }) {
  return (
    <View style={styles.bar}>
      <View style={styles.tag}>
        <Txt variant="strong" style={styles.tagText}>
          Admin
        </Txt>
      </View>
      <Txt variant="strong" style={styles.barTitle} numberOfLines={1}>
        Fire control
      </Txt>
      <Button label="Exit admin" tone="quietDark" onPress={onExit} hint="Returns to the visitor view" style={styles.exit} />
    </View>
  );
}

function AdminPanel({ fires, draft, placing, selectedFire, onReport, onCancel, onConfirm, onSelect, onClear, onClearAll }) {
  const [confirmClear, setConfirmClear] = React.useState(false);
  React.useEffect(() => setConfirmClear(false), [fires.length, placing, selectedFire?.id]);

  if (placing) {
    return (
      <View style={styles.stack}>
        <View>
          <Txt variant="title" style={styles.light}>
            {draft ? "Confirm this fire?" : "Where is the fire?"}
          </Txt>
          <Txt variant="small" style={styles.dim}>
            {draft
              ? `${draft.where}, floor ${draft.floor}. Routes will avoid the circle. Tap the map to move it.`
              : "Tap the spot on the map. The dashed circle is the area routes will avoid."}
          </Txt>
        </View>
        <View style={styles.actions}>
          <Button label="Cancel" tone="quietDark" onPress={onCancel} style={styles.grow} />
          <Button label="Confirm fire" icon="fire" tone="red" onPress={onConfirm} disabled={!draft} style={styles.grow} />
        </View>
      </View>
    );
  }

  if (selectedFire) {
    return (
      <View style={styles.stack}>
        <View>
          <Txt variant="title" style={styles.light} numberOfLines={1}>
            {selectedFire.where}
          </Txt>
          <Txt variant="small" style={styles.dim}>
            Floor {selectedFire.floor}, reported at {selectedFire.time}
          </Txt>
        </View>
        <View style={styles.actions}>
          <Button label="Back" tone="quietDark" onPress={() => onSelect(null)} style={styles.grow} />
          <Button label="Mark as cleared" tone="amber" onPress={() => onClear(selectedFire.id)} style={styles.grow} />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.stack}>
      <View style={styles.row}>
        <Txt variant="title" style={[styles.light, styles.grow]}>
          {fires.length === 0 ? "No active fires" : fires.length === 1 ? "1 active fire" : `${fires.length} active fires`}
        </Txt>
        {fires.length > 1 ? (
          <Pressable
            onPress={() => (confirmClear ? onClearAll() : setConfirmClear(true))}
            accessibilityRole="button"
            style={styles.textButton}
          >
            <Txt variant="strong" style={styles.amber}>
              {confirmClear ? "Tap again to clear all" : "Clear all"}
            </Txt>
          </Pressable>
        ) : null}
      </View>
      {fires.length ? (
        <ScrollView style={styles.list}>
          {fires.map((f) => (
            <Pressable
              key={f.id}
              onPress={() => onSelect(f)}
              accessibilityRole="button"
              accessibilityLabel={`${f.where}, floor ${f.floor}`}
              style={({ pressed }) => [styles.fire, pressed && { opacity: 0.7 }]}
            >
              <View style={styles.fireIcon}>
                <Icon name="fire" size={18} color="#ffffff" />
              </View>
              <Txt variant="strong" style={[styles.light, styles.grow]} numberOfLines={1}>
                {f.where}
              </Txt>
              <Txt variant="small" style={styles.dim}>
                Floor {f.floor}
              </Txt>
            </Pressable>
          ))}
        </ScrollView>
      ) : null}
      <Button label="Report a fire" icon="fire" tone="red" onPress={onReport} />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    height: 52,
    borderRadius: 16,
    paddingLeft: 10,
    paddingRight: 6,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.ink,
    ...shadow,
  },
  tag: { backgroundColor: colors.amber, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5 },
  tagText: { color: colors.ink },
  barTitle: { flex: 1, color: "#ffffff" },
  exit: { minHeight: 40 },
  stack: { gap: 14 },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  actions: { flexDirection: "row", gap: 10 },
  grow: { flex: 1 },
  light: { color: "#ffffff" },
  dim: { color: "#b4c1c7" },
  amber: { color: colors.amber },
  textButton: { minHeight: 40, justifyContent: "center" },
  list: { maxHeight: 156 },
  fire: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 48, borderTopWidth: 1, borderTopColor: colors.inkRaised },
  fireIcon: { width: 30, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center", backgroundColor: colors.red },
});

module.exports = { AdminBar, AdminPanel };

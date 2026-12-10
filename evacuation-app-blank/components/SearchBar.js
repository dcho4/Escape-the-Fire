/** Top bar in visitor view: find a room by name on any floor. */
const React = require("react");
const { Platform, Pressable, ScrollView, StyleSheet, TextInput, View } = require("react-native");
const { IconButton, Txt } = require("./ui");
const { Icon } = require("./Icon");
const { getNodesForFloor } = require("../utils/floorNodes");
const { getRoomByNodeId } = require("../utils/floorShapes");
const { colors, fonts, roomStyles, shadow } = require("../theme");

const ROOMS = [2, 1].flatMap((floor) =>
  getNodesForFloor(floor)
    .filter((n) => n.type === "room")
    .map((n) => ({ ...n, look: roomStyles[getRoomByNodeId(floor, n.id).type] }))
    .sort((a, b) => a.label.localeCompare(b.label, undefined, { numeric: true }))
);

function SearchBar({ open, onOpenChange, onPick, onMenu }) {
  const [query, setQuery] = React.useState("");
  const inputRef = React.useRef(null);

  React.useEffect(() => {
    if (open) {
      inputRef.current?.focus();
    } else {
      setQuery("");
      inputRef.current?.blur();
    }
  }, [open]);

  const q = query.trim().toLowerCase();
  const results = ROOMS.filter((r) => `${r.label} ${r.look.name}`.toLowerCase().includes(q));

  return (
    <View style={styles.box}>
      <View style={styles.row}>
        <View style={styles.leading}>
          <Icon name="search" size={21} color={colors.textMuted} />
        </View>
        <TextInput
          ref={inputRef}
          value={query}
          onChangeText={setQuery}
          onFocus={() => onOpenChange(true)}
          onSubmitEditing={() => results[0] && onPick(results[0])}
          placeholder="Find a room"
          placeholderTextColor={colors.textMuted}
          style={styles.input}
          autoCorrect={false}
          returnKeyType="search"
          accessibilityLabel="Find a room"
        />
        {open ? (
          <IconButton icon="close" label="Close search" onPress={() => onOpenChange(false)} />
        ) : (
          <IconButton icon="tune" label="Open menu" onPress={onMenu} />
        )}
      </View>
      {open ? (
        <ScrollView style={styles.results} keyboardShouldPersistTaps="handled">
          {results.map((r) => (
            <Pressable
              key={r.id}
              onPress={() => onPick(r)}
              accessibilityRole="button"
              accessibilityLabel={`${r.label}, floor ${r.floor}`}
              style={({ pressed }) => [styles.result, pressed && styles.pressed]}
            >
              <View style={[styles.swatch, { backgroundColor: r.look.fill }]} />
              <Txt variant="strong" style={styles.resultName} numberOfLines={1}>
                {r.label}
              </Txt>
              <Txt variant="small">Floor {r.floor}</Txt>
            </Pressable>
          ))}
          {results.length === 0 ? (
            <Txt variant="small" style={styles.empty}>
              No room matches “{query}”.
            </Txt>
          ) : null}
        </ScrollView>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { backgroundColor: colors.surface, borderRadius: 16, ...shadow },
  row: { flexDirection: "row", alignItems: "center", height: 52, paddingRight: 4 },
  leading: { width: 46, alignItems: "center" },
  input: {
    flex: 1,
    minWidth: 0,
    height: 52,
    fontFamily: fonts.regular,
    fontSize: 16,
    color: colors.text,
    ...Platform.select({ web: { outlineStyle: "none" }, default: {} }),
  },
  results: { maxHeight: 340, borderTopWidth: 1, borderTopColor: colors.border },
  result: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 48, paddingHorizontal: 16 },
  resultName: { flex: 1 },
  pressed: { backgroundColor: colors.surfaceMuted },
  swatch: { width: 14, height: 14, borderRadius: 4, borderWidth: 1, borderColor: "rgba(23,38,46,.15)" },
  empty: { padding: 16 },
});

module.exports = SearchBar;

/** Floor picker plus "whole building" and "my route" buttons. */
const React = require("react");
const { Pressable, StyleSheet, Text, View } = require("react-native");
const { IconButton } = require("./ui");
const { colors, fonts, shadow } = require("../theme");

function MapControls({ floors, floor, userFloor, fireFloors, onFloor, onFit, onLocate, style }) {
  return (
    <View style={[styles.wrap, style]}>
      <View style={styles.group} accessibilityRole="radiogroup" accessibilityLabel="Floor">
        {floors.map((id) => {
          const active = id === floor;
          const hasFire = fireFloors.has(id);
          return (
            <Pressable
              key={id}
              onPress={() => onFloor(id)}
              accessibilityRole="radio"
              accessibilityState={{ checked: active }}
              accessibilityLabel={`Floor ${id}${id === userFloor ? ", you are here" : ""}${hasFire ? ", fire reported" : ""}`}
              style={[styles.floor, active && styles.floorActive]}
            >
              <Text style={[styles.floorText, active && styles.floorTextActive]}>{id}</Text>
              {hasFire ? <View style={[styles.dot, styles.fireDot]} /> : null}
              {id === userFloor ? <View style={[styles.dot, styles.userDot]} /> : null}
            </Pressable>
          );
        })}
      </View>
      <View style={styles.group}>
        <IconButton icon="fit" label="Show whole building" onPress={onFit} />
        <View style={styles.rule} />
        <IconButton icon="locate" label="Show my location and route" onPress={onLocate} color={colors.blue} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: "absolute", right: 12, gap: 10 },
  group: { backgroundColor: colors.surface, borderRadius: 14, padding: 3, ...shadow },
  floor: { width: 44, height: 44, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  floorActive: { backgroundColor: colors.ink },
  floorText: { fontFamily: fonts.bold, fontSize: 17, lineHeight: 22, color: colors.textMuted },
  floorTextActive: { color: "#ffffff" },
  dot: { position: "absolute", width: 10, height: 10, borderRadius: 5, borderWidth: 2, borderColor: "#ffffff" },
  fireDot: { top: 4, right: 4, backgroundColor: colors.red },
  userDot: { bottom: 4, right: 4, backgroundColor: colors.blue },
  rule: { height: 1, marginHorizontal: 8, backgroundColor: colors.border },
});

module.exports = MapControls;

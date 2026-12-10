/** Visitor view: where to go, or details about the room or fire that was tapped. */
const React = require("react");
const { StyleSheet, View } = require("react-native");
const { Button, IconButton, Txt } = require("./ui");
const { Icon } = require("./Icon");
const { colors } = require("../theme");

/** Rounded to what the scale estimate can support. Walking speed: 4 ft per second. */
function formatTrip(feet) {
  const seconds = Math.max(5, Math.ceil(feet / 4 / 5) * 5);
  const time = seconds < 60 ? `${seconds} sec` : `${Math.ceil(seconds / 60)} min`;
  return `About ${Math.max(10, Math.round(feet / 10) * 10)} ft, ${time} walk`;
}

function Header({ icon, color, title, subtitle, onClose }) {
  return (
    <View style={styles.header}>
      <View style={[styles.sign, { backgroundColor: color }]}>
        <Icon name={icon} size={30} color="#ffffff" />
      </View>
      <View style={styles.headerText}>
        <Txt variant="title" numberOfLines={1}>
          {title}
        </Txt>
        <Txt variant="small">{subtitle}</Txt>
      </View>
      {onClose ? <IconButton icon="close" label="Close" onPress={onClose} /> : null}
    </View>
  );
}

function VisitorPanel({ trip, floor, place, fire, fireCount, onStartHere, onClose, onChangeStart, onFloor, onArriveFloor }) {
  if (fire) {
    return (
      <Header
        icon="fire"
        color={colors.red}
        title="Fire reported"
        subtitle={`${fire.where}, floor ${fire.floor}. Routes avoid this area.`}
        onClose={onClose}
      />
    );
  }

  if (place) {
    return (
      <View style={styles.stack}>
        <Header icon="place" color={colors.blue} title={place.label} subtitle={`${place.kind}, floor ${place.floor}`} onClose={onClose} />
        {place.isStart ? (
          <Txt variant="small">This is your current location.</Txt>
        ) : (
          <Button label="I'm here, show my exit" icon="run" tone="green" onPress={onStartHere} />
        )}
      </View>
    );
  }

  const alert = fireCount ? (
    <View style={styles.alert} accessibilityRole="alert">
      <Icon name="fire" size={18} color={colors.red} />
      <Txt variant="strong" style={styles.alertText}>
        {fireCount === 1 ? "Fire in the building. Leave now." : `${fireCount} fires in the building. Leave now.`}
      </Txt>
    </View>
  ) : null;

  if (trip.status === "outside") {
    return (
      <View style={styles.stack}>
        {alert}
        <Header icon="place" color={colors.green} title="You're outside" subtitle={`${trip.from}. Move away from the building.`} />
        <Button label="Change location" onPress={onChangeStart} />
      </View>
    );
  }

  const onOtherFloor = trip.floor !== floor;

  if (trip.status === "blocked") {
    return (
      <View style={styles.stack}>
        <Header
          icon="warning"
          color={colors.red}
          title="No clear exit"
          subtitle="Fire is blocking every mapped route. Call 911 and tell them where you are."
        />
        <View style={styles.actions}>
          <Button label="Change location" onPress={onChangeStart} style={styles.grow} />
          {onOtherFloor ? <Button label={`Show floor ${trip.floor}`} onPress={() => onFloor(trip.floor)} style={styles.grow} /> : null}
        </View>
      </View>
    );
  }

  const viaStairs = trip.status === "stairs";
  return (
    <View style={styles.stack}>
      {alert}
      <Header
        icon={viaStairs ? "stairs" : "run"}
        color={colors.green}
        title={viaStairs ? `Stairs to floor ${trip.nextFloor}` : trip.destination}
        subtitle={`${formatTrip(trip.feet)}\nFrom ${trip.from}, floor ${trip.floor}`}
      />
      {viaStairs ? (
        <Txt variant="small">
          {`Every exit on floor ${trip.floor} is blocked. Take the stairs ${trip.nextFloor > trip.floor ? "up" : "down"}, then leave by ${trip.destination} on floor ${trip.nextFloor}.`}
        </Txt>
      ) : null}
      <View style={styles.actions}>
        <Button label="Change location" onPress={onChangeStart} style={styles.grow} />
        {onOtherFloor ? (
          <Button label={viaStairs ? `Back to floor ${trip.floor}` : "Show my route"} tone="green" onPress={() => onFloor(trip.floor)} style={styles.grow} />
        ) : viaStairs ? (
          <Button label={`I'm on floor ${trip.nextFloor}`} tone="green" onPress={onArriveFloor} style={styles.grow} />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 14 },
  header: { flexDirection: "row", alignItems: "center", gap: 14 },
  headerText: { flex: 1, minWidth: 0 },
  sign: { width: 56, height: 56, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  alert: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: colors.redSoft,
  },
  alertText: { flex: 1, color: colors.red },
  actions: { flexDirection: "row", gap: 10 },
  grow: { flex: 1 },
});

module.exports = VisitorPanel;

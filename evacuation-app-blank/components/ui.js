/** Small shared building blocks so every panel uses the same type, spacing and buttons. */
const React = require("react");
const { Pressable, StyleSheet, Text, View } = require("react-native");
const { colors, fonts, shadow } = require("../theme");
const { Icon } = require("./Icon");

const VARIANTS = {
  title: { fontFamily: fonts.bold, fontSize: 21, lineHeight: 27, color: colors.text },
  heading: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 22, color: colors.text },
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 21, color: colors.text },
  strong: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 21, color: colors.text },
  small: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: colors.textMuted },
};

function Txt({ variant = "body", style, ...rest }) {
  return <Text {...rest} style={[VARIANTS[variant], style]} />;
}

const TONES = {
  green: { backgroundColor: colors.green, color: "#ffffff" },
  red: { backgroundColor: colors.red, color: "#ffffff" },
  blue: { backgroundColor: colors.blue, color: "#ffffff" },
  ink: { backgroundColor: colors.ink, color: "#ffffff" },
  amber: { backgroundColor: colors.amber, color: colors.ink },
  quiet: { backgroundColor: colors.surfaceMuted, color: colors.text },
  quietDark: { backgroundColor: colors.inkRaised, color: "#ffffff" },
};

function Button({ label, icon, tone = "quiet", onPress, disabled, style, hint }) {
  const t = TONES[tone];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: t.backgroundColor, opacity: disabled ? 0.45 : pressed ? 0.82 : 1 },
        style,
      ]}
    >
      {icon ? <Icon name={icon} size={18} color={t.color} /> : null}
      <Text style={[styles.buttonText, { color: t.color }]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

function IconButton({ icon, label, onPress, color = colors.textMuted, style, size = 44 }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.iconButton, { width: size, height: size, opacity: pressed ? 0.6 : 1 }, style]}
    >
      <Icon name={icon} size={22} color={color} />
    </Pressable>
  );
}

function Card({ style, children }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  button: {
    minHeight: 46,
    paddingHorizontal: 16,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  buttonText: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 20 },
  iconButton: { alignItems: "center", justifyContent: "center", borderRadius: 22 },
  card: { backgroundColor: colors.surface, borderRadius: 18, padding: 16, ...shadow },
});

module.exports = { Txt, Button, IconButton, Card };

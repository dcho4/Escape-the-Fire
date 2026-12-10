/** Fire pin for the map: a rounded callout with a layered flame. `x`,`y` is the tip of the pin (screen px). */
const React = require("react");
const { Circle, Defs, Ellipse, G, Path, RadialGradient, Stop } = require("react-native-svg");
const { colors } = require("../theme");

// Drawn in a 48 x 56 box with the tip at (24, 55).
const BUBBLE = "M24 2C36.2 2 45 10.8 45 22.5C45 32.6 38.6 40.2 29.6 42.4L24 55L18.4 42.4C9.4 40.2 3 32.6 3 22.5C3 10.8 11.8 2 24 2Z";
const FLAME_OUTER = "M25.2 8.5C26 13.5 34 16.8 34 25.2C34 31.2 29.6 35.5 24 35.5C18.4 35.5 14 31.2 14 25.4C14 21.6 15.8 18.8 17.6 16.8C18 19 18.9 20.3 20.2 21C19.8 16 21.6 11.2 25.2 8.5Z";
const FLAME_INNER = "M24.6 20C25.2 23 29 24.4 29 28.6C29 31.8 26.8 34 24 34C21.2 34 19 31.8 19 28.8C19 26.6 20 25.2 21 24.2C21.3 25.3 21.8 25.9 22.6 26.2C22.5 23.8 23.1 21.6 24.6 20Z";

function FireZone({ id, x, y, r, draft }) {
  return (
    <G>
      <Defs>
        <RadialGradient id={id} cx={x} cy={y} r={r} gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#f4511e" stopOpacity={0.5} />
          <Stop offset="0.7" stopColor="#f4511e" stopOpacity={0.26} />
          <Stop offset="1" stopColor="#f4511e" stopOpacity={0.14} />
        </RadialGradient>
      </Defs>
      <Circle cx={x} cy={y} r={r} fill={`url(#${id})`} stroke={colors.red} strokeWidth={1.5} strokeDasharray={draft ? "5 4" : undefined} strokeOpacity={draft ? 1 : 0.5} />
    </G>
  );
}

function FirePin({ x, y, scale = 1, draft }) {
  return (
    <G transform={`translate(${x - 24 * scale} ${y - 55 * scale}) scale(${scale})`}>
      <Ellipse cx={24} cy={55} rx={7} ry={2.6} fill={colors.ink} opacity={0.25} />
      <Path d={BUBBLE} fill={draft ? "#ffffff" : colors.red} stroke={draft ? colors.red : "#ffffff"} strokeWidth={2.5} strokeLinejoin="round" />
      <Path d={FLAME_OUTER} fill={draft ? "#f4511e" : "#ffc93c"} />
      <Path d={FLAME_INNER} fill={draft ? "#ffc93c" : "#fff6d6"} />
    </G>
  );
}

/** Where the fire would go, before anything is placed: the area routes will avoid, and its center. */
function FireAim({ x, y, r }) {
  return (
    <G>
      <FireZone id="zone_aim" x={x} y={y} r={r} draft />
      <Circle cx={x} cy={y} r={3.5} fill={colors.red} stroke="#ffffff" strokeWidth={1.5} />
    </G>
  );
}

module.exports = { FireZone, FirePin, FireAim };

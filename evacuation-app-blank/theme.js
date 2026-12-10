const { Platform } = require("react-native");

/**
 * Color has meaning here, so keep it consistent:
 * green = the way out, red = fire, blue = you / your selection, amber on ink = admin.
 */
const colors = {
  ink: "#17262e",
  inkRaised: "#263841",
  text: "#17262e",
  textMuted: "#586971",
  border: "#e0e5e7",
  surface: "#ffffff",
  surfaceMuted: "#f1f4f5",
  green: "#0b7a4b",
  greenSoft: "#e4f3ec",
  red: "#cf3517",
  redSoft: "#fdece7",
  blue: "#2166d1",
  blueSoft: "#e8f0fc",
  amber: "#ffb52e",
};

/** Overpass descends from US highway signs. Each weight is its own family, so never set fontWeight. */
const fonts = {
  regular: "Overpass_400Regular",
  semibold: "Overpass_600SemiBold",
  bold: "Overpass_700Bold",
};

const shadow = Platform.select({
  web: { boxShadow: "0 1px 2px rgba(23,38,46,.18), 0 6px 20px rgba(23,38,46,.14)" },
  default: {
    shadowColor: "#17262e",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.18,
    shadowRadius: 10,
    elevation: 6,
  },
});

/** Room colors follow the original plan: blue youth, yellow cafe, green teens, purple sports, pink offices. */
const roomStyles = {
  youth: { fill: "#d5e7f5", label: "#2d5a7d", name: "Youth" },
  commons: { fill: "#eef5fb", label: "#2d5a7d", name: "Youth" },
  cafe: { fill: "#fbeecb", label: "#7a5c17", name: "Cafe & Kitchen" },
  sport: { fill: "#e5e0f6", label: "#564a8c", name: "Sports" },
  office: { fill: "#f8dddd", label: "#8c434a", name: "Offices" },
  teens: { fill: "#d3eadb", label: "#2f6448", name: "Teens" },
  neutral: { fill: "#f2f0eb", label: "#586971", name: "Room" },
  service: { fill: "#e8ebed", label: "#75838a", name: "Service" },
  restroom: { fill: "#dfe6ec", label: "#557085", name: "Restroom" },
  stairs: { fill: "#dee3e6", label: "#586971", name: "Stairs" },
  elevator: { fill: "#dee3e6", label: "#586971", name: "Elevator" },
  outdoor: { fill: "#d3dadd", label: "#586971", name: "Outdoors" },
};

const mapColors = {
  ground: "#eff0ec",
  lawn: "#d9ead0",
  woods: "#c6dfbf",
  field: "#bddcb1",
  tree: "#a9cd9f",
  road: "#ffffff",
  roadEdge: "#d8dde0",
  parking: "#e3e7e9",
  plaza: "#f8f7f4",
  sand: "#f1e4d5",
  trail: "#faf7ee",
  hall: "#ffffff",
  wall: "#9eabb3",
  outerWall: "#71818a",
  upperLevel: "#e4e7e9",
};

module.exports = { colors, fonts, shadow, roomStyles, mapColors };

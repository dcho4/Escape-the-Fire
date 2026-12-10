# Escape the Fire

An indoor evacuation app that uses BLE beacons for real-time indoor positioning — a GPS alternative that works inside buildings.

**Live demo:** https://escapethefirev2.vercel.app

---

## Prerequisites

- [Node.js](https://nodejs.org/) v16+
- npm (comes with Node.js)
- BLE-enabled device (Bluetooth 4.0+)
- At least 3 BLE beacons deployed in the building

---

## Setup

1. Clone the repo
```bash
   git clone https://github.com/dcho4/Escape-the-Fire.git
   cd Escape-the-Fire
```

2. Install dependencies
```bash
   cd evacuation-app-blank
   npm install
```

3. Start the app
```bash
   npm run web
```
   This opens the app in your browser. For a phone, use `npm start`.

---

## Usage

**Visitor view** (default)

1. Tap your room, or search for it, then tap **I'm here, show my exit**.
2. Follow the green route. It changes automatically if a fire is reported.
3. If every exit on your floor is blocked, the route takes the stairs to the other floor and out from there.

**Admin view** (menu > Switch to admin)

1. Tap **Report a fire**, tap the map, then **Confirm fire**.
2. Tap a fire and choose **Mark as cleared** when it's out.

Bluetooth positioning is in the menu under **Bluetooth location**.

---

## Editing the map

All of these are in `evacuation-app-blank/`.

| To change | Edit |
| --- | --- |
| Room shapes, walls, doors | `utils/floorShapes.js` |
| Room names, exits, walkable connections | `utils/floorNodes.js` |
| Doorways that routes pass through | `utils/floorGraph.js` |
| Colors and fonts | `theme.js` |

Run `npm run check:map` afterwards. It fails if a route crosses a wall or a room can't reach an exit.

---

## Troubleshooting

**No beacons detected** — Make sure Bluetooth is on, permissions are granted, and at least 3 beacons are powered on and in range.

**Port in use** — Run with a different port:
```bash
npm run web -- --port 4000
```

**"Cannot find module"** — Make sure you ran `npm install` inside the `evacuation-app-blank` folder.

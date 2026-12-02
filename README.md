# Kingdom of Two Hearts

A little sakura garden made for a first anniversary. React + Three.js (react-three-fiber), built with Vite.

## Run it
```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # production build in dist/ (Netlify config included)
```

## Make it yours
- **`src/memories.ts`**: the messages behind each lantern and the final anniversary letter. Replace the placeholders (lanterns 2-4 and the finale) with real shared moments, names and dates. Also holds the name and anniversary date shown on the intro.
- **`src/audio.ts`**: the generative soundtrack (koto-style plucks, drone, wind). Change `HIRAJOSHI` for other notes, or the gain values for volume.
- **`src/SakuraGateScene.tsx`**: tree and lantern positions. **`src/scene/`**: sky, sakura, torii, bridge, pond.
- **`src/PrincessLin.tsx`**: model path and animation triggers (Wave on entering, Bow at the finale).

## Model
`public/models/princess_web.glb` (~2 MB, ~160k triangles) is used by default. The full-quality file `princess_hq.glb` (1M triangles) is included; set `MODEL_URL` in `PrincessLin.tsx` to use it on powerful devices. Animations: Idle, Wave, Bow, Walk.

## Self-contained
Fonts, the Draco decoder and all lighting are bundled, so nothing loads from a CDN.

## Debug flags
`?nogl` skips the 3D scene (fast UI testing). `?debug` exposes the renderer state for automated tests.

## Ideas
Walk her across the bridge to the gate at the finale; add photos to the memory cards; add a letter that opens at midnight on the anniversary.

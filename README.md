# PRIDE DRIVE

A lightweight browser-based free-roam driving prototype using the **actual Pride model uploaded in `Pride.zip`**. The original 3DS geometry and its five original texture maps are served from `public/models/pride/`; no replacement car is used. The source archive also contains the FBX original and remains untouched.

## Run

```bash
npm ci
npm run dev
```

Open the local URL shown by Vite. For a deployable static build, use `npm run build` (output: `dist/`). Desktop: W/S or up/down to accelerate and brake/reverse; A/D or left/right to steer; Space handbrake; C camera; P/Escape pause. Mobile: on-screen steering and pedals.

## Notes

The original 3DS is Z-up and approximately 120 source units long. At runtime it is rotated to Y-up and scaled by 0.035 to car-sized world coordinates. It is loaded with Three.js TDSLoader, preserving source material groups and texture maps. Roads and lane markings are instanced/static; rendering pixel ratio is capped for mobile, and textures are self-hosted. Sound is off by default and only starts on user interaction. This is a browser game playable on Windows and mobile, **not** a native Windows/Android/iOS application or a feature-complete Forza Horizon equivalent.

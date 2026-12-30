# PRIDE DRIVE

A lightweight browser-based free-roam driving prototype. **The only drivable car is now the newly uploaded `r8` model**, replacing the original Pride car. The game name remains PRIDE DRIVE.

## Run

```bash
npm ci
npm run dev
```

Open the Vite URL. For a deployable static build, use `npm run build` (output: `dist/`). Desktop: W/S or up/down to accelerate and brake/reverse; A/D or left/right to steer; Space handbrake; C camera; P/Escape pause. Mobile: on-screen steering and pedals.

## Model conversion

The original source files (`r8.obj`, `r8.mtl`, `r8.fbx`, etc.) were uploaded by the user to the repository's `main` branch. The runtime model here is `public/models/r8/r8.glb`, converted from **that exact `r8.obj` + `r8.mtl`**, not a substitute. Its 169,840 source vertices, 72,202 triangles, normals, UVs and 20 material groups are preserved. The source was authored in millimeters, Y-up; conversion to meters occurs in `scripts/convert_r8.py`. To reproduce the GLB from the uploaded Git source without switching branches:

```bash
git show origin/main:r8.obj > /tmp/r8.obj
git show origin/main:r8.mtl > /tmp/r8.mtl
python3 scripts/convert_r8.py /tmp/r8.obj /tmp/r8.mtl
```

The separate `r8.textures.rar` contains three JPEGs but `r8.mtl` contains **no texture-map references** to them. Applying those images arbitrarily would misrepresent the uploaded model, so the original MTL diffuse colors and physically based metal/roughness settings are used rather than guessing UV-to-material associations. The browser loads the GLB only; neither the large source OBJ nor the archive is downloaded at runtime. The original `Pride.zip` remains in the repository unchanged. The old derived 3DS runtime files were removed so the deploy downloads only the new R8.

Roads and lane markings are instanced/static; rendering pixel ratio is capped for mobile; the Persian fonts are self-hosted. Sound is off by default and only starts on user interaction. This is a browser game playable on Windows and mobile, **not** a native Windows/Android/iOS application or a feature-complete Forza Horizon equivalent.

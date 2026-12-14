# 11 · Three.js r160 Rendering Checklist

- `WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })`; `setPixelRatio(Math.min(devicePixelRatio, 2))`.
- `toneMapping = ACESFilmicToneMapping`; exposure: showroom 1.0–1.15, cockpit 0.9. `outputColorSpace = SRGBColorSpace`.
- Paint: `MeshPhysicalMaterial({ metalness: 0.85, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.03 })`. Blu Abisso `#0b2545` (roughness 0.38), Nero Eclissi `#0b0b0d`, Argento Lunare `#b9bcc0`, Bianco Gesso `#ece8df` (`sheen: 0.4`). Raise base roughness on light paints so silver never reads black.
- Environment: emissive softbox planes plus gradient dome, baked once via `PMREMGenerator.fromScene(scene, 0.02)` into `scene.environment`.
- Lights: warm key `#fff1e0` 3.0, front-left high; cool rim `#cfe0ff` 2.0, behind; fill 0.6 hemisphere `#f3ede4`/`#2a2724`.
- Floor: opaque `y = 0` plane (metalness 0.6, roughness 0.25), shadow-receiving; transparent overlay at `y = 0.004`, `depthWrite: false`, `polygonOffset: true`, `renderOrder: 1`. Shadow `bias: -0.0005`, `normalBias: 0.02`; directional bounds ±4 m, map 2048.
- Glow: canvas radial-gradient sprites, `AdditiveBlending`, `depthWrite: false`; no bloom pass.
- Cockpit: `PointLight` at `(-0.36, 1.22, 0.1)`, intensity 1.2, distance 1.6; `camera.near = 0.03`.
- Fog: `FogExp2` sharing `scene.background` colour `#15120f`, density 0.02.
- `webglcontextlost`: `preventDefault`; `webglcontextrestored`: rebuild PMREM, textures.

## If it looks wrong, check this
- Paint reads flat or chrome: environment map missing or `envMapIntensity < 1`.
- Floor flickers: coplanar overlay; raise 4 mm, disable `depthWrite`.
- Glow sprites vanish: they fail depth against the floor; `depthTest: false`, small sprites only.
- Cockpit clips dashboard: `near` too large.
- Edges shimmer or bands pop: pixel ratio above 2, or fog/background mismatch.

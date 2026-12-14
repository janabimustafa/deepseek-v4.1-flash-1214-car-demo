# 08 · Interaction and camera

## State flow
`showroom → entering → cockpit ⇄ driving`; `cockpit → exiting → showroom`.

- **enter** (`E`, "Step inside", or door click): in showroom opens the driver door and enters; in cockpit exits.
- **power** (`P`): toggles awake/asleep. **drive** (`G`): toggles driving only when powered.
- Transitions lock input; exit restores the last showroom framing.

## Camera
Showroom presets (FOV 32, target `(0, 0.62, 0)`): Hero `(-4.9, 1.65, -6.1)`; Side `(-7.4, 1.45, 0)`; Rear 3/4 `(-4.5, 1.85, 5.9)`; Front `(-1.1, 1.35, -7.2)`.

**Step inside:** 2.4 s, `easeInOutCubic`. Door opens in the first 0.7 s; camera travels from its current pose through the open driver door to the eye point, blending FOV 32 → 62. Reverse on exit.

**Cockpit:** eye `(-0.36, 1.08, 0.05)`, target `(-0.36, 0.96, -1.2)`, FOV 62. Drag-look yaw ±1.6 rad, pitch −0.6 to +0.45 rad.

**Chase:** car-local offset `(0, 2.2, 6.2)` behind the car, looking 2 m ahead, FOV 58, critically damped follow.

## Controls
`E` enter/exit · `P` power · `G` drive · `M` mode · `L` lights · `H` horn (hold) · `V` view · `C` camera reset · `T` turntable · `ArrowUp`/`W` throttle · `ArrowDown`/`S` brake/reverse · `ArrowLeft`/`Right`/`A`/`D` steer · `Space` handbrake · `Esc` closes overlays.

3D controls: raycast; pointerdown records position, pointerup within 5 px is a click, otherwise drag. Hover highlight and pointer cursor.

**Hints:** showroom "Drag to orbit · Click a control · E to step inside"; cockpit "Drag to look · Click a control · E to step out"; driving "W/S throttle and brake · A/D steer · Space handbrake · V camera".
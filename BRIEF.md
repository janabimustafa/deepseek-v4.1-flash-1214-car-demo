# VESPER GT — design studio brief

This is the shared brief for all 16 agents building the VESPER GT interactive 3D car.

## The product

An original, realistic all-electric 2+2 grand tourer, designed from scratch, delivered as one self-contained HTML file that renders in real time in a browser. The visitor can orbit the car in a showroom, open the doors, step into the driver's seat, operate physical and on-screen controls, and drive it.

- Marque: **Vesper** (fictional, Italian atelier feel; understated, precise, quietly expensive)
- Model: **Vesper GT**
- Positioning: limited-series electric grand tourer, 99 cars, from €245,000
- Design signature: "The Horizon Line" — one calm shoulder line from nose to tail, a slim V-shaped front light blade, a full-width rear horizon light, a floating glass canopy, turbine-style forged wheels
- Tone: precise, warm, confident, restrained. No hype, no buzzwords, no exclamation marks. Short sentences. Think a well-edited car magazine, not a landing page.

## Fixed engineering facts (everyone must stay consistent with these)

| Item | Value |
|---|---|
| Layout | dual-motor AWD, 2+2 seats, 2 doors |
| Length × width × height | 4,800 × 1,980 × 1,305 mm |
| Wheelbase | 2,960 mm |
| Front / rear track | 1,680 / 1,700 mm |
| Wheels | 22-inch forged, front 255/35 R22, rear 305/30 R22 |
| Power / torque | 640 kW (870 PS) / 1,180 Nm |
| 0–100 km/h | 2.9 s |
| 0–200 km/h | 8.4 s |
| Top speed | 320 km/h (demo drive capped at 250 km/h) |
| Battery / range | 108 kWh usable, 640 km WLTP, 800 V architecture, 10–80% in 16 min |
| Weight | 2,145 kg, 48:52 front/rear |
| Drag coefficient | Cd 0.21 |
| Chassis | rear-axle steering (±3.5°), torque vectoring, three-chamber air suspension, carbon-ceramic brakes (410 mm front / 390 mm rear), active rear spoiler |
| Paint names | Blu Abisso (deep blue metallic, hero), Nero Eclissi (obsidian black), Argento Lunare (liquid silver), Bianco Gesso (warm pearl white) |
| Interior themes | Sabbia (warm sand leather, charcoal, open-pore walnut, brushed bronze — hero) and Notte (charcoal Alcantara, black leather, dark carbon, copper) |
| Drive modes | Comfort, Sport, Track (and Range as an eco state if useful) |

## Car-local coordinate system (metres, Three.js convention)

- `+Y` is up, ground plane is `y = 0`. `+X` is the car's right side, `-X` is its left side (driver side, left-hand drive). Front of the car is `-Z`, rear is `+Z`.
- Body bounds: `z ∈ [-2.40, +2.40]`, `x ∈ [-0.99, +0.99]`, `y ∈ [0, 1.305]`.
- Front axle at `z = -1.44`, rear axle at `z = +1.52`.
- Front wheel centres `(±0.84, 0.368, -1.44)`, rear `(±0.845, 0.378, +1.52)`.
- Driver seat: left side (`x ≈ -0.36`), around `z ≈ +0.10`; driver eye point target `x ≈ -0.36, y ≈ 1.06–1.10, z ≈ +0.05`.
- Steering wheel centre target `x ≈ -0.36, y ≈ 0.84–0.88, z ≈ -0.30` (tilted toward the driver).
- Windscreen base `z ≈ -0.80, y ≈ 0.90`; roof peak `z ≈ +0.10–0.15, y ≈ 1.305`; fastback meets the rear deck around `z ≈ +1.75, y ≈ 0.98`.
- Front wheel arch radius ≈ 0.42 m, rear ≈ 0.43 m; sill height ≈ 0.17 m.

If an agent proposes different coordinates, they must explain the change and stay physically plausible.

## Final artifact architecture (for reference)

- One self-contained `vesper-gt.html` (no network required when opened). Three.js r160 bundled inline, Web Audio synthesized sound, procedural geometry and canvas-drawn displays, CSS/HTML interface.
- Three experiences in one continuous scene: showroom exterior (orbit, doors, paint), cockpit (camera inside, drag to look, clickable 3D controls plus a reliable HTML control deck), and drive (road environment, physics, HUD). Smooth transitions between them.
- Preferred web UI direction: editorial automotive luxury, not a neon gamer HUD. Warm charcoal / ivory / champagne brass, refined serif display type with a clean sans UI face, thin rules, generous spacing, small-caps labels. 3D materials and lighting should feel photographic: clearcoat paint, soft studio reflections, good contact shadows, tasteful bloom.

## Canonical control vocabulary

Agents should use these action names and labels unless there is a strong reason not to. The integrator will reconcile details.

| Action id | Label | Behaviour |
|---|---|---|
| `enter` | Step inside / Step out | Opens the driver door, moves the camera into or out of the driver seat |
| `power` | Start / Power off | Wakes or sleeps the car; screens, ambient light and drive readiness |
| `drive` | Drive / End drive | Starts or ends the road drive (only available when powered) |
| `mode` | Comfort · Sport · Track · Range | Changes powertrain, steering, lighting, sound and display character |
| `lights` | Lights | Headlights and rear light signature auto/on |
| `hazard` | Hazard | Hazard flashers |
| `door` | Driver door | Opens or closes the driver door in the showroom |
| `horn` | Horn | Press and hold while driving |
| `view` | Camera | Switches cockpit / chase view while driving |
| `paint` | Paint | Cycles Blu Abisso → Nero Eclissi → Argento Lunare → Bianco Gesso |
| `turntable` | Turntable | Starts or stops showroom rotation |
| `mute` | Sound | Mutes or unmutes audio |
| `help` | Controls | Shows keyboard, mouse and touch help |
| `reset` | Reset view | Returns to the hero camera in the showroom |

On-screen tabs: `nav` (map and trip), `media` (now playing, transport), `climate` (temperature, fan, seats), `vehicle` (tyre pressures, range, drive mode, lighting).

## Deliverable conventions for phase 1 agents

- Write your files inside your assigned folder under `studio/` in this workspace. Do not edit files outside your folder. Use Markdown for specs and SVG/HTML/JS for artifacts.
- Be concrete. Hex colours, metre coordinates, timings, easing functions, exact labels. Another engineer should be able to implement your design without guessing.
- Code artifacts must be self-contained ES modules (or plain scripts) with no external dependencies unless explicitly allowed.
- If you finish early, add one short "risks / what to verify in the browser" section to your Markdown.

## Agent roster (16)

Design and engineering studio (phase 1):
01 Brand and copy · 02 Exterior design · 03 Lighting, wheels and brakes · 04 Interior design · 05 Cockpit UI · 06 Colour, materials and finishes · 07 Showroom and world · 08 Interaction and camera choreography · 09 Vehicle dynamics · 10 Audio · 11 WebGL rendering · 12 Accessibility, responsive and QA planning

Validation studio (phase 2, after integration):
13 QA and interaction testing · 14 Visual review · 15 Performance and code review · 16 UX, copy and accessibility review

# 05 — Cockpit UI Specification

**Tokens:** glass `#0c0d10` 88% opacity, 1px hairline `brass #c8a066` at 30%; ivory `#ede6d8` primary text; muted `#8b857b` labels; red `#ff4d4d` alerts only.
**Type:** display/values Georgia serif, fallback `Georgia, 'Times New Roman', serif`; labels/controls Arial sans, fallback `Arial, Helvetica, sans-serif`; small-caps, letter-spacing 0.12em.

**Cluster — 1024×400**, glass panel, 24px radius:
- Left 34% (348px): speed, 120px Georgia ivory; below, gear (D/R/P) and 12px muted unit `km/h`.
- Centre (~380px): ADAS road graphic — perspective lane lines in ivory 35% with brass ego vehicle chevron, lane-keep halo; 14px mode word beneath.
- Right (~296px): battery arc + `84%`, range `412 km` serif 40px, mode label.
- Bottom: full-width 6px power/regen bar, brass fill, 40px inset.

**Centre screen — 1600×1000**, glass; persistent 96px dock (clock, outside temp, mode, lights, `power`) plus tab row NAV · MEDIA · CLIMATE · VEHICLE (active underline brass 2px):
- NAV: full-bleed dark map, route in brass, next-turn card and ETA.
- MEDIA: album art left, Georgia track title, transport row, progress line.
- CLIMATE: dual-zone 22.5° setpoints, fan steps, seat heat, airflow graphic.
- VEHICLE: tyre pressures, 108 kWh / 640 km range, mode selector, lighting toggles.

**Touch zones** (min 88×88px, 12px gap): play/pause, next (≥72px); temp +/-, fan +/-, seat heat, mode select, lights, 4 tab buttons.

**Mode states** (accent, 250ms ease): Comfort `#c8a066`, Sport `#ff8a3d`, Track `#ff4d4d`, Range `#7fe3c0`.

**Verify:** contrast ≥4.5:1 on glass, 1600×1000 scaling to 1280×800 without clipping.

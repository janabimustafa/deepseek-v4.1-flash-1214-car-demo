# VESPER GT — Acceptance Checks (P0 = blocker)

| ID | Pri | Action → Pass condition |
|---|---|---|
| QA-01 | P0 | Open offline → `file://` loads, no network, no console errors, car visible. |
| QA-02 | P0 | Drag, wheel/pinch → orbit/zoom smooth; Reset view restores hero framing. |
| QA-03 | | Paint ×4 → Blu Abisso → Nero Eclissi → Argento Lunare → Bianco Gesso → Blu. |
| QA-04 | | Driver door, Turntable → door moves plausibly; rotation starts/stops; no clipping. |
| QA-05 | P0 | Step inside → door opens, camera reaches driver eye, cockpit interactive. |
| QA-06 | | Power, mode, lights, hazard via 3D and HTML controls → state changes, surfaces in sync. |
| QA-07 | P0 | Drive, hold W/ArrowUp → works only when powered; speed climbs, car moves, ≤250 km/h. |
| QA-08 | | Hold A/D, then S → steers smoothly; S brakes then reverses; speed and gear shown. |
| QA-09 | | Hold Horn; toggle Lights, Hazard → horn only while held, mute respected; lamps, flashers change. |
| QA-10 | | Help/About, Sound → modals readable, close via button and Escape; audio mutes/unmutes. |
| QA-11 | P0 | Step out, End drive → clean showroom return, door closed, audio/physics reset, no stuck overlays. |
| QA-12 | | Keyboard-only actions; 390×844 → all reachable, focus visible, no overflow. |

**P0s:** QA-01, QA-02, QA-05, QA-07, QA-11.

**Risks:** `file://` Three.js, audio unlock, door clipping camera, stale state after End drive.

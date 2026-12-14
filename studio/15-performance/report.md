# Agent 15 — Performance & Code Review

## Measured (headless, SwiftShader = CPU-only rasterizer)

| Metric | Value |
|---|---|
| Draw calls (frame 0) | 555 |
| Triangles | 320,238 |
| Geometries / textures | 386 / 34 |
| Scene meshes | 578 |
| Software FPS | ~1.15 (3 frames / 2616 ms) |
| Syntax check | SYNTAX_OK (all 6 modules) |

## Quality strategy

`lowFx` auto-enables for `?quality=low` or software GPUs (SwiftShader/llvmpipe). It drops pixel ratio to 0.8, disables shadow maps, thins lights and raises the dt clamp to 0.25. On top of that, `perfAdjusted` samples showroom FPS over 3.8 s and, below 26 FPS, hides the reflector and shadow caster once.

## Top 3 risks

1. **555 draw calls / 578 meshes** — high for integrated GPUs. *Mitigation:* merge static showroom meshes and batch materials.
2. **Software FPS ~1.15** — SwiftShader is CPU-only, so this is not GPU-representative; still, CI perf assertions should use draw calls/triangles, not FPS.
3. **Adaptive drop is one-shot and showroom-only** — cockpit with mirrors (if added) gets no fallback. *Mitigation:* re-arm the check per phase and cap renderer pixel ratio on resize.

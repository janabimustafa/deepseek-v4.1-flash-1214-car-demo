# 03 — Lighting, Wheels, Brakes

## Front
- **V DRL blade**, `z = -2.42`: outer tips `(±0.58, 0.575)`, inner apex `(±0.06, 0.478)`; 28 mm tall, 12 mm deep. Warm white `#FFF1DC`; `MeshStandardMaterial`, `emissive: 0xFFF1DC`, `emissiveIntensity: 3.2`, `toneMapped: false`; bloom 0.85.
- **Welcome sweep** (900 ms): 10 segments, outer tip → inner apex, 0 → 3.2 emissive, `easeInOutCubic`, 45 ms stagger.
- **Twin projectors** under blade: `(±0.735, 0.545, -2.38)`, Ø 78 mm; lens `MeshPhysicalMaterial` `transmission: 0.92, roughness: 0.05`; core emissive `#FFF6E6`, intensity 6.0. `SpotLight` 4200 K, angle 0.42 rad, penumbra 0.6, castShadow.

## Rear
- **Horizon bar**, `z = 2.41`, `y = 0.858`, `x ∈ [-0.86, 0.86]`, 20 mm tall, `#FF2A1E`, emissive 2.4. Brake **×2.2** (→ 5.3), 90 ms attack / 220 ms release. **Leaving animation** (1200 ms): 48 instanced segments collapse centre-out to `x = ±0.10`.

## Wheels
- **Vesper Turbina 22**, forged monoblock, 10 swept turbine spokes (18° sweep), concave face. Finishes: Liquid Silver `#C9CCD0` `metalness 1.0, roughness 0.22, clearcoat 1.0`; Smoked `#3A3D42` `roughness 0.30`; Champagne Brass `#B79A6B` `roughness 0.28`. Rim radius 286 mm; front 255/35 R22, rear 305/30 R22; tyre `#141416`.
- Spin: `angle += v/r·dt`; `r = 0.368` front, `0.378` rear.

## Brakes
- Carbon-ceramic: **410 mm front**, **390 mm rear**, `#4A4A4C`, `metalness 0.7, roughness 0.45`, drilled, slotted. Calipers *Rosso Vesper* `#A3161B`, `roughness 0.35, clearcoat 0.8`; **front 9 o'clock, rear 3 o'clock**; 6-piston front, 4-piston rear. Disc emissive `#FF5A1F` ramps 0 → 1.8 under braking.

## Verify
Bloom must not clip the blade; brake light reads at dusk; wheels clear arches at full lock.

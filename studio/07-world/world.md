# 07 World

## Showroom
- Walls `#17130F`; 40 m back cylinder; `FogExp2(#110E0B, 0.012)`.
- Portal halo: ring `(0, 3.2, +9.0)`, r 5.2 m, tube 0.06 m, `#FFD9A8` ×2.2; warm rim `#FFB870`; bloom 0.85.
- Floor `#0D0C0B`: rough 0.16, metal 0.35, clearcoat 1.0, contact shadow.
- Ceiling: 7 blades `#FFE2BE`, 6.4×0.18 m, 1.5 m apart, y 5.6, ×3.0.
- Bronze fins: 36 `#8A5A2B`, rough 0.32, metal 0.9, 0.12×5.6×0.40 m, 10° pitch, r 12.5 m.
- Dust: 900 sprites, 6–20 mm, `#FFE8CC`, opacity 0.35, 14 m cube, rise 0.04 m/s.
- Turntable: r 4.2 m; brass `#B08A4F` rings 4.2/3.95/3.70 m, 0.025 m, rough 0.28; 0.18 rad/s, 1.2 s.
- Hero camera `(5.4, 1.55, 6.8)` → `(0, 0.62, 0)`, FOV 32°.

## Drive
- Sky top→horizon: `#0A1630` `#16305E` `#3A5A8C` `#7C7FB0` `#E59A6B`.
- Ocean left, x<-14: `#0F2940`, rough 0.22, metal 0.2, scroll 0.6 m/s.
- Right, x>+14: cliffs `#1C1E26`, 6–14 m; 260 city lights `#FFC27A`, 300–900 m.
- Road 7.4 m (x±3.7), `#1B1C20`, rough 0.72; dashes `#E8E2D2`, 3.0/9.0 m on/off, 0.12 m wide; edges ±3.35 m, 0.10 m.
- Guardrail x +4.1, `#8C8F96`, 0.31 m beam, top y 0.74, posts every 4.0 m.
- Street lights every 36 m, alternating ±4.6 m, 8.5 m tall, `#FFD49A`, decay 2, distance 26 m.
- Recycling: 48 m segment, two copies wrap with car; ground `#121820` to ±60 m; fog `#3A4A6A`, density 0.0038.

**Performance:** instancing for fins, dashes, posts, lights, dust (≤10 draw calls); road tiles wrap at 96 m; 4 live lights; budget showroom ≤45, drive ≤70 draw calls; shadow map 1024, car/turntable casters.

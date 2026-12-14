# Agent 14 — Visual review (1440×900, low quality)

Images could not be viewed (no image input); findings come from `tests/visual-audit.mjs` and `src/styles.css`.

**Brightness (mean RGB)**
- Showroom: 64/65/68, p10 9, p50 47, p90 151, near-black 13.2%, near-white 0.9%. Top-left darkest (#0a0807–#322b21); mid-frame #4e4a–#74767b.
- Cockpit: 66/57/50 (warm), p10 0, p50 36, p90 148, near-black 23.8%; dash/footwell #37312e–#4c433b.
- Chase: 68/55/63, p10 17, p50 45, p90 127, near-black 6.1%; lower third #271d1b–#3b2826.

**Overlap / placement**
- h1 right edge 495 vs car left 529: 34px clearance. Hero container overlaps car bbox 77px, text does not. Deck (y 814–876) clears car bottom (651) by 163px.
- All six controls and screen (919–1305 × 270–536) are in view; controls sit below screen; card/HUD dock left.
- Palette coherent: ink #eee8dc, brass #c8a066/#e8cd9b, bg #070708; Cormorant Garamond, Manrope.

**Recommendations**
1. Cockpit near-black 23.8% vs 13.2% showroom: raise dash/footwell ambient fill toward ≤15%.
2. Add a faint warm floor gradient behind the hero to break the near-black top-left band.
3. Re-check hero/car clearance at 1280px; 34px is tight.

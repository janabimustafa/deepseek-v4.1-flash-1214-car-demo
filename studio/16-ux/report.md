# 16 · UX, Copy & Accessibility Review

**A11y run:** exit 0, 0 console errors.

- **Names:** 19/19 showroom and 13/13 cockpit buttons named; canvas, toolbar, dialogs labelled.
- **Touch targets:** deck 46px, mode 44px, icon buttons 44px, drive pad ≥48px. Undersized: paint swatches 32×32 (40×40 on coarse pointer), view chips 60–76×40.
- **Focus ring:** 2px solid brass, 3px offset, verified on first Tab.
- **Contrast:** ink/bg 16.5, soft/panel 8.44, muted/panel 4.86, brass/panel 12.54, primary button 8.6, faint 3.77 (decorative only).
- **Live regions:** chapter (`polite`) and toast (`status`/`polite`). Cockpit status values are not announced.
- **Reduced motion:** pass — turntable off, enter animation 0.75s, 0 CSS animations running.
- **Copy:** no exclamation marks, no typos in headings/CTAs.

**Top 3**
1. **Must-fix:** Raise swatches to 44×44 and view chips to 44px tall.
2. **Must-fix:** Add `aria-live="polite"` to `#cockpitCard .cc-status` or the relevant spans so state changes are announced.
3. **Nice-to-have:** Drop "16-agent studio" from `hero-foot` (meta, not user copy); add active mode to mode-button labels.

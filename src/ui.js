const I = {
  door: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 20V5.5L14.5 3v17"/><path d="M14.5 6.5H19V20"/><circle cx="11.4" cy="12" r=".7" fill="currentColor" stroke="none"/><path d="M3 20h18"/></svg>',
  power: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M12 3v8"/><path d="M6.4 6.6a8 8 0 1 0 11.2 0"/></svg>',
  drive: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 18c1.5-5 4-8 7-8s5.5 3 7 8"/><path d="M8.3 15.2h7.4"/><circle cx="12" cy="7" r="2.2"/><path d="M3.5 20h17"/></svg>',
  lights: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M13.5 6.2c3.4 0 5.8 2.6 5.8 5.8s-2.4 5.8-5.8 5.8c-1.5-1.6-2.2-3.5-2.2-5.8s.7-4.2 2.2-5.8z"/><path d="M9.4 8H5.6M8.2 12H4.2M9.4 16H5.6"/><path d="M19 5l1.3-1.4M19.8 12h1.7M19 19l1.3 1.4"/></svg>',
  hazard: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M12 4.2 21 19.5H3z"/><path d="M12 9.6v4.6" stroke-linecap="round"/><circle cx="12" cy="16.7" r=".85" fill="currentColor" stroke="none"/></svg>',
  horn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10.5h3.4L13 6.3v11.4l-5.6-4.2H4z"/><path d="M16 9.2c1.2 1.5 1.2 4.1 0 5.6"/><path d="M18.6 6.8c2.4 2.7 2.4 7.7 0 10.4"/></svg>',
  view: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M2.8 12s3.4-6 9.2-6 9.2 6 9.2 6-3.4 6-9.2 6S2.8 12 2.8 12z"/><circle cx="12" cy="12" r="2.6"/></svg>',
  paint: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.2c3.8 0 6.8 2.7 6.8 6.2 0 2.2-1.7 3.5-3.4 3.5h-1.5c-.9 0-1.4.6-1.4 1.3 0 .8.5 1 .5 1.9 0 1.3-1 2.2-2.4 2.2-3.6 0-6.6-3.2-6.6-7.3 0-4.4 3.6-7.8 8-7.8z"/><circle cx="8" cy="11" r="1" fill="currentColor" stroke="none"/><circle cx="11" cy="7.8" r="1" fill="currentColor" stroke="none"/><circle cx="15.2" cy="9.2" r="1" fill="currentColor" stroke="none"/></svg>',
  turntable: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 12a7.5 7.5 0 0 1 12.9-5.2"/><path d="M17.8 3.6v3.5h-3.5"/><path d="M19.5 12a7.5 7.5 0 0 1-12.9 5.2"/><path d="M6.2 20.4v-3.5h3.5"/><ellipse cx="12" cy="17" rx="3.4" ry="1.3"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h15"/><path d="M13 6l6 6-6 6"/></svg>',
  exit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12H9"/><path d="M13 6l-6 6 6 6"/><path d="M4 4v16"/></svg>',
  stop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="6" width="12" height="12" rx="2.2"/></svg>',
};

const MODE_COLORS = { Comfort: '#e7c38c', Sport: '#ff8a52', Track: '#ff5663', Range: '#84e6bb' };

function btn({ action, label, icon, cls = '', title = '', pressed = null, hold = false, style = '', badge = '' }) {
  const attrs = [
    `class="deck-btn ${cls}"`,
    `data-action="${action}"`,
    title ? `title="${title}"` : '',
    pressed !== null ? `aria-pressed="${pressed}"` : '',
    hold ? `data-hold="horn"` : '',
    style ? `style="${style}"` : '',
  ].filter(Boolean).join(' ');
  return `<button type="button" ${attrs}>${icon}${badge}<span>${label}</span></button>`;
}

export function createUI(handlers) {
  const $ = (id) => document.getElementById(id);
  const root = $('ui');
  const deck = $('deck');
  const toastEl = $('toast');
  const tooltipEl = $('tooltip');
  const hintEl = $('hint');
  const muteBtn = $('muteBtn');
  const helpModal = $('helpModal');
  const aboutModal = $('aboutModal');
  let toastTimer = null;
  let deckSig = '';
  let lastModal = null;
  let lastFocus = null;
  let mutedShown = null;
  const els = {
    hero: $('hero'), paintRail: $('paintRail'), viewRail: $('viewRail'), cockpitCard: $('cockpitCard'), hud: $('hud'),
    chapterNum: $('chapterNum'), chapterLabel: $('chapterLabel'), paintName: $('paintName'),
    ccPower: $('ccPower'), ccMode: $('ccMode'), ccLights: $('ccLights'),
    hudSpeed: $('hudSpeed'), hudGear: $('hudGear'), hudMode: $('hudMode'), hudState: $('hudState'), hudRange: $('hudRange'),
    hudBarFill: $('hudBarFill'), hudBarLabel: $('hudBarLabel'),
  };

  // Global delegated interactions
  root.addEventListener('click', (e) => {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    if (el.dataset.hold) {
      if (e.detail === 0) handlers.onAction('hornTap');
      return;
    }
    const action = el.dataset.action;
    handlers.onAction(action, el, e);
  });
  root.addEventListener('pointerover', (e) => {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    if (e.relatedTarget && el.contains(e.relatedTarget)) return;
    handlers.onHover(el.dataset.action, el);
  });
  // Touch driving pad
  const drivePad = $('drivePad');
  if (drivePad) {
    drivePad.addEventListener('pointerdown', (e) => {
      const el = e.target.closest('[data-drive]');
      if (!el) return;
      e.preventDefault();
      el.classList.add('is-on');
      try { el.setPointerCapture(e.pointerId); } catch (err) {}
      handlers.onDriveHold(el.dataset.drive, true);
    });
    const padEnd = (e) => {
      const el = e.target.closest('[data-drive]');
      if (!el) return;
      el.classList.remove('is-on');
      handlers.onDriveHold(el.dataset.drive, false);
    };
    drivePad.addEventListener('pointerup', padEnd);
    drivePad.addEventListener('pointercancel', padEnd);
    drivePad.addEventListener('lostpointercapture', padEnd);
  }

  // Press-and-hold horn in the deck
  deck.addEventListener('pointerdown', (e) => {
    const el = e.target.closest('[data-hold]');
    if (!el) return;
    e.preventDefault();
    el.classList.add('is-on');
    try { el.setPointerCapture(e.pointerId); } catch (err) {}
    handlers.onHold('horn', true);
  });
  const endHold = (e) => {
    const el = e.target.closest('[data-hold]');
    if (!el) return;
    el.classList.remove('is-on');
    handlers.onHold('horn', false);
  };
  deck.addEventListener('pointerup', endHold);
  deck.addEventListener('pointercancel', endHold);
  deck.addEventListener('lostpointercapture', endHold);

  function deckHtml(S) {
    const phase = S.phase;
    if (phase === 'entering') return `<span class="deck-btn" style="opacity:.72;pointer-events:none">${I.door}<span>Entering the cabin</span></span>`;
    if (phase === 'exiting') return `<span class="deck-btn" style="opacity:.72;pointer-events:none">${I.exit}<span>Back to the room</span></span>`;
    if (phase === 'showroom') {
      const p = S.paints[S.paintIndex];
      return [
        btn({ action: 'door', label: S.doorOpen ? 'Close door' : 'Open door', icon: I.door, cls: S.doorOpen ? 'is-on' : '', pressed: S.doorOpen, title: 'Driver door' }),
        btn({ action: 'turntable', label: S.turntable ? 'Turntable' : 'Turntable off', icon: I.turntable, cls: S.turntable ? 'is-on' : '', pressed: S.turntable, title: 'Turntable (T)' }),
        btn({ action: 'paint', label: p.name, icon: '', badge: `<span class="deck-badge" style="--swatch:${p.hex}"></span>`, title: 'Change paint' }),
        btn({ action: 'lights', label: 'Lights', icon: I.lights, cls: S.lights ? 'is-on' : '', pressed: S.lights, title: 'Lights (L)' }),
        btn({ action: 'hazard', label: 'Hazard', icon: I.hazard, cls: S.hazard ? 'is-on' : '', pressed: S.hazard, title: 'Hazard lights' }),
        '<span class="deck-sep"></span>',
        btn({ action: 'enter', label: 'Step inside', icon: I.arrow, cls: 'is-primary', title: 'Step inside (E)' }),
      ].join('');
    }
    if (phase === 'cockpit') {
      const modePicker = `<div class="deck-mode" role="group" aria-label="Drive mode">${['Comfort', 'Sport', 'Track', 'Range'].map((m) => `<button type="button" class="mode-btn ${S.mode === m ? 'is-active' : ''}" style="--mode-color:${MODE_COLORS[m]}" data-action="mode:${m}" aria-pressed="${S.mode === m}" aria-label="${m} drive mode">${m}</button>`).join('')}</div>`;
      return [
        btn({ action: 'power', label: S.power ? 'Power off' : 'Start', icon: I.power, cls: S.power ? 'is-on' : '', pressed: S.power, title: 'Start / Power off (P)' }),
        btn({ action: 'drive', label: 'Drive', icon: I.drive, cls: `is-outline ${S.power ? '' : 'is-locked'}`, title: S.power ? 'Start driving (G)' : 'Start the car first' }),
        '<span class="deck-sep"></span>',
        modePicker,
        '<span class="deck-sep"></span>',
        btn({ action: 'lights', label: 'Lights', icon: I.lights, cls: S.lights ? 'is-on' : '', pressed: S.lights, title: 'Lights (L)' }),
        btn({ action: 'hazard', label: 'Hazard', icon: I.hazard, cls: S.hazard ? 'is-on' : '', pressed: S.hazard, title: 'Hazard lights (H)' }),
        btn({ action: 'door', label: S.doorOpen ? 'Close door' : 'Open door', icon: I.door, cls: S.doorOpen ? 'is-on' : '', pressed: S.doorOpen, title: 'Driver door' }),
        '<span class="deck-sep"></span>',
        btn({ action: 'exit', label: 'Step out', icon: I.exit, cls: 'is-primary', title: 'Step out (E)' }),
      ].join('');
    }
    // driving
    const modePicker = `<div class="deck-mode" role="group" aria-label="Drive mode">${['Comfort', 'Sport', 'Track', 'Range'].map((m) => `<button type="button" class="mode-btn ${S.mode === m ? 'is-active' : ''}" style="--mode-color:${MODE_COLORS[m]}" data-action="mode:${m}" aria-pressed="${S.mode === m}" aria-label="${m} drive mode">${m}</button>`).join('')}</div>`;
    return [
      modePicker,
      '<span class="deck-sep"></span>',
      btn({ action: 'lights', label: 'Lights', icon: I.lights, cls: S.lights ? 'is-on' : '', pressed: S.lights, title: 'Lights (L)' }),
      btn({ action: 'hazard', label: 'Hazard', icon: I.hazard, cls: S.hazard ? 'is-on' : '', pressed: S.hazard, title: 'Hazard lights (H)' }),
      btn({ action: 'horn', label: 'Horn', icon: I.horn, title: 'Horn (H, hold)', hold: true }),
      btn({ action: 'view', label: S.chase ? 'Chase view' : 'Cockpit view', icon: I.view, cls: 'is-on', title: 'Switch view (V)' }),
      '<span class="deck-sep"></span>',
      btn({ action: 'endDrive', label: 'End drive', icon: I.stop, cls: 'is-primary', title: 'End drive (G)' }),
    ].join('');
  }

  function update(S) {
    document.body.dataset.phase = S.phase;
    // chapter
    const chapterMap = { showroom: ['01', 'Showroom'], entering: ['02', 'Cockpit'], exiting: ['01', 'Showroom'], cockpit: ['02', 'Cockpit'], driving: ['03', 'Driving'] };
    const [num, label] = chapterMap[S.phase] || chapterMap.showroom;
    els.chapterNum.textContent = num;
    els.chapterLabel.textContent = label;
    // paint rail
    root.querySelectorAll('.swatch').forEach((sw) => {
      const id = sw.dataset.action.split(':')[1];
      const active = id === S.paints[S.paintIndex].id;
      sw.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    els.paintName.textContent = S.paints[S.paintIndex].name;
    root.querySelectorAll('.view-chip').forEach((v) => v.classList.toggle('is-active', v.dataset.view === S.activeView));
    // mute
    if (mutedShown !== S.muted) {
      mutedShown = S.muted;
      muteBtn.setAttribute('aria-pressed', S.muted ? 'true' : 'false');
      muteBtn.setAttribute('aria-label', S.muted ? 'Sound muted. Unmute audio' : 'Sound on. Mute audio');
    }
    // cockpit card
    els.ccPower.textContent = S.power ? 'Awake' : 'Asleep';
    els.ccMode.textContent = S.mode;
    els.ccLights.textContent = S.lights ? 'Lights on' : 'Lights off';
    // deck
    const sig = [S.phase, S.power, S.mode, S.lights, S.hazard, S.doorOpen, S.chase, S.paintIndex, S.turntable, S.paints[S.paintIndex].name].join('|');
    if (sig !== deckSig) {
      deckSig = sig;
      const activeEl = document.activeElement;
      const activeAction = activeEl && deck.contains(activeEl) ? activeEl.dataset.action : null;
      deck.innerHTML = deckHtml(S);
      deck.setAttribute('aria-busy', S.phase === 'entering' || S.phase === 'exiting' ? 'true' : 'false');
      if (activeAction) {
        const next = deck.querySelector(`[data-action="${activeAction}"]`);
        if (next) { try { next.focus({ preventScroll: true }); } catch (e) {} }
      }
    }
    // hint
    let hint = '';
    if (S.phase === 'cockpit') hint = 'Drag to look · Click a bronze switch · E to step out';
    else if (S.phase === 'driving') hint = '';
    if (hint) {
      hintEl.style.display = '';
      if (hintEl.textContent !== hint) hintEl.textContent = hint;
    } else {
      hintEl.style.display = 'none';
      hintEl.textContent = '';
    }
    // modal
    const modalEl = S.modal === 'help' ? helpModal : S.modal === 'about' ? aboutModal : null;
    if (S.modal !== lastModal) {
      if (lastModal || S.modal) {
        if (S.modal) lastFocus = document.activeElement;
      }
      helpModal.hidden = S.modal !== 'help';
      aboutModal.hidden = S.modal !== 'about';
      lastModal = S.modal;
      if (modalEl) {
        const target = modalEl.querySelector('.modal-close');
        setTimeout(() => { if (target) target.focus(); }, 40);
      } else if (lastFocus && typeof lastFocus.focus === 'function' && document.contains(lastFocus)) {
        try { lastFocus.focus({ preventScroll: true }); } catch (e) {}
      }
    }
  }

  function updateDriving(d) {
    els.hudSpeed.textContent = String(d.speed == null ? 0 : d.speed);
    els.hudGear.textContent = d.gear || 'P';
    els.hudMode.textContent = (d.mode || 'Comfort').toUpperCase();
    els.hudState.textContent = d.state || 'Driving';
    els.hudRange.textContent = d.range || '';
    const accent = MODE_COLORS[d.mode] || MODE_COLORS.Comfort;
    els.hudMode.style.color = accent;
    els.hudBarFill.style.width = `${Math.round((d.bar ?? 0) * 100)}%`;
    els.hudBarFill.style.background = d.barKind === 'regen' ? '#7fe3b4' : accent;
    els.hudBarLabel.textContent = d.barLabel || 'READY';
    const gearColor = accent;
    els.hudGear.style.color = gearColor;
  }

  function toast(text, ms = 1900) {
    if (!text) return;
    toastEl.textContent = text;
    toastEl.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-on'), ms);
  }

  function tooltip(text, x, y) {
    if (!text) {
      tooltipEl.classList.remove('is-on');
      return;
    }
    tooltipEl.textContent = text;
    const pad = 16;
    const w = tooltipEl.offsetWidth || 120;
    const h = tooltipEl.offsetHeight || 30;
    const tx = Math.min(window.innerWidth - w - pad, x + 16);
    const ty = Math.min(window.innerHeight - h - pad, y + 18);
    tooltipEl.style.left = `${Math.max(pad, tx)}px`;
    tooltipEl.style.top = `${Math.max(pad, ty)}px`;
    tooltipEl.classList.add('is-on');
  }

  function showError(message) {
    const box = $('webglError');
    $('webglErrorText').textContent = message || $('webglErrorText').textContent;
    box.hidden = false;
  }

  function setBoot(statusText, pct, done = false) {
    const st = $('boot-status');
    const pr = $('boot-progress');
    const boot = $('boot');
    if (statusText && st) st.textContent = statusText;
    if (pct != null && pr) pr.style.width = `${pct}%`;
    if (done && boot) boot.classList.add('is-done');
  }

  return { update, updateDriving, toast, tooltip, showError, setBoot, root, deck };
}

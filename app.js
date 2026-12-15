import { TIMELINE_ENTRIES, SEVEN_WEEKS } from './data.js';

const { gsap } = window;
gsap.config({ force3D: true, nullTargetWarn: false });

const params = new URLSearchParams(window.location.search);
const isScreenshotMode = params.get('screenshot') === '1';
const queryP = params.has('p') ? clamp01(parseFloat(params.get('p'))) : null;
const queryReduced = params.get('reducedMotion') === '1';
const prefersReducedMedia = window.matchMedia('(prefers-reduced-motion: reduce)');
const finePointerMedia = window.matchMedia('(hover: hover) and (pointer: fine)');

const loader = document.getElementById('stage-loader');
const cornerChrome = document.getElementById('corner-chrome');
const brandHomeBtn = document.getElementById('brand-home');
const stageFrame = document.getElementById('stage-frame');
const exploreStoryBtn = document.getElementById('explore-story');
const storyProgress = document.getElementById('story-progress');

const easeOut = gsap.parseEase('power3.out');
const easeSmooth = gsap.parseEase('sine.inOut');
const easeDoor = gsap.parseEase('power2.inOut');

const els = {
  scenes: {
    1: document.getElementById('scene-1'),
    2: document.getElementById('scene-2'),
    3: document.getElementById('scene-3'),
    4: document.getElementById('scene-4'),
    5: document.getElementById('scene-5'),
    6: document.getElementById('scene-6'),
  },
  s1: {
    scene: document.getElementById('s1-scene'),
    title: document.getElementById('s1-cover-title'),
    mid: document.getElementById('s1-mid'),
    near: document.getElementById('s1-near'),
  },
  s2: {
    scene: document.getElementById('s2-scene'),
    mid: document.getElementById('s2-mid'),
    near: document.getElementById('s2-near'),
    copy: document.getElementById('s2-copy'),
  },
  s3: {
    scene: document.getElementById('s3-scene'),
    mid: document.getElementById('s3-mid'),
    near: document.getElementById('s3-near'),
    copy: document.getElementById('s3-copy'),
  },
  s4: {
    scene: document.getElementById('s4-scene'),
    mid: document.getElementById('s4-mid'),
    near: document.getElementById('s4-near'),
    copy: document.getElementById('s4-copy'),
  },
  s5: {
    scene: document.getElementById('s5-scene'),
    mid: document.getElementById('s5-mid'),
    near: document.getElementById('s5-near'),
    copy: document.getElementById('s5-copy'),
  },
  s6: {
    scene: document.getElementById('s6-scene'),
    mid: document.getElementById('s6-mid'),
    near: document.getElementById('s6-near'),
    copy: document.getElementById('s6-copy'),
  },
  wipes: {
    w1: document.getElementById('w1-pillar'),
    w2: document.getElementById('w2-torana'),
    w3: document.getElementById('w3-beam'),
    w4L: document.getElementById('w4-door-left'),
    w4R: document.getElementById('w4-door-right'),
  },
};

// Cache geometry so scrolling only updates animation properties.
let cachedVw = window.innerWidth;
let cachedVh = window.innerHeight;
let cachedStageW = stageFrame.clientWidth || cachedVw;
let cachedStageH = stageFrame.clientHeight || cachedVh;
let cachedMaxScroll = Math.max(1, document.documentElement.scrollHeight - cachedVh);
let currentP = queryP ?? 0;

function refreshMetrics() {
  cachedVw = window.innerWidth;
  cachedVh = window.innerHeight;
  cachedStageW = stageFrame.clientWidth || cachedVw;
  cachedStageH = stageFrame.clientHeight || cachedVh;
  cachedMaxScroll = Math.max(1, document.documentElement.scrollHeight - cachedVh);
}

function clamp01(v) {
  return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0;
}

function invLerp(a, b, v) {
  return clamp01((v - a) / (b - a));
}

function lerp(a, b, t) {
  return a + (b - a) * clamp01(t);
}

function isMotionReduced() {
  return queryReduced || prefersReducedMedia.matches;
}

function setVisible(el, show) {
  const target = show ? 'visible' : 'hidden';
  if (el.style.visibility !== target) {
    el.style.visibility = target;
    el.style.willChange = show ? 'transform' : 'auto';
  }
}

function setCopyState(el, opacity, tyPx = 0, interactive = false) {
  if (opacity <= 0.004) {
    setVisible(el, false);
    el.style.opacity = '0';
    el.classList.remove('is-interactive');
    el.inert = true;
    return;
  }
  setVisible(el, true);
  el.style.opacity = opacity.toFixed(4);
  if (el.classList.contains('pocket-finale')) {
    el.style.transform = `translate3d(-50%, ${tyPx.toFixed(2)}px, 0)`;
  } else {
    el.style.transform = `translate3d(0, ${tyPx.toFixed(2)}px, 0)`;
  }
  const canInteract = interactive && opacity > 0.65;
  el.classList.toggle('is-interactive', canInteract);
  el.inert = interactive && !canInteract;
}

function setChapterCopy(el, enter, leave, reduced) {
  const opacity = reduced ? 1 : easeSmooth(Math.min(enter, leave));
  setCopyState(el, opacity, reduced ? 0 : (1 - easeOut(enter)) * 12);
}

// Responsive mobile horizontal focal offsets per scene (< 768px)
function computeMobileStagePanPct(p, reduced) {
  if (cachedVw >= 768) return 0;
  if (reduced) {
    if (p <= 0.16) return -12;
    if (p <= 0.36) return -15;
    if (p <= 0.56) return 16;
    if (p <= 0.76) return -16;
    if (p <= 0.92) return 15;
    return 5;
  }
  if (p < 0.125) return -12;
  if (p < 0.20) return lerp(-12, -15, easeSmooth(invLerp(0.125, 0.20, p)));
  if (p < 0.305) return -15;
  if (p < 0.398) return lerp(-15, 16, easeSmooth(invLerp(0.305, 0.398, p)));
  if (p < 0.522) return 16;
  if (p < 0.602) return lerp(16, -16, easeSmooth(invLerp(0.522, 0.602, p)));
  if (p < 0.722) return -16;
  if (p < 0.802) return lerp(-16, 15, easeSmooth(invLerp(0.722, 0.802, p)));
  if (p < 0.896) return 15;
  if (p < 0.946) return lerp(15, 5, easeSmooth(invLerp(0.896, 0.946, p)));
  return 5;
}

// Decoupled GSAP quickTo optical cursor parallax (separate .cursor-plane wrappers)
const pointer = { nx: 0, ny: 0 };

function createCursorGroup(sceneId) {
  const sc = document.getElementById(`c${sceneId}-scene`);
  const md = document.getElementById(`c${sceneId}-mid`);
  const nr = document.getElementById(`c${sceneId}-near`);
  const titleEl = sceneId === 1 ? document.getElementById('c1-title') : null;
  return {
    active: false,
    sceneEl: sc,
    midEl: md,
    nearEl: nr,
    titleEl,
    sx: gsap.quickTo(sc, 'x', { duration: 1.25, ease: 'power3.out' }),
    sy: gsap.quickTo(sc, 'y', { duration: 1.25, ease: 'power3.out' }),
    mx: gsap.quickTo(md, 'x', { duration: 0.92, ease: 'power3.out' }),
    my: gsap.quickTo(md, 'y', { duration: 0.92, ease: 'power3.out' }),
    nx: gsap.quickTo(nr, 'x', { duration: 0.72, ease: 'power3.out' }),
    ny: gsap.quickTo(nr, 'y', { duration: 0.72, ease: 'power3.out' }),
    tx: titleEl ? gsap.quickTo(titleEl, 'x', { duration: 1.0, ease: 'power3.out' }) : null,
    ty: titleEl ? gsap.quickTo(titleEl, 'y', { duration: 1.0, ease: 'power3.out' }) : null,
  };
}

const cursorGroups = {
  1: createCursorGroup(1),
  2: createCursorGroup(2),
  3: createCursorGroup(3),
  4: createCursorGroup(4),
  5: createCursorGroup(5),
  6: createCursorGroup(6),
};

function syncCursorGroup(group, immediate = false) {
  const active = !isMotionReduced() && !isScreenshotMode && finePointerMedia.matches;
  const px = active ? pointer.nx : 0;
  const py = active ? pointer.ny : 0;
  const sxVal = -px * 7;
  const syVal = -py * 4.5;
  const mxVal = px * 14;
  const myVal = py * 9;
  const nxVal = -px * 24;
  const nyVal = -py * 14;
  const txVal = px * 5;
  const tyVal = py * 3.5;

  if (immediate) {
    gsap.set(group.sceneEl, { x: sxVal, y: syVal });
    gsap.set(group.midEl, { x: mxVal, y: myVal });
    gsap.set(group.nearEl, { x: nxVal, y: nyVal });
    if (group.titleEl) gsap.set(group.titleEl, { x: txVal, y: tyVal });
    return;
  }

  group.sx(sxVal);
  group.sy(syVal);
  group.mx(mxVal);
  group.my(myVal);
  group.nx(nxVal);
  group.ny(nyVal);
  if (group.tx && group.ty) {
    group.tx(txVal);
    group.ty(tyVal);
  }
}

function updateActiveCursorPlanes() {
  for (let i = 1; i <= 6; i += 1) {
    const g = cursorGroups[i];
    if (g.active) syncCursorGroup(g, false);
  }
}

function setSceneVisibility(id, visible) {
  setVisible(els.scenes[id], visible);
  const g = cursorGroups[id];
  if (visible && !g.active) {
    g.active = true;
    const wc = (!isMotionReduced() && !isScreenshotMode && finePointerMedia.matches) ? 'transform' : 'auto';
    g.sceneEl.style.willChange = wc;
    g.midEl.style.willChange = wc;
    g.nearEl.style.willChange = wc;
    if (g.titleEl) g.titleEl.style.willChange = wc;
    syncCursorGroup(g, true);
  } else if (!visible && g.active) {
    g.active = false;
    g.sceneEl.style.willChange = 'auto';
    g.midEl.style.willChange = 'auto';
    g.nearEl.style.willChange = 'auto';
    if (g.titleEl) g.titleEl.style.willChange = 'auto';
  }
}

function applyScrollScene(p) {
  currentP = clamp01(p);
  const reduced = isMotionReduced();
  const isMobile = cachedVw < 768;

  // Keep the CSS centering independent of animation transform parsing.
  // Limit the mobile pan to the overscan available around the viewport.
  const requestedPan = computeMobileStagePanPct(currentP, reduced);
  const panLimit = Math.max(0, (1 - cachedVw / cachedStageW) * 50 - 3);
  const panX = Math.max(-panLimit, Math.min(panLimit, requestedPan));
  stageFrame.style.setProperty('--stage-pan', `${panX}%`);

  const showChrome = !isScreenshotMode || currentP >= 0.055;
  cornerChrome.classList.toggle('is-visible', showChrome);
  cornerChrome.inert = !showChrome;
  brandHomeBtn.classList.toggle('is-cover', currentP <= 0.005);

  const showExplore = !isScreenshotMode && currentP < 0.045;
  exploreStoryBtn.classList.toggle('is-visible', showExplore);
  exploreStoryBtn.inert = !showExplore;
  if (!isScreenshotMode) storyProgress.style.transform = `scaleX(${currentP})`;

  const lightActions = currentP < 0.135 || currentP >= 0.908;
  cornerChrome.classList.toggle('is-light-ui', lightActions);

  const lightWordmark = isMobile
    ? (currentP < 0.135 || currentP >= 0.908)
    : (currentP < 0.190 || (currentP >= 0.398 && currentP <= 0.590) || currentP >= 0.732);
  brandHomeBtn.classList.toggle('is-light-wordmark', lightWordmark);

  // ---------------- SCENE 1: COVER (0.00 - 0.20) ----------------
  const s1Active = reduced ? currentP <= 0.16 : currentP <= 0.202;
  setSceneVisibility(1, s1Active);
  if (s1Active) {
    const t = invLerp(0.00, 0.155, currentP);
    const move = reduced ? 0 : easeSmooth(t);
    gsap.set(els.s1.scene, { scale: 1.02 + move * 0.05 });

    const titleFade = reduced ? 1 : 1 - easeSmooth(invLerp(0.082, 0.142, currentP));
    const titleDrift = reduced ? 0 : -easeSmooth(invLerp(0.045, 0.142, currentP)) * 20;
    els.s1.title.style.opacity = titleFade.toFixed(4);
    const mobileCenter = isMobile ? '-50%' : '0px';
    const mobileCenterOffset = isMobile ? -panX * 0.01 * cachedStageW : 0;
    els.s1.title.style.transform = `translate3d(calc(${mobileCenter} + ${mobileCenterOffset.toFixed(2)}px), ${titleDrift.toFixed(2)}px, 0)`;

    const midTx = -1.5 - move * 2.5;
    const midTy = move * 3.0;
    gsap.set(els.s1.mid, {
      transformOrigin: '48% 100%',
      x: midTx * 0.01 * cachedStageW,
      y: midTy * 0.01 * cachedStageH,
      scale: 1.18,
    });

    const nearTx = -6.0 - move * 11;
    const nearTy = -move * 6;
    gsap.set(els.s1.near, {
      x: nearTx * 0.01 * cachedStageW,
      y: nearTy * 0.01 * cachedStageH,
      scale: 1.02 + move * 0.08,
    });
  }

  // ---------------- WIPE 1: SANDSTONE PILLAR (0.125 - 0.200) ----------------
  const w1Active = !reduced && currentP >= 0.125 && currentP <= 0.200;
  setVisible(els.wipes.w1, w1Active);
  let s2ClipLeft = 0;
  if (w1Active) {
    const wt = easeSmooth(invLerp(0.125, 0.200, currentP));
    const txPct = 68 - wt * 136;
    gsap.set(els.wipes.w1, { xPercent: txPct, yPercent: 0, scale: 1.04 });
    s2ClipLeft = clamp01(0.5 + txPct / 100) * 100;
  }

  // ---------------- SCENE 2: SUJATA & NIRANJANA (0.125 - 0.400) ----------------
  const s2Active = reduced ? (currentP > 0.16 && currentP <= 0.36) : (currentP >= 0.125 && currentP <= 0.400);
  setSceneVisibility(2, s2Active);
  if (s2Active) {
    els.scenes[2].style.clipPath = w1Active ? `inset(0 0 0 ${s2ClipLeft.toFixed(2)}%)` : 'none';
    const t = invLerp(0.200, 0.315, currentP);
    const move = reduced ? 0 : t;
    gsap.set(els.s2.scene, { x: -move * 0.022 * cachedStageW, y: 0, scale: 1.03 + move * 0.05 });
    gsap.set(els.s2.mid, { x: move * 0.045 * cachedStageW, y: move * 0.032 * cachedStageH });
    gsap.set(els.s2.near, { x: move * 0.105 * cachedStageW, y: move * 0.05 * cachedStageH });

    const cIn = invLerp(0.200, 0.218, currentP);
    const cOut = 1 - invLerp(0.288, 0.308, currentP);
    setChapterCopy(els.s2.copy, cIn, cOut, reduced);
  } else {
    setCopyState(els.s2.copy, 0);
  }

  // ---------------- WIPE 2: TORANA COURTYARD GATEWAY ZOOM (0.305 - 0.398) ----------------
  const w2Active = !reduced && currentP >= 0.305 && currentP <= 0.398;
  setVisible(els.wipes.w2, w2Active);
  let s3Clip = 'none';
  let s3Opacity = 1;
  if (w2Active) {
    const enterOp = easeSmooth(invLerp(0.305, 0.328, currentP));
    const exitOp = 1 - easeSmooth(invLerp(0.376, 0.398, currentP));
    const zoomT = easeDoor(invLerp(0.328, 0.398, currentP));
    const scale = 1.0 + zoomT * 1.48;
    els.wipes.w2.style.opacity = (enterOp * exitOp).toFixed(4);
    gsap.set(els.wipes.w2, { scale });

    s3Opacity = easeSmooth(invLerp(0.314, 0.346, currentP));
    const halfW = 28 * scale;
    const topOff = Math.max(0, 50 - 33 * scale);
    const botOff = Math.max(0, 50 - 38 * scale);
    const sideOff = Math.max(0, 50 - halfW);
    s3Clip = `inset(${topOff.toFixed(2)}% ${sideOff.toFixed(2)}% ${botOff.toFixed(2)}% ${sideOff.toFixed(2)}%)`;
  }

  // ---------------- SCENE 3: VAJRASANA & BODHI TREE (0.314 - 0.604) ----------------
  const s3Active = reduced ? (currentP > 0.36 && currentP <= 0.56) : (currentP >= 0.314 && currentP <= 0.604);
  setSceneVisibility(3, s3Active);
  if (s3Active) {
    els.scenes[3].style.clipPath = w2Active ? s3Clip : 'none';
    els.scenes[3].style.opacity = w2Active ? s3Opacity.toFixed(4) : '1';
    const t = invLerp(0.398, 0.522, currentP);
    const move = reduced ? 0 : t;
    gsap.set(els.s3.scene, { x: move * 0.018 * cachedStageW, y: 0, scale: 1.03 + move * 0.05 });
    gsap.set(els.s3.mid, { x: move * 0.045 * cachedStageW, y: move * 0.03 * cachedStageH });
    gsap.set(els.s3.near, { x: -move * 0.11 * cachedStageW, y: -move * 0.06 * cachedStageH });

    const cIn = invLerp(0.398, 0.418, currentP);
    const cOut = 1 - invLerp(0.505, 0.526, currentP);
    setChapterCopy(els.s3.copy, cIn, cOut, reduced);
  } else {
    setCopyState(els.s3.copy, 0);
  }

  // ---------------- WIPE 3: HORIZONTAL GUPTA LINTEL (0.522 - 0.602) ----------------
  const w3Active = !reduced && currentP >= 0.522 && currentP <= 0.602;
  setVisible(els.wipes.w3, w3Active);
  let s4ClipTop = 0;
  if (w3Active) {
    const wt = easeSmooth(invLerp(0.522, 0.602, currentP));
    const tyPct = 74 - wt * 148;
    gsap.set(els.wipes.w3, { xPercent: 0, yPercent: tyPct, scale: 1.04 });
    s4ClipTop = clamp01(0.5 + tyPct / 100) * 100;
  }

  // ---------------- SCENE 4: STONE WITNESS (0.522 - 0.764) ----------------
  const s4Active = reduced ? (currentP > 0.56 && currentP <= 0.76) : (currentP >= 0.522 && currentP <= 0.764);
  setSceneVisibility(4, s4Active);
  if (s4Active) {
    els.scenes[4].style.clipPath = w3Active ? `inset(${s4ClipTop.toFixed(2)}% 0 0 0)` : 'none';
    const t = invLerp(0.602, 0.722, currentP);
    const move = reduced ? 0 : t;
    gsap.set(els.s4.scene, { x: 0, y: -move * 0.022 * cachedStageH, scale: 1.04 + move * 0.05 });
    gsap.set(els.s4.mid, { x: -0.045 * cachedStageW + move * 0.036 * cachedStageW, y: move * 0.028 * cachedStageH });
    gsap.set(els.s4.near, { x: move * 0.095 * cachedStageW, y: 0 });

    const cIn = invLerp(0.602, 0.622, currentP);
    const cOut = 1 - invLerp(0.704, 0.725, currentP);
    setChapterCopy(els.s4.copy, cIn, cOut, reduced);
  } else {
    setCopyState(els.s4.copy, 0);
  }

  // ---------------- WIPE 4: SYMMETRICAL MONASTERY TIMBER DOORS (0.722 - 0.802) ----------------
  const w4Active = !reduced && currentP >= 0.722 && currentP <= 0.802;
  setVisible(els.wipes.w4L, w4Active);
  setVisible(els.wipes.w4R, w4Active);
  if (w4Active) {
    const shiftPct = currentP <= 0.758
      ? (1 - easeSmooth(invLerp(0.722, 0.758, currentP))) * 54
      : easeSmooth(invLerp(0.758, 0.802, currentP)) * 56;
    gsap.set(els.wipes.w4L, { xPercent: -shiftPct });
    gsap.set(els.wipes.w4R, { xPercent: shiftPct });
  }

  // ---------------- SCENE 5: LIVING SANGHA (0.758 - 0.946) ----------------
  const s5Active = reduced ? (currentP > 0.76 && currentP <= 0.92) : (currentP >= 0.758 && currentP <= 0.946);
  setSceneVisibility(5, s5Active);
  if (s5Active) {
    const t = invLerp(0.802, 0.896, currentP);
    const tiltOut = reduced ? 0 : easeSmooth(invLerp(0.896, 0.946, currentP));
    const move = reduced ? 0 : t;
    gsap.set(els.s5.scene, { x: 0, y: -tiltOut * 0.08 * cachedStageH, scale: 1.03 + move * 0.05 });
    gsap.set(els.s5.mid, { x: move * 0.042 * cachedStageW, y: move * 0.03 * cachedStageH - tiltOut * 0.12 * cachedStageH });
    gsap.set(els.s5.near, {
      transformOrigin: '0% 0%',
      x: 0.036 * cachedStageW - move * 0.032 * cachedStageW,
      y: -move * 0.04 * cachedStageH - tiltOut * 0.18 * cachedStageH,
      scale: 1.08,
    });

    const cIn = invLerp(0.802, 0.820, currentP);
    const cOut = 1 - invLerp(0.882, 0.901, currentP);
    setChapterCopy(els.s5.copy, cIn, cOut, reduced);
  } else {
    setCopyState(els.s5.copy, 0);
  }

  // ---------------- SCENE 6: FINALE AT MUCALINDA (0.896 - 1.00) ----------------
  const s6Active = reduced ? currentP > 0.92 : currentP >= 0.896;
  setSceneVisibility(6, s6Active);
  if (s6Active) {
    const tiltIn = reduced ? 1 : easeSmooth(invLerp(0.896, 0.946, currentP));
    if (!reduced && currentP < 0.946) {
      const edgePct = lerp(112, -24, tiltIn);
      const grad = `linear-gradient(to bottom, transparent ${(edgePct - 12).toFixed(1)}%, #000 ${(edgePct + 24).toFixed(1)}%)`;
      els.scenes[6].style.maskImage = grad;
      els.scenes[6].style.webkitMaskImage = grad;
      els.scenes[6].style.opacity = easeSmooth(invLerp(0.896, 0.924, currentP)).toFixed(4);
    } else {
      els.scenes[6].style.maskImage = 'none';
      els.scenes[6].style.webkitMaskImage = 'none';
      els.scenes[6].style.opacity = '1';
    }

    const t = invLerp(0.946, 1.0, currentP);
    const move = reduced ? 0 : t;
    gsap.set(els.s6.scene, { x: 0, y: (1 - tiltIn) * 32, scale: 1.02 + move * 0.04 });
    gsap.set(els.s6.mid, { x: move * 0.036 * cachedStageW, y: move * 0.022 * cachedStageH });
    gsap.set(els.s6.near, { x: -move * 0.08 * cachedStageW, y: move * 0.04 * cachedStageH });

    const cIn = reduced ? 1 : invLerp(0.946, 0.968, currentP);
    setCopyState(els.s6.copy, easeSmooth(cIn), reduced ? 0 : (1 - easeOut(cIn)) * 12, true);
  } else {
    setCopyState(els.s6.copy, 0);
  }
}

function getDirectScrollProgress() {
  if (queryP !== null) return queryP;
  return clamp01(window.scrollY / cachedMaxScroll);
}

// Smooth pointer tracking -> GSAP quickTo (no layout reads, runs independently of scroll)
window.addEventListener('pointermove', (e) => {
  if (isMotionReduced() || isScreenshotMode || !finePointerMedia.matches) return;
  pointer.nx = (e.clientX / cachedVw - 0.5) * 2;
  pointer.ny = (e.clientY / cachedVh - 0.5) * 2;
  updateActiveCursorPlanes();
}, { passive: true });

document.addEventListener('mouseleave', () => {
  pointer.nx = 0;
  pointer.ny = 0;
  updateActiveCursorPlanes();
});

// Modals, Archive Grid, Timeline, Seven Weeks & Lightbox Navigation
const archiveModal = document.getElementById('modal-archive');
const visitModal = document.getElementById('modal-visit');

function animateStaggerItems(container, selector) {
  if (isMotionReduced() || isScreenshotMode) return;
  const items = Array.from(container.querySelectorAll(selector)).slice(0, 8);
  if (!items.length) return;
  gsap.fromTo(
    items,
    { opacity: 0, y: 12 },
    { opacity: 1, y: 0, duration: 0.28, stagger: 0.03, ease: 'power3.out', clearProps: 'transform,opacity', overwrite: true },
  );
}

function buildModalContent() {
  const timelineEl = document.getElementById('timeline-list');
  TIMELINE_ENTRIES.forEach((row) => {
    const article = document.createElement('article');
    article.className = 'timeline-item';
    article.innerHTML = `
      <div class="timeline-era">${row.era}</div>
      <h3>${row.title}</h3>
      <p>${row.detail}</p>
    `;
    timelineEl.appendChild(article);
  });

  const weeksEl = document.getElementById('weeks-list');
  SEVEN_WEEKS.forEach((wk) => {
    const article = document.createElement('article');
    article.className = 'week-item';
    article.innerHTML = `
      <div class="week-loc">${wk.location}</div>
      <h3>${wk.spot}</h3>
      <p>${wk.summary}</p>
    `;
    weeksEl.appendChild(article);
  });
}

let storyScrollTween = null;

function cancelStoryScroll() {
  if (storyScrollTween) {
    storyScrollTween.kill();
    storyScrollTween = null;
  }
  window.removeEventListener('wheel', cancelStoryScroll);
  window.removeEventListener('pointerdown', cancelStoryScroll);
  window.removeEventListener('keydown', onStoryScrollKey);
}

function onStoryScrollKey(e) {
  if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', ' ', 'Home', 'End', 'Tab', 'Escape'].includes(e.key)) {
    cancelStoryScroll();
  }
}

function goToStoryProgress(progress, focusTarget) {
  if (isScreenshotMode || queryP !== null) return;
  cancelStoryScroll();
  const top = Math.round(progress * cachedMaxScroll);
  const finish = () => {
    cancelStoryScroll();
    applyScrollScene(getDirectScrollProgress());
    focusTarget.focus({ preventScroll: true });
  };
  if (isMotionReduced() || Math.abs(top - window.scrollY) < 2) {
    window.scrollTo(0, top);
    finish();
    return;
  }

  const scrollObj = { y: window.scrollY };
  window.addEventListener('wheel', cancelStoryScroll, { passive: true, once: true });
  window.addEventListener('pointerdown', cancelStoryScroll, { passive: true, once: true });
  window.addEventListener('keydown', onStoryScrollKey);
  storyScrollTween = gsap.to(scrollObj, {
    y: top,
    duration: 0.42 + Math.abs(top - window.scrollY) / cachedMaxScroll * 0.43,
    ease: 'power2.inOut',
    onUpdate: () => window.scrollTo(0, scrollObj.y),
    onComplete: finish,
  });
}

brandHomeBtn.addEventListener('click', () => goToStoryProgress(0, exploreStoryBtn));
exploreStoryBtn.addEventListener('click', () => {
  goToStoryProgress(isMotionReduced() ? 0.20 : 0.23, els.s2.copy.querySelector('h2'));
});

[document.getElementById('open-archive-top'), document.getElementById('open-archive-finale')].forEach((btn) => {
  btn.addEventListener('click', () => {
    archiveModal.showModal();
    const activePanel = archiveModal.querySelector('.tab-panel.is-active');
    if (activePanel) animateStaggerItems(activePanel, '.archive-card, .timeline-item, .week-item');
  });
});

[document.getElementById('open-visit-top'), document.getElementById('open-visit-finale')].forEach((btn) => {
  btn.addEventListener('click', () => {
    visitModal.showModal();
    animateStaggerItems(visitModal, '.visit-card');
  });
});

document.querySelectorAll('[data-close-dialog]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const dlg = btn.closest('dialog');
    if (dlg) dlg.close();
  });
});

[archiveModal, visitModal].forEach((dlg) => {
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg) dlg.close();
  });
});

// Accessible tablist with ArrowLeft / ArrowRight + GSAP staggered reveals
const tabButtons = Array.from(document.querySelectorAll('.tab-btn'));

function activateTab(btn, focusBtn = false) {
  const targetId = btn.getAttribute('data-tab');
  tabButtons.forEach((b) => {
    const active = b === btn;
    b.classList.toggle('is-active', active);
    b.setAttribute('aria-selected', String(active));
    b.tabIndex = active ? 0 : -1;
  });
  document.querySelectorAll('.tab-panel').forEach((panel) => {
    const show = panel.id === targetId;
    panel.hidden = !show;
    panel.classList.toggle('is-active', show);
    if (show && !focusBtn) animateStaggerItems(panel, '.archive-card, .timeline-item, .week-item');
  });
  if (focusBtn) btn.focus();
}

tabButtons.forEach((btn, idx) => {
  btn.addEventListener('click', () => activateTab(btn));
  btn.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      activateTab(tabButtons[(idx + 1) % tabButtons.length], true);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      activateTab(tabButtons[(idx - 1 + tabButtons.length) % tabButtons.length], true);
    }
  });
});

function getActiveImageElementsForBoot(pVal) {
  if (pVal < 0.125) return [els.s1.scene, els.s1.mid, els.s1.near];
  if (pVal < 0.200) return [els.s1.scene, els.wipes.w1, els.s2.scene, els.s2.mid, els.s2.near];
  if (pVal < 0.305) return [els.s2.scene, els.s2.mid, els.s2.near];
  if (pVal < 0.398) return [els.s2.scene, els.wipes.w2, els.s3.scene, els.s3.mid, els.s3.near];
  if (pVal < 0.522) return [els.s3.scene, els.s3.mid, els.s3.near];
  if (pVal < 0.602) return [els.s3.scene, els.wipes.w3, els.s4.scene, els.s4.mid, els.s4.near];
  if (pVal < 0.722) return [els.s4.scene, els.s4.mid, els.s4.near];
  if (pVal < 0.802) return [els.wipes.w4L, els.wipes.w4R, els.s5.scene];
  if (pVal < 0.896) return [els.s5.scene, els.s5.mid, els.s5.near];
  return [els.s5.scene, els.s6.scene, els.s6.mid, els.s6.near];
}

function waitForImage(img, timeoutMs = 6000) {
  if (img.complete && img.naturalWidth > 0) return Promise.resolve();
  return new Promise((resolve) => {
    const done = () => {
      clearTimeout(timer);
      img.removeEventListener('load', done);
      img.removeEventListener('error', done);
      resolve();
    };
    const timer = setTimeout(done, timeoutMs);
    img.addEventListener('load', done, { once: true });
    img.addEventListener('error', done, { once: true });
  });
}

let scrollFrame = 0;
let lastScrollFrame = 0;

function updateScrollScene(now) {
  scrollFrame = 0;
  const target = getDirectScrollProgress();
  const remaining = target - currentP;
  // Explicit jumps are already eased. For native input, smooth only the
  // artwork, with the same response time at different display refresh rates.
  if (storyScrollTween || isMotionReduced() || Math.abs(remaining) * cachedMaxScroll <= 2) {
    if (remaining !== 0) applyScrollScene(target);
    lastScrollFrame = 0;
    return;
  }

  const elapsed = lastScrollFrame ? Math.min(now - lastScrollFrame, 50) : 16.7;
  lastScrollFrame = now;
  const timeConstant = finePointerMedia.matches ? 48 : 32;
  applyScrollScene(currentP + remaining * (1 - Math.exp(-elapsed / timeConstant)));
  scrollFrame = requestAnimationFrame(updateScrollScene);
}

window.addEventListener('scroll', () => {
  if (!isScreenshotMode && queryP === null && !scrollFrame) {
    scrollFrame = requestAnimationFrame(updateScrollScene);
  }
}, { passive: true });

window.addEventListener('resize', () => {
  cancelStoryScroll();
  refreshMetrics();
  applyScrollScene(getDirectScrollProgress());
}, { passive: true });

prefersReducedMedia.addEventListener('change', () => {
  cancelStoryScroll();
  const progress = getDirectScrollProgress();
  document.documentElement.classList.toggle('reduce-motion', isMotionReduced());
  refreshMetrics();
  if (!isScreenshotMode && queryP === null) window.scrollTo(0, Math.round(progress * cachedMaxScroll));
  applyScrollScene(getDirectScrollProgress());
  updateActiveCursorPlanes();
});

async function boot() {
  buildModalContent();
  document.documentElement.classList.toggle('reduce-motion', isMotionReduced());
  refreshMetrics();
  if (isScreenshotMode) {
    loader.style.display = 'none';
  }
  const initialP = getDirectScrollProgress();
  applyScrollScene(initialP);

  const bootImgs = getActiveImageElementsForBoot(initialP);
  await Promise.all([...bootImgs.map((img) => waitForImage(img)), document.fonts.ready]);

  refreshMetrics();
  applyScrollScene(getDirectScrollProgress());

  if (!isScreenshotMode) {
    loader.classList.add('is-hidden');
    const allLayers = Array.from(document.querySelectorAll('#stage-frame img.layer'));
    allLayers.forEach((img) => {
      if (!bootImgs.includes(img) && typeof img.decode === 'function') {
        img.decode().catch(() => {});
      }
    });
  }

  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  if (isScreenshotMode) {
    document.body.id = 'screenshot-ready';
  }
}

boot();

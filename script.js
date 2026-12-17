const dialog = document.getElementById("letterDialog");
const scene = document.querySelector(".scene");
const snowToggle = document.getElementById("snowToggle");
const snowLabel = document.getElementById("snowLabel");
const canvas = document.getElementById("snow");
const openingSequence = document.getElementById("openingSequence");
const sequenceSkip = document.getElementById("sequenceSkip");
const reopenLetter = document.getElementById("reopenLetter");
const sequenceCaption = openingSequence.querySelector(".sequence-caption");
const magicOrb = document.getElementById("magicOrb");
const magicTrail = document.getElementById("magicTrail");
const impactGlow = document.getElementById("impactGlow");
const treeClipRect = document.getElementById("treeClipRect");
const greetingClipRect = document.getElementById("greetingClipRect");
const roomGreeting = openingSequence.querySelector(".room-greeting");
const greetingText = openingSequence.querySelector(".greeting-text");
const greetingAccents = openingSequence.querySelector(".greeting-accents");
const paragraphs = [...dialog.querySelectorAll(".letter-body p")];
const signoff = dialog.querySelector(".letter-signoff p");
const context = canvas.getContext("2d");
const pageTwo = new URLSearchParams(window.location.search).get("page") === "2";

let snowing = true;
let flakes = [];
let frame = 0;
let width = 0;
let height = 0;
let sequenceTimer;
let sequenceFrame = 0;
let writingTimer;
let letterShown = false;
let resumeTyping = null;
let autoReopenCount = 0;
let lastAutoReopenAt = 0;
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const SVG_NS = "http://www.w3.org/2000/svg";
const SEQUENCE_DURATION = 15800;

function resizeSnow() {
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  width = window.innerWidth;
  height = window.innerHeight;
  canvas.width = Math.round(width * pixelRatio);
  canvas.height = Math.round(height * pixelRatio);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  flakes = Array.from({ length: Math.min(95, Math.max(32, Math.round(width / 13))) }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    radius: Math.random() * 1.8 + 0.45,
    speed: Math.random() * 0.55 + 0.22,
    drift: Math.random() * 0.55 - 0.275,
    opacity: Math.random() * 0.55 + 0.18,
  }));
}

function drawSnow() {
  context.clearRect(0, 0, width, height);
  if (snowing && !document.hidden) {
    for (const flake of flakes) {
      context.beginPath();
      context.fillStyle = `rgba(248, 246, 232, ${flake.opacity})`;
      context.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
      context.fill();
      if (!reducedMotion) {
        flake.y += flake.speed;
        flake.x += flake.drift + Math.sin(flake.y / 90) * 0.12;
        if (flake.y > height + 4) { flake.y = -5; flake.x = Math.random() * width; }
        if (flake.x < -5) flake.x = width + 5;
        if (flake.x > width + 5) flake.x = -5;
      }
    }
  }
  if (!reducedMotion) frame = window.requestAnimationFrame(drawSnow);
}

function typeText(element, text, interval, done) {
  const characters = Array.from(text);
  let index = 0;
  element.classList.add("is-visible", "is-typing");

  function writeNextCharacter() {
    if (!dialog.open) {
      resumeTyping = () => {
        resumeTyping = null;
        writeNextCharacter();
      };
      return;
    }
    if (index >= characters.length) {
      element.classList.remove("is-typing");
      done?.();
      return;
    }
    const ch = characters[index];
    element.textContent += ch;
    index += 1;
    const pause = ch === "." || ch === "!" ? 140 : ch === "," ? 65 : 0;
    writingTimer = window.setTimeout(writeNextCharacter, interval + pause);
  }

  writeNextCharacter();
}

function beginWriting() {
  const completeParagraphs = paragraphs.map((paragraph) => {
    const fullText = paragraph.textContent.trim().replace(/\s+/g, " ");
    paragraph.textContent = "";
    return fullText;
  });
  const completeSignoff = signoff.textContent.trim().replace(/\s+/g, " ");
  signoff.textContent = "";

  if (reducedMotion) {
    paragraphs.forEach((paragraph, index) => {
      paragraph.textContent = completeParagraphs[index];
      paragraph.classList.add("is-visible");
    });
    signoff.textContent = completeSignoff;
    dialog.querySelector(".letter-signoff").classList.add("is-visible");
    return;
  }

  let paragraphIndex = 0;
  function writeNextParagraph() {
    if (!dialog.open) {
      resumeTyping = () => {
        resumeTyping = null;
        writeNextParagraph();
      };
      return;
    }
    if (paragraphIndex >= paragraphs.length) {
      const signoffRow = dialog.querySelector(".letter-signoff");
      signoffRow.classList.add("is-visible");
      typeText(signoff, completeSignoff, 58);
      return;
    }

    const paragraph = paragraphs[paragraphIndex];
    const fullText = completeParagraphs[paragraphIndex];
    paragraphIndex += 1;
    typeText(paragraph, fullText, 42, () => {
      writingTimer = window.setTimeout(writeNextParagraph, 500);
    });
  }

  writingTimer = window.setTimeout(writeNextParagraph, 950);
}

function showLetterModal() {
  if (!dialog.open) dialog.showModal();
  reopenLetter.hidden = true;
  if (resumeTyping) resumeTyping();
}

function presentLetter() {
  if (letterShown) {
    showLetterModal();
    return;
  }
  letterShown = true;
  dialog.dataset.letterVisible = "true";
  showLetterModal();
  beginWriting();
}

function clamp01(value) {
  return Math.max(0, Math.min(1, value));
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function cubicBezier(t, p0, p1, p2, p3) {
  const u = 1 - t;
  const tt = t * t;
  const uu = u * u;
  const uuu = uu * u;
  const ttt = tt * t;
  return [
    uuu * p0[0] + 3 * uu * t * p1[0] + 3 * u * tt * p2[0] + ttt * p3[0],
    uuu * p0[1] + 3 * uu * t * p1[1] + 3 * u * tt * p2[1] + ttt * p3[1],
  ];
}

function getGreetingBounds() {
  const box = greetingText.getBBox();
  if (box.width > 120) return box;
  return { x: 392, y: 36, width: 416, height: 64 };
}

function createTrailPool(count) {
  const particles = [];
  for (let i = 0; i < count; i += 1) {
    const isStar = i % 5 === 0;
    const node = document.createElementNS(SVG_NS, isStar ? "path" : "circle");
    if (isStar) {
      node.setAttribute("d", "M0 -4.5 L1 -1 L4.5 0 L1 1 L0 4.5 L-1 1 L-4.5 0 L-1 -1 Z");
      node.setAttribute("fill", "#fff4c2");
    } else {
      node.setAttribute("fill", i % 2 === 0 ? "#ffe78d" : "#fff7d6");
    }
    node.setAttribute("opacity", "0");
    magicTrail.appendChild(node);
    particles.push({ node, isStar, active: false, x: 0, y: 0, vx: 0, vy: 0, size: 2, age: 0, life: 600 });
  }
  return { items: particles, cursor: 0 };
}

function spawnParticle(pool, x, y, speedScale = 1) {
  let slot = pool.items.find((item) => !item.active);
  if (!slot) {
    slot = pool.items[pool.cursor];
    pool.cursor = (pool.cursor + 1) % pool.items.length;
  }
  const angle = Math.random() * Math.PI * 2;
  const speed = (0.012 + Math.random() * 0.032) * speedScale;
  slot.active = true;
  slot.x = x + (Math.random() - 0.5) * 10;
  slot.y = y + (Math.random() - 0.5) * 10;
  slot.vx = Math.cos(angle) * speed;
  slot.vy = Math.sin(angle) * speed + 0.012;
  slot.size = 1.1 + Math.random() * 2.2;
  slot.age = 0;
  slot.life = 420 + Math.random() * 440;
}

function updateTrailPool(pool, dt) {
  for (const particle of pool.items) {
    if (!particle.active) continue;
    particle.age += dt;
    if (particle.age >= particle.life) {
      particle.active = false;
      particle.node.setAttribute("opacity", "0");
      continue;
    }
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    const progress = particle.age / particle.life;
    const alpha = Math.sin(progress * Math.PI) * 0.9;
    const scale = 1 - progress * 0.45;
    if (particle.isStar) {
      particle.node.setAttribute(
        "transform",
        `translate(${particle.x.toFixed(1)}, ${particle.y.toFixed(1)}) scale(${(scale * 0.85).toFixed(2)})`
      );
    } else {
      particle.node.setAttribute("cx", particle.x.toFixed(1));
      particle.node.setAttribute("cy", particle.y.toFixed(1));
      particle.node.setAttribute("r", (particle.size * scale).toFixed(2));
    }
    particle.node.setAttribute("opacity", alpha.toFixed(3));
  }
}

function getOrbState(ms, greeting) {
  const startX = greeting.x - 8;
  const endX = greeting.x + greeting.width + 8;
  const midY = greeting.y + greeting.height * 0.54;

  if (ms < 1050) {
    const [x, y] = cubicBezier(easeInOutCubic(ms / 1050), [-35, 85], [75, 160], [165, 225], [210, 327]);
    return { x, y, scale: 1, opacity: clamp01(ms / 240) };
  }
  if (ms < 2000) {
    const u = (ms - 1050) / 950;
    return {
      x: 210 + u * 26 + Math.sin(u * Math.PI) * 14,
      y: 327 + u * 28 - Math.sin(u * Math.PI) * 16,
      scale: 1 + Math.sin(u * Math.PI) * 0.16,
      opacity: 1,
    };
  }
  if (ms < 3050) {
    const [x, y] = cubicBezier(easeInOutCubic((ms - 2000) / 1050), [236, 355], [355, 445], [440, 565], [594, 588]);
    return { x, y, scale: 1, opacity: 1 };
  }
  if (ms < 3900) {
    const u = (ms - 3050) / 850;
    return {
      x: 594 + Math.sin(u * Math.PI * 2) * 18,
      y: 588 - Math.sin(u * Math.PI) * 10,
      scale: 1 + Math.sin(u * Math.PI) * 0.14,
      opacity: 1,
    };
  }
  if (ms < 4850) {
    const [x, y] = cubicBezier(easeInOutCubic((ms - 3900) / 950), [594, 588], [568, 550], [608, 526], [588, 505]);
    return { x, y, scale: 1, opacity: 1 };
  }
  if (ms < 5800) {
    const u = (ms - 4850) / 950;
    return {
      x: 588 + Math.sin(u * Math.PI * 2) * 12,
      y: 505 - u * 18,
      scale: 1 + Math.sin(u * Math.PI) * 0.18,
      opacity: 1,
    };
  }
  if (ms < 6750) {
    const [x, y] = cubicBezier(easeInOutCubic((ms - 5800) / 950), [588, 487], [622, 415], [568, 352], [588, 295]);
    return { x, y, scale: 1, opacity: 1 };
  }
  if (ms < 7600) {
    const u = (ms - 6750) / 850;
    return {
      x: 588 + Math.sin(u * Math.PI * 2) * 14,
      y: 295 - Math.sin(u * Math.PI) * 10,
      scale: 1 + Math.sin(u * Math.PI) * 0.15,
      opacity: 1,
    };
  }
  if (ms < 8850) {
    const [x, y] = cubicBezier(easeInOutCubic((ms - 7600) / 1250), [588, 295], [715, 265], [820, 425], [935, 470]);
    return { x, y, scale: 1, opacity: 1 };
  }
  if (ms < 10550) {
    const u = (ms - 8850) / 1700;
    const e = easeInOutCubic(u);
    return {
      x: 935 - e + Math.sin(u * Math.PI * 3) * 26 * (1 - u * 0.6),
      y: 470 - e * 240,
      scale: 1,
      opacity: 1,
    };
  }
  if (ms < 11150) {
    const u = (ms - 10550) / 600;
    return { x: 934, y: 230, scale: 1 + Math.sin(u * Math.PI) * 0.34, opacity: 1 };
  }
  if (ms < 12250) {
    const [x, y] = cubicBezier(
      easeInOutCubic((ms - 11150) / 1100),
      [934, 230],
      [820, 108],
      [580, 52],
      [startX, midY]
    );
    return { x, y, scale: 1, opacity: 1 };
  }
  if (ms < 14250) {
    const u = (ms - 12250) / 2000;
    const e = easeInOutCubic(u);
    return {
      x: startX + e * (endX - startX),
      y: midY + Math.sin(u * Math.PI * 5) * 4.5 * Math.sin(u * Math.PI),
      scale: 0.94 + Math.sin(u * Math.PI) * 0.14,
      opacity: 1,
    };
  }
  if (ms < 14950) {
    const u = easeOutCubic((ms - 14250) / 700);
    return {
      x: endX + u * 24,
      y: midY - u * 14,
      scale: 1 - 0.72 * u,
      opacity: 1 - u,
    };
  }
  return { x: endX + 24, y: midY - 14, scale: 0.28, opacity: 0 };
}

function updateStageElement(stage, ms) {
  const { art, trace, tracePaths, start, end, initScale, initY, treeClip } = stage;
  if (ms <= start) {
    art.style.opacity = "0";
    trace.style.opacity = "0";
    if (treeClip) {
      treeClipRect.setAttribute("y", "630");
      treeClipRect.setAttribute("height", "0");
    }
    return;
  }

  if (ms >= end) {
    art.style.opacity = "1";
    art.style.transform = "";
    art.style.filter = "";
    trace.style.opacity = "0";
    if (treeClip) {
      treeClipRect.setAttribute("y", "185");
      treeClipRect.setAttribute("height", "445");
    }
    return;
  }

  const p = clamp01((ms - start) / (end - start));
  const drawProgress = easeInOutCubic(clamp01(p / 0.52));
  const dash = (100 * (1 - drawProgress)).toFixed(2);
  for (const path of tracePaths) path.style.strokeDashoffset = dash;

  const traceIn = clamp01(p / 0.16);
  const traceOut = 1 - clamp01((p - 0.48) / 0.42);
  trace.style.opacity = (0.95 * traceIn * traceOut).toFixed(3);

  if (treeClip) {
    const opacityP = easeOutCubic(clamp01((p - 0.06) / 0.3));
    const clipP = easeInOutCubic(clamp01((p - 0.08) / 0.84));
    const top = 626 - clipP * 441;
    treeClipRect.setAttribute("y", top.toFixed(1));
    treeClipRect.setAttribute("height", (630 - top).toFixed(1));
    art.style.opacity = opacityP.toFixed(3);
    art.style.transform = `translateY(${(initY * (1 - opacityP)).toFixed(2)}px) scale(${(
      initScale +
      (1 - initScale) * opacityP
    ).toFixed(4)})`;
    return;
  }

  const artP = easeOutCubic(clamp01((p - 0.2) / 0.72));
  const scale = initScale + (1 - initScale) * artP;
  const ty = initY * (1 - artP);
  const brightness = 1 + 0.42 * Math.sin(artP * Math.PI);
  const blur = (1 - artP) * 2.5;
  art.style.opacity = artP.toFixed(3);
  art.style.transform = `translateY(${ty.toFixed(2)}px) scale(${scale.toFixed(4)})`;
  art.style.filter = `brightness(${brightness.toFixed(3)}) blur(${blur.toFixed(2)}px)`;
}

function startOpeningSequence() {
  const greetingBox = getGreetingBounds();
  const clipOriginX = greetingBox.x - 28;
  greetingClipRect.setAttribute("x", clipOriginX.toFixed(1));
  greetingClipRect.setAttribute("width", "0");
  treeClipRect.setAttribute("y", "630");
  treeClipRect.setAttribute("height", "0");

  const stageSpecs = [
    { selector: ".room-window", start: 980, end: 2100, initScale: 0.94, initY: 6 },
    { selector: ".room-rug", start: 2920, end: 4050, initScale: 0.92, initY: 4 },
    { selector: ".room-fireplace", start: 4720, end: 5950, initScale: 0.95, initY: 10 },
    { selector: ".room-wreath", start: 6620, end: 7750, initScale: 0.84, initY: 0 },
    { selector: ".room-tree", start: 8720, end: 10750, initScale: 0.97, initY: 6, treeClip: true },
  ].map((spec) => {
    const group = openingSequence.querySelector(spec.selector);
    return {
      ...spec,
      art: group.querySelector(".room-art"),
      trace: group.querySelector(".room-trace"),
      tracePaths: [...group.querySelectorAll(".trace-path")],
    };
  });

  const impacts = [
    { at: 1050, x: 210, y: 327, burst: 10, fired: false },
    { at: 3050, x: 594, y: 588, burst: 10, fired: false },
    { at: 4850, x: 588, y: 505, burst: 11, fired: false },
    { at: 6750, x: 588, y: 295, burst: 10, fired: false },
    { at: 8850, x: 935, y: 470, burst: 10, fired: false },
    { at: 10550, x: 934, y: 230, burst: 15, fired: false },
  ];

  const trailPool = createTrailPool(52);
  let activeImpact = null;
  let lastTimestamp = performance.now();
  const startTime = lastTimestamp;
  let lastTrailSpawn = 0;

  function step(now) {
    if (openingSequence.classList.contains("is-complete")) return;
    const dt = Math.min(50, Math.max(1, now - lastTimestamp));
    lastTimestamp = now;
    const ms = now - startTime;

    const orb = getOrbState(ms, greetingBox);
    magicOrb.setAttribute(
      "transform",
      `translate(${orb.x.toFixed(1)}, ${orb.y.toFixed(1)}) scale(${orb.scale.toFixed(3)})`
    );
    magicOrb.setAttribute("opacity", orb.opacity.toFixed(3));

    if (orb.opacity > 0.15 && now - lastTrailSpawn > 22) {
      lastTrailSpawn = now;
      spawnParticle(trailPool, orb.x, orb.y, ms > 12200 ? 0.75 : 1);
    }

    for (const impact of impacts) {
      if (!impact.fired && ms >= impact.at) {
        impact.fired = true;
        activeImpact = { x: impact.x, y: impact.y, start: ms };
        for (let i = 0; i < impact.burst; i += 1) {
          spawnParticle(trailPool, impact.x, impact.y, 2.2);
        }
      }
    }

    if (activeImpact) {
      const impP = (ms - activeImpact.start) / 560;
      if (impP >= 1) {
        impactGlow.setAttribute("opacity", "0");
        activeImpact = null;
      } else {
        const radius = 14 + easeOutCubic(impP) * 128;
        const opacity = Math.sin(impP * Math.PI) * 0.78;
        impactGlow.setAttribute("cx", activeImpact.x);
        impactGlow.setAttribute("cy", activeImpact.y);
        impactGlow.setAttribute("r", radius.toFixed(1));
        impactGlow.setAttribute("opacity", opacity.toFixed(3));
      }
    }

    updateTrailPool(trailPool, dt);
    for (const stage of stageSpecs) updateStageElement(stage, ms);

    if (ms >= 12250) {
      const writeP = clamp01((ms - 12250) / 2000);
      const clipWidth =
        writeP >= 1 ? greetingBox.width + 56 : Math.max(0, orb.x - clipOriginX + 8);
      greetingClipRect.setAttribute("width", clipWidth.toFixed(1));
    }

    if (ms >= 14050) {
      const accentP = easeOutCubic(clamp01((ms - 14050) / 650));
      greetingAccents.style.opacity = accentP.toFixed(3);
    }

    if (ms >= 14250) roomGreeting.classList.add("is-lit");
    if (ms >= 14500) sequenceCaption.classList.add("is-visible");

    if (ms >= SEQUENCE_DURATION) {
      finishOpeningSequence();
      return;
    }

    sequenceFrame = window.requestAnimationFrame(step);
  }

  sequenceFrame = window.requestAnimationFrame(step);
}

function finishOpeningSequence() {
  if (openingSequence.classList.contains("is-complete")) return;
  window.clearTimeout(sequenceTimer);
  window.cancelAnimationFrame(sequenceFrame);
  for (const art of openingSequence.querySelectorAll(".room-art")) {
    art.style.opacity = "";
    art.style.transform = "";
    art.style.filter = "";
  }
  for (const trace of openingSequence.querySelectorAll(".room-trace")) {
    trace.style.opacity = "";
  }
  greetingAccents.style.opacity = "";
  treeClipRect.setAttribute("y", "185");
  treeClipRect.setAttribute("height", "445");
  greetingClipRect.setAttribute("x", "0");
  greetingClipRect.setAttribute("width", "1200");
  roomGreeting.classList.add("is-lit");
  sequenceCaption.classList.add("is-visible");
  openingSequence.classList.add("is-complete");
  sequenceSkip.classList.add("is-ending");
  window.setTimeout(() => { sequenceSkip.hidden = true; }, 380);
  presentLetter();
}

sequenceSkip.addEventListener("click", finishOpeningSequence);
reopenLetter.addEventListener("click", showLetterModal);
window.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && dialog.open) event.preventDefault();
}, { capture: true });
dialog.addEventListener("cancel", (event) => event.preventDefault());
dialog.addEventListener("close", () => {
  if (!letterShown) return;
  const now = performance.now();
  autoReopenCount = now - lastAutoReopenAt < 400 ? autoReopenCount + 1 : 0;
  lastAutoReopenAt = now;
  if (autoReopenCount < 4) {
    try {
      showLetterModal();
      return;
    } catch {}
  }
  reopenLetter.hidden = false;
});
snowToggle.addEventListener("click", () => {
  snowing = !snowing;
  snowToggle.setAttribute("aria-pressed", String(snowing));
  snowLabel.textContent = snowing ? "Tuyết đang rơi" : "Tạm ngừng tuyết";
  if (reducedMotion) drawSnow();
});
window.addEventListener("resize", resizeSnow, { passive: true });
window.addEventListener("pagehide", () => {
  window.cancelAnimationFrame(frame);
  window.cancelAnimationFrame(sequenceFrame);
  window.clearTimeout(sequenceTimer);
  window.clearTimeout(writingTimer);
}, { once: true });

resizeSnow();
drawSnow();

if (pageTwo) {
  scene.dataset.page = "scene";
  scene.classList.add("is-presentation");
  openingSequence.hidden = false;
  sequenceSkip.hidden = false;
  if (reducedMotion) {
    finishOpeningSequence();
  } else {
    startOpeningSequence();
  }
}

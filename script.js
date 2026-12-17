const dialog = document.getElementById("letterDialog");
const scene = document.querySelector(".scene");
const snowToggle = document.getElementById("snowToggle");
const snowLabel = document.getElementById("snowLabel");
const canvas = document.getElementById("snow");
const openingSequence = document.getElementById("openingSequence");
const sequenceSkip = document.getElementById("sequenceSkip");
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
let writingTimer;
let letterShown = false;
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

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
    if (!dialog.open) return;
    if (index >= characters.length) {
      element.classList.remove("is-typing");
      done?.();
      return;
    }
    element.textContent += characters[index];
    index += 1;
    writingTimer = window.setTimeout(writeNextCharacter, interval);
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
    if (paragraphIndex >= paragraphs.length) {
      const signoffRow = dialog.querySelector(".letter-signoff");
      signoffRow.classList.add("is-visible");
      typeText(signoff, completeSignoff, 34);
      return;
    }

    const paragraph = paragraphs[paragraphIndex];
    const fullText = completeParagraphs[paragraphIndex];
    paragraphIndex += 1;
    typeText(paragraph, fullText, 23, () => {
      writingTimer = window.setTimeout(writeNextParagraph, 320);
    });
  }

  writingTimer = window.setTimeout(writeNextParagraph, 950);
}

function presentLetter() {
  if (letterShown) return;
  letterShown = true;
  dialog.dataset.letterVisible = "true";
  dialog.showModal();
  beginWriting();
}

function finishOpeningSequence() {
  if (openingSequence.classList.contains("is-complete")) return;
  window.clearTimeout(sequenceTimer);
  openingSequence.classList.add("is-complete");
  sequenceSkip.classList.add("is-ending");
  window.setTimeout(() => { sequenceSkip.hidden = true; }, 380);
  presentLetter();
}

sequenceSkip.addEventListener("click", finishOpeningSequence);
dialog.addEventListener("cancel", (event) => event.preventDefault());
snowToggle.addEventListener("click", () => {
  snowing = !snowing;
  snowToggle.setAttribute("aria-pressed", String(snowing));
  snowLabel.textContent = snowing ? "Tuyết đang rơi" : "Tạm ngừng tuyết";
  if (reducedMotion) drawSnow();
});
window.addEventListener("resize", resizeSnow, { passive: true });
window.addEventListener("pagehide", () => {
  window.cancelAnimationFrame(frame);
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
    sequenceTimer = window.setTimeout(finishOpeningSequence, 8100);
  }
}

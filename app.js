(() => {
  const TARGET_STARS = 609;
  const MAX_RENDERED_STARS = 110;

  const STAR_COLORS = [
    "#f9a8d4",
    "#fde047",
    "#c4b5fd",
    "#93c5fd",
    "#86efac",
    "#fda4af",
    "#fef08a",
    "#a5b4fc",
    "#fbcfe8",
    "#bae6fd",
    "#ddd6fe",
    "#fed7aa"
  ];

  const STAR_PATH =
    "M0 -13 L3.8 -4.8 L12.8 -3.6 L6.2 2.6 L7.9 11.6 L0 7.2 L-7.9 11.6 L-6.2 2.6 L-12.8 -3.6 L-3.8 -4.8 Z";

  function seededRandom(seed) {
    const x = Math.sin(seed) * 43758.5453;
    return x - Math.floor(x);
  }

  function updateStarCounter(totalCount) {
    const safeCount = Math.max(0, Number(totalCount) || 0);
    const targets = document.querySelectorAll(
      "[data-star-count], #star-count, #wish-count, .star-count-text"
    );

    targets.forEach((el) => {
      if (el.dataset.starFormat === "ratio") {
        el.textContent = `${safeCount.toLocaleString()} / ${TARGET_STARS.toLocaleString()}`;
      } else {
        el.textContent = safeCount.toLocaleString();
      }
    });

    const progressEl = document.querySelector("#jar-progress, [data-jar-progress]");
    if (progressEl) {
      const pct = Math.min(100, (safeCount / TARGET_STARS) * 100);
      progressEl.style.width = `${pct.toFixed(1)}%`;
      progressEl.setAttribute("aria-valuenow", String(Math.round(pct)));
    }
  }

  function renderJarStars(totalCount = TARGET_STARS) {
    const starGroup = document.getElementById("jar-dynamic-stars");
    const count = Math.max(0, Number(totalCount) || 0);

    updateStarCounter(count);
    if (!starGroup) return;

    starGroup.innerHTML = "";

    const fillRatio = Math.min(1, count / TARGET_STARS);
    const starsToDraw =
      count === 0
        ? 0
        : Math.max(
            12,
            Math.min(MAX_RENDERED_STARS, Math.round(fillRatio * MAX_RENDERED_STARS))
          );

    const bottomY = 234;
    const topY = bottomY - fillRatio * 149; // 609 ดวง -> เต็มถึงแถว y=85

    for (let i = 0; i < starsToDraw; i++) {
      const r1 = seededRandom(i * 12.9898 + 1.1);
      const r2 = seededRandom(i * 78.233 + 2.7);
      const r3 = seededRandom(i * 39.425 + 4.3);

      const cx = 42 + r1 * 136;
      const cy = topY + r2 * (bottomY - topY);
      const scale = 0.72 + r3 * 0.56;
      const rotate = (r1 - 0.5) * 65;
      const color = STAR_COLORS[i % STAR_COLORS.length];

      const star = document.createElementNS("http://www.w3.org/2000/svg", "path");
      star.setAttribute("d", STAR_PATH);
      star.setAttribute("fill", color);
      star.setAttribute("stroke", "#8b5cf6");
      star.setAttribute("stroke-width", "1.4");
      star.setAttribute("stroke-linejoin", "round");
      star.setAttribute("stroke-opacity", "0.65");
      star.setAttribute(
        "transform",
        `translate(${cx.toFixed(1)}, ${cy.toFixed(1)}) rotate(${rotate.toFixed(1)}) scale(${scale.toFixed(2)})`
      );

      starGroup.appendChild(star);
    }

    const jarBtn = document.getElementById("open-jar-btn");
    if (jarBtn) {
      jarBtn.classList.toggle("is-jar-full", count >= TARGET_STARS);
    }
  }

  window.TARGET_STARS = TARGET_STARS;
  window.renderJarStars = renderJarStars;

  document.addEventListener("DOMContentLoaded", () => {
    const initialCount = Array.isArray(window.wishes)
      ? window.wishes.length
      : TARGET_STARS;
    renderJarStars(initialCount);
  });
})();

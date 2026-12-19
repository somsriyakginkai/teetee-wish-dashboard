(() => {
  // ใส่ลิงก์ Web App ของ Google Apps Script ที่นี่ (ถ้าว่างไว้จะไม่ค้าง แต่จะไม่ดึงชีตจริง)
  const APPS_SCRIPT_URL = window.APPS_SCRIPT_URL || "";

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

  let allWishes = [];
  let isLoading = false;

  function seededRandom(seed) {
    const x = Math.sin(seed) * 43758.5453;
    return x - Math.floor(x);
  }

  function escapeHtml(text) {
    return String(text ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function setStatusText(message) {
    const targets = document.querySelectorAll(
      "#star-status, #loading-text, [data-star-status]"
    );
    targets.forEach((el) => {
      el.textContent = message;
    });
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

  function renderJarStars(totalCount = 0) {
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
    const topY = bottomY - fillRatio * 149;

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

  function normalizeWishList(payload) {
    const raw = Array.isArray(payload)
      ? payload
      : Array.isArray(payload?.data)
      ? payload.data
      : Array.isArray(payload?.wishes)
      ? payload.wishes
      : Array.isArray(payload?.rows)
      ? payload.rows
      : [];

    return raw
      .map((item, idx) => {
        if (Array.isArray(item)) {
          return {
            id: idx + 1,
            name: item[1] || item[0] || "Anonymous",
            message: item[2] || item[1] || "",
            timestamp: item[0] || ""
          };
        }
        return {
          id: item.id ?? idx + 1,
          name: item.name || item.nickname || item.sender || item["ชื่อ"] || "Anonymous",
          message:
            item.message ||
            item.wish ||
            item.text ||
            item["คำอวยพร"] ||
            item["ข้อความ"] ||
            "",
          timestamp: item.timestamp || item.date || item["ประทับเวลา"] || ""
        };
      })
      .filter((w) => String(w.name || w.message).trim().length > 0);
  }

  function renderWishList(list) {
    const container = document.querySelector(
      "#wishes-grid, #wish-list, #wishes-container, [data-wish-list]"
    );
    if (!container) return;

    if (!list.length) {
      container.innerHTML = `<p class="empty-state">ยังไม่มีคำอวยพรที่ตรงกับคำค้นหา / No matching wishes yet.</p>`;
      return;
    }

    container.innerHTML = list
      .map(
        (w, i) => `
          <article class="wish-card" style="--star-accent: ${STAR_COLORS[i % STAR_COLORS.length]}">
            <div class="wish-name">${escapeHtml(w.name)}</div>
            <p class="wish-message">${escapeHtml(w.message)}</p>
            ${w.timestamp ? `<time class="wish-time">${escapeHtml(w.timestamp)}</time>` : ""}
          </article>
        `
      )
      .join("");
  }

  function applySearchFilter() {
    const input = document.querySelector(
      "#search-input, #wish-search, input[type='search'], [data-wish-search]"
    );
    const q = (input?.value || "").trim().toLowerCase();

    if (!q) {
      renderWishList(allWishes);
      return;
    }

    const filtered = allWishes.filter(
      (w) =>
        String(w.name).toLowerCase().includes(q) ||
        String(w.message).toLowerCase().includes(q)
    );
    renderWishList(filtered);
  }

  async function loadWishes() {
    if (isLoading) return;
    isLoading = true;

    setStatusText("กำลังโหลดจำนวนดาว... / Loading star count...");

    if (!APPS_SCRIPT_URL) {
      allWishes = Array.isArray(window.wishes) ? normalizeWishList(window.wishes) : [];
      renderJarStars(allWishes.length);
      renderWishList(allWishes);
      setStatusText(
        allWishes.length
          ? `พับแล้ว ${allWishes.length.toLocaleString()} / ${TARGET_STARS.toLocaleString()} ดวง`
          : "ยังไม่ได้ตั้งค่าลิงก์ Apps Script (APPS_SCRIPT_URL)"
      );
      isLoading = false;
      return;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 12000);

    try {
      const sep = APPS_SCRIPT_URL.includes("?") ? "&" : "?";
      const res = await fetch(`${APPS_SCRIPT_URL}${sep}_t=${Date.now()}`, {
        signal: controller.signal,
        cache: "no-store"
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      const data = await res.json();
      allWishes = normalizeWishList(data);
      window.wishes = allWishes;

      renderJarStars(allWishes.length);
      applySearchFilter();
      setStatusText(
        `พับแล้ว ${allWishes.length.toLocaleString()} / ${TARGET_STARS.toLocaleString()} ดวง`
      );
    } catch (err) {
      console.error("Failed to load wishes:", err);
      renderJarStars(allWishes.length);
      renderWishList(allWishes);
      setStatusText("โหลดข้อมูลไม่สำเร็จ ลองกดรีเฟรชอีกครั้งนะ / Failed to load");
    } finally {
      clearTimeout(timeoutId);
      isLoading = false;
    }
  }

  function bindEvents() {
    const searchInput = document.querySelector(
      "#search-input, #wish-search, input[type='search'], [data-wish-search]"
    );
    if (searchInput) {
      searchInput.addEventListener("input", applySearchFilter);
    }

    const refreshBtn = document.querySelector(
      "#refresh-btn, [data-refresh-wishes], button[aria-label*='Refresh' i]"
    );
    if (refreshBtn) {
      refreshBtn.addEventListener("click", (e) => {
        e.preventDefault();
        loadWishes();
      });
    }
  }

  window.TARGET_STARS = TARGET_STARS;
  window.renderJarStars = renderJarStars;
  window.reloadWishes = loadWishes;

  document.addEventListener("DOMContentLoaded", () => {
    bindEvents();
    renderJarStars(0);
    loadWishes();
  });
})();

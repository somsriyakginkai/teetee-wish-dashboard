(() => {
  const APPS_SCRIPT_URL =
    "https://script.google.com/macros/s/AKfycbwrxIODvvTcQq6R14S-cKQshadRNJj02oyZrv_oqg9h5m0c2lB2Ce7lecrlGn-IfT65kg/exec";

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

  function getWishContainer() {
    return document.querySelector(
      "#wishes-grid, #wish-list, #wishes-container, #wishesList, #wishCards, #cards-container, [data-wish-list]"
    );
  }

  function getSearchInput() {
    return document.querySelector(
      "#search-input, #wish-search, #searchInput, input[type='search'], input[placeholder*='ค้นหา'], [data-wish-search]"
    );
  }

  function setStatusText(message) {
    const targets = document.querySelectorAll(
      "#star-status, #loading-text, #status-text, [data-star-status]"
    );
    targets.forEach((el) => {
      el.textContent = message;
    });

    document.querySelectorAll("p, div, span, h2, h3").forEach((el) => {
      if (
        el.children.length === 0 &&
        /กำลังโหลดจำนวนดาว|Loading star count|โหลดข้อมูลไม่สำเร็จ/i.test(el.textContent || "")
      ) {
        el.textContent = message;
      }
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
      : Array.isArray(payload?.wishes)
      ? payload.wishes
      : Array.isArray(payload?.data)
      ? payload.data
      : [];

    return raw
      .map((item, idx) => {
        const sender = String(item?.sender ?? item?.name ?? "Anonymous").trim();
        const shortWish = String(item?.shortWish ?? "").trim();
        const longWish = String(item?.longWish ?? item?.message ?? "").trim();
        const timestamp = String(item?.timestamp ?? "").trim();

        return {
          id: item?.id ?? idx + 1,
          sender: sender || "Anonymous",
          shortWish,
          longWish,
          timestamp,
          jarNumber: item?.jarNumber ?? null
        };
      })
      .filter((w) => (w.shortWish || w.longWish || w.sender).length > 0);
  }

  function renderWishList(list) {
    let container = getWishContainer();

    // กันกรณีหน้า HTML ไม่มี id ของกล่องใส่การ์ดเลย -> สร้างต่อท้ายช่องค้นหาให้เอง
    if (!container) {
      const searchEl = getSearchInput();
      const anchor = searchEl?.closest("div, section, form") || document.body;
      container = document.createElement("div");
      container.id = "wishes-grid";
      container.style.cssText =
        "display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:14px;max-width:1000px;margin:20px auto;padding:0 16px;";
      anchor.insertAdjacentElement("afterend", container);
    }

    if (!list.length) {
      container.innerHTML = `<p class="empty-state" style="grid-column:1/-1;text-align:center;">ยังไม่มีคำอวยพรที่ตรงกับคำค้นหา / No matching wishes yet.</p>`;
      return;
    }

    container.innerHTML = list
      .map((w, i) => {
        const accent = STAR_COLORS[i % STAR_COLORS.length];
        return `
          <article class="wish-card" style="background:#fff;border-radius:16px;padding:16px;box-shadow:0 6px 18px rgba(109,40,217,0.08);border-top:4px solid ${accent};">
            <div class="wish-header" style="display:flex;justify-content:space-between;gap:8px;align-items:center;margin-bottom:8px;">
              <strong class="wish-name" style="color:#4c1d95;">${escapeHtml(w.sender)}</strong>
              ${w.jarNumber ? `<span class="wish-jar-badge" style="font-size:12px;color:#7c3aed;">โหล #${escapeHtml(w.jarNumber)}</span>` : ""}
            </div>
            ${w.shortWish ? `<p class="wish-short" style="margin:0 0 8px;font-weight:600;color:#1f2937;">✨ ${escapeHtml(w.shortWish)}</p>` : ""}
            ${w.longWish ? `<p class="wish-message" style="margin:0 0 8px;color:#374151;white-space:pre-line;line-height:1.55;">${escapeHtml(w.longWish)}</p>` : ""}
            ${w.timestamp ? `<time class="wish-time" style="display:block;font-size:11px;color:#6b7280;">${escapeHtml(w.timestamp)}</time>` : ""}
          </article>
        `;
      })
      .join("");
  }

  function applySearchFilter() {
    const input = getSearchInput();
    const q = (input?.value || "").trim().toLowerCase();

    if (!q) {
      renderWishList(allWishes);
      return;
    }

    const filtered = allWishes.filter(
      (w) =>
        w.sender.toLowerCase().includes(q) ||
        w.shortWish.toLowerCase().includes(q) ||
        w.longWish.toLowerCase().includes(q)
    );
    renderWishList(filtered);
  }

  function fetchViaJsonp(url, timeoutMs = 15000) {
    return new Promise((resolve, reject) => {
      const cbName = `__wishJsonpCb_${Date.now()}_${Math.floor(Math.random() * 1e6)}`;
      const script = document.createElement("script");
      const sep = url.includes("?") ? "&" : "?";

      const cleanup = () => {
        clearTimeout(timer);
        delete window[cbName];
        script.remove();
      };

      const timer = setTimeout(() => {
        cleanup();
        reject(new Error("JSONP timeout"));
      }, timeoutMs);

      window[cbName] = (data) => {
        cleanup();
        resolve(data);
      };

      script.src = `${url}${sep}callback=${encodeURIComponent(cbName)}&_t=${Date.now()}`;
      script.onerror = () => {
        cleanup();
        reject(new Error("JSONP script error"));
      };
      document.body.appendChild(script);
    });
  }

  async function fetchWishPayload() {
    const sep = APPS_SCRIPT_URL.includes("?") ? "&" : "?";
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 12000);

    try {
      const res = await fetch(`${APPS_SCRIPT_URL}${sep}_t=${Date.now()}`, {
        signal: controller.signal,
        cache: "no-store"
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (_) {
      return await fetchViaJsonp(APPS_SCRIPT_URL, 15000);
    } finally {
      clearTimeout(timeoutId);
    }
  }

  async function loadWishes() {
    if (isLoading) return;
    isLoading = true;

    setStatusText("กำลังโหลดจำนวนดาว... / Loading star count...");

    try {
      const data = await fetchWishPayload();
      allWishes = normalizeWishList(data);
      window.wishes = allWishes;

      const displayCount =
        Number(data?.totalWishes ?? data?.starCount ?? allWishes.length) || 0;

      renderJarStars(displayCount);
      applySearchFilter();
      setStatusText(
        `พับแล้ว ${displayCount.toLocaleString()} ดวง (เป้า ${TARGET_STARS.toLocaleString()} ดวง)`
      );
    } catch (err) {
      console.error("Failed to load wishes:", err);
      renderJarStars(allWishes.length);
      renderWishList(allWishes);
      setStatusText("โหลดข้อมูลไม่สำเร็จ ลองกดรีเฟรชอีกครั้งนะ / Failed to load");
    } finally {
      isLoading = false;
    }
  }

  function bindEvents() {
    const searchInput = getSearchInput();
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

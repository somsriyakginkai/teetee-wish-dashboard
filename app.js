const API_URL = "https://script.google.com/macros/s/AKfycbx_VUiLbl2W2DOEwJgUCPK_FLGL1l6tDU5O5RvxPRgdpaZZrY8kYZ74cBAlv6M31WZFAg/exec";

const totalStarsEl =
  document.getElementById("total-stars") ||
  document.getElementById("star-count") ||
  document.querySelector(".star-count");

const wishesListEl =
  document.getElementById("wishes-list") ||
  document.getElementById("wishes") ||
  document.querySelector(".wishes-grid") ||
  document.querySelector(".wish-list");

const refreshBtn =
  document.getElementById("refresh-btn") ||
  document.getElementById("refresh") ||
  document.querySelector("[data-refresh]");

const bgmBtn =
  document.getElementById("bgm-btn") ||
  document.getElementById("music-btn") ||
  document.getElementById("toggle-music") ||
  Array.from(document.querySelectorAll("button")).find((btn) =>
    btn.textContent.includes("เปิดเพลง") || btn.textContent.includes("ปิดเพลง")
  );

const bgmStatusEl =
  document.getElementById("bgm-status") ||
  document.getElementById("music-status") ||
  document.getElementById("audio-status");

const bgmAudio =
  document.getElementById("bgm-audio") ||
  document.getElementById("bgm") ||
  document.querySelector("audio") ||
  (() => {
    const audio = new Audio("./bgm.mp3");
    audio.loop = true;
    audio.preload = "auto";
    return audio;
  })();

if (!bgmAudio.src || bgmAudio.getAttribute("src") === "") {
  bgmAudio.src = "./bgm.mp3";
}
bgmAudio.loop = true;

function escapeHtml(text) {
  return String(text ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function getWishText(item) {
  const parts = [];
  if (item.shortWish) parts.push(`คำอวยพรสั้น: ${item.shortWish}`);
  if (item.longWish) parts.push(`คำอวยพรยาว: ${item.longWish}`);
  if (parts.length > 0) return parts.join("\n");

  return (
    item.wish ??
    item.message ??
    item.text ??
    item.note ??
    item.content ??
    item.คำอวยพร ??
    ""
  );
}

function getSenderName(item) {
  return (
    item.sender ??
    item.name ??
    item.from ??
    item.nickname ??
    item.ชื่อ ??
    item.ผู้ส่ง ??
    "ไม่ระบุชื่อ"
  );
}

function renderWishes(data) {
  const wishes = Array.isArray(data.wishes)
    ? data.wishes
    : Array.isArray(data.data)
    ? data.data
    : [];

  const starCount =
    typeof data.starCount === "number"
      ? data.starCount
      : typeof data.totalWishes === "number"
      ? data.totalWishes
      : wishes.length;

  if (totalStarsEl) {
    totalStarsEl.textContent = `ดวงดาวทั้งหมด ${starCount} ดวง`;
  }

  if (!wishesListEl) return;

  if (wishes.length === 0) {
    wishesListEl.innerHTML = `<div class="wish-card empty-card">ยังไม่มีคำอวยพรในตอนนี้ รอคนแรกมาพับดาวให้ตี๋ตี๋นะ ✨</div>`;
    return;
  }

  wishesListEl.innerHTML = wishes
    .map((item) => {
      const sender = escapeHtml(getSenderName(item));
      const wishText = escapeHtml(getWishText(item)).replaceAll("\n", "<br>");
      const isInJar = Boolean(item.isInJarQuota || item.hasShortWish);
      const jarLabel = item.jarNumber ? ` #${escapeHtml(item.jarNumber)}` : "";
      const badgeHtml = isInJar
        ? `<span class="wish-badge">โควตาขวดโหล${jarLabel}</span>`
        : `<span class="wish-badge">1 ดวง</span>`;

      return `
        <article class="wish-card">
          <div class="wish-top">
            <span class="wish-sender">🌟 ${sender}</span>
            ${badgeHtml}
          </div>
          <p class="wish-text">${wishText}</p>
        </article>
      `;
    })
    .join("");
}

async function loadWishes() {
  if (!API_URL || API_URL.includes("วางลิงก์_EXEC_ของตัวเองตรงนี้")) {
    if (wishesListEl) {
      wishesListEl.innerHTML = `<div class="wish-card error-card">ยังไม่ได้ใส่ลิงก์ Web App (/exec) ในไฟล์ app.js</div>`;
    }
    return;
  }

  if (wishesListEl) {
    wishesListEl.innerHTML = `<div class="wish-card loading-card">กำลังพับดาวและดึงคำอวยพร... ✨</div>`;
  }

  try {
    const res = await fetch(API_URL, { cache: "no-store" });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const data = await res.json();
    if (data && data.ok === false) {
      throw new Error(data.error || "API returned ok: false");
    }
    renderWishes(data);
  } catch (err) {
    console.error("Fetch error:", err);
    if (totalStarsEl) {
      totalStarsEl.textContent = "ดวงดาวทั้งหมด 0 ดวง";
    }
    if (wishesListEl) {
      wishesListEl.innerHTML = `<div class="wish-card error-card">ดึงข้อมูลไม่สำเร็จ (${escapeHtml(err && err.message ? err.message : "Network/CORS error")})</div>`;
    }
  }
}

function updateBgmUi(playing, errorMsg = "") {
  if (bgmBtn) {
    bgmBtn.textContent = playing ? "⏸ ปิดเพลง" : "🎵 เปิดเพลง";
  }
  if (bgmStatusEl) {
    if (errorMsg) {
      bgmStatusEl.textContent = errorMsg;
    } else {
      bgmStatusEl.textContent = playing ? "กำลังเล่นเพลงประกอบอยู่" : "";
    }
  }
}

async function toggleBgm() {
  try {
    if (bgmAudio.paused) {
      await bgmAudio.play();
      updateBgmUi(true);
    } else {
      bgmAudio.pause();
      updateBgmUi(false);
    }
  } catch (err) {
    console.error("Audio play error:", err);
    updateBgmUi(
      false,
      "เปิดเพลงไม่ได้ ลองเช็กไฟล์ bgm.mp3 หรือกดปุ่มเปิดเพลงอีกครั้ง"
    );
  }
}

if (refreshBtn) {
  refreshBtn.addEventListener("click", loadWishes);
}

if (bgmBtn) {
  bgmBtn.addEventListener("click", toggleBgm);
}

bgmAudio.addEventListener("play", () => updateBgmUi(true));
bgmAudio.addEventListener("pause", () => updateBgmUi(false));
bgmAudio.addEventListener("error", () => {
  updateBgmUi(false, "เปิดเพลงไม่ได้ ลองเช็กไฟล์ bgm.mp3");
});

loadWishes();

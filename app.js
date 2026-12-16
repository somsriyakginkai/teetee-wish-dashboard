const API_URL = "https://script.google.com/macros/s/AKfycbx_VUiLbl2W2DOEwJgUCPK_FLGL1l6tDU5O5RvxPRgdpaZZrY8kYZ74cBAlv6M31WZFAg/exec";

const starCounterEl = document.getElementById("star-counter");
const jarInfoEl = document.getElementById("jar-info");
const statusMessageEl = document.getElementById("status-message");
const wishListEl = document.getElementById("wish-list");
const musicToggleBtn = document.getElementById("music-toggle-btn");
const refreshBtn = document.getElementById("refresh-btn");
const bgmAudio = document.getElementById("bgm-audio") || new Audio("./bgm.mp3");

if (bgmAudio) {
  if (!bgmAudio.getAttribute("src")) {
    bgmAudio.src = "./bgm.mp3";
  }
  bgmAudio.loop = true;
}

function escapeHtml(text) {
  return String(text ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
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

function spawnPastelBackgroundStars() {
  if (document.querySelector(".pastel-star-field")) return;

  const starField = document.createElement("div");
  starField.className = "pastel-star-field";
  starField.setAttribute("aria-hidden", "true");

  const starConfigs = [
    { top: "5%", left: "6%", size: 28, color: "#f9b8d4", rotate: -14, delay: "0s", opacity: 0.72 },
    { top: "8%", left: "84%", size: 18, color: "#cbb4ff", rotate: 18, delay: "0.6s", opacity: 0.65 },
    { top: "14%", left: "22%", size: 14, color: "#fff1c9", rotate: 10, delay: "1.1s", opacity: 0.75 },
    { top: "19%", left: "92%", size: 34, color: "#ffe27a", rotate: -22, delay: "0.4s", opacity: 0.7 },
    { top: "26%", left: "4%", size: 16, color: "#b6e3ff", rotate: 25, delay: "1.5s", opacity: 0.68 },
    { top: "32%", left: "78%", size: 22, color: "#bcefd0", rotate: -10, delay: "0.9s", opacity: 0.68 },
    { top: "39%", left: "14%", size: 32, color: "#f9b8d4", rotate: 15, delay: "1.8s", opacity: 0.68 },
    { top: "45%", left: "89%", size: 15, color: "#cbb4ff", rotate: -18, delay: "0.3s", opacity: 0.64 },
    { top: "52%", left: "7%", size: 24, color: "#fff1c9", rotate: -8, delay: "1.2s", opacity: 0.74 },
    { top: "58%", left: "81%", size: 30, color: "#b6e3ff", rotate: 20, delay: "0.7s", opacity: 0.68 },
    { top: "65%", left: "18%", size: 15, color: "#bcefd0", rotate: -24, delay: "1.6s", opacity: 0.66 },
    { top: "72%", left: "91%", size: 26, color: "#ffe27a", rotate: 12, delay: "0.2s", opacity: 0.7 },
    { top: "79%", left: "9%", size: 36, color: "#cbb4ff", rotate: -16, delay: "1.4s", opacity: 0.65 },
    { top: "85%", left: "74%", size: 18, color: "#f9b8d4", rotate: 22, delay: "0.8s", opacity: 0.68 },
    { top: "90%", left: "26%", size: 24, color: "#bcefd0", rotate: -12, delay: "1.3s", opacity: 0.66 },
    { top: "94%", left: "86%", size: 20, color: "#fff1c9", rotate: 14, delay: "0.5s", opacity: 0.74 }
  ];

  starField.innerHTML = starConfigs
    .map(
      (s) => `
      <span
        class="bg-pastel-star"
        style="
          top: ${s.top};
          left: ${s.left};
          width: ${s.size}px;
          height: ${s.size}px;
          color: ${s.color};
          --star-rotate: ${s.rotate}deg;
          --star-opacity: ${s.opacity};
          animation-delay: ${s.delay};
        "
      >
        <svg viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
          <path d="M12 2.4L14.85 8.45L21.5 9.35L16.65 14L17.85 20.6L12 17.45L6.15 20.6L7.35 14L2.5 9.35L9.15 8.45L12 2.4Z" />
        </svg>
      </span>
    `
    )
    .join("");

  document.body.prepend(starField);
}

function expandToSingleWishBoxes(wishes) {
  const rawBoxes = [];
  let jarStarIndex = 0;

  wishes.forEach((item) => {
    const sender = getSenderName(item);
    const hasShort = Boolean(item.shortWish && String(item.shortWish).trim() !== "");
    const hasLong = Boolean(item.longWish && String(item.longWish).trim() !== "");
    const isInJar = Boolean(item.isInJarQuota || item.hasShortWish || hasShort);

    if (hasShort) {
      jarStarIndex += 1;
      rawBoxes.push({
        sender,
        text: String(item.shortWish).trim(),
        jarNumber: item.jarNumber ?? jarStarIndex
      });
    }

    if (hasLong) {
      rawBoxes.push({
        sender,
        text: String(item.longWish).trim(),
        jarNumber: !hasShort && isInJar ? (item.jarNumber ?? ++jarStarIndex) : null
      });
    }

    if (!hasShort && !hasLong) {
      const fallbackText =
        item.wish ??
        item.message ??
        item.text ??
        item.note ??
        item.content ??
        item.คำอวยพร ??
        "";
      if (String(fallbackText).trim() !== "") {
        rawBoxes.push({
          sender,
          text: String(fallbackText).trim(),
          jarNumber: isInJar ? (item.jarNumber ?? ++jarStarIndex) : null
        });
      }
    }
  });

  return rawBoxes.map((box, index) => {
    const wishNumber = index + 1;
    const tag = box.jarNumber
      ? `ดวงดาวคำอวยพรดวงที่ ${wishNumber} · ดวงดาวในโหล ดวงที่ ${box.jarNumber}`
      : `ดวงดาวคำอวยพรดวงที่ ${wishNumber}`;

    return {
      sender: box.sender,
      text: box.text,
      tag
    };
  });
}

function renderDashboard(data) {
  const wishes = Array.isArray(data.wishes)
    ? data.wishes
    : Array.isArray(data.data)
    ? data.data
    : [];

  const wishBoxes = expandToSingleWishBoxes(wishes);
  const totalWishStars = wishBoxes.length;

  if (starCounterEl) {
    starCounterEl.textContent = `ดวงดาวคำอวยพรทั้งหมด ${totalWishStars} ดวง`;
  }

  if (jarInfoEl) {
    const jarCount =
      typeof data.jarStarCount === "number" ? data.jarStarCount : totalWishStars;
    const jarQuota = typeof data.jarQuota === "number" ? data.jarQuota : 999;
    jarInfoEl.textContent = `จำนวนดาวในโหล ${jarCount} / ${jarQuota} ดวง`;
  }

  if (statusMessageEl) {
    statusMessageEl.textContent = "";
  }

  if (!wishListEl) return;

  if (wishBoxes.length === 0) {
    wishListEl.innerHTML = `<div class="wish-card pastel-card-0 empty-card">ยังไม่มีคำอวยพรในตอนนี้ รอคนแรกมาพับดาวให้ตี๋ตี๋นะ ✨</div>`;
    return;
  }

  wishListEl.innerHTML = wishBoxes
    .map((box, idx) => {
      const colorClass = `pastel-card-${idx % 5}`;
      const senderEsc = escapeHtml(box.sender);
      const textEsc = escapeHtml(box.text).replaceAll("\n", "<br>");
      const tagEsc = escapeHtml(box.tag);

      return `
        <article class="wish-card ${colorClass}">
          <div class="wish-top">
            <span class="wish-sender">🌟 ${senderEsc}</span>
            <span class="wish-badge">${tagEsc}</span>
          </div>
          <p class="wish-text">${textEsc}</p>
        </article>
      `;
    })
    .join("");
}

async function loadWishes() {
  if (starCounterEl) {
    starCounterEl.textContent = "กำลังโหลดจำนวนดาว...";
  }
  if (statusMessageEl) {
    statusMessageEl.textContent = "กำลังดึงคำอวยพรล่าสุด...";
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
    renderDashboard(data);
  } catch (err) {
    console.error("Fetch error:", err);
    if (starCounterEl) {
      starCounterEl.textContent = "ดวงดาวคำอวยพรทั้งหมด 0 ดวง";
    }
    if (statusMessageEl) {
      statusMessageEl.textContent = `ดึงข้อมูลไม่สำเร็จ (${err && err.message ? err.message : "Network/CORS error"})`;
    }
  }
}

function updateMusicButton(playing, errorText = "") {
  if (musicToggleBtn) {
    musicToggleBtn.textContent = playing ? "⏸ ปิดเพลง" : "🎵 เปิดเพลง";
  }
  if (statusMessageEl && errorText) {
    statusMessageEl.textContent = errorText;
  }
}

async function toggleMusic() {
  if (!bgmAudio) return;
  try {
    if (bgmAudio.paused) {
      await bgmAudio.play();
      updateMusicButton(true);
    } else {
      bgmAudio.pause();
      updateMusicButton(false);
    }
  } catch (err) {
    console.error("Audio error:", err);
    updateMusicButton(false, "เปิดเพลงไม่ได้ ลองเช็กไฟล์ bgm.mp3");
  }
}

if (refreshBtn) {
  refreshBtn.addEventListener("click", loadWishes);
}

if (musicToggleBtn) {
  musicToggleBtn.addEventListener("click", toggleMusic);
}

if (bgmAudio) {
  bgmAudio.addEventListener("play", () => updateMusicButton(true));
  bgmAudio.addEventListener("pause", () => updateMusicButton(false));
  bgmAudio.addEventListener("error", () => {
    updateMusicButton(false, "เปิดเพลงไม่ได้ ลองเช็กไฟล์ bgm.mp3");
  });
}

spawnPastelBackgroundStars();
loadWishes();

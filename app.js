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

function expandToSingleWishBoxes(wishes) {
  const boxes = [];

  wishes.forEach((item, index) => {
    const sender = getSenderName(item);
    const jarNumber = item.jarNumber ? `#${item.jarNumber}` : `#${index + 1}`;
    const hasShort = Boolean(item.shortWish && String(item.shortWish).trim() !== "");
    const hasLong = Boolean(item.longWish && String(item.longWish).trim() !== "");

    if (hasShort) {
      boxes.push({
        sender,
        text: String(item.shortWish).trim(),
        tag: `คำอวยพรสั้น · ดวงในโหล ${jarNumber}`
      });
    }

    if (hasLong) {
      boxes.push({
        sender,
        text: String(item.longWish).trim(),
        tag: hasShort ? `คำอวยพรยาว · ${sender}` : `คำอวยพร · ${sender}`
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
        boxes.push({
          sender,
          text: String(fallbackText).trim(),
          tag: `คำอวยพร · ดวงในโหล ${jarNumber}`
        });
      }
    }
  });

  return boxes;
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
      typeof data.jarStarCount === "number" ? data.jarStarCount : wishes.length;
    const jarQuota = typeof data.jarQuota === "number" ? data.jarQuota : 600;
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

loadWishes();

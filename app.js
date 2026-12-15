const API_URL = "https://script.googleusercontent.com/macros/echo?user_content_key=AYwcFurVPV8a1O8Dz9wdGkMHjHb6R_MHd8GoZ5BaRc9Q6pi9OiGpF_ULiFC2sPPMSkJG_n_dTx1X7OL6-ieNWHawS5_eX_Op5Cp21USluWiovYVW788ZdFD2lV7VOl9PnS1_m-HRYHXsiJre9EF456Vp5I5c4dl-7bDNkmPzuv7k17kpVeDiuaNRx7P1bGKhOWP7CUcMAFltj51YMNpEmXnCZUAia9MFZ_wvUJLtvCWchj5hrY1LSAK0HhMqCNSswDH3-ndKp-RYuzQNY0SSbPQeNF65I7cq1Q&lib=MAjtpQ4S2NwwnZMjPcd2EjrKzokOQEsBy";

const totalStarsEl = document.getElementById("total-stars");
const wishesListEl = document.getElementById("wishes-list");
const refreshBtn = document.getElementById("refresh-btn");

function escapeHtml(text) {
  return String(text ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function getWishText(item) {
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
    item.name ??
    item.sender ??
    item.from ??
    item.nickname ??
    item.ชื่อ ??
    item.ผู้ส่ง ??
    "ไม่ระบุชื่อ"
  );
}

function renderWishes(data) {
  const starCount =
    typeof data.starCount === "number"
      ? data.starCount
      : Array.isArray(data.wishes)
      ? data.wishes.length
      : 0;

  if (totalStarsEl) {
    totalStarsEl.textContent = `ดวงดาวทั้งหมด ${starCount} ดวง`;
  }

  const wishes = Array.isArray(data.wishes) ? data.wishes : [];

  if (!wishesListEl) return;

  if (wishes.length === 0) {
    wishesListEl.innerHTML = `<div class="wish-card empty-card">ยังไม่มีคำอวยพรในตอนนี้ รอคนแรกมาพับดาวให้ตี๋ตี๋นะ ✨</div>`;
    return;
  }

  wishesListEl.innerHTML = wishes
    .map((item) => {
      const sender = escapeHtml(getSenderName(item));
      const wishText = escapeHtml(getWishText(item)).replaceAll("\n", "<br>");
      const isShort = Boolean(item.isShort || item.shortWish || item.short);
      const badgeHtml = isShort
        ? `<span class="wish-badge">โควตาขวดโหล 600 ดวง</span>`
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
      wishesListEl.innerHTML = `<div class="wish-card error-card">ยังไม่ได้ใส่ลิงก์ Web App (/exec) ในไฟล์ app.js ครับ</div>`;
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
      wishesListEl.innerHTML = `<div class="wish-card error-card">ดึงข้อมูลไม่สำเร็จ ลองเช็กว่าลิงก์ใน app.js ลงท้ายด้วย /exec และเปิดสิทธิ์ Web App เป็น "ฉัน" กับ "ทุกคน" แล้วหรือยังครับ</div>`;
    }
  }
}

if (refreshBtn) {
  refreshBtn.addEventListener("click", loadWishes);
}

loadWishes();

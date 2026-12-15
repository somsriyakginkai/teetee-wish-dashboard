const API_URL = "https://script.googleusercontent.com/macros/echo?user_content_key=AYwcFurVPV8a1O8Dz9wdGkMHjHb6R_MHd8GoZ5BaRc9Q6pi9OiGpF_ULiFC2sPPMSkJG_n_dTx1X7OL6-ieNWHawS5_eX_Op5Cp21USluWiovYVW788ZdFD2lV7VOl9PnS1_m-HRYHXsiJre9EF456Vp5I5c4dl-7bDNkmPzuv7k17kpVeDiuaNRx7P1bGKhOWP7CUcMAFltj51YMNpEmXnCZUAia9MFZ_wvUJLtvCWchj5hrY1LSAK0HhMqCNSswDH3-ndKp-RYuzQNY0SSbPQeNF65I7cq1Q&lib=MAjtpQ4S2NwwnZMjPcd2EjrKzokOQEsBy";

function escapeHtml(text) {
  return String(text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

async function loadDashboard() {
  const counterEl = document.getElementById("star-counter");
  const jarInfoEl = document.getElementById("jar-info");
  const statusEl = document.getElementById("status-message");
  const listEl = document.getElementById("wish-list");

  counterEl.textContent = "ดวงดาวทั้งหมด ... ดวง";
  jarInfoEl.textContent = "";
  statusEl.textContent = "กำลังเชื่อมต่อกับ Google Sheets...";
  listEl.innerHTML = "";

  try {
    const response = await fetch(API_URL);

    if (!response.ok) {
      throw new Error(`HTTP Error: ${response.status}`);
    }

    const data = await response.json();

    if (!data.ok) {
      throw new Error(data.error || "API ส่งสถานะไม่สำเร็จ");
    }

    const starCount = Number(data.starCount ?? (Array.isArray(data.wishes) ? data.wishes.length : 0));
    const jarStarCount = Number(data.jarStarCount || 0);
    const jarQuota = Number(data.jarQuota || 600);

    counterEl.textContent = `ดวงดาวทั้งหมด ${starCount} ดวง`;
    jarInfoEl.textContent = `โควตาคำอวยพรสั้นพับใส่โหล: ${jarStarCount} / ${jarQuota} ดวง`;

    const wishes = Array.isArray(data.wishes) ? data.wishes : [];
    statusEl.textContent = `อัปเดตล่าสุดเรียบร้อย — แสดงคำอวยพรทั้งหมด ${wishes.length} รายการ`;

    if (wishes.length === 0) {
      listEl.innerHTML = `
        <div class="empty-box">
          ยังไม่มีคำอวยพรในชีต ลองกรอกฟอร์ม 1 ครั้งแล้วกดปุ่มรีเฟรชข้อมูลได้เลยครับ
        </div>
      `;
      return;
    }

    const cardsHtml = wishes.map((item, index) => {
      const sender = escapeHtml(item.sender || "ไม่ระบุชื่อ");
      const shortWish = escapeHtml(item.shortWish || "");
      const longWish = escapeHtml(item.longWish || "");
      const wishNumber = index + 1;

      const jarBadge = item.hasShortWish
        ? (item.isInJarQuota && item.jarNumber
            ? `<span class="jar-badge">🫙 โควตาพับใส่โหล #${escapeHtml(item.jarNumber)} / ${jarQuota}</span>`
            : `<span class="jar-badge">✨ ขึ้นเว็บครบ (เกินโควตาพับโหล ${jarQuota} ดวงแรก)</span>`)
        : "";

      const shortWishBlock = shortWish
        ? `<div class="wish-block">
             <div class="wish-label">คำอวยพรสั้น</div>
             <p class="wish-text">${shortWish}</p>
           </div>`
        : "";

      const longWishBlock = longWish
        ? `<div class="wish-block">
             <div class="wish-label">คำอวยพรยาว</div>
             <p class="wish-text">${longWish}</p>
           </div>`
        : "";

      return `
        <article class="wish-card">
          <div class="card-header">
            <h3 class="sender-name">💌 ${sender}</h3>
            <span class="star-badge">⭐ ดาวที่ #${wishNumber}</span>
          </div>
          ${jarBadge}
          ${shortWishBlock}
          ${longWishBlock}
        </article>
      `;
    }).join("");

    listEl.innerHTML = cardsHtml;
  } catch (error) {
    console.error("เกิดข้อผิดพลาดในการโหลดข้อมูล:", error);
    counterEl.textContent = "ดวงดาวทั้งหมด ... ดวง";
    jarInfoEl.textContent = "";
    statusEl.textContent = `ดึงข้อมูลไม่สำเร็จ: ${error.message}`;
    listEl.innerHTML = `
      <div class="error-box">
        ดึงข้อมูลไม่สำเร็จ ตรวจสอบว่าอัปเดตสิทธิ์ Web App เป็น "ฉัน" และ "ทุกคน" แล้วกดทำให้ใช้งานได้ (เวอร์ชันใหม่) หรือยังครับ
      </div>
    `;
  }
}

function setupControls() {
  const refreshBtn = document.getElementById("refresh-btn");
  const audioEl = document.getElementById("bgm-audio");
  const musicBtn = document.getElementById("music-toggle-btn");
  const statusEl = document.getElementById("status-message");

  if (refreshBtn) {
    refreshBtn.addEventListener("click", loadDashboard);
  }

  if (audioEl && musicBtn) {
    const syncMusicLabel = () => {
      musicBtn.textContent = audioEl.paused ? "🎵 เปิดเพลง" : "⏸️ ปิดเพลง";
    };

    musicBtn.addEventListener("click", async () => {
      try {
        audioEl.volume = 1;
        if (audioEl.paused) {
          await audioEl.play();
          if (statusEl) {
            statusEl.textContent = "กำลังเล่นเพลงประกอบอยู่ครับ";
          }
        } else {
          audioEl.pause();
          if (statusEl) {
            statusEl.textContent = "หยุดเพลงชั่วคราวแล้วครับ";
          }
        }
        syncMusicLabel();
      } catch (err) {
        console.error("เล่นเพลงไม่ได้:", err);
        syncMusicLabel();
        if (statusEl) {
          statusEl.textContent = `เปิดเพลงไม่ได้ (${err.name}: ${err.message}) — ลองเปิดผ่าน Live Server หรือเช็กไฟล์ bgm.mp3`;
        }
      }
    });

    audioEl.addEventListener("error", () => {
      const code = audioEl.error ? audioEl.error.code : "unknown";
      if (statusEl) {
        statusEl.textContent = `โหลดไฟล์เพลงไม่สำเร็จ (Error code: ${code}) — ตรวจสอบว่าวาง bgm.mp3 ไว้ในโฟลเดอร์เดียวกับ index.html`;
      }
    });

    audioEl.addEventListener("play", syncMusicLabel);
    audioEl.addEventListener("pause", syncMusicLabel);
    syncMusicLabel();
  }
}

setupControls();
loadDashboard();

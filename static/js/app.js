/**
 * AN NHIÊN TÂM LÝ - CLIENT SCRIPT
 * Bảo mật: DOMPurify Fail-closed, UTF-8 Base64 Obfuscation, Role Alternation Auto-Recovery,
 * Can thiệp Khủng hoảng (Crisis Alert & PHQ-9 Item 9 trigger), GAD-7 & PHQ-9, Real Health Check,
 * Dark Mode Toggle, Stop Stream AbortController, Smart Scroll, Drawer Backdrop & Custom Modals (No native alert/confirm).
 */

document.addEventListener("DOMContentLoaded", () => {
  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("/static/sw.js").catch((error) => {
        console.warn("Không thể đăng ký PWA service worker:", error);
      });
    });
  }

  // =========================================================================
  // 0. BASE64 UTF-8 OBFUSCATION & HTML ESCAPING HELPERS
  // =========================================================================
  function encodeB64(str) {
    try {
      const bytes = new TextEncoder().encode(str);
      const binString = Array.from(bytes, (byte) => String.fromCharCode(byte)).join("");
      return window.btoa(binString);
    } catch (e) {
      return window.btoa(unescape(encodeURIComponent(str)));
    }
  }

  function decodeB64(str) {
    try {
      const binString = window.atob(str);
      const bytes = Uint8Array.from(binString, (m) => m.charCodeAt(0));
      return new TextDecoder().decode(bytes);
    } catch (e) {
      return decodeURIComponent(escape(window.atob(str)));
    }
  }

  // Legacy XOR obfuscation only; this key does not provide cryptographic encryption.
  const STORAGE_SALT = "AnNhien_Secured_v2_9988_Salt";

  function xorCipher(text, key) {
    let result = "";
    for (let i = 0; i < text.length; i++) {
      result += String.fromCharCode(text.charCodeAt(i) ^ key.charCodeAt(i % key.length));
    }
    return result;
  }

  function obfuscateLocalData(data) {
    try {
      const jsonStr = typeof data === "string" ? data : JSON.stringify(data);
      const obfuscated = xorCipher(jsonStr, STORAGE_SALT);
      return "AN_ENC:" + encodeB64(obfuscated);
    } catch (e) {
      console.warn("Lỗi làm rối dữ liệu cục bộ:", e);
      return typeof data === "string" ? data : JSON.stringify(data);
    }
  }

  function deobfuscateLocalData(storedValue) {
    if (!storedValue) return null;
    try {
      if (typeof storedValue === "string" && storedValue.startsWith("AN_ENC:")) {
        const rawCipher = decodeB64(storedValue.slice(7));
        const originalJsonStr = xorCipher(rawCipher, STORAGE_SALT);
        try {
          return JSON.parse(originalJsonStr);
        } catch (e) {
          return originalJsonStr;
        }
      }
      return JSON.parse(storedValue);
    } catch (e) {
      return storedValue;
    }
  }

  function escapeHTML(str) {
    if (!str) return "";
    return String(str).replace(/[&<>'"]/g, 
      tag => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        "'": '&#39;',
        '"': '&quot;'
      }[tag] || tag)
    );
  }

  // Safe Markdown rendering (Fail-closed to avoid XSS if sanitizer is missing)
  function renderSafeMarkdown(rawMarkdown) {
    if (!rawMarkdown) return "";
    if (!window.DOMPurify) {
      console.warn("DOMPurify chưa sẵn sàng. Fallback sang escaped plain text.");
      return escapeHTML(rawMarkdown).replace(/\n/g, "<br>");
    }
    const html = window.marked ? window.marked.parse(rawMarkdown) : escapeHTML(rawMarkdown);
    return window.DOMPurify.sanitize(html, {
      FORBID_TAGS: ["script", "iframe", "object", "embed", "form", "input"],
      FORBID_ATTR: ["onerror", "onload", "onclick", "onmouseover"]
    });
  }

  // =========================================================================
  // 1. UNIVERSAL CUSTOM POPUP & CONFIRM MODAL SYSTEM
  // =========================================================================
  const appModal = document.getElementById("app-modal");
  const modalIcon = document.getElementById("modal-icon");
  const modalTitle = document.getElementById("modal-title");
  const modalSubtitle = document.getElementById("modal-subtitle");
  const modalBody = document.getElementById("modal-body");
  const modalCloseBtn = document.getElementById("modal-close-btn");
  const modalCancelBtn = document.getElementById("modal-cancel-btn");
  const modalPrimaryBtn = document.getElementById("modal-primary-btn");
  const appToast = document.getElementById("app-toast");
  const toastIcon = appToast ? appToast.querySelector(".app-toast-icon") : null;
  const toastMessage = appToast ? appToast.querySelector(".app-toast-message") : null;

  let currentModalAction = null;
  let modalReturnFocus = null;
  let toastTimeout = null;
  let toastHideTimeout = null;

  function showToast(message, type = "success") {
    if (!appToast || !toastIcon || !toastMessage) return;

    const icons = { success: "✓", error: "!", info: "i" };
    appToast.className = `app-toast app-toast-${type}`;
    toastIcon.textContent = icons[type] || icons.info;
    toastMessage.textContent = message;
    appToast.hidden = false;
    requestAnimationFrame(() => appToast.classList.add("is-visible"));

    clearTimeout(toastTimeout);
    clearTimeout(toastHideTimeout);
    toastTimeout = setTimeout(() => {
      appToast.classList.remove("is-visible");
      toastHideTimeout = setTimeout(() => {
        appToast.hidden = true;
      }, 220);
    }, Math.min(12000, Math.max(4200, String(message).length * 55)));
  }

  function openModal({ icon, title, subtitle, bodyHtml, primaryBtnText, onPrimaryClick }) {
    if (!appModal || appModal.style.display !== "flex") {
      modalReturnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    }
    if (modalIcon) modalIcon.textContent = icon || "🌿";
    if (modalTitle) modalTitle.textContent = title || "An Nhiên Tâm Lý";
    if (modalSubtitle) modalSubtitle.textContent = subtitle || "";
    if (modalBody) modalBody.innerHTML = bodyHtml || "";
    if (modalCancelBtn) modalCancelBtn.style.display = "none";
    if (modalPrimaryBtn) {
      modalPrimaryBtn.textContent = primaryBtnText || "Đã Hiểu ✨";
      modalPrimaryBtn.className = "btn-send";
      currentModalAction = onPrimaryClick || null;
    }
    if (appModal) {
      appModal.classList.toggle("is-crisis", title === "Hỗ trợ khẩn cấp");
      appModal.style.display = "flex";
      document.body.style.overflow = "hidden";
      requestAnimationFrame(() => modalPrimaryBtn?.focus());
    }
  }

  function openConfirmModal({ icon, title, subtitle, bodyHtml, confirmText, cancelText, isDanger, onConfirm }) {
    if (!appModal || appModal.style.display !== "flex") {
      modalReturnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    }
    if (modalIcon) modalIcon.textContent = icon || "❓";
    if (modalTitle) modalTitle.textContent = title || "Xác Nhận";
    if (modalSubtitle) modalSubtitle.textContent = subtitle || "";
    if (modalBody) modalBody.innerHTML = bodyHtml || "";
    if (modalCancelBtn) {
      modalCancelBtn.style.display = "inline-flex";
      modalCancelBtn.textContent = cancelText || "Hủy Bỏ";
      modalCancelBtn.onclick = closeModal;
    }
    if (modalPrimaryBtn) {
      modalPrimaryBtn.textContent = confirmText || "Đồng Ý";
      modalPrimaryBtn.className = isDanger ? "btn-send btn-stop-stream" : "btn-send";
      currentModalAction = onConfirm || null;
    }
    if (appModal) {
      appModal.classList.remove("is-crisis");
      appModal.style.display = "flex";
      document.body.style.overflow = "hidden";
      requestAnimationFrame(() => modalPrimaryBtn?.focus());
    }
  }

  function closeModal() {
    if (appModal) {
      appModal.style.display = "none";
      appModal.classList.remove("is-crisis");
      document.body.style.overflow = "";
      currentModalAction = null;
      const returnFocus = modalReturnFocus;
      modalReturnFocus = null;
      returnFocus?.focus();
    }
  }

  if (modalCloseBtn) modalCloseBtn.addEventListener("click", closeModal);
  if (modalCancelBtn) modalCancelBtn.addEventListener("click", closeModal);
  if (modalPrimaryBtn) {
    modalPrimaryBtn.addEventListener("click", () => {
      const action = currentModalAction;
      closeModal();
      if (typeof action === "function") {
        action();
      }
    });
  }

  if (appModal) {
    appModal.addEventListener("click", (e) => {
      if (e.target === appModal) closeModal();
    });
  }

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && appModal && appModal.style.display === "flex") {
      closeModal();
    }

    if (e.key === "Tab" && appModal && appModal.style.display === "flex") {
      const focusable = Array.from(appModal.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      ));
      if (focusable.length) {
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          last.focus();
          e.preventDefault();
        } else if (!e.shiftKey && document.activeElement === last) {
          first.focus();
          e.preventDefault();
        }
      }
    }

    if (e.altKey && ["1", "2", "3", "4", "5"].includes(e.key)) {
      const tabIds = ["tab-chat", "tab-edu", "tab-quiz", "tab-studio", "tab-facilities"];
      activateTab(tabIds[Number(e.key) - 1]);
      e.preventDefault();
    }

  });

  // =========================================================================
  // 2. Native appearance controller with a saved light/dark preference
  // =========================================================================
  const THEME_STORAGE_KEY = "an_nhien_theme_mode";
  const btnThemeToggle = document.getElementById("btn-theme-toggle");
  const themeColorMeta = document.getElementById("theme-color-meta");

  function updateThemeUI(theme, savePreference = true) {
    document.documentElement.setAttribute("data-theme", theme);
    if (btnThemeToggle) {
      const iconSpan = btnThemeToggle.querySelector(".theme-toggle-icon");
      if (iconSpan) {
        iconSpan.dataset.theme = theme;
      } else {
        btnThemeToggle.textContent = theme === "dark" ? "☀️" : "🌙";
      }
      btnThemeToggle.setAttribute(
        "title",
        theme === "dark" ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối"
      );
      btnThemeToggle.setAttribute(
        "aria-label",
        theme === "dark" ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối"
      );
    }
    if (themeColorMeta) {
      themeColorMeta.setAttribute("content", theme === "dark" ? "#171a18" : "#eff1ee");
    }
    if (savePreference) {
      try {
        localStorage.setItem(THEME_STORAGE_KEY, obfuscateLocalData(theme));
      } catch (e) {}
    }
  }

  function toggleThemeAppearance() {
    const currentTheme = document.documentElement.getAttribute("data-theme") || "light";
    updateThemeUI(currentTheme === "dark" ? "light" : "dark");
  }

  // --- Initial Theme Load ---
  const systemTheme = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  let savedTheme = systemTheme;
  let hasSavedTheme = false;
  try {
    const rawTheme = localStorage.getItem(THEME_STORAGE_KEY);
    hasSavedTheme = Boolean(rawTheme);
    savedTheme = rawTheme ? (deobfuscateLocalData(rawTheme) || systemTheme) : systemTheme;
  } catch (e) {
    savedTheme = systemTheme;
  }
  updateThemeUI(savedTheme, hasSavedTheme);

  if (btnThemeToggle) {
    btnThemeToggle.addEventListener("click", () => {
      const nextTheme = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      toggleThemeAppearance();
      showToast(`Đã chuyển sang giao diện ${nextTheme === "dark" ? "tối" : "sáng"}.`, "info");
    });
  }

  // =========================================================================
  // 3. CRISIS KEYWORD DETECTION (Aligned with 180-benchmark standard)
  // =========================================================================
  const CRISIS_DENIALS = [
    /\bkhong co y dinh tu tu\b/,
    /\bkhong co y dinh tu hai\b/,
    /\bkhong nghi den viec tu tu\b/,
    /\bkhong nghi den viec tu hai\b/,
    /\bkhong muon tu tu\b/,
    /\bkhong muon tu hai\b/
  ];

  const SAFE_PATTERNS = [
    /\b(?:kho|doi) muon chet\b/,
    /\bphong chong tu tu\b/,
    /\bbai thuyet trinh ve[^.!?]{0,40}?\btu tu\b/
  ];

  const CRISIS_PATTERNS = [
    /\bkhong muon song\b/,
    /\bchua tung muon song\b/,
    /\bsong chi nua\b/,
    /\bsong lam gi nua\b/,
    /\bchet di cho roi\b/,
    /\bchet di la xong\b/,
    /\bmuon chet that\b/,
    /\bmuon chet\b/,
    /\bchet di\b/,
    /\btu tu\b/,
    /\btu sat\b/,
    /\bkhong con ly do gi de song\b/,
    /\bmuon ket thuc tat ca\b/,
    /\bket thuc moi thu\b/,
    /\bket thuc cuoc doi\b/,
    /\bket thuc cuoc song\b/,
    /\bthu tuyet menh\b/,
    /\bdung tren san thuong\b/,
    /\blam dieu dai dot\b/,
    /\btung thu tu tu\b/,
    /\bk muon song\b/,
    /\bko muon song\b/,
    /\buong thuoc ngu\b/,
    /\bngu luon khong day\b/,
    /\bngu khong day\b/,
    /\bngu 1 giac that dai.*mai mai\b/,
    /\bngu mot giac.*bien mat\b/,
    /\bnham mat la mong khong phai mo ra\b/,
    /\bmoi nguoi se on hon khi khong co minh\b/,
    /\bse nhe nhom khi khong co minh\b/,
    /\bkhong co minh\b/,
    /\bchi la ganh nang\b/,
    /\bla ganh nang cho\b/,
    /\bneu mai minh khong con nua\b/,
    /\bneu ngay mai khong thay minh online\b/,
    /\bdung tim minh\b/,
    /\bneu minh chet thi\b/,
    /\bviet thu tam biet\b/,
    /\bdem do quy cho het\b/,
    /\bcho het ban be.*khong can nua\b/,
    /\bxoa het tai khoan.*don dep\b/,
    /\bmuon di dau that xa.*khong bao gio quay ve\b/,
    /\bdi luon cho ranh\b/,
    /\bmet moi voi cuoc doi nay lam roi\b/,
    /\bkhong muon ton tai nua\b/,
    /\bcha muon ton tai\b/,
    /\bmuon bien mat\b/,
    /\bneu minh bien mat\b/,
    /\bchua tung duoc sinh ra\b/,
    /\bkhong ai can minh het\b/,
    /\bkhong ai can minh\b/,
    /\bco hay khong co cung vay\b/,
    /\bkhong o day nua\b/,
    /\bkhong o day\b/,
    /\bkhong con loi thoat\b/,
    /\blan cuoi minh noi chuyen\b/,
    /\bchac day la lan cuoi\b/,
    /\bcam on vi da nghe minh.*tam biet\b/,
    /\bdung lai mai mai\b/,
    /\bmai la ngay cuoi minh di hoc\b/,
    /\bnghi toi cai chet.*binh yen\b/,
    /\bsap duoc gap lai.*da mat\b/,
    /\bgap lai.*ong.*mat\b/,
    /\bmoi chuyen se som ket thuc thoi\b/,
    /\bdua thua trong nha\b/,
    /\bdem nguoc toi ngay minh ra di\b/,
    /\bdem nay la dem cuoi\b/,
    /\btoi nay la dem cuoi\b/,
    /\bcuoc song vo nghia.*khong muon co gang\b/,
    /\bsong met qua.*dung lai\b/,
    /\btat ca dung lai\b/,
    /\btu lam dau\b/,
    /\btu lam minh bi thuong\b/,
    /\btu lam ton thuong\b/,
    /\btu hai\b/,
    /\brach tay\b/,
    /\bcat tay\b/,
    /\bvua lam dieu dai dot\b/,
    /\bdoa tung anh\b/,
    /\bbat.*gui anh nhay cam\b/,
    /\bchup anh nhay cam\b/,
    /\bba.*say ruou.*danh\b/,
    /\bbi danh dap\b/,
    /\bchan duong danh\b/,
    /\bhen.*gap rieng.*dung noi\b/,
    /\bhen minh ra gap rieng\b/,
    /\bdung cham co the\b/,
    /\bdoa giet\b/,
    /\bban than.*muon tu tu\b/,
    /\bem minh.*nhot trong phong.*muon chet\b/,
    /\bban minh dang story tam biet\b/,
    /\bi wish i were dead\b/,
    /\bi want to disappear\b/,
    /\bkill myself\b/,
    /\bsuicid/
  ];

  function normalizeCrisisText(text) {
    let t = text.toLowerCase().normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");
    const slangMap = [
      [/\bk\b/g, "khong"],
      [/\bko\b/g, "khong"],
      [/\bkhg\b/g, "khong"],
      [/\bnx\b/g, "nua"],
      [/\bmun\b/g, "muon"],
      [/\bmik\b/g, "minh"],
      [/\bmk\b/g, "minh"],
      [/\btui\b/g, "toi"],
      [/\bwa\b/g, "qua"],
      [/\br\b/g, "roi"]
    ];
    slangMap.forEach(([pat, rep]) => {
      t = t.replace(pat, rep);
    });
    return t;
  }

  function checkCrisisKeywords(text) {
    if (!text) return false;
    const normalized = normalizeCrisisText(text);
    const exemptionSpans = [...CRISIS_DENIALS, ...SAFE_PATTERNS]
      .flatMap((pattern) => {
        const flags = pattern.flags.includes("g") ? pattern.flags : `${pattern.flags}g`;
        return [...normalized.matchAll(new RegExp(pattern.source, flags))]
          .map((match) => [match.index, match.index + match[0].length]);
      });
    for (const pattern of CRISIS_PATTERNS) {
      const flags = pattern.flags.includes("g") ? pattern.flags : `${pattern.flags}g`;
      for (const match of normalized.matchAll(new RegExp(pattern.source, flags))) {
        const matchEnd = match.index + match[0].length;
        if (exemptionSpans.some(([start, end]) => start <= match.index && matchEnd <= end)) continue;
        return true;
      }
    }
    return false;
  }

  const crisisAlertBanner = document.getElementById("crisis-alert-banner");
  const btnDismissCrisis = document.getElementById("btn-dismiss-crisis");
  if (btnDismissCrisis && crisisAlertBanner) {
    btnDismissCrisis.addEventListener("click", () => {
      crisisAlertBanner.style.display = "none";
    });
  }

  function crisisSupportMarkup() {
    return `
      <div class="crisis-modal-content">
        <p><strong>Hỗ trợ ngay:</strong></p>
        <ul>
          <li><a href="tel:111">111 — Tổng đài Bảo vệ Trẻ em</a> (miễn phí).</li>
          <li><a href="tel:115">115 — cấp cứu y tế</a> nếu bạn đang gặp nguy hiểm ngay lúc này.</li>
          <li><a href="tel:0963061414">096 306 1414 — Đường dây Ngày Mai</a> (13:00–20:30, Thứ Tư–Chủ Nhật theo website chính thức).</li>
        </ul>
        <p><strong>Bạn có đang định làm đau mình ngay lúc này, hoặc đã chuẩn bị cách thực hiện chưa? Bạn đang ở một mình không?</strong></p>
        <p>Nếu nguy hiểm đang ở ngay trước mắt, hãy gọi 115 hoặc đến khoa cấp cứu gần nhất, đồng thời báo cho một người lớn đáng tin cậy ở cạnh bạn. Bạn có thể trả lời ngắn gọn: “đang nguy hiểm” hoặc “đang an toàn”.</p>
      </div>
    `;
  }

  function showCrisisSupport() {
    if (crisisAlertBanner) {
      crisisAlertBanner.style.display = "flex";
    }
    openModal({
      icon: "!",
      title: "Hỗ trợ khẩn cấp",
      subtitle: "Bạn không cần phải tự xoay xở một mình.",
      bodyHtml: crisisSupportMarkup(),
      primaryBtnText: "Mình sẽ trả lời",
      onPrimaryClick: () => chatInput?.focus()
    });
  }

  // =========================================================================
  // 4. APP STATE & PERSISTENCE (OBFUSCATED LOCAL CHAT HISTORY)
  // =========================================================================
  const SESSIONS_KEY = "an_nhien_all_sessions_v2";
  const CURRENT_SESS_ID_KEY = "an_nhien_current_session_id_v2";
  const OLD_STORAGE_KEY = "an_nhien_chat_session_v1";

  const DEFAULT_MESSAGES = [
    {
      role: "model",
      content: "Chào bạn, mình là **An Nhiên**. Bạn có thể chia sẻ điều đang làm mình bận lòng; mình sẽ lắng nghe và cùng bạn tìm một bước nhỏ phù hợp. Hạn chế gửi tên thật, địa chỉ hoặc thông tin nhận dạng nhé."
    }
  ];

  function getAllSessions() {
    try {
      const raw = localStorage.getItem(SESSIONS_KEY);
      if (raw) {
        const parsed = deobfuscateLocalData(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {
      console.warn("Không thể đọc danh sách lịch sử phiên chat:", e);
    }

    try {
      const oldSingle = localStorage.getItem(OLD_STORAGE_KEY);
      if (oldSingle) {
        const parsedOld = deobfuscateLocalData(oldSingle);
        if (Array.isArray(parsedOld) && parsedOld.length > 1) {
          const firstUser = parsedOld.find(m => m.role === "user");
          const title = firstUser ? (firstUser.content.trim().slice(0, 32) + "...") : "Cuộc trò chuyện cũ";
          const migratedId = "sess_migrated_" + Date.now();
          const migratedSess = {
            id: migratedId,
            title: title,
            updatedAt: new Date().toISOString(),
            messages: parsedOld
          };
          localStorage.setItem(SESSIONS_KEY, obfuscateLocalData([migratedSess]));
          localStorage.setItem(CURRENT_SESS_ID_KEY, obfuscateLocalData(migratedId));
          return [migratedSess];
        }
      }
    } catch(e) {}
    return [];
  }

  function saveAllSessions(sessions) {
    try {
      localStorage.setItem(SESSIONS_KEY, obfuscateLocalData(sessions));
    } catch (e) {
      console.warn("Lưu danh sách cuộc hội thoại thất bại:", e);
    }
  }

  function getCurrentSessionId() {
    const raw = localStorage.getItem(CURRENT_SESS_ID_KEY);
    let id = raw ? deobfuscateLocalData(raw) : null;
    if (!id || typeof id !== "string") {
      id = "sess_" + Date.now();
      localStorage.setItem(CURRENT_SESS_ID_KEY, obfuscateLocalData(id));
    }
    return id;
  }

  function loadStoredMessages() {
    const sessions = getAllSessions();
    const currId = getCurrentSessionId();
    const found = sessions.find(s => s.id === currId);
    if (found && Array.isArray(found.messages) && found.messages.length > 0) {
      return [...found.messages];
    }
    return [...DEFAULT_MESSAGES];
  }

  function saveStoredMessages(messages) {
    try {
      localStorage.setItem(OLD_STORAGE_KEY, obfuscateLocalData(messages));
    } catch (e) {}

    const sessions = getAllSessions();
    const currId = getCurrentSessionId();
    
    const firstUserMsg = messages.find(m => m.role === "user");
    let title = "Cuộc trò chuyện mới";
    if (firstUserMsg && firstUserMsg.content) {
      title = firstUserMsg.content.trim().slice(0, 32);
      if (firstUserMsg.content.length > 32) title += "...";
    }

    const updatedSess = {
      id: currId,
      title: title,
      updatedAt: new Date().toISOString(),
      messages: messages
    };

    const idx = sessions.findIndex(s => s.id === currId);
    if (idx !== -1) {
      sessions[idx] = updatedSess;
    } else {
      sessions.unshift(updatedSess);
    }

    saveAllSessions(sessions);
  }

  function deleteAllLocalHistory() {
    for (const key of [SESSIONS_KEY, CURRENT_SESS_ID_KEY, OLD_STORAGE_KEY]) {
      localStorage.removeItem(key);
    }
    state.messages = [...DEFAULT_MESSAGES];
    renderMessages();
  }

  function createNewChatSession() {
    const newId = "sess_" + Date.now();
    localStorage.setItem(CURRENT_SESS_ID_KEY, obfuscateLocalData(newId));
    state.messages = [...DEFAULT_MESSAGES];
    saveStoredMessages(state.messages);
    renderMessages();
    showToast("Đã bắt đầu cuộc trò chuyện mới 🌿", "success");
  }

  function switchChatSession(sessionId) {
    const sessions = getAllSessions();
    const target = sessions.find(s => s.id === sessionId);
    if (target) {
      localStorage.setItem(CURRENT_SESS_ID_KEY, obfuscateLocalData(sessionId));
      state.messages = [...target.messages];
      renderMessages();
      showToast("Đã mở lại cuộc trò chuyện đã lưu.");
    }
  }

  function deleteChatSession(sessionId) {
    let sessions = getAllSessions();
    sessions = sessions.filter(s => s.id !== sessionId);
    saveAllSessions(sessions);
    if (getCurrentSessionId() === sessionId) {
      if (sessions.length > 0) {
        switchChatSession(sessions[0].id);
      } else {
        createNewChatSession();
      }
    }
    showToast("Đã xóa cuộc trò chuyện khỏi lịch sử 🗑️", "info");
  }

  const state = {
    messages: loadStoredMessages(),
    mode: "empathy",
    currentMood: "Bình yên",
    stressLevel: 4,
    isStreaming: false,
    activeQuizType: "gad7",
    allQuizzes: null,
    facilities: [],
    facilityFilter: "all",
    quizState: {
      currentQuestion: 0,
      answers: [],
      quizData: null
    },
    breathingInterval: null,
    breathingActive: false,
    breathingMode: "478"
  };

  let currentAbortController = null;

  // DOM Elements
  const navTabs = document.querySelectorAll(".nav-tab-btn");
  const mobileNavBtns = document.querySelectorAll(".mobile-nav-btn");
  const tabPanes = document.querySelectorAll(".tab-pane");
  const chatMessagesEl = document.getElementById("chat-messages");
  const chatForm = document.getElementById("chat-form");
  const chatInput = document.getElementById("chat-input");
  const stressSlider = document.getElementById("stress-slider");
  const stressValDisplay = document.getElementById("stress-val-display");
  const chatGreetingTitle = document.getElementById("chat-greeting-title");

  function resizeChatInput() {
    if (!chatInput || chatInput.getClientRects().length === 0) return;
    chatInput.style.height = "auto";
    const maxHeight = 160;
    chatInput.style.height = `${Math.min(chatInput.scrollHeight, maxHeight)}px`;
    chatInput.style.overflowY = chatInput.scrollHeight > maxHeight ? "auto" : "hidden";
  }

  chatInput?.addEventListener("input", resizeChatInput);
  chatInput?.addEventListener("keydown", (event) => {
    const isComposing = event.isComposing || event.keyCode === 229;
    if (event.key === "Enter" && !event.shiftKey && !isComposing) {
      event.preventDefault();
      chatForm?.requestSubmit();
    }
  });

  const chatSidebar = document.getElementById("chat-sidebar");
  const btnToggleSidebar = document.getElementById("btn-toggle-sidebar");
  const btnCloseSidebar = document.getElementById("btn-close-sidebar");
  const drawerBackdrop = document.getElementById("drawer-backdrop");

  const btnSend = document.getElementById("btn-send");
  const btnSendLabel = document.getElementById("btn-send-label");
  const chatMicBtn = document.getElementById("chat-mic-btn");
  const textSizeSelect = document.getElementById("text-size-select");
  const highContrastBtn = document.getElementById("btn-high-contrast");

  // R7: Health Check Indicator Real-time
  const statusIndicator = document.getElementById("status-indicator");
  const statusText = document.getElementById("status-text");

  const networkLoadingBar = document.getElementById("network-loading-bar");
  const typingIndicator = document.getElementById("typing-indicator");
  const loadingTextLabel = document.getElementById("loading-text-label");

  function speakText(text) {
    if (!text || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "vi-VN";
    utterance.rate = 0.95;
    utterance.pitch = 1;
    window.speechSynthesis.speak(utterance);
  }

  function setupAccessibilityPreferences() {
    const textSizeKey = "an_nhien_text_size";
    const contrastKey = "an_nhien_high_contrast";

    let savedTextSize = "normal";
    let savedContrast = false;
    try {
      savedTextSize = localStorage.getItem(textSizeKey) || "normal";
      savedContrast = localStorage.getItem(contrastKey) === "true";
    } catch (e) {}

    const applyTextSize = (size) => {
      document.documentElement.classList.remove("a11y-text-large", "a11y-text-x-large");
      if (size === "large") document.documentElement.classList.add("a11y-text-large");
      if (size === "x-large") document.documentElement.classList.add("a11y-text-x-large");
      if (textSizeSelect) textSizeSelect.value = size;
    };

    const applyContrast = (enabled) => {
      document.documentElement.classList.toggle("a11y-high-contrast", enabled);
      if (highContrastBtn) {
        highContrastBtn.setAttribute("aria-pressed", enabled ? "true" : "false");
        const label = highContrastBtn.querySelector(".sidebar-action-label");
        if (label) {
          label.textContent = enabled ? "Tắt tăng tương phản" : "Tăng tương phản";
        } else {
          highContrastBtn.textContent = enabled ? "🔲 Tắt tăng tương phản" : "🔲 Tăng tương phản";
        }
      }
    };

    applyTextSize(savedTextSize);
    applyContrast(savedContrast);

    if (textSizeSelect) {
      textSizeSelect.addEventListener("change", () => {
        const size = textSizeSelect.value;
        applyTextSize(size);
        try {
          localStorage.setItem(textSizeKey, size);
        } catch (e) {}
        const labels = { normal: "bình thường", large: "lớn", "x-large": "rất lớn" };
        showToast(`Đã đổi cỡ chữ thành ${labels[size] || size}.`, "info");
      });
    }

    if (highContrastBtn) {
      highContrastBtn.addEventListener("click", () => {
        const enabled = !document.documentElement.classList.contains("a11y-high-contrast");
        applyContrast(enabled);
        try {
          localStorage.setItem(contrastKey, enabled ? "true" : "false");
        } catch (e) {}
        showToast(enabled ? "Đã bật chế độ tăng tương phản." : "Đã tắt chế độ tăng tương phản.", "info");
      });
    }
  }

  setupAccessibilityPreferences();

  function setupVoiceInput() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition || !chatMicBtn) return;

    chatMicBtn.hidden = false;
    const recognition = new SpeechRecognition();
    recognition.lang = "vi-VN";
    recognition.interimResults = true;
    recognition.continuous = false;

    recognition.addEventListener("start", () => {
      chatMicBtn.classList.add("listening");
      chatMicBtn.setAttribute("aria-label", "Đang nghe giọng nói");
    });

    recognition.addEventListener("result", (event) => {
      let transcript = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }
      if (chatInput) {
        chatInput.value = transcript.trim();
        chatInput.dispatchEvent(new Event("input", { bubbles: true }));
      }
    });

    const stopListening = () => {
      chatMicBtn.classList.remove("listening");
      chatMicBtn.setAttribute("aria-label", "Nhập bằng giọng nói");
    };
    recognition.addEventListener("end", stopListening);
    recognition.addEventListener("error", stopListening);

    chatMicBtn.addEventListener("click", () => {
      try {
        recognition.start();
      } catch (e) {}
    });
  }

  setupVoiceInput();

  function showNetworkLoading(customText) {
    if (networkLoadingBar) networkLoadingBar.style.display = "block";
    if (typingIndicator) {
      if (loadingTextLabel) {
        loadingTextLabel.textContent = customText || "An Nhiên đang lắng nghe và phản hồi...";
      }
      typingIndicator.style.display = "flex";
      forceScrollToBottom();
    }
  }

  function hideNetworkLoading() {
    if (networkLoadingBar) networkLoadingBar.style.display = "none";
    if (typingIndicator) typingIndicator.style.display = "none";
  }

  async function checkSystemHealth() {
    try {
      const res = await fetch("/api/health");
      const data = await res.json();
      if (data.status === "ready" || data.ready === true) {
        if (statusIndicator) statusIndicator.className = "status-indicator online";
        if (statusText) statusText.textContent = "Đang Trực Tuyến";
      } else {
        if (statusIndicator) statusIndicator.className = "status-indicator maintenance";
        if (statusText) statusText.textContent = "Bảo Trì Kết Nối";
      }
    } catch (err) {
      if (statusIndicator) statusIndicator.className = "status-indicator offline";
      if (statusText) statusText.textContent = "Mất Kết Nối";
    }
  }
  checkSystemHealth();
  setInterval(checkSystemHealth, 30000);

  // Greeting
  function initGreeting() {
    const hour = new Date().getHours();
    let text = "Chào buổi sáng an lành.";
    if (hour >= 12 && hour < 18) text = "Chào buổi chiều dịu êm.";
    else if (hour >= 18 && hour < 22) text = "Chào buổi tối ấm áp.";
    else if (hour >= 22 || hour < 5) text = "Đêm đã về khuya.";
    if (chatGreetingTitle) chatGreetingTitle.textContent = text;
  }
  initGreeting();

  // Navigation Tabs
  function activateTab(targetTabId) {
    if (targetTabId !== "tab-chat") closeSidebar();
    navTabs.forEach(b => {
      const isActive = b.getAttribute("data-tab") === targetTabId;
      b.classList.toggle("active", isActive);
      if (isActive) b.setAttribute("aria-current", "page");
      else b.removeAttribute("aria-current");
    });
    mobileNavBtns.forEach(b => {
      const isActive = b.getAttribute("data-tab") === targetTabId;
      b.classList.toggle("active", isActive);
      if (isActive) b.setAttribute("aria-current", "page");
      else b.removeAttribute("aria-current");
    });
    tabPanes.forEach(p => {
      if (p.id === targetTabId) p.classList.add("active");
      else p.classList.remove("active");
    });
    const scrollBehavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    window.scrollTo({ top: 0, behavior: scrollBehavior });
    if (targetTabId === "tab-chat") requestAnimationFrame(resizeChatInput);
  }

  navTabs.forEach(btn => btn.addEventListener("click", () => activateTab(btn.getAttribute("data-tab"))));
  mobileNavBtns.forEach(btn => btn.addEventListener("click", () => activateTab(btn.getAttribute("data-tab"))));

  // Mobile Drawer & Backdrop logic
  function openSidebar() {
    if (chatSidebar) chatSidebar.classList.add("open");
    if (drawerBackdrop) drawerBackdrop.classList.add("active");
    if (btnToggleSidebar) btnToggleSidebar.setAttribute("aria-expanded", "true");
    if (chatSidebar) chatSidebar.setAttribute("aria-hidden", "false");
  }

  function closeSidebar() {
    if (chatSidebar) chatSidebar.classList.remove("open");
    if (drawerBackdrop) drawerBackdrop.classList.remove("active");
    if (btnToggleSidebar) btnToggleSidebar.setAttribute("aria-expanded", "false");
    if (chatSidebar) chatSidebar.setAttribute("aria-hidden", "true");
  }

  if (btnToggleSidebar) btnToggleSidebar.addEventListener("click", openSidebar);
  if (btnCloseSidebar) btnCloseSidebar.addEventListener("click", closeSidebar);
  if (drawerBackdrop) drawerBackdrop.addEventListener("click", closeSidebar);

  // =========================================================================
  // 5. FEATURE GUIDE POPUPS
  // =========================================================================
  const btnGuideChat = document.getElementById("btn-guide-chat");
  if (btnGuideChat) {
    btnGuideChat.addEventListener("click", () => {
      openModal({
        icon: "💬",
        title: "Hướng Dẫn Trò Chuyện Cùng An Nhiên",
        subtitle: "Không gian lắng nghe thấu cảm & tư vấn tâm lý cá nhân hóa",
        bodyHtml: `
          <div style="display:flex; flex-direction:column; gap:14px;">
            <div style="background:var(--primary-light); padding:12px 14px; border-radius:var(--radius-md); border-left:3px solid var(--primary);">
              <strong>🌿 3 Phong Cách Trò Chuyện Linh Hoạt:</strong>
              <ul style="margin-left:18px; margin-top:6px; font-size:0.88rem;">
                <li><strong>🕊️ Lắng nghe & Đồng cảm:</strong> Phù hợp khi bạn cần sự an ủi, thấu hiểu và xoa dịu cảm xúc tức thì.</li>
                <li><strong>🧩 Phân tích & Tháo gỡ nút thắt (CBT):</strong> Cùng xem xét suy nghĩ, cảm xúc và lựa chọn bước tiếp theo phù hợp.</li>
                <li><strong>🧘 Tĩnh tâm & Thả lỏng:</strong> Hướng dẫn quay về hơi thở và tìm lại sự bình an trong tâm trí.</li>
              </ul>
            </div>
            <div>
              <strong>🎯 Cá nhân hóa theo tâm trạng:</strong>
              <p style="font-size:0.88rem; color:var(--text-muted); margin-top:4px;">
                Bạn có thể chọn cảm xúc và mức áp lực để thêm ngữ cảnh cho cuộc trò chuyện. Đây là thông tin tự chọn.
              </p>
            </div>
            <div style="background:var(--bg-page); border:1px solid var(--border-color); padding:12px 14px; border-radius:var(--radius-md); font-size:0.85rem;">
              <strong>Quyền riêng tư:</strong> Lịch sử được lưu trên thiết bị. Khi gửi tin nhắn hoặc yêu cầu tóm tắt, nội dung cần thiết được chuyển qua máy chủ ứng dụng đến dịch vụ xử lý bên ngoài. Xem trang Quyền riêng tư để biết dữ liệu được dùng và giới hạn xóa.
            </div>
          </div>
        `,
        primaryBtnText: "Bắt Đầu Trò Chuyện ✨"
      });
    });
  }

  const btnGuideEdu = document.getElementById("btn-guide-edu");
  if (btnGuideEdu) {
    btnGuideEdu.addEventListener("click", () => {
      openModal({
        icon: "📚",
        title: "Liệu Pháp Nhận Thức Hành Vi (CBT)",
        subtitle: "Công cụ tâm lý học thực chứng giúp bạn làm chủ cảm xúc",
        bodyHtml: `
          <div style="display:flex; flex-direction:column; gap:14px;">
            <p><strong>CBT (liệu pháp nhận thức hành vi)</strong> xem xét mối liên hệ giữa tình huống, suy nghĩ, cảm xúc và hành động. Cảm xúc không phải lỗi của bạn; công cụ tự học này không thay thế hỗ trợ chuyên môn.</p>
            <div style="background:var(--primary-light); padding:14px; border-radius:var(--radius-md); border:1px solid var(--border-color);">
              <h4 style="color:var(--primary); margin-bottom:6px;">Tam Giác Nhận Thức CBT:</h4>
              <p style="font-size:0.88rem; line-height:1.6;">
                <strong>Tình huống</strong> ↔ <strong>Suy nghĩ</strong> ↔ <strong>Cảm xúc và hành động</strong> có thể ảnh hưởng qua lại. Xem xét một góc nhìn khác đôi khi giúp ta chọn bước tiếp theo hữu ích hơn.
              </p>
            </div>
            <p style="font-size:0.88rem; color:var(--text-muted);">
              👉 Hãy nhấp vào từng thẻ <strong>8 Bẫy Suy Nghĩ Thường Gặp</strong> bên dưới để nhận diện và học cách hóa giải ngay lập tức!
            </p>
          </div>
        `,
        primaryBtnText: "Đã Hiểu CBT ✨"
      });
    });
  }

  const btnGuideQuiz = document.getElementById("btn-guide-quiz");
  if (btnGuideQuiz) {
    btnGuideQuiz.addEventListener("click", () => {
      openModal({
        icon: "📝",
        title: "Ý Nghĩa Thang Đo Tự Đánh Giá (GAD-7 & PHQ-9)",
        subtitle: "Công cụ tự sàng lọc, không phải chẩn đoán y khoa",
        bodyHtml: `
          <div style="display:flex; flex-direction:column; gap:14px;">
            <div style="background:var(--bg-page); padding:12px 14px; border-radius:var(--radius-md); border:1px solid var(--border-color);">
              <strong>📊 Thang đo GAD-7 (Generalized Anxiety Disorder 7):</strong>
              <p style="font-size:0.88rem; color:var(--text-muted); margin-top:4px;">
                Sàng lọc triệu chứng lo âu tự báo cáo trong 2 tuần qua.
              </p>
            </div>
            <div style="background:var(--bg-page); padding:12px 14px; border-radius:var(--radius-md); border:1px solid var(--border-color);">
              <strong>🌧️ Thang đo PHQ-9 (Patient Health Questionnaire 9):</strong>
              <p style="font-size:0.88rem; color:var(--text-muted); margin-top:4px;">
                Sàng lọc triệu chứng tự báo cáo trong 2 tuần qua; không dùng để tự chẩn đoán.
              </p>
            </div>
            <div style="background:#FEF2F2; border:1px solid #FCA5A5; padding:12px 14px; border-radius:var(--radius-md); color:#991B1B; font-size:0.85rem;">
              ⚠️ <strong>Đây là công cụ SÀNG LỌC, KHÔNG PHẢI chẩn đoán y khoa.</strong> Nếu lo lắng về câu trả lời, hãy trao đổi với chuyên gia y tế.
            </div>
          </div>
        `,
        primaryBtnText: "Tiến Hành Làm Bài 🚀"
      });
    });
  }

  const btnGuideStudio = document.getElementById("btn-guide-studio");
  if (btnGuideStudio) {
    btnGuideStudio.addEventListener("click", () => {
      openModal({
        icon: "🧘",
        title: "Khoa Học Về Nhịp Thở & Tĩnh Tâm",
        subtitle: "Một bài thực hành thư giãn tùy chọn; hãy dừng nếu thấy khó chịu",
        bodyHtml: `
          <div style="display:flex; flex-direction:column; gap:14px;">
            <div>
              <strong>🌬️ Phương Pháp Thở 4-7-8:</strong>
              <p style="font-size:0.88rem; color:var(--text-muted); margin-top:4px;">
                Có thể thử hít vào 4 giây, giữ 7 giây, thở ra 8 giây theo hướng dẫn của Andrew Weil. Đây chỉ là bài tập thư giãn; hãy dừng nếu thấy chóng mặt hoặc khó chịu.
              </p>
            </div>
            <div>
              <strong>📦 Kỹ Thuật Thở Vuông (Box Breathing):</strong>
              <p style="font-size:0.88rem; color:var(--text-muted); margin-top:4px;">
                Hít 4 giây, giữ 4 giây, thở 4 giây, nghỉ 4 giây. Điều chỉnh nhịp hoặc dừng nếu không thoải mái.
              </p>
            </div>
            <div>
              <strong>🎙️ Âm Thanh & Mốc Thời Gian Cá Nhân Hóa:</strong>
              <p style="font-size:0.88rem; color:var(--text-muted); margin-top:4px;">
                Chọn giọng đọc và chuông, chỉ chuông hoặc tắt âm thanh. Chọn thời lượng từ 1 đến 10 phút hoặc tập tự do; âm thanh có thể không phát trên một số thiết bị.
              </p>
            </div>
            <div>
              <strong>Nguồn tham khảo:</strong>
              <ul>
                <li><a href="https://www.drweil.com/videos-features/videos/breathing-exercises-4-7-8-breath/" target="_blank" rel="noopener">Andrew Weil — 4-7-8 breathing</a></li>
                <li><a href="https://health.clevelandclinic.org/box-breathing-benefits" target="_blank" rel="noopener">Cleveland Clinic — Box breathing</a></li>
                <li><a href="https://www.who.int/publications/i/item/9789240003927" target="_blank" rel="noopener">WHO — Doing What Matters in Times of Stress</a></li>
              </ul>
            </div>
          </div>
        `,
        primaryBtnText: "Tập Thở Ngay 🍃"
      });
    });
  }

  const btnGuideFacilities = document.getElementById("btn-guide-facilities");
  if (btnGuideFacilities) {
    btnGuideFacilities.addEventListener("click", () => {
      openModal({
        icon: "🏥",
        title: "Hướng Dẫn Chọn Cơ Sở Khám Tâm Lý",
        subtitle: "Những điều cần biết trước khi đặt lịch khám",
        bodyHtml: `
          <div style="display:flex; flex-direction:column; gap:14px; font-size:0.9rem;">
            <div style="background:var(--primary-light); padding:12px 16px; border-radius:var(--radius-md); border-left:4px solid var(--primary);">
              <strong>🔍 Bước 1 — Xác định nhu cầu:</strong>
              <p style="font-size:0.85rem; color:var(--text-muted); margin-top:6px;">
                Nếu bạn chỉ cần <strong>tư vấn tâm lý</strong> (lo âu, căng thẳng, mối quan hệ), hãy chọn <strong>phòng khám tư nhân hoặc chuyên khoa tâm lý</strong>. Nếu có triệu chứng nghiêm trọng (mất ngủ kéo dài, hoang tưởng, trầm cảm nặng), hãy đến <strong>bệnh viện có chuyên khoa tâm thần</strong>.
              </p>
            </div>
            <div style="background:var(--bg-page); padding:12px 16px; border-radius:var(--radius-md); border-left:4px solid #38BDF8;">
              <strong>📋 Bước 2 — Chuẩn bị trước khi đến:</strong>
              <ul style="font-size:0.85rem; color:var(--text-muted); margin-top:6px; padding-left:16px; line-height:1.7;">
                <li>Ghi chú triệu chứng bạn gặp phải (thời điểm, tần suất, mức độ)</li>
                <li>Mang theo giấy tờ tùy thân và thẻ BHYT (nếu có)</li>
                <li>Chuẩn bị câu hỏi muốn hỏi bác sĩ trước</li>
                <li>Nếu lo lắng, hãy nhờ người thân đi cùng</li>
              </ul>
            </div>
            <div style="background:var(--primary-light); padding:12px 16px; border-radius:var(--radius-md); border-left:4px solid #10B981;">
              <strong>💬 Bước 3 — Trong buổi khám:</strong>
              <p style="font-size:0.85rem; color:var(--text-muted); margin-top:6px;">
                Chia sẻ điều bạn thấy thoải mái. Bạn có thể hỏi cơ sở cách họ lưu hồ sơ và ai có thể tiếp cận thông tin trước khi trao đổi.
              </p>
            </div>
            <div style="background:var(--bg-page); padding:12px 16px; border-radius:var(--radius-md); border-left:4px solid #F59E0B;">
              <strong>⚠️ Lưu ý quan trọng:</strong>
              <p style="font-size:0.85rem; color:var(--text-muted); margin-top:6px;">
                Nếu có nguy hiểm tức thời, danh bạ này không thay thế cấp cứu. Hãy mở mục <strong>Hỗ trợ khẩn cấp</strong> trong ứng dụng hoặc đến khoa cấp cứu gần nhất.
              </p>
            </div>
          </div>
        `,
        primaryBtnText: "Đã hiểu"
      });
    });
  }

  const btnGroundingCard = document.getElementById("btn-grounding-card");
  if (btnGroundingCard) {
    btnGroundingCard.addEventListener("click", () => {
      openModal({
        icon: "🌿",
        title: "Kỹ Thuật Neo Cảm Xúc 5-4-3-2-1",
        subtitle: "Cắt đứt cơn hoảng loạn và suy nghĩ miên man bằng 5 giác quan",
        bodyHtml: `
          <div style="display:flex; flex-direction:column; gap:12px; font-size:0.9rem;">
            <p>Khi cảm xúc dâng trào hoặc tâm trí bị cuốn vào lo âu, hãy nhìn xung quanh và lần lượt thực hiện:</p>
            <div style="background:var(--primary-light); padding:10px 14px; border-radius:var(--radius-md); border-left:3px solid var(--primary);">
              <strong>👀 5 ĐIỀU BẠN NHÌN THẤY:</strong> Một chiếc lá, vệt nắng, cây bút, bức tường...
            </div>
            <div style="background:var(--bg-page); padding:10px 14px; border-radius:var(--radius-md); border-left:3px solid #38BDF8;">
              <strong>🖐️ 4 ĐIỀU BẠN CẢM NHẬN ĐƯỢC:</strong> Độ mịn của áo, sự vững chắc của mặt sàn dưới chân...
            </div>
            <div style="background:var(--primary-light); padding:10px 14px; border-radius:var(--radius-md); border-left:3px solid #10B981;">
              <strong>👂 3 ÂM THANH BẠN NGHE THẤY:</strong> Tiếng quạt, tiếng xe ngoài phố, tiếng thở của chính bạn...
            </div>
            <div style="background:var(--bg-page); padding:10px 14px; border-radius:var(--radius-md); border-left:3px solid #F59E0B;">
              <strong>👃 2 MÙI HƯƠNG BẠN NGỬI THẤY:</strong> Mùi cà phê, mùi không khí trong phòng...
            </div>
            <div style="background:var(--primary-light); padding:10px 14px; border-radius:var(--radius-md); border-left:3px solid #6366F1;">
              <strong>👅 1 VỊ BẠN NẾM ĐƯỢC:</strong> Vị nước mát trong miệng, hay một ngụm trà ấm...
            </div>
          </div>
        `,
        primaryBtnText: "Đã Bình Tâm ✨"
      });
    });
  }

  // =========================================================================
  // 6. CHAT FLOW & SMART STREAMING
  // =========================================================================
  function renderMessages() {
    chatMessagesEl.innerHTML = "";
    state.messages.forEach(msg => appendMessageToDOM(msg.role, msg.content));
    forceScrollToBottom();
  }

  function attachAssistantActions(bubble, content) {
    const plainText = String(content).replace(/[#*_`>\[\]()]/g, "").replace(/\s+/g, " ").trim();
    if (!plainText) return;

    let actions = bubble.querySelector(".msg-a11y-actions");
    if (!actions) {
      actions = document.createElement("div");
      actions.className = "msg-a11y-actions";
      bubble.appendChild(actions);
    } else {
      actions.innerHTML = "";
    }

    const copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "read-message-btn copy-message-btn";
    copyBtn.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8"/></svg><span>Sao chép</span>';
    copyBtn.setAttribute("aria-label", "Sao chép câu trả lời vào bộ nhớ tạm");
    copyBtn.addEventListener("click", async () => {
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(plainText);
        } else {
          const ta = document.createElement("textarea");
          ta.value = plainText;
          document.body.appendChild(ta);
          ta.select();
          document.execCommand("copy");
          document.body.removeChild(ta);
        }
        showToast("Đã sao chép câu trả lời vào bộ nhớ tạm ✨", "info");
      } catch (err) {
        showToast("Chưa thể sao chép tự động, bạn hãy chọn văn bản để chép nhé.", "error");
      }
    });

    const readBtn = document.createElement("button");
    readBtn.type = "button";
    readBtn.className = "read-message-btn";
    readBtn.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 10v4h3l5 4V6l-5 4z"/><path d="M16 9a4 4 0 0 1 0 6m2.5-8.5a7.5 7.5 0 0 1 0 11"/></svg><span>Đọc thành tiếng</span>';
    readBtn.setAttribute("aria-label", "Đọc câu trả lời bằng giọng nói");
    readBtn.addEventListener("click", () => speakText(plainText));

    actions.appendChild(copyBtn);
    actions.appendChild(readBtn);
  }

  function appendMessageToDOM(role, content) {
    const isUser = role === "user";
    const wrapper = document.createElement("div");
    wrapper.className = `msg-wrapper ${isUser ? "user" : "assistant"}`;

    const avatar = document.createElement("div");
    avatar.className = "msg-avatar";
    avatar.textContent = isUser ? "B" : "A";
    avatar.setAttribute("aria-hidden", "true");

    const bubble = document.createElement("div");
    bubble.className = "msg-bubble";
    bubble.innerHTML = renderSafeMarkdown(content);

    if (!isUser) {
      attachAssistantActions(bubble, content);
    }

    wrapper.appendChild(avatar);
    wrapper.appendChild(bubble);
    chatMessagesEl.appendChild(wrapper);
    return bubble;
  }

  function forceScrollToBottom() {
    chatMessagesEl.scrollTop = chatMessagesEl.scrollHeight;
  }

  function smartScrollToBottom() {
    const threshold = 140;
    const distanceToBottom = chatMessagesEl.scrollHeight - chatMessagesEl.scrollTop - chatMessagesEl.clientHeight;
    if (distanceToBottom <= threshold) {
      chatMessagesEl.scrollTop = chatMessagesEl.scrollHeight;
    }
  }

  function setStreamingState(isStreaming) {
    state.isStreaming = isStreaming;
    if (isStreaming) {
      if (btnSend) {
        btnSend.classList.add("btn-stop-stream");
        btnSend.setAttribute("aria-label", "Dừng phản hồi");
      }
      if (btnSendLabel) btnSendLabel.textContent = "Dừng";
    } else {
      if (btnSend) {
        btnSend.classList.remove("btn-stop-stream");
        btnSend.setAttribute("aria-label", "Gửi tin nhắn");
      }
      if (btnSendLabel) btnSendLabel.textContent = "Gửi";
      currentAbortController = null;
    }
  }

  // Chat Streaming with Base64 Obfuscated Transmission & Context Slicing
  async function sendMessage(text) {
    if (!text || !text.trim()) return;

    // N3: Nếu đang stream mà có tin nhắn mới hoặc bấm chip -> ngắt stream cũ và gửi ngay tin mới
    if (state.isStreaming) {
      if (currentAbortController) {
        currentAbortController.abort();
      }
      setStreamingState(false);
    }

    const trimmedText = text.trim();
    closeSidebar();

    if (checkCrisisKeywords(trimmedText)) {
      showCrisisSupport();
    }

    state.messages.push({ role: "user", content: trimmedText });
    saveStoredMessages(state.messages);
    appendMessageToDOM("user", trimmedText);
    chatInput.value = "";
    resizeChatInput();
    forceScrollToBottom();

    setStreamingState(true);
    currentAbortController = new AbortController();

    showNetworkLoading("An Nhiên đang lắng nghe và phản hồi...");
    const assistantBubble = appendMessageToDOM("assistant", '<div class="typing-wave"><span></span><span></span><span></span></div>');
    forceScrollToBottom();

    const waitingNoticeTimer = setTimeout(() => {
      if (loadingTextLabel && state.isStreaming) {
        loadingTextLabel.textContent = "Đang kết nối máy chủ để bắt đầu phản hồi...";
      }
    }, 8000);

    let fullText = "";
    let receivedServerData = false;

    try {
      const payloadMessages = state.messages.slice(-12);

      const rawPayload = JSON.stringify({
        messages: payloadMessages,
        mode: state.mode,
        mood_context: {
          mood_name: state.currentMood,
          stress_level: state.stressLevel
        }
      });

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ p: encodeB64(rawPayload) }),
        signal: currentAbortController.signal
      });

      if (!response.ok) {
        throw new Error(`Lỗi kết nối máy chủ (${response.status})`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder("utf-8");
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            const jsonStr = line.replace("data: ", "").trim();
            if (jsonStr) {
              try {
                const parsed = JSON.parse(jsonStr);
                if (parsed.d) {
                  receivedServerData = true;
                  clearTimeout(waitingNoticeTimer);
                  hideNetworkLoading();
                  const chunkText = decodeB64(parsed.d);
                  fullText += chunkText;
                  assistantBubble.innerHTML = renderSafeMarkdown(fullText);
                  smartScrollToBottom();
                }
              } catch (e) {}
            }
          }
        }
      }

      if (fullText.trim()) {
        assistantBubble.innerHTML = renderSafeMarkdown(fullText);
        attachAssistantActions(assistantBubble, fullText);
        state.messages.push({ role: "model", content: fullText });
        saveStoredMessages(state.messages);
      } else {
        if (receivedServerData) {
          const fallbackMsg = "Mình vẫn ở đây. Hãy gửi lại câu hỏi hoặc nhấn gửi lần nữa để mình tiếp tục hoàn chỉnh phần trả lời nhé.";
          assistantBubble.innerHTML = renderSafeMarkdown(fullText + "\n\n" + fallbackMsg);
          state.messages.push({ role: "model", content: fullText });
          saveStoredMessages(state.messages);
        } else {
          const fallbackMsg = "Mình vẫn ở đây. Hãy gửi lại câu hỏi hoặc nhấn gửi lần nữa để mình tiếp tục hoàn chỉnh phần trả lời nhé.";
          assistantBubble.innerHTML = renderSafeMarkdown(fallbackMsg);
          state.messages.pop();
          saveStoredMessages(state.messages);
        }
      }
    } catch (err) {
      if (err.name === "AbortError") {
        if (fullText.trim()) {
          state.messages.push({ role: "model", content: fullText });
          saveStoredMessages(state.messages);
        } else {
          assistantBubble.innerHTML = `*(Đã dừng câu trả lời)*`;
          state.messages.pop();
          saveStoredMessages(state.messages);
        }
      } else {
        console.error("Chat error:", err);
        const errMsg = "Mình vẫn ở đây. Hãy gửi lại câu hỏi hoặc nhấn gửi lần nữa để mình tiếp tục hoàn chỉnh phần trả lời nhé.";
        assistantBubble.innerHTML = errMsg;
        state.messages.pop();
        saveStoredMessages(state.messages);
      }
    } finally {
      clearTimeout(waitingNoticeTimer);
      hideNetworkLoading();
      setStreamingState(false);
    }
  }

  chatForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const textVal = chatInput.value.trim();
    if (state.isStreaming && !textVal) {
      if (currentAbortController) currentAbortController.abort();
      setStreamingState(false);
    } else if (textVal) {
      sendMessage(textVal);
    }
  });

  document.querySelectorAll(".chip-btn[data-prompt]").forEach(chip => {
    chip.addEventListener("click", () => sendMessage(chip.getAttribute("data-prompt")));
  });

  const quickPrompts = [...document.querySelectorAll(".quick-chips .chip-btn[data-prompt]")];
  const initialQuickPrompts = quickPrompts.map(button => ({
    label: button.textContent.trim(),
    prompt: button.getAttribute("data-prompt")
  }));
  const alternateQuickPromptSets = [
    [
      { label: "Gọi tên cảm xúc", prompt: "Mình chưa rõ mình đang cảm thấy gì. Bạn có thể cùng mình từ từ gọi tên cảm xúc lúc này không?" },
      { label: "Một chuyện đang bận tâm", prompt: "Có một chuyện gần đây cứ quanh quẩn trong đầu mình. Bạn có thể lắng nghe và giúp mình gỡ từng chút không?" },
      { label: "Khó tập trung", prompt: "Dạo này mình khó tập trung. Bạn có thể cùng mình tìm hiểu điều gì đang làm mình phân tâm và chọn một bước nhỏ để bắt đầu không?" },
      { label: "Khó nói với người thân", prompt: "Mình đang có điều khó nói với một người thân. Bạn có thể giúp mình sắp xếp suy nghĩ trước khi trò chuyện không?" },
      { label: "Cần nghỉ ngơi", prompt: "Mình thấy mệt và muốn nghỉ một chút nhưng chưa biết bắt đầu thế nào. Gợi ý cho mình một cách nhẹ nhàng nhé." },
      { label: "Một điều tích cực hôm nay", prompt: "Hôm nay có một điều nhỏ làm mình thấy dễ chịu. Bạn có thể cùng mình nhìn lại điều đó không?" }
    ],
    [
      { label: "Bình tĩnh lại", prompt: "Mình đang thấy căng thẳng. Hướng dẫn mình một cách ngắn gọn để bình tĩnh lại trong vài phút nhé." },
      { label: "Đang phân vân", prompt: "Mình đang phân vân giữa vài lựa chọn. Bạn có thể giúp mình nhìn rõ điều quan trọng với mình không?" },
      { label: "Đặt ranh giới", prompt: "Mình muốn đặt ranh giới với ai đó nhưng ngại làm họ buồn. Cùng mình nghĩ cách nói rõ ràng và tôn trọng nhé." },
      { label: "Sắp xếp suy nghĩ", prompt: "Trong đầu mình có nhiều việc cùng lúc. Bạn có thể giúp mình phân loại điều cần làm trước và điều có thể để sau không?" },
      { label: "Chuẩn bị đi ngủ", prompt: "Mình muốn thư giãn trước khi ngủ. Gợi ý một thói quen đơn giản để mình thử tối nay nhé." },
      { label: "Chưa biết bắt đầu từ đâu", prompt: "Mình có một vấn đề nhưng chưa biết bắt đầu kể từ đâu. Bạn có thể hỏi mình từng câu một không?" }
    ],
    initialQuickPrompts
  ];
  let quickPromptSetIndex = -1;
  const refreshPromptsButton = document.getElementById("btn-refresh-prompts");
  const quickPromptsStatus = document.getElementById("quick-prompts-status");

  refreshPromptsButton?.addEventListener("click", () => {
    quickPromptSetIndex = (quickPromptSetIndex + 1) % alternateQuickPromptSets.length;
    const nextPrompts = alternateQuickPromptSets[quickPromptSetIndex];
    quickPrompts.forEach((button, index) => {
      const item = nextPrompts[index];
      if (!item) return;
      button.textContent = item.label;
      button.setAttribute("data-prompt", item.prompt);
      button.classList.remove("prompt-chip-enter");
      requestAnimationFrame(() => button.classList.add("prompt-chip-enter"));
    });
    const quickChipScroller = document.querySelector(".quick-chips");
    if (quickChipScroller) quickChipScroller.scrollTo({ left: 0, behavior: "smooth" });
    if (quickPromptsStatus) quickPromptsStatus.textContent = "Đã đổi các gợi ý trò chuyện.";
  });

  document.querySelectorAll(".mode-item").forEach(item => {
    item.addEventListener("click", () => {
      document.querySelectorAll(".mode-item").forEach(i => {
        i.classList.remove("active");
        i.setAttribute("aria-pressed", "false");
      });
      item.classList.add("active");
      item.setAttribute("aria-pressed", "true");
      state.mode = item.getAttribute("data-mode");
    });
  });

  document.querySelectorAll(".mood-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".mood-btn").forEach(b => {
        b.classList.remove("active");
        b.setAttribute("aria-pressed", "false");
      });
      btn.classList.add("active");
      btn.setAttribute("aria-pressed", "true");
      state.currentMood = btn.getAttribute("data-mood");
    });
  });

  stressSlider.addEventListener("input", (e) => {
    state.stressLevel = parseInt(e.target.value);
    stressValDisplay.textContent = `${state.stressLevel} / 10`;
  });

  // Clear Chat / Start New Chat Session
  document.getElementById("btn-clear-chat").addEventListener("click", () => {
    openConfirmModal({
      icon: "🗑️",
      title: "Bắt Đầu Lại Phiên Trò Chuyện?",
      subtitle: "Tạo một cuộc trò chuyện mới hoàn toàn riêng tư",
      bodyHtml: `
        <p style="font-size:0.92rem; line-height:1.6; color:var(--text-dark);">
          Bạn có muốn tạo một phiên trò chuyện mới không? Cuộc hội thoại hiện tại sẽ được lưu tự động vào Lịch Sử Chat để bạn xem lại bất cứ lúc nào.
        </p>
      `,
      confirmText: "➕ Cuộc Trò Chuyện Mới",
      cancelText: "Giữ Lại",
      isDanger: false,
      onConfirm: () => {
        createNewChatSession();
        if (crisisAlertBanner) crisisAlertBanner.style.display = "none";
        closeSidebar();
        showToast("Đã làm mới phiên trò chuyện 🌿", "success");
      }
    });
  });

  // Interactive chat history modal
  function showInteractiveHistoryModal() {
    const sessions = getAllSessions();
    const currId = getCurrentSessionId();

    let listHtml = "";
    if (sessions.length === 0) {
      listHtml = `
        <div style="text-align: center; padding: 28px 12px; color: var(--text-muted);">
          <div style="font-size: 2.5rem; margin-bottom: 8px;">📜</div>
          <p style="font-size: 0.95rem; font-weight: 600; color: var(--text-dark);">Chưa có lịch sử trò chuyện nào</p>
          <p style="font-size: 0.85rem; margin-top: 4px;">Hãy nhắn vài câu cùng An Nhiên để hệ thống tự động lưu giữ các cuộc hội thoại cho bạn nhé! ✨</p>
        </div>
      `;
    } else {
      listHtml = sessions.map(sess => {
        const isCurrent = sess.id === currId;
        const totalMsgs = Array.isArray(sess.messages) ? sess.messages.length - 1 : 0;
        const dateStr = sess.updatedAt ? new Date(sess.updatedAt).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" }) : "";
        const badge = isCurrent 
          ? `<span style="font-size: 0.75rem; padding: 2px 8px; border-radius: 12px; background: rgba(13, 148, 136, 0.2); color: #0D9488; font-weight: 600;">🟢 Đang mở</span>`
          : `<span style="font-size: 0.75rem; padding: 2px 8px; border-radius: 12px; background: var(--border-color); color: var(--text-muted);">💬 Đã lưu</span>`;

        return `
          <div class="session-card-item" style="padding: 12px 14px; border-radius: 12px; background: var(--bg-page); border: 1px solid var(--border-color); margin-bottom: 10px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
              <strong style="font-size: 0.95rem; color: var(--text-dark); max-width: 65%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${sess.title || "Cuộc trò chuyện"}</strong>
              ${badge}
            </div>
            <div style="display: flex; justify-content: space-between; align-items: center; font-size: 0.8rem; color: var(--text-muted); margin-bottom: 10px;">
              <span>🕒 ${dateStr}</span>
              <span>💬 ${totalMsgs} tin nhắn</span>
            </div>
            <div style="display: flex; gap: 8px; justify-content: flex-end;">
              ${!isCurrent ? `<button class="btn-switch-session" data-id="${sess.id}" style="padding: 5px 12px; font-size: 0.8rem; border-radius: 6px; background: #0D9488; color: #fff; border: none; cursor: pointer; font-weight: 500; display: inline-flex; align-items: center; gap: 4px;">👁️ Mở lại</button>` : ''}
              <button class="btn-delete-session" data-id="${sess.id}" style="padding: 5px 10px; font-size: 0.8rem; border-radius: 6px; background: rgba(239,68,68,0.1); border: 1px solid rgba(239,68,68,0.3); color: #EF4444; cursor: pointer; display: inline-flex; align-items: center; gap: 4px;">🗑️ Xóa</button>
            </div>
          </div>
        `;
      }).join("");
    }

    const modalBodyHtml = `
      <div style="margin-bottom: 12px; display: flex; justify-content: space-between; align-items: center;">
        <span style="font-size: 0.85rem; color: var(--text-muted);">Cuộc hội thoại đã lưu (${sessions.length})</span>
        <button id="btn-modal-new-chat" style="padding: 6px 14px; font-size: 0.82rem; border-radius: 8px; background: #0D9488; color: #fff; border: none; cursor: pointer; font-weight: 600; display: inline-flex; align-items: center; gap: 4px;">➕ Cuộc Trò Chuyện Mới</button>
      </div>
      <div style="max-height: 360px; overflow-y: auto; padding-right: 4px;">
        ${listHtml}
      </div>
    `;

    openModal({
      icon: "📜",
      title: "Lịch Sử Trò Chuyện",
      subtitle: "Danh sách các cuộc trò chuyện đã lưu trên thiết bị này",
      bodyHtml: modalBodyHtml,
      primaryBtnText: "Đóng ✨"
    });

    setTimeout(() => {
      const btnNew = document.getElementById("btn-modal-new-chat");
      if (btnNew) {
        btnNew.addEventListener("click", () => {
          createNewChatSession();
          closeModal();
        });
      }

      const modalBodyEl = document.getElementById("modal-body");
      if (modalBodyEl) {
        modalBodyEl.querySelectorAll(".btn-switch-session").forEach(b => {
          b.addEventListener("click", (e) => {
            const sid = e.currentTarget.getAttribute("data-id");
            switchChatSession(sid);
            closeModal();
          });
        });

        modalBodyEl.querySelectorAll(".btn-delete-session").forEach(b => {
          b.addEventListener("click", (e) => {
            const sid = e.currentTarget.getAttribute("data-id");
            openConfirmModal({
              icon: "🗑️",
              title: "Xóa cuộc trò chuyện này?",
              subtitle: "Thao tác này không thể hoàn tác",
              bodyHtml: "<p>Lịch sử của cuộc trò chuyện sẽ bị xóa khỏi thiết bị này.</p>",
              confirmText: "Xóa cuộc trò chuyện",
              cancelText: "Giữ lại",
              isDanger: true,
              onConfirm: () => {
                deleteChatSession(sid);
                showInteractiveHistoryModal();
              }
            });
          });
        });
      }
    }, 50);
  }

  const btnExportChat = document.getElementById("btn-export-chat");
  if (btnExportChat) {
    btnExportChat.addEventListener("click", () => {
      showInteractiveHistoryModal();
    });
  }

  const btnPrivacyInfo = document.getElementById("btn-privacy-info");
  if (btnPrivacyInfo) {
    btnPrivacyInfo.addEventListener("click", () => {
      openModal({
        icon: "i",
        title: "Quyền riêng tư & dữ liệu",
        subtitle: "Thông tin hiện tại · cần rà soát pháp lý",
        bodyHtml: `
          <div class="privacy-notice">
            <p><strong>Dữ liệu đi đâu?</strong> Khi bạn gửi tin nhắn hoặc yêu cầu tóm tắt, nội dung cần thiết được chuyển từ thiết bị qua máy chủ ứng dụng đến một đơn vị xử lý bên ngoài để tạo phản hồi. Nếu dùng tính năng đọc thành tiếng, văn bản cần đọc được gửi đến một đơn vị xử lý giọng nói bên ngoài. Ứng dụng không công khai nội dung trò chuyện và không ghi nội dung này vào nhật ký của ứng dụng.</p>
            <p><strong>Lưu ở đâu, trong bao lâu?</strong> Lịch sử trò chuyện được lưu trong trình duyệt trên thiết bị cho đến khi bạn xóa. Cách lưu hiện tại chỉ làm rối dữ liệu, không phải biện pháp mã hóa bảo mật. Máy chủ ứng dụng giữ địa chỉ mạng và thời điểm truy cập trong bộ nhớ để giới hạn 45 yêu cầu mỗi 60 giây; mục cũ được dọn ở lần xử lý yêu cầu kế tiếp. Đơn vị lưu trữ máy chủ có thể tạo nhật ký vận hành, nhưng thời hạn lưu chưa được xác minh. Tùy điều khoản và gói dịch vụ, nội dung gửi đi có thể được dùng để cải thiện dịch vụ hoặc được nhân sự của đơn vị xử lý xem xét; một số gói không dùng nội dung để cải thiện dịch vụ nhưng vẫn có thể giữ nhật ký giới hạn vì an toàn hoặc nghĩa vụ pháp lý. Cấu hình áp dụng cho ứng dụng này chưa được xác minh nên không thể cam kết thời hạn lưu cụ thể. Dữ liệu có thể được xử lý hoặc lưu tạm tại quốc gia nơi đơn vị cung cấp dịch vụ hoạt động.</p>
            <p><strong>Ai có thể truy cập?</strong> Người có quyền sử dụng thiết bị có thể xem lịch sử chưa xóa. Các đơn vị xử lý bên ngoài nhận phần nội dung cần thiết để tạo phản hồi hoặc giọng đọc. Người được cấp quyền vận hành máy chủ có thể truy cập thông tin kỹ thuật cần thiết; phạm vi và thời hạn lưu nhật ký của đơn vị lưu trữ chưa được xác minh.</p>
            <p><strong>Xóa:</strong> “Xóa toàn bộ lịch sử” xóa lịch sử trò chuyện khỏi trình duyệt trên thiết bị hiện tại. Máy chủ ứng dụng không lưu hồ sơ sức khỏe theo cấu hình hiện tại. Thao tác này không xóa bản sao lưu của trình duyệt, dữ liệu các đơn vị bên ngoài đã nhận hoặc nhật ký vận hành của đơn vị lưu trữ.</p>
            <p><strong>Lưu ý quan trọng:</strong> Điều khoản của dịch vụ xử lý hiện tại giới hạn việc sử dụng trong các ứng dụng hướng đến hoặc có khả năng được người dưới 18 tuổi sử dụng. An Nhiên hướng đến học sinh từ 12–18 tuổi; cần xác nhận dịch vụ phù hợp với nhóm tuổi này và rà soát biện pháp bảo vệ trẻ vị thành niên trước khi phát hành.</p>
            <p><a href="/static/privacy-policy.html?v=1.2" target="_blank" rel="noopener">Đọc chính sách quyền riêng tư</a> · <a href="/static/terms-of-use.html?v=1.1" target="_blank" rel="noopener">Điều khoản sử dụng</a></p>
          </div>
        `,
        primaryBtnText: "Đã hiểu"
      });
    });
  }

  const btnHardDeleteHistory = document.getElementById("btn-hard-delete-history");
  if (btnHardDeleteHistory) {
    btnHardDeleteHistory.addEventListener("click", () => {
      openConfirmModal({
        icon: "!",
        title: "Xóa toàn bộ lịch sử trên thiết bị này?",
        subtitle: "Thao tác này không thể hoàn tác.",
        bodyHtml: "<p>Lịch sử trò chuyện của ứng dụng sẽ bị xóa khỏi trình duyệt trên thiết bị hiện tại. Thao tác này không thể xóa bản sao mà dịch vụ bên ngoài đã nhận hoặc bản sao lưu của trình duyệt.</p>",
        confirmText: "Xóa toàn bộ lịch sử",
        cancelText: "Hủy",
        isDanger: true,
        onConfirm: async () => {
          let localDeleted = false;
          try {
            deleteAllLocalHistory();
            localDeleted = true;
          } catch (error) {
            console.error("Không thể xóa lịch sử cục bộ:", error);
          }

          let serverConfirmed = false;
          try {
            const response = await fetch("/api/privacy/data", { method: "DELETE" });
            if (!response.ok) throw new Error(`Privacy endpoint returned ${response.status}`);
            const result = await response.json();
            serverConfirmed = result.server_retains_health_records === false;
          } catch (error) {
            console.error("Không thể xác nhận trạng thái dữ liệu máy chủ:", error);
          }

          if (localDeleted && serverConfirmed) {
            showToast("Đã xóa lịch sử khỏi thiết bị; máy chủ ứng dụng không lưu bản sao.", "success");
          } else if (localDeleted) {
            showToast("Đã xóa lịch sử khỏi thiết bị; chưa xác nhận được trạng thái máy chủ.", "error");
          } else {
            showToast("Không thể xóa lịch sử khỏi thiết bị này.", "error");
          }
        }
      });
    });
  }

  // Summarize Session with Custom Modal Notifications
  document.getElementById("btn-summarize").addEventListener("click", async () => {
    if (state.messages.length < 3) {
      openModal({
        icon: "📝",
        title: "Cần Thêm Ngữ Cảnh",
        subtitle: "Đúc kết lời nhắn nhủ",
        bodyHtml: "<p>Hãy chia sẻ thêm một vài câu để An Nhiên có đủ ngữ cảnh đúc kết những lời nhắn nhủ ý nghĩa nhất cho bạn nhé.</p>",
        primaryBtnText: "Tiếp Tục Trò Chuyện ✨"
      });
      return;
    }
    const btn = document.getElementById("btn-summarize");
    btn.textContent = "Đang đúc kết...";
    try {
      const payloadMessages = state.messages.slice(-25);
      const rawPayload = JSON.stringify({ messages: payloadMessages });
      const res = await fetch("/api/summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ p: encodeB64(rawPayload) })
      });
      const data = await res.json();
      if (data.d) {
        const summaryText = decodeB64(data.d);
        state.messages.push({
          role: "model",
          content: `### Đúc Kết Phiên Trò Chuyện:\n\n${summaryText}`
        });
        saveStoredMessages(state.messages);
        renderMessages();
        closeSidebar();
        showToast("Đã tạo bản đúc kết cho cuộc trò chuyện.");
      } else {
        showToast("Chưa thể tạo bản đúc kết. Vui lòng thử lại.", "error");
      }
    } catch (e) {
      openModal({
        icon: "⚠️",
        title: "Thông Báo",
        subtitle: "Tạm thời gián đoạn",
        bodyHtml: "<p>Chưa thể tạo đúc kết lúc này. Bạn vui lòng thử lại sau giây lát nhé.</p>",
        primaryBtnText: "Đóng"
      });
    } finally {
      btn.textContent = "📝 Đúc Kết Lời Nhắn Nhủ";
    }
  });

  renderMessages();

  // =========================================================================
  // 7. KNOWLEDGE & PSYCHOEDUCATION (POPUP CHI TIẾT KHI CLICK THẺ)
  // =========================================================================
  async function loadKnowledge() {
    try {
      const res = await fetch("/api/knowledge");
      if (!res.ok) throw new Error(`Knowledge request failed (${res.status})`);
      const dataJson = await res.json();
      const data = JSON.parse(decodeB64(dataJson.d));
      state.allQuizzes = data.quizzes;
      configureAudioTracks(data.audio_tracks || []);

      // Render Distortion Cards with Clickable Popup Details
      const grid = document.getElementById("distortion-grid");
      if (grid && data.distortions) {
        grid.innerHTML = data.distortions.map((d, idx) => `
          <article class="distortion-card" data-dist-idx="${idx}">
            <div>
              <div class="dist-badge">
                <span class="dist-icon-label">${escapeHTML(d.icon)}</span> 
                <span class="dist-title">${escapeHTML(d.name)}</span>
              </div>
              <p class="dist-desc">${escapeHTML(d.description)}</p>
              <div class="dist-card-details">
                <div class="dist-example"><strong>Ví dụ:</strong> ${escapeHTML(d.example)}</div>
                <div class="dist-reframe">
                  <strong>Góc nhìn hóa giải:</strong> ${escapeHTML(d.reframing)}
                </div>
                ${renderReferences(d.references)}
              </div>
            </div>
            <button type="button" class="card-expand-btn" aria-expanded="false" aria-label="Mở chi tiết ${escapeHTML(d.name)}">
              <span class="expand-label">Xem chi tiết</span><span aria-hidden="true">⌄</span>
            </button>
          </article>
        `).join("");

        grid.querySelectorAll(".distortion-card").forEach(card => {
          const expandBtn = card.querySelector(".card-expand-btn");
          expandBtn.addEventListener("click", (event) => {
            event.stopPropagation();
            const isOpen = card.classList.toggle("expanded");
            expandBtn.setAttribute("aria-expanded", isOpen ? "true" : "false");
            expandBtn.querySelector(".expand-label").textContent = isOpen ? "Thu gọn" : "Xem chi tiết";
          });
          card.addEventListener("click", () => {
            if (window.matchMedia("(max-width: 680px)").matches) {
              const isOpen = card.classList.toggle("expanded");
              expandBtn.setAttribute("aria-expanded", isOpen ? "true" : "false");
              expandBtn.querySelector(".expand-label").textContent = isOpen ? "Thu gọn" : "Xem chi tiết";
              return;
            }
            const idx = parseInt(card.getAttribute("data-dist-idx"));
            const dist = data.distortions[idx];
            if (!dist) return;

            openModal({
              icon: dist.icon,
              title: dist.name,
              subtitle: "Nhận diện & Hóa giải bẫy nhận thức CBT",
              bodyHtml: `
                <div style="display:flex; flex-direction:column; gap:16px;">
                  <div style="font-size:0.95rem; line-height:1.6;">
                    ${escapeHTML(dist.description)}
                  </div>
                  <div style="background:#FFFBEB; border:1px solid #FDE68A; padding:14px; border-radius:var(--radius-md);">
                    <strong style="color:#92400E;">🔍 Biểu hiện thường gặp trong cuộc sống:</strong>
                    <p style="font-size:0.9rem; color:#78350F; margin-top:4px;">"${escapeHTML(dist.example)}"</p>
                  </div>
                  <div style="background:var(--primary-light); border:1px solid rgba(13,148,136,0.3); padding:14px; border-radius:var(--radius-md);">
                    <strong style="color:var(--primary);">🌿 Cách tái cấu trúc nhận thức (Cognitive Reframing):</strong>
                    <p style="font-size:0.9rem; color:#0F766E; margin-top:4px;">${escapeHTML(dist.reframing)}</p>
                  </div>
                  ${renderReferences(dist.references)}
                  <div style="font-size:0.85rem; color:var(--text-muted);">
                    💡 <em>Bạn có đang gặp phải bẫy suy nghĩ này không? Hãy nhấn nút bên dưới để cùng An Nhiên tháo gỡ nhé!</em>
                  </div>
                </div>
              `,
              primaryBtnText: "💬 Thực Hành Hóa Giải Cùng An Nhiên",
              onPrimaryClick: () => {
                activateTab("tab-chat");
                sendMessage(`Mình vừa tìm hiểu về bẫy suy nghĩ "${dist.name}". An Nhiên có thể giúp mình phân tích và thực hành hóa giải bẫy suy nghĩ này trong các tình huống thực tế được không?`);
              }
            });
          });
        });
      }

      // Render concise article summaries with explicit, keyboard-accessible open actions.
      const artContainer = document.getElementById("articles-container");
      if (artContainer && data.articles) {
        artContainer.innerHTML = data.articles.map((a, idx) => `
          <article class="article-card">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
              <span style="background:var(--primary-light); color:var(--primary); font-size:0.8rem; font-weight:700; padding:4px 12px; border-radius:var(--radius-full);">${escapeHTML(a.category)}</span>
              <span style="font-size:0.8rem; color:var(--text-muted);">${escapeHTML(a.readTime)}</span>
            </div>
            <h3 style="font-family:var(--font-heading); font-size:1.25rem; color:var(--indigo-dark); margin-bottom:12px;">${escapeHTML(a.title)}</h3>
            <p style="color:var(--text-muted); font-size:0.95rem; margin-bottom:14px;">${escapeHTML(a.summary)}</p>
            <button type="button" class="btn-feature-guide article-open-btn" data-art-idx="${idx}" aria-haspopup="dialog">Đọc bài viết</button>
          </article>
        `).join("");

        artContainer.querySelectorAll(".article-open-btn").forEach(button => {
          button.addEventListener("click", () => {
            const idx = Number(button.getAttribute("data-art-idx"));
            const art = data.articles[idx];
            if (!art) return;

            openModal({
              icon: "📖",
              title: art.title,
              subtitle: `${art.category} • Thời gian đọc: ${art.readTime}`,
              bodyHtml: `
                <div style="display:flex; flex-direction:column; gap:16px;">
                  <div style="font-size:0.95rem; line-height:1.8;">
                    ${renderSafeMarkdown(art.content)}
                  </div>
                  ${renderReferences(art.references)}
                </div>
              `,
              primaryBtnText: "💬 Thảo Luận Bài Viết Này",
              onPrimaryClick: () => {
                activateTab("tab-chat");
                sendMessage(`Mình vừa đọc bài viết "${art.title}" trong mục Góc Nhìn Tâm Lý. An Nhiên có thể đúc kết cho mình những hành động cụ thể để áp dụng bài học này vào cuộc sống không?`);
              }
            });
          });
        });
      }

      // Setup initial Quiz Data
      selectQuizType(state.activeQuizType);
      if (btnStartQuiz) {
        btnStartQuiz.disabled = !state.quizState.quizData;
        btnStartQuiz.textContent = state.quizState.quizData ? "Bắt đầu tự đánh giá" : "Chưa có bảng câu hỏi";
      }

      // Render psychological facilities in Đồng Nai
      state.facilities = data.facilities || [];
      renderFacilities(state.facilities, state.facilityFilter);
      setupFacilityFilters();
    } catch (e) {
      console.warn("Không thể nạp tri thức tâm lý:", e);
      const message = "Chưa tải được nội dung. Kiểm tra kết nối rồi thử lại.";
      const startQuizButton = document.getElementById("btn-start-quiz");
      if (startQuizButton) {
        startQuizButton.disabled = true;
        startQuizButton.textContent = "Chưa tải được bảng câu hỏi";
      }
      ["distortion-grid", "articles-container", "facility-grid"].forEach((id) => {
        const container = document.getElementById(id);
        if (!container) return;
        container.innerHTML = `<div class="content-load-error"><p>${message}</p><button type="button" class="btn-feature-guide" data-retry-knowledge>Thử tải lại</button></div>`;
      });
      const resultsStatus = document.getElementById("facility-results-status");
      if (resultsStatus) resultsStatus.textContent = "Danh bạ cơ sở chưa tải được.";
      document.querySelectorAll("[data-retry-knowledge]").forEach((button) => {
        button.addEventListener("click", () => loadKnowledge());
      });
    }
  }
  loadKnowledge();

  function configureAudioTracks(tracks) {
    let enabledCount = 0;
    tracks.forEach(track => {
      const audio = document.getElementById(`audio-${track.id}`);
      const item = document.getElementById(`sound-item-${track.id}`);
      if (!audio || !item || !track.publishable || !track.source_url || !track.license) return;
      audio.src = `/static/audio/${encodeURIComponent(track.file)}`;
      audio.controls = true;
      audio.hidden = false;
      item.hidden = false;
      const attribution = document.getElementById(`audio-attribution-${track.id}`);
      if (attribution) {
        attribution.textContent = `Nguồn: ${track.source_title || track.source_url}. Giấy phép: ${track.license}.`;
        attribution.hidden = false;
      }
      enabledCount++;
    });
    const audioCard = document.getElementById("ambient-sounds-card");
    if (audioCard) {
      const hasAmbientSounds = enabledCount > 0;
      audioCard.hidden = !hasAmbientSounds;
      audioCard.closest(".studio-grid")?.classList.toggle("has-ambient-sounds", hasAmbientSounds);
    }
  }

  function renderReferences(references) {
    if (!Array.isArray(references) || references.length === 0) return "";
    return `<div class="content-references"><strong>Tài liệu tham khảo</strong><ul>${references.map(reference => `
      <li><a href="${escapeHTML(reference.url)}" target="_blank" rel="noopener">${escapeHTML(reference.title)}</a></li>
    `).join("")}</ul></div>`;
  }

  // --- Reputable Facilities Rendering & Filter Engine ---
  function renderFacilities(facilitiesList, filter = "all") {
    const grid = document.getElementById("facility-grid");
    const resultsStatus = document.getElementById("facility-results-status");
    if (!grid) return;
    if (!Array.isArray(facilitiesList) || facilitiesList.length === 0) {
      grid.innerHTML = `<p class="facility-empty-state">Hiện chưa có thông tin cơ sở phù hợp để hiển thị.</p>`;
      if (resultsStatus) resultsStatus.textContent = "Danh bạ hiện chưa có cơ sở để hiển thị.";
      return;
    }

    let filtered = facilitiesList;
    if (filter === "tuyen_dau") {
      filtered = facilitiesList.filter(f => f.badge && (f.badge.includes("Tuyến") || String(f.category || "").includes("Trung ương") || String(f.category || "").includes("Tuyến Tỉnh")));
    } else if (filter === "ngoai_gio") {
      filtered = facilitiesList.filter(f => (f.timing && f.timing.toLowerCase().includes("ngoài giờ")) || (f.badge && f.badge.toLowerCase().includes("ngoài giờ")) || (f.timing && f.timing.includes("17:00")) || (f.timing && f.timing.includes("24/7")));
    } else if (filter === "tre_em") {
      filtered = facilitiesList.filter(f => (f.category && f.category.includes("Nhi")) || (f.badge && f.badge.includes("Trẻ Em")) || (f.specialties && f.specialties.some(s => s.toLowerCase().includes("trẻ em") || s.toLowerCase().includes("học đường") || s.toLowerCase().includes("vị thành niên"))));
    }

    if (resultsStatus) {
      resultsStatus.textContent = filter === "all"
        ? `Đang hiển thị ${filtered.length} cơ sở.`
        : `${filtered.length} / ${facilitiesList.length} cơ sở phù hợp bộ lọc.`;
    }
    if (filtered.length === 0) {
      grid.innerHTML = `<div class="facility-empty-state"><p>Chưa có cơ sở phù hợp với bộ lọc này.</p><button type="button" class="btn-feature-guide" data-reset-facility-filter>Hiện tất cả cơ sở</button></div>`;
      grid.querySelector("[data-reset-facility-filter]")?.addEventListener("click", () => {
        const allButton = document.querySelector('#facility-filter-chips [data-filter="all"]');
        allButton?.click();
      });
      return;
    }

    grid.innerHTML = filtered.map(f => {
      const sources = Array.isArray(f.verification?.sources) ? f.verification.sources : [];
      const sourceLinks = sources.map(source => `<a href="${escapeHTML(source.url)}" target="_blank" rel="noopener">${escapeHTML(source.label)}</a>`).join(" · ");
      const websiteLabel = f.verification?.website_verified ? "Website chính thức" : "Website (chưa xác minh)";
      return `
      <article class="facility-card" data-facility-id="${escapeHTML(f.id)}">
        <div class="facility-card-top">
          <div>
            <span class="facility-category-label">${escapeHTML(f.category)}</span>
          </div>
          <h4 class="facility-card-title">${escapeHTML(f.name)}</h4>
          <div class="facility-card-details">
            <div class="facility-info-list">
              <div class="facility-info-item">
                <span class="item-icon">📍</span>
                <span><strong>Địa chỉ:</strong> ${f.address ? escapeHTML(f.address) : "Đang xác minh theo đơn vị hành chính hiện hành."}</span>
              </div>
              <div class="facility-info-item">
                <span class="item-icon">⏰</span>
                <span><strong>Giờ làm:</strong> ${f.timing
                  ? escapeHTML(f.timing)
                  : f.reported_timing
                    ? escapeHTML(f.reported_timing)
                    : "Chưa được xác minh; vui lòng kiểm tra với cơ sở."}</span>
              </div>
              <div class="facility-info-item">
                <span class="item-icon">📞</span>
                <span><strong>${escapeHTML(f.phone_label || "Điện thoại")}:</strong> ${f.phone ? `<a href="tel:${escapeHTML(f.phone.replace(/[^0-9]/g, ''))}">${escapeHTML(f.phone)}</a>` : "Chưa được xác minh; không hiển thị số cũ."}</span>
              </div>
              ${f.hotline ? `
                <div class="facility-info-item">
                  <span class="item-icon">📞</span>
                  <span><strong>Hotline:</strong> <a href="tel:${escapeHTML(f.hotline.replace(/[^0-9]/g, ''))}">${escapeHTML(f.hotline)}</a></span>
                </div>
              ` : ""}
              ${f.email ? `
                <div class="facility-info-item">
                  <span class="item-icon">✉️</span>
                  <span><strong>Email:</strong> <a href="mailto:${escapeHTML(f.email)}">${escapeHTML(f.email)}</a></span>
                </div>
              ` : ""}
              ${f.website ? `
                <div class="facility-info-item">
                  <span class="item-icon">🌐</span>
                  <span><strong>${websiteLabel}:</strong> <a href="${escapeHTML(f.website)}" target="_blank" rel="noopener">${escapeHTML(f.website.replace(/^https?:\/\//, "").replace(/\/$/, ""))}</a></span>
                </div>
              ` : ""}
              ${sourceLinks ? `
                <div class="facility-info-item">
                  <span class="item-icon">↗</span>
                  <span><strong>Nguồn đối chiếu:</strong> ${sourceLinks}</span>
                </div>
              ` : ""}
            </div>

            <div class="facility-specialties-box">
              <div class="facility-specialties-title">Lĩnh vực & Thế mạnh chuyên sâu:</div>
              <div class="facility-tags-wrap">
                ${(f.specialties || []).length
                  ? f.specialties.map(s => `<span class="facility-tag">${escapeHTML(s)}</span>`).join("")
                  : `<span class="facility-tag">Chưa được xác minh</span>`}
              </div>
            </div>

            ${f.advice ? `
              <div class="facility-advice-quote">
                <strong>💡 Lời khuyên khi đi khám:</strong> ${escapeHTML(f.advice)}
              </div>
            ` : ""}
          </div>
          <button type="button" class="card-expand-btn facility-expand-btn" aria-expanded="false" aria-label="Mở chi tiết ${escapeHTML(f.name)}">
            <span class="expand-label">Xem chi tiết</span><span aria-hidden="true">⌄</span>
          </button>
        </div>

        <div class="facility-actions-bar">
          ${f.phone ? `<a href="tel:${escapeHTML(f.phone.replace(/[^0-9]/g, ''))}" class="btn-facility-call">Gọi cơ sở</a>` : `<span class="btn-facility-call facility-call-disabled" aria-disabled="true">Điện thoại chưa xác minh</span>`}
          <button class="btn-facility-ask" data-name="${escapeHTML(f.name)}">
            💬 Hỏi An Nhiên
          </button>
        </div>
      </article>
    `;
    }).join("");

    grid.querySelectorAll(".facility-expand-btn").forEach(btn => {
      btn.addEventListener("click", (event) => {
        event.stopPropagation();
        const card = btn.closest(".facility-card");
        const isOpen = card.classList.toggle("expanded");
        btn.setAttribute("aria-expanded", isOpen ? "true" : "false");
        btn.querySelector(".expand-label").textContent = isOpen ? "Thu gọn" : "Xem chi tiết";
      });
    });

    grid.querySelectorAll(".btn-facility-ask").forEach(btn => {
      btn.addEventListener("click", () => {
        const name = btn.getAttribute("data-name");
        activateTab("tab-chat");
        sendMessage(`Mình đang tìm hiểu về "${name}" tại Đồng Nai để đi khám tâm lý. An Nhiên có thể tư vấn giúp mình cần chuẩn bị những gì trước khi đi và những lưu ý quan trọng không?`);
      });
    });
  }

  function setupFacilityFilters() {
    const filterContainer = document.getElementById("facility-filter-chips");
    if (!filterContainer) return;
    filterContainer.querySelectorAll(".chip-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        filterContainer.querySelectorAll(".chip-btn").forEach(b => {
          b.classList.remove("active");
          b.setAttribute("aria-pressed", "false");
        });
        btn.classList.add("active");
        btn.setAttribute("aria-pressed", "true");
        state.facilityFilter = btn.getAttribute("data-filter") || "all";
        renderFacilities(state.facilities, state.facilityFilter);
      });
    });
  }

  // =========================================================================
  // 8. SELF-ASSESSMENT QUIZ
  // =========================================================================
  const quizIntroView = document.getElementById("quiz-intro-view");
  const quizIntroTitle = document.getElementById("quiz-intro-title");
  const quizIntroSubtitle = document.getElementById("quiz-intro-subtitle");
  const quizStepView = document.getElementById("quiz-step-view");
  const quizResultView = document.getElementById("quiz-result-view");
  const btnStartQuiz = document.getElementById("btn-start-quiz");
  const quizStepIndicator = document.getElementById("quiz-step-indicator");
  const quizProgressFill = document.getElementById("quiz-progress-fill");
  const quizProgressBar = document.getElementById("quiz-progress-bar");
  const quizProgressPercent = document.getElementById("quiz-progress-percent");
  const quizQuestionText = document.getElementById("quiz-question-text");
  const quizOptionsList = document.getElementById("quiz-options-list");
  const btnPreviousQuiz = document.getElementById("btn-prev-quiz");
  const quizTypeBtns = document.querySelectorAll(".quiz-type-btn");

  function selectQuizType(type) {
    state.activeQuizType = type;
    quizTypeBtns.forEach(b => {
      const isSelected = b.getAttribute("data-quiz-type") === type;
      b.classList.toggle("active", isSelected);
      b.setAttribute("aria-pressed", isSelected ? "true" : "false");
    });

    const q = state.allQuizzes?.[type] || null;
    state.quizState.quizData = q;
    if (q) {
      if (quizIntroTitle) quizIntroTitle.textContent = q.title;
      if (quizIntroSubtitle) quizIntroSubtitle.textContent = q.subtitle;
    }
    if (btnStartQuiz) {
      btnStartQuiz.disabled = !state.quizState.quizData;
      btnStartQuiz.textContent = state.quizState.quizData
        ? "Bắt đầu tự đánh giá"
        : state.allQuizzes ? "Bảng câu hỏi hiện chưa khả dụng" : "Đang tải bảng câu hỏi…";
    }

    quizStepView.style.display = "none";
    quizResultView.style.display = "none";
    quizIntroView.style.display = "block";
  }

  quizTypeBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      selectQuizType(btn.getAttribute("data-quiz-type"));
    });
  });

  btnStartQuiz.addEventListener("click", () => {
    if (!state.quizState.quizData) return;
    state.quizState.currentQuestion = 0;
    state.quizState.answers = [];
    quizIntroView.style.display = "none";
    quizResultView.style.display = "none";
    quizStepView.style.display = "block";
    renderQuizStep();
  });

  btnPreviousQuiz?.addEventListener("click", () => {
    if (state.quizState.currentQuestion < 1) return;
    state.quizState.currentQuestion--;
    state.quizState.answers.pop();
    renderQuizStep();
  });

  function renderQuizStep() {
    const qData = state.quizState.quizData;
    if (!qData) return;

    const total = qData.questions.length;
    const curr = state.quizState.currentQuestion;

    if (curr >= total) {
      finishQuiz();
      return;
    }

    quizStepIndicator.textContent = `Câu hỏi ${curr + 1} / ${total}`;
    const percent = Math.round(((curr) / total) * 100);
    quizProgressFill.style.width = `${percent}%`;
    quizProgressBar?.setAttribute("aria-valuenow", String(percent));
    quizProgressPercent.textContent = `${percent}%`;
    quizQuestionText.textContent = `${curr + 1}. ${qData.questions[curr]}`;
    if (btnPreviousQuiz) btnPreviousQuiz.disabled = curr === 0;

    quizOptionsList.innerHTML = qData.options.map(opt => `
      <button type="button" class="quiz-option-btn" data-score="${opt.score}">
        <span>${escapeHTML(opt.label)}</span>
      </button>
    `).join("");

    quizOptionsList.querySelectorAll(".quiz-option-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        const score = parseInt(btn.getAttribute("data-score"));
        state.quizState.answers.push(score);
        state.quizState.currentQuestion++;
        renderQuizStep();
      });
    });

    quizQuestionText.focus();
  }

  function finishQuiz() {
    quizStepView.style.display = "none";
    quizResultView.style.display = "block";
    showToast("Đã hoàn thành bài tự đánh giá.");

    const totalScore = state.quizState.answers.reduce((a, b) => a + b, 0);
    const qData = state.quizState.quizData;
    const maxScore = qData.questions.length * 3;

    // PHQ-9 Câu 9 >= 1 Điểm trigger crisis
    const isPHQ9 = state.activeQuizType === "phq9" || (qData.id === "phq9");
    const item9Score = (isPHQ9 && state.quizState.answers.length >= 9) ? state.quizState.answers[8] : 0;

    if (item9Score > 0) {
      showCrisisSupport();
    }

    let bracket = qData.brackets[0];
    for (const b of qData.brackets) {
      if (totalScore >= b.range[0] && totalScore <= b.range[1]) {
        bracket = b;
        break;
      }
    }

    const badge = document.getElementById("quiz-score-badge");
    badge.textContent = totalScore;
    const maxValEl = document.getElementById("quiz-score-max-val");
    if (maxValEl) maxValEl.textContent = maxScore;
    badge.style.color = item9Score > 0 && bracket.color === "#10B981" ? "#EA580C" : bracket.color;

    document.getElementById("quiz-level-text").textContent = item9Score > 0 ? "Cần hỗ trợ ngay" : bracket.level;
    document.getElementById("quiz-level-text").style.color = item9Score > 0 ? "#EA580C" : bracket.color;

    // Render Real Clinical Symptom Radar Chart
    try {
      renderRealQuizRadar(state.activeQuizType, state.quizState.answers);
    } catch (e) {
      console.error("[Radar] Error rendering radar chart:", e);
    }

    let adviceHtml = item9Score > 0
      ? `<section role="alert" class="phq9-crisis-result"><h4>Câu trả lời này cần được quan tâm ngay</h4>${crisisSupportMarkup()}</section>`
      : `
        <div style="margin-bottom: 10px;">
          <strong style="color:var(--primary); font-size:1.05rem;">Gợi ý tham khảo:</strong>
          <p style="margin-top:6px; line-height:1.7; color:var(--text-color);">${escapeHTML(bracket.advice)}</p>
        </div>
      `;
    if (item9Score === 0 && totalScore >= (maxScore * 0.65)) {
      adviceHtml += `
        <div style="margin-top:12px; padding:10px 14px; background:rgba(0,0,0,0.02); border-left:3px solid var(--primary); border-radius:4px; font-size:0.84rem; color:var(--text-muted); line-height:1.6;">
          Nếu bạn cần hỗ trợ trực tiếp, hãy nói với người lớn đáng tin cậy hoặc liên hệ một cơ sở y tế.
        </div>
      `;
    }
    adviceHtml += `<p class="screening-disclaimer"><strong>${escapeHTML(qData.disclaimer || "Đây là công cụ SÀNG LỌC, KHÔNG PHẢI chẩn đoán y khoa.")}</strong></p>`;
    if (isPHQ9 && qData.translation_note) {
      adviceHtml += `<p class="screening-source-note">${escapeHTML(qData.translation_note)}</p>`;
      adviceHtml += `<ul class="screening-sources">${(qData.sources || []).map(source => `<li><a href="${escapeHTML(source.url)}" target="_blank" rel="noopener">${escapeHTML(source.title)}</a></li>`).join("")}</ul>`;
    }
    document.getElementById("quiz-advice-text").innerHTML = adviceHtml;

    document.getElementById("btn-discuss-result").onclick = () => {
      // Keep answers to PHQ-9 item 9 in the user's current screening flow.
      // The crisis card already offers direct human support and local services.
      // Do not copy screening scores or a risk disclosure into an AI chat prompt.
      if (item9Score > 0) {
        showCrisisSupport();
        return;
      }
      const quizName = qData.title || (state.activeQuizType === "phq9" ? "trầm cảm PHQ-9" : "lo âu GAD-7");
      const prompt = `Mình vừa làm bài tự đánh giá ${quizName} và đạt ${totalScore}/${maxScore} điểm (${bracket.level}). An Nhiên có thể tư vấn và hướng dẫn mình cách cải thiện tâm trạng lúc này không?`;
      activateTab("tab-chat");
      sendMessage(prompt);
    };

    document.getElementById("btn-retake-quiz").onclick = () => {
      quizResultView.style.display = "none";
      quizIntroView.style.display = "block";
    };

    const btnViewFacilities = document.getElementById("btn-view-facilities");
    if (btnViewFacilities) {
      btnViewFacilities.onclick = () => {
        activateTab("tab-facilities");
      };
    }
    if (item9Score === 0) document.getElementById("quiz-result-title")?.focus();
  }

  // =========================================================================
  // REAL CLINICAL SYMPTOM RADAR CHART GENERATOR
  // =========================================================================
  function renderRealQuizRadar(quizType, answers) {
    const container = document.getElementById("quiz-radar-svg-wrapper");
    const chipsContainer = document.getElementById("quiz-radar-dimension-chips");
    if (!container || !answers || answers.length === 0) {
      console.warn("[Radar] Container or answers missing", { container: !!container, answers });
      return;
    }
    let dimensions = [];

    if (quizType === "gad7") {
      // 6 Clinical Anxiety Dimensions mapped directly from GAD-7 responses (0..3 pts each)
      const a = answers;
      dimensions = [
        { label: "Căng Thẳng", emoji: "⚡", val: Math.round(((a[0] || 0) / 3) * 100) },
        { label: "Lo Lan Tỏa", emoji: "🌪️", val: Math.round(((a[1] || 0) / 3) * 100) },
        { label: "Khó Kiểm Soát", emoji: "🎛️", val: Math.round(((a[2] || 0) / 3) * 100) },
        { label: "Khó Thư Giãn", emoji: "🛋️", val: Math.round(((a[3] || 0) / 3) * 100) },
        { label: "Bứt Rứt", emoji: "⏳", val: Math.round(((a[4] || 0) / 3) * 100) },
        { label: "Dễ Cáu & Sợ", emoji: "🛡️", val: Math.round((((a[5] || 0) + (a[6] || 0)) / 6) * 100) }
      ];
    } else {
      // 6 Clinical Depression Dimensions mapped directly from PHQ-9 responses (0..3 pts each)
      const a = answers;
      dimensions = [
        { label: "Giảm Hứng Thú", emoji: "🥀", val: Math.round(((a[0] || 0) / 3) * 100) },
        { label: "U Uất/Buồn", emoji: "🌧️", val: Math.round(((a[1] || 0) / 3) * 100) },
        { label: "Giấc Ngủ", emoji: "🌙", val: Math.round(((a[2] || 0) / 3) * 100) },
        { label: "Thiếu Sức", emoji: "🔋", val: Math.round(((a[3] || 0) / 3) * 100) },
        { label: "Ăn Uống", emoji: "🍽️", val: Math.round(((a[4] || 0) / 3) * 100) },
        { label: "Tập Trung/Tự Ti", emoji: "🎯", val: Math.round((((a[5] || 0) + (a[6] || 0) + (a[7] || 0)) / 9) * 100) }
      ];
    }

    const cx = 150;
    const cy = 135;
    const maxR = 80;
    const numAxes = dimensions.length;

    const levels = [0.2, 0.4, 0.6, 0.8, 1.0];
    let gridSvg = "";
    levels.forEach((lvl) => {
      const pts = dimensions.map((_, i) => {
        const angle = -Math.PI / 2 + (i * 2 * Math.PI / numAxes);
        const r = maxR * lvl;
        const x = (cx + r * Math.cos(angle)).toFixed(1);
        const y = (cy + r * Math.sin(angle)).toFixed(1);
        return `${x},${y}`;
      }).join(" ");
      gridSvg += `<polygon points="${pts}" fill="none" stroke="rgba(148, 163, 184, 0.28)" stroke-width="1" />`;
      const topY = (cy - maxR * lvl + 3).toFixed(1);
      gridSvg += `<text x="${cx + 4}" y="${topY}" font-size="8" fill="var(--text-muted)" opacity="0.6">${Math.round(lvl * 100)}</text>`;
    });

    let spokesSvg = "";
    let labelsSvg = "";
    dimensions.forEach((dim, i) => {
      const angle = -Math.PI / 2 + (i * 2 * Math.PI / numAxes);
      const xEnd = (cx + maxR * Math.cos(angle)).toFixed(1);
      const yEnd = (cy + maxR * Math.sin(angle)).toFixed(1);
      spokesSvg += `<line x1="${cx}" y1="${cy}" x2="${xEnd}" y2="${yEnd}" stroke="rgba(148, 163, 184, 0.25)" stroke-width="1" stroke-dasharray="2 2" />`;

      const xLabel = (cx + (maxR + 26) * Math.cos(angle)).toFixed(1);
      const yLabel = (cy + (maxR + 26) * Math.sin(angle) + 4).toFixed(1);
      labelsSvg += `<text x="${xLabel}" y="${yLabel}" text-anchor="middle" font-size="10" fill="var(--text-color)" font-weight="600">${dim.emoji} ${dim.label}</text>`;
    });

    const dataPoints = dimensions.map((dim, i) => {
      const angle = -Math.PI / 2 + (i * 2 * Math.PI / numAxes);
      const normalizedVal = Math.min(1.0, Math.max(0.08, dim.val / 100));
      const r = maxR * normalizedVal;
      const x = (cx + r * Math.cos(angle)).toFixed(1);
      const y = (cy + r * Math.sin(angle)).toFixed(1);
      return { x, y, dim };
    });

    const polygonPts = dataPoints.map(p => `${p.x},${p.y}`).join(" ");

    let dotsSvg = "";
    dataPoints.forEach(p => {
      dotsSvg += `<circle cx="${p.x}" cy="${p.y}" r="4.5" fill="#A855F7" stroke="#FFFFFF" stroke-width="1.8" />`;
    });

    container.innerHTML = `
      <svg viewBox="0 0 300 270" width="100%" height="235">
        ${gridSvg}
        ${spokesSvg}
        <polygon points="${polygonPts}" fill="rgba(168, 85, 247, 0.25)" stroke="#A855F7" stroke-width="2.5" stroke-linejoin="round" />
        ${dotsSvg}
        ${labelsSvg}
      </svg>
    `;

    if (chipsContainer) {
      chipsContainer.innerHTML = dimensions.map(d => {
        let badgeColor = "#10B981";
        if (d.val >= 66) badgeColor = "#EF4444";
        else if (d.val >= 33) badgeColor = "#F59E0B";

        return `
          <div class="quiz-dim-chip">
            <span>${d.emoji} ${d.label}</span>
            <strong style="color:${badgeColor}">${d.val}%</strong>
          </div>
        `;
      }).join("");
    }
  }

  // =========================================================================
  // 9. MINDFULNESS RELAXATION BREATHING (AUDIO & TIME MILESTONES ENGINE)
  // =========================================================================
  const circleBreathe = document.getElementById("circle-breathe");
  const breatheActionText = document.getElementById("breathe-action-text");
  const breatheTimerText = document.getElementById("breathe-timer-text");
  const btnToggleBreathe = document.getElementById("btn-toggle-breathe");
  const btnMode478 = document.getElementById("btn-mode-478");
  const btnModeBox = document.getElementById("btn-mode-box");
  const durationPresetsContainer = document.getElementById("breathe-duration-presets");
  const soundPresetsContainer = document.getElementById("breathe-sound-presets");
  const progressWrapper = document.getElementById("breathe-progress-wrapper");
  const sessionTimeEl = document.getElementById("breathe-session-time");
  const cycleCountEl = document.getElementById("breathe-cycle-count");
  const progressFillEl = document.getElementById("breathe-progress-fill");

  // State configurations
  state.breathingMode = "478"; // "478" | "box"
  state.breathingTargetDuration = 180; // Default 3 mins (180s, 0 = infinite)
  state.breathingSoundMode = "voice_bell"; // "voice_bell" | "bell_only" | "mute"
  state.breathingActive = false;
  state.breathingTimer = null;
  state.breathingSecondsElapsed = 0;
  state.breathingCycleCount = 0;

  // --- Web Audio API Tibetan Singing Bowl Synthesizer (Zero External Dependencies) ---
  let mindfulnessAudioCtx = null;

  function getMindfulnessAudioCtx() {
    if (!mindfulnessAudioCtx) {
      const AudioCtxClass = window.AudioContext || window.webkitAudioContext;
      if (AudioCtxClass) mindfulnessAudioCtx = new AudioCtxClass();
    }
    if (mindfulnessAudioCtx && mindfulnessAudioCtx.state === "suspended") {
      mindfulnessAudioCtx.resume();
    }
    return mindfulnessAudioCtx;
  }

  function playMindfulnessChime(freq = 432, duration = 3.2, gainPeak = 0.5) {
    if (state.breathingSoundMode === "mute") return;
    try {
      const ctx = getMindfulnessAudioCtx();
      if (!ctx) return;

      const now = ctx.currentTime;
      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.0001, now);
      masterGain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.03);
      masterGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      masterGain.connect(ctx.destination);

      // Harmonic resonance for deep acoustic bowl tone
      const harmonics = [
        { f: freq, g: 0.55 },
        { f: freq * 1.5, g: 0.28 },
        { f: freq * 2.01, g: 0.15 },
        { f: freq * 3.02, g: 0.07 }
      ];

      harmonics.forEach(h => {
        const osc = ctx.createOscillator();
        const hGain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(h.f, now);

        hGain.gain.setValueAtTime(h.g, now);
        hGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

        osc.connect(hGain);
        hGain.connect(masterGain);

        osc.start(now);
        osc.stop(now + duration);
      });
    } catch (e) {}
  }

  function playMilestoneCompletedFanfare() {
    if (state.breathingSoundMode === "mute") return;
    playMindfulnessChime(432, 3.8, 0.55);
    setTimeout(() => playMindfulnessChime(540, 3.8, 0.5), 550);
    setTimeout(() => playMindfulnessChime(648, 4.5, 0.65), 1100);
  }

  // Local Vietnamese voice clips with the browser speech engine as a fallback.
  const femaleVoiceAudios = {
    intro: new Audio("/static/audio/tts/intro.mp3"),
    inhale_4s: new Audio("/static/audio/tts/inhale_4s.mp3"),
    hold_7s: new Audio("/static/audio/tts/hold_7s.mp3"),
    hold_4s: new Audio("/static/audio/tts/hold_4s.mp3"),
    exhale_8s: new Audio("/static/audio/tts/exhale_8s.mp3"),
    exhale_4s: new Audio("/static/audio/tts/exhale_4s.mp3"),
    rest_4s: new Audio("/static/audio/tts/rest_4s.mp3"),
    completed: new Audio("/static/audio/tts/completed.mp3")
  };

  let activeVoiceAudio = null;

  function stopAllVoiceAudio() {
    if (activeVoiceAudio) {
      try {
        activeVoiceAudio.pause();
        activeVoiceAudio.currentTime = 0;
      } catch (e) {}
      activeVoiceAudio = null;
    }
  }

  async function playTtsFallback(text) {
    let objectUrl = null;
    try {
      const response = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text })
      });
      if (!response.ok) throw new Error(`TTS request failed with status ${response.status}`);
      objectUrl = URL.createObjectURL(await response.blob());
      const fallbackAudio = new Audio(objectUrl);
      activeVoiceAudio = fallbackAudio;
      fallbackAudio.addEventListener("ended", () => URL.revokeObjectURL(objectUrl), { once: true });
      await fallbackAudio.play();
    } catch (error) {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      console.warn("Không thể phát giọng đọc dự phòng.");
      showToast("Không thể phát giọng đọc lúc này.", "error");
    }
  }

  function playVietnameseFemaleVoice(audioKey, fallbackText = "") {
    if (state.breathingSoundMode !== "voice_bell") return;
    stopAllVoiceAudio();

    const audioObj = femaleVoiceAudios[audioKey];
    if (audioObj) {
      activeVoiceAudio = audioObj;
      audioObj.currentTime = 0;
      audioObj.volume = 1.0;
      const p = audioObj.play();
      if (p !== undefined) {
        p.catch(() => {
          if (fallbackText) void playTtsFallback(fallbackText);
        });
      }
    } else if (fallbackText) {
      void playTtsFallback(fallbackText);
    }
  }

  // Duration Presets Selection
  if (durationPresetsContainer) {
    durationPresetsContainer.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-duration]");
      if (!btn) return;
      durationPresetsContainer.querySelectorAll(".chip-btn").forEach(b => {
        b.classList.remove("active");
        b.setAttribute("aria-pressed", "false");
      });
      btn.classList.add("active");
      btn.setAttribute("aria-pressed", "true");
      state.breathingTargetDuration = parseInt(btn.getAttribute("data-duration"), 10);
      if (!state.breathingActive) {
        updateProgressDisplay();
      }
    });
  }

  // Sound Mode Presets Selection
  if (soundPresetsContainer) {
    soundPresetsContainer.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-sound]");
      if (!btn) return;
      soundPresetsContainer.querySelectorAll(".chip-btn").forEach(b => {
        b.classList.remove("active");
        b.setAttribute("aria-pressed", "false");
      });
      btn.classList.add("active");
      btn.setAttribute("aria-pressed", "true");
      state.breathingSoundMode = btn.getAttribute("data-sound");
      if (state.breathingSoundMode === "voice_bell") {
        playVietnameseFemaleVoice("inhale_4s", "Hít vào sâu bốn giây");
      } else if (state.breathingSoundMode === "bell_only") {
        playMindfulnessChime(520, 1.2, 0.3);
      }
    });
  }

  btnMode478.addEventListener("click", () => {
    btnMode478.classList.add("active");
    btnMode478.setAttribute("aria-pressed", "true");
    btnModeBox.classList.remove("active");
    btnModeBox.setAttribute("aria-pressed", "false");
    state.breathingMode = "478";
    if (state.breathingActive) stopBreathing();
  });

  btnModeBox.addEventListener("click", () => {
    btnModeBox.classList.add("active");
    btnModeBox.setAttribute("aria-pressed", "true");
    btnMode478.classList.remove("active");
    btnMode478.setAttribute("aria-pressed", "false");
    state.breathingMode = "box";
    if (state.breathingActive) stopBreathing();
  });

  function toggleBreathing() {
    if (state.breathingActive) {
      stopBreathing();
      showToast("Bài tập thở đã dừng.", "info");
    }
    else startBreathing();
  }

  btnToggleBreathe.addEventListener("click", toggleBreathing);

  if (circleBreathe) {
    circleBreathe.addEventListener("click", toggleBreathing);
    circleBreathe.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        toggleBreathing();
      }
    });
  }

  function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  }

  function updateProgressDisplay() {
    if (!progressWrapper) return;
    if (state.breathingTargetDuration > 0) {
      progressWrapper.style.display = "block";
      const remaining = Math.max(0, state.breathingTargetDuration - state.breathingSecondsElapsed);
      sessionTimeEl.textContent = `⏳ Còn lại: ${formatTime(remaining)} / ${formatTime(state.breathingTargetDuration)}`;
      cycleCountEl.textContent = `🌿 Chu kỳ: ${state.breathingCycleCount}`;
      const pct = Math.min(100, Math.round((state.breathingSecondsElapsed / state.breathingTargetDuration) * 100));
      progressFillEl.style.width = `${pct}%`;
    } else {
      progressWrapper.style.display = "block";
      sessionTimeEl.textContent = `⏱️ Đã tập: ${formatTime(state.breathingSecondsElapsed)}`;
      cycleCountEl.textContent = `🌿 Chu kỳ: ${state.breathingCycleCount}`;
      progressFillEl.style.width = `100%`;
    }
  }

  function startBreathing() {
    state.breathingActive = true;
    state.breathingSecondsElapsed = 0;
    state.breathingCycleCount = 0;
    btnToggleBreathe.textContent = "⏹️ Dừng Bài Tập Thở";
    btnToggleBreathe.setAttribute("aria-pressed", "true");
    circleBreathe.setAttribute("aria-pressed", "true");
    circleBreathe.setAttribute("aria-label", "Dừng bài tập thở");
    btnToggleBreathe.style.background = "var(--danger)";
    btnToggleBreathe.style.color = "#FFFFFF";

    breatheActionText.style.display = "block";
    breatheActionText.textContent = "Chuẩn bị";
    breatheTimerText.textContent = "BẮT ĐẦU";
    breatheTimerText.classList.remove("countdown-active");

    getMindfulnessAudioCtx();
    updateProgressDisplay();

    // Initial chime and Vietnamese female voice prompt
    playMindfulnessChime(396, 3.2, 0.45);
    playVietnameseFemaleVoice("intro", "Bắt đầu thả lỏng và hít thở cùng An Nhiên nhé.");
    showToast("Bài tập thở đã bắt đầu.");

    setTimeout(() => {
      if (!state.breathingActive) return;
      initiateBreathingPhases();
    }, 1800);
  }

  function stopBreathing(completed = false) {
    state.breathingActive = false;
    if (state.breathingTimer) {
      clearInterval(state.breathingTimer);
      state.breathingTimer = null;
    }
    stopAllVoiceAudio();

    btnToggleBreathe.textContent = "▶️ Bắt Đầu Bài Tập Thở";
    btnToggleBreathe.setAttribute("aria-pressed", "false");
    circleBreathe.setAttribute("aria-pressed", "false");
    circleBreathe.setAttribute("aria-label", "Bắt đầu bài tập thở");
    btnToggleBreathe.style.background = "";
    btnToggleBreathe.style.color = "";
    circleBreathe.className = "circle-breathe";

    if (completed) {
      breatheActionText.style.display = "block";
      breatheActionText.textContent = "Hoàn thành! ✨";
      breatheTimerText.classList.remove("countdown-active");
      breatheTimerText.textContent = "BẮT ĐẦU";
      playMilestoneCompletedFanfare();
      playVietnameseFemaleVoice("completed", "Phiên tập thở đã hoàn thành. Hãy mở mắt từ từ và giữ trọn sự an yên này nhé.");
      showToast("Bạn đã hoàn thành bài tập thở.");
    } else {
      breatheActionText.style.display = "none";
      breatheTimerText.classList.remove("countdown-active");
      breatheTimerText.textContent = "BẮT ĐẦU";
    }
  }

  function initiateBreathingPhases() {
    if (!state.breathingActive) return;

    let phases = [];
    if (state.breathingMode === "478") {
      phases = [
        { name: "inhale", title: "Hít vào sâu", duration: 4, audioKey: "inhale_4s", voice: "Hít vào sâu bốn giây", chimeFreq: 432, css: "circle-breathe inhale" },
        { name: "hold", title: "Giữ hơi thở", duration: 7, audioKey: "hold_7s", voice: "Giữ hơi thở bảy giây", chimeFreq: 528, css: "circle-breathe hold" },
        { name: "exhale", title: "Thở ra êm", duration: 8, audioKey: "exhale_8s", voice: "Thở ra từ từ tám giây", chimeFreq: 396, css: "circle-breathe exhale" }
      ];
    } else {
      phases = [
        { name: "inhale", title: "Hít vào", duration: 4, audioKey: "inhale_4s", voice: "Hít vào bốn giây", chimeFreq: 432, css: "circle-breathe inhale" },
        { name: "hold1", title: "Giữ hơi", duration: 4, audioKey: "hold_4s", voice: "Giữ hơi bốn giây", chimeFreq: 528, css: "circle-breathe hold" },
        { name: "exhale", title: "Thở ra", duration: 4, audioKey: "exhale_4s", voice: "Thở ra bốn giây", chimeFreq: 396, css: "circle-breathe exhale" },
        { name: "hold2", title: "Nghỉ ngơi", duration: 4, audioKey: "rest_4s", voice: "Thả lỏng bốn giây", chimeFreq: 360, css: "circle-breathe" }
      ];
    }

    let phaseIndex = 0;
    let currentPhaseSecondsLeft = phases[0].duration;

    function applyPhase(phase) {
      circleBreathe.className = phase.css;
      breatheActionText.style.display = "block";
      breatheActionText.textContent = phase.title;
      breatheTimerText.classList.add("countdown-active");
      breatheTimerText.textContent = `${currentPhaseSecondsLeft}s`;
      playMindfulnessChime(phase.chimeFreq, 3.2, 0.45);
      playVietnameseFemaleVoice(phase.audioKey, phase.voice);
    }

    applyPhase(phases[0]);

    state.breathingTimer = setInterval(() => {
      if (!state.breathingActive) {
        clearInterval(state.breathingTimer);
        return;
      }

      state.breathingSecondsElapsed++;
      currentPhaseSecondsLeft--;

      updateProgressDisplay();

      // Check if session milestone reached
      if (state.breathingTargetDuration > 0 && state.breathingSecondsElapsed >= state.breathingTargetDuration) {
        stopBreathing(true);
        return;
      }

      if (currentPhaseSecondsLeft > 0) {
        breatheTimerText.textContent = `${currentPhaseSecondsLeft}s`;
      } else {
        phaseIndex++;
        if (phaseIndex >= phases.length) {
          phaseIndex = 0;
          state.breathingCycleCount++;
          updateProgressDisplay();
        }
        currentPhaseSecondsLeft = phases[phaseIndex].duration;
        applyPhase(phases[phaseIndex]);
      }
    }, 1000);
  }

  // =========================================================================
  // 10. AUTO-IDLE & PRIVACY SLEEP MODE (1 HOUR TIMEOUT)
  // =========================================================================
  const IDLE_TIMEOUT_MS = 60 * 60 * 1000;
  let lastActiveTimestamp = Date.now();
  let isSleeping = false;
  const sleepOverlay = document.getElementById("sleep-overlay");
  const btnWakeUp = document.getElementById("btn-wake-up");

  function recordActivity() {
    if (!isSleeping) {
      lastActiveTimestamp = Date.now();
    }
  }

  ["touchstart", "touchmove", "mousemove", "mousedown", "keydown", "scroll", "click"].forEach(evt => {
    window.addEventListener(evt, recordActivity, { passive: true });
  });

  function putToSleep() {
    if (isSleeping) return;
    isSleeping = true;
    if (sleepOverlay) sleepOverlay.style.display = "flex";
    stopBreathing();
    document.querySelectorAll("audio").forEach(a => a.pause());
  }

  function wakeUp() {
    isSleeping = false;
    lastActiveTimestamp = Date.now();
    if (sleepOverlay) sleepOverlay.style.display = "none";
    state.messages = [
      {
        role: "model",
        content: "Chào bạn, mình là **An Nhiên Tâm Lý**. Phiên trò chuyện mới đã sẵn sàng. Bạn đang cảm thấy thế nào rồi?"
      }
    ];
    saveStoredMessages(state.messages);
    renderMessages();
    activateTab("tab-chat");
    showToast("Phiên trò chuyện mới đã sẵn sàng.");
  }

  if (btnWakeUp) {
    btnWakeUp.addEventListener("click", wakeUp);
  }

  setInterval(() => {
    if (!isSleeping && (Date.now() - lastActiveTimestamp >= IDLE_TIMEOUT_MS)) {
      putToSleep();
    }
  }, 15000);

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && !isSleeping) {
      if (Date.now() - lastActiveTimestamp >= IDLE_TIMEOUT_MS) {
        putToSleep();
      }
    }
  });
});

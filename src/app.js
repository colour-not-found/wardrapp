(function () {
  const I18N = window.WardrappI18n;
  const DATA = window.WardrappData;

  const state = {
    lang: localStorage.getItem("wardrapp-lang") || "pl",
    theme: localStorage.getItem("wardrapp-theme") || "light",
    screen: "onboarding",
    history: [],

    // User & Auth state
    isGuest: false,
    userName: "Natalia",
    userEmail: "natalia@example.com",
    authTab: "register",
    authCode: "4821",

    // Fashion Preferences & Sizes
    selectedStyles: new Set(["minimal", "smart", "capsule"]),
    selectedPriorities: new Set(["deals", "secondhand"]),
    selectedStores: new Set(["Zalando", "Answear", "Vinted"]),
    sizeTop: "S",
    sizeBottom: "S",
    budget: "mid",

    // Color Palette Setup (face photo first, manual alt, optional quiz)
    paletteTab: "photo", // "photo" | "manual"
    facePhotoSample: false,
    showOptQuiz: false,
    quizUndertone: "cool",
    quizJewelry: "silver",
    quizContrast: "soft",
    paletteId: "soft-summer",

    // Discover & Product
    selectedProductId: "trench",
    selectedSize: "S",
    discoverFilter: "all",
    searchQuery: "",

    // Fitting Room (single-garment edits on tryon-base.jpg)
    aiProductId: "trench",
    aiMode: "after",
    aiWarmLight: false,
    aiGenerating: false,

    // Demo Modal Dialog
    showDemoDialog: false,

    // Closet & Outfit Builder
    closetTab: "items",
    builderTopId: "blazer",
    builderBottomId: "trousers",
    builderDay: "dayMon",
    savedOutfitsCount: 4,
    priceAlerts: { dress: true, accessories: false },
    showAddClosetSheet: false,
    customClosetItems: [],
    closetIds: new Set(DATA.products.filter(p => p.inCloset).map(p => p.id)),

    // Deals & Swap
    dealFilter: "all",
    watchedDeals: { trench: true, knit: true },
    swapFilter: "all",
    proposedSwaps: {},
    swapSheetItemId: null,
    swapOfferProductId: "trench",
    swapNoteDraft: "",
    swapListings: DATA.swapListings.map(s => ({ ...s })),

    // Messages Inbox & Threads (Users + Swap Proposals + Stylist)
    msgTab: "all", // "all" | "swaps" | "stylist"
    activeThreadId: "t-ola",
    threads: DATA.initialThreads.map(th => ({
      ...th,
      swapOffer: th.swapOffer ? { ...th.swapOffer } : null,
      messages: th.messages.map(m => ({ ...m }))
    })),
    chatDraft: "",

    // Notifications
    notifications: DATA.notifications.map(n => ({ ...n })),

    // Community
    commTab: "inspo",
    pollVote: null,
    pollCounts: { trench: 18, blazer: 24 },
    showAskSheet: false,
    posts: DATA.communityPosts.map(p => ({ ...p })),
    toast: null
  };

  let toastTimer = null;
  let lastRenderedScreen = null;

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderOverlays() {
    const overlayRoot = document.getElementById("overlayRoot");
    if (!overlayRoot) return;
    overlayRoot.innerHTML =
      renderAskSheet() +
      renderSwapSheet() +
      renderAddClosetSheet() +
      renderDemoDialog() +
      (state.toast ? `<div class="toast" role="status" aria-live="polite">${esc(state.toast)}</div>` : "");
    bindOverlayEvents();
  }

  function showToast(msg) {
    state.toast = msg;
    renderOverlays();
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { state.toast = null; renderOverlays(); }, 2600);
  }

  function t(key) {
    return (I18N[state.lang] && I18N[state.lang][key]) || key;
  }

  function loc(obj) {
    return typeof obj === "string" ? obj : (obj[state.lang] || obj.pl);
  }

  function navigateTo(nextScreen, resetHistory) {
    if (resetHistory) {
      state.history = [];
    } else if (state.screen !== nextScreen) {
      state.history.push(state.screen);
      if (state.history.length > 20) state.history.shift();
    }
    state.screen = nextScreen;
    const body = document.getElementById("appBody");
    if (body) body.scrollTop = 0;
    render();
  }

  function goBack(fallback) {
    const prev = state.history.pop();
    state.screen = prev || fallback || "discover";
    const body = document.getElementById("appBody");
    if (body) body.scrollTop = 0;
    render();
  }

  function openThread(threadId) {
    const th = state.threads.find(x => x.id === threadId);
    if (th) th.unread = false;
    state.activeThreadId = threadId;
    navigateTo("thread");
  }

  function getActivePalette() {
    return DATA.palettes[state.paletteId] || DATA.palettes["soft-summer"];
  }

  function getProductMatch(p) {
    if (p && p.matchByPalette && p.matchByPalette[state.paletteId] != null) {
      return p.matchByPalette[state.paletteId];
    }
    return (p && p.colorMatch) || 90;
  }

  function computePaletteFromQuiz() {
    if (state.quizUndertone === "warm") {
      state.paletteId = state.quizContrast === "high" ? "warm-autumn" : "light-spring";
    } else if (state.quizUndertone === "neutral") {
      state.paletteId = state.quizJewelry === "gold" ? "light-spring" : "soft-summer";
    } else {
      state.paletteId = state.quizContrast === "high" ? "cool-winter" : "soft-summer";
    }
  }

  function icon(name) {
    const svgs = {
      discover: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
      closet: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M12 5a2 2 0 1 0-2-2c0 1.2 2 2 2 3.5V8l8 5.5A1.5 1.5 0 0 1 19 16H5a1.5 1.5 0 0 1-1-2.5L12 8"/></svg>',
      ai: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/></svg>',
      deals: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M20.59 13.41 13.42 20.58a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><circle cx="7" cy="7" r="1.2" fill="currentColor"/></svg>',
      community: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
      search: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
      palette: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="13.5" cy="6.5" r=".8" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".8" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".8" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".8" fill="currentColor"/><path d="M12 2a10 10 0 1 0 0 20 2 2 0 0 0 2-2c0-.5-.2-1-.5-1.3-.3-.3-.5-.8-.5-1.2a2 2 0 0 1 2-2h2.4A4.6 4.6 0 0 0 22 10.9C22 5.9 17.5 2 12 2z"/></svg>',
      bell: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>',
      heart: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21.2l7.8-7.7 1-1.1a5.5 5.5 0 0 0 0-7.8z"/></svg>',
      chat: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
      swap: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M16 3l4 4-4 4"/><path d="M20 7H4"/><path d="M8 21l-4-4 4-4"/><path d="M4 17h16"/></svg>'
    };
    return svgs[name] || "";
  }

  function triggerAIGenerate(productId) {
    const candidate = DATA.products.find(x => x.id === productId);
    if (candidate && !candidate.tryonReady) {
      showToast(t("aiUnavailableToast"));
      return;
    }
    state.aiProductId = productId || state.aiProductId;
    if (state.screen !== "ai") navigateTo("ai");
    state.aiGenerating = true;
    state.aiMode = "after";
    render();
    setTimeout(() => {
      state.aiGenerating = false;
      render();
    }, 620);
  }

  function renderOnboarding() {
    return `
      <div class="screen flush onboarding">
        <div class="onb-bg-reel">
          <video class="onb-bg-video" autoplay loop muted playsinline preload="auto" poster="./assets/tryon-trench.jpg">
            <source src="./assets/wardrapp-landing-loop.mp4" type="video/mp4" />
          </video>
        </div>
        <div class="onb-scrim"></div>
        <div class="onb-bottom-stack">
          <div class="onb-brand-row">
            <span class="onb-brand-word">Wardrapp</span>
            <span class="onb-pill">${t("onbBadge")}</span>
          </div>
          <div>
            <h1>${t("onbTitle")}</h1>
            <p>${t("onbDesc")}</p>
            <ul class="onb-list">
              <li><span class="onb-dot"></span>${t("onbFeature1")}</li>
              <li><span class="onb-dot"></span>${t("onbFeature2")}</li>
              <li><span class="onb-dot"></span>${t("onbFeature3")}</li>
            </ul>
          </div>
          <div class="onb-actions">
            <button class="m3-btn m3-btn-filled m3-btn-full" id="startRegisterBtn">${t("onbCtaStart")}</button>
            <div class="cta-pair" style="margin:0">
              <button class="m3-btn compact onb-btn-ghost" id="startLoginBtn">${t("onbCtaLogin")}</button>
              <button class="m3-btn compact onb-btn-ghost" id="startGuestBtn">${t("onbCtaGuest")}</button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderAuth() {
    return `
      <div class="screen">
        <div class="wizard-head">
          <button class="m3-chip compact" data-back="onboarding">← ${t("back")}</button>
          <span class="wizard-step-label">Wardrapp</span>
        </div>

        ${state.authTab === "verify" ? `
          <h1 class="wizard-title">${t("authVerifyTitle")}</h1>
          <p class="wizard-sub">${t("authVerifySub")}</p>
          <div class="m3-field">
            <label>${t("authVerifyCodeLabel")}</label>
            <input class="m3-input" id="authCodeInput" type="text" maxlength="4" value="${state.authCode}" />
          </div>
          <button class="m3-btn m3-btn-filled m3-btn-full" id="verifyConfirmBtn" style="margin-bottom:10px">${t("authVerifyBtn")}</button>
          <button class="m3-btn m3-btn-outlined m3-btn-full" data-toast="${t("authResendToast")}">${t("authResend")}</button>
        ` : state.authTab === "reset" ? `
          <h1 class="wizard-title">${t("authResetTitle")}</h1>
          <p class="wizard-sub">${t("authResetSub")}</p>
          <div class="m3-field">
            <label>${t("authEmailLabel")}</label>
            <input class="m3-input" type="email" value="${state.userEmail}" placeholder="${t("authEmailPlaceholder")}" />
          </div>
          <button class="m3-btn m3-btn-filled m3-btn-full" id="resetSubmitBtn" style="margin-bottom:10px">${t("authResetBtn")}</button>
          <button class="m3-btn m3-btn-outlined m3-btn-full" data-auth-tab="login">← ${t("back")}</button>
        ` : `
          <div class="segmented two">
            <button class="seg-btn ${state.authTab === "register" ? "active" : ""}" data-auth-tab="register">${t("authRegisterTab")}</button>
            <button class="seg-btn ${state.authTab === "login" ? "active" : ""}" data-auth-tab="login">${t("authLoginTab")}</button>
          </div>

          ${state.authTab === "register" ? `
            <div class="m3-field">
              <label>${t("authNameLabel")}</label>
              <input class="m3-input" id="authNameInput" type="text" value="${state.userName}" placeholder="${t("authNamePlaceholder")}" />
            </div>
          ` : ""}

          <div class="m3-field">
            <label>${t("authEmailLabel")}</label>
            <input class="m3-input" id="authEmailInput" type="email" value="${state.userEmail}" placeholder="${t("authEmailPlaceholder")}" />
          </div>

          <div class="m3-field">
            <label>${t("authPassLabel")}</label>
            <input class="m3-input" type="password" value="wardrapp2026" placeholder="${t("authPassPlaceholder")}" />
          </div>

          ${state.authTab === "register" ? `
            <button class="m3-btn m3-btn-filled m3-btn-full" id="registerSubmitBtn" style="margin-top:8px">${t("authRegisterBtn")}</button>
          ` : `
            <button class="m3-btn m3-btn-filled m3-btn-full" id="loginSubmitBtn" style="margin-top:8px;margin-bottom:10px">${t("authLoginBtn")}</button>
            <button class="m3-btn m3-btn-outlined m3-btn-full" data-auth-tab="reset">${t("authForgotLink")}</button>
          `}
        `}
      </div>
    `;
  }

  function renderSetupPrefs() {
    const opts = DATA.preferenceOptions;
    return `
      <div class="screen">
        <div class="wizard-head">
          <button class="m3-chip compact" data-back="auth">← ${t("back")}</button>
          <div class="wizard-progress"><div class="wizard-progress-fill" style="width:33%"></div></div>
          <span class="wizard-step-label">${t("stepOf")} 1 / 3</span>
        </div>

        <h1 class="wizard-title">${t("prefTitle")}</h1>
        <p class="wizard-sub">${t("prefSub")}</p>

        <div class="field-label">${t("prefStyleLabel")}</div>
        <div class="choice-grid">
          ${opts.styles.map(s => `
            <button class="m3-chip ${state.selectedStyles.has(s.id) ? "active" : ""}" data-toggle-style="${s.id}">${loc(s.label)}</button>
          `).join("")}
        </div>

        <div class="field-label">${t("prefPriorityLabel")}</div>
        <div class="choice-grid">
          ${opts.priorities.map(pr => `
            <button class="m3-chip ${state.selectedPriorities.has(pr.id) ? "active" : ""}" data-toggle-priority="${pr.id}">${loc(pr.label)}</button>
          `).join("")}
        </div>

        <div class="field-label">${t("prefStoresLabel")}</div>
        <div class="choice-grid">
          ${opts.stores.map(st => `
            <button class="m3-chip ${state.selectedStores.has(st) ? "active" : ""}" data-toggle-store="${st}">${st}</button>
          `).join("")}
        </div>

        <div class="detail-card">
          <div class="field-label">${t("prefSizeTopLabel")}</div>
          <div class="size-row" style="margin-bottom:12px">
            ${["XS", "S", "M", "L"].map(sz => `<button class="size-pill ${state.sizeTop === sz ? "active" : ""}" data-size-top="${sz}">${sz}</button>`).join("")}
          </div>
          <div class="field-label">${t("prefSizeBottomLabel")}</div>
          <div class="size-row" style="margin-bottom:12px">
            ${["XS", "S", "M", "L"].map(sz => `<button class="size-pill ${state.sizeBottom === sz ? "active" : ""}" data-size-bottom="${sz}">${sz}</button>`).join("")}
          </div>
          <div class="field-label">${t("prefBudgetLabel")}</div>
          <div class="choice-grid" style="margin-bottom:0">
            ${opts.budgets.map(b => `
              <button class="m3-chip ${state.budget === b.id ? "active" : ""}" data-budget="${b.id}">${loc(b.label)}</button>
            `).join("")}
          </div>
        </div>

        <div class="cta-pair">
          <button class="m3-btn m3-btn-outlined" data-nav="setup-palette">${t("skipStep")}</button>
          <button class="m3-btn m3-btn-filled" data-nav="setup-palette">${t("nextStep")}</button>
        </div>
      </div>
    `;
  }

  function renderSetupPalette() {
    const q = DATA.quizQuestions;
    const pal = getActivePalette();
    return `
      <div class="screen">
        <div class="wizard-head">
          <button class="m3-chip compact" data-back="setup-prefs">← ${t("back")}</button>
          <div class="wizard-progress"><div class="wizard-progress-fill" style="width:66%"></div></div>
          <span class="wizard-step-label">${t("stepOf")} 2 / 3</span>
        </div>

        <h1 class="wizard-title">${t("palQuizTitle")}</h1>
        <p class="wizard-sub">${t("palQuizSub")}</p>

        <div class="segmented two">
          <button class="seg-btn ${state.paletteTab === "photo" ? "active" : ""}" data-pal-tab="photo">${t("palModePhoto")}</button>
          <button class="seg-btn ${state.paletteTab === "manual" ? "active" : ""}" data-pal-tab="manual">${t("palModeManual")}</button>
        </div>

        ${state.paletteTab === "photo" ? `
          <div class="photo-upload-box">
            ${state.facePhotoSample ? `
              <img class="photo-upload-preview face-crop" src="./assets/portrait-natalia.jpg" alt="${t("palPhotoTitle")}" />
              <div style="font-size:0.76rem;font-weight:600;margin-bottom:10px;color:var(--md-sys-color-primary)">
                ${t("palPhotoSampleActive")}
              </div>
            ` : `
              <div class="face-placeholder" data-demo-upload="1" role="button" tabindex="0">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M12 13a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z"/>
                  <path d="M6 20a6 6 0 0 1 12 0"/>
                  <rect x="3" y="3" width="18" height="18" rx="4" stroke-dasharray="2.5 2.5"/>
                </svg>
                <span>${t("palPhotoPlaceholderTitle")}</span>
              </div>
              <div style="font-size:0.74rem;font-weight:500;margin-bottom:10px;color:var(--md-sys-color-on-surface-variant)">
                ${t("palPhotoPlaceholderSub")}
              </div>
            `}
            <button class="m3-btn m3-btn-filled m3-btn-full" data-demo-upload="1" style="margin-bottom:8px">${t("palPhotoUploadBtn")}</button>
            <button class="m3-btn compact m3-btn-outlined m3-btn-full" id="demoFaceAnalyzeBtn">${t("palPhotoDemoBtn")}</button>
          </div>

          <div class="detail-card">
            <strong class="detail-card-title" style="display:block;margin-bottom:10px">${t("palPhotoTitle")}</strong>
            <ul class="onb-list">
              <li><span class="onb-dot"></span>${t("palPhotoStep1")}</li>
              <li><span class="onb-dot"></span>${t("palPhotoStep2")}</li>
              <li><span class="onb-dot"></span>${t("palPhotoStep3")}</li>
            </ul>
          </div>
        ` : `
          <div class="field-label">${t("palManualTitle")}</div>
          ${Object.values(DATA.palettes).map(item => `
            <button class="choice-card ${state.paletteId === item.id ? "active" : ""}" data-manual-palette="${item.id}">
              <div>
                <strong>${loc(item.name)}</strong>
                <span>${loc(item.desc)}</span>
              </div>
              <div class="mini-swatches">
                ${item.best.slice(0, 3).map(c => `<span class="mini-swatch" style="background:${c.hex}"></span>`).join("")}
              </div>
            </button>
          `).join("")}
        `}

        <div class="editorial-banner" style="cursor:default;margin-top:12px">
          <div class="banner-top">
            <span class="banner-tag">${t("palResultLabel")}</span>
            <div class="mini-swatches">
              ${pal.best.slice(0, 4).map(c => `<span class="mini-swatch" style="background:${c.hex}"></span>`).join("")}
            </div>
          </div>
          <h3>${loc(pal.name)}</h3>
          <p>${loc(pal.desc)}</p>
        </div>

        <button class="m3-btn compact m3-btn-outlined m3-btn-full" id="toggleOptQuizBtn" style="margin-bottom:12px">
          ${state.showOptQuiz ? t("palOptQuizHide") : t("palOptQuizToggle")}
        </button>

        ${state.showOptQuiz ? `
          <div class="detail-card">
            <div class="field-label">${t("palQ1")}</div>
            ${q.undertone.map(o => `
              <button class="choice-card ${state.quizUndertone === o.id ? "active" : ""}" data-quiz-undertone="${o.id}">
                <div><strong>${loc(o.label)}</strong><span>${loc(o.sub)}</span></div>
                <span class="swatch-dot-lg" style="background:${o.color}"></span>
              </button>
            `).join("")}

            <div class="field-label" style="margin-top:12px">${t("palQ2")}</div>
            ${q.jewelry.map(o => `
              <button class="choice-card ${state.quizJewelry === o.id ? "active" : ""}" data-quiz-jewelry="${o.id}">
                <div><strong>${loc(o.label)}</strong><span>${loc(o.sub)}</span></div>
                <span class="swatch-dot-lg" style="background:${o.color}"></span>
              </button>
            `).join("")}

            <div class="field-label" style="margin-top:12px">${t("palQ3")}</div>
            ${q.contrast.map(o => `
              <button class="choice-card ${state.quizContrast === o.id ? "active" : ""}" data-quiz-contrast="${o.id}">
                <div><strong>${loc(o.label)}</strong><span>${loc(o.sub)}</span></div>
                <span class="swatch-dot-lg" style="background:${o.color}"></span>
              </button>
            `).join("")}
          </div>
        ` : ""}

        <div class="cta-pair">
          <button class="m3-btn m3-btn-outlined" data-nav="setup-photo">${t("skipStep")}</button>
          <button class="m3-btn m3-btn-filled" data-nav="setup-photo">${t("nextStep")}</button>
        </div>
      </div>
    `;
  }

  function renderSetupPhoto() {
    return `
      <div class="screen">
        <div class="wizard-head">
          <button class="m3-chip compact" data-back="setup-palette">← ${t("back")}</button>
          <div class="wizard-progress"><div class="wizard-progress-fill" style="width:100%"></div></div>
          <span class="wizard-step-label">${t("stepOf")} 3 / 3</span>
        </div>

        <h1 class="wizard-title">${t("photoTitle")}</h1>
        <p class="wizard-sub">${t("photoSub")}</p>

        <div class="photo-upload-box">
          <img class="photo-upload-preview" src="./assets/tryon-base.jpg" alt="Base silhouette" />
          <div style="font-size:0.76rem;font-weight:600;margin-bottom:10px;color:var(--md-sys-color-primary)">
            ${t("photoUsingSample")}
          </div>
          <div class="cta-pair" style="margin:0">
            <button class="m3-btn compact m3-btn-tonal" data-demo-upload="1">${t("photoUploadOwn")}</button>
            <button class="m3-btn compact m3-btn-outlined" data-toast="${t("photoUsingSample")}">${t("photoUseSample")}</button>
          </div>
        </div>

        <div class="detail-card">
          <ul class="onb-list">
            <li><span class="onb-dot"></span>${t("photoTip1")}</li>
            <li><span class="onb-dot"></span>${t("photoTip2")}</li>
            <li><span class="onb-dot"></span>${t("photoTip3")}</li>
          </ul>
        </div>

        <button class="m3-btn m3-btn-filled m3-btn-full" id="finishWizardBtn">${t("finishSetup")}</button>
      </div>
    `;
  }

  function renderNotifications() {
    const unreadCount = state.notifications.filter(n => n.unread).length;
    return `
      <div class="screen">
        <div class="top-bar">
          <div>
            <div class="top-bar-sub">${t("notifSub")}</div>
            <div class="top-bar-title">${t("notifTitle")}</div>
          </div>
          <button class="m3-chip compact" data-back="discover">← ${t("back")}</button>
        </div>

        <button class="m3-chip ${unreadCount > 0 ? "active" : ""}" style="margin-bottom:12px${unreadCount === 0 ? ";opacity:0.55;cursor:default" : ""}" id="markAllReadBtn" ${unreadCount === 0 ? "disabled" : ""}>${t("notifMarkAll")}</button>

        ${state.notifications.map(n => `
          <div class="notif-item ${n.unread ? "unread" : ""}" data-open-notif="${n.id}">
            ${n.unread ? `<span class="notif-badge"></span>` : `<span style="width:8px;flex-shrink:0"></span>`}
            <div style="min-width:0;flex:1">
              <div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:3px">
                <strong style="font-size:0.84rem">${loc(n.title)}</strong>
                <span style="font-size:0.7rem;color:var(--md-sys-color-on-surface-variant);white-space:nowrap">${loc(n.time)}</span>
              </div>
              <p style="font-size:0.78rem;color:var(--md-sys-color-on-surface-variant);line-height:1.42">${loc(n.body)}</p>
            </div>
          </div>
        `).join("")}
      </div>
    `;
  }

  function getDiscoverFiltered() {
    const q = state.searchQuery.trim().toLowerCase();
    return DATA.products.filter(p => {
      if (state.discoverFilter === "color" && getProductMatch(p) < 90) return false;
      if (state.discoverFilter === "fairtrade" && !p.fairtrade) return false;
      if (state.discoverFilter === "secondhand" && !p.secondhand) return false;
      if (state.discoverFilter === "office" && !p.office) return false;
      if (q) {
        const hay = (p.brand + " " + loc(p.name) + " " + p.store).toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function renderDiscoverResults(filtered) {
    if (filtered.length === 0) {
      return `
        <div class="detail-card" style="text-align:center">
          <p class="detail-card-copy" style="margin-bottom:10px">${t("emptyFilter")}</p>
          <button class="m3-chip active" id="clearDiscoverFilters">${t("clearFilters")}</button>
        </div>
      `;
    }
    return `
      <div class="product-grid">
        ${filtered.map(p => `
          <article class="product-card" data-product="${p.id}">
            <div class="product-media">
              <img src="${p.image}" alt="${loc(p.name)}" />
              <span class="badge-float-tl"><span class="badge-dot" style="background:${p.swatch}"></span>${getProductMatch(p)}%</span>
              <span class="badge-float-tr">-${p.discount}%</span>
              ${p.secondhand ? `<span class="badge-float-bl">${t("secondhandTag")}</span>` : (p.fairtrade ? `<span class="badge-float-bl">${t("fairtradeTag")}</span>` : "")}
            </div>
            <div class="product-brand">${p.brand} · ${p.store}</div>
            <div class="product-name">${loc(p.name)}</div>
            <div class="product-price-row">
              <span class="price-now">${p.price} ${t("currency")}</span>
              <span class="price-old">${p.oldPrice} ${t("currency")}</span>
            </div>
          </article>
        `).join("")}
      </div>
    `;
  }

  function renderDiscover() {
    const filtered = getDiscoverFiltered();
    const pal = getActivePalette();
    const unreadNotifs = state.notifications.filter(n => n.unread).length;
    const unreadMsgs = state.threads.filter(th => th.unread).length;
    const subText = state.isGuest ? t("greetingSubGuest") : `${t("greetingSub")} ${loc(pal.name)}`;
    const safeName = esc(state.userName);
    const titleText = state.isGuest ? t("greetingTitleGuest") : `${t("greetingTitle")} ${safeName}`;

    return `
      <div class="screen">
        <div class="top-bar">
          <div>
            <div class="top-bar-sub">${subText}</div>
            <div class="top-bar-title">${titleText}</div>
          </div>
          <div class="top-bar-actions">
            <button class="icon-btn" style="position:relative" data-nav="messages" title="${t("msgTitle")}" aria-label="${t("msgTitle")}">
              ${icon("chat")}
              ${unreadMsgs > 0 ? `<span class="notif-dot"></span>` : ""}
            </button>
            <button class="icon-btn" style="position:relative" data-nav="notifications" title="${t("notifTitle")}" aria-label="${t("notifTitle")}">
              ${icon("bell")}
              ${unreadNotifs > 0 ? `<span class="notif-dot"></span>` : ""}
            </button>
            <button class="avatar-btn" data-nav="profile" title="${t("profileTitle")}" aria-label="${t("profileTitle")}">
              <img src="./assets/portrait-natalia.jpg" alt="${safeName}" />
            </button>
          </div>
        </div>

        <div class="search-box">
          ${icon("search")}
          <input id="discoverSearch" type="text" value="${esc(state.searchQuery)}" placeholder="${t("searchPlaceholder")}" aria-label="${t("searchPlaceholder")}" />
        </div>

        <div class="chips-row">
          ${[
            ["all", t("chipAll")],
            ["color", t("chipColor")],
            ["fairtrade", t("chipFairtrade")],
            ["secondhand", t("chipSecondhand")],
            ["office", t("chipOffice")]
          ].map(([id, label]) => `
            <button class="m3-chip ${state.discoverFilter === id ? "active" : ""}" data-filter="${id}">${label}</button>
          `).join("")}
        </div>

        <div class="quick-pair">
          <button class="quick-card" data-nav="swap">
            <div style="color:var(--md-sys-color-tertiary);margin-bottom:2px">${icon("swap")}</div>
            <strong>${t("quickSwapTitle")}</strong>
            <span>${t("quickSwapSub")}</span>
          </button>
          <button class="quick-card" data-nav="messages">
            <div style="color:var(--md-sys-color-primary);margin-bottom:2px">${icon("chat")}</div>
            <strong>${t("quickMessagesTitle")}</strong>
            <span>${t("quickMessagesSub")}</span>
          </button>
        </div>

        ${state.isGuest ? `
          <div class="editorial-banner" data-nav="setup-palette">
            <div class="banner-top">
              <span class="banner-tag">${t("bannerColorTag")}</span>
              <div class="mini-swatches">
                ${pal.best.slice(0, 4).map(c => `<span class="mini-swatch" style="background:${c.hex}"></span>`).join("")}
              </div>
            </div>
            <h3>${t("bannerGuestTitle")}</h3>
            <p>${t("bannerGuestDesc")}</p>
            <span class="banner-cta">${t("bannerGuestCta")} →</span>
          </div>
        ` : `
          <div class="editorial-banner" data-nav="color">
            <div class="banner-top">
              <span class="banner-tag">${loc(pal.name)}</span>
              <div class="mini-swatches">
                ${pal.best.slice(0, 4).map(c => `<span class="mini-swatch" style="background:${c.hex}"></span>`).join("")}
              </div>
            </div>
            <h3>${t("bannerColorTitle")}</h3>
            <p>${t("bannerColorDesc")}</p>
            <span class="banner-cta">${t("bannerColorCta")} →</span>
          </div>
        `}

        <div class="sec-row">
          <h2>${t("sectionRec")}</h2>
          <span id="discoverCount">${filtered.length} ${t("sectionCount")}</span>
        </div>

        <div id="discoverResults">${renderDiscoverResults(filtered)}</div>
      </div>
    `;
  }

  function renderDetail() {
    const p = DATA.products.find(x => x.id === state.selectedProductId) || DATA.products[0];
    const inCloset = state.closetIds.has(p.id);
    return `
      <div class="screen">
        <div class="detail-media">
          <img src="${p.image}" alt="${loc(p.name)}" />
          <button class="back-float" data-back="discover">← ${t("back")}</button>
          <span class="badge-float-tr">-${p.discount}%</span>
        </div>

        <div class="detail-head">
          <div>
            <div class="product-brand">${p.brand}</div>
            <h1 class="detail-title">${loc(p.name)}</h1>
          </div>
          <div class="detail-price-box">
            <div class="detail-price-now">${p.price} ${t("currency")}</div>
            <div class="price-old">${p.oldPrice} ${t("currency")}</div>
          </div>
        </div>

        <div class="cta-pair">
          <button class="m3-btn ${p.tryonReady ? "m3-btn-filled" : "m3-btn-outlined"}" data-try-ai="${p.id}">${icon("ai")} ${t("tryInAI")}</button>
          <button class="m3-btn ${inCloset ? "m3-btn-tonal" : "m3-btn-outlined"}" data-toggle-closet="${p.id}">
            ${inCloset ? t("inCloset") : t("addToCloset")}
          </button>
        </div>

        <div class="detail-card">
          <div class="detail-card-head">
            <strong class="detail-card-title">${t("colorMatchTitle")}</strong>
            <span class="match-pill">${getProductMatch(p)}% ${t("matchLabel")}</span>
          </div>
          <p class="detail-card-copy">${t("colorMatchExplain")}</p>
        </div>

        <div class="detail-card">
          <strong class="detail-card-title">${t("sizeSelect")}</strong>
          <div class="size-row">
            ${["XS", "S", "M", "L"].map(sz => `<button class="size-pill ${state.selectedSize === sz ? "active" : ""}" data-size="${sz}">${sz}</button>`).join("")}
          </div>
          <p style="font-size:0.74rem;color:var(--md-sys-color-tertiary);font-weight:600">${t("fitHint")} ${p.category === "bottom" ? state.sizeBottom : state.sizeTop}</p>
        </div>

        <div class="detail-card">
          <strong class="detail-card-title" style="display:block;margin-bottom:4px">${t("priceCompareTitle")}</strong>
          ${p.stores.map((s, idx) => `
            <div class="store-row">
              <div>
                <div style="font-size:0.84rem;font-weight:600">${s.name} ${idx === 0 ? `<span class="deal-pill" style="margin-left:6px">${t("bestDeal")}</span>` : ""}</div>
                <div style="font-size:0.72rem;color:var(--md-sys-color-on-surface-variant)">${loc(s.note)}</div>
              </div>
              <div style="display:flex;align-items:center;gap:8px;flex-shrink:0">
                <strong style="font-size:0.86rem;white-space:nowrap">${s.price} ${t("currency")}</strong>
                <button class="m3-chip active compact" data-toast="${s.name}: ${s.price} ${t("currency")}">${t("goToStore")}</button>
              </div>
            </div>
          `).join("")}
        </div>

        <div class="detail-card">
          <strong class="detail-card-title" style="display:block;margin-bottom:6px">${t("detailsTitle")}</strong>
          <p class="detail-card-copy" style="margin-bottom:8px">${loc(p.desc)}</p>
          <div style="font-size:0.74rem;font-weight:600;color:var(--md-sys-color-tertiary);margin-bottom:12px">${loc(p.fabric)}</div>
          <button class="m3-chip active" data-ask-stylist-product="${p.id}">${t("askStylistAbout")}</button>
        </div>
      </div>
    `;
  }

  function renderAIStudio() {
    const p = DATA.products.find(x => x.id === state.aiProductId) || DATA.products[0];
    const fit = loc(p.fitNotes);
    const displayPhoto = state.aiMode === "before"
      ? "./assets/tryon-base.jpg"
      : (p.aiResultImage || "./assets/tryon-base.jpg");

    return `
      <div class="screen">
        <div class="top-bar">
          <div>
            <div class="top-bar-sub">${t("aiSub")}</div>
            <div class="top-bar-title">${t("aiTitle")}</div>
          </div>
          <button class="m3-chip active compact" data-demo-upload="1">${t("aiUploadBtn")}</button>
        </div>

        <div class="ar-stage ${state.aiWarmLight ? "warm" : ""}">
          <img class="ar-model" src="${displayPhoto}" alt="Virtual Try-On" />
          ${state.aiGenerating ? `
            <div class="ai-shimmer">
              ${icon("ai")}
              <strong style="font-size:0.84rem;line-height:1.4">${t("aiGenerating")}</strong>
            </div>
          ` : ""}
          <div class="ar-live-pill">
            ${state.aiMode === "before" ? t("aiBadgeBase") : t("aiBadgeResult")}
          </div>
          <button class="ar-light-btn" id="aiLightBtn">${state.aiWarmLight ? t("aiLightWarm") : t("aiLightDay")}</button>

          <div class="ai-compare-pill">
            <button class="${state.aiMode === "before" ? "active" : ""}" data-ai-mode="before">${t("aiToggleBefore")}</button>
            <button class="${state.aiMode === "after" ? "active" : ""}" data-ai-mode="after">${t("aiToggleAfter")}</button>
          </div>

          <div class="ar-garment-pip" data-product="${p.id}" style="cursor:pointer">
            <img src="${p.image}" alt="${loc(p.shortName)}" />
            <span>${loc(p.shortName)}</span>
          </div>
        </div>

        <p style="font-size:0.75rem;color:var(--md-sys-color-on-surface-variant);margin-bottom:10px;line-height:1.42">${t("aiHint")}</p>

        <div class="ar-carousel">
          ${DATA.products.filter(item => item.tryonReady).map(item => `
            <button class="ar-thumb ${item.id === p.id ? "active" : ""}" data-ai-pick="${item.id}">
              <img src="${item.image}" alt="${loc(item.shortName)}" />
            </button>
          `).join("")}
        </div>

        <div class="detail-card">
          <div class="detail-card-head" style="margin-bottom:0">
            <strong class="detail-card-title">${t("aiFitTitle")}</strong>
            <span style="font-size:0.74rem;font-weight:700;color:var(--md-sys-color-primary)">${state.selectedSize} · ${getProductMatch(p)}%</span>
          </div>
          <div class="fit-grid">
            <div class="fit-cell">${t("aiFitDrape")}<b>${fit.drape}</b></div>
            <div class="fit-cell">${t("aiFitLength")}<b>${fit.length}</b></div>
            <div class="fit-cell">${t("aiFitPalette")}<b>${getProductMatch(p)}% ${loc(getActivePalette().name)}</b></div>
          </div>
        </div>

        <div class="cta-pair" style="margin:0">
          <button class="m3-btn m3-btn-filled" data-toast="${t("aiSavedToast")}">${t("aiSaveLook")}</button>
          <button class="m3-btn m3-btn-tonal" data-ask-stylist-product="${p.id}">${t("aiAskStylist")}</button>
        </div>
      </div>
    `;
  }

  function renderCloset() {
    const owned = [
      ...state.customClosetItems,
      ...DATA.products.filter(p => state.closetIds.has(p.id))
    ];
    const tops = DATA.products.filter(p => p.category === "outerwear" || p.category === "top");
    const bottoms = DATA.products.filter(p => p.category === "bottom");
    const curTop = DATA.products.find(p => p.id === state.builderTopId) || tops[0];
    const curBot = DATA.products.find(p => p.id === state.builderBottomId) || bottoms[0];
    const harmony = Math.round((getProductMatch(curTop) + getProductMatch(curBot)) / 2);

    return `
      <div class="screen">
        <div class="top-bar">
          <div>
            <div class="top-bar-sub">${owned.length} ${t("sectionCount")}</div>
            <div class="top-bar-title">${t("closetTitle")}</div>
          </div>
          <div class="top-bar-actions">
            <button class="m3-chip active compact" id="openAddCloset">+ ${t("addClosetBtn")}</button>
            <button class="icon-btn" data-nav="swap" title="${t("swapTitle")}">${icon("swap")}</button>
          </div>
        </div>

        <div class="segmented">
          <button class="seg-btn ${state.closetTab === "items" ? "active" : ""}" data-closet-tab="items">${t("tabItems")}</button>
          <button class="seg-btn ${state.closetTab === "builder" ? "active" : ""}" data-closet-tab="builder">${t("tabBuilder")}</button>
          <button class="seg-btn ${state.closetTab === "plan" ? "active" : ""}" data-closet-tab="plan">${t("tabPlan")}</button>
        </div>

        ${state.closetTab === "items" ? `
          <div class="product-grid">
            ${owned.map(p => `
              <article class="product-card" ${p.isCustom ? "" : `data-product="${p.id}"`}>
                <div class="product-media">
                  <img src="${p.image}" alt="${loc(p.shortName)}" />
                  <span class="badge-float-tl"><span class="badge-dot" style="background:${p.swatch}"></span>${getProductMatch(p)}%</span>
                </div>
                <div class="product-brand">${p.brand}</div>
                <div class="product-name">${loc(p.shortName)}</div>
              </article>
            `).join("")}
          </div>
        ` : state.closetTab === "builder" ? `
          <p style="font-size:0.8rem;color:var(--md-sys-color-on-surface-variant);margin-bottom:12px">${t("builderHint")}</p>
          <div class="builder-stage">
            <div class="builder-slot">
              <img src="${curTop.image}" alt="${loc(curTop.shortName)}" />
              <span>${loc(curTop.shortName)}</span>
            </div>
            <div class="builder-slot">
              <img src="${curBot.image}" alt="${loc(curBot.shortName)}" />
              <span>${loc(curBot.shortName)}</span>
            </div>
          </div>
          <div class="detail-card" style="display:flex;justify-content:space-between;align-items:center">
            <span style="font-size:0.8rem;font-weight:600">${t("builderScore")}</span>
            <strong style="color:var(--md-sys-color-tertiary);font-size:0.95rem">${harmony}%</strong>
          </div>
          <div class="field-label">${t("builderTop")}</div>
          <div class="chips-row">
            ${tops.map(x => `<button class="m3-chip ${x.id === curTop.id ? "active" : ""}" data-builder-top="${x.id}">${loc(x.shortName)}</button>`).join("")}
          </div>
          <div class="field-label">${t("builderBottom")}</div>
          <div class="chips-row">
            ${bottoms.map(x => `<button class="m3-chip ${x.id === curBot.id ? "active" : ""}" data-builder-bottom="${x.id}">${loc(x.shortName)}</button>`).join("")}
          </div>
          <div class="field-label">${t("builderPlanDay")}</div>
          <div class="chips-row">
            ${["dayMon", "dayWed", "daySat"].map(d => `<button class="m3-chip ${state.builderDay === d ? "active" : ""}" data-builder-day="${d}">${t(d)}</button>`).join("")}
          </div>
          <button class="m3-btn m3-btn-filled m3-btn-full" id="saveOutfitBtn">${t("builderSave")}</button>
        ` : `
          <p style="font-size:0.8rem;color:var(--md-sys-color-on-surface-variant);margin-bottom:14px">${t("planDesc")}</p>
          ${DATA.products.filter(p => !state.closetIds.has(p.id)).map(p => {
            const on = !!state.priceAlerts[p.id];
            return `
              <div class="deal-card">
                <img src="${p.image}" alt="${loc(p.shortName)}" data-product="${p.id}" style="cursor:pointer" />
                <div class="deal-meta">
                  <div>
                    <div class="product-brand">${p.brand} · ${p.store}</div>
                    <div class="product-name">${loc(p.name)}</div>
                    <div class="product-price-row" style="margin-top:4px"><span class="price-now">${p.price} ${t("currency")}</span><span class="price-old">${p.oldPrice} ${t("currency")}</span></div>
                  </div>
                  <button class="m3-chip ${on ? "active" : ""}" data-alert="${p.id}">${on ? t("alertActive") : t("alertOff")}</button>
                </div>
              </div>
            `;
          }).join("")}
        `}
      </div>
    `;
  }

  function renderColorAssistant() {
    const pal = getActivePalette();
    return `
      <div class="screen">
        <div class="top-bar">
          <div>
            <div class="top-bar-sub">${t("colorSeasonTag")}</div>
            <div class="top-bar-title">${t("colorTitle")}</div>
          </div>
          <button class="m3-chip compact" data-back="discover">← ${t("back")}</button>
        </div>

        <div class="editorial-banner" style="cursor:default">
          <div class="banner-top">
            <span class="banner-tag">${t("colorSeasonTag")}</span>
            <button class="m3-chip active compact" data-nav="setup-palette">${t("colorRetakeQuiz")}</button>
          </div>
          <h3>${loc(pal.name)}</h3>
          <p>${loc(pal.desc)}</p>
        </div>

        <!-- Headings strictly outside the color cards -->
        <div class="sec-row"><h2>${t("colorBestTitle")}</h2></div>
        <div class="palette-grid">
          ${pal.best.map(c => `
            <div class="pal-item">
              <div class="pal-color" style="background:${c.hex}"></div>
              <div class="pal-label">${loc(c.name)}</div>
              <div class="pal-hex">${c.hex}</div>
            </div>
          `).join("")}
        </div>

        <div class="sec-row"><h2>${t("colorAvoidTitle")}</h2></div>
        <div class="palette-grid">
          ${pal.avoid.map(c => `
            <div class="pal-item">
              <div class="pal-color" style="background:${c.hex}"></div>
              <div class="pal-label">${loc(c.name)}</div>
              <div class="pal-hex">${c.hex}</div>
            </div>
          `).join("")}
        </div>

        <div class="detail-card">
          <strong class="detail-card-title" style="display:block;margin-bottom:4px">${t("colorTipTitle")}</strong>
          <p class="detail-card-copy">${loc(pal.tip)}</p>
        </div>

        <div class="detail-card" style="background:var(--md-sys-color-primary-container);border-color:transparent">
          <div class="banner-tag" style="margin-bottom:4px">${t("stylistCardTag")}</div>
          <strong style="font-size:0.95rem;display:block;margin-bottom:4px;color:var(--md-sys-color-on-primary-container)">${t("stylistCardTitle")}</strong>
          <p style="font-size:0.78rem;color:var(--md-sys-color-on-primary-container);opacity:0.88;margin-bottom:12px">${t("stylistCardDesc")}</p>
          <button class="m3-btn m3-btn-filled m3-btn-full" data-open-thread="t-anna">${t("stylistCardCta")}</button>
        </div>
      </div>
    `;
  }

  function renderDeals() {
    const items = DATA.products.filter(p => {
      if (state.dealFilter === "drop") return p.discount >= 35;
      if (state.dealFilter === "secondhand") return p.secondhand;
      if (state.dealFilter === "fairtrade") return p.fairtrade;
      return true;
    });

    return `
      <div class="screen">
        <div class="top-bar">
          <div>
            <div class="top-bar-sub">Zalando · Answear · Vinted</div>
            <div class="top-bar-title">${t("dealsTitle")}</div>
          </div>
        </div>

        <div class="segmented two">
          <button class="seg-btn active" data-nav="deals">${t("dealModeStore")}</button>
          <button class="seg-btn" data-nav="swap">${t("dealModeSwap")}</button>
        </div>

        <p style="font-size:0.8rem;color:var(--md-sys-color-on-surface-variant);margin-bottom:12px">${t("dealsSubtitle")}</p>

        <div class="chips-row">
          ${[
            ["all", t("dealAll")],
            ["drop", t("dealDrop")],
            ["secondhand", t("dealSecond")],
            ["fairtrade", t("dealFair")]
          ].map(([id, label]) => `<button class="m3-chip ${state.dealFilter === id ? "active" : ""}" data-deal-filter="${id}">${label}</button>`).join("")}
        </div>

        ${items.length === 0 ? `
          <div class="detail-card" style="text-align:center">
            <p class="detail-card-copy" style="margin-bottom:10px">${t("emptyFilter")}</p>
            <button class="m3-chip active" id="clearDealFilters">${t("clearFilters")}</button>
          </div>
        ` : items.map(p => {
          const watched = !!state.watchedDeals[p.id];
          return `
            <div class="deal-card">
              <img src="${p.image}" alt="${loc(p.name)}" data-product="${p.id}" style="cursor:pointer" />
              <div class="deal-meta">
                <div>
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px">
                    <span class="product-brand">${p.store} · ${p.brand}</span>
                    <span class="deal-pill">-${p.discount}%</span>
                  </div>
                  <div class="product-name" data-product="${p.id}" style="cursor:pointer">${loc(p.name)}</div>
                  <div class="product-price-row" style="margin-top:4px">
                    <span class="price-now">${p.price} ${t("currency")}</span>
                    <span class="price-old">${p.oldPrice} ${t("currency")}</span>
                  </div>
                  <div style="font-size:0.68rem;color:var(--md-sys-color-tertiary);font-weight:600;margin-top:2px">${t("dealLowest30")} · ${getProductMatch(p)}%</div>
                </div>
                <div style="display:flex;gap:6px;margin-top:6px">
                  <button class="m3-chip compact ${watched ? "active" : ""}" data-watch="${p.id}">${watched ? t("dealSaved") : t("dealSave")}</button>
                  <button class="m3-chip compact" data-try-ai="${p.id}">${t("swapTryAI")}</button>
                </div>
              </div>
            </div>
          `;
        }).join("")}
      </div>
    `;
  }

  function renderSwap() {
    const getSwapMatch = (item) => {
      const linked = DATA.products.find(x => x.id === item.linkedProductId);
      return linked ? getProductMatch(linked) : item.colorMatch;
    };
    const items = state.swapListings.filter(item => {
      if (state.swapFilter === "palette") return getSwapMatch(item) >= 90;
      if (state.swapFilter === "sizeS") return item.size === "S";
      if (state.swapFilter === "direct") return item.directSwapOnly;
      return true;
    });

    return `
      <div class="screen">
        <div class="top-bar">
          <div>
            <div class="top-bar-sub">${t("swapSub")}</div>
            <div class="top-bar-title">${t("swapTitle")}</div>
          </div>
          <button class="icon-btn" data-nav="messages" title="${t("msgTitle")}" aria-label="${t("msgTitle")}">${icon("chat")}</button>
        </div>

        <div class="segmented two">
          <button class="seg-btn" data-nav="deals">${t("dealModeStore")}</button>
          <button class="seg-btn active" data-nav="swap">${t("dealModeSwap")}</button>
        </div>

        <p style="font-size:0.79rem;color:var(--md-sys-color-on-surface-variant);margin-bottom:12px;line-height:1.45">${t("swapSubtitle")}</p>

        <div class="chips-row">
          ${[
            ["all", t("swapFilterAll")],
            ["palette", t("swapFilterPalette")],
            ["sizeS", t("swapFilterSizeS")],
            ["direct", t("swapFilterDirect")]
          ].map(([id, label]) => `<button class="m3-chip ${state.swapFilter === id ? "active" : ""}" data-swap-filter="${id}">${label}</button>`).join("")}
        </div>

        ${items.length === 0 ? `
          <div class="detail-card" style="text-align:center">
            <p class="detail-card-copy" style="margin-bottom:10px">${t("emptyFilter")}</p>
            <button class="m3-chip active" id="clearSwapFilters">${t("clearFilters")}</button>
          </div>
        ` : items.map(item => {
          const sent = !!state.proposedSwaps[item.id];
          return `
            <article class="swap-card">
              <div class="swap-top">
                <img src="${item.image}" alt="${loc(item.title)}" />
                <div style="display:flex;flex-direction:column;justify-content:space-between;gap:8px">
                  <div>
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px">
                      <span style="font-size:0.72rem;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${item.owner} <span style="font-weight:400;color:var(--md-sys-color-on-surface-variant)">${item.handle}</span></span>
                      <span class="match-pill" style="padding:2px 8px;font-size:0.66rem">${getSwapMatch(item)}%</span>
                    </div>
                    <strong style="font-size:0.84rem;line-height:1.3;display:block">${loc(item.title)}</strong>
                    <div style="font-size:0.72rem;color:var(--md-sys-color-on-surface-variant);margin-top:4px">${t("swapCondition")}: ${loc(item.condition)} · ${item.size}</div>
                    <div style="font-size:0.72rem;color:var(--md-sys-color-on-surface-variant);margin-top:2px">${loc(item.city)}</div>
                  </div>
                  <div style="font-size:0.72rem;padding:8px;border-radius:var(--md-sys-shape-corner-xs);background:var(--md-sys-color-surface-container-low);line-height:1.35">
                    <strong>${t("swapLookingFor")}:</strong> ${loc(item.lookingFor)}
                  </div>
                </div>
              </div>
              <div class="swap-footer">
                <button class="m3-btn compact ${sent ? "m3-btn-tonal" : "m3-btn-filled"}" style="flex:1" data-open-swap="${item.id}">
                  ${sent ? t("swapProposedBtn") : t("swapProposeBtn")}
                </button>
                <button class="m3-btn compact m3-btn-outlined" data-try-ai="${item.linkedProductId}">
                  ${icon("ai")} ${t("swapTryAI")}
                </button>
              </div>
            </article>
          `;
        }).join("")}
      </div>
    `;
  }

  function renderMessages() {
    const visible = state.threads.filter(th => {
      if (state.msgTab === "swaps") return th.type === "swap";
      if (state.msgTab === "stylist") return th.type === "stylist";
      return true;
    });

    return `
      <div class="screen">
        <div class="top-bar">
          <div>
            <div class="top-bar-sub">${t("msgSub")}</div>
            <div class="top-bar-title">${t("msgTitle")}</div>
          </div>
          <button class="m3-chip compact" data-back="discover">← ${t("back")}</button>
        </div>

        <div class="segmented">
          <button class="seg-btn ${state.msgTab === "all" ? "active" : ""}" data-msg-tab="all">${t("msgTabAll")}</button>
          <button class="seg-btn ${state.msgTab === "swaps" ? "active" : ""}" data-msg-tab="swaps">${t("msgTabSwaps")}</button>
          <button class="seg-btn ${state.msgTab === "stylist" ? "active" : ""}" data-msg-tab="stylist">${t("msgTabStylist")}</button>
        </div>

        ${visible.length === 0 ? `
          <div class="detail-card" style="text-align:center">
            <p class="detail-card-copy" style="margin-bottom:10px">${t("msgEmpty")}</p>
            <button class="m3-chip active" id="showAllMsgThreads">${t("msgShowAll")}</button>
          </div>
        ` : visible.map(th => {
          const lastMsg = th.messages[th.messages.length - 1];
          return `
            <div class="msg-row ${th.unread ? "unread" : ""}" data-open-thread="${th.id}">
              <div class="msg-avatar">${th.initials}</div>
              <div class="msg-body">
                <div class="msg-top">
                  <strong>${th.person}</strong>
                  <span>${lastMsg ? loc(lastMsg.time) : ""}</span>
                </div>
                <div class="msg-preview">${lastMsg ? loc(lastMsg.text) : ""}</div>
                ${th.swapOffer ? `<span class="msg-swap-tag">${t("msgSwapBadge")}</span>` : ""}
              </div>
              ${th.unread ? `<span class="notif-badge" style="margin-top:0"></span>` : ""}
            </div>
          `;
        }).join("")}
      </div>
    `;
  }

  function renderThread() {
    const th = state.threads.find(x => x.id === state.activeThreadId) || state.threads[0];
    const swap = th.swapOffer;
    const theirProd = swap ? DATA.products.find(p => p.id === swap.theirProductId) : null;
    const yourProd = swap ? DATA.products.find(p => p.id === swap.yourProductId) : null;

    return `
      <div class="screen flush chat-screen">
        <div class="top-bar" style="padding:6px 2px 10px">
          <div style="display:flex;align-items:center;gap:10px">
            <div class="msg-avatar" style="width:36px;height:36px;font-size:0.78rem">${th.initials}</div>
            <div>
              <div class="top-bar-title" style="font-size:1.12rem">${th.person}</div>
              <div class="top-bar-sub" style="color:var(--md-sys-color-tertiary)">${loc(th.subtitle)}</div>
            </div>
          </div>
          <button class="m3-chip compact" data-back="messages">← ${t("back")}</button>
        </div>

        ${swap && theirProd && yourProd ? `
          <div class="swap-thread-card">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
              <span class="banner-tag">${t("msgSwapBadge")}</span>
              <span style="font-size:0.7rem;font-weight:700;color:${swap.status === "accepted" ? "var(--md-sys-color-tertiary)" : swap.status === "declined" ? "var(--md-sys-color-deal)" : "var(--md-sys-color-on-surface-variant)"}">
                ${swap.status === "accepted" ? t("msgSwapAccepted") : swap.status === "declined" ? t("msgSwapDeclined") : t("msgSwapPending")}
              </span>
            </div>
            <div class="swap-thread-pair">
              <div class="swap-mini">
                <img src="${yourProd.image}" alt="${loc(yourProd.shortName)}" />
                <span>${t("msgSwapOfferLabel")}: ${loc(yourProd.shortName)}</span>
              </div>
              <div style="color:var(--md-sys-color-primary)">${icon("swap")}</div>
              <div class="swap-mini">
                <img src="${theirProd.image}" alt="${loc(theirProd.shortName)}" />
                <span>${t("msgSwapTargetLabel")}: ${loc(theirProd.shortName)}</span>
              </div>
            </div>
            <div style="display:flex;gap:8px">
              ${swap.status === "pending" && swap.incoming ? `
                <button class="m3-btn compact m3-btn-filled" style="flex:1" id="acceptThreadSwapBtn">${t("msgSwapAcceptBtn")}</button>
                <button class="m3-btn compact m3-btn-outlined" id="declineThreadSwapBtn">${t("msgSwapDeclineBtn")}</button>
              ` : ""}
              <button class="m3-btn compact m3-btn-tonal" style="${swap.status === "pending" && swap.incoming ? "" : "flex:1"}" data-try-ai="${theirProd.id}">${t("swapTryAI")}</button>
            </div>
          </div>
        ` : ""}

        <div class="chat-messages" id="chatMessages">
          ${th.messages.map(m => {
            const p = m.productId ? DATA.products.find(x => x.id === m.productId) : null;
            const roleClass = m.sender === "user" ? "user" : "stylist";
            return `
              <div class="bubble ${roleClass}">
                <div>${loc(m.text)}</div>
                ${p ? `
                  <div class="chat-prod-embed">
                    <img src="${p.image}" alt="${loc(p.shortName)}" />
                    <div style="flex:1;min-width:0">
                      <div style="font-size:0.68rem;font-weight:700;color:var(--md-sys-color-on-surface-variant)">${p.brand} · ${p.price} ${t("currency")}</div>
                      <div style="font-size:0.76rem;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${loc(p.shortName)}</div>
                      <button class="m3-chip active compact" style="margin-top:4px" data-try-ai="${p.id}">${t("chatTryBtn")}</button>
                    </div>
                  </div>
                ` : ""}
                <span class="bubble-time">${loc(m.time)}</span>
              </div>
            `;
          }).join("")}
        </div>

        ${th.type === "stylist" ? `
          <div class="chips-row" style="margin-bottom:8px">
            <button class="m3-chip" data-quick-chat="${t("chatQuick1")}">${t("chatQuick1")}</button>
            <button class="m3-chip" data-quick-chat="${t("chatQuick2")}">${t("chatQuick2")}</button>
            <button class="m3-chip" data-quick-chat="${t("chatQuick3")}">${t("chatQuick3")}</button>
          </div>
        ` : ""}

        <div class="chat-composer">
          <input id="chatInput" type="text" value="${esc(state.chatDraft)}" placeholder="${t("chatPlaceholder")}" />
          <button class="m3-btn m3-btn-filled" id="chatSendBtn" style="height:42px;padding:0 16px;font-size:0.8rem">${t("chatSend")}</button>
        </div>
      </div>
    `;
  }

  function renderCommunity() {
    const visiblePosts = state.commTab === "friends" ? state.posts.filter(p => p.friend) : state.posts;
    const totalVotes = state.pollCounts.trench + state.pollCounts.blazer;
    const p1 = Math.round((state.pollCounts.trench / totalVotes) * 100);
    const p2 = 100 - p1;

    return `
      <div class="screen">
        <div class="top-bar">
          <div>
            <div class="top-bar-sub">Wardrapp</div>
            <div class="top-bar-title">${t("commTitle")}</div>
          </div>
          <div class="top-bar-actions">
            <button class="icon-btn" data-nav="messages" title="${t("msgTitle")}" aria-label="${t("msgTitle")}">${icon("chat")}</button>
            <button class="m3-chip active compact" id="openAskSheet">+ ${t("commAskBtn")}</button>
          </div>
        </div>
        <p style="font-size:0.8rem;color:var(--md-sys-color-on-surface-variant);margin-bottom:12px">${t("commSubtitle")}</p>

        <div class="segmented two">
          <button class="seg-btn ${state.commTab === "inspo" ? "active" : ""}" data-comm-tab="inspo">${t("commTabInspo")}</button>
          <button class="seg-btn ${state.commTab === "friends" ? "active" : ""}" data-comm-tab="friends">${t("commTabFriends")}</button>
        </div>

        <div class="poll-card">
          <div style="font-size:0.7rem;font-weight:700;color:var(--md-sys-color-primary);margin-bottom:4px">${t("pollLabel")} · @${esc(state.userName.toLowerCase().replace(/\s+/g, ""))}</div>
          <strong style="font-size:0.86rem;line-height:1.35;display:block">${t("commVotePrompt")}</strong>
          <button class="poll-opt ${state.pollVote === "trench" ? "voted" : ""}" data-vote="trench">
            <span>1. ${loc(DATA.products[0].shortName)} (COS)</span>
            <span>${state.pollVote ? p1 + "%" : "→"}</span>
          </button>
          <button class="poll-opt ${state.pollVote === "blazer" ? "voted" : ""}" data-vote="blazer">
            <span>2. ${loc(DATA.products[1].shortName)} (Arket)</span>
            <span>${state.pollVote ? p2 + "%" : "→"}</span>
          </button>
          <div style="font-size:0.7rem;color:var(--md-sys-color-on-surface-variant);margin-top:8px">${totalVotes} ${t("commVotes")}</div>
        </div>

        ${visiblePosts.map(post => `
          <article class="post-card">
            <div class="post-head">
              <div>
                <div style="font-size:0.82rem;font-weight:700">${post.author} <span style="font-weight:400;color:var(--md-sys-color-on-surface-variant)">${post.handle}</span></div>
                <div style="font-size:0.7rem;color:var(--md-sys-color-on-surface-variant)">${loc(post.time)}</div>
              </div>
              <span class="m3-chip compact">${loc(post.tag)}</span>
            </div>
            ${post.image ? `<img class="post-media" src="${post.image}" alt="${post.author}" />` : ""}
            <div class="post-body">${loc(post.caption)}</div>
            <div class="post-actions">
              <button class="post-act-btn ${post.liked ? "active" : ""}" data-like="${post.id}">${icon("heart")} ${post.likes}</button>
              <button class="post-act-btn ${post.saved ? "active" : ""}" data-save-post="${post.id}">${post.saved ? (state.lang === "pl" ? "Zapisano" : "Saved") : (state.lang === "pl" ? "Zapisz" : "Save")}</button>
            </div>
          </article>
        `).join("")}
      </div>
    `;
  }

  function renderProfile() {
    const pal = getActivePalette();
    const unreadMsgs = state.threads.filter(th => th.unread).length;
    return `
      <div class="screen">
        <div class="top-bar">
          <div>
            <div class="top-bar-sub">${t("accountLabel")}</div>
            <div class="top-bar-title">${t("profileTitle")}</div>
          </div>
          <button class="m3-chip compact" data-back="discover">← ${t("back")}</button>
        </div>

        <div style="display:flex;align-items:center;gap:14px;margin-bottom:8px">
          <img src="./assets/portrait-natalia.jpg" alt="${esc(state.userName)}" style="width:62px;height:62px;border-radius:var(--md-sys-shape-corner-full);object-fit:cover;object-position:center 22%;border:2px solid var(--md-sys-color-primary-container)" />
          <div>
            <strong style="font-family:var(--md-sys-typescale-font-display);font-size:1.2rem;display:block">${state.isGuest ? (state.lang === "pl" ? "Gość" : "Guest") : esc(state.userName)}</strong>
            <span style="font-size:0.78rem;color:var(--md-sys-color-on-surface-variant)">${state.isGuest ? t("profileGuestRole") : `@${esc(state.userName.toLowerCase().replace(/\s+/g, ""))} · ${t("profileCity")}`}</span>
          </div>
        </div>

        <div class="stat-grid">
          <div class="stat-box"><strong>${state.closetIds.size + state.customClosetItems.length}</strong><span>${t("statCloset")}</span></div>
          <div class="stat-box"><strong>${state.savedOutfitsCount}</strong><span>${t("statOutfits")}</span></div>
          <div class="stat-box"><strong>640 ${t("currency")}</strong><span>${t("statSaved")}</span></div>
        </div>

        <div class="detail-card" style="background:var(--md-sys-color-primary-container);border-color:transparent;margin-bottom:16px">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
            <strong style="font-size:0.95rem;color:var(--md-sys-color-on-primary-container)">${t("proBannerTitle")}</strong>
            <span style="font-size:0.7rem;font-weight:700;color:var(--md-sys-color-primary)">${t("proBannerPrice")}</span>
          </div>
          <p style="font-size:0.78rem;color:var(--md-sys-color-on-primary-container);opacity:0.88;margin-bottom:12px">${t("proBannerDesc")}</p>
          <button class="m3-btn m3-btn-filled m3-btn-full" data-toast="${t("proToast")}">${t("proBannerCta")}</button>
        </div>

        <div class="detail-card">
          <div class="pref-row">
            <span>${t("prefLang")}</span>
            <button class="m3-chip active compact" id="inAppLang">${state.lang.toUpperCase()}</button>
          </div>
          <div class="pref-row">
            <span>${t("prefTheme")}</span>
            <button class="m3-chip compact ${state.theme === "dark" ? "active" : ""}" id="inAppTheme">${state.theme === "dark" ? "ON" : "OFF"}</button>
          </div>
          <div class="pref-row" style="cursor:pointer" data-nav="messages">
            <span>${t("prefMessages")}</span>
            <span style="color:var(--md-sys-color-primary);font-weight:600;font-size:0.8rem">${unreadMsgs} →</span>
          </div>
          <div class="pref-row" style="cursor:pointer" data-nav="setup-palette">
            <span>${t("prefColorProfile")}</span>
            <span style="color:var(--md-sys-color-primary);font-weight:600;font-size:0.8rem">${loc(pal.name)} →</span>
          </div>
          <div class="pref-row" style="cursor:pointer" data-nav="setup-prefs">
            <span>${t("prefStylePrefs")}</span>
            <span style="color:var(--md-sys-color-primary);font-weight:600;font-size:0.8rem">${state.sizeTop} / ${state.sizeBottom} →</span>
          </div>
          <div class="pref-row" style="cursor:pointer" data-nav="setup-photo">
            <span>${t("prefBasePhoto")}</span>
            <span style="color:var(--md-sys-color-primary);font-weight:600;font-size:0.8rem">→</span>
          </div>
          <div class="pref-row" style="cursor:pointer" data-nav="notifications">
            <span>${t("prefNotifications")}</span>
            <span style="color:var(--md-sys-color-primary);font-weight:600;font-size:0.8rem">${state.notifications.filter(n => n.unread).length} →</span>
          </div>
          <div class="pref-row" style="cursor:pointer" data-nav="auth">
            <span>${t("prefAuth")}</span>
            <span style="color:var(--md-sys-color-on-surface-variant)">→</span>
          </div>
          <div class="pref-row" style="border-bottom:none;cursor:pointer" data-nav="onboarding">
            <span>${t("prefOnboarding")}</span>
            <span style="color:var(--md-sys-color-on-surface-variant)">→</span>
          </div>
        </div>
      </div>
    `;
  }

  function renderDemoDialog() {
    if (!state.showDemoDialog) return "";
    return `
      <div class="dialog-backdrop" id="demoDialogBackdrop">
        <div class="dialog-card" role="dialog" aria-modal="true">
          <div class="dialog-title">${t("demoTitle")}</div>
          <p class="dialog-body">${t("demoBody")}</p>
          <button class="m3-btn m3-btn-filled m3-btn-full" id="closeDemoDialogBtn">${t("demoClose")}</button>
        </div>
      </div>
    `;
  }

  function renderAskSheet() {
    if (!state.showAskSheet) return "";
    return `
      <div class="sheet-backdrop" id="sheetBackdrop">
        <div class="sheet-panel">
          <div class="sheet-handle"></div>
          <strong style="font-family:var(--md-sys-typescale-font-display);font-size:1.15rem">${t("commSheetTitle")}</strong>
          <textarea class="sheet-textarea" id="askInput" placeholder="${t("commSheetPlaceholder")}"></textarea>
          <button class="m3-btn m3-btn-filled m3-btn-full" id="submitAskBtn">${t("commSheetSubmit")}</button>
        </div>
      </div>
    `;
  }

  function renderSwapSheet() {
    if (!state.swapSheetItemId) return "";
    const owned = DATA.products.filter(p => state.closetIds.has(p.id)).slice(0, 3);
    return `
      <div class="sheet-backdrop" id="swapBackdrop">
        <div class="sheet-panel">
          <div class="sheet-handle"></div>
          <strong style="font-family:var(--md-sys-typescale-font-display);font-size:1.15rem;display:block;margin-bottom:4px">${t("swapSheetTitle")}</strong>
          <p style="font-size:0.78rem;color:var(--md-sys-color-on-surface-variant)">${t("swapSheetDesc")}</p>
          <div class="swap-pick-grid">
            ${owned.map(p => `
              <button class="swap-pick-item ${state.swapOfferProductId === p.id ? "active" : ""}" data-swap-offer="${p.id}">
                <img src="${p.image}" alt="${loc(p.shortName)}" />
                <span>${loc(p.shortName)}</span>
              </button>
            `).join("")}
          </div>
          <textarea class="sheet-textarea" id="swapNoteInput" style="min-height:62px;margin-top:0" placeholder="${t("swapSheetNotePlaceholder")}">${esc(state.swapNoteDraft)}</textarea>
          <button class="m3-btn m3-btn-filled m3-btn-full" id="submitSwapBtn">${t("swapSheetSubmit")}</button>
        </div>
      </div>
    `;
  }

  function renderAddClosetSheet() {
    if (!state.showAddClosetSheet) return "";
    return `
      <div class="sheet-backdrop" id="addClosetBackdrop">
        <div class="sheet-panel">
          <div class="sheet-handle"></div>
          <strong style="font-family:var(--md-sys-typescale-font-display);font-size:1.15rem;display:block;margin-bottom:12px">${t("addClosetTitle")}</strong>
          <div class="m3-field">
            <label>${t("addClosetName")}</label>
            <input class="m3-input" id="newItemName" type="text" placeholder="${t("addClosetNamePh")}" />
          </div>
          <div class="m3-field">
            <label>${t("addClosetBrand")}</label>
            <input class="m3-input" id="newItemBrand" type="text" placeholder="${t("addClosetBrandPh")}" />
          </div>
          <label style="display:flex;align-items:center;gap:8px;font-size:0.8rem;margin-bottom:14px;cursor:pointer">
            <input type="checkbox" id="newItemSwapCheck" />
            <span>${t("addClosetSwap")}</span>
          </label>
          <button class="m3-btn m3-btn-filled m3-btn-full" id="submitClosetItemBtn">${t("addClosetSubmit")}</button>
        </div>
      </div>
    `;
  }

  function sendThreadMessage(text, attachedProductId) {
    const clean = (text || "").trim();
    if (!clean) return;
    const th = state.threads.find(x => x.id === state.activeThreadId);
    if (!th) return;

    const now = new Date();
    const timeStr = String(now.getHours()).padStart(2, "0") + ":" + String(now.getMinutes()).padStart(2, "0");

    th.messages.push({
      id: "u" + Date.now(),
      sender: "user",
      time: timeStr,
      text: { pl: esc(clean), en: esc(clean) },
      productId: attachedProductId || null
    });
    state.chatDraft = "";

    const low = clean.toLowerCase();
    let reply = null;
    let recId = null;

    if (th.type === "stylist") {
      reply = {
        pl: "W Twojej palecie najlepiej wypada piaskowy trencz z kremowym kaszmirem. Sprawdź efekt na swoim zdjęciu.",
        en: "In your palette, the sand trench with ivory cashmere works best. Check how it looks on your photo."
      };
      recId = "trench";
      if (low.includes("szałw") || low.includes("sage") || low.includes("sukienk") || low.includes("dress")) {
        reply = {
          pl: "Zgaszona szałwia pasuje do Twojej palety w 92%. Na wieczór możesz narzucić na nią śliwkową marynarkę.",
          en: "Muted sage matches your palette at 92%. For evening, add the plum blazer over it."
        };
        recId = "dress";
      } else if (low.includes("marynark") || low.includes("blazer") || low.includes("śliwk") || low.includes("plum")) {
        reply = {
          pl: "Śliwkowa marynarka ma 98% zgodności. Do biura połącz ją z grafitowymi spodniami z zakładkami.",
          en: "The plum blazer is a 98% match. Pair it with charcoal pleated trousers for the office."
        };
        recId = "trousers";
      }
    } else {
      reply = {
        pl: "Dzięki za wiadomość. Daj znać, czy pasuje Ci wysyłka paczkomatem w tym tygodniu.",
        en: "Thanks for the message. Let me know if parcel locker shipping this week works for you."
      };
    }

    render();
    setTimeout(() => {
      th.messages.push({
        id: "r" + Date.now(),
        sender: "other",
        time: timeStr,
        text: reply,
        productId: recId
      });
      if (state.screen !== "thread" || state.activeThreadId !== th.id) th.unread = true;
      render();
      if (state.screen === "thread" && state.activeThreadId === th.id) {
        const box = document.getElementById("chatMessages");
        if (box) box.scrollTop = box.scrollHeight;
      }
    }, 420);
  }

  function render() {
    document.documentElement.lang = state.lang;
    document.documentElement.dataset.theme = state.theme;

    document.querySelectorAll("[data-dock-i18n]").forEach(el => {
      el.textContent = t(el.dataset.dockI18n);
    });
    const dockLang = document.getElementById("dockLang");
    const dockTheme = document.getElementById("dockTheme");
    if (dockLang) dockLang.textContent = state.lang === "pl" ? "EN" : "PL";
    const mobileLang = document.getElementById("mobileLangBtn");
    if (mobileLang) mobileLang.textContent = state.lang === "pl" ? "EN" : "PL";
    if (dockTheme) dockTheme.textContent = state.theme === "light" ? t("themeDark") : t("themeLight");
    document.querySelectorAll(".dock-screen-btn").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.jump === state.screen);
    });

    const statusBar = document.getElementById("statusBar");
    const appBody = document.getElementById("appBody");
    const bottomNav = document.getElementById("bottomNav");
    const overlayRoot = document.getElementById("overlayRoot");

    const hideNavScreens = ["onboarding", "auth", "setup-prefs", "setup-palette", "setup-photo", "thread"];
    const hideNav = hideNavScreens.includes(state.screen);
    statusBar.classList.toggle("overlay", state.screen === "onboarding");
    bottomNav.style.display = hideNav ? "none" : "grid";

    let html = "";
    switch (state.screen) {
      case "onboarding": html = renderOnboarding(); break;
      case "auth": html = renderAuth(); break;
      case "setup-prefs": html = renderSetupPrefs(); break;
      case "setup-palette": html = renderSetupPalette(); break;
      case "setup-photo": html = renderSetupPhoto(); break;
      case "notifications": html = renderNotifications(); break;
      case "discover": html = renderDiscover(); break;
      case "detail": html = renderDetail(); break;
      case "ai": html = renderAIStudio(); break;
      case "closet": html = renderCloset(); break;
      case "color": html = renderColorAssistant(); break;
      case "deals": html = renderDeals(); break;
      case "swap": html = renderSwap(); break;
      case "messages": html = renderMessages(); break;
      case "thread": html = renderThread(); break;
      case "community": html = renderCommunity(); break;
      case "profile": html = renderProfile(); break;
      default: html = renderDiscover();
    }
    const isScreenChange = state.screen !== lastRenderedScreen;
    const prevScroll = isScreenChange ? 0 : appBody.scrollTop;

    appBody.innerHTML = html;

    const scr = appBody.querySelector(".screen");
    if (scr && isScreenChange) scr.classList.add("animate-in");
    appBody.scrollTop = prevScroll;
    lastRenderedScreen = state.screen;

    const bgVideo = appBody.querySelector(".onb-bg-video");
    if (bgVideo) {
      bgVideo.muted = true;
      bgVideo.play().catch(() => {});
    }

    let activeTab = state.screen;
    if (["detail", "color", "profile", "notifications", "messages"].includes(state.screen)) activeTab = "discover";
    if (state.screen === "swap") activeTab = "deals";

    bottomNav.innerHTML = [
      ["discover", "discover", t("navDiscover")],
      ["closet", "closet", t("navCloset")],
      ["ai", "ai", t("navAI")],
      ["deals", "deals", t("navDeals")],
      ["community", "community", t("navCommunity")]
    ].map(([id, ic, label]) => `
      <button class="nav-item ${activeTab === id ? "active" : ""}" data-nav="${id}">
        <span class="nav-pill">${icon(ic)}</span>
        <span>${label}</span>
      </button>
    `).join("");

    renderOverlays();
    bindEvents();

    if (state.screen === "thread") {
      const box = document.getElementById("chatMessages");
      if (box) box.scrollTop = box.scrollHeight;
    }
  }

  function bindOverlayEvents() {
    const demoBackdrop = document.getElementById("demoDialogBackdrop");
    if (demoBackdrop) demoBackdrop.onclick = (e) => { if (e.target === demoBackdrop) { state.showDemoDialog = false; renderOverlays(); } };
    const closeDemoBtn = document.getElementById("closeDemoDialogBtn");
    if (closeDemoBtn) closeDemoBtn.onclick = () => { state.showDemoDialog = false; renderOverlays(); };

    const addClosetBackdrop = document.getElementById("addClosetBackdrop");
    if (addClosetBackdrop) addClosetBackdrop.onclick = (e) => { if (e.target === addClosetBackdrop) { state.showAddClosetSheet = false; renderOverlays(); } };
    const submitClosetItem = document.getElementById("submitClosetItemBtn");
    if (submitClosetItem) {
      submitClosetItem.onclick = () => {
        const nm = (document.getElementById("newItemName").value || "").trim() || (state.lang === "pl" ? "Nowy element garderoby" : "New wardrobe piece");
        const br = (document.getElementById("newItemBrand").value || "").trim() || "Wardrapp";
        const alsoSwap = document.getElementById("newItemSwapCheck").checked;
        const newId = "c" + Date.now();
        state.customClosetItems.unshift({
          id: newId,
          isCustom: true,
          brand: esc(br),
          colorMatch: 95,
          swatch: "#EDE8DF",
          image: "./assets/garment-knit.jpg",
          shortName: { pl: esc(nm), en: esc(nm) }
        });
        if (alsoSwap) {
          state.swapListings.unshift({
            id: "swap-" + newId,
            linkedProductId: "blazer",
            owner: esc(state.userName),
            handle: "@" + esc(state.userName.toLowerCase().replace(/\s+/g, "")),
            city: { pl: "Warszawa", en: "Warsaw" },
            size: state.sizeTop,
            colorMatch: 95,
            directSwapOnly: true,
            image: "./assets/garment-knit.jpg",
            condition: { pl: "Bardzo dobry", en: "Very good" },
            title: { pl: esc(nm) + ", " + esc(br), en: esc(nm) + ", " + esc(br) },
            lookingFor: { pl: "Minimalistyczne okrycie lub sweter", en: "Minimalist outer layer or knit" }
          });
        }
        state.showAddClosetSheet = false;
        render();
        showToast(t("addClosetToast"));
      };
    }

    const swapBackdrop = document.getElementById("swapBackdrop");
    if (swapBackdrop) swapBackdrop.onclick = (e) => { if (e.target === swapBackdrop) { state.swapSheetItemId = null; renderOverlays(); } };
    const swapNoteEl = document.getElementById("swapNoteInput");
    if (swapNoteEl) swapNoteEl.oninput = (e) => { state.swapNoteDraft = e.target.value; };
    document.querySelectorAll("[data-swap-offer]").forEach(el => {
      el.onclick = () => {
        state.swapOfferProductId = el.dataset.swapOffer;
        document.querySelectorAll("[data-swap-offer]").forEach(b => b.classList.toggle("active", b === el));
      };
    });
    const submitSwapBtn = document.getElementById("submitSwapBtn");
    if (submitSwapBtn) {
      submitSwapBtn.onclick = () => {
        const listing = state.swapListings.find(x => x.id === state.swapSheetItemId);
        const noteVal = (state.swapNoteDraft || "").trim();
        state.proposedSwaps[state.swapSheetItemId] = true;
        if (listing) {
          let existing = state.threads.find(x => x.person === listing.owner);
          const msgText = noteVal ? esc(noteVal) : (state.lang === "pl" ? "Wysyłam propozycję wymiany 1:1." : "Sending a 1-for-1 swap proposal.");
          const nowStr = state.lang === "pl" ? "Teraz" : "Now";
          if (!existing) {
            existing = {
              id: "t-" + Date.now(),
              type: "swap",
              unread: false,
              person: listing.owner,
              handle: listing.handle,
              initials: listing.owner.slice(0, 2).toUpperCase(),
              subtitle: listing.city,
              swapOffer: {
                incoming: false,
                status: "pending",
                theirProductId: listing.linkedProductId,
                yourProductId: state.swapOfferProductId
              },
              messages: [{ id: "m" + Date.now(), sender: "user", time: nowStr, text: { pl: msgText, en: msgText } }]
            };
            state.threads.unshift(existing);
          } else {
            existing.swapOffer = {
              incoming: false,
              status: "pending",
              theirProductId: listing.linkedProductId,
              yourProductId: state.swapOfferProductId
            };
            existing.messages.push({ id: "m" + Date.now(), sender: "user", time: nowStr, text: { pl: msgText, en: msgText } });
          }
        }
        state.swapSheetItemId = null;
        state.swapNoteDraft = "";
        render();
        showToast(t("swapSentToast"));
      };
    }

    const backdrop = document.getElementById("sheetBackdrop");
    if (backdrop) backdrop.onclick = (e) => { if (e.target === backdrop) { state.showAskSheet = false; renderOverlays(); } };
    const submitAsk = document.getElementById("submitAskBtn");
    if (submitAsk) {
      submitAsk.onclick = () => {
        const val = (document.getElementById("askInput").value || "").trim();
        if (!val) return;
        state.posts.unshift({
          id: "u" + Date.now(),
          author: esc(state.userName),
          handle: "@" + esc(state.userName.toLowerCase().replace(/\s+/g, "")),
          time: { pl: "Przed chwilą", en: "Just now" },
          tag: { pl: "Pytanie", en: "Question" },
          friend: true,
          image: null,
          caption: { pl: esc(val), en: esc(val) },
          likes: 1, liked: true, saved: false
        });
        state.showAskSheet = false;
        render();
        showToast(t("commPostedToast"));
      };
    }
  }

  function bindDiscoverResultClicks() {
    document.querySelectorAll("#discoverResults [data-product]").forEach(el => {
      el.onclick = () => {
        state.selectedProductId = el.dataset.product;
        navigateTo("detail");
      };
    });
    const clearBtn = document.getElementById("clearDiscoverFilters");
    if (clearBtn) clearBtn.onclick = () => { state.discoverFilter = "all"; state.searchQuery = ""; render(); };
  }

  function bindEvents() {
    document.querySelectorAll("[data-nav]").forEach(el => {
      el.onclick = () => navigateTo(el.dataset.nav);
    });
    document.querySelectorAll("[data-back]").forEach(el => {
      el.onclick = () => goBack(el.dataset.back);
    });
    document.querySelectorAll("[data-product]").forEach(el => {
      el.onclick = () => {
        state.selectedProductId = el.dataset.product;
        navigateTo("detail");
      };
    });

    // Demo Upload Popup triggers
    document.querySelectorAll("[data-demo-upload]").forEach(el => {
      el.onclick = () => { state.showDemoDialog = true; renderOverlays(); };
    });

    // Onboarding
    const startReg = document.getElementById("startRegisterBtn");
    if (startReg) startReg.onclick = () => { state.authTab = "register"; state.isGuest = false; navigateTo("auth"); };
    const startLog = document.getElementById("startLoginBtn");
    if (startLog) startLog.onclick = () => { state.authTab = "login"; state.isGuest = false; navigateTo("auth"); };
    const startGuest = document.getElementById("startGuestBtn");
    if (startGuest) startGuest.onclick = () => { state.isGuest = true; navigateTo("discover", true); };

    // Auth
    document.querySelectorAll("[data-auth-tab]").forEach(el => {
      el.onclick = () => { state.authTab = el.dataset.authTab; render(); };
    });
    const authNameInput = document.getElementById("authNameInput");
    if (authNameInput) authNameInput.oninput = (e) => { state.userName = e.target.value || "Natalia"; };
    const authEmailInput = document.getElementById("authEmailInput");
    if (authEmailInput) authEmailInput.oninput = (e) => { state.userEmail = e.target.value; };
    const authCodeInput = document.getElementById("authCodeInput");
    if (authCodeInput) authCodeInput.oninput = (e) => { state.authCode = e.target.value; };

    const regBtn = document.getElementById("registerSubmitBtn");
    if (regBtn) regBtn.onclick = () => { state.isGuest = false; state.authTab = "verify"; render(); };
    const verifyBtn = document.getElementById("verifyConfirmBtn");
    if (verifyBtn) verifyBtn.onclick = () => { state.authTab = "register"; navigateTo("setup-prefs"); };
    const loginBtn = document.getElementById("loginSubmitBtn");
    if (loginBtn) loginBtn.onclick = () => { state.isGuest = false; navigateTo("discover", true); };
    const resetBtn = document.getElementById("resetSubmitBtn");
    if (resetBtn) resetBtn.onclick = () => { state.authTab = "login"; render(); showToast(t("authResetToast")); };

    // Setup 1: Preferences (toggle classes in-place for zero flicker or scroll jump)
    document.querySelectorAll("[data-toggle-style]").forEach(el => {
      el.onclick = () => {
        const id = el.dataset.toggleStyle;
        if (state.selectedStyles.has(id)) state.selectedStyles.delete(id); else state.selectedStyles.add(id);
        el.classList.toggle("active", state.selectedStyles.has(id));
      };
    });
    document.querySelectorAll("[data-toggle-priority]").forEach(el => {
      el.onclick = () => {
        const id = el.dataset.togglePriority;
        if (state.selectedPriorities.has(id)) state.selectedPriorities.delete(id); else state.selectedPriorities.add(id);
        el.classList.toggle("active", state.selectedPriorities.has(id));
      };
    });
    document.querySelectorAll("[data-toggle-store]").forEach(el => {
      el.onclick = () => {
        const st = el.dataset.toggleStore;
        if (state.selectedStores.has(st)) state.selectedStores.delete(st); else state.selectedStores.add(st);
        el.classList.toggle("active", state.selectedStores.has(st));
      };
    });
    document.querySelectorAll("[data-size-top]").forEach(el => {
      el.onclick = () => {
        state.sizeTop = el.dataset.sizeTop;
        state.selectedSize = state.sizeTop;
        document.querySelectorAll("[data-size-top]").forEach(b => b.classList.toggle("active", b === el));
      };
    });
    document.querySelectorAll("[data-size-bottom]").forEach(el => {
      el.onclick = () => {
        state.sizeBottom = el.dataset.sizeBottom;
        document.querySelectorAll("[data-size-bottom]").forEach(b => b.classList.toggle("active", b === el));
      };
    });
    document.querySelectorAll("[data-budget]").forEach(el => {
      el.onclick = () => {
        state.budget = el.dataset.budget;
        document.querySelectorAll("[data-budget]").forEach(b => b.classList.toggle("active", b === el));
      };
    });

    // Setup 2: Palette (Face photo primary -> manual alt -> optional quiz)
    document.querySelectorAll("[data-pal-tab]").forEach(el => {
      el.onclick = () => { state.paletteTab = el.dataset.palTab; render(); };
    });
    const demoFaceBtn = document.getElementById("demoFaceAnalyzeBtn");
    if (demoFaceBtn) demoFaceBtn.onclick = () => { state.facePhotoSample = true; state.paletteId = "soft-summer"; render(); showToast(t("palPhotoAnalyzedToast")); };
    const toggleQuizBtn = document.getElementById("toggleOptQuizBtn");
    if (toggleQuizBtn) toggleQuizBtn.onclick = () => { state.showOptQuiz = !state.showOptQuiz; render(); };

    document.querySelectorAll("[data-quiz-undertone]").forEach(el => {
      el.onclick = () => { state.quizUndertone = el.dataset.quizUndertone; computePaletteFromQuiz(); render(); };
    });
    document.querySelectorAll("[data-quiz-jewelry]").forEach(el => {
      el.onclick = () => { state.quizJewelry = el.dataset.quizJewelry; computePaletteFromQuiz(); render(); };
    });
    document.querySelectorAll("[data-quiz-contrast]").forEach(el => {
      el.onclick = () => { state.quizContrast = el.dataset.quizContrast; computePaletteFromQuiz(); render(); };
    });
    document.querySelectorAll("[data-manual-palette]").forEach(el => {
      el.onclick = () => { state.paletteId = el.dataset.manualPalette; render(); };
    });

    // Setup 3: Finish wizard
    const finishWizard = document.getElementById("finishWizardBtn");
    if (finishWizard) finishWizard.onclick = () => { state.isGuest = false; navigateTo("discover", true); };

    // Notifications
    const markAll = document.getElementById("markAllReadBtn");
    if (markAll) markAll.onclick = () => {
      state.notifications.forEach(n => { n.unread = false; });
      render();
      showToast(t("notifAllReadToast"));
    };
    document.querySelectorAll("[data-open-notif]").forEach(el => {
      el.onclick = () => {
        const n = state.notifications.find(x => x.id === el.dataset.openNotif);
        if (n) {
          n.unread = false;
          if (n.productId) state.selectedProductId = n.productId;
          if (n.threadId) { openThread(n.threadId); return; }
          navigateTo(n.target);
        }
      };
    });

    // Discover
    document.querySelectorAll("[data-filter]").forEach(el => {
      el.onclick = () => { state.discoverFilter = el.dataset.filter; render(); };
    });
    const clearFilters = document.getElementById("clearDiscoverFilters");
    if (clearFilters) clearFilters.onclick = () => { state.discoverFilter = "all"; state.searchQuery = ""; render(); };

    const searchEl = document.getElementById("discoverSearch");
    if (searchEl) {
      searchEl.oninput = (e) => {
        state.searchQuery = e.target.value;
        const filtered = getDiscoverFiltered();
        const resBox = document.getElementById("discoverResults");
        const countEl = document.getElementById("discoverCount");
        if (resBox) resBox.innerHTML = renderDiscoverResults(filtered);
        if (countEl) countEl.textContent = `${filtered.length} ${t("sectionCount")}`;
        bindDiscoverResultClicks();
      };
    }

    // Fitting room
    document.querySelectorAll("[data-try-ai]").forEach(el => {
      el.onclick = () => triggerAIGenerate(el.dataset.tryAi);
    });
    document.querySelectorAll("[data-ai-pick]").forEach(el => {
      el.onclick = () => triggerAIGenerate(el.dataset.aiPick);
    });
    document.querySelectorAll("[data-ai-mode]").forEach(el => {
      el.onclick = () => { state.aiMode = el.dataset.aiMode; render(); };
    });
    const aiLightBtn = document.getElementById("aiLightBtn");
    if (aiLightBtn) aiLightBtn.onclick = () => { state.aiWarmLight = !state.aiWarmLight; render(); };

    document.querySelectorAll("[data-ask-stylist-product]").forEach(el => {
      el.onclick = () => {
        const p = DATA.products.find(x => x.id === el.dataset.askStylistProduct);
        openThread("t-anna");
        if (p) {
          const msg = state.lang === "pl"
            ? `Aniu, co sądzisz o produkcie: ${loc(p.shortName)} (${p.brand})? Czy będzie pasować do mojej szafy?`
            : `Anna, what do you think of this: ${loc(p.shortName)} (${p.brand})? Will it go with my closet?`;
          sendThreadMessage(msg, p.id);
        }
      };
    });

    // Closet + Add Item Sheet
    document.querySelectorAll("[data-toggle-closet]").forEach(el => {
      el.onclick = () => {
        const id = el.dataset.toggleCloset;
        if (state.closetIds.has(id)) state.closetIds.delete(id); else state.closetIds.add(id);
        render();
      };
    });
    document.querySelectorAll("[data-size]").forEach(el => {
      el.onclick = () => { state.selectedSize = el.dataset.size; render(); };
    });
    document.querySelectorAll("[data-closet-tab]").forEach(el => {
      el.onclick = () => { state.closetTab = el.dataset.closetTab; render(); };
    });
    document.querySelectorAll("[data-builder-top]").forEach(el => {
      el.onclick = () => { state.builderTopId = el.dataset.builderTop; render(); };
    });
    document.querySelectorAll("[data-builder-bottom]").forEach(el => {
      el.onclick = () => { state.builderBottomId = el.dataset.builderBottom; render(); };
    });
    document.querySelectorAll("[data-builder-day]").forEach(el => {
      el.onclick = () => { state.builderDay = el.dataset.builderDay; render(); };
    });
    const saveOutfitBtn = document.getElementById("saveOutfitBtn");
    if (saveOutfitBtn) saveOutfitBtn.onclick = () => { state.savedOutfitsCount += 1; render(); showToast(t("builderSavedToast")); };

    const openAddCloset = document.getElementById("openAddCloset");
    if (openAddCloset) openAddCloset.onclick = () => { state.showAddClosetSheet = true; renderOverlays(); };

    // Deals & Alerts
    document.querySelectorAll("[data-alert]").forEach(el => {
      el.onclick = () => { const id = el.dataset.alert; state.priceAlerts[id] = !state.priceAlerts[id]; render(); };
    });
    document.querySelectorAll("[data-deal-filter]").forEach(el => {
      el.onclick = () => { state.dealFilter = el.dataset.dealFilter; render(); };
    });
    const clearDealFilters = document.getElementById("clearDealFilters");
    if (clearDealFilters) clearDealFilters.onclick = () => { state.dealFilter = "all"; render(); };
    document.querySelectorAll("[data-watch]").forEach(el => {
      el.onclick = () => { const id = el.dataset.watch; state.watchedDeals[id] = !state.watchedDeals[id]; render(); };
    });

    // Swap events + creating/updating thread in Messages
    document.querySelectorAll("[data-swap-filter]").forEach(el => {
      el.onclick = () => { state.swapFilter = el.dataset.swapFilter; render(); };
    });
    const clearSwapFilters = document.getElementById("clearSwapFilters");
    if (clearSwapFilters) clearSwapFilters.onclick = () => { state.swapFilter = "all"; render(); };
    document.querySelectorAll("[data-open-swap]").forEach(el => {
      el.onclick = () => { state.swapSheetItemId = el.dataset.openSwap; state.swapNoteDraft = ""; renderOverlays(); };
    });

    // Messages Inbox & Thread events
    document.querySelectorAll("[data-msg-tab]").forEach(el => {
      el.onclick = () => { state.msgTab = el.dataset.msgTab; render(); };
    });
    const showAllMsg = document.getElementById("showAllMsgThreads");
    if (showAllMsg) showAllMsg.onclick = () => { state.msgTab = "all"; render(); };
    document.querySelectorAll("[data-open-thread]").forEach(el => {
      el.onclick = () => openThread(el.dataset.openThread);
    });
    const acceptSwap = document.getElementById("acceptThreadSwapBtn");
    if (acceptSwap) acceptSwap.onclick = () => {
      const th = state.threads.find(x => x.id === state.activeThreadId);
      if (th && th.swapOffer) th.swapOffer.status = "accepted";
      render();
      showToast(t("msgSwapAcceptedToast"));
    };
    const declineSwap = document.getElementById("declineThreadSwapBtn");
    if (declineSwap) declineSwap.onclick = () => {
      const th = state.threads.find(x => x.id === state.activeThreadId);
      if (th && th.swapOffer) th.swapOffer.status = "declined";
      render();
      showToast(t("msgSwapDeclinedToast"));
    };

    document.querySelectorAll("[data-quick-chat]").forEach(el => {
      el.onclick = () => sendThreadMessage(el.dataset.quickChat);
    });
    const chatInput = document.getElementById("chatInput");
    if (chatInput) {
      chatInput.oninput = (e) => { state.chatDraft = e.target.value; };
      chatInput.onkeydown = (e) => { if (e.key === "Enter") sendThreadMessage(state.chatDraft); };
    }
    const chatSendBtn = document.getElementById("chatSendBtn");
    if (chatSendBtn) chatSendBtn.onclick = () => sendThreadMessage(state.chatDraft);

    // Community
    document.querySelectorAll("[data-comm-tab]").forEach(el => {
      el.onclick = () => { state.commTab = el.dataset.commTab; render(); };
    });
    document.querySelectorAll("[data-vote]").forEach(el => {
      el.onclick = () => {
        if (!state.pollVote) {
          state.pollVote = el.dataset.vote;
          state.pollCounts[state.pollVote] += 1;
          render();
          showToast(t("commVotedToast"));
        }
      };
    });
    document.querySelectorAll("[data-like]").forEach(el => {
      el.onclick = () => {
        const post = state.posts.find(p => p.id === el.dataset.like);
        if (post) { post.liked = !post.liked; post.likes += post.liked ? 1 : -1; render(); }
      };
    });
    document.querySelectorAll("[data-save-post]").forEach(el => {
      el.onclick = () => {
        const post = state.posts.find(p => p.id === el.dataset.savePost);
        if (post) { post.saved = !post.saved; render(); }
      };
    });
    const openAsk = document.getElementById("openAskSheet");
    if (openAsk) openAsk.onclick = () => { state.showAskSheet = true; renderOverlays(); };

    document.querySelectorAll("[data-toast]").forEach(el => {
      el.onclick = () => showToast(el.dataset.toast);
    });
    const inAppLang = document.getElementById("inAppLang");
    if (inAppLang) inAppLang.onclick = toggleLang;
    const inAppTheme = document.getElementById("inAppTheme");
    if (inAppTheme) inAppTheme.onclick = toggleTheme;
  }

  function toggleLang() {
    state.lang = state.lang === "pl" ? "en" : "pl";
    localStorage.setItem("wardrapp-lang", state.lang);
    render();
  }

  function toggleTheme() {
    state.theme = state.theme === "light" ? "dark" : "light";
    localStorage.setItem("wardrapp-theme", state.theme);
    render();
  }

  document.getElementById("dockLang").onclick = toggleLang;
  const mobileLangBtn = document.getElementById("mobileLangBtn");
  if (mobileLangBtn) mobileLangBtn.onclick = toggleLang;
  document.getElementById("dockTheme").onclick = toggleTheme;
  document.querySelectorAll(".dock-screen-btn").forEach(btn => {
    btn.onclick = () => navigateTo(btn.dataset.jump);
  });

  render();
})();

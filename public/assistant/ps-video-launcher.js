/* PractiScale careers assistant: video launcher for the GoHighLevel (GHL) chat widget.
   Loads after the GHL widget script (widget ID 6b105538e43c0b56bb560e93, Live chat + Voice AI).
   Hides GHL's own bubble, shows a talking-video bubble and a full portrait video card,
   and opens GHL's Live chat or Voice chat screens through window.leadConnector.chatWidget.
   Optional overrides: set window.psAssistantConfig = { ... } before this file loads. */
(function () {
  if (window.__psCA) return;
  window.__psCA = true;

  var CFG = Object.assign({
    loopSrc: '/media/assistant/ceo-loop.mp4', // muted preview loop
    loopStart: 0.5,                                        // seconds; set loopEnd to 0 for a file that is already a short clip
    loopEnd: 0,
    fullSrc: '/media/founder/ceo-story-portrait-v062.mp4', // plays from the start with sound after "Unmute"
    poster: '/media/assistant/ceo-loop-poster.webp',
    title: 'Questions about a role?',
    subtitle: 'Chat or call our AI careers assistant.',
    note: 'Audio call uses your microphone. English only.',
    footer: 'PractiScale Careers',
    teaser: 'Questions about a role? Ask our AI assistant',
    teaserDelayMs: 3000,
    teal: '#134143',
    mint: '#9BE3D6',
    font: 'Manrope, Arial, sans-serif',
    mobileMax: 640
  }, window.psAssistantConfig || {});

  /* ---------- helpers ---------- */
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function api() { return window.leadConnector && window.leadConnector.chatWidget; }
  function hosts() { return Array.prototype.slice.call(document.querySelectorAll('chat-widget')); }
  function deepAll(root, sel, out) {
    out = out || [];
    if (!root) return out;
    root.querySelectorAll(sel).forEach(function (e) { out.push(e); });
    root.querySelectorAll('*').forEach(function (e) { if (e.shadowRoot) deepAll(e.shadowRoot, sel, out); });
    return out;
  }
  function findInWidget(sel) {
    var out = [];
    hosts().forEach(function (h) { deepAll(h.shadowRoot, sel, out); });
    return out.filter(function (e) { var r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; });
  }
  function play(v) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var saveData = !!(navigator.connection && navigator.connection.saveData);
  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* ---------- hide GHL's own launcher bubble ---------- */
  function hideGhlBubbles() {
    hosts().forEach(function (h) {
      h.showPrompt = false; h.enableRevisitMessage = false;
      if (h.shadowRoot && !h.shadowRoot.getElementById('ps-ca-hide')) {
        var st = document.createElement('style');
        st.id = 'ps-ca-hide';
        st.textContent = '#lc_text-widget--btn{display:none!important}';
        h.shadowRoot.appendChild(st);
        h.setAttribute('data-ps-launcher-ready', 'true');
      }
    });
  }

  /* ---------- styles ---------- */
  var T = CFG.teal, M = CFG.mint;
  var css = document.createElement('style');
  css.id = 'ps-ca-style';
  css.textContent = [
    'chat-widget:not([data-ps-launcher-ready]){visibility:hidden!important}',
    '#ps-ca{position:fixed;right:20px;bottom:20px;z-index:2147482000;font-family:' + CFG.font + ';color:' + T + ';-webkit-font-smoothing:antialiased}',
    '#ps-ca *{box-sizing:border-box}',
    '#ps-ca button{font-family:inherit;cursor:pointer;margin:0}',
    '#ps-ca button:focus-visible,#ps-ca .ps-teaser:focus-visible{outline:3px solid ' + M + ';outline-offset:3px}',
    /* bubble */
    '#ps-ca .ps-bubble{position:relative;display:block;width:64px;height:64px;border-radius:50%;padding:0;border:3px solid ' + M + ';background:' + T + ';overflow:hidden;box-shadow:0 8px 24px rgba(19,65,67,.30);transition:transform .2s ease}',
    '#ps-ca .ps-bubble:hover{transform:scale(1.06)}',
    '#ps-ca .ps-bubble video{width:100%;height:100%;object-fit:cover;object-position:50% 18%;display:block}',
    '#ps-ca .ps-bubble .ps-x{position:absolute;inset:0;display:none;align-items:center;justify-content:center;color:#fff}',
    '#ps-ca.is-open .ps-bubble video,#ps-ca.is-open .ps-live{visibility:hidden}',
    '#ps-ca.is-open .ps-bubble .ps-x{display:flex}',
    '#ps-ca .ps-live{position:absolute;right:3px;bottom:3px;width:13px;height:13px;border-radius:50%;background:#2ecc71;border:2px solid #fff}',
    /* teaser */
    '#ps-ca .ps-teaser{position:absolute;right:76px;bottom:14px;white-space:nowrap;background:#fff;border:1px solid rgba(19,65,67,.12);border-radius:999px;padding:9px 14px;font-size:14px;font-weight:600;box-shadow:0 6px 18px rgba(19,65,67,.14);cursor:pointer;opacity:0;transform:translateX(6px);transition:opacity .25s ease,transform .25s ease;pointer-events:none}',
    '#ps-ca.show-teaser .ps-teaser{opacity:1;transform:none;pointer-events:auto}',
    /* card: 9:16 so a portrait video fills it without cropping */
    '#ps-ca .ps-card{position:absolute;right:0;bottom:80px;height:min(540px,calc(100vh - 120px));aspect-ratio:9/16;width:auto;max-width:calc(100vw - 40px);border-radius:18px;overflow:hidden;background:' + T + ';box-shadow:0 18px 48px rgba(0,0,0,.30);opacity:0;transform:translateY(10px);pointer-events:none;visibility:hidden;transition:opacity .22s ease,transform .22s ease,visibility 0s linear .22s}',
    '#ps-ca.show-card .ps-card{opacity:1;transform:none;pointer-events:auto;visibility:visible;transition:opacity .22s ease,transform .22s ease}',
    '@supports not (aspect-ratio:1){#ps-ca .ps-card{width:300px;height:533px}}',
    '#ps-ca .ps-card video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}',
    '#ps-ca .ps-shade{position:absolute;inset:0;pointer-events:none;background:linear-gradient(to bottom,rgba(0,0,0,.38) 0%,rgba(0,0,0,0) 18%,rgba(0,0,0,0) 42%,rgba(6,26,27,.55) 62%,rgba(6,26,27,.88) 100%)}',
    '#ps-ca .ps-mute{position:absolute;top:12px;left:12px;height:34px;padding:0 13px 0 10px;border:0;border-radius:999px;background:rgba(0,0,0,.45);color:#fff;font-size:14px;font-weight:700;display:flex;align-items:center;gap:6px}',
    '#ps-ca .ps-close{position:absolute;top:12px;right:12px;width:32px;height:32px;border:0;border-radius:50%;background:rgba(0,0,0,.45);color:#fff;display:flex;align-items:center;justify-content:center;padding:0}',
    '#ps-ca .ps-overlay{position:absolute;left:0;right:0;bottom:34px;padding:0 16px 14px;text-align:center;color:#fff}',
    '#ps-ca .ps-title{margin:0 0 4px;font-size:24px;font-weight:800;line-height:1.15;letter-spacing:-.01em;text-shadow:0 2px 10px rgba(0,0,0,.35)}',
    '#ps-ca .ps-sub{margin:0 0 14px;font-size:14px;line-height:1.4;color:rgba(255,255,255,.92)}',
    '#ps-ca .ps-actions{display:grid;grid-template-columns:1fr 1fr;gap:10px}',
    '#ps-ca .ps-btn{height:70px;border:0;border-radius:12px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;font-size:13px;font-weight:700;transition:transform .15s ease,filter .15s ease}',
    '#ps-ca .ps-btn:hover{transform:translateY(-1px);filter:brightness(1.05)}',
    '#ps-ca .ps-call{background:rgba(255,255,255,.94);color:' + T + '}',
    '#ps-ca .ps-chat{background:' + M + ';color:' + T + '}',
    '#ps-ca .ps-note{margin:9px 0 0;font-size:11.5px;color:rgba(255,255,255,.82)}',
    '#ps-ca .ps-footer{position:absolute;left:0;right:0;bottom:0;height:34px;background:' + T + ';color:#fff;font-size:12.5px;font-weight:700;display:flex;align-items:center;justify-content:center}',
    '@media (max-width:' + CFG.mobileMax + 'px){',
    '  #ps-ca{right:16px;bottom:16px}',
    '  #ps-ca .ps-teaser{display:none}',
    '  #ps-ca .ps-card{bottom:76px;height:min(560px,calc(100vh - 112px));height:min(560px,calc(100dvh - 112px));max-width:calc(100vw - 32px)}',
    '  #ps-ca.is-open{display:none}',
    '}',
    '@media (prefers-reduced-motion:reduce){#ps-ca .ps-card,#ps-ca .ps-teaser,#ps-ca .ps-bubble,#ps-ca .ps-btn{transition:none}}'
  ].join('\n');
  document.head.appendChild(css);

  /* ---------- markup ---------- */
  var ICON = {
    x: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    down: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>',
    muted: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5L6 9H3v6h3l5 4V5z"/><path d="M22 9l-6 6M16 9l6 6"/></svg>',
    sound: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5L6 9H3v6h3l5 4V5z"/><path d="M15.5 8.5a5 5 0 010 7M19 5a10 10 0 010 14"/></svg>',
    chat: '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M4 4h16a2 2 0 012 2v10a2 2 0 01-2 2H9l-5 4v-4a2 2 0 01-2-2V6a2 2 0 012-2z"/></svg>',
    mic: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v4"/></svg>'
  };

  var root = document.createElement('div');
  root.id = 'ps-ca';
  root.innerHTML =
    '<div class="ps-card" role="dialog" aria-label="PractiScale careers assistant" aria-hidden="true">' +
      '<video class="ps-v-card" muted playsinline preload="none"></video>' +
      '<div class="ps-shade"></div>' +
      '<button class="ps-mute" type="button" aria-pressed="false">' + ICON.muted + '<span>Unmute</span></button>' +
      '<button class="ps-close" type="button" aria-label="Minimise">' + ICON.down + '</button>' +
      '<div class="ps-overlay">' +
        '<p class="ps-title">' + esc(CFG.title) + '</p>' +
        '<p class="ps-sub">' + esc(CFG.subtitle) + '</p>' +
        '<div class="ps-actions">' +
          '<button class="ps-btn ps-call" type="button">' + ICON.mic + '<span>Audio Call</span></button>' +
          '<button class="ps-btn ps-chat" type="button">' + ICON.chat + '<span>Start Chat</span></button>' +
        '</div>' +
        '<p class="ps-note">' + esc(CFG.note) + '</p>' +
      '</div>' +
      '<div class="ps-footer">' + esc(CFG.footer) + '</div>' +
    '</div>' +
    '<button class="ps-teaser" type="button">' + esc(CFG.teaser) + '</button>' +
    '<button class="ps-bubble" type="button" aria-label="Open the careers assistant" aria-expanded="false">' +
      '<video class="ps-v-bubble" muted playsinline preload="metadata"></video>' +
      '<span class="ps-x">' + ICON.x + '</span>' +
      '<span class="ps-live" aria-hidden="true"></span>' +
    '</button>';
  document.body.appendChild(root);

  var $ = function (s) { return root.querySelector(s); };
  var vCard = $('.ps-v-card'), vBubble = $('.ps-v-bubble');
  var bubble = $('.ps-bubble'), card = $('.ps-card'), muteBtn = $('.ps-mute');
  card.inert = true;

  /* ---------- video ---------- */
  function loopUrl() { return CFG.loopSrc + (CFG.loopEnd ? '#t=' + (CFG.loopStart || 0) + ',' + CFG.loopEnd : ''); }
  function setLoop(v, autoplay) {
    v.dataset.mode = 'loop';
    v.muted = true;
    v.loop = !CFG.loopEnd;
    if (CFG.poster) v.poster = CFG.poster;
    if (v.getAttribute('src') !== loopUrl()) v.src = loopUrl();
    if (autoplay && !saveData && !reduceMotion) play(v);
  }
  function keepLooping(e) {
    var v = e.target;
    if (v.dataset.mode !== 'loop' || !CFG.loopEnd) return;
    if (v.currentTime >= CFG.loopEnd - 0.05 || v.currentTime < (CFG.loopStart || 0) - 0.3) {
      v.currentTime = CFG.loopStart || 0;
      if (!saveData && !reduceMotion) play(v);
    }
  }
  [vCard, vBubble].forEach(function (v) {
    v.addEventListener('timeupdate', keepLooping);
    v.addEventListener('pause', keepLooping);
  });
  vCard.addEventListener('ended', function () { if (vCard.dataset.mode === 'full') setSound(false); });
  if (CFG.poster) vBubble.poster = CFG.poster;
  if (!saveData && !reduceMotion) setLoop(vBubble, true);

  function setSound(on) {
    muteBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    muteBtn.innerHTML = (on ? ICON.sound + '<span>Mute</span>' : ICON.muted + '<span>Unmute</span>');
    if (on) {
      vCard.dataset.mode = 'full';
      vCard.loop = false;
      vCard.src = CFG.fullSrc || CFG.loopSrc;
      vCard.muted = false;
      play(vCard);
    } else {
      if (saveData || reduceMotion) { vCard.pause(); vCard.muted = true; vCard.removeAttribute('src'); vCard.load(); return; }
      setLoop(vCard, root.classList.contains('show-card'));
    }
  }

  /* ---------- card state ---------- */
  var teaserDismissed = false;
  function showCard(on) {
    root.classList.toggle('show-card', on);
    card.setAttribute('aria-hidden', on ? 'false' : 'true');
    card.inert = !on;
    bubble.setAttribute('aria-expanded', on ? 'true' : 'false');
    if (on) {
      root.classList.remove('show-teaser');
      teaserDismissed = true;
      if (CFG.poster) vCard.poster = CFG.poster;
      if (!saveData && !reduceMotion) setLoop(vCard, true);
      muteBtn.focus({preventScroll:true});
    } else {
      if (vCard.dataset.mode === 'full') setSound(false);
      vCard.pause();
    }
  }
  function ghlOpen() { var a = api(); return !!(a && a.isActive && a.isActive()); }

  /* ---------- open a GHL channel ---------- */
  var busy = false;
  async function openChannel(kind) {
    if (busy) return;
    busy = true;
    showCard(false);
    for (var w = 0; w < 40 && !api(); w++) await sleep(150);
    var a = api();
    if (!a) { busy = false; return; }
    var re = kind === 'voice' ? /voice/i : /live chat/i;
    a.openWidget();
    var wentBack = false;
    for (var i = 0; i < 50; i++) {
      await sleep(150);
      var target = findInWidget('ion-button.chat-selection-button').filter(function (b) { return re.test(b.textContent); })[0];
      if (target) { target.click(); break; }
      if (!wentBack && i >= 6) {
        var back = findInWidget('ion-button.lc_text-widget--back-button')[0];
        if (back) { back.click(); wentBack = true; }
      }
    }
    busy = false;
  }

  /* ---------- events ---------- */
  bubble.addEventListener('click', function () {
    if (ghlOpen()) { api().closeWidget(); return; }
    showCard(!root.classList.contains('show-card'));
  });
  var teaser = $('.ps-teaser');
  teaser.addEventListener('click', function () { showCard(true); });
  teaser.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); showCard(true); } });
  $('.ps-close').addEventListener('click', function () { showCard(false); bubble.focus(); });
  muteBtn.addEventListener('click', function () { setSound(muteBtn.getAttribute('aria-pressed') !== 'true'); });
  $('.ps-chat').addEventListener('click', function () { openChannel('chat'); });
  $('.ps-call').addEventListener('click', function () { openChannel('voice'); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && root.classList.contains('show-card')) { showCard(false); bubble.focus(); }
  });

  document.addEventListener('visibilitychange', function(){
    if(document.hidden){vBubble.pause();vCard.pause()}
    else if(!saveData&&!reduceMotion){if(!ghlOpen())play(vBubble);if(root.classList.contains('show-card'))play(vCard)}
  });

  /* ---------- keep in sync with GHL ---------- */
  setInterval(function () {
    hideGhlBubbles();
    var open = ghlOpen();
    root.classList.toggle('is-open', open);
    bubble.setAttribute('aria-label', open ? 'Close the careers assistant' : 'Open the careers assistant');
    if (open && root.classList.contains('show-card')) showCard(false);
  }, 400);

  setTimeout(function () {
    if (!teaserDismissed && !ghlOpen() && !root.classList.contains('show-card')) root.classList.add('show-teaser');
  }, CFG.teaserDelayMs);
})();

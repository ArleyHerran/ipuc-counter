(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;

  const K_SET = 'ipuc.settings';
  const K_COUNTS = 'ipuc.counts';
  const K_LOGO = 'ipuc.logo';
  const K_INST = 'ipuc.installed';
  const DEFAULT_LOGO = 'logoIpuc.png';

  const load = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

  /* ===================== CONFIGURACIÓN ===================== */
  const THEMES = [
    { id: 'neon', name: 'Neón Azul' },
    { id: 'rosita', name: 'Rosita' },
    { id: 'rosa-neon', name: 'Rosa Neón' },
    { id: 'lavanda', name: 'Lavanda' },
    { id: 'rose-gold', name: 'Rosa Oro' },
    { id: 'cielo', name: 'Cielo' },
    { id: 'esmeralda', name: 'Esmeralda' },
    { id: 'atardecer', name: 'Atardecer' },
    { id: 'rubi', name: 'Rubí' },
    { id: 'dorado', name: 'Dorado' },
  ];

  // Imágenes 3D locales (Fluent Emoji, MIT) en img/fx/ → iguales en todos los teléfonos y offline
  const EFFECTS = {
    clasico:   { name: 'Clásico',   plus: '', minus: '', burst: null },
    corazones: { name: 'Corazones', plus: 'red_heart', minus: 'broken_heart',
                 burst: ['red_heart', 'sparkling_heart', 'two_hearts', 'beating_heart'], burstMinus: ['broken_heart'] },
    flores:    { name: 'Flores', plus: 'cherry_blossom', minus: 'wilted_flower',
                 burst: ['cherry_blossom', 'blossom', 'hibiscus', 'tulip', 'rose', 'sunflower'], burstMinus: ['wilted_flower', 'fallen_leaf'] },
    estrellas: { name: 'Estrellas', plus: 'glowing_star', minus: 'dizzy',
                 burst: ['star', 'glowing_star', 'sparkles'], burstMinus: ['dizzy'] },
    palomas:   { name: 'Palomas', plus: 'dove', minus: 'leaf_fluttering_in_wind',
                 burst: ['dove', 'white_heart', 'sparkles'], burstMinus: ['leaf_fluttering_in_wind'] },
    fiesta:    { name: 'Fiesta', plus: 'party_popper', minus: 'balloon',
                 burst: ['party_popper', 'confetti_ball', 'balloon', 'sparkles'], burstMinus: ['dashing_away'] },
  };
  const fxImg = (n, cls = '') => n ? `<img class="${cls}" src="img/fx/${n}.png" alt="" draggable="false">` : '';
  // Precarga para que la primera animación no parpadee
  Object.values(EFFECTS).forEach(f => [f.plus, f.minus, ...(f.burst || []), ...(f.burstMinus || [])]
    .forEach(n => { if (n) new Image().src = `img/fx/${n}.png`; }));

  const DEFAULTS = { theme: 'neon', effect: 'clasico', sound: true, vibe: true, logoSize: 80, logoOp: 10, logoPos: 'top' };
  const settings = { ...DEFAULTS, ...load(K_SET, {}) };
  if (!THEMES.some(t => t.id === settings.theme)) settings.theme = 'neon';
  if (!EFFECTS[settings.effect]) settings.effect = 'clasico';
  const saveSettings = () => save(K_SET, settings);

  /* ===================== CONTADOR ===================== */
  const CATS = ['hermanos', 'hermanas', 'ninos', 'amigos'];
  const counts = Object.fromEntries(CATS.map(c => [c, 0]));
  Object.assign(counts, load(K_COUNTS, {}));
  const totalEl = $('#total-count');
  const total = () => CATS.reduce((a, c) => a + (counts[c] || 0), 0);

  function renderAll() {
    CATS.forEach(c => { $('#badge-' + c).textContent = counts[c]; });
    totalEl.textContent = total();
  }

  function popTotal() {
    totalEl.animate(
      [{ transform: 'scale(1)' }, { transform: 'scale(1.18)' }, { transform: 'scale(1)' }],
      { duration: 320, easing: 'ease-out' }
    );
  }

  function updateCount(btn, cat, val) {
    if (val < 0 && counts[cat] <= 0) {
      btn.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'translateX(0)' }], { duration: 200 });
      return;
    }
    counts[cat] += val;
    save(K_COUNTS, counts);
    playClick();
    if (settings.vibe && navigator.vibrate) navigator.vibrate(val > 0 ? 12 : [8, 40, 8]);

    fly(btn, val, () => {
      $('#badge-' + cat).textContent = counts[cat];
      totalEl.textContent = total();
      const r = totalEl.getBoundingClientRect();
      burstAt(r.left + r.width / 2, r.top + r.height / 2, val);
      popTotal();
    });
  }

  $('.main-container').addEventListener('click', e => {
    const btn = e.target.closest('button[data-cat]');
    if (btn) updateCount(btn, btn.dataset.cat, +btn.dataset.val);
  });

  $('#btnReset').addEventListener('click', () => {
    modal({
      icon: '❓',
      title: '¿Estás seguro?',
      message: 'Se pondrán todos los contadores en 0. Esto no se puede deshacer.',
      buttons: [
        { label: 'Sí, reiniciar', primary: true, onClick: resetCounts },
        { label: 'Cancelar' },
      ],
    });
  });

  function resetCounts() {
    CATS.forEach(c => { counts[c] = 0; });
    save(K_COUNTS, counts);
    renderAll();
    const r = totalEl.getBoundingClientRect();
    classicParticles(r.left + r.width / 2, r.top + r.height / 2);
    popTotal();
  }

  /* ===================== EFECTOS ===================== */
  const rnd = (a, b) => Math.random() * (b - a) + a;

  // El "+1" (o el emoji) vuela desde el botón hasta el total
  function fly(btn, val, done) {
    const fx = EFFECTS[settings.effect];
    const b = btn.getBoundingClientRect();
    const t = totalEl.getBoundingClientRect();
    const x0 = b.left + b.width / 2, y0 = b.top + b.height / 2;
    const dx = t.left + t.width / 2 - x0, dy = t.top + t.height / 2 - y0;
    const emo = val > 0 ? fx.plus : fx.minus;

    const el = document.createElement('div');
    el.className = 'fly' + (val < 0 ? ' neg' : '');
    el.innerHTML = fxImg(emo, 'fly-emo') + `<span>${val > 0 ? '+1' : '-1'}</span>`;
    el.style.left = x0 + 'px';
    el.style.top = y0 + 'px';
    document.body.appendChild(el);

    const wobble = emo ? rnd(-40, 40) : 0;
    const a = el.animate([
      { transform: 'translate(-50%,-50%) scale(.5)', opacity: 0 },
      { transform: 'translate(-50%,-50%) scale(1.2)', opacity: 1, offset: .12 },
      { transform: `translate(calc(-50% + ${dx * .5 + wobble}px), calc(-50% + ${dy * .5}px)) scale(1)`, opacity: 1, offset: .55 },
      { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(.7)`, opacity: .9 },
    ], { duration: 900, easing: 'cubic-bezier(.35,.1,.35,1)' });
    a.onfinish = () => { el.remove(); done(); };
  }

  // Explosión en un punto según el efecto elegido
  function burstAt(x, y, val = 1) {
    const fx = EFFECTS[settings.effect];
    if (!fx.burst) { classicParticles(x, y, val); return; }
    const set = val < 0 ? fx.burstMinus : fx.burst;
    const n = val < 0 ? 6 : 12;
    for (let i = 0; i < n; i++) {
      const p = document.createElement('span');
      p.className = 'fx-p';
      p.innerHTML = fxImg(set[i % set.length]);
      p.style.width = rnd(16, 32) + 'px';
      p.style.left = x + 'px';
      p.style.top = y + 'px';
      document.body.appendChild(p);
      const ang = rnd(0, Math.PI * 2), dist = rnd(40, 110);
      const tx = Math.cos(ang) * dist, ty = Math.sin(ang) * dist + (val < 0 ? 40 : -10);
      const rot = rnd(-90, 90);
      const a = p.animate([
        { transform: 'translate(-50%,-50%) scale(.3) rotate(0deg)', opacity: 1 },
        { transform: `translate(calc(-50% + ${tx * .7}px), calc(-50% + ${ty * .7}px)) scale(1.1) rotate(${rot * .7}deg)`, opacity: 1, offset: .6 },
        { transform: `translate(calc(-50% + ${tx}px), calc(-50% + ${ty}px)) scale(.8) rotate(${rot}deg)`, opacity: 0 },
      ], { duration: rnd(700, 1300), easing: 'ease-out' });
      a.onfinish = () => p.remove();
    }
  }

  // Efecto original (fuego / humo)
  function classicParticles(x, y) {
    const n = Math.floor(rnd(20, 35));
    for (let i = 0; i < n; i++) {
      const p = document.createElement('div');
      p.className = Math.random() < .3 ? 'smoke' : 'particle';
      const s = rnd(5, 15);
      p.style.cssText = `width:${s}px;height:${s}px;left:${x - s / 2}px;top:${y - s / 2}px`;
      document.body.appendChild(p);
      const ang = rnd(0, Math.PI * 2), dist = rnd(10, 60);
      const a = p.animate([
        { transform: 'translate(0,0) scale(1)', opacity: 1 },
        { transform: `translate(${Math.cos(ang) * dist}px, ${Math.sin(ang) * dist}px) scale(.3)`, opacity: 0 },
      ], { duration: rnd(500, 2000), easing: 'ease-out' });
      a.onfinish = () => p.remove();
    }
  }

  /* ===================== SONIDO (Web Audio: sin retraso) ===================== */
  let actx = null, clickBuf = null;
  const fallbackAudio = new Audio('clic.mp3');
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) {
      actx = new AC();
      fetch('clic.mp3').then(r => r.arrayBuffer())
        .then(buf => new Promise((ok, ko) => actx.decodeAudioData(buf, ok, ko)))
        .then(b => { clickBuf = b; })
        .catch(() => {});
    }
  } catch {}

  function playClick() {
    if (!settings.sound) return;
    if (actx && clickBuf) {
      if (actx.state === 'suspended') actx.resume();
      const s = actx.createBufferSource();
      s.buffer = clickBuf;
      s.connect(actx.destination);
      s.start(0);
    } else {
      fallbackAudio.currentTime = 0;
      fallbackAudio.play().catch(() => {});
    }
  }
  // Desbloquea el audio en el primer toque
  addEventListener('pointerdown', () => { if (actx && actx.state === 'suspended') actx.resume(); }, { once: true, capture: true });

  /* ===================== MODAL GENÉRICO ===================== */
  function modal({ icon = '', title = '', message = '', buttons = [{ label: 'OK', primary: true }], extra = '' }) {
    const ov = document.createElement('div');
    ov.className = 'overlay';
    ov.innerHTML = `
      <div class="modal-box" role="dialog" aria-modal="true">
        ${icon ? `<div class="modal-ico">${icon}</div>` : ''}
        <h2>${title}</h2>
        <p>${message}</p>
        ${extra}
        <div class="modal-btns"></div>
      </div>`;
    const box = $('.modal-btns', ov);
    const close = () => ov.remove();
    buttons.forEach(b => {
      const el = document.createElement('button');
      el.className = 'btn' + (b.primary ? ' primary' : '');
      el.textContent = b.label;
      el.addEventListener('click', () => {
        const keep = b.onClick && b.onClick({ close, ov, btn: el }) === false;
        if (!keep) close();
      });
      box.appendChild(el);
    });
    document.body.appendChild(ov);
    return { close, ov };
  }

  function toast(msg, ms = 2200) {
    const t = $('#miniToast');
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(() => { t.hidden = true; }, ms);
  }

  /* ===================== TEMAS ===================== */
  const metaTheme = $('meta[name="theme-color"]');
  function applyTheme() {
    root.setAttribute('data-theme', settings.theme);
    metaTheme.setAttribute('content', getComputedStyle(root).getPropertyValue('--bg-e').trim() || '#1C1F24');
    $$('.theme-card').forEach(c => c.classList.toggle('sel', c.dataset.id === settings.theme));
  }

  const themeGrid = $('#themeGrid');
  themeGrid.innerHTML = THEMES.map(t =>
    `<button class="theme-card" data-theme="${t.id}" data-id="${t.id}">
       <span class="sw"><i></i><i></i><i></i></span><span class="tn">${t.name}</span>
     </button>`).join('');
  themeGrid.addEventListener('click', e => {
    const c = e.target.closest('.theme-card');
    if (!c) return;
    settings.theme = c.dataset.id;
    saveSettings();
    applyTheme();
  });

  /* ===================== EFECTOS (selector) ===================== */
  const fxGrid = $('#fxGrid');
  fxGrid.innerHTML = Object.entries(EFFECTS).map(([id, f]) =>
    `<button class="fx-card" data-fx="${id}">
       <span class="fx-prev">${fxImg(f.plus)}+1<span class="m">${fxImg(f.minus)}-1</span></span>
       <span class="fx-name">${f.name}</span>
     </button>`).join('');
  fxGrid.addEventListener('click', e => {
    const c = e.target.closest('.fx-card');
    if (!c) return;
    settings.effect = c.dataset.fx;
    saveSettings();
    applyFxSel();
    const r = c.getBoundingClientRect();
    burstAt(r.left + r.width / 2, r.top + r.height / 2, 1);
  });
  const applyFxSel = () => $$('.fx-card').forEach(c => c.classList.toggle('sel', c.dataset.fx === settings.effect));

  /* ===================== LOGO ===================== */
  const bgLogo = $('#bgLogo');
  const logoPrev = $('#logoPrev');
  const logoSize = $('#logoSize'), logoOp = $('#logoOp');

  function applyLogo() {
    let src = DEFAULT_LOGO;
    try { src = localStorage.getItem(K_LOGO) || DEFAULT_LOGO; } catch {}
    const url = `url("${src}")`;
    bgLogo.style.backgroundImage = url;
    logoPrev.style.backgroundImage = url;
    root.style.setProperty('--logo-size', settings.logoSize + '%');
    root.style.setProperty('--logo-op', settings.logoOp / 100);
    bgLogo.classList.toggle('center', settings.logoPos === 'center');
    bgLogo.classList.toggle('full', settings.logoPos === 'full');
    logoSize.value = settings.logoSize;
    logoOp.value = settings.logoOp;
    $('#logoSizeVal').textContent = settings.logoSize + '%';
    $('#logoOpVal').textContent = settings.logoOp + '%';
    $$('#logoPos button').forEach(b => b.classList.toggle('sel', b.dataset.pos === settings.logoPos));
  }

  logoSize.addEventListener('input', () => { settings.logoSize = +logoSize.value; applyLogo(); saveSettings(); });
  logoOp.addEventListener('input', () => { settings.logoOp = +logoOp.value; applyLogo(); saveSettings(); });
  $('#logoPos').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    settings.logoPos = b.dataset.pos;
    saveSettings();
    applyLogo();
  });
  $('#logoReset').addEventListener('click', () => {
    try { localStorage.removeItem(K_LOGO); } catch {}
    Object.assign(settings, { logoSize: DEFAULTS.logoSize, logoOp: DEFAULTS.logoOp, logoPos: DEFAULTS.logoPos });
    saveSettings();
    applyLogo();
    toast('Logo IPUC restaurado');
  });

  $('#logoFile').addEventListener('change', async e => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await shrinkImage(file, 640);
      localStorage.setItem(K_LOGO, dataUrl);
      settings.logoOp = Math.max(settings.logoOp, 10);
      saveSettings();
      applyLogo();
      toast('✅ Logo actualizado');
    } catch {
      modal({ icon: '⚠️', title: 'No se pudo guardar', message: 'La imagen es muy pesada o no es válida. Prueba con otra.' });
    }
  });

  // Reduce la imagen para que quepa en localStorage
  function shrinkImage(file, max) {
    return new Promise((ok, ko) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * k);
        c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        let out = c.toDataURL('image/webp', .85);
        if (!out.startsWith('data:image/webp')) out = c.toDataURL('image/png');
        ok(out);
      };
      img.onerror = () => { URL.revokeObjectURL(url); ko(); };
      img.src = url;
    });
  }

  /* ===================== PANEL DE CONFIGURACIÓN ===================== */
  const settingsEl = $('#settings');
  const optSound = $('#optSound'), optVibe = $('#optVibe');

  $('#btnSettings').addEventListener('click', () => {
    optSound.checked = settings.sound;
    optVibe.checked = settings.vibe;
    $('#btnInstall').hidden = isStandalone();
    $('#netState').textContent = navigator.onLine ? '🟢 En línea' : '📴 Sin internet';
    settingsEl.hidden = false;
  });
  const closeSettings = () => { settingsEl.hidden = true; };
  $('#btnCloseSettings').addEventListener('click', closeSettings);
  settingsEl.addEventListener('click', e => { if (e.target === settingsEl) closeSettings(); });

  $('.tabs').addEventListener('click', e => {
    const t = e.target.closest('.tab');
    if (!t) return;
    $$('.tab').forEach(x => x.classList.toggle('active', x === t));
    $$('.pane').forEach(p => p.classList.toggle('active', p.dataset.pane === t.dataset.tab));
  });

  optSound.addEventListener('change', () => { settings.sound = optSound.checked; saveSettings(); if (settings.sound) playClick(); });
  optVibe.addEventListener('change', () => { settings.vibe = optVibe.checked; saveSettings(); if (settings.vibe && navigator.vibrate) navigator.vibrate(20); });
  $('#btnCheckUpdate').addEventListener('click', () => checkForUpdate(true));
  $('#btnInstall').addEventListener('click', async () => {
    closeSettings();
    if (await isInstalled()) showOpenInApp(); else showInstallPrompt();
  });

  /* ===================== INSTALACIÓN (PWA) ===================== */
  const isStandalone = () =>
    matchMedia('(display-mode: standalone)').matches ||
    matchMedia('(display-mode: fullscreen)').matches ||
    matchMedia('(display-mode: minimal-ui)').matches ||
    navigator.standalone === true;
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /android/i.test(navigator.userAgent);

  const setInstalled = v => { try { v ? localStorage.setItem(K_INST, '1') : localStorage.removeItem(K_INST); } catch {} };
  const flagInstalled = () => { try { return localStorage.getItem(K_INST) === '1'; } catch { return false; } };

  let deferredPrompt = null;
  let installModal = null;   // ventana "Instala la app"
  let openModal = null;      // ventana "Abrir en la app"

  addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    deferredPrompt = e;
    // Si el navegador ofrece instalar, es que NO está instalada
    setInstalled(false);
    if (openModal) { openModal.close(); openModal = null; showInstallPrompt(); }
  });
  addEventListener('appinstalled', () => {
    setInstalled(true);
    deferredPrompt = null;
    if (installModal) { installModal.close(); installModal = null; }
    toast('✅ App instalada');
    setTimeout(showOpenInApp, 1200);
  });

  // ¿Está instalada? (API del navegador si existe + marca guardada)
  async function isInstalled() {
    try {
      if (navigator.getInstalledRelatedApps) {
        const apps = await navigator.getInstalledRelatedApps();
        if (apps && apps.length) return true;
      }
    } catch {}
    return flagInstalled();
  }

  function showInstallPrompt() {
    if (isStandalone() || installModal || openModal) return;
    installModal = modal({
      icon: '<img src="icons/icon-192.png" alt="">',
      title: 'Instala la app',
      message: 'Funciona <b>100% sin internet</b>, abre al instante y queda en tu pantalla de inicio.',
      extra: '<p class="modal-hint" hidden></p>',
      buttons: [
        {
          label: '📲 Instalar', primary: true,
          onClick: ({ ov }) => {
            if (deferredPrompt) {
              const p = deferredPrompt;
              deferredPrompt = null;
              p.prompt();
              p.userChoice.then(c => {
                if (c.outcome === 'accepted') { if (installModal) installModal.close(); installModal = null; }
              }).catch(() => {});
              return false;
            }
            const hint = $('.modal-hint', ov);
            hint.innerHTML = isIOS
              ? 'En Safari toca <b>Compartir</b> <span style="font-size:1.1em">⬆️</span> y luego <b>“Agregar a pantalla de inicio”</b> ➕'
              : 'Abre el menú <b>⋮</b> del navegador y toca <b>“Instalar aplicación”</b> o <b>“Agregar a pantalla principal”</b>.';
            hint.hidden = false;
            return false;
          },
        },
        { label: 'Omitir', onClick: () => { installModal = null; } },
      ],
    });
  }

  // Ya instalada pero abierta en el navegador → ofrecer abrir la app
  function showOpenInApp() {
    if (isStandalone() || openModal) return;
    if (installModal) { installModal.close(); installModal = null; }
    openModal = modal({
      icon: '<img src="icons/icon-192.png" alt="">',
      title: 'Ya tienes la app instalada',
      message: 'Ábrela en la aplicación: es más rápida y funciona <b>sin internet</b>.',
      extra: '<p class="modal-hint" hidden></p>',
      buttons: [
        { label: '📲 Abrir app', primary: true, onClick: ({ ov }) => { openInApp(ov); return false; } },
        { label: 'Seguir aquí', onClick: () => { openModal = null; } },
      ],
    });
  }

  function openInApp(ov) {
    const hint = $('.modal-hint', ov);
    const showHint = () => {
      hint.innerHTML = isIOS
        ? 'En iPhone toca el ícono <b>Conteo IPUC</b> en tu pantalla de inicio.'
        : isAndroid
          ? 'Si no se abrió: toca el menú <b>⋮</b> y elige <b>“Abrir en la app”</b>, o usa el ícono <b>Conteo IPUC</b> de tu pantalla de inicio.'
          : 'Haz clic en el ícono <b>“Abrir en la aplicación”</b> ⧉ de la barra de direcciones, o ábrela desde tu escritorio / menú inicio.';
      hint.hidden = false;
    };
    if (isIOS) { showHint(); return; }

    const start = new URL('./', location.href);
    let left = false;
    const onHide = () => { if (document.visibilityState === 'hidden') left = true; };
    document.addEventListener('visibilitychange', onHide);

    if (isAndroid) {
      // Android: el enlace se entrega a la app instalada (WebAPK)
      location.href = `intent://${start.host}${start.pathname}#Intent;scheme=${start.protocol.replace(':', '')};action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;end`;
    } else {
      // Escritorio (Chrome/Edge): con launch_handler el enlace se abre en la app
      window.open(start.href, '_blank', 'noopener');
    }
    setTimeout(() => {
      document.removeEventListener('visibilitychange', onHide);
      if (!left) showHint();
      else { if (openModal) openModal.close(); openModal = null; }
    }, 1600);
  }

  /* ===================== SERVICE WORKER / ACTUALIZACIONES ===================== */
  let swReg = null;
  let updateRequested = false;
  let updateWorker = null;
  let updateModal = null;
  const updateToast = $('#updateToast');

  function applyUpdate(btn) {
    if (!updateWorker) return;
    updateRequested = true;
    if (btn) btn.textContent = 'Actualizando…';
    $('#btnUpdateNow').textContent = 'Actualizando…';
    updateWorker.postMessage({ type: 'SKIP_WAITING' });
    setTimeout(() => location.reload(), 4000); // respaldo
  }

  // Ventana de "Nueva versión"
  function showUpdate(worker) {
    if (updateWorker === worker && (updateModal || !updateToast.hidden)) return;
    updateWorker = worker;
    $('#btnUpdateNow').onclick = () => applyUpdate();
    if (updateModal) return;
    updateModal = modal({
      icon: '✨',
      title: 'Nueva versión disponible',
      message: 'Hay mejoras listas. Actualizar toma un segundo y <b>no borra tu conteo</b>.',
      buttons: [
        { label: '🔄 Actualizar', primary: true, onClick: ({ btn }) => { applyUpdate(btn); return false; } },
        { label: 'Después', onClick: () => { updateModal = null; updateToast.hidden = false; } },
      ],
    });
  }

  function watchReg(reg) {
    if (reg.waiting && navigator.serviceWorker.controller) showUpdate(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      if (!w) return;
      w.addEventListener('statechange', () => {
        if (w.state === 'installed' && navigator.serviceWorker.controller) showUpdate(w);
      });
    });
  }

  function checkForUpdate(manual) {
    if (!swReg) { if (manual) toast('Actualizaciones no disponibles aquí'); return; }
    if (!navigator.onLine) { if (manual) toast('📴 Sin internet. Intenta luego.'); return; }
    swReg.update().then(() => {
      if (swReg.waiting && navigator.serviceWorker.controller) { showUpdate(swReg.waiting); return; }
      if (!manual) return;
      if (swReg.installing) toast('⬇️ Descargando nueva versión…');
      else toast('✅ Ya tienes la última versión');
    }).catch(() => { if (manual) toast('No se pudo verificar'); });
  }

  function askVersion() {
    navigator.serviceWorker.ready.then(r => r.active && r.active.postMessage({ type: 'GET_VERSION' }));
  }

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' })
      .then(reg => {
        swReg = reg;
        watchReg(reg);
        askVersion();
        // Verificación en segundo plano: al abrir, cada 5 min, al volver a la app y al recuperar internet
        checkForUpdate(false);
        setInterval(() => checkForUpdate(false), 5 * 60 * 1000);
        document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkForUpdate(false); });
        addEventListener('online', () => checkForUpdate(false));
      })
      .catch(err => console.warn('SW no registrado:', err));

    navigator.serviceWorker.addEventListener('message', e => {
      if (e.data && e.data.type === 'VERSION') $('#appVersion').textContent = e.data.version;
    });
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (updateRequested) location.reload();
      else askVersion();
    });
  }

  /* ===================== INICIO ===================== */
  renderAll();
  applyTheme();
  applyFxSel();
  applyLogo();
  // Bloquea zoom con gestos en iOS
  document.addEventListener('gesturestart', e => e.preventDefault());

  if (isStandalone()) {
    setInstalled(true);   // se abrió como app: queda marcada como instalada
  } else {
    // En el navegador: si ya está instalada → "Abrir en la app"; si no → "Instalar"
    setTimeout(async () => {
      if (await isInstalled()) showOpenInApp();
      else showInstallPrompt();
    }, 400);
  }
})();

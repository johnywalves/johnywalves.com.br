/* Renderização, entrada e telemetria do POC. A lógica vive em sim.js. */
(function () {
  "use strict";
  const Sim = VWSim;
  const S = 40; // px por unidade (campo 32 x 18 u => 1280 x 720)
  const cv = document.getElementById("game");
  let ctx = cv.getContext("2d"); // `let`: os sprites em cache desenham trocando temporariamente o contexto
  const mainCtx = ctx;
  // Escala de texto: no celular o campo 1280x720 é reduzido a ~0,5x, então os rótulos desenhados no mundo ganham tamanho
  // (TXT > 1 só enquanto o mundo é desenhado). O HUD usa transformação própria (HUD_K) e o toque desenha em pixels de tela.
  let TXT = 1;
  { const d = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, "font");
    if (d && d.set) Object.defineProperty(mainCtx, "font", { get() { return d.get.call(this); }, set(v) { d.set.call(this, TXT === 1 ? v : String(v).replace(/(\d+(?:\.\d+)?)px/, (m, n) => (n * TXT).toFixed(1) + "px")); } }); }
  // O campo de jogo tem tamanho lógico fixo (FW x FH, 16:9). O canvas ocupa a janela inteira; o que sobra
  // fora do campo é ÁREA MORTA: só cenário animado (céu, nuvens, paisagem, chão), escurecido e sem nenhum
  // elemento de jogo (unidades, inimigos, balas, zonas, HUD), para ficar claro que ali não é jogável.
  const FW = Sim.W * S, FH = Sim.H * S;
  const view = { x0: 0, y0: 0, x1: FW, y1: FH, k: 1, ox: 0, oy: 0 }; // retângulo visível em coordenadas do campo
  function resize() {
    const dpr = window.devicePixelRatio || 1;
    cv.width = Math.max(2, Math.round(innerWidth * dpr)); cv.height = Math.max(2, Math.round(innerHeight * dpr));
    const k = Math.min(cv.width / FW, cv.height / FH);
    view.k = k; view.ox = (cv.width - FW * k) / 2; view.oy = (cv.height - FH * k) / 2;
    view.x0 = -view.ox / k; view.x1 = (cv.width - view.ox) / k; view.y0 = -view.oy / k; view.y1 = (cv.height - view.oy) / k;
  }
  addEventListener("resize", resize);
  resize();
  const VW_U = () => (view.x1 - view.x0) / S; // largura visível em unidades
  // posição que dá a volta (cenário infinito em qualquer largura): base e deslocamento em u, período em u
  const wrapU = (base, shift, period) => (((base - shift) % period) + period) % period + view.x0 / S - 4;
  const overlay = document.getElementById("overlay");
  const q = new URLSearchParams(location.search);
  const SPEED = Math.max(1, Number(q.get("speed")) || 1); // só para validação automatizada

  // Fase parametrizada por JSON: ?stage=<url do .json> (mesmo formato de Sim.STAGE). Sem o parâmetro, usa a fase padrão.
  let customStage = null;
  window.__vwStageReady = !q.has("stage");
  if (q.has("stage")) fetch(q.get("stage")).then((r) => r.json()).then((j) => { customStage = j; window.__vwStageReady = true; start(); });

  // Ajuste fino por URL, ex.: ?rho=0.5&windowSec=18&auto=smart
  Object.keys(Sim.CFG).forEach((k) => {
    if (q.has(k) && typeof Sim.CFG[k] === "number") Sim.CFG[k] = Number(q.get(k));
  });

  const COLORS = {
    sky1: "#f6d9a3", sky2: "#e9a96b", ground: "#5b4a3a", river: "#6f8794",
    danger: "#ff3d6e", dangerCore: "#fff2c2", mine: "#bdf3ff",
    zone: "#2f8f9d", zoneBad: "#7a7a7a", ink: "#2b2118",
    cerco: "#d1331f", emboscada: "#7a2fb5", apoio: "#c58a12",
  };

  let game, bot, paused = false, acc = 0, last = 0, toasts = [], particles = [], banner = null;
  const keys = {};
  let orderPressed = false, equipPressed = false, giveBackPressed = false;
  let shake = 0, flash = 0, wasWarn = new Set(), lostMarks = [];
  let actx = null;
  function beep(f, d, type, vol) {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = type || "square"; o.frequency.value = f; g.gain.value = vol || 0.06;
      g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + d);
      o.connect(g); g.connect(actx.destination); o.start(); o.stop(actx.currentTime + d);
    } catch (e) {}
  }
  function loseSound() { beep(180, 0.5, "sawtooth", 0.12); setTimeout(() => beep(110, 0.7, "sawtooth", 0.12), 150); }

  function start() {
    const seed = q.has("seed") ? Number(q.get("seed")) : (Math.random() * 1e9) | 0;
    game = Sim.create(seed, { stage: customStage });
    bot = q.has("auto") ? VWBot.makeBot(q.get("auto") === "nearest" ? "nearest" : "smart") : null;
    toasts = []; particles = []; banner = null; paused = false; acc = 0; resetFleet(); shake = 0; flash = 0; wasWarn = new Set(); lostMarks = [];
    overlay.hidden = true;
    document.getElementById("seed").textContent = "seed " + seed;
  }

  addEventListener("keydown", (e) => {
    keys[e.code] = true;
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) e.preventDefault();
    if (e.code === "KeyQ") orderPressed = true;
    if (e.code === "KeyE") equipPressed = true;
    if (e.code === "KeyF") giveBackPressed = true;
    if (e.code === "KeyP" || e.code === "Escape") paused = !paused;
    if (e.code === "KeyH") showHit = !showHit;
    if (e.code === "KeyR") start();
  });
  addEventListener("keyup", (e) => (keys[e.code] = false));
  addEventListener("blur", () => { for (const k in keys) keys[k] = false; paused = true; });

  // ---------- toque (esquema Brawl Stars) ----------
  // Esquerda: joystick flutuante (nasce onde o dedo toca, na metade esquerda). Direita: botão de ataque grande
  // (segurar para atirar) com a Ordem num botão menor ao lado; pausa no canto. Na Oficina, botões Equipar / Devolver.
  const touch = { on: matchMedia("(pointer: coarse)").matches, stick: null, fireId: null, ax: 0, ay: 0, fire: false };
  const tUnit = () => Math.max(34, Math.min(cv.width, cv.height) * 0.11);
  function tLayout() {
    const R = tUnit(), w = cv.width, h = cv.height;
    return {
      R,
      fire: { x: w - 2.1 * R, y: h - 2.1 * R, r: 1.15 * R },
      order: { x: w - 4.3 * R, y: h - 1.5 * R, r: 0.72 * R },
      pause: { x: w - 1.1 * R, y: 1.1 * R, r: 0.5 * R },
      equip: { x: w / 2 - 3.2 * R, y: h - 1.75 * R, w: 3.0 * R, h: 1.4 * R },
      giveBack: { x: w / 2 + 0.2 * R, y: h - 1.75 * R, w: 3.0 * R, h: 1.4 * R },
    };
  }
  const inCircle = (p, c) => Math.hypot(p.x - c.x, p.y - c.y) <= c.r * 1.15;
  const inRect = (p, r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
  const tPos = (e) => { const b = cv.getBoundingClientRect(), k = cv.width / b.width; return { x: (e.clientX - b.left) * k, y: (e.clientY - b.top) * k }; };
  cv.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse") return;
    e.preventDefault(); touch.on = true;
    const p = tPos(e), L = tLayout();
    try { cv.setPointerCapture(e.pointerId); } catch (_) {}
    if (game && game.workshop && game.workshop.wait <= 0 && inRect(p, L.equip)) { equipPressed = true; return; }
    if (game && game.workshop && game.workshop.wait <= 0 && inRect(p, L.giveBack)) { giveBackPressed = true; return; }
    if (inCircle(p, L.pause)) { paused = !paused; return; }
    if (paused) { paused = false; return; }
    if (inCircle(p, L.order)) { orderPressed = true; return; }
    if (inCircle(p, L.fire)) { touch.fireId = e.pointerId; touch.fire = true; return; }
    if (p.x < cv.width * 0.55 && !touch.stick) touch.stick = { id: e.pointerId, ox: p.x, oy: p.y, x: p.x, y: p.y };
  }, { passive: false });
  cv.addEventListener("pointermove", (e) => {
    if (touch.stick && touch.stick.id === e.pointerId) { const p = tPos(e); touch.stick.x = p.x; touch.stick.y = p.y; e.preventDefault(); }
  }, { passive: false });
  const tEnd = (e) => {
    if (touch.stick && touch.stick.id === e.pointerId) { touch.stick = null; touch.ax = touch.ay = 0; }
    if (touch.fireId === e.pointerId) { touch.fireId = null; touch.fire = false; }
  };
  cv.addEventListener("pointerup", tEnd); cv.addEventListener("pointercancel", tEnd);
  function touchAxes() {
    const st = touch.stick;
    if (!st) return;
    const max = tUnit() * 1.2; let dx = (st.x - st.ox) / max, dy = (st.y - st.oy) / max;
    const m = Math.hypot(dx, dy);
    if (m < 0.18) { touch.ax = touch.ay = 0; return; } // zona morta do joystick
    if (m > 1) { dx /= m; dy /= m; }
    touch.ax = dx; touch.ay = dy;
  }
  function drawTouch() {
    if (!touch.on || !game) return;
    const L = tLayout(), R = L.R;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 0.85; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    const circle = (c, fill, stroke, label, size) => {
      ctx.fillStyle = fill; ctx.strokeStyle = stroke; ctx.lineWidth = Math.max(2, R * 0.07);
      ctx.beginPath(); ctx.arc(c.x, c.y, c.r, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#fff"; ctx.font = `bold ${size}px system-ui`; ctx.fillText(label, c.x, c.y);
    };
    circle(L.fire, touch.fire ? "rgba(214,90,50,.95)" : "rgba(214,90,50,.7)", "rgba(255,235,200,.9)", "ATIRAR", R * 0.38);
    circle(L.order, game.player.orders > 0 ? "rgba(208,154,42,.85)" : "rgba(90,80,70,.7)", "rgba(255,235,200,.9)", "ORDEM", R * 0.25);
    circle(L.pause, "rgba(40,30,22,.6)", "rgba(255,235,200,.8)", paused ? "▶" : "❚❚", R * 0.4);
    // joystick: base onde o dedo tocou + manche
    const st = touch.stick;
    const bx = st ? st.ox : R * 2.0, by = st ? st.oy : cv.height - R * 2.0;
    ctx.fillStyle = "rgba(255,255,255,.14)"; ctx.strokeStyle = "rgba(255,235,200,.55)"; ctx.lineWidth = Math.max(2, R * 0.06);
    ctx.beginPath(); ctx.arc(bx, by, R * 1.2, 0, 7); ctx.fill(); ctx.stroke();
    let kx = bx, ky = by;
    if (st) { const dx = st.x - st.ox, dy = st.y - st.oy, m = Math.hypot(dx, dy), k = m > R * 1.2 ? R * 1.2 / m : 1; kx = bx + dx * k; ky = by + dy * k; }
    ctx.fillStyle = "rgba(255,244,220,.75)"; ctx.beginPath(); ctx.arc(kx, ky, R * 0.55, 0, 7); ctx.fill();
    if (game.workshop && game.workshop.wait <= 0) {
      const btn = (r, fill, label) => {
        ctx.fillStyle = fill; ctx.fillRect(r.x, r.y, r.w, r.h); ctx.strokeStyle = "rgba(255,235,200,.9)"; ctx.lineWidth = 3; ctx.strokeRect(r.x, r.y, r.w, r.h);
        ctx.fillStyle = "#fff"; ctx.font = `bold ${R * 0.46}px system-ui`; ctx.fillText(label, r.x + r.w / 2, r.y + r.h / 2);
      };
      btn(L.equip, "rgba(43,106,58,.92)", "EQUIPAR"); btn(L.giveBack, "rgba(165,57,31,.92)", "DEVOLVER");
    }
    if (cv.height > cv.width * 1.05) { // retrato: o campo é largo
      ctx.fillStyle = "rgba(20,14,8,.78)"; ctx.fillRect(0, 0, cv.width, R * 1.4);
      ctx.fillStyle = "#ffe08a"; ctx.font = `bold ${R * 0.42}px system-ui`; ctx.fillText("Gire o aparelho (paisagem) · ⛶ para tela cheia", cv.width / 2, R * 0.7);
    }
    ctx.restore();
  }

  // ---------- tela cheia + paisagem (celular) ----------
  // O campo é 16:9, então o jogo roda na horizontal: o botão entra em tela cheia e tenta travar a orientação em paisagem.
  // iPhone (Safari) não tem a Fullscreen API em páginas: lá o botão avisa para usar "Adicionar à Tela de Início".
  const fsBtn = document.getElementById("fs");
  const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
  async function toggleFullscreen() {
    const de = document.documentElement;
    try {
      if (fsEl()) {
        (document.exitFullscreen || document.webkitExitFullscreen).call(document);
        if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock();
        return;
      }
      const req = de.requestFullscreen || de.webkitRequestFullscreen;
      if (!req) { toasts.push({ text: "Tela cheia indisponível aqui: use Compartilhar › Adicionar à Tela de Início", t: 5 }); return; }
      await req.call(de);
      if (screen.orientation && screen.orientation.lock) await screen.orientation.lock("landscape").catch(() => {});
    } catch (_) {}
  }
  if (fsBtn) {
    fsBtn.addEventListener("click", toggleFullscreen);
    const sync = () => { fsBtn.textContent = fsEl() ? "✕" : "⛶"; fsBtn.setAttribute("aria-label", fsEl() ? "Sair da tela cheia" : "Tela cheia"); setTimeout(resize, 100); };
    document.addEventListener("fullscreenchange", sync); document.addEventListener("webkitfullscreenchange", sync);
  }
  addEventListener("orientationchange", () => setTimeout(resize, 150));

  function readInput() {
    if (bot && !keys.KeyM) { // piloto automático; escolhas da Oficina continuam manuais
      const b = bot(game); b.equip = equipPressed; b.giveBack = giveBackPressed; equipPressed = giveBackPressed = false; return b;
    }
    const ax = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0);
    const ay = (keys.ArrowDown || keys.KeyS ? 1 : 0) - (keys.ArrowUp || keys.KeyW ? 1 : 0);
    touchAxes();
    const inp = { ax: ax || touch.ax, ay: ay || touch.ay, fire: !!(keys.Space || keys.KeyJ || keys.KeyZ || touch.fire), order: orderPressed, equip: equipPressed, giveBack: giveBackPressed };
    orderPressed = equipPressed = giveBackPressed = false;
    return inp;
  }

  const TEXT = {
    request: (e) => null,
    reunited: (e) => `${e.unit.def.label} reunido`,
    lost: (e) => `${e.unit.def.label} perdido`,
    layerLost: (e) => `Dirigível derrubado (${e.why})`,
    ringClosed: (e) => e.text + (e.phiLoss > 0 ? ` · comboio −${Math.round(e.phiLoss / (game.totalW || 1) * 100)}%` : ""),
    supBroken: () => "Anel quebrado",
    cableCut: () => "Cabos cortados: anel atrasado",
    armorHit: (e) => e.armor > 0 ? `Resistência do avião −1 (restam ${e.armor})` : "Avião no limite: o próximo golpe derruba uma escolta",
    order: () => "Ordem: Salva de Cobertura",
    absorbed: () => "Arnês Alado absorveu o golpe",
    workshopClose: (e) => (e.choice === "return" ? `${e.item.label} devolvido: +${Sim.CFG.workshopReturnBonus} de Nota` : `${e.item.label} equipado${e.choice === "timeout" ? " (sem escolha)" : ""}`),
  };

  function handleEvents() {
    for (const e of game.events) {
      if (e.type === "joined") addExtra(e.unit);
      if (e.type === "suppRetarget") { toasts.push({ text: "Emboscada arma novo anel em outro dirigível", t: 3.5 }); beep(300, 0.2, "sawtooth", 0.05); }
      if (e.type === "order") orderFx = { x: e.x, y: e.y, r: e.r, t: 0.4 };
      if (e.type === "lost") {
        const u = e.unit;
        burst(u.x, u.y, "#e33", 40); burst(u.x, u.y, "#222", 30);
        shake = 0.7 + u.def.w * 0.15; flash = 0.9; loseSound();
        lostMarks.push({ t: 8, x: Math.max(1.5, Math.min(Sim.W - 1.5, u.x)), y: u.y, label: u.def.label, w: u.def.w });
        banner = { text: `${u.def.label} PERDIDO`, kind: "loss", t: 2.6 };
        toasts.push({ text: e.rescued ? `${u.def.label} resgatado, mas derrubado pelo Cerco` : `${u.def.label} perdido: φ máx ${Math.round((1 - game.lostW / game.totalW) * 100)}%`, t: 5, kind: "lost" });
      }
      if (e.type === "ringClosed" && e.s.kind === "emboscada" && e.allyId) { const ix = extras.findIndex((x) => x.id === e.allyId); if (ix >= 0 && !extras[ix].fall) { const ex = extras[ix]; startFall(ex, ex.x + Math.sin(game.tick / 60 * 0.3 + ex.ph) * 0.7, ex.y); } }
      if (e.type === "dangerBonus") { toasts.push({ text: "+1 s no relógio", t: 1.6, kind: "ok" }); beep(880, 0.08, "sine", 0.05); burst(e.unit.x, e.unit.y - 1, "#ffd24a", 8); }
      if (e.type === "workshopIncoming") { banner = { text: "Oficina de Campo chegando", kind: "gear", t: 2.4, color: GEAR_VIS[e.ws.item.id].color }; beep(520, 0.15, "triangle", 0.05); }
      if (e.type === "workshopOpen") { beep(660, 0.1, "triangle", 0.06); setTimeout(() => beep(880, 0.14, "triangle", 0.06), 100); }
      if (e.type === "workshopClose" && e.choice !== "return") {
        const v = GEAR_VIS[e.item.id], p = game.player;
        burst(p.x, p.y, v.color, 40); burst(p.x, p.y, "#fff", 16); shake = Math.max(shake, 0.25);
        banner = { text: `${v.name} EQUIPADO`, sub: e.item.strong, kind: "gear", t: 2.8, color: v.color };
        gearFly = { id: e.item.id, t: 0, x0: FW / 2, y0: FH - 140 }; gearRing = { t: 0, color: v.color };
        [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => beep(f, 0.14, "triangle", 0.07), i * 70));
      }
      if (e.type === "workshopClose" && e.choice === "return") { banner = { text: "ITEM DEVOLVIDO", sub: `+${Sim.CFG.workshopReturnBonus} de Nota`, kind: "gear", t: 2.2, color: "#e8b04a" }; beep(440, 0.2, "sine", 0.06); }
      if (e.type === "absorbed") { const p = game.player; burst(p.x, p.y, "#35c8ff", 26); gearRing = { t: 0, color: "#35c8ff" }; beep(900, 0.12, "sine", 0.07); }
      if (e.type === "diveWarn") beep(1100, 0.15, "triangle", 0.05);
      if (e.type === "segment") banner = { text: e.seg.name, kind: e.seg.kind, t: 2.6 };
      if (e.type === "hit") burst(e.x, e.y, e.shield ? "#9aa" : "#fff", 3);
      if (e.type === "raiderDown") burst(e.x, e.y, "#444", 14);
      if (e.type === "convoyHit") { burst(Sim.CONVOY.x + 1, Sim.CONVOY.y, "#ff9a2a", 14); burst(Sim.CONVOY.x + 1, Sim.CONVOY.y, "#444", 8); }
      if (e.type === "supBroken") burst(e.s.x, e.s.y, "#f90", 18);
      if (e.type === "fall") { burst(game.player.x, game.player.y, "#f93", 22); shake = Math.max(shake, 0.35); beep(240, 0.25, "sawtooth", 0.1); }
      const fn = TEXT[e.type];
      const msg = fn && fn(e);
      if (msg) toasts.push({ text: msg, t: 3, kind: e.type });
    }
    if (toasts.length > 5) toasts.splice(0, toasts.length - 5);
  }
  let gearRing = null;
  // Hitboxes (tecla H; ligadas por padrão): o que realmente machuca e o que pode ser atingido.
  //  - ciano: caixa de dano do biplano (um ponto pequeno no centro; bala só fere se encostar nela)
  //  - vermelho tracejado: caixa dos inimigos (tiro do jogador acerta se entrar no retângulo)
  //  - vermelho cheio: bala inimiga com o raio real; círculo do mergulhador = contato
  let showHit = q.get("hitbox") !== "0";
  function drawHitboxes() {
    if (!showHit) return;
    const W_ = game.world, p = game.player;
    ctx.save(); ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 4]); ctx.strokeStyle = "rgba(255,70,90,.95)"; ctx.fillStyle = "rgba(255,70,90,.10)";
    W_.each(["enemy", "body", "pos"], (id, e, b, pos) => {
      ctx.fillRect(px(pos.x - b.rx), px(pos.y - b.ry), px(b.rx * 2), px(b.ry * 2)); ctx.strokeRect(px(pos.x - b.rx), px(pos.y - b.ry), px(b.rx * 2), px(b.ry * 2));
    });
    ctx.setLineDash([]);
    W_.each(["diver", "pos"], (id, d, pos) => { if (d.state === "dive") { ctx.beginPath(); ctx.arc(px(pos.x), px(pos.y), px(0.75), 0, 7); ctx.stroke(); } });
    ctx.fillStyle = "rgba(255,70,90,.35)";
    W_.each(["bullet", "pos"], (id, b, pos) => { ctx.beginPath(); ctx.arc(px(pos.x), px(pos.y), px(0.18), 0, 7); ctx.fill(); ctx.stroke(); });
    const R = px(Sim.CFG.playerRadius + 0.18); // bala (0,18) + biplano (0,15): distância de contato
    ctx.strokeStyle = "#35e0ff"; ctx.fillStyle = "rgba(53,224,255,.25)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(px(p.x), px(p.y), R, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#fff"; ctx.strokeStyle = "#0b5f80"; ctx.beginPath(); ctx.arc(px(p.x), px(p.y), px(Sim.CFG.playerRadius) * 0.6, 0, 7); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  let orderFx = null; // onda da Ordem [Q]: mostra o raio real do efeito
  function burst(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28, v = 1 + Math.random() * 4;
      particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0.5 + Math.random() * 0.4, color });
    }
  }

  // ---------- desenho ----------
  function px(v) { return v * S; }

  // Paisagem em camadas com paralaxe: quanto mais longe, mais lenta, menor, mais azulada/enevoada. Tudo opaco.
  const HAZE = "#f0c58b";
  const LAND = [
    // montanhas distantes -> campos próximos: [velocidade, base y (u), altura (u), cor, passo da onda, fase]
    { kind: "mtn", sp: 0.05, base: 13.2, h: 5.2, col: "#9aa7c0", w: 11, ph: 0.3, r: 0.2 },
    { kind: "mtn", sp: 0.10, base: 13.4, h: 4.0, col: "#7f8fae", w: 8, ph: 1.7, r: 0.3 },
    { kind: "mtn", sp: 0.18, base: 13.6, h: 2.8, col: "#697d93", w: 6, ph: 3.1, r: 1 },
    { kind: "hill", sp: 0.30, base: 13.9, h: 1.5, col: "#6d8a58", w: 9, ph: 0.9, r: 1 },
    { kind: "field", sp: 0.5, base: 14.0, h: 1.2, col: "#8a9a48", w: 5, ph: 2.2, r: 1 },
  ];
  const LAND_SOFT = [20, 15, 10, 6, 3]; // px de halo por camada: a mais próxima já tem desfoque leve e cresce com a profundidade
  function drawLand(t, scroll) {
    const dist = t * scroll, hMax = px(Sim.GROUND_Y);
    const layer = (L, li, soft) => {
      const off = dist * L.sp;
      const hz = 0.15 + (LAND.length - 1 - li) * 0.13; // mais longe = mais névoa (a mais próxima ainda tem 15%)
      const col = mixHex(L.col, HAZE, hz);
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.moveTo(view.x0, hMax);
      for (let X = Math.floor(view.x0 / 8) * 8; X <= view.x1; X += 8) {
        const u = X / 40 + off; // posição no mundo (u)
        let y;
        if (L.kind === "mtn") {
          // picos: soma de senos com triângulo para cumes pontudos
          const tri = Math.abs(((u / L.w + L.ph) % 1) * 2 - 1);
          y = L.base - L.h * (0.35 + 0.65 * (1 - tri)) * (0.75 + 0.25 * Math.sin(u / (L.w * 2.3) + L.ph * 2));
        } else if (L.kind === "hill") {
          y = L.base - L.h * (0.55 + 0.45 * Math.sin(u / L.w + L.ph)) * (0.8 + 0.2 * Math.sin(u / (L.w * 0.4)));
        } else y = L.base - L.h * 0.25;
        ctx.lineTo(X, px(y));
      }
      ctx.lineTo(view.x1, hMax); ctx.closePath(); ctx.fill();
      if (soft) { // halo: 1 traço largo e translúcido na cor da névoa
        ctx.save(); ctx.strokeStyle = mixHex(L.col, HAZE, 0.75); ctx.lineJoin = "round";
        ctx.globalAlpha = 0.3; ctx.lineWidth = soft; ctx.stroke();
        ctx.restore();
      }
      if (L.kind === "mtn") { // neve nos picos mais altos e sombra de encosta
        ctx.fillStyle = mixHex("#ffffff", HAZE, Math.min(0.85, hz + 0.25));
        for (let X = Math.floor(view.x0 / 8) * 8; X <= view.x1; X += 8) {
          const u = X / 40 + off, tri = Math.abs(((u / L.w + L.ph) % 1) * 2 - 1);
          if (1 - tri > 0.92) { const y = L.base - L.h * (0.35 + 0.65 * (1 - tri)) * (0.75 + 0.25 * Math.sin(u / (L.w * 2.3) + L.ph * 2)); ctx.fillRect(X - 3, px(y), 7, 5); }
        }
      }
    };
    // Desfoque por distância: a silhueta das camadas longe ganha um halo de névoa (traços largos e translúcidos
    // sobre a crista); a camada mais próxima fica nítida. Barato: sem canvas extra nem reamostragem por quadro.
    LAND.forEach((L, li) => layer(L, li, LAND_SOFT[li]));
    // névoa do horizonte: o fundo perde visibilidade quanto mais longe (mais forte na base distante)
    const hg = ctx.createLinearGradient(0, px(Sim.GROUND_Y - 6), 0, hMax);
    hg.addColorStop(0, "rgba(240,197,139,0)"); hg.addColorStop(1, "rgba(240,197,139,.35)");
    ctx.fillStyle = hg; ctx.fillRect(view.x0, px(Sim.GROUND_Y - 6), view.x1 - view.x0, px(6));
    // campos: faixas de cultivo em perspectiva, com tons alternados que correm com o scroll
    const fy = px(Sim.GROUND_Y - 1.1), fh = px(1.1), fo = dist * 0.5;
    for (let i = Math.floor(view.x0 / 104) - 2; i < Math.ceil(view.x1 / 104) + 2; i++) {
      const x = ((i * 2.6 - (fo % 2.6)) * 40);
      ctx.fillStyle = mixHex(i % 3 === 0 ? "#b5a24a" : i % 3 === 1 ? "#7f9a45" : "#a8b45a", HAZE, 0.15);
      ctx.beginPath(); ctx.moveTo(x + 24, fy); ctx.lineTo(x + 100, fy); ctx.lineTo(x + 130, fy + fh); ctx.lineTo(x, fy + fh); ctx.closePath(); ctx.fill();
    }
  }
  // Nuvens: várias camadas com paralaxe. Quanto mais longe: menor, mais lenta, mais enevoada (cor do horizonte)
  // e com menos contraste entre topo e base. A camada "xfar" (muito longe) fica baixa, atrás das montanhas.
  // Todas ficam atrás dos dirigíveis (desenhadas antes de drawFleet); as demais ficam acima da frota (y < 3 u).
  const CLOUD_LAYERS = [
    { id: "xfar", n: 9, sp: 0.025, k: 0.3, y0: 8.3, ys: 3.2, haze: 0.78, top: "#fff4e0", base: "#e8cfae", flat: 0.35 },
    { id: "far", n: 8, sp: 0.07, k: 0.55, y0: 0.5, ys: 1.1, haze: 0.5, top: "#fff4e0", base: "#e6d0b4", flat: 0.45 },
    { id: "mid", n: 6, sp: 0.18, k: 0.8, y0: 0.9, ys: 1.1, haze: 0.3, top: "#ffffff", base: "#dcd2cc", flat: 0.55 },
    { id: "near", n: 5, sp: 0.38, k: 1.15, y0: 1.0, ys: 0.9, haze: 0.12, top: "#ffffff", base: "#cfc6c8", flat: 0.65 },
  ];
  // tufos de uma nuvem: [dx, dy, rx, ry] (em múltiplos de k); variam por índice, sem aleatório por quadro
  function cloudPuffs(i) {
    const n = 4 + (i % 3), out = [];
    for (let j = 0; j < n; j++) {
      const f = j / (n - 1), mid = 1 - Math.abs(f - 0.5) * 2; // tufos do meio maiores
      out.push([(f - 0.5) * (3.6 + (i % 2) * 0.8), -0.12 * mid * (1 + ((i + j) % 2) * 0.5), 0.75 + mid * 0.7 + ((i * 7 + j * 3) % 3) * 0.12, 0.42 + mid * 0.5]);
    }
    return out;
  }
  function drawCloud(x, y, L, i) {
    const k = L.k, puffs = cloudPuffs(i);
    const top = mixHex(L.top, HAZE, L.haze), base = mixHex(L.base, HAZE, Math.min(0.9, L.haze + 0.1));
    const g = ctx.createLinearGradient(0, px(y - 0.8 * k), 0, px(y + 0.45 * k));
    g.addColorStop(0, top); g.addColorStop(0.55, top); g.addColorStop(1, base); // base mais escura: dá volume
    ctx.fillStyle = g;
    ctx.beginPath();
    for (const [dx, dy, rx, ry] of puffs) { const cx = px(x + dx * k), cy = px(y + dy * k - ry * k * 0.2); ctx.moveTo(cx + px(rx * k), cy); ctx.ellipse(cx, cy, px(rx * k), px(ry * k), 0, 0, 7); }
    ctx.moveTo(px(x) + px(2.0 * k), px(y + 0.1 * k)); ctx.ellipse(px(x), px(y + 0.1 * k), px(2.0 * k), px(L.flat * 0.5 * k), 0, 0, 7); // base chata
    ctx.fill();
  }
  const CLOUD_BLUR = { xfar: 3, far: 2, mid: 1.2, near: 0.5 }; // px de desfoque por camada de nuvens
  function drawClouds(t, scroll, id) {
    const L = CLOUD_LAYERS.find((c) => c.id === id);
    for (let i = 0; i < L.n; i++) {
      const period = Math.max(40, VW_U() + 8);
      const x = wrapU(i * (period / L.n), t * scroll * L.sp * (1 + (i % 3) * 0.2), period);
      const y = L.y0 + ((i * 3.7) % 1) * L.ys;
      const kk = L.k * (0.85 + ((i * 5) % 4) * 0.1), LL = { ...L, k: kk };
      const spr = sprite(`c|${id}|${kk.toFixed(2)}|${i}`, px(8 * kk), px(3.2 * kk), () => drawCloud(0, 0, LL, i), CLOUD_BLUR[id]); // nuvem em cache e desfocada pela camada
      ctx.save(); ctx.translate(px(x), px(y)); putSprite(spr); ctx.restore();
    }
  }
  function drawSky(t, scroll) {
    const g = ctx.createLinearGradient(0, view.y0, 0, px(Sim.GROUND_Y));
    const pr = Math.min(1, Sim.progress(game)); // a fase vai da tarde ao entardecer: céu e sol mudam
    g.addColorStop(0, mixHex(COLORS.sky1, "#e8a98a", pr * 0.7)); g.addColorStop(1, mixHex(COLORS.sky2, "#c9647c", pr * 0.55));
    ctx.fillStyle = g; ctx.fillRect(view.x0, view.y0, view.x1 - view.x0, px(Sim.GROUND_Y) - view.y0);
    { // sol: desce devagar e avermelha com o progresso
      const sx = FW * 0.72, sy = px(2.2 + pr * 8.5), sr = px(1.5 + pr * 0.5);
      const sg = ctx.createRadialGradient(sx, sy, sr * 0.3, sx, sy, sr * 4);
      sg.addColorStop(0, `rgba(255,${240 - pr * 90 | 0},${200 - pr * 110 | 0},.55)`); sg.addColorStop(1, "rgba(255,220,170,0)");
      ctx.fillStyle = sg; ctx.fillRect(sx - sr * 4, sy - sr * 4, sr * 8, sr * 8);
      ctx.fillStyle = mixHex("#fff6d8", "#ff9a5a", pr); ctx.beginPath(); ctx.arc(sx, sy, sr, 0, 7); ctx.fill();
    }
    drawClouds(t, scroll, "xfar"); drawClouds(t, scroll, "far"); drawClouds(t, scroll, "mid"); // atrás da paisagem
    drawLand(t, scroll);
    drawProps(t, scroll);
    drawClouds(t, scroll, "near");
  }
  // Marcos da paisagem no horizonte: moinho, torre, vila, pinheiral, ruína, silo. O tipo varia por tile (hash),
  // então o cenário nunca repete em sequência; correm com o scroll junto do campo.
  const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  function drawProps(t, scroll) {
    const dist = t * scroll * 0.5, TILE = 9, base = px(Sim.GROUND_Y) + 1;
    const i0 = Math.floor((view.x0 / S + dist) / TILE) - 2, i1 = Math.ceil((view.x1 / S + dist) / TILE) + 2;
    const hz = (c) => mixHex(c, HAZE, 0.2);
    for (let i = i0; i <= i1; i++) {
      const kind = Math.floor(hash(i) * 20), ox = (hash(i + 0.5) * 0.6 + 0.2) * TILE, x = px(i * TILE + ox - dist);
      ctx.save(); ctx.translate(x, base); ctx.lineWidth = 1.5; ctx.strokeStyle = hz("#3a2f25");
      if (kind === 0) { // torre de vigia
        ctx.fillStyle = hz("#a89880"); ctx.fillRect(-px(0.4), -px(2.6), px(0.8), px(2.6)); ctx.strokeRect(-px(0.4), -px(2.6), px(0.8), px(2.6));
        ctx.fillRect(-px(0.55), -px(3.0), px(1.1), px(0.45)); ctx.strokeRect(-px(0.55), -px(3.0), px(1.1), px(0.45));
        for (let c = 0; c < 3; c++) ctx.fillRect(-px(0.55) + c * px(0.42), -px(3.25), px(0.26), px(0.25));
        ctx.fillStyle = hz("#2b2118"); ctx.fillRect(-px(0.1), -px(1.2), px(0.2), px(0.4));
      } else if (kind < 4) { // vila: casas de telhado inclinado, chaminé
        for (let h = 0; h < 3; h++) {
          const hx = (h - 1) * px(1.0) + (h === 1 ? 0 : (h - 1) * px(0.1)), hh = px(0.6 + (h % 2) * 0.25);
          ctx.fillStyle = hz(h === 1 ? "#d9bf90" : "#c9a97c"); ctx.fillRect(hx - px(0.38), -hh, px(0.76), hh); ctx.strokeRect(hx - px(0.38), -hh, px(0.76), hh);
          ctx.fillStyle = hz(["#a9402f", "#7a5a3a", "#8a4a3a"][h]); ctx.beginPath(); ctx.moveTo(hx - px(0.5), -hh); ctx.lineTo(hx, -hh - px(0.45)); ctx.lineTo(hx + px(0.5), -hh); ctx.closePath(); ctx.fill(); ctx.stroke();
        }
        if (kind === 3) { ctx.strokeStyle = hz("#d8cdbd"); ctx.lineWidth = 3; ctx.globalAlpha = 0.6; ctx.beginPath(); ctx.moveTo(px(0.4), -px(1.4)); ctx.bezierCurveTo(px(0.2), -px(1.9), px(0.7), -px(2.2), px(0.4 + Math.sin(t) * 0.2), -px(2.8)); ctx.stroke(); } // fumaça
      } else if (kind < 6) { // pinheiral
        for (let p = 0; p < 6; p++) {
          const pxX = (p - 2.5) * px(0.55), ph = px(1.0 + hash(i * 7 + p) * 0.9);
          ctx.fillStyle = hz(p % 2 ? "#3f6a45" : "#4f7a4a");
          ctx.beginPath(); ctx.moveTo(pxX - px(0.35), 0); ctx.lineTo(pxX, -ph); ctx.lineTo(pxX + px(0.35), 0); ctx.closePath(); ctx.fill();
        }
      } else if (kind === 6) { // ruína: arco e colunas
        ctx.fillStyle = hz("#b8a98e"); ctx.fillRect(-px(0.9), -px(1.3), px(0.35), px(1.3)); ctx.fillRect(px(0.55), -px(0.9), px(0.35), px(0.9));
        ctx.beginPath(); ctx.arc(0, -px(0.9), px(0.7), Math.PI, 0); ctx.lineTo(px(0.55), -px(0.9)); ctx.arc(0, -px(0.9), px(0.35), 0, Math.PI, true); ctx.fill(); ctx.stroke();
      } else if (kind === 7) { // silo e celeiro (raro: 1 tile em 20); kinds 8 a 19 ficam vazios
        ctx.fillStyle = hz("#c8c4b8"); ctx.fillRect(-px(0.9), -px(1.5), px(0.6), px(1.5)); ctx.strokeRect(-px(0.9), -px(1.5), px(0.6), px(1.5));
        ctx.beginPath(); ctx.arc(-px(0.6), -px(1.5), px(0.3), Math.PI, 0); ctx.fill(); ctx.stroke();
        ctx.fillStyle = hz("#a9402f"); ctx.fillRect(-px(0.1), -px(0.8), px(1.1), px(0.8)); ctx.strokeRect(-px(0.1), -px(0.8), px(1.1), px(0.8));
        ctx.beginPath(); ctx.moveTo(-px(0.2), -px(0.8)); ctx.lineTo(px(0.45), -px(1.3)); ctx.lineTo(px(1.1), -px(0.8)); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      ctx.restore();
    }
  }
  function drawGround(t, scroll) {
    // terreno base
    const gx = view.x0, gw = view.x1 - view.x0;
    ctx.fillStyle = COLORS.ground; ctx.fillRect(gx, px(Sim.GROUND_Y), gw, view.y1 - px(Sim.GROUND_Y));
    ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.fillRect(gx, px(Sim.GROUND_Y), gw, 3);
    // linha 0 (fundo): estrada com faixa tracejada que corre com o scroll
    const r0 = Sim.LANE_Y[0];
    ctx.fillStyle = "#3d3a38"; ctx.fillRect(gx, px(r0 - 0.55), gw, px(1.1));
    ctx.fillStyle = "#d9cfa8";
    const pr = Math.max(36, VW_U() + 4);
    for (let i = 0; i < Math.ceil(pr / 2.6); i++) {
      const x = wrapU(i * 2.6, t * scroll * 1.2, Math.ceil(pr / 2.6) * 2.6) + 2;
      ctx.fillRect(px(x), px(r0 - 0.04), px(1), px(0.08));
    }
    // linha 2 (frente, mais perto da câmera): linha férrea com dormentes que correm com o scroll
    const r1 = Sim.LANE_Y[1];
    ctx.fillStyle = "#6b5a46"; ctx.fillRect(gx, px(r1 - 0.6), gw, px(1.2));
    ctx.fillStyle = "#3a2e22";
    for (let i = 0; i < Math.ceil(pr / 0.9); i++) {
      const x = wrapU(i * 0.9, t * scroll * 1.6, Math.ceil(pr / 0.9) * 0.9) + 2;
      ctx.fillRect(px(x), px(r1 - 0.55), px(0.22), px(1.1));
    }
    ctx.fillStyle = "#c9ccd1"; ctx.fillRect(gx, px(r1 - 0.28), gw, 3); ctx.fillRect(gx, px(r1 + 0.28), gw, 3);
    ctx.fillStyle = "rgba(255,255,255,.5)"; ctx.font = "bold 10px system-ui"; ctx.textAlign = "left";
    ctx.fillText("LINHA 1 · ESTRADA", 6, px(r0) + 4); ctx.fillText("LINHA 2 · FERROVIA", 6, px(r1) + 4);
  }

  // Comboio em SEGUNDO PLANO: frota de dirigíveis em profundidades diferentes.
  // depth 0 = longe (pequeno, enevoado, lento) .. 1 = perto do plano de jogo (grande, nítido).
  // Vida do comboio = quantidade de dirigíveis: 1 slot por camada de Guarnição (CFG.layers).
  // Golpe no comboio derruba um dirigível; Equipe de reparo faz um reaparecer.
  // Comboio junto e mais denso à esquerda (perto do comando), diluindo para a direita
  const SLOTS = [
    { depth: 0.75, x: 6.0, y: 4.6, len: 4.2 }, { depth: 0.5, x: 8.4, y: 6.8, len: 3.6 },
    { depth: 0.35, x: 10.6, y: 3.2, len: 3.3 }, { depth: 0.6, x: 13.8, y: 5.4, len: 3.6 },
    { depth: 0.25, x: 19.0, y: 3.8, len: 3.0 },
  ];
  // posição de repouso de um reunido: distribuição concentrada à esquerda (cauda para a direita)
  const restX = (id) => 3.4 + 20 * Math.pow(((id * 0.6180339) % 1), 2.2);
  const restY = (id) => 3.4 + 5.1 * (((id * 0.7548777) % 1));

  // Escala: um dirigível de carga tem 12x a largura de um avião na mesma profundidade (BLIMP_PLANE_RATIO)
  const BLIMP_PLANE_RATIO = 12;
  const BLIMP_LEN = (d) => (3 + d * 8) * 0.8; // comprimento (u) de um dirigível médio na profundidade d
  const PLANE_LEN = (d) => BLIMP_LEN(d) / BLIMP_PLANE_RATIO;
  SLOTS.forEach((sl) => { sl.len = BLIMP_LEN(sl.depth); });
  const FLEET_ALPHA = 1; // opaco: a distância vem do tamanho, da névoa e da paralaxe, não da transparência
  let fleet = [];
  let extras = []; // unidades reunidas que voltam como dirigíveis extras no fundo
  function resetFleet() {
    extras = [];
    fleet = SLOTS.map((sl) => ({ sl, alive: true, falling: false, alpha: 1, fy: 0, vy: 0, rot: 0, fx: 0 }));
  }
  function addExtra(u) {
    const id = u.id;
    extras.push({
      id, fromRight: u.def.entry === "left", x: u.def.entry === "left" ? Sim.W + 4 + ((id * 1.7) % 3) : -4 - ((id * 1.7) % 3), tx: restX(id), y: restY(id), depth: 0.2 + ((id * 0.37) % 0.5),
      len: BLIMP_LEN(0.2 + ((id * 0.37) % 0.5)) * (0.7 + 0.1 * Math.min(3, u.def.w)), tint: u.def.res === "S" ? "#e3d3a8" : u.def.res === "P" ? "#d5e0ea" : "#dcd5e6",
      stripe: u.def.res === "S" ? "#a9742c" : u.def.res === "P" ? "#3b6ea5" : "#6a5aa0", ph: id * 1.7, a: 0,
    });
  }
  // Dirigível atingido: pega fogo, inclina o nariz para baixo, cai acelerando à deriva e explode ao tocar o chão.
  function startFall(o, x, y) { o.fall = { vy: 0.4, rot: 0, vx: -0.9, t: 0, x, y }; burst(x, y, "#ff9a2a", 18); burst(x, y, "#444", 10); beep(150, 0.2, "sawtooth", 0.07); }
  function emitFire(x, y, len, dt) {
    const n = Math.max(1, Math.round(dt * 90 * (len / 4)));
    for (let i = 0; i < n; i++) {
      const hot = Math.random() < 0.5;
      particles.push({ x: x + (Math.random() - 0.5) * len * 0.7, y: y + (Math.random() - 0.5) * 0.4, vx: -0.6 + (Math.random() - 0.5), vy: -1.2 - Math.random() * 1.6, t: 0.35 + Math.random() * 0.3, color: hot ? "#ffd24a" : "#ff6a1a", s: 7 + Math.random() * 6 });
    }
    if (Math.random() < dt * 40) particles.push({ x: x + (Math.random() - 0.5) * len * 0.5, y, vx: -1.4, vy: -0.6, t: 1.1, color: "#3a3532", s: 10 + Math.random() * 6 });
  }
  function stepFall(o, x, y, len, dt) { // devolve true quando bateu no chão
    const f = o.fall;
    f.t += dt; f.vy += 4.5 * dt; f.y += f.vy * dt; f.x += f.vx * dt;
    f.rot = Math.min(0.9, f.rot + 0.55 * dt); // nariz para baixo
    emitFire(f.x, f.y, len, dt);
    if (f.y > Sim.GROUND_Y - 0.4) {
      burst(f.x, f.y, "#ffd24a", 28); burst(f.x, f.y, "#ff6a1a", 28); burst(f.x, f.y, "#333", 22);
      shake = Math.max(shake, 0.55); beep(90, 0.35, "sawtooth", 0.1);
      return true;
    }
    return false;
  }
  function updateFleet(dt) {
    for (const e of extras) {
      if (e.fall) { if (stepFall(e, e.x, e.y, e.len, dt)) e.gone = true; continue; }
      // novos dirigíveis entram pela esquerda e vão para a direita, desacelerando ao chegar à posição
      // quem entrou pela esquerda sai pela direita e volta ao comboio por lá (e o inverso)
      const dx = e.tx - e.x, step = Math.min(6, Math.max(0.6, Math.abs(dx) * 0.5)) * dt;
      e.x += Math.sign(dx) * Math.min(Math.abs(dx), step);
      e.a = 1; // opaco desde a entrada
    }
    extras = extras.filter((e) => !e.gone);
    fleet.forEach((f, i) => {
      const want = game.escorts[i];
      if (!want && f.alive) { f.alive = false; f.falling = true; f.alpha = 1; startFall(f, f.sl.x + f.fx, f.sl.y); }
      if (want && !f.alive) { f.alive = true; f.falling = false; f.fall = null; f.alpha = 1; f.fy = 0; f.rot = 0; f.fx = -(f.sl.x + 5); } // reposto entra pela esquerda
      if (f.alive && f.fx < 0) f.fx = Math.min(0, f.fx + Math.min(6, Math.max(0.6, -f.fx * 0.5)) * dt);
      if (f.falling && f.fall && stepFall(f, f.fall.x, f.fall.y, f.sl.len, dt)) { f.falling = false; f.alpha = 0; }
    });
  }
  const mixMemo = new Map();
  function mixHex(c1, c2, k) {
    const key = c1 + c2 + ((k * 100) | 0);
    let r = mixMemo.get(key);
    if (r) return r;
    const a = parseInt(c1.slice(1), 16), b = parseInt(c2.slice(1), 16);
    const ch = (sh) => Math.round(((a >> sh) & 255) * (1 - k) + ((b >> sh) & 255) * k);
    r = `rgb(${ch(16)},${ch(8)},${ch(0)})`;
    if (mixMemo.size > 4000) mixMemo.clear();
    mixMemo.set(key, r);
    return r;
  }
  // Sprites em cache: dirigíveis e aviões de fundo não mudam entre quadros, então são desenhados uma vez num canvas
  // fora da tela (na resolução da tela) e depois só copiados com drawImage.
  const sprites = new Map();
  // Desfoque por distância (camada do paralaxe): quanto mais longe, mais desfocado. Vale para sprites em cache
  // (custo zero por quadro). `blur` em px de campo; o sprite ganha margem para o desfoque não ser cortado.
  const depthBlur = (d) => Math.round(Math.max(0, 0.7 - d) * 16) / 4; // depth 0,15 -> 2,2 px; >= 0,7 -> nítido
  function sprite(key, w, h, draw, blur) { // w, h em unidades de campo (px lógico); o desenho é centrado
    blur = blur || 0;
    const full = key + "|" + view.k.toFixed(2) + "|" + blur;
    let sp = sprites.get(full);
    if (!sp) {
      w += blur * 4; h += blur * 4;
      const c = document.createElement("canvas"); c.width = Math.ceil(w * view.k); c.height = Math.ceil(h * view.k);
      const cx = c.getContext("2d"); cx.scale(view.k, view.k); cx.translate(w / 2, h / 2);
      if (blur && "filter" in cx) cx.filter = `blur(${blur * view.k}px)`;
      ctx = cx; try { draw(); } finally { ctx = mainCtx; }
      sp = { c, w, h }; if (sprites.size > 300) sprites.clear(); sprites.set(full, sp);
    }
    return sp;
  }
  const putSprite = (sp) => ctx.drawImage(sp.c, -sp.w / 2, -sp.h / 2, sp.w, sp.h);
  // Dirigível de CARGA: casco longo com faixa lateral, UMA cabine larga na barriga (com janelas) e empenagem em cruz.
  // O corpo é um sprite em cache; só o fogo (dirigível caindo) é desenhado a cada quadro.
  function blimpBody(len, depth, tint, stripe) {
    const haze = 0.14 + (1 - depth) * 0.7; // névoa por distância: mistura com a cor do céu, sem contorno preto puro
    const sky = "#f0c58b", m = (c, k) => mixHex(c, sky, Math.min(0.92, haze + (k || 0)));
    const L = (v) => px(len * v), ink = m(COLORS.ink, 0.1);
    ctx.lineWidth = 1 + depth * 2.2; ctx.strokeStyle = ink; ctx.lineJoin = "round";
    ctx.fillStyle = m(stripe, 0.05); // empenagem
    ctx.beginPath(); ctx.moveTo(-L(0.36), -L(0.1)); ctx.lineTo(-L(0.56), -L(0.3)); ctx.lineTo(-L(0.5), -L(0.04)); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-L(0.36), L(0.1)); ctx.lineTo(-L(0.56), L(0.3)); ctx.lineTo(-L(0.5), L(0.04)); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = m(tint); ctx.beginPath(); ctx.ellipse(0, 0, L(0.5), L(0.2), 0, 0, 7); ctx.fill(); // casco
    ctx.save(); ctx.beginPath(); ctx.ellipse(0, 0, L(0.5), L(0.2), 0, 0, 7); ctx.clip();
    ctx.fillStyle = "rgba(60,40,30,.18)"; ctx.fillRect(-L(0.5), L(0.06), L(1), L(0.2)); // barriga mais escura
    ctx.fillStyle = "rgba(255,255,255,.28)"; ctx.fillRect(-L(0.5), -L(0.2), L(1), L(0.08)); // brilho do dorso
    ctx.fillStyle = m(stripe, 0.05); ctx.fillRect(-L(0.5), -L(0.035), L(1), L(0.07)); // faixa lateral
    ctx.restore();
    ctx.beginPath(); ctx.ellipse(0, 0, L(0.5), L(0.2), 0, 0, 7); ctx.stroke();
    // cabine única, larga, colada à barriga
    ctx.fillStyle = m("#9a8a72", 0.05); ctx.beginPath();
    ctx.moveTo(-L(0.3), L(0.17)); ctx.lineTo(L(0.3), L(0.17)); ctx.lineTo(L(0.27), L(0.27)); ctx.lineTo(-L(0.27), L(0.27)); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = m("#bfe3f0", 0.1);
    for (let i = 0; i < 6; i++) ctx.fillRect(-L(0.24) + i * L(0.085), L(0.19), L(0.06), L(0.045));
  }
  function blimp(x, y, len, depth, tint, stripe, rot, burn) {
    ctx.save(); ctx.translate(px(x), px(y)); if (rot) ctx.rotate(rot);
    const w = px(len * 1.3), h = px(len * 0.7);
    const spr = sprite(`b|${len.toFixed(2)}|${depth.toFixed(2)}|${tint}|${stripe}`, w, h, () => blimpBody(len, depth, tint, stripe), depthBlur(depth));
    putSprite(spr);
    if (burn) { // casco chamuscado e línguas de fogo tremulando ao longo do dorso
      const L = (v) => px(len * v);
      ctx.fillStyle = "rgba(30,18,10,.55)"; ctx.beginPath(); ctx.ellipse(0, 0, L(0.5), L(0.2), 0, 0, 7); ctx.fill();
      const tk = game.tick / 3;
      for (let k = 0; k < 7; k++) {
        const fx = (k / 6 - 0.5) * len * 0.85, fh = len * (0.16 + 0.1 * Math.abs(Math.sin(tk + k * 1.7))), fw = len * 0.07;
        ctx.fillStyle = "#ff6a1a"; ctx.beginPath(); ctx.moveTo(px(fx - fw), -px(len * 0.12)); ctx.lineTo(px(fx), -px(len * 0.12 + fh)); ctx.lineTo(px(fx + fw), -px(len * 0.12)); ctx.fill();
        ctx.fillStyle = "#ffd24a"; ctx.beginPath(); ctx.moveTo(px(fx - fw * 0.5), -px(len * 0.12)); ctx.lineTo(px(fx), -px(len * 0.12 + fh * 0.6)); ctx.lineTo(px(fx + fw * 0.5), -px(len * 0.12)); ctx.fill();
      }
    }
    ctx.restore();
  }
  // Tráfego aéreo ao fundo (só cenário, sem colisão nem informação de jogo): aviões ALIADOS (azul) e INIMIGOS (vermelho)
  // com padrões diferentes: patrulha em V, patrulha em linha, perseguição em órbita, mergulho de ataque, looping,
  // escolta ao redor de um dirigível e interceptação rápida. Tudo é função do tempo (sem estado) e dá a volta pela
  // largura visível, então preenche também a zona morta.
  const modP = (a, P) => ((a % P) + P) % P;
  const xw = (base, v, tt) => modP(base + v * tt, VW_U() + 10) + view.x0 / S - 5;
  const yAt = (f) => { const top = Math.min(0.8, view.y0 / S + 1), bot = Sim.GROUND_Y - 3.5; return top + f * (bot - top); };
  const flyV = (side, base, v, yf, ox, oy, k, ph) => ({ side, at: (tt) => ({ x: xw(base - k * ox * Math.sign(v), v, tt), y: yAt(yf) + k * oy + Math.sin(tt * 0.7 + (ph || 0) + k) * 0.15 }) });
  const orbit = (base, v, yf, ax, ay, w, ph) => (tt) => ({ x: xw(base, v, tt) + ax * Math.cos(w * tt + ph), y: yAt(yf) + ay * Math.sin(w * tt + ph) });
  const diveAt = (base, v, yf, T, ph) => (tt) => {
    const f = modP(tt / T + ph, 1), s = f < 0.3 ? f / 0.3 : 1, drop = Sim.GROUND_Y - 2.4 - yAt(yf);
    return { x: xw(base, v, tt), y: yAt(yf) + (f < 0.3 ? drop * Math.sin(Math.PI * s) : 0) + Math.sin(tt * 0.9) * 0.1 };
  };
  const AIR = [
    // patrulha aliada em V, devagar para a direita
    { depth: 0.55, ph: 0.3, m: [0, 1, 2].map((k) => flyV("ally", 6, 1.6, 0.30, 1.1, k ? (k === 1 ? 0.5 : -0.5) : 0, k ? 1 : 0, 0)) },
    // patrulha inimiga em linha, para a esquerda
    { depth: 0.3, ph: 1.1, m: [0, 1, 2, 3].map((k) => flyV("enemy", 24, -1.3, 0.12, 1.4, 0.05 * k, k, 2)) },
    // perseguição em órbita: aliado na cauda do inimigo (que solta fumaça)
    (() => { const L = orbit(14, 0.35, 0.50, 2.4, 0.9, 0.9, 0.4); return { depth: 0.45, ph: 2.4, shoot: 1, m: [{ side: "enemy", smoke: true, at: L }, { side: "ally", at: (tt) => L(tt - 0.9) }] }; })(),
    // inimigo persegue um aliado, em outra órbita
    (() => { const L = orbit(26, -0.3, 0.38, 2.8, 1.0, -0.75, 1.9); return { depth: 0.22, ph: 4.1, shoot: 1, m: [{ side: "ally", smoke: true, at: L }, { side: "enemy", at: (tt) => L(tt - 0.9) }] }; })(),
    // ataque em mergulho: bombardeiro inimigo desce até perto do chão e arremete, caça aliado atrás
    (() => { const D = diveAt(18, -1.7, 0.18, 14, 0.2); return { depth: 0.38, ph: 0.9, shoot: 1, m: [{ side: "enemy", at: D }, { side: "ally", at: (tt) => D(tt - 0.8) }] }; })(),
    // acrobacia aliada: loopings contínuos andando para a direita
    { depth: 0.6, ph: 3.3, m: [{ side: "ally", loopy: true, at: (tt) => ({ x: xw(3, 1.0, tt) + 1.2 * Math.sin(1.5 * tt), y: yAt(0.55) + 1.2 * Math.cos(1.5 * tt) }) }] },
    // escolta: dois caças aliados orbitam um dirigível do comboio
    ...[1, 3].map((si, j) => ({ depth: SLOTS[si].depth + 0.01, ph: j, m: [0, 1].map((k) => ({ side: "ally", at: (tt) => ({ x: SLOTS[si].x + (SLOTS[si].len * 0.75) * Math.cos(0.55 * tt + k * Math.PI + j), y: SLOTS[si].y + 0.3 + 0.9 * Math.sin(0.55 * tt + k * Math.PI + j) }) })) })),
    // interceptação: intruso inimigo rápido e alto, dois caças aliados saem atrás dele
    { depth: 0.18, ph: 5.2, shoot: 1, m: [{ side: "enemy", smoke: true, at: (tt) => ({ x: xw(30, -3.0, tt), y: yAt(0.05) + Math.sin(tt) * 0.2 }) }, flyV("ally", 33, -3.1, 0.07, 1.3, 0.15, 1, 0), flyV("ally", 33, -3.1, 0.07, 1.3, 0.15, 2, 0)] },
  ];
  function planeBody(len, side, depth) {
    const haze = 0.3 + (1 - depth) * 0.5;
    const body = mixHex(side === "ally" ? "#6f93bd" : "#b5544a", "#f0c58b", haze), mark = mixHex(side === "ally" ? "#f3f6fa" : "#2a2222", "#f0c58b", haze), ink = mixHex(COLORS.ink, "#f0c58b", haze + 0.15);
    ctx.lineWidth = 1; ctx.strokeStyle = ink; ctx.fillStyle = body;
    const L = (v) => px(len * v);
    ctx.beginPath(); ctx.ellipse(0, 0, L(0.5), L(0.1), 0, 0, 7); ctx.fill(); ctx.stroke(); // fuselagem
    ctx.beginPath(); ctx.moveTo(-L(0.42), -L(0.03)); ctx.lineTo(-L(0.56), -L(0.24)); ctx.lineTo(-L(0.34), -L(0.04)); ctx.closePath(); ctx.fill(); ctx.stroke(); // deriva
    ctx.fillRect(-L(0.5), -L(0.02), L(0.2), L(0.05)); // profundor
    ctx.strokeStyle = ink; ctx.beginPath(); ctx.moveTo(-L(0.05), -L(0.2)); ctx.lineTo(-L(0.05), L(0.1)); ctx.moveTo(L(0.2), -L(0.2)); ctx.lineTo(L(0.2), L(0.1)); ctx.stroke(); // montantes
    ctx.fillStyle = mark; ctx.fillRect(-L(0.15), -L(0.24), L(0.4), L(0.06)); ctx.strokeRect(-L(0.15), -L(0.24), L(0.4), L(0.06)); // asa superior (marca da facção)
    ctx.fillStyle = body; ctx.fillRect(-L(0.12), L(0.08), L(0.34), L(0.05)); ctx.strokeRect(-L(0.12), L(0.08), L(0.34), L(0.05)); // asa inferior
    ctx.fillStyle = mark; ctx.beginPath(); ctx.arc(-L(0.02), -L(0.01), L(0.05), 0, 7); ctx.fill(); // roundel
    ctx.strokeStyle = mixHex("#ffffff", "#f0c58b", haze + 0.2); ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.moveTo(L(0.53), -L(0.15)); ctx.lineTo(L(0.53), L(0.15)); ctx.stroke(); // hélice
  }
  function planeShape(x, y, ang, len, side, depth, loopy, alpha) {
    const w = px(len * 1.4), h = px(len * 0.8);
    const spr = sprite(`p|${side}|${depth.toFixed(2)}`, w, h, () => planeBody(len, side, depth), depthBlur(depth));
    ctx.save(); ctx.translate(px(x), px(y)); ctx.rotate(ang); if (!loopy && Math.cos(ang) < 0) ctx.scale(1, -1); // sempre "de pé", exceto em acrobacia
    ctx.globalAlpha = alpha; putSprite(spr); ctx.restore();
  }
  function drawAir(gp, t) {
    const depth = gp.depth, haze = 0.3 + (1 - depth) * 0.5, len = PLANE_LEN(depth), alpha = 0.85;
    const poses = gp.m.map((m) => { const p = m.at(t), q = m.at(t + 0.04); return { m, x: p.x, y: p.y, ang: Math.atan2(q.y - p.y, q.x - p.x) }; });
    for (const o of poses) if (o.m.smoke) { // rastro de fumaça: o alvo foi atingido
      ctx.save(); ctx.strokeStyle = mixHex("#5a4f48", "#f0c58b", haze); ctx.lineWidth = 2; ctx.globalAlpha = 0.45; ctx.beginPath();
      for (let k = 0; k <= 12; k++) { const q = o.m.at(t - k * 0.1); k ? ctx.lineTo(px(q.x), px(q.y)) : ctx.moveTo(px(q.x), px(q.y)); }
      ctx.stroke(); ctx.restore();
    }
    for (const o of poses) planeShape(o.x, o.y, o.ang, len, o.m.side, depth, o.m.loopy, alpha);
    if (gp.shoot) { // rajada do perseguidor (último membro) a cada ~2,2 s
      const ph = (t * 0.45 + gp.ph) % 1;
      if (ph < 0.2) {
        const c = poses[gp.m.length === 2 ? 1 : 1], dx = Math.cos(c.ang), dy = Math.sin(c.ang);
        ctx.save(); ctx.strokeStyle = c.m.side === "ally" ? mixHex("#bfe3ff", "#f0c58b", haze * 0.6) : mixHex("#ffb08a", "#f0c58b", haze * 0.6); ctx.globalAlpha = 0.8; ctx.lineWidth = 1.5;
        for (let k = 0; k < 3; k++) { const d = len * 0.6 + (ph * 12 + k) * 0.55; ctx.beginPath(); ctx.moveTo(px(c.x + dx * d), px(c.y + dy * d)); ctx.lineTo(px(c.x + dx * (d + 0.25)), px(c.y + dy * (d + 0.25))); ctx.stroke(); }
        ctx.restore();
      }
    }
  }
  // Dirigíveis só de cenário: ocupam a zona morta (nunca o campo) e dão a volta pela largura visível
  const BG_BLIMPS = [
    { base: 2, v: 0.5, yf: 0.15, depth: 0.45, tint: "#e6e2d3", stripe: "#3b6ea5" },
    { base: 9, v: -0.4, yf: 0.45, depth: 0.2, tint: "#dcd5e6", stripe: "#6a5aa0" },
    { base: 15, v: 0.35, yf: 0.8, depth: 0.55, tint: "#d5e0ea", stripe: "#3b6ea5" },
    { base: 22, v: -0.55, yf: 0.3, depth: 0.15, tint: "#e3d3a8", stripe: "#a9742c" },
    { base: 28, v: 0.3, yf: 0.62, depth: 0.35, tint: "#e6e2d3", stripe: "#3b6ea5" },
    { base: 33, v: -0.35, yf: 0.1, depth: 0.3, tint: "#dcd5e6", stripe: "#6a5aa0" },
    { base: 38, v: 0.45, yf: 0.5, depth: 0.4, tint: "#d5e0ea", stripe: "#6a5aa0" },
  ].map((b) => ({ ...b, len: BLIMP_LEN(b.depth) }));
  // Revoadas de pássaros em V, batendo asas
  const FLOCKS = [
    { base: 4, v: 0.8, yf: 0.22, n: 7, depth: 0.5, ph: 0.2 },
    { base: 21, v: -0.6, yf: 0.5, n: 5, depth: 0.3, ph: 1.7 },
    { base: 33, v: 0.55, yf: 0.08, n: 9, depth: 0.2, ph: 3.1 },
  ];
  function drawFlock(f, t) {
    const haze = 0.3 + (1 - f.depth) * 0.5, sz = PLANE_LEN(f.depth) / 6; // envergadura da ave = 1/3 do avião (sz é meia envergadura)
    ctx.save(); ctx.strokeStyle = mixHex("#3a2f25", "#f0c58b", haze); ctx.lineWidth = 1 + f.depth * 0.6; ctx.globalAlpha = 0.8;
    const dir = Math.sign(f.v);
    for (let i = 0; i < f.n; i++) {
      const k = Math.ceil(i / 2) * (i % 2 ? 1 : -1), bx = xw(f.base, f.v, t) - Math.abs(k) * 0.25 * dir, by = yAt(f.yf) + k * 0.12 + Math.sin(t * 0.6 + i) * 0.1;
      const fl = Math.sin(t * 5 + i * 1.3 + f.ph) * sz * 0.8;
      ctx.beginPath(); ctx.moveTo(px(bx - sz), px(by - fl)); ctx.lineTo(px(bx), px(by)); ctx.lineTo(px(bx + sz), px(by - fl)); ctx.stroke();
    }
    ctx.restore();
  }
  function drawFleet(t) {
    // do mais distante ao mais próximo
    const items = fleet.filter((f) => f.alive || f.falling).map((f) => ({ d: f.sl.depth, f })).concat(extras.map((e) => ({ d: e.depth, e }))).concat(AIR.map((gp) => ({ d: gp.depth, gp })))
      .concat(BG_BLIMPS.map((bb) => ({ d: bb.depth, bb }))).concat(FLOCKS.map((fl) => ({ d: fl.depth, fl })));
    items.sort((p, q) => p.d - q.d).forEach((it) => {
      if (it.gp) { ctx.globalAlpha = 1; drawAir(it.gp, t); ctx.globalAlpha = 1; return; }
      if (it.bb) { const b = it.bb; blimp(xw(b.base, b.v, t), yAt(b.yf) + Math.sin(t * 0.5 + b.base) * 0.15, b.len, b.depth, b.tint, b.stripe); return; }
      if (it.fl) { drawFlock(it.fl, t); return; }
      if (it.f) {
        const f = it.f, sl = f.sl, i = SLOTS.indexOf(sl);
        ctx.globalAlpha = Math.max(0, f.alpha) * FLEET_ALPHA;
        if (f.falling && f.fall) blimp(f.fall.x, f.fall.y, sl.len, sl.depth, "#e6e2d3", "#3b6ea5", f.fall.rot, true);
        else blimp(sl.x + f.fx + Math.sin(t * 0.25 + i * 2) * 0.9, sl.y + f.fy + Math.sin(t * 0.7 + i) * 0.15, sl.len, sl.depth, "#e6e2d3", "#3b6ea5", f.rot);
      } else {
        const e = it.e;
        ctx.globalAlpha = e.a;
        if (e.fall) blimp(e.fall.x, e.fall.y, e.len, e.depth, e.tint, e.stripe, e.fall.rot, true);
        else blimp(e.x + Math.sin(t * 0.3 + e.ph) * 0.7, e.y + Math.sin(t * 0.8 + e.ph) * 0.18, e.len, e.depth, e.tint, e.stripe);
      }
    });
    ctx.globalAlpha = 1;
    // dirigível-comando: o maior e mais próximo; cai só na derrota
    const c = Sim.CONVOY, inv = game.convoyInv > 0;
    ctx.globalAlpha = 1;
    blimp(c.x + 0.4, c.y + Math.sin(t * 0.8) * 0.12, BLIMP_LEN(0.85) * 1.1, 0.85, "#efe9d6", "#2f5f95");
    if (inv) { // proteção após o golpe: halo contínuo e lento, sem piscar (WCAG 2.3.1)
      const k = Math.min(1, game.convoyInv / 2), pulse = 0.65 + 0.35 * Math.sin(t * 1.5);
      ctx.save(); ctx.strokeStyle = `rgba(120,190,255,${0.55 * k * pulse})`; ctx.lineWidth = 4; ctx.setLineDash([14, 8]);
      ctx.beginPath(); ctx.ellipse(px(c.x + 0.4), px(c.y), px(5), px(2.2), 0, 0, 7); ctx.stroke(); ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  // Ícones das unidades de resgate: cada tipo tem silhueta própria (dá para distinguir sem ler o rótulo).
  // Cor de base = recurso que a unidade repõe ([P] pessoal azul, [S] suprimentos marrom, os dois roxo).
  const UNIT_SHAPE = {
    engineers: (c) => { // carrinho com três engenheiros de capacete
      const w = px(1.3), h = px(0.38);
      ctx.fillStyle = c.dark; ctx.fillRect(-w / 2, 0, w, h); ctx.strokeRect(-w / 2, 0, w, h);
      for (let i = -1; i <= 1; i++) {
        const x = i * px(0.38);
        ctx.fillStyle = c.base; ctx.fillRect(x - px(0.1), -px(0.34), px(0.2), px(0.36)); ctx.strokeRect(x - px(0.1), -px(0.34), px(0.2), px(0.36));
        ctx.fillStyle = "#ffd34a"; ctx.beginPath(); ctx.arc(x, -px(0.44), px(0.14), Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#f0c9a0"; ctx.beginPath(); ctx.arc(x, -px(0.42), px(0.09), 0, Math.PI); ctx.fill();
      }
      wheel(-px(0.4), h, px(0.12)); wheel(px(0.4), h, px(0.12));
    },
    truck: (c) => { // caçamba + cabine + rodas
      const bw = px(1.05), ch = px(0.7);
      ctx.fillStyle = c.base; ctx.fillRect(-px(0.85), -ch / 2, bw, ch); ctx.strokeRect(-px(0.85), -ch / 2, bw, ch);
      ctx.fillStyle = c.dark; ctx.fillRect(-px(0.7), -px(0.18), px(0.75), px(0.12)); // faixa de carga
      ctx.fillStyle = c.dark; ctx.beginPath(); ctx.moveTo(px(0.25), -px(0.3)); ctx.lineTo(px(0.62), -px(0.3)); ctx.lineTo(px(0.82), px(0.02)); ctx.lineTo(px(0.82), px(0.35)); ctx.lineTo(px(0.25), px(0.35)); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#bfe6f2"; ctx.beginPath(); ctx.moveTo(px(0.38), -px(0.2)); ctx.lineTo(px(0.58), -px(0.2)); ctx.lineTo(px(0.7), px(0.0)); ctx.lineTo(px(0.38), px(0.0)); ctx.closePath(); ctx.fill();
      wheel(-px(0.5), px(0.35), px(0.15)); wheel(px(0.5), px(0.35), px(0.15));
    },
    train: (c) => { // locomotiva + dois vagões de carga
      const wag = (x0) => { ctx.fillStyle = c.base; ctx.fillRect(x0, -px(0.32), px(1.0), px(0.62)); ctx.strokeRect(x0, -px(0.32), px(1.0), px(0.62)); ctx.fillStyle = c.dark; for (let i = 0; i < 3; i++) ctx.fillRect(x0 + px(0.1 + i * 0.3), -px(0.22), px(0.2), px(0.42)); wheel(x0 + px(0.22), px(0.3), px(0.11)); wheel(x0 + px(0.78), px(0.3), px(0.11)); };
      wag(-px(2.0)); wag(-px(0.95));
      ctx.fillStyle = "#3a3a42"; ctx.fillRect(px(0.15), -px(0.2), px(1.0), px(0.5)); ctx.strokeRect(px(0.15), -px(0.2), px(1.0), px(0.5)); // caldeira
      ctx.fillRect(px(0.15), -px(0.46), px(0.38), px(0.26)); ctx.strokeRect(px(0.15), -px(0.46), px(0.38), px(0.26)); // cabine
      ctx.fillStyle = "#222"; ctx.fillRect(px(0.82), -px(0.42), px(0.16), px(0.24)); ctx.strokeRect(px(0.82), -px(0.42), px(0.16), px(0.24)); // chaminé
      ctx.fillStyle = "#ffd34a"; ctx.beginPath(); ctx.arc(px(1.15), px(0.05), px(0.07), 0, 7); ctx.fill(); // farol
      wheel(px(0.4), px(0.3), px(0.13)); wheel(px(0.85), px(0.3), px(0.13));
    },
    repair: (c) => { // avião pequeno de reparo: biplano claro com asas azuis e cruz vermelha na fuselagem
      biplane({ x: 0, y: 0, body: "#ece6d4", wing: c.base, mark: "#f3f6fa", stripe: "#d9452f", cowl: "#b8bcc4", helmet: "#d9452f", s: 0.78 });
      ctx.fillStyle = "#d9452f"; ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.5;
      ctx.fillRect(-px(0.1), -px(0.12), px(0.2), px(0.06)); ctx.fillRect(-px(0.04), -px(0.19), px(0.08), px(0.2));
    },
    transport: (c, t) => { // avião de transporte grande: fuselagem, asa, cauda, janelas e hélice
      ctx.fillStyle = c.base; ctx.beginPath(); ctx.ellipse(0, 0, px(1.35), px(0.34), 0, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = c.dark; ctx.beginPath(); ctx.moveTo(-px(0.3), px(0.05)); ctx.lineTo(px(0.35), px(0.05)); ctx.lineTo(px(0.05), px(0.62)); ctx.lineTo(-px(0.25), px(0.62)); ctx.closePath(); ctx.fill(); ctx.stroke(); // asa
      ctx.beginPath(); ctx.moveTo(-px(1.1), -px(0.08)); ctx.lineTo(-px(1.45), -px(0.52)); ctx.lineTo(-px(1.2), -px(0.52)); ctx.lineTo(-px(0.8), -px(0.2)); ctx.closePath(); ctx.fill(); ctx.stroke(); // cauda
      ctx.fillStyle = "#bfe6f2"; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(-px(0.6) + i * px(0.32), -px(0.06), px(0.07), 0, 7); ctx.fill(); }
      ctx.fillStyle = "#bfe6f2"; ctx.beginPath(); ctx.ellipse(px(1.0), -px(0.06), px(0.18), px(0.11), 0, 0, 7); ctx.fill(); ctx.stroke(); // cabine do piloto
      const sp = Math.sin(t * 30) * px(0.32); ctx.beginPath(); ctx.moveTo(px(1.38), -sp); ctx.lineTo(px(1.38), sp); ctx.lineWidth = 3.5; ctx.stroke();
    },
  };
  function wheel(x, y, r) { ctx.fillStyle = "#222"; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = "#aaa"; ctx.beginPath(); ctx.arc(x, y, r * 0.35, 0, 7); ctx.fill(); }
  function drawUnitIcon(u, alpha, scale) {
    const res = u.def.res, base = res === "P" ? "#3b6ea5" : res === "S" ? "#b0762c" : "#7a5aa8", dark = res === "P" ? "#244a75" : res === "S" ? "#70461a" : "#4a3470";
    const t = performance.now() / 1000;
    ctx.save(); ctx.translate(px(u.x), px(u.y)); ctx.globalAlpha = alpha; const sc = (u.lane === 1 ? 1.2 : 1) * (scale || 1); ctx.scale(sc, sc);
    ctx.strokeStyle = COLORS.ink; ctx.lineWidth = 2.5; ctx.lineJoin = "round";
    // vira para o lado em que anda (entra pela direita = anda para a esquerda; reunida = segue o sinal de vx)
    if (Math.abs(u.vx) > 0.05) u.face = Math.sign(u.vx); else if (!u.face) u.face = u.def.entry === "left" ? 1 : -1;
    ctx.save(); if (u.face < 0) ctx.scale(-1, 1);
    (UNIT_SHAPE[u.type] || UNIT_SHAPE.truck)({ base, dark }, t);
    ctx.restore();
    // selo do recurso (P / S / P+S) no canto superior direito
    const bx = px(u.def.ground ? 0.55 : 0.6), by = -px(u.type === "train" ? 0.75 : u.def.ground ? 0.95 : 0.85);
    ctx.fillStyle = dark; ctx.strokeStyle = "#fff"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(bx, by, res === "PS" ? 15 : 12, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#fff"; ctx.font = "bold 12px system-ui"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(res === "PS" ? "P+S" : res, bx, by + 1);
    ctx.restore();
  }

  function shapePath(z, c) {
    ctx.beginPath();
    if (z.def.shape === "arc") {
      // setor de coroa de 45°: da borda interna (R-t) à externa (R), centrado acima da unidade
      const R = px(z.def.R), Ri = px(z.def.R - z.def.t), half = (z.def.angle * Math.PI) / 360, cx = px(c.x), cy = px(c.y);
      const mid = -Math.PI / 2 + ((z.def.rot || 0) * Math.PI) / 180;
      ctx.arc(cx, cy, R, mid - half, mid + half);
      ctx.arc(cx, cy, Ri, mid + half, mid - half, true);
      ctx.closePath();
    }
    else if (z.def.shape === "ring") { ctx.arc(px(c.x), px(c.y), px(z.def.r), 0, 7); ctx.moveTo(px(c.x + z.def.ri), px(c.y)); ctx.arc(px(c.x), px(c.y), px(z.def.ri), 0, 7, true); }
    else ctx.arc(px(c.x), px(c.y), px(z.def.r), 0, 7);
  }

  // Barra de apoio em cima da UNIDADE (média das zonas dela) + faixa fina da janela
  function drawUnitBar(u, left, clockOn) {
    const p = u.zones.reduce((a, z) => a + z.p, 0) / u.zones.length;
    const off = u.zones.some((z) => z.disabled > 0);
    const w = 76, bx = px(u.x) - w / 2, by = px(u.y) - (u.def.ground ? 38 : 34);
    ctx.fillStyle = "rgba(0,0,0,.6)"; ctx.fillRect(bx - 1, by - 1, w + 2, 12);
    ctx.fillStyle = off ? "#888" : "#4fe0c2"; ctx.fillRect(bx, by, w * p, 10);
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 1; ctx.strokeRect(bx - 0.5, by - 0.5, w + 1, 11);
    ctx.fillStyle = "rgba(0,0,0,.6)"; ctx.fillRect(bx, by - 6, w, 3);
    ctx.fillStyle = !clockOn ? "#9fb4bd" : left < 5 ? "#ff6b4a" : "#ffe08a"; ctx.fillRect(bx, by - 6, w * (clockOn ? Math.min(1, left / u.win) : 1), 3);
    if (!clockOn) { ctx.fillStyle = "#fff"; ctx.font = "bold 10px system-ui"; ctx.textAlign = "center"; ctx.fillText("ZONA ABERTA · relógio em " + Math.ceil(u.clockDelay) + " s", px(u.x), by - 10); }
  }

  function drawZones() {
    for (const u of game.units) {
      if (u.state === "active") {
        for (const z of u.zones) {
          const c = Sim.zoneCenter(u, z, game.tick);
          const bad = z.disabled > 0;
          // a zona esmaece conforme a barra enche (até 25% de opacidade em 100%). O TAMANHO nunca muda:
          // o desenho é sempre a área real de resgate, então Olivia não "sai e entra" da zona por encolhimento visual
          const fade = 1 - 0.5 * z.p;
          const lt = Sim.timeLeft(u), danger = !bad && u.clockDelay <= 0 && !u.held && lt < Sim.CFG.dangerSec;
          const pulse = 0.5 + 0.5 * Math.sin(game.tick / 5);
          ctx.save(); ctx.globalAlpha = bad ? 1 : fade;
          shapePath(z, c);
          const inside = !bad && game.player.stun <= 0 && Sim.inZone(z, c, game.player.x, game.player.y);
          // UMA tonalidade só por situação (preenchimento e contorno na mesma cor): azul-petróleo = normal,
          // âmbar = Olivia dentro, vermelho pulsante = alerta (tempo acabando), cinza = zona desativada
          const rgb = bad ? "110,110,110" : inside ? "224,132,0" : danger ? "224,16,48" : "0,104,128";
          const pa = danger ? 0.5 + 0.5 * pulse : 1;
          ctx.fillStyle = `rgba(${rgb},${(bad ? 0.3 : 0.3 + z.p * 0.2) * (danger ? 0.7 + 0.5 * pulse : 1)})`; ctx.fill("evenodd");
          ctx.lineJoin = "round"; ctx.setLineDash(bad ? [6, 8] : []); ctx.lineWidth = danger ? 5 + 4 * pulse : inside ? 6 : 4.5;
          ctx.strokeStyle = `rgba(${rgb},${danger ? 0.65 + 0.35 * pa : 1})`; ctx.stroke(); ctx.setLineDash([]);
          if (inside) { ctx.fillStyle = "#6a3c00"; ctx.font = "bold 13px system-ui"; ctx.textAlign = "center"; ctx.lineWidth = 4; ctx.strokeStyle = "rgba(255,255,255,.9)"; ctx.strokeText("RESGATANDO " + Math.round(z.p * 100) + "%", px(u.x), px(u.y) + 44); ctx.fillText("RESGATANDO " + Math.round(z.p * 100) + "%", px(u.x), px(u.y) + 44); }
          ctx.restore();
        }
        const left = Sim.timeLeft(u), clockOn = u.clockDelay <= 0;
        if (clockOn && !u.held && left < Sim.CFG.dangerSec) { // contagem do alerta (o anel vermelho está na zona de resgate)
          const pulse = 0.5 + 0.5 * Math.sin(game.tick / 5);
          ctx.save(); ctx.font = "bold 20px system-ui"; ctx.textAlign = "center"; ctx.lineWidth = 5; ctx.strokeStyle = "rgba(255,255,255,.95)"; ctx.fillStyle = `rgb(${190 + 40 * pulse},15,30)`;
          ctx.strokeText(`${Math.ceil(left)} s`, px(u.x), px(u.y) - px(2.35)); ctx.fillText(`${Math.ceil(left)} s`, px(u.x), px(u.y) - px(2.35)); ctx.restore();
        }
        drawUnitIcon(u, 1);
        drawUnitBar(u, left, clockOn);
        ctx.fillStyle = COLORS.ink; ctx.font = "12px system-ui"; ctx.textAlign = "center";
        ctx.fillText(`${u.def.label} (peso ${u.def.w})`, px(u.x), px(u.y) + 26);
      } else if (u.state === "entering") {
        // o círculo aparece antes do relógio: contorno fantasma já na entrada
        for (const z of u.zones) {
          shapePath(z, Sim.zoneCenter(u, z, game.tick));
          ctx.fillStyle = "rgba(47,143,157,.08)"; ctx.fill("evenodd");
          ctx.setLineDash([4, 9]); ctx.lineWidth = 2; ctx.strokeStyle = "rgba(47,143,157,.7)"; ctx.stroke(); ctx.setLineDash([]);
        }
        drawUnitIcon(u, 1);
        ctx.fillStyle = COLORS.ink; ctx.font = "12px system-ui"; ctx.textAlign = "center";
        ctx.fillText(u.def.entry === "left" ? "chegando ▶" : "◀ chegando", px(u.x), px(u.y) + 26);
      } else if (u.state === "joining") {
        // continua visível e acelera para a esquerda, com rastro de velocidade
        { const k = u.cercoHold ? 0 : Math.min(1, Math.abs(u.vx) / 8);
          ctx.save(); ctx.strokeStyle = "rgba(255,255,255,.75)"; ctx.lineWidth = 3;
          for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(px(u.x) + 18, px(u.y) + i * 7); ctx.lineTo(px(u.x) + 18 + 60 * k, px(u.y) + i * 7); ctx.stroke(); }
          ctx.fillStyle = "#b8860b"; ctx.font = "bold 12px system-ui"; ctx.textAlign = "center"; ctx.fillText(u.cercoHold ? "RESGATADO · CERCADO: destrua o Cerco" : "RESGATADO ◀", px(u.x), px(u.y) - 26); ctx.restore(); }
        drawUnitIcon(u, 1);
      } else if (u.state === "lost") {
        drawUnitIcon(u, Math.max(0, 1 - (u.lostT || 0) / 1.5) * 0.6);
        ctx.fillStyle = "#b21"; ctx.font = "bold 16px system-ui"; ctx.textAlign = "center"; ctx.fillText("✕ perdido", px(u.x), px(u.y) - 22);
      }
    }
  }

  function ringStyle(kind) {
    ctx.setLineDash(kind === "cerco" ? [] : kind === "emboscada" ? [14, 8] : [3, 7]);
  }

  // Posição na tela do dirigível mirado pela Emboscada (escolta ou reunido)
  function aimPos(s) {
    const a = s.aim;
    if (!a) return null;
    if (a.type === "escort") { const sl = SLOTS[a.i]; return game.escorts[a.i] ? { x: sl.x, y: sl.y } : null; }
    const e = extras.find((x) => x.id === a.id);
    return e ? { x: e.x, y: e.y } : null;
  }
  // Corpo dos supressores: cada tipo tem silhueta própria. Cerco = garra que prende; Emboscada = caça furtivo com olho;
  // Apoio = escudeiro com cruz. Cinza claro = protegido por um Apoio próximo. Mesma caixa de dano (~0,85 x 0,45 u).
  function drawSuppBody(s, col) {
    const t = performance.now() / 1000, shield = s.shielded;
    ctx.strokeStyle = COLORS.ink; ctx.lineWidth = 3; ctx.lineJoin = "round";
    const hull = shield ? "#9aa0aa" : "#3d4048";
    if (s.kind === "cerco") {
      const open = 0.5 + 0.5 * Math.sin(t * 3 + s.bob); // garras abrem e fecham
      ctx.fillStyle = hull; ctx.strokeStyle = COLORS.ink;
      for (const d of [-1, 1]) { // duas garras articuladas sob o casco
        ctx.beginPath(); ctx.moveTo(d * px(0.3), px(0.2)); ctx.lineTo(d * px(0.62 + 0.12 * open), px(0.5)); ctx.lineTo(d * px(0.38 + 0.1 * open), px(0.72)); ctx.lineTo(d * px(0.3), px(0.55)); ctx.lineTo(d * px(0.18), px(0.3)); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      ctx.beginPath(); ctx.moveTo(-px(0.9), 0); ctx.lineTo(-px(0.5), -px(0.42)); ctx.lineTo(px(0.5), -px(0.42)); ctx.lineTo(px(0.9), 0); ctx.lineTo(px(0.5), px(0.38)); ctx.lineTo(-px(0.5), px(0.38)); ctx.closePath(); ctx.fill(); ctx.stroke(); // casco hexagonal
      ctx.fillStyle = col; for (let i = -2; i <= 2; i++) ctx.fillRect(i * px(0.28) - px(0.08), -px(0.3), px(0.16), px(0.1)); // placas vermelhas
      ctx.fillStyle = "#ffe0a0"; ctx.beginPath(); ctx.arc(0, px(0.06), px(0.14), 0, 7); ctx.fill(); ctx.stroke(); // olho/farol
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, px(0.06), px(0.06), 0, 7); ctx.fill();
    } else if (s.kind === "emboscada") {
      const pulse = 0.6 + 0.4 * Math.sin(t * 4 + s.bob);
      ctx.fillStyle = shield ? "#a79bb8" : "#2a1740"; // asa-delta furtiva com espinhos
      ctx.beginPath(); ctx.moveTo(px(0.95), 0); ctx.lineTo(px(0.2), -px(0.18)); ctx.lineTo(-px(0.55), -px(0.55)); ctx.lineTo(-px(0.4), -px(0.1)); ctx.lineTo(-px(0.85), 0); ctx.lineTo(-px(0.4), px(0.1)); ctx.lineTo(-px(0.55), px(0.55)); ctx.lineTo(px(0.2), px(0.18)); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(px(0.1), -px(0.22)); ctx.lineTo(-px(0.45), -px(0.45)); ctx.moveTo(px(0.1), px(0.22)); ctx.lineTo(-px(0.45), px(0.45)); ctx.stroke();
      ctx.fillStyle = `rgba(255,70,200,${0.5 + 0.5 * pulse})`; ctx.strokeStyle = COLORS.ink; ctx.lineWidth = 2; // olho que brilha
      ctx.beginPath(); ctx.ellipse(px(0.28), 0, px(0.26), px(0.09), 0, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(px(0.32), 0, px(0.04), 0, 7); ctx.fill();
    } else { // apoio
      ctx.fillStyle = shield ? "#9aa0aa" : "#5a4a24";
      ctx.beginPath(); ctx.ellipse(0, 0, px(0.85), px(0.45), 0, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = col; ctx.fillRect(-px(0.28), -px(0.09), px(0.56), px(0.18)); ctx.fillRect(-px(0.09), -px(0.28), px(0.18), px(0.56)); // cruz
    }
    ctx.lineJoin = "miter";
  }
  function drawSupps() {
    for (const s of game.supps) {
      const van = s.state === "vanishing" ? Math.min(1, s.vanishT / Sim.CFG.vanishSec) : 0;
      const x = px(s.x), y = px(s.y) + Math.sin(s.bob) * 3, col = COLORS[s.kind];
      ctx.save(); ctx.globalAlpha = 1 - van;
      // linha de ameaça
      ctx.save(); ctx.strokeStyle = col; ctx.globalAlpha = 0.5 * (1 - van); ctx.lineWidth = 2; ctx.setLineDash([4, 6]);
      ctx.beginPath(); ctx.moveTo(x, y);
      if (s.kind === "cerco" && s.target) ctx.lineTo(px(s.target.x), px(s.target.y));
      else if (s.kind === "emboscada" && aimPos(s)) { const a = aimPos(s); ctx.lineTo(px(a.x), px(a.y)); }
      else ctx.moveTo(x, y);
      ctx.stroke(); ctx.restore();
      // corpo
      ctx.save(); ctx.translate(x, y); if (van) ctx.scale(1 + van * 0.5, 1 + van * 0.5);
      drawSuppBody(s, col);
      if (s.firing > 0) { ctx.save(); ctx.fillStyle = `rgba(255,230,140,${s.firing / 0.3})`; ctx.beginPath(); ctx.arc(-px(0.9), 0, px(0.3 + (0.3 - s.firing)), 0, 7); ctx.fill(); ctx.restore(); }
      // cabo (ponto fraco)
      if (s.cable > 0) {
        ctx.strokeStyle = "#222"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, px(0.4)); ctx.lineTo(0, px(1.1)); ctx.stroke();
        ctx.fillStyle = "#ffd34a"; ctx.beginPath(); ctx.arc(0, px(1.1), px(0.28), 0, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#222"; ctx.font = "bold 12px system-ui"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(s.cable, 0, px(1.1) + 1);
      }
      // anel: círculo de fundo + arco que fecha (traçado distingue o tipo, não só a cor)
      if (s.def.Ta > 0) {
        const R = px(1.35);
        ctx.lineWidth = 5; ctx.strokeStyle = "rgba(0,0,0,.25)"; ctx.setLineDash([]);
        ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.stroke();
        ctx.strokeStyle = col; ringStyle(s.kind);
        ctx.beginPath(); ctx.arc(0, 0, R, -Math.PI / 2, -Math.PI / 2 + s.q * Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
      } else {
        ctx.strokeStyle = col; ringStyle("apoio"); ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, 0, px(1.1), 0, 7); ctx.stroke(); ctx.setLineDash([]);
      }
      { const lbl = s.kind === "cerco" ? "CERCO" : s.kind === "emboscada" ? "EMBOSCADA" : "APOIO";
        ctx.font = "bold 14px system-ui"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineWidth = 4; ctx.strokeStyle = "rgba(20,14,8,.9)"; ctx.lineJoin = "round";
        ctx.strokeText(lbl, 0, -px(1.6)); ctx.fillStyle = "#fff"; ctx.fillText(lbl, 0, -px(1.6)); ctx.lineJoin = "miter"; }
      ctx.restore();
      ctx.restore();
    }
    // apoio -> escudo
    for (const a of game.supps) if (a.kind === "apoio") {
      for (const s of game.supps) if (s !== a && s.shielded && Math.hypot(a.x - s.x, a.y - s.y) < 8) {
        ctx.save(); ctx.strokeStyle = COLORS.apoio; ctx.globalAlpha = 0.6; ctx.setLineDash([3, 6]); ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(px(a.x), px(a.y)); ctx.lineTo(px(s.x), px(s.y)); ctx.stroke(); ctx.restore();
      }
    }
  }

  // ---------- Equipamento de Campo: identidade visual ----------
  const GEAR_VIS = {
    cortador: { color: "#ff7a2a", dark: "#8a3200", name: "CORTADOR" },
    arnes: { color: "#35c8ff", dark: "#0b5f80", name: "ARNÊS" },
    otica: { color: "#a56bff", dark: "#43208a", name: "ÓTICA" },
  };
  function gearIcon(id, cx, cy, r) { // ícone em disco colorido: tesoura / escudo-asa / mira
    const v = GEAR_VIS[id];
    ctx.save(); ctx.translate(cx, cy);
    ctx.fillStyle = v.color; ctx.strokeStyle = v.dark; ctx.lineWidth = Math.max(2, r * 0.12);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "#fff"; ctx.fillStyle = "#fff"; ctx.lineWidth = Math.max(2, r * 0.16); ctx.lineCap = "round";
    if (id === "cortador") { // tesoura
      ctx.beginPath(); ctx.moveTo(-r * 0.55, -r * 0.5); ctx.lineTo(r * 0.55, r * 0.45); ctx.moveTo(-r * 0.55, r * 0.5); ctx.lineTo(r * 0.55, -r * 0.45); ctx.stroke();
      ctx.beginPath(); ctx.arc(-r * 0.5, -r * 0.5, r * 0.16, 0, 7); ctx.arc(-r * 0.5, r * 0.5, r * 0.16, 0, 7); ctx.stroke();
    } else if (id === "arnes") { // escudo com asa
      ctx.beginPath(); ctx.moveTo(0, -r * 0.65); ctx.lineTo(r * 0.5, -r * 0.35); ctx.lineTo(r * 0.4, r * 0.25); ctx.lineTo(0, r * 0.65); ctx.lineTo(-r * 0.4, r * 0.25); ctx.lineTo(-r * 0.5, -r * 0.35); ctx.closePath(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-r * 0.3, 0); ctx.lineTo(r * 0.3, 0); ctx.moveTo(0, -r * 0.3); ctx.lineTo(0, r * 0.3); ctx.stroke();
    } else { // mira
      ctx.beginPath(); ctx.arc(0, 0, r * 0.45, 0, 7); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-r * 0.75, 0); ctx.lineTo(-r * 0.2, 0); ctx.moveTo(r * 0.2, 0); ctx.lineTo(r * 0.75, 0); ctx.moveTo(0, -r * 0.75); ctx.lineTo(0, -r * 0.2); ctx.moveTo(0, r * 0.2); ctx.lineTo(0, r * 0.75); ctx.stroke();
    }
    ctx.restore();
  }
  // Marcas no biplano: cada item muda a aparência do avião e dos tiros, para dar para ver o que está equipado
  function drawPlaneGear(p, alpha) {
    const t = game.tick / 60;
    ctx.save(); ctx.translate(px(p.x), px(p.y)); ctx.globalAlpha = alpha;
    if (p.gear.Asa) { // Arnês: escudo energético (cheio = pronto; tracejado e fraco = recarregando) e rastro de velocidade
      const v = GEAR_VIS.arnes, fx = Sim.gearFx(p), ready = p.absorbCd <= 0, k = 1 - Math.max(0, p.absorbCd) / fx.absorbSec;
      ctx.lineWidth = ready ? 4 : 2.5; ctx.strokeStyle = ready ? v.color : "rgba(53,200,255,.45)";
      if (ready) { ctx.shadowColor = v.color; ctx.shadowBlur = 18; ctx.fillStyle = `rgba(53,200,255,${0.12 + 0.06 * Math.sin(t * 5)})`; }
      else { ctx.setLineDash([6, 6]); ctx.fillStyle = "rgba(0,0,0,0)"; }
      ctx.beginPath(); ctx.ellipse(0, 0, px(1.25), px(0.95), 0, 0, 7); ctx.fill(); ctx.stroke();
      ctx.setLineDash([]); ctx.shadowBlur = 0;
      if (!ready) { ctx.strokeStyle = v.color; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(0, 0, px(1.25), px(0.95), 0, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2); ctx.stroke(); }
      ctx.strokeStyle = "rgba(53,200,255,.55)"; ctx.lineWidth = 2; // rastro
      for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(-px(1.0), px(i * 0.3)); ctx.lineTo(-px(1.0 + 0.5 + 0.2 * Math.abs(Math.sin(t * 9 + i))), px(i * 0.3)); ctx.stroke(); }
    }
    if (p.gear.Mira) {
      const v = GEAR_VIS[p.gear.Mira.id];
      if (p.gear.Mira.id === "cortador") { // lâmina serrilhada brilhante no nariz
        ctx.fillStyle = v.color; ctx.strokeStyle = v.dark; ctx.lineWidth = 2; ctx.shadowColor = v.color; ctx.shadowBlur = 12;
        ctx.beginPath(); ctx.moveTo(px(0.8), -px(0.28)); ctx.lineTo(px(1.5), -px(0.12)); ctx.lineTo(px(1.15), -px(0.04)); ctx.lineTo(px(1.5), px(0.08)); ctx.lineTo(px(1.1), px(0.14)); ctx.lineTo(px(1.45), px(0.3)); ctx.lineTo(px(0.8), px(0.2)); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.shadowBlur = 0;
      } else { // Ótica: cano longo com luneta (sem linha de mira)
        ctx.fillStyle = v.dark; ctx.fillRect(px(0.8), -px(0.06), px(0.9), px(0.12));
        ctx.fillStyle = v.color; ctx.strokeStyle = v.dark; ctx.lineWidth = 2; ctx.fillRect(px(0.95), -px(0.26), px(0.5), px(0.16)); ctx.strokeRect(px(0.95), -px(0.26), px(0.5), px(0.16));
        ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(px(1.45), -px(0.18), px(0.07), 0, 7); ctx.fill();
      }
    }
    ctx.restore();
  }
  let gearFly = null; // ícone que voa do cartão da Oficina até o biplano ao equipar
  function drawGearFly() {
    if (!gearFly) return;
    const k = Math.min(1, gearFly.t / 0.7), e = k * k * (3 - 2 * k), p = game.player;
    const x = gearFly.x0 + (px(p.x) - gearFly.x0) * e, y = gearFly.y0 + (px(p.y) - gearFly.y0) * e - Math.sin(k * Math.PI) * 90;
    ctx.save(); ctx.globalAlpha = 1 - k * 0.3; gearIcon(gearFly.id, x, y, 26 * (1 - k * 0.4)); ctx.restore();
  }

  // Biplano detalhado (nariz para +x; `o.left` espelha para a esquerda): fuselagem afilada, asas superior e inferior
  // com montantes e tirantes, leme e profundor, cabine com piloto, capô, hélice girando e trem de pouso com rodas.
  function biplane(o) {
    const wingC = o.flash ? "#fff" : o.wing, bodyC = o.flash ? "#fff" : o.body, ink = COLORS.ink, tk = game.tick;
    ctx.save(); ctx.translate(px(o.x), px(o.y)); if (o.ang) ctx.rotate(o.ang); if (o.left) ctx.scale(-1, 1); if (o.flipY) ctx.scale(1, -1); ctx.scale(o.s || 1, o.s || 1);
    ctx.globalAlpha = o.alpha === undefined ? 1 : o.alpha; ctx.lineWidth = 2.2; ctx.strokeStyle = ink; ctx.lineJoin = "round";
    const P = (x, y) => [px(x), px(y)];
    const poly = (pts, fill) => { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(px(x), px(y)) : ctx.moveTo(px(x), px(y)))); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.stroke(); };
    // trem de pouso (atrás das asas)
    ctx.beginPath(); ctx.moveTo(...P(0.18, 0.1)); ctx.lineTo(...P(0.3, 0.42)); ctx.moveTo(...P(-0.02, 0.1)); ctx.lineTo(...P(0.3, 0.42)); ctx.stroke();
    ctx.fillStyle = "#2a2420"; ctx.beginPath(); ctx.arc(...P(0.3, 0.46), px(0.11), 0, 7); ctx.fill(); ctx.stroke();
    // empenagem: leme (fin) e profundor
    poly([[-0.62, -0.06], [-0.98, -0.5], [-1.0, -0.02], [-0.7, 0.02]], bodyC);
    poly([[-0.72, -0.02], [-1.08, 0.0], [-1.04, 0.1], [-0.68, 0.1]], wingC);
    // asa inferior
    poly([[-0.45, 0.2], [0.42, 0.2], [0.46, 0.32], [-0.45, 0.32]], wingC);
    // fuselagem
    ctx.beginPath(); ctx.moveTo(...P(0.85, -0.08)); ctx.bezierCurveTo(...P(0.6, -0.24), ...P(0, -0.22), ...P(-0.7, -0.05)); ctx.lineTo(...P(-0.98, -0.02)); ctx.lineTo(...P(-0.98, 0.06));
    ctx.bezierCurveTo(...P(-0.4, 0.2), ...P(0.5, 0.24), ...P(0.85, 0.1)); ctx.closePath(); ctx.fillStyle = bodyC; ctx.fill(); ctx.stroke();
    // capô (nariz) e aberturas de motor
    poly([[0.58, -0.17], [0.88, -0.1], [0.88, 0.1], [0.58, 0.19]], o.cowl || "#8a8f98");
    ctx.beginPath(); ctx.moveTo(...P(0.66, -0.06)); ctx.lineTo(...P(0.66, 0.08)); ctx.moveTo(...P(0.74, -0.05)); ctx.lineTo(...P(0.74, 0.07)); ctx.lineWidth = 1.2; ctx.stroke(); ctx.lineWidth = 2.2;
    // faixa / emblema
    ctx.fillStyle = o.mark; ctx.beginPath(); ctx.arc(...P(-0.35, 0.0), px(0.09), 0, 7); ctx.fill(); ctx.stroke();
    if (o.stripe) { ctx.fillStyle = o.stripe; ctx.fillRect(...P(-0.2, -0.17), px(0.14), px(0.34)); }
    // cabine aberta com piloto
    ctx.fillStyle = "#1c1814"; ctx.beginPath(); ctx.ellipse(...P(0.12, -0.17), px(0.16), px(0.06), 0, 0, 7); ctx.fill();
    ctx.fillStyle = o.skin || "#e8b98a"; ctx.beginPath(); ctx.arc(...P(0.1, -0.27), px(0.09), 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = o.helmet || "#3a2f25"; ctx.beginPath(); ctx.arc(...P(0.1, -0.29), px(0.09), Math.PI, 0); ctx.fill();
    ctx.fillStyle = "#bfe3f0"; ctx.fillRect(...P(0.2, -0.3), px(0.05), px(0.1)); // óculos
    ctx.strokeStyle = "#e8e0c8"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(...P(0.02, -0.26)); ctx.quadraticCurveTo(...P(-0.2, -0.3 + Math.sin(tk / 4) * 0.04), ...P(-0.4, -0.22 + Math.sin(tk / 4 + 1) * 0.06)); ctx.stroke(); // cachecol ao vento
    ctx.strokeStyle = ink; ctx.lineWidth = 2.2;
    // montantes e tirantes entre as asas
    ctx.beginPath(); ctx.moveTo(...P(-0.38, -0.42)); ctx.lineTo(...P(-0.38, 0.2)); ctx.moveTo(...P(0.36, -0.42)); ctx.lineTo(...P(0.36, 0.2)); ctx.stroke();
    ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(...P(-0.38, -0.42)); ctx.lineTo(...P(0.36, 0.2)); ctx.moveTo(...P(0.36, -0.42)); ctx.lineTo(...P(-0.38, 0.2)); ctx.stroke(); ctx.lineWidth = 2.2;
    // asa superior (por cima de tudo)
    poly([[-0.5, -0.5], [0.5, -0.5], [0.54, -0.38], [-0.5, -0.38]], wingC);
    ctx.fillStyle = o.mark; ctx.beginPath(); ctx.arc(...P(0.08, -0.44), px(0.05), 0, 7); ctx.fill();
    // hélice: disco borrado + pá visível
    ctx.save(); ctx.translate(...P(0.92, 0)); ctx.fillStyle = "rgba(230,230,230,.28)"; ctx.beginPath(); ctx.ellipse(0, 0, px(0.05), px(0.5), 0, 0, 7); ctx.fill();
    const bl = Math.cos(tk * 1.7) * px(0.5); ctx.strokeStyle = ink; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(0, -bl); ctx.lineTo(0, bl); ctx.stroke();
    ctx.fillStyle = "#c9a23a"; ctx.beginPath(); ctx.arc(0, 0, px(0.05), 0, 7); ctx.fill(); ctx.restore();
    ctx.restore();
  }
  function drawPlane(x, y, vy, alpha) {
    biplane({ x, y, ang: vy * 0.18, alpha, body: "#3b6ea5", wing: "#e6d27a", mark: "#f3f6fa", stripe: "#f3f6fa", cowl: "#b8bcc4", s: 1.0 });
  }
  // Sombra do biplano no chão, proporcional à altura: longe do chão = grande, clara, difusa e no fundo da faixa;
  // perto = pequena, nítida e 100% sólida, e desce junto com o avião (a posição varia com a proximidade).
  function drawPlaneShadow(p) {
    const lo = 4, hi = Sim.GROUND_Y + 1.5; // altura (y do avião) em que a proximidade vai de 0 a 1
    const t = Math.min(1, Math.max(0, (p.y - lo) / (hi - lo)));
    const k = t * t * (3 - 2 * t); // proximidade suavizada
    const sy = (Sim.GROUND_Y + 0.8) + (Math.min(Sim.H - 0.35, Math.max(Sim.GROUND_Y + 0.6, p.y + 0.55)) - (Sim.GROUND_Y + 0.8)) * k;
    const rx = px(2.3 - 1.5 * k), ry = rx * 0.2; // difusa e grande no alto, justa embaixo
    const alpha = 0.12 + 0.88 * k; // 100% sólida quando encostada
    const hard = k >= 0.995 ? 1 : k * 0.85; // fração sólida do raio; o resto é penumbra
    ctx.save(); ctx.translate(px(p.x), px(sy)); ctx.scale(1, ry / rx);
    if (hard >= 1) { ctx.fillStyle = "#14100b"; ctx.beginPath(); ctx.arc(0, 0, rx, 0, 7); ctx.fill(); }
    else {
      const g = ctx.createRadialGradient(0, 0, rx * hard * 0.9, 0, 0, rx);
      g.addColorStop(0, `rgba(20,16,11,${alpha})`); g.addColorStop(1, "rgba(20,16,11,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rx, 0, 7); ctx.fill();
    }
    ctx.restore();
  }
  let lastPY = 0;
  function drawActors() {
    const p = game.player;
    drawPlaneShadow(p);
    const W_ = game.world, flash = (h, base) => (h.flash > 0 ? "#ffffff" : base); // piscar branco ao levar tiro
    // barra de vida: só aparece depois do primeiro tiro (mostra que o inimigo resiste)
    const hpBar = (x, y, h) => {
      if (h.hp >= h.max) return;
      const w = 44, bx = px(x) - w / 2, by = px(y) - 34;
      ctx.fillStyle = "rgba(0,0,0,.6)"; ctx.fillRect(bx - 1, by - 1, w + 2, 7);
      ctx.fillStyle = "#e84a4a"; ctx.fillRect(bx, by, w * Math.max(0, h.hp / h.max), 5);
    };
    W_.each(["raider", "pos", "hp"], (id, r, pos, h) => {
      biplane({ x: pos.x, y: pos.y, left: true, flash: h.flash > 0, body: "#8c2f2f", wing: "#4a2a2a", mark: "#1c1814", stripe: "#e0b13a", cowl: "#5a5f66", helmet: "#1c1814", s: 0.9 });
      hpBar(pos.x, pos.y, h);
    });
    // mergulhadores: telégrafo (mira acompanha, depois trava numa linha fixa) e investida reta
    W_.each(["diver", "pos", "vel", "hp"], (id, d, pos, vel, h) => {
      const pulse = 0.5 + 0.5 * Math.sin(game.tick / 3);
      const toP = Math.atan2(game.player.y - pos.y, game.player.x - pos.x);
      if (d.state === "warn") {
        { const t = performance.now() / 1000; ctx.save(); ctx.strokeStyle = `rgba(190,200,215,${0.65 + 0.25 * Math.sin(t * 12)})`; ctx.lineWidth = 3.5; ctx.setLineDash([6, 5]); // blindagem: sem dano enquanto telegrafa
          ctx.beginPath(); ctx.arc(px(pos.x), px(pos.y), px(0.95), 0, 7); ctx.stroke(); ctx.restore(); }
        const ax = d.locked ? d.dx : Math.cos(toP), ay = d.locked ? d.dy : Math.sin(toP);
        ctx.save(); ctx.strokeStyle = d.locked ? `rgba(255,40,60,${0.55 + 0.45 * pulse})` : "rgba(255,160,60,.45)";
        ctx.lineWidth = d.locked ? 4 : 2; ctx.setLineDash(d.locked ? [] : [8, 8]);
        ctx.beginPath(); ctx.moveTo(px(pos.x), px(pos.y)); ctx.lineTo(px(pos.x + ax * 40), px(pos.y + ay * 40)); ctx.stroke(); ctx.restore();
      }
      const ang = d.state === "dive" ? Math.atan2(vel.vy, vel.vx) : d.locked ? Math.atan2(d.dy, d.dx) : toP;
      biplane({ x: pos.x, y: pos.y, ang, flipY: Math.cos(ang) < 0, flash: h.flash > 0, body: d.state === "dive" ? "#e07a2b" : "#b8621f", wing: "#5a3b22", mark: "#1c1814", stripe: "#f3e2b3", cowl: "#5a5f66", helmet: "#1c1814", s: 0.95 });
      if (d.state === "dive") { ctx.save(); ctx.translate(px(pos.x), px(pos.y)); ctx.rotate(ang); ctx.strokeStyle = "rgba(255,200,120,.7)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-px(1.1), 0); ctx.lineTo(-px(2.6), 0); ctx.stroke(); ctx.restore(); }
      hpBar(pos.x, pos.y, h);
    });
    // atiradores de linha: telégrafo horizontal (segue Olivia, depois trava) e rajada em linha reta
    W_.each(["liner", "pos", "hp"], (id, l, pos, h) => {
      const pulse = 0.5 + 0.5 * Math.sin(game.tick / 3);
      if (l.state === "aim" || l.state === "fire") {
        const fire = l.state === "fire";
        ctx.save();
        ctx.strokeStyle = fire ? "rgba(255,40,60,.9)" : l.locked ? `rgba(255,40,60,${0.55 + 0.45 * pulse})` : "rgba(255,160,60,.45)";
        ctx.lineWidth = fire ? 5 : l.locked ? 4 : 2; ctx.setLineDash(l.locked || fire ? [] : [8, 8]);
        ctx.beginPath(); ctx.moveTo(px(pos.x - 0.9), px(pos.y)); ctx.lineTo(0, px(pos.y)); ctx.stroke(); ctx.restore();
      }
      biplane({ x: pos.x, y: pos.y, left: true, flash: h.flash > 0, body: l.state === "fire" ? "#7a2f9a" : "#55407a", wing: "#2f2548", mark: "#e0b13a", stripe: "#e0b13a", cowl: "#3a3f46", helmet: "#1c1814", s: 1.15 });
      ctx.save(); ctx.translate(px(pos.x), px(pos.y)); ctx.fillStyle = COLORS.ink; ctx.fillRect(-px(1.35), px(0.0), px(0.55), px(0.14)); // canhão pesado sob o nariz, apontado para a esquerda
      if (l.state === "aim" || l.state === "fire") { ctx.fillStyle = l.state === "fire" ? "#ffd24a" : "rgba(255,160,60,.8)"; ctx.beginPath(); ctx.arc(-px(1.38), px(0.07), px(0.1), 0, 7); ctx.fill(); }
      ctx.restore();
      hpBar(pos.x, pos.y, h);
    });
    W_.each(["shot", "pos"], (id, sh, pos) => {
      const x = px(pos.x), y = px(pos.y);
      if (sh.tag === "otica") { // feixe longo roxo com brilho: atravessa o 1º inimigo
        ctx.save(); ctx.shadowColor = "#a56bff"; ctx.shadowBlur = 14; ctx.fillStyle = "#a56bff"; ctx.fillRect(x - 30, y - 3, 46, 6);
        ctx.fillStyle = "#fff"; ctx.fillRect(x - 24, y - 1.2, 38, 2.4); ctx.restore();
      } else if (sh.tag === "cortador") { // lâmina laranja em losango
        ctx.save(); ctx.shadowColor = "#ff7a2a"; ctx.shadowBlur = 10; ctx.fillStyle = "#ff7a2a"; ctx.strokeStyle = "#8a3200"; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(x - 12, y); ctx.lineTo(x, y - 7); ctx.lineTo(x + 12, y); ctx.lineTo(x, y + 7); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
      } else {
        ctx.fillStyle = COLORS.mine; ctx.strokeStyle = "#2c7a8a"; ctx.lineWidth = 1.5;
        ctx.fillRect(x - 9, y - 2.5, 18, 5); ctx.strokeRect(x - 9, y - 2.5, 18, 5);
      }
    });
    {
      const blink = p.invuln > 0 && ((game.tick / 4) | 0) % 2;
      drawPlane(p.x, p.y, 0, p.stun > 0 ? 1 : blink ? 0.35 : 1);
      drawPlaneGear(p, p.stun > 0 ? 1 : blink ? 0.35 : 1);
      drawGearFly();
      if (p.stun > 0) { // congelada: clarão branco e anel de impacto
        ctx.save(); ctx.globalAlpha = 0.7; ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(px(p.x), px(p.y), px(0.8), 0, 7); ctx.fill();
        ctx.globalAlpha = 1; ctx.strokeStyle = "#e33"; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(px(p.x), px(p.y), px(1.2 + (1 - p.stun / Sim.CFG.stunSec) * 0.8), 0, 7); ctx.stroke(); ctx.restore();
      }
    }
    drawHitboxes();
    // balas inimigas: núcleo claro + halo magenta (perigo reservado)
    W_.each(["bullet", "pos"], (id, b, pos) => {
      if (b.line) { // bala da rajada em linha: cápsula horizontal
        ctx.fillStyle = COLORS.danger; ctx.fillRect(px(pos.x) - 14, px(pos.y) - 5, 28, 10);
        ctx.fillStyle = COLORS.dangerCore; ctx.fillRect(px(pos.x) - 10, px(pos.y) - 2, 20, 4);
        return;
      }
      ctx.fillStyle = COLORS.danger; ctx.beginPath(); ctx.arc(px(pos.x), px(pos.y), 9, 0, 7); ctx.fill();
      ctx.fillStyle = COLORS.dangerCore; ctx.beginPath(); ctx.arc(px(pos.x), px(pos.y), 4, 0, 7); ctx.fill();
    });
    if (gearRing) { // onda de choque colorida ao equipar / absorver
      const k = gearRing.t / 0.6;
      ctx.save(); ctx.strokeStyle = gearRing.color; ctx.globalAlpha = 1 - k; ctx.lineWidth = 6 * (1 - k) + 1;
      ctx.beginPath(); ctx.arc(px(p.x), px(p.y), px(0.8 + k * 4), 0, 7); ctx.stroke(); ctx.restore();
    }
    if (orderFx) {
      const k = 1 - orderFx.t / 0.4;
      ctx.save(); ctx.strokeStyle = `rgba(255,208,74,${0.8 * (1 - k)})`; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(px(orderFx.x), px(orderFx.y), px(orderFx.r * (0.3 + 0.7 * k)), 0, 7); ctx.stroke(); ctx.restore();
    }
    for (const pt of particles) { ctx.globalAlpha = Math.max(0, pt.t * 2); ctx.fillStyle = pt.color; ctx.fillRect(px(pt.x) - (pt.s || 4) / 2, px(pt.y) - (pt.s || 4) / 2, pt.s || 4, pt.s || 4); }
    ctx.globalAlpha = 1;
  }

  function pip(x, y, n, max, color, label) {
    ctx.fillStyle = "rgba(20,14,8,.75)"; ctx.fillText(label, x, y + 11);
    for (let i = 0; i < max; i++) {
      ctx.fillStyle = i < n ? color : "rgba(0,0,0,.2)"; ctx.fillRect(x + 92 + i * 20, y, 16, 14);
      ctx.strokeStyle = COLORS.ink; ctx.lineWidth = 1.5; ctx.strokeRect(x + 92 + i * 20, y, 16, 14);
    }
  }

  // Equipamento de Campo atual: chip grande e colorido por encaixe, com ícone e nome, logo abaixo do painel esquerdo
  function drawGear(p) {
    const items = Object.values(p.gear);
    ctx.save(); ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
    items.forEach((it, i) => {
      const v = GEAR_VIS[it.id], y = 94 + i * 46, w = 228;
      ctx.fillStyle = "rgba(255,248,230,.92)"; ctx.fillRect(8, y, w, 40);
      ctx.fillStyle = v.color; ctx.fillRect(8, y, 6, 40);
      ctx.strokeStyle = v.dark; ctx.lineWidth = 2; ctx.strokeRect(8, y, w, 40);
      gearIcon(it.id, 40, y + 20, 15);
      ctx.fillStyle = COLORS.ink; ctx.font = "bold 13px system-ui"; ctx.fillText(it.label, 62, y + 17);
      ctx.font = "11px system-ui"; ctx.fillStyle = "rgba(20,14,8,.75)"; ctx.fillText(it.id === "arnes" ? (p.absorbCd > 0 ? `recarregando ${Math.ceil(p.absorbCd)} s` : "escudo pronto") : it.slot, 62, y + 32);
      if (it.id === "arnes") { const k = 1 - Math.max(0, p.absorbCd) / it.absorbSec; ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.fillRect(150, y + 26, 70, 6); ctx.fillStyle = k >= 1 ? v.color : "#c5942a"; ctx.fillRect(150, y + 26, 70 * k, 6); }
    });
    ctx.restore();
  }
  // Oficina de Campo: aviso "chegando" e, depois, cartão grande com ícone; o jogo não pausa.
  // O cartão é desenhado em coordenadas locais e ampliado (WS_SCALE) para ser legível no celular; no toque ele fica
  // no meio do campo, liberando a faixa de baixo para os botões EQUIPAR / DEVOLVER.
  function drawWorkshop() {
    const ws = game.workshop;
    if (!ws) return;
    const v = GEAR_VIS[ws.item.id], t = performance.now() / 1000, f = touch.on ? 1.65 : 1.3;
    ctx.save();
    if (ws.wait > 0) { // aviso: contagem antes de abrir (sem escolha ainda)
      const w = 360, h = 56, x = FW / 2 - (w * f) / 2, y = touch.on ? FH * 0.5 - (h * f) / 2 : FH - 150 - 20 * f;
      ctx.translate(x, y); ctx.scale(f, f);
      ctx.fillStyle = "rgba(255,248,230,.94)"; ctx.fillRect(0, 0, w, h); ctx.strokeStyle = v.color; ctx.lineWidth = 3; ctx.strokeRect(0, 0, w, h);
      gearIcon(ws.item.id, 32, h / 2, 18 + 2 * Math.sin(t * 6));
      ctx.textAlign = "left"; ctx.fillStyle = COLORS.ink; ctx.font = "bold 15px system-ui"; ctx.fillText(`Oficina de Campo chegando…`, 62, 24);
      ctx.font = "13px system-ui"; ctx.fillText(`${ws.carrier} traz um item · abre em ${Math.ceil(ws.wait)} s`, 62, 44);
      ctx.fillStyle = v.color; ctx.fillRect(0, h - 5, w * (1 - ws.wait / Sim.CFG.workshopDelay), 5);
      ctx.restore(); return;
    }
    const w = 600, h = 140, x = FW / 2 - (w * f) / 2, y = touch.on ? FH * 0.5 - (h * f) / 2 : FH - h * f - 60;
    ctx.translate(x, y); ctx.scale(f, f);
    ctx.fillStyle = "rgba(255,248,230,.98)"; ctx.fillRect(0, 0, w, h);
    ctx.shadowColor = v.color; ctx.shadowBlur = 14 + 6 * Math.sin(t * 5); ctx.strokeStyle = v.color; ctx.lineWidth = 4; ctx.strokeRect(0, 0, w, h); ctx.shadowBlur = 0;
    ctx.fillStyle = v.color; ctx.fillRect(0, 0, 128, h); // painel colorido com o ícone grande
    gearIcon(ws.item.id, 64, 60, 42 + 2 * Math.sin(t * 5));
    ctx.fillStyle = "#fff"; ctx.font = "bold 14px system-ui"; ctx.textAlign = "center"; ctx.fillText(v.name, 64, h - 14);
    ctx.textAlign = "left"; ctx.fillStyle = COLORS.ink; ctx.font = "bold 14px system-ui";
    ctx.fillText(`OFICINA DE CAMPO · ${ws.carrier} traz:`, 144, 24);
    ctx.font = "bold 21px system-ui"; ctx.fillStyle = v.dark; ctx.fillText(`${ws.item.label} (${ws.item.slot})`, 144, 52);
    ctx.font = "bold 15px system-ui"; ctx.fillStyle = "#2b6a3a"; ctx.fillText(`+ ${ws.item.strong}`, 144, 76);
    ctx.fillStyle = "#a5391f"; ctx.fillText(`− ${ws.item.weak}`, 144, 98);
    ctx.fillStyle = COLORS.ink; ctx.font = "bold 14px system-ui";
    ctx.fillText(touch.on ? `Toque EQUIPAR ou DEVOLVER (+${Sim.CFG.workshopReturnBonus} de Nota) · sem escolha: Equipar` : `[E] Equipar   [F] Devolver (+${Sim.CFG.workshopReturnBonus} de Nota)   sem escolha: Equipar`, 144, 124);
    ctx.fillStyle = "rgba(0,0,0,.2)"; ctx.fillRect(0, h - 6, w, 6);
    ctx.fillStyle = v.color; ctx.fillRect(0, h - 6, w * Math.max(0, ws.left) / Sim.CFG.workshopSec, 6);
    ctx.restore();
  }
  function drawHUD() {
    const p = game.player, seg = Sim.segmentAt(game.tick);
    const hk = touch.on ? 1.8 : 1, hc = touch.on ? 1.7 : 1; // HUD maior no celular: cantos e centro crescem a partir da própria borda
    ctx.save(); ctx.scale(hk, hk);
    ctx.font = "bold 14px system-ui"; ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "rgba(255,248,230,.8)"; ctx.fillRect(8, 8, 235, 78);
    pip(16, 16, p.armor, Sim.CFG.armorMax, p.armor <= 1 ? "#d9452f" : "#3a9a4a", "Resistência");
    pip(16, 38, p.orders, Sim.CFG.ordersMax, "#d09a2a", "Ordens [Q]");
    ctx.font = "11px system-ui"; ctx.fillStyle = "rgba(20,14,8,.75)"; // descrição logo abaixo da Ordem
    ctx.fillText(`Limpa balas e fere ${Sim.CFG.orderDamage} (raio ${Sim.CFG.orderRadius} u)`, 16, 72);
    ctx.font = "bold 14px system-ui";
    drawGear(p); ctx.restore(); // equipamento fica sob o bloco de Resistência/Ordens, na mesma escala
    ctx.save(); ctx.translate(FW / 2, 0); ctx.scale(hc, hc); ctx.translate(-FW / 2, 0);
    // φ e scroll
    const phi = Sim.phi(game);
    ctx.fillStyle = "rgba(255,248,230,.8)"; ctx.fillRect(FW / 2 - 170, 8, 340, 76);
    ctx.fillStyle = COLORS.ink; ctx.textAlign = "center";
    const name = seg ? seg.seg.name : "Fim";
    ctx.fillText(`${name}${seg ? `  ${Math.ceil(seg.left)} s` : ""}`, FW / 2, 27);
    ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.fillRect(FW / 2 - 150, 36, 300, 10);
    ctx.fillStyle = "#3b6ea5"; ctx.fillRect(FW / 2 - 150, 36, 300 * phi, 10);
    // peso perdido: o teto do φ cai e a barra ganha um trecho vermelho riscado que nunca volta
    if (game.lostW > 0) {
      const lw = 300 * (game.lostW / game.totalW), lx = FW / 2 + 150 - lw;
      ctx.fillStyle = "#b01818"; ctx.fillRect(lx, 36, lw, 10);
      ctx.strokeStyle = "rgba(255,255,255,.7)"; ctx.lineWidth = 2;
      for (let x = lx - 4; x < lx + lw; x += 7) { ctx.beginPath(); ctx.moveTo(Math.max(lx, x), 46); ctx.lineTo(Math.min(lx + lw, x + 8), 36); ctx.stroke(); }
    }
    ctx.strokeStyle = COLORS.ink; ctx.lineWidth = 1; ctx.strokeRect(FW / 2 - 150, 36, 300, 10);
    ctx.fillStyle = COLORS.ink; ctx.font = "12px system-ui";
    ctx.fillText(`Comboio φ ${(phi * 100) | 0}%  |  scroll ${Sim.scrollSpeed(game).toFixed(1)} u/s  |  dificuldade ×${Sim.intensity(game).toFixed(2)}`, FW / 2, 60);
    ctx.fillStyle = game.lostW > 0 ? "#b01818" : "#2b6a3a"; ctx.font = "bold 13px system-ui";
    ctx.fillText(game.lostW > 0 ? `✕ ${game.tele.lost} perdida(s): ${game.lostList.join(", ")} | teto de φ ${Math.round((1 - game.lostW / game.totalW) * 100)}%` : "Nenhuma perda", FW / 2, 78);
    ctx.restore();
    // toasts (abaixo do bloco central no celular)
    ctx.save(); if (touch.on) { ctx.translate(FW, 0); ctx.scale(hc, hc); ctx.translate(-FW, 0); }
    const toastY = touch.on ? 86 : 0;
    ctx.textAlign = "right"; ctx.font = "bold 14px system-ui";
    toasts.forEach((t, i) => {
      ctx.globalAlpha = Math.min(1, t.t);
      ctx.fillStyle = "rgba(255,248,230,.85)"; const w = ctx.measureText(t.text).width + 16;
      ctx.fillRect(FW - 8 - w, 8 + i * 26 + toastY, w, 22);
      ctx.fillStyle = /perdid|derrubado|destru/.test(t.text) ? "#b21c1c" : COLORS.ink;
      ctx.fillText(t.text, FW - 16, 24 + i * 26 + toastY);
    });
    ctx.globalAlpha = 1; ctx.restore();
    drawWorkshop();
    if (banner) {
      ctx.globalAlpha = Math.min(1, banner.t);
      if (banner.kind === "gear") {
        ctx.textAlign = "center"; ctx.font = "bold 40px system-ui"; ctx.lineWidth = 7; ctx.strokeStyle = "rgba(20,14,8,.85)"; ctx.fillStyle = banner.color;
        ctx.strokeText(banner.text, FW / 2, 150); ctx.fillText(banner.text, FW / 2, 150);
        if (banner.sub) { ctx.font = "bold 18px system-ui"; ctx.lineWidth = 4; ctx.fillStyle = "#fff"; ctx.strokeText(banner.sub, FW / 2, 182); ctx.fillText(banner.sub, FW / 2, 182); }
        ctx.globalAlpha = 1;
      } else {
      ctx.textAlign = "center"; ctx.font = "bold 44px system-ui"; ctx.fillStyle = banner.kind === "loss" ? "#d11" : banner.kind === "wave" ? "#8c2f2f" : "#2f6f5d";
      ctx.strokeStyle = "#fff"; ctx.lineWidth = banner.kind === "loss" ? 6 : 0;
      const txt = banner.kind === "loss" ? "✕ " + banner.text : banner.kind === "wave" ? "⚔ " + banner.text : "☁ " + banner.text;
      if (banner.kind === "loss") ctx.strokeText(txt, FW / 2, 150);
      ctx.fillText(txt, FW / 2, 150);
      ctx.globalAlpha = 1;
      }
    }
    if (paused) {
      ctx.fillStyle = "rgba(0,0,0,.5)"; ctx.fillRect(view.x0, view.y0, view.x1 - view.x0, view.y1 - view.y0);
      ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.font = "bold 40px system-ui"; ctx.fillText("PAUSADO (P)", FW / 2, FH / 2);
    }
  }

  // Tudo o que é jogo é recortado ao campo: fora dele só aparece cenário
  function inField(fn) { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, FW, FH); ctx.clip(); fn(); ctx.restore(); }
  let deadPattern = null;
  function drawDeadZone() {
    const x0 = view.x0, y0 = view.y0, x1 = view.x1, y1 = view.y1;
    if (x0 >= -0.5 && y0 >= -0.5) return; // sem área morta (proporção exata)
    ctx.save();
    ctx.beginPath(); ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.rect(0, 0, FW, FH);
    ctx.clip("evenodd");
    ctx.fillStyle = "rgba(16,11,7,.55)"; ctx.fillRect(x0, y0, x1 - x0, y1 - y0); // véu escuro
    if (!deadPattern) { // listras diagonais ("fora do jogo") num padrão em cache, em vez de centenas de linhas por quadro
      const pc = document.createElement("canvas"); pc.width = pc.height = 36; const px_ = pc.getContext("2d");
      px_.strokeStyle = "rgba(255,255,255,.07)"; px_.lineWidth = 6; px_.beginPath(); px_.moveTo(-6, 42); px_.lineTo(42, -6); px_.stroke();
      deadPattern = ctx.createPattern(pc, "repeat");
    }
    ctx.fillStyle = deadPattern; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    ctx.restore();
    ctx.save(); ctx.strokeStyle = "rgba(255,224,138,.85)"; ctx.lineWidth = 2; ctx.setLineDash([12, 8]);
    ctx.strokeRect(0, 0, FW, FH); ctx.restore();
    ctx.save(); ctx.fillStyle = "rgba(255,240,205,.85)"; ctx.font = "bold 12px system-ui"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    const label = "SÓ CENÁRIO · FORA DA ÁREA DE JOGO";
    if (x0 < -26) { ctx.save(); ctx.translate(x0 / 2 - 0, FH / 2); ctx.rotate(-Math.PI / 2); ctx.fillText(label, 0, 0); ctx.restore(); ctx.save(); ctx.translate((FW + x1) / 2, FH / 2); ctx.rotate(Math.PI / 2); ctx.fillText(label, 0, 0); ctx.restore(); }
    if (y0 < -20) { ctx.fillText(label, FW / 2, y0 / 2); ctx.fillText(label, FW / 2, (FH + y1) / 2); }
    ctx.restore();
  }

  function render() {
    const scroll = Sim.scrollSpeed(game);
    const t = game.tick * Sim.DT;
    ctx.setTransform(view.k, 0, 0, view.k, view.ox, view.oy);
    ctx.save();
    if (shake > 0) ctx.translate((Math.random() - 0.5) * shake * 22, (Math.random() - 0.5) * shake * 22);
    drawSky(t, scroll);
    drawFleet(t); // sem recorte: o tráfego aéreo e os dirigíveis de cenário continuam pela zona morta
    drawGround(t, scroll);
    TXT = touch.on ? 2 : 1;
    inField(() => { drawZones(); drawSupps(); drawActors(); drawLostMarks(); });
    TXT = 1;
    ctx.restore();
    drawDeadZone();
    inField(() => {
      if (flash > 0) { ctx.fillStyle = `rgba(220,20,20,${Math.min(0.45, flash * 0.5)})`; ctx.fillRect(0, 0, FW, FH); }
      drawHUD();
    });
    drawTouch();
  }

  // Marcas das perdas: ficam ~8 s no lugar onde a unidade caiu e somem aos poucos
  function drawLostMarks() {
    for (const k of lostMarks) {
      ctx.save(); ctx.globalAlpha = Math.min(1, Math.max(0, k.t / 2)); ctx.translate(px(k.x), px(k.y));
      ctx.strokeStyle = "#d11"; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-14, -14); ctx.lineTo(14, 14); ctx.moveTo(14, -14); ctx.lineTo(-14, 14); ctx.stroke();
      ctx.fillStyle = "rgba(20,10,10,.75)"; ctx.font = "bold 12px system-ui"; ctx.textAlign = "center";
      ctx.fillText(k.label, 0, 30);
      ctx.restore();
    }
  }

  // ---------- fim de fase ----------
  function showResult() {
    const g = game, gr = Sim.grade(g), t = g.tele;
    const won = g.status === "won";
    const units = g.allies.length;
    const rows = [
      ["Recuperação (peso reunido)", `${g.reunitedW}/${g.totalW} (${(gr.recovery * 100) | 0}%)`],
      ["Unidades reunidas / perdidas", `${t.reunited} / ${t.lost}`],
      ["Perdidas (peso, teto de φ)", `${g.lostList.join(", ") || "nenhuma"} (${g.lostW}, ${Math.round((1 - g.lostW / g.totalW) * 100)}%)`],
      ["Anéis fechados / quebrados", `${t.ringsClosed} / ${t.ringsBroken}`],
      ["Aliados destruídos (emboscada)", t.alliesDestroyed],
      ["Dirigíveis da frota restantes (Guarnição)", `${g.layers}/${Sim.CFG.layers}`],
      ["Quedas do biplano", t.falls],
      ["Oficinas de Campo (abertas / equipadas / devolvidas)", `${t.workshops} / ${t.wsEquipped} / ${t.wsReturned}`],
      ["Trocas de zona / abandonos", `${t.zoneSwitches} / ${t.zoneAbandons}`],
      ["% do tempo dentro de alguma zona", `${((t.ticksInZone / Math.max(1, t.ticksInZone + t.ticksIdle)) * 100) | 0}%`],
    ];
    overlay.innerHTML = `<div class="card"><h2>${won ? "Capítulo concluído" : "Comboio perdido"}</h2>
      <p class="grade">Nota <b>${gr.letter}</b> <small>(recuperação 65% + integridade 35%, proposta)</small></p>
      <table>${rows.map((r) => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join("")}</table>
      <h3>Hipóteses (preencha após a sessão)</h3>
      <ul><li><b>H1</b> — escolher qual zona atender foi interessante? Por quê abriu mão da outra?</li>
      <li><b>H2</b> — perder uma unidade criou tensão sem frustrar? (perdidas: ${t.lost})</li>
      <li><b>H3</b> — ficou claro se estava em onda ou calmaria?</li>
      <li><b>H6</b> — equipar ou devolver foi uma decisão interessante? Por quê? (equipadas: ${t.wsEquipped}, devolvidas: ${t.wsReturned}, sem escolha: ${t.wsTimeouts})</li></ul>
      <button id="again">Jogar de novo (R)</button> <button id="copy">Copiar telemetria JSON</button></div>`;
    overlay.hidden = false;
    document.getElementById("again").onclick = start;
    document.getElementById("copy").onclick = () => {
      const data = JSON.stringify({ seed: g.seed, status: g.status, grade: gr, tele: t, cfg: Sim.CFG, auto: !!bot }, null, 2);
      navigator.clipboard && navigator.clipboard.writeText(data);
      console.log(data);
    };
  }

  // ---------- loop ----------
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (!paused && game.status === "playing") {
      acc += dt * SPEED;
      let guard = 0;
      while (acc >= Sim.DT && guard++ < 6 * SPEED) {
        Sim.step(game, readInput());
        handleEvents();
        acc -= Sim.DT;
        if (game.status !== "playing") { showResult(); break; }
      }
      updateFleet(dt);
      shake = Math.max(0, shake - dt * 1.4); flash = Math.max(0, flash - dt * 1.6);
      lostMarks.forEach((k) => (k.t -= dt)); lostMarks = lostMarks.filter((k) => k.t > 0);
      for (const u of game.units) if (u.state === "active" && u.clockDelay <= 0 && u.timer < 6) {
        const sec = Math.ceil(u.timer), key = u.id + ":" + sec;
        if (!wasWarn.has(key)) { wasWarn.add(key); beep(sec <= 2 ? 880 : 520, 0.12, "square", 0.05); }
      }
      if (gearFly) { gearFly.t += dt; if (gearFly.t >= 0.7) gearFly = null; }
      if (gearRing) { gearRing.t += dt; if (gearRing.t >= 0.6) gearRing = null; }
      if (orderFx) { orderFx.t -= dt; if (orderFx.t <= 0) orderFx = null; }
      for (const t of toasts) t.t -= dt;
      toasts = toasts.filter((t) => t.t > 0);
      if (banner) { banner.t -= dt; if (banner.t <= 0) banner = null; }
      for (const pt of particles) { pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.t -= dt; }
      particles = particles.filter((pt) => pt.t > 0);
    }
    render();
    requestAnimationFrame(frame);
  }

  if (!q.has("stage")) start();
  window.__vw = { get game() { return game; }, Sim, start };
  requestAnimationFrame((t) => { last = t; frame(t); });
})();

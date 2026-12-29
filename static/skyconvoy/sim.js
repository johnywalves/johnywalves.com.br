/*
 * Vitorian Wars: Sky Convoy — POC da mecânica central (zona de apoio + anel + ritmo do comboio).
 * Simulação pura (sem DOM), passo fixo 1/60 s, determinística por seed.
 * Valores marcados "proposto" vêm de src/notas/vitorian-wars-shmup-mecanica-de-resgate.md.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./ecs.js"));
  else root.VWSim = factory(root.VWEcs);
})(this, function (Ecs) {
  "use strict";

  const W = 32; // campo lógico (u)
  const H = 18;
  const GROUND_Y = 14; // y >= 14: faixa de chão (só cenário/unidades de chão)
  const DT = 1 / 60;
  // Duas linhas de chão: 0 = estrada (fundo da faixa), 1 = linha férrea (mais perto da câmera, mais baixa)
  const LANE_Y = [14.7, 16.5];
  const LANE_ZONE_DY = [-1.6, -2.4]; // a zona fica acima da unidade, ao alcance do biplano (Olivia voa sobre o chão)
  const CONVOY = { x: 2.4, y: 4, r: 3 }; // dirigível-comando

  // Parâmetros ajustáveis do protótipo (todos "proposto")
  const CFG = {
    scrollStart: 1.2, // v_i (u/s)
    scrollEnd: 3.6, // v_f (u/s)
    gain: 0.5, // g: bônus de intensidade pelo φ (até +0,5)
    rampStart: 0.5, // intensidade no início da fase
    rampEnd: 0.9, // intensidade no fim da fase (sobe de forma contínua)
    rho: 0.35, // recuo fora da zona
    delayPerHit: 0.05, // s: atraso do anel por acerto no ponto fraco
    escortLossW: 1, // peso (mesma unidade de w) que sai de reunitedW quando a Emboscada derruba um dirigível de escolta; reduz a completude/φ (proposto)
    airSpeed: 1.4, // u/s: aeronave grande cruza a tela da esquerda para a direita, sempre nessa velocidade
    unitBase: 0.6, // u/s somados à velocidade de deriva: a unidade entra, é apoiada e sai SEMPRE na mesma velocidade
    vanishSec: 0.45, // inimigo some logo após cumprir o efeito
    joinAccel: 22, // u/s²: unidade reunida acelera para a esquerda (continua visível) até sair da tela
    joinMaxSpeed: 16, // u/s rumo ao comboio ao fundo
    unitDriftFactor: 0.5, // unidades deslizam a v * fator
    windowSec: 22, // janela de cada pedido de ajuda
    layers: 5, // Guarnição inicial (3 a 5, proposto)
    armorStart: 2,
    armorMax: 3,
    ordersStart: 1,
    ordersMax: 3,
    orderRegenSec: 22, // carga volta em 22 s
    orderRingDelay: 0.12, // atraso do anel (só anéis dentro do raio)
    orderRadius: 6.5, // u ao redor de Olivia: só apaga balas e fere inimigos dentro do raio
    orderDamage: 1,
    workshopDelay: 2.5, // s de Calmaria antes da Oficina abrir (o aviso "Oficina chegando" aparece nesse tempo)
    workshopSec: 6, // Oficina de Campo: diálogo na Calmaria, sem pausa, tempo a 100% (proposto)
    workshopShare: 0.4, // a Oficina abre no início de uma Calmaria se o reunido ≥ 40% do peso já pedido até ali (proposto; φ global só chega a ~0,4 no fim)
    workshopReturnBonus: 0.05, // Devolver o Equipamento de Campo rende +0,05 de Nota (proposto)
    cercoTravelSpeed: 9, // u/s: Cerco voa até a próxima unidade depois de fechar
    cableHp: 3,
    cableCut: 0.3,
    playerSpeed: 9,
    fireRate: 10, // tiros/s
    shotSpeed: 24,
    playerRadius: 0.15,
    invulnSec: 2.5, // frames de invencibilidade após ser atingida (inclui o congelamento)
    stunSec: 0.35, // congelada (sem controle nem tiro) logo após o knockback
    knockSpeed: 13, // u/s do empurrão, decai rápido (sem queda)
    // cronologia: calmaria/onda (s)
    segments: [
      { kind: "calm", name: "Calmaria", sec: 6 },
      { kind: "wave", name: "Onda 1", sec: 75 },
      { kind: "calm", name: "Calmaria", sec: 11 },
      { kind: "wave", name: "Onda 2", sec: 80 },
      { kind: "calm", name: "Calmaria", sec: 11 },
      { kind: "wave", name: "Onda 3", sec: 85 },
    ],
    raiderFire: 3.6, // s entre rajadas de um caça (proposto)
    minEnemyHp: 2, // nenhum inimigo morre com 1 tiro (validado em ENEMY_DEFS)
    raiderHp: 2,
    diverFromWave: 2, // mergulhador aparece a partir da Onda 2
    diverMax: 3, // mergulhadores simultâneos em I=1 (proposto)
    diverEvery: 4.5, // s entre mergulhadores em I=1
    diverWarn: 1.2, // s de telégrafo antes do mergulho (blindado: não toma dano nessa fase)
    diverLock: 0.35, // s em que a mira fica TRAVADA (linha fixa); janela curta para desviar
    diverLead: 0.8, // fração da antecipação: a mira trava onde Olivia estará (posição + velocidade × tempo de voo), não onde está
    diverDives: 3, // mergulhos por mergulhador: se errar, sai, volta pela direita e mira de novo
    diverSpeed: 22, // u/s no mergulho (era 10: o torpedo ficava lento demais)
    diverHp: 5, // era 2: mergulhador mais resistente (proposto)
    linerFromWave: 3, // atirador de linha aparece a partir da Onda 3
    linerMax: 1, // atiradores de linha simultâneos em I=1 (até 2 com intensidade alta)
    linerEvery: 9, // s entre entradas em I=1
    linerHp: 4,
    linerAim: 1.1, // s de telégrafo: a mira segue Olivia na vertical
    linerLock: 0.45, // s finais em que a linha fica TRAVADA (dá para sair dela)
    linerBurst: 7, // tiros por rajada, todos na mesma linha reta
    linerGap: 0.11, // s entre tiros da rajada
    linerBulletSpeed: 16, // u/s (era 9: lento demais)
    linerRest: 1.6, // s de pausa entre rajadas
    linerLife: 16, // s em cena
    linerTrack: 4.5, // u/s de ajuste vertical durante a mira
    suppFire: 3.6, // s entre tiros defensivos de Cerco e Emboscada (proposto)
    suppRange: 7, // u: atiram em Olivia quando ela chega perto (ou logo depois de levarem tiro)
    suppAlertSec: 3, // s de reação depois de serem atingidos: atiram mesmo de longe
    ambushChain: 2, // vezes que a Emboscada arma um NOVO anel em outro dirigível depois de fechar o anterior
    ambushRearm: 2.5, // s até o novo anel começar a fechar
    raiderMax: 3, // caças simultâneos em I=1 (proposto)
    raiderEvery: 1.5, // s entre entradas de caças em I=1 (proposto)
    raiderFan: 2, // balas por rajada (leque)
    raiderFanSpread: 0.28, // rad entre balas do leque
    bulletSpeed: 7.5, // u/s das balas do caça (era 5,5)
    convoyTargetShare: 0.03,
    convoyInvulnSec: 12, // folga após golpe no comboio
    graceSec: 10, // tempo extra depois da última onda
    dangerSec: 6, // unidade "em perigo": restam menos de N s de janela
    dangerBonusSec: 1, // +1 s no relógio, uma vez, quando Olivia entra na zona em perigo
    clockDelaySec: 2.5, // a zona (círculo) aparece na entrada; o relógio só começa N s depois da chegada
  };

  // ---------------------------------------------------------------------------
  // PARAMETRIZAÇÃO DA FASE (dados, não código): ajustável e replicável.
  //   spawns: { at, type, lane?, x?, y? }  at = segundos desde o início da onda
  //   supps:  { at, kind }                  at = segundos desde o início da onda
  // `staggered()` gera entradas faseadas a partir de uma lista de tipos.
  // Use Sim.create(seed, { stage }) para jogar outra fase sem tocar no motor.
  // ---------------------------------------------------------------------------
  function staggered(types, start, gap) {
    return types.map((t, i) => (typeof t === "string" ? { type: t } : t)).map((o, i) => ({ at: start + i * gap, ...o }));
  }
  const STAGE = {
    waves: [
      { // Onda 1: ritmo calmo, um pedido a cada ~12 s
        spawns: staggered(["engineers", "truck", "repair", "engineers", "train", { type: "engineers", lane: 1 }, "truck"], 3, 9.5),
        supps: [{ at: 14, kind: "cerco" }, { at: 38, kind: "cerco" }, { at: 58, kind: "cerco" }, { at: 70, kind: "cerco" }],
      },
      { // Onda 2: mais pedidos e Emboscada
        spawns: staggered(["truck", "engineers", "transport", "train", "repair", "truck", "engineers", "repair"], 3, 9.5),
        supps: [{ at: 12, kind: "cerco" }, { at: 28, kind: "emboscada" }, { at: 44, kind: "cerco" }, { at: 60, kind: "emboscada" }],
      },
      { // Onda 3: seis supressores, sete pedidos
        spawns: staggered(["engineers", "train", "transport", "repair", "truck", "train", { type: "engineers", lane: 0 }, "transport", "repair"], 3, 9),
        supps: [{ at: 10, kind: "cerco" }, { at: 22, kind: "apoio" }, { at: 35, kind: "emboscada" }, { at: 48, kind: "cerco" }, { at: 60, kind: "apoio" }, { at: 72, kind: "emboscada" }],
      },
    ],
  };

  // ---------------------------------------------------------------------------
  // INIMIGOS = DADOS + ECS. Cada tipo é uma entrada da tabela (hp, caixa de colisão, regra de aparição, fábrica
  // dos componentes). Nenhuma classe por tipo: um inimigo é um ID com componentes `pos`, `hp`, `body`, `enemy`
  // e um componente de IA (`raider`, `diver` ou `liner`), que também serve de etiqueta de tipo.
  // Para criar um inimigo novo: nova linha aqui + um sistema de IA (função) mais abaixo.
  // ---------------------------------------------------------------------------
  const ENEMY_DEFS = {
    raider: {
      fromWave: 1, minTick: -1, body: { rx: 0.8, ry: 0.8 }, hp: () => CFG.raiderHp, teleKey: null,
      cap: (I) => Math.round(CFG.raiderMax * I), every: (I) => Math.round(60 * CFG.raiderEvery / I),
      make(g) {
        const y = 2 + g.rng() * 10;
        return { pos: { x: W + 1, y }, ai: { state: "in", hoverX: 12 + g.rng() * 9, fireCd: 1 + g.rng(), life: 0, y0: y, hl: 0 } };
      },
    },
    diver: {
      fromWave: 2, minTick: 60 * 4, body: { rx: 0.85, ry: 0.85 }, hp: () => CFG.diverHp, teleKey: "diversDown",
      cap: (I) => Math.max(1, Math.round(CFG.diverMax * I)), every: (I) => Math.round(60 * CFG.diverEvery / I),
      make(g) {
        const x = W - 2 - g.rng() * 5, y = 1.2 + g.rng() * 3;
        return { pos: { x, y }, vel: { vx: 0, vy: 0 }, ai: { state: "warn", t: 0, y0: y, hoverX: x, dives: 0, locked: false, dx: 0, dy: 0 } };
      },
      onSpawn(g) { g.events.push({ type: "diveWarn" }); },
    },
    liner: {
      fromWave: 3, minTick: 60 * 4, body: { rx: 0.9, ry: 0.6 }, hp: () => CFG.linerHp, teleKey: "linersDown",
      cap: (I) => Math.max(1, Math.round(CFG.linerMax * I)), every: (I) => Math.round(60 * CFG.linerEvery / I),
      make(g) {
        return { pos: { x: W + 1.5, y: 2.5 + g.rng() * 9 }, ai: { state: "in", t: 0, life: 0, hoverX: 20 + g.rng() * 6, locked: false, shots: 0, nextShot: 0, sw: 0, ty: undefined } };
      },
    },
  };
  // Validação dos dados (regra de design): nenhum inimigo morre com 1 tiro
  function validateEnemyDefs() {
    for (const k in ENEMY_DEFS) if (Math.max(CFG.minEnemyHp, ENEMY_DEFS[k].hp()) < 2) throw new Error("inimigo " + k + " morre com 1 tiro");
  }

  // Unidades do comboio ([P] pessoal, [S] suprimentos). Zonas: círculo, corredor, órbita.
  const UNIT_TYPES = {
    engineers: {
      label: "Engenheiros", res: "P", w: 1, tz: 3, ground: true, entry: "right", extra: 0,
      // círculo fixo acima da linha de chão (nenhuma zona de resgate é retangular)
      zones: [{ shape: "circle", r: 2.6, dx: 0, dy: -1.6 }],
    },
    truck: {
      label: "Caminhão", res: "S", w: 1, tz: 4, ground: true, lane: 0, entry: "right", extra: 0.7,
      // arco de 45° (setor de coroa) sobre o caminhão
      zones: [{ shape: "arc", R: 5.5, t: 3.4, angle: 45, rot: 30 }],
    },
    train: {
      label: "Trem de carga", res: "S", w: 2, tz: 5, ground: true, lane: 1, entry: "right", extra: 0.3, win: 24,
      // arco de 45° de raio grande sobre o trem
      zones: [{ shape: "arc", R: 9.5, t: 4.2, angle: 45 }],
    },
    repair: {
      label: "Eq. de reparo", res: "P", w: 2, tz: 4, ground: false, entry: "right", extra: 0,
      zones: [{ shape: "circle", r: 2.2, orbit: 2.6 }],
    },
    transport: {
      label: "Transporte", res: "PS", w: 3, tz: 6, ground: false, entry: "left", extra: 0, win: 26,
      // anel em volta do transporte: a Olivia precisa orbitar a aeronave, não ficar sobre ela
      zones: [{ shape: "ring", r: 3.6, ri: 1.7, dx: 0, dy: 0 }],
    },
  };

  const SUPP_TYPES = {
    cerco: { label: "Anel de Cerco", hp: 14, Ta: 10, dash: "solid" },
    emboscada: { label: "Anel de Emboscada", hp: 10, Ta: 12, dash: "dashed" },
    apoio: { label: "Anel de Apoio", hp: 6, Ta: 0, dash: "dotted" },
  };

  // Equipamento de Campo (temporário, só na fase, nunca vai para o save): cada item forte numa situação e fraco em outra.
  // Equipar um item substitui o que já estava no mesmo encaixe (slot). A ordem da lista é a ordem das Oficinas.
  const FIELD_ITEMS = [
    { id: "cortador", slot: "Mira", label: "Cortador de Cabos", strong: "cabo do Cerco cai em 2 tiros; ponto fraco maior", weak: "cadência -20%", fireMul: 0.8, cableDmg: 2, cableRadius: 0.8 },
    { id: "arnes", slot: "Asa", label: "Arnês Alado", strong: "mais ágil e absorve 1 golpe a cada 10 s", weak: "nada contra balas em leque: só 1 golpe", speedMul: 1.2, absorbSec: 10 },
    { id: "otica", slot: "Mira", label: "Ótica de Alcance", strong: "o tiro atravessa o 1º inimigo", weak: "cadência -30%", fireMul: 0.7, pierce: 1 },
  ];
  // Efeitos somados do equipamento atual de Olivia
  function gearFx(p) {
    const fx = { fireMul: 1, speedMul: 1, cableDmg: 1, cableRadius: 0.5, pierce: 0, absorbSec: 0 };
    for (const k in p.gear) {
      const it = p.gear[k];
      fx.fireMul *= it.fireMul || 1; fx.speedMul *= it.speedMul || 1;
      fx.cableDmg = Math.max(fx.cableDmg, it.cableDmg || 1); fx.cableRadius = Math.max(fx.cableRadius, it.cableRadius || 0.5);
      fx.pierce = Math.max(fx.pierce, it.pierce || 0); fx.absorbSec = Math.max(fx.absorbSec, it.absorbSec || 0);
    }
    return fx;
  }

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  // Número da onda (1, 2, 3...) do segmento; 0 na calmaria
  function waveNumber(index) {
    if (index < 0 || !CFG.segments[index] || CFG.segments[index].kind !== "wave") return 0;
    return CFG.segments.slice(0, index + 1).filter((s) => s.kind === "wave").length;
  }
  function segmentAt(tick) {
    let t = tick * DT;
    for (let i = 0; i < CFG.segments.length; i++) {
      const s = CFG.segments[i];
      if (t < s.sec) return { index: i, seg: s, elapsed: t, left: s.sec - t };
      t -= s.sec;
    }
    return null;
  }

  function create(seed, opts) {
    validateEnemyDefs();
    const rng = mulberry32(seed >>> 0 || 1);
    const g = {
      seed, rng, tick: 0, status: "playing", // playing | won | lost
      events: [], // para render/HUD (limpos a cada step)
      player: {
        x: 7, y: 7.5, gear: {}, absorbCd: 0, fireCd: 0, stun: 0, kx: 0, ky: 0, invuln: 0, armor: CFG.armorStart,
        zoneId: null, exitId: null, exitTick: 0, orders: CFG.ordersStart, orderRegen: [],
      },
      layers: CFG.layers, escorts: Array(CFG.layers).fill(true), convoyInv: 0,
      units: [], allies: [], supps: [], world: Ecs.createWorld(),
      plan: [], suppPlan: [],
      reunitedW: 0, lostW: 0, lostList: [], totalW: 0, nextId: 1,
      segIndex: -1,
      workshop: null, wsNext: 0, spawnedW: 0, returnBonus: 0, lastReunited: null,
      tele: {
        workshops: 0, wsEquipped: 0, wsReturned: 0, wsTimeouts: 0,
        reunited: 0, lost: 0, diversDown: 0, linersDown: 0, diveHits: 0, alliesDestroyed: 0, ringsClosed: 0, ringsBroken: 0,
        falls: 0, layersLost: 0, zoneSwitches: 0, zoneAbandons: 0,
        ticksInZone: 0, ticksWave: 0, ticksCalm: 0, ticksIdle: 0,
      },
    };

    // Planejamento determinístico (fixa o denominador de φ)
    let t0 = 0;
    let wave = -1;
    const stage = (opts && opts.stage) || STAGE;
    CFG.segments.forEach((s) => {
      if (s.kind === "wave") {
        wave++;
        const w = stage.waves[wave] || { spawns: [], supps: [] };
        w.spawns.forEach((sp, k) => {
          const def = UNIT_TYPES[sp.type];
          g.plan.push({
            tick: Math.round((t0 + sp.at) / DT), type: sp.type,
            x: sp.x !== undefined ? sp.x : 17 + rng() * 2,
            lane: def.ground ? (sp.lane !== undefined ? sp.lane : def.lane !== undefined ? def.lane : (k + wave) % 2) : 0,
            y: def.ground ? 0 : sp.y !== undefined ? sp.y : 3 + ((k * 4.3 + rng() * 2) % 8),
          });
          g.totalW += def.w;
        });
        w.supps.forEach((sp) => g.suppPlan.push({ tick: Math.round((t0 + sp.at) / DT), kind: sp.kind }));
      }
      t0 += s.sec;
    });
    g.plan.sort((a, b) => a.tick - b.tick);
    g.suppPlan.sort((a, b) => a.tick - b.tick);
    g.endTick = Math.round((t0 + CFG.graceSec) / DT);
    g.waveStartTicks = [];
    return g;
  }

  // Tempo restante da janela: o menor entre o relógio e o tempo até a unidade sair da tela
  function timeLeft(u) {
    if (u.held) return Math.max(CFG.dangerSec + 1, u.timer); // calmaria: relógio pausado, sem perigo
    const edge = u.def.entry === "left" ? (W - 3 - u.x) / Math.max(0.01, u.vx || CFG.airSpeed) : (u.x - 4) / Math.max(0.01, Math.abs(u.vx || 1)) + (u.grace || 0);
    return Math.max(0, Math.min(u.timer + Math.max(0, u.clockDelay || 0), edge));
  }
  const phi = (g) => (g.totalW <= 0 ? 1 : clamp(g.reunitedW / g.totalW, 0, 1));
  const scrollSpeed = (g) => lerp(CFG.scrollStart, CFG.scrollEnd, phi(g));
  // Dificuldade PROGRESSIVA: sobe com o tempo da fase (rampa) e, em menor grau, com o progresso do comboio (φ)
  const TOTAL_SEC = () => CFG.segments.reduce((a, s) => a + s.sec, 0);
  const progress = (g) => clamp((g.tick * DT) / TOTAL_SEC(), 0, 1);
  const intensity = (g) => lerp(CFG.rampStart, CFG.rampEnd, progress(g)) + CFG.gain * phi(g);

  function zoneCenter(u, z, tick) {
    if (z.def.orbit) {
      const a = tick * DT * 0.9 + (z.phase || 0);
      return { x: u.x + Math.cos(a) * z.def.orbit, y: u.y + Math.sin(a) * z.def.orbit * 0.7 };
    }
    if (z.def.shape === "arc") return { x: u.x, y: u.y + 0.5 }; // centro do círculo do arco, logo abaixo da unidade
    return { x: u.x + (z.def.dx || 0), y: u.y + (u.def.ground ? u.zoneDy : z.def.dy || 0) };
  }
  function inZone(z, c, px, py) {
    const dx = px - c.x, dy = py - c.y;
    const d2 = dx * dx + dy * dy;
    if (z.def.shape === "arc") {
      const R = z.def.R, Ri = R - z.def.t;
      if (d2 > R * R || d2 < Ri * Ri) return false;
      // eixo do arco girado `rot` graus para a direita (sentido horário) a partir da vertical
      let da = Math.atan2(dx, -dy) - ((z.def.rot || 0) * Math.PI) / 180;
      da = Math.atan2(Math.sin(da), Math.cos(da));
      return Math.abs(da) <= (z.def.angle * Math.PI) / 360;
    }
    if (z.def.shape === "ring") return d2 < z.def.r * z.def.r && d2 > z.def.ri * z.def.ri;
    return d2 < z.def.r * z.def.r;
  }
  // Ponto seguro dentro da zona (para o piloto automático): no anel, a meio da faixa, à direita da aeronave
  function zoneAnchor(z, c) {
    if (z.def.shape === "ring") return { x: c.x + (z.def.r + z.def.ri) / 2, y: c.y };
    if (z.def.shape === "arc") { // meio da coroa, no eixo (girado)
      const m = z.def.R - z.def.t / 2, a = ((z.def.rot || 0) * Math.PI) / 180;
      return { x: c.x + Math.sin(a) * m, y: c.y - Math.cos(a) * m };
    }

    return c;
  }

  // ---------- fábricas de entidades (montam componentes, sem lógica) ----------
  function spawnEnemy(g, kind, over) {
    const def = ENEMY_DEFS[kind], parts = def.make(g), hp = Math.max(CFG.minEnemyHp, def.hp());
    if (over) { Object.assign(parts.pos, over.pos); if (over.ai) Object.assign(parts.ai, over.ai); }
    const c = { pos: parts.pos, hp: { hp, max: hp, flash: 0 }, body: def.body, enemy: { kind }, [kind]: parts.ai };
    if (parts.vel) c.vel = parts.vel;
    const id = g.world.create(c);
    if (def.onSpawn) def.onSpawn(g, id);
    return id;
  }
  function addBullet(g, x, y, vx, vy, extra) { return g.world.create({ pos: { x, y }, vel: { vx, vy }, bullet: Object.assign({ atConvoy: false, line: false }, extra) }); }
  function addShot(g, x, y, dmg, pierce, tag) { return g.world.create({ pos: { x, y }, vel: { vx: CFG.shotSpeed, vy: 0 }, shot: { dmg: dmg || 1, pierce: pierce || 0, hit: [], tag: tag || null } }); }
  // Consulta para quem está fora da simulação (bot, testes): [{ id, <comp>: dados }]
  function list(g, names) {
    const out = [];
    g.world.each(names, (id, ...cs) => { const o = { id }; names.forEach((n, i) => (o[n] = cs[i])); out.push(o); });
    return out;
  }
  // Dano com feedback: o hp cai e o inimigo "pisca" (resistência visível: 1 tiro não basta)
  // Mergulhador blindado enquanto telegrafa (warn): só leva dano mergulhando
  function isArmored(g, id) { return g.world.has(id, "diver") && g.world.get(id, "diver").state === "warn"; }
  function hurt(h, dmg) { h.hp -= dmg; h.flash = 0.12; }

  function spawnUnit(g, p) {
    const def = UNIT_TYPES[p.type];
    g.spawnedW += def.w;
    const u = {
      id: g.nextId++, type: p.type, def, state: "entering", lane: def.ground ? p.lane : null, zoneDy: def.ground ? LANE_ZONE_DY[p.lane] : 0,
      // chão entra pela direita; aeronave grande pela esquerda (nunca "do nada")
      x: def.entry === "left" ? -3.5 : W + 3.5, y: def.ground ? LANE_Y[p.lane] : p.y, tx: def.entry === "left" ? Math.min(p.x, 17) : p.x,
      timer: def.win || CFG.windowSec, win: def.win || CFG.windowSec, clockDelay: CFG.clockDelaySec,
      zones: def.zones.map((d, i) => ({ def: d, p: 0, phase: i * Math.PI, disabled: 0 })),
    };
    g.units.push(u);
    g.events.push({ type: "request", unit: u });
  }

  function spawnSupp(g, kind) {
    const alive = g.units.filter((u) => u.state === "active");
    let s;
    if (kind === "emboscada") {
      const tg = ambushTargets(g);
      s = { x: 15 + g.rng() * 5, y: 2 + g.rng() * 9, target: null, aim: tg.length ? tg[Math.floor(g.rng() * tg.length)] : null };
    } else {
      if (!alive.length) return;
      // Cerco/Apoio prende uma das unidades com mais janela (não necessariamente a mais próxima)
      const t = alive.slice().sort((a, b) => b.timer - a.timer)[Math.floor(g.rng() * Math.min(2, alive.length))];
      s = { x: t.x + 2.5 + g.rng() * 1.5, y: clamp(t.y - 3 - g.rng() * 3, 2, 12), target: t };
      s.off = { x: s.x - t.x, y: s.y - t.y };
    }
    const def = SUPP_TYPES[kind];
    Object.assign(s, {
      id: g.nextId++, kind, def, hp: def.hp, q: 0, hits: 0, state: "active",
      shielded: false, bob: g.rng() * 6,
      cable: kind === "cerco" ? CFG.cableHp : 0, cableMax: CFG.cableHp,
    });
    g.supps.push(s);
  }

  // Cerco sem alvo útil segue para a próxima unidade ativa (a menos cercada primeiro, depois a de mais janela)
  function retargetCerco(g, s, reset) {
    if (s.kind !== "cerco") return false;
    const load = (a) => g.supps.filter((o) => o !== s && o.kind === "cerco" && o.state === "active" && o.target === a).length;
    const next = g.units.filter((x) => x.state === "active" && x !== s.target).sort((a, b) => load(a) - load(b) || b.timer - a.timer)[0];
    if (!next) return false;
    s.target = next; s.travel = true;
    s.off = { x: 2.5 + g.rng() * 1.5, y: -3 - g.rng() * 3 };
    if (reset) { s.q = 0; s.hits = 0; }
    return true;
  }

  function reward(g, u) {
    const p = g.player;
    if (u.type === "repair") { const i = g.escorts.indexOf(false); if (i >= 0) { g.escorts[i] = true; g.layers++; } }
    if (u.def.res.includes("P") && u.type !== "repair") p.armor = Math.min(CFG.armorMax, p.armor + 1);
    if (u.def.res.includes("S")) p.orders = Math.min(CFG.ordersMax, p.orders + 1);
  }

  // Oficina de Campo: no início de cada Calmaria (máx. 1 por Calmaria), se o jogador reuniu pelo menos
  // `workshopShare` do peso já pedido e há um portador (a última unidade reunida)
  function workshopOpen(g) {
    const idx = g.wsNext++;
    g.workshop = { item: FIELD_ITEMS[(idx + g.seed) % FIELD_ITEMS.length], carrier: g.lastReunited, wait: CFG.workshopDelay, left: CFG.workshopSec };
    g.tele.workshops++;
    g.events.push({ type: "workshopIncoming", ws: g.workshop });
  }
  function workshopResolve(g, choice) {
    const ws = g.workshop, p = g.player;
    if (!ws) return;
    if (choice === "return") { g.returnBonus += CFG.workshopReturnBonus; g.tele.wsReturned++; }
    else { p.gear[ws.item.slot] = ws.item; g.tele.wsEquipped++; if (choice === "timeout") g.tele.wsTimeouts++; }
    g.events.push({ type: "workshopClose", choice, item: ws.item });
    g.workshop = null;
  }

  function useOrder(g) {
    const p = g.player;
    if (p.orders <= 0 || p.stun > 0) return;
    p.orders--;
    p.orderRegen.push(CFG.orderRegenSec);
    const R = CFG.orderRadius, near = (o) => Math.hypot(o.x - p.x, o.y - p.y) <= R;
    g.world.each(["bullet", "pos"], (id, b, pos) => { if (near(pos)) g.world.kill(id); });
    g.world.each(["enemy", "hp", "pos"], (id, e, h, pos) => { if (near(pos) && !isArmored(g, id)) hurt(h, CFG.orderDamage); });
    g.supps.forEach((s) => { if (s.def.Ta > 0 && near(s)) s.q = clamp(s.q - CFG.orderRingDelay, 0, 1); });
    g.events.push({ type: "order", x: p.x, y: p.y, r: R });
  }

  // Atingida: knockback para longe da fonte, congela um instante e fica invencível por alguns frames (sem queda)
  function hitPlayer(g, fx, fy) {
    const p = g.player;
    if (p.invuln > 0 || p.stun > 0) return;
    const fxa = gearFx(p);
    if (fxa.absorbSec && p.absorbCd <= 0) { // Arnês Alado: absorve 1 golpe a cada 10 s
      p.absorbCd = fxa.absorbSec; p.invuln = 0.5; g.tele.absorbed = (g.tele.absorbed || 0) + 1;
      g.events.push({ type: "absorbed" });
      return;
    }
    p.stun = CFG.stunSec; p.invuln = CFG.invulnSec;
    let dx = p.x - (fx === undefined ? p.x + 1 : fx), dy = p.y - (fy === undefined ? p.y : fy);
    const m = Math.hypot(dx, dy) || 1;
    p.kx = (dx / m) * CFG.knockSpeed; p.ky = (dy / m) * CFG.knockSpeed;
    g.tele.falls++;
    g.events.push({ type: "fall" });
    if (p.armor > 0) {
      p.armor--;
      g.events.push({ type: "armorHit", armor: p.armor });
    } else loseLayer(g, "queda");
  }
  // Derruba um dirigível de escolta: o slot dado, ou o último vivo (i < 0)
  function dropEscort(g, i) {
    if (i < 0) i = g.escorts.lastIndexOf(true);
    if (i < 0 || !g.escorts[i]) return -1;
    g.escorts[i] = false; g.layers--;
    return i;
  }
  // Alvos possíveis da Emboscada: qualquer dirigível do comboio, menos o comando
  function ambushTargets(g) {
    const t = [];
    g.escorts.forEach((on, i) => { if (on) t.push({ type: "escort", i }); });
    g.allies.forEach((a) => t.push({ type: "ally", id: a.id }));
    return t;
  }
  function loseLayer(g, why) {
    if (g.layers <= 0) {
      g.status = "lost";
      g.events.push({ type: "defeat", why });
      return;
    }
    dropEscort(g, -1);
    g.tele.layersLost++;
    g.events.push({ type: "layerLost", why });
  }

  // ===========================================================================
  // SISTEMAS (funções que consultam o mundo ECS; sem estado próprio)
  // ===========================================================================
  function movementSystem(g) {
    g.world.each(["pos", "vel"], (id, pos, vel) => { pos.x += vel.vx * DT; pos.y += vel.vy * DT; });
    g.world.each(["hp"], (id, h) => { if (h.flash > 0) h.flash -= DT; });
  }

  function shotVsSuppsSystem(g, shielders) {
    g.world.each(["shot", "pos"], (id, sh, pos) => {
      if (pos.x > W + 1) { g.world.kill(id); return; }
      for (const s of g.supps) {
        if (s.state !== "active") continue;
        const eq = gearFx(g.player); // Cortador de Cabos: ponto fraco maior e cabo cai mais rápido
        if (s.cable > 0 && Math.hypot(pos.x - s.x, pos.y - (s.y + 1.1)) < eq.cableRadius) {
          g.world.kill(id); s.alert = CFG.suppAlertSec;
          if (!s.shielded) {
            s.cable = Math.max(0, s.cable - eq.cableDmg); s.hits++;
            if (s.cable === 0) { s.q = clamp(s.q - CFG.cableCut, 0, 1); g.events.push({ type: "cableCut", s }); }
          }
          g.events.push({ type: "hit", x: pos.x, y: pos.y, shield: s.shielded, weak: true });
          return;
        }
        if (Math.hypot(pos.x - s.x, pos.y - s.y) < 0.95) {
          g.world.kill(id); s.alert = CFG.suppAlertSec;
          if (!s.shielded) s.hp--;
          g.events.push({ type: "hit", x: pos.x, y: pos.y, shield: s.shielded });
          return;
        }
      }
    });
  }

  // Tiros vs qualquer entidade com hp + corpo: um tiro tira `dmg`; com hp mínimo 2, nenhum inimigo cai com 1 tiro
  function shotVsEnemiesSystem(g) {
    g.world.each(["enemy", "hp", "body", "pos"], (eid, e, h, body, ep) => {
      g.world.each(["shot", "pos"], (sid, sh, sp) => {
        if (!g.world.isAlive(sid) || sh.hit.includes(eid)) return; // um tiro acerta cada inimigo uma vez
        if (Math.abs(sp.x - ep.x) < body.rx && Math.abs(sp.y - ep.y) < body.ry) {
          if (sh.pierce > 0) { sh.pierce--; sh.hit.push(eid); } else g.world.kill(sid); // Ótica: atravessa o 1º inimigo
          if (isArmored(g, eid)) { g.events.push({ type: "hit", x: sp.x, y: sp.y, shield: true }); return; }
          hurt(h, sh.dmg);
          g.events.push({ type: "hit", x: sp.x, y: sp.y });
        }
      });
    });
  }

  function deathSystem(g) {
    g.world.each(["enemy", "hp", "pos"], (id, e, h, pos) => {
      if (h.hp > 0) return;
      const def = ENEMY_DEFS[e.kind];
      if (def.teleKey) g.tele[def.teleKey]++;
      g.events.push({ type: "raiderDown", x: pos.x, y: pos.y, kind: e.kind });
      g.world.kill(id);
    });
  }

  function spawnSystem(g, c) {
    if (!c.inWave) return;
    for (const kind in ENEMY_DEFS) {
      const d = ENEMY_DEFS[kind];
      if (c.waveNo < d.fromWave || c.tick <= d.minTick) continue;
      if (g.world.count(kind) >= d.cap(c.I) || c.tick % d.every(c.I) !== 0) continue;
      spawnEnemy(g, kind);
    }
  }

  // Caça: entra, balança em x/y perseguindo Olivia devagar, atira em leque, sai pela esquerda
  function raiderSystem(g, c) {
    const { p, inWave, waveNo, I } = c;
    g.world.each(["raider", "pos"], (id, r, pos) => {
      r.life += DT;
      if (r.state === "in") { pos.x -= 6 * DT; if (pos.x <= r.hoverX) { r.state = "hover"; r.hl = 0; } }
      else if (r.state === "hover") {
        r.hl += DT;
        r.y0 = clamp(r.y0 + clamp(p.y - r.y0, -1, 1) * 1.3 * DT, 1.5, 12);
        pos.x = r.hoverX + Math.sin(r.hl * 0.9 + id) * 2.4;
        pos.y = r.y0 + Math.sin(r.hl * 1.6) * 1.6;
        if (r.life > 14 || !inWave) r.state = "out";
      } else { pos.x -= 8 * DT; pos.y -= 1.5 * DT; }
      r.fireCd -= DT;
      if (r.state !== "out" && r.fireCd <= 0 && pos.x < W - 1) {
        r.fireCd = CFG.raiderFire / I;
        const atConvoy = g.rng() < CFG.convoyTargetShare || (p.stun > 0 && g.rng() < 0.3);
        const tx = atConvoy ? CONVOY.x : p.x, ty = atConvoy ? CONVOY.y + (g.rng() - 0.5) * 3 : p.y;
        const base = Math.atan2(ty - pos.y, tx - pos.x);
        const fan = r.fan || (waveNo >= 3 ? CFG.raiderFan + 1 : waveNo === 2 ? CFG.raiderFan : 1);
        for (let k = 0; k < fan; k++) {
          const a = base + (k - (fan - 1) / 2) * CFG.raiderFanSpread;
          addBullet(g, pos.x - 0.6, pos.y, Math.cos(a) * CFG.bulletSpeed, Math.sin(a) * CFG.bulletSpeed, { atConvoy });
        }
      }
      if (pos.x < -2) g.world.kill(id);
    });
  }

  // Mergulhador: entra BLINDADO (não toma dano enquanto telegrafa; evita morrer no fogo cruzado antes de ameaçar), mira à
  // frente de Olivia (antecipa o movimento), TRAVA e investe em linha reta. Vulnerável só no mergulho. Se errar,
  // volta pela direita e mira de novo (até `diverDives` mergulhos).
  function diverSystem(g, c) {
    const { p, inWave } = c;
    // velocidade de Olivia (suavizada) para a antecipação da mira
    const lp = g.lastP || { x: p.x, y: p.y };
    g.pv = g.pv || { x: 0, y: 0 };
    g.pv.x += ((p.x - lp.x) / DT - g.pv.x) * 0.2; g.pv.y += ((p.y - lp.y) / DT - g.pv.y) * 0.2;
    g.lastP = { x: p.x, y: p.y };
    g.world.each(["diver", "pos", "vel", "hp"], (id, d, pos, vel, h) => {
      d.t += DT;
      if (d.dives === undefined) d.dives = 0;
      if (d.state === "warn") {
        if (!d.locked) {
          if (pos.x > d.hoverX) pos.x = Math.max(d.hoverX, pos.x - 5 * DT); else pos.x -= 1.6 * DT;
          pos.y = d.y0 + Math.sin(d.t * 4) * 0.9;
          if (d.t >= CFG.diverWarn - CFG.diverLock) {
            d.locked = true;
            const dist = Math.hypot(p.x - pos.x, p.y - pos.y), fly = (dist / CFG.diverSpeed) * CFG.diverLead;
            const tx = clamp(p.x + g.pv.x * fly, 0.8, W - 0.8), ty = clamp(p.y + g.pv.y * fly, 0.8, H - 0.8);
            const ang = Math.atan2(ty - pos.y, tx - pos.x);
            d.dx = Math.cos(ang); d.dy = Math.sin(ang);
          }
        }
        if (d.t >= CFG.diverWarn) { vel.vx = d.dx * CFG.diverSpeed; vel.vy = d.dy * CFG.diverSpeed; d.state = "dive"; d.dives++; }
      } else {
        if (p.invuln <= 0 && p.stun <= 0 && Math.hypot(pos.x - p.x, pos.y - p.y) < 0.75) { g.tele.diveHits++; hitPlayer(g, pos.x, pos.y); h.hp = 0; }
        if (pos.x < -3 || pos.y > H + 2 || pos.y < -3 || pos.x > W + 4) {
          if (d.dives < CFG.diverDives && inWave) { // errou: volta pela direita e mira de novo
            d.state = "warn"; d.t = 0; d.locked = false; vel.vx = vel.vy = 0;
            pos.x = W + 1.5; pos.y = d.y0 = 1.2 + g.rng() * 4; d.hoverX = W - 2 - g.rng() * 5;
          } else g.world.kill(id);
        }
      }
    });
  }

  // Atirador de linha: para, mira (segue a altura de Olivia e trava), rajada reta, troca de altura, sai pela esquerda
  function linerSystem(g, c) {
    const { p, inWave } = c;
    g.world.each(["liner", "pos"], (id, l, pos) => {
      l.life += DT; l.t += DT;
      if (l.state === "in") {
        pos.x -= 6 * DT;
        if (pos.x <= l.hoverX) { l.state = "aim"; l.t = 0; l.locked = false; l.sw = 0; }
      } else if (l.state === "aim") {
        if (!l.locked) {
          const dy = p.y - pos.y, step = CFG.linerTrack * DT;
          pos.y += Math.abs(dy) <= step ? dy : Math.sign(dy) * step;
          if (l.t >= CFG.linerAim - CFG.linerLock) l.locked = true;
        }
        if (l.t >= CFG.linerAim) { l.state = "fire"; l.t = 0; l.shots = 0; l.nextShot = 0; }
      } else if (l.state === "fire") {
        while (l.shots < CFG.linerBurst && l.t >= l.nextShot) {
          addBullet(g, pos.x - 0.9, pos.y, -CFG.linerBulletSpeed, 0, { line: true });
          l.shots++; l.nextShot += CFG.linerGap;
        }
        if (l.shots >= CFG.linerBurst) { l.state = "rest"; l.t = 0; }
      } else if (l.state === "rest") {
        if (l.ty === undefined) l.ty = clamp(p.y + (g.rng() - 0.5) * 7, 1.8, 12.5);
        pos.y += clamp(l.ty - pos.y, -3 * DT, 3 * DT);
        if (l.t >= CFG.linerRest) { l.state = "aim"; l.t = 0; l.locked = false; l.ty = undefined; }
      }
      if (l.state !== "in" && l.state !== "out") { l.sw += DT; pos.x = l.hoverX + Math.sin(l.sw * 0.8) * 1.8; }
      if (l.state !== "out" && l.state !== "in" && (l.life > CFG.linerLife || !inWave) && l.state !== "fire") l.state = "out";
      if (l.state === "out") { pos.x -= 8 * DT; if (pos.x < -3) g.world.kill(id); }
    });
  }

  function bulletSystem(g) {
    const p = g.player;
    g.world.each(["bullet", "pos"], (id, b, pos) => {
      if (pos.x < -1 || pos.y < -1 || pos.y > H + 1 || pos.x > W + 2) { g.world.kill(id); return; }
      if (p.invuln <= 0 && p.stun <= 0 && Math.hypot(pos.x - p.x, pos.y - p.y) < CFG.playerRadius + 0.18) {
        g.world.kill(id); hitPlayer(g, pos.x, pos.y); return;
      }
      if (b.atConvoy && pos.x < CONVOY.x + 1.2 && Math.abs(pos.y - CONVOY.y) < 2.6) {
        g.world.kill(id);
        if (g.convoyInv <= 0) { g.convoyInv = CFG.convoyInvulnSec; loseLayer(g, "comboio atingido"); }
        g.events.push({ type: "convoyHit" });
      }
    });
  }

  function step(g, input) {
    if (g.status !== "playing") return;
    g.events.length = 0;
    const tick = g.tick;
    const p = g.player;
    const seg = segmentAt(tick);
    if (seg && seg.index !== g.segIndex) {
      g.segIndex = seg.index;
      g.events.push({ type: "segment", seg: seg.seg, index: seg.index });
      if (g.workshop) workshopResolve(g, "timeout"); // a onda recomeçou: o que estava aberto fecha com Equipar
      if (seg.seg.kind === "calm" && g.lastReunited && g.spawnedW > 0 && g.reunitedW >= CFG.workshopShare * g.spawnedW) workshopOpen(g);
    }
    const inWave = !!seg && seg.seg.kind === "wave";
    const waveNo = seg ? waveNumber(seg.index) : 0;
    if (inWave) g.tele.ticksWave++;
    else g.tele.ticksCalm++;
    const v = scrollSpeed(g);
    const I = intensity(g);

    // 1. Spawns planejados
    while (g.plan.length && g.plan[0].tick <= tick) spawnUnit(g, g.plan.shift());
    while (g.suppPlan.length && g.suppPlan[0].tick <= tick) spawnSupp(g, g.suppPlan.shift().kind);

    // 2. Jogador
    if (input.order) useOrder(g);
    if (g.workshop) {
      if (g.workshop.wait > 0) { // tempo antes de abrir: aviso na tela, sem escolha ainda
        g.workshop.wait -= DT;
        if (g.workshop.wait <= 0) g.events.push({ type: "workshopOpen", ws: g.workshop });
      } else g.workshop.left -= DT;
      if (g.workshop.wait > 0) { /* ainda chegando */ }
      else if (input.equip) workshopResolve(g, "equip");
      else if (input.giveBack) workshopResolve(g, "return");
      else if (g.workshop.left <= 0) workshopResolve(g, "timeout");
    }
    for (let i = p.orderRegen.length - 1; i >= 0; i--) {
      p.orderRegen[i] -= DT;
      if (p.orderRegen[i] <= 0) { p.orderRegen.splice(i, 1); p.orders = Math.min(CFG.ordersMax, p.orders + 1); }
    }
    if (p.invuln > 0) p.invuln -= DT;
    if (p.absorbCd > 0) p.absorbCd -= DT;
    const fx = gearFx(p);
    if (p.stun > 0) {
      // knockback que decai e congelamento: sem controle nem tiro
      p.stun -= DT;
      p.x = clamp(p.x + p.kx * DT, 0.8, W - 0.8); p.y = clamp(p.y + p.ky * DT, 0.8, H - 0.8);
      const f = Math.exp(-9 * DT); p.kx *= f; p.ky *= f;
    } else {
      const ax = clamp(input.ax || 0, -1, 1), ay = clamp(input.ay || 0, -1, 1);
      const len = Math.hypot(ax, ay) || 1;
      const k = len > 1 ? 1 / len : 1;
      p.x = clamp(p.x + ax * k * CFG.playerSpeed * fx.speedMul * DT, 0.8, W - 0.8);
      p.y = clamp(p.y + ay * k * CFG.playerSpeed * fx.speedMul * DT, 0.8, H - 0.8); // o chão é cenário em visão aérea: Olivia passa sobre ele
      p.fireCd -= DT;
      if (input.fire && p.fireCd <= 0) {
        p.fireCd = 1 / (CFG.fireRate * fx.fireMul);
        addShot(g, p.x + 0.9, p.y, 1, fx.pierce, p.gear.Mira ? p.gear.Mira.id : null);
      }
    }

    // 3. Unidades e zonas (Eq. 3)
    let inAnyZone = null;
    for (const u of g.units) {
      // velocidade única por unidade (nunca muda ao entrar, ser apoiada ou ser reunida)
      if (u.state !== "joining" && u.state !== "lost") u.vx = u.def.entry === "left" ? CFG.airSpeed : -(v * CFG.unitDriftFactor + u.def.extra + CFG.unitBase);
      if (u.state === "entering") {
        u.x += u.vx * DT;
        if (u.def.entry === "left" ? u.x >= 0.8 : u.x <= W - 0.8) {
          u.state = "active";
          g.events.push({ type: "arrived", unit: u });
        }
        continue;
      }
      if (u.state !== "active") continue;
      u.held = !inWave;
      if (!inWave) {
        // calmaria: unidade nunca entra em perigo. O relógio pausa e ela fica parada na borda até a próxima onda
        const lim = u.def.entry === "left" ? W - 3.2 : 4.3;
        u.x = u.def.entry === "left" ? Math.min(lim, u.x + u.vx * DT) : Math.max(lim, u.x + u.vx * DT);
      } else {
        u.x += u.vx * DT;
        if (u.clockDelay > 0) u.clockDelay -= DT; else u.timer -= DT; // o círculo aparece antes do relógio
      }
      let allFull = true;
      for (const z of u.zones) {
        if (z.disabled > 0) { z.disabled -= DT; allFull = false; continue; }
        const c = zoneCenter(u, z, tick);
        const chi = p.stun <= 0 && inZone(z, c, p.x, p.y) ? 1 : 0;
        if (chi) {
        inAnyZone = inAnyZone || u;
        // em perigo (pouco tempo): primeira entrada na zona dá +1 s, uma só vez
        if (!u.bonusUsed && u.clockDelay <= 0 && !u.held && timeLeft(u) < CFG.dangerSec) {
          u.bonusUsed = true; u.timer += CFG.dangerBonusSec; u.grace = (u.grace || 0) + CFG.dangerBonusSec;
          g.tele.dangerBonus = (g.tele.dangerBonus || 0) + 1;
          g.events.push({ type: "dangerBonus", unit: u });
        }
      }
        z.p = clamp(z.p + (chi - CFG.rho * (1 - chi)) * DT / u.def.tz, 0, 1);
        if (z.p < 1) allFull = false;
      }
      if (allFull) {
        u.state = "joining"; u.joinT = 0;
        g.lastReunited = u.def.label;
        g.reunitedW += u.def.w;
        g.tele.reunited++;
        reward(g, u);
        g.events.push({ type: "reunited", unit: u });
      } else if (u.timer <= 0 || (u.def.entry === "left" ? u.x > W - 3 : u.x < 4 - Math.abs(u.vx) * (u.grace || 0))) {
        u.state = "lost";
        g.tele.lost++;
        g.lostW += u.def.w;
        g.lostList.push(u.def.label);
        g.events.push({ type: "lost", unit: u });
      }
    }
    if (inAnyZone) g.tele.ticksInZone++;
    else g.tele.ticksIdle++;
    // Telemetria H1: troca de zona e abandono
    const curId = inAnyZone ? inAnyZone.id : null;
    if (curId !== p.zoneId) {
      if (p.zoneId !== null) {
        const prev = g.units.find((u) => u.id === p.zoneId);
        if (prev && prev.state === "active") { g.tele.zoneAbandons++; p.exitId = prev.id; p.exitTick = tick; }
      }
      if (curId !== null && p.exitId != null && p.exitId !== curId && tick - p.exitTick < 180) g.tele.zoneSwitches++;
      p.zoneId = curId;
    }
    // Unidade reunida sai de cena rumo ao comboio ao fundo e é removida (sem formação visível)
    for (const u of g.units) {
      if (u.state === "joining") {
        u.joinT += DT;
        // unidade resgatada com Cerco ativo segue na tela, na velocidade normal, até o Cerco ser destruído ou fechar
        u.cercoHold = g.supps.some((s) => s.kind === "cerco" && s.state === "active" && s.target === u);
        if (u.cercoHold) {
          u.vx = u.def.entry === "left" ? CFG.airSpeed : -(v * CFG.unitDriftFactor + u.def.extra + CFG.unitBase);
          const lim = u.def.entry === "left" ? W - 3.2 : 4.3;
          u.x = u.def.entry === "left" ? Math.min(lim, u.x + u.vx * DT) : Math.max(lim, u.x + u.vx * DT);
          continue;
        }
        // acelera para a esquerda, sem sumir; só vira dirigível do fundo ao sair pela borda esquerda
        const dir = u.def.entry === "left" ? 1 : -1; // entrou pela esquerda: sai pela direita, e vice-versa
        u.vx = dir > 0 ? Math.min(CFG.joinMaxSpeed, Math.max(u.vx, 0) + CFG.joinAccel * DT) : Math.max(-CFG.joinMaxSpeed, u.vx - CFG.joinAccel * DT);
        u.x += u.vx * DT;
        if (dir > 0 ? u.x > W + 3 : u.x < -3) {
          u.state = "ally"; g.allies.push(u);
          g.events.push({ type: "joined", unit: u });
        }
      } else if (u.state === "lost") {
        u.lostT = (u.lostT || 0) + DT;
      }
    }
    g.units = g.units.filter((u) => (u.state !== "lost" || u.lostT < 1.5) && u.state !== "ally");
    const shielders = g.supps.filter((s) => s.kind === "apoio" && s.state === "active");

    // 4. Sistemas de projéteis: movimento genérico (pos += vel·dt) e tiros do jogador vs supressores / inimigos
    movementSystem(g);
    shotVsSuppsSystem(g, shielders);

    // 5. Supressores e anéis (Eq. 4)
    for (const s of g.supps) {
      s.bob += DT * 2;
      if (s.state === "vanishing") { // efeito cumprido: o inimigo some na hora, sem fugir pela tela
        s.vanishT += DT;
        if (s.target) { s.x = s.target.x + s.off.x; s.y = s.target.y + s.off.y; }
        if (s.vanishT >= CFG.vanishSec) s.dead = true;
        continue;
      }
      if (s.state !== "active") continue;
      if (s.target) {
        if (s.target.state !== "active" && s.target.state !== "joining" && !retargetCerco(g, s, false)) { s.state = "vanishing"; s.vanishT = 0; continue; }
        const dx = s.target.x + s.off.x + Math.sin(s.bob * 0.45) * 0.9; // circula sobre a unidade, nunca parado
        const dy = s.target.y + s.off.y + Math.cos(s.bob * 0.37) * 0.8;
        if (s.travel) { // segue para a próxima unidade: voa até ela e só então volta a fechar
          const d = Math.hypot(dx - s.x, dy - s.y), step = CFG.cercoTravelSpeed * DT;
          if (d <= step) { s.travel = false; s.x = dx; s.y = dy; } else { s.x += (dx - s.x) / d * step; s.y += (dy - s.y) / d * step; }
        } else { s.x = dx; s.y = dy; }
      } else {
        s.x -= v * CFG.unitDriftFactor * DT;
        if (s.y0 === undefined) s.y0 = s.y;
        s.y = clamp(s.y0 + Math.sin(s.bob * 0.4) * 1.6, 1.5, 12.5);
        if (s.x < 1) { s.dead = true; continue; }
      }
      // tiro defensivo: Cerco e Emboscada se protegem de Olivia (perto, ou logo depois de levarem tiro)
      s.alert = Math.max(0, (s.alert || 0) - DT); s.fireCd = (s.fireCd === undefined ? 1 + g.rng() : s.fireCd) - DT;
      if (s.kind !== "apoio" && s.fireCd <= 0 && (s.alert > 0 || Math.hypot(p.x - s.x, p.y - s.y) < CFG.suppRange) && s.x < W - 1) {
        s.fireCd = CFG.suppFire; s.firing = 0.3;
        const base = Math.atan2(p.y - s.y, p.x - s.x), n = s.kind === "emboscada" ? 2 : 1;
        for (let k = 0; k < n; k++) { const a = base + (k - (n - 1) / 2) * 0.22; addBullet(g, s.x, s.y, Math.cos(a) * CFG.bulletSpeed, Math.sin(a) * CFG.bulletSpeed, { atConvoy: false }); }
      }
      s.firing = Math.max(0, (s.firing || 0) - DT);
      if (!s.target && s.travel) { s.travelT = (s.travelT || 0) - DT; if (s.travelT <= 0) s.travel = false; }
      s.shielded = s.kind !== "apoio" && shielders.some((a) => a !== s && Math.hypot(a.x - s.x, a.y - s.y) < 8);
      if (s.hp <= 0) {
        s.dead = true;
        g.tele.ringsBroken++;
        g.events.push({ type: "supBroken", s });
        continue;
      }
      if (s.def.Ta > 0) {
        s.q = clamp(s.q + (s.travel ? 0 : DT / s.def.Ta) - CFG.delayPerHit * s.hits, 0, 1);
        s.hits = 0;
        if (s.q >= 1) {
          g.tele.ringsClosed++;
          if (s.kind === "cerco" && s.target) {
            // Cerco fechado MATA a unidade: até lá ela anda normal (nem para nem desacelera) com o Cerco preso a ela
            const tu = s.target, wasJoining = tu.state === "joining";
            tu.zones.forEach((z) => { z.p = 0; z.disabled = 2.5; });
            tu.state = "lost"; tu.lostBy = "cerco"; tu.lostT = 0;
            g.tele.cercoKills = (g.tele.cercoKills || 0) + 1;
            if (wasJoining) { // já resgatada: perde o crédito de reunida
              g.reunitedW -= tu.def.w; g.tele.alliesDestroyed++;
            } else {
              g.tele.lost++; g.lostW += tu.def.w; g.lostList.push(tu.def.label);
            }
            g.events.push({ type: "lost", unit: tu, by: "cerco", rescued: wasJoining });
            g.events.push({ type: "ringClosed", s, text: wasJoining ? "Cerco fechado: unidade resgatada derrubada" : "Cerco fechado: unidade perdida" });
            // o Cerco não some: segue para a próxima unidade (a menos escoltada primeiro)
            if (retargetCerco(g, s, true)) continue;
          } else if (s.kind === "emboscada") {
            // derruba o dirigível MIRADO (qualquer um do comboio, menos o comando); se ele já caiu, sorteia outro
            let tg = s.aim, pool = ambushTargets(g);
            const valid = (x) => x && (x.type === "escort" ? g.escorts[x.i] : g.allies.some((a) => a.id === x.id));
            if (!valid(tg)) tg = pool.length ? pool[Math.floor(g.rng() * pool.length)] : null;
            if (!tg) g.events.push({ type: "ringClosed", s, text: "Emboscada: sem alvo" });
            else if (tg.type === "ally") {
              const k = g.allies.findIndex((a) => a.id === tg.id), ally = g.allies.splice(k, 1)[0];
              ally.state = "destroyed";
              g.reunitedW -= ally.def.w;
              g.tele.alliesDestroyed++;
              g.events.push({ type: "ringClosed", s, text: "Emboscada: dirigível reunido derrubado", allyId: ally.id });
            } else {
              dropEscort(g, tg.i);
              g.tele.layersLost++; g.tele.escortsDown = (g.tele.escortsDown || 0) + 1;
              const phiLoss = Math.min(g.reunitedW, CFG.escortLossW); g.reunitedW -= phiLoss; g.tele.phiLostAmbush = (g.tele.phiLostAmbush || 0) + phiLoss;
              g.events.push({ type: "ringClosed", s, text: "Emboscada: dirigível de escolta derrubado", escort: true, phiLoss });
              g.events.push({ type: "layerLost", why: "emboscada" });
            }
          }
          if (s.kind === "emboscada" && (s.chain || 0) < CFG.ambushChain) { // busca o próximo alvo e arma um NOVO anel
            const pool = ambushTargets(g);
            if (pool.length) {
              s.chain = (s.chain || 0) + 1; s.aim = pool[Math.floor(g.rng() * pool.length)];
              s.q = 0; s.hits = 0; s.travel = true; s.travelT = CFG.ambushRearm; s.hp = Math.max(s.hp, Math.ceil(s.def.hp / 2));
              g.events.push({ type: "suppRetarget", s });
              continue;
            }
          }
          s.state = "vanishing"; s.vanishT = 0;
        }
      }
    }
    g.supps = g.supps.filter((s) => !s.dead);

    // 6. Inimigos (ECS): aparição por tabela, IA por tipo, dano dos tiros, mortes e balas
    const ctx = { tick, inWave, waveNo, I, p };
    spawnSystem(g, ctx);
    raiderSystem(g, ctx);
    diverSystem(g, ctx);
    linerSystem(g, ctx);
    shotVsEnemiesSystem(g);
    deathSystem(g);
    if (g.convoyInv > 0) g.convoyInv -= DT;
    bulletSystem(g);
    g.world.flush(); // remoções adiadas aplicadas só no fim do passo

    // 8. Fim
    g.tick++;
    if (g.status === "playing" && g.tick >= g.endTick) {
      g.units.forEach((u) => { if (u.state === "active") { u.state = "lost"; g.tele.lost++; g.lostW += u.def.w; g.lostList.push(u.def.label); } });
      g.status = "won";
      g.events.push({ type: "won" });
    }
  }

  // Nota da fase (proposta): recuperação (peso principal) + integridade
  function grade(g) {
    const recovery = g.totalW ? g.reunitedW / g.totalW : 0;
    const integrity = clamp(g.layers / CFG.layers, 0, 1) * 0.7 + clamp(1 - g.tele.falls / 4, 0, 1) * 0.3;
    const score = clamp(0.65 * recovery + 0.35 * integrity + g.returnBonus, 0, 1);
    const letter = score >= 0.9 ? "S" : score >= 0.75 ? "A" : score >= 0.6 ? "B" : score >= 0.4 ? "C" : "D";
    return { recovery, integrity, score, letter };
  }

  return {
    W, H, GROUND_Y, LANE_Y, ambushTargets, STAGE, staggered, DT, CONVOY, CFG, UNIT_TYPES, SUPP_TYPES,
    create, step, phi, scrollSpeed, intensity, timeLeft, zoneCenter, zoneAnchor, inZone, segmentAt, waveNumber, progress, grade,
    FIELD_ITEMS, gearFx, ENEMY_DEFS, validateEnemyDefs, spawnEnemy, addBullet, addShot, list,
  };
});

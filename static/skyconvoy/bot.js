/*
 * Piloto automático simples, usado para (1) sanidade de balanceamento no teste headless e
 * (2) demonstração com ?auto=1. NÃO representa jogador humano: serve só de linha de base.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./sim.js"));
  else root.VWBot = factory(root.VWSim);
})(this, function (Sim) {
  "use strict";

  // style: "nearest" (ingênuo: zona mais próxima) | "smart" (pondera peso, janela e anéis)
  function makeBot(style) {
    return function think(g) {
      const p = g.player;
      const active = g.units.filter((u) => u.state === "active");
      let target = null, best = -Infinity;
      for (const u of active) {
        for (const z of u.zones) {
          if (z.p >= 1) continue;
          const c = Sim.zoneAnchor(z, Sim.zoneCenter(u, z, g.tick));
          const d = Math.hypot(c.x - p.x, c.y - p.y);
          let score;
          if (style === "nearest") score = -d;
          else {
            const needT = (1 - z.p) * u.def.tz + d / Sim.CFG.playerSpeed;
            const feasible = needT < u.timer && c.x > 5 ? 1 : -3;
            score = (u.def.w / needT) * 4 + feasible;
          }
          if (score > best) { best = score; target = { u, z, c }; }
        }
      }
      const inp = { ax: 0, ay: 0, fire: true };
      const foes = (kind) => Sim.list(g, [kind, "pos"]); // consultas ECS: [{ id, <kind>, pos }]
      if (!target) {
        // sem zona: patrulha perto do comboio, atirando
        inp.ax = p.x > 12 ? -1 : p.x < 9 ? 1 : 0;
        const foe = foes("raider").sort((a, b) => a.pos.x - b.pos.x)[0];
        inp.ay = foe ? Math.sign(foe.pos.y - p.y) * Math.min(1, Math.abs(foe.pos.y - p.y)) : 0;
        return inp;
      }
      let gx = target.c.x, gy = target.c.y;
      // supressor ameaçando esta unidade (ou emboscada): alinhar a mira
      const threat = g.supps
        .filter((s) => s.state === "active" && s.def.Ta > 0 && (s.target === target.u || (style === "smart" && s.kind === "emboscada" && s.q > 0.55)))
        .sort((a, b) => b.q - a.q)[0];
      if (threat && style === "smart" && threat.q > 0.4) {
        // fica na zona (se possível), alinhado ao y do supressor
        const inside = Sim.inZone(target.z, Sim.zoneCenter(target.u, target.z, g.tick), p.x, p.y);
        if (threat.target === target.u) {
          gy = clampToZone(target, threat.y);
          gx = Math.min(target.c.x + 0.5, threat.x - 3);
        } else if (!inside || threat.q > 0.8) {
          gx = threat.x - 3; gy = threat.y;
        }
      }
      if (!threat) {
        // sem anel ameaçando: mira no caça mais próximo sem sair da zona
        const foe = foes("raider").filter((r) => r.pos.x > p.x).sort((a, b) => a.pos.x - b.pos.x)[0];
        if (foe && Sim.inZone(target.z, Sim.zoneCenter(target.u, target.z, g.tick), p.x, p.y)) gy = clampToZone(target, foe.pos.y);
      }
      const dx = gx - p.x, dy = gy - p.y;
      const m = Math.hypot(dx, dy);
      if (m > 0.25) { inp.ax = dx / m; inp.ay = dy / m; }
      // desvio: bala inimiga próxima e vindo na direção do biplano
      const threats = Sim.list(g, ["bullet", "pos", "vel"]).map((o) => ({ x: o.pos.x, y: o.pos.y, vx: o.vel.vx, vy: o.vel.vy }))
        .concat(Sim.list(g, ["diver", "pos"]).filter((o) => o.diver.state === "dive" || o.diver.locked).map((o) => ({ x: o.pos.x, y: o.pos.y, vx: o.diver.dx * Sim.CFG.diverSpeed, vy: o.diver.dy * Sim.CFG.diverSpeed })));
      for (const b of threats) {
        const rx = p.x - b.x, ry = p.y - b.y, d = Math.hypot(rx, ry);
        if (d < 3.6 && rx * b.vx + ry * b.vy > 0 && Math.abs(rx * (b.vy / (Math.hypot(b.vx, b.vy) || 1)) - ry * (b.vx / (Math.hypot(b.vx, b.vy) || 1))) < 1.3) {
          const sp = Math.hypot(b.vx, b.vy) || 1;
          const side = ry * (b.vx / sp) - rx * (b.vy / sp) > 0 ? 1 : -1; // lado da bala
          inp.ax += (-b.vy / sp) * side * 4;
          inp.ay += (b.vx / sp) * side * 4;
        }
      }
      // atirador de linha com a mira travada (ou atirando): sai da altura da linha
      for (const o of foes("liner")) {
        if ((o.liner.locked || o.liner.state === "fire") && Math.abs(p.y - o.pos.y) < 1.4 && o.pos.x > p.x) inp.ay += (p.y >= o.pos.y ? 1 : -1) * 3;
      }
      return inp;
    };
  }

  function clampToZone(t, y) {
    const r = t.z.def.shape === "ring" ? 1.2 : t.z.def.shape === "arc" ? 1 : t.z.def.r;
    return Math.min(t.c.y + r * 0.8, Math.max(t.c.y - r * 0.8, y));
  }

  return { makeBot };
});

/*
 * Mini-ECS do POC (ver notas ecs-entity-component-system e data-oriented-design).
 *  - Entity: só um ID numérico (nunca reutilizado, então não precisa de "geração").
 *  - Component: dado puro, sem lógica. Cada tipo vive no seu próprio armazém denso (sparse set):
 *    `ids[]` e `data[]` em paralelo, com `index` (id -> posição) para acesso O(1).
 *  - System: função que faz `world.each([...componentes], fn)` e processa todas as entidades que os têm.
 *  - Remoção adiada: `kill(id)` só marca; `flush()` tira de todos os armazéns (swap-remove) no fim do bloco,
 *    então nenhum sistema invalida a iteração de outro.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.VWEcs = factory();
})(this, function () {
  "use strict";

  function createWorld() {
    let nextId = 1;
    const stores = new Map(); // nome do componente -> { ids, data, index }
    const alive = new Set();
    const dying = new Set();

    const store = (name) => {
      let s = stores.get(name);
      if (!s) { s = { ids: [], data: [], index: new Map() }; stores.set(name, s); }
      return s;
    };
    function removeFrom(s, id) {
      const i = s.index.get(id);
      if (i === undefined) return;
      const last = s.ids.length - 1;
      if (i !== last) { s.ids[i] = s.ids[last]; s.data[i] = s.data[last]; s.index.set(s.ids[i], i); }
      s.ids.pop(); s.data.pop(); s.index.delete(id);
    }

    const w = {
      create(comps) {
        const id = nextId++;
        alive.add(id);
        if (comps) for (const k in comps) w.add(id, k, comps[k]);
        return id;
      },
      add(id, name, data) {
        const s = store(name), i = s.index.get(id);
        if (i !== undefined) { s.data[i] = data; return data; }
        s.index.set(id, s.ids.length); s.ids.push(id); s.data.push(data);
        return data;
      },
      get(id, name) {
        const s = stores.get(name);
        if (!s) return undefined;
        const i = s.index.get(id);
        return i === undefined ? undefined : s.data[i];
      },
      has(id, name) { const s = stores.get(name); return !!s && s.index.has(id); },
      isAlive(id) { return alive.has(id) && !dying.has(id); },
      kill(id) { if (alive.has(id)) dying.add(id); },
      flush() {
        if (!dying.size) return;
        for (const id of dying) { for (const s of stores.values()) removeFrom(s, id); alive.delete(id); }
        dying.clear();
      },
      count(name) {
        const s = stores.get(name);
        if (!s) return 0;
        let n = s.ids.length;
        if (dying.size) for (const id of dying) if (s.index.has(id)) n--;
        return n;
      },
      // Query: chama fn(id, c1, c2, ...) para toda entidade com TODOS os componentes pedidos.
      // Itera o menor armazém (join barato); entidades marcadas com kill() são puladas.
      each(names, fn) {
        let base = null;
        const sts = [];
        for (const n of names) {
          const s = stores.get(n);
          if (!s) return;
          sts.push(s);
          if (!base || s.ids.length < base.ids.length) base = s;
        }
        const len = base.ids.length; // entidades criadas durante a iteração só entram no próximo sistema
        for (let k = 0; k < len; k++) {
          const id = base.ids[k];
          if (id === undefined || dying.has(id)) continue;
          const args = [id];
          let ok = true;
          for (const s of sts) {
            const i = s.index.get(id);
            if (i === undefined) { ok = false; break; }
            args.push(s.data[i]);
          }
          if (ok) fn.apply(null, args);
        }
      },
    };
    return w;
  }

  return { createWorld };
});

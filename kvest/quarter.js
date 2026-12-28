/* Один квартал для трёх входов. У карты нет зависимости от состояния сюжета. */
window.KV = { quests:{}, quest(q){ this.quests[q.id]=q; } };
KV.quarter = function(stage, cv, events) {
    const K = Kit;
    // ——— единая карта 72×20: Роса (0,1) · Двор (24,0) · Родные (48,1) ———
    var W = new Iso.World({
      canvas: cv, stage: stage, cols: 72, rows: 20, ext: 2, top: 130, start: [36.5, 15.2], flat: true, ts: 44, zk: 0.72,
      minZoom: window.innerWidth > 700 ? 0.88 : 0.56, maxZoom: 1.2, font: K.FONT,
      // У двора северная граница проходит у проходной, у офисов — у окон.
      walkArea: function (x,y) {
        x = Math.max(.24, Math.min(71.76,x));
        var top = x>24 && x<48 ? 3.24 : 1.24;
        return [x,Math.max(top,Math.min(18.76,y))];
      },
      ...events
    });
    var F = window.KVF(W);

    function shiftObj(o, ox, oy) {
      ['x', 'ax', 'tx', 'hx'].forEach(function (k) { if (o[k] != null) o[k] += ox; });
      ['y', 'ay', 'ty', 'hy'].forEach(function (k) { if (o[k] != null) o[k] += oy; });
      if (o.orbit) { o.orbit.cx += ox; o.orbit.cy += oy; }
    }
    function shiftLights(from, ox, oy) {
      for (var i = from; i < W.lights.length; i++) W.lights[i] = [W.lights[i][0] + ox, W.lights[i][1] + oy].concat(W.lights[i].slice(2));
    }

    var nl0 = W.lights.length;
    W.ox = 0; W.oy = 1;
    var client = window.KVOffice.client(W, F);
    client.spots.c_line={id:'c_line',label:'Линия фасовки',x:20.55,y:5.9,tx:21.3,ty:5.9,tz:32,hx:21.3,hy:5.9};
    client.defaults.c_line=['По ленте едут баночки. На последней кто-то нарисовал маленькую улыбку.'];
    shiftLights(nl0, 0, 1);

    var nl1 = W.lights.length;
    W.ox = 24; W.oy = 0;
    var yard = window.KVOffice.dvor(W, F, { embedded: true, hub: true });
    shiftLights(nl1, 24, 0);

    var nl2 = W.lights.length;
    W.ox = 48; W.oy = 1;
    var agency = window.KVOffice.agency(W, F);
    shiftLights(nl2, 48, 1);

    W.ox = 0; W.oy = 0;
    // блокируем пустые полосы над/под корпусами
    W.block(0, 0, 23, 0); W.block(0, 19, 23, 19);
    W.block(48, 0, 71, 0); W.block(48, 19, 71, 19);

    Object.keys(client.npcs).forEach(function (k) { shiftObj(client.npcs[k], 0, 1); });
    Object.keys(client.spots).forEach(function (k) { shiftObj(client.spots[k], 0, 1); });
    Object.keys(yard.npcs).forEach(function (k) { shiftObj(yard.npcs[k], 24, 0); });
    Object.keys(yard.spots).forEach(function (k) { shiftObj(yard.spots[k], 24, 0); });
    Object.keys(agency.npcs).forEach(function (k) { shiftObj(agency.npcs[k], 48, 1); });
    Object.keys(agency.spots).forEach(function (k) { shiftObj(agency.spots[k], 48, 1); });

    var allNpcs = Object.assign({}, yard.npcs, client.npcs, agency.npcs);
    var allSpots = Object.assign({}, yard.spots, client.spots, agency.spots);
    var allDefaults = Object.assign({}, yard.defaults, client.defaults, agency.defaults);


    W.o.bg = '#d6e4f1';
    W.night = true;
    W.o.winter = true;
    W.o.reduced = K.reduced;
    window.KVWinter(W);
    (client.lights || []).forEach(function (L) { W.lights.push([L[0], L[1] + 1].concat(L.slice(2))); });
    (agency.lights || []).forEach(function (L) { W.lights.push([L[0] + 48, L[1] + 1].concat(L.slice(2))); });
    W.spots = Object.keys(allSpots).map(function (k) { return allSpots[k]; });
    Object.keys(allNpcs).forEach(function (k) { allNpcs[k].talkable = true; });
    W.npcs = Object.values(allNpcs);
    return { W, npcs:allNpcs, spots:allSpots, defaults:allDefaults,
      looks:{client:client.look,agency:agency.look} };
};

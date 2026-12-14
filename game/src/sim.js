// TURNDEBT deterministic simulation. One law: any unit may borrow extra
// turns from tomorrow at 40% interest. Borrow 1 turn now, repay 2 at dawn
// (1 + 40% rounded up across the ledger), or pay the debt in HP.
// No hidden RNG: every forecast is exact and itemised before you confirm.

import { CLASSES, FOES, BATTLES, TERRAINS, COMBOS, STATUS } from "./data.js";

export const W = 12, H = 9;
export const INTEREST = 0.4;
export const HP_PER_TURN = 6; // dawn price of one unpaid borrowed turn

export function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
export const key = (x, y) => x + "," + y;

export function makeBattle(battleId, seed = 7, roster = null) {
  const def = BATTLES[battleId], r = rng(seed * 31 + battleId);
  const tiles = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const t = TERRAINS[Math.floor(r() * TERRAINS.length)];
    tiles.push({ x, y, terrain: (x < 2 || x > W - 3) ? TERRAINS[0] : t, height: r() < 0.16 ? 1 : 0 });
  }
  const squad = roster ?? [0, 1, 2, 3, 10, 15].map(i => ({ classId: i, hp: CLASSES[i].hp, wound: 0 }));
  const units = squad.map((s, i) => {
    const c = CLASSES[s.classId];
    return { id: "h" + i, side: "hero", classId: s.classId, name: c.name, glyph: c.glyph, color: c.color,
      x: 1 + (i % 2), y: 1 + i, hp: s.hp, maxHp: c.hp, move: c.move, range: c.range,
      debt: 0, borrowed: 0, status: [], acted: false, wound: s.wound || 0 };
  });
  for (let i = 0; i < def.foes; i++) {
    const f = FOES[(battleId * 3 + i) % FOES.length];
    units.push({ id: "f" + i, side: "foe", foeId: f.id, name: f.name, glyph: ["♟","♞","♜","♝"][i % 4], color: ["#5a4a72","#7a3b5e","#3d5a80","#6d597a","#99582a"][i % 5],
      x: W - 2 - (i % 3), y: (i * 2 + 1) % H, hp: f.hp, maxHp: f.hp, move: f.move, range: f.range,
      dmg: f.dmg, debt: 0, borrowed: 0, status: [], acted: false });
  }
  if (def.boss) units.push({ id: "boss", side: "foe", boss: true, name: def.boss.name, glyph: "⚖", color: "#8d0801",
    x: W - 2, y: 4, hp: def.boss.hp, maxHp: def.boss.hp, move: 3, range: 2, dmg: def.boss.dmg,
    debt: 0, borrowed: 0, status: [], acted: false, rule: def.boss.rule });
  const st = { def, tiles, units, round: 1, dawnIn: def.dawn, log: [], over: null,
    stats: { borrowed: 0, interestPaid: 0, collectorsFelled: 0, defaults: 0, combos: 0 },
    relics: [], seed };
  log(st, `Battle ${battleId + 1} of 36 — ${def.name}. Dawn collection in ${def.dawn} rounds.`);
  if (def.boss) log(st, `${def.boss.name}: ${def.boss.rule}.`);
  return st;
}

export function log(st, msg) { st.log.unshift(msg); if (st.log.length > 40) st.log.pop(); }
export const tileAt = (st, x, y) => st.tiles[y * W + x];
export const unitAt = (st, x, y) => st.units.find(u => u.hp > 0 && u.x === x && u.y === y);
export const heroes = st => st.units.filter(u => u.side === "hero" && u.hp > 0);
export const foes = st => st.units.filter(u => u.side === "foe" && u.hp > 0);
export const totalDebt = st => heroes(st).reduce((s, u) => s + u.debt, 0);
// Repay = borrowed + 40% interest, rounded up once across the whole ledger.
export const repayTurns = borrowed => borrowed + Math.ceil(borrowed * INTEREST);
export const dawnHpPrice = st => Math.max(0, repayTurns(totalDebt(st)) - totalDebt(st)) * HP_PER_TURN
  + totalDebt(st) * 0; // interest portion priced in HP if you pay cash instead of turns
export const dawnPriceFor = borrowed => borrowed > 0 ? repayTurns(borrowed) * HP_PER_TURN + 1 : 0; // +1 ledger fee
export const dawnFullPrice = st => dawnPriceFor(totalDebt(st));

export function reachable(st, u) {
  const seen = new Map([[key(u.x, u.y), 0]]), q = [{ x: u.x, y: u.y, c: 0 }];
  while (q.length) {
    const cur = q.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = cur.x + dx, y = cur.y + dy;
      if (x < 0 || y < 0 || x >= W || y >= H) continue;
      const cost = cur.c + tileAt(st, x, y).terrain.moveCost;
      if (cost > u.move || (seen.has(key(x, y)) && seen.get(key(x, y)) <= cost)) continue;
      if (unitAt(st, x, y) && unitAt(st, x, y) !== u) continue;
      seen.set(key(x, y), cost); q.push({ x, y, c: cost });
    }
  }
  return seen;
}

// Exact forecast: itemised modifiers, kill yes/no, counter, debt change,
// and the chain from this one action to the dawn bill and the objective.
export function forecast(st, u, skill, target) {
  const mods = [];
  let dmg = skill.dmg; mods.push(["base", skill.dmg]);
  const ht = tileAt(st, u.x, u.y), tt = tileAt(st, target.x, target.y);
  if (ht.height > tt.height) { dmg += 2; mods.push(["high ground", 2]); }
  const flank = heroes(st).some(h => h !== u && dist(h, target) === 1);
  if (flank && u.side === "hero") { dmg += 2; mods.push(["flank", 2]); }
  if (tt.terrain.cover) { dmg -= tt.terrain.cover; mods.push([tt.terrain.name + " cover", -tt.terrain.cover]); }
  const combo = COMBOS.find(c => target.status.includes(c.a) && target.status.includes(c.b));
  if (combo) { dmg += combo.bonus; mods.push([combo.name + " combo", combo.bonus]); }
  dmg = Math.max(1, dmg);
  const kill = dmg >= target.hp;
  const counter = !kill && dist(u, target) <= (target.range || 1) ? Math.max(1, (target.dmg || 5) - 2) : 0;
  const debtAfter = totalDebt(st) + (u.side === "hero" ? skill.cost : 0);
  return { dmg, mods, kill, counter, combo: combo?.name || null,
    targetHpAfter: Math.max(0, target.hp - dmg),
    chain: [
      `${skill.name}: ${dmg} DMG${kill ? " → KILL" : ` → ${target.name} at ${Math.max(0, target.hp - dmg)} HP`}`,
      skill.cost ? `debt ${totalDebt(st)} → ${debtAfter} borrowed turns` : "no new debt",
      `dawn bill: repay ${repayTurns(debtAfter)} turns or pay ${dawnPriceFor(debtAfter)} HP`,
      kill && target.boss ? "boss felled → objective done, ledger closed" :
        foes(st).length - (kill ? 1 : 0) === 0 ? "last foe falls → objective done" :
        `${foes(st).length - (kill ? 1 : 0)} foes remain after this`,
    ] };
}

export function borrowTurn(st, u) {
  u.debt += 1; u.borrowed += 1; u.acted = false; st.stats.borrowed += 1;
  log(st, `${u.name} borrows 1 turn. Ledger: ${totalDebt(st)} borrowed, repay ${repayTurns(totalDebt(st))} at dawn or ${dawnFullPrice(st)} HP.`);
  return u;
}

export function applySkill(st, u, skill, target) {
  const f = forecast(st, u, skill, target);
  target.hp -= f.dmg;
  if (u.side === "hero" && skill.cost) { u.debt += skill.cost; st.stats.borrowed += skill.cost; }
  const stName = STATUS[(u.classId ?? 0) % STATUS.length];
  if (target.hp > 0 && !target.status.includes(stName)) target.status.push(stName);
  if (f.combo) st.stats.combos += 1;
  log(st, `${u.name} — ${skill.name}: ${f.dmg} DMG${f.kill ? ", KILL" : ""}${f.combo ? " (" + f.combo + ")" : ""}. ${target.name} ${Math.max(0, target.hp)}/${target.maxHp} HP.`);
  if (f.kill && target.boss) { st.stats.collectorsFelled += 1; log(st, `${target.name} felled. The ledger trembles.`); }
  if (f.counter) { u.hp -= f.counter; log(st, `${target.name} counters for ${f.counter}. ${u.name} ${Math.max(0, u.hp)} HP.`); }
  u.acted = true;
  checkEnd(st);
  return f;
}

export function enemyIntents(st) {
  return foes(st).map(f => {
    const t = heroes(st).sort((a, b) => dist(f, a) - dist(f, b))[0];
    if (!t) return null;
    const inRange = dist(f, t) <= f.move + f.range;
    return { foe: f, target: t, dmg: inRange ? f.dmg : 0,
      text: inRange ? `${f.name} → ${t.name}: ${f.dmg} DMG` : `${f.name} advances on ${t.name}` };
  }).filter(Boolean);
}

export function enemyPhase(st) {
  for (const f of foes(st)) {
    const t = heroes(st).sort((a, b) => dist(f, a) - dist(f, b))[0];
    if (!t) break;
    // Greedy step toward target, then exact-damage strike if in range.
    let best = { x: f.x, y: f.y }, bd = dist(f, t);
    for (const k of reachable(st, f).keys()) {
      const [x, y] = k.split(",").map(Number), d = Math.abs(x - t.x) + Math.abs(y - t.y);
      if (d < bd) { bd = d; best = { x, y }; }
    }
    f.x = best.x; f.y = best.y;
    if (dist(f, t) <= f.range) {
      t.hp -= f.dmg;
      log(st, `${f.name} hits ${t.name} for exactly ${f.dmg}. ${t.name} ${Math.max(0, t.hp)} HP.`);
      if (t.hp <= 0) log(st, `${t.name} falls. Permadeath: the ledger keeps the name.`);
    }
  }
  checkEnd(st);
}

// Dawn: the Creditor collects. Pay turns (heroes skip actions) or pay HP.
export function dawnCollection(st, payWith = "hp") {
  const borrowed = totalDebt(st), repay = repayTurns(borrowed);
  const interest = repay - borrowed, hpPrice = dawnPriceFor(borrowed);
  const result = { borrowed, repay, interest, hpPrice, payWith, taken: [] };
  if (payWith === "hp") {
    let left = hpPrice;
    for (const u of heroes(st).sort((a, b) => b.debt - a.debt)) {
      const share = Math.min(left, Math.ceil(hpPrice * (u.debt / Math.max(1, borrowed))) || 0);
      const take = Math.min(share, Math.max(0, u.hp - 1));
      u.hp -= take; left -= take; result.taken.push([u.name, take]);
      if (take) log(st, `Dawn: ${u.name} pays ${take} HP on ${u.debt} borrowed turns.`);
    }
    if (left > 0) { st.stats.defaults += 1; log(st, `DEFAULT: ${left} HP unpayable. The Creditor marks the squad.`); }
  } else {
    let left = repay;
    for (const u of heroes(st)) { const skip = Math.min(left, 2); u.skipRounds = skip; left -= skip; result.taken.push([u.name, skip + " turns"]); }
    log(st, `Dawn: squad repays ${repay} turns. Borrowed time comes home.`);
  }
  st.stats.interestPaid += interest;
  heroes(st).forEach(u => { u.debt = 0; });
  st.dawnIn = st.def.dawn;
  checkEnd(st);
  return result;
}

export function endRound(st) {
  enemyPhase(st);
  st.round += 1; st.dawnIn -= 1;
  heroes(st).forEach(u => { u.acted = (u.skipRounds || 0) > 0; if (u.skipRounds) u.skipRounds -= 1; });
  if (st.dawnIn <= 0 && !st.over) return dawnCollection(st, "hp");
  log(st, `Round ${st.round}. Dawn collection in ${st.dawnIn} rounds. Debt ${totalDebt(st)} borrowed → repay ${repayTurns(totalDebt(st))} or ${dawnFullPrice(st)} HP.`);
  return null;
}

function checkEnd(st) {
  if (foes(st).length === 0) st.over = "victory";
  else if (heroes(st).length === 0) st.over = "defeat";
}

// Blind pressing check: borrowing every turn must lose. Used by the log
// and the ledger screen; the maths is shown to the player, not hidden.
export function blindPressEv(st) {
  const gain = 7; // average extra action value in HP terms
  const cost = HP_PER_TURN * (1 + INTEREST);
  return { gain, cost: Math.round(cost * 10) / 10, ev: Math.round((gain - cost) * 10) / 10 };
}

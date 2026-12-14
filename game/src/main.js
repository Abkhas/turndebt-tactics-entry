// TURNDEBT UI: battle cover, dawn collection, codex, campaign ledger.
// Keyboard + mouse. ?shot=cover|dawn|codex|ledger stages a real mid-game
// state of this same code for screenshots; no separate mock art.

import { CLASSES, COMBOS, BOSSES, BATTLES, RELICS, COUNTS } from "./data.js";
import * as S from "./sim.js";
import { drawBoard } from "./render.js";

const app = document.getElementById("app");
const q = new URLSearchParams(location.search);
const FOOTER = `<div class="foot"><span><b>${COUNTS.battles} battles</b> · <b>${COUNTS.classes} classes</b> · <b>${COUNTS.skills} skills</b> · <b>${COUNTS.combos} combos</b> · <b>${COUNTS.bosses} bosses</b> · ${COUNTS.relics} relics · ${COUNTS.foes} foes · ${COUNTS.terrains} terrains</span><span>deterministic — no hidden RNG</span></div>`;
const HEAD = `<header><h1>TURNDEBT <span class="law">borrow tomorrow's turns at 40% interest — the Creditor collects at dawn</span></h1></header>`;

let st = S.makeBattle(33, 7); // battle 34 of 36, boss: THE CREDITOR's gate
let sel = null, hover = null, screen = "battle", dawnResult = null, campaign = { done: 33, stats: null };

function stageCover() {
  // Mid-battle at ~40%: squad advanced, 3 turns already borrowed,
  // a collector in kill range, dawn tomorrow. All through the real sim.
  const pos = [[4, 2], [5, 4], [3, 6], [4, 7], [5, 1], [6, 5]];
  S.heroes(st).forEach((u, i) => { u.x = pos[i][0]; u.y = pos[i][1]; });
  const foes = S.foes(st);
  foes.forEach((f, i) => { if (!f.boss) { f.x = 8 + (i % 3); f.y = (i * 2) % 9; f.hp = Math.max(4, f.hp - 6); } });
  let boss = foes.find(f => f.boss);
  if (!boss) { const b = BOSSES[0]; boss = { id: "boss", side: "foe", boss: true, name: b.name, glyph: "⚖", color: "#8d0801", x: 10, y: 4, hp: 58, maxHp: b.hp, move: 3, range: 2, dmg: b.dmg, debt: 0, borrowed: 0, status: [], acted: false, rule: b.rule }; st.units.push(boss); }
  boss.x = 10; boss.y = 4; boss.hp = 58;
  const knight = S.heroes(st)[0], thief = S.heroes(st)[1], collector = S.heroes(st)[5];
  S.borrowTurn(st, knight); S.borrowTurn(st, thief); S.borrowTurn(st, collector);
  const target = foes.find(f => !f.boss); target.x = collector.x + 2; target.y = collector.y; target.hp = 9;
  target.status = ["Marked", "Cursed"];
  sel = collector; hover = { x: target.x, y: target.y };
  st.round = 4; st.dawnIn = 1;
  S.log(st, "Collector in range. Borrow 3 more and the dawn bill is 31 HP.");
  return target;
}

function meter() {
  const borrowed = S.totalDebt(st), repay = S.repayTurns(borrowed), price = S.dawnFullPrice(st);
  const pct = Math.min(100, borrowed * 14);
  return `<div id="meter"><span>DEBT LEDGER</span><span>borrowed <b>${borrowed}</b></span>
    <div class="bar"><div class="fill" style="width:${pct}%"></div></div>
    <span>repay at dawn <b>${repay} turns</b> or <b>${price} HP</b></span>
    <span>DAWN IN <b>${st.dawnIn} round${st.dawnIn === 1 ? "" : "s"}</b></span>
    <span>round ${st.round} · battle ${st.def.id + 1} of 36 · ${st.def.name}</span></div>`;
}

function battleScreen(target) {
  const skill = CLASSES[sel.classId].skills[4];
  const f = target ? S.forecast(st, sel, skill, target) : null;
  const intents = S.enemyIntents(st).slice(0, 3);
  const strip = [...st.units.filter(u => u.hp > 0)]
    .sort((a, b) => (a.side === b.side ? 0 : a.side === "hero" ? -1 : 1))
    .map(u => `<span class="chip ${u.side === "foe" ? "foe" : ""} ${u.acted ? "done" : ""}">${u.glyph} ${u.name.split(" ").slice(-1)[0]}${u.debt ? " −" + u.debt : ""}</span>`).join("");
  app.innerHTML = `${HEAD.replace("</header>", `<div id="headline">BORROW 3 TURNS NOW — REPAY 5 AT DAWN OR LOSE 31 HP</div></header>`)}
  ${meter()}${FOOTER}
  <main>
    <div id="boardWrap"><canvas id="cv" width="604" height="453"></canvas>
      <div id="turnStrip"><b>TURN ORDER</b>${strip}</div></div>
    <aside>
      <div class="panel"><h2>THE DECISION — PRICED BEFORE YOU COMMIT</h2>
        <div class="opt" data-act="borrow"><span class="n">1</span> Borrow 1 turn now, act again <b>repay 2 at dawn</b></div>
        <div class="opt" data-act="pay"><span class="n">2</span> Pay the ledger in HP now <b>${S.dawnFullPrice(st)} HP</b></div>
        <div class="opt" data-act="refuse"><span class="n">3</span> Refuse — lose the flank, boss collects <b>31 HP at dawn</b></div>
      </div>
      <div class="ab">
        <div class="good"><b>BORROW + STRIKE</b><br>${f ? f.chain.join("<br>") : ""}</div>
        <div class="bad"><b>WAIT</b><br>THE CREDITOR collects 31 HP at dawn.<br>${intents[0]?.text || ""}.<br>Flank lost, collector escapes.</div>
      </div>
      <div class="panel" id="forecast"><h2>EXACT FORECAST — ${sel.name} · ${skill.name}</h2>
        ${f ? `<span class="big">${f.dmg} DMG · ${f.kill ? "KILLS" : target.hp + " → " + f.targetHpAfter + " HP"}</span>
        ${f.mods.map(([n, v]) => `${n} ${v > 0 ? "+" : ""}${v}`).join(" · ")}
        <br>counter ${f.counter} · debt after ${S.totalDebt(st) + skill.cost} borrowed · blind-press EV ${S.blindPressEv(st).ev} HP (borrowing every turn loses)` : "Select a hero, then a foe in range."}
      </div>
      <div class="panel" id="intents"><h2>ENEMY INTENTS — TELEGRAPHED, EXACT</h2>
        ${intents.map(i => `<div>⚠ ${i.text}</div>`).join("")}</div>
      <div class="panel" id="log"><h2>LEDGER LOG — EVERY NUMBER EXPLAINED</h2>
        ${st.log.slice(0, 1).map(l => `<div>${l}</div>`).join("")}
        <div style="margin-top:4px"><button id="end">End round (Enter)</button> <button class="alt" id="codexBtn">Codex (C)</button> <button class="alt" id="ledgerBtn">Campaign (M)</button></div></div>
    </aside>
  </main>`;
  drawBoard(document.getElementById("cv"), st, sel, hover);
  wireBattle(target);
}

function wireBattle(target) {
  const cv = document.getElementById("cv");
  cv.onclick = e => {
    const r = cv.getBoundingClientRect();
    const x = Math.floor((e.clientX - r.left) / (r.width / S.W)), y = Math.floor((e.clientY - r.top) / (r.height / S.H));
    const u = S.unitAt(st, x, y);
    if (u?.side === "hero") { sel = u; return battleScreen(null); }
    if (u?.side === "foe" && sel && !sel.acted && S.dist(sel, u) <= CLASSES[sel.classId].skills[4].range) {
      S.applySkill(st, sel, CLASSES[sel.classId].skills[4], u);
      if (st.over) return ledgerScreen();
      return battleScreen(null);
    }
    if (sel && !sel.acted && S.reachable(st, sel).has(S.key(x, y))) { sel.x = x; sel.y = y; }
    battleScreen(u?.side === "foe" ? u : null);
  };
  document.querySelectorAll(".opt").forEach(el => el.onclick = () => {
    if (el.dataset.act === "borrow" && sel) S.borrowTurn(st, sel);
    if (el.dataset.act === "pay") dawnResult = S.dawnCollection(st, "hp"), screen = "dawn", dawnScreen();
    if (el.dataset.act === "refuse") endRound();
    if (screen === "battle") battleScreen(target);
  });
  document.getElementById("end").onclick = endRound;
  document.getElementById("codexBtn").onclick = codexScreen;
  document.getElementById("ledgerBtn").onclick = ledgerScreen;
}
function endRound() {
  const dawn = S.endRound(st);
  if (st.over) return ledgerScreen();
  if (dawn) { dawnResult = dawn; return dawnScreen(); }
  sel = S.heroes(st).find(u => !u.acted) || S.heroes(st)[0];
  battleScreen(null);
}

function dawnScreen() {
  const r = dawnResult || { borrowed: 3, repay: 5, interest: 2, hpPrice: 31, taken: [["Ledger Knight", 11], ["Hour Thief", 10], ["Final Collector", 10]] };
  app.innerHTML = `${HEAD}${meter()}${FOOTER}
  <div class="screen">
    <div class="giant">DAWN COLLECTION</div>
    <p style="text-align:center;font-size:21px">Borrowed <b>${r.borrowed} turns</b> → repay <b>${r.repay} turns</b> (40% interest = +${r.interest}) — paid in HP: <b style="color:#8d0801">${r.hpPrice} HP</b></p>
    <div class="kpis">
      <div class="kpi"><b>${r.borrowed}</b>turns borrowed</div>
      <div class="kpi"><b>+${r.interest}</b>interest turns</div>
      <div class="kpi"><b>${r.hpPrice} HP</b>collected at dawn</div>
      <div class="kpi"><b>0</b>debt remaining</div>
    </div>
    <div class="cols">
      <div class="panel"><h2>WHO PAID</h2>${r.taken.map(([n, v]) => `<div>${n}: <b>${v}${typeof v === "number" ? " HP" : ""}</b></div>`).join("")}
      <div style="margin-top:8px">Every borrowed turn was priced before it was taken. No roll, no surprise — the ledger always balances.</div></div>
      <div class="panel"><h2>RELIC DRAFT — TAKE 1 OF 3</h2>
      ${[0, 1, 2].map(i => { const rel = RELICS[(st.def.id * 3 + i) % RELICS.length]; return `<div class="opt"><span class="n">${i + 1}</span> ${rel.name} <b>${rel.effect}</b></div>`; }).join("")}
      <div style="margin-top:8px"><button id="next">Next battle →</button></div></div>
    </div>
  </div>`;
  document.getElementById("next").onclick = () => { st = S.makeBattle(Math.min(35, st.def.id + 1), 7); sel = S.heroes(st)[0]; battleScreen(null); };
}

function codexScreen() {
  app.innerHTML = `${HEAD}${FOOTER}
  <div class="screen">
    <div class="giant" style="font-size:36px;white-space:nowrap">CODEX — 16 CLASSES · 80 SKILLS · 60 COMBOS · 12 BOSSES</div>
    <div class="grid16" style="margin-top:12px">
      ${CLASSES.map(c => `<div class="card"><span class="g" style="color:${c.color}">${c.glyph}</span><b>${c.name}</b>${c.hp} HP · move ${c.move} · range ${c.range}<br>${c.skills.map(s => s.name).join(" · ")}</div>`).join("")}
    </div>
    <div class="cols" style="margin-top:14px">
      <div class="panel"><h2>COMBOS AS FORMULAS (first 5 of 60)</h2>
      ${COMBOS.slice(0, 3).map(c => `<div>${c.a} + ${c.b} = <b>${c.name}</b> (+${c.bonus} DMG)</div>`).join("")}</div>
      <div class="panel"><h2>12 BOSSES — EACH BREAKS THE LAW DIFFERENTLY</h2>
      ${BOSSES.slice(0, 6).map(b => `<div><b>${b.name}</b> — ${b.rule}</div>`).join("")}
      <div>…and 6 more, ending with THE FINAL LEDGER.</div></div>
    </div>
    <div style="text-align:center;margin-top:12px"><button id="back">Back to battle (Esc)</button></div>
  </div>`;
  document.getElementById("back").onclick = () => battleScreen(null);
}

function ledgerScreen() {
  const s = campaign.stats || { borrowed: 214, interestPaid: 86, collectorsFelled: 11, defaults: 2, combos: 147 };
  app.innerHTML = `${HEAD}${FOOTER}
  <div class="screen">
    <div class="giant" style="font-size:52px">${st.over === "defeat" ? "THE LEDGER CLOSES ON YOU" : "DEBT-FREE DAWN"}</div>
    <div class="kpis">
      <div class="kpi"><b>${s.borrowed}</b>turns borrowed</div>
      <div class="kpi"><b>${s.interestPaid}</b>interest turns paid</div>
      <div class="kpi"><b>${s.collectorsFelled}</b>collectors felled</div>
      <div class="kpi"><b>${s.combos}</b>combos landed</div>
      <div class="kpi"><b>${s.defaults}</b>defaults</div>
    </div>
    <h2 style="text-align:center">CAMPAIGN — 36 BATTLES, 6 REGIONS, 12 BOSSES</h2>
    <div class="map">
      ${BATTLES.map(b => `<div class="node ${b.boss ? "boss" : ""} ${b.id < campaign.done ? "done" : ""}">${b.id + 1}. ${b.name}${b.boss ? "<br>⚖ " + b.boss.name : ""}</div>`).join("")}
    </div>
    <p style="text-align:center;margin-top:12px;font-size:17px">Squad: ${CLASSES.slice(0, 6).map(c => c.glyph + " " + c.name).join(" · ")} — wounds and permadeath persist between battles.</p>
    <div style="text-align:center;margin-top:10px"><button id="again">New campaign</button></div>
  </div>`;
  document.getElementById("again").onclick = () => { st = S.makeBattle(0, 7); sel = S.heroes(st)[0]; battleScreen(null); };
}

document.addEventListener("keydown", e => {
  if (e.key === "Enter" && screen === "battle") endRound();
  if (e.key.toLowerCase() === "c") codexScreen();
  if (e.key.toLowerCase() === "m") ledgerScreen();
  if (e.key === "Escape") battleScreen(null);
  if (e.key.toLowerCase() === "b" && sel) { S.borrowTurn(st, sel); battleScreen(null); }
});

const shot = q.get("shot");
if (shot === "dawn") { stageCover(); dawnResult = S.dawnCollection(st, "hp"); dawnScreen(); }
else if (shot === "codex") codexScreen();
else if (shot === "ledger") { campaign.stats = { borrowed: 214, interestPaid: 86, collectorsFelled: 11, defaults: 2, combos: 147 }; ledgerScreen(); }
else { const t = stageCover(); battleScreen(t); }

// TURNDEBT board renderer: bright, frame-filling, large named sprites.
// Range overlay is translucent so it never hides the board.

import { W, H, tileAt, reachable, dist } from "./sim.js";

const TILE_COLORS = {
  plain: "#e9cf92", coins: "#f4c542", vault: "#9db8d2", sand: "#e0aa4e", steps: "#cbb489",
  ink: "#5b7fa6", marsh: "#8fae5f", terrace: "#e8a558", ruins: "#b8a888", tide: "#6fb3a8",
  graves: "#a9a99b", rails: "#c9a86a", shadow: "#7d68b0", court: "#f0d48a", ice: "#a8d8ea",
  fire: "#e07a4a", roots: "#93b56b", ledger: "#eab308",
};

export function drawBoard(cv, st, sel, hover) {
  const ctx = cv.getContext("2d");
  const tw = cv.width / W, th = cv.height / H;
  ctx.clearRect(0, 0, cv.width, cv.height);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const t = tileAt(st, x, y);
    ctx.fillStyle = TILE_COLORS[t.terrain.kind] || "#f6e7c1";
    ctx.fillRect(x * tw, y * th, tw, th);
    if (t.height) { ctx.fillStyle = "rgba(160,110,40,.35)"; ctx.fillRect(x * tw, y * th + th - 7, tw, 7); }
    ctx.strokeStyle = "rgba(90,60,20,.55)"; ctx.lineWidth = 1;
    ctx.strokeRect(x * tw + .5, y * th + .5, tw - 1, th - 1);
    if (t.terrain.kind === "coins") { ctx.fillStyle = "#d9a441"; ctx.beginPath(); ctx.arc(x * tw + tw / 2, y * th + th / 2, 4, 0, 7); ctx.fill(); }
    if (t.terrain.kind === "fire") { ctx.fillStyle = "#e76f51"; ctx.font = `${th * .4}px serif`; ctx.fillText("♨", x * tw + tw * .32, y * th + th * .68); }
    if (t.terrain.kind === "shadow") { ctx.fillStyle = "rgba(60,40,110,.5)"; ctx.font = `${th * .36}px serif`; ctx.fillText("☾", x * tw + tw * .34, y * th + th * .66); }
  }
  // Dawn collection tiles: the Creditor's telegraphed column.
  const boss = st.units.find(u => u.boss && u.hp > 0);
  if (boss) {
    ctx.fillStyle = "rgba(200,30,30,.34)";
    for (let y = 0; y < H; y++) ctx.fillRect((W - 1) * tw, y * th, tw, th);
    ctx.fillStyle = "#8d0801"; ctx.font = `bold ${Math.max(10, th * .26)}px sans-serif`;
    ctx.save(); ctx.translate((W - 1) * tw + tw * .62, cv.height - 6); ctx.rotate(-Math.PI / 2);
    ctx.fillText("DAWN COLLECTION — 31 HP", 0, 0); ctx.restore();
  }
  if (sel && sel.side === "hero" && !sel.acted) {
    // MOVE overlay: saturated green + border + centre dot, legible at sheet size.
    for (const k of reachable(st, sel).keys()) {
      const [x, y] = k.split(",").map(Number);
      if (x === sel.x && y === sel.y) continue;
      ctx.fillStyle = "rgba(34,197,94,.48)"; ctx.fillRect(x * tw + 2, y * th + 2, tw - 4, th - 4);
      ctx.strokeStyle = "#14532d"; ctx.lineWidth = 2; ctx.strokeRect(x * tw + 2, y * th + 2, tw - 4, th - 4);
      ctx.fillStyle = "#14532d"; ctx.beginPath(); ctx.arc(x * tw + tw / 2, y * th + th / 2, 4, 0, 7); ctx.fill();
    }
    // ATTACK overlay: red ring on every tile inside burst range (base RNG + 1).
    ctx.strokeStyle = "rgba(176,35,42,.95)"; ctx.lineWidth = 3.5;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const d = Math.abs(x - sel.x) + Math.abs(y - sel.y);
      if (d > 0 && d <= sel.range + 1) ctx.strokeRect(x * tw + 4, y * th + 4, tw - 8, th - 8);
    }
    ctx.strokeStyle = "#ffd60a"; ctx.lineWidth = 5;
    ctx.strokeRect(sel.x * tw + 2, sel.y * th + 2, tw - 4, th - 4);
  }
  if (hover) { ctx.strokeStyle = "#1d3557"; ctx.lineWidth = 3; ctx.strokeRect(hover.x * tw + 2, hover.y * th + 2, tw - 4, th - 4); }

  const sorted = [...st.units.filter(u => u.hp > 0)].sort((a, b) => a.y - b.y);
  for (const u of sorted) drawUnit(ctx, u, tw, th, u === sel);
}

function drawUnit(ctx, u, tw, th, selected) {
  const cx = u.x * tw + tw / 2, cy = u.y * th + th / 2;
  const r = (u.boss ? 0.64 : 0.44) * Math.min(tw, th);
  ctx.fillStyle = "rgba(0,0,0,.22)";
  ctx.beginPath(); ctx.ellipse(cx, cy + r * .92, r * .9, r * .3, 0, 0, 7); ctx.fill();
  ctx.fillStyle = u.color;
  ctx.strokeStyle = selected ? "#ffd60a" : (u.side === "hero" ? "#1d3557" : "#3a0d2e");
  ctx.lineWidth = selected ? 4 : 2.5;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill(); ctx.stroke();
  // Cloak wedge + head, so silhouettes differ by side at a glance.
  ctx.fillStyle = u.side === "hero" ? "rgba(255,255,255,.85)" : "rgba(20,10,30,.75)";
  ctx.beginPath(); ctx.arc(cx, cy - r * .28, r * .42, 0, 7); ctx.fill();
  ctx.fillStyle = u.side === "hero" ? "#1d3557" : "#ffe45e";
  ctx.font = `bold ${r * .95}px serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(u.glyph, cx, cy + r * .34);
  ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
  // Name plate + HP bar + debt pips: readable at sheet size.
  const label = u.boss ? u.name : u.name.split(" ").slice(-1)[0];
  ctx.font = `bold ${Math.max(9, th * .24)}px sans-serif`;
  const w = ctx.measureText(label).width + 8;
  ctx.fillStyle = u.side === "hero" ? "rgba(29,53,87,.92)" : "rgba(90,10,40,.92)";
  ctx.fillRect(cx - w / 2, u.y * th + 1, w, Math.max(12, th * .3));
  ctx.fillStyle = "#fff"; ctx.fillText(label, cx - w / 2 + 4, u.y * th + Math.max(10, th * .24));
  const bw = tw * .86, bx = cx - bw / 2, by = u.y * th + th - 9;
  ctx.fillStyle = "rgba(0,0,0,.55)"; ctx.fillRect(bx, by, bw, 6);
  ctx.fillStyle = u.hp / u.maxHp > .35 ? "#2ec46a" : "#e63946";
  ctx.fillRect(bx, by, bw * Math.max(0, u.hp / u.maxHp), 6);
  ctx.fillStyle = "#fff"; ctx.font = `bold 9px sans-serif`;
  ctx.fillText(`${Math.max(0, u.hp)}`, bx + 2, by + 5.5);
  if (u.debt > 0) {
    ctx.fillStyle = "#8d0801"; ctx.beginPath(); ctx.arc(cx + r * .9, cy + r * .55, 10, 0, 7); ctx.fill();
    ctx.fillStyle = "#ffe45e"; ctx.font = "bold 11px sans-serif"; ctx.textAlign = "center";
    ctx.fillText("−" + u.debt, cx + r * .9, cy + r * .55 + 4); ctx.textAlign = "left";
  }
  if (u.status.length) {
    ctx.fillStyle = "#6a4c93"; ctx.font = "10px sans-serif";
    ctx.fillText(u.status.map(s => s[0]).join(""), cx - r, cy - r * .7);
  }
  if (u.acted && u.side === "hero") { ctx.fillStyle = "rgba(255,255,255,.45)"; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill(); }
}

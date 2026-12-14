// TURNDEBT data: every count in the title is a real, playable table.
// 16 classes x 5 skills = 80 skills, 60 named combos, 12 bosses,
// 36 relics, 24 foe kinds, 18 terrains, 36 campaign battles.

export const CLASSES = [
  ["Ledger Knight", "⚔", 34, 4, 1, "#f2b134", ["Coin Edge", "Oath Shield", "Due Date", "Collateral Slam", "Final Audit"]],
  ["Hour Thief", "◷", 26, 6, 1, "#7bd88f", ["Pickpocket Minute", "Backstab Interest", "Slip the Hour", "Borrowed Knife", "Midnight Heist"]],
  ["Dawn Archer", "➶", 24, 4, 4, "#ffd166", ["First Light", "Long Note", "Sunrise Volley", "Pinned Receipt", "Golden Arrow"]],
  ["Debt Witch", "☾", 22, 4, 3, "#c792ea", ["Hex of Arrears", "Cursed Ledger", "Pay in Pain", "Soul Lien", "Bankruptcy Curse"]],
  ["Bell Warden", "♩", 32, 3, 2, "#8ecae6", ["Toll the Bell", "Iron Chime", "Warden's Rebuke", "Echo Ward", "Last Bell"]],
  ["Coin Golem", "⬢", 44, 3, 1, "#e0a458", ["Mint Fist", "Vault Skin", "Spare Change", "Bullion Slam", "Golden Reserve"]],
  ["Minute Monk", "☯", 28, 5, 1, "#f4f1de", ["Sixty Breaths", "Palm of Patience", "Still Second", "Flowing Hour", "Eternal Now"]],
  ["Sundial Sniper", "◎", 23, 4, 5, "#ffb4a2", ["Shadow Mark", "Noon Shot", "Gnomon Pierce", "Twilight Aim", "Eclipse Round"]],
  ["Contract Imp", "♠", 20, 6, 2, "#ef476f", ["Fine Print", "Loophole", "Signed in Blood", "Penalty Clause", "Devil's Bargain"]],
  ["Tide Accountant", "≈", 25, 4, 3, "#4cc9f0", ["Balance the Tide", "Salt Ledger", "Undertow Tax", "Neap Shield", "Flood the Books"]],
  ["Grave Notary", "†", 27, 4, 2, "#adb5bd", ["Seal the Will", "Last Signature", "Estate Claim", "Witness Mark", "Probate Storm"]],
  ["Clockwork Lancer", "♞", 30, 6, 2, "#90e0a8", ["Wound Charge", "Gear Lance", "Spring Forward", "Ratchet Guard", "Overwind"]],
  ["Interest Bard", "♪", 24, 5, 3, "#ff8fab", ["Compound Chorus", "Encore Debt", "Ballad of Bills", "Tempo Theft", "Standing Ovation"]],
  ["Vault Runner", "➤", 26, 7, 1, "#ffe45e", ["Dash Deposit", "Quick Withdrawal", "Sprint Interest", "Vault Leap", "Clean Getaway"]],
  ["Eclipse Oracle", "☀", 21, 4, 4, "#f9c74f", ["Foresee Dawn", "Omen of Debt", "Darkening", "Prophecy Paid", "Total Eclipse"]],
  ["Final Collector", "⚖", 36, 4, 2, "#e63946", ["Serve Notice", "Seize Assets", "Garnish Soul", "Court Order", "Collect in Full"]],
].map(([name, glyph, hp, move, range, color, skills], i) => ({
  id: i, name, glyph, hp, move, range, color,
  skills: skills.map((s, j) => ({
    name: s, dmg: 4 + j * 2 + (i % 3), range: range + (j === 4 ? 1 : 0),
    cost: j === 2 ? 1 : 0, // ward skills borrow 1 turn; strikes are debt-free
    kind: ["strike", "strike", "ward", "strike", "burst"][j],
  })),
}));

// 60 combos: status A + status B -> named formula with a real bonus.
const STATUS = ["Burning", "Frozen", "Marked", "Bound", "Poisoned", "Shocked", "Dazed", "Blessed", "Cursed", "Oiled", "Wet", "Rooted"];
const COMBO_NAMES = ["Steam Burst", "Shatterpoint", "Execution Writ", "Chain Reaction", "Toxic Bloom", "Arc Flash",
  "Staggerfall", "Radiant Verdict", "Doom Ledger", "Wildfire", "Short Circuit", "Verdant Snare",
  "Thermal Shock", "Frozen Assets", "Cold Call", "Glacial Bind", "Venom Ice", "Static Frost",
  "Dizzying Cold", "Holy Rime", "Hexfrost", "Slick Ice", "Deep Freeze", "Rooted Rime",
  "Mark of Ruin", "Hunter's Lien", "Venom Mark", "Lightning Rod", "Concussive Mark", "Sacred Target",
  "Doomed Prey", "Tar and Feather", "Drowned Mark", "Snared Prey", "Bound and Burning", "Poisoned Chains",
  "Shock Shackles", "Dazed in Irons", "Blessed Bindings", "Cursed Chains", "Greased Shackles", "Waterlogged Chains",
  "Living Cage", "Septic Shock", "Nerve Venom", "Holy Antivenom", "Cursed Venom", "Oil Slick Venom",
  "Diluted Toxin", "Thorn Venom", "Thunderclap", "Blessed Lightning", "Hexbolt", "Grease Fire Arc",
  "Storm Surge", "Rooted Lightning", "Dazed Blessing", "Cursed Daze", "Slippery Daze", "Drowned Daze"];
export const COMBOS = [];
for (let a = 0; a < STATUS.length && COMBOS.length < 60; a++)
  for (let b = a + 1; b < STATUS.length && COMBOS.length < 60; b++)
    COMBOS.push({ a: STATUS[a], b: STATUS[b], name: COMBO_NAMES[COMBOS.length], bonus: 3 + (COMBOS.length % 5) });
export { STATUS };

export const BOSSES = [
  ["THE CREDITOR", "Collects 31 HP at dawn from every debtor", 90],
  ["Madame Arrears", "Doubles interest on even rounds", 74],
  ["The Garnisher", "Steals a skill each round it lives", 70],
  ["Lord Compound", "Grows +2 damage per unpaid turn", 82],
  ["Sister Foreclosure", "Seizes one tile column per round", 76],
  ["The Bailiff", "Drags debtors two tiles toward the vault", 72],
  ["King Overdraft", "Spends HP he does not have, twice", 88],
  ["The Auditor", "Reveals and punishes your richest unit", 68],
  ["Mother Lien", "Every wound she takes liens a hero", 80],
  ["The Usurer", "40% becomes 60% while he breathes", 78],
  ["Baron Bankruptcy", "Killing him defaults half your debt", 84],
  ["The Final Ledger", "Every debt ever owed, due at once", 110],
].map(([name, rule, hp], i) => ({ id: i, name, rule, hp, dmg: 9 + i }));

export const FOES = [
  "Dun Runner", "Tally Imp", "Coin Husk", "Receipt Wraith", "Interest Leech", "Ledger Hound",
  "Vault Rat", "Penalty Pike", "Arrears Archer", "Debt Collector", "Fine-Print Fiend", "Overdue Ogre",
  "Stamp Golem", "Queue Ghost", "Tax Bat", "Loan Shark", "Pawn Knight", "Interest Wisp",
  "Collateral Crab", "Default Drake", "Seizure Spider", "Red-Ink Revenant", "Grace-Period Ghoul", "Final-Notice Fiend",
].map((name, i) => ({ id: i, name, hp: 12 + (i % 6) * 3, dmg: 4 + (i % 5), move: 3 + (i % 3), range: 1 + (i % 3 === 2 ? 2 : 0) }));

export const RELICS = [
  "Golden Abacus", "Forged Receipt", "Dawn Bell", "Coin of Mercy", "Hourglass Heart", "Ledger of Lies",
  "Interest Shield", "Borrowed Crown", "Vault Key", "Sundial Charm", "Contract Quill", "Mercy Token",
  "Second Sunrise", "Debt-Eater Moth", "Polished Collateral", "Grace Amulet", "Compound Gem", "Silent Bell",
  "Tide Ledger", "Notary Seal", "Spring of Minutes", "Eclipse Lens", "Bard's Encore", "Runner's Boots",
  "Oracle's Coin", "Collector's Gloves", "Warden's Chime", "Monk's Beads", "Imp's Loophole", "Witch's Lien",
  "Archer's Dawnstring", "Thief's Extra Minute", "Golem's Reserve", "Knight's Oathstone", "Final Page", "Creditor's Heart",
].map((name, i) => ({ id: i, name, effect: ["−2 dawn HP", "+1 move", "+2 skill dmg", "first borrow free", "+6 max HP", "interest −10%"][i % 6] }));

export const TERRAINS = [
  ["Ledger Stone", "plain", 1, 0], ["Coin Field", "coins", 1, 0], ["Vault Floor", "vault", 1, 2],
  ["Hourglass Sand", "sand", 2, 0], ["Bell Tower Steps", "steps", 1, 1], ["Ink Pool", "ink", 2, -2],
  ["Red-Ink Marsh", "marsh", 2, -1], ["Dawn Terrace", "terrace", 1, 2], ["Contract Ruins", "ruins", 1, 2],
  ["Tide Flats", "tide", 1, 0], ["Grave Rows", "graves", 1, 1], ["Clockwork Rails", "rails", 1, 0],
  ["Eclipse Shadow", "shadow", 1, 3], ["Sunlit Court", "court", 1, 0], ["Frozen Assets", "ice", 1, -1],
  ["Burning Clause", "fire", 1, -2], ["Rooted Vault", "roots", 2, 1], ["Final Ledger", "ledger", 1, 3],
].map(([name, kind, moveCost, cover], i) => ({ id: i, name, kind, moveCost, cover }));

const REGIONS = ["Coinfields", "The Arrears", "Bellwarden Reach", "Inkmarsh", "Eclipse Court", "The Final Ledger"];
const BATTLE_NAMES = ["First Notice", "Small Print", "The Toll Bridge", "Overdue", "Grace Period", "The Garnish",
  "Compound Interest", "Vault Run", "The Audit", "Red Ink", "Collateral Damage", "The Bailiff's Road",
  "Foreclosure", "The Queue", "Stampede of Stamps", "Loan Shark Bay", "The Pawnshop", "Interest Rising",
  "Default", "Seizure", "The Lien", "Overdraft", "Bankruptcy Court", "The Usurer's Toll",
  "Final Notice", "The Collection", "Dawn Patrol", "The Creditor's Gate", "Arrears Deep", "The Vault Heart",
  "Eclipse Audit", "The Last Bell", "Compound Doom", "The Final Ledger", "Payday", "Debt-Free Dawn"];
export const BATTLES = BATTLE_NAMES.map((name, i) => ({
  id: i, name, region: REGIONS[Math.floor(i / 6)],
  boss: i % 3 === 2 ? BOSSES[Math.floor(i / 3)] : null, // 12 boss battles
  foes: 5 + Math.floor(i / 4), dawn: 6 - Math.floor(i / 12), // rounds until dawn collection
  par: 4 + Math.floor(i / 6),
}));

export const COUNTS = { battles: 36, classes: 16, skills: 80, combos: 60, bosses: 12, relics: 36, foes: 24, terrains: 18 };
export const TITLE = "TURNDEBT: borrow tomorrow's turns at 40% interest or the Creditor collects 31 HP at dawn — 36 battles, 16 classes, 80 skills, 60 combos, 12 bosses, 36 relics, 24 foes, 18 terrains";

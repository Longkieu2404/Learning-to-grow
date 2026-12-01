// Toán › Phép cộng: 1 chữ số (hình ảnh), 2 chữ số (khối chục – đơn vị), 3 chữ số (cột dọc, có cách làm từng bước).
import { NUM_WORDS, nFile } from "./math.js";

export const ADD_PHRASES = { cong: "cộng", bang: "bằng", bangmay: "bằng mấy?" };
export const pFile = k => `audio/math/p-${k}.mp3`;
export const ADD_GROUPS = ["Cộng một chữ số – có hình minh họa", "Cộng hai chữ số – có khối chục và đơn vị", "Cộng ba chữ số – cộng theo cột"];
export const ADD_LESSONS = [
  { id: "add5",  group: 1, title: "Cộng trong phạm vi 5",  icon: "🍎🍎 + 🍎" },
  { id: "add10", group: 1, title: "Cộng trong phạm vi 10", icon: "3 + 6" },
  { id: "add20", group: 1, title: "Cộng qua 10",           icon: "8 + 5" },
  { id: "tens",  group: 2, title: "Cộng số tròn chục",     icon: "20 + 30" },
  { id: "add2",  group: 2, title: "Hai chữ số, không nhớ", icon: "24 + 35" },
  { id: "add2c", group: 2, title: "Hai chữ số, có nhớ",    icon: "27 + 15" },
  { id: "hund",  group: 3, title: "Cộng số tròn trăm",     icon: "200 + 300" },
  { id: "add3",  group: 3, title: "Ba chữ số, không nhớ",  icon: "234 + 365" },
  { id: "add3c", group: 3, title: "Ba chữ số, có nhớ",     icon: "478 + 256" }
];

const D = ["không", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín"];
export function numWords(n) {                                   // 345 → "ba trăm bốn mươi lăm"
  if (n < 10) return D[n];
  if (n < 20) return "mười" + (n % 10 ? " " + (n % 10 === 5 ? "lăm" : D[n % 10]) : "");
  if (n < 100) { const u = n % 10; return D[Math.floor(n / 10)] + " mươi" + (u ? " " + (u === 1 ? "mốt" : u === 5 ? "lăm" : D[u]) : ""); }
  const r = n % 100, s = D[Math.floor(n / 100)] + " trăm";
  return r === 0 ? s : r < 10 ? `${s} lẻ ${D[r]}` : `${s} ${numWords(r)}`;
}

const rnd = n => Math.floor(Math.random() * n), pick = a => a[rnd(a.length)], shuf = a => [...a].sort(() => Math.random() - .5);
function pair(id) {
  for (;;) {
    switch (id) {
      case "add5":  { const a = 1 + rnd(4), b = 1 + rnd(5 - a); return [a, b]; }
      case "add10": { const a = 1 + rnd(9), b = 1 + rnd(10 - a); if (a + b >= 6) return [a, b]; break; }
      case "add20": { const a = 2 + rnd(8), b = 2 + rnd(8); if (a + b >= 11) return [a, b]; break; }
      case "tens":  { const a = 1 + rnd(8), b = 1 + rnd(9 - a); return [a * 10, b * 10]; }
      case "add2":  { const ta = 1 + rnd(8), tb = 1 + rnd(9 - ta), ua = rnd(9), ub = rnd(10 - ua); if (ua + ub) return [ta * 10 + ua, tb * 10 + ub]; break; }
      case "add2c": { const ua = 2 + rnd(8), ub = 10 - ua + rnd(ua), ta = 1 + rnd(7), tb = 1 + rnd(8 - ta); return [ta * 10 + ua, tb * 10 + ub]; }
      case "hund":  { const a = 1 + rnd(8), b = 1 + rnd(9 - a); return [a * 100, b * 100]; }
      case "add3":  { const ha = 1 + rnd(8), hb = 1 + rnd(9 - ha), ta = rnd(9), tb = rnd(10 - ta), ua = rnd(9), ub = rnd(10 - ua);
                      if (ta + tb + ua + ub) return [ha * 100 + ta * 10 + ua, hb * 100 + tb * 10 + ub]; break; }
      default: {                                                  // add3c: chắc chắn có nhớ
        const ha = 1 + rnd(7), hb = 1 + rnd(8 - ha); let ta, tb, ua, ub;
        if (Math.random() < .7) { ua = 2 + rnd(8); ub = 10 - ua + rnd(ua); ta = rnd(10); tb = rnd(10); }
        else { ua = rnd(9); ub = rnd(10 - ua); ta = 2 + rnd(8); tb = 10 - ta + rnd(ta); }
        return [ha * 100 + ta * 10 + ua, hb * 100 + tb * 10 + ub];
      }
    }
  }
}
const noCarry = (a, b) => { const L = Math.max(String(a).length, String(b).length), x = String(a).padStart(L, "0"), y = String(b).padStart(L, "0");
  return +[...x].map((c, i) => (+c + +y[i]) % 10).join(""); };
function options(a, b) {                                          // 1 đáp án đúng + 3 đáp án nhầm thường gặp
  const s = a + b, big = s > 20, c = big ? [noCarry(a, b), s + 10, s - 10, s + 1, s - 1, s + 100, s - 100] : [s + 1, s - 1, s + 2, s - 2];
  const d = [...new Set(c)].filter(x => x > 0 && x !== s && String(x).length === String(s).length);
  const first = d.includes(noCarry(a, b)) && big ? [noCarry(a, b)] : [];
  const rest = shuf(d.filter(x => !first.includes(x))); const out = [...first, ...rest].slice(0, 3);
  for (let k = 1; out.length < 3; k++) if (s + 3 * k !== s && !out.includes(s + 3 * k)) out.push(s + 3 * k);
  return shuf([s, ...out]);
}
export function addQuestions(id, n = 8) {
  const qs = [], seen = new Set(), E = shuf(["🍎", "🍓", "🐟", "🐥", "⭐", "🌸", "🚗", "🍌", "🦋", "⚽"]);
  while (qs.length < n) {
    const [a, b] = pair(id), key = a + "+" + b; if (seen.has(key)) continue; seen.add(key);
    const text = `${numWords(a)} cộng ${numWords(b)} bằng mấy?`;
    qs.push({ id, a, b, sum: a + b, answer: a + b, options: options(a, b), e: [E[qs.length % E.length], E[qs.length % E.length]], text,
      clips: a <= 20 && b <= 20 ? [[nFile(a), NUM_WORDS[a]], [pFile("cong"), ADD_PHRASES.cong], [nFile(b), NUM_WORDS[b]], [pFile("bangmay"), ADD_PHRASES.bangmay]] : null });
  }
  return qs;
}

// ---- hình ảnh minh họa (HTML) ----
const dots = (n1, n2, total = 10) => Array.from({ length: total }, (_, i) => `<s class="${i < n1 ? "d1" : i < n1 + n2 ? "d2" : ""}"></s>`).join("");
const rods = (n, c) => Array.from({ length: n }, () => `<div class="rod ${c}">${"<s></s>".repeat(10)}</div>`).join("");
const cubes = (n, c) => `<div class="cubes ${c}">${"<s></s>".repeat(n)}</div>`;
const numBlocks = (v, c) => `<div class="nb">${rods(Math.floor(v / 10), c)}${v % 10 ? cubes(v % 10, c) : ""}</div>`;
export function addVisual(q) {
  const { id, a, b } = q, eq = `<div class="aeq">${a} + ${b} = <b id="aAns">?</b></div>`;
  if (id === "add5") return eq + `<div class="addvis"><div class="grpbox g1">${q.e[0].repeat(a)}</div><i>+</i><div class="grpbox g2">${q.e[0].repeat(b)}</div></div>`;
  if (id === "add10") return eq + `<div class="addvis"><div class="frame">${dots(a, b)}</div></div>`;
  if (id === "add20") { const f = 10 - a; return eq + `<div class="addvis"><div class="frame">${dots(a, f)}</div><i>+</i><div class="frame">${dots(0, b - f)}</div></div>`; }
  if (id === "tens") return eq + `<div class="addvis">${numBlocks(a, "c1")}<i>+</i>${numBlocks(b, "c2")}</div>`;
  if (id === "add2" || id === "add2c") return eq + `<div class="addvis">${numBlocks(a, "c1")}<i>+</i>${numBlocks(b, "c2")}<div class="res" id="aRes"></div></div>`;
  return `<div class="vcol"><div><i></i><b>${a}</b></div><div><i>+</i><b>${b}</b></div><hr><div><i></i><b id="aAns">?</b></div></div>`;
}
export const addResult = q => (q.id === "add2" || q.id === "add2c") ? `<i>=</i>${numBlocks(q.sum, "c3")}` : "";

// ---- cách làm từng bước ----
export function addSteps(q) {
  const { id, a, b, sum } = q;
  if (id === "add5" || id === "add10") return [`Bắt đầu từ ${a}, đếm tiếp ${b} số nữa: ${Array.from({ length: b }, (_, i) => a + i + 1).join(", ")}.`, `Vậy ${a} + ${b} = ${sum}.`];
  if (id === "add20") { const f = 10 - a; return [`Lấy ${f} từ ${b} để cùng ${a} làm thành 10 (ô mười đầy).`, `${b} bớt ${f} còn ${b - f}.`, `10 + ${b - f} = ${sum}.`]; }
  if (id === "tens" || id === "hund") { const u = id === "tens" ? "chục" : "trăm", k = id === "tens" ? 10 : 100; return [`${a / k} ${u} + ${b / k} ${u} = ${sum / k} ${u}.`, `Vậy ${a} + ${b} = ${sum}.`]; }
  const names = ["hàng đơn vị", "hàng chục", "hàng trăm"], x = String(a).split("").reverse().map(Number), y = String(b).split("").reverse().map(Number), out = [];
  let carry = 0;
  x.forEach((da, i) => { const t = da + y[i] + carry;
    out.push(`Cộng ${names[i]}: ${da} + ${y[i]}${carry ? " + 1 (nhớ)" : ""} = ${t}${t >= 10 ? `, viết ${t % 10}, nhớ 1` : ""}.`); carry = t >= 10 ? 1 : 0; });
  return [...out, `Kết quả: ${a} + ${b} = ${sum}.`];
}

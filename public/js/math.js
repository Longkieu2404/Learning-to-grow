// Toán › Đếm số lượng: đếm các vật trong hình rồi chọn đáp án đúng.
export const MATH_SECTIONS = [
  { id: "count", icon: "🔢", title: "Đếm số lượng", desc: "Đếm các vật và chọn đáp án", color: "#dbe8ff" },
  { id: "compare", icon: "⚖️", title: "So sánh", desc: "Lớn – bé, cao – thấp, nặng – nhẹ, nhất – nhì...", color: "#ddf9e6" },
  { id: "add", icon: "➕", title: "Phép cộng", desc: "Cộng 1, 2, 3 chữ số – có hình minh họa", color: "#fff0c2" }
];
export const LEVELS = [
  { id: 1, title: "Dễ",  desc: "Đếm từ 1 đến 5",   icon: "🍎🍎🍎", range: [1, 5],  color: "#ddf9e6" },
  { id: 2, title: "Vừa", desc: "Đếm từ 3 đến 10",  icon: "🐟🐟🐟🐟🐟", range: [3, 10], color: "#fff0c2" },
  { id: 3, title: "Khó", desc: "Đếm từ 8 đến 20",  icon: "⭐⭐⭐⭐⭐⭐⭐", range: [8, 20], color: "#fde4ef" }
];
export const NUM_WORDS = ["không", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín", "mười", "mười một", "mười hai", "mười ba",
  "mười bốn", "mười lăm", "mười sáu", "mười bảy", "mười tám", "mười chín", "hai mươi"];
export const OBJECTS = [
  { id: "tao", e: "🍎", name: "quả táo" }, { id: "cam", e: "🍊", name: "quả cam" }, { id: "chuoi", e: "🍌", name: "quả chuối" },
  { id: "dau", e: "🍓", name: "quả dâu" }, { id: "meo", e: "🐱", name: "con mèo" }, { id: "cho", e: "🐶", name: "con chó" },
  { id: "ca", e: "🐟", name: "con cá" }, { id: "chim", e: "🐦", name: "con chim" }, { id: "buom", e: "🦋", name: "con bướm" },
  { id: "ga", e: "🐔", name: "con gà" }, { id: "hoa", e: "🌸", name: "bông hoa" }, { id: "sao", e: "⭐", name: "ngôi sao" },
  { id: "bong", e: "⚽", name: "quả bóng" }, { id: "xe", e: "🚗", name: "chiếc xe" }, { id: "boay", e: "🎈", name: "quả bóng bay" },
  { id: "ech", e: "🐸", name: "con ếch" }
];
// Tên file âm thanh (tạo bằng tools/generate_audio*.py --set math)
export const nFile = k => `audio/math/n-${k}.mp3`;              // đọc số: một, hai...
export const qFile = o => `audio/math/q-${o.id}.mp3`;           // "Có bao nhiêu quả táo?"
export const qText = o => `Có bao nhiêu ${o.name}?`;

const rnd = n => Math.floor(Math.random() * n), pick = a => a[rnd(a.length)], shuf = a => [...a].sort(() => Math.random() - .5);
export function countQuestions(level, n = 8) {
  const [lo, hi] = LEVELS.find(l => l.id === level).range, qs = [];
  let last = 0, lastObj = "";
  while (qs.length < n) {
    const count = lo + rnd(hi - lo + 1), obj = pick(OBJECTS);
    if (count === last || obj.id === lastObj) continue;
    last = count; lastObj = obj.id;
    const near = [-3, -2, -1, 1, 2, 3].map(d => count + d).filter(x => x >= 1 && x <= 20);
    qs.push({ obj, count, answer: count, options: shuf([count, ...shuf(near).slice(0, 3)]) });
  }
  return qs;
}

// ===== Toán › So sánh: bé chạm vào hình đúng (lớn hơn, cao nhất, nặng nhất...) =====
// type: size (hình to nhỏ) | tower (cột khối) | ribbon (sợi dây) | weight (cái cân) | count (nhiều ít) | number (số)
export const CMP = [
  { id: "size2",  n: 2, type: "size",   title: "Lớn – bé",              icon: "🐘 🐭",     words: ["lớn hơn", "bé hơn"],       who: "Hình nào" },
  { id: "tall2",  n: 2, type: "tower",  title: "Cao – thấp",            icon: "🏢 🏠",     words: ["cao hơn", "thấp hơn"],     who: "Cột nào" },
  { id: "long2",  n: 2, type: "ribbon", title: "Dài – ngắn",            icon: "📏",        words: ["dài hơn", "ngắn hơn"],     who: "Sợi dây nào" },
  { id: "heavy2", n: 2, type: "weight", title: "Nặng – nhẹ",            icon: "⚖️",        words: ["nặng hơn", "nhẹ hơn"],     who: "Vật nào" },
  { id: "more2",  n: 2, type: "count",  title: "Nhiều – ít",            icon: "🍎🍎🍎 🍌", words: ["nhiều hơn", "ít hơn"],     who: "Bên nào" },
  { id: "num2",   n: 2, type: "number", title: "Số lớn – số bé",        icon: "9 > 4",     words: ["lớn hơn", "bé hơn"],       who: "Số nào" },
  { id: "size3",  n: 3, type: "size",   title: "Lớn nhất – nhỏ nhất",   icon: "🐘🐶🐭",   words: ["lớn nhất", "nhỏ nhất"],    who: "Hình nào" },
  { id: "tall3",  n: 3, type: "tower",  title: "Cao nhất – thấp nhất",  icon: "🏢🏠⛺",   words: ["cao nhất", "thấp nhất"],   who: "Cột nào" },
  { id: "long3",  n: 3, type: "ribbon", title: "Dài nhất – ngắn nhất",  icon: "📏",        words: ["dài nhất", "ngắn nhất"],   who: "Sợi dây nào" },
  { id: "heavy3", n: 3, type: "weight", title: "Nặng nhất – nhẹ nhất",  icon: "🐘🐈🪶",   words: ["nặng nhất", "nhẹ nhất"],   who: "Vật nào" },
  { id: "num3",   n: 3, type: "number", title: "Số lớn nhất – bé nhất", icon: "3 9 6",     words: ["lớn nhất", "bé nhất"],     who: "Số nào" }
];
export const cFile = (id, dir) => `audio/math/c-${id}-${dir}.mp3`;       // câu hỏi đọc to (dir 0 = lớn/cao/nặng..., 1 = ngược lại)
const WEIGHTS = [
  { e: "🐘", name: "con voi", v: 4000 }, { e: "🚗", name: "chiếc ô tô", v: 1500 }, { e: "🐄", name: "con bò", v: 600 }, { e: "🐕", name: "con chó", v: 25 },
  { e: "🐈", name: "con mèo", v: 4 }, { e: "🍎", name: "quả táo", v: 0.2 }, { e: "🪶", name: "chiếc lông vũ", v: 0.005 }
];
const SIZE_E = ["🍎", "🐶", "🐱", "🦋", "🌸", "⭐", "🎈", "🐟", "🚗", "🍓", "🐥", "🍊"], COUNT_E = ["🍎", "🍌", "🍓", "🐟", "🐥", "⭐", "🌸", "🚗", "⚽"];
export const SIZE_SCALE = [.45, .65, .85, 1.05, 1.25], TOWER_COLORS = ["#ff6b6b", "#ffb703", "#3dbe7a", "#4cc9f0", "#a98bff", "#ff8fab"];
const spread = (pool, n, gap) => {                    // chọn n giá trị khác nhau, cách nhau ít nhất `gap`
  for (let t = 0; t < 200; t++) { const v = shuf(pool).slice(0, n); if (v.every((x, i) => v.every((y, j) => i === j || Math.abs(x - y) >= gap))) return v; }
  return shuf(pool).slice(0, n);
};
function cmpItems(L) {
  const n = L.n;
  switch (L.type) {
    case "size":   { const e = pick(SIZE_E); return spread([0, 1, 2, 3, 4], n, n === 2 ? 2 : 1).map(v => ({ v, e })); }
    case "tower":  { const c = shuf(TOWER_COLORS); return spread([1, 2, 3, 4, 5, 6, 7, 8], n, n === 2 ? 2 : 2).map((v, i) => ({ v, color: c[i] })); }
    case "ribbon": { const c = shuf(TOWER_COLORS); return spread([25, 40, 55, 70, 85, 100], n, n === 2 ? 30 : 15).map((v, i) => ({ v, color: c[i] })); }
    case "weight": return shuf(WEIGHTS).slice(0, n);
    case "count":  { const e = shuf(COUNT_E); return spread([2, 3, 4, 5, 6, 7, 8, 9, 10], 2, 2).map((v, i) => ({ v, e: e[i] })); }
    default:       return spread(Array.from({ length: 20 }, (_, i) => i + 1), n, n === 2 ? 2 : 3).map(v => ({ v }));
  }
}
export function cmpQuestions(id, n = 8) {
  const L = CMP.find(x => x.id === id), qs = []; let dir = rnd(2);
  while (qs.length < n) {
    dir = 1 - dir;                                     // luân phiên: lớn nhất ↔ nhỏ nhất
    const items = cmpItems(L), vals = items.map(i => i.v), target = dir === 0 ? Math.max(...vals) : Math.min(...vals);
    qs.push({ lesson: id, type: L.type, dir, words: L.words, items, answer: vals.indexOf(target), text: `${L.who} ${L.words[dir]}?` });
  }
  return qs;
}

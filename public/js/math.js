// Toán › Đếm số lượng: đếm các vật trong hình rồi chọn đáp án đúng.
export const MATH_SECTIONS = [
  { id: "count", icon: "🔢", title: "Đếm số lượng", desc: "Đếm các vật và chọn đáp án", color: "#dbe8ff" }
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

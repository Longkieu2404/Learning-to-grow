// Xem video: mỗi video của danh sách phát là một bài học. "Bài N" của video trùng với bài N trong sách Tiếng Việt 1 Cánh Diều (tập 1).
import { VIDEOS } from "./videos-data.js";

const TOPIC = {
  1: "a c", 2: "cà cá", 3: "Hai con dê", 4: "o ô", 5: "cỏ cọ", 6: "ơ d", 7: "đ e", 8: "Chồn con đi học", 9: "Ôn tập",
  10: "ê l", 11: "b bễ", 12: "g h", 13: "i ia", 14: "Hai chú gà con", 15: "Ôn tập", 16: "gh", 17: "gi k", 18: "kh m", 19: "n nh", 20: "Đôi bạn", 21: "Ôn tập",
  22: "ng ngh", 23: "p ph", 24: "qu r", 25: "s x", 26: "Kiến và bồ câu", 27: "Ôn tập", 28: "t th", 29: "tr ch", 30: "u ư", 31: "ua ưa",
  32: "Dê con nghe lời mẹ", 33: "Ôn tập", 34: "v y", 35: "Chữ hoa", 36: "am ap", 37: "ăm ăp", 38: "Chú thỏ thông minh", 39: "Ôn tập",
  40: "âm âp", 41: "em ep", 42: "êm êp", 43: "im ip", 44: "Ba chú lợn con", 45: "Ôn tập", 46: "iêm yêm iêp", 47: "om op", 48: "ôm ôp", 49: "ơm ơp",
  50: "Vịt và sơn ca", 51: "Ôn tập", 52: "um up", 53: "uôm", 54: "ươm ươp"
};
const STORY = new Set([3, 8, 14, 20, 26, 32, 38, 44, 50]);          // bài kể chuyện
const dur = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export const videoList = VIDEOS.map(v => {
  const no = +(v.title.match(/bài\s*(\d+)/i)?.[1] ?? 0), topic = TOPIC[no] ?? v.title;
  const kind = STORY.has(no) ? "story" : topic === "Ôn tập" ? "review" : "letters";
  return { no, id: v.id, sec: v.sec, topic, kind,
    label: kind === "story" ? "📖 Kể chuyện" : kind === "review" ? "🔁 Ôn tập" : topic.replace(/ /g, " – "),
    small: kind === "story" ? topic : dur(v.sec) };
}).filter(v => v.no).sort((a, b) => a.no - b.no);

export const videoTitle = v => `Bài ${v.no} – ${v.kind === "story" ? "Kể chuyện: " + v.topic : v.kind === "review" ? "Ôn tập" : v.topic.replace(/ /g, " – ")}`;

const RANGES = [
  [1, 9, "Làm quen chữ cái (1)", "a, c, o, ô, ơ, d, đ, e"],
  [10, 21, "Chữ cái (2)", "ê, l, b, g, h, i, k, kh, m, n, nh"],
  [22, 35, "Chữ cái (3)", "ng, ngh, p, ph, qu, r, s, x, t, th, tr, ch, u, ư, ua, ưa, v, y, chữ hoa"],
  [36, 45, "Vần kết thúc bằng m, p (1)", "am, ap, ăm, ăp, âm, âp, em, ep, êm, êp, im, ip"],
  [46, 54, "Vần kết thúc bằng m, p (2)", "iêm, yêm, iêp, om, op, ôm, ôp, ơm, ơp, um, up, uôm, ươm, ươp"]
];
export const VIDEO_GROUPS = RANGES.map(([a, b, name, sub]) => ({ title: `Bài ${a}–${b}: ${name}`, sub, items: videoList.filter(v => v.no >= a && v.no <= b) }))
  .filter(g => g.items.length);
